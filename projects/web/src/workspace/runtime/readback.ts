export type WorkspaceReadbackVersion = number;

export function nextWorkspaceReadbackVersion(current: WorkspaceReadbackVersion): WorkspaceReadbackVersion {
  return current + 1;
}

export function isCurrentWorkspaceReadbackVersion(current: WorkspaceReadbackVersion, expected: WorkspaceReadbackVersion) {
  return current === expected;
}
