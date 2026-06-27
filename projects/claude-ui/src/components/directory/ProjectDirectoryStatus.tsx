import type { DirectoryActionState } from './projectDirectoryActionState';

export function ProjectDirectoryStatus({ actionState }: { actionState: DirectoryActionState }) {
  if (!actionState.message) return null;

  return (
    <div
      className={`aui-project-directory-status is-${actionState.status}`}
      role={actionState.status === 'error' ? 'alert' : 'status'}
      aria-live={actionState.status === 'error' ? 'assertive' : 'polite'}
    >
      {actionState.message}
    </div>
  );
}
