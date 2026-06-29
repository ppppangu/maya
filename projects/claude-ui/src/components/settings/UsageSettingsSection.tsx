import { RotateCcw } from 'lucide-react';
import { useAssistantUiText } from '../localizationContext';
import { defaultUsageViewState } from './defaultUsageViewState';
import { UsageMeter } from './SettingsUsageMeter';

export function UsageSettingsSection() {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`settings.usage.${key}`, fallback);

  return (
    <section className="aui-settings-section aui-settings-usage-section" data-section="usage">
      <div className="aui-settings-usage-heading">
        <h2>{t('planUsageLimits', 'Plan usage limits')}</h2>
        <span>{t('plan', defaultUsageViewState.plan)}</span>
      </div>
      <UsageMeter meter={defaultUsageViewState.currentSession} />

      <h3>{t('weeklyLimits', 'Weekly limits')}</h3>
      <a className="aui-settings-usage-help" href={defaultUsageViewState.weeklyLimits.helpHref}>
        {t('weeklyHelp', defaultUsageViewState.weeklyLimits.helpLabel)}
      </a>
      <div className="aui-settings-usage-meter-list">
        {defaultUsageViewState.weeklyLimits.meters.map((meter) => (
          <UsageMeter key={meter.label} meter={meter} />
        ))}
      </div>
      <div className="aui-settings-usage-updated">
        <span>{t('weeklyLastUpdated', defaultUsageViewState.weeklyLimits.lastUpdatedLabel)}</span>
        <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
      </div>

      <div className="aui-settings-usage-credits">
        <h3>{t('creditsTitle', defaultUsageViewState.credits.title)}</h3>
        <div className="aui-settings-usage-credit-row">
          <p>
            {t('creditsDescription', defaultUsageViewState.credits.description)}{' '}
            <a href={defaultUsageViewState.credits.helpHref}>{t('creditsHelp', defaultUsageViewState.credits.helpLabel)}</a>
          </p>
          <span className="aui-settings-usage-credit-switch" aria-hidden="true">
            <span />
          </span>
        </div>
      </div>
    </section>
  );
}
