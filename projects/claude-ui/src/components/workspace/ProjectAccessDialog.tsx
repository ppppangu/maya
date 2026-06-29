import { X } from 'lucide-react';
import { useRef } from 'react';
import type { WorkspaceListItem, WorkspaceProjectAccess } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { initialsForName } from '../settings/labels';
import { useModalDialog } from '../primitives/interaction';
import { projectPermission } from './viewMetadata';

export function ProjectAccessDialog({
  access,
  project,
  onClose,
}: {
  access: WorkspaceProjectAccess;
  project: WorkspaceListItem;
  onClose: () => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`workspace.projects.access.${key}`, fallback, values);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const projectPermissions = new Set(access.permissions);
  const managedPermissions = [
    { key: 'settingsEdit', fallbackLabel: 'Manage project settings', permission: projectPermission.settingsEdit },
    { key: 'knowledgeEdit', fallbackLabel: 'Edit project knowledge', permission: projectPermission.knowledgeEdit },
    { key: 'membersManage', fallbackLabel: 'Manage members', permission: projectPermission.membersManage },
  ];

  useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-access-modal" role="dialog" aria-modal="true" aria-label={t('manage', 'Manage access')} tabIndex={-1}>
        <header className="aui-project-access-heading">
          <span>
            <h2>{t('manage', 'Manage access')}</h2>
            <p>{project.title}</p>
          </span>
          <button ref={closeButtonRef} className="aui-project-modal-close" type="button" aria-label={text.settings.close} onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="aui-project-access-invite">
          <input aria-label={t('invitePeople', 'Invite people')} placeholder={t('invitePeople', 'Invite people')} disabled />
          <button type="button" disabled>
            {t('invite', 'Invite')}
          </button>
        </div>
        <section className="aui-project-access-block" aria-label={t('members', 'Members')}>
          <h3>{t('members', 'Members')}</h3>
          <div className="aui-project-access-dialog-list">
            {access.accounts.map((entry) => (
              <article key={entry.account.id}>
                <span className="aui-project-access-avatar" aria-hidden="true">
                  {initialsForName(projectAccessAccountName(entry))}
                </span>
                <span>
                  <strong>{projectAccessAccountName(entry)}</strong>
                  <small>{entry.account.emailAddress ?? entry.account.displayName ?? t('projectMember', 'Project member')}</small>
                </span>
                <b>{localizedProjectAccessRoleLabel(entry.role, text)}</b>
              </article>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label={t('permissions', 'Permissions')}>
          <h3>{t('permissions', 'Permissions')}</h3>
          <div className="aui-project-access-permissions">
            {managedPermissions.map((item) => (
              <span key={item.permission} data-enabled={projectPermissions.has(item.permission) ? 'true' : 'false'}>
                {t(`permissions.${item.key}`, item.fallbackLabel)}
              </span>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label={t('groups', 'Groups')}>
          <h3>{t('groups', 'Groups')}</h3>
          {access.roleAssignments.length || access.grantableShareGroups.length ? (
            <div className="aui-project-access-dialog-list">
              {[...access.roleAssignments, ...access.grantableShareGroups].map((item, index) => (
                <article className="is-group" key={`${item.kind}-${item.id}-${index}`}>
                  <span>
                    <strong>{projectAccessEntityLabel(item)}</strong>
                    <small>{projectAccessEntityDescription(item, text)}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p>{t('noGroups', 'No groups available')}</p>
          )}
        </section>
      </section>
    </div>
  );
}

export function projectAccessAccountName(entry: WorkspaceProjectAccess['accounts'][number]) {
  return entry.account.displayName || entry.account.fullName || entry.account.emailAddress || 'Project member';
}

export function projectAccessRoleLabel(role: WorkspaceProjectAccess['accounts'][number]['role']) {
  if (role === 'user') return 'Can edit';
  if (role === 'view') return 'Can view';
  if (role === 'none') return 'No access';
  return role;
}

export function localizedProjectAccessRoleLabel(role: WorkspaceProjectAccess['accounts'][number]['role'], text: ReturnType<typeof useAssistantUiText>) {
  if (role === 'user') return text.translate('workspace.projects.access.roles.user', projectAccessRoleLabel(role));
  if (role === 'view') return text.translate('workspace.projects.access.roles.view', projectAccessRoleLabel(role));
  if (role === 'none') return text.translate('workspace.projects.access.roles.none', projectAccessRoleLabel(role));
  return role;
}

function projectAccessEntityLabel(item: WorkspaceProjectAccess['roleAssignments'][number]) {
  return item.label.trim() || item.id || 'Share group';
}

function projectAccessEntityDescription(item: WorkspaceProjectAccess['roleAssignments'][number], text: ReturnType<typeof useAssistantUiText>) {
  if (item.description?.trim()) return item.description;
  if (item.role?.trim()) return text.translate('workspace.projects.access.entityRole', `Role: ${item.role}`, { role: item.role });
  if (item.kind === 'organization') return text.translate('workspace.projects.access.organizationTarget', 'Organization share target');
  if (item.kind === 'workspace') return text.translate('workspace.projects.access.workspaceTarget', 'Workspace share target');
  if (item.kind === 'user') return text.translate('workspace.projects.access.projectMember', 'Project member');
  return text.translate('workspace.projects.access.availableToShare', 'Available to share');
}
