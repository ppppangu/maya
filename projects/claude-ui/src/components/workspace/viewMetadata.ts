import type { WorkspaceProjectSyncSource, WorkspaceSettingsSummary } from '../../types/workspace/domain/index';

export const defaultAccountEmail = 'claude.user@example.com';

export function defaultEffortForModel(modelId: string): WorkspaceSettingsSummary['effort'] {
  return modelId === 'claude-opus-4-8' ? 'max' : 'default';
}

export type ProjectPermissionName =
  | 'knowledgeView'
  | 'knowledgeEdit'
  | 'delete'
  | 'membersManage'
  | 'view'
  | 'chatCreate'
  | 'chatView'
  | 'settingsEdit'
  | 'ownerManage';

export const projectPermission: Record<ProjectPermissionName, string> = {
  knowledgeView: 'chat_project:knowledge:view',
  knowledgeEdit: 'chat_project:knowledge:edit',
  delete: 'chat_project:delete',
  membersManage: 'chat_project:members:manage',
  view: 'chat_project:view',
  chatCreate: 'chat_project:chat:create',
  chatView: 'chat_project:chat:view',
  settingsEdit: 'chat_project:settings:edit',
  ownerManage: 'chat_project:owner:manage',
};

export type ProjectSyncSourceType = WorkspaceProjectSyncSource['type'];
