import type { WorkspaceCustomizeView, WorkspaceRoute } from '../routes';
import type { MaybePromise, Nullable } from '../shared';
import type { AssistantUiLocalization } from '../localization';
import type { CanonicalContributionKey, RoutePath, WorkspaceComposition } from '@maya/assistant-composition';
import type { ReactRenderRuntime } from '../../renderRuntime/types';
import type {
  WorkspaceAccountSession,
  WorkspaceActivity,
  WorkspaceActivityAction,
  WorkspaceAttachment,
  WorkspaceAttachmentUpload,
  WorkspaceCapabilities,
  WorkspaceCodeBranch,
  WorkspaceCodeRepository,
  WorkspaceConnector,
  WorkspaceDataExportReceipt,
  WorkspaceListItem,
  WorkspaceMessage,
  WorkspaceModel,
  WorkspacePlugin,
  WorkspaceProjectAccess,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectKnowledge,
  WorkspaceProjectKnowledgeStats,
  WorkspaceProjectSortMode,
  WorkspaceProjectSyncSource,
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
  WorkspaceSettingsSection,
  WorkspaceSettingsSummary,
  WorkspaceSharedChat,
  WorkspaceSkill,
} from './domain/index';
import type {
  WorkspaceArtifactUpdateInput,
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceProjectKnowledgeCreateInput,
  WorkspaceProjectUpdateInput,
  WorkspaceSettingsUpdateInput,
  WorkspaceSkillCreateInput,
} from './inputs';

export type WorkspaceShellStatusLevel = 'loading' | 'refreshing' | 'degraded' | 'unavailable';

export interface WorkspaceShellStatus {
  level: WorkspaceShellStatusLevel;
  title?: string;
  description?: string;
}

export interface AssistantWorkspaceShellController {
  route: WorkspaceRoute;
  sidebarOpen: boolean;
  capabilities: WorkspaceCapabilities;
  isWorkspaceLoading: boolean;
  localization?: AssistantUiLocalization;
  workspaceStatus?: WorkspaceShellStatus;
  workspaceError?: string;
  searchQuery: string;
  selectedRouteItemIds: string[];
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSidebarOpenChange: (open: boolean) => void;
  onWorkspaceRetry?: (status: WorkspaceShellStatus) => MaybePromise<void>;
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
  onActivityAction?: (message: WorkspaceMessage, activity: WorkspaceActivity, action: WorkspaceActivityAction) => MaybePromise<void>;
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
  projectDirectoryCardsBySection?: WorkspaceProjectDirectoryCardsBySection;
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

export interface AssistantWorkspaceGroupedProps {
  shell: AssistantWorkspaceShellController;
  chat: AssistantWorkspaceChatController;
  projects: AssistantWorkspaceProjectsController;
  settings: AssistantWorkspaceSettingsController;
  artifacts: AssistantWorkspaceArtifactsController;
  directory: AssistantWorkspaceDirectoryController;
}

export interface AssistantWorkspaceCompositionInput extends AssistantWorkspaceGroupedProps {
  readonly composition: WorkspaceComposition;
  readonly renderRuntime: ReactRenderRuntime;
  readonly activeRouteKey?: CanonicalContributionKey;
  readonly activeRoutePath?: RoutePath;
}

export type AssistantWorkspaceGroupedInput = AssistantWorkspaceGroupedProps & {
  readonly composition?: never;
  readonly renderRuntime?: never;
  readonly activeRouteKey?: never;
  readonly activeRoutePath?: never;
};

export type AssistantWorkspaceInput = AssistantWorkspaceGroupedInput | AssistantWorkspaceCompositionInput;
