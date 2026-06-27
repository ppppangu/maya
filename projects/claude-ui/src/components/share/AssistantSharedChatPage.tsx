import { MessageCircle, Plus } from 'lucide-react';
import type { MouseEvent } from 'react';

import type { AssistantSharedChatPageProps } from '../../types/share';
import { Transcript } from '../chat/Transcript';
import { formatShortDate } from '../workspace/formatters';
import { shouldHandleClientRouteClick } from '../workspace/navigation';
import { SharedChatStatus } from './SharedChatStatus';

export function AssistantSharedChatPage({
  error,
  loading,
  messages,
  sharedChat,
  onNewChat,
  onOpenOriginal,
}: AssistantSharedChatPageProps) {
  const revoked = Boolean(sharedChat?.revokedAt);
  const title = sharedChat?.title ?? 'Shared chat';
  const meta = sharedChat
    ? [
        `${messages.length} message${messages.length === 1 ? '' : 's'}`,
        `Shared ${formatShortDate(sharedChat.createdAt)}`,
        revoked ? `Revoked ${formatShortDate(sharedChat.revokedAt ?? sharedChat.updatedAt)}` : 'Anyone with the link can view',
      ]
    : ['Shared chat'];

  return (
    <main className="aui-root aui-shared-page" aria-label="Shared chat">
      <header className="aui-shared-topbar">
        <a className="aui-shared-brand" href="/new" onClick={(event) => handleSharedChatNav(event, onNewChat)}>
          <span className="aui-brand-mark" aria-hidden="true" />
          <span>Claude</span>
        </a>
        <button className="aui-shared-top-button" type="button" onClick={onNewChat}>
          <Plus size={15} />
          New chat
        </button>
      </header>

      <section className="aui-shared-shell">
        {loading ? (
          <SharedChatStatus title="Loading shared chat" detail="Fetching the read-only transcript." />
        ) : error ? (
          <SharedChatStatus title="Shared chat unavailable" detail={error} actionLabel="Start a new chat" onAction={onNewChat} />
        ) : revoked ? (
          <SharedChatStatus
            title="This shared chat is no longer available"
            detail="The shared-chat link was revoked from Settings or the share dialog."
            actionLabel="Start a new chat"
            onAction={onNewChat}
          />
        ) : (
          <>
            <div className="aui-shared-titlebar">
              <p>Shared chat</p>
              <h1>{title}</h1>
              <div className="aui-shared-meta" aria-label="Shared chat metadata">
                {meta.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              {onOpenOriginal ? (
                <button className="aui-shared-open-original" type="button" onClick={onOpenOriginal}>
                  <MessageCircle size={15} />
                  Open in workspace
                </button>
              ) : null}
            </div>
            {messages.length ? (
              <Transcript messages={messages} readOnly />
            ) : (
              <SharedChatStatus title="No messages in this shared chat" detail="The link is active, but the conversation does not contain saved messages yet." />
            )}
          </>
        )}
      </section>
    </main>
  );
}

function handleSharedChatNav(event: MouseEvent<HTMLAnchorElement>, onNewChat: () => void) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onNewChat();
}
