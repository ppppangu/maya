import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceConnector,
  WorkspacePlugin,
  WorkspaceProjectDirectoryCard,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceSkill,
} from '../../types/workspace/domain/index';
import type {
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceSkillCreateInput,
} from '../../types/workspace/inputs';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction, useModalDialog } from '../primitives/interaction';
import { ProjectDirectoryStatus } from './ProjectDirectoryStatus';
import {
  directoryFilterLabel,
  directorySectionLabel,
  directorySortLabel,
  localizedDirectoryActionErrorMessage,
  localizedDirectoryBusyMessage,
  localizedDirectorySuccessMessage,
  type DirectoryFilterMode,
  type DirectorySortMode,
} from './projectDirectoryLocalization';
import type { DirectoryActionState } from './projectDirectoryActionState';
import { matchesTextQuery, normalizeDirectoryMatchText } from './search';

type ProjectDirectoryCard = WorkspaceProjectDirectoryCard;
type ProjectDirectorySection = WorkspaceProjectDirectorySection;

export function ProjectDirectoryDialog({
  cardsBySection,
  connectors,
  initialSection = 'Plugins',
  projectId,
  plugins,
  skills,
  onClose,
  onConnectorCreate,
  onProjectConnectorSyncCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  cardsBySection: WorkspaceProjectDirectoryCardsBySection;
  connectors: WorkspaceConnector[];
  initialSection?: ProjectDirectorySection;
  projectId?: string;
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onClose: () => void;
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onProjectConnectorSyncCreate?: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`workspace.directory.${key}`, fallback, values);
  const [activeSection, setActiveSection] = useState<ProjectDirectorySection>(initialSection);
  const [query, setQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<DirectoryFilterMode>('partners');
  const [sortOpen, setSortOpen] = useState(false);
  const [sortMode, setSortMode] = useState<DirectorySortMode>('recommended');
  const [pendingConnectorTitle, setPendingConnectorTitle] = useState<string | null>(null);
  const [pendingSkillTitle, setPendingSkillTitle] = useState<string | null>(null);
  const [pendingPluginTitle, setPendingPluginTitle] = useState<string | null>(null);
  const [actionState, setActionState] = useState<DirectoryActionState>({ status: 'idle' });
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);
  const sortButtonRef = useRef<HTMLButtonElement | null>(null);
  useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });

  const cardsMatchingQuery = cardsBySection[activeSection].filter((card) => matchesTextQuery(query, card.title, card.provider, card.detail));
  const connectorForCard = (card: ProjectDirectoryCard) =>
    connectors.find((connector) => {
      const connectorName = normalizeDirectoryMatchText(connector.name);
      const connectorProvider = normalizeDirectoryMatchText(connector.provider);
      return (
        connectorName === normalizeDirectoryMatchText(card.title) ||
        connectorName === normalizeDirectoryMatchText(`${card.title} Integration`) ||
        connectorProvider === normalizeDirectoryMatchText(card.provider)
      );
    });
  const skillForCard = (card: ProjectDirectoryCard) =>
    skills.find((skill) => normalizeDirectoryMatchText(skill.name) === normalizeDirectoryMatchText(card.title));
  const pluginForCard = (card: ProjectDirectoryCard) =>
    plugins.find((plugin) => normalizeDirectoryMatchText(plugin.name) === normalizeDirectoryMatchText(card.title));
  const isDirectoryCardInstalled = (card: ProjectDirectoryCard) => {
    if (activeSection === 'Connectors') return connectorForCard(card)?.status === 'connected';
    if (activeSection === 'Skills') return skillForCard(card)?.status === 'enabled';
    return pluginForCard(card)?.status === 'enabled';
  };
  const cards = cardsMatchingQuery
    .filter((card) => (filterMode === 'installed' ? isDirectoryCardInstalled(card) : true))
    .sort((a, b) => (sortMode === 'az' ? a.title.localeCompare(b.title) : 0));
  const projectConnectorSyncInput = (card: ProjectDirectoryCard): WorkspaceProjectDirectoryConnectorCreateInput => ({
    title: card.title,
    provider: card.provider,
    detail: card.detail,
    ...(card.category ? { category: card.category } : {}),
    ...(card.scopes ? { scopes: card.scopes } : {}),
  });
  const toggleConnectorCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Connectors') return;

    setPendingConnectorTitle(card.title);
    setActionState({ status: 'busy', message: localizedDirectoryBusyMessage(isDirectoryCardInstalled(card), card.title, text) });
    try {
      const existingConnector = connectorForCard(card);
      if (existingConnector) {
        const nextStatus = existingConnector.status === 'connected' ? 'available' : 'connected';
        await onConnectorStatusChange(existingConnector.id, nextStatus);
        if (projectId && onProjectConnectorSyncCreate && nextStatus === 'connected') {
          await onProjectConnectorSyncCreate(projectId, projectConnectorSyncInput(card));
        }
      } else {
        const createdConnector = await onConnectorCreate({
          name: card.title,
          provider: card.provider,
          category: card.category ?? 'Web',
          description: card.detail,
          scopes: card.scopes ?? ['Project context'],
        });
        await onConnectorStatusChange(createdConnector.id, 'connected');
        if (projectId && onProjectConnectorSyncCreate) {
          await onProjectConnectorSyncCreate(projectId, projectConnectorSyncInput(card));
        }
      }
      setActionState({ status: 'success', message: localizedDirectorySuccessMessage(isDirectoryCardInstalled(card), card.title, text) });
    } catch (error) {
      setActionState({ status: 'error', message: localizedDirectoryActionErrorMessage(card.title, error, text) });
    } finally {
      setPendingConnectorTitle(null);
    }
  };
  const toggleSkillCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Skills') return;

    setPendingSkillTitle(card.title);
    setActionState({ status: 'busy', message: localizedDirectoryBusyMessage(isDirectoryCardInstalled(card), card.title, text) });
    try {
      const existingSkill = skillForCard(card);
      if (existingSkill) {
        await onSkillStatusChange(existingSkill.id, existingSkill.status === 'enabled' ? 'disabled' : 'enabled');
      } else {
        await onSkillCreate({
          name: card.title,
          description: card.detail,
          category: card.category ?? 'Custom',
          prompt: card.prompt ?? `Use the ${card.title} skill when the current task matches its description.`,
          triggerExamples: card.triggerExamples ?? [card.title],
        });
      }
      setActionState({ status: 'success', message: localizedDirectorySuccessMessage(isDirectoryCardInstalled(card), card.title, text) });
    } catch (error) {
      setActionState({ status: 'error', message: localizedDirectoryActionErrorMessage(card.title, error, text) });
    } finally {
      setPendingSkillTitle(null);
    }
  };
  const togglePluginCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Plugins') return;

    setPendingPluginTitle(card.title);
    setActionState({ status: 'busy', message: localizedDirectoryBusyMessage(isDirectoryCardInstalled(card), card.title, text) });
    try {
      const existingPlugin = pluginForCard(card);
      if (existingPlugin) {
        await onPluginStatusChange(existingPlugin.id, existingPlugin.status === 'enabled' ? 'disabled' : 'enabled');
      } else {
        await onPluginCreate({
          name: card.title,
          description: card.detail,
          category: card.category ?? 'Plugin',
          provider: card.provider,
          prompt: card.prompt ?? `Use the ${card.title} plugin when the current task matches its marketplace description.`,
          triggerExamples: card.triggerExamples ?? [card.title],
          directoryUrl: card.directoryUrl,
        });
      }
      setActionState({ status: 'success', message: localizedDirectorySuccessMessage(isDirectoryCardInstalled(card), card.title, text) });
    } catch (error) {
      setActionState({ status: 'error', message: localizedDirectoryActionErrorMessage(card.title, error, text) });
    } finally {
      setPendingPluginTitle(null);
    }
  };
  const toggleDirectoryCard = (card: ProjectDirectoryCard) => {
    if (activeSection === 'Connectors') {
      runAsyncAction(() => toggleConnectorCard(card));
    } else if (activeSection === 'Skills') {
      runAsyncAction(() => toggleSkillCard(card));
    } else if (activeSection === 'Plugins') {
      runAsyncAction(() => togglePluginCard(card));
    }
  };

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-directory-modal" role="dialog" aria-modal="true" aria-label={t('title', 'Directory')} tabIndex={-1}>
        <button ref={closeButtonRef} className="aui-project-modal-close" type="button" aria-label={text.settings.close} onClick={onClose}>
          <X size={18} />
        </button>
        <header>
          <h2>{t('title', 'Directory')}</h2>
        </header>
        <aside aria-label={t('sections', 'Directory sections')}>
          {(['Skills', 'Connectors', 'Plugins'] as const).map((section) => (
            <button key={section} type="button" aria-current={activeSection === section ? 'true' : undefined} onClick={() => setActiveSection(section)}>
              {directorySectionLabel(section, text)}
            </button>
          ))}
        </aside>
        <main>
          <label className="aui-project-directory-search">
            <Search size={15} />
            <input aria-label={t('search', 'Search directory')} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="aui-project-directory-controls">
            <button
              className="aui-project-directory-primary-filter"
              type="button"
              aria-pressed={filterMode === 'partners'}
              onClick={() => {
                setFilterMode('partners');
                setFilterOpen(false);
              }}
            >
              {directoryFilterLabel('partners', text)}
            </button>
            <span />
            <button ref={filterButtonRef} type="button" aria-expanded={filterOpen} aria-haspopup="menu" onClick={() => setFilterOpen((open) => !open)}>
              {t('filterBy', 'Filter by')}
              <ChevronDown size={14} />
            </button>
            <button ref={sortButtonRef} type="button" aria-expanded={sortOpen} aria-haspopup="menu" onClick={() => setSortOpen((open) => !open)}>
              {t('sortBy', 'Sort by')}
              <ChevronDown size={14} />
            </button>
            {filterOpen ? (
              <KeyboardMenu className="aui-project-directory-popover is-filter" restoreFocusRef={filterButtonRef} onEscape={() => setFilterOpen(false)}>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={filterMode === 'partners'}
                  onClick={() => {
                    setFilterMode('partners');
                    setFilterOpen(false);
                  }}
                >
                  {directoryFilterLabel('partners', text)}
                  {filterMode === 'partners' ? <span className="aui-project-menu-check">✓</span> : null}
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={filterMode === 'installed'}
                  onClick={() => {
                    setFilterMode('installed');
                    setFilterOpen(false);
                  }}
                >
                  {directoryFilterLabel('installed', text)}
                  {filterMode === 'installed' ? <span className="aui-project-menu-check">✓</span> : null}
                </button>
              </KeyboardMenu>
            ) : null}
            {sortOpen ? (
              <KeyboardMenu className="aui-project-directory-popover is-sort" restoreFocusRef={sortButtonRef} onEscape={() => setSortOpen(false)}>
                {(['recommended', 'az'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === mode}
                    onClick={() => {
                      setSortMode(mode);
                      setSortOpen(false);
                    }}
                  >
                    {directorySortLabel(mode, text)}
                    {sortMode === mode ? <span className="aui-project-menu-check">✓</span> : null}
                  </button>
                ))}
              </KeyboardMenu>
            ) : null}
          </div>
          <ProjectDirectoryStatus actionState={actionState} />
          <div className="aui-project-directory-grid" aria-label={directorySectionLabel(activeSection, text)}>
            {cards.map((card) => {
              const installed = isDirectoryCardInstalled(card);
              const pending = pendingConnectorTitle === card.title || pendingSkillTitle === card.title || pendingPluginTitle === card.title;

              return (
                <article key={card.title}>
                  <span>
                    <strong>{card.title}</strong>
                    <small>{card.provider}</small>
                    <em>{card.detail}</em>
                  </span>
                  <button
                    type="button"
                    aria-busy={pending || undefined}
                    aria-label={installed ? t('removeCard', `Remove ${card.title}`, { title: card.title }) : t('installCard', `Install ${card.title}`, { title: card.title })}
                    aria-pressed={installed}
                    disabled={pending}
                    onClick={() => toggleDirectoryCard(card)}
                  >
                    {installed ? <span className="aui-project-menu-check">✓</span> : <Plus size={15} />}
                  </button>
                </article>
              );
            })}
            {!cards.length ? <p className="aui-project-directory-empty">{t('noResults', 'No results')}</p> : null}
          </div>
        </main>
      </section>
    </div>
  );
}
