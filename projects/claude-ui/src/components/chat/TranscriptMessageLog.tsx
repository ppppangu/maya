import type { TranscriptArtifact, TranscriptMessage, TranscriptProps } from '../../types/components/transcript';
import { useAssistantUiText } from '../localizationContext';
import { MessageRow } from '../message/MessageRow';

const emptyTranscriptArtifacts: TranscriptArtifact[] = [];

export type TranscriptMessageRowHandlers = Pick<
  TranscriptProps,
  | 'onArtifactSelect'
  | 'onArtifactDownload'
  | 'onArtifactsDownload'
  | 'onAttachmentDownload'
  | 'onMessageEdit'
  | 'onMessageFeedback'
  | 'onMessageReadAloud'
  | 'onMessageRetry'
  | 'onMessageVersionChange'
>;

export function TranscriptMessageLog({
  activeActivityAction,
  artifacts,
  hasActionableActivity,
  hasStreamingMessages,
  lastAssistantMessageId,
  messageRowHandlers,
  readOnly,
  userRetryVisible,
  visibleMessages,
}: {
  activeActivityAction?: NonNullable<TranscriptProps['onActivityAction']>;
  artifacts: TranscriptArtifact[];
  hasActionableActivity: boolean;
  hasStreamingMessages: boolean;
  lastAssistantMessageId?: string;
  messageRowHandlers: TranscriptMessageRowHandlers;
  readOnly: boolean;
  userRetryVisible: boolean;
  visibleMessages: TranscriptMessage[];
}) {
  const text = useAssistantUiText();

  return (
    <div
      className="aui-message-log"
      role="log"
      aria-label={text.transcript.logLabel}
      aria-relevant="additions"
      aria-busy={hasStreamingMessages && !hasActionableActivity ? true : undefined}
    >
      {visibleMessages.map((message) => (
        <MessageRow
          key={message.id}
          artifacts={message.id === lastAssistantMessageId ? artifacts : emptyTranscriptArtifacts}
          message={message}
          readOnly={readOnly}
          userRetryVisible={userRetryVisible}
          onActivityAction={activeActivityAction}
          {...messageRowHandlers}
        />
      ))}
    </div>
  );
}
