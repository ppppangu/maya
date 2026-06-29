import { ExternalLink } from 'lucide-react';
import type { WorkspaceSettingsSection, WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { actionRowLabel } from './helpers';
import { PrivacyDataRow, PrivacyInfoRow, PrivacySwitchRow } from './PrivacySettingsRows';
import type {
  SettingsActionRunner,
  SettingsActionState,
  SettingsDataExportState,
  SettingsDraftSetter,
} from './types';

export function PrivacySettingsSection({
  actionState,
  dataExportState,
  draft,
  setDraft,
  onAction,
  onDataExport,
  onSectionChange,
}: {
  actionState: SettingsActionState;
  dataExportState: SettingsDataExportState;
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
  onAction: SettingsActionRunner;
  onDataExport: () => void;
  onSectionChange: (section: WorkspaceSettingsSection) => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`settings.privacy.${key}`, fallback, values);

  return (
    <section className="aui-settings-section aui-settings-privacy-section" data-section="privacy">
      <div className="aui-settings-privacy-info-card">
        <p>
          {t('intro', `${text.providerName} believes in transparent data practices. Learn how your information is protected when using ${text.providerName} products, and visit our`, { providerName: text.providerName })}{' '}
          <a href="https://privacy.anthropic.com/">{t('privacyCenter', 'Privacy Center')}</a> {t('and', 'and')}{' '}
          <a href="https://www.anthropic.com/legal/privacy">{t('privacyPolicy', 'Privacy Policy')}</a> {t('detailsSuffix', 'for more details.')}
        </p>
        <PrivacyInfoRow translationKey="data-protection" label="How we protect your data" />
        <PrivacyInfoRow translationKey="data-use" label="How we use your data" />
      </div>

      <h3>{t('preferences', 'Preferences')}</h3>
      <PrivacySwitchRow
        translationKey="location-metadata"
        title="Location metadata"
        detail="Allow Claude to use coarse location metadata (city/region) to improve product experiences."
        helpHref="https://support.anthropic.com/"
        checked={draft.locationMetadataEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, locationMetadataEnabled: checked }))}
      />
      <PrivacySwitchRow
        translationKey="data-training-enabled"
        title="Help improve our AI models"
        detail="Allow the use of your chats and coding sessions to train and improve Anthropic AI models."
        helpHref="https://privacy.anthropic.com/"
        checked={draft.dataTrainingEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, dataTrainingEnabled: checked }))}
      />

      <h3>{t('yourData', 'Your data')}</h3>
      <PrivacyDataRow
        translationKey="export-data"
        title="Export data"
        action={dataExportState.status === 'exporting' ? t('exporting', 'Exporting...') : dataExportState.status === 'complete' ? t('exported', 'Exported') : t('exportDataAction', 'Export data')}
        disabled={dataExportState.status === 'exporting'}
        onClick={onDataExport}
      />
      <PrivacyDataRow
        translationKey="shared-chats"
        title="Shared chats"
        action={actionRowLabel(actionState, 'shared-chats', 'Manage')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('shared-chats')}
      />
      <PrivacyDataRow
        translationKey="memory-preferences"
        title="Memory preferences"
        action={
          <>
            <span>{t('manage', 'Manage')}</span>
            <ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />
          </>
        }
        onClick={() => onSectionChange('capabilities')}
      />
    </section>
  );
}
