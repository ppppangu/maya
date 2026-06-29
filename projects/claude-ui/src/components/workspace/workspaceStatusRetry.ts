import { useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceShellStatus } from '../../types/workspace/controllers';
import { reportAsyncActionError } from '../primitives/interaction';

export function useWorkspaceStatusRetry(status: WorkspaceShellStatus, onRetry?: (status: WorkspaceShellStatus) => MaybePromise<void>) {
  const [pending, setPending] = useState(false);
  const retry = () => {
    if (!onRetry || pending) return;
    setPending(true);
    void runWorkspaceStatusRetry(status, onRetry, () => setPending(false));
  };
  return { pending, retry };
}

export function runWorkspaceStatusRetry(status: WorkspaceShellStatus, onRetry: (status: WorkspaceShellStatus) => MaybePromise<void>, onSettled: () => void) {
  return Promise.resolve().then(() => onRetry(status)).catch(reportAsyncActionError).finally(onSettled);
}
