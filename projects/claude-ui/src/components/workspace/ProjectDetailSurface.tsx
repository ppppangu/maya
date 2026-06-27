import { useState } from 'react';
import type { WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceConnector,
  WorkspaceListItem,
  WorkspaceModel,
  WorkspacePlugin,
  WorkspaceProjectAccess,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceProjectKnowledge,
  WorkspaceProjectKnowledgeStats,
  WorkspaceProjectSyncSource,
  WorkspaceSettingsSummary,
  WorkspaceSkill,
} from '../../types/workspace/domain/index';
import type {
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceProjectKnowledgeCreateInput,
  WorkspaceProjectUpdateInput,
  WorkspaceSkillCreateInput,
} from '../../types/workspace/inputs';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { ProjectChatPanel } from './ProjectChatPanel';
import { ProjectDetailComposer } from './ProjectDetailComposer';
import { ProjectDetailDialogs } from './ProjectDetailDialogs';
import { ProjectDetailHeader } from './ProjectDetailHeader';
import { ProjectDetailSidePanel } from './ProjectDetailSidePanel';
import { type WorkspaceProjectConfirmationAction } from './ProjectDialogs';
import { ProjectKnowledgeCaptureController } from './ProjectKnowledgeCaptureController';
import {
  projectConversationItems,
  projectDetailAccessModel,
  projectInstructionText,
  projectKnowledgeItems,
} from './projectDetailModel';

type ProjectDirectorySection = WorkspaceProjectDirectorySection;

export type ProjectDetailSurfaceProps = {
  activeMenu: AssistantWorkspaceViewModel['activeMenu'];
  artifacts: WorkspaceListItem[];
  composerValue: string;
  isSending: boolean;
  models: WorkspaceModel[];
  project: WorkspaceListItem;
  projectConversations: WorkspaceListItem[];
  projectKnowledge: WorkspaceProjectKnowledge[];
  projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;
  projectAccess?: WorkspaceProjectAccess;
  projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  projectSyncSources: WorkspaceProjectSyncSource[];
  settings: WorkspaceSettingsSummary;
  connectors: WorkspaceConnector[];
  skills: WorkspaceSkill[];
  plugins: WorkspacePlugin[];
  onComposerChange: (value: string) => void;
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
  onConversationSelect: (conversationId: string) => void;
  onMenuChange: (menu: AssistantWorkspaceViewModel['activeMenu']) => void;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectCustomConnectorOpen: (projectId: string) => void;
  onProjectDirectoryBrowse: (projectId: string) => void;
  onProjectDirectoryConnectorSyncCreate: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onProjectGitHubBrowse: (projectId: string) => void;
  onProjectGitHubImport: (projectId: string, url: string) => MaybePromise<void>;
  onProjectKnowledgeCreate: (projectId: string, input: WorkspaceProjectKnowledgeCreateInput) => MaybePromise<void>;
  onProjectKnowledgeDelete: (knowledgeId: string) => MaybePromise<void>;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
  onProjectCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSendMessage: () => MaybePromise<void>;
  onSettingsPatch: (patch: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
};

export function ProjectDetailSurface({
  activeMenu,
  artifacts,
  composerValue,
  isSending,
  models,
  project,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  projectDirectoryCardsBySection,
  projectSyncSources,
  settings,
  connectors,
  skills,
  plugins,
  onComposerChange,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onConversationSelect,
  onMenuChange,
  onProjectArchive,
  onProjectDelete,
  onProjectCustomConnectorOpen,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectStar,
  onProjectCustomConnectorSubmit,
  onProjectUpdate,
  onRouteChange,
  onSendMessage,
  onSettingsPatch,
}: ProjectDetailSurfaceProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [customConnectorDialogOpen, setCustomConnectorDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Plugins');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [githubDialogOpen, setGithubDialogOpen] = useState(false);
  const [instructionsDialogOpen, setInstructionsDialogOpen] = useState(false);
  const [projectAccessDialogOpen, setProjectAccessDialogOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [projectConfirmation, setProjectConfirmation] = useState<WorkspaceProjectConfirmationAction | null>(null);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const projectArchived = Boolean(project.archived);
  const visibleProjectConversations = projectConversationItems(project.id, projectConversations);
  const visibleProjectKnowledgeItems = projectKnowledgeItems(project.id, projectKnowledge);
  const projectSyncSourceItems = projectSyncSources;
  const {
    canDeleteProject,
    canEditProjectKnowledge,
    canEditProjectSettings,
    canManageProjectMembers,
    projectAccessAccounts,
    projectAccessMemberCount,
    showProjectAccessSection,
  } = projectDetailAccessModel(projectAccess);
  const instructionText = projectInstructionText(project);
  const canSend = Boolean(composerValue.trim()) && !isSending && !projectArchived;
  void artifacts;

  const closeProjectKnowledgeMenus = () => {
    setAddMenuOpen(false);
    onMenuChange(null);
  };

  return (
    <ProjectKnowledgeCaptureController
      canEditProjectKnowledge={canEditProjectKnowledge}
      projectId={project.id}
      onBeforeCapture={closeProjectKnowledgeMenus}
      onProjectKnowledgeCreate={onProjectKnowledgeCreate}
    >
      {({ chooseProjectFiles, screenshotState, takeProjectScreenshot }) => (
        <section
          className="aui-project-detail-surface"
          aria-label={project.title}
          data-can-manage-members={canManageProjectMembers ? 'true' : undefined}
        >
          <div className="aui-project-detail-shell">
            <main className="aui-project-detail-main">
              <ProjectDetailHeader
                canDeleteProject={canDeleteProject}
                canEditProjectSettings={canEditProjectSettings}
                project={project}
                projectArchived={projectArchived}
                projectMenuOpen={projectMenuOpen}
                onEditDetails={() => {
                  setProjectMenuOpen(false);
                  setEditDialogOpen(true);
                }}
                onProjectArchive={(projectId, archived) => {
                  setProjectMenuOpen(false);
                  return onProjectArchive(projectId, archived);
                }}
                onProjectArchiveConfirm={() => {
                  setProjectMenuOpen(false);
                  setProjectConfirmation('archive');
                }}
                onProjectDeleteConfirm={() => {
                  setProjectMenuOpen(false);
                  setProjectConfirmation('delete');
                }}
                onProjectMenuToggle={() => {
                  setAddMenuOpen(false);
                  setVoiceSettingsOpen(false);
                  onMenuChange(null);
                  setProjectMenuOpen((open) => !open);
                }}
                onProjectStar={onProjectStar}
              />

              <ProjectDetailComposer
                activeMenu={activeMenu}
                addMenuOpen={addMenuOpen}
                canEditProjectKnowledge={canEditProjectKnowledge}
                canSend={canSend}
                composerValue={composerValue}
                models={models}
                projectArchived={projectArchived}
                screenshotState={screenshotState}
                settings={settings}
                voiceSettingsOpen={voiceSettingsOpen}
                onAddMenuToggle={() => {
                  if (!canEditProjectKnowledge) return;
                  setProjectMenuOpen(false);
                  setVoiceSettingsOpen(false);
                  onMenuChange(null);
                  setAddMenuOpen((open) => !open);
                }}
                onComposerChange={onComposerChange}
                onDirectoryDialogOpen={(section) => {
                  setAddMenuOpen(false);
                  setDirectoryInitialSection(section);
                  setDirectoryDialogOpen(true);
                  onProjectDirectoryBrowse(project.id);
                }}
                onProjectCustomConnectorOpen={() => {
                  setAddMenuOpen(false);
                  setCustomConnectorDialogOpen(true);
                  onProjectCustomConnectorOpen(project.id);
                }}
                onAddFiles={chooseProjectFiles}
                onProjectGitHubBrowse={() => {
                  setAddMenuOpen(false);
                  setGithubDialogOpen(true);
                  onProjectGitHubBrowse(project.id);
                }}
                onProjectScreenshotTake={takeProjectScreenshot}
                onRouteChange={(route, pathOverride) => {
                  setAddMenuOpen(false);
                  onRouteChange(route, pathOverride);
                }}
                onAddMenuClose={() => setAddMenuOpen(false)}
                onModelMenuToggle={() => {
                  setAddMenuOpen(false);
                  setVoiceSettingsOpen(false);
                  setProjectMenuOpen(false);
                  onMenuChange(activeMenu === 'model' ? null : 'model');
                }}
                onSendMessage={onSendMessage}
                onSettingsPatch={onSettingsPatch}
                onVoiceSettingsToggle={() => {
                  setAddMenuOpen(false);
                  setProjectMenuOpen(false);
                  onMenuChange(null);
                  setVoiceSettingsOpen((open) => !open);
                }}
              />

              <ProjectChatPanel conversations={visibleProjectConversations} onConversationSelect={onConversationSelect} />
            </main>

            <ProjectDetailSidePanel
              canEditProjectKnowledge={canEditProjectKnowledge}
              canEditProjectSettings={canEditProjectSettings}
              instructionText={instructionText}
              projectAccessAccounts={projectAccessAccounts}
              projectAccessMemberCount={projectAccessMemberCount}
              projectKnowledgeItems={visibleProjectKnowledgeItems}
              projectSyncSourceItems={projectSyncSourceItems}
              showProjectAccessSection={showProjectAccessSection}
              onChooseProjectFiles={chooseProjectFiles}
              onEditInstructions={() => setInstructionsDialogOpen(true)}
              onManageAccess={() => setProjectAccessDialogOpen(true)}
              onProjectKnowledgeDelete={onProjectKnowledgeDelete}
            />
          </div>

          <ProjectDetailDialogs
            canEditProjectSettings={canEditProjectSettings}
            connectors={connectors}
            customConnectorDialogOpen={customConnectorDialogOpen}
            directoryDialogOpen={directoryDialogOpen}
            directoryInitialSection={directoryInitialSection}
            editDialogOpen={editDialogOpen}
            githubDialogOpen={githubDialogOpen}
            instructionsDialogOpen={instructionsDialogOpen}
            plugins={plugins}
            project={project}
            projectAccess={projectAccess}
            projectAccessDialogOpen={projectAccessDialogOpen}
            projectConfirmation={projectConfirmation}
            projectDirectoryCardsBySection={projectDirectoryCardsBySection}
            projectKnowledgeStats={projectKnowledgeStats}
            skills={skills}
            onConnectorCreate={onConnectorCreate}
            onConnectorStatusChange={onConnectorStatusChange}
            onCustomConnectorDialogOpenChange={setCustomConnectorDialogOpen}
            onDirectoryDialogOpenChange={setDirectoryDialogOpen}
            onEditDialogOpenChange={setEditDialogOpen}
            onGithubDialogOpenChange={setGithubDialogOpen}
            onInstructionsDialogOpenChange={setInstructionsDialogOpen}
            onPluginCreate={onPluginCreate}
            onPluginStatusChange={onPluginStatusChange}
            onProjectAccessDialogOpenChange={setProjectAccessDialogOpen}
            onProjectArchive={onProjectArchive}
            onProjectConfirmationChange={setProjectConfirmation}
            onProjectCustomConnectorSubmit={onProjectCustomConnectorSubmit}
            onProjectDelete={onProjectDelete}
            onProjectDirectoryConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
            onProjectGitHubImport={onProjectGitHubImport}
            onProjectUpdate={onProjectUpdate}
            onSkillCreate={onSkillCreate}
            onSkillStatusChange={onSkillStatusChange}
          />
        </section>
      )}
    </ProjectKnowledgeCaptureController>
  );
}
