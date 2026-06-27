import type { ChatResponseChunk } from '@maya/assistant-protocol/official';
import type {
  WorkspaceMessage,
  WorkspaceMessageErrorCode,
  WorkspaceStreamArtifact,
  WorkspaceStreamCitation,
  WorkspaceStreamCitationSource,
  WorkspaceStreamInteraction,
  WorkspaceStreamMessageLimit,
  WorkspaceStreamToolResult,
  WorkspaceStreamToolUse,
} from '@maya/assistant-ui/workspace';
import type { StoredMessage } from '../domainTypes';

export function toWorkspaceStreamToolUse(tool: NonNullable<ChatResponseChunk['tool_use']>): WorkspaceStreamToolUse {
  return {
    id: tool.id,
    name: tool.name,
    type: tool.type,
    input: tool.input,
    status: tool.status,
  };
}

export function toWorkspaceStreamToolResult(result: NonNullable<ChatResponseChunk['tool_result']>): WorkspaceStreamToolResult {
  return {
    name: result.name,
    toolUseId: result.tool_use_id,
    content: result.content,
    structuredContent: result.structured_content,
    meta: result.meta,
    isError: result.is_error,
  };
}

export function toWorkspaceStreamArtifact(artifact: NonNullable<ChatResponseChunk['artifact']>): WorkspaceStreamArtifact {
  return {
    id: artifact.id,
    title: artifact.title,
    artifactType: artifact.artifactType,
    version: artifact.version,
    preview: artifact.preview,
  };
}

export function toWorkspaceStreamInteraction(interaction: NonNullable<ChatResponseChunk['interaction']>): WorkspaceStreamInteraction {
  return {
    id: interaction.id,
    kind: interaction.kind,
    prompt: interaction.prompt,
    choices: interaction.choices.map((choice) => ({ id: choice.id, label: choice.label })),
  };
}

export function toWorkspaceStreamCitation(citation: NonNullable<ChatResponseChunk['citation']>): WorkspaceStreamCitation {
  const ended = citation.ended ?? citation.isEnded ?? citation.is_ended;

  return {
    id: citation.uuid,
    title: citation.title,
    url: citation.url,
    metadata: citation.metadata,
    sourceName: citation.origin_tool_name,
    sources: citation.sources?.map(toWorkspaceStreamCitationSource),
    ended,
    status: citation.status,
    blockIndex: citation.contentBlockIndex ?? citation.content_block_index,
    startIndex: citation.startIndex ?? citation.start_index,
    endIndex: citation.endIndex ?? citation.end_index,
  };
}

export function toWorkspaceStreamMessageLimit(limit: NonNullable<ChatResponseChunk['message_limit']>): WorkspaceStreamMessageLimit {
  return {
    kind: toWorkspaceMessageLimitKind(limit.type),
    claim: limit.representativeClaim,
    resetsAt: limit.resetsAt,
    remaining: limit.remaining,
    perModelLimit: limit.perModelLimit,
  };
}

export function toWorkspaceStopReason(reason: string | undefined) {
  if (reason === 'end_turn') return 'endTurn';
  if (reason === 'stop_sequence') return 'stopSequence';
  if (reason === 'max_tokens') return 'maxTokens';
  return reason;
}

export function toWorkspaceMessage(message: StoredMessage): WorkspaceMessage {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    status: message.status,
    attachments: message.attachments,
    privacy: message.privacy,
    feedback: message.feedback,
    readAloudAt: message.readAloudAt,
    versions: message.versions,
    activeVersionIndex: message.activeVersionIndex,
    errorCode: toWorkspaceMessageErrorCode(message.errorCode),
    retryAfterMs: message.retryAfterMs,
    recoverable: message.recoverable,
    streamTools: message.streamTools?.map(toWorkspaceStreamToolUse),
    streamToolResults: message.streamToolResults?.map(toWorkspaceStreamToolResult),
    streamArtifacts: message.streamArtifacts?.map(toWorkspaceStreamArtifact),
    streamInteraction: message.streamInteraction ? toWorkspaceStreamInteraction(message.streamInteraction) : undefined,
    streamCitations: message.streamCitations?.map(toWorkspaceStreamCitation),
    messageLimit: message.messageLimit ? toWorkspaceStreamMessageLimit(message.messageLimit) : undefined,
    stopReason: toWorkspaceStopReason(message.stopReason),
  };
}

function toWorkspaceStreamCitationSource(source: unknown): WorkspaceStreamCitationSource {
  const record = source && typeof source === 'object' && !Array.isArray(source) ? (source as Record<string, unknown>) : {};
  const id = firstString(record.uuid, record.id, record.source_id);
  const title = firstString(record.title, record.name, record.source_title);
  const url = firstString(record.url, record.uri, record.href);
  const sourceName = firstString(record.source_name, record.origin_tool_name, record.name);

  return {
    ...(id ? { id } : {}),
    ...(title ? { title } : {}),
    ...(url ? { url } : {}),
    ...(sourceName ? { sourceName } : {}),
    metadata: source,
  };
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function toWorkspaceMessageErrorCode(errorCode: string | undefined): WorkspaceMessageErrorCode | undefined {
  if (errorCode === 'provider_error') return 'providerError';
  if (errorCode === 'rate_limited') return 'rateLimited';
  if (errorCode === 'backend_error') return 'backendError';
  if (errorCode === 'malformed_stream') return 'malformedStream';
  if (errorCode === 'providerError' || errorCode === 'rateLimited' || errorCode === 'backendError' || errorCode === 'malformedStream') {
    return errorCode;
  }
  return undefined;
}

function toWorkspaceMessageLimitKind(kind: string) {
  return kind === 'within_limit' ? 'withinLimit' : kind;
}
