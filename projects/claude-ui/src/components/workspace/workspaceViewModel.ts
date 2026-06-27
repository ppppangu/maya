import type {
  AssistantWorkspaceArtifactsController,
  AssistantWorkspaceChatController,
  AssistantWorkspaceDirectoryController,
  AssistantWorkspaceGroupedProps,
  AssistantWorkspaceProjectsController,
  AssistantWorkspaceSettingsController,
  AssistantWorkspaceShellController,
} from '../../types/workspace/controllers';

export type AssistantWorkspaceViewModel = AssistantWorkspaceShellController &
  AssistantWorkspaceChatController &
  AssistantWorkspaceProjectsController &
  AssistantWorkspaceSettingsController &
  AssistantWorkspaceArtifactsController &
  AssistantWorkspaceDirectoryController;

export function workspaceViewModelFromGroupedProps(props: AssistantWorkspaceGroupedProps): AssistantWorkspaceViewModel {
  return {
    ...props.shell,
    ...props.chat,
    ...props.projects,
    ...props.settings,
    ...props.artifacts,
    ...props.directory,
  };
}
