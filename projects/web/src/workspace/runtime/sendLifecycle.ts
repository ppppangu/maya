import { createWorkspaceRequestId, isCurrentWorkspaceRequest, isWorkspaceAbortError, type WorkspaceRequestId } from './requests';
import {
  claimWorkspaceRuntimeTerminal,
  type WorkspaceRuntimeTerminalClaim,
  type WorkspaceRuntimeTerminalEventType,
} from './terminalPolicy';

export type WorkspaceActiveSendSnapshot = {
  requestId: WorkspaceRequestId;
  assistantMessageId: string;
  assistantTurnMessageId: WorkspaceRequestId;
  signal: AbortSignal;
};

type WorkspaceActiveSendState = WorkspaceActiveSendSnapshot & {
  controller: AbortController;
};

export type WorkspaceSendRun = {
  requestId: WorkspaceRequestId;
  assistantMessageId: string;
  assistantTurnMessageId: WorkspaceRequestId;
  signal: AbortSignal;
  isCurrent: () => boolean;
  isAbortError: (error: unknown) => boolean;
  claimTerminal: (next: WorkspaceRuntimeTerminalEventType) => WorkspaceRuntimeTerminalClaim;
  terminalType: () => WorkspaceRuntimeTerminalEventType | undefined;
  sawTerminal: () => boolean;
  finish: () => boolean;
};

export class WorkspaceSendLifecycle {
  private activeSend: WorkspaceActiveSendState | null = null;
  private latestSendId: WorkspaceRequestId | null = null;

  hasActiveSend() {
    return this.activeSend !== null;
  }

  beginSend(input: { assistantMessageId: string }): WorkspaceSendRun {
    const requestId = createWorkspaceRequestId();
    const assistantTurnMessageId = createWorkspaceRequestId();
    const controller = new AbortController();
    let terminalType: WorkspaceRuntimeTerminalEventType | undefined;

    this.latestSendId = requestId;
    this.activeSend = {
      requestId,
      assistantMessageId: input.assistantMessageId,
      assistantTurnMessageId,
      controller,
      signal: controller.signal,
    };

    return {
      requestId,
      assistantMessageId: input.assistantMessageId,
      assistantTurnMessageId,
      signal: controller.signal,
      isCurrent: () => this.isLatestSend(requestId),
      isAbortError: (error) => isWorkspaceAbortError(error, controller.signal) || !this.isLatestSend(requestId),
      claimTerminal: (next) => {
        const claim = claimWorkspaceRuntimeTerminal(terminalType, next);
        if (claim.accepted) terminalType = claim.type;
        return claim;
      },
      terminalType: () => terminalType,
      sawTerminal: () => terminalType !== undefined,
      finish: () => this.finishActiveSend(requestId),
    };
  }

  isLatestSend(requestId: WorkspaceRequestId) {
    return isCurrentWorkspaceRequest(this.latestSendId, requestId);
  }

  cancelActiveSend(): WorkspaceActiveSendSnapshot | null {
    const activeSend = this.activeSend;
    if (activeSend && !activeSend.signal.aborted) {
      activeSend.controller.abort();
    }

    this.activeSend = null;
    this.latestSendId = null;

    return activeSend ? snapshotActiveSend(activeSend) : null;
  }

  invalidateCompletedSend() {
    if (this.activeSend) return false;
    this.latestSendId = null;
    return true;
  }

  finishActiveSend(requestId: WorkspaceRequestId) {
    if (this.activeSend?.requestId === requestId) {
      this.activeSend = null;
    }

    return this.latestSendId === requestId;
  }
}

export function createWorkspaceSendLifecycle() {
  return new WorkspaceSendLifecycle();
}

function snapshotActiveSend(activeSend: WorkspaceActiveSendState): WorkspaceActiveSendSnapshot {
  return {
    requestId: activeSend.requestId,
    assistantMessageId: activeSend.assistantMessageId,
    assistantTurnMessageId: activeSend.assistantTurnMessageId,
    signal: activeSend.signal,
  };
}
