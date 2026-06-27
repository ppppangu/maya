import { SettingsToggle } from './SettingsToggle';

export function SettingsSwitchRow({
  checked,
  detail,
  label,
  onChange,
  title,
}: {
  checked: boolean;
  detail?: string;
  label: string;
  onChange: (checked: boolean) => void;
  title: string;
}) {
  return (
    <div className="aui-settings-switch-row">
      <span>
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      <SettingsToggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}
