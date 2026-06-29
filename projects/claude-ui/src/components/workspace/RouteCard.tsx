import { CheckSquare, Download, FileText, Link2, MessageCircle, Settings, Square } from 'lucide-react';
import { workspaceHrefForCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem, WorkspaceSettingsSection, WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import { iconForItem } from './itemIcons';

export function RouteCard({
  item,
  route,
  selected,
  onArtifactArchive,
  onArtifactDelete,
  onArtifactDownload,
  onArtifactSelect,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationSelect,
  onRouteChange,
  onSelectionChange,
  onSettingsModalChange,
}: {
  item: WorkspaceListItem;
  route: WorkspaceRoute;
  selected: boolean;
  onArtifactArchive: (artifactId: string) => MaybePromise<void>;
  onArtifactDelete: (artifactId: string) => MaybePromise<void>;
  onArtifactDownload: (artifactId: string) => MaybePromise<void>;
  onArtifactSelect: (artifactId: string | null) => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationSelect: (conversationId: string) => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSelectionChange: (itemId: string, selected: boolean) => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
}) {
  const text = useAssistantUiText();
  const Icon = iconForItem(item);
  const selectable = route === 'chats' || route === 'projects' || route === 'artifacts';

  return (
    <article className="aui-route-card" data-selected={selected || undefined}>
      {selectable ? (
        <button
          className="aui-card-select"
          type="button"
          aria-label={selected ? text.workspace.deselectItem(item.title) : text.workspace.selectItem(item.title)}
          aria-pressed={selected}
          onClick={() => onSelectionChange(item.id, !selected)}
        >
          {selected ? <CheckSquare size={16} /> : <Square size={16} />}
        </button>
      ) : null}
      <Icon size={20} />
      <h2>{item.title}</h2>
      <p>{item.subtitle}</p>
      {item.meta ? <small>{item.meta}</small> : null}
      <div className="aui-card-actions">
        {route === 'chats' ? (
          <>
            <button type="button" aria-label={text.workspace.openItem(item.title)} onClick={() => onConversationSelect(item.id)}>
              <MessageCircle size={15} />
            </button>
            <button type="button" aria-label={item.sharedLinkId ? text.workspace.manageShareFor(item.title) : text.workspace.shareItem(item.title)} onClick={() => runAsyncAction(() => onConversationShare(item.id))}>
              <Link2 size={15} />
              {item.sharedLinkId ? text.workspace.shared : text.workspace.shareChat}
            </button>
            <button type="button" aria-label={text.workspace.renameItem(item.title)} onClick={() => runAsyncAction(() => onConversationRename(item.id))}>
              {text.workspace.rename}
            </button>
            <button type="button" aria-label={text.workspace.archiveItem(item.title)} onClick={() => runAsyncAction(() => onConversationArchive(item.id))}>
              {text.workspace.archive}
            </button>
            <button type="button" aria-label={text.workspace.deleteItem(item.title)} onClick={() => runAsyncAction(() => onConversationDelete(item.id))}>
              {text.workspace.delete}
            </button>
          </>
        ) : route === 'artifacts' ? (
          <>
            <button type="button" aria-label={text.workspace.openItem(item.title)} onClick={() => onArtifactSelect(item.id)}>
              <FileText size={15} />
            </button>
            <button type="button" aria-label={text.workspace.downloadItem(item.title)} onClick={() => runAsyncAction(() => onArtifactDownload(item.id))}>
              <Download size={15} />
            </button>
            <button type="button" aria-label={text.workspace.archiveItem(item.title)} onClick={() => runAsyncAction(() => onArtifactArchive(item.id))}>
              {text.workspace.archive}
            </button>
            <button type="button" aria-label={text.workspace.deleteItem(item.title)} onClick={() => runAsyncAction(() => onArtifactDelete(item.id))}>
              {text.workspace.delete}
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label={text.workspace.openItem(item.title)}
            onClick={() => {
              if (item.customizeView) {
                onRouteChange('customize', workspaceHrefForCustomizeView(item.customizeView));
                return;
              }

              onSettingsModalChange(true, item.settingsSection ?? 'general');
            }}
          >
            <Settings size={15} />
            {text.workspace.open}
          </button>
        )}
      </div>
    </article>
  );
}
