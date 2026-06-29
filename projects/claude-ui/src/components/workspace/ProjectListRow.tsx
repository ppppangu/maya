import { Archive, MoreHorizontal, PenLine, Star, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction } from '../primitives/interaction';
import type { WorkspaceProjectConfirmationAction } from './ProjectDialogs';

export function ProjectListRow({
  project,
  menuOpen,
  onArchiveProject,
  onCloseMenu,
  onConfirmProject,
  onEditProject,
  onSelectProject,
  onStarProject,
  onToggleMenu,
}: {
  project: WorkspaceListItem;
  menuOpen: boolean;
  onArchiveProject: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onCloseMenu: () => void;
  onConfirmProject: (action: WorkspaceProjectConfirmationAction) => void;
  onEditProject: () => void;
  onSelectProject: (projectId: string) => void;
  onStarProject: (projectId: string, starred: boolean) => MaybePromise<void>;
  onToggleMenu: () => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.projects.row.${key}`, fallback);
  const archived = Boolean(project.archived);
  const starred = Boolean(project.starred);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <article className="aui-project-row">
      <a
        href={`/project/${project.id}`}
        onClick={(event) => {
          event.preventDefault();
          onCloseMenu();
          onSelectProject(project.id);
        }}
      >
        <div className="aui-project-title-row">
          <strong>{project.title}</strong>
        </div>
        <p className="aui-project-description">{project.subtitle}</p>
        <span className="aui-project-meta">{project.meta ?? t('updatedJustNow', 'Updated just now')}</span>
      </a>
      <button
        ref={menuButtonRef}
        type="button"
        aria-label={text.workspace.moreOptionsFor(project.title)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={onToggleMenu}
      >
        <MoreHorizontal size={17} />
      </button>
      {menuOpen ? (
        <KeyboardMenu className="aui-project-row-menu" restoreFocusRef={menuButtonRef} onEscape={onCloseMenu}>
          {archived ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                runAsyncAction(() => onArchiveProject(project.id, false));
                onCloseMenu();
              }}
            >
              <Archive size={15} />
              {t('unarchive', 'Unarchive')}
            </button>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  runAsyncAction(() => onStarProject(project.id, !starred));
                  onCloseMenu();
                }}
              >
                <Star size={15} />
                {starred ? t('unstar', 'Unstar') : t('star', 'Star')}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onEditProject();
                  onCloseMenu();
                }}
              >
                <PenLine size={15} />
                {t('editDetails', 'Edit details')}
              </button>
              <div className="aui-project-row-menu-separator" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onConfirmProject('archive');
                  onCloseMenu();
                }}
              >
                <Archive size={15} />
                {text.workspace.archive}
              </button>
              <button
                type="button"
                role="menuitem"
                className="is-danger"
                onClick={() => {
                  onConfirmProject('delete');
                  onCloseMenu();
                }}
              >
                <Trash2 size={15} />
                {text.workspace.delete}
              </button>
            </>
          )}
        </KeyboardMenu>
      ) : null}
    </article>
  );
}
