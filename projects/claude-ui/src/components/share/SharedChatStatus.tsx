export function SharedChatStatus({
  actionLabel,
  detail,
  title,
  onAction,
}: {
  actionLabel?: string;
  detail: string;
  title: string;
  onAction?: () => void;
}) {
  return (
    <div className="aui-shared-status" role="status">
      <span className="aui-side-brand-mark" aria-hidden="true" />
      <h1>{title}</h1>
      <p>{detail}</p>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
