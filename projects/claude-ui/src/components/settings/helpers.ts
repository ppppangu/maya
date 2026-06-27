import type { WorkspaceSettingsActionId } from '../../types/workspace/domain/index';
import { settingsSearchItems, settingsSectionLabels } from './metadata';
import type { SettingsActionState } from './types';

export function actionRowLabel(state: SettingsActionState, action: WorkspaceSettingsActionId, fallback: string) {
  if (state.status === 'running' && state.action === action) return 'Working...';
  if (state.status === 'complete' && state.receipt.action === action) return 'View';
  return fallback;
}

export function settingsSectionLabel(section: keyof typeof settingsSectionLabels) {
  return settingsSectionLabels[section] ?? section;
}

export function settingsSearchMatches(item: (typeof settingsSearchItems)[number], query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return false;
  const haystack = [item.title, item.detail, settingsSectionLabel(item.section), ...item.keywords].join(' ').toLowerCase();
  return haystack.includes(normalizedQuery);
}
