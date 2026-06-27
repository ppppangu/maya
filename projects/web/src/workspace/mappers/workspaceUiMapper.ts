import {
  chatStreamContentBlockDeltaText,
  chatStreamMessageStopReason,
  defaultClaudeModels,
  defaultSessionCapabilities,
  defaultSettingsState,
  officialProjectGDriveSyncCreateRequestBody,
  officialProjectGitHubSyncCreateRequestBody,
  officialProjectDirectoryCardsBySection,
  officialProjectSyncCreateRequestBody,
  officialProjectSyncSourceLabel,
  type ChatRenderingContext,
  type ChatResponseChunk,
  type ConnectorSummary,
  type OfficialProjectGitHubSyncConfig,
  type OfficialProjectDirectoryCard,
  type OfficialProjectDirectorySection,
  type ProjectDetailBundle,
  type OfficialProjectSyncCreateRequest,
  type OfficialProjectSyncSourceType,
  type OfficialProjectSyncSourcePayload,
  type PluginSummary,
  type SettingsActionId,
  type SettingsActionReceipt,
  type SettingsState,
  type SkillSummary,
} from '@maya/assistant-protocol/official';
import type {
  WorkspaceConnector,
  WorkspaceMessage,
  WorkspaceProjectDirectoryCard,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceProjectAccess,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceProjectSyncSource,
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
  WorkspaceSettingsSection,
  WorkspaceSettingsSummary,
  WorkspaceCitation,
  WorkspaceToolResult,
} from '@maya/assistant-ui/workspace';
import type { WorkspaceRoute } from '@maya/assistant-ui/routes';
import type { ProjectAccessSummary } from '../domainTypes';
import {
  toWorkspaceMessage,
  toWorkspaceArtifactPreview,
  toWorkspaceActivityFromToolCall,
  toWorkspaceActivityFromToolResult,
  toWorkspaceCitation,
  toWorkspaceCompletionReason,
  toWorkspaceInteraction,
  toWorkspaceToolCall,
  toWorkspaceToolResult,
  toWorkspaceUsageNotice,
} from './messageMapper';

export { toWorkspaceMessage } from './messageMapper';

export const workspaceDefaultModels = defaultClaudeModels;
export const workspaceDefaultSessionCapabilities = defaultSessionCapabilities;
export const workspaceDefaultSettingsState = defaultSettingsState;
export const workspaceProjectDirectoryCardsBySection = toWorkspaceProjectDirectoryCardsBySection(officialProjectDirectoryCardsBySection);

function toWorkspaceProjectDirectoryCardsBySection(
  cardsBySection: Record<OfficialProjectDirectorySection, OfficialProjectDirectoryCard[]>,
): WorkspaceProjectDirectoryCardsBySection {
  return {
    Skills: cardsBySection.Skills.map(toWorkspaceProjectDirectoryCard),
    Connectors: cardsBySection.Connectors.map(toWorkspaceProjectDirectoryCard),
    Plugins: cardsBySection.Plugins.map(toWorkspaceProjectDirectoryCard),
  } satisfies Record<WorkspaceProjectDirectorySection, WorkspaceProjectDirectoryCard[]>;
}

function toWorkspaceProjectDirectoryCard(card: OfficialProjectDirectoryCard): WorkspaceProjectDirectoryCard {
  return {
    title: card.title,
    provider: card.provider,
    detail: card.detail,
    ...(card.category ? { category: card.category } : {}),
    ...(card.prompt ? { prompt: card.prompt } : {}),
    ...(card.triggerExamples ? { triggerExamples: [...card.triggerExamples] } : {}),
    ...(card.scopes ? { scopes: [...card.scopes] } : {}),
    ...(card.directoryUrl ? { directoryUrl: card.directoryUrl } : {}),
  };
}

export function workspaceStreamDeltaText(chunk: ChatResponseChunk): string | undefined {
  return chatStreamContentBlockDeltaText(chunk);
}

export function workspaceStreamHasMetadata(chunk: ChatResponseChunk) {
  return Boolean(
    chunk.tool_use ||
      chunk.tool_result ||
      chunk.artifact ||
      chunk.interaction ||
      chunk.citation ||
      chunk.message_limit ||
      chatStreamMessageStopReason(chunk),
  );
}

export function mergeWorkspaceStreamMetadata(message: WorkspaceMessage, chunk: ChatResponseChunk): WorkspaceMessage {
  let next = message;

  if (chunk.tool_use) {
    const activity = toWorkspaceActivityFromToolCall(chunk.tool_use);
    next = {
      ...next,
      toolCalls: upsertStreamItem(next.toolCalls, toWorkspaceToolCall(chunk.tool_use)),
      ...(activity ? { activity: upsertStreamItem(next.activity, activity) } : {}),
    };
  }

  if (chunk.tool_result) {
    const activity = toWorkspaceActivityFromToolResult(chunk.tool_result);
    next = {
      ...next,
      toolResults: upsertToolResultItem(next.toolResults, toWorkspaceToolResult(chunk.tool_result)),
      ...(activity && next.activity?.some((item) => item.id === activity.id) ? { activity: upsertStreamItem(next.activity, activity) } : {}),
    };
  }

  if (chunk.artifact) {
    next = {
      ...next,
      artifactPreviews: upsertStreamItem(next.artifactPreviews, toWorkspaceArtifactPreview(chunk.artifact)),
    };
  }

  if (chunk.interaction) {
    next = {
      ...next,
      interaction: toWorkspaceInteraction(chunk.interaction),
    };
  }

  if (chunk.citation) {
    next = {
      ...next,
      citations: upsertCitationItem(next.citations, toWorkspaceCitation(chunk.citation)),
    };
  }

  if (chunk.message_limit) {
    next = {
      ...next,
      usageNotice: toWorkspaceUsageNotice(chunk.message_limit),
    };
  }

  const stopReason = chatStreamMessageStopReason(chunk);
  if (stopReason) {
    next = {
      ...next,
      completionReason: toWorkspaceCompletionReason(stopReason),
    };
  }

  return next;
}

function upsertStreamItem<T extends { id: string }>(items: T[] | undefined, nextItem: T): T[] {
  const nextItems = [...(items ?? [])];
  const existingIndex = nextItems.findIndex((item) => item.id === nextItem.id);
  if (existingIndex === -1) return [...nextItems, nextItem];

  nextItems[existingIndex] = {
    ...nextItems[existingIndex],
    ...nextItem,
  };
  return nextItems;
}

function upsertToolResultItem(items: WorkspaceToolResult[] | undefined, nextItem: WorkspaceToolResult): WorkspaceToolResult[] {
  const nextItems = [...(items ?? [])];
  const existingIndex = nextItem.toolCallId === undefined ? -1 : nextItems.findIndex((item) => item.toolCallId === nextItem.toolCallId);
  if (existingIndex === -1) return [...nextItems, nextItem];

  nextItems[existingIndex] = {
    ...nextItems[existingIndex],
    ...nextItem,
  };
  return nextItems;
}

function upsertCitationItem(items: WorkspaceCitation[] | undefined, nextItem: WorkspaceCitation): WorkspaceCitation[] {
  const nextItems = [...(items ?? [])];
  const existingIndex = nextItems.findIndex((item) => item.id === nextItem.id);
  if (existingIndex === -1) return [...nextItems, nextItem];

  nextItems[existingIndex] = {
    ...nextItems[existingIndex],
    ...nextItem,
  };
  return nextItems;
}

export function toWorkspaceConnector(connector: ConnectorSummary): WorkspaceConnector {
  return {
    ...connector,
    authMode: toWorkspaceConnectorAuthMode(connector.authMode),
    source: toWorkspaceConnectorSource(connector.source),
  };
}

function toWorkspaceConnectorAuthMode(authMode: ConnectorSummary['authMode']): WorkspaceConnector['authMode'] {
  return authMode === 'api_key' ? 'apiKey' : authMode;
}

function toWorkspaceConnectorSource(source: ConnectorSummary['source']): WorkspaceConnector['source'] {
  if (source === 'mcp_connector') return 'mcpConnector';
  if (source === 'remote_server') return 'remoteServer';
  return source;
}

export function toBackendSettingsActionId(action: WorkspaceSettingsActionId): SettingsActionId {
  return action;
}

export function toWorkspaceSettingsActionReceipt(receipt: SettingsActionReceipt): WorkspaceSettingsActionReceipt {
  return receipt;
}

export function toSettingsSummary(settings: SettingsState): WorkspaceSettingsSummary {
  return {
    ...defaultSettingsState,
    ...settings,
    codeExecutionAllowedDomains: settings.codeExecutionAllowedDomains ?? [],
  };
}

export function toBackendSettingsState(settings: WorkspaceSettingsSummary, base: SettingsState): SettingsState {
  return {
    ...base,
    displayName: settings.displayName,
    email: settings.email,
    fullName: settings.fullName,
    preferredName: settings.preferredName ?? base.preferredName,
    avatarColor: settings.avatarColor,
    plan: settings.plan,
    style: settings.style,
    workDescription: settings.workDescription ?? base.workDescription,
    selectedModel: settings.selectedModel,
    effort: settings.effort,
    theme: settings.theme ?? base.theme,
    colorTheme: settings.colorTheme,
    density: settings.density,
    chatFont: enumSetting(settings.chatFont, ['anthropic-serif', 'system-sans'] as const, base.chatFont),
    motion: enumSetting(settings.motion, ['system', 'reduced'] as const, base.motion),
    language: settings.language,
    spokenLanguage: settings.spokenLanguage ?? base.spokenLanguage,
    voiceStyle: enumSetting(settings.voiceStyle, ['buttery', 'calm', 'direct'] as const, base.voiceStyle),
    voiceSpeed: enumSetting(settings.voiceSpeed, ['normal', 'faster', 'slower'] as const, base.voiceSpeed),
    timezone: settings.timezone,
    memoryEnabled: settings.memoryEnabled,
    chatSearchEnabled: settings.chatSearchEnabled,
    webSearchEnabled: settings.webSearchEnabled,
    researchEnabled: settings.researchEnabled,
    toolsLoadWhenNeeded: settings.toolsLoadWhenNeeded,
    connectorSearchEnabled: settings.connectorSearchEnabled,
    flaggedMessageModelSwitching: settings.flaggedMessageModelSwitching,
    artifactsEnabled: settings.artifactsEnabled,
    aiPoweredArtifactsEnabled: settings.aiPoweredArtifactsEnabled,
    inlineVisualizationsEnabled: settings.inlineVisualizationsEnabled,
    packageManagersOnly: settings.packageManagersOnly,
    codeExecutionAllowedDomains: settings.codeExecutionAllowedDomains,
    skillCustomizationEnabled: settings.skillCustomizationEnabled,
    notificationsEnabled: settings.notificationsEnabled,
    responseCompletionNotifications: settings.responseCompletionNotifications,
    codeNotifications: settings.codeNotifications,
    codePermissionNotifications: settings.codePermissionNotifications,
    codeEmailNotifications: settings.codeEmailNotifications,
    dispatchNotifications: settings.dispatchNotifications,
    dataTrainingEnabled: settings.dataTrainingEnabled,
    dataRetentionDays: settings.dataRetentionDays ?? base.dataRetentionDays,
    classifySessionStatesEnabled: settings.classifySessionStatesEnabled,
    claudeCodeAppearance: enumSetting(settings.claudeCodeAppearance, ['light', 'dark'] as const, base.claudeCodeAppearance),
    codeFontFamily: settings.codeFontFamily,
    highContrastDarkThemeEnabled: settings.highContrastDarkThemeEnabled,
    createPullRequestsAutomatically: settings.createPullRequestsAutomatically,
    autofixPullRequestsEnabled: settings.autofixPullRequestsEnabled,
    browserExtensionDefaultPolicy: enumSetting(settings.browserExtensionDefaultPolicy, ['ask', 'allow', 'deny'] as const, base.browserExtensionDefaultPolicy),
    locationMetadataEnabled: settings.locationMetadataEnabled,
  };
}

function enumSetting<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

const connectorStatuses = new Set<ConnectorSummary['status']>(['available', 'connected', 'attention']);
const skillStatuses = new Set<SkillSummary['status']>(['enabled', 'disabled']);
const pluginStatuses = new Set<PluginSummary['status']>(['enabled', 'disabled']);

export function isConnectorStatus(status: string): status is ConnectorSummary['status'] {
  return connectorStatuses.has(status as ConnectorSummary['status']);
}

export function isSkillStatus(status: string): status is SkillSummary['status'] {
  return skillStatuses.has(status as SkillSummary['status']);
}

export function isPluginStatus(status: string): status is PluginSummary['status'] {
  return pluginStatuses.has(status as PluginSummary['status']);
}

export function toProjectSyncSourceItem(item: OfficialProjectSyncSourcePayload): WorkspaceProjectSyncSource {
  return {
    id: item.uuid,
    type: item.type,
    title: projectSyncSourceTitle(item),
    status: item.status.state,
    statusExtra: item.status.extra,
    sizeBytes: item.status.current_size_bytes,
    updatedAt: item.status.updated_at || item.updated_at,
  };
}

export function toWorkspaceProjectAccess(item: ProjectAccessSummary): WorkspaceProjectAccess {
  return {
    projectId: item.projectId,
    accounts: item.accounts.map((entry) => ({
      account: {
        id: entry.account.uuid,
        fullName: entry.account.full_name,
        displayName: entry.account.display_name,
        emailAddress: entry.account.email_address,
      },
      role: entry.role,
      createdAt: entry.created_at,
      updatedAt: entry.updated_at,
    })),
    permissions: item.permissions,
    roleAssignments: item.roleAssignments.map((entry, index) =>
      toWorkspaceProjectAccessEntity(entry, index, { kind: 'group', label: 'Project role assignment', description: 'Assigned project role' }),
    ),
    grantableShareGroups: item.grantableShareGroups.map((entry, index) =>
      toWorkspaceProjectAccessEntity(entry, index, { kind: 'group', label: 'Share group', description: 'Available to share' }),
    ),
  };
}

export function toProjectAccessSummary(projectId: string, detail: ProjectDetailBundle): ProjectAccessSummary {
  return {
    projectId,
    accounts: detail.accounts,
    permissions: detail.permissions.permissions,
    roleAssignments: detail.roles.group_assignments,
    grantableShareGroups: detail.grantableShareGroups.groups,
  };
}

function toWorkspaceProjectAccessEntity(
  value: unknown,
  index: number,
  fallback: Pick<WorkspaceProjectAccess['roleAssignments'][number], 'kind' | 'label' | 'description'>,
): WorkspaceProjectAccess['roleAssignments'][number] {
  const record = projectAccessRecord(value);
  const id =
    projectAccessString(record, ['uuid', 'id', 'group_uuid', 'group_id', 'account_uuid', 'account_id', 'organization_uuid']) ??
    `${fallback.kind}-${index}`;
  const label =
    projectAccessString(record, ['name', 'display_name', 'title', 'email', 'email_address', 'group_name', 'label']) ??
    fallback.label;
  const role = projectAccessString(record, ['role', 'permission', 'access_level']);
  const description = projectAccessString(record, ['description', 'subtitle']) ?? (role ? `Role: ${role}` : fallback.description);
  return {
    id,
    label,
    kind: projectAccessEntityKind(record, fallback.kind),
    ...(description ? { description } : {}),
    ...(role ? { role } : {}),
  };
}

function projectAccessRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function projectAccessString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function projectAccessEntityKind(
  record: Record<string, unknown>,
  fallback: WorkspaceProjectAccess['roleAssignments'][number]['kind'],
): WorkspaceProjectAccess['roleAssignments'][number]['kind'] {
  const rawKind = projectAccessString(record, ['kind', 'type', 'resource_type']);
  if (rawKind === 'user' || rawKind === 'group' || rawKind === 'organization' || rawKind === 'workspace') return rawKind;
  return fallback;
}

function projectSyncSourceTitle(item: OfficialProjectSyncSourcePayload) {
  return (
    stringConfigValue(item.config, 'title') ??
    stringConfigValue(item.config, 'uri') ??
    stringConfigValue(item.config, 'repo') ??
    stringConfigValue(item.config, 'repository') ??
    stringConfigValue(item.config, 'resource') ??
    officialProjectSyncSourceLabel(item.type)
  );
}

type ProjectDirectoryGenericSyncSource = {
  matches: readonly string[];
  syncSourceType: Exclude<OfficialProjectSyncSourceType, 'github' | 'gdrive' | 'mcpres'>;
  uri: string;
  title: string;
  provider: string;
};

const projectDirectoryGenericSyncSources = [
  {
    matches: ['slack'],
    syncSourceType: 'slack',
    uri: 'slack://slack',
    title: 'Slack',
    provider: 'Slack',
  },
  {
    matches: ['salesforce'],
    syncSourceType: 'sfdc',
    uri: 'sfdc://salesforce',
    title: 'Salesforce',
    provider: 'Salesforce',
  },
  {
    matches: ['gmail'],
    syncSourceType: 'gmail',
    uri: 'gmail://gmail',
    title: 'Gmail',
    provider: 'Google',
  },
  {
    matches: ['google calendar'],
    syncSourceType: 'gcal',
    uri: 'gcal://google-calendar',
    title: 'Google Calendar',
    provider: 'Google',
  },
  {
    matches: ['asana'],
    syncSourceType: 'asana',
    uri: 'asana://asana',
    title: 'Asana',
    provider: 'Asana',
  },
  {
    matches: ['canvas'],
    syncSourceType: 'canvas',
    uri: 'canvas://canvas',
    title: 'Canvas',
    provider: 'Canvas',
  },
  {
    matches: ['outline'],
    syncSourceType: 'outlin',
    uri: 'outlin://outline',
    title: 'Outline',
    provider: 'Outline',
  },
] as const satisfies readonly ProjectDirectoryGenericSyncSource[];

export function projectDirectoryConnectorSyncCreateRequest(input: WorkspaceProjectDirectoryConnectorCreateInput): OfficialProjectSyncCreateRequest | undefined {
  const title = input.title.trim();
  const provider = input.provider.trim();
  const normalizedTitle = normalizeConnectorSyncText(title);
  const normalizedProvider = normalizeConnectorSyncText(provider);

  if (normalizedTitle === 'google drive' || normalizedProvider === 'google') {
    return officialProjectGDriveSyncCreateRequestBody({
      uri: 'gdrive://google-drive',
      title: title || 'Google Drive',
      provider: provider || 'Google',
    });
  }

  const genericSyncSource = projectDirectoryGenericSyncSources.find((source) =>
    source.matches.some((match) => match === normalizedTitle || match === normalizedProvider),
  );
  if (genericSyncSource) {
    return officialProjectSyncCreateRequestBody({
      sync_source_type: genericSyncSource.syncSourceType,
      sync_source_config: {
        uri: genericSyncSource.uri,
        title: title || genericSyncSource.title,
      },
    });
  }

  return undefined;
}

export function githubSyncCreateRequestFromUrl(rawUrl: string) {
  return officialProjectGitHubSyncCreateRequestBody(githubSyncConfigFromUrl(rawUrl));
}

function githubSyncConfigFromUrl(rawUrl: string): OfficialProjectGitHubSyncConfig {
  const trimmedUrl = rawUrl.trim();
  const fallback = {
    uri: trimmedUrl,
    repo: trimmedUrl.replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, ''),
    branch: 'main',
    path: '',
  };

  try {
    const parsed = new URL(trimmedUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const [owner, repository] = segments;
    const repo = owner && repository ? `${owner}/${repository.replace(/\.git$/i, '')}` : fallback.repo;
    const treeIndex = segments.indexOf('tree');
    const branch = treeIndex !== -1 && segments[treeIndex + 1] ? segments[treeIndex + 1] : 'main';
    const sourcePath = treeIndex !== -1 ? segments.slice(treeIndex + 2).join('/') : '';

    return {
      uri: trimmedUrl,
      repo,
      branch,
      path: sourcePath,
    };
  } catch {
    return fallback;
  }
}

function normalizeConnectorSyncText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function stringConfigValue(config: Record<string, unknown>, key: string) {
  const value = config[key];
  if (typeof value === 'string' && value.trim()) return value;
  if (value && typeof value === 'object' && 'full_name' in value && typeof value.full_name === 'string') return value.full_name;
  if (value && typeof value === 'object' && 'name' in value && typeof value.name === 'string') return value.name;
  return undefined;
}

export function renderingModeForRoute(route: WorkspaceRoute): ChatRenderingContext['mode'] {
  if (route === 'code') return 'code';
  if (route === 'design') return 'design';
  return 'chat';
}
