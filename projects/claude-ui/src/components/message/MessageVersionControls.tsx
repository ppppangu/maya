import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptMessage } from '../../types/components/transcript';
import { runAsyncAction } from '../primitives/interaction';

export function MessageVersionControls({
  message,
  onVersionChange,
}: {
  message: TranscriptMessage;
  onVersionChange: (messageId: string, versionIndex: number) => MaybePromise<void>;
}) {
  const versions = message.versions?.length
    ? message.versions
    : [
        {
          id: `${message.id}-v1`,
          label: '1',
          content: message.content,
          createdAt: '',
          model: undefined,
        },
      ];
  const activeVersionIndex =
    typeof message.activeVersionIndex === 'number' && message.activeVersionIndex >= 0 && message.activeVersionIndex < versions.length
      ? message.activeVersionIndex
      : 0;
  const previousIndex = Math.max(0, activeVersionIndex - 1);
  const nextIndex = Math.min(versions.length - 1, activeVersionIndex + 1);

  return (
    <div className="aui-message-version-controls" aria-label="Message versions">
      <span className="aui-message-version-label">Versions</span>
      <small aria-label="Current message version">
        {activeVersionIndex + 1}/{versions.length}
      </small>
      <span>
        <button
          type="button"
          aria-label="Previous version"
          disabled={activeVersionIndex === 0}
          onClick={() => runAsyncAction(() => onVersionChange(message.id, previousIndex))}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          aria-label="Next version"
          disabled={activeVersionIndex >= versions.length - 1}
          onClick={() => runAsyncAction(() => onVersionChange(message.id, nextIndex))}
        >
          <ChevronRight size={14} />
        </button>
      </span>
    </div>
  );
}
