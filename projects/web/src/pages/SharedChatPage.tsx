import { useEffect, useMemo, useState } from 'react';
import {
  AssistantSharedChatPage,
  type WorkspaceAttachment,
  type WorkspaceMessage,
  type WorkspaceSharedChat,
} from '@maya/assistant-ui/workspace';
import type { WorkspaceRoute } from '@maya/assistant-ui/routes';
import {
  HttpWorkspaceBackendAdapter,
  type SharedChatDetail,
  type SharedChatSummary,
  type StoredMessage,
} from '../adapters/workspaceBackend';

interface SharedChatPageProps {
  locationPath: string;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
}

type SharedChatPageState =
  | { status: 'loading' }
  | { status: 'ready'; detail: SharedChatDetail }
  | { status: 'error'; message: string };

const workspaceAdapter = new HttpWorkspaceBackendAdapter();

export function SharedChatPage({ locationPath, onRouteChange }: SharedChatPageProps) {
  const sharedChatId = useMemo(() => sharedChatIdFromPath(locationPath), [locationPath]);
  const [state, setState] = useState<SharedChatPageState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    const loadSharedChat = async () => {
      if (!sharedChatId) {
        setState({ status: 'error', message: 'Shared chat link is missing an id.' });
        return;
      }

      setState({ status: 'loading' });

      try {
        const detail = await workspaceAdapter.getSharedChatDetail(sharedChatId);
        if (!cancelled) setState({ status: 'ready', detail });
      } catch (error) {
        const message = errorMessage(error);
        if (!cancelled) setState({ status: 'error', message });
      }
    };

    void loadSharedChat();

    return () => {
      cancelled = true;
    };
  }, [sharedChatId]);

  const detail = state.status === 'ready' ? state.detail : undefined;
  const sharedChat = state.status === 'ready' ? state.detail.sharedChat : undefined;
  const messages = detail?.conversation.messages.map(toWorkspaceMessage) ?? [];
  const originalConversationPath = detail ? `/chat/${encodeURIComponent(detail.conversation.id)}` : undefined;

  return (
    <AssistantSharedChatPage
      loading={state.status === 'loading'}
      error={state.status === 'error' ? state.message : undefined}
      sharedChat={sharedChat ? toWorkspaceSharedChat(sharedChat) : undefined}
      messages={messages}
      onNewChat={() => onRouteChange('new', '/new')}
      onOpenOriginal={originalConversationPath ? () => onRouteChange('chats', originalConversationPath) : undefined}
    />
  );
}

function sharedChatIdFromPath(locationPath: string) {
  const [pathname] = locationPath.split('?');
  const match = pathname.match(/^\/share\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

function toWorkspaceMessage(message: StoredMessage): WorkspaceMessage {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    status: message.status,
    attachments: message.attachments?.map(toAttachment),
    privacy: message.privacy,
    feedback: message.feedback,
    readAloudAt: message.readAloudAt,
    errorCode: message.errorCode,
    retryAfterMs: message.retryAfterMs,
    recoverable: message.recoverable,
  };
}

function toAttachment(attachment: {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  encoding?: WorkspaceAttachment['encoding'];
  contentPreview?: string;
  contentDigest?: string;
}): WorkspaceAttachment {
  return {
    id: attachment.id,
    name: attachment.name,
    mimeType: attachment.mimeType,
    size: attachment.size,
    encoding: attachment.encoding,
    contentPreview: attachment.contentPreview,
    contentDigest: attachment.contentDigest,
  };
}

function toWorkspaceSharedChat(sharedChat: SharedChatSummary): WorkspaceSharedChat {
  return sharedChat;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Shared chat request failed.';
}
