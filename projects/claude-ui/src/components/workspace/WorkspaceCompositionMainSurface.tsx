import { Suspense } from 'react';
import type { ComposedRoute } from '@maya/assistant-composition';
import type { AssistantWorkspaceCompositionInput } from '../../types/workspace/controllers';
import { WorkspaceSurfaceFallback } from './workspaceLazySurfaces';

export function WorkspaceCompositionMainSurface({
  compositionInput,
  route,
}: {
  compositionInput: AssistantWorkspaceCompositionInput;
  route?: ComposedRoute;
}) {
  if (!route) {
    return (
      <section className="aui-route-surface" data-composition-route-miss="true" role="status" aria-live="polite">
        Route unavailable
      </section>
    );
  }

  return (
    <Suspense fallback={<WorkspaceSurfaceFallback />}>
      {compositionInput.renderRuntime.render({
        contribution: route,
        context: { reason: 'route', routePath: route.effectivePath },
      })}
    </Suspense>
  );
}
