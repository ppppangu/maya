import { X } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import type { WorkspaceProjectCreateInput, WorkspaceProjectUpdateInput } from '../../types/workspace/inputs';
import { runAsyncAction, useModalDialog } from '../primitives/interaction';

export type WorkspaceProjectConfirmationAction = 'archive' | 'delete';

export function ProjectActionConfirmDialog({
  action,
  project,
  onCancel,
  onConfirm,
}: {
  action: WorkspaceProjectConfirmationAction;
  project: WorkspaceListItem;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const title = action === 'archive' ? 'Archive project' : 'Delete project';
  const actionLabel = action === 'archive' ? 'Archive' : 'Delete';
  const dialogRef = useRef<HTMLElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: cancelButtonRef, onEscape: onCancel });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-confirm-modal" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header className="aui-project-modal-heading">
          <h2>{title}</h2>
        </header>
        <p>
          Are you sure you want to {action} {project.title}?
        </p>
        <footer>
          <button ref={cancelButtonRef} type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" data-confirm-action={action} onClick={onConfirm}>
            {actionLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}

export function ProjectCreateDialog({
  onClose,
  onCreate,
  restoreFocusRef,
}: {
  onClose: () => void;
  onCreate: (input: WorkspaceProjectCreateInput) => MaybePromise<void>;
  restoreFocusRef?: RefObject<HTMLElement | null>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose, restoreFocusRef });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-create-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Create a project"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            nameInputRef.current?.focus();
            return;
          }
          runAsyncAction(() => onCreate({ name: name.trim(), description: description.trim() }));
        }}
      >
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header className="aui-project-modal-heading">
          <h2>Create a project</h2>
        </header>
        <div className="aui-project-create-field">
          <label htmlFor="project-create-name">What are you working on?</label>
          <input
            ref={nameInputRef}
            id="project-create-name"
            name="name"
            placeholder="Name your project"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="aui-project-create-field">
          <label htmlFor="project-create-description">What are you trying to achieve?</label>
          <textarea
            id="project-create-description"
            name="description"
            placeholder="Describe your project, goals, subject, etc..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">
            Create project
          </button>
        </footer>
      </form>
    </div>
  );
}

export function ProjectEditDialog({
  project,
  onClose,
  onSave,
}: {
  project: WorkspaceListItem;
  onClose: () => void;
  onSave: (input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
}) {
  const [name, setName] = useState(project.title);
  const [description, setDescription] = useState(project.subtitle);
  const canSave = Boolean(name.trim());
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Edit project details"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSave) return;
          runAsyncAction(() =>
            onSave({
              name: name.trim(),
              description: description.trim(),
            }),
          );
        }}
      >
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header className="aui-project-modal-heading">
          <h2>Edit details</h2>
        </header>
        <label>
          <span>Name</span>
          <input ref={nameInputRef} name="name" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          <span>Description</span>
          <textarea name="description" value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!canSave}>
            Save
          </button>
        </footer>
      </form>
    </div>
  );
}

export function ProjectInstructionsDialog({
  project,
  onClose,
  onSave,
}: {
  project: WorkspaceListItem;
  onClose: () => void;
  onSave: (instructions: string) => MaybePromise<void>;
}) {
  const [instructions, setInstructions] = useState(project.content ?? '');
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: instructionsRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-instructions-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Set project instructions"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          runAsyncAction(() => onSave(instructions.trim()));
        }}
      >
        <header className="aui-project-modal-heading">
          <h2>Set project instructions</h2>
          <p>
            Provide Claude with relevant instructions and information for chats within {project.title}. This will work alongside your profile instructions
            and the selected style in a chat.
          </p>
        </header>
        <textarea
          ref={instructionsRef}
          aria-label="Set project instructions"
          name="project-instructions"
          placeholder="Think step by step and show reasoning for complex problems. Use specific examples."
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
        />
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">
            Save instructions
          </button>
        </footer>
      </form>
    </div>
  );
}
