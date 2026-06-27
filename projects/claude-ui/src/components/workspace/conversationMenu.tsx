import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem, WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { runAsyncAction } from '../primitives/interaction';

type ConversationMenuAction = 'star' | 'share' | 'rename' | 'archive' | 'restore' | 'delete';
export type ConversationMenuContext = 'sidebar-recent' | 'chat-row-active' | 'chat-row-archived';

export type ConversationMenuItem = {
  id: ConversationMenuAction;
  contexts: readonly ConversationMenuContext[];
  label: string | ((conversation: WorkspaceListItem) => string);
};

const conversationMenuItems: ConversationMenuItem[] = [
  { id: 'star', contexts: ['chat-row-active'], label: (conversation) => (conversation.starred ? 'Unstar' : 'Star') },
  { id: 'share', contexts: ['sidebar-recent', 'chat-row-active'], label: (conversation) => (conversation.sharedLinkId ? 'Manage share' : 'Share') },
  { id: 'rename', contexts: ['sidebar-recent', 'chat-row-active'], label: 'Rename' },
  { id: 'archive', contexts: ['sidebar-recent', 'chat-row-active'], label: 'Archive' },
  { id: 'restore', contexts: ['chat-row-archived'], label: 'Restore' },
  { id: 'delete', contexts: ['sidebar-recent', 'chat-row-active', 'chat-row-archived'], label: 'Delete' },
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

function conversationMenuItemLabel(item: ConversationMenuItem, conversation: WorkspaceListItem) {
  return typeof item.label === 'function' ? item.label(conversation) : item.label;
}

export function renderSidebarRecentMenuItem({
  item,
  conversation,
  onClose,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
}: {
  item: ConversationMenuItem;
  conversation: WorkspaceListItem;
  onClose: () => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
}) {
  const label = conversationMenuItemLabel(item, conversation);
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
}) {
  const label = conversationMenuItemLabel(item, conversation);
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
