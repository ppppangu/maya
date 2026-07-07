import type {
  CanonicalContributionKey,
  ComposedFallbackSurface,
  ComposedMessageAppender,
  ComposedRenderer,
  ComposedRoute,
  ComposedRuntimeSummary,
  ComposedSurface,
  CompositionJsonObject,
  ContributionKind,
  ContributionOwner,
  RenderHandle,
  RequiredRenderHandle,
  RoutePath,
  WorkspaceComposition,
  WorkspaceDiagnostic,
} from '@maya/assistant-composition';
import type { ComponentType, ReactNode } from 'react';

export type ReactRenderRuntimeSchemaVersion = '0.1';
export type ReactRenderRuntimeMode = 'client' | 'test';
export type ReactRenderTrustTier = 'core' | 'trusted' | 'external';

export interface ReactRenderRuntime {
  readonly schemaVersion: ReactRenderRuntimeSchemaVersion;
  readonly mode: ReactRenderRuntimeMode;
  validateCoverage(composition: WorkspaceComposition): ReactRenderCoverageResult;
  resolve(target: ReactRenderTarget): ReactRenderResolution;
  render(target: ReactRenderTarget): ReactNode;
  preload(request: ReactRenderPreloadRequest): Promise<ReactRenderPreloadResult>;
  diagnostics(): readonly WorkspaceDiagnostic[];
  events(): readonly ReactRenderRuntimeEvent[];
  subscribe(listener: ReactRenderRuntimeListener): () => void;
}

export interface CreateReactRenderRuntimeOptions {
  readonly mode?: ReactRenderRuntimeMode;
  readonly packs: readonly ReactRenderPack<any>[];
  readonly admissionPolicy?: ReactRenderAdmissionPolicy;
  readonly preloadPolicy?: ReactRenderPreloadPolicy;
  readonly fallback?: ComponentType<ReactRenderFallbackProps>;
  readonly onDiagnostic?: (diagnostic: WorkspaceDiagnostic) => void;
  readonly onRenderError?: (event: ReactRenderErrorEvent) => void;
  readonly test?: ReactRenderTestOptions;
}

export type ReactRenderResolution<TController = unknown> =
  | {
      readonly status: 'resolved';
      readonly target: ReactRenderTarget;
      readonly provider: ReactRenderProviderSummary;
      readonly controller: TController;
      readonly component: ReactRenderComponent<TController>;
    }
  | {
      readonly status: 'lazy';
      readonly target: ReactRenderTarget;
      readonly provider: ReactRenderProviderSummary;
      readonly controller: TController;
      readonly load: Promise<ReactRenderComponent<TController>>;
    }
  | {
      readonly status: 'fallback';
      readonly reason: ReactRenderFallbackReason;
      readonly target: ReactRenderTarget;
      readonly diagnostic: WorkspaceDiagnostic;
    };

export type ReactRenderFallbackReason =
  | 'missing-handle'
  | 'duplicate-provider'
  | 'blocked-by-admission-policy'
  | 'unsupported-version'
  | 'load-failed'
  | 'render-failed'
  | 'unknown-target';

export interface ReactRenderAdmissionPolicy {
  admit?: (input: ReactRenderAdmissionInput) => ReactRenderAdmissionDecision;
}

export interface ReactRenderAdmissionInput {
  readonly owner: ContributionOwner;
  readonly renderHandle: RenderHandle;
  readonly provider?: ReactRenderProviderSummary;
  readonly trustTier?: ReactRenderTrustTier;
  readonly phase: 'validate' | 'preload' | 'render';
}

export type ReactRenderAdmissionDecision =
  | { readonly status: 'allow' }
  | { readonly status: 'block'; readonly reason: string; readonly diagnostic?: WorkspaceDiagnostic };

export type ReactRenderRuntimeListener = (event: ReactRenderRuntimeEvent) => void;

export interface ReactRenderFallbackProps {
  readonly reason: ReactRenderFallbackReason;
  readonly target: ReactRenderTarget;
  readonly diagnostic: WorkspaceDiagnostic;
  readonly retry?: () => void;
}

export interface ReactRenderErrorEvent {
  readonly target: ReactRenderEventTargetSummary;
  readonly owner: ContributionOwner;
  readonly renderHandle: ReactRenderEventHandleSummary;
  readonly error: ReactRenderErrorSummary;
  readonly componentStack?: ReactRenderComponentStackSummary;
}

export interface ReactRenderErrorSummary {
  readonly redacted: true;
  readonly thrown: true;
}

export interface ReactRenderComponentStackSummary {
  readonly redacted: true;
  readonly present: true;
}

export interface ReactRenderEventHandleSummary {
  readonly renderHandleVersion: string;
  readonly kind: string;
  readonly id: string;
  readonly data?: {
    readonly redacted: true;
    readonly keyCount: number;
  };
}

export interface ReactRenderEventTargetSummary {
  readonly owner: ContributionOwner;
  readonly contributionKey: CanonicalContributionKey;
  readonly contributionKind: ContributionKind;
  readonly localId: string;
  readonly renderHandle: ReactRenderEventHandleSummary;
  readonly context?: ReactRenderContext;
}

export interface ReactRenderCoverageEventSummary {
  readonly ok: boolean;
  readonly checkedCount: number;
  readonly providedCount: number;
  readonly missingCount: number;
  readonly duplicateCount: number;
  readonly blockedCount: number;
  readonly unsupportedCount: number;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface ReactRenderProviderSummary {
  readonly owner: ContributionOwner;
  readonly packageId: string;
  readonly packageVersion?: string;
  readonly handle: RenderHandle;
  readonly loadKind: 'eager' | 'lazy';
  readonly moduleId?: string;
  readonly trustTier?: ReactRenderTrustTier;
}

export interface ReactRenderDuplicateProvider {
  readonly owner: ContributionOwner;
  readonly handle: RenderHandle;
  readonly providers: readonly ReactRenderProviderSummary[];
}

export interface ReactRenderBlockedHandle {
  readonly owner: ContributionOwner;
  readonly handle: RenderHandle;
  readonly reason: string;
  readonly provider?: ReactRenderProviderSummary;
}

export interface ReactRenderUnsupportedProvider {
  readonly owner: ContributionOwner;
  readonly handle: RenderHandle;
  readonly reason: 'runtime-schema-version' | 'render-handle-version' | 'provider-shape';
  readonly provider?: ReactRenderProviderSummary;
}

export interface ReactRenderPreloadProps<TController = unknown> {
  readonly target: ReactRenderTarget;
  readonly controller: TController;
  readonly trigger: Exclude<ReactPreloadMode, 'never'>;
}

export interface ReactRenderPreloadPolicy {
  readonly defaultByKind?: Partial<Record<ContributionKind, ReactPreloadMode>>;
  readonly overrides?: readonly ReactRenderPreloadOverride[];
}

export interface ReactRenderPreloadOverride {
  readonly target:
    | CanonicalContributionKey
    | {
        readonly owner: ContributionOwner;
        readonly handle: RenderHandle;
      };
  readonly mode: ReactPreloadMode;
}

export interface ReactRenderContext {
  readonly reason?: 'route' | 'visible' | 'intent' | 'manual';
  readonly routePath?: RoutePath;
}

export type ReactRenderableContribution =
  | ComposedRoute
  | ComposedSurface
  | ComposedRenderer
  | ComposedMessageAppender
  | ComposedFallbackSurface;

export interface ReactRenderTarget {
  readonly contribution: ReactRenderableContribution;
  readonly context?: ReactRenderContext;
}

export interface ReactRenderProps<TController = unknown> {
  readonly contribution: ReactRenderableContribution;
  readonly owner: ContributionOwner;
  readonly contributionKey: CanonicalContributionKey;
  readonly contributionKind: ContributionKind;
  readonly renderHandle: RenderHandle;
  readonly runtime?: ComposedRuntimeSummary;
  readonly metadata?: CompositionJsonObject;
  readonly controller: TController;
  readonly context?: ReactRenderContext;
}

export interface ReactRenderCoverageResult {
  readonly ok: boolean;
  readonly checked: readonly RequiredRenderHandle[];
  readonly provided: readonly ReactRenderProviderSummary[];
  readonly missing: readonly RequiredRenderHandle[];
  readonly duplicates: readonly ReactRenderDuplicateProvider[];
  readonly blocked: readonly ReactRenderBlockedHandle[];
  readonly unsupported: readonly ReactRenderUnsupportedProvider[];
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface ReactRenderPack<TController = unknown> {
  readonly renderRuntimeSchemaVersion: ReactRenderRuntimeSchemaVersion;
  readonly owner: ContributionOwner;
  readonly packageId: string;
  readonly packageVersion?: string;
  readonly controller: TController;
  readonly trustTier?: ReactRenderTrustTier;
  readonly providers: readonly ReactRenderProvider<TController>[];
}

export interface ReactRenderProvider<TController = unknown> {
  readonly handle: RenderHandle;
  readonly load:
    | { readonly kind: 'eager'; readonly component: ReactRenderComponent<TController> }
    | { readonly kind: 'lazy'; readonly load: () => Promise<ReactRenderModule<TController>>; readonly moduleId: string };
  readonly preloadHint?: ReactPreloadMode;
  readonly preload?: (props: ReactRenderPreloadProps<TController>) => Promise<void> | void;
}

export type ReactRenderModule<TController = unknown> =
  | ReactRenderComponent<TController>
  | { readonly default: ReactRenderComponent<TController> };

export type ReactRenderComponent<TController = unknown> = (props: ReactRenderProps<TController>) => ReactNode;

export type ReactPreloadMode = 'eager' | 'route' | 'visible' | 'intent' | 'manual' | 'never';

export interface ReactRenderPreloadRequest {
  readonly trigger: Exclude<ReactPreloadMode, 'never'>;
  readonly target: ReactRenderTarget;
}

export interface ReactRenderPreloadResult {
  readonly status: 'loaded' | 'already-loaded' | 'skipped' | 'blocked' | 'missing' | 'failed';
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface ReactRenderTestOptions {
  readonly throwOnRenderFailure?: boolean;
  readonly throwOnDiagnostic?: boolean;
}

export type ReactRenderRuntimeEvent =
  | { readonly type: 'coverage:validated'; readonly result: ReactRenderCoverageEventSummary }
  | { readonly type: 'preload:scheduled'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:started'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:resolved'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:failed'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:skipped'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:blocked'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'preload:missing'; readonly trigger: Exclude<ReactPreloadMode, 'never'>; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'resolve:missing'; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'resolve:blocked'; readonly target: ReactRenderEventTargetSummary }
  | { readonly type: 'render:failed'; readonly target: ReactRenderEventTargetSummary };
