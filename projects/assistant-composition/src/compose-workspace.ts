import type {
  BaseComposedContribution,
  ComposedFallbackSurface,
  ComposedMessageAppender,
  ComposedRenderer,
  ComposedRendererClaimBinding,
  ComposedRoute,
  ComposedRuntimeSummary,
  ComposedSidebarItem,
  ComposedSurface,
  ComposeWorkspaceInput,
  ComposeWorkspaceResult,
  RequiredRenderHandle,
  SupportedCompositionVersions,
  WorkspaceComposition,
  WorkspaceCompositionModule,
} from './composition.ts';
import type {
  BuiltinContributionSet,
  CanonicalContributionKey,
  ContributionKind,
  ContributionOwner,
  FallbackSurfaceContribution,
  MessageAppenderContribution,
  RendererClaim,
  RendererContribution,
  RouteContribution,
  SidebarItemContribution,
  SurfaceContribution,
  WorkspaceContributions,
} from './contributions.ts';
import type { WorkspaceDiagnostic } from './diagnostics.ts';
import type { CompositionJsonObject, CompositionJsonValue } from './json.ts';
import {
  applyCompositionPolicy,
  type AppliedCompositionPolicyCandidate,
  type AppliedCompositionPolicyGraph,
  type CompositionPolicy,
  type CompositionPolicyEffect,
  type CompositionPolicyGraph,
  type CompositionPolicyReference,
} from './policy.ts';
import type { RenderHandle } from './render-handle.ts';
import type { ModuleRuntimeStatus, ResolvedModuleInstance, ResolvedModuleRuntime, RuntimeAction } from './runtime.ts';
import type { CompositionSchemaVersion, ModuleApiVersion, RenderHandleVersion } from './versions.ts';
import { formatCanonicalContributionKey, validateWorkspaceNamespace } from './namespace.ts';

type ContributionDescriptor =
  | RouteContribution
  | SidebarItemContribution
  | SurfaceContribution
  | RendererContribution
  | MessageAppenderContribution
  | FallbackSurfaceContribution;

interface ContributionCollectionSpec {
  readonly property: keyof WorkspaceContributions;
  readonly kind: ContributionKind;
}

interface NormalizedSource {
  readonly owner: ContributionOwner;
  readonly runtime?: ResolvedModuleRuntime;
  readonly module?: ResolvedModuleInstance;
  readonly contributions: WorkspaceContributions;
}

interface NormalizedContribution {
  readonly key: CanonicalContributionKey;
  readonly kind: ContributionKind;
  readonly owner: ContributionOwner;
  readonly localId: string;
  readonly descriptor: ContributionDescriptor;
  readonly runtime?: ResolvedModuleRuntime;
  readonly active: boolean;
  readonly declaredPath?: string;
  readonly rendererClaim?: RendererClaim;
  readonly renderHandle?: RenderHandle;
  readonly orderGroup?: string;
  readonly matchedStatus?: Exclude<ModuleRuntimeStatus, 'ready'>;
}

interface NormalizedWorkspaceInput {
  readonly compositionSchemaVersion: CompositionSchemaVersion;
  readonly builtins: readonly BuiltinContributionSet[];
  readonly modules: readonly ResolvedModuleInstance[];
  readonly policy?: CompositionPolicy;
  readonly supportedVersions: SupportedCompositionVersions;
}

const defaultSupportedVersions = {
  compositionSchemaVersions: ['0.1'],
  moduleApiVersions: ['0.1'],
  renderHandleVersions: ['0.1'],
  policySchemaVersions: ['0.1'],
} as const satisfies SupportedCompositionVersions;

const runtimeStatuses = new Set<ModuleRuntimeStatus>([
  'ready',
  'readOnly',
  'needsConfiguration',
  'unauthorized',
  'disabled',
  'error',
]);

const nonReadyStatusOrder: readonly Exclude<ModuleRuntimeStatus, 'ready'>[] = [
  'readOnly',
  'needsConfiguration',
  'unauthorized',
  'disabled',
  'error',
];

const contributionSpecs: readonly ContributionCollectionSpec[] = [
  { property: 'routes', kind: 'routes' },
  { property: 'sidebarItems', kind: 'sidebar-items' },
  { property: 'configurationSurfaces', kind: 'configuration-surfaces' },
  { property: 'integrationSurfaces', kind: 'integration-surfaces' },
  { property: 'messageRenderers', kind: 'message-renderers' },
  { property: 'messageAppenders', kind: 'message-appenders' },
  { property: 'toolRenderers', kind: 'tool-renderers' },
  { property: 'activityRenderers', kind: 'activity-renderers' },
  { property: 'fallbackSurfaces', kind: 'fallback-surfaces' },
];

const rendererContributionKinds = new Set<ContributionKind>([
  'message-renderers',
  'tool-renderers',
  'activity-renderers',
]);

const defaultActiveWhenByKind = {
  routes: ['ready'],
  'sidebar-items': ['ready'],
  'configuration-surfaces': ['ready', 'readOnly', 'needsConfiguration'],
  'integration-surfaces': ['ready', 'readOnly', 'needsConfiguration', 'unauthorized', 'error'],
  'message-renderers': ['ready'],
  'message-appenders': ['ready'],
  'tool-renderers': ['ready'],
  'activity-renderers': ['ready'],
  'fallback-surfaces': [],
} as const satisfies Record<ContributionKind, readonly ModuleRuntimeStatus[]>;

export function composeWorkspace(input: ComposeWorkspaceInput): ComposeWorkspaceResult {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const normalized = normalizeInput(input, diagnostics);

  if (!normalized) {
    return fail(sortDiagnostics(diagnostics), []);
  }

  diagnostics.push(...diagnoseVersionsAndHandles(normalized));
  diagnostics.push(...diagnoseNamespace(normalized));

  if (hasError(diagnostics)) {
    return fail(sortDiagnostics(diagnostics), []);
  }

  const sources = normalizeSources(normalized);
  const normalizedContributions = collectNormalizedContributions(sources);
  const policyGraph = buildPolicyGraph(normalizedContributions);
  const policyResult = applyCompositionPolicy({
    graph: policyGraph,
    policy: normalized.policy,
    supportedPolicySchemaVersions: normalized.supportedVersions.policySchemaVersions,
  });

  const policyDiagnostics = [...policyResult.diagnostics];
  if (!policyResult.ok || !policyResult.graph) {
    return fail(sortDiagnostics([...diagnostics, ...policyDiagnostics]), policyResult.policyEffects);
  }

  const postPolicyDiagnostics = [
    ...diagnoseEffectiveRouteConflicts(policyResult.graph.contributions),
    ...diagnoseRendererClaimConflicts(policyResult.graph.contributions),
    ...diagnoseDanglingReferences(policyGraph.references ?? [], policyResult.graph.contributions),
  ];
  const allDiagnostics = sortDiagnostics([...diagnostics, ...policyDiagnostics, ...postPolicyDiagnostics]);

  if (hasError(allDiagnostics)) {
    return fail(allDiagnostics, policyResult.policyEffects);
  }

  const composition = assembleComposition({
    input: normalized,
    graph: policyResult.graph,
    normalizedContributions,
    diagnostics: allDiagnostics,
    policyEffects: policyResult.policyEffects,
    policySchemaVersion: policyResult.policy.policySchemaVersion,
  });

  return {
    ok: true,
    composition,
    diagnostics: allDiagnostics,
    policyEffects: policyResult.policyEffects,
  };
}

function normalizeInput(input: ComposeWorkspaceInput, diagnostics: WorkspaceDiagnostic[]): NormalizedWorkspaceInput | null {
  const rawInput = input as unknown;
  if (!isRecord(rawInput)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'input',
        expected: 'ComposeWorkspaceInput',
        received: receivedType(rawInput),
        reason: 'invalid-input-shape',
      }),
    );
    return null;
  }

  const builtins = readArrayField(rawInput, 'builtins', diagnostics);
  const modules = readArrayField(rawInput, 'modules', diagnostics);
  const supportedVersions = readSupportedVersions(rawInput.supportedVersions);
  const compositionSchemaVersion = typeof rawInput.compositionSchemaVersion === 'string' ? rawInput.compositionSchemaVersion : '0.1';

  const sanitizedBuiltins = sanitizeBuiltins(builtins, diagnostics);
  const sanitizedModules = sanitizeModules(modules, diagnostics);

  if (!supportedVersions.compositionSchemaVersions.includes(compositionSchemaVersion as CompositionSchemaVersion)) {
    diagnostics.push(
      makeVersionDiagnostic({
        code: 'WCP-VERSION-001',
        field: 'compositionSchemaVersion',
        received: stringifyReceived(compositionSchemaVersion),
        supported: [...supportedVersions.compositionSchemaVersions].sort(),
      }),
    );
  }

  return {
    compositionSchemaVersion: compositionSchemaVersion as CompositionSchemaVersion,
    builtins: sanitizedBuiltins,
    modules: sanitizedModules,
    policy: isRecord(rawInput.policy) ? (rawInput.policy as unknown as CompositionPolicy) : undefined,
    supportedVersions,
  };
}

function readArrayField(input: Record<string, unknown>, field: 'builtins' | 'modules', diagnostics: WorkspaceDiagnostic[]): readonly unknown[] {
  const value = input[field];
  if (Array.isArray(value)) return value;
  diagnostics.push(
    makeStructureDiagnostic({
      field,
      expected: 'array',
      received: receivedType(value),
      reason: 'invalid-collection',
    }),
  );
  return [];
}

function readSupportedVersions(value: unknown): SupportedCompositionVersions {
  if (!isRecord(value)) return defaultSupportedVersions;
  return {
    compositionSchemaVersions: readVersionArray(value.compositionSchemaVersions, defaultSupportedVersions.compositionSchemaVersions),
    moduleApiVersions: readVersionArray(value.moduleApiVersions, defaultSupportedVersions.moduleApiVersions),
    renderHandleVersions: readVersionArray(value.renderHandleVersions, defaultSupportedVersions.renderHandleVersions),
    policySchemaVersions: readVersionArray(value.policySchemaVersions, defaultSupportedVersions.policySchemaVersions),
  };
}

function readVersionArray<TVersion extends string>(value: unknown, fallback: readonly TVersion[]): readonly TVersion[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string') ? (value as unknown as readonly TVersion[]) : fallback;
}

function sanitizeBuiltins(values: readonly unknown[], diagnostics: WorkspaceDiagnostic[]): readonly BuiltinContributionSet[] {
  const builtins: BuiltinContributionSet[] = [];
  for (const [index, value] of values.entries()) {
    if (!isRecord(value) || !isRecord(value.owner) || !isRecord(value.contributions)) {
      diagnostics.push(
        makeStructureDiagnostic({
          field: `builtins[${index}]`,
          expected: 'BuiltinContributionSet',
          received: receivedType(value),
          reason: 'invalid-input-shape',
        }),
      );
      continue;
    }
    builtins.push({
      owner: value.owner as unknown as BuiltinContributionSet['owner'],
      contributions: sanitizeContributions(value.contributions, `builtins[${index}].contributions`, diagnostics),
    });
  }
  return builtins;
}

function sanitizeModules(values: readonly unknown[], diagnostics: WorkspaceDiagnostic[]): readonly ResolvedModuleInstance[] {
  const modules: ResolvedModuleInstance[] = [];
  for (const [index, value] of values.entries()) {
    if (!isRecord(value) || !isRecord(value.contributions)) {
      diagnostics.push(
        makeStructureDiagnostic({
          field: `modules[${index}]`,
          expected: 'ResolvedModuleInstance',
          received: receivedType(value),
          reason: 'invalid-input-shape',
        }),
      );
      continue;
    }
    modules.push({
      packageId: typeof value.packageId === 'string' ? value.packageId : '',
      ...(typeof value.packageVersion === 'string' ? { packageVersion: value.packageVersion } : {}),
      moduleApiVersion: typeof value.moduleApiVersion === 'string' ? (value.moduleApiVersion as ModuleApiVersion) : ('' as ModuleApiVersion),
      instanceId: typeof value.instanceId === 'string' ? value.instanceId : '',
      runtime: isRecord(value.runtime) ? (value.runtime as unknown as ResolvedModuleRuntime) : (undefined as unknown as ResolvedModuleRuntime),
      contributions: sanitizeContributions(value.contributions, `modules[${index}].contributions`, diagnostics),
    });
  }
  return modules;
}

function sanitizeContributions(
  value: Record<string, unknown>,
  fieldPrefix: string,
  diagnostics: WorkspaceDiagnostic[],
): WorkspaceContributions {
  const sanitized: Partial<Record<keyof WorkspaceContributions, readonly ContributionDescriptor[]>> = {};
  for (const spec of contributionSpecs) {
    const rawCollection = value[spec.property];
    if (rawCollection === undefined) continue;
    if (!Array.isArray(rawCollection)) {
      diagnostics.push(
        makeStructureDiagnostic({
          field: `${fieldPrefix}.${spec.property}`,
          expected: 'array',
          received: receivedType(rawCollection),
          reason: 'invalid-collection',
        }),
      );
      continue;
    }
    sanitized[spec.property] = rawCollection.filter((entry, index) => {
      if (isRecord(entry) && typeof entry.id === 'string') return true;
      diagnostics.push(
        makeStructureDiagnostic({
          field: `${fieldPrefix}.${spec.property}[${index}].id`,
          expected: 'string',
          received: isRecord(entry) ? receivedType(entry.id) : receivedType(entry),
          reason: 'missing-required-field',
        }),
      );
      return false;
    }) as readonly ContributionDescriptor[];
  }
  return sanitized as WorkspaceContributions;
}

function diagnoseVersionsAndHandles(input: NormalizedWorkspaceInput): readonly WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const module of input.modules) {
    const owner = moduleOwnerFor(module);
    if (!input.supportedVersions.moduleApiVersions.includes(module.moduleApiVersion)) {
      diagnostics.push(
        makeVersionDiagnostic({
          code: 'WCP-VERSION-002',
          field: 'moduleApiVersion',
          received: stringifyReceived(module.moduleApiVersion),
          supported: [...input.supportedVersions.moduleApiVersions].sort(),
          owner,
        }),
      );
    }
    if (!isRecord(module.runtime)) {
      diagnostics.push(
        makeStructureDiagnostic({
          field: 'modules[].runtime',
          expected: 'ResolvedModuleRuntime',
          received: 'undefined',
          reason: 'missing-runtime',
          subjects: [subjectForOwner(owner)],
        }),
      );
    } else {
      diagnostics.push(...diagnoseRuntimeShape(module.runtime, owner));
      if (typeof module.runtime.instanceId === 'string' && module.runtime.instanceId !== module.instanceId) {
        diagnostics.push(
          makeStructureDiagnostic({
            field: 'runtime.instanceId',
            expected: module.instanceId,
            received: module.runtime.instanceId,
            reason: 'runtime-instance-mismatch',
            subjects: [subjectForOwner(owner)],
          }),
        );
      }
    }
  }

  for (const source of normalizeSources(input)) {
    for (const contribution of collectSourceContributions(source)) {
      diagnostics.push(...diagnoseContributionShape(contribution, input.supportedVersions.renderHandleVersions));
      const renderHandle = renderHandleFor(contribution.descriptor, contribution.kind);
      if (contribution.kind !== 'sidebar-items' && !renderHandle) {
        diagnostics.push(
          makeStructureDiagnostic({
            field: 'renderHandle',
            expected: 'RenderHandle',
            received: 'undefined',
            reason: 'missing-required-field',
            subjects: [subjectForContribution(contribution)],
          }),
        );
        continue;
      }
    }
  }

  return sortDiagnostics(diagnostics);
}

function diagnoseRuntimeShape(runtime: ResolvedModuleRuntime, owner: ContributionOwner): readonly WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const subjects = [subjectForOwner(owner)];

  if (typeof runtime.instanceId !== 'string') {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'runtime.instanceId',
        expected: 'string',
        received: receivedType(runtime.instanceId),
        reason: 'missing-required-field',
        subjects,
      }),
    );
  }
  if (!runtimeStatuses.has(runtime.status)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'runtime.status',
        expected: [...runtimeStatuses].sort().join('|'),
        received: stringifyReceived(runtime.status),
        reason: 'invalid-runtime-status',
        subjects,
      }),
    );
  }
  if (!isStringArray(runtime.grants)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'runtime.grants',
        expected: 'string[]',
        received: receivedType(runtime.grants),
        reason: 'invalid-collection',
        subjects,
      }),
    );
  }
  if (!isStringArray(runtime.missing)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'runtime.missing',
        expected: 'string[]',
        received: receivedType(runtime.missing),
        reason: 'invalid-collection',
        subjects,
      }),
    );
  }
  if (!Array.isArray(runtime.actions)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'runtime.actions',
        expected: 'RuntimeAction[]',
        received: receivedType(runtime.actions),
        reason: 'invalid-collection',
        subjects,
      }),
    );
  } else {
    runtime.actions.forEach((action, index) => {
      if (!isRecord(action)) {
        diagnostics.push(
          makeStructureDiagnostic({
            field: `runtime.actions[${index}]`,
            expected: 'RuntimeAction',
            received: receivedType(action),
            reason: 'invalid-input-shape',
            subjects,
          }),
        );
        return;
      }
      for (const field of ['id', 'label', 'kind'] as const) {
        if (typeof action[field] !== 'string') {
          diagnostics.push(
            makeStructureDiagnostic({
              field: `runtime.actions[${index}].${field}`,
              expected: 'string',
              received: receivedType(action[field]),
              reason: 'missing-required-field',
              subjects,
            }),
          );
        }
      }
      if ('data' in action && !isCompositionJsonObject(action.data)) {
        diagnostics.push(makeJsonDiagnostic(`runtime.actions[${index}].data`, action.data, subjects));
      }
    });
  }
  if ('data' in runtime && !isCompositionJsonObject(runtime.data)) {
    diagnostics.push(makeJsonDiagnostic('runtime.data', runtime.data, subjects));
  }

  return diagnostics;
}

function diagnoseContributionShape(
  contribution: NormalizedContribution,
  supportedRenderHandleVersions: readonly RenderHandleVersion[],
): readonly WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const subjects = [subjectForContribution(contribution)];
  const descriptor = contribution.descriptor;
  if ('metadata' in descriptor && descriptor.metadata !== undefined && !isCompositionJsonObject(descriptor.metadata)) {
    diagnostics.push(makeJsonDiagnostic('metadata', descriptor.metadata, subjects));
  }
  if ('activeWhen' in descriptor && descriptor.activeWhen !== undefined && !isRuntimeStatusArray(descriptor.activeWhen)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'activeWhen',
        expected: 'ModuleRuntimeStatus[]',
        received: receivedType(descriptor.activeWhen),
        reason: 'invalid-collection',
        subjects,
      }),
    );
  }

  const renderHandle = renderHandleFor(descriptor, contribution.kind);
  if (!renderHandle) return diagnostics;
  if (!isRecord(renderHandle)) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'renderHandle',
        expected: 'RenderHandle',
        received: receivedType(renderHandle),
        reason: 'invalid-input-shape',
        subjects,
      }),
    );
    return diagnostics;
  }
  if (typeof renderHandle.renderHandleVersion !== 'string') {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'renderHandle.renderHandleVersion',
        expected: 'RenderHandleVersion',
        received: receivedType(renderHandle.renderHandleVersion),
        reason: 'missing-required-field',
        subjects,
      }),
    );
  } else if (!supportedRenderHandleVersions.includes(renderHandle.renderHandleVersion)) {
    diagnostics.push(
      makeVersionDiagnostic({
        code: 'WCP-VERSION-003',
        field: 'renderHandle.renderHandleVersion',
        received: stringifyReceived(renderHandle.renderHandleVersion),
        supported: [...supportedRenderHandleVersions].sort(),
        owner: contribution.owner,
        subjects,
      }),
    );
  }
  if (typeof renderHandle.kind !== 'string' || renderHandle.kind.length === 0) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'renderHandle.kind',
        expected: 'string',
        received: receivedType(renderHandle.kind),
        reason: 'missing-required-field',
        subjects,
      }),
    );
  }
  if (typeof renderHandle.id !== 'string' || renderHandle.id.length === 0) {
    diagnostics.push(
      makeStructureDiagnostic({
        field: 'renderHandle.id',
        expected: 'string',
        received: receivedType(renderHandle.id),
        reason: 'missing-required-field',
        subjects,
      }),
    );
  }
  if ('data' in renderHandle && !isCompositionJsonObject(renderHandle.data)) {
    diagnostics.push(makeJsonDiagnostic('renderHandle.data', renderHandle.data, subjects));
  }

  return diagnostics;
}

function diagnoseNamespace(input: NormalizedWorkspaceInput): readonly WorkspaceDiagnostic[] {
  const namespaceResult = validateWorkspaceNamespace({
    builtins: input.builtins,
    modules: input.modules,
  });
  return namespaceResult.diagnostics.filter((diagnostic) => diagnostic.code !== 'WCP-ROUTE-001' && diagnostic.code !== 'WCP-RENDERER-001');
}

function normalizeSources(input: Pick<NormalizedWorkspaceInput, 'builtins' | 'modules'>): readonly NormalizedSource[] {
  return [
    ...input.builtins.map((builtin) => ({
      owner: builtin.owner,
      contributions: builtin.contributions,
    })),
    ...input.modules.map((module) => ({
      owner: moduleOwnerFor(module),
      runtime: module.runtime,
      module,
      contributions: module.contributions,
    })),
  ];
}

function collectNormalizedContributions(sources: readonly NormalizedSource[]): readonly NormalizedContribution[] {
  return sources.flatMap(collectSourceContributions).sort((left, right) => compareStrings(left.key, right.key));
}

function collectSourceContributions(source: NormalizedSource): readonly NormalizedContribution[] {
  const contributions: NormalizedContribution[] = [];
  for (const spec of contributionSpecs) {
    for (const descriptor of source.contributions[spec.property] ?? []) {
      const localId = descriptor.id;
      const key = formatCanonicalContributionKey({
        ownerId: source.owner.ownerId,
        contributionKind: spec.kind,
        localId,
      });
      const matchedStatus = matchedFallbackStatus(spec.kind, descriptor, source.runtime);
      const active = isContributionActive(spec.kind, descriptor, source.runtime, matchedStatus);
      contributions.push({
        key,
        kind: spec.kind,
        owner: source.owner,
        localId,
        descriptor,
        ...(source.runtime ? { runtime: source.runtime } : {}),
        active,
        ...(spec.kind === 'routes' && 'path' in descriptor ? { declaredPath: descriptor.path } : {}),
        ...(rendererContributionKinds.has(spec.kind) && 'claim' in descriptor ? { rendererClaim: descriptor.claim } : {}),
        ...(renderHandleFor(descriptor, spec.kind) ? { renderHandle: normalizeRenderHandle(renderHandleFor(descriptor, spec.kind) as RenderHandle) } : {}),
        ...(orderGroupFor(spec.kind, descriptor, matchedStatus) ? { orderGroup: orderGroupFor(spec.kind, descriptor, matchedStatus) } : {}),
        ...(matchedStatus ? { matchedStatus } : {}),
      });
    }
  }
  return contributions;
}

function buildPolicyGraph(contributions: readonly NormalizedContribution[]): CompositionPolicyGraph {
  const activeKeys = new Set(contributions.filter((contribution) => contribution.active).map((contribution) => contribution.key));
  const references: CompositionPolicyReference[] = [];
  for (const contribution of contributions) {
    if (!contribution.active) continue;
    if (contribution.kind !== 'sidebar-items' || !('routeKey' in contribution.descriptor) || !contribution.descriptor.routeKey) continue;
    references.push({
      from: contribution.key,
      to: contribution.descriptor.routeKey,
      field: 'routeKey',
    });
  }
  return {
    contributions: contributions.map((contribution) => ({
      key: contribution.key,
      kind: contribution.kind,
      owner: contribution.owner,
      localId: contribution.localId,
      active: contribution.active,
      ...(contribution.declaredPath ? { declaredPath: contribution.declaredPath } : {}),
      ...(contribution.rendererClaim ? { rendererClaim: contribution.rendererClaim } : {}),
      ...(contribution.renderHandle ? { renderHandle: contribution.renderHandle } : {}),
      ...(contribution.orderGroup ? { orderGroup: contribution.orderGroup } : {}),
    })),
    references: references
      .filter((reference) => activeKeys.has(reference.from))
      .sort(compareReferences),
  };
}

function diagnoseEffectiveRouteConflicts(contributions: readonly AppliedCompositionPolicyCandidate[]): readonly WorkspaceDiagnostic[] {
  const routes = contributions.filter((contribution) => contribution.kind === 'routes' && contribution.effectivePath);
  const byPath = groupBy(routes, (route) => route.effectivePath ?? '');
  const diagnostics: WorkspaceDiagnostic[] = [];
  for (const [effectivePath, candidates] of byPath) {
    if (candidates.length < 2) continue;
    const sortedCandidates = sortCandidates(candidates);
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-ROUTE-001',
        category: 'route',
        subjects: sortedCandidates.map(subjectForAppliedCandidate),
        details: {
          effectivePath,
          owners: sortedCandidates.map(ownerReferenceForAppliedCandidate),
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Route path '${effectivePath}' is claimed by multiple active contributions.`,
      }),
    );
  }
  return diagnostics;
}

function diagnoseRendererClaimConflicts(contributions: readonly AppliedCompositionPolicyCandidate[]): readonly WorkspaceDiagnostic[] {
  const renderers = contributions.filter((contribution) => contribution.rendererClaim && rendererContributionKinds.has(contribution.kind));
  const byClaim = groupBy(renderers, (renderer) => renderer.rendererClaim ?? '');
  const diagnostics: WorkspaceDiagnostic[] = [];
  for (const [rendererClaim, candidates] of byClaim) {
    if (candidates.length < 2) continue;
    const sortedCandidates = sortCandidates(candidates);
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-RENDERER-001',
        category: 'renderer',
        subjects: sortedCandidates.map(subjectForAppliedCandidate),
        details: {
          rendererClaim,
          owners: sortedCandidates.map(ownerReferenceForAppliedCandidate),
        },
        decisionIds: ['WCP-ADR-003', 'WCP-ADR-015'],
        message: `Renderer claim '${rendererClaim}' is claimed by multiple active contributions.`,
      }),
    );
  }
  return diagnostics;
}

function diagnoseDanglingReferences(
  references: readonly CompositionPolicyReference[],
  contributions: readonly AppliedCompositionPolicyCandidate[],
): readonly WorkspaceDiagnostic[] {
  const outputKeys = new Set(contributions.map((contribution) => contribution.key));
  const diagnostics: WorkspaceDiagnostic[] = [];
  for (const reference of references) {
    if (!outputKeys.has(reference.from)) continue;
    if (outputKeys.has(reference.to)) continue;
    const source = contributions.find((contribution) => contribution.key === reference.from);
    diagnostics.push(
      makeStructureDiagnostic({
        field: reference.field,
        expected: 'active canonical contribution key',
        received: reference.to,
        reason: 'dangling-reference',
        subjects: source ? [subjectForAppliedCandidate(source)] : [],
      }),
    );
  }
  return diagnostics;
}

function assembleComposition(input: {
  readonly input: NormalizedWorkspaceInput;
  readonly graph: AppliedCompositionPolicyGraph;
  readonly normalizedContributions: readonly NormalizedContribution[];
  readonly diagnostics: readonly WorkspaceDiagnostic[];
  readonly policyEffects: readonly CompositionPolicyEffect[];
  readonly policySchemaVersion: WorkspaceComposition['policySchemaVersion'];
}): WorkspaceComposition {
  const normalizedByKey = new Map(input.normalizedContributions.map((contribution) => [contribution.key, contribution]));
  const orderIndexByKey = buildOrderIndex(input.graph);
  const moduleRuntimeById = new Map(input.input.modules.map((module) => [module.instanceId, composeRuntimeSummary(module.runtime)]));
  const composed = input.graph.contributions.map((candidate) =>
    composeContribution(candidate, normalizedByKey.get(candidate.key), moduleRuntimeById),
  );

  const routes = composed.filter(isComposedRoute).sort(compareRoutes);
  const sidebarItems = composed.filter(isComposedSidebarItem).sort((left, right) => compareOrdered(left.key, right.key, orderIndexByKey));
  const configurationSurfaces = composed
    .filter(isConfigurationSurface)
    .sort((left, right) => compareOrdered(left.key, right.key, orderIndexByKey));
  const integrationSurfaces = composed
    .filter(isIntegrationSurface)
    .sort((left, right) => compareOrdered(left.key, right.key, orderIndexByKey));
  const messageRenderers = composed.filter(isMessageRenderer).sort(compareRenderers);
  const messageAppenders = composed.filter(isComposedMessageAppender).sort((left, right) => compareMessageAppenders(left, right, orderIndexByKey));
  const toolRenderers = composed.filter(isToolRenderer).sort(compareRenderers);
  const activityRenderers = composed.filter(isActivityRenderer).sort(compareRenderers);
  const fallbackSurfaces = composed.filter(isComposedFallbackSurface).sort((left, right) => compareFallbackSurfaces(left, right, orderIndexByKey));
  const rendererClaims = [...composeRendererClaims(input.graph, composed)].sort(compareRendererClaims);
  const requiredRenderHandles = collectRequiredRenderHandles([
    ...routes,
    ...configurationSurfaces,
    ...integrationSurfaces,
    ...messageRenderers,
    ...messageAppenders,
    ...toolRenderers,
    ...activityRenderers,
    ...fallbackSurfaces,
  ]);

  return {
    compositionSchemaVersion: input.input.compositionSchemaVersion,
    policySchemaVersion: input.policySchemaVersion,
    owners: collectOwners(input.input),
    modules: input.input.modules.map(composeModule).sort((left, right) => compareStrings(left.instanceId, right.instanceId)),
    routes,
    sidebarItems,
    configurationSurfaces,
    integrationSurfaces,
    messageRenderers,
    messageAppenders,
    toolRenderers,
    activityRenderers,
    fallbackSurfaces,
    rendererClaims,
    requiredRenderHandles,
    appliedPolicy: input.policyEffects,
    diagnostics: input.diagnostics,
  };
}

function composeContribution(
  candidate: AppliedCompositionPolicyCandidate,
  normalized: NormalizedContribution | undefined,
  moduleRuntimeById: ReadonlyMap<string, ComposedRuntimeSummary>,
):
  | ComposedRoute
  | ComposedSidebarItem
  | ComposedSurface
  | ComposedRenderer
  | ComposedMessageAppender
  | ComposedFallbackSurface {
  const descriptor = normalized?.descriptor;
  const base = composeBase(candidate, descriptor, moduleRuntimeById);
  if (candidate.kind === 'routes') {
    return {
      ...base,
      kind: 'routes',
      declaredPath: candidate.declaredPath ?? '',
      effectivePath: candidate.effectivePath ?? candidate.declaredPath ?? '',
      renderHandle: candidate.renderHandle as RenderHandle,
    };
  }
  if (candidate.kind === 'sidebar-items') {
    const sidebar = descriptor as SidebarItemContribution | undefined;
    return {
      ...base,
      kind: 'sidebar-items',
      label: sidebar?.label ?? base.label ?? candidate.localId,
      ...(sidebar?.section ? { section: sidebar.section } : {}),
      ...(sidebar?.routeKey ? { routeKey: sidebar.routeKey } : {}),
    };
  }
  if (candidate.kind === 'configuration-surfaces' || candidate.kind === 'integration-surfaces') {
    const surface = descriptor as SurfaceContribution | undefined;
    return {
      ...base,
      kind: candidate.kind,
      purpose: surface?.purpose ?? '',
      renderHandle: candidate.renderHandle as RenderHandle,
    };
  }
  if (candidate.kind === 'message-renderers' || candidate.kind === 'tool-renderers' || candidate.kind === 'activity-renderers') {
    return {
      ...base,
      kind: candidate.kind,
      claim: candidate.rendererClaim ?? '',
      renderHandle: candidate.renderHandle as RenderHandle,
    };
  }
  if (candidate.kind === 'message-appenders') {
    const appender = descriptor as MessageAppenderContribution | undefined;
    return {
      ...base,
      kind: 'message-appenders',
      targetMessageType: appender?.targetMessageType ?? '',
      position: appender?.position ?? 'after',
      renderHandle: candidate.renderHandle as RenderHandle,
    };
  }
  const fallback = descriptor as FallbackSurfaceContribution | undefined;
  return {
    ...base,
    kind: 'fallback-surfaces',
    status: fallback?.status ?? 'anyNonReady',
    matchedStatus: normalized?.matchedStatus ?? 'error',
    renderHandle: candidate.renderHandle as RenderHandle,
  };
}

function composeBase(
  candidate: AppliedCompositionPolicyCandidate,
  descriptor: ContributionDescriptor | undefined,
  moduleRuntimeById: ReadonlyMap<string, ComposedRuntimeSummary>,
): BaseComposedContribution {
  const runtime = candidate.owner.ownerKind === 'module' ? moduleRuntimeById.get(candidate.owner.ownerId) : undefined;
  return {
    key: candidate.key,
    kind: candidate.kind,
    owner: candidate.owner,
    localId: candidate.localId,
    ...(descriptor?.label ? { label: descriptor.label } : {}),
    ...(descriptor?.metadata ? { metadata: sortJsonObject(descriptor.metadata) } : {}),
    ...(runtime ? { runtime } : {}),
    policyIds: [...candidate.policyIds].sort(compareStrings),
  };
}

function composeRendererClaims(
  graph: AppliedCompositionPolicyGraph,
  composed: readonly (
    | ComposedRoute
    | ComposedSidebarItem
    | ComposedSurface
    | ComposedRenderer
    | ComposedMessageAppender
    | ComposedFallbackSurface
  )[],
): readonly ComposedRendererClaimBinding[] {
  const composedByKey = new Map(composed.map((contribution) => [contribution.key, contribution]));
  return graph.rendererClaimBindings.flatMap((binding) => {
    const contribution = composedByKey.get(binding.selected);
    if (!contribution || !isComposedRenderer(contribution)) return [];
    return [
      {
        claim: binding.claim,
        rendererKind: binding.rendererKind,
        rendererKey: binding.selected,
        owner: contribution.owner,
        renderHandle: contribution.renderHandle,
        ...(binding.policyId ? { policyId: binding.policyId } : {}),
      },
    ];
  });
}

function collectRequiredRenderHandles(
  contributions: readonly (
    | ComposedRoute
    | ComposedSurface
    | ComposedRenderer
    | ComposedMessageAppender
    | ComposedFallbackSurface
  )[],
): readonly RequiredRenderHandle[] {
  const entries = new Map<string, { owner: ContributionOwner; handle: RenderHandle; usedBy: Set<CanonicalContributionKey> }>();
  for (const contribution of contributions) {
    const key = `${ownerKey(contribution.owner)}\u0000${stableStringify(contribution.renderHandle)}`;
    const existing = entries.get(key);
    if (existing) {
      existing.usedBy.add(contribution.key);
    } else {
      entries.set(key, {
        owner: contribution.owner,
        handle: contribution.renderHandle,
        usedBy: new Set([contribution.key]),
      });
    }
  }
  return [...entries.values()]
    .map((entry) => ({
      owner: entry.owner,
      handle: entry.handle,
      usedBy: [...entry.usedBy].sort(compareStrings),
    }))
    .sort((left, right) => compareStrings(`${ownerKey(left.owner)}\u0000${stableStringify(left.handle)}`, `${ownerKey(right.owner)}\u0000${stableStringify(right.handle)}`));
}

function collectOwners(input: Pick<NormalizedWorkspaceInput, 'builtins' | 'modules'>): readonly ContributionOwner[] {
  const ownersByKey = new Map<string, ContributionOwner>();
  for (const owner of [
    ...input.builtins.map((builtin) => builtin.owner),
    ...input.modules.map(moduleOwnerFor),
  ]) {
    ownersByKey.set(ownerKey(owner), owner);
  }
  return sortOwners([...ownersByKey.values()]);
}

function composeModule(module: ResolvedModuleInstance): WorkspaceCompositionModule {
  return {
    owner: moduleOwnerFor(module),
    instanceId: module.instanceId,
    packageId: module.packageId,
    ...(module.packageVersion ? { packageVersion: module.packageVersion } : {}),
    moduleApiVersion: module.moduleApiVersion,
    runtime: composeRuntimeSummary(module.runtime),
  };
}

function composeRuntimeSummary(runtime: ResolvedModuleRuntime): ComposedRuntimeSummary {
  return {
    status: runtime.status,
    grants: [...runtime.grants].sort(compareStrings),
    missing: [...runtime.missing].sort(compareStrings),
    actions: runtime.actions.map(composeRuntimeAction).sort((left, right) => compareStrings(left.id, right.id)),
    ...(runtime.message !== undefined ? { message: runtime.message } : {}),
    ...(runtime.data ? { data: sortJsonObject(runtime.data) } : {}),
    readOnly: runtime.status === 'readOnly',
  };
}

function composeRuntimeAction(action: RuntimeAction): RuntimeAction {
  return {
    id: action.id,
    label: action.label,
    kind: action.kind,
    ...(action.data ? { data: sortJsonObject(action.data) } : {}),
  };
}

function moduleOwnerFor(module: ResolvedModuleInstance): ContributionOwner & { readonly ownerKind: 'module' } {
  return {
    ownerKind: 'module',
    ownerId: module.instanceId,
    packageId: module.packageId,
    ...(module.packageVersion ? { packageVersion: module.packageVersion } : {}),
  };
}

function renderHandleFor(descriptor: ContributionDescriptor, kind: ContributionKind): RenderHandle | undefined {
  if (kind === 'sidebar-items') return undefined;
  return 'renderHandle' in descriptor ? descriptor.renderHandle : undefined;
}

function normalizeRenderHandle(handle: RenderHandle): RenderHandle {
  return {
    renderHandleVersion: typeof handle.renderHandleVersion === 'string' ? handle.renderHandleVersion : '0.1',
    kind: typeof handle.kind === 'string' ? handle.kind : '',
    id: typeof handle.id === 'string' ? handle.id : '',
    ...(isCompositionJsonObject(handle.data) ? { data: sortJsonObject(handle.data) } : {}),
  };
}

function matchedFallbackStatus(
  kind: ContributionKind,
  descriptor: ContributionDescriptor,
  runtime: ResolvedModuleRuntime | undefined,
): Exclude<ModuleRuntimeStatus, 'ready'> | undefined {
  if (kind !== 'fallback-surfaces') return undefined;
  const fallback = descriptor as FallbackSurfaceContribution;
  if (!runtime) return fallback.status === 'anyNonReady' ? undefined : fallback.status;
  if (runtime.status === 'ready') return undefined;
  return fallback.status === 'anyNonReady' || fallback.status === runtime.status ? runtime.status : undefined;
}

function isContributionActive(
  kind: ContributionKind,
  descriptor: ContributionDescriptor,
  runtime: ResolvedModuleRuntime | undefined,
  matchedStatus: Exclude<ModuleRuntimeStatus, 'ready'> | undefined,
): boolean {
  if (kind === 'fallback-surfaces') return Boolean(matchedStatus);
  if (!runtime) return true;
  if (runtime.status === 'disabled') return false;
  const activeWhen =
    'activeWhen' in descriptor && isRuntimeStatusArray(descriptor.activeWhen) ? descriptor.activeWhen : defaultActiveWhenByKind[kind];
  return activeWhen.includes(runtime.status);
}

function orderGroupFor(
  kind: ContributionKind,
  descriptor: ContributionDescriptor,
  matchedStatus: Exclude<ModuleRuntimeStatus, 'ready'> | undefined,
): string | undefined {
  if (kind === 'sidebar-items') return 'sidebar-items';
  if (kind === 'configuration-surfaces') return 'configuration-surfaces';
  if (kind === 'integration-surfaces') return 'integration-surfaces';
  if (kind === 'message-appenders') {
    const appender = descriptor as MessageAppenderContribution;
    return `message-appenders:${appender.targetMessageType}:${appender.position}`;
  }
  if (kind === 'fallback-surfaces' && matchedStatus) return `fallback-surfaces:${matchedStatus}`;
  return undefined;
}

function buildOrderIndex(graph: AppliedCompositionPolicyGraph): ReadonlyMap<CanonicalContributionKey, number> {
  const orderIndexByKey = new Map<CanonicalContributionKey, number>();
  for (const group of graph.order) {
    for (const [index, key] of group.keys.entries()) {
      orderIndexByKey.set(key, index);
    }
  }
  return orderIndexByKey;
}

function compareOrdered(
  left: CanonicalContributionKey,
  right: CanonicalContributionKey,
  orderIndexByKey: ReadonlyMap<CanonicalContributionKey, number>,
): number {
  return (orderIndexByKey.get(left) ?? 0) - (orderIndexByKey.get(right) ?? 0) || compareStrings(left, right);
}

function compareRoutes(left: ComposedRoute, right: ComposedRoute): number {
  return compareStrings(left.effectivePath, right.effectivePath) || compareStrings(left.key, right.key);
}

function compareRenderers(left: ComposedRenderer, right: ComposedRenderer): number {
  return compareStrings(left.claim, right.claim) || compareStrings(left.key, right.key);
}

function compareMessageAppenders(
  left: ComposedMessageAppender,
  right: ComposedMessageAppender,
  orderIndexByKey: ReadonlyMap<CanonicalContributionKey, number>,
): number {
  return (
    compareOrdered(left.key, right.key, orderIndexByKey) ||
    compareStrings(left.targetMessageType, right.targetMessageType) ||
    compareStrings(left.position, right.position) ||
    compareStrings(left.key, right.key)
  );
}

function compareFallbackSurfaces(
  left: ComposedFallbackSurface,
  right: ComposedFallbackSurface,
  orderIndexByKey: ReadonlyMap<CanonicalContributionKey, number>,
): number {
  return (
    statusIndex(left.matchedStatus) - statusIndex(right.matchedStatus) ||
    fallbackDeclaredStatusIndex(left.status) - fallbackDeclaredStatusIndex(right.status) ||
    compareOrdered(left.key, right.key, orderIndexByKey) ||
    compareStrings(left.key, right.key)
  );
}

function compareRendererClaims(left: ComposedRendererClaimBinding, right: ComposedRendererClaimBinding): number {
  return compareStrings(left.claim, right.claim) || compareStrings(left.rendererKey, right.rendererKey);
}

function statusIndex(status: Exclude<ModuleRuntimeStatus, 'ready'>): number {
  return nonReadyStatusOrder.indexOf(status);
}

function fallbackDeclaredStatusIndex(status: Exclude<ModuleRuntimeStatus, 'ready'> | 'anyNonReady'): number {
  return status === 'anyNonReady' ? 100 : statusIndex(status);
}

function isComposedRoute(value: ReturnType<typeof composeContribution>): value is ComposedRoute {
  return value.kind === 'routes';
}

function isComposedSidebarItem(value: ReturnType<typeof composeContribution>): value is ComposedSidebarItem {
  return value.kind === 'sidebar-items';
}

function isConfigurationSurface(value: ReturnType<typeof composeContribution>): value is ComposedSurface {
  return value.kind === 'configuration-surfaces';
}

function isIntegrationSurface(value: ReturnType<typeof composeContribution>): value is ComposedSurface {
  return value.kind === 'integration-surfaces';
}

function isComposedRenderer(value: ReturnType<typeof composeContribution>): value is ComposedRenderer {
  return value.kind === 'message-renderers' || value.kind === 'tool-renderers' || value.kind === 'activity-renderers';
}

function isMessageRenderer(value: ReturnType<typeof composeContribution>): value is ComposedRenderer {
  return value.kind === 'message-renderers';
}

function isToolRenderer(value: ReturnType<typeof composeContribution>): value is ComposedRenderer {
  return value.kind === 'tool-renderers';
}

function isActivityRenderer(value: ReturnType<typeof composeContribution>): value is ComposedRenderer {
  return value.kind === 'activity-renderers';
}

function isComposedMessageAppender(value: ReturnType<typeof composeContribution>): value is ComposedMessageAppender {
  return value.kind === 'message-appenders';
}

function isComposedFallbackSurface(value: ReturnType<typeof composeContribution>): value is ComposedFallbackSurface {
  return value.kind === 'fallback-surfaces';
}

function hasError(diagnostics: readonly WorkspaceDiagnostic[]): boolean {
  return diagnostics.some((diagnostic) => diagnostic.severity === 'error');
}

function fail(diagnostics: readonly WorkspaceDiagnostic[], policyEffects: ComposeWorkspaceResult['policyEffects']): ComposeWorkspaceResult {
  return {
    ok: false,
    composition: null,
    diagnostics,
    policyEffects,
  };
}

function makeStructureDiagnostic(input: {
  readonly field: string;
  readonly expected: string;
  readonly received: string;
  readonly reason: string;
  readonly subjects?: readonly WorkspaceDiagnostic['subjects'][number][];
}): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: 'WCP-STRUCT-001',
    category: 'structure',
    subjects: input.subjects ?? [{ ownerKind: 'host' }],
    details: {
      field: input.field,
      expected: input.expected,
      received: input.received,
      reason: input.reason,
    },
    decisionIds: ['WCP-ADR-001', 'WCP-ADR-015'],
    message: `Composition input field '${input.field}' is invalid: ${input.reason}.`,
  });
}

function makeJsonDiagnostic(
  field: string,
  value: unknown,
  subjects: readonly WorkspaceDiagnostic['subjects'][number][],
): WorkspaceDiagnostic {
  return makeStructureDiagnostic({
    field,
    expected: 'CompositionJsonObject',
    received: receivedType(value),
    reason: 'invalid-json-value',
    subjects,
  });
}

function makeVersionDiagnostic(input: {
  readonly code: 'WCP-VERSION-001' | 'WCP-VERSION-002' | 'WCP-VERSION-003';
  readonly field: string;
  readonly received: string;
  readonly supported: readonly string[];
  readonly owner?: ContributionOwner;
  readonly subjects?: readonly WorkspaceDiagnostic['subjects'][number][];
}): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: input.code,
    category: 'version',
    subjects: input.subjects ?? (input.owner ? [subjectForOwner(input.owner)] : [{ ownerKind: 'host' }]),
    details: {
      field: input.field,
      received: input.received,
      supported: [...input.supported].sort(compareStrings),
      ...(input.owner ? { owner: ownerReferenceForOwner(input.owner) } : {}),
    },
    decisionIds: input.code === 'WCP-VERSION-003' ? ['WCP-ADR-003', 'WCP-ADR-015'] : ['WCP-ADR-015'],
    message: `Unsupported version for '${input.field}'.`,
  });
}

function makeDiagnostic(input: {
  readonly code: string;
  readonly category: WorkspaceDiagnostic['category'];
  readonly subjects: readonly WorkspaceDiagnostic['subjects'][number][];
  readonly details: CompositionJsonObject;
  readonly decisionIds: readonly string[];
  readonly message: string;
  readonly severity?: WorkspaceDiagnostic['severity'];
}): WorkspaceDiagnostic {
  return {
    diagnosticSchemaVersion: '0.1',
    code: input.code,
    severity: input.severity ?? 'error',
    origin: 'composer',
    category: input.category,
    subjects: sortSubjects(input.subjects),
    details: sortJsonObject(input.details),
    decisionIds: [...input.decisionIds].sort(compareStrings),
    docsAnchor: 'diagnostic-code-registry',
    message: input.message,
  };
}

function subjectForOwner(owner: ContributionOwner): WorkspaceDiagnostic['subjects'][number] {
  return removeUndefined({
    ownerKind: owner.ownerKind,
    ownerId: owner.ownerId,
    packageId: owner.packageId,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function subjectForContribution(contribution: Pick<NormalizedContribution, 'owner' | 'kind' | 'localId' | 'key' | 'declaredPath' | 'rendererClaim'>): WorkspaceDiagnostic['subjects'][number] {
  return removeUndefined({
    ownerKind: contribution.owner.ownerKind,
    ownerId: contribution.owner.ownerId,
    packageId: contribution.owner.packageId,
    contributionKind: contribution.kind,
    localId: contribution.localId,
    canonicalKey: contribution.key,
    routePath: contribution.declaredPath,
    rendererClaim: contribution.rendererClaim,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function subjectForAppliedCandidate(candidate: AppliedCompositionPolicyCandidate): WorkspaceDiagnostic['subjects'][number] {
  return removeUndefined({
    ownerKind: candidate.owner.ownerKind,
    ownerId: candidate.owner.ownerId,
    packageId: candidate.owner.packageId,
    contributionKind: candidate.kind,
    localId: candidate.localId,
    canonicalKey: candidate.key,
    routePath: candidate.effectivePath ?? candidate.declaredPath,
    rendererClaim: candidate.rendererClaim,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function ownerReferenceForOwner(owner: ContributionOwner): CompositionJsonObject {
  return removeUndefined({
    ownerKind: owner.ownerKind,
    ownerId: owner.ownerId,
    packageId: owner.packageId,
  }) as CompositionJsonObject;
}

function ownerReferenceForAppliedCandidate(candidate: AppliedCompositionPolicyCandidate): CompositionJsonObject {
  return removeUndefined({
    ownerKind: candidate.owner.ownerKind,
    ownerId: candidate.owner.ownerId,
    packageId: candidate.owner.packageId,
    canonicalKey: candidate.key,
  }) as CompositionJsonObject;
}

function sortCandidates<T extends AppliedCompositionPolicyCandidate>(candidates: readonly T[]): T[] {
  return [...candidates].sort((left, right) => compareStrings(left.key, right.key));
}

function sortOwners<T extends ContributionOwner>(owners: readonly T[]): T[] {
  return [...owners].sort((left, right) => compareStrings(ownerKey(left), ownerKey(right)));
}

function sortSubjects<T extends WorkspaceDiagnostic['subjects'][number]>(subjects: readonly T[]): T[] {
  return [...subjects].sort((left, right) => compareStrings(stableStringify(left), stableStringify(right)));
}

function sortDiagnostics<T extends WorkspaceDiagnostic>(diagnostics: readonly T[]): T[] {
  return [...diagnostics].sort((left, right) =>
    compareStrings(
      [severityIndex(left.severity), left.category, left.code, stableStringify(left.details), stableStringify(left.subjects), left.docsAnchor].join('\u0000'),
      [severityIndex(right.severity), right.category, right.code, stableStringify(right.details), stableStringify(right.subjects), right.docsAnchor].join('\u0000'),
    ),
  );
}

function severityIndex(severity: WorkspaceDiagnostic['severity']): number {
  if (severity === 'error') return 0;
  if (severity === 'warning') return 1;
  return 2;
}

function compareReferences(left: CompositionPolicyReference, right: CompositionPolicyReference): number {
  return compareStrings([left.from, left.to, left.field].join('\u0000'), [right.from, right.to, right.field].join('\u0000'));
}

function groupBy<T>(values: readonly T[], keyFor: (value: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const value of values) {
    const key = keyFor(value);
    const group = groups.get(key);
    if (group) {
      group.push(value);
    } else {
      groups.set(key, [value]);
    }
  }
  return groups;
}

function ownerKey(owner: ContributionOwner): string {
  return `${owner.ownerKind}:${owner.ownerId}:${owner.packageId ?? ''}:${owner.packageVersion ?? ''}`;
}

function sortJsonObject<T extends CompositionJsonObject>(value: T): T {
  return JSON.parse(stableStringify(value)) as T;
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function removeUndefined(value: Record<string, unknown>): Record<string, CompositionJsonValue> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined)) as Record<string, CompositionJsonValue>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function receivedType(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isRuntimeStatusArray(value: unknown): value is readonly ModuleRuntimeStatus[] {
  return Array.isArray(value) && value.every((entry) => runtimeStatuses.has(entry as ModuleRuntimeStatus));
}

function isCompositionJsonObject(value: unknown): value is CompositionJsonObject {
  return isRecord(value) && Object.values(value).every(isCompositionJsonValue);
}

function isCompositionJsonValue(value: unknown): value is CompositionJsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isCompositionJsonValue);
  return isCompositionJsonObject(value);
}

function stringifyReceived(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  const serialized = stableStringify(value);
  return typeof serialized === 'string' ? serialized : receivedType(value);
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
