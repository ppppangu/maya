import { MessageCircle, Plus } from 'lucide-react';
import type { MouseEvent } from 'react';

import type { AssistantSharedChatPageProps } from '../../types/share';
import { Transcript } from '../chat/Transcript';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from '../localizationContext';
import { shouldHandleClientRouteClick } from '../workspace/navigation';
import { SharedChatStatus } from './SharedChatStatus';

export function AssistantSharedChatPage({
  error,
  localization,
  loading,
  messages,
  sharedChat,
  onNewChat,
  onOpenOriginal,
}: AssistantSharedChatPageProps) {
  const text = useResolvedAssistantUiText(localization);
  const revoked = Boolean(sharedChat?.revokedAt);
  const title = sharedChat?.title ?? text.sharedChat.titleFallback;
  const meta = sharedChat
    ? [
        text.sharedChat.messageCount(messages.length),
        text.sharedChat.sharedAt(text.formatDate(sharedChat.createdAt)),
        revoked ? text.sharedChat.revokedAt(text.formatDate(sharedChat.revokedAt ?? sharedChat.updatedAt)) : text.sharedChat.anyoneCanView,
      ]
    : [text.sharedChat.titleFallback];

  return (
    <AssistantUiTextProvider text={text}>
    <main className="aui-root aui-shared-page" aria-label={text.sharedChat.mainLabel} dir={text.dir} lang={text.locale}>
      <header className="aui-shared-topbar">
        <a className="aui-shared-brand" href="/new" onClick={(event) => handleSharedChatNav(event, onNewChat)}>
          <span className="aui-brand-mark" aria-hidden="true" />
          <span>{text.productName}</span>
        </a>
        <button className="aui-shared-top-button" type="button" onClick={onNewChat}>
          <Plus size={15} />
          {text.sharedChat.newChat}
        </button>
      </header>

      <section className="aui-shared-shell">
        {loading ? (
          <SharedChatStatus title={text.sharedChat.loadingTitle} detail={text.sharedChat.loadingDetail} />
        ) : error ? (
          <SharedChatStatus title={text.sharedChat.unavailableTitle} detail={error} actionLabel={text.sharedChat.unavailableAction} onAction={onNewChat} />
        ) : revoked ? (
          <SharedChatStatus
            title={text.sharedChat.revokedTitle}
            detail={text.sharedChat.revokedDetail}
            actionLabel={text.sharedChat.unavailableAction}
            onAction={onNewChat}
          />
        ) : (
          <>
            <div className="aui-shared-titlebar">
              <p>{text.sharedChat.titleFallback}</p>
              <h1>{title}</h1>
              <div className="aui-shared-meta" aria-label={text.sharedChat.metadataLabel}>
                {meta.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              {onOpenOriginal ? (
                <button className="aui-shared-open-original" type="button" onClick={onOpenOriginal}>
                  <MessageCircle size={15} />
                  {text.sharedChat.openOriginal}
                </button>
              ) : null}
            </div>
            {messages.length ? (
              <Transcript localization={localization} messages={messages} readOnly />
            ) : (
              <SharedChatStatus title={text.sharedChat.emptyTitle} detail={text.sharedChat.emptyDetail} />
            )}
          </>
        )}
      </section>
    </main>
    </AssistantUiTextProvider>
  );
}

function handleSharedChatNav(event: MouseEvent<HTMLAnchorElement>, onNewChat: () => void) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onNewChat();
}
