import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspaceEntryFile = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspace.ts');
const sourceRoots = [path.join(workspace, 'projects', 'claude-ui', 'src'), path.join(workspace, 'projects', 'web', 'src')];
const ownerGateRoots = [path.join(workspace, 'projects', 'claude-ui', 'src', 'components')];
const componentImplementationBoundaries = {
  AssistantWorkspace: ['projects/claude-ui/src/components/AssistantWorkspace.tsx'],
  WorkspaceSurfaceFallback: ['projects/claude-ui/src/components/workspace/workspaceLazySurfaces.tsx'],
  AssistantSharedChatPage: ['projects/claude-ui/src/components/share/AssistantSharedChatPage.tsx'],
  AuthEntry: ['projects/claude-ui/src/components/AuthEntry.tsx'],
  Composer: ['projects/claude-ui/src/components/chat/Composer.tsx'],
  Transcript: ['projects/claude-ui/src/components/chat/Transcript.tsx'],
  MessageRow: ['projects/claude-ui/src/components/message/MessageRow.tsx'],
  MessageMarkdown: ['projects/claude-ui/src/components/message/MessageMarkdown.tsx'],
  MessageCodeBlock: ['projects/claude-ui/src/components/message/MessageCodeBlock.tsx'],
  MessageMermaidPreview: ['projects/claude-ui/src/components/message/MessageMermaidPreview.tsx'],
  MessageMermaidFallbackPreview: ['projects/claude-ui/src/components/message/MessageMermaidFallbackPreview.tsx'],
  MessageMarkdownTable: ['projects/claude-ui/src/components/message/MessageMarkdownTable.tsx'],
  MessageAttachmentCards: ['projects/claude-ui/src/components/message/MessageAttachmentCards.tsx'],
  MessageProtocolCards: ['projects/claude-ui/src/components/message/MessageProtocolCards.tsx'],
  MessageArtifactCards: ['projects/claude-ui/src/components/message/MessageArtifactCards.tsx'],
  MessageVersionControls: ['projects/claude-ui/src/components/message/MessageVersionControls.tsx'],
  MessageActions: ['projects/claude-ui/src/components/message/MessageActions.tsx'],
  Dialog: ['projects/claude-ui/src/components/primitives/Dialog.tsx'],
  Menu: ['projects/claude-ui/src/components/primitives/Menu.tsx'],
  KeyboardMenu: ['projects/claude-ui/src/components/primitives/KeyboardMenu.tsx'],
  RouteList: ['projects/claude-ui/src/components/routes/RouteList.tsx'],
  AccountSettingsSection: ['projects/claude-ui/src/components/settings/AccountSettingsSection.tsx'],
  BillingSettingsSection: ['projects/claude-ui/src/components/settings/BillingSettingsSection.tsx'],
  CapabilitiesSettingsSection: ['projects/claude-ui/src/components/settings/CapabilitiesSettingsSection.tsx'],
  SkillsSettingsSection: ['projects/claude-ui/src/components/settings/CustomizeSettingsSections.tsx'],
  ConnectorsSettingsSection: ['projects/claude-ui/src/components/settings/CustomizeSettingsSections.tsx'],
  PluginsSettingsSection: ['projects/claude-ui/src/components/settings/CustomizeSettingsSections.tsx'],
  DeveloperSettingsSection: ['projects/claude-ui/src/components/settings/DeveloperSettingsSection.tsx'],
  ExperienceSettingsSection: ['projects/claude-ui/src/components/settings/ExperienceSettingsSection.tsx'],
  GeneralSettingsSection: ['projects/claude-ui/src/components/settings/GeneralSettingsSection.tsx'],
  PrivacySettingsSection: ['projects/claude-ui/src/components/settings/PrivacySettingsSection.tsx'],
  SettingsDialog: ['projects/claude-ui/src/components/settings/SettingsDialog.tsx'],
  SettingsToggle: ['projects/claude-ui/src/components/settings/SettingsToggle.tsx'],
  SettingsActionResult: ['projects/claude-ui/src/components/settings/SettingsActionResult.tsx'],
  SettingsActionRow: ['projects/claude-ui/src/components/settings/SettingsActionRow.tsx'],
  SettingsActiveSessionsTable: ['projects/claude-ui/src/components/settings/SettingsActiveSessionsTable.tsx'],
  UsageMeter: ['projects/claude-ui/src/components/settings/SettingsUsageMeter.tsx'],
  SettingsSwitchRow: ['projects/claude-ui/src/components/settings/SettingsSwitchRow.tsx'],
  PrivacyInfoRow: ['projects/claude-ui/src/components/settings/PrivacySettingsRows.tsx'],
  PrivacySwitchRow: ['projects/claude-ui/src/components/settings/PrivacySettingsRows.tsx'],
  PrivacyDataRow: ['projects/claude-ui/src/components/settings/PrivacySettingsRows.tsx'],
  SettingsSearchNav: ['projects/claude-ui/src/components/settings/SettingsSearchNav.tsx'],
  SettingsShell: ['projects/claude-ui/src/components/settings/SettingsShell.tsx'],
  UsageSettingsSection: ['projects/claude-ui/src/components/settings/UsageSettingsSection.tsx'],
  SharedClaudeComposer: ['projects/claude-ui/src/components/chat/SharedClaudeComposer.tsx'],
  TranscriptHistoryControl: ['projects/claude-ui/src/components/chat/TranscriptHistoryControl.tsx'],
  TranscriptMessageLog: ['projects/claude-ui/src/components/chat/TranscriptMessageLog.tsx'],
  TranscriptScrollBottomButton: ['projects/claude-ui/src/components/chat/TranscriptScrollBottomButton.tsx'],
  ModelMenu: ['projects/claude-ui/src/components/workspace/ModelMenu.tsx'],
  NewChatSurface: ['projects/claude-ui/src/components/workspace/NewChatSurface.tsx'],
  ChatDetailTopbar: ['projects/claude-ui/src/components/workspace/ChatDetailTopbar.tsx'],
  ChatComposerAttachments: ['projects/claude-ui/src/components/workspace/ChatComposerAttachments.tsx'],
  ChatComposerFooter: ['projects/claude-ui/src/components/workspace/ChatComposerFooter.tsx'],
  NewChatComposerPanel: ['projects/claude-ui/src/components/workspace/NewChatComposerPanel.tsx'],
  NewChatSuggestions: ['projects/claude-ui/src/components/workspace/NewChatSuggestions.tsx'],
  MoveChatDialog: ['projects/claude-ui/src/components/workspace/MoveChatDialog.tsx'],
  MoveChatProjectCombobox: ['projects/claude-ui/src/components/workspace/MoveChatProjectCombobox.tsx'],
  AddMenu: ['projects/claude-ui/src/components/workspace/AddMenu.tsx'],
  ProductSurface: ['projects/claude-ui/src/components/workspace/ProductSurface.tsx'],
  CodeWorkspaceSurface: ['projects/claude-ui/src/components/workspace/CodeWorkspaceSurface.tsx'],
  CodeSection: ['projects/claude-ui/src/components/workspace/CodeWorkspaceSurface.tsx'],
  DesignWorkspaceSurface: ['projects/claude-ui/src/components/workspace/DesignWorkspaceSurface.tsx'],
  ArtifactPreviewPanel: ['projects/claude-ui/src/components/workspace/ArtifactPreviewPanel.tsx'],
  ArtifactRenderedPreview: ['projects/claude-ui/src/components/workspace/ArtifactRenderedPreview.tsx'],
  ArtifactVersionStrip: ['projects/claude-ui/src/components/workspace/ArtifactVersionStrip.tsx'],
  SkillsSurface: ['projects/claude-ui/src/components/workspace/SkillsSurface.tsx'],
  ConnectorsSurface: ['projects/claude-ui/src/components/workspace/ConnectorsSurface.tsx'],
  CustomizeOverviewSurface: ['projects/claude-ui/src/components/workspace/CustomizeOverviewSurface.tsx'],
  CustomizePersonalPluginsPanel: ['projects/claude-ui/src/components/workspace/CustomizePersonalPluginsPanel.tsx'],
  ProjectListSurface: ['projects/claude-ui/src/components/workspace/ProjectListSurface.tsx'],
  ProjectListRow: ['projects/claude-ui/src/components/workspace/ProjectListRow.tsx'],
  ProjectDetailSurface: ['projects/claude-ui/src/components/workspace/ProjectDetailSurface.tsx'],
  ProjectDetailHeader: ['projects/claude-ui/src/components/workspace/ProjectDetailHeader.tsx'],
  ProjectDetailComposer: ['projects/claude-ui/src/components/workspace/ProjectDetailComposer.tsx'],
  ProjectKnowledgeCaptureController: ['projects/claude-ui/src/components/workspace/ProjectKnowledgeCaptureController.tsx'],
  ProjectChatPanel: ['projects/claude-ui/src/components/workspace/ProjectChatPanel.tsx'],
  ProjectAddContextMenu: ['projects/claude-ui/src/components/workspace/ProjectAddContextMenu.tsx'],
  ProjectDetailDialogs: ['projects/claude-ui/src/components/workspace/ProjectDetailDialogs.tsx'],
  ProjectDetailSidePanel: ['projects/claude-ui/src/components/workspace/ProjectDetailSidePanel.tsx'],
  ProjectActionConfirmDialog: ['projects/claude-ui/src/components/workspace/ProjectDialogs.tsx'],
  ProjectAccessDialog: ['projects/claude-ui/src/components/workspace/ProjectAccessDialog.tsx'],
  ProjectCreateDialog: ['projects/claude-ui/src/components/workspace/ProjectDialogs.tsx'],
  ProjectEditDialog: ['projects/claude-ui/src/components/workspace/ProjectDialogs.tsx'],
  ProjectInstructionsDialog: ['projects/claude-ui/src/components/workspace/ProjectDialogs.tsx'],
  ProjectGitHubDialog: ['projects/claude-ui/src/components/workspace/ProjectGitHubDialog.tsx'],
  ProjectVoiceSettingsMenu: ['projects/claude-ui/src/components/workspace/ProjectVoiceSettingsMenu.tsx'],
  RouteSurface: ['projects/claude-ui/src/components/workspace/WorkspaceRouteSurface.tsx'],
  ChatHistorySurface: ['projects/claude-ui/src/components/workspace/ChatHistorySurface.tsx'],
  GenericRouteSurface: ['projects/claude-ui/src/components/workspace/GenericRouteSurface.tsx'],
  RouteBulkToolbar: ['projects/claude-ui/src/components/workspace/RouteBulkToolbar.tsx'],
  RouteCard: ['projects/claude-ui/src/components/workspace/RouteCard.tsx'],
  WorkspaceSidebar: ['projects/claude-ui/src/components/workspace/WorkspaceSidebar.tsx'],
  SidebarBrandLogo: ['projects/claude-ui/src/components/workspace/SidebarBrandLogo.tsx'],
  SidebarNavButton: ['projects/claude-ui/src/components/workspace/SidebarNavigation.tsx'],
  SidebarSectionToggle: ['projects/claude-ui/src/components/workspace/SidebarNavigation.tsx'],
  SidebarNavProduct: ['projects/claude-ui/src/components/workspace/SidebarNavigation.tsx'],
  SidebarGlyphIcon: ['projects/claude-ui/src/components/workspace/sidebarIcons.tsx'],
  IncognitoGlyph: ['projects/claude-ui/src/components/workspace/sidebarIcons.tsx'],
  SidebarSearchDialog: ['projects/claude-ui/src/components/workspace/sidebarSearchDialog.tsx'],
  SidebarAccountMenu: ['projects/claude-ui/src/components/workspace/sidebarAccountMenu.tsx'],
  ShareDialog: ['projects/claude-ui/src/components/share/ShareDialog.tsx'],
  SharedChatStatus: ['projects/claude-ui/src/components/share/SharedChatStatus.tsx'],
  WorkspaceStatus: ['projects/claude-ui/src/components/workspace/WorkspaceStatus.tsx'],
  WorkspaceStatusText: ['projects/claude-ui/src/components/workspace/WorkspaceStatusContent.tsx'],
  WorkspaceStatusRetryButton: ['projects/claude-ui/src/components/workspace/WorkspaceStatusContent.tsx'],
  WorkspaceCompositionMainSurface: ['projects/claude-ui/src/components/workspace/WorkspaceCompositionMainSurface.tsx'],
  AssistantWorkspaceRouteRenderSurface: ['projects/claude-ui/src/components/workspace/AssistantWorkspaceRouteRenderSurface.tsx'],
  WorkspaceMainSurface: ['projects/claude-ui/src/components/workspace/WorkspaceMainSurface.tsx'],
  WorkspaceGroupedMainSurface: ['projects/claude-ui/src/components/workspace/WorkspaceMainSurface.tsx'],
  WorkspaceRouteRenderContextProvider: ['projects/claude-ui/src/components/workspace/WorkspaceRouteRenderContext.tsx'],
  ProjectDirectoryStatus: ['projects/claude-ui/src/components/directory/ProjectDirectoryStatus.tsx'],
  ProjectDirectoryDialog: ['projects/claude-ui/src/components/directory/ProjectDirectoryDialog.tsx'],
  ProjectCustomConnectorDialog: ['projects/claude-ui/src/components/directory/ProjectCustomConnectorDialog.tsx'],
  AssistantUiTextProvider: ['projects/claude-ui/src/components/localizationContext.tsx'],
};
const sourceFileLineBudgets = {
  'projects/claude-ui/src/components/localizationContext.tsx': 35,
  'projects/claude-ui/src/components/AssistantWorkspace.tsx': 450,
  'projects/claude-ui/src/components/AuthEntry.tsx': 100,
  'projects/claude-ui/src/components/share/AssistantSharedChatPage.tsx': 120,
  'projects/claude-ui/src/components/share/ShareDialog.tsx': 130,
  'projects/claude-ui/src/components/share/SharedChatStatus.tsx': 40,
  'projects/claude-ui/src/components/chat/Composer.tsx': 70,
  'projects/claude-ui/src/components/chat/SharedClaudeComposer.tsx': 90,
  'projects/claude-ui/src/components/chat/Transcript.tsx': 120,
  'projects/claude-ui/src/components/chat/TranscriptHistoryControl.tsx': 40,
  'projects/claude-ui/src/components/chat/TranscriptMessageLog.tsx': 90,
  'projects/claude-ui/src/components/chat/TranscriptScrollBottomButton.tsx': 50,
  'projects/claude-ui/src/components/chat/transcriptWindow.ts': 40,
  'projects/claude-ui/src/components/directory/ProjectCustomConnectorDialog.tsx': 170,
  'projects/claude-ui/src/components/directory/ProjectDirectoryDialog.tsx': 340,
  'projects/claude-ui/src/components/directory/ProjectDirectoryStatus.tsx': 20,
  'projects/claude-ui/src/components/directory/projectCustomConnectorForm.ts': 40,
  'projects/claude-ui/src/components/directory/projectDirectoryActionState.ts': 25,
  'projects/claude-ui/src/components/directory/projectDirectoryLocalization.ts': 70,
  'projects/claude-ui/src/components/directory/search.ts': 20,
  'projects/claude-ui/src/components/message/MessageRow.tsx': 180,
  'projects/claude-ui/src/components/message/MessageMarkdown.tsx': 60,
  'projects/claude-ui/src/components/message/MessageCodeBlock.tsx': 80,
  'projects/claude-ui/src/components/message/MessageMermaidPreview.tsx': 190,
  'projects/claude-ui/src/components/message/MessageMermaidFallbackPreview.tsx': 130,
  'projects/claude-ui/src/components/message/MessageMarkdownTable.tsx': 50,
  'projects/claude-ui/src/components/message/messageMarkdownParser.ts': 120,
  'projects/claude-ui/src/components/message/MessageAttachmentCards.tsx': 80,
  'projects/claude-ui/src/components/message/MessageProtocolCards.tsx': 280,
  'projects/claude-ui/src/components/message/protocolActivityCards.tsx': 110,
  'projects/claude-ui/src/components/message/protocolActivityMetadata.ts': 50,
  'projects/claude-ui/src/components/message/protocolCitationCards.tsx': 160,
  'projects/claude-ui/src/components/message/protocolInteractionCard.tsx': 40,
  'projects/claude-ui/src/components/message/protocolLimitCard.tsx': 40,
  'projects/claude-ui/src/components/message/protocolStopReasonCard.tsx': 40,
  'projects/claude-ui/src/components/message/protocolToolCards.tsx': 70,
  'projects/claude-ui/src/components/message/MessageArtifactCards.tsx': 80,
  'projects/claude-ui/src/components/message/MessageVersionControls.tsx': 80,
  'projects/claude-ui/src/components/message/MessageActions.tsx': 140,
  'projects/claude-ui/src/components/message/messageFormatters.ts': 30,
  'projects/claude-ui/src/components/primitives/Dialog.tsx': 70,
  'projects/claude-ui/src/components/primitives/KeyboardMenu.tsx': 40,
  'projects/claude-ui/src/components/primitives/Menu.tsx': 40,
  'projects/claude-ui/src/components/primitives/interaction.ts': 340,
  'projects/claude-ui/src/components/routes/RouteList.tsx': 90,
  'projects/claude-ui/src/components/settings/AccountSettingsSection.tsx': 60,
  'projects/claude-ui/src/components/settings/BillingSettingsSection.tsx': 40,
  'projects/claude-ui/src/components/settings/CapabilitiesSettingsSection.tsx': 180,
  'projects/claude-ui/src/components/settings/CustomizeSettingsSections.tsx': 130,
  'projects/claude-ui/src/components/settings/DeveloperSettingsSection.tsx': 120,
  'projects/claude-ui/src/components/settings/ExperienceSettingsSection.tsx': 60,
  'projects/claude-ui/src/components/settings/GeneralSettingsSection.tsx': 280,
  'projects/claude-ui/src/components/settings/PrivacySettingsSection.tsx': 100,
  'projects/claude-ui/src/components/settings/SettingsDialog.tsx': 300,
  'projects/claude-ui/src/components/settings/PrivacySettingsRows.tsx': 80,
  'projects/claude-ui/src/components/settings/SettingsActionResult.tsx': 50,
  'projects/claude-ui/src/components/settings/SettingsActionRow.tsx': 30,
  'projects/claude-ui/src/components/settings/SettingsActiveSessionsTable.tsx': 130,
  'projects/claude-ui/src/components/settings/SettingsSwitchRow.tsx': 40,
  'projects/claude-ui/src/components/settings/SettingsToggle.tsx': 20,
  'projects/claude-ui/src/components/settings/SettingsUsageMeter.tsx': 35,
  'projects/claude-ui/src/components/settings/SettingsSearchNav.tsx': 220,
  'projects/claude-ui/src/components/settings/SettingsShell.tsx': 130,
  'projects/claude-ui/src/components/settings/UsageSettingsSection.tsx': 60,
  'projects/claude-ui/src/components/settings/defaultUsageViewState.ts': 60,
  'projects/claude-ui/src/components/settings/draft.ts': 130,
  'projects/claude-ui/src/components/settings/avatarStyle.ts': 70,
  'projects/claude-ui/src/components/settings/helpers.ts': 40,
  'projects/claude-ui/src/components/settings/labels.ts': 40,
  'projects/claude-ui/src/components/settings/metadata.ts': 130,
  'projects/claude-ui/src/components/settings/types.ts': 40,
  'projects/claude-ui/src/components/workspace/AddMenu.tsx': 120,
  'projects/claude-ui/src/components/workspace/ArtifactPreviewPanel.tsx': 180,
  'projects/claude-ui/src/components/workspace/ArtifactRenderedPreview.tsx': 100,
  'projects/claude-ui/src/components/workspace/ArtifactVersionStrip.tsx': 60,
  'projects/claude-ui/src/components/workspace/artifactPreviewModel.ts': 80,
  'projects/claude-ui/src/components/workspace/CustomizeSurfaces.tsx': 20,
  'projects/claude-ui/src/components/workspace/SkillsSurface.tsx': 380,
  'projects/claude-ui/src/components/workspace/ConnectorsSurface.tsx': 340,
  'projects/claude-ui/src/components/workspace/CustomizeOverviewSurface.tsx': 150,
  'projects/claude-ui/src/components/workspace/CustomizePersonalPluginsPanel.tsx': 40,
  'projects/claude-ui/src/components/workspace/ProjectListSurface.tsx': 360,
  'projects/claude-ui/src/components/workspace/ProjectListRow.tsx': 150,
  'projects/claude-ui/src/components/workspace/ProjectDetailSurface.tsx': 360,
  'projects/claude-ui/src/components/workspace/ProjectDetailHeader.tsx': 130,
  'projects/claude-ui/src/components/workspace/ProjectDetailComposer.tsx': 170,
  'projects/claude-ui/src/components/workspace/ProjectKnowledgeCaptureController.tsx': 90,
  'projects/claude-ui/src/components/workspace/ProjectChatPanel.tsx': 50,
  'projects/claude-ui/src/components/workspace/projectDetailModel.ts': 60,
  'projects/claude-ui/src/components/workspace/ProjectAddContextMenu.tsx': 160,
  'projects/claude-ui/src/components/workspace/projectAddContextMenuSubmenus.ts': 70,
  'projects/claude-ui/src/components/workspace/ProjectDetailDialogs.tsx': 260,
  'projects/claude-ui/src/components/workspace/ProjectDetailSidePanel.tsx': 220,
  'projects/claude-ui/src/components/workspace/ProjectDialogs.tsx': 300,
  'projects/claude-ui/src/components/workspace/ProjectAccessDialog.tsx': 180,
  'projects/claude-ui/src/components/workspace/ProjectGitHubDialog.tsx': 220,
  'projects/claude-ui/src/components/workspace/projectGitHubRepositoryMenu.ts': 80,
  'projects/claude-ui/src/components/workspace/ProjectVoiceSettingsMenu.tsx': 80,
  'projects/claude-ui/src/components/workspace/projectKnowledge.ts': 120,
  'projects/claude-ui/src/components/workspace/projectKnowledgeCapture.ts': 160,
  'projects/claude-ui/src/components/workspace/progressiveList.ts': 40,
  'projects/claude-ui/src/components/workspace/ModelMenu.tsx': 120,
  'projects/claude-ui/src/components/workspace/MoveChatDialog.tsx': 80,
  'projects/claude-ui/src/components/workspace/MoveChatProjectCombobox.tsx': 140,
  'projects/claude-ui/src/components/workspace/NewChatSurface.tsx': 220,
  'projects/claude-ui/src/components/workspace/ChatDetailTopbar.tsx': 150,
  'projects/claude-ui/src/components/workspace/ChatComposerAttachments.tsx': 90,
  'projects/claude-ui/src/components/workspace/ChatComposerFooter.tsx': 130,
  'projects/claude-ui/src/components/workspace/NewChatComposerPanel.tsx': 160,
  'projects/claude-ui/src/components/workspace/NewChatSuggestions.tsx': 40,
  'projects/claude-ui/src/components/workspace/conversationMenu.tsx': 170,
  'projects/claude-ui/src/components/workspace/formatters.ts': 40,
  'projects/claude-ui/src/components/workspace/itemIcons.ts': 20,
  'projects/claude-ui/src/components/workspace/navigation.ts': 50,
  'projects/claude-ui/src/components/workspace/newChatSurfaceModel.ts': 40,
  'projects/claude-ui/src/components/workspace/ProductSurface.tsx': 20,
  'projects/claude-ui/src/components/workspace/ProductSurface.types.ts': 30,
  'projects/claude-ui/src/components/workspace/CodeWorkspaceSurface.tsx': 220,
  'projects/claude-ui/src/components/workspace/codeWorkspaceItems.ts': 30,
  'projects/claude-ui/src/components/workspace/DesignWorkspaceSurface.tsx': 160,
  'projects/claude-ui/src/components/workspace/WorkspaceRouteSurface.tsx': 340,
  'projects/claude-ui/src/components/workspace/RouteBulkToolbar.tsx': 80,
  'projects/claude-ui/src/components/workspace/RouteCard.tsx': 130,
  'projects/claude-ui/src/components/workspace/WorkspaceSidebar.tsx': 540,
  'projects/claude-ui/src/components/workspace/SidebarBrandLogo.tsx': 30,
  'projects/claude-ui/src/components/workspace/SidebarNavigation.tsx': 130,
  'projects/claude-ui/src/components/workspace/sidebarIcons.tsx': 180,
  'projects/claude-ui/src/components/workspace/sidebarSearchDialog.tsx': 180,
  'projects/claude-ui/src/components/workspace/sidebarAccountMenu.tsx': 240,
  'projects/claude-ui/src/components/workspace/sidebarResponsive.ts': 60,
  'projects/claude-ui/src/components/workspace/viewMetadata.ts': 50,
  'projects/claude-ui/src/components/workspace/workspaceLazySurfaces.tsx': 40,
  'projects/claude-ui/src/components/workspace/WorkspaceCompositionMainSurface.tsx': 80,
  'projects/claude-ui/src/components/workspace/workspaceShellState.ts': 210,
  'projects/claude-ui/src/components/workspace/workspaceShellStatus.ts': 30,
  'projects/claude-ui/src/components/workspace/workspaceStatusRetry.ts': 20,
  'projects/claude-ui/src/components/workspace/workspaceViewModel.ts': 40,
  'projects/claude-ui/src/components/workspace/GenericRouteSurface.tsx': 340,
  'projects/claude-ui/src/components/workspace/ChatHistorySurface.tsx': 270,
  'projects/claude-ui/src/components/workspace/AssistantWorkspaceRouteRenderSurface.tsx': 30,
  'projects/claude-ui/src/components/workspace/WorkspaceMainSurface.tsx': 340,
  'projects/claude-ui/src/components/workspace/WorkspaceRouteRenderContext.tsx': 40,
  'projects/claude-ui/src/components/workspace/WorkspaceStatus.tsx': 20,
  'projects/claude-ui/src/components/workspace/WorkspaceStatusContent.tsx': 45,
};
const defaultComponentLineBudget = 180;
const componentLineBudgetOverrides = {
  AssistantWorkspace: 450,
  WorkspaceSidebar: 340,
  SkillsSurface: 340,
  RouteSurface: 320,
  ProjectDirectoryDialog: 300,
  ConnectorsSurface: 290,
  ProjectDetailSurface: 290,
  GeneralSettingsSection: 260,
  WorkspaceMainSurface: 300,
  WorkspaceGroupedMainSurface: 300,
  ChatHistorySurface: 260,
  SettingsDialog: 220,
  ProjectListSurface: 210,
};
const guardedComponents = Object.keys(componentImplementationBoundaries);
const assistantWorkspaceLazyFacadeNames = new Set([
  'NewChatSurface',
  'ProductSurface',
  'ConnectorsSurface',
  'SkillsSurface',
  'RouteSurface',
  'SettingsDialog',
  'ShareDialog',
]);
const internalWorkspaceComponents = new Set([
  'WorkspaceSurfaceFallback',
  'WorkspaceStatusRetryButton',
  'WorkspaceStatusText',
  'AuthEntry',
  'AccountSettingsSection',
  'BillingSettingsSection',
  'CapabilitiesSettingsSection',
  'SkillsSettingsSection',
  'ConnectorsSettingsSection',
  'PluginsSettingsSection',
  'DeveloperSettingsSection',
  'ExperienceSettingsSection',
  'GeneralSettingsSection',
  'PrivacySettingsSection',
  'SettingsToggle',
  'SettingsActionResult',
  'SettingsActionRow',
  'SettingsActiveSessionsTable',
  'UsageMeter',
  'SettingsSwitchRow',
  'PrivacyInfoRow',
  'PrivacySwitchRow',
  'PrivacyDataRow',
  'SettingsSearchNav',
  'SettingsShell',
  'UsageSettingsSection',
  'MessageRow',
  'MessageMarkdown',
  'MessageCodeBlock',
  'MessageMermaidPreview',
  'MessageMermaidFallbackPreview',
  'MessageMarkdownTable',
  'MessageAttachmentCards',
  'MessageProtocolCards',
  'MessageArtifactCards',
  'MessageVersionControls',
  'MessageActions',
  'KeyboardMenu',
  'SharedClaudeComposer',
  'TranscriptHistoryControl',
  'TranscriptMessageLog',
  'TranscriptScrollBottomButton',
  'ModelMenu',
  'NewChatSurface',
  'ChatDetailTopbar',
  'ChatComposerAttachments',
  'ChatComposerFooter',
  'NewChatComposerPanel',
  'NewChatSuggestions',
  'MoveChatDialog',
  'MoveChatProjectCombobox',
  'AddMenu',
  'ProductSurface',
  'CodeWorkspaceSurface',
  'CodeSection',
  'DesignWorkspaceSurface',
  'ArtifactPreviewPanel',
  'ArtifactRenderedPreview',
  'ArtifactVersionStrip',
  'SkillsSurface',
  'ConnectorsSurface',
  'CustomizeOverviewSurface',
  'CustomizePersonalPluginsPanel',
  'ProjectListSurface',
  'ProjectListRow',
  'ProjectDetailSurface',
  'ProjectDetailHeader',
  'ProjectDetailComposer',
  'ProjectKnowledgeCaptureController',
  'ProjectChatPanel',
  'ProjectAddContextMenu',
  'ProjectDetailDialogs',
  'ProjectDetailSidePanel',
  'ProjectActionConfirmDialog',
  'ProjectAccessDialog',
  'ProjectCreateDialog',
  'ProjectEditDialog',
  'ProjectInstructionsDialog',
  'ProjectGitHubDialog',
  'ProjectVoiceSettingsMenu',
  'RouteSurface',
  'ChatHistorySurface',
  'GenericRouteSurface',
  'RouteBulkToolbar',
  'RouteCard',
  'WorkspaceSidebar',
  'SidebarBrandLogo',
  'SidebarNavButton',
  'SidebarSectionToggle',
  'SidebarNavProduct',
  'SidebarGlyphIcon',
  'IncognitoGlyph',
  'SidebarSearchDialog',
  'SidebarAccountMenu',
  'ShareDialog',
  'SharedChatStatus',
  'WorkspaceStatus',
  'AssistantWorkspaceRouteRenderSurface',
  'WorkspaceMainSurface',
  'WorkspaceGroupedMainSurface',
  'WorkspaceRouteRenderContextProvider',
  'ProjectDirectoryStatus',
  'ProjectDirectoryDialog',
  'ProjectCustomConnectorDialog',
  'AssistantUiTextProvider',
]);
const publicWorkspaceComponents = guardedComponents.filter((component) => !internalWorkspaceComponents.has(component));
const publicComponentEntries = {
  AssistantWorkspace: workspaceEntryFile,
  AssistantSharedChatPage: path.join(workspace, 'projects', 'claude-ui', 'src', 'share.ts'),
  Composer: path.join(workspace, 'projects', 'claude-ui', 'src', 'composer.ts'),
  Transcript: path.join(workspace, 'projects', 'claude-ui', 'src', 'transcript.ts'),
  Dialog: path.join(workspace, 'projects', 'claude-ui', 'src', 'dialog.ts'),
  Menu: path.join(workspace, 'projects', 'claude-ui', 'src', 'menu.ts'),
  RouteList: path.join(workspace, 'projects', 'claude-ui', 'src', 'route-list.ts'),
  SettingsDialog: path.join(workspace, 'projects', 'claude-ui', 'src', 'settings-dialog.ts'),
};
const publicEntryFiles = [
  ...new Set([
    path.join(workspace, 'projects', 'claude-ui', 'src', 'index.ts'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'auth.ts'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'routes.ts'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'tokens.ts'),
    ...Object.values(publicComponentEntries),
  ]),
];
const legacyWorkspaceImplementationNames = [...guardedComponents, 'ProjectsSurface', 'MessageTranscript'];
const checks = [];

const sourceFiles = (
  await Promise.all(
    sourceRoots.map((sourceRoot) => listFiles(sourceRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'))),
  )
).flat();

checkForbiddenDirectory('ui-directory.no-components-public', path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'public'));
checkForbiddenDirectory('ui-directory.no-ui-adapters', path.join(workspace, 'projects', 'claude-ui', 'src', 'adapters'));
await checkNoRootWildcardExport();
await checkPublicEntryFilesAreReexportOnly();
await checkNoLegacyWorkspaceImplementations();
await checkSourceFileLineBudgets();
await checkMenuKeyboardOwnership();

const implementationRecords = [];
for (const sourceFile of sourceFiles) {
  implementationRecords.push(...(await collectComponentImplementations(sourceFile)));
}

const ownerGateComponentRecords = [];
for (const sourceFile of sourceFiles.filter(isOwnerGateFile)) {
  ownerGateComponentRecords.push(...(await collectTopLevelComponentDefinitions(sourceFile)));
}
checkOwnerGateCoverage(ownerGateComponentRecords);
checkOwnerGateFileBudgetCoverage(sourceFiles.filter(isOwnerGateFile));
checkComponentLineBudgets(ownerGateComponentRecords);

const recordsByComponent = new Map(guardedComponents.map((component) => [component, []]));
for (const record of implementationRecords) {
  recordsByComponent.get(record.name)?.push(record);
}

for (const component of guardedComponents) {
  const records = recordsByComponent.get(component) ?? [];
  const allowedImplementationPaths = componentImplementationBoundaries[component];
  check(`ui-single-implementation.${component}.exactly-one-definition`, records.length === 1, {
    definitions: records,
  });
  check(
    `ui-single-implementation.${component}.definition-location-allowed`,
    records.length === 1 && allowedImplementationPaths.includes(records[0].file),
    {
      allowed: allowedImplementationPaths,
      definitions: records,
    },
  );

  if (records.length === 1 && !internalWorkspaceComponents.has(component)) {
    const definitionExports = await collectExportedTopLevelNames(path.join(workspace, records[0].file));
    check(`ui-single-implementation.${component}.definition-file-exports-component`, definitionExports.has(component), {
      file: records[0].file,
    });
  }
}

const workspaceEntryExports = await collectNamedReexports(workspaceEntryFile);
check('ui-single-implementation.workspace-entry.exports-assistant-workspace', workspaceEntryExports.has('AssistantWorkspace'), {
  file: relativePath(workspaceEntryFile),
});
for (const [component, entryFile] of Object.entries(publicComponentEntries)) {
  const entryExports = await collectNamedReexports(entryFile);
  check(`ui-single-implementation.public-entry.${component}.exports-owner`, entryExports.has(component), {
    file: relativePath(entryFile),
    exports: [...entryExports].sort(),
  });
}

const failures = checks.filter((checkResult) => !checkResult.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  guardedComponents,
  publicWorkspaceComponents,
  componentImplementationBoundaries,
  sourceFileLineBudgets,
  componentLineBudgets: {
    defaultMaxLines: defaultComponentLineBudget,
    overrides: componentLineBudgetOverrides,
  },
  ownerGateRoots: ownerGateRoots.map(relativePath),
  ownerGateDefinitions: ownerGateComponentRecords,
  sourceRoots: sourceRoots.map(relativePath),
  definitions: implementationRecords,
  workspaceEntryExports: [...workspaceEntryExports].sort(),
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function checkNoRootWildcardExport() {
  const rootEntryFile = path.join(workspace, 'projects', 'claude-ui', 'src', 'index.ts');
  const source = await readFile(rootEntryFile, 'utf8');
  const sourceFile = ts.createSourceFile(rootEntryFile, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const wildcardExports = sourceFile.statements
    .filter((statement) => ts.isExportDeclaration(statement) && !statement.exportClause)
    .map((statement) => ({
      file: relativePath(rootEntryFile),
      line: sourceFile.getLineAndCharacterOfPosition(statement.getStart(sourceFile)).line + 1,
    }));
  check('ui-root.no-wildcard-export', wildcardExports.length === 0, { wildcardExports });
}

async function checkSourceFileLineBudgets() {
  for (const [relativeFilePath, maxLines] of Object.entries(sourceFileLineBudgets)) {
    const filePath = path.join(workspace, relativeFilePath);
    const source = await readFile(filePath, 'utf8');
    const lineCount = source.split(/\r?\n/).length;
    check(`ui-source-line-budget.${relativeFilePath}`, lineCount <= maxLines, {
      file: relativeFilePath,
      lineCount,
      maxLines,
    });
  }
}

async function checkMenuKeyboardOwnership() {
  const bareMenuRecords = [];

  for (const sourceFilePath of sourceFiles) {
    const source = await readFile(sourceFilePath, 'utf8');
    if (!source.includes('role="menu"')) continue;
    if (source.includes('useMenuKeyboard(')) continue;

    bareMenuRecords.push({
      file: relativePath(sourceFilePath),
      occurrences: source.split('role="menu"').length - 1,
    });
  }

  check('ui-a11y.menu-role.requires-keyboard-owner', bareMenuRecords.length === 0, {
    offenders: bareMenuRecords,
    guidance: 'Use KeyboardMenu or call useMenuKeyboard in files that render a literal role="menu".',
  });
}

function checkOwnerGateCoverage(records) {
  const unregistered = records.filter((record) => !componentImplementationBoundaries[record.name]);
  check('ui-single-implementation.owner-gate.no-unregistered-uppercase-components', unregistered.length === 0, {
    roots: ownerGateRoots.map(relativePath),
    definitions: unregistered,
  });

  const unbudgeted = records.filter((record) => componentImplementationBoundaries[record.name] && !sourceFileLineBudgets[record.file]);
  check('ui-single-implementation.owner-gate.registered-components-have-file-budget', unbudgeted.length === 0, {
    definitions: unbudgeted,
  });
}

function checkOwnerGateFileBudgetCoverage(files) {
  const unbudgeted = files.map(relativePath).filter((file) => !sourceFileLineBudgets[file]).sort();
  check('ui-source-line-budget.owner-gate.all-source-files-budgeted', unbudgeted.length === 0, {
    unbudgeted,
  });
}

function checkComponentLineBudgets(records) {
  const oversized = records
    .map((record) => ({
      ...record,
      maxLines: componentLineBudgetOverrides[record.name] ?? defaultComponentLineBudget,
    }))
    .filter((record) => record.lineCount > record.maxLines);

  check('ui-component-line-budget.owner-gate', oversized.length === 0, {
    defaultMaxLines: defaultComponentLineBudget,
    overrides: componentLineBudgetOverrides,
    oversized,
  });
}

async function checkPublicEntryFilesAreReexportOnly() {
  const offenders = [];

  for (const entryFile of publicEntryFiles) {
    const source = await readFile(entryFile, 'utf8');
    const sourceFile = ts.createSourceFile(entryFile, source, ts.ScriptTarget.Latest, true, scriptKindFor(entryFile));

    for (const statement of sourceFile.statements) {
      if (
        ts.isExportDeclaration(statement) &&
        statement.moduleSpecifier &&
        statement.exportClause &&
        ts.isNamedExports(statement.exportClause)
      ) {
        continue;
      }

      offenders.push({
        file: relativePath(entryFile),
        line: sourceFile.getLineAndCharacterOfPosition(statement.getStart(sourceFile)).line + 1,
        kind: ts.SyntaxKind[statement.kind],
      });
    }
  }

  check('ui-public-entry.no-compat-wrappers', offenders.length === 0, {
    entries: publicEntryFiles.map(relativePath),
    offenders,
  });
}

async function checkNoLegacyWorkspaceImplementations() {
  const legacyRecords = [];

  for (const sourceFilePath of sourceFiles) {
    const source = await readFile(sourceFilePath, 'utf8');
    const sourceFile = ts.createSourceFile(sourceFilePath, source, ts.ScriptTarget.Latest, true, scriptKindFor(sourceFilePath));
    visit(sourceFile, sourceFilePath);
  }

  check('ui-single-implementation.AssistantWorkspace.no-legacy-chat-owners', legacyRecords.length === 0, {
    forbidden: legacyWorkspaceImplementationNames,
    definitions: legacyRecords,
  });

  function visit(node, sourceFilePath) {
    if (ts.isFunctionDeclaration(node) && node.name && legacyWorkspaceImplementationNames.includes(node.name.text)) {
      const record = recordFor(sourceFilePath, node.name.text, 'function', node.getSourceFile(), node.name);
      if (!legacyDefinitionAllowed(record)) legacyRecords.push(record);
    }

    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && legacyWorkspaceImplementationNames.includes(node.name.text)) {
      const record = recordFor(sourceFilePath, node.name.text, 'variable', node.getSourceFile(), node.name);
      if (!legacyDefinitionAllowed(record)) legacyRecords.push(record);
    }

    ts.forEachChild(node, (child) => visit(child, sourceFilePath));
  }
}

function legacyDefinitionAllowed(record) {
  if (isFacadeRecord(record)) return true;
  const allowed = componentImplementationBoundaries[record.name];
  return Boolean(allowed?.includes(record.file));
}

async function checkForbiddenDirectory(name, directoryPath) {
  const exists = await directoryExists(directoryPath);
  check(name, !exists, { directory: relativePath(directoryPath) });
}

async function collectComponentImplementations(filePath) {
  const source = await readFile(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, scriptKindFor(filePath));
  const records = [];

  visit(sourceFile);
  return records;

  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name && guardedComponents.includes(node.name.text)) {
      const record = recordFor(filePath, node.name.text, 'function', sourceFile, node.name);
      if (!isFacadeRecord(record)) records.push(record);
    }

    if (ts.isClassDeclaration(node) && node.name && guardedComponents.includes(node.name.text)) {
      const record = recordFor(filePath, node.name.text, 'class', sourceFile, node.name);
      if (!isFacadeRecord(record)) records.push(record);
    }

    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && guardedComponents.includes(node.name.text)) {
      const record = recordFor(filePath, node.name.text, 'variable', sourceFile, node.name);
      if (!isFacadeRecord(record)) records.push(record);
    }

    ts.forEachChild(node, visit);
  }
}

async function collectTopLevelComponentDefinitions(filePath) {
  const source = await readFile(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, scriptKindFor(filePath));
  const records = [];

  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name && isPascalCaseName(statement.name.text)) {
      records.push(recordFor(filePath, statement.name.text, 'function', sourceFile, statement.name, statement));
      continue;
    }

    if (ts.isClassDeclaration(statement) && statement.name && isPascalCaseName(statement.name.text)) {
      records.push(recordFor(filePath, statement.name.text, 'class', sourceFile, statement.name, statement));
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && isPascalCaseName(declaration.name.text)) {
          records.push(recordFor(filePath, declaration.name.text, 'variable', sourceFile, declaration.name, statement));
        }
      }
    }
  }

  return records.filter((record) => !isFacadeRecord(record));
}

function isFacadeRecord(record) {
  if (record.file === 'projects/claude-ui/src/components/AssistantWorkspace.tsx' && assistantWorkspaceLazyFacadeNames.has(record.name)) {
    return true;
  }

  return false;
}

async function collectExportedTopLevelNames(filePath) {
  const source = await readFile(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, scriptKindFor(filePath));
  const names = new Set();

  for (const statement of sourceFile.statements) {
    if (!hasExportModifier(statement)) continue;

    if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) {
      if (statement.name) names.add(statement.name.text);
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
      }
    }
  }

  return names;
}

async function collectNamedReexports(filePath) {
  const source = await readFile(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names = new Set();

  for (const statement of sourceFile.statements) {
    if (!ts.isExportDeclaration(statement)) continue;
    if (!statement.moduleSpecifier || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    if (!statement.exportClause || !ts.isNamedExports(statement.exportClause)) continue;

    for (const element of statement.exportClause.elements) names.add(element.name.text);
  }

  return names;
}

async function listFiles(directory, predicate) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(entryPath, predicate)));
    } else if (entry.isFile() && predicate(entryPath)) {
      files.push(entryPath);
    }
  }
  return files;
}

async function directoryExists(directoryPath) {
  try {
    const entries = await readdir(directoryPath, { withFileTypes: true });
    return Array.isArray(entries);
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

function recordFor(filePath, name, kind, sourceFile, node, spanNode = node) {
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  const endLine = sourceFile.getLineAndCharacterOfPosition(spanNode.getEnd()).line + 1;
  return {
    name,
    kind,
    file: relativePath(filePath),
    line: line + 1,
    lineCount: endLine - line,
    column: character + 1,
  };
}

function hasExportModifier(node) {
  return Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
}

function scriptKindFor(filePath) {
  return filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
}

function isOwnerGateFile(filePath) {
  return ownerGateRoots.some((root) => {
    const relative = path.relative(root, filePath);
    return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
  });
}

function isPascalCaseName(name) {
  return /^[A-Z][A-Za-z0-9]*$/.test(name);
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
