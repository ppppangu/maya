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
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction, useModalDialog } from '../primitives/interaction';
import { handleCustomizeLinkClick } from './navigation';
import { CustomizePersonalPluginsPanel } from './CustomizePersonalPluginsPanel';

type IconComponent = LucideIcon;
type ProjectDirectorySection = WorkspaceProjectDirectorySection;

export function ConnectorsSurface({
  projectDirectoryCardsBySection,
  connectors,
  plugins,
  skills,
  onConnectorCreate,
  onConnectorDirectoryBrowse,
  onConnectorStatusChange,
  onCustomConnectorOpen,
  onCustomConnectorSubmit,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorDirectoryBrowse: () => void;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onCustomConnectorOpen: () => void;
  onCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.connectors.${key}`, fallback);
  const [activeConnectorId, setActiveConnectorId] = useState<string | undefined>(connectors[0]?.id);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [customConnectorDialogOpen, setCustomConnectorDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Connectors');
  const addConnectorButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!connectors.length) {
      setActiveConnectorId(undefined);
      return;
    }

    if (!activeConnectorId || !connectors.some((connector) => connector.id === activeConnectorId)) {
      setActiveConnectorId(connectors[0].id);
    }
  }, [activeConnectorId, connectors]);

  const categories = ['All', ...Array.from(new Set(connectors.map((connector) => connector.category)))];

  useEffect(() => {
    if (!categories.includes(activeCategory)) setActiveCategory('All');
  }, [activeCategory, categories]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredConnectors = connectors.filter((connector) => {
    if (activeCategory !== 'All' && connector.category !== activeCategory) return false;
    if (!normalizedSearch) return true;
    return [connector.name, connector.provider, connector.category, connector.description, ...connector.scopes]
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch);
  });
  const selectedConnector =
    filteredConnectors.find((connector) => connector.id === activeConnectorId) ?? filteredConnectors[0];
  const Icon = selectedConnector ? iconForConnector(selectedConnector) : Link2;

  const openCreateDialog = () => {
    setAddMenuOpen(false);
    onCustomConnectorOpen();
    setCustomConnectorDialogOpen(true);
  };
  const openPluginsDirectory = () => {
    setAddMenuOpen(false);
    setSearchOpen(false);
    setDirectoryInitialSection('Plugins');
    setDirectoryDialogOpen(true);
  };
  const selectedConnectorIsRemoteServer = selectedConnector?.source === 'remoteServer';

  return (
    <section className="aui-connectors-workspace" aria-label={t('workspaceLabel', 'Customize connectors')}>
      <aside className="aui-customize-panel" aria-label={text.workspace.routeCustomize}>
        <header>
          <button type="button" aria-label={t('back', 'Back')} onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>{text.workspace.routeCustomize}</strong>
        </header>
        <nav aria-label={t('customizeSections', 'Customize sections')}>
          <a href={workspaceHrefForCustomizeView('skills')} onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}>
            <Sparkles size={18} />
            <span>{text.workspace.customizeSkills}</span>
          </a>
          <a
            aria-current="page"
            href={workspaceHrefForCustomizeView('connectors')}
            onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}
          >
            <Link2 size={18} />
            <span>{text.workspace.customizeConnectors}</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <section className="aui-connector-list-panel" aria-label={text.workspace.customizeConnectors}>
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
            <h1>{text.workspace.customizeConnectors}</h1>
          )}
          <div className="aui-connector-header-actions">
            <button
              type="button"
              aria-label={searchOpen ? t('closeSearch', 'Close search') : t('searchConnectors', 'Search connectors')}
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchTerm('');
              }}
            >
              {searchOpen ? <X size={16} /> : <Search size={16} />}
            </button>
            <div className="aui-connector-add-anchor">
              <button
                ref={addConnectorButtonRef}
                type="button"
                aria-label={text.workspace.addConnector}
                aria-expanded={addMenuOpen}
                aria-haspopup="menu"
                onClick={() => setAddMenuOpen((open) => !open)}
              >
                <Plus size={16} />
              </button>
              {addMenuOpen ? (
                <KeyboardMenu className="aui-connector-add-menu" restoreFocusRef={addConnectorButtonRef} onEscape={() => setAddMenuOpen(false)}>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setSearchOpen(false);
                      setDirectoryInitialSection('Connectors');
                      setDirectoryDialogOpen(true);
                      onConnectorDirectoryBrowse();
                    }}
                  >
                    {text.workspace.browseConnectors}
                  </button>
                  <button type="button" role="menuitem" onClick={openCreateDialog}>
                    {text.workspace.addCustomConnector}
                  </button>
                </KeyboardMenu>
              ) : null}
            </div>
          </div>
        </header>
        <div className="aui-connector-categories" aria-label={t('categories', 'Connector categories')}>
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
              {category}
            </button>
          ))}
        </div>
        <div className="aui-connector-list" aria-label={t('list', 'Connector list')}>
          {filteredConnectors.length ? (
            filteredConnectors.map((connector) => {
              const RowIcon = iconForConnector(connector);
              return (
                <button
                  key={connector.id}
                  type="button"
                  data-active={connector.id === selectedConnector?.id}
                  onClick={() => setActiveConnectorId(connector.id)}
                >
                  <span className="aui-connector-mark">
                    <RowIcon size={18} />
                  </span>
                  <span>
                    <strong>{connector.name}</strong>
                    <small>{localizedConnectorStatusLabel(connector.status, text)}</small>
                  </span>
                </button>
              );
            })
          ) : (
            <p className="aui-connector-empty">{t('noSearchResults', 'No connectors match your search.')}</p>
          )}
        </div>
      </section>

      <section className="aui-connector-detail-panel" aria-label={selectedConnector?.name ?? t('details', 'Connector details')}>
        {selectedConnector ? (
          <>
            <header>
              <div className="aui-connector-title">
                <span className="aui-connector-large-mark">
                  <Icon size={22} />
                </span>
                <h2>{selectedConnector.name}</h2>
              </div>
              <button
                type="button"
                disabled={selectedConnectorIsRemoteServer}
                title={selectedConnectorIsRemoteServer ? t('remoteManaged', 'Custom connector connection state is managed by the remote MCP server flow.') : undefined}
                onClick={() => runAsyncAction(() => onConnectorStatusChange(selectedConnector.id, nextConnectorStatus(selectedConnector.status)))}
              >
                {selectedConnectorIsRemoteServer ? t('review', 'Review') : connectorActionLabel(selectedConnector.status, text)}
              </button>
            </header>
            <div className="aui-connector-detail-body">
              <p>{selectedConnector.description}</p>
              <ul>
                {selectedConnector.detailBullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <div className="aui-connector-meta-grid">
                <span>{t('status', 'Status')}</span>
                <strong>{localizedConnectorStatusLabel(selectedConnector.status, text)}</strong>
                <span>{t('authMode', 'Auth mode')}</span>
                <strong>{authModeLabel(selectedConnector.authMode, text)}</strong>
                <span>{t('scopes', 'Scopes')}</span>
                <strong>{selectedConnector.scopes.join(', ')}</strong>
                {selectedConnector.remoteServerUrl ? (
                  <>
                    <span>{t('remoteServer', 'Remote MCP server')}</span>
                    <strong>{selectedConnector.remoteServerUrl}</strong>
                  </>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <div className="aui-connector-empty-detail">
            <Link2 size={20} />
            <p>{t('noneSelected', 'No connector selected.')}</p>
          </div>
        )}
      </section>
      {customConnectorDialogOpen ? (
        <ProjectCustomConnectorDialog onClose={() => setCustomConnectorDialogOpen(false)} onSubmit={onCustomConnectorSubmit} />
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          cardsBySection={projectDirectoryCardsBySection}
          connectors={connectors}
          initialSection={directoryInitialSection}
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

function iconForConnector(connector: WorkspaceConnector): IconComponent {
  if (connector.provider.toLowerCase() === 'github') return Github;
  return Link2;
}

function localizedConnectorStatusLabel(status: WorkspaceConnector['status'], text: ReturnType<typeof useAssistantUiText>) {
  if (status === 'connected') return text.translate('workspace.connectors.status.connected', 'Connected');
  if (status === 'attention') return text.translate('workspace.connectors.status.attention', 'Needs attention');
  return text.translate('workspace.connectors.status.available', 'Not connected');
}

function connectorActionLabel(status: WorkspaceConnector['status'], text: ReturnType<typeof useAssistantUiText>) {
  if (status === 'connected') return text.translate('workspace.connectors.disconnect', 'Disconnect');
  if (status === 'attention') return text.translate('workspace.connectors.review', 'Review');
  return text.translate('workspace.connectors.connect', 'Connect');
}

function nextConnectorStatus(status: WorkspaceConnector['status']): WorkspaceConnector['status'] {
  return status === 'connected' ? 'available' : 'connected';
}

function authModeLabel(authMode: WorkspaceConnector['authMode'], text: ReturnType<typeof useAssistantUiText>) {
  if (authMode === 'oauth') return text.translate('workspace.connectors.auth.oauth', 'OAuth');
  if (authMode === 'apiKey') return text.translate('workspace.connectors.auth.apiKey', 'API key');
  return text.translate('workspace.connectors.auth.oauth', 'OAuth');
}
