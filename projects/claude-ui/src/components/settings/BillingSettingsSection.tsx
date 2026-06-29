import { Briefcase } from 'lucide-react';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { settingsPlanHeading } from './labels';

export function BillingSettingsSection({ draft }: { draft: WorkspaceSettingsSummary }) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`settings.billing.${key}`, fallback);

  return (
    <section className="aui-settings-section aui-settings-billing-section" data-section="billing">
      <div className="aui-settings-billing-plan">
        <span className="aui-settings-billing-plan-icon" aria-hidden="true">
          <Briefcase size={20} strokeWidth={1.9} />
        </span>
        <span className="aui-settings-billing-plan-copy">
          <h2>{text.translate('settings.billing.planHeading', settingsPlanHeading(draft.plan))}</h2>
          <p>{t('planDetail', '20x more usage than Pro')}</p>
        </span>
        <a href="/upgrade?from=billing">{t('adjustPlan', 'Adjust plan')}</a>
      </div>
      <div className="aui-settings-billing-subscription">
        <h3>{t('androidTitle', 'Subscribed via Android app')}</h3>
        <p>{t('androidDetail', 'Manage subscription and view invoices on your Android device')}</p>
      </div>
    </section>
  );
}
