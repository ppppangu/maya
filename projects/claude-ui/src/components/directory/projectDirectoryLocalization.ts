import type { AssistantUiText } from '../../localization';
import type { WorkspaceProjectDirectorySection } from '../../types/workspace/domain/index';
import {
  directoryActionErrorMessage,
  directoryBusyMessage,
  directorySuccessMessage,
} from './projectDirectoryActionState';

export type DirectoryFilterMode = 'partners' | 'installed';
export type DirectorySortMode = 'recommended' | 'az';

export function directorySectionLabel(section: WorkspaceProjectDirectorySection, text: AssistantUiText) {
  if (section === 'Connectors') return text.translate('workspace.directory.sections.connectors', 'Connectors');
  if (section === 'Skills') return text.translate('workspace.directory.sections.skills', 'Skills');
  return text.translate('workspace.directory.sections.plugins', 'Plugins');
}

export function directoryFilterLabel(mode: DirectoryFilterMode, text: AssistantUiText) {
  if (mode === 'installed') return text.translate('workspace.directory.filters.installed', 'Installed');
  return text.translate('workspace.directory.filters.partners', 'Anthropic & Partners');
}

export function directorySortLabel(mode: DirectorySortMode, text: AssistantUiText) {
  if (mode === 'az') return text.translate('workspace.directory.sort.az', 'A-Z');
  return text.translate('workspace.directory.sort.recommended', 'Recommended');
}

export function localizedDirectoryBusyMessage(installed: boolean, title: string, text: AssistantUiText) {
  return text.translate(`workspace.directory.action.${installed ? 'removing' : 'installing'}`, directoryBusyMessage(installed, title), { title });
}

export function localizedDirectorySuccessMessage(installed: boolean, title: string, text: AssistantUiText) {
  return text.translate(`workspace.directory.action.${installed ? 'removed' : 'installed'}`, directorySuccessMessage(installed, title), { title });
}

export function localizedDirectoryActionErrorMessage(title: string, error: unknown, text: AssistantUiText) {
  return text.translate('workspace.directory.action.error', directoryActionErrorMessage(title, error), {
    error: error instanceof Error ? error.message : 'Unknown error',
    title,
  });
}
