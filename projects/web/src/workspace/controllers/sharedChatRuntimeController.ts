import { useMemo } from 'react';

import { HttpSharedChatBackendAdapter, type SharedChatDetail, type SharedChatSummary } from '../adapters/sharedChatBackend';
import { toWorkspaceMessage } from '../mappers/messageMapper';

export type { SharedChatDetail, SharedChatSummary };

export function useSharedChatRuntimeController() {
  return useMemo(
    () => ({
      sharedChatAdapter: new HttpSharedChatBackendAdapter(),
      ui: sharedChatRuntimeUi,
    }),
    [],
  );
}

export const sharedChatRuntimeUi = {
  toWorkspaceMessage,
} as const;
