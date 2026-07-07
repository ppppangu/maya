import type { CompositionJsonObject } from './json.ts';
import type { RenderHandle } from './render-handle.ts';
import type { ModuleRuntimeStatus } from './runtime.ts';

export type CanonicalContributionKey = string;
export type RoutePath = string;
export type RendererClaim = string;

export interface ContributionOwner {
  readonly ownerKind: 'module' | 'builtin';
  readonly ownerId: string;
  readonly packageId?: string;
  readonly packageVersion?: string;
}

export interface BuiltinContributionSet {
  readonly owner: ContributionOwner & { readonly ownerKind: 'builtin' };
  readonly contributions: WorkspaceContributions;
}

export interface WorkspaceContributions {
  readonly routes?: readonly RouteContribution[];
  readonly sidebarItems?: readonly SidebarItemContribution[];
  readonly configurationSurfaces?: readonly SurfaceContribution[];
  readonly integrationSurfaces?: readonly SurfaceContribution[];
  readonly messageRenderers?: readonly RendererContribution[];
  readonly messageAppenders?: readonly MessageAppenderContribution[];
  readonly toolRenderers?: readonly RendererContribution[];
  readonly activityRenderers?: readonly RendererContribution[];
  readonly fallbackSurfaces?: readonly FallbackSurfaceContribution[];
}

export type ContributionKind =
  | 'routes'
  | 'sidebar-items'
  | 'configuration-surfaces'
  | 'integration-surfaces'
  | 'message-renderers'
  | 'message-appenders'
  | 'tool-renderers'
  | 'activity-renderers'
  | 'fallback-surfaces';

export interface BaseContribution {
  readonly id: string;
  readonly label?: string;
  readonly activeWhen?: readonly ModuleRuntimeStatus[];
  readonly metadata?: CompositionJsonObject;
}

export interface RouteContribution extends BaseContribution {
  readonly path: RoutePath;
  readonly renderHandle: RenderHandle;
}

export interface SidebarItemContribution extends BaseContribution {
  readonly label: string;
  readonly section?: string;
  readonly routeKey?: CanonicalContributionKey;
}

export interface SurfaceContribution extends BaseContribution {
  readonly purpose: string;
  readonly renderHandle: RenderHandle;
}

export interface RendererContribution extends BaseContribution {
  readonly claim: RendererClaim;
  readonly renderHandle: RenderHandle;
}

export type MessageAppenderPosition = 'before' | 'after';

export interface MessageAppenderContribution extends BaseContribution {
  readonly targetMessageType: string;
  readonly position: MessageAppenderPosition;
  readonly renderHandle: RenderHandle;
}

export type FallbackSurfaceContribution = Omit<BaseContribution, 'activeWhen'> & {
  readonly status: Exclude<ModuleRuntimeStatus, 'ready'> | 'anyNonReady';
  readonly renderHandle: RenderHandle;
};
