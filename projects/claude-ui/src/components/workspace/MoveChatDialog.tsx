import { X } from 'lucide-react';
import { useRef } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useModalDialog } from '../primitives/interaction';
import { MoveChatProjectCombobox } from './MoveChatProjectCombobox';

export function MoveChatDialog({
  onClose,
  onMove,
  projects,
}: {
  onClose: () => void;
  onMove: (projectId: string) => MaybePromise<void>;
  projects: WorkspaceListItem[];
}) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: inputRef, onEscape: onClose });

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="aui-move-chat-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-chat-title"
        aria-describedby="move-chat-detail"
        tabIndex={-1}
      >
        <header>
          <div>
            <h2 id="move-chat-title">Move chat</h2>
            <p id="move-chat-detail">Select a project to move this chat into.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X size={17} />
          </button>
        </header>
        <MoveChatProjectCombobox inputRef={inputRef} projects={projects} onClose={onClose} onMove={onMove} />
      </section>
    </div>
  );
}
