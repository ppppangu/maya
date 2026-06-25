import { officialAllowedRequestBody, officialExactRequestBody } from './requestBody.ts';

export {
  officialAuthStartKeys,
  officialAuthStartRequestBody,
  type OfficialAuthStartMethod,
  type OfficialAuthStartReceipt,
  type OfficialAuthStartRequest,
  type OfficialAuthStartResponsePayload,
} from './auth.ts';

export interface ChatRequest {
  conversationId?: string;
  parentMessageId?: string;
  currentLeafMessageId?: string;
  projectId?: string;
  isTemporary?: boolean;
  model: string;
  prompt: string;
  client?: ChatClientContext;
  request?: ChatRequestContext;
  rendering?: ChatRenderingContext;
  attachments?: Array<{
    id: string;
    name: string;
    mimeType: string;
    size: number;
    encoding?: 'metadata' | 'text' | 'base64';
    contentPreview?: string;
    contentDigest?: string;
  }>;
  options?: {
    webSearch?: boolean;
    research?: boolean;
    effort?: 'default' | 'max';
    privacy?: ChatPrivacySnapshot;
  };
}

export interface OfficialChatCompletionRequest {
  prompt: string;
  timezone: string;
  locale: string;
  model: string;
  effort?: 'default' | 'max';
  thinking_mode: 'off';
  tools: Array<{
    name: string;
    type?: string;
    description?: string;
    input_schema?: unknown;
    integration_name?: string;
    is_mcp_app?: boolean;
  }>;
  turn_message_uuids: {
    human_message_uuid: string;
    assistant_message_uuid: string;
  };
  attachments: NonNullable<ChatRequest['attachments']>;
  files: unknown[];
  sync_sources: unknown[];
  rendering_mode: 'messages';
  create_conversation_params: {
    name: string;
    model: string;
    include_conversation_preferences: boolean;
    paprika_mode: null;
    compass_mode: null;
    tool_search_mode: 'auto' | 'off';
    is_temporary: boolean;
    enabled_imagine: boolean;
    project_uuid?: string;
  };
}

export const officialChatCompletionKeys = [
  'prompt',
  'timezone',
  'locale',
  'model',
  'effort',
  'thinking_mode',
  'tools',
  'turn_message_uuids',
  'attachments',
  'files',
  'sync_sources',
  'rendering_mode',
  'create_conversation_params',
] as const;

export const officialChatCompletionCreateConversationKeys = [
  'name',
  'model',
  'include_conversation_preferences',
  'paprika_mode',
  'compass_mode',
  'tool_search_mode',
  'is_temporary',
  'enabled_imagine',
  'project_uuid',
] as const;

export const officialChatCompletionFollowupKeys = [
  'prompt',
  'parent_message_uuid',
  'timezone',
  'locale',
  'model',
  'effort',
  'thinking_mode',
  'tools',
  'turn_message_uuids',
  'attachments',
  'files',
  'sync_sources',
  'rendering_mode',
] as const;

export interface OfficialChatCompletionFollowupRequest extends Omit<OfficialChatCompletionRequest, 'create_conversation_params'> {
  parent_message_uuid: string;
  create_conversation_params?: never;
}

export interface OfficialChatCompletionRequestBodyOptions {
  allowUnsupportedModelForNegativeTest?: boolean;
  requireProjectUuid?: boolean;
}

export function officialChatCompletionFollowupRequestBody(
  body: OfficialChatCompletionFollowupRequest,
): OfficialChatCompletionFollowupRequest {
  officialExactRequestBody('Chat completion follow-up request', body, officialChatCompletionFollowupKeys);
  if (typeof body.parent_message_uuid !== 'string' || !body.parent_message_uuid.trim()) {
    throw new Error('Chat completion follow-up request parent_message_uuid is required');
  }
  return body;
}

export function officialChatCompletionRequestBody(
  body: OfficialChatCompletionRequest,
  options: OfficialChatCompletionRequestBodyOptions = {},
): OfficialChatCompletionRequest {
  officialExactRequestBody('Chat completion request', body, officialChatCompletionKeys);

  if (body.create_conversation_params?.model !== body.model) {
    throw new Error('Chat completion request create_conversation_params.model must match model');
  }

  const officialClaudeModelIdSet = new Set(defaultClaudeModels.map((model) => model.id));
  if (!options.allowUnsupportedModelForNegativeTest && !officialClaudeModelIdSet.has(body.model)) {
    throw new Error(`Chat completion request uses unknown model: ${String(body.model)}`);
  }
  if (options.allowUnsupportedModelForNegativeTest && officialClaudeModelIdSet.has(body.model)) {
    throw new Error(`Chat completion negative request used known model: ${String(body.model)}`);
  }

  const requiredCreateConversationKeys = options.requireProjectUuid
    ? officialChatCompletionCreateConversationKeys
    : officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid');
  officialExactRequestBody(
    'Chat completion create_conversation_params request',
    body.create_conversation_params,
    requiredCreateConversationKeys,
  );

  return body;
}

export interface ChatClientContext {
  app: 'assistant-web';
  route: 'anonymous' | 'chat' | 'code' | 'design' | 'project';
  locale: string;
  timezone: string;
  viewport?: {
    width: number;
    height: number;
    pixelRatio: number;
  };
}

export interface ChatRequestContext {
  id: string;
  assistantMessageId?: string;
  createdAt: string;
  source: 'composer' | 'retry';
  parentMessageId?: string;
  currentLeafMessageId?: string;
}

export interface ChatRenderingContext {
  mode: 'chat' | 'code' | 'design';
  responseFormat: 'markdown';
  artifacts: 'auto' | 'disabled';
}

export interface ChatPrivacySnapshot {
  dataTrainingEnabled: boolean;
  retentionDays: number;
  attachmentCount: number;
  submittedAt: string;
}

export const officialChatStreamEventTypes = [
  'conversation_ready',
  'message_start',
  'content_block_start',
  'content_block_delta',
  'content_block_stop',
  'message_delta',
  'message_limit',
  'message_stop',
  'error',
] as const;

export type ChatStreamEventType = (typeof officialChatStreamEventTypes)[number];
export const officialChatStreamInitialEventTypes = ['conversation_ready', 'message_start'] as const satisfies readonly ChatStreamEventType[];
export type ChatStreamInitialEventType = (typeof officialChatStreamInitialEventTypes)[number];
export const officialChatStreamContentBlockEventTypes = ['content_block_start', 'content_block_delta', 'content_block_stop'] as const satisfies readonly ChatStreamEventType[];
export type ChatStreamContentBlockEventType = (typeof officialChatStreamContentBlockEventTypes)[number];
export const officialChatStreamTerminalEventTypes = ['message_stop', 'error'] as const satisfies readonly ChatStreamEventType[];
export type ChatStreamTerminalEventType = (typeof officialChatStreamTerminalEventTypes)[number];
export const officialChatStreamStopReasons = ['end_turn', 'stop_sequence', 'max_tokens', 'error'] as const;
export type ChatStreamStopReason = (typeof officialChatStreamStopReasons)[number];
export const officialChatStreamContentBlockTypes = ['text', 'tool_use', 'tool_result'] as const;
export type ChatStreamContentBlockType = (typeof officialChatStreamContentBlockTypes)[number];
export const officialChatStreamDeltaTypes = ['text_delta', 'input_json_delta', 'citation_start_delta', 'citation_end_delta'] as const;
export type ChatStreamDeltaType = (typeof officialChatStreamDeltaTypes)[number];
export const officialChatStreamErrorCodes = ['provider_error', 'rate_limited', 'backend_error', 'malformed_stream'] as const;
export type ChatStreamErrorCode = (typeof officialChatStreamErrorCodes)[number];

export interface ChatStreamMessageStartPayload {
  type: 'message';
  id: string;
  uuid: string;
  role: 'assistant';
  model: string;
  content: unknown[];
  stop_reason: ChatStreamStopReason | null;
  stop_sequence: string | null;
  stop_details?: unknown;
  parent_uuid?: string | null;
  trace_id?: string;
  request_id?: string;
}

export interface OfficialChatStreamMessageStartPayload {
  type: 'message';
  id: string;
  uuid: string;
  role: 'assistant';
  model: string;
  content: unknown[];
  stop_reason: ChatStreamStopReason | null;
  stop_sequence: string | null;
  stop_details?: unknown;
  parent_uuid?: string | null;
  trace_id?: string;
  request_id?: string;
}

export interface ChatStreamCitationPayload {
  uuid: string;
  title?: string;
  url?: string;
  metadata?: unknown;
  origin_tool_name?: string;
  sources?: unknown[];
}

export interface OfficialChatStreamCitationPayload {
  uuid: string;
  title?: string;
  url?: string;
  metadata?: unknown;
  origin_tool_name?: string;
  sources?: unknown[];
}

export interface ChatStreamLimitWindowPayload {
  status: 'within_limit' | 'limited' | 'unavailable' | string;
  resets_at?: number | null;
  utilization?: number | null;
}

export interface OfficialChatStreamLimitWindowPayload {
  status: 'within_limit' | 'limited' | 'unavailable' | string;
  resets_at?: number | null;
  utilization?: number | null;
}

export interface ChatStreamResolvedLimitPayload {
  status: 'ok' | 'limited' | string;
  limit?: {
    kind?: string;
    group?: string;
    percent?: number;
    severity?: 'normal' | 'warning' | 'critical' | string;
    resets_at?: string | null;
    scope?: string | null;
    is_active?: boolean;
  } | null;
  spend?: unknown;
  disabled_reason?: string | null;
  notice?: unknown;
}

export interface OfficialChatStreamResolvedLimitPayload {
  status: 'ok' | 'limited' | string;
  limit?: {
    kind?: string;
    group?: string;
    percent?: number;
    severity?: 'normal' | 'warning' | 'critical' | string;
    resets_at?: string | null;
    scope?: string | null;
    is_active?: boolean;
  } | null;
  spend?: unknown;
  disabled_reason?: string | null;
  notice?: unknown;
}

export interface ChatStreamMessageLimitPayload {
  type: 'within_limit' | 'model' | string;
  representativeClaim?: string;
  overageDisabledReason?: string | null;
  overageInUse?: boolean;
  windows?: Record<string, ChatStreamLimitWindowPayload> | unknown[];
  resolved?: ChatStreamResolvedLimitPayload | boolean;
  resetsAt?: string | null;
  remaining?: number | null;
  perModelLimit?: boolean;
}

export interface OfficialChatStreamMessageLimitPayload {
  type: 'within_limit' | 'model' | string;
  representativeClaim?: string;
  overageDisabledReason?: string | null;
  overageInUse?: boolean;
  windows?: Record<string, OfficialChatStreamLimitWindowPayload> | unknown[];
  resolved?: OfficialChatStreamResolvedLimitPayload | boolean;
  resetsAt?: string | null;
  remaining?: number | null;
  perModelLimit?: boolean;
}

export type ChatStreamContentBlockPayload =
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: Extract<ChatStreamContentBlockType, 'text'>;
      text: string;
      citations?: unknown[];
    }
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: Extract<ChatStreamContentBlockType, 'tool_use'>;
      id: string;
      name: string;
      input?: unknown;
      display_content?: unknown;
      approval_key?: string | null;
      approval_key_legacy?: string | null;
      approval_options?: unknown;
      context?: unknown;
      icon_name?: string | null;
      integration_icon_url?: string | null;
      integration_name?: string | null;
      is_mcp_app?: boolean;
      mcp_server_url?: string | null;
      message?: string | null;
    }
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: Extract<ChatStreamContentBlockType, 'tool_result'>;
      tool_use_id: string;
      name?: string;
      content?: unknown;
      display_content?: unknown;
      structured_content?: unknown;
      meta?: unknown;
      is_error?: boolean;
      icon_name?: string | null;
      integration_icon_url?: string | null;
      integration_name?: string | null;
      mcp_server_url?: string | null;
      message?: string | null;
    };

export type OfficialChatStreamContentBlockPayload =
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: 'text';
      text: string;
      citations?: unknown[];
    }
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: 'tool_use';
      id: string;
      name: string;
      input?: unknown;
      display_content?: unknown;
      approval_key?: string | null;
      approval_key_legacy?: string | null;
      approval_options?: unknown;
      context?: unknown;
      icon_name?: string | null;
      integration_icon_url?: string | null;
      integration_name?: string | null;
      is_mcp_app?: boolean;
      mcp_server_url?: string | null;
      message?: string | null;
    }
  | {
      start_timestamp?: string;
      stop_timestamp?: string | null;
      flags?: string[] | null;
      type: 'tool_result';
      tool_use_id: string;
      name?: string;
      content?: unknown;
      display_content?: unknown;
      structured_content?: unknown;
      meta?: unknown;
      is_error?: boolean;
      icon_name?: string | null;
      integration_icon_url?: string | null;
      integration_name?: string | null;
      mcp_server_url?: string | null;
      message?: string | null;
    };

export type ChatStreamContentBlockDeltaPayload =
  | {
      type: Extract<ChatStreamDeltaType, 'text_delta'>;
      text?: string;
    }
  | {
      type: Extract<ChatStreamDeltaType, 'input_json_delta'>;
      partial_json?: string;
    }
  | {
      type: Extract<ChatStreamDeltaType, 'citation_start_delta'>;
      citation?: ChatStreamCitationPayload;
    }
  | {
      type: Extract<ChatStreamDeltaType, 'citation_end_delta'>;
      citation_uuid?: string;
      citation?: ChatStreamCitationPayload;
    };

export interface ChatStreamMessageDeltaPayload {
  stop_reason?: ChatStreamStopReason;
  stop_sequence?: string | null;
  stop_details?: unknown;
}

export type ChatStreamDeltaPayload = ChatStreamContentBlockDeltaPayload | ChatStreamMessageDeltaPayload;

export type OfficialChatStreamContentBlockDeltaPayload =
  | {
      type: 'text_delta';
      text?: string;
    }
  | {
      type: 'input_json_delta';
      partial_json?: string;
    }
  | {
      type: 'citation_start_delta';
      citation?: OfficialChatStreamCitationPayload;
    }
  | {
      type: 'citation_end_delta';
      citation_uuid?: string;
      citation?: OfficialChatStreamCitationPayload;
    };

export interface OfficialChatStreamMessageDeltaPayload {
  stop_reason?: ChatStreamStopReason;
  stop_sequence?: string | null;
  stop_details?: unknown;
}

export function chatStreamContentBlockDelta(delta: ChatStreamDeltaPayload | undefined): ChatStreamContentBlockDeltaPayload | undefined {
  if (!delta || !('type' in delta) || !delta.type) return undefined;
  return officialChatStreamDeltaTypes.includes(delta.type) ? delta : undefined;
}

export function chatStreamMessageDelta(delta: ChatStreamDeltaPayload | undefined): ChatStreamMessageDeltaPayload | undefined {
  if (!delta || 'type' in delta) return undefined;
  return delta;
}

export function chatStreamContentBlockDeltaText(chunk: ChatResponseChunk): string | undefined {
  const delta = chatStreamContentBlockDelta(chunk.delta);
  return delta?.type === 'text_delta' ? delta.text : undefined;
}

export function chatStreamMessageStopReason(chunk: ChatResponseChunk): ChatStreamStopReason | undefined {
  return chatStreamMessageDelta(chunk.delta)?.stop_reason;
}

export interface ChatStreamUsagePayload {
  inputTokens?: number;
  outputTokens?: number;
}

export interface OfficialChatStreamUsagePayload {
  inputTokens?: number;
  outputTokens?: number;
}

export type ChatMockStreamScenario =
  | 'simple'
  | 'web_search_tool'
  | 'artifact_widget'
  | 'user_choice'
  | 'mermaid_code_table'
  | 'stop'
  | 'rate_limit'
  | 'retry_version';

export const chatMockStreamScenarios = [
  'simple',
  'web_search_tool',
  'artifact_widget',
  'user_choice',
  'mermaid_code_table',
  'stop',
  'rate_limit',
  'retry_version',
] as const satisfies readonly ChatMockStreamScenario[];

export interface ChatEvidenceScenarioDefinition {
  actionId: string;
  coverageRowId: string;
  scenario: ChatMockStreamScenario;
  mockCapture?: boolean;
  requiresTranscriptSurface?: boolean;
  officialEvidenceIds?: readonly string[];
  additionalEvidenceIds?: readonly string[];
  text?: boolean;
  toolName?: string;
  artifact?: boolean;
  interaction?: boolean;
  mermaidCodeTable?: boolean;
  stopReason?: ChatStreamStopReason;
  rateLimitError?: boolean;
  retryAfterMs?: number;
  retry?: boolean;
}

export interface ChatMockCreateConversationOptions {
  tool_search_mode: 'auto' | 'off';
  enabled_imagine: boolean;
}

export interface ChatMockExpectedCards {
  tool: boolean;
  artifact: boolean;
  choice: boolean;
  mermaid: boolean;
  code: boolean;
  table: boolean;
  limit: true;
  stop: boolean;
  error: boolean;
}

export const officialChatEvidenceScenarios: readonly ChatEvidenceScenarioDefinition[] = [
  {
    actionId: 'chat-artifact-widget',
    coverageRowId: 'chat-artifact-widget',
    scenario: 'artifact_widget',
    mockCapture: true,
    requiresTranscriptSurface: true,
    artifact: true,
  },
  {
    actionId: 'chat-attachment',
    coverageRowId: 'chat-attachment',
    scenario: 'simple',
    text: true,
  },
  {
    actionId: 'chat-error-limit-rate-limit',
    coverageRowId: 'chat-error-limit',
    scenario: 'rate_limit',
    mockCapture: true,
    requiresTranscriptSurface: true,
    rateLimitError: true,
    retryAfterMs: 120000,
  },
  {
    actionId: 'chat-mermaid-code-table',
    coverageRowId: 'chat-mermaid-code-table',
    scenario: 'mermaid_code_table',
    mockCapture: true,
    requiresTranscriptSurface: true,
    officialEvidenceIds: ['official-live-chat-mermaid-code-table-chrome-2026-06-23'],
    mermaidCodeTable: true,
  },
  {
    actionId: 'chat-message-actions',
    coverageRowId: 'chat-message-actions',
    scenario: 'retry_version',
    retry: true,
  },
  {
    actionId: 'chat-simple',
    coverageRowId: 'chat-simple',
    scenario: 'simple',
    mockCapture: true,
    requiresTranscriptSurface: true,
    officialEvidenceIds: ['official-live-chat-sidebar-chrome-2026-06-23', 'official-live-chat-simple-chrome-2026-06-23'],
    additionalEvidenceIds: ['chat-browser-smoke'],
    text: true,
  },
  {
    actionId: 'chat-stop-retry-stop',
    coverageRowId: 'chat-stop-retry',
    scenario: 'stop',
    mockCapture: true,
    requiresTranscriptSurface: true,
    stopReason: 'max_tokens',
  },
  {
    actionId: 'chat-stop-retry-version',
    coverageRowId: 'chat-stop-retry',
    scenario: 'retry_version',
    mockCapture: true,
    requiresTranscriptSurface: true,
    retry: true,
  },
  {
    actionId: 'chat-user-choice',
    coverageRowId: 'chat-user-choice',
    scenario: 'user_choice',
    mockCapture: true,
    requiresTranscriptSurface: true,
    interaction: true,
  },
  {
    actionId: 'chat-web-search-tool',
    coverageRowId: 'chat-web-search-tool',
    scenario: 'web_search_tool',
    mockCapture: true,
    requiresTranscriptSurface: true,
    officialEvidenceIds: ['official-live-chat-web-search-chrome-2026-06-23'],
    toolName: 'web_search',
  },
  {
    actionId: 'sharing',
    coverageRowId: 'sharing',
    scenario: 'simple',
    text: true,
  },
];

export const chatEvidenceScenarioByActionId = buildChatEvidenceScenarioByActionId(officialChatEvidenceScenarios);
export const chatMockEvidenceScenarioByScenario = buildChatMockEvidenceScenarioByScenario(officialChatEvidenceScenarios);
export const chatMockScenarioEvidenceMap = buildChatMockScenarioEvidenceMap(officialChatEvidenceScenarios);
export const chatCoverageEvidenceByRowId = buildChatCoverageEvidenceByRowId(officialChatEvidenceScenarios);

const chatMockStreamScenarioSet = new Set<string>(chatMockStreamScenarios);

export function isChatMockStreamScenario(value: string | undefined): value is ChatMockStreamScenario {
  return typeof value === 'string' && chatMockStreamScenarioSet.has(value);
}

export function chatMockCreateConversationOptionsForScenario(scenario: ChatMockStreamScenario): ChatMockCreateConversationOptions {
  const definition = chatMockEvidenceScenarioByScenario[scenario];
  return {
    tool_search_mode: definition.toolName === 'web_search' ? 'auto' : 'off',
    enabled_imagine: definition.artifact === true,
  };
}

export function chatMockExpectedCardsForScenario(scenario: ChatMockStreamScenario): ChatMockExpectedCards {
  const definition = chatMockEvidenceScenarioByScenario[scenario];
  return {
    tool: Boolean(definition.toolName),
    artifact: Boolean(definition.artifact),
    choice: Boolean(definition.interaction),
    mermaid: Boolean(definition.mermaidCodeTable),
    code: Boolean(definition.mermaidCodeTable),
    table: Boolean(definition.mermaidCodeTable),
    limit: true,
    stop: Boolean(definition.stopReason),
    error: Boolean(definition.rateLimitError),
  };
}

function buildChatEvidenceScenarioByActionId(definitions: readonly ChatEvidenceScenarioDefinition[]) {
  const map: Record<string, ChatEvidenceScenarioDefinition> = {};
  for (const definition of definitions) {
    if (map[definition.actionId]) throw new Error(`Duplicate Chat evidence action id: ${definition.actionId}`);
    map[definition.actionId] = definition;
  }
  return Object.freeze(map);
}

function buildChatMockEvidenceScenarioByScenario(definitions: readonly ChatEvidenceScenarioDefinition[]) {
  const map = {} as Record<ChatMockStreamScenario, ChatEvidenceScenarioDefinition>;
  const seen = new Set<ChatMockStreamScenario>();

  for (const definition of definitions) {
    if (!definition.mockCapture) continue;
    if (seen.has(definition.scenario)) {
      throw new Error(`Duplicate Chat mock capture scenario: ${definition.scenario}`);
    }
    seen.add(definition.scenario);
    map[definition.scenario] = definition;
  }

  const missingScenarios = chatMockStreamScenarios.filter((scenario) => !seen.has(scenario));
  if (missingScenarios.length) {
    throw new Error(`Missing Chat mock capture scenario definitions: ${missingScenarios.join(', ')}`);
  }

  return Object.freeze(map);
}

function buildChatMockScenarioEvidenceMap(definitions: readonly ChatEvidenceScenarioDefinition[]) {
  const map = {} as Record<ChatMockStreamScenario, string>;
  const seen = new Set<ChatMockStreamScenario>();

  for (const definition of definitions) {
    if (!definition.mockCapture) continue;
    if (seen.has(definition.scenario)) {
      throw new Error(`Duplicate Chat mock capture scenario: ${definition.scenario}`);
    }
    seen.add(definition.scenario);
    map[definition.scenario] = definition.actionId;
  }

  const missingScenarios = chatMockStreamScenarios.filter((scenario) => !seen.has(scenario));
  if (missingScenarios.length) {
    throw new Error(`Missing Chat mock capture evidence mappings: ${missingScenarios.join(', ')}`);
  }

  return Object.freeze(map);
}

function buildChatCoverageEvidenceByRowId(definitions: readonly ChatEvidenceScenarioDefinition[]) {
  const map: Record<string, string[]> = {};
  for (const definition of definitions) {
    const evidenceIds = map[definition.coverageRowId] ?? [];
    for (const evidenceId of [definition.actionId, ...(definition.officialEvidenceIds ?? []), ...(definition.additionalEvidenceIds ?? [])]) {
      if (!evidenceIds.includes(evidenceId)) evidenceIds.push(evidenceId);
    }
    map[definition.coverageRowId] = evidenceIds;
  }

  return Object.freeze(
    Object.fromEntries(Object.entries(map).map(([rowId, evidenceIds]) => [rowId, Object.freeze(evidenceIds)])),
  ) as Record<string, readonly string[]>;
}

export interface ChatResponseChunk {
  type: ChatStreamEventType;
  conversationId?: string;
  requestId?: string;
  messageId?: string;
  model?: string;
  createdAt?: string;
  message?: ChatStreamMessageStartPayload;
  discarded_parent_message_uuid?: string | null;
  index?: number;
  contentBlockIndex?: number;
  content_block?: ChatStreamContentBlockPayload;
  delta?: ChatStreamDeltaPayload;
  citation?: ChatStreamCitation;
  stop_timestamp?: string;
  usage?: ChatStreamUsagePayload;
  metadata?: Record<string, unknown>;
  tool_use?: {
    id: string;
    name: string;
    type?: string;
      input?: unknown;
      status?: 'pending' | 'running' | 'complete' | 'error';
  };
  tool_result?: {
    name: string;
    tool_use_id?: string;
    content?: unknown;
    structured_content?: unknown;
    meta?: unknown;
    is_error?: boolean;
  };
  artifact?: {
    id: string;
    title: string;
    artifactType: 'document' | 'code' | 'canvas';
    version?: number;
    preview?: string;
  };
  interaction?: {
    id: string;
    kind: 'choice';
    prompt: string;
    choices: Array<{
      id: string;
      label: string;
    }>;
  };
  message_limit?: ChatStreamMessageLimitPayload;
  error?: string;
  code?: ChatStreamErrorCode;
  retryAfterMs?: number;
  recoverable?: boolean;
}

export type ChatStreamToolUse = NonNullable<ChatResponseChunk['tool_use']>;
export type ChatStreamToolResult = NonNullable<ChatResponseChunk['tool_result']>;
export type ChatStreamArtifact = NonNullable<ChatResponseChunk['artifact']>;
export type ChatStreamInteraction = NonNullable<ChatResponseChunk['interaction']>;
export type ChatStreamMessageLimit = ChatStreamMessageLimitPayload;
export type ChatStreamCitation = ChatStreamCitationPayload & {
  ended?: boolean;
  isEnded?: boolean;
  is_ended?: boolean;
  status?: 'started' | 'complete' | 'ended' | string;
  contentBlockIndex?: number;
  content_block_index?: number;
  startIndex?: number;
  start_index?: number;
  endIndex?: number;
  end_index?: number;
};

export interface StoredMessageContentBlock {
  index?: number;
  type: string;
  text?: string;
  partial_json?: string;
  content_block?: ChatStreamContentBlockPayload;
  tool_use?: ChatStreamToolUse;
  tool_result?: ChatStreamToolResult;
  artifact?: ChatStreamArtifact;
  interaction?: ChatStreamInteraction;
  message_limit?: ChatStreamMessageLimit;
  citations?: ChatStreamCitation[];
  stop_reason?: ChatStreamStopReason;
}

export type OfficialChatStreamPayload =
  | { type: 'conversation_ready' }
  | {
      type: 'message_start';
      message?: OfficialChatStreamMessageStartPayload;
      discarded_parent_message_uuid?: string | null;
    }
  | {
      type: 'content_block_start';
      index: number;
      content_block?: OfficialChatStreamContentBlockPayload;
    }
  | {
      type: 'content_block_delta';
      index: number;
      delta?: OfficialChatStreamContentBlockDeltaPayload;
    }
  | {
      type: 'content_block_stop';
      index: number;
      stop_timestamp?: string;
    }
  | {
      type: 'message_delta';
      delta?: OfficialChatStreamMessageDeltaPayload;
      usage?: OfficialChatStreamUsagePayload;
    }
  | {
      type: 'message_limit';
      message_limit?: OfficialChatStreamMessageLimitPayload;
    }
  | { type: 'message_stop' }
  | {
      type: 'error';
      error?: string;
      code?: ChatStreamErrorCode;
      retryAfterMs?: number;
      recoverable?: boolean;
      message_limit?: OfficialChatStreamMessageLimitPayload;
    };

export interface OfficialChatStreamChunkOptions {
  conversationId?: string;
  requestId?: string;
}

export function officialChatStreamPayloadBody(value: unknown): OfficialChatStreamPayload {
  if (!isRecord(value)) {
    throw new Error('Official chat stream payload must be an object');
  }

  const type = value.type;
  if (!isOfficialChatStreamEventType(type)) {
    throw new Error(`Official chat stream payload has unsupported type: ${String(type)}`);
  }

  if (isOfficialChatStreamContentBlockEventType(type) && !Number.isInteger(value.index)) {
    throw new Error(`Official chat stream ${type} payload requires numeric index`);
  }

  return value as OfficialChatStreamPayload;
}

export function officialChatStreamPayload(chunk: ChatResponseChunk): OfficialChatStreamPayload {
  const index = officialChunkIndex(chunk);
  switch (chunk.type) {
    case 'conversation_ready':
      return { type: 'conversation_ready' };
    case 'message_start':
      return compactObject({
        type: 'message_start',
        message: chunk.message ?? officialMessageFromChunk(chunk),
        discarded_parent_message_uuid: chunk.discarded_parent_message_uuid,
      });
    case 'content_block_start':
      return compactObject({
        type: 'content_block_start',
        index,
        content_block: officialContentBlockFromChunk(chunk.content_block),
      });
    case 'content_block_delta':
      return compactObject({
        type: 'content_block_delta',
        index,
        delta: officialContentBlockDeltaFromChunk(chunk.delta),
      });
    case 'content_block_stop':
      return compactObject({
        type: 'content_block_stop',
        index,
        stop_timestamp: chunk.stop_timestamp,
      });
    case 'message_delta':
      return compactObject({
        type: 'message_delta',
        delta: officialMessageDeltaFromChunk(chunk.delta),
        usage: chunk.usage,
      });
    case 'message_limit':
      return compactObject({
        type: 'message_limit',
        message_limit: chunk.message_limit,
      });
    case 'message_stop':
      return { type: 'message_stop' };
    case 'error':
      return compactObject({
        type: 'error',
        error: chunk.error,
        code: chunk.code,
        retryAfterMs: chunk.retryAfterMs,
        recoverable: chunk.recoverable,
        message_limit: chunk.message_limit,
      });
  }
}

function officialContentBlockDeltaFromChunk(delta: ChatResponseChunk['delta']): OfficialChatStreamContentBlockDeltaPayload | undefined {
  const contentBlockDelta = chatStreamContentBlockDelta(delta);
  if (!contentBlockDelta) return undefined;

  if (contentBlockDelta.type === 'text_delta') {
    return compactObject({
      type: 'text_delta',
      text: contentBlockDelta.text,
    });
  }

  if (contentBlockDelta.type === 'input_json_delta') {
    return compactObject({
      type: 'input_json_delta',
      partial_json: contentBlockDelta.partial_json,
    });
  }

  if (contentBlockDelta.type === 'citation_start_delta') {
    return compactObject({
      type: 'citation_start_delta',
      citation: officialCitationFromChunk(contentBlockDelta.citation),
    });
  }

  return compactObject({
    type: 'citation_end_delta',
    citation_uuid: contentBlockDelta.citation_uuid,
    citation: officialCitationFromChunk(contentBlockDelta.citation),
  });
}

function officialMessageDeltaFromChunk(delta: ChatResponseChunk['delta']): OfficialChatStreamMessageDeltaPayload | undefined {
  const messageDelta = chatStreamMessageDelta(delta);
  if (!messageDelta) return undefined;
  return compactObject({
    stop_reason: messageDelta.stop_reason,
    stop_sequence: messageDelta.stop_sequence,
    stop_details: messageDelta.stop_details,
  });
}

function officialContentBlockFromChunk(
  contentBlock: ChatStreamContentBlockPayload | undefined,
): OfficialChatStreamContentBlockPayload | undefined {
  if (!contentBlock) return undefined;

  if (contentBlock.type === 'text') {
    return compactObject({
      start_timestamp: contentBlock.start_timestamp,
      stop_timestamp: contentBlock.stop_timestamp,
      flags: contentBlock.flags,
      type: 'text',
      text: contentBlock.text,
      citations: contentBlock.citations,
    });
  }

  if (contentBlock.type === 'tool_use') {
    return compactObject({
      start_timestamp: contentBlock.start_timestamp,
      stop_timestamp: contentBlock.stop_timestamp,
      flags: contentBlock.flags,
      type: 'tool_use',
      id: contentBlock.id,
      name: contentBlock.name,
      input: contentBlock.input,
      display_content: contentBlock.display_content,
      approval_key: contentBlock.approval_key,
      approval_key_legacy: contentBlock.approval_key_legacy,
      approval_options: contentBlock.approval_options,
      context: contentBlock.context,
      icon_name: contentBlock.icon_name,
      integration_icon_url: contentBlock.integration_icon_url,
      integration_name: contentBlock.integration_name,
      is_mcp_app: contentBlock.is_mcp_app,
      mcp_server_url: contentBlock.mcp_server_url,
      message: contentBlock.message,
    });
  }

  return compactObject({
    start_timestamp: contentBlock.start_timestamp,
    stop_timestamp: contentBlock.stop_timestamp,
    flags: contentBlock.flags,
    type: 'tool_result',
    tool_use_id: contentBlock.tool_use_id,
    name: contentBlock.name,
    content: contentBlock.content,
    display_content: contentBlock.display_content,
    structured_content: contentBlock.structured_content,
    meta: contentBlock.meta,
    is_error: contentBlock.is_error,
    icon_name: contentBlock.icon_name,
    integration_icon_url: contentBlock.integration_icon_url,
    integration_name: contentBlock.integration_name,
    mcp_server_url: contentBlock.mcp_server_url,
    message: contentBlock.message,
  });
}

function officialCitationFromChunk(citation: ChatStreamCitationPayload | undefined): OfficialChatStreamCitationPayload | undefined {
  if (!citation) return undefined;

  return compactObject({
    uuid: citation.uuid,
    title: citation.title,
    url: citation.url,
    metadata: citation.metadata,
    origin_tool_name: citation.origin_tool_name,
    sources: citation.sources,
  });
}

export function chatStreamChunkFromOfficialPayload(
  payload: OfficialChatStreamPayload,
  options: OfficialChatStreamChunkOptions = {},
): ChatResponseChunk {
  const base = officialPayloadBaseChunk(payload, options);

  if (payload.type === 'message_start') {
    return compactObject({
      ...base,
      message: payload.message,
      discarded_parent_message_uuid: payload.discarded_parent_message_uuid,
    });
  }

  if (payload.type === 'content_block_start') {
    const contentBlockBase = compactObject({
      ...base,
      index: payload.index,
      contentBlockIndex: payload.index,
      content_block: payload.content_block,
    });

    if (payload.content_block?.type === 'tool_use') {
      return {
        ...contentBlockBase,
        tool_use: {
          id: payload.content_block.id,
          name: payload.content_block.name,
          type: payload.content_block.name,
          input: payload.content_block.input,
          status: 'running',
        },
      };
    }

    if (payload.content_block?.type === 'tool_result') {
      return {
        ...contentBlockBase,
        tool_result: {
          name: payload.content_block.name ?? 'tool_result',
          tool_use_id: payload.content_block.tool_use_id,
          content: payload.content_block.content,
          structured_content: payload.content_block.structured_content,
          meta: payload.content_block.meta,
          is_error: payload.content_block.is_error,
        },
        tool_use: payload.content_block.name
          ? {
              id: payload.content_block.tool_use_id,
              name: payload.content_block.name,
              type: payload.content_block.name,
              status: payload.content_block.is_error ? 'error' : 'complete',
            }
          : undefined,
      };
    }

    return contentBlockBase;
  }

  if (payload.type === 'content_block_delta' && payload.delta?.type === 'citation_start_delta' && payload.delta.citation) {
    return {
      ...base,
      index: payload.index,
      contentBlockIndex: payload.index,
      delta: payload.delta,
      citation: {
        ...payload.delta.citation,
        status: 'started',
        contentBlockIndex: payload.index,
      },
    };
  }

  if (payload.type === 'content_block_delta' && payload.delta?.type === 'citation_end_delta') {
    const citationUuid = payload.delta.citation_uuid ?? payload.delta.citation?.uuid;
    return compactObject({
      ...base,
      index: payload.index,
      contentBlockIndex: payload.index,
      delta: payload.delta,
      citation: citationUuid
        ? {
            ...(payload.delta.citation ?? {}),
            uuid: citationUuid,
            ended: true,
            isEnded: true,
            is_ended: true,
            status: 'complete',
            contentBlockIndex: payload.index,
            endIndex: payload.index,
          }
        : undefined,
    });
  }

  if (payload.type === 'content_block_delta') {
    return compactObject({
      ...base,
      index: payload.index,
      contentBlockIndex: payload.index,
      delta: payload.delta,
    });
  }

  if (payload.type === 'content_block_stop') {
    return compactObject({
      ...base,
      index: payload.index,
      contentBlockIndex: payload.index,
      stop_timestamp: payload.stop_timestamp,
    });
  }

  if (payload.type === 'message_delta') {
    return compactObject({
      ...base,
      delta: payload.delta,
      usage: payload.usage,
    });
  }

  if (payload.type === 'message_limit') {
    return compactObject({
      ...base,
      message_limit: payload.message_limit,
    });
  }

  if (payload.type === 'error') {
    return compactObject({
      ...base,
      error: payload.error,
      code: payload.code,
      retryAfterMs: payload.retryAfterMs,
      recoverable: payload.recoverable,
      message_limit: payload.message_limit,
    });
  }

  return base;
}

function officialPayloadBaseChunk(payload: OfficialChatStreamPayload, options: OfficialChatStreamChunkOptions): ChatResponseChunk {
  const message = payload.type === 'message_start' ? payload.message : undefined;
  return compactObject({
    type: payload.type,
    conversationId: options.conversationId,
    requestId: message?.request_id ?? options.requestId,
    messageId: message?.uuid ?? message?.id,
    model: message?.model,
  });
}

function officialMessageFromChunk(chunk: ChatResponseChunk): OfficialChatStreamMessageStartPayload {
  const messageUuid = chunk.messageId ?? chunk.requestId ?? `msg_${Date.now().toString(36)}`;
  return {
    type: 'message',
    id: messageUuid,
    uuid: messageUuid,
    role: 'assistant',
    model: chunk.model ?? 'claude-opus-4-8',
    content: [],
    stop_reason: null,
    stop_sequence: null,
    stop_details: null,
    parent_uuid: null,
    trace_id: chunk.requestId,
    request_id: chunk.requestId,
  };
}

function officialChunkIndex(chunk: ChatResponseChunk) {
  return chunk.index ?? chunk.contentBlockIndex ?? 0;
}

function compactObject<const T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isOfficialChatStreamEventType(value: unknown): value is ChatStreamEventType {
  return typeof value === 'string' && (officialChatStreamEventTypes as readonly string[]).includes(value);
}

function isOfficialChatStreamContentBlockEventType(value: unknown): value is ChatStreamContentBlockEventType {
  return typeof value === 'string' && (officialChatStreamContentBlockEventTypes as readonly string[]).includes(value);
}

export interface StoredMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: 'complete' | 'error';
  createdAt: string;
  model?: string;
  versions?: StoredMessageVersion[];
  activeVersionIndex?: number;
  attachments?: ChatRequest['attachments'];
  privacy?: ChatPrivacySnapshot;
  clientRequestId?: string;
  feedback?: 'positive' | 'negative';
  readAloudAt?: string;
  errorCode?: ChatResponseChunk['code'];
  retryAfterMs?: number;
  recoverable?: boolean;
  streamContentBlocks?: StoredMessageContentBlock[];
}

export type MessageUpdateInput = {
  feedback?: StoredMessage['feedback'] | null;
  readAloudAt?: string;
  activeVersionIndex?: number;
};

export interface OfficialMessageUpdateRequest {
  feedback?: unknown;
  readAloudAt?: unknown;
  activeVersionIndex?: unknown;
}

export const officialMessageUpdateKeys = ['feedback', 'readAloudAt', 'activeVersionIndex'] as const;

export function officialMessageUpdateRequestBody(body: OfficialMessageUpdateRequest): OfficialMessageUpdateRequest {
  return officialAllowedRequestBody('Message update request', body, officialMessageUpdateKeys);
}

export interface OfficialConversationTitleRequest {
  message_content?: unknown;
  recent_titles?: unknown;
}

export const officialConversationTitleKeys = ['message_content', 'recent_titles'] as const;

export function officialConversationTitleRequestBody(body: OfficialConversationTitleRequest): OfficialConversationTitleRequest {
  return officialExactRequestBody('Conversation title request', body, officialConversationTitleKeys);
}

export interface OfficialConversationUpdateRequest {
  title?: unknown;
  archived?: unknown;
  projectId?: unknown;
  starred?: unknown;
}

export const officialConversationUpdateKeys = ['title', 'archived', 'projectId', 'starred'] as const;

export function officialConversationUpdateRequestBody(body: OfficialConversationUpdateRequest): OfficialConversationUpdateRequest {
  return officialAllowedRequestBody('Conversation update request', body, officialConversationUpdateKeys);
}

export interface StoredMessageVersion {
  id: string;
  label: string;
  content: string;
  createdAt: string;
  model?: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  preview: string;
  model: string;
  updatedAt: string;
  messageCount: number;
  projectId?: string;
  archived?: boolean;
  starred?: boolean;
  isTemporary?: boolean;
  sharedLinkId?: string;
  sharedUrl?: string;
  sharedAt?: string;
}

export interface ConversationListPayload {
  data: ConversationSummary[];
  has_more: boolean;
}

export interface OfficialConversationListPayload extends ConversationListPayload {}

export interface ConversationDetail extends ConversationSummary {
  isTemporary?: boolean;
  currentLeafMessageId?: string | null;
  messages: StoredMessage[];
}

export interface OfficialChatMessageContentPayload {
  type?: string;
  text?: string;
  tool_use?: ChatStreamToolUse;
  tool_result?: ChatStreamToolResult;
  artifact?: ChatStreamArtifact;
  interaction?: ChatStreamInteraction;
  message_limit?: ChatStreamMessageLimit;
  citations?: ChatStreamCitation[];
  stop_reason?: ChatStreamStopReason;
}

export interface OfficialChatMessagePayload {
  uuid: string;
  text?: string;
  content?: OfficialChatMessageContentPayload[];
  sender?: 'human' | 'assistant' | string;
  index?: number;
  created_at?: string;
  updated_at?: string;
  truncated?: boolean;
  attachments?: StoredMessage['attachments'];
  privacy?: StoredMessage['privacy'];
  files?: unknown[];
  sync_sources?: unknown[];
  parent_message_uuid?: string | null;
  stream_tools?: ChatStreamToolUse[];
  stream_tool_results?: ChatStreamToolResult[];
  stream_artifacts?: ChatStreamArtifact[];
  stream_interaction?: ChatStreamInteraction | null;
  stream_citations?: ChatStreamCitation[];
  message_limit?: ChatStreamMessageLimit | null;
  stop_reason?: ChatStreamStopReason | null;
  status?: StoredMessage['status'];
  error_code?: StoredMessage['errorCode'] | null;
  retry_after_ms?: number | null;
  recoverable?: boolean | null;
  feedback?: StoredMessage['feedback'] | null;
  read_aloud_at?: string | null;
  versions?: StoredMessage['versions'];
  active_version_index?: number | null;
}

export interface OfficialConversationDetailPayload {
  uuid: string;
  name?: string;
  summary?: string;
  model?: string;
  created_at?: string;
  updated_at?: string;
  settings?: Record<string, unknown>;
  is_starred?: boolean;
  is_temporary?: boolean;
  platform?: string;
  is_wiggle_enabled?: boolean;
  effective_thinking_mode?: string | null;
  project_uuid?: string | null;
  current_leaf_message_uuid?: string | null;
  chat_messages?: OfficialChatMessagePayload[];
}

export interface OfficialConversationTitleResponsePayload {
  conversation?: ConversationSummary;
  title: string;
}

export interface OfficialConversationResponsePayload {
  conversation: ConversationSummary;
}

export interface OfficialConversationDeletePayload {
  ok: true;
}

export interface OfficialMessageResponsePayload {
  message: StoredMessage;
}

export interface SharedChatSummary {
  id: string;
  conversationId: string;
  title: string;
  preview: string;
  url: string;
  visibility: 'link';
  createdAt: string;
  updatedAt: string;
  revokedAt?: string;
}

export interface SharedChatDetail {
  sharedChat: SharedChatSummary;
  conversation: ConversationDetail;
}

export interface OfficialSharedChatResponsePayload {
  sharedChat: SharedChatSummary;
}

export interface OfficialSharedChatListPayload {
  sharedChats: SharedChatSummary[];
}

export interface OfficialSharedChatDetailPayload extends SharedChatDetail {}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  instructions?: string;
  itemCount: number;
  createdAt?: string;
  updatedAt: string;
  archived?: boolean;
  starred?: boolean;
}

export interface OfficialProjectDetailPayload {
  uuid: string;
  name: string;
  description: string;
  is_private: boolean;
  creator: {
    uuid: string;
    full_name: string;
  };
  is_starred: boolean;
  is_starter_project: boolean;
  is_harmony_project: boolean;
  type: string | null;
  subtype: string | null;
  settings: Record<string, unknown>;
  archiver: { uuid: string; full_name: string } | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  permissions: string[];
  docs_count: number | null;
  files_count: number | null;
  prompt_template: string;
  organization_role: string;
}

export interface OfficialProjectListPayload {
  data: OfficialProjectDetailPayload[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
}

export type OfficialLegacyProjectListPayload = OfficialProjectDetailPayload[];

export interface OfficialProjectCountPayload {
  count: number;
}

export type OfficialProjectDeletePayload = void;

export type OfficialStarterProjectPayload = null;

export interface OfficialProjectConversationRow extends Omit<OfficialConversationDetailPayload, 'chat_messages'> {
  user_uuid?: string | null;
  session_id?: string | null;
}

export interface OfficialProjectConversationsPayload {
  data: OfficialProjectConversationRow[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
}

export interface OfficialProjectAccountPayload {
  account: {
    uuid: string;
    full_name: string;
    display_name?: string;
    email_address?: string;
  };
  role: 'none' | 'user' | 'view';
  created_at: string;
  updated_at: string;
}

export type OfficialProjectAccountsPayload = OfficialProjectAccountPayload[];

export const officialProjectPermission = {
  knowledgeView: 'chat_project:knowledge:view',
  knowledgeEdit: 'chat_project:knowledge:edit',
  delete: 'chat_project:delete',
  membersManage: 'chat_project:members:manage',
  view: 'chat_project:view',
  chatCreate: 'chat_project:chat:create',
  chatView: 'chat_project:chat:view',
  settingsEdit: 'chat_project:settings:edit',
  ownerManage: 'chat_project:owner:manage',
} as const;

export const officialProjectPermissions = [
  officialProjectPermission.knowledgeView,
  officialProjectPermission.knowledgeEdit,
  officialProjectPermission.delete,
  officialProjectPermission.membersManage,
  officialProjectPermission.view,
  officialProjectPermission.chatCreate,
  officialProjectPermission.chatView,
  officialProjectPermission.settingsEdit,
  officialProjectPermission.ownerManage,
] as const;

export type OfficialProjectPermission =
  (typeof officialProjectPermissions)[number];

export interface OfficialProjectPermissionsPayload {
  permissions: string[];
}

export interface OfficialProjectRolesPayload {
  group_assignments: unknown[];
}

export interface OfficialGrantableShareGroupsPayload {
  groups: unknown[];
}

export interface OfficialProjectDocumentPayload {
  uuid: string;
  project_uuid: string;
  file_name: string;
  content: string;
  source_type: ProjectKnowledgeSummary['sourceType'];
  file_size: number;
  created_at: string;
  updated_at: string;
}

export type OfficialProjectDocumentListPayload = OfficialProjectDocumentPayload[];
export type OfficialProjectDocumentResponsePayload = OfficialProjectDocumentPayload;

export const officialProjectDocumentCreateKeys = ['file_name', 'content'] as const;

export interface OfficialProjectDocumentCreateRequest {
  file_name?: unknown;
  content?: unknown;
}

export function officialProjectDocumentCreateRequestBody(
  body: OfficialProjectDocumentCreateRequest,
): OfficialProjectDocumentCreateRequest {
  return officialExactRequestBody('Project document create request', body, officialProjectDocumentCreateKeys);
}

export interface OfficialProjectDocumentDeletePayload {
  uuid: string;
}

export const officialProjectSyncSourceTypes = [
  'github',
  'gdrive',
  'outlin',
  'sfdc',
  'gmail',
  'gcal',
  'slack',
  'asana',
  'canvas',
  'fiddlehead',
  'cuttlefish',
  'mcpres',
] as const;

export type OfficialProjectSyncSourceType =
  (typeof officialProjectSyncSourceTypes)[number];

export const officialProjectSyncSourceLabels: Record<OfficialProjectSyncSourceType, string> = {
  github: 'GitHub',
  gdrive: 'Google Drive',
  outlin: 'Outline',
  sfdc: 'Salesforce',
  gmail: 'Gmail',
  gcal: 'Google Calendar',
  slack: 'Slack',
  asana: 'Asana',
  canvas: 'Canvas',
  fiddlehead: 'Fiddlehead',
  cuttlefish: 'Cuttlefish',
  mcpres: 'MCP Resources',
};

export function officialProjectSyncSourceLabel(type: OfficialProjectSyncSourceType): string {
  return officialProjectSyncSourceLabels[type];
}

export const officialProjectSyncStatusStates = [
  'created',
  'pending',
  'failed',
  'updating',
  'update_failed',
  'ready',
  'unauthenticated',
  'access_denied',
  'disabled',
] as const;

export type OfficialProjectSyncStatusState =
  (typeof officialProjectSyncStatusStates)[number];

export interface OfficialProjectSyncSourcePayload {
  uuid: string;
  type: OfficialProjectSyncSourceType;
  config: Record<string, unknown>;
  status: {
    state: OfficialProjectSyncStatusState;
    current_size_bytes: number | null;
    extra: string | null;
    error: string | null;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
}

export interface OfficialProjectGitHubSyncConfig {
  uri?: string;
  repo: string;
  branch: string;
  path: string;
}

export interface OfficialProjectGDriveSyncConfig {
  uri: string;
  title: string;
  provider?: string;
}

export interface OfficialProjectMcpResourceSyncConfig {
  server_uuid: string;
  resource: Record<string, unknown>;
}

export interface OfficialProjectKnowledgeStatsPayload {
  knowledge_size: number;
  max_knowledge_size: number;
  project_knowledge_search_threshold: number;
  use_project_knowledge_search: boolean;
}

export const officialProjectGitHubSyncConfigKeys = ['uri', 'repo', 'branch', 'path'] as const;
export const officialProjectGDriveSyncConfigKeys = ['uri', 'title', 'provider'] as const;
export const officialProjectMcpResourceSyncConfigKeys = ['server_uuid', 'resource'] as const;
export const officialProjectSyncCreateKeys = ['sync_source_type', 'sync_source_config'] as const;

export interface OfficialProjectSyncCreateRequest {
  sync_source_type?: unknown;
  sync_source_config?: unknown;
}

export function officialProjectSyncCreateRequestBody(body: OfficialProjectSyncCreateRequest): OfficialProjectSyncCreateRequest {
  const request = officialExactRequestBody('Project sync create request', body, officialProjectSyncCreateKeys);
  if (!officialProjectSyncSourceTypes.includes(request.sync_source_type as OfficialProjectSyncSourceType)) {
    throw new Error(`Project sync create request uses unsupported sync_source_type: ${String(request.sync_source_type)}`);
  }
  return request;
}

export function officialProjectGitHubSyncCreateRequestBody(config: OfficialProjectGitHubSyncConfig): OfficialProjectSyncCreateRequest {
  officialAllowedRequestBody('Project GitHub sync config request', config, officialProjectGitHubSyncConfigKeys, ['repo', 'branch', 'path']);
  if (typeof config.repo !== 'string' || !config.repo.trim()) throw new Error('Project GitHub sync config repo is required');
  if (typeof config.branch !== 'string' || !config.branch.trim()) throw new Error('Project GitHub sync config branch is required');
  if (typeof config.path !== 'string') throw new Error('Project GitHub sync config path must be a string');
  if (config.uri !== undefined && (typeof config.uri !== 'string' || !config.uri.trim())) {
    throw new Error('Project GitHub sync config uri must be a non-empty string when present');
  }

  return officialProjectSyncCreateRequestBody({
    sync_source_type: 'github',
    sync_source_config: config,
  });
}

export function officialProjectGDriveSyncCreateRequestBody(config: OfficialProjectGDriveSyncConfig): OfficialProjectSyncCreateRequest {
  officialAllowedRequestBody('Project Google Drive sync config request', config, officialProjectGDriveSyncConfigKeys, ['uri', 'title']);
  if (typeof config.uri !== 'string' || !config.uri.trim()) throw new Error('Project Google Drive sync config uri is required');
  if (typeof config.title !== 'string' || !config.title.trim()) throw new Error('Project Google Drive sync config title is required');
  if (config.provider !== undefined && (typeof config.provider !== 'string' || !config.provider.trim())) {
    throw new Error('Project Google Drive sync config provider must be a non-empty string when present');
  }

  return officialProjectSyncCreateRequestBody({
    sync_source_type: 'gdrive',
    sync_source_config: config,
  });
}

export function officialProjectMcpResourceSyncCreateRequestBody(config: OfficialProjectMcpResourceSyncConfig): OfficialProjectSyncCreateRequest {
  officialAllowedRequestBody('Project MCP resource sync config request', config, officialProjectMcpResourceSyncConfigKeys, ['server_uuid', 'resource']);
  if (typeof config.server_uuid !== 'string' || !config.server_uuid.trim()) {
    throw new Error('Project MCP resource sync config server_uuid is required');
  }
  if (!config.resource || typeof config.resource !== 'object' || Array.isArray(config.resource)) {
    throw new Error('Project MCP resource sync config resource must be an object');
  }

  return officialProjectSyncCreateRequestBody({
    sync_source_type: 'mcpres',
    sync_source_config: config,
  });
}

export const officialProjectSyncUpdateKeys = ['uuid', 'sync_source_uuid', 'sync_source_config', 'status'] as const;

export interface OfficialProjectSyncUpdateRequest {
  uuid?: unknown;
  sync_source_uuid?: unknown;
  sync_source_config?: unknown;
  status?: unknown;
}

export function officialProjectSyncUpdateRequestBody(body: OfficialProjectSyncUpdateRequest): OfficialProjectSyncUpdateRequest {
  const request = officialAllowedRequestBody('Project sync update request', body, officialProjectSyncUpdateKeys, ['uuid']);
  const state = typeof request.status === 'object' && request.status !== null && 'state' in request.status
    ? (request.status as { state?: unknown }).state
    : undefined;
  if (state !== undefined && !officialProjectSyncStatusStates.includes(state as OfficialProjectSyncStatusState)) {
    throw new Error(`Project sync update request uses unsupported status.state: ${String(state)}`);
  }
  return request;
}

export const officialProjectSyncDeleteManyKeys = ['sync_source_uuids'] as const;

export interface OfficialProjectSyncDeleteManyRequest {
  sync_source_uuids?: unknown;
}

export function officialProjectSyncDeleteManyRequestBody(
  body: OfficialProjectSyncDeleteManyRequest,
): OfficialProjectSyncDeleteManyRequest {
  return officialExactRequestBody('Project sync delete_many request', body, officialProjectSyncDeleteManyKeys);
}

export interface OfficialProjectSyncDeleteManyPayload {
  sync_source_uuids: string[];
}

export const officialProjectSyncTriggerKeys = ['projectUuid'] as const;

export interface OfficialProjectSyncTriggerRequest {
  projectUuid?: unknown;
}

export function officialProjectSyncTriggerRequestBody(
  body: OfficialProjectSyncTriggerRequest,
): OfficialProjectSyncTriggerRequest {
  const request = officialExactRequestBody('Project sync trigger request', body, officialProjectSyncTriggerKeys);
  if (typeof request.projectUuid !== 'string' || !request.projectUuid.trim()) {
    throw new Error('Project sync trigger request projectUuid is required');
  }
  return request;
}

export type OfficialProjectSyncSourceListPayload = OfficialProjectSyncSourcePayload[];
export type OfficialProjectSyncSourceResponsePayload = OfficialProjectSyncSourcePayload;

export interface OfficialProjectSyncSourceDeletePayload {
  uuid: string;
}

export interface OfficialProjectFilePayload {
  success: boolean;
  path: string | null;
  sanitized_name: string | null;
  file_kind: string;
  file_uuid: string;
  file_name: string;
  created_at: string;
  user_uuid: string | null;
  size_bytes: number | null;
  thumbnail_asset: unknown | null;
  preview_asset: unknown | null;
  document_asset: unknown | null;
  uuid: string;
}

export type OfficialProjectFileListPayload = OfficialProjectFilePayload[];

export interface OfficialProjectSyncStatusPayload {
  project_uuid: string;
  status: string;
  last_synced_at: string | null;
  pending_syncs: unknown[];
}

export interface OfficialProjectSyncTriggerPayload {
  kb_resync_status: string;
  conversation_backfill_triggered: boolean;
  gdrive_resource_backfill_triggered: boolean;
}

export interface ProjectKnowledgeSummary {
  id: string;
  projectId: string;
  title: string;
  sourceType: 'text' | 'file' | 'connector';
  mimeType?: string;
  size: number;
  preview?: string;
  contentDigest?: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface OfficialProjectKnowledgeListPayload {
  knowledge: ProjectKnowledgeSummary[];
}

export interface OfficialProjectKnowledgeResponsePayload {
  knowledge: ProjectKnowledgeSummary;
}

export interface OfficialProjectKnowledgeDeletePayload {
  ok: true;
}

export interface ProjectContext {
  projectId: string;
  name: string;
  description: string;
  instructions?: string;
  knowledge: Array<{
    id: string;
    title: string;
    sourceType: ProjectKnowledgeSummary['sourceType'];
    mimeType?: string;
    preview?: string;
    contentText?: string;
    contentDigest?: string;
  }>;
}

export interface ProjectDetailBundle {
  project: ProjectSummary;
  accounts: OfficialProjectAccountsPayload;
  permissions: OfficialProjectPermissionsPayload;
  roles: OfficialProjectRolesPayload;
  grantableShareGroups: OfficialGrantableShareGroupsPayload;
  knowledgeStats: OfficialProjectKnowledgeStatsPayload;
  knowledge: ProjectKnowledgeSummary[];
  syncSources: OfficialProjectSyncSourcePayload[];
  conversations: ConversationSummary[];
  artifacts: ArtifactSummary[];
}

export const officialProjectMutationKeys = [
  'name',
  'description',
  'custom_instructions',
  'is_private',
  'is_archived',
  'is_starred',
] as const;

export interface OfficialProjectMutationRequest {
  name?: unknown;
  description?: unknown;
  custom_instructions?: unknown;
  is_private?: unknown;
  is_archived?: unknown;
  is_starred?: unknown;
}

export function officialProjectMutationRequestBody(
  body: OfficialProjectMutationRequest,
  requiredKeys: readonly (keyof OfficialProjectMutationRequest)[] = [],
): OfficialProjectMutationRequest {
  return officialAllowedRequestBody('Project mutation request', body, officialProjectMutationKeys, requiredKeys);
}

export interface OfficialProjectKnowledgeCreateRequest {
  title?: unknown;
  sourceType?: unknown;
  mimeType?: unknown;
  size?: unknown;
  contentText?: unknown;
  contentBase64?: unknown;
}

export const officialProjectKnowledgeCreateKeys = ['title', 'sourceType', 'mimeType', 'size', 'contentText', 'contentBase64'] as const;

export function officialProjectKnowledgeCreateRequestBody(
  body: OfficialProjectKnowledgeCreateRequest,
): OfficialProjectKnowledgeCreateRequest {
  return officialAllowedRequestBody('Project knowledge create request', body, officialProjectKnowledgeCreateKeys, ['title', 'sourceType']);
}

export interface ArtifactSummary {
  id: string;
  title: string;
  artifactType: 'document' | 'code' | 'canvas';
  preview: string;
  content?: string;
  updatedAt: string;
  conversationId?: string;
  archived?: boolean;
  versions?: ArtifactVersionSummary[];
  activeVersionIndex?: number;
}

export const officialArtifactCreateKeys = ['title', 'artifactType', 'conversationId', 'preview', 'content'] as const;
export const officialArtifactUpdateKeys = [...officialArtifactCreateKeys, 'archived'] as const;

export interface OfficialArtifactCreateRequest {
  title?: unknown;
  artifactType?: unknown;
  conversationId?: unknown;
  preview?: unknown;
  content?: unknown;
}

export interface OfficialArtifactUpdateRequest extends OfficialArtifactCreateRequest {
  archived?: unknown;
}

export function officialArtifactCreateRequestBody(body: OfficialArtifactCreateRequest): OfficialArtifactCreateRequest {
  return officialAllowedRequestBody('Artifact create request', body, officialArtifactCreateKeys, ['title', 'artifactType']);
}

export function officialArtifactUpdateRequestBody(body: OfficialArtifactUpdateRequest): OfficialArtifactUpdateRequest {
  return officialAllowedRequestBody('Artifact update request', body, officialArtifactUpdateKeys);
}

export interface ArtifactVersionSummary {
  id: string;
  artifactId: string;
  label: string;
  title: string;
  artifactType: ArtifactSummary['artifactType'];
  preview: string;
  content?: string;
  createdAt: string;
  updatedAt: string;
  current: boolean;
}

export interface OfficialArtifactVersionPayload {
  id: string;
  artifact_id?: string;
  title?: string;
  type?: ArtifactSummary['artifactType'];
  preview?: string;
  content?: string;
  source?: string | null;
  created_at?: string;
  updated_at?: string;
  current?: boolean;
  label?: string;
}

export interface OfficialArtifactVersionsPayload {
  artifact_versions: OfficialArtifactVersionPayload[];
}

export interface OfficialArtifactListPayload {
  artifacts: ArtifactSummary[];
}

export interface OfficialArtifactResponsePayload {
  artifact: ArtifactSummary;
}

export interface ArtifactDownloadPayload {
  id: string;
  title: string;
  filename: string;
  contentType: string;
  artifactType: ArtifactSummary['artifactType'];
  contentBase64: string;
  size: number;
  updatedAt: string;
}

export interface OfficialArtifactDownloadPayload {
  artifact: ArtifactDownloadPayload;
}

export interface ArtifactDownloadBundle {
  filename: string;
  generatedAt: string;
  artifacts: ArtifactDownloadPayload[];
}

export interface OfficialArtifactDownloadBundlePayload {
  bundle: ArtifactDownloadBundle;
}

export interface OfficialArtifactDeletePayload {
  ok: true;
}

export interface OfficialArtifactDownloadBundleRequest {
  artifactIds?: unknown;
}

export const officialArtifactDownloadBundleKeys = ['artifactIds'] as const;

export function officialArtifactDownloadBundleRequestBody(
  body: OfficialArtifactDownloadBundleRequest,
): OfficialArtifactDownloadBundleRequest {
  return officialExactRequestBody('Artifact download bundle request', body, officialArtifactDownloadBundleKeys);
}

export interface AttachmentSummary {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  encoding: 'metadata' | 'text' | 'base64';
  contentPreview?: string;
  contentDigest?: string;
  createdAt: string;
}

export interface OfficialAttachmentCreateRequest {
  name?: unknown;
  mimeType?: unknown;
  size?: unknown;
  contentText?: unknown;
  contentBase64?: unknown;
}

export const officialAttachmentCreateKeys = ['name', 'mimeType', 'size', 'contentText', 'contentBase64'] as const;

export function officialAttachmentCreateRequestBody(body: OfficialAttachmentCreateRequest): OfficialAttachmentCreateRequest {
  return officialAllowedRequestBody('Attachment create request', body, officialAttachmentCreateKeys, ['name', 'mimeType', 'size']);
}

export interface AttachmentDownloadPayload {
  id: string;
  name: string;
  filename: string;
  contentType: string;
  encoding: AttachmentSummary['encoding'];
  contentBase64: string;
  size: number;
  contentDigest?: string;
  createdAt: string;
}

export interface OfficialAttachmentListPayload {
  attachments: AttachmentSummary[];
}

export interface OfficialAttachmentResponsePayload {
  attachment: AttachmentSummary;
}

export interface OfficialAttachmentDownloadPayload {
  attachment: AttachmentDownloadPayload;
}

export interface ConnectorSummary {
  id: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  status: 'available' | 'connected' | 'attention';
  authMode: 'oauth' | 'api_key';
  scopes: string[];
  detailBullets: string[];
  updatedAt: string;
  featured?: boolean;
  source?: 'mcp_connector' | 'remote_server';
  remoteServerId?: string;
  remoteServerUrl?: string;
}

export interface OfficialConnectorListPayload {
  connectors: ConnectorSummary[];
}

export interface OfficialConnectorResponsePayload {
  connector: ConnectorSummary;
}

export const officialConnectorCreateKeys = ['name', 'provider', 'category', 'description', 'scopes'] as const;

export interface OfficialConnectorCreateRequest {
  name?: unknown;
  provider?: unknown;
  category?: unknown;
  description?: unknown;
  scopes?: unknown;
}

export function officialConnectorCreateRequestBody(body: OfficialConnectorCreateRequest): OfficialConnectorCreateRequest {
  return officialAllowedRequestBody('Connector create request', body, officialConnectorCreateKeys, ['name']);
}

export interface ConnectorCreateInput {
  name: string;
  provider?: string;
  category?: string;
  description?: string;
  scopes?: string[];
}

export const officialConnectorUpdateKeys = ['status'] as const;

export interface OfficialConnectorUpdateRequest {
  status?: unknown;
}

export function officialConnectorUpdateRequestBody(body: OfficialConnectorUpdateRequest): OfficialConnectorUpdateRequest {
  return officialExactRequestBody('Connector update request', body, officialConnectorUpdateKeys);
}

export interface RemoteServerSummary {
  uuid: string;
  name: string;
  url: string;
  created_at: string;
  updated_at: string;
  mcp_directory_server_uuid: string | null;
  custom_oauth_client_id: string | null;
  has_custom_oauth_credentials: boolean;
  custom_oauth_client_secret_mask: string | null;
  sensitive_data_types: unknown[] | null;
  id_jag_config: unknown | null;
  install_summary: unknown | null;
  install_inputs: unknown | null;
  warnings: unknown[];
}

export type OfficialRemoteServerResponsePayload = RemoteServerSummary;
export type OfficialRemoteServerDeletePayload = void;

export const officialRemoteServerCustomOauthClientSecretMask = '********************************';

export const officialRemoteServerCreateKeys = [
  'name',
  'url',
  'custom_oauth_client_id',
  'custom_oauth_client_secret',
  'id_jag_config',
  'attestations',
] as const;

export interface OfficialRemoteServerCreateRequest {
  name?: unknown;
  url?: unknown;
  custom_oauth_client_id?: unknown;
  custom_oauth_client_secret?: unknown;
  id_jag_config?: unknown;
  attestations?: unknown;
}

export function officialRemoteServerCreateRequestBody(
  body: OfficialRemoteServerCreateRequest,
): OfficialRemoteServerCreateRequest {
  const request = officialAllowedRequestBody(
    'Remote server create request',
    body,
    officialRemoteServerCreateKeys,
    ['name', 'url', 'id_jag_config', 'attestations'],
  );
  const hasOauthClientId = request.custom_oauth_client_id !== undefined;
  const hasOauthClientSecret = request.custom_oauth_client_secret !== undefined;
  if (hasOauthClientId !== hasOauthClientSecret) {
    throw new Error('Remote server create request must keep OAuth client id and secret together');
  }
  return request;
}

export interface RemoteServerCreateInput {
  name: string;
  url: string;
  custom_oauth_client_id?: string;
  custom_oauth_client_secret?: string;
  id_jag_config: unknown | null;
  attestations: unknown[];
}

export interface SkillSummary {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'enabled' | 'disabled';
  prompt: string;
  triggerExamples: string[];
  updatedAt: string;
  featured?: boolean;
}

export interface PluginSummary {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'enabled' | 'disabled';
  provider: string;
  prompt: string;
  triggerExamples: string[];
  updatedAt: string;
  featured?: boolean;
  directoryUrl?: string;
}

export interface OfficialSkillListPayload {
  skills: SkillSummary[];
}

export interface OfficialSkillResponsePayload {
  skill: SkillSummary;
}

export const officialSkillCreateKeys = ['name', 'description', 'category', 'prompt', 'triggerExamples'] as const;

export interface OfficialSkillCreateRequest {
  name?: unknown;
  description?: unknown;
  category?: unknown;
  prompt?: unknown;
  triggerExamples?: unknown;
}

export function officialSkillCreateRequestBody(body: OfficialSkillCreateRequest): OfficialSkillCreateRequest {
  return officialAllowedRequestBody('Skill create request', body, officialSkillCreateKeys, ['name']);
}

export interface SkillCreateInput {
  name: string;
  description?: string;
  category?: string;
  prompt?: string;
  triggerExamples?: string[];
}

export const officialSkillUpdateKeys = ['status'] as const;

export interface OfficialSkillUpdateRequest {
  status?: unknown;
}

export function officialSkillUpdateRequestBody(body: OfficialSkillUpdateRequest): OfficialSkillUpdateRequest {
  return officialExactRequestBody('Skill update request', body, officialSkillUpdateKeys);
}

export interface OfficialPluginListPayload {
  plugins: PluginSummary[];
  has_more: boolean;
  next_page: string | null;
}

export interface OfficialPluginResponsePayload {
  plugin: PluginSummary;
}

export const officialPluginCreateKeys = ['name', 'description', 'category', 'provider', 'prompt', 'triggerExamples', 'directoryUrl'] as const;

export interface OfficialPluginCreateRequest {
  name?: unknown;
  description?: unknown;
  category?: unknown;
  provider?: unknown;
  prompt?: unknown;
  triggerExamples?: unknown;
  directoryUrl?: unknown;
}

export function officialPluginCreateRequestBody(body: OfficialPluginCreateRequest): OfficialPluginCreateRequest {
  return officialAllowedRequestBody('Plugin create request', body, officialPluginCreateKeys, ['name']);
}

export interface PluginCreateInput {
  name: string;
  description?: string;
  category?: string;
  provider?: string;
  prompt?: string;
  triggerExamples?: string[];
  directoryUrl?: string;
}

export const officialPluginUpdateKeys = ['status'] as const;

export interface OfficialPluginUpdateRequest {
  status?: unknown;
}

export function officialPluginUpdateRequestBody(body: OfficialPluginUpdateRequest): OfficialPluginUpdateRequest {
  return officialExactRequestBody('Plugin update request', body, officialPluginUpdateKeys);
}

export interface DataExportPayload {
  version: 1;
  exportedAt: string;
  source: 'claude-web';
  safety: {
    excludes: string[];
  };
  counts: {
    conversations: number;
    messages: number;
    projects: number;
    projectKnowledge: number;
    artifacts: number;
    attachments: number;
    connectors: number;
    skills: number;
    plugins: number;
    sharedChats: number;
    settingsActions: number;
  };
  data: {
    conversations: ConversationDetail[];
    projects: ProjectSummary[];
    projectKnowledge: ProjectKnowledgeSummary[];
    artifacts: ArtifactSummary[];
    attachments: AttachmentSummary[];
    connectors: ConnectorSummary[];
    skills: SkillSummary[];
    plugins: PluginSummary[];
    sharedChats: SharedChatSummary[];
    settings: SettingsState;
    settingsActionReceipts: SettingsActionReceipt[];
  };
}

export interface OfficialDataExportResponsePayload {
  export: DataExportPayload;
}

export type OfficialAccountInvitesPayload = unknown[];

export interface OfficialCurrentUserAccessPayload {
  features: Array<{
    feature: string;
    status: string;
  }>;
  account_permissions: Array<{
    permission: string;
    status: string;
  }>;
  account_features: Array<{
    feature: string;
    status: string;
  }>;
}

export interface OfficialSubscriptionDetailsPayload {
  plan_ending_before: string | null;
  plan_ending_at: string | null;
  next_charge_date: string | null;
  next_charge_at: string | null;
  payment_method: unknown | null;
  status: string;
  billing_interval: string;
  has_schedule: boolean;
  has_discounts: boolean;
  team_promo_ends_at: string | null;
  gift_details: unknown | null;
  payment_paused_until: string | null;
  scheduled_downgrade: unknown | null;
  trial_end_ts: number | null;
  seat_tier_quantities: unknown | null;
  manual_pause_scheduled_at: string | null;
  subscription_details_url: string | null;
  subscription_payment_type: string | null;
  test_clock_frozen_time: string | null;
  eligible_for_past_due_cycle_reset: boolean | null;
  payment_auth_hosted_invoice_url: string | null;
  currency: string | null;
}

export interface OfficialRemoteServerListPayload extends Array<RemoteServerSummary> {}

export type OfficialSharesPayload = unknown[];

export interface OfficialGitHubSyncAuthPayload {
  connected: boolean;
  provider: string;
  scopes: string[];
}

export interface OfficialGitHubRepositoryPayload {
  id: string;
  name: string;
  full_name: string;
  default_branch: string;
  private: boolean;
  provider: string;
  updated_at: string;
}

export interface OfficialGitHubReposPayload {
  repositories: OfficialGitHubRepositoryPayload[];
  repos: OfficialGitHubRepositoryPayload[];
  has_more: boolean;
  next_page: string | null;
}

export interface OfficialMcpBootstrapPayload {
  connectors: ConnectorSummary[];
  skills: SkillSummary[];
}

export const officialMcpBootstrapStreamEventTypes = ['server_list', 'server_base', 'first_pass_complete', 'completed'] as const;

export type OfficialMcpBootstrapStreamEventType = (typeof officialMcpBootstrapStreamEventTypes)[number];

export interface OfficialMcpBootstrapStreamServerListItemPayload {
  uuid: string;
  name: string;
  url: string;
  cai_flags: unknown[];
  id_jag_config: unknown | null;
}

export interface OfficialMcpBootstrapStreamServerListPayload {
  servers: OfficialMcpBootstrapStreamServerListItemPayload[];
}

export interface OfficialMcpBootstrapStreamServerBasePayload extends OfficialMcpBootstrapStreamServerListItemPayload {
  custom_oauth_client_id: null;
  connected: boolean;
  usedAuthentication: boolean;
  authStatus: null;
  authProvenance: null;
  authErrorType: null;
  authErrorSubtype: null;
  connectionError: 'initialize_failed' | string | null;
  iconUrl: string | null;
  allow_indexing: boolean;
  allowed_link_domains: null;
  hasDesignImport: boolean;
  isDirectoryServer: boolean;
  instructions: null;
}

export type OfficialMcpBootstrapStreamEvent =
  | { event: 'server_list'; data: OfficialMcpBootstrapStreamServerListPayload }
  | { event: 'server_base'; data: OfficialMcpBootstrapStreamServerBasePayload }
  | { event: 'first_pass_complete'; data: Record<string, never> }
  | { event: 'completed'; data: Record<string, never> };

export interface OfficialOAuthTokensPayload {
  application_slug: string | null;
  tokens: unknown[];
}

export interface OfficialReferralEligibilityPayload {
  eligible: boolean;
  campaign: string | null;
  source: string | null;
}

export interface OfficialRavenEligibilityPayload {
  eligible: boolean;
  reason: string | null;
}

export interface OfficialAccountDeletionAllowedPayload {
  allowed: boolean;
  reason: string | null;
}

export interface OfficialOrganizationsDiscoverablePayload {
  organizations: unknown[];
  can_create_personal: boolean;
}

export interface OfficialClaudeCodeUserSettingsPayload {
  userId: string;
  version: number;
  lastModified: string;
  checksum: string;
  content: Record<string, unknown>;
}

export interface OfficialClaudeCodeRepositoryPayload {
  id: string;
  name: string;
  full_name: string;
  owner: string;
  default_branch: string;
  private: boolean;
  provider: 'github' | string;
  updated_at: string;
}

export interface OfficialClaudeCodeRepositoryListPayload {
  repos: OfficialClaudeCodeRepositoryPayload[];
  has_more: boolean;
  next_page: string | null;
}

export interface OfficialGitHubBranchPayload {
  name: string;
  commit?: {
    sha: string;
  };
  protected?: boolean;
  default?: boolean;
}

export interface OfficialGitHubBranchesPayload {
  branches: OfficialGitHubBranchPayload[];
  repository: string;
  owner: string;
}

export interface OfficialBillingGiftPurchaseEligibilityPayload {
  eligible: boolean;
  reason: string | null;
}

export interface OfficialKycStatusPayload {
  status: string;
}

export interface OfficialPendingDomainClaimPayload {
  pending_domain_claim: unknown | null;
}

export interface OfficialCoworkSettingsPayload {
  enabled: boolean;
  can_be_enabled: boolean;
  dittos_enabled: boolean;
  otlp_endpoint: string | null;
  otlp_protocol: string | null;
  otlp_headers: Record<string, string> | null;
  otlp_resource_attributes: Record<string, string> | null;
  skip_approvals_enabled: boolean | null;
  always_allow_for_mcp_write_tools_enabled: boolean | null;
  first_enabled_at: string | null;
}

export interface OfficialMemorySettingsPayload {
  enabled_saffron: boolean | null;
  enabled_saffron_search: boolean;
  enabled_melange: boolean | null;
  memory_mode: string | null;
}

export interface OfficialMemoryPayload {
  memory: string;
  controls: unknown | null;
  updated_at: string | null;
}

export interface OfficialMarketplaceSummary {
  id: string;
  name: string;
  display_name: string;
  description: string;
  source: string;
  source_url: string | null;
  sync_status: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  sync_started_at: string | null;
  sync_ended_at: string | null;
  last_synced_sha: string | null;
  sync_errors: unknown | null;
  auto_sync_on_push: boolean;
  has_webhook_secret: boolean;
  default_plugin_installation_preference: unknown | null;
  supports_per_org_default_preference: boolean;
  is_visible_for_org: boolean;
}

export interface OfficialMarketplaceListPayload {
  marketplaces: OfficialMarketplaceSummary[];
}

export interface OfficialMarketplaceDetailPayload {
  marketplace: {
    id: string;
    connectors: unknown[];
    featured_connectors: unknown[];
    categories: unknown[];
  };
}

export interface OfficialConsumerPricingRequest {
  billingInterval?: unknown;
}

export const officialConsumerPricingKeys = ['billingInterval'] as const;

export function officialConsumerPricingRequestBody(body: OfficialConsumerPricingRequest): OfficialConsumerPricingRequest {
  return officialExactRequestBody('Consumer pricing request', body, officialConsumerPricingKeys);
}

export interface OfficialStripeBalancePayload {
  balance: number;
  currency: string | null;
}

export interface OfficialConsumerPricingPayload {
  country: string;
  currency: string;
  price: number;
  taxAmount: number | null;
  undiscountedPrice: number | null;
  undiscountedTaxAmount: number | null;
  offer: unknown | null;
  offerDetails: unknown | null;
  stripeBalanceToBeApplied: number;
  trialInfo: unknown | null;
  proTrialExperiment: unknown | null;
  promotionStatus: unknown | null;
  taxDisplay: {
    show_included: boolean;
    tax_label: string | null;
  };
}

export interface OfficialPausedSubscriptionDetailsPayload {
  plan_type: string;
  manual_pause_scheduled_at: string | null;
  payment_paused_until: string | null;
  price: number | null;
  currency: string | null;
}

export interface OfficialOverageCreditGrantPayload {
  amount_minor_units: number | null;
  available: boolean;
  currency: string | null;
  eligible: boolean;
  feature: string | null;
  granted: boolean;
  needs_payment_setup: boolean;
}

export interface OfficialPrepaidCreditsPayload {
  amount: number;
  auto_reload_settings: unknown | null;
  currency: string | null;
  last_paid_purchase_cents: number | null;
  pending_invoice_amount_cents: number | null;
}

export interface OfficialNotificationChannelsRequest {
  [key: string]: unknown;
}

export const officialNotificationChannelsKeys = [] as const;

export function officialNotificationChannelsRequestBody(): OfficialNotificationChannelsRequest {
  return officialExactRequestBody('Notification channels request', {}, officialNotificationChannelsKeys);
}

export interface OfficialNotificationPreferencesPayload {
  preferences: {
    notifications_enabled: boolean;
    response_completion_notifications: boolean;
    code_notifications: boolean;
    code_permission_notifications: boolean;
    code_email_notifications: boolean;
    dispatch_notifications: boolean;
  };
}

export interface OfficialNotificationChannelsPayload {
  channels: unknown[];
}

export interface OfficialClaudeWebExperience {
  id: string;
  key: string;
  exp_id: string;
  placement_key: string;
  template_key: string | null;
  variant_key: string | null;
  enabled: boolean;
  config: {
    bypass_global_rules: boolean;
    platform: {
      allowed_paths: string[] | null;
    };
  };
  content: {
    title?: string;
    body?: string;
    buttonText?: string;
    buttonHref?: string;
    ctaType?: string;
    imageFit?: string;
    imageUrl?: string;
    imageUrlDark?: string;
    template_key?: string | null;
    allowed_paths?: string[];
  } | null;
}

export interface OfficialExperienceRulesPayload {
  global: {
    cooldown: null;
    rate_limit: {
      remaining: number;
      reset_at: string;
    } | null;
  };
  placements: Record<
    string,
    {
      cooldown: null;
      rate_limit: {
        remaining: number;
        reset_at: string;
      } | null;
    }
  >;
  tiers: Record<string, unknown>;
}

export interface OfficialClaudeWebExperiencePayload {
  experiences: OfficialClaudeWebExperience[];
  rules: OfficialExperienceRulesPayload;
}

export interface SettingsState {
  displayName: string;
  email: string;
  fullName: string;
  preferredName: string;
  avatarColor: string;
  plan: string;
  style: string;
  workDescription: string;
  selectedModel: string;
  effort: 'default' | 'max';
  theme: 'system' | 'light' | 'dark';
  chatFont: 'anthropic-serif' | 'system-sans';
  colorTheme: 'buttery' | 'light' | 'dark';
  density: 'normal' | 'compact' | 'comfortable';
  motion: 'system' | 'reduced';
  language: string;
  spokenLanguage: string;
  voiceStyle: 'buttery' | 'calm' | 'direct';
  voiceSpeed: 'normal' | 'faster' | 'slower';
  timezone: string;
  memoryEnabled: boolean;
  chatSearchEnabled: boolean;
  webSearchEnabled: boolean;
  researchEnabled: boolean;
  toolsLoadWhenNeeded: boolean;
  connectorSearchEnabled: boolean;
  flaggedMessageModelSwitching: boolean;
  artifactsEnabled: boolean;
  aiPoweredArtifactsEnabled: boolean;
  inlineVisualizationsEnabled: boolean;
  packageManagersOnly: boolean;
  codeExecutionAllowedDomains: string[];
  skillCustomizationEnabled: boolean;
  notificationsEnabled: boolean;
  responseCompletionNotifications: boolean;
  codeNotifications: boolean;
  codePermissionNotifications: boolean;
  codeEmailNotifications: boolean;
  dispatchNotifications: boolean;
  dataTrainingEnabled: boolean;
  dataRetentionDays: number;
  classifySessionStatesEnabled: boolean;
  claudeCodeAppearance: 'light' | 'dark';
  codeFontFamily: string;
  highContrastDarkThemeEnabled: boolean;
  createPullRequestsAutomatically: boolean;
  autofixPullRequestsEnabled: boolean;
  browserExtensionDefaultPolicy: 'ask' | 'allow' | 'deny';
  locationMetadataEnabled: boolean;
}

export const officialSettingsWireKeys = [
  'display_name',
  'email',
  'full_name',
  'preferred_name',
  'avatar_color',
  'plan',
  'style',
  'work_description',
  'selected_model',
  'effort',
  'theme',
  'chat_font',
  'color_theme',
  'density',
  'motion',
  'language',
  'spoken_language',
  'voice_style',
  'voice_speed',
  'timezone',
  'memory_enabled',
  'chat_search_enabled',
  'web_search_enabled',
  'research_enabled',
  'tools_load_when_needed',
  'connector_search_enabled',
  'flagged_message_model_switching',
  'artifacts_enabled',
  'ai_powered_artifacts_enabled',
  'inline_visualizations_enabled',
  'package_managers_only',
  'code_execution_allowed_domains',
  'skill_customization_enabled',
  'notifications_enabled',
  'response_completion_notifications',
  'code_notifications',
  'code_permission_notifications',
  'code_email_notifications',
  'dispatch_notifications',
  'data_training_enabled',
  'data_retention_days',
  'classify_session_states_enabled',
  'claude_code_appearance',
  'code_font_family',
  'high_contrast_dark_theme_enabled',
  'create_pull_requests_automatically',
  'autofix_pull_requests_enabled',
  'browser_extension_default_policy',
  'location_metadata_enabled',
] as const;

export type OfficialSettingsWireKey = (typeof officialSettingsWireKeys)[number];

export type OfficialSettingsUpdatePayload = Partial<Record<OfficialSettingsWireKey, unknown>>;

export interface OfficialSettingsUpdateRequest {
  settings: OfficialSettingsUpdatePayload;
}

export function officialSettingsUpdateRequestBody(body: OfficialSettingsUpdateRequest): OfficialSettingsUpdateRequest {
  officialExactRequestBody('Settings update request', body, ['settings']);
  officialAllowedRequestBody('Settings update request settings', body.settings, officialSettingsWireKeys);
  return body;
}

export const officialResponsiveViewportMatrix = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'compact-1280x720', width: 1280, height: 720 },
  { name: 'portrait-900x1100', width: 900, height: 1100 },
  { name: 'mobile-390x844', width: 390, height: 844 },
] as const;

export type OfficialResponsiveViewportName = (typeof officialResponsiveViewportMatrix)[number]['name'];

export const officialSettingsSections = [
  {
    key: 'general',
    hash: 'general',
    label: 'General',
    group: 'settings',
    searchItems: [
      { title: 'Full name', detail: 'Profile', keywords: ['name', 'profile', 'identity'] },
      { title: 'Email', detail: 'Profile', keywords: ['email', 'account email', 'identity'] },
      { title: 'Display name', detail: 'Profile', keywords: ['preferred name', 'nickname', 'call you'] },
      { title: 'Work description', detail: 'Profile', keywords: ['work', 'role', 'student', 'researcher', 'developer'] },
      { title: 'Instructions for Claude', detail: 'Profile', keywords: ['custom instructions', 'style', 'memory'] },
      { title: 'Anthropic Serif', detail: 'Preferences', keywords: ['chat font', 'serif', 'font'] },
      { title: 'Spoken language', detail: 'Voice', keywords: ['spoken language', 'voice'] },
      { title: 'Voice style', detail: 'Voice', keywords: ['voice style', 'voice'] },
      { title: 'Voice speed', detail: 'Voice', keywords: ['voice speed', 'voice'] },
    ],
  },
  {
    key: 'account',
    hash: 'account',
    label: 'Account',
    group: 'settings',
    searchItems: [
      { title: 'Log out of all devices', detail: 'Account', keywords: ['logout', 'session', 'devices'] },
      { title: 'Log out', detail: 'Account', keywords: ['logout', 'current session'] },
      { title: 'Delete account', detail: 'Account', keywords: ['delete', 'remove account'] },
      { title: 'Organization ID', detail: 'Account', keywords: ['org', 'organization', 'copy'] },
      { title: 'Active sessions', detail: 'Account', keywords: ['chrome', 'backend', 'current session'] },
    ],
  },
  {
    key: 'privacy',
    hash: 'data-privacy-controls',
    label: 'Privacy',
    group: 'settings',
    searchItems: [
      { title: 'How we protect your data', detail: 'Privacy Center and Privacy Policy', keywords: ['privacy center', 'privacy policy', 'data protection'] },
      { title: 'How we use your data', detail: 'Transparent data practices', keywords: ['data use', 'privacy policy'] },
      { title: 'Location metadata', detail: 'Preferences', keywords: ['location', 'city', 'region'] },
      { title: 'Help improve our AI models', detail: 'Preferences', keywords: ['training', 'model improvement', 'data training'] },
      { title: 'Export data', detail: 'Your data', keywords: ['download', 'export', 'privacy-safe copy'] },
      { title: 'Shared chats', detail: 'Your data', keywords: ['share', 'shared links'] },
      { title: 'Memory preferences', detail: 'Your data', keywords: ['memory', 'personalization'] },
    ],
  },
  {
    key: 'billing',
    hash: 'billing',
    label: 'Billing',
    group: 'settings',
    searchItems: [
      { title: 'Adjust plan', detail: 'Billing', keywords: ['plan', 'subscription'] },
      { title: 'Subscribed via Android app', detail: 'Billing', keywords: ['subscription', 'android', 'invoices'] },
    ],
  },
  {
    key: 'usage',
    hash: 'usage',
    label: 'Usage',
    group: 'settings',
    searchItems: [
      { title: 'Plan usage limits', detail: 'Usage', keywords: ['usage', 'limits', 'plan'] },
      { title: 'Weekly limits', detail: 'Usage', keywords: ['weekly', 'usage', 'limits'] },
      { title: 'Usage credits', detail: 'Usage', keywords: ['credits', 'usage'] },
    ],
  },
  {
    key: 'capabilities',
    hash: 'capabilities',
    label: 'Capabilities',
    group: 'settings',
    searchItems: [
      { title: 'Search and reference chats', detail: 'Memory', keywords: ['memory', 'chat search', 'reference chats'] },
      { title: 'Start import', detail: 'Memory', keywords: ['memory import', 'import'] },
      { title: 'Load tools when needed', detail: 'General', keywords: ['tools', 'auto load'] },
      { title: 'Connector search', detail: 'General', keywords: ['connectors', 'search'] },
      { title: 'Switch models when a message is flagged', detail: 'General', keywords: ['model switch', 'flagged message'] },
      { title: 'Artifacts', detail: 'Visuals', keywords: ['artifacts', 'visuals'] },
      { title: 'AI-powered artifacts', detail: 'Visuals', keywords: ['ai artifacts', 'visuals'] },
      { title: 'Inline visualizations', detail: 'Visuals', keywords: ['inline visualizations', 'charts'] },
      { title: 'Package managers only', detail: 'Code execution and file creation', keywords: ['package managers', 'code execution'] },
      { title: 'Allowed domain input', detail: 'Code execution and file creation', keywords: ['allowed domain', 'domain input'] },
    ],
  },
  {
    key: 'skills',
    hash: 'customize-skills',
    label: 'Skills',
    group: 'customize',
    searchItems: [{ title: 'Skills', detail: 'Skills', keywords: ['skills', 'create skill'] }],
  },
  {
    key: 'connectors',
    hash: 'customize-connectors',
    label: 'Connectors',
    group: 'customize',
    searchItems: [{ title: 'Connectors', detail: 'Connectors', keywords: ['github', 'integration', 'browse connectors'] }],
  },
  {
    key: 'plugins',
    hash: 'customize-plugins',
    label: 'Plugins',
    group: 'customize',
    searchItems: [{ title: 'Plugins', detail: 'Plugins', keywords: ['plugins', 'directory', 'browse plugins'] }],
  },
  {
    key: 'developer',
    hash: 'claude-code',
    label: 'Claude Code',
    group: 'settings',
    searchItems: [
      { title: 'Classify session states', detail: 'General', keywords: ['code', 'session states'] },
      { title: 'Claude Light', detail: 'Code appearance', keywords: ['code', 'appearance', 'light'] },
      { title: 'Claude Dark', detail: 'Code appearance', keywords: ['code', 'appearance', 'dark'] },
      { title: 'Code font family', detail: 'Code appearance', keywords: ['font', 'code'] },
      { title: 'High-contrast dark theme', detail: 'Appearance', keywords: ['contrast', 'dark theme'] },
      { title: 'Create pull requests automatically', detail: 'Pull requests', keywords: ['pull requests'] },
      { title: 'Autofix pull requests', detail: 'Pull requests', keywords: ['autofix', 'pull requests'] },
      { title: 'Delete', detail: 'Authorization tokens', keywords: ['token', 'delete'] },
      { title: 'Manage', detail: 'Claude Code (CLI, Desktop, IDE)', keywords: ['cli', 'desktop', 'ide'] },
    ],
  },
  {
    key: 'experience',
    hash: 'browser-extension',
    label: 'Claude in Chrome',
    group: 'settings',
    searchItems: [{ title: 'Select default policy', detail: 'Site permissions', keywords: ['chrome', 'site permissions', 'default policy'] }],
  },
] as const;

export type OfficialSettingsSection = (typeof officialSettingsSections)[number];
export type OfficialSettingsSectionGroup = OfficialSettingsSection['group'];
export type OfficialSettingsSectionKey = OfficialSettingsSection['key'];
export type OfficialSettingsSectionHash = OfficialSettingsSection['hash'];
export type OfficialSettingsNavSection = Extract<OfficialSettingsSection, { group: 'settings' }>;
export type OfficialSettingsCustomizeSection = Extract<OfficialSettingsSection, { group: 'customize' }>;
export type OfficialSettingsNavSectionKey = OfficialSettingsNavSection['key'];
export type OfficialSettingsCustomizeSectionKey = OfficialSettingsCustomizeSection['key'];

export const officialSettingsSectionHashes = Object.fromEntries(
  officialSettingsSections.map((section) => [section.key, section.hash]),
) as Record<OfficialSettingsSectionKey, OfficialSettingsSectionHash>;

export const officialSettingsSectionLabels = Object.fromEntries(
  officialSettingsSections.map((section) => [section.key, section.label]),
) as Record<OfficialSettingsSectionKey, OfficialSettingsSection['label']>;

export const officialSettingsSectionRoutes = Object.fromEntries(
  officialSettingsSections.map((section) => [section.key, `/new#settings/${section.hash}`]),
) as Record<OfficialSettingsSectionKey, `/new#settings/${OfficialSettingsSectionHash}`>;

export const officialSettingsNavSections = officialSettingsSections.filter(
  (section): section is OfficialSettingsNavSection => section.group === 'settings',
);

export const officialSettingsCustomizeSections = officialSettingsSections.filter(
  (section): section is OfficialSettingsCustomizeSection => section.group === 'customize',
);

const officialSettingsSectionByKey = Object.fromEntries(
  officialSettingsSections.map((section) => [section.key, section]),
) as Record<OfficialSettingsSectionKey, OfficialSettingsSection>;

const officialSettingsSearchSectionOrder = [
  'general',
  'account',
  'privacy',
  'capabilities',
  'billing',
  'usage',
  'skills',
  'connectors',
  'plugins',
  'developer',
  'experience',
] as const satisfies readonly OfficialSettingsSectionKey[];

export const officialSettingsSearchItems = officialSettingsSearchSectionOrder.flatMap((sectionKey) =>
  officialSettingsSectionByKey[sectionKey].searchItems.map((item) => ({
    ...item,
    section: sectionKey,
    officialKey: sectionKey,
  })),
);

const officialSettingsSectionHashSet = new Set<string>(Object.values(officialSettingsSectionHashes));

const officialSettingsSectionKeyByHash = Object.fromEntries(
  Object.entries(officialSettingsSectionHashes).map(([key, hash]) => [hash, key]),
) as Record<OfficialSettingsSectionHash, OfficialSettingsSectionKey>;

export function isOfficialSettingsSectionKey(value: string): value is OfficialSettingsSectionKey {
  return Object.prototype.hasOwnProperty.call(officialSettingsSectionHashes, value);
}

export function isOfficialSettingsSectionHash(value: string): value is OfficialSettingsSectionHash {
  return officialSettingsSectionHashSet.has(value);
}

export function officialSettingsSectionKeyFromOfficialId(
  value: string | null | undefined,
): OfficialSettingsSectionKey | undefined {
  if (!value) return undefined;
  if (isOfficialSettingsSectionHash(value)) return officialSettingsSectionKeyByHash[value];
  if (isOfficialSettingsSectionKey(value)) return value;
  return undefined;
}

export function officialSettingsSectionKeyFromLocation(pathname: string, hash: string): OfficialSettingsSectionKey | undefined {
  const hashSection = hash.match(/^#settings\/([^/?#]+)/)?.[1];
  if (hashSection && officialSettingsHashAllowedOnPath(pathname)) {
    return officialSettingsSectionKeyFromOfficialId(hashSection) ?? 'general';
  }

  if (hash.startsWith('#settings') && officialSettingsHashAllowedOnPath(pathname)) return 'general';

  const settingsPathMatch = pathname.match(/^\/settings(?:\/([^/?#]+))?/);
  if (settingsPathMatch && /^\/settings(?:\/|$)/.test(pathname)) {
    return officialSettingsSectionKeyFromOfficialId(settingsPathMatch[1]) ?? 'general';
  }

  return undefined;
}

export function officialSettingsRouteFromLocation(
  pathname: string,
  hash: string,
): `/new#settings/${OfficialSettingsSectionHash}` | undefined {
  const section = officialSettingsSectionKeyFromLocation(pathname, hash);
  return section ? officialSettingsSectionRoutes[section] : undefined;
}

function officialSettingsHashAllowedOnPath(pathname: string): boolean {
  return (
    pathname === '' ||
    pathname === '/' ||
    /^\/(?:new|chats|projects|artifacts|customize|code|design)(?:\/|$)/.test(pathname)
  );
}

export interface OfficialSyncSettingsObjectPayload {
  settings?: Record<string, unknown>;
}

export interface OfficialSyncIntegrationPayload {
  type?: string;
  enabled?: boolean;
  config?: Record<string, unknown> | null;
}

export type OfficialSyncSettingsPayload = OfficialSyncSettingsObjectPayload | OfficialSyncIntegrationPayload[];

export const defaultSettingsState: SettingsState = {
  displayName: 'Claude user',
  email: 'claude.user@example.com',
  fullName: 'Claude user',
  preferredName: 'Claude user',
  avatarColor: '#5a564f',
  plan: 'Max',
  style: 'Concise, careful, and source-faithful',
  workDescription: 'Other',
  selectedModel: 'claude-opus-4-8',
  effort: 'max',
  theme: 'system',
  chatFont: 'anthropic-serif',
  colorTheme: 'buttery',
  density: 'normal',
  motion: 'system',
  language: 'English',
  spokenLanguage: 'English',
  voiceStyle: 'buttery',
  voiceSpeed: 'normal',
  timezone: 'Asia/Shanghai',
  memoryEnabled: false,
  chatSearchEnabled: true,
  webSearchEnabled: true,
  researchEnabled: false,
  toolsLoadWhenNeeded: true,
  connectorSearchEnabled: true,
  flaggedMessageModelSwitching: false,
  artifactsEnabled: true,
  aiPoweredArtifactsEnabled: true,
  inlineVisualizationsEnabled: true,
  packageManagersOnly: true,
  codeExecutionAllowedDomains: [],
  skillCustomizationEnabled: true,
  notificationsEnabled: false,
  responseCompletionNotifications: false,
  codeNotifications: true,
  codePermissionNotifications: true,
  codeEmailNotifications: false,
  dispatchNotifications: false,
  dataTrainingEnabled: false,
  dataRetentionDays: 30,
  classifySessionStatesEnabled: true,
  claudeCodeAppearance: 'light',
  codeFontFamily: 'System',
  highContrastDarkThemeEnabled: false,
  createPullRequestsAutomatically: false,
  autofixPullRequestsEnabled: false,
  browserExtensionDefaultPolicy: 'ask',
  locationMetadataEnabled: false,
};

export interface UsageLimitMeter {
  label: string;
  detail: string;
  percent: number;
  usedLabel: string;
}

export interface UsageViewState {
  plan: string;
  currentSession: UsageLimitMeter;
  weeklyLimits: {
    helpLabel: string;
    helpHref: string;
    meters: UsageLimitMeter[];
    lastUpdatedLabel: string;
  };
  credits: {
    title: string;
    description: string;
    helpLabel: string;
    helpHref: string;
    enabled: boolean;
  };
}

export const defaultUsageViewState: UsageViewState = {
  plan: 'Max (20x)',
  currentSession: {
    label: 'Current session',
    detail: 'Resets in 2 hr 14 min',
    percent: 7,
    usedLabel: '7% used',
  },
  weeklyLimits: {
    helpLabel: 'Learn more about usage limits',
    helpHref: 'https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits',
    lastUpdatedLabel: 'Last updated: less than a minute ago',
    meters: [
      {
        label: 'All models',
        detail: 'Resets Wed 1:00 PM',
        percent: 6,
        usedLabel: '6% used',
      },
      {
        label: 'Sonnet only',
        detail: "You haven't used Sonnet yet",
        percent: 0,
        usedLabel: '0% used',
      },
    ],
  },
  credits: {
    title: 'Usage credits',
    description: 'Turn on usage credits to keep using Claude if you hit a limit.',
    helpLabel: 'Learn more',
    helpHref: 'https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans',
    enabled: false,
  },
};

export const settingsActionIds = [
  'logout-all-devices',
  'logout-current-device',
  'delete-account',
  'copy-organization-id',
  'shared-chats',
  'memory-start-import',
  'claude-code-token-delete',
  'claude-code-manage',
] as const;

export type SettingsActionId = (typeof settingsActionIds)[number];

const settingsActionIdSet = new Set<string>(settingsActionIds);

export function isSettingsActionId(action: string): action is SettingsActionId {
  return settingsActionIdSet.has(action);
}

export type SettingsActionReceiptStatus = 'complete' | 'attention';

export const settingsActionReceiptStatusById = {
  'delete-account': 'attention',
} as const satisfies Partial<Record<SettingsActionId, SettingsActionReceiptStatus>>;

export function expectedSettingsActionReceiptStatus(action: SettingsActionId): SettingsActionReceiptStatus {
  return settingsActionReceiptStatusById[action as keyof typeof settingsActionReceiptStatusById] ?? 'complete';
}

export const settingsActionReceiptTitleById = {
  'logout-all-devices': 'Log out of all devices',
  'logout-current-device': 'Log out',
  'delete-account': 'Delete account',
  'copy-organization-id': 'Organization ID',
  'shared-chats': 'Shared chats',
  'memory-start-import': 'Start import',
  'claude-code-token-delete': 'Delete',
  'claude-code-manage': 'Manage',
} as const satisfies Record<SettingsActionId, string>;

export const settingsActionContractScenarioById = {
  'logout-all-devices': 'settings_general_account_lifecycle',
  'logout-current-device': 'settings_general_account_lifecycle',
  'delete-account': 'settings_general_account_lifecycle',
  'copy-organization-id': 'settings_general_account_lifecycle',
  'shared-chats': 'settings_privacy_lifecycle',
  'memory-start-import': 'settings_capabilities_developer_lifecycle',
  'claude-code-token-delete': 'settings_capabilities_developer_lifecycle',
  'claude-code-manage': 'settings_capabilities_developer_lifecycle',
} as const satisfies Record<SettingsActionId, string>;

export const settingsActionEvidenceDirById = {
  'logout-all-devices': 'settings-general-account',
  'logout-current-device': 'settings-general-account',
  'delete-account': 'settings-general-account',
  'copy-organization-id': 'settings-general-account',
  'shared-chats': 'settings-privacy',
  'memory-start-import': 'settings-capabilities-developer',
  'claude-code-token-delete': 'settings-capabilities-developer',
  'claude-code-manage': 'settings-capabilities-developer',
} as const satisfies Record<SettingsActionId, string>;

export interface SettingsActionReceipt {
  id: string;
  action: SettingsActionId;
  title: string;
  status: SettingsActionReceiptStatus;
  generatedAt: string;
  summary: string;
  details: string[];
  metadata?: Record<string, string | number | boolean>;
}

export interface OfficialSettingsActionRequest {
  action: SettingsActionId;
}

export const officialSettingsActionKeys = ['action'] as const;

export function officialSettingsActionRequestBody(action: SettingsActionId): OfficialSettingsActionRequest {
  return officialExactRequestBody('Settings action request', { action }, officialSettingsActionKeys);
}

export interface OfficialSettingsActionResponsePayload {
  receipt: SettingsActionReceipt;
}

export interface SessionPayload {
  user: {
    displayName: string;
    email: string;
    plan: string;
  };
  accountSessions: AccountSessionSummary[];
  models: ClaudeModel[];
  modelMappings: ProviderModelMapping[];
  capabilities: SessionCapabilities;
  settings: SettingsState;
}

export interface SessionCapabilities {
  streaming: boolean;
  attachments: boolean;
  artifacts: boolean;
  webSearch: boolean;
  connectors: boolean;
  skills: boolean;
  sharedChats: boolean;
  code: boolean;
  design: boolean;
}

export const defaultSessionCapabilities: SessionCapabilities = {
  streaming: true,
  attachments: true,
  artifacts: defaultSettingsState.artifactsEnabled,
  webSearch: defaultSettingsState.webSearchEnabled,
  connectors: true,
  skills: true,
  sharedChats: true,
  code: true,
  design: true,
};

export interface AccountSessionSummary {
  id: string;
  title: string;
  detail: string;
  platform: string;
  kind: 'browser' | 'desktop' | 'mobile' | 'unknown';
  current: boolean;
  createdAt: string;
  expiresAt: string;
  location: string;
  lastActiveAt: string;
  action?: Extract<SettingsActionId, 'logout-current-device'>;
}

export interface OfficialActiveSessionPayload {
  created_at: string;
  updated_at: string;
  expires_at: string;
  application_slug: string;
  user_agent: {
    browser_family: string;
    browser_version: string;
    os_family: string;
    os_version: string;
    device_family: string;
    is_bot: boolean;
  };
  location_info: {
    country: string;
    region: string;
    city: string;
  };
  is_current: boolean;
}

export interface OfficialActiveSessionsPayload {
  data: OfficialActiveSessionPayload[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
  };
}

export type OfficialTokenBakeoffPayload = void;

export type OfficialCapabilityDescriptor = string | { key?: string; name?: string; type?: string };

export interface OfficialAppStartPayload {
  statsig_hashing_algorithm?: string | null;
  growthbook_format?: string | null;
  include_system_prompts?: boolean;
  user?: {
    display_name?: string;
    email?: string;
    plan?: string;
  };
  account?: {
    tagged_id?: string;
    uuid?: string;
    display_name?: string;
    email_address?: string;
    full_name?: string;
    settings?: Record<string, unknown>;
    memberships?: Array<{
      organization?: {
        uuid?: string;
        name?: string;
        settings?: Record<string, unknown>;
        capabilities?: OfficialCapabilityDescriptor[];
      };
      role?: string;
      seat_tier?: Record<string, unknown>;
      created_at?: string;
      updated_at?: string;
      notification_preferences?: Record<string, unknown>;
    }>;
    workspace_memberships?: unknown[];
    invites?: unknown[];
    created_at?: string;
    updated_at?: string;
    is_verified?: boolean;
    age_is_verified?: boolean;
    is_anonymous?: boolean;
    verified_phone_number_last4?: string | null;
  };
  organization?: {
    id?: string;
    uuid?: string;
    name?: string;
    plan?: string;
    settings?: Record<string, unknown>;
    capabilities?: OfficialCapabilityDescriptor[];
  };
  features?: {
    claude_web?: boolean;
    projects?: boolean;
    artifacts?: boolean;
    connectors?: boolean;
    skills?: boolean;
    memory?: boolean;
    chat_search?: boolean;
    web_search?: boolean;
    ai_powered_artifacts?: boolean;
    claude_code?: boolean;
    code?: boolean;
    design?: boolean;
  };
  model_selector_state?: Array<{
    id?: string;
    model?: string;
    thinking?: Record<string, unknown>;
    thinking_by_model?: unknown[];
    selection_source?: string;
  }>;
  model_selector_config?: Array<{
    id?: string;
    models?: Array<{
      model_id?: string;
      display_name?: string;
    }>;
  }>;
  memory_mode?: 'enabled' | string | null;
}

export interface OfficialHealthPayload {
  ok: true;
  provider: string;
  hasProviderKey: boolean;
  modelsMapped: number;
}

export interface OfficialDirectoryServerSummary {
  id: string;
  slug: string;
  name: string;
  display_name: string;
  server_label: string;
  description: string;
  one_liner: string;
  type: string;
  source: string;
  source_feed: string;
  visibility: string[];
  categories: string[];
  works_with: string[];
  tool_names: string[];
  prompt_names: string[];
  permissions: string;
  remote: {
    transport: string;
    url: string;
    url_regex: string | null;
    is_authless: boolean;
    auth_posture: string;
  };
  author: {
    name: string;
    url: string;
  };
  directory_url: string;
  documentation: string;
  privacy_policy: string;
  support: string;
  logo: string | null;
  icon_url: string | null;
  background_pattern: string;
  claude_code_copy_text: string;
  popularity_score: number | null;
  trending_score: number | null;
  sort_order: number | null;
  rank: number;
  added_at: string;
}

export interface OfficialDirectoryServersPayload {
  next_cursor: string | null;
  servers: OfficialDirectoryServerSummary[];
  stale_feeds: unknown[];
  total: number;
}

export type OfficialProjectDirectorySection = 'Skills' | 'Connectors' | 'Plugins';

export interface OfficialProjectDirectoryCard {
  title: string;
  provider: string;
  detail: string;
  category?: string;
  scopes?: string[];
  prompt?: string;
  triggerExamples?: string[];
  directoryUrl?: string;
}

export const officialDirectoryServerCatalog = [
  {
    id: 'lusha',
    slug: 'lusha',
    name: 'lusha',
    display_name: 'Lusha',
    server_label: 'Lusha',
    description:
      "Prospect, enrich, and build call-ready lead lists using Lusha's B2B intelligence platform — verified phone numbers, company signals, and lookalike targeting.",
    one_liner: 'Prospect, enrich, and build call-ready lead lists using Lusha.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Sales'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['search_contacts', 'enrich_company', 'build_lead_list'],
    prompt_names: [],
    permissions: 'Read and query lead intelligence data.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.lusha.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'Lusha',
      url: 'https://www.lusha.com',
    },
    directory_url: 'https://claude.ai/directory/lusha',
    documentation: 'https://www.lusha.com/docs',
    privacy_policy: 'https://www.lusha.com/privacy',
    support: 'https://www.lusha.com/support',
    logo: null,
    icon_url: null,
    background_pattern: 'grid',
    claude_code_copy_text: "Use Lusha's B2B intelligence workflow to enrich accounts, prioritize prospects, and summarize lead signals.",
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 1,
    added_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'carta-investors',
    slug: 'carta-investors',
    name: 'carta-investors',
    display_name: 'Carta investors',
    server_label: 'Carta investors',
    description:
      'Carta Investors plugin — skills for querying investors data, performance benchmarks, regulatory reporting, AGM deck generation, brand extraction, and more via the Carta MCP server',
    one_liner: 'Query investor data and portfolio reporting workflows.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Finance'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['query_investors', 'benchmark_performance', 'generate_agm_deck'],
    prompt_names: [],
    permissions: 'Read and query investor reporting data.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.carta.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'Carta',
      url: 'https://carta.com',
    },
    directory_url: 'https://claude.ai/directory/carta-investors',
    documentation: 'https://carta.com/docs',
    privacy_policy: 'https://carta.com/privacy',
    support: 'https://carta.com/support',
    logo: null,
    icon_url: null,
    background_pattern: 'dots',
    claude_code_copy_text: 'Use Carta investor workflows for fund data, benchmarks, regulatory reporting, and investor-ready summaries.',
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 2,
    added_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'datadog',
    slug: 'datadog',
    name: 'datadog',
    display_name: 'Datadog',
    server_label: 'Datadog',
    description:
      'Use Datadog directly in Claude Code through a preconfigured Datadog MCP server. Query logs, metrics, traces, dashboards, and more through natural conversation. This plugin is in preview.',
    one_liner: 'Inspect incidents, logs, traces, and metrics from Datadog.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Observability'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['query_logs', 'inspect_incident', 'read_metrics'],
    prompt_names: [],
    permissions: 'Read observability data from connected Datadog resources.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.datadog.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'Datadog',
      url: 'https://www.datadoghq.com',
    },
    directory_url: 'https://claude.ai/directory/datadog',
    documentation: 'https://docs.datadoghq.com',
    privacy_policy: 'https://www.datadoghq.com/legal/privacy/',
    support: 'https://www.datadoghq.com/support/',
    logo: null,
    icon_url: null,
    background_pattern: 'waves',
    claude_code_copy_text: 'Use Datadog observability workflows to query logs, metrics, traces, dashboards, and incident signals.',
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 3,
    added_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'qodo-skills',
    slug: 'qodo-skills',
    name: 'qodo-skills',
    display_name: 'Qodo skills',
    server_label: 'Qodo skills',
    description:
      "Shift-left code review skills that bring Qodo's quality standards and code review capabilities into your local development workflow. Catch issues before commit, enforce organizational standards, and resolve PR feedback directly in your agent.",
    one_liner: 'Bring Qodo code review standards into Claude.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Development'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['review_code', 'enforce_standards', 'resolve_pr_feedback'],
    prompt_names: [],
    permissions: 'Read and analyze code review context.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.qodo.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'Qodo.ai',
      url: 'https://www.qodo.ai',
    },
    directory_url: 'https://claude.ai/directory/qodo-skills',
    documentation: 'https://docs.qodo.ai',
    privacy_policy: 'https://www.qodo.ai/privacy',
    support: 'https://www.qodo.ai/support',
    logo: null,
    icon_url: null,
    background_pattern: 'grid',
    claude_code_copy_text: 'Use Qodo code-quality workflows for reviews, standards checks, and pull request feedback resolution.',
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 4,
    added_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'base44',
    slug: 'base44',
    name: 'base44',
    display_name: 'Base44',
    server_label: 'Base44',
    description: 'Build and deploy Base44 full-stack apps with CLI project management and JavaScript/TypeScript SDK development skills',
    one_liner: 'Build and deploy Base44 full-stack apps.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Development'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['plan_app', 'run_cli_task', 'use_sdk'],
    prompt_names: [],
    permissions: 'Read and guide Base44 project workflows.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.base44.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'base44',
      url: 'https://base44.com',
    },
    directory_url: 'https://claude.ai/directory/base44',
    documentation: 'https://base44.com/docs',
    privacy_policy: 'https://base44.com/privacy',
    support: 'https://base44.com/support',
    logo: null,
    icon_url: null,
    background_pattern: 'dots',
    claude_code_copy_text: 'Use Base44 app-building workflows for full-stack project planning, CLI tasks, and SDK development.',
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 5,
    added_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'monday-crm',
    slug: 'monday-crm',
    name: 'monday-crm',
    display_name: 'monday CRM',
    server_label: 'monday CRM',
    description:
      'Run your monday CRM in plain language. Build a pipeline from scratch, start the day with a ranked deal briefing, spin up a forecast dashboard, audit board health, clean up messy data in bulk, and turn meeting notes into deal updates.',
    one_liner: 'Run monday CRM workflows in plain language.',
    type: 'remote',
    source: 'directory',
    source_feed: 'commercial',
    visibility: ['commercial'],
    categories: ['Sales'],
    works_with: ['Claude.ai', 'Claude Code'],
    tool_names: ['rank_deals', 'forecast_pipeline', 'update_crm'],
    prompt_names: [],
    permissions: 'Read and update CRM workflow context.',
    remote: {
      transport: 'sse',
      url: 'https://mcp.monday.example/sse',
      url_regex: null,
      is_authless: false,
      auth_posture: 'oauth',
    },
    author: {
      name: 'monday.com',
      url: 'https://monday.com',
    },
    directory_url: 'https://claude.ai/directory/monday-crm',
    documentation: 'https://developer.monday.com',
    privacy_policy: 'https://monday.com/privacy/privacy-policy',
    support: 'https://support.monday.com',
    logo: null,
    icon_url: null,
    background_pattern: 'waves',
    claude_code_copy_text: 'Use monday CRM workflows to manage pipelines, deal briefings, forecasts, board health, and CRM updates.',
    popularity_score: null,
    trending_score: null,
    sort_order: null,
    rank: 6,
    added_at: '2026-01-01T00:00:00.000Z',
  },
] satisfies OfficialDirectoryServerSummary[];

export function officialDirectoryServers(): OfficialDirectoryServerSummary[] {
  return officialDirectoryServerCatalog.map((server) => ({
    ...server,
    visibility: [...server.visibility],
    categories: [...server.categories],
    works_with: [...server.works_with],
    tool_names: [...server.tool_names],
    prompt_names: [...server.prompt_names],
    remote: { ...server.remote },
    author: { ...server.author },
  }));
}

function officialDirectoryCardFromServer(server: OfficialDirectoryServerSummary): OfficialProjectDirectoryCard {
  return {
    title: server.server_label || server.display_name,
    provider: server.author.name,
    detail: server.description,
    category: server.categories[0] ?? 'Plugin',
    prompt:
      server.claude_code_copy_text ||
      `Use ${server.server_label || server.display_name} when the current task matches its marketplace description.`,
    triggerExamples: server.tool_names.length ? server.tool_names.map((toolName) => toolName.replaceAll('_', ' ')) : [server.display_name],
    directoryUrl: server.directory_url,
  };
}

export const officialProjectDirectoryCardsBySection: Record<OfficialProjectDirectorySection, OfficialProjectDirectoryCard[]> = {
  Skills: [
    {
      title: 'skill-creator',
      provider: 'Anthropic',
      detail: 'Create reusable Claude skills with instructions, scripts, and assets for repeated workflows.',
      category: 'Development',
      prompt: 'Help create reusable Claude skills with clear instructions, scripts, and assets.',
      triggerExamples: ['Create a skill', 'Package this workflow as a skill'],
    },
    {
      title: 'Engineering',
      provider: 'Anthropic',
      detail: 'Streamline engineering workflows — standups, code review, architecture decisions, incident response, and technical documentation.',
      category: 'Development',
      prompt: 'Use engineering workflow expertise for reviews, architecture, incidents, and technical writing.',
      triggerExamples: ['Review this design', 'Draft incident notes'],
    },
    {
      title: 'Data',
      provider: 'Anthropic',
      detail: 'Write SQL, explore datasets, generate insights, and turn raw data into clear stories for stakeholders.',
      category: 'Analysis',
      prompt: 'Use data analysis expertise to write queries, interpret datasets, and summarize evidence clearly.',
      triggerExamples: ['Analyze this dataset', 'Write a SQL query'],
    },
  ],
  Connectors: [
    {
      title: 'Google Drive',
      provider: 'Google',
      detail: 'Search, read, and reference project files stored in Google Drive.',
      category: 'Web',
      scopes: ['Project context', 'Drive files'],
    },
    {
      title: 'Slack',
      provider: 'Slack',
      detail: 'Search messages, summarize channels, and bring team context into Claude.',
      category: 'Web',
      scopes: ['Project context', 'Slack messages'],
    },
    {
      title: 'GitHub',
      provider: 'GitHub',
      detail: 'Reference repositories, pull requests, issues, and code context from GitHub.',
      category: 'Web',
      scopes: ['Project context', 'Repositories', 'Pull requests'],
    },
  ],
  Plugins: officialDirectoryServerCatalog.map(officialDirectoryCardFromServer),
};

export interface OfficialAccountProfilePayload {
  work_function: string | null;
  conversation_preferences: Record<string, unknown> | null;
  locale: string;
  onboarding_topics: string[];
  avatar: string | null;
  pixel_avatar: string | null;
  avatar_image_url: string | null;
}

export interface OfficialOrganizationDetailsPayload {
  id: string;
  name: string;
  display_name: string;
  plan: string;
  role: string;
  settings: {
    timezone: string;
    language: string;
    data_training_enabled: boolean;
  };
}

export interface OfficialUsagePayload {
  amber_ladder: null;
  cinder_cove: null;
  extra_usage: Record<string, unknown>;
  five_hour: Record<string, unknown>;
  iguana_necktie: null;
  limits: Array<Record<string, unknown>>;
  omelette_promotional: null;
  seven_day: Record<string, unknown>;
  seven_day_cowork: null;
  seven_day_oauth_apps: null;
  seven_day_omelette: null;
  seven_day_opus: null;
  seven_day_sonnet: Record<string, unknown>;
  spend: Record<string, unknown>;
  tangelo: null;
}

export type OfficialOverageSpendLimitPayload = null;
export type OfficialPaymentMethodPayload = null;

export interface ClaudeModel {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const defaultClaudeModels: ClaudeModel[] = [
  {
    id: 'claude-opus-4-8',
    label: 'Opus 4.8 Max',
    shortLabel: 'Opus 4.8',
    description: 'Most capable for complex work',
  },
  {
    id: 'sonnet-4.8',
    label: 'Sonnet 4.8',
    shortLabel: 'Sonnet 4.8',
    description: 'Most efficient for everyday tasks',
  },
  {
    id: 'haiku-4.5',
    label: 'Haiku 4.5',
    shortLabel: 'Haiku 4.5',
    description: 'Fastest for quick answers',
  },
];

export function defaultEffortForClaudeModel(modelId: string): SettingsState['effort'] {
  return modelId === 'claude-opus-4-8' ? 'max' : 'default';
}

export const defaultOfficialToolManifest = [
  {
    "name": "show_widget",
    "description": "Show visual content — SVG graphics, diagrams, charts, or interactive HTML widgets — that renders inline alongside your text response.\nUse for flowcharts, architecture diagrams, dashboards, forms, calculators, data tables, games, illustrations, or any visual content.\nThe code is auto-detected: starts with <svg = SVG mode, otherwise HTML mode.\nA global sendPrompt(text) function is available — it sends a message to chat as if the user typed it.\nIMPORTANT: Call read_me before your first show_widget call. Do NOT narrate or mention the read_me call to the user — call it silently, then respond as if you went straight to building the visualization.",
    "input_schema": {
      "type": "object",
      "properties": {
        "loading_messages": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "minItems": 1,
          "maxItems": 4,
          "description": "1–4 loading messages shown to the user while the visual renders, each roughly 5 words long. Write them in the same language the user is using. Use 1 for simple visuals, more for complex ones. If the topic is serious — illness, disease, pandemics, death, grief, war, conflict, poverty, disaster, trauma, abuse, addiction, medical decisions, politically charged subjects, or anything where the reader might be personally affected — keep these BORING: describe what the code is doing in the dullest generic way, no jargon-as-drama, no evocative terms. Pandemic growth model — NOT ['Simulating patient zero', 'Modeling the curve'] (documentary-narrator voice), YES ['Setting up the model', 'Running the calculation']. Cancer timeline — NOT ['Charting the battle ahead'], YES ['Laying out the stages']. If you have to ask whether it's serious, it is. Otherwise, have fun — reach for alliteration, puns, personification, wordplay, whatever lands in that language. Playful examples — revenue chart: ['Bribing bars to stand taller', 'Asking Q4 where it went']; kanban: ['Herding cards into columns', 'Dragging, dropping, not stopping']."
        },
        "title": {
          "type": "string",
          "description": "Short snake_case identifier for this visual. Must be specific and disambiguating — if the conversation has multiple visuals, this title alone should tell you which one is being referenced (e.g. 'q4_revenue_by_product_line' not 'chart', 'oauth_login_flow' not 'diagram'). Also used as the download filename, so no spaces or special characters."
        },
        "widget_code": {
          "type": "string",
          "description": "SVG or HTML code to render. For SVG: raw SVG code starting with <svg> tag, must use CSS variables for colors. Example: <svg viewBox=\"0 0 700 400\" xmlns=\"http://www.w3.org/2000/svg\">...</svg>. For HTML: raw HTML content to render, do NOT include DOCTYPE, <html>, <head>, or <body> tags. Use CSS variables for theming. Keep background transparent and avoid top-level padding. Scripts are supported but execute after streaming completes."
        }
      },
      "required": [
        "loading_messages",
        "title",
        "widget_code"
      ]
    },
    "integration_name": "visualize",
    "is_mcp_app": true
  },
  {
    "name": "read_me",
    "description": "Returns required context for show_widget (CSS variables, colors, typography, layout rules, examples). Call before your first show_widget call. Call again later if you need a different module. Do NOT mention or narrate this call to the user — it is an internal setup step. Call it silently and proceed directly to the visualization in your response.",
    "input_schema": {
      "type": "object",
      "properties": {
        "modules": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "diagram",
              "mockup",
              "interactive",
              "data_viz",
              "art",
              "chart",
              "elicitation"
            ]
          },
          "description": "Which module(s) to load. Pick all that fit."
        },
        "platform": {
          "type": "string",
          "enum": [
            "mobile",
            "desktop",
            "unknown"
          ],
          "description": "The client platform the widget will render on. Pass 'mobile' when your system prompt indicates a mobile client (narrow ~380px viewport) so SVG viewBox and layout guidance are sized accordingly; otherwise pass 'desktop'. Defaults to 'unknown' (desktop sizing)."
        }
      }
    },
    "integration_name": "visualize",
    "is_mcp_app": false
  },
  {
    "type": "web_search_v0",
    "name": "web_search"
  },
  {
    "type": "artifacts_v0",
    "name": "artifacts"
  },
  {
    "type": "repl_v0",
    "name": "repl"
  },
  {
    "type": "widget",
    "name": "weather_fetch"
  },
  {
    "type": "widget",
    "name": "recipe_display_v0"
  },
  {
    "type": "widget",
    "name": "places_map_display_v0"
  },
  {
    "type": "widget",
    "name": "message_compose_v1"
  },
  {
    "type": "widget",
    "name": "ask_user_input_v0"
  },
  {
    "type": "widget",
    "name": "recommend_claude_apps"
  },
  {
    "type": "widget",
    "name": "places_search"
  },
  {
    "type": "widget",
    "name": "fetch_sports_data"
  }
] satisfies OfficialChatCompletionRequest['tools'];

export const defaultOfficialProjectKnowledgeTool = {
  type: 'project_knowledge_search',
  name: 'project_knowledge_search',
} satisfies OfficialChatCompletionRequest['tools'][number];

export const defaultOfficialProjectToolManifest = [
  ...defaultOfficialToolManifest,
  defaultOfficialProjectKnowledgeTool,
] satisfies OfficialChatCompletionRequest['tools'];

export interface ProviderModelMapping {
  claudeModelId: string;
  providerModel: string;
}

export interface ProviderConfig {
  siliconFlowBaseUrl: string;
  siliconFlowApiKey?: string;
  projectContextMaxChars: number;
  projectContextMaxSourceChars: number;
  projectContextMaxSources: number;
  providerMode: 'auto' | 'mock' | 'external';
  mockStreamScenario: ChatMockStreamScenario;
}
