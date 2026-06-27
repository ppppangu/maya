import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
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
  return (
    <section className="aui-settings-section" data-section="claude-code">
      <h3>General</h3>
      <SettingsSwitchRow
        title="Classify session states"
        label="Classify session states"
        checked={draft.classifySessionStatesEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, classifySessionStatesEnabled: checked }))}
      />
      <SettingsSwitchRow
        title="Switch models when a message is flagged"
        label="Switch models when a message is flagged"
        checked={draft.flaggedMessageModelSwitching}
        onChange={(checked) => setDraft((current) => ({ ...current, flaggedMessageModelSwitching: checked }))}
      />
      <h3>Code appearance</h3>
      <label>
        <span>Appearance</span>
        <select
          aria-label="Code appearance"
          value={draft.claudeCodeAppearance}
          onChange={(event) =>
            setDraft((current) => ({ ...current, claudeCodeAppearance: settingClaudeCodeAppearance(event.target.value) }))
          }
        >
          <option value="light">Claude Light</option>
          <option value="dark">Claude Dark</option>
        </select>
      </label>
      <label>
        <span>Code font family</span>
        <select
          aria-label="Code font family"
          value={draft.codeFontFamily}
          onChange={(event) => setDraft((current) => ({ ...current, codeFontFamily: event.target.value }))}
        >
          <option value="System">System</option>
          <option value="JetBrains Mono">JetBrains Mono</option>
          <option value="SF Mono">SF Mono</option>
          <option value="Menlo">Menlo</option>
          <option value="Consolas">Consolas</option>
        </select>
      </label>
      <h3>Appearance</h3>
      <SettingsSwitchRow
        title="High-contrast dark theme"
        label="High-contrast dark theme"
        checked={draft.highContrastDarkThemeEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, highContrastDarkThemeEnabled: checked }))}
      />
      <h3>Pull requests</h3>
      <SettingsSwitchRow
        title="Create pull requests automatically"
        label="Create pull requests automatically"
        checked={draft.createPullRequestsAutomatically}
        onChange={(checked) => setDraft((current) => ({ ...current, createPullRequestsAutomatically: checked }))}
      />
      <SettingsSwitchRow
        title="Autofix pull requests"
        label="Autofix pull requests"
        checked={draft.autofixPullRequestsEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, autofixPullRequestsEnabled: checked }))}
      />
      <h3>Authorization tokens</h3>
      <SettingsActionRow
        title="Delete"
        detail="Remove saved Claude Code authorization tokens"
        action={actionRowLabel(actionState, 'claude-code-token-delete', 'Delete')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('claude-code-token-delete')}
      />
      <h3>Claude Code (CLI, Desktop, IDE)</h3>
      <SettingsActionRow
        title="Manage"
        detail="Manage Claude Code CLI, Desktop, and IDE connections"
        action={actionRowLabel(actionState, 'claude-code-manage', 'Manage')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('claude-code-manage')}
      />
    </section>
  );
}
