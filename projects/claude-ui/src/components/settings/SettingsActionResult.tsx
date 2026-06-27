import type { WorkspaceSettingsActionReceipt } from '../../types/workspace/domain/index';

export function SettingsActionResult({ onClose, receipt }: { onClose: () => void; receipt: WorkspaceSettingsActionReceipt }) {
  return (
    <section className="aui-settings-action-result" role="status" aria-live="polite" aria-label={`${receipt.title} result`}>
      <div>
        <span className={`aui-settings-action-status aui-settings-action-status-${receipt.status}`}>{settingsActionStatusLabel(receipt.status)}</span>
        <strong>{receipt.title}</strong>
        <small>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(receipt.generatedAt))}</small>
      </div>
      <p>{receipt.summary}</p>
      <ul>
        {receipt.details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
      {receipt.metadata ? (
        <dl>
          {Object.entries(receipt.metadata).map(([key, value]) => (
            <div key={key}>
              <dt>{settingsMetadataLabel(key)}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <button type="button" onClick={onClose}>
        Done
      </button>
    </section>
  );
}

function settingsActionStatusLabel(status: WorkspaceSettingsActionReceipt['status']) {
  if (status === 'attention') return 'Needs confirmation';
  return 'Complete';
}

function settingsMetadataLabel(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase());
}
