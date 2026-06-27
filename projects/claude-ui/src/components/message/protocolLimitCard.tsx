import { Gauge } from 'lucide-react';
import type { TranscriptStreamMessageLimit } from '../../types/components/transcript';
import { formatShortDate } from './messageFormatters';

export function renderMessageLimitCard(limit: TranscriptStreamMessageLimit) {
  return (
    <article className="aui-message-protocol-card">
      <span className="aui-message-file-icon">
        <Gauge size={16} />
      </span>
      <span>
        <strong>{messageLimitTitle(limit)}</strong>
        <small>{messageLimitMeta(limit)}</small>
      </span>
    </article>
  );
}

function messageLimitTitle(limit: TranscriptStreamMessageLimit) {
  if (limit.remaining === 0) return 'Message limit reached';
  if (typeof limit.remaining === 'number') return `${limit.remaining} messages remaining`;
  return 'Message limit checked';
}

function messageLimitMeta(limit: TranscriptStreamMessageLimit) {
  const reset = limit.resetsAt ? `Resets ${formatShortDate(limit.resetsAt)}` : 'Reset window unavailable';
  const scope = limit.claim ? ` · ${limit.claim}` : '';
  return `${limit.kind}${scope} · ${reset}`;
}
