import type { ContributionOwner, RenderHandle } from '@maya/assistant-composition';

export function reactRenderProviderKey(owner: ContributionOwner, handle: RenderHandle): string {
  return `${owner.ownerKind}:${owner.ownerId}:${stableRenderHandleIdentity(handle)}`;
}

export function stableRenderHandleIdentity(handle: RenderHandle): string {
  return stableStringify({
    renderHandleVersion: handle.renderHandleVersion,
    kind: handle.kind,
    id: handle.id,
    ...(handle.data ? { data: handle.data } : {}),
  });
}

export function ownerMatches(left: ContributionOwner, right: ContributionOwner): boolean {
  return left.ownerKind === right.ownerKind && left.ownerId === right.ownerId;
}

export function ownerReference(owner: ContributionOwner): Record<string, string> {
  return removeUndefined({
    ownerKind: owner.ownerKind,
    ownerId: owner.ownerId,
    packageId: owner.packageId,
    packageVersion: owner.packageVersion,
  });
}

export function stableStringify(value: unknown): string {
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

function removeUndefined(value: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined)) as Record<string, string>;
}
