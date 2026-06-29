import type { WorkspaceAccountSession } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { actionRowLabel } from './helpers';
import { SettingsActionRow } from './SettingsActionRow';
import { SettingsActiveSessionsTable } from './SettingsActiveSessionsTable';
import type { SettingsActionRunner, SettingsActionState } from './types';

export function AccountSettingsSection({
  accountSessions,
  actionState,
  onAction,
}: {
  accountSessions: WorkspaceAccountSession[];
  actionState: SettingsActionState;
  onAction: SettingsActionRunner;
}) {
  const text = useAssistantUiText();

  return (
    <section className="aui-settings-section" data-section="account">
      <h3>{text.translate('settings.account.heading', 'Account')}</h3>
      <SettingsActionRow
        translationKey="logout-all-devices"
        title="Log out of all devices"
        action={actionRowLabel(actionState, 'logout-all-devices', 'Log out')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('logout-all-devices')}
      />
      <SettingsActionRow
        translationKey="delete-account"
        title="Delete account"
        detail="To delete your account, please cancel your Claude Max subscription first."
        action={actionRowLabel(actionState, 'delete-account', 'Delete account')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('delete-account')}
      />
      <SettingsActionRow
        translationKey="copy-organization-id"
        title="Organization ID"
        detail="00000000-0000-4000-8000-000000000000"
        action={actionRowLabel(actionState, 'copy-organization-id', 'Copy organization ID')}
        disabled={actionState.status === 'running'}
        onClick={() => onAction('copy-organization-id')}
      />
      <h3>{text.settings.activeSessions}</h3>
      <SettingsActiveSessionsTable actionState={actionState} sessions={accountSessions} onAction={onAction} />
    </section>
  );
}
