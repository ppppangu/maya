import { Square } from 'lucide-react';
import type { TranscriptCompletionReason } from '../../types/components/transcript';

export function renderStopReasonCard(reason: TranscriptCompletionReason | undefined) {
  return (
    <article className="aui-message-protocol-card">
      <span className="aui-message-file-icon">
        <Square size={15} />
      </span>
      <span>
        <strong>{stopReasonTitle(reason)}</strong>
        <small>The stream preserved the terminal stop reason.</small>
      </span>
    </article>
  );
}

function stopReasonTitle(reason: TranscriptCompletionReason | undefined) {
  if (reason === 'lengthLimit') return 'Stopped at length limit';
  if (reason === 'stopSequence') return 'Stopped by sequence';
  if (reason === 'error') return 'Stopped after error';
  return 'Stream stopped';
}
