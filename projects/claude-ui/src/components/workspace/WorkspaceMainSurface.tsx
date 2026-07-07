import { Suspense } from 'react';
import type { ComposedRoute } from '@maya/assistant-composition';
import { workspaceHrefForCustomizeView } from '../../workspaceRoutes';
import type { WorkspaceProjectDirectoryCardsBySection } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceCompositionInput } from '../../types/workspace/controllers';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { WorkspaceCompositionMainSurface } from './WorkspaceCompositionMainSurface';
import { WorkspaceRouteRenderContextProvider } from './WorkspaceRouteRenderContext';
import { WorkspaceSurfaceFallback, lazyWorkspaceSurfaces } from './workspaceLazySurfaces';

interface WorkspaceMainSurfaceProps {
  compositionUnavailable?: boolean;
  compositionInput?: AssistantWorkspaceCompositionInput;
  compositionRoute?: ComposedRoute;
  resolvedProjectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  shareConversation: AssistantWorkspaceViewModel['onConversationShare'];
  viewModel: AssistantWorkspaceViewModel;
}

export function WorkspaceMainSurface({
  compositionUnavailable,
  compositionInput,
  compositionRoute,
  resolvedProjectDirectoryCardsBySection,
  shareConversation,
  viewModel,
}: WorkspaceMainSurfaceProps) {
  if (compositionUnavailable) {
    return <section className="aui-route-surface" data-composition-runtime-miss="true" role="status" aria-live="polite">Workspace composition unavailable</section>;
  }

  if (compositionInput) {
    return (
      <WorkspaceRouteRenderContextProvider
        value={{
          resolvedProjectDirectoryCardsBySection,
          shareConversation,
          viewModel,
        }}
      >
        <WorkspaceCompositionMainSurface compositionInput={compositionInput} route={compositionRoute} />
      </WorkspaceRouteRenderContextProvider>
    );
  }

  return (
    <WorkspaceGroupedMainSurface
      resolvedProjectDirectoryCardsBySection={resolvedProjectDirectoryCardsBySection}
      shareConversation={shareConversation}
      viewModel={viewModel}
    />
  );
}

export function WorkspaceGroupedMainSurface({
  resolvedProjectDirectoryCardsBySection,
  shareConversation,
  viewModel,
}: Omit<WorkspaceMainSurfaceProps, 'compositionUnavailable' | 'compositionInput' | 'compositionRoute'>) {
  const {
    activeArtifactId,
    activeConversationId,
    activeMenu,
    activeProjectId,
    archivedConversations,
    artifacts,
    attachmentUploads,
    attachments,
    codeBranches,
    codeRepositories,
    composerValue,
    connectors,
    conversations,
    customizeView,
    isIncognito,
    isSending,
    messages,
    models,
    onArtifactArchive,
    onArtifactCreate,
    onArtifactDelete,
    onArtifactDownload,
    onArtifactSave,
    onArtifactSelect,
    onArtifactsDownload,
    onAttachmentCancel,
    onAttachmentCreate,
    onAttachmentDownload,
    onAttachmentRemove,
    onAttachmentRetry,
    onActivityAction,
    onComposerChange,
    onConnectorCreate,
    onConnectorDirectoryBrowse,
    onConnectorStatusChange,
    onConversationArchive,
    onConversationDelete,
    onConversationMoveToProject,
    onConversationRename,
    onConversationRestore,
    onConversationSelect,
    onConversationStar,
    onCustomConnectorOpen,
    onCustomConnectorSubmit,
    onMenuChange,
    onMessageEdit,
    onMessageFeedback,
    onMessageReadAloud,
    onMessageRetry,
    onMessageVersionChange,
    onPluginCreate,
    onPluginStatusChange,
    onProjectArchive,
    onProjectCreate,
    onProjectCreateOpen,
    onProjectCustomConnectorOpen,
    onProjectCustomConnectorSubmit,
    onProjectDelete,
    onProjectDirectoryBrowse,
    onProjectDirectoryConnectorSyncCreate,
    onProjectGitHubBrowse,
    onProjectGitHubImport,
    onProjectKnowledgeCreate,
    onProjectKnowledgeDelete,
    onProjectSelect,
    onProjectSortChange,
    onProjectStar,
    onProjectUpdate,
    onRouteChange,
    onRouteItemSelectionChange,
    onRouteSelectionArchive,
    onRouteSelectionClear,
    onRouteSelectionDelete,
    onRouteSelectionRestore,
    onRouteSelectionSelectAll,
    onSearchChange,
    onSendMessage,
    onSettingsModalChange,
    onSettingsPatch,
    onSkillCreate,
    onSkillStatusChange,
    onSuggestionSelect,
    plugins,
    projectAccess,
    projectConversations,
    projectKnowledge,
    projectKnowledgeStats,
    projectSortMode,
    projectSyncSources,
    projects,
    route,
    searchQuery,
    selectedRouteItemIds,
    settings,
    skills,
  } = viewModel;
  const showingConversation = route === 'new' || (route === 'chats' && Boolean(activeConversationId && messages.length));
  return (
    <Suspense fallback={<WorkspaceSurfaceFallback />}>
      {showingConversation ? (
        <lazyWorkspaceSurfaces.NewChatSurface
          activeMenu={activeMenu}
          activeConversationId={activeConversationId}
          activeProjectId={activeProjectId}
          artifacts={artifacts}
          attachmentUploads={attachmentUploads}
          attachments={attachments}
          composerValue={composerValue}
          isSending={isSending}
          isIncognito={isIncognito}
          messages={messages}
          models={models}
          projectKnowledge={projectKnowledge}
          conversations={conversations}
          projects={projects}
          settings={settings}
          onAttachmentCancel={onAttachmentCancel}
          onAttachmentCreate={onAttachmentCreate}
          onAttachmentDownload={onAttachmentDownload}
          onAttachmentRemove={onAttachmentRemove}
          onAttachmentRetry={onAttachmentRetry}
          onArtifactSelect={onArtifactSelect}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onActivityAction={onActivityAction}
          onComposerChange={onComposerChange}
          onMenuChange={onMenuChange}
          onConnectorBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}
          onSkillsBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('skills'))}
          onPluginsBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('overview'))}
          onMessageEdit={onMessageEdit}
          onConversationRename={onConversationRename}
          onConversationMoveToProject={onConversationMoveToProject}
          onConversationStar={onConversationStar}
          onConversationArchive={onConversationArchive}
          onConversationDelete={onConversationDelete}
          onConversationShare={shareConversation}
          onMessageFeedback={onMessageFeedback}
          onMessageReadAloud={onMessageReadAloud}
          onMessageRetry={onMessageRetry}
          onMessageVersionChange={onMessageVersionChange}
          onSendMessage={onSendMessage}
          onSettingsModalChange={onSettingsModalChange}
          onSettingsPatch={onSettingsPatch}
          onSuggestionSelect={onSuggestionSelect}
        />
      ) : route === 'customize' && customizeView === 'skills' ? (
        <lazyWorkspaceSurfaces.SkillsSurface
          projectDirectoryCardsBySection={resolvedProjectDirectoryCardsBySection}
          connectors={connectors}
          skills={skills}
          plugins={plugins}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onRouteChange={onRouteChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : route === 'customize' && customizeView === 'connectors' ? (
        <lazyWorkspaceSurfaces.ConnectorsSurface
          projectDirectoryCardsBySection={resolvedProjectDirectoryCardsBySection}
          connectors={connectors}
          skills={skills}
          plugins={plugins}
          onConnectorCreate={onConnectorCreate}
          onConnectorDirectoryBrowse={onConnectorDirectoryBrowse}
          onConnectorStatusChange={onConnectorStatusChange}
          onCustomConnectorOpen={onCustomConnectorOpen}
          onCustomConnectorSubmit={onCustomConnectorSubmit}
          onRouteChange={onRouteChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : route === 'code' || route === 'design' ? (
        <lazyWorkspaceSurfaces.ProductSurface
          activeMenu={activeMenu}
          activeConversationId={activeConversationId}
          codeBranches={codeBranches}
          codeRepositories={codeRepositories}
          composerValue={composerValue}
          isSending={isSending}
          messages={messages}
          models={models}
          route={route}
          settings={settings}
          onComposerChange={onComposerChange}
          onMenuChange={onMenuChange}
          onRouteChange={onRouteChange}
          onSendMessage={onSendMessage}
          onSettingsPatch={onSettingsPatch}
        />
      ) : (
        <lazyWorkspaceSurfaces.RouteSurface
          activeMenu={activeMenu}
          activeArtifactId={activeArtifactId}
          activeProjectId={activeProjectId}
          artifacts={artifacts}
          composerValue={composerValue}
          conversations={conversations}
          archivedConversations={archivedConversations}
          customizeView={customizeView}
          isSending={isSending}
          projectConversations={projectConversations}
          projectKnowledge={projectKnowledge}
          projectKnowledgeStats={projectKnowledgeStats}
          projectAccess={projectAccess}
          projectDirectoryCardsBySection={resolvedProjectDirectoryCardsBySection}
          projectSyncSources={projectSyncSources}
          projects={projects}
          route={route}
          searchQuery={searchQuery}
          projectSortMode={projectSortMode}
          selectedRouteItemIds={selectedRouteItemIds}
          settings={settings}
          connectors={connectors}
          skills={skills}
          plugins={plugins}
          models={models}
          onArtifactCreate={onArtifactCreate}
          onArtifactSelect={onArtifactSelect}
          onArtifactSave={onArtifactSave}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onArtifactArchive={onArtifactArchive}
          onArtifactDelete={onArtifactDelete}
          onComposerChange={onComposerChange}
          onConversationSelect={onConversationSelect}
          onConversationRename={onConversationRename}
          onConversationArchive={onConversationArchive}
          onConversationRestore={onConversationRestore}
          onConversationDelete={onConversationDelete}
          onConversationShare={shareConversation}
          onConversationStar={onConversationStar}
          onProjectCreate={onProjectCreate}
          onProjectCreateOpen={onProjectCreateOpen}
          onProjectUpdate={onProjectUpdate}
          onProjectKnowledgeCreate={onProjectKnowledgeCreate}
          onProjectKnowledgeDelete={onProjectKnowledgeDelete}
          onProjectGitHubBrowse={onProjectGitHubBrowse}
          onProjectDirectoryBrowse={onProjectDirectoryBrowse}
          onProjectDirectoryConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
          onProjectCustomConnectorOpen={onProjectCustomConnectorOpen}
          onProjectCustomConnectorSubmit={onProjectCustomConnectorSubmit}
          onProjectSelect={onProjectSelect}
          onProjectGitHubImport={onProjectGitHubImport}
          onProjectStar={onProjectStar}
          onProjectArchive={onProjectArchive}
          onProjectDelete={onProjectDelete}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
          onRouteChange={onRouteChange}
          onSearchChange={onSearchChange}
          onProjectSortChange={onProjectSortChange}
          onSettingsModalChange={onSettingsModalChange}
          onMenuChange={onMenuChange}
          onRouteItemSelectionChange={onRouteItemSelectionChange}
          onRouteSelectionArchive={onRouteSelectionArchive}
          onRouteSelectionRestore={onRouteSelectionRestore}
          onRouteSelectionClear={onRouteSelectionClear}
          onRouteSelectionDelete={onRouteSelectionDelete}
          onRouteSelectionSelectAll={onRouteSelectionSelectAll}
          onSendMessage={onSendMessage}
          onSettingsPatch={onSettingsPatch}
        />
      )}
    </Suspense>
  );
}
