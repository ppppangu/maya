import { Gauge } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { TranscriptUsageNotice } from '../../types/components/transcript';

export function renderMessageLimitCard(limit: TranscriptUsageNotice, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card">
      <span className="aui-message-file-icon">
        <Gauge size={16} />
      </span>
      <span>
        <strong>{messageLimitTitle(limit, text)}</strong>
        <small>{messageLimitMeta(limit, text)}</small>
      </span>
    </article>
  );
}

function messageLimitTitle(limit: TranscriptUsageNotice, text: AssistantUiText) {
  if (limit.remaining === 0) return text.translate('message.protocol.limit.reached', 'Message limit reached');
  if (typeof limit.remaining === 'number') {
    const unit = limit.remaining === 1
      ? text.translate('message.protocol.limit.messageRemaining', 'message remaining')
      : text.translate('message.protocol.limit.messagesRemaining', 'messages remaining');
    return `${limit.remaining} ${unit}`;
  }
  return text.translate('message.protocol.limit.checked', 'Message limit checked');
}

function messageLimitMeta(limit: TranscriptUsageNotice, text: AssistantUiText) {
  const reset = limit.resetsAt
    ? text.message.messageLimitResetsAt(text.formatDate(limit.resetsAt))
    : text.translate('message.protocol.limit.resetUnavailable', 'Reset window unavailable');
  const scope = limit.claim ? ` · ${limit.claim}` : '';
  return `${limit.kind}${scope} · ${reset}`;
}
