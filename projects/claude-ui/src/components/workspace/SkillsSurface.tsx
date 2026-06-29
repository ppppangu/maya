import { ArrowLeft, Github, Link2, Plus, Search, Sparkles, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { workspaceHrefForCustomizeView, type WorkspaceCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceConnector,
  WorkspacePlugin,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceSkill,
} from '../../types/workspace/domain/index';
import type {
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceSkillCreateInput,
} from '../../types/workspace/inputs';
import { ProjectCustomConnectorDialog } from '../directory/ProjectCustomConnectorDialog';
import { ProjectDirectoryDialog } from '../directory/ProjectDirectoryDialog';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction, useModalDialog } from '../primitives/interaction';
import { handleCustomizeLinkClick } from './navigation';
import { CustomizePersonalPluginsPanel } from './CustomizePersonalPluginsPanel';

type IconComponent = LucideIcon;
type ProjectDirectorySection = WorkspaceProjectDirectorySection;

export function SkillsSurface({
  projectDirectoryCardsBySection,
  connectors,
  plugins,
  onConnectorCreate,
  onConnectorStatusChange,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  skills,
}: {
  projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
  skills: WorkspaceSkill[];
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.skills.${key}`, fallback);
  const [activeSkillId, setActiveSkillId] = useState<string | undefined>(skills[0]?.id);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    name: '',
    category: 'Custom',
    description: '',
    prompt: '',
    triggerExamples: '',
  });
  const [createState, setCreateState] = useState<{ status: 'idle' | 'saving' | 'error'; message?: string; field?: 'name' }>({ status: 'idle' });
  const createDialogRef = useRef<HTMLElement | null>(null);
  const createNameInputRef = useRef<HTMLInputElement | null>(null);
  const createSkillErrorId = 'aui-create-skill-error';

  useModalDialog(createDialogRef, {
    active: createDialogOpen,
    initialFocusRef: createNameInputRef,
    onEscape: () => setCreateDialogOpen(false),
  });

  useEffect(() => {
    if (!skills.length) {
      setActiveSkillId(undefined);
      return;
    }

    if (!activeSkillId || !skills.some((skill) => skill.id === activeSkillId)) {
      setActiveSkillId(skills[0].id);
    }
  }, [activeSkillId, skills]);

  const categories = ['All', ...Array.from(new Set(skills.map((skill) => skill.category)))];

  useEffect(() => {
    if (!categories.includes(activeCategory)) setActiveCategory('All');
  }, [activeCategory, categories]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredSkills = skills.filter((skill) => {
    if (activeCategory !== 'All' && skill.category !== activeCategory) return false;
    if (!normalizedSearch) return true;
    return [skill.name, skill.description, skill.category, skill.prompt, ...skill.triggerExamples]
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch);
  });
  const selectedSkill = filteredSkills.find((skill) => skill.id === activeSkillId) ?? filteredSkills[0];
  const openPluginsDirectory = () => setDirectoryDialogOpen(true);

  const createSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = createDraft.name.trim();
    if (!name) {
      setCreateState({ status: 'error', field: 'name', message: t('nameRequired', 'Skill name is required.') });
      window.requestAnimationFrame(() => createNameInputRef.current?.focus());
      return;
    }

    setCreateState({ status: 'saving' });

    try {
      const skill = await onSkillCreate({
        name,
        category: createDraft.category.trim() || 'Custom',
        description: createDraft.description.trim(),
        prompt: createDraft.prompt.trim(),
        triggerExamples: createDraft.triggerExamples
          .split(',')
          .map((example) => example.trim())
          .filter(Boolean),
      });
      setCreateDraft({ name: '', category: 'Custom', description: '', prompt: '', triggerExamples: '' });
      setActiveCategory(skill.category);
      setSearchTerm('');
      setSearchOpen(false);
      setActiveSkillId(skill.id);
      setCreateDialogOpen(false);
      setCreateState({ status: 'idle' });
    } catch (error) {
      setCreateState({ status: 'error', message: error instanceof Error ? error.message : t('requestFailed', 'Skill request failed.') });
    }
  };

  return (
    <section className="aui-connectors-workspace aui-skills-workspace" aria-label={t('workspaceLabel', 'Customize skills')}>
      <aside className="aui-customize-panel" aria-label={text.workspace.routeCustomize}>
        <header>
          <button type="button" aria-label={t('back', 'Back')} onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>{text.workspace.routeCustomize}</strong>
        </header>
        <nav aria-label={t('customizeSections', 'Customize sections')}>
          <a aria-current="page" href={workspaceHrefForCustomizeView('skills')} onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}>
            <Sparkles size={18} />
            <span>{text.workspace.customizeSkills}</span>
          </a>
          <a href={workspaceHrefForCustomizeView('connectors')} onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}>
            <Link2 size={18} />
            <span>{text.workspace.customizeConnectors}</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <section className="aui-connector-list-panel" aria-label={text.workspace.customizeSkills}>
        <header>
          {searchOpen ? (
            <label className="aui-connector-search">
              <Search size={16} />
              <input
                autoFocus
                data-aui-shortcut="search"
                placeholder={text.workspace.search}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
          ) : (
            <h1>{text.workspace.customizeSkills}</h1>
          )}
          <div className="aui-connector-header-actions">
            <button
              type="button"
              aria-label={searchOpen ? t('closeSearch', 'Close search') : t('searchSkills', 'Search skills')}
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchTerm('');
              }}
            >
              {searchOpen ? <X size={16} /> : <Search size={16} />}
            </button>
            <button type="button" aria-label={text.workspace.addSkill} onClick={() => setCreateDialogOpen(true)}>
              <Plus size={16} />
            </button>
          </div>
        </header>
        <div className="aui-connector-categories" aria-label={t('categories', 'Skill categories')}>
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
              {category}
            </button>
          ))}
        </div>
        <div className="aui-connector-list" aria-label={t('list', 'Skill list')}>
          {filteredSkills.length ? (
            filteredSkills.map((skill) => (
              <button key={skill.id} type="button" data-active={skill.id === selectedSkill?.id} onClick={() => setActiveSkillId(skill.id)}>
                <span className="aui-connector-mark">
                  <Sparkles size={18} />
                </span>
                <span>
                  <strong>{skill.name}</strong>
                  <small>{localizedSkillStatusLabel(skill.status, text)}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="aui-connector-empty">{t('noSearchResults', 'No skills match your search.')}</p>
          )}
        </div>
      </section>

      <section className="aui-connector-detail-panel" aria-label={selectedSkill?.name ?? t('details', 'Skill details')}>
        {selectedSkill ? (
          <>
            <header>
              <div className="aui-connector-title">
                <span className="aui-connector-large-mark">
                  <Sparkles size={22} />
                </span>
                <h2>{selectedSkill.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => runAsyncAction(() => onSkillStatusChange(selectedSkill.id, selectedSkill.status === 'enabled' ? 'disabled' : 'enabled'))}
              >
                {selectedSkill.status === 'enabled' ? t('disable', 'Disable') : t('enable', 'Enable')}
              </button>
            </header>
            <div className="aui-connector-detail-body">
              <p>{selectedSkill.description}</p>
              <div className="aui-skill-prompt-card">
                <span>{t('instructions', 'Instructions')}</span>
                <p>{selectedSkill.prompt}</p>
              </div>
              <ul>
                {selectedSkill.triggerExamples.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
              <div className="aui-connector-meta-grid">
                <span>{t('status', 'Status')}</span>
                <strong>{localizedSkillStatusLabel(selectedSkill.status, text)}</strong>
                <span>{t('category', 'Category')}</span>
                <strong>{selectedSkill.category}</strong>
                <span>{t('updated', 'Updated')}</span>
                <strong>{formatSkillDate(selectedSkill.updatedAt, text)}</strong>
              </div>
            </div>
          </>
        ) : (
          <div className="aui-connector-empty-detail">
            <Sparkles size={20} />
            <p>{t('noneSelected', 'No skill selected.')}</p>
          </div>
        )}
      </section>

      {createDialogOpen ? (
        <div className="aui-dialog-backdrop" role="presentation">
          <section ref={createDialogRef} className="aui-connector-dialog aui-skill-dialog" role="dialog" aria-modal="true" aria-label={t('createTitle', 'Create skill')} tabIndex={-1}>
            <header>
              <div>
                <h2>{t('createTitle', 'Create skill')}</h2>
                <p>{t('createDetail', 'Save instructions Claude can apply when a task matches this skill.')}</p>
              </div>
              <button type="button" aria-label={t('closeCreateDialog', 'Close skill dialog')} onClick={() => setCreateDialogOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={createSkill}>
              <label>
                <span>{t('name', 'Name')}</span>
                <input
                  ref={createNameInputRef}
                  aria-errormessage={createState.field === 'name' ? createSkillErrorId : undefined}
                  aria-invalid={createState.field === 'name' ? true : undefined}
                  value={createDraft.name}
                  onChange={(event) => {
                    setCreateDraft((current) => ({ ...current, name: event.target.value }));
                    if (createState.field === 'name') setCreateState({ status: 'idle' });
                  }}
                  placeholder={t('namePlaceholder', 'Research notes')}
                />
              </label>
              <label>
                <span>{t('category', 'Category')}</span>
                <input
                  value={createDraft.category}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, category: event.target.value }))}
                />
              </label>
              <label>
                <span>{t('description', 'Description')}</span>
                <textarea
                  value={createDraft.description}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, description: event.target.value }))}
                  placeholder={t('descriptionPlaceholder', 'Describe when Claude should use this skill')}
                />
              </label>
              <label>
                <span>{t('instructions', 'Instructions')}</span>
                <textarea
                  value={createDraft.prompt}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, prompt: event.target.value }))}
                  placeholder={t('instructionsPlaceholder', 'Give Claude concrete rules to follow')}
                />
              </label>
              <label>
                <span>{t('exampleTriggers', 'Example triggers')}</span>
                <input
                  value={createDraft.triggerExamples}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, triggerExamples: event.target.value }))}
                  placeholder={t('exampleTriggersPlaceholder', 'Summarize a paper, Draft a PRD')}
                />
              </label>
              {createState.status === 'saving' ? (
                <p className="aui-connector-dialog-status" role="status" aria-live="polite">
                  {t('creatingStatus', 'Creating skill...')}
                </p>
              ) : null}
              {createState.status === 'error' ? (
                <p id={createSkillErrorId} className="aui-connector-dialog-error" role="alert">
                  {createState.message}
                </p>
              ) : null}
              <footer>
                <button type="button" onClick={() => setCreateDialogOpen(false)}>
                  {text.workspace.cancel}
                </button>
                <button type="submit" disabled={createState.status === 'saving'}>
                  {createState.status === 'saving' ? t('creating', 'Creating...') : t('createTitle', 'Create skill')}
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          cardsBySection={projectDirectoryCardsBySection}
          connectors={connectors}
          initialSection="Plugins"
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
    </section>
  );
}

function localizedSkillStatusLabel(status: WorkspaceSkill['status'], text: ReturnType<typeof useAssistantUiText>) {
  if (status === 'enabled') return text.translate('workspace.skills.status.enabled', 'Enabled');
  return text.translate('workspace.skills.status.disabled', 'Disabled');
}

function formatSkillDate(value: string, text: ReturnType<typeof useAssistantUiText>) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return text.translate('workspace.skills.unknownDate', 'Unknown');
  return text.formatDate(value);
}
