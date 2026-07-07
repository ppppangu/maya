import type { ReactRenderProps } from '../../renderRuntime/types';
import { WorkspaceGroupedMainSurface } from './WorkspaceMainSurface';
import { useWorkspaceRouteRenderContext } from './WorkspaceRouteRenderContext';

export function AssistantWorkspaceRouteRenderSurface(_props: ReactRenderProps<unknown>) {
  const context = useWorkspaceRouteRenderContext();

  if (!context) {
    return (
      <section className="aui-route-surface" data-composition-route-context-miss="true" role="status" aria-live="polite">
        Route unavailable
      </section>
    );
  }

  return (
    <WorkspaceGroupedMainSurface
      resolvedProjectDirectoryCardsBySection={context.resolvedProjectDirectoryCardsBySection}
      shareConversation={context.shareConversation}
      viewModel={context.viewModel}
    />
  );
}
