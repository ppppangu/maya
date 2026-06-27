import type { WorkspaceProjectDirectoryCardsBySection } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { ChatHistorySurface } from './ChatHistorySurface';
import { CustomizeOverviewSurface } from './CustomizeSurfaces';
import { GenericRouteSurface } from './GenericRouteSurface';
import { ProjectDetailSurface } from './ProjectDetailSurface';
import { ProjectListSurface } from './ProjectListSurface';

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
  if (route === 'chats') {
    return (
      <ChatHistorySurface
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
      />
    );
  }

  if (route === 'projects') {
    const activeProject = activeProjectId ? projects.find((project) => project.id === activeProjectId) : undefined;

    if (activeProject) {
      return (
        <ProjectDetailSurface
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
        />
      );
    }

    return (
      <ProjectListSurface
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
      />
    );
  }

  if (route === 'customize') {
    return (
      <CustomizeOverviewSurface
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
      />
    );
  }

  return (
    <GenericRouteSurface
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
    />
  );
}
