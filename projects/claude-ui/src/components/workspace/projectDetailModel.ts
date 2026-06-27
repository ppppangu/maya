import type {
  WorkspaceListItem,
  WorkspaceProjectAccess,
  WorkspaceProjectKnowledge,
} from '../../types/workspace/domain/index';
import { projectPermission } from './viewMetadata';

export type ProjectDetailAccessModel = {
  canDeleteProject: boolean;
  canEditProjectKnowledge: boolean;
  canEditProjectSettings: boolean;
  canManageProjectMembers: boolean;
  projectAccessAccounts: WorkspaceProjectAccess['accounts'];
  projectAccessMemberCount: number;
  showProjectAccessSection: boolean;
};

const localDefaultInstructions = 'Use this project to collect relevant chats, files, and standing instructions.';

export function projectDetailAccessModel(projectAccess?: WorkspaceProjectAccess): ProjectDetailAccessModel {
  const hasProjectAccess = Boolean(projectAccess);
  const projectPermissionSet = new Set(projectAccess?.permissions ?? []);
  const hasProjectPermission = (permission: string) => !hasProjectAccess || projectPermissionSet.has(permission);
  const canManageProjectMembers = hasProjectPermission(projectPermission.membersManage);
  const projectAccessAccounts = projectAccess?.accounts ?? [];
  const showProjectAccessSection = hasProjectAccess && canManageProjectMembers;

  return {
    canDeleteProject: hasProjectPermission(projectPermission.delete),
    canEditProjectKnowledge: hasProjectPermission(projectPermission.knowledgeEdit),
    canEditProjectSettings: hasProjectPermission(projectPermission.settingsEdit),
    canManageProjectMembers,
    projectAccessAccounts,
    projectAccessMemberCount: projectAccessAccounts.length,
    showProjectAccessSection,
  };
}

export function projectInstructionText(project: WorkspaceListItem) {
  const projectInstructions = project.content?.trim();
  return projectInstructions && projectInstructions !== localDefaultInstructions
    ? projectInstructions
    : 'Add instructions to tailor Claude’s responses';
}

export function projectConversationItems(projectId: string, conversations: WorkspaceListItem[]) {
  return conversations.filter((conversation) => conversation.projectId === projectId);
}

export function projectKnowledgeItems(projectId: string, knowledge: WorkspaceProjectKnowledge[]) {
  return knowledge.filter((item) => item.projectId === projectId);
}
