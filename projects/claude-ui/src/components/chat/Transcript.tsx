import { ChevronDown } from 'lucide-react';
import { memo, useMemo, useRef } from 'react';
import type { TranscriptArtifact, TranscriptProps } from '../../types/components/transcript';
import { MessageRow } from '../message/MessageRow';

const emptyTranscriptArtifacts: TranscriptArtifact[] = [];

export const Transcript = memo(function Transcript({
  artifacts = [],
  messages,
  readOnly = false,
  userRetryVisible = true,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
  onAttachmentDownload,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
}: TranscriptProps) {
  const lastAssistantMessageId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === 'assistant' && message.status !== 'streaming') return message.id;
    }
    return undefined;
  }, [messages]);
  const transcriptRef = useRef<HTMLDivElement>(null);

  return (
    <>
    <div className="aui-message-transcript" aria-label="Conversation" ref={transcriptRef}>
      {messages.map((message) => (
        <MessageRow
          key={message.id}
          artifacts={message.id === lastAssistantMessageId ? artifacts : emptyTranscriptArtifacts}
          message={message}
          readOnly={readOnly}
          userRetryVisible={userRetryVisible}
          onArtifactSelect={onArtifactSelect}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onAttachmentDownload={onAttachmentDownload}
          onMessageEdit={onMessageEdit}
          onMessageFeedback={onMessageFeedback}
          onMessageReadAloud={onMessageReadAloud}
          onMessageRetry={onMessageRetry}
          onMessageVersionChange={onMessageVersionChange}
        />
      ))}
    </div>
    {!readOnly ? (
      <button
        className="aui-scroll-bottom"
        type="button"
        aria-label="Scroll to bottom"
        onClick={() => {
          const transcript = transcriptRef.current;
          if (!transcript) return;
          transcript.scrollTo({
            top: transcript.scrollHeight,
            behavior: shouldReduceMotion(transcript) ? 'auto' : 'smooth',
          });
        }}
      >
        <ChevronDown size={16} />
      </button>
    ) : null}
    </>
  );
});

function shouldReduceMotion(element: HTMLElement) {
  const root = element.closest<HTMLElement>('.aui-root');
  const motion = root?.dataset.motion;
  if (motion === 'reduced') return true;
  return motion === 'system' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
