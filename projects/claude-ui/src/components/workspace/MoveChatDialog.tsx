import { X } from 'lucide-react';
import { useRef } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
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
  const text = useAssistantUiText();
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
            <h2 id="move-chat-title">{text.workspace.moveChat}</h2>
            <p id="move-chat-detail">{text.workspace.moveChatDetail}</p>
          </div>
          <button type="button" aria-label={text.settings.close} onClick={onClose}>
            <X size={17} />
          </button>
        </header>
        <MoveChatProjectCombobox inputRef={inputRef} projects={projects} onClose={onClose} onMove={onMove} />
      </section>
    </div>
  );
}
