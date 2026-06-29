import { Briefcase, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { optionDomId, runAsyncAction } from '../primitives/interaction';

export function MoveChatProjectCombobox({
  inputRef,
  onClose,
  onMove,
  projects,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onMove: (projectId: string) => MaybePromise<void>;
  projects: WorkspaceListItem[];
}) {
  const text = useAssistantUiText();
  const [query, setQuery] = useState('');
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const visibleProjects = useMemo(() => projects.filter((project) => matchesTextQuery(query, project.title, project.subtitle)), [projects, query]);
  const activeProject = visibleProjects[activeProjectIndex];
  const activeProjectOptionId = activeProject ? optionDomId('move-chat-project-option', activeProject.id, activeProjectIndex) : undefined;

  useEffect(() => {
    setActiveProjectIndex(0);
  }, [visibleProjects]);

  const moveActiveProject = (nextIndex: number) => {
    if (!visibleProjects.length) {
      setActiveProjectIndex(0);
      return;
    }

    setActiveProjectIndex(Math.max(0, Math.min(visibleProjects.length - 1, nextIndex)));
  };

  return (
    <>
      <div className="aui-move-chat-combobox">
        <Search size={16} />
        <input
          ref={inputRef}
          aria-activedescendant={activeProjectOptionId}
          aria-label={text.workspace.searchOrCreateProject}
          role="combobox"
          aria-autocomplete="list"
          aria-controls="move-chat-project-list"
          aria-expanded="true"
          aria-haspopup="listbox"
          placeholder={text.workspace.searchOrCreateProject}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              moveActiveProject(activeProjectIndex + 1);
              return;
            }

            if (event.key === 'ArrowUp') {
              event.preventDefault();
              moveActiveProject(activeProjectIndex - 1);
              return;
            }

            if (event.key === 'Home') {
              event.preventDefault();
              moveActiveProject(0);
              return;
            }

            if (event.key === 'End') {
              event.preventDefault();
              moveActiveProject(visibleProjects.length - 1);
              return;
            }

            if (event.key === 'Enter') {
              event.preventDefault();
              if (activeProject) runAsyncAction(() => onMove(activeProject.id));
              return;
            }

            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              onClose();
            }
          }}
        />
      </div>
      <div className="aui-move-chat-list" id="move-chat-project-list" role="listbox" aria-label={text.workspace.selectProject}>
        {visibleProjects.length ? (
          visibleProjects.map((project, index) => (
            <button
              key={project.id}
              id={optionDomId('move-chat-project-option', project.id, index)}
              type="button"
              role="option"
              aria-selected={index === activeProjectIndex ? 'true' : 'false'}
              tabIndex={-1}
              onClick={() => runAsyncAction(() => onMove(project.id))}
              onMouseEnter={() => setActiveProjectIndex(index)}
            >
              <Briefcase size={15} />
              <span>{project.title}</span>
            </button>
          ))
        ) : (
          <div className="aui-move-chat-empty" role="status">
            {text.workspace.noMatchingProjects}
          </div>
        )}
      </div>
    </>
  );
}

function matchesTextQuery(query: string, ...values: string[]) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return values.some((value) => value.toLowerCase().includes(normalizedQuery));
}
