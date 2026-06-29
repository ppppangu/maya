import { useId } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceShellStatus } from '../../types/workspace/controllers';
import { WorkspaceStatusRetryButton, WorkspaceStatusText } from './WorkspaceStatusContent';
import { useWorkspaceStatusRetry } from './workspaceStatusRetry';
type WorkspaceStatusProps = { status?: WorkspaceShellStatus; onRetry?: (status: WorkspaceShellStatus) => MaybePromise<void> };

export function WorkspaceStatus({ status, onRetry }: WorkspaceStatusProps) {
  const statusTextId = useId();
  const retryable = status?.level === 'degraded' || status?.level === 'unavailable';
  const retryState = useWorkspaceStatusRetry(status ?? { level: 'loading' }, retryable ? onRetry : undefined);
  if (!status) return null;
  return (
    <div className="aui-workspace-status" data-level={status.level}>
      <WorkspaceStatusText id={statusTextId} status={status} />
      {retryable && onRetry ? <WorkspaceStatusRetryButton describedBy={statusTextId} pending={retryState.pending} onRetry={retryState.retry} /> : null}
    </div>
  );
}
