import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { matchesTextQuery } from '../directory/search';
import { useAssistantUiText } from '../localizationContext';
import { optionDomId, useModalDialog } from '../primitives/interaction';

type SidebarSearchResult = {
  id: string;
  kind: 'conversation' | 'project';
  title: string;
  subtitle: string;
};

export function SidebarSearchDialog({
  conversations,
  projects,
  onClose,
  onConversationSelect,
  onProjectSelect,
}: {
  conversations: WorkspaceListItem[];
  projects: WorkspaceListItem[];
  onClose: () => void;
  onConversationSelect: (conversationId: string) => void;
  onProjectSelect: (projectId: string) => void;
}) {
  const text = useAssistantUiText();
  const [query, setQuery] = useState('');
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const dialogRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const results = useMemo(() => sidebarSearchResults(conversations, projects, query), [conversations, projects, query]);
  const activeResult = results[activeResultIndex];
  const activeResultId = activeResult ? optionDomId('aui-sidebar-search-option', `${activeResult.kind}-${activeResult.id}`, activeResultIndex) : undefined;
  const chooseResult = (result: SidebarSearchResult) => {
    onClose();

    if (result.kind === 'project') {
      onProjectSelect(result.id);
      return;
    }

    onConversationSelect(result.id);
  };
  const moveActiveResult = (nextIndex: number) => {
    if (!results.length) {
      setActiveResultIndex(0);
      return;
    }

    setActiveResultIndex(Math.max(0, Math.min(results.length - 1, nextIndex)));
  };

  useModalDialog(dialogRef, { initialFocusRef: inputRef, onEscape: onClose });

  useEffect(() => {
    setActiveResultIndex(0);
  }, [results]);

  return (
    <div className="aui-sidebar-search-layer" data-sidebar-search-open="true">
      <button className="aui-sidebar-search-backdrop" type="button" aria-label={text.workspace.sidebarSearchClose} onClick={onClose} />
      <section
        id="aui-sidebar-search-dialog"
        className="aui-sidebar-search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={text.workspace.sidebarSearchLabel}
        ref={dialogRef}
        tabIndex={-1}
      >
        <label className="aui-sidebar-search-field">
          <Search size={18} strokeWidth={1.8} aria-hidden="true" />
          <textarea
            ref={inputRef}
            aria-activedescendant={activeResultId}
            aria-autocomplete="list"
            aria-controls="aui-sidebar-search-results"
            aria-expanded="true"
            aria-haspopup="listbox"
            aria-label={text.workspace.sidebarSearchLabel}
            placeholder={text.workspace.sidebarSearchLabel}
            role="combobox"
            rows={1}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                moveActiveResult(activeResultIndex + 1);
                return;
              }

              if (event.key === 'ArrowUp') {
                event.preventDefault();
                moveActiveResult(activeResultIndex - 1);
                return;
              }

              if (event.key === 'Home') {
                event.preventDefault();
                moveActiveResult(0);
                return;
              }

              if (event.key === 'End') {
                event.preventDefault();
                moveActiveResult(results.length - 1);
                return;
              }

              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                onClose();
                return;
              }

              if (event.key !== 'Enter' || event.shiftKey) return;
              event.preventDefault();
              if (activeResult) chooseResult(activeResult);
            }}
          />
        </label>
        <div id="aui-sidebar-search-results" className="aui-sidebar-search-results" role="listbox" aria-label={text.workspace.sidebarSearchResults}>
          {results.length ? (
            results.map((result, index) => (
              <button
                key={`${result.kind}-${result.id}`}
                id={optionDomId('aui-sidebar-search-option', `${result.kind}-${result.id}`, index)}
                className="aui-sidebar-search-result"
                type="button"
                role="option"
                aria-selected={index === activeResultIndex ? 'true' : 'false'}
                data-search-result-kind={result.kind}
                data-search-result-id={result.id}
                tabIndex={-1}
                onClick={() => chooseResult(result)}
                onMouseEnter={() => setActiveResultIndex(index)}
              >
                <span>
                  <strong>{result.title}</strong>
                  <small>{result.kind === 'project' ? text.workspace.sidebarSearchProject : text.workspace.sidebarSearchChat}</small>
                </span>
                <kbd>{index === activeResultIndex ? text.workspace.sidebarSearchEnter : result.subtitle}</kbd>
              </button>
            ))
          ) : (
            <p className="aui-sidebar-search-empty">{text.workspace.sidebarSearchNoResults}</p>
          )}
        </div>
      </section>
    </div>
  );
}

function sidebarSearchResults(conversations: WorkspaceListItem[], projects: WorkspaceListItem[], query: string): SidebarSearchResult[] {
  const dedupedProjects = Array.from(new Map(projects.map((project) => [project.id, project])).values());
  const chatResults = conversations
    .filter((conversation) => matchesTextQuery(query, conversation.title, conversation.subtitle, conversation.projectName ?? ''))
    .map((conversation) => ({
      id: conversation.id,
      kind: 'conversation' as const,
      title: conversation.title,
      subtitle: conversation.meta || conversation.subtitle || '',
    }));
  const projectResults = dedupedProjects
    .filter((project) => matchesTextQuery(query, project.title, project.subtitle))
    .map((project) => ({
      id: project.id,
      kind: 'project' as const,
      title: project.title,
      subtitle: project.meta || project.subtitle || '',
    }));

  return [...chatResults, ...projectResults].slice(0, 12);
}
