import { createContext, createElement, useContext, type ReactNode } from 'react';
import type { WorkspaceProjectDirectoryCardsBySection } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';

export interface WorkspaceRouteRenderContextValue {
  readonly resolvedProjectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  readonly shareConversation: AssistantWorkspaceViewModel['onConversationShare'];
  readonly viewModel: AssistantWorkspaceViewModel;
}

const workspaceRouteRenderContext = createContext<WorkspaceRouteRenderContextValue | null>(null);

export function WorkspaceRouteRenderContextProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: WorkspaceRouteRenderContextValue;
}) {
  return createElement(workspaceRouteRenderContext.Provider, { value }, children);
}

export function useWorkspaceRouteRenderContext(): WorkspaceRouteRenderContextValue | null {
  return useContext(workspaceRouteRenderContext);
}
