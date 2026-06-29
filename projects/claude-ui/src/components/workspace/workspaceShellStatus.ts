import type { AssistantWorkspaceShellController, WorkspaceShellStatus } from '../../types/workspace/controllers';

export function normalizeWorkspaceShellStatus(
  shell: Pick<AssistantWorkspaceShellController, 'workspaceStatus' | 'workspaceError' | 'isWorkspaceLoading'>,
): WorkspaceShellStatus | undefined {
  if (shell.workspaceStatus) return shell.workspaceStatus;
  if (shell.workspaceError) return { level: 'degraded', title: shell.workspaceError };
  if (shell.isWorkspaceLoading) return { level: 'loading' };
  return undefined;
}

export function workspaceStatusA11y(status: WorkspaceShellStatus) {
  const unavailable = status.level === 'unavailable';
  return {
    ariaLive: unavailable ? 'assertive' : 'polite',
    role: unavailable ? 'alert' : 'status',
  } as const;
}
