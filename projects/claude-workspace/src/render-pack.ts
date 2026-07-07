import type { RenderHandle } from '@maya/assistant-composition';
import { claudeWorkspaceBuiltinOwner, claudeWorkspaceBuiltins } from './builtins.ts';

export interface ClaudeBuiltinRouteRenderPackController {
  readonly surface: 'assistant-workspace-route-outlet';
}

export type ClaudeRouteRenderPreloadMode = 'eager' | 'route' | 'visible' | 'intent' | 'manual' | 'never';
export type ClaudeRouteRenderTrustTier = 'core' | 'trusted' | 'external';

export interface ClaudeBuiltinRouteRenderProvider<TComponent> {
  readonly handle: RenderHandle;
  readonly load: {
    readonly kind: 'eager';
    readonly component: TComponent;
  };
  readonly preloadHint?: ClaudeRouteRenderPreloadMode;
}

export interface ClaudeBuiltinRouteRenderPack<TComponent, TController = ClaudeBuiltinRouteRenderPackController> {
  readonly renderRuntimeSchemaVersion: '0.1';
  readonly owner: typeof claudeWorkspaceBuiltinOwner;
  readonly packageId: '@maya/claude-workspace';
  readonly packageVersion: string;
  readonly controller: TController;
  readonly trustTier?: ClaudeRouteRenderTrustTier;
  readonly providers: readonly ClaudeBuiltinRouteRenderProvider<TComponent>[];
}

export interface CreateClaudeBuiltinRouteRenderPackOptions<TComponent> {
  readonly controller?: ClaudeBuiltinRouteRenderPackController;
  readonly routeSurface: TComponent;
  readonly trustTier?: ClaudeRouteRenderTrustTier;
}

const defaultClaudeBuiltinRouteRenderPackController = {
  surface: 'assistant-workspace-route-outlet',
} as const satisfies ClaudeBuiltinRouteRenderPackController;

export function createClaudeBuiltinRouteRenderPack<TComponent>(
  options: CreateClaudeBuiltinRouteRenderPackOptions<TComponent>,
): ClaudeBuiltinRouteRenderPack<TComponent> {
  return {
    renderRuntimeSchemaVersion: '0.1',
    owner: claudeWorkspaceBuiltinOwner,
    packageId: '@maya/claude-workspace',
    packageVersion: '0.1.0',
    controller: options.controller ?? defaultClaudeBuiltinRouteRenderPackController,
    trustTier: options.trustTier ?? 'core',
    providers: claudeWorkspaceBuiltins.contributions.routes.map((route) =>
      provider(route.renderHandle, options.routeSurface, 'route'),
    ),
  };
}

function provider<TComponent>(
  handle: RenderHandle,
  component: TComponent,
  preloadHint: ClaudeBuiltinRouteRenderProvider<TComponent>['preloadHint'],
): ClaudeBuiltinRouteRenderProvider<TComponent> {
  return {
    handle,
    load: { kind: 'eager', component },
    preloadHint,
  };
}
