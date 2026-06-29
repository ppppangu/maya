import { useAssistantUiText } from '../localizationContext';
import { slugKey } from './helpers';

export function SettingsActionRow({ action, disabled, detail, onClick, title, translationKey }: {
  action: string;
  disabled?: boolean;
  detail?: string;
  onClick?: () => void;
  title: string;
  translationKey?: string;
}) {
  const text = useAssistantUiText();
  const key = translationKey ?? slugKey(title);
  const translatedTitle = text.translate(`settings.row.${key}.title`, title);
  const translatedDetail = detail ? text.translate(`settings.row.${key}.detail`, detail) : undefined;
  const translatedAction = text.translate(`settings.row.${key}.action.${slugKey(action)}`, action);

  return (
    <button className="aui-settings-large-row" type="button" disabled={disabled} onClick={onClick}>
      <span>
        <strong>{translatedTitle}</strong>
        {translatedDetail ? <small>{translatedDetail}</small> : null}
      </span>
      <b>{translatedAction}</b>
    </button>
  );
}
