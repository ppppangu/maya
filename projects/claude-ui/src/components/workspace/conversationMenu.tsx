import type { AssistantUiText } from '../../localization';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem, WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { runAsyncAction } from '../primitives/interaction';

type ConversationMenuAction = 'star' | 'share' | 'rename' | 'archive' | 'restore' | 'delete';
export type ConversationMenuContext = 'sidebar-recent' | 'chat-row-active' | 'chat-row-archived';

export type ConversationMenuItem = {
  id: ConversationMenuAction;
  contexts: readonly ConversationMenuContext[];
};

const conversationMenuItems: ConversationMenuItem[] = [
  { id: 'star', contexts: ['chat-row-active'] },
  { id: 'share', contexts: ['sidebar-recent', 'chat-row-active'] },
  { id: 'rename', contexts: ['sidebar-recent', 'chat-row-active'] },
  { id: 'archive', contexts: ['sidebar-recent', 'chat-row-active'] },
  { id: 'restore', contexts: ['chat-row-archived'] },
  { id: 'delete', contexts: ['sidebar-recent', 'chat-row-active', 'chat-row-archived'] },
];

const conversationMenuContextOrder = {
  'sidebar-recent': ['rename', 'share', 'archive', 'delete'],
  'chat-row-active': ['star', 'share', 'rename', 'archive', 'delete'],
  'chat-row-archived': ['restore', 'delete'],
} satisfies Record<ConversationMenuContext, ConversationMenuAction[]>;

export const sidebarRecentMenuItems = conversationMenuItemsForContext('sidebar-recent');

export function conversationMenuItemsForContext(context: ConversationMenuContext) {
  const itemsById = new Map(conversationMenuItems.map((item) => [item.id, item]));
  return conversationMenuContextOrder[context]
    .map((itemId) => itemsById.get(itemId))
    .filter((item): item is ConversationMenuItem => Boolean(item));
}

function conversationMenuItemLabel(item: ConversationMenuItem, conversation: WorkspaceListItem, text: AssistantUiText) {
  if (item.id === 'star') return conversation.starred ? text.workspace.unstarChat : text.workspace.starChat;
  if (item.id === 'share') return conversation.sharedLinkId ? text.workspace.manageShare : text.workspace.shareChat;
  if (item.id === 'rename') return text.workspace.rename;
  if (item.id === 'archive') return text.workspace.archive;
  if (item.id === 'restore') return text.workspace.restore;
  return text.workspace.delete;
}

export function renderSidebarRecentMenuItem({
  item,
  conversation,
  onClose,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  text,
}: {
  item: ConversationMenuItem;
  conversation: WorkspaceListItem;
  onClose: () => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  text: AssistantUiText;
}) {
  const label = conversationMenuItemLabel(item, conversation, text);
  const runAction = () => {
    onClose();

    if (item.id === 'rename') {
      runAsyncAction(() => onConversationRename(conversation.id));
      return;
    }

    if (item.id === 'share') {
      runAsyncAction(() => onConversationShare(conversation.id));
      return;
    }

    if (item.id === 'archive') {
      runAsyncAction(() => onConversationArchive(conversation.id));
      return;
    }

    runAsyncAction(() => onConversationDelete(conversation.id));
  };

  return (
    <button key={item.id} type="button" role="menuitem" data-recent-menu-item={item.id} onClick={runAction}>
      {label}
    </button>
  );
}

export function renderChatRowConversationMenuItem({
  item,
  conversation,
  onClose,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationRestore,
  onConversationShare,
  onConversationStar,
  text,
}: {
  item: ConversationMenuItem;
  conversation: WorkspaceListItem;
  onClose: () => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationRestore: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationStar: (conversationId: string, starred: boolean) => MaybePromise<void>;
  text: AssistantUiText;
}) {
  const label = conversationMenuItemLabel(item, conversation, text);
  const runAction = () => {
    onClose();

    if (item.id === 'star') {
      runAsyncAction(() => onConversationStar(conversation.id, !conversation.starred));
      return;
    }

    if (item.id === 'share') {
      runAsyncAction(() => onConversationShare(conversation.id));
      return;
    }

    if (item.id === 'rename') {
      runAsyncAction(() => onConversationRename(conversation.id));
      return;
    }

    if (item.id === 'archive') {
      runAsyncAction(() => onConversationArchive(conversation.id));
      return;
    }

    if (item.id === 'restore') {
      runAsyncAction(() => onConversationRestore(conversation.id));
      return;
    }

    runAsyncAction(() => onConversationDelete(conversation.id));
  };

  return (
    <button key={item.id} type="button" role="menuitem" data-conversation-menu-item={item.id} onClick={runAction}>
      {label}
    </button>
  );
}
