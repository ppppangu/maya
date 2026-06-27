import { RotateCcw } from 'lucide-react';
import { memo, useMemo } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptArtifact, TranscriptMessage, TranscriptProps } from '../../types/components/transcript';
import { MessageMarkdown } from './MessageMarkdown';
import { MessageActions } from './MessageActions';
import { MessageArtifactCards } from './MessageArtifactCards';
import { MessageAttachmentCards } from './MessageAttachmentCards';
import { MessageProtocolCards } from './MessageProtocolCards';
import { MessageVersionControls } from './MessageVersionControls';
import { runAsyncAction } from '../primitives/interaction';

const emptyTranscriptArtifacts: TranscriptArtifact[] = [];

export const MessageRow = memo(function MessageRow({
  artifacts,
  message,
  readOnly,
  userRetryVisible,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
  onAttachmentDownload,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
  onActivityAction,
}: {
  artifacts: TranscriptArtifact[];
  message: TranscriptMessage;
  readOnly: boolean;
  userRetryVisible: boolean;
  onArtifactSelect?: (artifactId: string | null) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: TranscriptMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: 'positive' | 'negative' | null) => MaybePromise<void>;
  onMessageReadAloud?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageRetry?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
  onActivityAction?: NonNullable<TranscriptProps['onActivityAction']>;
}) {
  const assistantArtifacts = useMemo(
    () => (message.role === 'assistant' ? messageArtifactsFor(message, artifacts) : emptyTranscriptArtifacts),
    [artifacts, message],
  );

  return (
    <article className="aui-message" data-role={message.role} data-status={message.status ?? 'complete'}>
      <div className="aui-message-body">
        {message.role === 'user' ? <h2 className="aui-visually-hidden">You said: {message.content}</h2> : null}
        {message.role === 'assistant' ? <h2 className="aui-visually-hidden">Claude responded: {message.content}</h2> : null}
        {message.status === 'error' ? (
          <div className="aui-message-error-panel">
            <strong>{messageErrorTitle(message)}</strong>
            <p>{message.content || 'The response stream failed.'}</p>
            <small>{messageErrorMeta(message)}</small>
          </div>
        ) : (
          <MessageMarkdown content={message.content || (message.status === 'streaming' ? 'Thinking...' : '')} />
        )}
        {message.role === 'user' && message.attachments?.length ? (
          <MessageAttachmentCards attachments={message.attachments} onAttachmentDownload={onAttachmentDownload} />
        ) : null}
        {message.role === 'assistant' ? <MessageProtocolCards message={message} onActivityAction={onActivityAction} /> : null}
        {message.role === 'assistant' && assistantArtifacts.length ? (
          <MessageArtifactCards
            artifacts={assistantArtifacts}
            onArtifactSelect={onArtifactSelect}
            onArtifactDownload={onArtifactDownload}
            onArtifactsDownload={onArtifactsDownload}
          />
        ) : null}
        {message.role === 'assistant' && message.status !== 'streaming' && !readOnly && onMessageVersionChange ? (
          <MessageVersionControls message={message} onVersionChange={onMessageVersionChange} />
        ) : null}
        {!readOnly ? (
          <MessageActions
            message={message}
            onEdit={onMessageEdit}
            onFeedback={onMessageFeedback}
            onReadAloud={onMessageReadAloud}
            onRetry={onMessageRetry}
            userRetryVisible={userRetryVisible}
          />
        ) : null}
      </div>
    </article>
  );
});

function messageArtifactsFor(message: TranscriptMessage, artifacts: TranscriptArtifact[]) {
  const artifactPreviews = message.artifactPreviews ?? [];
  if (!artifactPreviews.length) return artifacts;

  const merged = [...artifacts];
  const existingKeys = new Set(artifacts.flatMap((artifact) => [artifact.id, artifact.title]));

  for (const artifact of artifactPreviews) {
    if (existingKeys.has(artifact.id) || existingKeys.has(artifact.title)) continue;
    merged.push({
      id: artifact.id,
      title: artifact.title,
      subtitle: artifact.preview ?? 'Artifact preview available.',
      meta: `${artifact.artifactType} · Preview`,
      kind: artifact.artifactType === 'code' ? 'code' : artifact.artifactType === 'canvas' ? 'canvas' : 'document',
      content: artifact.preview,
    });
  }

  return merged;
}

function messageErrorTitle(message: TranscriptMessage) {
  if (message.errorCode === 'rateLimited') return 'Rate limit reached';
  if (message.errorCode === 'providerError') return 'Provider interrupted';
  if (message.errorCode === 'malformedStream') return 'Malformed stream';
  return 'Backend error';
}

function messageErrorMeta(message: TranscriptMessage) {
  const retry = message.retryAfterMs ? `Retry after ${Math.ceil(message.retryAfterMs / 1000)}s` : message.recoverable ? 'Retry available' : 'Not recoverable';
  const code = message.errorCode ? `Code ${message.errorCode}` : 'Code backendError';
  return `${code} · ${retry}`;
}
