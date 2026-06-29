import type { WorkspaceSettingsActionId } from '../../types/workspace/domain/index';
import type { AssistantUiText } from '../../localization';
import { settingsSearchItems, settingsSectionLabels, type SettingsSearchItem } from './metadata';
import type { SettingsActionState } from './types';

export function actionRowLabel(state: SettingsActionState, action: WorkspaceSettingsActionId, fallback: string) {
  if (state.status === 'running' && state.action === action) return 'Working...';
  if (state.status === 'complete' && state.receipt.action === action) return 'View';
  return fallback;
}

export function settingsSectionLabel(section: keyof typeof settingsSectionLabels) {
  return settingsSectionLabels[section] ?? section;
}

export function settingsSearchMatches(item: (typeof settingsSearchItems)[number], query: string, text?: AssistantUiText) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return false;
  const title = text ? settingsSearchText(item, 'title', text) : item.title;
  const detail = text ? settingsSearchText(item, 'detail', text) : item.detail;
  const section = text ? text.settings.sectionLabel(item.section, settingsSectionLabel(item.section)) : settingsSectionLabel(item.section);
  const haystack = [title, detail, section, ...item.keywords].join(' ').toLowerCase();
  return haystack.includes(normalizedQuery);
}

export function settingsSearchText(item: SettingsSearchItem, part: 'title' | 'detail', text: AssistantUiText) {
  return text.translate(`settings.search.${item.section}.${slugKey(item.title)}.${part}`, item[part]);
}

export function slugKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
