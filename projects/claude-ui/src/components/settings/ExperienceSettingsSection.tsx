import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { settingBrowserExtensionDefaultPolicy } from './draft';
import type { SettingsDraftSetter } from './types';

export function ExperienceSettingsSection({
  draft,
  setDraft,
}: {
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`settings.experience.${key}`, fallback, values);

  return (
    <section className="aui-settings-section" data-section="browser-extension">
      <h3>{t('chromeSettings', `${text.assistantName} in Chrome settings`, { assistantName: text.assistantName })}</h3>
      <h3>{t('sitePermissions', 'Site permissions')}</h3>
      <label>
        <span>{t('selectDefaultPolicy', 'Select default policy')}</span>
        <select
          aria-label={t('selectDefaultPolicy', 'Select default policy')}
          value={draft.browserExtensionDefaultPolicy}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              browserExtensionDefaultPolicy: settingBrowserExtensionDefaultPolicy(event.target.value),
            }))
          }
        >
          <option value="ask">{t('ask', 'Ask')}</option>
          <option value="allow">{t('allow', 'Allow')}</option>
          <option value="deny">{t('deny', 'Deny')}</option>
        </select>
      </label>
    </section>
  );
}
