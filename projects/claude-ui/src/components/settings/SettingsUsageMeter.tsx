export type SettingsUsageLimitMeter = {
  label: string;
  detail: string;
  percent: number;
  usedLabel: string;
};

export function UsageMeter({ meter }: { meter: SettingsUsageLimitMeter }) {
  return (
    <div className="aui-settings-usage-meter">
      <span className="aui-settings-usage-meter-copy">
        <span>{meter.label}</span>
        <small>{meter.detail}</small>
      </span>
      <span className="aui-settings-usage-progress">
        <span className="aui-settings-usage-track" aria-hidden="true">
          <span style={{ width: `${Math.max(0, Math.min(100, meter.percent))}%` }} />
        </span>
        <small>{meter.usedLabel}</small>
      </span>
    </div>
  );
}
