import { Square } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { TranscriptCompletionReason } from '../../types/components/transcript';

export function renderStopReasonCard(reason: TranscriptCompletionReason | undefined, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card">
      <span className="aui-message-file-icon">
        <Square size={15} />
      </span>
      <span>
        <strong>{stopReasonTitle(reason, text)}</strong>
        <small>{text.translate('message.protocol.stop.meta', 'The stream preserved the terminal stop reason.')}</small>
      </span>
    </article>
  );
}

function stopReasonTitle(reason: TranscriptCompletionReason | undefined, text: AssistantUiText) {
  if (reason === 'lengthLimit') return text.translate('message.protocol.stop.lengthLimit', 'Stopped at length limit');
  if (reason === 'stopSequence') return text.translate('message.protocol.stop.stopSequence', 'Stopped by sequence');
  if (reason === 'error') return text.translate('message.protocol.stop.error', 'Stopped after error');
  return text.translate('message.protocol.stop.default', 'Stream stopped');
}
