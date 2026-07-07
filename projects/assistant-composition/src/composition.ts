import type {
  BuiltinContributionSet,
  CanonicalContributionKey,
  ContributionKind,
  ContributionOwner,
  RendererClaim,
  RoutePath,
} from './contributions.ts';
import type { WorkspaceDiagnostic } from './diagnostics.ts';
import type { CompositionJsonObject } from './json.ts';
import type { CompositionPolicy, CompositionPolicyEffect } from './policy.ts';
import type { RenderHandle } from './render-handle.ts';
import type { ModuleRuntimeStatus, ResolvedModuleInstance, RuntimeAction } from './runtime.ts';
import type {
  CompositionSchemaVersion,
  ModuleApiVersion,
  PolicySchemaVersion,
  RenderHandleVersion,
} from './versions.ts';

export interface ComposeWorkspaceInput {
  readonly compositionSchemaVersion?: CompositionSchemaVersion;
  readonly builtins: readonly BuiltinContributionSet[];
  readonly modules: readonly ResolvedModuleInstance[];
  readonly policy?: CompositionPolicy;
  readonly supportedVersions?: SupportedCompositionVersions;
}

export interface SupportedCompositionVersions {
  readonly compositionSchemaVersions: readonly CompositionSchemaVersion[];
  readonly moduleApiVersions: readonly ModuleApiVersion[];
  readonly renderHandleVersions: readonly RenderHandleVersion[];
  readonly policySchemaVersions: readonly PolicySchemaVersion[];
}

export type ComposeWorkspaceResult =
  | {
      readonly ok: true;
      readonly composition: WorkspaceComposition;
      readonly diagnostics: readonly WorkspaceDiagnostic[];
      readonly policyEffects: readonly CompositionPolicyEffect[];
    }
  | {
      readonly ok: false;
      readonly composition: null;
      readonly diagnostics: readonly WorkspaceDiagnostic[];
      readonly policyEffects: readonly CompositionPolicyEffect[];
    };

export interface WorkspaceComposition {
  readonly compositionSchemaVersion: CompositionSchemaVersion;
  readonly policySchemaVersion: PolicySchemaVersion;
  readonly owners: readonly ContributionOwner[];
  readonly modules: readonly WorkspaceCompositionModule[];
  readonly routes: readonly ComposedRoute[];
  readonly sidebarItems: readonly ComposedSidebarItem[];
  readonly configurationSurfaces: readonly ComposedSurface[];
  readonly integrationSurfaces: readonly ComposedSurface[];
  readonly messageRenderers: readonly ComposedRenderer[];
  readonly messageAppenders: readonly ComposedMessageAppender[];
  readonly toolRenderers: readonly ComposedRenderer[];
  readonly activityRenderers: readonly ComposedRenderer[];
  readonly fallbackSurfaces: readonly ComposedFallbackSurface[];
  readonly rendererClaims: readonly ComposedRendererClaimBinding[];
  readonly requiredRenderHandles: readonly RequiredRenderHandle[];
  readonly appliedPolicy: readonly CompositionPolicyEffect[];
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface WorkspaceCompositionModule {
  readonly owner: ContributionOwner & { readonly ownerKind: 'module' };
  readonly instanceId: string;
  readonly packageId: string;
  readonly packageVersion?: string;
  readonly moduleApiVersion: ModuleApiVersion;
  readonly runtime: ComposedRuntimeSummary;
}

export interface ComposedRuntimeSummary {
  readonly status: ModuleRuntimeStatus;
  readonly grants: readonly string[];
  readonly missing: readonly string[];
  readonly actions: readonly RuntimeAction[];
  readonly message?: string;
  readonly data?: CompositionJsonObject;
  readonly readOnly: boolean;
}

export interface BaseComposedContribution {
  readonly key: CanonicalContributionKey;
  readonly kind: ContributionKind;
  readonly owner: ContributionOwner;
  readonly localId: string;
  readonly label?: string;
  readonly metadata?: CompositionJsonObject;
  readonly runtime?: ComposedRuntimeSummary;
  readonly policyIds: readonly string[];
}

export interface ComposedRoute extends BaseComposedContribution {
  readonly kind: 'routes';
  readonly declaredPath: RoutePath;
  readonly effectivePath: RoutePath;
  readonly renderHandle: RenderHandle;
}

export interface ComposedSidebarItem extends BaseComposedContribution {
  readonly kind: 'sidebar-items';
  readonly label: string;
  readonly section?: string;
  readonly routeKey?: CanonicalContributionKey;
}

export interface ComposedSurface extends BaseComposedContribution {
  readonly kind: 'configuration-surfaces' | 'integration-surfaces';
  readonly purpose: string;
  readonly renderHandle: RenderHandle;
}

export interface ComposedRenderer extends BaseComposedContribution {
  readonly kind: 'message-renderers' | 'tool-renderers' | 'activity-renderers';
  readonly claim: RendererClaim;
  readonly renderHandle: RenderHandle;
}

export interface ComposedMessageAppender extends BaseComposedContribution {
  readonly kind: 'message-appenders';
  readonly targetMessageType: string;
  readonly position: 'before' | 'after';
  readonly renderHandle: RenderHandle;
}

export interface ComposedFallbackSurface extends BaseComposedContribution {
  readonly kind: 'fallback-surfaces';
  readonly status: Exclude<ModuleRuntimeStatus, 'ready'> | 'anyNonReady';
  readonly matchedStatus: Exclude<ModuleRuntimeStatus, 'ready'>;
  readonly renderHandle: RenderHandle;
}

export interface ComposedRendererClaimBinding {
  readonly claim: RendererClaim;
  readonly rendererKind: 'message' | 'tool' | 'activity';
  readonly rendererKey: CanonicalContributionKey;
  readonly owner: ContributionOwner;
  readonly renderHandle: RenderHandle;
  readonly policyId?: string;
}

export interface RequiredRenderHandle {
  readonly owner: ContributionOwner;
  readonly handle: RenderHandle;
  readonly usedBy: readonly CanonicalContributionKey[];
}
