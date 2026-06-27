import { Copy, PenLine, RotateCcw, ThumbsDown, ThumbsUp, Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptMessage } from '../../types/components/transcript';
import { runAsyncAction } from '../primitives/interaction';
import { formatShortDate } from './messageFormatters';

export function MessageActions({
  message,
  onEdit,
  onFeedback,
  onReadAloud,
  onRetry,
  userRetryVisible = true,
}: {
  message: TranscriptMessage;
  onEdit?: (message: TranscriptMessage) => void;
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative' | null) => MaybePromise<void>;
  onReadAloud?: (message: TranscriptMessage) => MaybePromise<void>;
  onRetry?: (message: TranscriptMessage) => MaybePromise<void>;
  userRetryVisible?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (message.status === 'streaming') return null;

  const copyMessage = async () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
    try {
      await navigator.clipboard?.writeText(message.content);
    } catch {
      // Some embedded browser environments do not expose clipboard writes; keep the UI receipt.
    }
  };

  if (message.role === 'user') {
    return (
      <div className="aui-message-actions" aria-label="Message actions">
        {message.privacy ? <span className="aui-message-action-date">{formatShortDate(message.privacy.submittedAt)}</span> : null}
        {userRetryVisible && onRetry ? (
          <button type="button" aria-label="Retry" title="Retry" data-testid="action-bar-retry" onClick={() => runAsyncAction(() => onRetry(message))}>
            <RotateCcw size={14} />
          </button>
        ) : null}
        {onEdit ? (
          <button type="button" aria-label="Edit" title="Edit" data-testid="action-bar-edit" onClick={() => onEdit(message)}>
            <PenLine size={14} />
          </button>
        ) : null}
        <button
          type="button"
          aria-label={copied ? 'Copied' : 'Copy'}
          title={copied ? 'Copied' : 'Copy'}
          data-testid="action-bar-copy"
          onClick={copyMessage}
        >
          <Copy size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="aui-message-actions" aria-label="Message actions">
      <button
        type="button"
        aria-label={copied ? 'Copied' : 'Copy'}
        title={copied ? 'Copied' : 'Copy'}
        data-testid="action-bar-copy"
        onClick={copyMessage}
      >
        <Copy size={14} />
      </button>
      {onReadAloud ? (
        <button
          type="button"
          aria-label="Read aloud"
          title="Read aloud"
          data-testid="action-bar-read-aloud"
          onClick={() => runAsyncAction(() => onReadAloud(message))}
          aria-pressed={Boolean(message.readAloudAt)}
        >
          <Volume2 size={14} />
        </button>
      ) : null}
      {onFeedback ? (
        <>
          <button
            type="button"
            aria-label="Give positive feedback"
            title="Give positive feedback"
            aria-pressed={message.feedback === 'positive'}
            onClick={() => runAsyncAction(() => onFeedback(message.id, message.feedback === 'positive' ? null : 'positive'))}
          >
            <ThumbsUp size={14} />
          </button>
          <button
            type="button"
            aria-label="Give negative feedback"
            title="Give negative feedback"
            aria-pressed={message.feedback === 'negative'}
            onClick={() => runAsyncAction(() => onFeedback(message.id, message.feedback === 'negative' ? null : 'negative'))}
          >
            <ThumbsDown size={14} />
          </button>
        </>
      ) : null}
      {onRetry ? (
        <button type="button" aria-label="Retry" title="Retry" data-testid="action-bar-retry" onClick={() => runAsyncAction(() => onRetry(message))}>
          <RotateCcw size={14} />
        </button>
      ) : null}
    </div>
  );
}
