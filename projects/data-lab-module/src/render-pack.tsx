import type { RenderHandle } from '@maya/assistant-composition';
import type { ReactRenderComponent, ReactRenderPack, ReactRenderProvider, ReactRenderTrustTier } from '@maya/assistant-ui/render-runtime';
import type { DataLabController } from './controller.ts';
import { dataLabRenderHandles } from './handles.ts';
import { dataLabModuleOwner, dataLabPackageId, dataLabPackageVersion } from './metadata.ts';
import {
  DataLabConfigurationSurface,
  DataLabFallbackSurface,
  DataLabHomeRoute,
  DataLabIntegrationCard,
  DataLabToolRenderer,
} from './surfaces.tsx';

export type {
  DataLabController,
  DataLabQueryInput,
  DataLabQueryResult,
} from './controller.ts';

export interface CreateDataLabRenderPackOptions {
  readonly instanceId: string;
  readonly controller: DataLabController;
  readonly trustTier?: ReactRenderTrustTier;
}

export function createDataLabRenderPack(options: CreateDataLabRenderPackOptions): ReactRenderPack<DataLabController> {
  if (options.instanceId !== options.controller.instanceId) {
    throw new TypeError(`Data Lab render pack controller instance '${options.controller.instanceId}' does not match '${options.instanceId}'.`);
  }

  return {
    renderRuntimeSchemaVersion: '0.1',
    owner: dataLabModuleOwner(options.instanceId),
    packageId: dataLabPackageId,
    packageVersion: dataLabPackageVersion,
    controller: options.controller,
    trustTier: options.trustTier ?? 'trusted',
    providers: [
      provider(dataLabRenderHandles.routeHome, DataLabHomeRoute, 'route'),
      provider(dataLabRenderHandles.configurationConnection, DataLabConfigurationSurface, 'visible'),
      provider(dataLabRenderHandles.integrationStatusCard, DataLabIntegrationCard, 'visible'),
      provider(dataLabRenderHandles.toolQueryCard, DataLabToolRenderer, 'visible'),
      provider(dataLabRenderHandles.fallbackReadOnly, DataLabFallbackSurface, 'visible'),
      provider(dataLabRenderHandles.fallbackNeedsConfiguration, DataLabFallbackSurface, 'visible'),
      provider(dataLabRenderHandles.fallbackUnauthorized, DataLabFallbackSurface, 'visible'),
      provider(dataLabRenderHandles.fallbackDisabled, DataLabFallbackSurface, 'visible'),
      provider(dataLabRenderHandles.fallbackError, DataLabFallbackSurface, 'visible'),
    ],
  };
}

function provider(
  handle: RenderHandle,
  component: ReactRenderComponent<DataLabController>,
  preloadHint: ReactRenderProvider<DataLabController>['preloadHint'],
): ReactRenderProvider<DataLabController> {
  return {
    handle,
    load: { kind: 'eager', component },
    preloadHint,
  };
}
