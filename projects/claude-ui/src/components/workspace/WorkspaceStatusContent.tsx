import type { WorkspaceShellStatus } from '../../types/workspace/controllers';
import { useAssistantUiText } from '../localizationContext';
import { workspaceStatusA11y } from './workspaceShellStatus';

export function WorkspaceStatusText({ id, status }: { id: string; status: WorkspaceShellStatus }) {
  const text = useAssistantUiText();
  const title = status.title ?? workspaceStatusTitle(status.level, text);
  const a11y = workspaceStatusA11y(status);

  return (
    <span id={id} className="aui-workspace-status-text" role={a11y.role} aria-live={a11y.ariaLive} aria-atomic="true">
      <span className="aui-workspace-status-title">{title}</span>
      {status.description ? <span className="aui-workspace-status-description">{status.description}</span> : null}
    </span>
  );
}

export function WorkspaceStatusRetryButton({
  describedBy,
  pending,
  onRetry,
}: {
  describedBy: string;
  pending: boolean;
  onRetry: () => void;
}) {
  const text = useAssistantUiText();

  return (
    <button className="aui-workspace-status-retry" type="button" aria-describedby={describedBy} disabled={pending} onClick={onRetry}>
      {pending ? text.workspace.statusRetrying : text.workspace.statusRetry}
    </button>
  );
}

function workspaceStatusTitle(level: WorkspaceShellStatus['level'], text: ReturnType<typeof useAssistantUiText>) {
  if (level === 'refreshing') return text.workspace.statusRefreshing;
  if (level === 'degraded') return text.workspace.statusDegraded;
  if (level === 'unavailable') return text.workspace.statusUnavailable;
  return text.workspace.statusLoading;
}
