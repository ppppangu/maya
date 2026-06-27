import { ChevronDown, Link2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceProjectKnowledgeStats } from '../../types/workspace/domain/index';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { useModalDialog } from '../primitives/interaction';
import {
  projectKnowledgeCapacityDetail,
  projectKnowledgeCapacityLabel,
  projectKnowledgeOverCapacity,
} from './projectKnowledge';
import { useProjectGitHubRepositoryMenu } from './projectGitHubRepositoryMenu';

export function ProjectGitHubDialog({
  projectId,
  projectKnowledgeStats,
  onClose,
  onImport,
}: {
  projectId: string;
  projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;
  onClose: () => void;
  onImport: (projectId: string, url: string) => MaybePromise<void>;
}) {
  const [githubUrl, setGithubUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const normalizedUrl = githubUrl.trim();
  const overCapacity = projectKnowledgeOverCapacity(projectKnowledgeStats);
  const canImport = Boolean(normalizedUrl) && !isImporting && !overCapacity;
  const dialogRef = useRef<HTMLElement | null>(null);
  const {
    closeRepositoryMenu,
    onRepositoryButtonKeyDown,
    onRepositoryMenuKeyDown,
    openUrlInput,
    repositoryButtonRef,
    repositoryOpen,
    toggleRepositoryMenu,
    toggleUrlInput,
    urlInputOpen,
  } = useProjectGitHubRepositoryMenu(dialogRef);

  useModalDialog(dialogRef, {
    initialFocusRef: repositoryButtonRef,
    onEscape: repositoryOpen ? closeRepositoryMenu : onClose,
  });

  const importUrl = async () => {
    if (!canImport) return;
    setError(undefined);
    setIsImporting(true);
    try {
      await onImport(projectId, normalizedUrl);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'GitHub import failed.');
      setIsImporting(false);
    }
  };

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-github-modal" role="dialog" aria-modal="true" aria-label="Add content from GitHub" tabIndex={-1}>
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header>
          <h2>Add content from GitHub</h2>
          <p>Select the files you would like to add to this project</p>
        </header>
        <div className="aui-project-github-toolbar">
          <button
            ref={repositoryButtonRef}
            type="button"
            aria-controls="project-github-repository-list"
            aria-expanded={repositoryOpen}
            aria-haspopup="menu"
            onClick={toggleRepositoryMenu}
            onKeyDown={onRepositoryButtonKeyDown}
          >
            Select a repository
            <ChevronDown size={14} />
          </button>
          <button
            type="button"
            aria-label="Paste GitHub URL"
            aria-expanded={urlInputOpen}
            onClick={toggleUrlInput}
          >
            <Link2 size={15} />
          </button>
        </div>
        {repositoryOpen ? (
          <KeyboardMenu
            id="project-github-repository-list"
            className="aui-project-github-repo-menu"
            aria-label="GitHub repositories"
            initialFocus={false}
            itemSelector="[role='menuitem']:not([disabled])"
            restoreFocusRef={repositoryButtonRef}
            onEscape={closeRepositoryMenu}
            onKeyDown={onRepositoryMenuKeyDown}
          >
            <button type="button" role="menuitem" disabled>
              No repositories connected
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={openUrlInput}
            >
              Paste repository URL instead
            </button>
          </KeyboardMenu>
        ) : null}
        {urlInputOpen ? (
          <label className="aui-project-github-url-input">
            <Link2 size={15} />
            <input
              autoFocus
              aria-label="GitHub URL"
              placeholder="Paste a GitHub URL"
              value={githubUrl}
              onChange={(event) => {
                setGithubUrl(event.target.value);
                setError(undefined);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void importUrl();
                }
              }}
            />
          </label>
        ) : null}
        <div className="aui-project-github-empty">
          {normalizedUrl ? 'Add this repository to project sources' : 'Select a repository or paste a URL above to get started'}
        </div>
        {error ? (
          <p className="aui-project-github-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="aui-visually-hidden" role="status" aria-live="polite">
          {isImporting ? 'Adding GitHub source...' : ''}
        </p>
        <footer
          className="aui-project-github-capacity"
          aria-label="Project capacity"
          data-knowledge-size={projectKnowledgeStats?.knowledgeSize}
          data-max-knowledge-size={projectKnowledgeStats?.maxKnowledgeSize}
          data-project-knowledge-search-threshold={projectKnowledgeStats?.projectKnowledgeSearchThreshold}
          data-project-knowledge-search-enabled={projectKnowledgeStats ? String(projectKnowledgeStats.useProjectKnowledgeSearch) : undefined}
          data-over-capacity={String(overCapacity)}
        >
          <span>{projectKnowledgeCapacityDetail(projectKnowledgeStats)}</span>
          <div>
            <strong>{projectKnowledgeCapacityLabel(projectKnowledgeStats)}</strong>
            <button
              type="button"
              aria-disabled={isImporting ? true : undefined}
              aria-label="Add GitHub source"
              disabled={!canImport}
              onClick={() => void importUrl()}
            >
              {isImporting ? 'Adding' : 'Add'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
