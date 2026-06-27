import { X } from 'lucide-react';
import { useRef } from 'react';
import type { WorkspaceListItem, WorkspaceProjectAccess } from '../../types/workspace/domain/index';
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
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const projectPermissions = new Set(access.permissions);
  const managedPermissions = [
    { label: 'Manage project settings', permission: projectPermission.settingsEdit },
    { label: 'Edit project knowledge', permission: projectPermission.knowledgeEdit },
    { label: 'Manage members', permission: projectPermission.membersManage },
  ];

  useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-access-modal" role="dialog" aria-modal="true" aria-label="Manage access" tabIndex={-1}>
        <header className="aui-project-access-heading">
          <span>
            <h2>Manage access</h2>
            <p>{project.title}</p>
          </span>
          <button ref={closeButtonRef} className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="aui-project-access-invite">
          <input aria-label="Invite people" placeholder="Invite people" disabled />
          <button type="button" disabled>
            Invite
          </button>
        </div>
        <section className="aui-project-access-block" aria-label="Members">
          <h3>Members</h3>
          <div className="aui-project-access-dialog-list">
            {access.accounts.map((entry) => (
              <article key={entry.account.id}>
                <span className="aui-project-access-avatar" aria-hidden="true">
                  {initialsForName(projectAccessAccountName(entry))}
                </span>
                <span>
                  <strong>{projectAccessAccountName(entry)}</strong>
                  <small>{entry.account.emailAddress ?? entry.account.displayName ?? 'Project member'}</small>
                </span>
                <b>{projectAccessRoleLabel(entry.role)}</b>
              </article>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label="Permissions">
          <h3>Permissions</h3>
          <div className="aui-project-access-permissions">
            {managedPermissions.map((item) => (
              <span key={item.permission} data-enabled={projectPermissions.has(item.permission) ? 'true' : 'false'}>
                {item.label}
              </span>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label="Groups">
          <h3>Groups</h3>
          {access.roleAssignments.length || access.grantableShareGroups.length ? (
            <div className="aui-project-access-dialog-list">
              {[...access.roleAssignments, ...access.grantableShareGroups].map((item, index) => (
                <article className="is-group" key={`${item.kind}-${item.id}-${index}`}>
                  <span>
                    <strong>{projectAccessEntityLabel(item)}</strong>
                    <small>{projectAccessEntityDescription(item)}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p>No groups available</p>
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

function projectAccessEntityLabel(item: WorkspaceProjectAccess['roleAssignments'][number]) {
  return item.label.trim() || item.id || 'Share group';
}

function projectAccessEntityDescription(item: WorkspaceProjectAccess['roleAssignments'][number]) {
  if (item.description?.trim()) return item.description;
  if (item.role?.trim()) return `Role: ${item.role}`;
  if (item.kind === 'organization') return 'Organization share target';
  if (item.kind === 'workspace') return 'Workspace share target';
  if (item.kind === 'user') return 'Project member';
  return 'Available to share';
}
