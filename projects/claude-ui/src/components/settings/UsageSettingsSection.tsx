import { RotateCcw } from 'lucide-react';
import { defaultUsageViewState } from './defaultUsageViewState';
import { UsageMeter } from './SettingsUsageMeter';

export function UsageSettingsSection() {
  return (
    <section className="aui-settings-section aui-settings-usage-section" data-section="usage">
      <div className="aui-settings-usage-heading">
        <h2>Plan usage limits</h2>
        <span>{defaultUsageViewState.plan}</span>
      </div>
      <UsageMeter meter={defaultUsageViewState.currentSession} />

      <h3>Weekly limits</h3>
      <a className="aui-settings-usage-help" href={defaultUsageViewState.weeklyLimits.helpHref}>
        {defaultUsageViewState.weeklyLimits.helpLabel}
      </a>
      <div className="aui-settings-usage-meter-list">
        {defaultUsageViewState.weeklyLimits.meters.map((meter) => (
          <UsageMeter key={meter.label} meter={meter} />
        ))}
      </div>
      <div className="aui-settings-usage-updated">
        <span>{defaultUsageViewState.weeklyLimits.lastUpdatedLabel}</span>
        <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
      </div>

      <div className="aui-settings-usage-credits">
        <h3>{defaultUsageViewState.credits.title}</h3>
        <div className="aui-settings-usage-credit-row">
          <p>
            {defaultUsageViewState.credits.description}{' '}
            <a href={defaultUsageViewState.credits.helpHref}>{defaultUsageViewState.credits.helpLabel}</a>
          </p>
          <span className="aui-settings-usage-credit-switch" aria-hidden="true">
            <span />
          </span>
        </div>
      </div>
    </section>
  );
}
