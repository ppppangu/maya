import { Briefcase, MoreHorizontal, PenLine, Sparkles, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction } from '../primitives/interaction';

export function ChatDetailTopbar({
  activeConversationId,
  conversationTitle,
  conversationStarred,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationStar,
  onMoveOpen,
}: Pick<AssistantWorkspaceViewModel, 'onConversationDelete' | 'onConversationRename' | 'onConversationShare' | 'onConversationStar'> & {
  activeConversationId: string;
  conversationTitle: string;
  conversationStarred: boolean;
  onMoveOpen: () => void;
}) {
  const [topbarMenuOpen, setTopbarMenuOpen] = useState(false);
  const [renamingTitle, setRenamingTitle] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const startRename = () => {
    setTopbarMenuOpen(false);
    setRenameValue(conversationTitle);
    setRenamingTitle(true);
  };

  const commitRename = () => {
    const nextTitle = renameValue.trim();
    setRenamingTitle(false);
    if (nextTitle && nextTitle !== conversationTitle) {
      runAsyncAction(() => onConversationRename(activeConversationId, nextTitle));
    }
  };

  return (
    <header className="aui-chat-detail-topbar">
      {renamingTitle ? (
        <input
          aria-label="Chat name"
          data-testid="name-chat"
          value={renameValue}
          onBlur={commitRename}
          onChange={(event) => setRenameValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitRename();
            }

            if (event.key === 'Escape') {
              event.preventDefault();
              setRenamingTitle(false);
              setRenameValue(conversationTitle);
            }
          }}
          autoFocus
        />
      ) : (
        <button className="aui-chat-title-button" type="button" aria-label={`${conversationTitle}, rename chat`} onClick={startRename}>
          {conversationTitle}
        </button>
      )}
      <div className="aui-chat-topbar-menu-anchor">
        <button
          ref={menuButtonRef}
          className="aui-chat-topbar-icon"
          type="button"
          aria-label={`More options for ${conversationTitle}`}
          aria-controls="chat-topbar-menu"
          aria-expanded={topbarMenuOpen}
          aria-haspopup="menu"
          onClick={() => setTopbarMenuOpen((open) => !open)}
        >
          <MoreHorizontal size={17} />
        </button>
        {topbarMenuOpen ? (
          <KeyboardMenu
            className="aui-chat-topbar-menu"
            id="chat-topbar-menu"
            aria-label={`More options for ${conversationTitle}`}
            restoreFocusRef={menuButtonRef}
            onEscape={() => setTopbarMenuOpen(false)}
          >
            <button
              type="button"
              role="menuitem"
              data-testid="star-chat-trigger"
              aria-current={conversationStarred ? 'true' : undefined}
              onClick={() => {
                runAsyncAction(() => onConversationStar(activeConversationId, !conversationStarred));
                setTopbarMenuOpen(false);
              }}
            >
              <Sparkles size={15} />
              {conversationStarred ? 'Unstar' : 'Star'}
            </button>
            <button type="button" role="menuitem" data-testid="rename-chat-trigger" onClick={startRename}>
              <PenLine size={15} />
              Rename
            </button>
            <button
              type="button"
              role="menuitem"
              data-testid="move-to-project-trigger"
              onClick={() => {
                setTopbarMenuOpen(false);
                onMoveOpen();
              }}
            >
              <Briefcase size={15} />
              Add to project
            </button>
            <button
              type="button"
              role="menuitem"
              data-testid="delete-chat-trigger"
              onClick={() => {
                setTopbarMenuOpen(false);
                runAsyncAction(() => onConversationDelete(activeConversationId));
              }}
            >
              <Trash2 size={15} />
              Delete
            </button>
          </KeyboardMenu>
        ) : null}
      </div>
      <button className="aui-chat-share-button" type="button" data-testid="wiggle-controls-actions-share" onClick={() => runAsyncAction(() => onConversationShare(activeConversationId))}>
        Share
      </button>
    </header>
  );
}
