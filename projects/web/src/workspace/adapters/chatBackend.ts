import type {
  ChatRequest,
  ChatResponseChunk,
  OfficialChatCompletionFollowupRequest,
  OfficialChatCompletionRequest,
} from '@maya/assistant-protocol/official';
import {
  chatStreamChunkFromOfficialPayload,
  defaultEffortForClaudeModel,
  defaultOfficialProjectToolManifest,
  defaultOfficialToolManifest,
  officialChatCompletionFollowupRequestBody,
  officialChatCompletionRequestBody,
  officialChatStreamPayloadBody,
} from '@maya/assistant-protocol/official';
import { officialClientHeaders } from './officialClientHeaders';

const defaultOrganizationId = import.meta.env.VITE_CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';

type OfficialCompletionRequest = OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest;

export interface ChatBackendRequestOptions {
  signal?: AbortSignal;
}

export interface ChatBackendAdapter {
  sendMessage(request: ChatRequest, options?: ChatBackendRequestOptions): AsyncIterable<ChatResponseChunk>;
}

export class HttpChatBackendAdapter implements ChatBackendAdapter {
  constructor(
    private readonly baseUrl = import.meta.env.VITE_ASSISTANT_API_BASE ?? 'http://127.0.0.1:8787',
    private readonly organizationId = defaultOrganizationId,
  ) {}

  async *sendMessage(request: ChatRequest, options: ChatBackendRequestOptions = {}): AsyncIterable<ChatResponseChunk> {
    const completion = toOfficialCompletionRequest(request);
    const conversationId = request.conversationId || randomUuid();
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}/api/organizations/${encodeURIComponent(this.organizationId)}/chat_conversations/${encodeURIComponent(conversationId)}/completion`, {
        method: 'POST',
        headers: officialCompletionHeaders(request),
        body: JSON.stringify(completion),
        signal: options.signal,
      });
    } catch (error) {
      if (isAbortError(error, options.signal)) return;
      throw error;
    }

    if (!response.ok || !response.body) {
      yield {
        type: 'error',
        error: `Backend request failed with HTTP ${response.status}`,
        code: 'backend_error',
        recoverable: true,
      };
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let shouldCancelReader = false;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const separatorMatch = /\r?\n\r?\n/.exec(buffer);
        if (!separatorMatch) continue;

        const events: string[] = [];
        let remaining = buffer;
        while (true) {
          const match = /\r?\n\r?\n/.exec(remaining);
          if (!match) break;
          events.push(remaining.slice(0, match.index));
          remaining = remaining.slice(match.index + match[0].length);
        }
        buffer = remaining;

        for (const eventBlock of events) {
          const dataLine = eventBlock
            .split(/\r?\n/)
            .map((line) => line.trim())
            .find((line) => line.startsWith('data:'));

          if (!dataLine) continue;

          try {
            yield chatStreamChunkFromOfficialPayload(officialChatStreamPayloadBody(JSON.parse(dataLine.slice(5).trim())), {
              conversationId,
              requestId: completion.turn_message_uuids.human_message_uuid,
            });
          } catch {
            shouldCancelReader = true;
            yield {
              type: 'error',
              error: 'Backend returned malformed stream data',
              code: 'malformed_stream',
              recoverable: true,
            };
            return;
          }
        }
      }
    } catch (error) {
      if (isAbortError(error, options.signal)) return;
      throw error;
    } finally {
      if (shouldCancelReader && !options.signal?.aborted) {
        await reader.cancel().catch(() => undefined);
      }
      reader.releaseLock();
    }
  }
}

function toOfficialCompletionRequest(request: ChatRequest): OfficialCompletionRequest {
  const timezone = request.client?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const locale = request.client?.locale || navigator.language || 'en-US';
  const humanMessageUuid = firstUuidString(request.request?.id) ?? randomUuid();
  const assistantMessageUuid = firstUuidString(request.request?.assistantMessageId) ?? randomUuid();
  const isOfficialIncognito = Boolean(request.isTemporary && request.client?.route !== 'anonymous');
  const toolSearchMode = request.projectId || request.options?.webSearch || request.options?.research || isOfficialIncognito ? 'auto' : 'off';
  const parentMessageId = chatRequestParentMessageId(request);
  const completionBase = {
    prompt: request.prompt,
    timezone,
    locale,
    model: request.model,
    effort: request.options?.effort ?? defaultEffortForClaudeModel(request.model),
    thinking_mode: 'off',
    tools: officialToolList(request),
    turn_message_uuids: {
      human_message_uuid: humanMessageUuid,
      assistant_message_uuid: assistantMessageUuid,
    },
    attachments: request.attachments ?? [],
    files: [],
    sync_sources: [],
    rendering_mode: 'messages',
  } satisfies Omit<OfficialChatCompletionRequest, 'create_conversation_params'>;

  if (parentMessageId) {
    return officialChatCompletionFollowupRequestBody({
      ...completionBase,
      parent_message_uuid: parentMessageId,
    });
  }

  return officialChatCompletionRequestBody(
    {
      ...completionBase,
      create_conversation_params: {
        name: '',
        model: request.model,
        include_conversation_preferences: true,
        paprika_mode: null,
        compass_mode: null,
        tool_search_mode: toolSearchMode,
        is_temporary: Boolean(request.isTemporary),
        enabled_imagine: request.rendering?.artifacts !== 'disabled',
        ...(request.projectId ? { project_uuid: request.projectId } : {}),
      },
    },
    { requireProjectUuid: Boolean(request.projectId) },
  );
}

function chatRequestParentMessageId(request: ChatRequest) {
  return firstNonEmptyString(
    request.parentMessageId,
    request.request?.parentMessageId,
    request.currentLeafMessageId,
    request.request?.currentLeafMessageId,
  );
}

function officialCompletionHeaders(request?: ChatRequest) {
  return officialClientHeaders({ accept: 'text/event-stream', surface: 'completion', ephemeralDeviceId: Boolean(request?.isTemporary) });
}

function officialToolList(_request: ChatRequest): OfficialChatCompletionRequest['tools'] {
  return officialToolManifest(_request).map((tool) => ({
    ...tool,
    ...(tool.input_schema === undefined ? {} : { input_schema: cloneJson(tool.input_schema) }),
  }));
}

function officialToolManifest(request: ChatRequest): OfficialChatCompletionRequest['tools'] {
  const manifest = request.projectId ? defaultOfficialProjectToolManifest : defaultOfficialToolManifest;
  return manifest.map((tool) => cloneJson(tool));
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function firstNonEmptyString(...values: Array<string | null | undefined>) {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0)?.trim();
}

function firstUuidString(...values: Array<string | null | undefined>) {
  return values
    .map((value) => firstNonEmptyString(value))
    .find((value): value is string => typeof value === 'string' && uuidLikePattern.test(value));
}

const uuidLikePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function randomUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `00000000-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`;
}

function isAbortError(error: unknown, signal?: AbortSignal) {
  return Boolean(signal?.aborted || (error instanceof Error && error.name === 'AbortError'));
}
