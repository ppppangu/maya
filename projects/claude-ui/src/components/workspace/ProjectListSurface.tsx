import { ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem, WorkspaceProjectSortMode } from '../../types/workspace/domain/index';
import type { WorkspaceProjectCreateInput, WorkspaceProjectUpdateInput } from '../../types/workspace/inputs';
import {
  ProjectActionConfirmDialog,
  ProjectCreateDialog,
  ProjectEditDialog,
  type WorkspaceProjectConfirmationAction,
} from './ProjectDialogs';
import { reportAsyncActionError, restoreModalFocus, runAsyncAction } from '../primitives/interaction';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { useProgressiveListItems } from './progressiveList';
import { ProjectListRow } from './ProjectListRow';

type ProjectConfirmationState = {
  action: WorkspaceProjectConfirmationAction;
  project: WorkspaceListItem;
};

export type ProjectListSurfaceProps = {
  projects: WorkspaceListItem[];
  projectSortMode: WorkspaceProjectSortMode;
  searchQuery: string;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>;
  onProjectCreateOpen: () => void;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onProjectSelect: (projectId: string) => void;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
  onProjectSortChange: (mode: WorkspaceProjectSortMode) => void;
  onSearchChange: (value: string) => void;
};

export function ProjectListSurface({
  projects,
  projectSortMode,
  searchQuery,
  onProjectArchive,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectDelete,
  onProjectUpdate,
  onProjectSelect,
  onProjectStar,
  onProjectSortChange,
  onSearchChange,
}: ProjectListSurfaceProps) {
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkspaceListItem | null>(null);
  const headerCreateButtonRef = useRef<HTMLButtonElement | null>(null);
  const emptyStateCreateButtonRef = useRef<HTMLButtonElement | null>(null);
  const createModalRestoreRef = useRef<HTMLButtonElement | null>(null);
  const sortButtonRef = useRef<HTMLButtonElement | null>(null);
  const [projectConfirmation, setProjectConfirmation] = useState<ProjectConfirmationState | null>(null);
  const shouldRestoreCreateButtonFocusRef = useRef(false);
  const trimmedSearchQuery = searchQuery.trim();
  const searchHasNoMatches = Boolean(trimmedSearchQuery) && !projects.length;
  const {
    hasMore,
    hiddenCount,
    nextCount,
    showMore,
    visibleItems: visibleProjects,
  } = useProgressiveListItems(projects, {
    initialCount: 80,
    increment: 80,
    resetKey: `${projectSortMode}:${trimmedSearchQuery}:${projects.length}`,
  });
  const restoreCreateButtonFocus = () => {
    const createButton = createModalRestoreRef.current ?? headerCreateButtonRef.current ?? emptyStateCreateButtonRef.current;
    if (createButton) restoreModalFocus(createButton);
  };

  useEffect(() => {
    if (!createModalOpen && shouldRestoreCreateButtonFocusRef.current) {
      shouldRestoreCreateButtonFocusRef.current = false;
      restoreCreateButtonFocus();
    }
  }, [createModalOpen]);

  const closeCreateModal = () => {
    shouldRestoreCreateButtonFocusRef.current = true;
    setCreateModalOpen(false);
  };
  const openCreateModal = (trigger: HTMLButtonElement) => {
    createModalRestoreRef.current = trigger;
    onProjectCreateOpen();
    setCreateModalOpen(true);
  };

  return (
    <section className="aui-projects-surface" aria-label="Projects">
      <header className="aui-list-page-header">
        <div>
          <h1>Projects</h1>
        </div>
        <div className="aui-projects-actions">
          <div className="aui-project-sort-anchor">
            <button
              ref={sortButtonRef}
              type="button"
              aria-label="Sort projects"
              aria-expanded={sortMenuOpen}
              aria-haspopup="menu"
              onClick={() => setSortMenuOpen((open) => !open)}
            >
              Sort by {projectSortMode}
              <ChevronDown size={14} />
            </button>
            {sortMenuOpen ? (
              <KeyboardMenu className="aui-project-menu" restoreFocusRef={sortButtonRef} onEscape={() => setSortMenuOpen(false)}>
                {(['Last updated', 'Date created'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitem"
                    aria-current={projectSortMode === option ? 'true' : undefined}
                    onClick={() => {
                      onProjectSortChange(option);
                      setSortMenuOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </KeyboardMenu>
            ) : null}
          </div>
          <button
            ref={headerCreateButtonRef}
            className="aui-project-new"
            type="button"
            onClick={(event) => openCreateModal(event.currentTarget)}
          >
            New project
          </button>
        </div>
      </header>
      <div className="aui-projects-toolbar">
        <label className="aui-project-search">
          <Search size={16} />
          <input
            aria-label="Search projects"
            data-aui-shortcut="search"
            role="searchbox"
            placeholder="Search projects..."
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
        {searchHasNoMatches ? (
          <p className="aui-sr-only" role="status">
            No projects match &quot;{trimmedSearchQuery}&quot;
          </p>
        ) : null}
      </div>

      <div className="aui-project-list" aria-label="Project list">
        {projects.length ? (
          visibleProjects.map((project) => (
            <ProjectListRow
              key={project.id}
              project={project}
              menuOpen={openProjectMenuId === project.id}
              onArchiveProject={onProjectArchive}
              onCloseMenu={() => setOpenProjectMenuId(null)}
              onConfirmProject={(action) => setProjectConfirmation({ action, project })}
              onEditProject={() => setEditingProject(project)}
              onSelectProject={onProjectSelect}
              onStarProject={onProjectStar}
              onToggleMenu={() => setOpenProjectMenuId(openProjectMenuId === project.id ? null : project.id)}
            />
          ))
        ) : searchHasNoMatches ? (
          <div className="aui-project-empty is-search-empty">No projects matching &ldquo;{trimmedSearchQuery}&rdquo;</div>
        ) : (
          <div className="aui-project-empty">
            <p>No projects found.</p>
            <button
              ref={emptyStateCreateButtonRef}
              type="button"
              onClick={(event) => openCreateModal(event.currentTarget)}
            >
              New project
            </button>
          </div>
        )}
      </div>
      {hasMore ? (
        <button className="aui-list-show-more" type="button" onClick={showMore}>
          Show {nextCount || hiddenCount} more
        </button>
      ) : null}

      {createModalOpen ? (
        <ProjectCreateDialog
          onClose={closeCreateModal}
          onCreate={(input) => {
            void Promise.resolve().then(() => onProjectCreate(input)).then(closeCreateModal).catch(reportAsyncActionError);
          }}
          restoreFocusRef={createModalRestoreRef}
        />
      ) : null}
      {editingProject ? (
        <ProjectEditDialog
          project={editingProject}
          onClose={() => setEditingProject(null)}
          onSave={(input) => {
            void Promise.resolve().then(() => onProjectUpdate(editingProject.id, input)).then(() => setEditingProject(null)).catch(reportAsyncActionError);
          }}
        />
      ) : null}
      {projectConfirmation ? (
        <ProjectActionConfirmDialog
          action={projectConfirmation.action}
          project={projectConfirmation.project}
          onCancel={() => setProjectConfirmation(null)}
          onConfirm={() => {
            if (projectConfirmation.action === 'archive') {
              runAsyncAction(() => onProjectArchive(projectConfirmation.project.id, true));
            } else {
              runAsyncAction(() => onProjectDelete(projectConfirmation.project.id));
            }
            setProjectConfirmation(null);
          }}
        />
      ) : null}
    </section>
  );
}
