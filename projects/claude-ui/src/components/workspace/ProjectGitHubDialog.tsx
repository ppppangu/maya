import { ChevronDown, Link2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceProjectKnowledgeStats } from '../../types/workspace/domain/index';
import { useModalDialog } from '../primitives/interaction';
import {
  projectKnowledgeCapacityDetail,
  projectKnowledgeCapacityLabel,
  projectKnowledgeOverCapacity,
} from './projectKnowledge';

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
  const [repositoryOpen, setRepositoryOpen] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [githubUrl, setGithubUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const normalizedUrl = githubUrl.trim();
  const overCapacity = projectKnowledgeOverCapacity(projectKnowledgeStats);
  const canImport = Boolean(normalizedUrl) && !isImporting && !overCapacity;
  const dialogRef = useRef<HTMLElement | null>(null);
  const repositoryButtonRef = useRef<HTMLButtonElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: repositoryButtonRef, onEscape: onClose });

  const focusFirstRepositoryOption = () => {
    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLButtonElement>('.aui-project-github-repo-menu [role="option"]:not([disabled])')?.focus();
    });
  };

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
            aria-haspopup="listbox"
            onClick={() => {
              setRepositoryOpen((open) => !open);
              setUrlInputOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown') return;
              event.preventDefault();
              setRepositoryOpen(true);
              setUrlInputOpen(false);
              focusFirstRepositoryOption();
            }}
          >
            Select a repository
            <ChevronDown size={14} />
          </button>
          <button
            type="button"
            aria-label="Paste GitHub URL"
            aria-expanded={urlInputOpen}
            onClick={() => {
              setUrlInputOpen((open) => !open);
              setRepositoryOpen(false);
            }}
          >
            <Link2 size={15} />
          </button>
        </div>
        {repositoryOpen ? (
          <div id="project-github-repository-list" className="aui-project-github-repo-menu" role="listbox" aria-label="GitHub repositories">
            <button type="button" role="option" aria-selected="false" disabled>
              No repositories connected
            </button>
            <button
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => {
                setRepositoryOpen(false);
                setUrlInputOpen(true);
              }}
            >
              Paste repository URL instead
            </button>
          </div>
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
            <button type="button" aria-label="Add GitHub source" disabled={!canImport} onClick={() => void importUrl()}>
              {isImporting ? 'Adding' : 'Add'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
