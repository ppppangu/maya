import { X } from 'lucide-react';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import type { SettingsCustomizeView } from '../../types/components/settings-dialog';
import { useAssistantUiText } from '../localizationContext';
import { actionRowLabel } from './helpers';
import { SettingsActionRow } from './SettingsActionRow';
import { SettingsSwitchRow } from './SettingsSwitchRow';
import type { SettingsActionRunner, SettingsActionState, SettingsDraftSetter } from './types';

export function CapabilitiesSettingsSection({
  actionState,
  allowedDomainInput,
  draft,
  setDraft,
  onAction,
  onAddAllowedDomain,
  onAllowedDomainInputChange,
  onCustomizeBrowse,
}: {
  actionState: SettingsActionState;
  allowedDomainInput: string;
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
  onAction: SettingsActionRunner;
  onAddAllowedDomain: () => void;
  onAllowedDomainInputChange: (value: string) => void;
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`settings.capabilities.${key}`, fallback, values);

  return (
    <section className="aui-settings-section" data-section="capabilities">
      <h2>{t('memory', 'Memory')}</h2>
      <SettingsSwitchRow
        translationKey="chat-search-enabled"
        title="Search and reference chats"
        detail="Let Claude search and reference previous chats when memory is enabled."
        label="Search and reference chats"
        checked={draft.chatSearchEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, chatSearchEnabled: checked }))}
      />
      <SettingsActionRow
        translationKey="memory-start-import"
        title="Start import"
        detail="Import memory when a dedicated importer is connected."
        action={actionRowLabel(actionState, 'memory-start-import', 'Start import')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('memory-start-import')}
      />
      <h2>{t('general', 'General')}</h2>
      <SettingsSwitchRow
        translationKey="tools-load-when-needed"
        title="Load tools when needed"
        detail="Allow Claude to load tools automatically when a prompt calls for them."
        label="Load tools when needed"
        checked={draft.toolsLoadWhenNeeded}
        onChange={(checked) => setDraft((current) => ({ ...current, toolsLoadWhenNeeded: checked }))}
      />
      <SettingsSwitchRow
        translationKey="connector-search-enabled"
        title="Connector search"
        detail="Allow Claude to search connected apps from the connector catalog."
        label="Connector search"
        checked={draft.connectorSearchEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, connectorSearchEnabled: checked }))}
      />
      <SettingsSwitchRow
        translationKey="flagged-message-model-switching"
        title="Switch models when a message is flagged"
        detail="Let Claude switch to a safer model configuration after flagged messages."
        label="Switch models when a message is flagged"
        checked={draft.flaggedMessageModelSwitching}
        onChange={(checked) => setDraft((current) => ({ ...current, flaggedMessageModelSwitching: checked }))}
      />
      <h2>{t('visuals', 'Visuals')}</h2>
      <SettingsSwitchRow
        translationKey="artifacts-enabled"
        title="Artifacts"
        detail="Create and show artifacts in chats when the stream requests them."
        label="Artifacts"
        checked={draft.artifactsEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, artifactsEnabled: checked }))}
      />
      <SettingsSwitchRow
        translationKey="ai-powered-artifacts-enabled"
        title="AI-powered artifacts"
        detail="Allow generated artifacts to use assistant output as their starting point."
        label="AI-powered artifacts"
        checked={draft.aiPoweredArtifactsEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, aiPoweredArtifactsEnabled: checked }))}
      />
      <SettingsSwitchRow
        translationKey="inline-visualizations-enabled"
        title="Inline visualizations"
        detail="Render lightweight visualizations directly inside artifact previews."
        label="Inline visualizations"
        checked={draft.inlineVisualizationsEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, inlineVisualizationsEnabled: checked }))}
      />
      <h2>{t('codeExecution', 'Code execution and file creation')}</h2>
      <SettingsSwitchRow
        translationKey="package-managers-only"
        title="Package managers only"
        detail="Restrict code execution setup to package-manager operations."
        label="Package managers only"
        checked={draft.packageManagersOnly}
        onChange={(checked) => setDraft((current) => ({ ...current, packageManagersOnly: checked }))}
      />
      <label className="aui-settings-domain-input">
        <span>{t('allowedDomainInput', 'Allowed domain input')}</span>
        <div>
          <input
            aria-label={t('allowedDomainInput', 'Allowed domain input')}
            placeholder="example.com"
            value={allowedDomainInput}
            onChange={(event) => onAllowedDomainInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onAddAllowedDomain();
              }
            }}
          />
          <button type="button" onClick={onAddAllowedDomain}>
            {t('add', 'Add')}
          </button>
        </div>
      </label>
      {draft.codeExecutionAllowedDomains.length ? (
        <div className="aui-settings-domain-list" aria-label={t('allowedDomains', 'Allowed domains')}>
          {draft.codeExecutionAllowedDomains.map((domain) => (
            <span key={domain}>
              {domain}
              <button
                type="button"
                aria-label={t('removeDomain', `Remove ${domain}`, { domain })}
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    codeExecutionAllowedDomains: current.codeExecutionAllowedDomains.filter((item) => item !== domain),
                  }))
                }
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="aui-settings-note">{t('noAllowedDomains', 'No allowed domains have been added.')}</p>
      )}
      <h2>{t('skills', 'Skills')}</h2>
      <p className="aui-settings-moved-note">
        {t('skillsMovedPrefix', 'Skills have moved to')}{' '}
        <a
          href="#customize-skills"
          onClick={(event) => {
            event.preventDefault();
            onCustomizeBrowse('skills');
          }}
        >
          {t('customize', 'Customize')}
        </a>
        .
      </p>
    </section>
  );
}
