import { Component, createElement, lazy } from 'react';
import type { ComponentType, ErrorInfo, ReactNode } from 'react';
import type { ContributionKind, ContributionOwner, RenderHandle, WorkspaceComposition, WorkspaceDiagnostic } from '@maya/assistant-composition';
import {
  diagnosticForAdmissionBlock,
  diagnosticForDuplicate,
  diagnosticForLoadFailed,
  diagnosticForMissing,
  diagnosticForRenderFailed,
  diagnosticForUnsupported,
  diagnosticForUnknownTarget,
  targetForRequiredHandle,
} from './diagnostics';
import { ownerMatches, reactRenderProviderKey, stableRenderHandleIdentity } from './identity';
import type {
  CreateReactRenderRuntimeOptions,
  ReactRenderAdmissionDecision,
  ReactRenderCoverageResult,
  ReactRenderFallbackProps,
  ReactRenderCoverageEventSummary,
  ReactRenderEventTargetSummary,
  ReactRenderFallbackReason,
  ReactRenderModule,
  ReactRenderPack,
  ReactPreloadMode,
  ReactRenderPreloadRequest,
  ReactRenderPreloadResult,
  ReactRenderProvider,
  ReactRenderProviderSummary,
  ReactRenderResolution,
  ReactRenderRuntime,
  ReactRenderRuntimeEvent,
  ReactRenderRuntimeListener,
  ReactRenderTarget,
  ReactRenderComponent,
  ReactRenderProps,
} from './types';

interface ProviderRecord<TController = unknown> {
  readonly pack: ReactRenderPack<TController>;
  readonly provider: ReactRenderProvider<TController>;
  readonly summary: ReactRenderProviderSummary;
  readonly key: string;
  loadPromise?: Promise<ReactRenderComponent<TController>>;
  preloadPromise?: Promise<void>;
}

interface UnsupportedProviderRecord {
  readonly owner: ContributionOwner;
  readonly handle: RenderHandle;
  readonly provider?: ReactRenderProviderSummary;
  readonly reason: 'runtime-schema-version' | 'render-handle-version' | 'provider-shape';
}

const schemaVersion = '0.1';
const reactPreloadModes = new Set<ReactPreloadMode>(['eager', 'route', 'visible', 'intent', 'manual', 'never']);
const reactRenderTrustTiers = new Set(['core', 'trusted', 'external']);

export function createReactRenderRuntime(options: CreateReactRenderRuntimeOptions): ReactRenderRuntime {
  const mode = options.mode ?? 'client';
  const diagnostics: WorkspaceDiagnostic[] = [];
  const events: ReactRenderRuntimeEvent[] = [];
  const listeners = new Set<ReactRenderRuntimeListener>();
  const providerRecords = new Map<string, ProviderRecord[]>();
  const unsupportedProviders = new Map<string, UnsupportedProviderRecord[]>();

  for (const pack of options.packs) {
    const providers = Array.isArray(pack.providers) ? pack.providers : [];
    for (const provider of providers) {
      const handle = providerHandleFor(provider);
      if (!handle) continue;
      const key = reactRenderProviderKey(pack.owner, handle);
      const loadShape = providerLoadShape(provider);
      const safeSummary =
        loadShape.status === 'valid'
          ? providerSummaryFor(pack, provider as ReactRenderProvider<unknown>)
          : undefined;
      if (pack.renderRuntimeSchemaVersion !== schemaVersion) {
        addUnsupported(key, {
          owner: pack.owner,
          handle,
          ...(safeSummary ? { provider: safeSummary } : {}),
          reason: 'runtime-schema-version',
        });
        continue;
      }
      if (handle.renderHandleVersion !== '0.1') {
        addUnsupported(key, {
          owner: pack.owner,
          handle,
          ...(safeSummary ? { provider: safeSummary } : {}),
          reason: 'render-handle-version',
        });
        continue;
      }
      if (pack.trustTier !== undefined && !reactRenderTrustTiers.has(pack.trustTier)) {
        addUnsupported(key, {
          owner: pack.owner,
          handle,
          ...(safeSummary ? { provider: safeSummary } : {}),
          reason: 'provider-shape',
        });
        continue;
      }
      if (loadShape.status !== 'valid' || !providerPreloadShapeIsValid(provider)) {
        addUnsupported(key, {
          owner: pack.owner,
          handle,
          reason: 'provider-shape',
        });
        continue;
      }
      const summary = safeSummary ?? providerSummaryFor(pack, provider);

      const records = providerRecords.get(key) ?? [];
      records.push({ pack, provider, summary, key });
      providerRecords.set(key, records);
    }
  }

  const runtime: ReactRenderRuntime = {
    schemaVersion,
    mode,
    validateCoverage,
    resolve,
    render,
    preload,
    diagnostics: () => [...diagnostics],
    events: () => [...events],
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return runtime;

  function validateCoverage(composition: WorkspaceComposition): ReactRenderCoverageResult {
    const missing = [];
    const duplicates = [];
    const blocked = [];
    const unsupported = [];
    const validationDiagnostics: WorkspaceDiagnostic[] = [];

    for (const required of composition.requiredRenderHandles) {
      const target = targetForRequiredHandle(required);
      const key = reactRenderProviderKey(required.owner, required.handle);
      const records = providerRecords.get(key) ?? [];
      const unsupportedForKey = unsupportedProviders.get(key) ?? [];

      if (unsupportedForKey.length) {
        for (const entry of unsupportedForKey) {
          unsupported.push(entry);
          validationDiagnostics.push(recordDiagnostic(diagnosticForUnsupported(target, entry.provider, entry.reason)));
        }
        continue;
      }
      if (records.length === 0) {
        missing.push(required);
        validationDiagnostics.push(recordDiagnostic(diagnosticForMissing(target)));
        continue;
      }
      if (records.length > 1) {
        const providers = records.map((record) => record.summary);
        duplicates.push({ owner: required.owner, handle: required.handle, providers });
        validationDiagnostics.push(recordDiagnostic(diagnosticForDuplicate(target, providers)));
        continue;
      }

      const [record] = records;
      const admission = admit(record, target, 'validate');
      if (admission.status === 'block') {
        const diagnostic = admission.diagnostic ?? diagnosticForAdmissionBlock(target, record.summary, admission.reason);
        blocked.push({ owner: required.owner, handle: required.handle, reason: admission.reason, provider: record.summary });
        validationDiagnostics.push(recordDiagnostic(diagnostic));
      }
    }

    const result = {
      ok: validationDiagnostics.every((diagnostic) => diagnostic.severity !== 'error'),
      checked: [...composition.requiredRenderHandles],
      provided: providedSummaries(),
      missing,
      duplicates,
      blocked,
      unsupported,
      diagnostics: validationDiagnostics,
    } satisfies ReactRenderCoverageResult;
    emit({ type: 'coverage:validated', result: coverageEventSummary(result) });
    return result;
  }

  function resolve(target: ReactRenderTarget): ReactRenderResolution {
    const lookup = lookupRecord(target, 'render');
    if (lookup.status === 'fallback') return lookup.resolution;
    const { record } = lookup;

    if (record.provider.load.kind === 'eager') {
      return {
        status: 'resolved',
        target,
        provider: record.summary,
        controller: record.pack.controller,
        component: record.provider.load.component,
      };
    }

    return {
      status: 'lazy',
      target,
      provider: record.summary,
      controller: record.pack.controller,
      load: loadLazyProvider(record, target).catch((error) => {
        recordDiagnostic(diagnosticForLoadFailed(target, record.summary, 'lazy-load'));
        throw error;
      }),
    };
  }

  function render(target: ReactRenderTarget) {
    const resolution = resolve(target);
    if (resolution.status === 'fallback') return renderFallback(resolution.reason, target, resolution.diagnostic);

    const props = renderPropsFor(resolution.target, resolution.controller);
    if (resolution.status === 'resolved') {
      return renderProviderElement(
        resolution.component as ComponentType<typeof props>,
        props,
        resolution.provider,
        resolution.target,
      );
    }

    const LazyComponent = lazy(() =>
      resolution.load.then((component) => ({
        default: (lazyProps: typeof props) => component(lazyProps),
      })),
    );
    return renderProviderElement(LazyComponent as ComponentType<typeof props>, props, resolution.provider, resolution.target);
  }

  async function preload(request: ReactRenderPreloadRequest): Promise<ReactRenderPreloadResult> {
    emit({ type: 'preload:scheduled', trigger: request.trigger, target: eventTargetFor(request.target) });
    const lookup = lookupRecord(request.target, 'preload');
    if (lookup.status === 'fallback') {
      const eventType =
        lookup.resolution.reason === 'missing-handle'
          ? 'preload:missing'
          : lookup.resolution.reason === 'blocked-by-admission-policy'
            ? 'preload:blocked'
            : 'preload:skipped';
      emit({ type: eventType, trigger: request.trigger, target: eventTargetFor(request.target) });
      return {
        status:
          lookup.resolution.reason === 'missing-handle'
            ? 'missing'
            : lookup.resolution.reason === 'blocked-by-admission-policy'
              ? 'blocked'
              : 'skipped',
        diagnostics: [lookup.resolution.diagnostic],
      };
    }

    const { record } = lookup;
    const preloadMode = effectivePreloadMode(request.target, record);
    if (!shouldRunPreload(request.trigger, preloadMode)) {
      emit({ type: 'preload:skipped', trigger: request.trigger, target: eventTargetFor(request.target) });
      return { status: 'skipped', diagnostics: [] };
    }

    const wasLoaded = Boolean(record.loadPromise) || record.provider.load.kind === 'eager';
    const wasPreloaded = Boolean(record.preloadPromise);
    if (wasLoaded && wasPreloaded) {
      emit({ type: 'preload:resolved', trigger: request.trigger, target: eventTargetFor(request.target) });
      return { status: 'already-loaded', diagnostics: [] };
    }

    emit({ type: 'preload:started', trigger: request.trigger, target: eventTargetFor(request.target) });
    try {
      await runProviderPreload(record, request);
    } catch {
      const diagnostic = recordDiagnostic(diagnosticForLoadFailed(request.target, record.summary, 'provider-preload'));
      emit({ type: 'preload:failed', trigger: request.trigger, target: eventTargetFor(request.target) });
      return { status: 'failed', diagnostics: [diagnostic] };
    }

    try {
      if (record.provider.load.kind === 'lazy') await loadLazyProvider(record, request.target);
      emit({ type: 'preload:resolved', trigger: request.trigger, target: eventTargetFor(request.target) });
      return { status: wasLoaded ? 'already-loaded' : 'loaded', diagnostics: [] };
    } catch {
      const diagnostic = recordDiagnostic(diagnosticForLoadFailed(request.target, record.summary, 'lazy-load'));
      emit({ type: 'preload:failed', trigger: request.trigger, target: eventTargetFor(request.target) });
      return { status: 'failed', diagnostics: [diagnostic] };
    }
  }

  function lookupRecord(
    target: ReactRenderTarget,
    phase: 'validate' | 'preload' | 'render',
  ): { status: 'record'; record: ProviderRecord } | { status: 'fallback'; resolution: Extract<ReactRenderResolution, { status: 'fallback' }> } {
    if (!isValidRenderTarget(target)) {
      const diagnostic = recordDiagnostic(diagnosticForUnknownTarget(target));
      return fallbackResolution('unknown-target', target, diagnostic);
    }

    const key = reactRenderProviderKey(target.contribution.owner, target.contribution.renderHandle);
    const unsupportedForKey = unsupportedProviders.get(key) ?? [];
    if (unsupportedForKey.length) {
      const diagnostic = recordDiagnostic(
        diagnosticForUnsupported(target, unsupportedForKey[0].provider, unsupportedForKey[0].reason),
      );
      return fallbackResolution('unsupported-version', target, diagnostic);
    }

    const records = providerRecords.get(key) ?? [];
    if (records.length === 0) {
      const diagnostic = recordDiagnostic(diagnosticForMissing(target));
      if (phase === 'render') emit({ type: 'resolve:missing', target: eventTargetFor(target) });
      return fallbackResolution('missing-handle', target, diagnostic);
    }
    if (records.length > 1) {
      const diagnostic = recordDiagnostic(diagnosticForDuplicate(target, records.map((record) => record.summary)));
      return fallbackResolution('duplicate-provider', target, diagnostic);
    }

    const [record] = records;
    if (!ownerMatches(record.pack.owner, target.contribution.owner)) {
      const diagnostic = recordDiagnostic(diagnosticForUnsupported(target, record.summary, 'provider-shape'));
      return fallbackResolution('unsupported-version', target, diagnostic);
    }

    const admission = admit(record, target, phase);
    if (admission.status === 'block') {
      const diagnostic = recordDiagnostic(
        admission.diagnostic ?? diagnosticForAdmissionBlock(target, record.summary, admission.reason),
      );
      if (phase === 'render') emit({ type: 'resolve:blocked', target: eventTargetFor(target) });
      return fallbackResolution('blocked-by-admission-policy', target, diagnostic);
    }

    return { status: 'record', record };
  }

  function fallbackResolution(
    reason: ReactRenderFallbackReason,
    target: ReactRenderTarget,
    diagnostic: WorkspaceDiagnostic,
  ): { status: 'fallback'; resolution: Extract<ReactRenderResolution, { status: 'fallback' }> } {
    return {
      status: 'fallback',
      resolution: {
        status: 'fallback',
        reason,
        target,
        diagnostic,
      },
    };
  }

  function admit(record: ProviderRecord, target: ReactRenderTarget, phase: 'validate' | 'preload' | 'render'): ReactRenderAdmissionDecision {
    const trustTier = record.summary.trustTier ?? 'trusted';
    if (trustTier !== 'core' && trustTier !== 'trusted') {
      return { status: 'block', reason: 'external-trust-tier-not-renderable-in-v0' };
    }
    return options.admissionPolicy?.admit?.({
      owner: target.contribution.owner,
      renderHandle: target.contribution.renderHandle,
      provider: record.summary,
      trustTier: record.summary.trustTier,
      phase,
    }) ?? { status: 'allow' };
  }

  function renderFallback(reason: ReactRenderFallbackReason, target: ReactRenderTarget, diagnostic: WorkspaceDiagnostic) {
    if (!options.fallback) return null;
    const props: ReactRenderFallbackProps = { reason, target, diagnostic };
    return createElement(options.fallback, props);
  }

  function renderProviderElement<TController>(
    component: ComponentType<ReactRenderProps<TController>>,
    props: ReactRenderProps<TController>,
    provider: ReactRenderProviderSummary,
    target: ReactRenderTarget,
  ) {
    return createElement(
      ReactRenderErrorBoundary,
      {
        fallback: options.fallback,
        onError: (error, componentStack) => {
          const diagnostic = recordDiagnostic(diagnosticForRenderFailed(target, provider));
          const eventTarget = eventTargetFor(target);
          emit({ type: 'render:failed', target: eventTarget });
          options.onRenderError?.({
            target: eventTarget,
            owner: props.owner,
            renderHandle: eventTarget.renderHandle,
            error: { redacted: true, thrown: true },
            ...(componentStack ? { componentStack: { redacted: true, present: true } } : {}),
          });
          if (mode === 'test' && options.test?.throwOnRenderFailure) throw error;
          return diagnostic;
        },
        target,
      },
      createElement(component, props),
    );
  }

  function recordDiagnostic(diagnostic: WorkspaceDiagnostic): WorkspaceDiagnostic {
    diagnostics.push(diagnostic);
    options.onDiagnostic?.(diagnostic);
    if (mode === 'test' && options.test?.throwOnDiagnostic) {
      throw new Error(`${diagnostic.code}: ${diagnostic.message}`);
    }
    return diagnostic;
  }

  function emit(event: ReactRenderRuntimeEvent): void {
    if (mode === 'test') {
      events.push(event);
    }
    for (const listener of listeners) listener(event);
  }

  function addUnsupported(key: string, record: UnsupportedProviderRecord): void {
    const records = unsupportedProviders.get(key) ?? [];
    records.push(record);
    unsupportedProviders.set(key, records);
  }

  function providedSummaries(): readonly ReactRenderProviderSummary[] {
    return [...providerRecords.values()]
      .flatMap((records) => records.map((record) => record.summary))
      .sort((left, right) => providerSortKey(left).localeCompare(providerSortKey(right)));
  }

  function effectivePreloadMode(target: ReactRenderTarget, record: ProviderRecord): ReactPreloadMode {
    return matchingPreloadOverride(target)
      ?? record.provider.preloadHint
      ?? options.preloadPolicy?.defaultByKind?.[target.contribution.kind]
      ?? defaultPreloadModeFor(target.contribution.kind);
  }

  function matchingPreloadOverride(target: ReactRenderTarget): ReactPreloadMode | undefined {
    for (const override of options.preloadPolicy?.overrides ?? []) {
      if (typeof override.target === 'string') {
        if (override.target === target.contribution.key) return override.mode;
        continue;
      }
      if (
        ownerMatches(override.target.owner, target.contribution.owner) &&
        stableRenderHandleIdentity(override.target.handle) === stableRenderHandleIdentity(target.contribution.renderHandle)
      ) {
        return override.mode;
      }
    }
    return undefined;
  }

  function shouldRunPreload(trigger: Exclude<ReactPreloadMode, 'never'>, mode: ReactPreloadMode): boolean {
    return trigger === 'manual' || mode === trigger;
  }

  function runProviderPreload<TController>(
    record: ProviderRecord<TController>,
    request: ReactRenderPreloadRequest,
  ): Promise<void> {
    if (!record.preloadPromise) {
      record.preloadPromise = Promise.resolve(
        record.provider.preload?.({
          target: request.target,
          controller: record.pack.controller,
          trigger: request.trigger,
        }),
      ).catch((error) => {
        record.preloadPromise = undefined;
        throw error;
      });
    }
    return record.preloadPromise;
  }
}

function defaultPreloadModeFor(contributionKind: ContributionKind): ReactPreloadMode {
  if (contributionKind === 'routes') return 'route';
  return 'visible';
}

function coverageEventSummary(result: ReactRenderCoverageResult): ReactRenderCoverageEventSummary {
  return {
    ok: result.ok,
    checkedCount: result.checked.length,
    providedCount: result.provided.length,
    missingCount: result.missing.length,
    duplicateCount: result.duplicates.length,
    blockedCount: result.blocked.length,
    unsupportedCount: result.unsupported.length,
    diagnostics: result.diagnostics,
  };
}

function eventTargetFor(target: ReactRenderTarget): ReactRenderEventTargetSummary {
  const contribution = target?.contribution;
  const owner =
    contribution?.owner && (contribution.owner.ownerKind === 'module' || contribution.owner.ownerKind === 'builtin')
      ? contribution.owner
      : ({ ownerKind: 'builtin', ownerId: 'unknown' } satisfies ContributionOwner);
  const renderHandle: Record<string, unknown> = isRecord(contribution?.renderHandle) ? contribution.renderHandle : {};

  return {
    owner,
    contributionKey: typeof contribution?.key === 'string' ? contribution.key : 'unknown:unknown/unknown',
    contributionKind: typeof contribution?.kind === 'string' ? (contribution.kind as ContributionKind) : 'fallback-surfaces',
    localId: typeof contribution?.localId === 'string' ? contribution.localId : 'unknown',
    renderHandle: {
      renderHandleVersion:
        typeof renderHandle.renderHandleVersion === 'string'
          ? (renderHandle.renderHandleVersion as RenderHandle['renderHandleVersion'])
          : 'unknown',
      kind: typeof renderHandle.kind === 'string' ? renderHandle.kind : 'unknown',
      id: typeof renderHandle.id === 'string' ? renderHandle.id : 'unknown',
      ...(isRecord(renderHandle.data)
        ? { data: { redacted: true as const, keyCount: Object.keys(renderHandle.data).length } }
        : {}),
    },
    ...(target.context ? { context: target.context } : {}),
  };
}

function isValidRenderTarget(target: ReactRenderTarget): target is ReactRenderTarget {
  const contribution = target?.contribution;
  const owner = contribution?.owner;
  return Boolean(
    contribution?.renderHandle &&
      owner &&
      (owner.ownerKind === 'module' || owner.ownerKind === 'builtin') &&
      typeof owner.ownerId === 'string' &&
      owner.ownerId.length > 0,
  );
}

function providerHandleFor(provider: unknown): RenderHandle | undefined {
  if (!isRecord(provider) || !isRecord(provider.handle)) return undefined;
  const handle = provider.handle;
  if (
    typeof handle.renderHandleVersion !== 'string' ||
    typeof handle.kind !== 'string' ||
    typeof handle.id !== 'string' ||
    handle.id.length === 0
  ) {
    return undefined;
  }
  return handle as unknown as RenderHandle;
}

function providerLoadShape(provider: unknown): { readonly status: 'valid' } | { readonly status: 'invalid' } {
  if (!isRecord(provider) || !isRecord(provider.load)) return { status: 'invalid' };
  if (provider.load.kind === 'eager') {
    return typeof provider.load.component === 'function' ? { status: 'valid' } : { status: 'invalid' };
  }
  if (provider.load.kind === 'lazy') {
    return typeof provider.load.load === 'function' &&
      typeof provider.load.moduleId === 'string' &&
      provider.load.moduleId.length > 0
      ? { status: 'valid' }
      : { status: 'invalid' };
  }
  return { status: 'invalid' };
}

function providerPreloadShapeIsValid(provider: unknown): boolean {
  if (!isRecord(provider)) return false;
  return (
    (provider.preload === undefined || typeof provider.preload === 'function') &&
    (provider.preloadHint === undefined || reactPreloadModes.has(provider.preloadHint as ReactPreloadMode))
  );
}

function providerSummaryFor<TController>(
  pack: ReactRenderPack<TController>,
  provider: ReactRenderProvider<TController>,
): ReactRenderProviderSummary {
  return {
    owner: pack.owner,
    packageId: pack.packageId,
    ...(pack.packageVersion ? { packageVersion: pack.packageVersion } : {}),
    handle: provider.handle,
    loadKind: provider.load.kind,
    ...(provider.load.kind === 'lazy' ? { moduleId: provider.load.moduleId } : {}),
    ...(pack.trustTier ? { trustTier: pack.trustTier } : {}),
  };
}

function loadLazyProvider<TController>(
  record: ProviderRecord<TController>,
  target: ReactRenderTarget,
): Promise<ReactRenderComponent<TController>> {
  if (record.loadPromise) return record.loadPromise;
  if (record.provider.load.kind === 'eager') {
    record.loadPromise = Promise.resolve(record.provider.load.component);
    return record.loadPromise;
  }
  const lazyLoad = record.provider.load;
  let modulePromise: Promise<ReactRenderModule<TController>>;
  try {
    modulePromise = Promise.resolve(lazyLoad.load());
  } catch (error) {
    modulePromise = Promise.reject(error);
  }
  record.loadPromise = modulePromise.then((module) => normalizeRenderModule(module));
  return record.loadPromise.catch((error) => {
    record.loadPromise = undefined;
    void target;
    throw error;
  });
}

function normalizeRenderModule<TController>(module: ReactRenderModule<TController>): ReactRenderComponent<TController> {
  return typeof module === 'function' ? module : module.default;
}

function renderPropsFor<TController>(target: ReactRenderTarget, controller: TController): ReactRenderProps<TController> {
  const contribution = target.contribution;
  return {
    contribution,
    owner: contribution.owner,
    contributionKey: contribution.key,
    contributionKind: contribution.kind,
    renderHandle: contribution.renderHandle,
    controller,
    ...(contribution.runtime !== undefined ? { runtime: contribution.runtime } : {}),
    ...(contribution.metadata !== undefined ? { metadata: contribution.metadata } : {}),
    ...(target.context !== undefined ? { context: target.context } : {}),
  };
}

interface ReactRenderBoundaryProps {
  readonly children?: ReactNode;
  readonly fallback?: ComponentType<ReactRenderFallbackProps>;
  readonly onError: (error: unknown, componentStack?: string) => WorkspaceDiagnostic;
  readonly target: ReactRenderTarget;
}

interface ReactRenderBoundaryState {
  readonly diagnostic?: WorkspaceDiagnostic;
}

class ReactRenderErrorBoundary extends Component<ReactRenderBoundaryProps, ReactRenderBoundaryState> {
  override state: ReactRenderBoundaryState = {};

  override componentDidCatch(error: unknown, errorInfo: ErrorInfo): void {
    const diagnostic = this.props.onError(error, errorInfo.componentStack ?? undefined);
    this.setState({ diagnostic });
  }

  override render() {
    if (this.state.diagnostic) {
      if (!this.props.fallback) return null;
      return createElement(this.props.fallback, {
        reason: 'render-failed',
        target: this.props.target,
        diagnostic: this.state.diagnostic,
      });
    }
    return this.props.children;
  }
}

function providerSortKey(provider: ReactRenderProviderSummary): string {
  return [
    provider.owner.ownerKind,
    provider.owner.ownerId,
    provider.packageId,
    provider.packageVersion ?? '',
    stableRenderHandleIdentity(provider.handle),
  ].join('\u0000');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
