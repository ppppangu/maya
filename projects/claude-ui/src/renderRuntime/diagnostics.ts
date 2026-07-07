import type {
  CompositionJsonObject,
  ContributionKind,
  ContributionOwner,
  RenderHandle,
  RendererClaim,
  RoutePath,
  WorkspaceDiagnostic,
} from '@maya/assistant-composition';
import type {
  ReactRenderFallbackReason,
  ReactRenderProviderSummary,
  ReactRenderTarget,
} from './types';
import { ownerReference, stableStringify } from './identity';

export type ReactRenderDiagnosticCode =
  | 'WCP-HANDLE-001'
  | 'WCP-HANDLE-002'
  | 'WCP-HANDLE-003'
  | 'WCP-HANDLE-004'
  | 'WCP-HANDLE-005'
  | 'WCP-HANDLE-006'
  | 'WCP-HANDLE-007';

export interface MakeReactRenderDiagnosticInput {
  readonly code: ReactRenderDiagnosticCode;
  readonly reason: ReactRenderFallbackReason;
  readonly target: ReactRenderTarget;
  readonly message: string;
  readonly provider?: ReactRenderProviderSummary;
  readonly providerDetails?: CompositionJsonObject;
  readonly providers?: readonly ReactRenderProviderSummary[];
  readonly details?: CompositionJsonObject;
}

export function makeReactRenderDiagnostic(input: MakeReactRenderDiagnosticInput): WorkspaceDiagnostic {
  const owner = input.target.contribution.owner;
  const handle = input.target.contribution.renderHandle;

  return {
    diagnosticSchemaVersion: '0.1',
    code: input.code,
    severity: 'error',
    origin: 'render-runtime',
    category: 'handle',
    subjects: [subjectForTarget(input.target)],
    details: sortJsonObject({
      renderHandle: handleSummary(handle),
      owner: ownerReference(owner),
      kind: handle.kind,
      reason: input.reason,
      contributionKey: input.target.contribution.key,
      ...(input.provider ? { provider: providerReference(input.provider) } : {}),
      ...(input.providerDetails ? { provider: input.providerDetails } : {}),
      ...(input.providers ? { providers: input.providers.map(providerReference) } : {}),
      ...(input.details ?? {}),
    }),
    decisionIds: ['WCP-ADR-003', 'WCP-ADR-004', 'WCP-ADR-015'],
    docsAnchor: 'diagnostic-code-registry',
    message: input.message,
  };
}

export function diagnosticForAdmissionBlock(
  target: ReactRenderTarget,
  provider: ReactRenderProviderSummary,
  reason: string,
): WorkspaceDiagnostic {
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-003',
    reason: 'blocked-by-admission-policy',
    target,
    provider,
    details: { admissionReason: reason },
    message: `Render handle '${provider.handle.kind}:${provider.handle.id}' was blocked by admission policy.`,
  });
}

export function diagnosticForMissing(target: ReactRenderTarget): WorkspaceDiagnostic {
  const handle = target.contribution.renderHandle;
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-001',
    reason: 'missing-handle',
    target,
    message: `No React render provider was supplied for '${handle.kind}:${handle.id}'.`,
  });
}

export function diagnosticForDuplicate(
  target: ReactRenderTarget,
  providers: readonly ReactRenderProviderSummary[],
): WorkspaceDiagnostic {
  const handle = target.contribution.renderHandle;
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-002',
    reason: 'duplicate-provider',
    target,
    providers,
    message: `Multiple React render providers were supplied for '${handle.kind}:${handle.id}'.`,
  });
}

export function diagnosticForUnsupported(
  target: ReactRenderTarget,
  provider: ReactRenderProviderSummary | undefined,
  reason: 'runtime-schema-version' | 'render-handle-version' | 'provider-shape',
): WorkspaceDiagnostic {
  const handle = target.contribution.renderHandle;
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-004',
    reason: 'unsupported-version',
    target,
    ...(provider ? { provider } : {}),
    ...(!provider ? { providerDetails: unsupportedProviderReference(target, reason) } : {}),
    details: { unsupportedReason: reason },
    message: `React render provider for '${handle.kind}:${handle.id}' is not supported by this runtime.`,
  });
}

export function diagnosticForLoadFailed(
  target: ReactRenderTarget,
  provider: ReactRenderProviderSummary,
  failurePhase: 'provider-preload' | 'lazy-load' = 'lazy-load',
): WorkspaceDiagnostic {
  const handle = target.contribution.renderHandle;
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-005',
    reason: 'load-failed',
    target,
    provider,
    details: { failurePhase },
    message: `React render provider for '${handle.kind}:${handle.id}' failed to load.`,
  });
}

export function diagnosticForRenderFailed(target: ReactRenderTarget, provider: ReactRenderProviderSummary): WorkspaceDiagnostic {
  const handle = target.contribution.renderHandle;
  return makeReactRenderDiagnostic({
    code: 'WCP-HANDLE-006',
    reason: 'render-failed',
    target,
    provider,
    message: `React render provider for '${handle.kind}:${handle.id}' failed while rendering.`,
  });
}

export function diagnosticForUnknownTarget(target: ReactRenderTarget): WorkspaceDiagnostic {
  const contribution = (target as unknown as { readonly contribution?: Partial<ReactRenderTarget['contribution']> })?.contribution;
  const owner = contribution?.owner as ContributionOwner | undefined;
  const renderHandle = contribution?.renderHandle as RenderHandle | undefined;
  const ownerDetails = owner ? ownerReference(owner) : unknownOwnerReference();
  const renderHandleDetails = renderHandle ? handleSummary(renderHandle) : unknownHandleReference();
  const kind = typeof renderHandle?.kind === 'string' ? renderHandle.kind : 'unknown';

  return {
    diagnosticSchemaVersion: '0.1',
    code: 'WCP-HANDLE-007',
    severity: 'error',
    origin: 'render-runtime',
    category: 'handle',
    subjects: owner
      ? [
          removeUndefined({
            ownerKind: owner.ownerKind,
            ownerId: owner.ownerId,
            packageId: owner.packageId,
            contributionKind: contribution?.kind,
            localId: contribution?.localId,
            canonicalKey: contribution?.key,
          }) as WorkspaceDiagnostic['subjects'][number],
        ]
      : [],
    details: sortJsonObject(
      removeUndefined({
        reason: 'unknown-target',
        owner: ownerDetails,
        contributionKind: contribution?.kind,
        localId: contribution?.localId,
        contributionKey: contribution?.key,
        renderHandle: renderHandleDetails,
        kind,
      }) as CompositionJsonObject,
    ),
    decisionIds: ['WCP-ADR-003', 'WCP-ADR-004', 'WCP-ADR-015'],
    docsAnchor: 'diagnostic-code-registry',
    message: 'React render runtime received an unknown render target.',
  };
}

export function targetForRequiredHandle(required: { owner: ContributionOwner; handle: RenderHandle; usedBy: readonly string[] }): ReactRenderTarget {
  const key = required.usedBy[0] ?? `${required.owner.ownerId}:unknown/unknown`;
  const contribution = contributionDetailsForCanonicalKey(key);
  return {
    contribution: renderableContributionForRequiredHandle(required, key, contribution),
  };
}

type RenderableContributionKind = ReactRenderTarget['contribution']['kind'];

const renderableContributionKinds = new Set<RenderableContributionKind>([
  'routes',
  'configuration-surfaces',
  'integration-surfaces',
  'message-renderers',
  'message-appenders',
  'tool-renderers',
  'activity-renderers',
  'fallback-surfaces',
]);

function contributionDetailsForCanonicalKey(key: string): { readonly kind: RenderableContributionKind; readonly localId: string } {
  const body = key.includes(':') ? key.slice(key.indexOf(':') + 1) : key;
  const separator = body.indexOf('/');
  const kind = separator === -1 ? undefined : body.slice(0, separator);
  const localId = separator === -1 ? 'required-render-handle' : body.slice(separator + 1);
  if (kind && renderableContributionKinds.has(kind as RenderableContributionKind) && localId) {
    return { kind: kind as RenderableContributionKind, localId };
  }
  return { kind: 'fallback-surfaces', localId: 'required-render-handle' };
}

function renderableContributionForRequiredHandle(
  required: { owner: ContributionOwner; handle: RenderHandle },
  key: string,
  contribution: { readonly kind: RenderableContributionKind; readonly localId: string },
): ReactRenderTarget['contribution'] {
  const base = {
    key,
    owner: required.owner,
    localId: contribution.localId,
    label: 'Required render handle',
    policyIds: [],
    renderHandle: required.handle,
  };

  switch (contribution.kind) {
    case 'routes': {
      const routePath = `/${contribution.localId}` as RoutePath;
      return {
        ...base,
        kind: 'routes',
        declaredPath: routePath,
        effectivePath: routePath,
      };
    }
    case 'configuration-surfaces':
    case 'integration-surfaces':
      return {
        ...base,
        kind: contribution.kind,
        purpose: contribution.localId,
      };
    case 'message-renderers':
    case 'tool-renderers':
    case 'activity-renderers':
      return {
        ...base,
        kind: contribution.kind,
        claim: `${required.handle.kind}:${required.handle.id}` as RendererClaim,
      };
    case 'message-appenders':
      return {
        ...base,
        kind: 'message-appenders',
        targetMessageType: contribution.localId,
        position: 'after',
      };
    case 'fallback-surfaces':
      return {
        ...base,
        kind: 'fallback-surfaces',
        status: 'anyNonReady',
        matchedStatus: 'disabled',
      };
  }
}

function subjectForTarget(target: ReactRenderTarget): WorkspaceDiagnostic['subjects'][number] {
  const contribution = target.contribution;
  return removeUndefined({
    ownerKind: contribution.owner.ownerKind,
    ownerId: contribution.owner.ownerId,
    packageId: contribution.owner.packageId,
    contributionKind: contribution.kind,
    localId: contribution.localId,
    canonicalKey: contribution.key,
  }) as WorkspaceDiagnostic['subjects'][number];
}

function handleSummary(handle: RenderHandle): CompositionJsonObject {
  return sortJsonObject({
    renderHandleVersion: handle.renderHandleVersion,
    kind: handle.kind,
    id: handle.id,
    ...(handle.data ? { data: handleDataDiagnosticSummary(handle.data) } : {}),
  });
}

function handleDataDiagnosticSummary(data: CompositionJsonObject): CompositionJsonObject {
  return {
    redacted: true,
    keyCount: Object.keys(data).length,
  };
}

function providerReference(provider: ReactRenderProviderSummary): CompositionJsonObject {
  return sortJsonObject({
    owner: ownerReference(provider.owner),
    packageId: provider.packageId,
    ...(provider.packageVersion ? { packageVersion: provider.packageVersion } : {}),
    handle: handleSummary(provider.handle),
    loadKind: provider.loadKind,
    ...(provider.moduleId ? { moduleId: provider.moduleId } : {}),
    ...(provider.trustTier ? { trustTier: provider.trustTier } : {}),
  });
}

function unsupportedProviderReference(
  target: ReactRenderTarget,
  reason: 'runtime-schema-version' | 'render-handle-version' | 'provider-shape',
): CompositionJsonObject {
  return sortJsonObject({
    owner: ownerReference(target.contribution.owner),
    packageId: target.contribution.owner.packageId ?? 'unknown',
    ...(target.contribution.owner.packageVersion ? { packageVersion: target.contribution.owner.packageVersion } : {}),
    handle: handleSummary(target.contribution.renderHandle),
    loadKind: 'unsupported',
    unsupportedReason: reason,
    redacted: true,
  });
}

function unknownOwnerReference(): CompositionJsonObject {
  return {
    ownerKind: 'unknown',
    ownerId: 'unknown',
  };
}

function unknownHandleReference(): CompositionJsonObject {
  return {
    renderHandleVersion: 'unknown',
    kind: 'unknown',
    id: 'unknown',
  };
}

function sortJsonObject<T extends CompositionJsonObject>(value: T): T {
  return JSON.parse(stableStringify(value)) as T;
}

function removeUndefined(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined));
}
