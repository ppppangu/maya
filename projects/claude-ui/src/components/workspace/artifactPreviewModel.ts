import type { WorkspaceArtifactVersion, WorkspaceListItem } from '../../types/workspace/domain/index';

export function artifactVersionsForItem(item: WorkspaceListItem): WorkspaceArtifactVersion[] {
  if (item.artifactVersions?.length) return item.artifactVersions;

  return [
    {
      id: `${item.id}-v1`,
      artifactId: item.id,
      label: '1',
      title: item.title,
      artifactType: item.kind === 'code' || item.kind === 'canvas' ? item.kind : 'document',
      preview: item.subtitle,
      content: item.content ?? item.subtitle,
      createdAt: item.updatedAt ?? '',
      updatedAt: item.updatedAt ?? '',
      current: true,
    },
  ];
}

export function currentArtifactVersionIndex(item: WorkspaceListItem, versions: WorkspaceArtifactVersion[]) {
  if (
    typeof item.activeArtifactVersionIndex === 'number' &&
    item.activeArtifactVersionIndex >= 0 &&
    item.activeArtifactVersionIndex < versions.length
  ) {
    return item.activeArtifactVersionIndex;
  }

  return Math.max(0, versions.findIndex((version) => version.current));
}

export function artifactLabelForItem(item: WorkspaceListItem) {
  if (item.kind === 'code') return 'Code';
  if (item.kind === 'canvas') return 'Canvas';
  return 'Document';
}
