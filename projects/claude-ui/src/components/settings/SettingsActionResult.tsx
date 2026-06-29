import type { WorkspaceSettingsActionReceipt } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';

export function SettingsActionResult({ onClose, receipt }: { onClose: () => void; receipt: WorkspaceSettingsActionReceipt }) {
  const text = useAssistantUiText();

  return (
    <section className="aui-settings-action-result" role="status" aria-live="polite" aria-label={text.settings.actionResultLabel(receipt.title)}>
      <div>
        <span className={`aui-settings-action-status aui-settings-action-status-${receipt.status}`}>{settingsActionStatusLabel(receipt.status, text)}</span>
        <strong>{receipt.title}</strong>
        <small>{text.formatDate(receipt.generatedAt)}</small>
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
              <dt>{text.translate(`settings.action.metadata.${key}`, settingsMetadataLabel(key))}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <button type="button" onClick={onClose}>
        {text.settings.actionDone}
      </button>
    </section>
  );
}

function settingsActionStatusLabel(status: WorkspaceSettingsActionReceipt['status'], text: ReturnType<typeof useAssistantUiText>) {
  if (status === 'attention') return text.settings.actionStatusAttention;
  return text.settings.actionStatusComplete;
}

function settingsMetadataLabel(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase());
}
