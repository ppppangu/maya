import { Archive, MoreHorizontal, PenLine, Star, Trash2 } from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction } from '../primitives/interaction';

export type ProjectDetailHeaderProps = {
  canDeleteProject: boolean;
  canEditProjectSettings: boolean;
  project: WorkspaceListItem;
  projectArchived: boolean;
  projectMenuOpen: boolean;
  onEditDetails: () => void;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectArchiveConfirm: () => void;
  onProjectDeleteConfirm: () => void;
  onProjectMenuToggle: () => void;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
};

export function ProjectDetailHeader({
  canDeleteProject,
  canEditProjectSettings,
  project,
  projectArchived,
  projectMenuOpen,
  onEditDetails,
  onProjectArchive,
  onProjectArchiveConfirm,
  onProjectDeleteConfirm,
  onProjectMenuToggle,
  onProjectStar,
}: ProjectDetailHeaderProps) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.projects.detailHeader.${key}`, fallback);

  return (
    <header className="aui-project-detail-header">
      <div>
        <h1>{project.title}</h1>
      </div>
      <nav aria-label={t('actions', 'Project actions')}>
        <div className="aui-project-detail-menu-anchor">
          <button
            type="button"
            aria-label={text.workspace.moreOptionsFor(project.title)}
            aria-expanded={projectMenuOpen}
            aria-haspopup="menu"
            onClick={onProjectMenuToggle}
          >
            <MoreHorizontal size={17} />
          </button>
          {projectMenuOpen ? (
            <KeyboardMenu className="aui-project-detail-menu" onEscape={onProjectMenuToggle}>
              {projectArchived ? (
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canEditProjectSettings}
                  onClick={() => {
                    if (!canEditProjectSettings) return;
                    runAsyncAction(() => onProjectArchive(project.id, false));
                  }}
                >
                  <Archive size={15} />
                  {text.workspace.restore}
                </button>
              ) : (
                <>
                  {canEditProjectSettings ? (
                    <button type="button" role="menuitem" onClick={onEditDetails}>
                      <PenLine size={15} />
                      {t('editDetails', 'Edit details')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    data-separated="true"
                    disabled={!canEditProjectSettings}
                    onClick={() => {
                      if (!canEditProjectSettings) return;
                      onProjectArchiveConfirm();
                    }}
                  >
                    <Archive size={15} />
                    {text.workspace.archive}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="is-danger"
                    disabled={!canDeleteProject}
                    onClick={() => {
                      if (!canDeleteProject) return;
                      onProjectDeleteConfirm();
                    }}
                  >
                    <Trash2 size={15} />
                    {text.workspace.delete}
                  </button>
                </>
              )}
            </KeyboardMenu>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={project.starred ? t('unstarProject', 'Unstar project') : t('starProject', 'Star project')}
          onClick={() => runAsyncAction(() => onProjectStar(project.id, !project.starred))}
        >
          <Star size={16} fill={project.starred ? 'currentColor' : 'none'} />
        </button>
      </nav>
    </header>
  );
}
