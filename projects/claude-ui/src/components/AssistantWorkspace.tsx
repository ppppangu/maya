import { Suspense, useState } from 'react';
import { workspaceHrefForCustomizeView } from '../workspaceRoutes';
import type { AssistantWorkspaceCompositionInput, AssistantWorkspaceInput } from '../types/workspace/controllers';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from './localizationContext';
import {
  IncognitoGlyph,
  SidebarGlyphIcon,
  WorkspaceSidebar,
  sidebarActionIcons,
  useAnthropicIconFontReady,
  useMobileSidebarMode,
  useResolvedTheme,
} from './workspace/WorkspaceSidebar';
import { WorkspaceStatus } from './workspace/WorkspaceStatus';
import { useWorkspaceKeyboardShortcuts, useWorkspaceMobileSidebarFocus, useWorkspaceShareDialog } from './workspace/workspaceShellState';
import { normalizeWorkspaceShellStatus } from './workspace/workspaceShellStatus';
import { workspaceViewModelFromGroupedProps } from './workspace/workspaceViewModel';
import {
  isNewChatChromeCompositionRoute,
  selectWorkspaceCompositionRouteForInput,
} from '../workspaceCompositionRouting';
import { WorkspaceMainSurface } from './workspace/WorkspaceMainSurface';
import {
  emptyProjectDirectoryCardsBySection,
  emptyWorkspaceListItems,
  lazyWorkspaceDialogs,
  WorkspaceSurfaceFallback,
} from './workspace/workspaceLazySurfaces';

export function AssistantWorkspace(props: AssistantWorkspaceInput) {
  const viewModel = workspaceViewModelFromGroupedProps(props);
  const compositionState = assistantWorkspaceCompositionState(props);
  const compositionInput = compositionState.kind === 'ready' ? compositionState.input : undefined;
  const selectedCompositionRoute = compositionInput ? selectWorkspaceCompositionRouteForInput(compositionInput, viewModel) : undefined;
  const {
  route,
  sidebarOpen,
  composerValue,
  activeMenu,
  messages,
  conversations,
  archivedConversations,
  projects,
  sidebarProjects,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  projectDirectoryCardsBySection,
  artifacts,
  connectors,
  skills,
  plugins,
  sharedChats,
  attachments,
  attachmentUploads,
  accountSessions,
  capabilities,
  localization,
  codeBranches,
  codeRepositories,
  settings,
  models,
  activeConversationId,
  activeProjectId,
  activeArtifactId,
  isSending,
  isIncognito,
  settingsModalOpen,
  settingsModalSection,
  searchQuery,
  projectSortMode,
  customizeView,
  selectedRouteItemIds,
  projectSyncSources,
  onRouteChange,
  onSidebarOpenChange,
  onSearchChange,
  onProjectSortChange,
  onComposerChange,
  onMenuChange,
  onSendMessage,
  onIncognitoChange,
  onSuggestionSelect,
  onAttachmentCancel,
  onAttachmentCreate,
  onAttachmentDownload,
  onAttachmentRemove,
  onAttachmentRetry,
  onConversationSelect,
  onConversationRename,
  onConversationMoveToProject,
  onConversationStar,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationShare,
  onSharedChatRevoke,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
  onArtifactSelect,
  onArtifactSave,
  onArtifactDownload,
  onArtifactsDownload,
  onArtifactArchive,
  onArtifactDelete,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectUpdate,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onConnectorDirectoryBrowse,
  onProjectCustomConnectorOpen,
  onProjectCustomConnectorSubmit,
  onCustomConnectorOpen,
  onCustomConnectorSubmit,
  onProjectSelect,
  onProjectStar,
  onProjectArchive,
  onProjectDelete,
  onArtifactCreate,
  onSettingsModalChange,
  onSettingsSectionChange,
  onRouteItemSelectionChange,
  onRouteSelectionSelectAll,
  onRouteSelectionClear,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionDelete,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onSettingsSave,
  onSettingsPatch,
  onSettingsDataExport,
  onSettingsAction,
  onWorkspaceRetry,
} = viewModel;
  const text = useResolvedAssistantUiText(localization);
  const resolvedProjectDirectoryCardsBySection = projectDirectoryCardsBySection ?? emptyProjectDirectoryCardsBySection;
  const normalizedWorkspaceStatus = normalizeWorkspaceShellStatus(viewModel);
  const [sidebarSearchOpen, setSidebarSearchOpen] = useState(false);
  const resolvedTheme = useResolvedTheme(settings.theme);
  const { closeShareDialog, revokeSharedChat, shareConversation, shareDialogState } = useWorkspaceShareDialog({
    onConversationShare,
    onSharedChatRevoke,
    revokeRequestFailed: text.sharedChat.revokeRequestFailed,
    shareRequestFailed: text.sharedChat.shareRequestFailed,
  });
  useWorkspaceKeyboardShortcuts({
    activeArtifactId,
    activeMenu,
    onArtifactSelect,
    onMenuChange,
    onRouteChange,
    onSettingsModalChange,
    onSidebarOpenChange,
    setSidebarSearchOpen,
    sidebarOpen,
    sidebarSearchOpen,
  });

  const anthropicIconFontReady = useAnthropicIconFontReady();
  const isMobileSidebarMode = useMobileSidebarMode();
  const effectiveSidebarOpen = isIncognito ? false : sidebarOpen;
  const mobileDrawerCoveringMain = useWorkspaceMobileSidebarFocus({
    effectiveSidebarOpen,
    isIncognito,
    isMobileSidebarMode,
  });
  const shouldShowIncognitoButton = route === 'new' && (!compositionInput ? true : isNewChatChromeCompositionRoute(selectedCompositionRoute));

  return (
    <AssistantUiTextProvider text={text}>
    <div
      className={`aui-root aui-workspace ${effectiveSidebarOpen ? 'is-sidebar-open' : ''} ${isIncognito ? 'is-incognito' : ''}`}
      data-color-theme={settings.colorTheme}
      data-high-contrast-dark={settings.highContrastDarkThemeEnabled || undefined}
      data-motion={settings.motion}
      data-resolved-theme={resolvedTheme}
      data-theme={settings.theme}
      dir={text.dir}
      lang={text.locale}
    >
      {!isIncognito && !effectiveSidebarOpen ? (
        <button className="aui-mobile-sidebar-opener" type="button" aria-label={text.workspace.openSidebar} onClick={() => onSidebarOpenChange(true)}>
          <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.sidebarOpenToggle} />
        </button>
      ) : null}
      {!isIncognito && effectiveSidebarOpen ? (
        <button className="aui-sidebar-scrim" type="button" aria-label={text.workspace.closeSidebar} onClick={() => onSidebarOpenChange(false)} />
      ) : null}
      {!isIncognito ? (
        <WorkspaceSidebar
          activeConversationId={activeConversationId}
          activeProjectId={activeProjectId}
          capabilities={capabilities}
          conversations={conversations}
          projects={projects}
          route={route}
          settings={settings}
          sidebarProjects={sidebarProjects}
          sidebarOpen={effectiveSidebarOpen}
          searchDialogOpen={sidebarSearchOpen}
          onConversationSelect={onConversationSelect}
          onConversationRename={onConversationRename}
          onConversationArchive={onConversationArchive}
          onConversationDelete={onConversationDelete}
          onConversationShare={shareConversation}
          onProjectSelect={onProjectSelect}
          onRouteChange={onRouteChange}
          onSearchDialogOpenChange={setSidebarSearchOpen}
          onSettingsAction={onSettingsAction}
          onSettingsModalChange={onSettingsModalChange}
          onSidebarOpenChange={onSidebarOpenChange}
          isMobileSidebarMode={isMobileSidebarMode}
        />
      ) : null}
      <main
        className="aui-workspace-main"
        aria-busy={normalizedWorkspaceStatus?.level === 'loading' ? 'true' : undefined}
        aria-hidden={mobileDrawerCoveringMain ? 'true' : undefined}
        data-mobile-drawer-covered={mobileDrawerCoveringMain ? 'true' : undefined}
        inert={mobileDrawerCoveringMain}
      >
        {shouldShowIncognitoButton ? (
          <button
            className="aui-incognito"
            type="button"
            aria-label={isIncognito ? text.workspace.exitIncognito : text.workspace.useIncognito}
            data-state={isIncognito ? 'active' : 'idle'}
            onClick={() => onIncognitoChange(!isIncognito)}
          >
            <IncognitoGlyph active={isIncognito} />
          </button>
        ) : null}
        <WorkspaceStatus status={normalizedWorkspaceStatus} onRetry={onWorkspaceRetry} />
        <WorkspaceMainSurface
          compositionUnavailable={compositionState.kind === 'invalid'}
          compositionInput={compositionInput}
          compositionRoute={selectedCompositionRoute}
          resolvedProjectDirectoryCardsBySection={resolvedProjectDirectoryCardsBySection}
          shareConversation={shareConversation}
          viewModel={viewModel}
        />
      </main>
      {settingsModalOpen ? (
        <Suspense fallback={<WorkspaceSurfaceFallback label={text.translate('settings.loading', `Loading ${text.settings.dialogLabel}...`, { label: text.settings.dialogLabel })} />}>
          <lazyWorkspaceDialogs.SettingsDialog
            accountSessions={accountSessions}
            activeSection={settingsModalSection}
            connectors={connectors}
            plugins={plugins}
            settings={settings}
            skills={skills}
            models={models}
            localization={localization}
            onClose={() => onSettingsModalChange(false)}
            onCustomizeBrowse={(view) => {
              onSettingsModalChange(false);
              onRouteChange('customize', workspaceHrefForCustomizeView(view));
            }}
            onSave={onSettingsSave}
            onSectionChange={onSettingsSectionChange}
            onDataExport={onSettingsDataExport}
            onSettingsAction={onSettingsAction}
          />
        </Suspense>
      ) : null}
      {shareDialogState.status !== 'idle' ? (
        <Suspense fallback={<WorkspaceSurfaceFallback label={text.sharedChat.creatingLink} />}>
          <lazyWorkspaceDialogs.ShareDialog
            state={shareDialogState}
            onClose={closeShareDialog}
            onRevoke={(sharedChatId) => void revokeSharedChat(sharedChatId)}
          />
        </Suspense>
      ) : null}
    </div>
    </AssistantUiTextProvider>
  );
}

type AssistantWorkspaceCompositionState =
  | { readonly kind: 'legacy' }
  | { readonly kind: 'ready'; readonly input: AssistantWorkspaceCompositionInput }
  | { readonly kind: 'invalid' };

function assistantWorkspaceCompositionState(props: AssistantWorkspaceInput): AssistantWorkspaceCompositionState {
  const hasComposition = 'composition' in props && Boolean(props.composition);
  const hasRenderRuntime = 'renderRuntime' in props && Boolean(props.renderRuntime);
  const hasCompositionRouteHint =
    ('activeRouteKey' in props && Boolean(props.activeRouteKey)) ||
    ('activeRoutePath' in props && Boolean(props.activeRoutePath));

  if (hasComposition && hasRenderRuntime) {
    return { kind: 'ready', input: props as AssistantWorkspaceCompositionInput };
  }

  if (hasComposition || hasRenderRuntime || hasCompositionRouteHint) {
    return { kind: 'invalid' };
  }

  return { kind: 'legacy' };
}
