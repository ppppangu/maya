import { Briefcase } from 'lucide-react';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { settingsPlanHeading } from './labels';

export function BillingSettingsSection({ draft }: { draft: WorkspaceSettingsSummary }) {
  return (
    <section className="aui-settings-section aui-settings-billing-section" data-section="billing">
      <div className="aui-settings-billing-plan">
        <span className="aui-settings-billing-plan-icon" aria-hidden="true">
          <Briefcase size={20} strokeWidth={1.9} />
        </span>
        <span className="aui-settings-billing-plan-copy">
          <h2>{settingsPlanHeading(draft.plan)}</h2>
          <p>20x more usage than Pro</p>
        </span>
        <a href="/upgrade?from=billing">Adjust plan</a>
      </div>
      <div className="aui-settings-billing-subscription">
        <h3>Subscribed via Android app</h3>
        <p>Manage subscription and view invoices on your Android device</p>
      </div>
    </section>
  );
}
