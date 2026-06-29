import { useAssistantUiText } from '../localizationContext';
import { slugKey } from './helpers';
import { SettingsToggle } from './SettingsToggle';

export function SettingsSwitchRow({
  checked,
  detail,
  label,
  onChange,
  title,
  translationKey,
}: {
  checked: boolean;
  detail?: string;
  label: string;
  onChange: (checked: boolean) => void;
  title: string;
  translationKey?: string;
}) {
  const text = useAssistantUiText();
  const key = translationKey ?? slugKey(title);
  const translatedTitle = text.translate(`settings.row.${key}.title`, title);
  const translatedDetail = detail ? text.translate(`settings.row.${key}.detail`, detail) : undefined;
  const translatedLabel = text.translate(`settings.row.${key}.label`, label);

  return (
    <div className="aui-settings-switch-row">
      <span>
        <strong>{translatedTitle}</strong>
        {translatedDetail ? <small>{translatedDetail}</small> : null}
      </span>
      <SettingsToggle label={translatedLabel} checked={checked} onChange={onChange} />
    </div>
  );
}
