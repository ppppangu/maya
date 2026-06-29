import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { TranscriptProps } from '../../types/components/transcript';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from '../localizationContext';
import { TranscriptHistoryControl } from './TranscriptHistoryControl';
import { TranscriptMessageLog } from './TranscriptMessageLog';
import { TranscriptScrollBottomButton } from './TranscriptScrollBottomButton';
import { boundedVisibleMessageCount, transcriptVisibleMessages } from './transcriptWindow';

export const Transcript = memo(function Transcript({
  artifacts = [],
  emptyLabel,
  initialVisibleMessageCount = 48,
  localization,
  messageWindowing = true,
  messages,
  readOnly = false,
  userRetryVisible = true,
  visibleMessageIncrement = 48,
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
}: TranscriptProps) {
  const text = useResolvedAssistantUiText(localization);
  const [visibleMessageCount, setVisibleMessageCount] = useState(() =>
    boundedVisibleMessageCount(messages.length, initialVisibleMessageCount),
  );
  const windowingEnabled = messageWindowing !== false;
  const visibleMessages = useMemo(
    () => transcriptVisibleMessages(messages, visibleMessageCount, windowingEnabled),
    [messages, visibleMessageCount, windowingEnabled],
  );
  const hiddenMessageCount = Math.max(0, messages.length - visibleMessages.length);
  const lastAssistantMessageId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === 'assistant' && message.status !== 'streaming') return message.id;
    }
    return undefined;
  }, [messages]);
  const hasStreamingMessages = useMemo(() => messages.some((message) => message.status === 'streaming'), [messages]);
  const hasActionableActivity = useMemo(
    () =>
      messages.some((message) =>
        message.activity?.some(
          (activity) =>
            activity.actions?.some((action) => !action.disabled) ||
            activity.lifecycle === 'approvalRequested' ||
            activity.lifecycle === 'resumable',
        ),
      ),
    [messages],
  );
  const activeActivityAction = readOnly ? undefined : onActivityAction;
  const transcriptRef = useRef<HTMLDivElement>(null);
  const messageRowHandlers = {
    onArtifactSelect,
    onArtifactDownload,
    onArtifactsDownload,
    onAttachmentDownload,
    onMessageEdit,
    onMessageFeedback,
    onMessageReadAloud,
    onMessageRetry,
    onMessageVersionChange,
  };

  useEffect(() => {
    setVisibleMessageCount((currentCount) =>
      boundedVisibleMessageCount(messages.length, Math.max(currentCount, initialVisibleMessageCount)),
    );
  }, [initialVisibleMessageCount, messages.length]);

  return (
    <AssistantUiTextProvider text={text}>
    <>
      <div className="aui-message-transcript" dir={text.dir} lang={text.locale} ref={transcriptRef}>
        {messages.length ? (
          <>
            {hiddenMessageCount ? (
              <TranscriptHistoryControl
                hiddenMessageCount={hiddenMessageCount}
                visibleMessageIncrement={visibleMessageIncrement}
                onShowMore={() =>
                  setVisibleMessageCount((currentCount) =>
                    boundedVisibleMessageCount(messages.length, currentCount + visibleMessageIncrement),
                  )
                }
              />
            ) : null}
            <TranscriptMessageLog
              activeActivityAction={activeActivityAction}
              artifacts={artifacts}
              hasActionableActivity={hasActionableActivity}
              hasStreamingMessages={hasStreamingMessages}
              lastAssistantMessageId={lastAssistantMessageId}
              messageRowHandlers={messageRowHandlers}
              readOnly={readOnly}
              userRetryVisible={userRetryVisible}
              visibleMessages={visibleMessages}
            />
          </>
        ) : (
          <p className="aui-message-empty">{emptyLabel ?? text.transcript.emptyLabel}</p>
        )}
      </div>
      {!readOnly ? <TranscriptScrollBottomButton transcriptRef={transcriptRef} /> : null}
    </>
    </AssistantUiTextProvider>
  );
});
