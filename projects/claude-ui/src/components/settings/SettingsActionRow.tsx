export function SettingsActionRow({
  action,
  disabled,
  detail,
  onClick,
  title,
}: {
  action: string;
  disabled?: boolean;
  detail?: string;
  onClick?: () => void;
  title: string;
}) {
  return (
    <button className="aui-settings-large-row" type="button" disabled={disabled} onClick={onClick}>
      <span>
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      <b>{action}</b>
    </button>
  );
}
