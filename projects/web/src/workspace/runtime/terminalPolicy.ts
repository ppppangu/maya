export type WorkspaceRuntimeTerminalEventType = 'message_stop' | 'error';

export type WorkspaceRuntimeTerminalClaim =
  | { accepted: true; type: WorkspaceRuntimeTerminalEventType }
  | { accepted: false; type: WorkspaceRuntimeTerminalEventType };

export function claimWorkspaceRuntimeTerminal(
  current: WorkspaceRuntimeTerminalEventType | undefined,
  next: WorkspaceRuntimeTerminalEventType,
): WorkspaceRuntimeTerminalClaim {
  return current ? { accepted: false, type: current } : { accepted: true, type: next };
}
