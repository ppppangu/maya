import {
  Bot,
  Briefcase,
  Code2,
  Eye,
  Gauge,
  Link2,
  Palette,
  Puzzle,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { RefObject } from 'react';
import type { WorkspaceSettingsSection } from '../../types/workspace/domain/index';
import { optionDomId } from '../primitives/interaction';
import { settingsSectionLabel } from './helpers';
import {
  settingsCustomizeLinks,
  settingsNavigationSections,
  type SettingsSearchItem,
} from './metadata';

const settingsSectionIcons = {
  general: Settings,
  account: Bot,
  privacy: Eye,
  billing: Briefcase,
  usage: Gauge,
  capabilities: SlidersHorizontal,
  skills: Sparkles,
  connectors: Link2,
  plugins: Puzzle,
  developer: Code2,
  experience: Palette,
} satisfies Record<WorkspaceSettingsSection, LucideIcon>;

const settingsSections = settingsNavigationSections.map((section) => ({
  ...section,
  icon: settingsSectionIcons[section.id],
}));

const settingsCustomizeNavLinks = settingsCustomizeLinks.map((link) => ({
  ...link,
  icon: settingsSectionIcons[link.section],
}));

export function SettingsSearchNav({
  activeSection,
  activeSearchIndex,
  activeSearchResult,
  activeSearchResultId,
  inputRef,
  query,
  results,
  onChooseResult,
  onMoveActiveResult,
  onQueryChange,
  onSearchIndexChange,
  onSectionChange,
}: {
  activeSection: WorkspaceSettingsSection;
  activeSearchIndex: number;
  activeSearchResult: SettingsSearchItem | undefined;
  activeSearchResultId: string | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  results: SettingsSearchItem[];
  onChooseResult: (section: WorkspaceSettingsSection) => void;
  onMoveActiveResult: (nextIndex: number) => void;
  onQueryChange: (query: string) => void;
  onSearchIndexChange: (index: number) => void;
  onSectionChange: (section: WorkspaceSettingsSection) => void;
}) {
  const trimmedQuery = query.trim();

  return (
    <aside className="aui-settings-sidebar">
      <label className="aui-settings-search">
        <Search size={16} />
        <input
          ref={inputRef}
          aria-activedescendant={activeSearchResultId}
          aria-autocomplete="list"
          aria-controls="settings-search-results"
          aria-expanded={trimmedQuery ? 'true' : 'false'}
          aria-haspopup="listbox"
          aria-label="Search settings"
          placeholder="Search"
          role="combobox"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onInput={(event) => {
            if (event.currentTarget.value === '') onQueryChange('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              if (!trimmedQuery) return;
              onQueryChange('');
              event.preventDefault();
              event.stopPropagation();
              return;
            }

            if (event.key === 'ArrowDown' && results.length) {
              event.preventDefault();
              onMoveActiveResult(activeSearchIndex + 1);
              return;
            }

            if (event.key === 'ArrowUp' && results.length) {
              event.preventDefault();
              onMoveActiveResult(activeSearchIndex - 1);
              return;
            }

            if (event.key === 'Home' && results.length) {
              event.preventDefault();
              onMoveActiveResult(0);
              return;
            }

            if (event.key === 'End' && results.length) {
              event.preventDefault();
              onMoveActiveResult(results.length - 1);
              return;
            }

            if (event.key === 'Enter' && activeSearchResult) {
              event.preventDefault();
              onChooseResult(activeSearchResult.section);
            }
          }}
        />
      </label>
      {trimmedQuery ? (
        <div id="settings-search-results" className="aui-settings-search-results" role="listbox" aria-label="Settings search results">
          {results.length ? (
            results.map((item, index) => (
              <button
                key={`${item.section}-${item.title}`}
                id={optionDomId('settings-search-option', `${item.section}-${item.title}`, index)}
                type="button"
                role="option"
                aria-selected={index === activeSearchIndex ? 'true' : 'false'}
                tabIndex={-1}
                onClick={() => onChooseResult(item.section)}
                onMouseEnter={() => onSearchIndexChange(index)}
              >
                <strong>{item.title}</strong>
                <small>
                  {settingsSectionLabel(item.section)} · {item.detail}
                </small>
              </button>
            ))
          ) : (
            <p>No matching settings</p>
          )}
        </div>
      ) : null}
      <nav className="aui-settings-nav" aria-label="Settings sections">
        <div className="aui-settings-nav-label">Settings</div>
        {settingsSections.map((section) => (
          <button
            key={section.id}
            type="button"
            aria-current={activeSection === section.id ? 'page' : undefined}
            onClick={() => onSectionChange(section.id)}
          >
            <section.icon size={17} />
            {section.label}
          </button>
        ))}
        <div className="aui-settings-nav-label">Customize</div>
        {settingsCustomizeNavLinks.map((link) => (
          <button
            key={link.label}
            type="button"
            aria-current={activeSection === link.section ? 'page' : undefined}
            data-settings-customize-href={link.href}
            data-settings-customize-link={link.label.toLowerCase()}
            data-settings-customize-section={link.officialKey}
            onClick={() => onSectionChange(link.section)}
          >
            <link.icon size={17} />
            {link.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
