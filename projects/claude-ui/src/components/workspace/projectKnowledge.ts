import type { WorkspaceProjectKnowledgeStats, WorkspaceProjectSyncSource } from '../../types/workspace/domain/index';
import type { AssistantUiText } from '../../localization';
import { normalizeDirectoryMatchText } from '../directory/search';

export function projectKnowledgeCapacityPercent(stats?: WorkspaceProjectKnowledgeStats) {
  if (!stats || stats.maxKnowledgeSize <= 0) return undefined;
  return Math.max(0, Math.round((stats.knowledgeSize / stats.maxKnowledgeSize) * 100));
}

export function projectKnowledgeOverCapacity(stats?: WorkspaceProjectKnowledgeStats) {
  return Boolean(stats && stats.maxKnowledgeSize > 0 && stats.knowledgeSize > stats.maxKnowledgeSize);
}

export function localizedProjectSyncSourceMeta(source: WorkspaceProjectSyncSource, text: AssistantUiText) {
  const status = localizedProjectSyncSourceStatus(source.status, text);
  const parts = [status];
  const extra = source.statusExtra?.trim();
  if (extra && normalizeDirectoryMatchText(extra) !== normalizeDirectoryMatchText(source.title)) {
    parts.push(extra);
  }
  if (source.sizeBytes !== null) parts.push(text.formatBytes(source.sizeBytes));
  return parts.join(' · ');
}

export function projectSyncSourceTitle(source: WorkspaceProjectSyncSource) {
  return source.title.trim() || source.type;
}

function localizedProjectSyncSourceStatus(status: string, text: AssistantUiText) {
  const normalized = status.trim();
  const fallback = normalized.replaceAll('_', ' ') || text.translate('workspace.projects.sources.status.unknown', 'Unknown');
  switch (normalized) {
    case 'connected':
      return text.translate('workspace.projects.sources.status.connected', 'Connected');
    case 'syncing':
      return text.translate('workspace.projects.sources.status.syncing', 'Syncing');
    case 'synced':
      return text.translate('workspace.projects.sources.status.synced', 'Synced');
    case 'pending':
      return text.translate('workspace.projects.sources.status.pending', 'Pending');
    case 'attention':
      return text.translate('workspace.projects.sources.status.attention', 'Needs attention');
    case 'error':
      return text.translate('workspace.projects.sources.status.error', 'Error');
    case 'disabled':
      return text.translate('workspace.projects.sources.status.disabled', 'Disabled');
  }
  return fallback;
}
