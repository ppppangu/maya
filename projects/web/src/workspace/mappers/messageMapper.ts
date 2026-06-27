import type { ChatResponseChunk } from '@maya/assistant-protocol/official';
import type {
  WorkspaceActivity,
  WorkspaceArtifactPreview,
  WorkspaceCitation,
  WorkspaceCitationSource,
  WorkspaceCompletionReason,
  WorkspaceInteraction,
  WorkspaceMessage,
  WorkspaceMessageErrorCode,
  WorkspaceToolCall,
  WorkspaceToolResult,
  WorkspaceUsageNotice,
} from '@maya/assistant-ui/workspace';
import type { StoredMessage } from '../domainTypes';

export function toWorkspaceToolCall(tool: NonNullable<ChatResponseChunk['tool_use']>): WorkspaceToolCall {
  return {
    id: tool.id,
    name: tool.name,
    category: tool.type,
    status: tool.status,
  };
}

export function toWorkspaceActivityFromToolCall(tool: NonNullable<ChatResponseChunk['tool_use']>): WorkspaceActivity | undefined {
  const approvalId = firstString(tool.approval_key, tool.approval_key_legacy);
  if (!approvalId) return undefined;

  const label = toolLabel(tool.name);
  return {
    id: toolActivityId(tool.id),
    kind: 'tool',
    lifecycle: 'approvalRequested',
    title: `${label} needs approval`,
    name: tool.name,
    approval: {
      id: approvalId,
      prompt: firstString(tool.message) ?? `${label} is waiting for approval.`,
    },
    actions: [
      { id: `approve:${tool.id}`, label: 'Approve', kind: 'primary' },
      { id: `deny:${tool.id}`, label: 'Deny', kind: 'danger' },
    ],
  };
}

export function toWorkspaceActivityFromToolResult(result: NonNullable<ChatResponseChunk['tool_result']>): WorkspaceActivity | undefined {
  if (!result.tool_use_id) return undefined;

  return {
    id: toolActivityId(result.tool_use_id),
    kind: 'tool',
    lifecycle: result.is_error ? 'error' : 'complete',
    title: `${toolLabel(result.name ?? 'tool_result')} ${result.is_error ? 'failed' : 'completed'}`,
    name: result.name,
    ...(result.is_error ? { error: { message: 'Tool returned an error result.', recoverable: true } } : {}),
  };
}

export function toWorkspaceToolResult(result: NonNullable<ChatResponseChunk['tool_result']>): WorkspaceToolResult {
  return {
    name: result.name,
    toolCallId: result.tool_use_id,
    status: result.is_error ? 'error' : 'complete',
    itemCount: Array.isArray(result.content) ? result.content.length : undefined,
  };
}

export function toWorkspaceArtifactPreview(artifact: NonNullable<ChatResponseChunk['artifact']>): WorkspaceArtifactPreview {
  return {
    id: artifact.id,
    title: artifact.title,
    artifactType: artifact.artifactType,
    version: artifact.version,
    preview: artifact.preview,
  };
}

export function toWorkspaceInteraction(interaction: NonNullable<ChatResponseChunk['interaction']>): WorkspaceInteraction {
  return {
    id: interaction.id,
    kind: interaction.kind,
    prompt: interaction.prompt,
    choices: interaction.choices.map((choice) => ({ id: choice.id, label: choice.label })),
  };
}

export function toWorkspaceCitation(citation: NonNullable<ChatResponseChunk['citation']>): WorkspaceCitation {
  const ended = citation.ended ?? citation.isEnded ?? citation.is_ended;

  return {
    id: citation.uuid,
    title: citation.title,
    url: citation.url,
    sourceName: citation.origin_tool_name,
    sources: citation.sources?.map(toWorkspaceCitationSource),
    completed: Boolean(ended || citation.status === 'complete' || citation.status === 'completed' || citation.status === 'ended'),
  };
}

export function toWorkspaceUsageNotice(limit: NonNullable<ChatResponseChunk['message_limit']>): WorkspaceUsageNotice {
  return {
    kind: toWorkspaceMessageLimitKind(limit.type),
    claim: limit.representativeClaim,
    resetsAt: limit.resetsAt,
    remaining: limit.remaining,
    perModelLimit: limit.perModelLimit,
  };
}

export function toWorkspaceCompletionReason(reason: string | undefined): WorkspaceCompletionReason | undefined {
  if (reason === 'end_turn') return 'completed';
  if (reason === 'stop_sequence') return 'stopSequence';
  if (reason === 'max_tokens') return 'lengthLimit';
  return reason;
}

export function toWorkspaceMessage(message: StoredMessage): WorkspaceMessage {
  const activity = activityForStoredMessage(message);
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
    ...(activity.length ? { activity } : {}),
    toolCalls: message.streamTools?.map(toWorkspaceToolCall),
    toolResults: message.streamToolResults?.map(toWorkspaceToolResult),
    artifactPreviews: message.streamArtifacts?.map(toWorkspaceArtifactPreview),
    interaction: message.streamInteraction ? toWorkspaceInteraction(message.streamInteraction) : undefined,
    citations: message.streamCitations?.map(toWorkspaceCitation),
    usageNotice: message.messageLimit ? toWorkspaceUsageNotice(message.messageLimit) : undefined,
    completionReason: toWorkspaceCompletionReason(message.stopReason),
  };
}

function activityForStoredMessage(message: StoredMessage): WorkspaceActivity[] {
  const activity = new Map<string, WorkspaceActivity>();
  for (const tool of message.streamTools ?? []) {
    const next = toWorkspaceActivityFromToolCall(tool);
    if (next) activity.set(next.id, next);
  }
  for (const result of message.streamToolResults ?? []) {
    const next = toWorkspaceActivityFromToolResult(result);
    if (next && activity.has(next.id)) activity.set(next.id, { ...activity.get(next.id), ...next });
  }
  return [...activity.values()];
}

function toWorkspaceCitationSource(source: unknown): WorkspaceCitationSource {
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
  };
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function toolActivityId(toolId: string) {
  return `tool:${toolId}`;
}

function toolLabel(name: string) {
  const label = name.replace(/[_-]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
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
