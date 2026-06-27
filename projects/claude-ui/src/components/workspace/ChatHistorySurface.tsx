import { ChevronDown, MoreHorizontal, Search, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem, WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { conversationMenuItemsForContext, renderChatRowConversationMenuItem } from './conversationMenu';
import { useProgressiveListItems } from './progressiveList';
import { RouteBulkToolbar } from './RouteBulkToolbar';

export function ChatHistorySurface({
  conversations,
  archivedConversations,
  searchQuery,
  selectedRouteItemIds,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationSelect,
  onConversationStar,
  onRouteItemSelectionChange,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionClear,
  onRouteSelectionDelete,
  onRouteSelectionSelectAll,
  onRouteChange,
  onSearchChange,
}: {
  conversations: WorkspaceListItem[];
  archivedConversations: WorkspaceListItem[];
  searchQuery: string;
  selectedRouteItemIds: string[];
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationRestore: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationSelect: (conversationId: string) => void;
  onConversationStar: (conversationId: string, starred: boolean) => MaybePromise<void>;
  onRouteItemSelectionChange: (itemId: string, selected: boolean) => void;
  onRouteSelectionArchive: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionRestore: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionClear: () => void;
  onRouteSelectionDelete: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionSelectAll: (itemIds: string[]) => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSearchChange: (value: string) => void;
}) {
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'All' | 'Starred' | 'Archived'>('All');
  const [selectMode, setSelectMode] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  const toggleSelectMode = () => {
    setOpenMenuId(null);
    setSelectMode((current) => {
      if (current) onRouteSelectionClear();
      return !current;
    });
  };

  const filteredConversations = useMemo(
    () =>
      filterMode === 'Archived'
        ? archivedConversations
        : filterMode === 'Starred'
          ? conversations.filter((conversation) => conversation.starred)
          : conversations,
    [archivedConversations, conversations, filterMode],
  );
  const selectedRouteItemIdSet = useMemo(() => new Set(selectedRouteItemIds), [selectedRouteItemIds]);
  const visibleItemIds = filteredConversations.map((conversation) => conversation.id);
  const visibleSelectedCount = visibleItemIds.filter((itemId) => selectedRouteItemIdSet.has(itemId)).length;
  const {
    hasMore,
    hiddenCount,
    nextCount,
    showMore,
    visibleItems: visibleConversations,
  } = useProgressiveListItems(filteredConversations, {
    initialCount: 80,
    increment: 80,
    resetKey: `${filterMode}:${searchQuery}:${filteredConversations.length}`,
  });

  return (
    <section className="aui-chat-history-surface" aria-label="Chats">
      <header className="aui-list-page-header">
        <div>
          <h1>Chats</h1>
        </div>
        <div className="aui-chat-history-actions">
          <div className="aui-chat-filter-anchor">
            <button
              ref={filterButtonRef}
              type="button"
              aria-expanded={filterMenuOpen}
              aria-haspopup="menu"
              onClick={() => setFilterMenuOpen((open) => !open)}
            >
              Filter by {filterMode}
              <ChevronDown size={14} />
            </button>
            {filterMenuOpen ? (
              <KeyboardMenu className="aui-chat-history-menu" restoreFocusRef={filterButtonRef} onEscape={() => setFilterMenuOpen(false)}>
                {(['All', 'Starred', 'Archived'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitem"
                    aria-current={filterMode === option ? 'true' : undefined}
                    onClick={() => {
                      setFilterMode(option);
                      setFilterMenuOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </KeyboardMenu>
            ) : null}
          </div>
          <button type="button" aria-pressed={selectMode} onClick={toggleSelectMode}>
            {selectMode ? 'Cancel' : 'Select chats'}
          </button>
          <button type="button" onClick={() => onRouteChange('new')}>
            New chat
          </button>
        </div>
      </header>
      <div className="aui-chat-history-toolbar">
        <label className="aui-chat-search">
          <Search size={16} />
          <input
            aria-label="Search your chats"
            data-aui-shortcut="search"
            placeholder="Search chats..."
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {searchQuery ? (
            <button type="button" aria-label="Clear search" onClick={() => onSearchChange('')}>
              <X size={15} />
            </button>
          ) : null}
        </label>
      </div>

      {selectMode ? (
        <RouteBulkToolbar
          route="chats"
          selectedCount={selectedRouteItemIds.length}
          visibleItemIds={visibleItemIds}
          visibleSelectedCount={visibleSelectedCount}
          onArchive={() => onRouteSelectionArchive('chats', selectedRouteItemIds)}
          onRestore={() => onRouteSelectionRestore('chats', selectedRouteItemIds)}
          onClear={onRouteSelectionClear}
          onDelete={() => onRouteSelectionDelete('chats', selectedRouteItemIds)}
          onSelectAll={() => onRouteSelectionSelectAll(visibleItemIds)}
          restoreMode={filterMode === 'Archived'}
        />
      ) : null}

      <table className="aui-chat-history-list" aria-label="Chat list">
        <thead className="aui-visually-hidden">
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Chat</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredConversations.length ? (
            visibleConversations.map((conversation) => {
              const menuOpen = openMenuId === conversation.id;
              const selected = selectedRouteItemIdSet.has(conversation.id);
              const starred = Boolean(conversation.starred);
              const archived = filterMode === 'Archived' || Boolean(conversation.archived);

              return (
                <tr className="aui-chat-history-row" key={conversation.id} data-selected={selected || undefined}>
                  <td className="aui-chat-row-select-cell">
                    {selectMode ? (
                      <label className="aui-chat-row-check" aria-label={`Select ${conversation.title}`}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) => onRouteItemSelectionChange(conversation.id, event.target.checked)}
                        />
                      </label>
                    ) : null}
                  </td>
                  <td className="aui-chat-row-title-cell">
                    <a
                      aria-label={conversation.title}
                      href={`/chat/${conversation.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        if (archived) return;
                        onConversationSelect(conversation.id);
                      }}
                    >
                      <strong>
                        {starred ? '* ' : ''}
                        {conversation.title}
                      </strong>
                      {conversation.meta ? <span>{conversation.meta}</span> : null}
                    </a>
                  </td>
                  <td className="aui-chat-row-action-cell">
                    <button
                      type="button"
                      aria-label={`More options for ${conversation.title}`}
                      aria-expanded={menuOpen}
                      aria-haspopup="menu"
                      onClick={() => setOpenMenuId(menuOpen ? null : conversation.id)}
                    >
                      <MoreHorizontal size={17} />
                    </button>
                    {menuOpen ? (
                      <KeyboardMenu
                        className="aui-chat-row-menu"
                        data-conversation-menu-context={archived ? 'chat-row-archived' : 'chat-row-active'}
                        onEscape={() => setOpenMenuId(null)}
                      >
                        {conversationMenuItemsForContext(archived ? 'chat-row-archived' : 'chat-row-active').map((item) =>
                          renderChatRowConversationMenuItem({
                            item,
                            conversation,
                            onClose: () => setOpenMenuId(null),
                            onConversationArchive,
                            onConversationDelete,
                            onConversationRename,
                            onConversationRestore,
                            onConversationShare,
                            onConversationStar,
                          }),
                        )}
                      </KeyboardMenu>
                    ) : null}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td className="aui-chat-history-empty" colSpan={3}>No chats found.</td>
            </tr>
          )}
        </tbody>
      </table>
      {hasMore ? (
        <button className="aui-list-show-more" type="button" onClick={showMore}>
          Show {nextCount || hiddenCount} more
        </button>
      ) : null}
    </section>
  );
}
