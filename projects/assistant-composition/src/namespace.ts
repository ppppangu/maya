import type {
  BuiltinContributionSet,
  CanonicalContributionKey,
  ContributionKind,
  ContributionOwner,
  RendererClaim,
  RoutePath,
  WorkspaceContributions,
} from './contributions.ts';
import type { WorkspaceDiagnostic } from './diagnostics.ts';
import type { CompositionJsonObject } from './json.ts';
import type { ResolvedModuleInstance } from './runtime.ts';

export type RendererClaimKind = 'message' | 'tool' | 'activity';

export interface CanonicalContributionKeyParts {
  readonly ownerId: string;
  readonly contributionKind: ContributionKind;
  readonly localId: string;
}

export interface RendererClaimParts {
  readonly kind: RendererClaimKind;
  readonly value: string;
}

export interface WorkspaceNamespaceValidationInput {
  readonly builtins?: readonly BuiltinContributionSet[];
  readonly modules?: readonly ResolvedModuleInstance[];
}

export interface WorkspaceNamespaceValidationResult {
  readonly ok: boolean;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

interface ContributionCollectionSpec {
  readonly property: keyof WorkspaceContributions;
  readonly kind: ContributionKind;
  readonly rendererClaimKind?: RendererClaimKind;
}

interface DeclaredContribution {
  readonly owner: ContributionOwner;
  readonly contributionKind: ContributionKind;
  readonly localId: string;
  readonly canonicalKey: CanonicalContributionKey;
  readonly routePath?: RoutePath;
  readonly rendererClaim?: RendererClaim;
  readonly expectedRendererClaimKind?: RendererClaimKind;
}

type OwnerReference = CompositionJsonObject & {
  readonly ownerKind: 'module' | 'builtin';
  readonly ownerId: string;
  readonly packageId?: string;
  readonly canonicalKey?: CanonicalContributionKey;
};

const contributionCollections: readonly ContributionCollectionSpec[] = [
  { property: 'routes', kind: 'routes' },
  { property: 'sidebarItems', kind: 'sidebar-items' },
  { property: 'configurationSurfaces', kind: 'configuration-surfaces' },
  { property: 'integrationSurfaces', kind: 'integration-surfaces' },
  { property: 'messageRenderers', kind: 'message-renderers', rendererClaimKind: 'message' },
  { property: 'messageAppenders', kind: 'message-appenders' },
  { property: 'toolRenderers', kind: 'tool-renderers', rendererClaimKind: 'tool' },
  { property: 'activityRenderers', kind: 'activity-renderers', rendererClaimKind: 'activity' },
  { property: 'fallbackSurfaces', kind: 'fallback-surfaces' },
];

const contributionKindSet = new Set<ContributionKind>(contributionCollections.map((spec) => spec.kind));
const rendererClaimKindSet = new Set<RendererClaimKind>(['message', 'tool', 'activity']);

export function formatCanonicalContributionKey(parts: CanonicalContributionKeyParts): CanonicalContributionKey {
  return `${parts.ownerId}:${parts.contributionKind}/${parts.localId}`;
}

export function parseCanonicalContributionKey(value: string): CanonicalContributionKeyParts | null {
  const match = /^([^:/]+):([^:/]+)\/(.+)$/.exec(value);
  if (!match) return null;
  const [, ownerId, contributionKind, localId] = match;
  if (!isValidOwnerId(ownerId)) return null;
  if (!contributionKindSet.has(contributionKind as ContributionKind)) return null;
  if (!isValidLocalId(localId)) return null;
  return { ownerId, contributionKind: contributionKind as ContributionKind, localId };
}

export function isValidInstanceId(value: string): boolean {
  return isValidOwnerIdGrammar(value) && !value.startsWith('builtin-');
}

export function isValidBuiltinOwnerId(value: string): boolean {
  return /^builtin-[a-z0-9][a-z0-9-]{0,55}$/.test(value);
}

export function isValidLocalId(value: string): boolean {
  return /^[a-z0-9][a-z0-9.-]{0,79}$/.test(value);
}

export function isValidRoutePath(value: string): boolean {
  return routePathInvalidReason(value) === null;
}

export function isValidRendererClaim(value: string): boolean {
  return parseRendererClaim(value) !== null;
}

export function parseRendererClaim(value: string): RendererClaimParts | null {
  const separator = value.indexOf(':');
  if (separator <= 0 || separator !== value.lastIndexOf(':')) return null;
  const kind = value.slice(0, separator);
  const claimValue = value.slice(separator + 1);
  if (!rendererClaimKindSet.has(kind as RendererClaimKind)) return null;
  if (!/^[a-z0-9][a-z0-9._/-]*$/.test(claimValue)) return null;
  return { kind: kind as RendererClaimKind, value: claimValue };
}

export function validateWorkspaceNamespace(input: WorkspaceNamespaceValidationInput): WorkspaceNamespaceValidationResult {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const declaredContributions: DeclaredContribution[] = [];
  const moduleOwners = (input.modules ?? []).map(moduleOwnerFor);
  const builtinOwners = (input.builtins ?? []).map((builtin) => builtin.owner);

  diagnostics.push(...diagnoseModuleInstanceIds(moduleOwners));
  diagnostics.push(...diagnoseBuiltinOwnerIds(builtinOwners));

  for (const builtin of input.builtins ?? []) {
    declaredContributions.push(...collectDeclaredContributions(builtin.owner, builtin.contributions));
  }
  for (const module of input.modules ?? []) {
    declaredContributions.push(...collectDeclaredContributions(moduleOwnerFor(module), module.contributions));
  }

  diagnostics.push(...diagnoseContributionIds(declaredContributions));
  diagnostics.push(...diagnoseCanonicalKeyConflicts(declaredContributions));
  diagnostics.push(...diagnoseRoutePaths(declaredContributions));
  diagnostics.push(...diagnoseRendererClaims(declaredContributions));

  const sortedDiagnostics = sortDiagnostics(diagnostics);
  return {
    ok: sortedDiagnostics.every((diagnostic) => diagnostic.severity !== 'error'),
    diagnostics: sortedDiagnostics,
  };
}

function collectDeclaredContributions(owner: ContributionOwner, contributions: WorkspaceContributions): DeclaredContribution[] {
  const declared: DeclaredContribution[] = [];

  for (const spec of contributionCollections) {
    for (const contribution of contributions[spec.property] ?? []) {
      const localId = contribution.id;
      const canonicalKey = formatCanonicalContributionKey({
        ownerId: owner.ownerId,
        contributionKind: spec.kind,
        localId,
      });
      const candidate: DeclaredContribution = {
        owner,
        contributionKind: spec.kind,
        localId,
        canonicalKey,
        ...(spec.kind === 'routes' && 'path' in contribution ? { routePath: contribution.path } : {}),
        ...(spec.rendererClaimKind && 'claim' in contribution
          ? { rendererClaim: contribution.claim, expectedRendererClaimKind: spec.rendererClaimKind }
          : {}),
      };
      declared.push(candidate);
    }
  }

  return declared;
}

function moduleOwnerFor(module: ResolvedModuleInstance): ContributionOwner {
  return {
    ownerKind: 'module',
    ownerId: module.instanceId,
    packageId: module.packageId,
    packageVersion: module.packageVersion,
  };
}

function diagnoseModuleInstanceIds(owners: readonly ContributionOwner[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const ownersById = groupBy(owners, (owner) => owner.ownerId);

  for (const owner of owners) {
    const reason = instanceIdInvalidReason(owner.ownerId);
    if (!reason) continue;
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-NS-002',
        category: 'namespace',
        subjects: [subjectForOwner(owner)],
        details: {
          value: owner.ownerId,
          field: 'instanceId',
          reason,
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Module instance id '${owner.ownerId}' is not valid.`,
      }),
    );
  }

  for (const [instanceId, conflictingOwners] of ownersById) {
    if (conflictingOwners.length < 2) continue;
    const sortedOwners = sortOwners(conflictingOwners.map(ownerReferenceForOwner));
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-NS-001',
        category: 'namespace',
        subjects: sortSubjects(conflictingOwners.map(subjectForOwner)),
        details: {
          instanceId,
          owners: sortedOwners,
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Module instance id '${instanceId}' is declared more than once.`,
      }),
    );
  }

  return diagnostics;
}

function diagnoseBuiltinOwnerIds(owners: readonly ContributionOwner[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const owner of owners) {
    if (owner.ownerKind !== 'builtin') {
      diagnostics.push(
        makeDiagnostic({
          code: 'WCP-NS-002',
          category: 'namespace',
          subjects: [subjectForOwner(owner)],
          details: {
            value: owner.ownerKind,
            field: 'ownerKind',
            reason: 'invalid-builtin-owner-kind',
          },
          decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
          message: `Built-in owner kind '${owner.ownerKind}' is not valid.`,
        }),
      );
      continue;
    }
    if (isValidBuiltinOwnerId(owner.ownerId)) continue;
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-NS-002',
        category: 'namespace',
        subjects: [subjectForOwner(owner)],
        details: {
          value: owner.ownerId,
          field: 'ownerId',
          reason: 'invalid-builtin-owner-id',
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Built-in owner id '${owner.ownerId}' is not valid.`,
      }),
    );
  }

  return diagnostics;
}

function diagnoseContributionIds(contributions: readonly DeclaredContribution[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];

  for (const contribution of contributions) {
    const reason = localIdInvalidReason(contribution.localId);
    if (!reason) continue;
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-NS-004',
        category: 'namespace',
        subjects: [subjectForContribution(contribution)],
        details: {
          value: contribution.localId,
          field: 'localId',
          reason,
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Contribution local id '${contribution.localId}' is not valid.`,
      }),
    );
  }

  return diagnostics;
}

function diagnoseCanonicalKeyConflicts(contributions: readonly DeclaredContribution[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const validContributions = contributions.filter((contribution) => isValidLocalId(contribution.localId));
  const contributionsByKey = groupBy(validContributions, (contribution) => contribution.canonicalKey);

  for (const [canonicalKey, conflictingContributions] of contributionsByKey) {
    if (conflictingContributions.length < 2) continue;
    const sortedContributions = sortContributions(conflictingContributions);
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-NS-003',
        category: 'namespace',
        subjects: sortSubjects(sortedContributions.map(subjectForContribution)),
        details: {
          canonicalKey,
          owners: sortOwners(sortedContributions.map(ownerReferenceForContribution)),
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Canonical contribution key '${canonicalKey}' is declared more than once.`,
      }),
    );
  }

  return diagnostics;
}

function diagnoseRoutePaths(contributions: readonly DeclaredContribution[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const routeContributions = contributions.filter((contribution) => contribution.contributionKind === 'routes');

  for (const contribution of routeContributions) {
    const routePath = contribution.routePath ?? '';
    const reason =
      routePath === '/' && contribution.owner.ownerKind === 'module'
        ? 'reserved-root-route'
        : routePathInvalidReason(routePath);
    if (!reason) continue;
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-ROUTE-002',
        category: 'route',
        subjects: [subjectForContribution({ ...contribution, routePath })],
        details: {
          routePath,
          reason,
          owner: ownerReferenceForContribution(contribution),
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Route path '${routePath}' is not valid.`,
      }),
    );
  }

  const validRouteContributions = routeContributions.filter((contribution) => contribution.routePath && isValidRoutePath(contribution.routePath));
  const contributionsByPath = groupBy(validRouteContributions, (contribution) => contribution.routePath ?? '');
  for (const [effectivePath, conflictingContributions] of contributionsByPath) {
    if (conflictingContributions.length < 2) continue;
    const sortedContributions = sortContributions(conflictingContributions);
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-ROUTE-001',
        category: 'route',
        subjects: sortSubjects(sortedContributions.map(subjectForContribution)),
        details: {
          effectivePath,
          owners: sortOwners(sortedContributions.map(ownerReferenceForContribution)),
        },
        decisionIds: ['WCP-ADR-006', 'WCP-ADR-015'],
        message: `Route path '${effectivePath}' is claimed by multiple declared contributions.`,
      }),
    );
  }

  return diagnostics;
}

function diagnoseRendererClaims(contributions: readonly DeclaredContribution[]): WorkspaceDiagnostic[] {
  const diagnostics: WorkspaceDiagnostic[] = [];
  const rendererContributions = contributions.filter((contribution) => contribution.expectedRendererClaimKind);

  for (const contribution of rendererContributions) {
    const claim = contribution.rendererClaim ?? '';
    const parsed = parseRendererClaim(claim);
    const reason = rendererClaimInvalidReason(claim);
    if (reason) {
      diagnostics.push(
        makeDiagnostic({
          code: 'WCP-RENDERER-002',
          category: 'renderer',
          subjects: [subjectForContribution({ ...contribution, rendererClaim: claim })],
          details: {
            rendererClaim: claim,
            reason,
            owner: ownerReferenceForContribution(contribution),
          },
          decisionIds: ['WCP-ADR-003', 'WCP-ADR-015'],
          message: `Renderer claim '${claim}' is not valid.`,
        }),
      );
      continue;
    }
    if (parsed && parsed.kind !== contribution.expectedRendererClaimKind) {
      diagnostics.push(
        makeDiagnostic({
          code: 'WCP-RENDERER-002',
          category: 'renderer',
          subjects: [subjectForContribution(contribution)],
          details: {
            rendererClaim: claim,
            reason: 'unexpected-claim-kind',
            owner: ownerReferenceForContribution(contribution),
          },
          decisionIds: ['WCP-ADR-003', 'WCP-ADR-015'],
          message: `Renderer claim '${claim}' does not match its contribution kind.`,
        }),
      );
      continue;
    }
    if (parsed && isProtectedDefaultTextRendererClaim(parsed)) {
      diagnostics.push(
        makeDiagnostic({
          code: 'WCP-RENDERER-003',
          category: 'renderer',
          subjects: [subjectForContribution(contribution)],
          details: {
            rendererClaim: claim,
            owner: ownerReferenceForContribution(contribution),
            defaultRenderer: parsed.value,
          },
          decisionIds: ['WCP-ADR-012', 'WCP-ADR-015'],
          message: `Renderer claim '${claim}' attempts to replace protected default text rendering.`,
        }),
      );
    }
  }

  const validRendererContributions = rendererContributions.filter((contribution) => {
    const claim = contribution.rendererClaim;
    if (!claim) return false;
    const parsed = parseRendererClaim(claim);
    return Boolean(parsed && parsed.kind === contribution.expectedRendererClaimKind && !isProtectedDefaultTextRendererClaim(parsed));
  });
  const contributionsByClaim = groupBy(validRendererContributions, (contribution) => contribution.rendererClaim ?? '');
  for (const [rendererClaim, conflictingContributions] of contributionsByClaim) {
    if (conflictingContributions.length < 2) continue;
    const sortedContributions = sortContributions(conflictingContributions);
    diagnostics.push(
      makeDiagnostic({
        code: 'WCP-RENDERER-001',
        category: 'renderer',
        subjects: sortSubjects(sortedContributions.map(subjectForContribution)),
        details: {
          rendererClaim,
          owners: sortOwners(sortedContributions.map(ownerReferenceForContribution)),
        },
        decisionIds: ['WCP-ADR-003', 'WCP-ADR-015'],
        message: `Renderer claim '${rendererClaim}' is claimed by multiple declared contributions.`,
      }),
    );
  }

  return diagnostics;
}

function instanceIdInvalidReason(value: string): string | null {
  if (value.length < 3) return 'too-short';
  if (value.length > 64) return 'too-long';
  if (value.startsWith('builtin-')) return 'reserved-builtin-prefix';
  return ownerIdGrammarInvalidReason(value);
}

function localIdInvalidReason(value: string): string | null {
  if (value.length < 1) return 'empty';
  if (value.length > 80) return 'too-long';
  if (!/^[a-z0-9]/.test(value)) return 'invalid-start';
  if (!/^[a-z0-9][a-z0-9.-]*$/.test(value)) return 'invalid-character';
  return null;
}

function routePathInvalidReason(value: string): string | null {
  if (!value.startsWith('/')) return 'missing-leading-slash';
  if (value.includes('://')) return 'absolute-url';
  if (value.includes('?')) return 'query-string';
  if (value.includes('#')) return 'hash';
  if (value.includes('\\')) return 'backslash';
  if (value.includes('%')) return 'percent-encoding';
  if (value.includes(':')) return 'dynamic-or-protocol-segment';
  if (value !== '/' && value.endsWith('/')) return 'trailing-slash';
  if (value.includes('//')) return 'repeated-slash';
  if (value.includes('.')) return 'dot-segment';
  if (!/^\/(?:[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)?$/.test(value)) return 'invalid-character';
  return null;
}

function rendererClaimInvalidReason(value: string): string | null {
  const separator = value.indexOf(':');
  if (separator <= 0 || separator !== value.lastIndexOf(':')) return 'invalid-separator';
  const kind = value.slice(0, separator);
  const claimValue = value.slice(separator + 1);
  if (!rendererClaimKindSet.has(kind as RendererClaimKind)) return 'unsupported-kind';
  if (!claimValue) return 'empty-claim-value';
  if (!/^[a-z0-9]/.test(claimValue)) return 'invalid-claim-start';
  if (!/^[a-z0-9][a-z0-9._/-]*$/.test(claimValue)) return 'invalid-claim-character';
  return null;
}

function ownerIdGrammarInvalidReason(value: string): string | null {
  if (value.length < 3) return 'too-short';
  if (value.length > 64) return 'too-long';
  if (!/^[a-z0-9]/.test(value)) return 'invalid-start';
  if (!isValidOwnerIdGrammar(value)) return 'invalid-character';
  return null;
}

function isValidOwnerId(value: string): boolean {
  return value.startsWith('builtin-') ? isValidBuiltinOwnerId(value) : isValidInstanceId(value);
}

function isValidOwnerIdGrammar(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{2,63}$/.test(value);
}

function isProtectedDefaultTextRendererClaim(parts: RendererClaimParts): boolean {
  return parts.kind === 'message' && (parts.value === 'assistant-text' || parts.value === 'user-text');
}

function makeDiagnostic(input: {
  readonly code: string;
  readonly category: WorkspaceDiagnostic['category'];
  readonly subjects: readonly WorkspaceDiagnostic['subjects'][number][];
  readonly details: CompositionJsonObject;
  readonly decisionIds: readonly string[];
  readonly message: string;
}): WorkspaceDiagnostic {
  return {
    diagnosticSchemaVersion: '0.1',
    code: input.code,
    severity: 'error',
    origin: 'composer',
    category: input.category,
    subjects: sortSubjects(input.subjects),
    details: sortJsonObject(input.details),
    decisionIds: [...input.decisionIds].sort(),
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

function subjectForContribution(contribution: DeclaredContribution): WorkspaceDiagnostic['subjects'][number] {
  return removeUndefined({
    ownerKind: contribution.owner.ownerKind,
    ownerId: contribution.owner.ownerId,
    packageId: contribution.owner.packageId,
    contributionKind: contribution.contributionKind,
    localId: contribution.localId,
    canonicalKey: contribution.canonicalKey,
    routePath: contribution.routePath,
    rendererClaim: contribution.rendererClaim,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function ownerReferenceForOwner(owner: ContributionOwner): OwnerReference {
  return removeUndefined({
    ownerKind: owner.ownerKind,
    ownerId: owner.ownerId,
    packageId: owner.packageId,
  }) as OwnerReference;
}

function ownerReferenceForContribution(contribution: DeclaredContribution): OwnerReference {
  return removeUndefined({
    ownerKind: contribution.owner.ownerKind,
    ownerId: contribution.owner.ownerId,
    packageId: contribution.owner.packageId,
    canonicalKey: contribution.canonicalKey,
  }) as OwnerReference;
}

function sortContributions<T extends DeclaredContribution>(contributions: readonly T[]): T[] {
  return [...contributions].sort((left, right) =>
    compareStrings(
      [
        left.owner.ownerKind,
        left.owner.ownerId,
        left.canonicalKey,
        left.routePath ?? '',
        left.rendererClaim ?? '',
      ].join('\u0000'),
      [
        right.owner.ownerKind,
        right.owner.ownerId,
        right.canonicalKey,
        right.routePath ?? '',
        right.rendererClaim ?? '',
      ].join('\u0000'),
    ),
  );
}

function sortOwners<T extends OwnerReference>(owners: readonly T[]): T[] {
  return [...owners].sort((left, right) =>
    compareStrings(
      [left.ownerKind, left.ownerId, left.canonicalKey ?? '', left.packageId ?? ''].join('\u0000'),
      [right.ownerKind, right.ownerId, right.canonicalKey ?? '', right.packageId ?? ''].join('\u0000'),
    ),
  );
}

function sortSubjects<T extends WorkspaceDiagnostic['subjects'][number]>(subjects: readonly T[]): T[] {
  return [...subjects].sort((left, right) => compareStrings(stableStringify(left), stableStringify(right)));
}

function sortDiagnostics<T extends WorkspaceDiagnostic>(diagnostics: readonly T[]): T[] {
  return [...diagnostics].sort((left, right) =>
    compareStrings(
      [left.severity, left.category, left.code, stableStringify(left.details), stableStringify(left.subjects), left.docsAnchor].join('\u0000'),
      [right.severity, right.category, right.code, stableStringify(right.details), stableStringify(right.subjects), right.docsAnchor].join('\u0000'),
    ),
  );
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

function removeUndefined(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined));
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
