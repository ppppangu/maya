import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAssistantUiText } from '../localizationContext';
import { slugKey } from './helpers';
import { SettingsToggle } from './SettingsToggle';

export function PrivacyInfoRow({ label, translationKey }: { label: string; translationKey?: string }) {
  const text = useAssistantUiText();
  const translatedLabel = text.translate(`settings.privacy.info.${translationKey ?? slugKey(label)}`, label);

  return (
    <button className="aui-settings-privacy-info-row" type="button">
      <span>{translatedLabel}</span>
      <ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}

export function PrivacySwitchRow({
  checked,
  detail,
  helpHref,
  onChange,
  title,
  translationKey,
}: {
  checked: boolean;
  detail: string;
  helpHref: string;
  onChange: (checked: boolean) => void;
  title: string;
  translationKey?: string;
}) {
  const text = useAssistantUiText();
  const key = translationKey ?? slugKey(title);
  const translatedTitle = text.translate(`settings.privacy.row.${key}.title`, title);
  const translatedDetail = text.translate(`settings.privacy.row.${key}.detail`, detail);
  const learnMore = text.translate('settings.privacy.learnMore', 'Learn more');

  return (
    <div className="aui-settings-privacy-switch-row">
      <span>
        <span>{translatedTitle}</span>
        <small>
          {translatedDetail} <a href={helpHref}>{learnMore}</a>.
        </small>
      </span>
      <SettingsToggle label={translatedTitle} checked={checked} onChange={onChange} />
    </div>
  );
}

export function PrivacyDataRow({
  action,
  disabled,
  onClick,
  title,
  translationKey,
}: {
  action: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  title: string;
  translationKey?: string;
}) {
  const text = useAssistantUiText();
  const key = translationKey ?? slugKey(title);
  const translatedTitle = text.translate(`settings.privacy.data.${key}.title`, title);
  const translatedAction = typeof action === 'string' ? text.translate(`settings.privacy.data.${key}.action.${slugKey(action)}`, action) : action;

  return (
    <div className="aui-settings-privacy-data-row">
      <span>{translatedTitle}</span>
      <button type="button" disabled={disabled} onClick={onClick}>
        {translatedAction}
      </button>
    </div>
  );
}
