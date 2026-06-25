import type { ReactNode } from 'react';
import type { WorkspaceCustomizeView, WorkspaceRoute } from './workspaceRoutes';

export type { AuthEntryProps } from './components/AuthEntry';

export type MaybePromise<T> = T | Promise<T>;
export type Nullable<T> = T | null;

export type WorkspaceProjectSortMode = 'Last updated' | 'Date created';
export type WorkspaceSettingsSection =
  | 'general'
  | 'account'
  | 'privacy'
  | 'billing'
  | 'usage'
  | 'capabilities'
  | 'skills'
  | 'connectors'
  | 'plugins'
  | 'developer'
  | 'experience';
export type WorkspaceSettingsActionId =
  | 'logout-all-devices'
  | 'logout-current-device'
  | 'delete-account'
  | 'copy-organization-id'
  | 'shared-chats'
  | 'memory-start-import'
  | 'claude-code-token-delete'
  | 'claude-code-manage';
export type WorkspaceProjectSyncSourceType =
  | 'gdrive'
  | 'github'
  | 'mcpres'
  | 'slack'
  | 'sfdc'
  | 'gmail'
  | 'gcal'
  | 'asana'
  | 'canvas'
  | 'outlin'
  | 'fiddlehead'
  | 'cuttlefish';
export type WorkspaceAttachmentEncoding = 'metadata' | 'text' | 'base64';

export interface AssistantWorkspaceShellController {
  route: WorkspaceRoute;
  sidebarOpen: boolean;
  capabilities: WorkspaceCapabilities;
  isWorkspaceLoading: boolean;
  workspaceError?: string;
  searchQuery: string;
  selectedRouteItemIds: string[];
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSidebarOpenChange: (open: boolean) => void;
  onSearchChange: (value: string) => void;
  onRouteItemSelectionChange: (itemId: string, selected: boolean) => void;
  onRouteSelectionSelectAll: (itemIds: string[]) => void;
  onRouteSelectionClear: () => void;
  onRouteSelectionArchive: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionRestore: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionDelete: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
}

export interface AssistantWorkspaceChatController {
  activeConversationId?: string;
  activeMenu: 'add' | 'model' | null;
  composerValue: string;
  messages: WorkspaceMessage[];
  conversations: WorkspaceListItem[];
  archivedConversations: WorkspaceListItem[];
  attachments: WorkspaceAttachment[];
  attachmentUploads: WorkspaceAttachmentUpload[];
  sharedChats: WorkspaceSharedChat[];
  models: WorkspaceModel[];
  isSending: boolean;
  isIncognito: boolean;
  onComposerChange: (value: string) => void;
  onMenuChange: (menu: 'add' | 'model' | null) => void;
  onSendMessage: () => MaybePromise<void>;
  onIncognitoChange: (enabled: boolean) => void;
  onSuggestionSelect: (label: string) => void;
  onAttachmentCreate: (files?: File[]) => MaybePromise<void>;
  onAttachmentCancel: (uploadId: string) => void;
  onAttachmentDownload: (attachmentId: string) => MaybePromise<void>;
  onAttachmentRemove: (attachmentId: string) => void;
  onAttachmentRetry: (uploadId: string) => MaybePromise<void>;
  onConversationSelect: (conversationId: string) => void;
  onConversationRename: (conversationId: string, title?: string) => MaybePromise<void>;
  onConversationMoveToProject: (conversationId: string, projectId: Nullable<string>) => MaybePromise<void>;
  onConversationStar: (conversationId: string, starred: boolean) => MaybePromise<void>;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationRestore: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onSharedChatRevoke: (sharedChatId: string) => MaybePromise<WorkspaceSharedChat>;
  onMessageEdit: (message: WorkspaceMessage) => void;
  onMessageFeedback: (messageId: string, feedback: Nullable<'positive' | 'negative'>) => MaybePromise<void>;
  onMessageReadAloud: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageRetry: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageVersionChange: (messageId: string, versionIndex: number) => MaybePromise<void>;
}

export interface AssistantWorkspaceProjectsController {
  activeProjectId?: string;
  projects: WorkspaceListItem[];
  sidebarProjects: WorkspaceListItem[];
  projectConversations: WorkspaceListItem[];
  projectKnowledge: WorkspaceProjectKnowledge[];
  projectKnowledgeStats: WorkspaceProjectKnowledgeStats[];
  projectSyncSources: WorkspaceProjectSyncSource[];
  projectAccess: WorkspaceProjectAccess[];
  projectSortMode: WorkspaceProjectSortMode;
  codeRepositories: WorkspaceCodeRepository[];
  codeBranches: WorkspaceCodeBranch[];
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>;
  onProjectCreateOpen: () => void;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onProjectKnowledgeCreate: (projectId: string, input: WorkspaceProjectKnowledgeCreateInput) => MaybePromise<void>;
  onProjectKnowledgeDelete: (knowledgeId: string) => MaybePromise<void>;
  onProjectGitHubBrowse: (projectId: string) => void;
  onProjectGitHubImport: (projectId: string, url: string) => MaybePromise<void>;
  onProjectDirectoryBrowse: (projectId: string) => void;
  onProjectDirectoryConnectorSyncCreate: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onProjectCustomConnectorOpen: (projectId: string) => void;
  onProjectCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onProjectSelect: (projectId: string) => void;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectSortChange: (mode: WorkspaceProjectSortMode) => void;
}

export interface AssistantWorkspaceSettingsController {
  accountSessions: WorkspaceAccountSession[];
  settings: WorkspaceSettingsSummary;
  settingsModalOpen: boolean;
  settingsModalSection: WorkspaceSettingsSection;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
  onSettingsSectionChange: (section: WorkspaceSettingsSection) => void;
  onSettingsSave: (settings: WorkspaceSettingsSummary) => MaybePromise<void>;
  onSettingsPatch: (settings: WorkspaceSettingsUpdateInput) => MaybePromise<void>;
  onSettingsDataExport: () => MaybePromise<WorkspaceDataExportReceipt>;
  onSettingsAction: (action: WorkspaceSettingsActionId) => MaybePromise<WorkspaceSettingsActionReceipt>;
}

export interface AssistantWorkspaceArtifactsController {
  activeArtifactId?: string;
  artifacts: WorkspaceListItem[];
  onArtifactSelect: (artifactId: Nullable<string>) => void;
  onArtifactSave: (artifactId: string, update: WorkspaceArtifactUpdateInput) => MaybePromise<void>;
  onArtifactDownload: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload: (artifactIds: string[]) => MaybePromise<void>;
  onArtifactArchive: (artifactId: string) => MaybePromise<void>;
  onArtifactDelete: (artifactId: string) => MaybePromise<void>;
  onArtifactCreate: () => MaybePromise<void>;
}

export interface AssistantWorkspaceDirectoryController {
  connectors: WorkspaceConnector[];
  skills: WorkspaceSkill[];
  plugins: WorkspacePlugin[];
  customizeView: WorkspaceCustomizeView;
  onConnectorDirectoryBrowse: () => void;
  onCustomConnectorOpen: () => void;
  onCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => MaybePromise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => MaybePromise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => MaybePromise<void>;
}

export interface AssistantWorkspaceProps
  extends AssistantWorkspaceShellController,
    AssistantWorkspaceChatController,
    AssistantWorkspaceProjectsController,
    AssistantWorkspaceSettingsController,
    AssistantWorkspaceArtifactsController,
    AssistantWorkspaceDirectoryController {}

export interface AssistantWorkspaceGroupedProps {
  shell: AssistantWorkspaceShellController;
  chat: AssistantWorkspaceChatController;
  projects: AssistantWorkspaceProjectsController;
  settings: AssistantWorkspaceSettingsController;
  artifacts: AssistantWorkspaceArtifactsController;
  directory: AssistantWorkspaceDirectoryController;
}

export type AssistantWorkspaceControllerProps = AssistantWorkspaceGroupedProps;
export type AssistantWorkspaceComponentProps = AssistantWorkspaceProps | AssistantWorkspaceGroupedProps;

export interface AssistantSharedChatPageProps {
  loading: boolean;
  error?: string;
  sharedChat?: WorkspaceSharedChat;
  messages: WorkspaceMessage[];
  onNewChat: () => void;
  onOpenOriginal?: () => void;
}

export interface ComposerProps {
  ariaLabel?: string;
  attachmentsSlot?: ReactNode;
  disabled?: boolean;
  footer?: ReactNode;
  placeholder?: string;
  statusSlot?: ReactNode;
  submitMode?: 'enter' | 'mod-enter';
  textareaTestId?: string;
  value: string;
  variant?: 'chat' | 'project';
  onChange: (value: string) => void;
  onSubmit: () => MaybePromise<void>;
}

export interface TranscriptProps {
  artifacts?: WorkspaceListItem[];
  messages: WorkspaceMessage[];
  readOnly?: boolean;
  userRetryVisible?: boolean;
  onArtifactSelect?: (artifactId: Nullable<string>) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: WorkspaceMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: Nullable<'positive' | 'negative'>) => MaybePromise<void>;
  onMessageReadAloud?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageRetry?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
}

export interface DialogProps {
  ariaDescribedBy?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
  role?: 'dialog' | 'alertdialog';
  title?: ReactNode;
  onClose?: () => void;
}

export interface MenuProps {
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  role?: 'group' | 'menu' | 'listbox';
  onMouseLeave?: () => void;
}

export interface SettingsDialogProps {
  accountSessions: WorkspaceAccountSession[];
  activeSection: WorkspaceSettingsSection;
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  settings: WorkspaceSettingsSummary;
  skills: WorkspaceSkill[];
  models: WorkspaceModel[];
  onClose: () => void;
  onCustomizeBrowse: (view: WorkspaceCustomizeView) => void;
  onDataExport: () => MaybePromise<WorkspaceDataExportReceipt>;
  onSettingsAction: (action: WorkspaceSettingsActionId) => MaybePromise<WorkspaceSettingsActionReceipt>;
  onSave: (settings: WorkspaceSettingsSummary) => MaybePromise<void>;
  onSectionChange: (section: WorkspaceSettingsSection) => void;
}

export interface RouteListProps {
  ariaLabel?: string;
  emptyLabel?: ReactNode;
  items: WorkspaceListItem[];
  selectedItemIds?: string[];
  onItemSelect?: (item: WorkspaceListItem) => void;
  onItemSelectionChange?: (itemId: string, selected: boolean) => void;
}

export interface WorkspaceDataExportReceipt {
  filename: string;
  exportedAt: string;
  summary: string;
}

export interface WorkspaceSettingsActionReceipt {
  id: string;
  action: WorkspaceSettingsActionId;
  title: string;
  status: 'complete' | 'attention';
  generatedAt: string;
  summary: string;
  details: string[];
  metadata?: Record<string, string | number | boolean>;
}

export interface WorkspaceSharedChat {
  id: string;
  conversationId?: string;
  title: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  revokedAt?: string | null;
}

export interface WorkspaceAccountSession {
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
  action?: Extract<WorkspaceSettingsActionId, 'logout-current-device'>;
}

export interface WorkspaceCapabilities {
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

export interface WorkspaceMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status?: 'streaming' | 'complete' | 'error';
  attachments?: WorkspaceAttachment[];
  privacy?: WorkspaceChatPrivacySnapshot;
  feedback?: 'positive' | 'negative';
  readAloudAt?: string;
  versions?: WorkspaceMessageVersion[];
  activeVersionIndex?: number;
  errorCode?: 'provider_error' | 'rate_limited' | 'backend_error' | 'malformed_stream';
  retryAfterMs?: number;
  recoverable?: boolean;
  streamTools?: WorkspaceStreamToolUse[];
  streamToolResults?: WorkspaceStreamToolResult[];
  streamArtifacts?: WorkspaceStreamArtifact[];
  streamInteraction?: WorkspaceStreamInteraction;
  streamCitations?: WorkspaceStreamCitation[];
  citations?: WorkspaceStreamCitation[];
  messageLimit?: WorkspaceStreamMessageLimit;
  stopReason?: WorkspaceStreamStopReason;
}

export interface WorkspaceChatPrivacySnapshot {
  dataTrainingEnabled: boolean;
  retentionDays: number;
  attachmentCount: number;
  submittedAt: string;
}

export interface WorkspaceArtifactVersion {
  id: string;
  artifactId?: string;
  label: string;
  title: string;
  artifactType?: 'document' | 'code' | 'canvas' | string;
  content?: string;
  preview?: string;
  createdAt: string;
  updatedAt: string;
  current: boolean;
}

export interface WorkspaceMessageVersion {
  id?: string;
  content: string;
  createdAt?: string;
}

export interface WorkspaceStreamToolUse {
  id: string;
  name: string;
  type?: string;
  input?: unknown;
  status?: 'pending' | 'running' | 'complete' | 'error';
}

export interface WorkspaceStreamToolResult {
  name: string;
  toolUseId?: string;
  content?: unknown;
  structuredContent?: unknown;
  meta?: unknown;
  isError?: boolean;
}

export interface WorkspaceStreamArtifact {
  id: string;
  title: string;
  artifactType: 'document' | 'code' | 'canvas';
  version?: number;
  preview?: string;
}

export interface WorkspaceStreamInteraction {
  id: string;
  kind: 'choice';
  prompt: string;
  choices: Array<{ id: string; label: string }>;
}

export interface WorkspaceStreamCitationPayload {
  id: string;
  title?: string;
  url?: string;
  metadata?: unknown;
  sourceName?: string;
  sources?: WorkspaceStreamCitationSource[];
}

export interface WorkspaceStreamCitationSource {
  id?: string;
  title?: string;
  url?: string;
  sourceName?: string;
  metadata?: unknown;
}

export interface WorkspaceStreamCitation extends WorkspaceStreamCitationPayload {
  ended?: boolean;
  status?: string;
  blockIndex?: number;
  startIndex?: number;
  endIndex?: number;
}

export interface WorkspaceStreamMessageLimit {
  kind: 'within_limit' | 'model' | string;
  claim?: string;
  resetsAt?: string | null;
  remaining?: number | null;
  perModelLimit?: boolean;
}

export type WorkspaceStreamStopReason = 'end_turn' | 'stop_sequence' | 'max_tokens' | 'error';

export interface WorkspaceListItem {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
  content?: string;
  kind?: 'conversation' | 'project' | 'document' | 'code' | 'canvas';
  conversationId?: string;
  updatedAt?: string;
  projectName?: string;
  projectId?: string;
  starred?: boolean;
  sharedLinkId?: string;
  sharedUrl?: string;
  sharedAt?: string;
  settingsSection?: WorkspaceSettingsSection;
  customizeView?: WorkspaceCustomizeView;
  archived?: boolean;
  artifactVersions?: WorkspaceArtifactVersion[];
  activeArtifactVersionIndex?: number;
}

export interface WorkspaceCodeRepository {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  defaultBranch: string;
  provider: string;
  private: boolean;
}

export interface WorkspaceCodeBranch {
  name: string;
  sha?: string;
  protected?: boolean;
  default?: boolean;
}

export interface WorkspaceProjectCreateInput {
  name?: string;
  description?: string;
  instructions?: string;
}

export type WorkspaceProjectUpdateInput = WorkspaceProjectCreateInput;

export interface WorkspaceProjectKnowledge {
  id: string;
  projectId: string;
  title: string;
  sourceType: 'text' | 'file' | 'connector';
  mimeType?: string;
  size: number;
  preview?: string;
  contentDigest?: string;
  updatedAt: string;
}

export interface WorkspaceProjectKnowledgeStats {
  projectId: string;
  knowledgeSize: number;
  maxKnowledgeSize: number;
  projectKnowledgeSearchThreshold: number;
  useProjectKnowledgeSearch: boolean;
}

export interface WorkspaceProjectKnowledgeCreateInput {
  title?: string;
  sourceType?: WorkspaceProjectKnowledge['sourceType'];
  mimeType?: string;
  size?: number;
  contentText?: string;
  contentBase64?: string;
}

export interface WorkspaceProjectSyncSource {
  id: string;
  type: WorkspaceProjectSyncSourceType;
  title: string;
  status: string;
  statusExtra?: string | null;
  sizeBytes: number | null;
  updatedAt: string;
}

export type WorkspaceProjectAccessEntityKind = 'user' | 'group' | 'organization' | 'workspace' | 'unknown';

export interface WorkspaceProjectAccessEntity {
  id: string;
  label: string;
  kind: WorkspaceProjectAccessEntityKind;
  description?: string;
  role?: string;
}

export interface WorkspaceProjectAccess {
  projectId: string;
  accounts: Array<{
    account: {
      uuid: string;
      fullName: string;
      displayName?: string;
      emailAddress?: string;
    };
    role: 'none' | 'user' | 'view' | string;
    createdAt: string;
    updatedAt: string;
  }>;
  permissions: string[];
  roleAssignments: WorkspaceProjectAccessEntity[];
  grantableShareGroups: WorkspaceProjectAccessEntity[];
}

export interface WorkspaceAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  encoding?: WorkspaceAttachmentEncoding;
  contentPreview?: string;
  contentDigest?: string;
}

export interface WorkspaceAttachmentUpload {
  id: string;
  name: string;
  size: number;
  status: 'uploading' | 'error' | 'cancelled';
  progress: number;
  error?: string;
}

export interface WorkspaceModel {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface WorkspaceConnector {
  id: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  status: 'available' | 'connected' | 'attention';
  authMode?: 'oauth' | 'api_key';
  scopes: string[];
  detailBullets: string[];
  source?: 'mcp_connector' | 'remote_server';
  remoteServerId?: string;
  remoteServerUrl?: string;
  updatedAt?: string;
  featured?: boolean;
}

export interface WorkspaceConnectorCreateInput {
  name: string;
  provider: string;
  category: string;
  description: string;
  scopes: string[];
}

export interface WorkspaceProjectCustomConnectorCreateInput {
  name: string;
  url: string;
  oauthClientId?: string;
  oauthClientSecret?: string;
}

export interface WorkspaceProjectDirectoryConnectorCreateInput {
  title: string;
  provider: string;
  detail: string;
  category?: string;
  scopes?: string[];
}

export interface WorkspaceSkill {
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

export interface WorkspaceSkillCreateInput {
  name: string;
  description: string;
  category: string;
  prompt: string;
  triggerExamples: string[];
}

export interface WorkspacePlugin {
  id: string;
  name: string;
  description: string;
  category: string;
  provider: string;
  status: 'enabled' | 'disabled';
  prompt?: string;
  triggerExamples?: string[];
  directoryUrl?: string;
  updatedAt?: string;
  featured?: boolean;
}

export interface WorkspacePluginCreateInput {
  name: string;
  description: string;
  category: string;
  provider: string;
  prompt: string;
  triggerExamples: string[];
  directoryUrl?: string;
}

export interface WorkspaceArtifactUpdateInput {
  title: string;
  content: string;
}

export interface WorkspaceSettingsSummary {
  displayName: string;
  fullName: string;
  email: string;
  plan: string;
  selectedModel: string;
  effort: 'default' | 'max';
  dataTrainingEnabled: boolean;
  dataRetentionDays: number;
  artifactsEnabled: boolean;
  webSearchEnabled: boolean;
  researchEnabled: boolean;
  chatSearchEnabled: boolean;
  connectorSearchEnabled: boolean;
  timezone: string;
  language: string;
  style: string;
  theme: 'system' | 'light' | 'dark';
  colorTheme: 'buttery' | 'light' | 'dark';
  density: 'normal' | 'compact' | 'comfortable';
  motion: 'system' | 'reduced';
  avatarColor: string;
  locationMetadataEnabled: boolean;
  browserExtensionDefaultPolicy: 'ask' | 'allow' | 'deny';
  classifySessionStatesEnabled: boolean;
  claudeCodeAppearance: 'light' | 'dark';
  codeFontFamily: string;
  toolsLoadWhenNeeded: boolean;
  preferredName: string;
  workDescription: string;
  spokenLanguage: string;
  voiceStyle: 'buttery' | 'calm' | 'direct';
  voiceSpeed: 'normal' | 'faster' | 'slower';
  chatFont: 'anthropic-serif' | 'system-sans';
  memoryEnabled: boolean;
  aiPoweredArtifactsEnabled: boolean;
  inlineVisualizationsEnabled: boolean;
  flaggedMessageModelSwitching: boolean;
  skillCustomizationEnabled: boolean;
  notificationsEnabled: boolean;
  codeNotifications: boolean;
  codePermissionNotifications: boolean;
  codeEmailNotifications: boolean;
  dispatchNotifications: boolean;
  responseCompletionNotifications: boolean;
  createPullRequestsAutomatically: boolean;
  autofixPullRequestsEnabled: boolean;
  packageManagersOnly: boolean;
  highContrastDarkThemeEnabled: boolean;
  codeExecutionAllowedDomains: string[];
}

export type WorkspaceSettingsUpdateInput = Partial<WorkspaceSettingsSummary>;
