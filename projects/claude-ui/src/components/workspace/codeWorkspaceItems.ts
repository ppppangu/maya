import type { AssistantUiText } from '../../localization';

export type CodeListItem = {
  fallbackTitle: string;
  id: string;
  type: 'session' | 'pull-request';
  trailing?: 'archive';
};

export const codeSessions: CodeListItem[] = [
  { fallbackTitle: 'Project architecture review and optimization', id: 'architectureReview', type: 'session', trailing: 'archive' },
  { fallbackTitle: 'Data pipeline architecture design', id: 'dataPipelineDesign', type: 'session', trailing: 'archive' },
];

export const codePullRequests: CodeListItem[] = [
  { fallbackTitle: 'PR #4', id: 'pullRequest4', type: 'pull-request' },
];

export function localizedCodeListTitle(item: CodeListItem, text: AssistantUiText) {
  return text.translate(`workspace.code.item.${item.id}`, item.fallbackTitle);
}

export function localizedCodeOpenLabel(item: CodeListItem, title: string, text: AssistantUiText) {
  if (item.type === 'pull-request') return text.translate('workspace.code.open.pullRequest', `Open pull request ${title}`, { title });
  return text.translate('workspace.code.open.session', `Open session ${title}`, { title });
}
