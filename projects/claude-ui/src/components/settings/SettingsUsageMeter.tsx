import { useAssistantUiText } from '../localizationContext';

export type SettingsUsageLimitMeter = {
  label: string;
  detail: string;
  percent: number;
  usedLabel: string;
};

export function UsageMeter({ meter }: { meter: SettingsUsageLimitMeter }) {
  const text = useAssistantUiText();
  const key = slugKey(meter.label);

  return (
    <div className="aui-settings-usage-meter">
      <span className="aui-settings-usage-meter-copy">
        <span>{text.translate(`settings.usage.meter.${key}.label`, meter.label)}</span>
        <small>{text.translate(`settings.usage.meter.${key}.detail`, meter.detail)}</small>
      </span>
      <span className="aui-settings-usage-progress">
        <span className="aui-settings-usage-track" aria-hidden="true">
          <span style={{ width: `${Math.max(0, Math.min(100, meter.percent))}%` }} />
        </span>
        <small>{text.translate(`settings.usage.meter.${key}.used`, meter.usedLabel)}</small>
      </span>
    </div>
  );
}

function slugKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
