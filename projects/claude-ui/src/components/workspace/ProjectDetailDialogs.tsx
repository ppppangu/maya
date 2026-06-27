import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceConnector,
  WorkspaceListItem,
  WorkspacePlugin,
  WorkspaceProjectAccess,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceProjectKnowledgeStats,
  WorkspaceSkill,
} from '../../types/workspace/domain/index';
import type {
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceProjectUpdateInput,
  WorkspaceSkillCreateInput,
} from '../../types/workspace/inputs';
import { ProjectCustomConnectorDialog } from '../directory/ProjectCustomConnectorDialog';
import { ProjectDirectoryDialog } from '../directory/ProjectDirectoryDialog';
import { reportAsyncActionError, runAsyncAction } from '../primitives/interaction';
import { ProjectAccessDialog } from './ProjectAccessDialog';
import {
  ProjectActionConfirmDialog,
  ProjectEditDialog,
  ProjectInstructionsDialog,
  type WorkspaceProjectConfirmationAction,
} from './ProjectDialogs';
import { ProjectGitHubDialog } from './ProjectGitHubDialog';

export type ProjectDetailDialogsProps = {
  canEditProjectSettings: boolean;
  connectors: WorkspaceConnector[];
  customConnectorDialogOpen: boolean;
  directoryDialogOpen: boolean;
  directoryInitialSection: WorkspaceProjectDirectorySection;
  editDialogOpen: boolean;
  githubDialogOpen: boolean;
  instructionsDialogOpen: boolean;
  plugins: WorkspacePlugin[];
  project: WorkspaceListItem;
  projectAccess?: WorkspaceProjectAccess;
  projectAccessDialogOpen: boolean;
  projectConfirmation: WorkspaceProjectConfirmationAction | null;
  projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;
  skills: WorkspaceSkill[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onCustomConnectorDialogOpenChange: (open: boolean) => void;
  onDirectoryDialogOpenChange: (open: boolean) => void;
  onEditDialogOpenChange: (open: boolean) => void;
  onGithubDialogOpenChange: (open: boolean) => void;
  onInstructionsDialogOpenChange: (open: boolean) => void;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
  onProjectAccessDialogOpenChange: (open: boolean) => void;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectConfirmationChange: (action: WorkspaceProjectConfirmationAction | null) => void;
  onProjectCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectDirectoryConnectorSyncCreate: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onProjectGitHubImport: (projectId: string, url: string) => MaybePromise<void>;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
};

export function ProjectDetailDialogs({
  canEditProjectSettings,
  connectors,
  customConnectorDialogOpen,
  directoryDialogOpen,
  directoryInitialSection,
  editDialogOpen,
  githubDialogOpen,
  instructionsDialogOpen,
  plugins,
  project,
  projectAccess,
  projectAccessDialogOpen,
  projectConfirmation,
  projectDirectoryCardsBySection,
  projectKnowledgeStats,
  skills,
  onConnectorCreate,
  onConnectorStatusChange,
  onCustomConnectorDialogOpenChange,
  onDirectoryDialogOpenChange,
  onEditDialogOpenChange,
  onGithubDialogOpenChange,
  onInstructionsDialogOpenChange,
  onPluginCreate,
  onPluginStatusChange,
  onProjectAccessDialogOpenChange,
  onProjectArchive,
  onProjectConfirmationChange,
  onProjectCustomConnectorSubmit,
  onProjectDelete,
  onProjectDirectoryConnectorSyncCreate,
  onProjectGitHubImport,
  onProjectUpdate,
  onSkillCreate,
  onSkillStatusChange,
}: ProjectDetailDialogsProps) {
  return (
    <>
      {editDialogOpen ? (
        <ProjectEditDialog
          project={project}
          onClose={() => onEditDialogOpenChange(false)}
          onSave={(input) => {
            void Promise.resolve().then(() => onProjectUpdate(project.id, input)).then(() => onEditDialogOpenChange(false)).catch(reportAsyncActionError);
          }}
        />
      ) : null}

      {instructionsDialogOpen ? (
        <ProjectInstructionsDialog
          project={project}
          onClose={() => onInstructionsDialogOpenChange(false)}
          onSave={(instructions) => {
            if (!canEditProjectSettings) return;
            void Promise.resolve()
              .then(() => onProjectUpdate(project.id, { instructions }))
              .then(() => onInstructionsDialogOpenChange(false))
              .catch(reportAsyncActionError);
          }}
        />
      ) : null}
      {githubDialogOpen ? (
        <ProjectGitHubDialog
          projectId={project.id}
          projectKnowledgeStats={projectKnowledgeStats}
          onClose={() => onGithubDialogOpenChange(false)}
          onImport={onProjectGitHubImport}
        />
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          cardsBySection={projectDirectoryCardsBySection}
          connectors={connectors}
          initialSection={directoryInitialSection}
          projectId={project.id}
          plugins={plugins}
          skills={skills}
          onClose={() => onDirectoryDialogOpenChange(false)}
          onConnectorCreate={onConnectorCreate}
          onProjectConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
      {customConnectorDialogOpen ? (
        <ProjectCustomConnectorDialog onClose={() => onCustomConnectorDialogOpenChange(false)} onSubmit={onProjectCustomConnectorSubmit} />
      ) : null}
      {projectAccessDialogOpen && projectAccess ? (
        <ProjectAccessDialog
          access={projectAccess}
          project={project}
          onClose={() => onProjectAccessDialogOpenChange(false)}
        />
      ) : null}
      {projectConfirmation ? (
        <ProjectActionConfirmDialog
          action={projectConfirmation}
          project={project}
          onCancel={() => onProjectConfirmationChange(null)}
          onConfirm={() => {
            if (projectConfirmation === 'archive') {
              runAsyncAction(() => onProjectArchive(project.id, true));
            } else {
              runAsyncAction(() => onProjectDelete(project.id));
            }
            onProjectConfirmationChange(null);
          }}
        />
      ) : null}
    </>
  );
}
