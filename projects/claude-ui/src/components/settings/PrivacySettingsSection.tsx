import { ExternalLink } from 'lucide-react';
import type { WorkspaceSettingsSection, WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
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
  return (
    <section className="aui-settings-section aui-settings-privacy-section" data-section="privacy">
      <div className="aui-settings-privacy-info-card">
        <p>
          Anthropic believes in transparent data practices. Learn how your information is protected when using Anthropic products, and visit our{' '}
          <a href="https://privacy.anthropic.com/">Privacy Center</a> and{' '}
          <a href="https://www.anthropic.com/legal/privacy">Privacy Policy</a> for more details.
        </p>
        <PrivacyInfoRow label="How we protect your data" />
        <PrivacyInfoRow label="How we use your data" />
      </div>

      <h3>Preferences</h3>
      <PrivacySwitchRow
        title="Location metadata"
        detail="Allow Claude to use coarse location metadata (city/region) to improve product experiences."
        helpHref="https://support.anthropic.com/"
        checked={draft.locationMetadataEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, locationMetadataEnabled: checked }))}
      />
      <PrivacySwitchRow
        title="Help improve our AI models"
        detail="Allow the use of your chats and coding sessions to train and improve Anthropic AI models."
        helpHref="https://privacy.anthropic.com/"
        checked={draft.dataTrainingEnabled}
        onChange={(checked) => setDraft((current) => ({ ...current, dataTrainingEnabled: checked }))}
      />

      <h3>Your data</h3>
      <PrivacyDataRow
        title="Export data"
        action={dataExportState.status === 'exporting' ? 'Exporting...' : dataExportState.status === 'complete' ? 'Exported' : 'Export data'}
        disabled={dataExportState.status === 'exporting'}
        onClick={onDataExport}
      />
      <PrivacyDataRow
        title="Shared chats"
        action={actionRowLabel(actionState, 'shared-chats', 'Manage')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('shared-chats')}
      />
      <PrivacyDataRow
        title="Memory preferences"
        action={
          <>
            <span>Manage</span>
            <ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />
          </>
        }
        onClick={() => onSectionChange('capabilities')}
      />
    </section>
  );
}
