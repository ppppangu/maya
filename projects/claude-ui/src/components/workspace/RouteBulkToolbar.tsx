import { Archive, CheckSquare, Download, RotateCcw, Trash2 } from 'lucide-react';
import type { WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import { runAsyncAction } from '../primitives/interaction';

export function RouteBulkToolbar({
  route,
  restoreMode = false,
  selectedCount,
  visibleItemIds,
  visibleSelectedCount,
  onArchive,
  onRestore,
  onClear,
  onDelete,
  onDownload,
  onSelectAll,
}: {
  route: WorkspaceRoute;
  restoreMode?: boolean;
  selectedCount: number;
  visibleItemIds: string[];
  visibleSelectedCount: number;
  onArchive: () => MaybePromise<void>;
  onRestore?: () => MaybePromise<void>;
  onClear: () => void;
  onDelete: () => MaybePromise<void>;
  onDownload?: () => MaybePromise<void>;
  onSelectAll: () => void;
}) {
  const allVisibleSelected = visibleItemIds.length > 0 && visibleSelectedCount === visibleItemIds.length;
  const noun = route === 'chats' ? 'chats' : route === 'projects' ? 'projects' : 'artifacts';

  return (
    <div className="aui-route-bulk-toolbar" aria-label={`${noun} batch actions`}>
      <button type="button" onClick={onSelectAll} disabled={allVisibleSelected}>
        <CheckSquare size={15} />
        Select all
      </button>
      <span aria-live="polite">{selectedCount ? `${selectedCount} selected` : `No ${noun} selected`}</span>
      <div className="aui-route-bulk-actions">
        {restoreMode ? (
          <button type="button" onClick={() => { if (onRestore) runAsyncAction(onRestore); }} disabled={!selectedCount || !onRestore}>
            <RotateCcw size={15} />
            Restore
          </button>
        ) : (
          <button type="button" onClick={() => runAsyncAction(onArchive)} disabled={!selectedCount}>
            <Archive size={15} />
            Archive
          </button>
        )}
        <button type="button" onClick={() => runAsyncAction(onDelete)} disabled={!selectedCount}>
          <Trash2 size={15} />
          Delete
        </button>
        {route === 'artifacts' && onDownload ? (
          <button type="button" onClick={() => runAsyncAction(onDownload)} disabled={!selectedCount}>
            <Download size={15} />
            Download
          </button>
        ) : null}
        <button type="button" onClick={onClear} disabled={!selectedCount}>
          Clear
        </button>
      </div>
    </div>
  );
}
