import { useEffect, useMemo, useState } from 'react';
import {
  AssistantSharedChatPage,
  type WorkspaceSharedChat,
} from '@maya/assistant-ui/share';
import type { WorkspaceRoute } from '@maya/assistant-ui/routes';
import {
  useSharedChatRuntimeController,
  type SharedChatDetail,
  type SharedChatSummary,
} from '../workspace/controllers/sharedChatRuntimeController';

interface SharedChatPageProps {
  locationPath: string;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
}

type SharedChatPageState =
  | { status: 'loading' }
  | { status: 'ready'; detail: SharedChatDetail }
  | { status: 'error'; message: string };

export function SharedChatPage({ locationPath, onRouteChange }: SharedChatPageProps) {
  const { sharedChatAdapter, ui: sharedChatUi } = useSharedChatRuntimeController();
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
        const detail = await sharedChatAdapter.getSharedChatDetail(sharedChatId);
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
  }, [sharedChatAdapter, sharedChatId]);

  const detail = state.status === 'ready' ? state.detail : undefined;
  const sharedChat = state.status === 'ready' ? state.detail.sharedChat : undefined;
  const messages = detail?.conversation.messages.map(sharedChatUi.toWorkspaceMessage) ?? [];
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

function toWorkspaceSharedChat(sharedChat: SharedChatSummary): WorkspaceSharedChat {
  return sharedChat;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Shared chat request failed.';
}
