import type { RendererClaim, RoutePath, WorkspaceContributions } from '@maya/assistant-composition';
import { dataLabRenderHandles } from './handles.ts';

export const dataLabDefaultRouteBasePath = '/data-lab';
export const dataLabDefaultToolClaim = 'tool:data_lab.query';

export interface DataLabContributionOptions {
  readonly instanceId: string;
  readonly label?: string;
  readonly routeBasePath?: RoutePath;
  readonly toolClaim?: RendererClaim;
}

export function createDataLabContributions(options: DataLabContributionOptions): WorkspaceContributions {
  const label = options.label ?? 'Data Lab';
  const routeBasePath = options.routeBasePath ?? dataLabDefaultRouteBasePath;
  const toolClaim = options.toolClaim ?? dataLabDefaultToolClaim;

  return {
    routes: [
      {
        id: 'home',
        path: routeBasePath,
        label,
        metadata: {
          moduleKind: 'data-lab',
          sample: true,
        },
        renderHandle: dataLabRenderHandles.routeHome,
      },
    ],
    sidebarItems: [
      {
        id: 'home',
        label,
        section: 'product',
        routeKey: `${options.instanceId}:routes/home`,
      },
    ],
    configurationSurfaces: [
      {
        id: 'connection',
        label: `${label} connection`,
        purpose: 'data-lab.configuration.connection',
        metadata: {
          configurationScope: 'connection',
        },
        renderHandle: dataLabRenderHandles.configurationConnection,
      },
    ],
    integrationSurfaces: [
      {
        id: 'status-card',
        label: `${label} status`,
        purpose: 'data-lab.integration.status-card',
        metadata: {
          customizeCard: true,
        },
        renderHandle: dataLabRenderHandles.integrationStatusCard,
      },
    ],
    toolRenderers: [
      {
        id: 'query-card',
        label: `${label} query`,
        claim: toolClaim,
        metadata: {
          toolFamily: 'data-lab',
        },
        renderHandle: dataLabRenderHandles.toolQueryCard,
      },
    ],
    fallbackSurfaces: [
      {
        id: 'read-only',
        label: `${label} read-only`,
        status: 'readOnly',
        renderHandle: dataLabRenderHandles.fallbackReadOnly,
      },
      {
        id: 'needs-configuration',
        label: `${label} configuration required`,
        status: 'needsConfiguration',
        renderHandle: dataLabRenderHandles.fallbackNeedsConfiguration,
      },
      {
        id: 'unauthorized',
        label: `${label} unauthorized`,
        status: 'unauthorized',
        renderHandle: dataLabRenderHandles.fallbackUnauthorized,
      },
      {
        id: 'disabled',
        label: `${label} disabled`,
        status: 'disabled',
        renderHandle: dataLabRenderHandles.fallbackDisabled,
      },
      {
        id: 'error',
        label: `${label} error`,
        status: 'error',
        renderHandle: dataLabRenderHandles.fallbackError,
      },
    ],
  };
}
