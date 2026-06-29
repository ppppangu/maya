import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { settingClaudeCodeAppearance } from './draft';
import { actionRowLabel } from './helpers';
import { SettingsActionRow } from './SettingsActionRow';
import { SettingsSwitchRow } from './SettingsSwitchRow';
import type { SettingsActionRunner, SettingsActionState, SettingsDraftSetter } from './types';

export function DeveloperSettingsSection({
  actionState,
  draft,
  setDraft,
  onAction,
}: {
  actionState: SettingsActionState;
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
  onAction: SettingsActionRunner;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`settings.developer.${key}`, fallback, values);

  return (
    <section className="aui-settings-section" data-section="claude-code">
      <h3>{t('general', 'General')}</h3>
      <SettingsSwitchRow
        translationKey="classify-session-states"
        title="Classify session states"
        label="Classify session states"
        checked={draft.classifySessionStatesEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, classifySessionStatesEnabled: checked }))}
      />
      <SettingsSwitchRow
        translationKey="flagged-message-model-switching"
        title="Switch models when a message is flagged"
        label="Switch models when a message is flagged"
        checked={draft.flaggedMessageModelSwitching}
        onChange={(checked) => setDraft((current) => ({ ...current, flaggedMessageModelSwitching: checked }))}
      />
      <h3>{t('codeAppearance', 'Code appearance')}</h3>
      <label>
        <span>{t('appearance', 'Appearance')}</span>
        <select
          aria-label={t('codeAppearance', 'Code appearance')}
          value={draft.claudeCodeAppearance}
          onChange={(event) =>
            setDraft((current) => ({ ...current, claudeCodeAppearance: settingClaudeCodeAppearance(event.target.value) }))
          }
        >
          <option value="light">{t('claudeLight', `${text.assistantName} Light`, { assistantName: text.assistantName })}</option>
          <option value="dark">{t('claudeDark', `${text.assistantName} Dark`, { assistantName: text.assistantName })}</option>
        </select>
      </label>
      <label>
        <span>{t('codeFontFamily', 'Code font family')}</span>
        <select
          aria-label={t('codeFontFamily', 'Code font family')}
          value={draft.codeFontFamily}
          onChange={(event) => setDraft((current) => ({ ...current, codeFontFamily: event.target.value }))}
        >
          <option value="System">{t('system', 'System')}</option>
          <option value="JetBrains Mono">JetBrains Mono</option>
          <option value="SF Mono">SF Mono</option>
          <option value="Menlo">Menlo</option>
          <option value="Consolas">Consolas</option>
        </select>
      </label>
      <h3>{t('appearance', 'Appearance')}</h3>
      <SettingsSwitchRow
        translationKey="high-contrast-dark-theme"
        title="High-contrast dark theme"
        label="High-contrast dark theme"
        checked={draft.highContrastDarkThemeEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, highContrastDarkThemeEnabled: checked }))}
      />
      <h3>{t('pullRequests', 'Pull requests')}</h3>
      <SettingsSwitchRow
        translationKey="create-pull-requests-automatically"
        title="Create pull requests automatically"
        label="Create pull requests automatically"
        checked={draft.createPullRequestsAutomatically}
        onChange={(checked) => setDraft((current) => ({ ...current, createPullRequestsAutomatically: checked }))}
      />
      <SettingsSwitchRow
        translationKey="autofix-pull-requests"
        title="Autofix pull requests"
        label="Autofix pull requests"
        checked={draft.autofixPullRequestsEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, autofixPullRequestsEnabled: checked }))}
      />
      <h3>{t('authorizationTokens', 'Authorization tokens')}</h3>
      <SettingsActionRow
        translationKey="claude-code-token-delete"
        title="Delete"
        detail="Remove saved Claude Code authorization tokens"
        action={actionRowLabel(actionState, 'claude-code-token-delete', 'Delete')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('claude-code-token-delete')}
      />
      <h3>{t('claudeCodeConnections', `${text.assistantName} Code (CLI, Desktop, IDE)`, { assistantName: text.assistantName })}</h3>
      <SettingsActionRow
        translationKey="claude-code-manage"
        title="Manage"
        detail="Manage Claude Code CLI, Desktop, and IDE connections"
        action={actionRowLabel(actionState, 'claude-code-manage', 'Manage')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('claude-code-manage')}
      />
    </section>
  );
}
