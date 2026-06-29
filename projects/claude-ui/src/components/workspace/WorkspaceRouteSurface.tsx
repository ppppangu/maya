import { Suspense, lazy, type ReactNode } from 'react';
import type { WorkspaceProjectDirectoryCardsBySection } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';

const routeSurfaceChunks = {
  ChatHistorySurface: lazy(() => import('./ChatHistorySurface').then((module) => ({ default: module.ChatHistorySurface }))),
  CustomizeOverviewSurface: lazy(() => import('./CustomizeOverviewSurface').then((module) => ({ default: module.CustomizeOverviewSurface }))),
  GenericRouteSurface: lazy(() => import('./GenericRouteSurface').then((module) => ({ default: module.GenericRouteSurface }))),
  ProjectDetailSurface: lazy(() => import('./ProjectDetailSurface').then((module) => ({ default: module.ProjectDetailSurface }))),
  ProjectListSurface: lazy(() => import('./ProjectListSurface').then((module) => ({ default: module.ProjectListSurface }))),
};

export function RouteSurface({
  activeMenu,
  activeArtifactId,
  activeProjectId,
  artifacts,
  composerValue,
  conversations,
  archivedConversations,
  customizeView,
  isSending,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  projectDirectoryCardsBySection,
  projectSyncSources,
  projects,
  projectSortMode,
  route,
  searchQuery,
  selectedRouteItemIds,
  settings,
  connectors,
  skills,
  plugins,
  models,
  onArtifactCreate,
  onArtifactSelect,
  onArtifactSave,
  onArtifactDownload,
  onArtifactsDownload,
  onArtifactArchive,
  onArtifactDelete,
  onComposerChange,
  onConversationSelect,
  onConversationRename,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationShare,
  onConversationStar,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectUpdate,
  onProjectSelect,
  onProjectStar,
  onProjectArchive,
  onProjectDelete,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onProjectCustomConnectorOpen,
  onProjectCustomConnectorSubmit,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onRouteChange,
  onSearchChange,
  onProjectSortChange,
  onSettingsModalChange,
  onMenuChange,
  onRouteItemSelectionChange,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionClear,
  onRouteSelectionDelete,
  onRouteSelectionSelectAll,
  onSendMessage,
  onSettingsPatch,
}: Pick<
  AssistantWorkspaceViewModel,
  | 'activeMenu'
  | 'activeArtifactId'
  | 'activeProjectId'
  | 'artifacts'
  | 'composerValue'
  | 'conversations'
  | 'archivedConversations'
  | 'customizeView'
  | 'isSending'
  | 'projectConversations'
  | 'projectKnowledge'
  | 'projectKnowledgeStats'
  | 'projectAccess'
  | 'projectDirectoryCardsBySection'
  | 'projectSyncSources'
  | 'projects'
  | 'projectSortMode'
  | 'route'
  | 'searchQuery'
  | 'selectedRouteItemIds'
  | 'settings'
  | 'connectors'
  | 'skills'
  | 'plugins'
  | 'models'
  | 'onArtifactCreate'
  | 'onArtifactSelect'
  | 'onArtifactSave'
  | 'onArtifactDownload'
  | 'onArtifactsDownload'
  | 'onArtifactArchive'
  | 'onArtifactDelete'
  | 'onComposerChange'
  | 'onConversationSelect'
  | 'onConversationRename'
  | 'onConversationArchive'
  | 'onConversationRestore'
  | 'onConversationDelete'
  | 'onConversationShare'
  | 'onConversationStar'
  | 'onProjectCreate'
  | 'onProjectCreateOpen'
  | 'onProjectKnowledgeCreate'
  | 'onProjectKnowledgeDelete'
  | 'onProjectUpdate'
  | 'onProjectSelect'
  | 'onProjectStar'
  | 'onProjectArchive'
  | 'onProjectDelete'
  | 'onConnectorCreate'
  | 'onConnectorStatusChange'
  | 'onSkillCreate'
  | 'onSkillStatusChange'
  | 'onPluginCreate'
  | 'onPluginStatusChange'
  | 'onProjectCustomConnectorOpen'
  | 'onProjectCustomConnectorSubmit'
  | 'onProjectDirectoryBrowse'
  | 'onProjectDirectoryConnectorSyncCreate'
  | 'onProjectGitHubBrowse'
  | 'onProjectGitHubImport'
  | 'onRouteChange'
  | 'onSearchChange'
  | 'onProjectSortChange'
  | 'onSettingsModalChange'
  | 'onMenuChange'
  | 'onRouteItemSelectionChange'
  | 'onRouteSelectionArchive'
  | 'onRouteSelectionRestore'
  | 'onRouteSelectionClear'
  | 'onRouteSelectionDelete'
  | 'onRouteSelectionSelectAll'
  | 'onSendMessage'
  | 'onSettingsPatch'
> & { projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection }) {
  const text = useAssistantUiText();
  const routeSurfaceFallback = (
    <section className="aui-route-surface" role="status" aria-live="polite" aria-busy="true">
      {text.workspace.statusLoading}
    </section>
  );
  const renderLazyRouteSurface = (surface: ReactNode) => <Suspense fallback={routeSurfaceFallback}>{surface}</Suspense>;

  if (route === 'chats') {
    return renderLazyRouteSurface(
      <routeSurfaceChunks.ChatHistorySurface
        conversations={conversations}
        archivedConversations={archivedConversations}
        searchQuery={searchQuery}
        selectedRouteItemIds={selectedRouteItemIds}
        onConversationArchive={onConversationArchive}
        onConversationRestore={onConversationRestore}
        onConversationDelete={onConversationDelete}
        onConversationRename={onConversationRename}
        onConversationShare={onConversationShare}
        onConversationSelect={onConversationSelect}
        onConversationStar={onConversationStar}
        onRouteItemSelectionChange={onRouteItemSelectionChange}
        onRouteSelectionArchive={onRouteSelectionArchive}
        onRouteSelectionRestore={onRouteSelectionRestore}
        onRouteSelectionClear={onRouteSelectionClear}
        onRouteSelectionDelete={onRouteSelectionDelete}
        onRouteSelectionSelectAll={onRouteSelectionSelectAll}
        onRouteChange={onRouteChange}
        onSearchChange={onSearchChange}
      />,
    );
  }

  if (route === 'projects') {
    const activeProject = activeProjectId ? projects.find((project) => project.id === activeProjectId) : undefined;

    if (activeProject) {
      return renderLazyRouteSurface(
        <routeSurfaceChunks.ProjectDetailSurface
          artifacts={artifacts}
          activeMenu={activeMenu}
          composerValue={composerValue}
          isSending={isSending}
          models={models}
          project={activeProject}
          projectConversations={projectConversations}
          projectKnowledge={projectKnowledge}
          projectKnowledgeStats={projectKnowledgeStats.find((item) => item.projectId === activeProject.id)}
          projectAccess={projectAccess.find((item) => item.projectId === activeProject.id)}
          projectDirectoryCardsBySection={projectDirectoryCardsBySection}
          projectSyncSources={projectSyncSources}
          settings={settings}
          connectors={connectors}
          skills={skills}
          plugins={plugins}
          onConversationSelect={onConversationSelect}
          onComposerChange={onComposerChange}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
          onMenuChange={onMenuChange}
          onProjectArchive={onProjectArchive}
          onProjectDelete={onProjectDelete}
          onProjectCustomConnectorOpen={onProjectCustomConnectorOpen}
          onProjectCustomConnectorSubmit={onProjectCustomConnectorSubmit}
          onProjectDirectoryBrowse={onProjectDirectoryBrowse}
          onProjectDirectoryConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
          onProjectGitHubBrowse={onProjectGitHubBrowse}
          onProjectGitHubImport={onProjectGitHubImport}
          onProjectKnowledgeCreate={onProjectKnowledgeCreate}
          onProjectKnowledgeDelete={onProjectKnowledgeDelete}
          onProjectStar={onProjectStar}
          onProjectUpdate={onProjectUpdate}
          onRouteChange={onRouteChange}
          onSendMessage={onSendMessage}
          onSettingsPatch={onSettingsPatch}
        />,
      );
    }

    return renderLazyRouteSurface(
      <routeSurfaceChunks.ProjectListSurface
        projects={projects}
        projectSortMode={projectSortMode}
        searchQuery={searchQuery}
        onProjectArchive={onProjectArchive}
        onProjectCreate={onProjectCreate}
        onProjectCreateOpen={onProjectCreateOpen}
        onProjectDelete={onProjectDelete}
        onProjectUpdate={onProjectUpdate}
        onProjectSelect={onProjectSelect}
        onProjectStar={onProjectStar}
        onProjectSortChange={onProjectSortChange}
        onSearchChange={onSearchChange}
      />,
    );
  }

  if (route === 'customize') {
    return renderLazyRouteSurface(
      <routeSurfaceChunks.CustomizeOverviewSurface
        activeView={customizeView}
        projectDirectoryCardsBySection={projectDirectoryCardsBySection}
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
      />,
    );
  }

  return renderLazyRouteSurface(
    <routeSurfaceChunks.GenericRouteSurface
      activeArtifactId={activeArtifactId ?? null}
      artifacts={artifacts}
      conversations={conversations}
      customizeView={customizeView}
      models={models}
      projects={projects}
      route={route}
      searchQuery={searchQuery}
      selectedRouteItemIds={selectedRouteItemIds}
      settings={settings}
      onArtifactCreate={onArtifactCreate}
      onArtifactSelect={onArtifactSelect}
      onArtifactSave={onArtifactSave}
      onArtifactDownload={onArtifactDownload}
      onArtifactsDownload={onArtifactsDownload}
      onArtifactArchive={onArtifactArchive}
      onArtifactDelete={onArtifactDelete}
      onConversationArchive={onConversationArchive}
      onConversationDelete={onConversationDelete}
      onConversationRename={onConversationRename}
      onConversationShare={onConversationShare}
      onConversationSelect={onConversationSelect}
      onProjectCreate={onProjectCreate}
      onRouteChange={onRouteChange}
      onSearchChange={onSearchChange}
      onSettingsModalChange={onSettingsModalChange}
      onRouteItemSelectionChange={onRouteItemSelectionChange}
      onRouteSelectionArchive={onRouteSelectionArchive}
      onRouteSelectionClear={onRouteSelectionClear}
      onRouteSelectionDelete={onRouteSelectionDelete}
      onRouteSelectionSelectAll={onRouteSelectionSelectAll}
    />,
  );
}
