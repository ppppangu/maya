import type {
  CanonicalContributionKey,
  ContributionKind,
  ContributionOwner,
  RendererClaim,
  RoutePath,
} from './contributions.ts';
import type { WorkspaceDiagnostic } from './diagnostics.ts';
import type { CompositionJsonObject } from './json.ts';
import type { RenderHandle } from './render-handle.ts';
import { isValidRoutePath, parseCanonicalContributionKey, parseRendererClaim } from './namespace.ts';
import type { PolicySchemaVersion } from './versions.ts';

export interface CompositionPolicy {
  readonly policySchemaVersion: PolicySchemaVersion;
  readonly operations: readonly CompositionPolicyOperation[];
}

export type CompositionPolicyOperation =
  | {
      readonly id: string;
      readonly kind: 'hide';
      readonly target: CanonicalContributionKey;
    }
  | {
      readonly id: string;
      readonly kind: 'reorder';
      readonly target: CanonicalContributionKey;
      readonly position: 'first' | 'last';
    }
  | {
      readonly id: string;
      readonly kind: 'reorder';
      readonly target: CanonicalContributionKey;
      readonly position: 'before' | 'after';
      readonly anchor: CanonicalContributionKey;
    }
  | {
      readonly id: string;
      readonly kind: 'replace';
      readonly target: CanonicalContributionKey;
      readonly replacement: CanonicalContributionKey;
    }
  | {
      readonly id: string;
      readonly kind: 'pathAlias';
      readonly target: CanonicalContributionKey;
      readonly path: RoutePath;
    }
  | {
      readonly id: string;
      readonly kind: 'rendererOverride';
      readonly claim: RendererClaim;
      readonly use: CanonicalContributionKey;
    };

export type CompositionPolicyEffect =
  | {
      readonly policyId: string;
      readonly kind: 'hide';
      readonly target: CanonicalContributionKey;
      readonly removed: CanonicalContributionKey;
    }
  | {
      readonly policyId: string;
      readonly kind: 'replace';
      readonly target: CanonicalContributionKey;
      readonly replacement: CanonicalContributionKey;
    }
  | {
      readonly policyId: string;
      readonly kind: 'pathAlias';
      readonly target: CanonicalContributionKey;
      readonly originalPath: RoutePath;
      readonly effectivePath: RoutePath;
    }
  | {
      readonly policyId: string;
      readonly kind: 'rendererOverride';
      readonly claim: RendererClaim;
      readonly selected: CanonicalContributionKey;
      readonly overridden: readonly CanonicalContributionKey[];
    }
  | {
      readonly policyId: string;
      readonly kind: 'reorder';
      readonly target: CanonicalContributionKey;
      readonly collection: ContributionKind;
    };

export interface CompositionPolicyGraph {
  readonly contributions: readonly CompositionPolicyCandidate[];
  readonly references?: readonly CompositionPolicyReference[];
}

export interface CompositionPolicyCandidate {
  readonly key: CanonicalContributionKey;
  readonly kind: ContributionKind;
  readonly owner: ContributionOwner;
  readonly localId: string;
  readonly active: boolean;
  readonly declaredPath?: RoutePath;
  readonly rendererClaim?: RendererClaim;
  readonly renderHandle?: RenderHandle;
  readonly orderGroup?: string;
}

export interface CompositionPolicyReference {
  readonly from: CanonicalContributionKey;
  readonly to: CanonicalContributionKey;
  readonly field: string;
}

export interface AppliedCompositionPolicyCandidate extends CompositionPolicyCandidate {
  readonly effectivePath?: RoutePath;
  readonly policyIds: readonly string[];
}

export interface AppliedCompositionPolicyOrderEntry {
  readonly orderGroup: string;
  readonly keys: readonly CanonicalContributionKey[];
}

export interface AppliedCompositionPolicyRendererClaimBinding {
  readonly claim: RendererClaim;
  readonly rendererKind: 'message' | 'tool' | 'activity';
  readonly selected: CanonicalContributionKey;
  readonly overridden: readonly CanonicalContributionKey[];
  readonly policyId?: string;
}

export interface AppliedCompositionPolicyGraph {
  readonly contributions: readonly AppliedCompositionPolicyCandidate[];
  readonly references: readonly CompositionPolicyReference[];
  readonly order: readonly AppliedCompositionPolicyOrderEntry[];
  readonly rendererClaimBindings: readonly AppliedCompositionPolicyRendererClaimBinding[];
}

export interface CompositionPolicyValidationInput {
  readonly policy?: CompositionPolicy;
  readonly graph: CompositionPolicyGraph;
  readonly supportedPolicySchemaVersions?: readonly PolicySchemaVersion[];
}

export interface CompositionPolicyApplicationInput extends CompositionPolicyValidationInput {}

export interface CompositionPolicyValidationResult {
  readonly ok: boolean;
  readonly policy: CompositionPolicy;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface CompositionPolicyApplicationResult {
  readonly ok: boolean;
  readonly policy: CompositionPolicy;
  readonly graph: AppliedCompositionPolicyGraph | null;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
  readonly policyEffects: readonly CompositionPolicyEffect[];
}

type PolicyOperationKind = CompositionPolicyOperation['kind'];

type CandidateLookup = Map<CanonicalContributionKey, CompositionPolicyCandidate>;

interface ValidatedPolicyContext {
  readonly policy: CompositionPolicy;
  readonly contributionsByKey: CandidateLookup;
  readonly activeContributionsByKey: CandidateLookup;
  readonly removalPolicyIdsByTarget: Map<CanonicalContributionKey, string>;
}

interface RendererOverrideSelection {
  readonly operation: Extract<CompositionPolicyOperation, { readonly kind: 'rendererOverride' }>;
  readonly selected: CompositionPolicyCandidate;
  readonly overridden: readonly CompositionPolicyCandidate[];
}

interface PolicyOperationShapeValidation {
  readonly operations: readonly CompositionPolicyOperation[];
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

const defaultPolicy: CompositionPolicy = {
  policySchemaVersion: '0.1',
  operations: [],
};

const supportedPolicySchemaVersions: readonly PolicySchemaVersion[] = ['0.1'];

const orderedContributionKinds = new Set<ContributionKind>([
  'sidebar-items',
  'configuration-surfaces',
  'integration-surfaces',
  'message-appenders',
  'fallback-surfaces',
]);

const rendererContributionKinds = new Set<ContributionKind>([
  'message-renderers',
  'tool-renderers',
  'activity-renderers',
]);

const policyKindOrder: readonly PolicyOperationKind[] = [
  'hide',
  'replace',
  'pathAlias',
  'rendererOverride',
  'reorder',
];

const contributionKindOrder: readonly ContributionKind[] = [
  'routes',
  'sidebar-items',
  'configuration-surfaces',
  'integration-surfaces',
  'message-renderers',
  'message-appenders',
  'tool-renderers',
  'activity-renderers',
  'fallback-surfaces',
];

export function validateCompositionPolicy(input: CompositionPolicyValidationInput): CompositionPolicyValidationResult {
  const policy = normalizePolicy(input.policy);
  const diagnostics: WorkspaceDiagnostic[] = [];
  const supportedVersions = input.supportedPolicySchemaVersions ?? supportedPolicySchemaVersions;

  if (!supportedVersions.includes(policy.policySchemaVersion)) {
    diagnostics.push(
      makeVersionDiagnostic({
        field: 'policy.policySchemaVersion',
        received: stringifyReceived(policy.policySchemaVersion),
        supported: [...supportedVersions].sort(),
      }),
    );
    return {
      ok: false,
      policy,
      diagnostics: sortDiagnostics(diagnostics),
    };
  }

  const contributionsByKey = buildContributionLookup(input.graph.contributions);
  const activeContributionsByKey = buildContributionLookup(input.graph.contributions.filter((candidate) => candidate.active));
  const operationShapeValidation = validatePolicyOperationShapes(policy);
  const operations = operationShapeValidation.operations;

  diagnostics.push(...operationShapeValidation.diagnostics);
  diagnostics.push(...diagnoseOperationIds(operations));
  diagnostics.push(...diagnoseDuplicateOperationTargets(operations));
  diagnostics.push(...diagnoseHideReplaceConflicts(operations));
  diagnostics.push(...diagnoseOperationReferences(operations, contributionsByKey, activeContributionsByKey));
  diagnostics.push(...diagnoseReplacementCycles(operations, activeContributionsByKey));
  diagnostics.push(...diagnosePolicyCreatedDanglingReferences(operations, input.graph.references ?? [], activeContributionsByKey));
  diagnostics.push(...diagnoseReorderCycles(operations, activeContributionsByKey));

  const sortedDiagnostics = sortDiagnostics(diagnostics);
  return {
    ok: sortedDiagnostics.every((diagnostic) => diagnostic.severity !== 'error'),
    policy,
    diagnostics: sortedDiagnostics,
  };
}

export function applyCompositionPolicy(input: CompositionPolicyApplicationInput): CompositionPolicyApplicationResult {
  const validation = validateCompositionPolicy(input);
  if (!validation.ok) {
    return {
      ok: false,
      policy: validation.policy,
      graph: null,
      diagnostics: validation.diagnostics,
      policyEffects: [],
    };
  }

  const context = createValidatedPolicyContext(validation.policy, input.graph);
  const policyIdsByKey = new Map<CanonicalContributionKey, Set<string>>();
  const removedTargets = new Set(context.removalPolicyIdsByTarget.keys());
  const rendererOverrideSelections = selectRendererOverrides(validation.policy.operations, context.activeContributionsByKey);
  const overriddenRendererKeys = new Set(
    rendererOverrideSelections.flatMap((selection) => selection.overridden.map((candidate) => candidate.key)),
  );
  const pathAliases = collectSingleOperationByTarget(validation.policy.operations, 'pathAlias');

  const effects: CompositionPolicyEffect[] = [];
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const operation of validation.policy.operations) {
    if (operation.kind === 'hide') {
      effects.push({
        policyId: operation.id,
        kind: 'hide',
        target: operation.target,
        removed: operation.target,
      });
    }
    if (operation.kind === 'replace') {
      effects.push({
        policyId: operation.id,
        kind: 'replace',
        target: operation.target,
        replacement: operation.replacement,
      });
      addPolicyId(policyIdsByKey, operation.replacement, operation.id);
    }
    if (operation.kind === 'pathAlias') {
      const target = context.activeContributionsByKey.get(operation.target);
      effects.push({
        policyId: operation.id,
        kind: 'pathAlias',
        target: operation.target,
        originalPath: target?.declaredPath ?? '',
        effectivePath: operation.path,
      });
      addPolicyId(policyIdsByKey, operation.target, operation.id);
      if (target) diagnostics.push(makeRouteAliasDiagnostic(operation, target));
    }
    if (operation.kind === 'rendererOverride') {
      const selection = rendererOverrideSelections.find((entry) => entry.operation.id === operation.id);
      effects.push({
        policyId: operation.id,
        kind: 'rendererOverride',
        claim: operation.claim,
        selected: operation.use,
        overridden: selection?.overridden.map((candidate) => candidate.key).sort(compareStrings) ?? [],
      });
      addPolicyId(policyIdsByKey, operation.use, operation.id);
      if (selection) diagnostics.push(makeRendererOverrideDiagnostic(selection));
    }
    if (operation.kind === 'reorder') {
      const target = context.activeContributionsByKey.get(operation.target);
      effects.push({
        policyId: operation.id,
        kind: 'reorder',
        target: operation.target,
        collection: target?.kind ?? parseCanonicalContributionKey(operation.target)?.contributionKind ?? 'routes',
      });
      addPolicyId(policyIdsByKey, operation.target, operation.id);
    }
  }

  const activeOutputCandidates = input.graph.contributions
    .filter((candidate) => candidate.active)
    .filter((candidate) => !removedTargets.has(candidate.key))
    .filter((candidate) => !overriddenRendererKeys.has(candidate.key))
    .map((candidate) => applyCandidatePolicy(candidate, pathAliases, policyIdsByKey));

  const orderedContributions = orderAppliedCandidates(activeOutputCandidates, validation.policy.operations);
  const outputKeys = new Set(orderedContributions.map((candidate) => candidate.key));
  const outputReferences = (input.graph.references ?? [])
    .filter((reference) => outputKeys.has(reference.from) && outputKeys.has(reference.to))
    .sort(compareReferences);

  const outputGraph: AppliedCompositionPolicyGraph = {
    contributions: orderedContributions,
    references: outputReferences,
    order: summarizeOrder(orderedContributions),
    rendererClaimBindings: summarizeRendererClaimBindings(orderedContributions, rendererOverrideSelections),
  };

  const policyEffects = sortPolicyEffects(effects);
  const sortedDiagnostics = sortDiagnostics([...validation.diagnostics, ...diagnostics]);

  return {
    ok: sortedDiagnostics.every((diagnostic) => diagnostic.severity !== 'error'),
    policy: validation.policy,
    graph: outputGraph,
    diagnostics: sortedDiagnostics,
    policyEffects,
  };
}

function normalizePolicy(policy: CompositionPolicy | undefined): CompositionPolicy {
  return policy ?? defaultPolicy;
}

function buildContributionLookup(candidates: readonly CompositionPolicyCandidate[]): CandidateLookup {
  const lookup: CandidateLookup = new Map();
  for (const candidate of sortCandidates(candidates)) {
    if (!lookup.has(candidate.key)) lookup.set(candidate.key, candidate);
  }
  return lookup;
}

function validatePolicyOperationShapes(policy: CompositionPolicy): PolicyOperationShapeValidation {
  const operationsValue = (policy as { readonly operations?: unknown }).operations;
  if (!Array.isArray(operationsValue)) {
    return {
      operations: [],
      diagnostics: [
        makePolicyDiagnostic({
          policyId: 'policy.operations',
          target: 'policy.operations',
          reason: 'invalid-kind',
          details: {
            field: 'policy.operations',
            expected: 'array',
            received: valueType(operationsValue),
          },
        }),
      ],
    };
  }

  const operations: CompositionPolicyOperation[] = [];
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const [index, rawOperation] of operationsValue.entries()) {
    const shape = validatePolicyOperationShape(rawOperation, index);
    diagnostics.push(...shape.diagnostics);
    if (shape.operation) operations.push(shape.operation);
  }

  return { operations, diagnostics };
}

function validatePolicyOperationShape(
  rawOperation: unknown,
  index: number,
): { readonly operation?: CompositionPolicyOperation; readonly diagnostics: readonly WorkspaceDiagnostic[] } {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const fallbackPolicyId = `operation:${index}`;

  if (!isRecord(rawOperation)) {
    return {
      diagnostics: [
        makePolicyDiagnostic({
          policyId: fallbackPolicyId,
          target: fallbackPolicyId,
          reason: 'invalid-kind',
          details: {
            field: 'operation',
            expected: 'object',
            received: valueType(rawOperation),
          },
        }),
      ],
    };
  }

  const policyId = isNonEmptyString(rawOperation.id) ? rawOperation.id : fallbackPolicyId;
  const kind = rawOperation.kind;

  if (!isNonEmptyString(rawOperation.id)) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId,
        target: fallbackPolicyId,
        reason: 'invalid-kind',
        details: {
          field: 'id',
          expected: 'non-empty string',
          received: valueType(rawOperation.id),
        },
      }),
    );
  }

  if (!isNonEmptyString(kind) || !knownPolicyOperationKind(kind)) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId,
        target: fallbackPolicyId,
        reason: 'invalid-kind',
        details: {
          field: 'kind',
          expected: [...policyKindOrder],
          received: isNonEmptyString(kind) ? kind : valueType(kind),
        },
      }),
    );
    return { diagnostics };
  }

  if (kind === 'hide') {
    const target = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'target', diagnostics);
    return target && diagnostics.length === 0
      ? { operation: { id: policyId, kind, target }, diagnostics }
      : { diagnostics };
  }

  if (kind === 'replace') {
    const target = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'target', diagnostics);
    const replacement = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'replacement', diagnostics);
    return target && replacement && diagnostics.length === 0
      ? { operation: { id: policyId, kind, target, replacement }, diagnostics }
      : { diagnostics };
  }

  if (kind === 'pathAlias') {
    const target = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'target', diagnostics);
    const path = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'path', diagnostics);
    return target && path && diagnostics.length === 0
      ? { operation: { id: policyId, kind, target, path }, diagnostics }
      : { diagnostics };
  }

  if (kind === 'rendererOverride') {
    const claim = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'claim', diagnostics);
    const use = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'use', diagnostics);
    return claim && use && diagnostics.length === 0
      ? { operation: { id: policyId, kind, claim, use }, diagnostics }
      : { diagnostics };
  }

  const target = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'target', diagnostics);
  const position = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'position', diagnostics);
  if (position && !['first', 'last', 'before', 'after'].includes(position)) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId,
        target: target ?? fallbackPolicyId,
        reason: 'invalid-kind',
        details: {
          field: 'position',
          expected: ['after', 'before', 'first', 'last'],
          received: position,
        },
      }),
    );
  }

  if (position === 'before' || position === 'after') {
    const anchor = requireStringPolicyField(rawOperation, policyId, fallbackPolicyId, 'anchor', diagnostics);
    return target && anchor && diagnostics.length === 0
      ? { operation: { id: policyId, kind, target, position, anchor }, diagnostics }
      : { diagnostics };
  }

  return target && (position === 'first' || position === 'last') && diagnostics.length === 0
    ? { operation: { id: policyId, kind, target, position }, diagnostics }
    : { diagnostics };
}

function requireStringPolicyField(
  operation: Record<string, unknown>,
  policyId: string,
  fallbackTarget: string,
  field: string,
  diagnostics: WorkspaceDiagnostic[],
): string | null {
  const value = operation[field];
  if (typeof value === 'string' && value.length > 0) return value;

  diagnostics.push(
    makePolicyDiagnostic({
      policyId,
      target: typeof operation.target === 'string' && operation.target.length > 0 ? operation.target : fallbackTarget,
      reason: 'invalid-kind',
      details: {
        field,
        expected: 'non-empty string',
        received: valueType(value),
      },
    }),
  );
  return null;
}

function diagnoseOperationIds(operations: readonly CompositionPolicyOperation[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const operationsById = groupBy(operations, (operation) => operation.id);

  for (const [operationId, conflictingOperations] of operationsById) {
    if (conflictingOperations.length < 2) continue;
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: operationId,
        target: `operation:${operationId}`,
        reason: 'duplicate-operation-id',
      }),
    );
  }

  return diagnostics;
}

function diagnoseDuplicateOperationTargets(operations: readonly CompositionPolicyOperation[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];

  diagnostics.push(
    ...diagnoseDuplicateTargetForKind(operations, 'hide', 'duplicate-hide-target'),
    ...diagnoseDuplicateTargetForKind(operations, 'reorder', 'duplicate-reorder-target'),
    ...diagnoseDuplicateTargetForKind(operations, 'replace', 'duplicate-replace-target'),
    ...diagnoseDuplicateTargetForKind(operations, 'pathAlias', 'duplicate-path-alias-target'),
    ...diagnoseDuplicateTargetForKind(operations, 'rendererOverride', 'duplicate-renderer-override-claim'),
  );

  return diagnostics;
}

function diagnoseDuplicateTargetForKind<K extends PolicyOperationKind>(
  operations: readonly CompositionPolicyOperation[],
  kind: K,
  reason: string,
): WorkspaceDiagnostic[] {
  const matchingOperations = operations.filter((operation): operation is Extract<CompositionPolicyOperation, { readonly kind: K }> => operation.kind === kind);
  const operationsByTarget = groupBy(matchingOperations, (operation) => operationTarget(operation));
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const [target, conflictingOperations] of operationsByTarget) {
    if (conflictingOperations.length < 2) continue;
    const policyId = conflictingOperations.map((operation) => operation.id).sort(compareStrings)[1] ?? conflictingOperations[0]?.id ?? '';
    diagnostics.push(makePolicyDiagnostic({ policyId, target, reason }));
  }

  return diagnostics;
}

function diagnoseHideReplaceConflicts(operations: readonly CompositionPolicyOperation[]): WorkspaceDiagnostic[] {
  const hideTargets = new Set(operations.filter(isHideOperation).map((operation) => operation.target));
  const replaceTargets = new Set(operations.filter(isReplaceOperation).map((operation) => operation.target));
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const target of [...hideTargets].sort(compareStrings)) {
    if (!replaceTargets.has(target)) continue;
    const policyId = operations
      .filter((operation) => (operation.kind === 'hide' || operation.kind === 'replace') && operation.target === target)
      .map((operation) => operation.id)
      .sort(compareStrings)[0] ?? '';
    diagnostics.push(makePolicyDiagnostic({ policyId, target, reason: 'hide-replace-same-target' }));
  }

  return diagnostics;
}

function diagnoseOperationReferences(
  operations: readonly CompositionPolicyOperation[],
  contributionsByKey: CandidateLookup,
  activeContributionsByKey: CandidateLookup,
): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const operation of sortOperations(operations)) {
    if (!knownPolicyOperationKind(operation.kind)) {
      diagnostics.push(makePolicyDiagnostic({ policyId: operation.id, target: operationTarget(operation), reason: 'invalid-kind' }));
      continue;
    }

    if (operation.kind === 'hide') {
      const target = diagnoseCandidateReference(operation.id, operation.target, contributionsByKey, activeContributionsByKey);
      diagnostics.push(...target.diagnostics);
    }

    if (operation.kind === 'reorder') {
      const target = diagnoseCandidateReference(operation.id, operation.target, contributionsByKey, activeContributionsByKey, orderedContributionKinds);
      diagnostics.push(...target.diagnostics);
      if (operation.position === 'before' || operation.position === 'after') {
        const anchor = diagnoseCandidateReference(operation.id, operation.anchor, contributionsByKey, activeContributionsByKey, orderedContributionKinds);
        diagnostics.push(...anchor.diagnostics);
        if (target.candidate && anchor.candidate && orderGroupFor(target.candidate) !== orderGroupFor(anchor.candidate)) {
          diagnostics.push(
            makePolicyDiagnostic({
              policyId: operation.id,
              target: operation.anchor,
              reason: 'invalid-kind',
              subjects: [subjectForCandidate(target.candidate), subjectForCandidate(anchor.candidate)],
            }),
          );
        }
      }
    }

    if (operation.kind === 'replace') {
      const target = diagnoseCandidateReference(operation.id, operation.target, contributionsByKey, activeContributionsByKey);
      const replacement = diagnoseCandidateReference(operation.id, operation.replacement, contributionsByKey, activeContributionsByKey);
      diagnostics.push(...target.diagnostics, ...replacement.diagnostics);
      if (target.candidate && replacement.candidate && target.candidate.kind !== replacement.candidate.kind) {
        diagnostics.push(
          makePolicyDiagnostic({
            policyId: operation.id,
            target: operation.target,
            reason: 'invalid-kind',
            use: operation.replacement,
            subjects: [subjectForCandidate(target.candidate), subjectForCandidate(replacement.candidate)],
          }),
        );
      }
      if (replacement.candidate && contributionKindRequiresRenderHandle(replacement.candidate.kind) && !replacement.candidate.renderHandle) {
        diagnostics.push(
          makePolicyDiagnostic({
            policyId: operation.id,
            target: operation.target,
            reason: 'missing-render-handle',
            use: operation.replacement,
            subjects: [subjectForCandidate(replacement.candidate)],
          }),
        );
      }
    }

    if (operation.kind === 'pathAlias') {
      const target = diagnoseCandidateReference(operation.id, operation.target, contributionsByKey, activeContributionsByKey, new Set<ContributionKind>(['routes']));
      diagnostics.push(...target.diagnostics);
      if (!isValidRoutePath(operation.path)) {
        diagnostics.push(
          makePolicyDiagnostic({
            policyId: operation.id,
            target: operation.target,
            reason: 'invalid-kind',
            details: { path: operation.path },
            subjects: target.candidate ? [subjectForCandidate(target.candidate)] : [],
          }),
        );
      }
    }

    if (operation.kind === 'rendererOverride') {
      diagnostics.push(...diagnoseRendererOverride(operation, contributionsByKey, activeContributionsByKey));
    }
  }

  return diagnostics;
}

function diagnoseCandidateReference(
  policyId: string,
  target: CanonicalContributionKey,
  contributionsByKey: CandidateLookup,
  activeContributionsByKey: CandidateLookup,
  allowedKinds?: ReadonlySet<ContributionKind>,
): { readonly candidate?: CompositionPolicyCandidate; readonly diagnostics: readonly WorkspaceDiagnostic[] } {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const parsedTarget = parseCanonicalContributionKey(target);
  if (!parsedTarget) {
    diagnostics.push(makePolicyDiagnostic({ policyId, target, reason: 'invalid-kind' }));
    return { diagnostics };
  }

  const declaredCandidate = contributionsByKey.get(target);
  if (!declaredCandidate) {
    diagnostics.push(makePolicyDiagnostic({ policyId, target, reason: 'missing-target' }));
    return { diagnostics };
  }

  if (!declaredCandidate.active) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId,
        target,
        reason: 'inactive-target',
        subjects: [subjectForCandidate(declaredCandidate)],
      }),
    );
    return { candidate: declaredCandidate, diagnostics };
  }

  const activeCandidate = activeContributionsByKey.get(target) ?? declaredCandidate;
  if (allowedKinds && !allowedKinds.has(activeCandidate.kind)) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId,
        target,
        reason: 'invalid-kind',
        subjects: [subjectForCandidate(activeCandidate)],
      }),
    );
  }

  return { candidate: activeCandidate, diagnostics };
}

function diagnoseRendererOverride(
  operation: Extract<CompositionPolicyOperation, { readonly kind: 'rendererOverride' }>,
  contributionsByKey: CandidateLookup,
  activeContributionsByKey: CandidateLookup,
): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const parsedClaim = parseRendererClaim(operation.claim);

  if (!parsedClaim) {
    diagnostics.push(makePolicyDiagnostic({ policyId: operation.id, target: operation.claim, reason: 'invalid-kind' }));
    return diagnostics;
  }

  if (parsedClaim.kind === 'message' && (parsedClaim.value === 'assistant-text' || parsedClaim.value === 'user-text')) {
    diagnostics.push(makePolicyDiagnostic({ policyId: operation.id, target: operation.claim, reason: 'default-renderer-protected' }));
    return diagnostics;
  }

  const declaredClaimCandidates = [...contributionsByKey.values()].filter((candidate) => candidate.rendererClaim === operation.claim);
  const activeClaimCandidates = declaredClaimCandidates.filter((candidate) => candidate.active);
  if (declaredClaimCandidates.length === 0) {
    diagnostics.push(makePolicyDiagnostic({ policyId: operation.id, target: operation.claim, reason: 'missing-target' }));
  } else if (activeClaimCandidates.length === 0) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: operation.id,
        target: operation.claim,
        reason: 'inactive-target',
        subjects: declaredClaimCandidates.map(subjectForCandidate),
      }),
    );
  }

  const useCandidate = contributionsByKey.get(operation.use);
  if (!useCandidate) {
    diagnostics.push(makePolicyDiagnostic({ policyId: operation.id, target: operation.claim, reason: 'missing-use', use: operation.use }));
    return diagnostics;
  }

  if (!useCandidate.active) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: operation.id,
        target: operation.claim,
        reason: 'inactive-use',
        use: operation.use,
        subjects: [subjectForCandidate(useCandidate)],
      }),
    );
    return diagnostics;
  }

  if (!rendererContributionKinds.has(useCandidate.kind) || useCandidate.rendererClaim !== operation.claim) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: operation.id,
        target: operation.claim,
        reason: 'invalid-use-kind',
        use: operation.use,
        subjects: [subjectForCandidate(useCandidate)],
      }),
    );
  }

  if (rendererContributionKinds.has(useCandidate.kind) && useCandidate.rendererClaim === operation.claim && !useCandidate.renderHandle) {
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: operation.id,
        target: operation.claim,
        reason: 'missing-render-handle',
        use: operation.use,
        subjects: [subjectForCandidate(useCandidate)],
      }),
    );
  }

  return diagnostics;
}

function diagnoseReplacementCycles(
  operations: readonly CompositionPolicyOperation[],
  activeContributionsByKey: CandidateLookup,
): WorkspaceDiagnostic[] {
  const replaceOperations = operations.filter(isReplaceOperation);
  const edges = new Map<CanonicalContributionKey, CanonicalContributionKey>();
  const operationByTarget = new Map<CanonicalContributionKey, string>();

  for (const operation of replaceOperations) {
    if (!activeContributionsByKey.has(operation.target) || !activeContributionsByKey.has(operation.replacement)) continue;
    edges.set(operation.target, operation.replacement);
    operationByTarget.set(operation.target, operation.id);
  }

  const cycles = findSingleEdgeCycles(edges);
  return cycles.map((cycle) => {
    const policyId = cycle.map((target) => operationByTarget.get(target) ?? '').sort(compareStrings)[0] ?? '';
    const target = cycle.sort(compareStrings)[0] ?? '';
    return makePolicyDiagnostic({ policyId, target, reason: 'replace-cycle' });
  });
}

function diagnosePolicyCreatedDanglingReferences(
  operations: readonly CompositionPolicyOperation[],
  references: readonly CompositionPolicyReference[],
  activeContributionsByKey: CandidateLookup,
): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const removalPolicyIdsByTarget = collectRemovalPolicyIds(operations, activeContributionsByKey);

  for (const operation of sortOperations(operations)) {
    const referencedTargets = operationReferencedTargets(operation);
    for (const target of referencedTargets) {
      const removalPolicyId = removalPolicyIdsByTarget.get(target);
      if (!removalPolicyId) continue;
      if (removalPolicyId === operation.id && (operation.kind === 'hide' || operation.kind === 'replace') && operation.target === target) continue;
      diagnostics.push(makePolicyDiagnostic({ policyId: removalPolicyId, target, reason: 'policy-created-dangling-reference' }));
    }
  }

  for (const reference of [...references].sort(compareReferences)) {
    if (!activeContributionsByKey.has(reference.from) || removalPolicyIdsByTarget.has(reference.from)) continue;
    const removalPolicyId = removalPolicyIdsByTarget.get(reference.to);
    if (!removalPolicyId) continue;
    const subjects = [activeContributionsByKey.get(reference.from), activeContributionsByKey.get(reference.to)]
      .filter((candidate): candidate is CompositionPolicyCandidate => Boolean(candidate))
      .map(subjectForCandidate);
    diagnostics.push(
      makePolicyDiagnostic({
        policyId: removalPolicyId,
        target: reference.to,
        reason: 'policy-created-dangling-reference',
        details: { from: reference.from, field: reference.field },
        subjects,
      }),
    );
  }

  return diagnostics;
}

function diagnoseReorderCycles(
  operations: readonly CompositionPolicyOperation[],
  activeContributionsByKey: CandidateLookup,
): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const activeCandidatesByOrderGroup = groupBy([...activeContributionsByKey.values()], orderGroupFor);

  for (const [orderGroup, candidates] of activeCandidatesByOrderGroup) {
    const candidateKeys = new Set(candidates.map((candidate) => candidate.key));
    const reorderOperations = operations.filter((operation): operation is Extract<CompositionPolicyOperation, { readonly kind: 'reorder' }> => {
      if (operation.kind !== 'reorder') return false;
      const target = activeContributionsByKey.get(operation.target);
      return Boolean(target && orderGroupFor(target) === orderGroup);
    });
    const edges = reorderEdgesForGroup(reorderOperations, candidateKeys, activeContributionsByKey);
    const cycles = findGraphCycles(edges);
    for (const cycle of cycles) {
      const policyId = reorderOperations
        .filter((operation) => cycle.includes(operation.target))
        .map((operation) => operation.id)
        .sort(compareStrings)[0] ?? '';
      const target = cycle.sort(compareStrings)[0] ?? '';
      diagnostics.push(makePolicyDiagnostic({ policyId, target, reason: 'reorder-cycle' }));
    }
  }

  return diagnostics;
}

function createValidatedPolicyContext(policy: CompositionPolicy, graph: CompositionPolicyGraph): ValidatedPolicyContext {
  const contributionsByKey = buildContributionLookup(graph.contributions);
  const activeContributionsByKey = buildContributionLookup(graph.contributions.filter((candidate) => candidate.active));
  return {
    policy,
    contributionsByKey,
    activeContributionsByKey,
    removalPolicyIdsByTarget: collectRemovalPolicyIds(policy.operations, activeContributionsByKey),
  };
}

function collectRemovalPolicyIds(
  operations: readonly CompositionPolicyOperation[],
  activeContributionsByKey: CandidateLookup,
): Map<CanonicalContributionKey, string> {
  const removalPolicyIdsByTarget = new Map<CanonicalContributionKey, string>();
  for (const operation of sortOperations(operations)) {
    if ((operation.kind === 'hide' || operation.kind === 'replace') && activeContributionsByKey.has(operation.target)) {
      removalPolicyIdsByTarget.set(operation.target, operation.id);
    }
  }
  return removalPolicyIdsByTarget;
}

function operationReferencedTargets(operation: CompositionPolicyOperation): readonly CanonicalContributionKey[] {
  if (operation.kind === 'hide') return [operation.target];
  if (operation.kind === 'replace') return [operation.target, operation.replacement];
  if (operation.kind === 'pathAlias') return [operation.target];
  if (operation.kind === 'rendererOverride') return [operation.use];
  if (operation.kind === 'reorder') {
    return operation.position === 'before' || operation.position === 'after' ? [operation.target, operation.anchor] : [operation.target];
  }
  return [];
}

function collectSingleOperationByTarget<K extends 'pathAlias'>(
  operations: readonly CompositionPolicyOperation[],
  kind: K,
): Map<CanonicalContributionKey, Extract<CompositionPolicyOperation, { readonly kind: K }>> {
  const result = new Map<CanonicalContributionKey, Extract<CompositionPolicyOperation, { readonly kind: K }>>();
  for (const operation of operations) {
    if (operation.kind === kind) result.set(operation.target, operation as Extract<CompositionPolicyOperation, { readonly kind: K }>);
  }
  return result;
}

function selectRendererOverrides(
  operations: readonly CompositionPolicyOperation[],
  activeContributionsByKey: CandidateLookup,
): readonly RendererOverrideSelection[] {
  const selections: RendererOverrideSelection[] = [];
  const activeCandidates = [...activeContributionsByKey.values()];

  for (const operation of sortOperations(operations)) {
    if (operation.kind !== 'rendererOverride') continue;
    const selected = activeContributionsByKey.get(operation.use);
    if (!selected) continue;
    const overridden = activeCandidates
      .filter((candidate) => candidate.rendererClaim === operation.claim && candidate.key !== operation.use)
      .sort(compareCandidates);
    selections.push({ operation, selected, overridden });
  }

  return selections;
}

function applyCandidatePolicy(
  candidate: CompositionPolicyCandidate,
  pathAliases: ReadonlyMap<CanonicalContributionKey, Extract<CompositionPolicyOperation, { readonly kind: 'pathAlias' }>>,
  policyIdsByKey: ReadonlyMap<CanonicalContributionKey, ReadonlySet<string>>,
): AppliedCompositionPolicyCandidate {
  const pathAlias = pathAliases.get(candidate.key);
  const effectivePath = candidate.kind === 'routes' ? pathAlias?.path ?? candidate.declaredPath : undefined;
  const policyIds = [...(policyIdsByKey.get(candidate.key) ?? [])].sort(compareStrings);

  return {
    ...candidate,
    ...(effectivePath ? { effectivePath } : {}),
    policyIds,
  };
}

function orderAppliedCandidates(
  candidates: readonly AppliedCompositionPolicyCandidate[],
  operations: readonly CompositionPolicyOperation[],
): readonly AppliedCompositionPolicyCandidate[] {
  const candidatesByGroup = groupBy(candidates, orderGroupFor);
  const ordered: AppliedCompositionPolicyCandidate[] = [];

  for (const [orderGroup, groupCandidates] of [...candidatesByGroup.entries()].sort(([left], [right]) => compareStrings(left, right))) {
    const candidateKeys = new Set(groupCandidates.map((candidate) => candidate.key));
    const reorderOperations = operations.filter((operation): operation is Extract<CompositionPolicyOperation, { readonly kind: 'reorder' }> => {
      if (operation.kind !== 'reorder') return false;
      const target = groupCandidates.find((candidate) => candidate.key === operation.target);
      return Boolean(target && orderGroupFor(target) === orderGroup);
    });
    const sortedGroup = orderedContributionKinds.has(groupCandidates[0]?.kind ?? 'routes')
      ? topologicalOrder(groupCandidates, reorderEdgesForGroup(reorderOperations, candidateKeys, buildContributionLookup(groupCandidates)))
      : sortAppliedCandidates(groupCandidates);
    ordered.push(...sortedGroup);
  }

  const orderIndexByKey = new Map(ordered.map((candidate, index) => [candidate.key, index]));
  return [...ordered].sort((left, right) => {
    const kindComparison = compareNumbers(contributionKindOrder.indexOf(left.kind), contributionKindOrder.indexOf(right.kind));
    if (kindComparison !== 0) return kindComparison;
    const groupComparison = compareStrings(orderGroupFor(left), orderGroupFor(right));
    if (groupComparison !== 0) return groupComparison;
    return compareNumbers(orderIndexByKey.get(left.key) ?? 0, orderIndexByKey.get(right.key) ?? 0);
  });
}

function reorderEdgesForGroup(
  operations: readonly Extract<CompositionPolicyOperation, { readonly kind: 'reorder' }>[],
  candidateKeys: ReadonlySet<CanonicalContributionKey>,
  activeContributionsByKey: CandidateLookup,
): Map<CanonicalContributionKey, Set<CanonicalContributionKey>> {
  const edges = new Map<CanonicalContributionKey, Set<CanonicalContributionKey>>();
  const keys = [...candidateKeys].sort(compareStrings);

  for (const key of keys) edges.set(key, new Set());

  for (const operation of operations) {
    if (!candidateKeys.has(operation.target)) continue;
    if (operation.position === 'first') {
      for (const key of keys) {
        if (key !== operation.target) addEdge(edges, operation.target, key);
      }
    } else if (operation.position === 'last') {
      for (const key of keys) {
        if (key !== operation.target) addEdge(edges, key, operation.target);
      }
    } else if ('anchor' in operation && candidateKeys.has(operation.anchor)) {
      const target = activeContributionsByKey.get(operation.target);
      const anchor = activeContributionsByKey.get(operation.anchor);
      if (!target || !anchor || orderGroupFor(target) !== orderGroupFor(anchor)) continue;
      if (operation.position === 'before') addEdge(edges, operation.target, operation.anchor);
      if (operation.position === 'after') addEdge(edges, operation.anchor, operation.target);
    }
  }

  return edges;
}

function topologicalOrder<T extends AppliedCompositionPolicyCandidate>(
  candidates: readonly T[],
  edges: ReadonlyMap<CanonicalContributionKey, ReadonlySet<CanonicalContributionKey>>,
): readonly T[] {
  const candidateByKey = new Map(candidates.map((candidate) => [candidate.key, candidate]));
  const remaining = new Set(candidateByKey.keys());
  const incomingCount = new Map<CanonicalContributionKey, number>();

  for (const key of remaining) incomingCount.set(key, 0);
  for (const [from, targets] of edges) {
    if (!remaining.has(from)) continue;
    for (const target of targets) {
      if (remaining.has(target)) incomingCount.set(target, (incomingCount.get(target) ?? 0) + 1);
    }
  }

  const ordered: T[] = [];
  while (remaining.size > 0) {
    const ready = [...remaining].filter((key) => (incomingCount.get(key) ?? 0) === 0).sort(compareStrings);
    const next = ready[0];
    if (!next) break;
    remaining.delete(next);
    const candidate = candidateByKey.get(next);
    if (candidate) ordered.push(candidate);
    for (const target of edges.get(next) ?? []) {
      incomingCount.set(target, (incomingCount.get(target) ?? 0) - 1);
    }
  }

  return ordered.length === candidates.length ? ordered : sortAppliedCandidates(candidates);
}

function summarizeOrder(candidates: readonly AppliedCompositionPolicyCandidate[]): readonly AppliedCompositionPolicyOrderEntry[] {
  const entries: AppliedCompositionPolicyOrderEntry[] = [];
  const candidatesByGroup = groupBy(candidates, orderGroupFor);

  for (const [orderGroup, groupCandidates] of [...candidatesByGroup.entries()].sort(([left], [right]) => compareStrings(left, right))) {
    entries.push({
      orderGroup,
      keys: groupCandidates.map((candidate) => candidate.key),
    });
  }

  return entries;
}

function summarizeRendererClaimBindings(
  candidates: readonly AppliedCompositionPolicyCandidate[],
  selections: readonly RendererOverrideSelection[],
): readonly AppliedCompositionPolicyRendererClaimBinding[] {
  const bindings: AppliedCompositionPolicyRendererClaimBinding[] = [];
  const selectionByClaim = new Map(selections.map((selection) => [selection.operation.claim, selection]));

  for (const candidate of candidates) {
    if (!candidate.rendererClaim || !rendererContributionKinds.has(candidate.kind)) continue;
    const parsedClaim = parseRendererClaim(candidate.rendererClaim);
    if (!parsedClaim) continue;
    const selection = selectionByClaim.get(candidate.rendererClaim);
    const isSelectedOverride = selection?.selected.key === candidate.key;
    const binding: AppliedCompositionPolicyRendererClaimBinding = {
      claim: candidate.rendererClaim,
      rendererKind: parsedClaim.kind,
      selected: candidate.key,
      overridden: isSelectedOverride ? selection.overridden.map((entry) => entry.key).sort(compareStrings) : [],
      ...(isSelectedOverride ? { policyId: selection.operation.id } : {}),
    };
    bindings.push(binding);
  }

  return bindings.sort((left, right) =>
    compareStrings([left.claim, left.selected, left.policyId ?? ''].join('\u0000'), [right.claim, right.selected, right.policyId ?? ''].join('\u0000')),
  );
}

function findSingleEdgeCycles(edges: ReadonlyMap<CanonicalContributionKey, CanonicalContributionKey>): readonly CanonicalContributionKey[][] {
  const cycles: CanonicalContributionKey[][] = [];
  const seenCycleKeys = new Set<string>();

  for (const start of [...edges.keys()].sort(compareStrings)) {
    const path: CanonicalContributionKey[] = [];
    const pathIndexes = new Map<CanonicalContributionKey, number>();
    let current: CanonicalContributionKey | undefined = start;

    while (current && edges.has(current)) {
      const existingIndex = pathIndexes.get(current);
      if (existingIndex !== undefined) {
        const cycle = path.slice(existingIndex);
        const cycleKey = cycle.slice().sort(compareStrings).join('\u0000');
        if (!seenCycleKeys.has(cycleKey)) {
          seenCycleKeys.add(cycleKey);
          cycles.push(cycle);
        }
        break;
      }
      pathIndexes.set(current, path.length);
      path.push(current);
      current = edges.get(current);
    }
  }

  return cycles.sort((left, right) => compareStrings(left.join('\u0000'), right.join('\u0000')));
}

function findGraphCycles(edges: ReadonlyMap<CanonicalContributionKey, ReadonlySet<CanonicalContributionKey>>): readonly CanonicalContributionKey[][] {
  const cycles: CanonicalContributionKey[][] = [];
  const seenCycleKeys = new Set<string>();

  for (const start of [...edges.keys()].sort(compareStrings)) {
    visitGraphCycle(start, edges, [], new Set(), cycles, seenCycleKeys);
  }

  return cycles.sort((left, right) => compareStrings(left.join('\u0000'), right.join('\u0000')));
}

function visitGraphCycle(
  current: CanonicalContributionKey,
  edges: ReadonlyMap<CanonicalContributionKey, ReadonlySet<CanonicalContributionKey>>,
  path: readonly CanonicalContributionKey[],
  visited: ReadonlySet<CanonicalContributionKey>,
  cycles: CanonicalContributionKey[][],
  seenCycleKeys: Set<string>,
): void {
  const existingIndex = path.indexOf(current);
  if (existingIndex >= 0) {
    const cycle = path.slice(existingIndex);
    const cycleKey = cycle.slice().sort(compareStrings).join('\u0000');
    if (!seenCycleKeys.has(cycleKey)) {
      seenCycleKeys.add(cycleKey);
      cycles.push([...cycle]);
    }
    return;
  }
  if (visited.has(current)) return;

  const nextVisited = new Set(visited);
  nextVisited.add(current);
  const nextPath = [...path, current];
  for (const target of [...(edges.get(current) ?? [])].sort(compareStrings)) {
    visitGraphCycle(target, edges, nextPath, nextVisited, cycles, seenCycleKeys);
  }
}

function addEdge(
  edges: Map<CanonicalContributionKey, Set<CanonicalContributionKey>>,
  from: CanonicalContributionKey,
  to: CanonicalContributionKey,
): void {
  const targets = edges.get(from);
  if (targets) {
    targets.add(to);
  } else {
    edges.set(from, new Set([to]));
  }
}

function addPolicyId(
  policyIdsByKey: Map<CanonicalContributionKey, Set<string>>,
  key: CanonicalContributionKey,
  policyId: string,
): void {
  const policyIds = policyIdsByKey.get(key);
  if (policyIds) {
    policyIds.add(policyId);
  } else {
    policyIdsByKey.set(key, new Set([policyId]));
  }
}

function makePolicyDiagnostic(input: {
  readonly policyId: string;
  readonly target: string;
  readonly reason: string;
  readonly use?: CanonicalContributionKey;
  readonly details?: CompositionJsonObject;
  readonly subjects?: readonly WorkspaceDiagnostic['subjects'][number][];
}): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: 'WCP-POLICY-001',
    severity: 'error',
    category: 'policy',
    subjects: input.subjects ?? [],
    details: {
      policyId: input.policyId,
      target: input.target,
      reason: input.reason,
      ...(input.use ? { use: input.use } : {}),
      ...(input.details ?? {}),
    },
    decisionIds: ['WCP-ADR-010', 'WCP-ADR-015'],
    message: `Composition policy operation '${input.policyId}' is invalid: ${input.reason}.`,
  });
}

function makeVersionDiagnostic(input: {
  readonly field: string;
  readonly received: string;
  readonly supported: readonly string[];
}): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: 'WCP-VERSION-005',
    severity: 'error',
    category: 'version',
    subjects: [{ ownerKind: 'host' }],
    details: {
      field: input.field,
      received: input.received,
      supported: input.supported,
    },
    decisionIds: ['WCP-ADR-010', 'WCP-ADR-015'],
    message: `Composition policy schema version '${input.received}' is not supported.`,
  });
}

function makeRouteAliasDiagnostic(
  operation: Extract<CompositionPolicyOperation, { readonly kind: 'pathAlias' }>,
  target: CompositionPolicyCandidate,
): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: 'WCP-ROUTE-003',
    severity: 'info',
    category: 'route',
    subjects: [subjectForCandidate(target)],
    details: {
      originalPath: target.declaredPath ?? '',
      aliasedPath: operation.path,
      policyId: operation.id,
      owner: subjectForCandidate(target) as CompositionJsonObject,
    },
    decisionIds: ['WCP-ADR-010', 'WCP-ADR-015'],
    message: `Route '${target.key}' uses explicit path alias '${operation.path}'.`,
  });
}

function makeRendererOverrideDiagnostic(selection: RendererOverrideSelection): WorkspaceDiagnostic {
  return makeDiagnostic({
    code: 'WCP-RENDERER-004',
    severity: 'info',
    category: 'renderer',
    subjects: [subjectForCandidate(selection.selected), ...selection.overridden.map(subjectForCandidate)],
    details: {
      rendererClaim: selection.operation.claim,
      selectedOwner: subjectForCandidate(selection.selected) as CompositionJsonObject,
      overriddenOwners: selection.overridden.map((candidate) => subjectForCandidate(candidate) as CompositionJsonObject),
      policyId: selection.operation.id,
    },
    decisionIds: ['WCP-ADR-010', 'WCP-ADR-015'],
    message: `Renderer claim '${selection.operation.claim}' uses explicit policy override '${selection.operation.id}'.`,
  });
}

function makeDiagnostic(input: {
  readonly code: string;
  readonly severity: WorkspaceDiagnostic['severity'];
  readonly category: WorkspaceDiagnostic['category'];
  readonly subjects: readonly WorkspaceDiagnostic['subjects'][number][];
  readonly details: CompositionJsonObject;
  readonly decisionIds: readonly string[];
  readonly message: string;
}): WorkspaceDiagnostic {
  return {
    diagnosticSchemaVersion: '0.1',
    code: input.code,
    severity: input.severity,
    origin: 'composer',
    category: input.category,
    subjects: sortSubjects(input.subjects),
    details: sortJsonObject(input.details),
    decisionIds: [...input.decisionIds].sort(compareStrings),
    docsAnchor: 'diagnostic-code-registry',
    message: input.message,
  };
}

function subjectForCandidate(candidate: CompositionPolicyCandidate): WorkspaceDiagnostic['subjects'][number] {
  return removeUndefined({
    ownerKind: candidate.owner.ownerKind,
    ownerId: candidate.owner.ownerId,
    packageId: candidate.owner.packageId,
    contributionKind: candidate.kind,
    localId: candidate.localId,
    canonicalKey: candidate.key,
    routePath: candidate.declaredPath,
    rendererClaim: candidate.rendererClaim,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function operationTarget(operation: CompositionPolicyOperation): string {
  if (operation.kind === 'rendererOverride') return operation.claim;
  return operation.target;
}

function orderGroupFor(candidate: Pick<CompositionPolicyCandidate, 'kind' | 'orderGroup'>): string {
  return candidate.orderGroup ?? candidate.kind;
}

function knownPolicyOperationKind(kind: string): kind is PolicyOperationKind {
  return policyKindOrder.includes(kind as PolicyOperationKind);
}

function contributionKindRequiresRenderHandle(kind: ContributionKind): boolean {
  return kind !== 'sidebar-items';
}

function isHideOperation(operation: CompositionPolicyOperation): operation is Extract<CompositionPolicyOperation, { readonly kind: 'hide' }> {
  return operation.kind === 'hide';
}

function isReplaceOperation(operation: CompositionPolicyOperation): operation is Extract<CompositionPolicyOperation, { readonly kind: 'replace' }> {
  return operation.kind === 'replace';
}

function sortOperations<T extends CompositionPolicyOperation>(operations: readonly T[]): T[] {
  return [...operations].sort((left, right) =>
    compareStrings(
      [policyKindOrder.indexOf(left.kind), operationTarget(left), left.id].join('\u0000'),
      [policyKindOrder.indexOf(right.kind), operationTarget(right), right.id].join('\u0000'),
    ),
  );
}

function sortCandidates<T extends CompositionPolicyCandidate>(candidates: readonly T[]): T[] {
  return [...candidates].sort(compareCandidates);
}

function sortAppliedCandidates<T extends AppliedCompositionPolicyCandidate>(candidates: readonly T[]): T[] {
  return [...candidates].sort(compareCandidates);
}

function compareCandidates(left: CompositionPolicyCandidate, right: CompositionPolicyCandidate): number {
  return compareStrings(
    [contributionKindOrder.indexOf(left.kind), orderGroupFor(left), left.key].join('\u0000'),
    [contributionKindOrder.indexOf(right.kind), orderGroupFor(right), right.key].join('\u0000'),
  );
}

function sortPolicyEffects<T extends CompositionPolicyEffect>(effects: readonly T[]): T[] {
  return [...effects].sort((left, right) =>
    compareStrings(
      [policyKindOrder.indexOf(left.kind), effectTarget(left), left.policyId].join('\u0000'),
      [policyKindOrder.indexOf(right.kind), effectTarget(right), right.policyId].join('\u0000'),
    ),
  );
}

function effectTarget(effect: CompositionPolicyEffect): string {
  return effect.kind === 'rendererOverride' ? effect.claim : effect.target;
}

function sortSubjects<T extends WorkspaceDiagnostic['subjects'][number]>(subjects: readonly T[]): T[] {
  return [...subjects].sort((left, right) => compareStrings(stableStringify(left), stableStringify(right)));
}

function sortDiagnostics<T extends WorkspaceDiagnostic>(diagnostics: readonly T[]): T[] {
  const seen = new Set<string>();
  const sorted = [...diagnostics].sort((left, right) =>
    compareStrings(
      [severityOrder(left.severity), left.category, left.code, stableStringify(left.details), stableStringify(left.subjects), left.docsAnchor].join(
        '\u0000',
      ),
      [severityOrder(right.severity), right.category, right.code, stableStringify(right.details), stableStringify(right.subjects), right.docsAnchor].join(
        '\u0000',
      ),
    ),
  );
  return sorted.filter((diagnostic) => {
    const key = stableStringify({ ...diagnostic, message: undefined });
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function severityOrder(severity: WorkspaceDiagnostic['severity']): number {
  if (severity === 'error') return 0;
  if (severity === 'warning') return 1;
  return 2;
}

function sortJsonObject<T extends CompositionJsonObject>(value: T): T {
  return JSON.parse(stableStringify(value)) as T;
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

function compareReferences(left: CompositionPolicyReference, right: CompositionPolicyReference): number {
  return compareStrings([left.from, left.to, left.field].join('\u0000'), [right.from, right.to, right.field].join('\u0000'));
}

function stringifyReceived(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  return String(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function valueType(value: unknown): string {
  if (Array.isArray(value)) return 'array';
  if (value === null) return 'null';
  return typeof value;
}

function stableStringify(value: unknown): string {
  if (value === undefined) return '"__undefined__"';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function removeUndefined(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined));
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareNumbers(left: number, right: number): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
