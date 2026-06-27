import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { SettingsToggle } from './SettingsToggle';

export function PrivacyInfoRow({ label }: { label: string }) {
  return (
    <button className="aui-settings-privacy-info-row" type="button">
      <span>{label}</span>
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
}: {
  checked: boolean;
  detail: string;
  helpHref: string;
  onChange: (checked: boolean) => void;
  title: string;
}) {
  return (
    <div className="aui-settings-privacy-switch-row">
      <span>
        <span>{title}</span>
        <small>
          {detail} <a href={helpHref}>Learn more</a>.
        </small>
      </span>
      <SettingsToggle label={title} checked={checked} onChange={onChange} />
    </div>
  );
}

export function PrivacyDataRow({
  action,
  disabled,
  onClick,
  title,
}: {
  action: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  title: string;
}) {
  return (
    <div className="aui-settings-privacy-data-row">
      <span>{title}</span>
      <button type="button" disabled={disabled} onClick={onClick}>
        {action}
      </button>
    </div>
  );
}
