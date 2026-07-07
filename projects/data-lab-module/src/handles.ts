import type { RenderHandle } from '@maya/assistant-composition';

export const dataLabRenderHandles = {
  routeHome: handle('route', 'data-lab.route.home'),
  configurationConnection: handle('configuration-surface', 'data-lab.configuration.connection'),
  integrationStatusCard: handle('integration-surface', 'data-lab.integration.status-card'),
  toolQueryCard: handle('tool-renderer', 'data-lab.tool.query-card'),
  fallbackReadOnly: handle('fallback-surface', 'data-lab.fallback.read-only'),
  fallbackNeedsConfiguration: handle('fallback-surface', 'data-lab.fallback.needs-configuration'),
  fallbackUnauthorized: handle('fallback-surface', 'data-lab.fallback.unauthorized'),
  fallbackDisabled: handle('fallback-surface', 'data-lab.fallback.disabled'),
  fallbackError: handle('fallback-surface', 'data-lab.fallback.error'),
} as const satisfies Record<string, RenderHandle>;

function handle(kind: string, id: string): RenderHandle {
  return { renderHandleVersion: '0.1', kind, id };
}
