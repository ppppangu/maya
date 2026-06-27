import type { WorkspaceProjectKnowledgeStats, WorkspaceProjectSyncSource } from '../../types/workspace/domain/index';
import { formatBytes } from './formatters';
import { normalizeDirectoryMatchText } from '../directory/search';

export function projectKnowledgeCapacityPercent(stats?: WorkspaceProjectKnowledgeStats) {
  if (!stats || stats.maxKnowledgeSize <= 0) return undefined;
  return Math.max(0, Math.round((stats.knowledgeSize / stats.maxKnowledgeSize) * 100));
}

export function projectKnowledgeOverCapacity(stats?: WorkspaceProjectKnowledgeStats) {
  return Boolean(stats && stats.maxKnowledgeSize > 0 && stats.knowledgeSize > stats.maxKnowledgeSize);
}

export function projectKnowledgeCapacityLabel(stats?: WorkspaceProjectKnowledgeStats) {
  const capacityPercent = projectKnowledgeCapacityPercent(stats);
  return capacityPercent === undefined ? 'Capacity unavailable' : `${capacityPercent}% of capacity used`;
}

export function projectKnowledgeCapacityDetail(stats?: WorkspaceProjectKnowledgeStats) {
  if (!stats || stats.maxKnowledgeSize <= 0) return 'Project capacity will update after sources load';
  if (projectKnowledgeOverCapacity(stats)) return 'Remove some files to stay within size limits';
  return `${formatBytes(Math.max(0, stats.maxKnowledgeSize - stats.knowledgeSize))} available`;
}

export function projectSyncSourceMeta(source: WorkspaceProjectSyncSource) {
  const status = source.status.replaceAll('_', ' ');
  const parts = [status];
  const extra = source.statusExtra?.trim();
  if (extra && normalizeDirectoryMatchText(extra) !== normalizeDirectoryMatchText(source.title)) {
    parts.push(extra);
  }
  if (source.sizeBytes !== null) parts.push(formatBytes(source.sizeBytes));
  return parts.join(' · ');
}

export function projectSyncSourceTitle(source: WorkspaceProjectSyncSource) {
  return source.title.trim() || source.type;
}
