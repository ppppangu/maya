export type WorkspaceRequestId = string;

export function createWorkspaceRequestId(): WorkspaceRequestId {
  const randomUuid = globalThis.crypto && 'randomUUID' in globalThis.crypto ? globalThis.crypto.randomUUID : undefined;
  if (typeof randomUuid === 'function') return randomUuid.call(globalThis.crypto);

  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (character) => {
    const randomValue = Math.floor(Math.random() * 16);
    return (Number(character) ^ (randomValue & (15 >> (Number(character) / 4)))).toString(16);
  });
}

export function isCurrentWorkspaceRequest(currentRequestId: WorkspaceRequestId | null | undefined, requestId: WorkspaceRequestId) {
  return currentRequestId === requestId;
}

export function isWorkspaceAbortError(error: unknown, signal?: AbortSignal) {
  return Boolean(signal?.aborted || (error instanceof Error && error.name === 'AbortError'));
}
