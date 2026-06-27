import { FlaskConical, MoreHorizontal } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import {
  workspaceLabelForRoute,
  workspacePrimaryRoutes,
  workspaceProductRoutes,
  workspaceRouteEnabledByCapabilities,
  type WorkspaceRoute,
} from '../../workspaceRoutes';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { handleRouteClick } from './navigation';
import { renderSidebarRecentMenuItem, sidebarRecentMenuItems } from './conversationMenu';
import { SidebarBrandLogo } from './SidebarBrandLogo';
import { SidebarNavButton, SidebarNavProduct, SidebarSectionToggle } from './SidebarNavigation';
import { SidebarAccountMenu } from './sidebarAccountMenu';
import { SidebarGlyphIcon, sidebarActionIcons, sidebarIcons, useAnthropicIconFontReady, type SidebarIconSpec } from './sidebarIcons';
import { SidebarSearchDialog } from './sidebarSearchDialog';

export { IncognitoGlyph, SidebarGlyphIcon, sidebarActionIcons, useAnthropicIconFontReady } from './sidebarIcons';
export { useMobileSidebarMode, useResolvedTheme } from './sidebarResponsive';

const primaryNav: Array<{ route: WorkspaceRoute; label: string; icon: SidebarIconSpec; shortcut?: string }> = workspacePrimaryRoutes.map((route) => ({
  route,
  label: workspaceLabelForRoute(route),
  icon: sidebarIcons[route],
  shortcut: route === 'new' ? 'Ctrl+\u21E7+O' : undefined,
}));

const productNav: Array<{ route: WorkspaceRoute; label: string; icon: SidebarIconSpec; trailing?: ReactNode }> = workspaceProductRoutes.map((route) => ({
  route,
  label: workspaceLabelForRoute(route),
  icon: sidebarIcons[route],
  trailing: route === 'design' ? <FlaskConical size={15} /> : undefined,
}));

type SidebarRecentGroupMode = 'none' | 'date' | 'project';

const sidebarGroupOptions: Array<{ id: SidebarRecentGroupMode; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'date', label: 'Date' },
  { id: 'project', label: 'Project' },
];

export function WorkspaceSidebar({
  activeConversationId,
  activeProjectId,
  capabilities,
  conversations,
  projects,
  route,
  settings,
  sidebarProjects,
  sidebarOpen,
  searchDialogOpen,
  onConversationSelect,
  onConversationRename,
  onConversationArchive,
  onConversationDelete,
  onConversationShare,
  onProjectSelect,
  onRouteChange,
  onSearchDialogOpenChange,
  onSettingsAction,
  onSettingsModalChange,
  onSidebarOpenChange,
  isMobileSidebarMode,
}: Pick<
  AssistantWorkspaceViewModel,
  | 'activeConversationId'
  | 'activeProjectId'
  | 'capabilities'
  | 'conversations'
  | 'projects'
  | 'route'
  | 'settings'
  | 'sidebarProjects'
  | 'sidebarOpen'
  | 'onConversationSelect'
  | 'onConversationRename'
  | 'onConversationArchive'
  | 'onConversationDelete'
  | 'onConversationShare'
  | 'onProjectSelect'
  | 'onRouteChange'
  | 'onSettingsAction'
  | 'onSettingsModalChange'
  | 'onSidebarOpenChange'
> & {
  isMobileSidebarMode: boolean;
  searchDialogOpen: boolean;
  onSearchDialogOpenChange: (open: boolean) => void;
}) {
  const [openRecentMenuId, setOpenRecentMenuId] = useState<string | null>(null);
  const [recentGroupMenuOpen, setRecentGroupMenuOpen] = useState(false);
  const [recentGroupMode, setRecentGroupMode] = useState<SidebarRecentGroupMode>('none');
  const [recentsExpanded, setRecentsExpanded] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const recentSections = groupSidebarConversations(conversations.slice(0, 16), recentGroupMode);
  const enabledPrimaryNav = primaryNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities));
  const enabledProductNav = productNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities));
  const anthropicIconFontReady = useAnthropicIconFontReady();
  const mobileSidebarHidden = isMobileSidebarMode && !sidebarOpen;

  useEffect(() => {
    if (sidebarOpen) return;

    setAccountMenuOpen(false);
  }, [sidebarOpen]);

  useEffect(() => {
    if (sidebarOpen) return;

    setOpenRecentMenuId(null);
    setRecentGroupMenuOpen(false);
    if (searchDialogOpen) onSearchDialogOpenChange(false);
  }, [onSearchDialogOpenChange, searchDialogOpen, sidebarOpen]);

  return (
    <nav
      className="aui-side-nav"
      aria-label="Sidebar"
      aria-hidden={mobileSidebarHidden ? 'true' : undefined}
      data-mobile-hidden={mobileSidebarHidden ? 'true' : undefined}
      inert={mobileSidebarHidden}
    >
      <div className="aui-side-top">
        <a className="aui-side-brand" href="/new" onClick={(event) => handleRouteClick(event, 'new', onRouteChange)}>
          <SidebarBrandLogo />
        </a>
        <div className="aui-side-actions">
          {sidebarOpen ? (
            <button
              className="aui-side-icon"
              type="button"
              aria-label="Search"
              aria-controls="aui-sidebar-search-dialog"
              aria-expanded={searchDialogOpen}
              onClick={() => {
                setOpenRecentMenuId(null);
                setRecentGroupMenuOpen(false);
                setAccountMenuOpen(false);
                onSearchDialogOpenChange(true);
              }}
            >
              <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.search} />
            </button>
          ) : null}
          <button
            className="aui-side-icon"
            type="button"
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            onClick={() => onSidebarOpenChange(!sidebarOpen)}
          >
            <SidebarGlyphIcon
              fontReady={anthropicIconFontReady}
              spec={sidebarOpen ? sidebarActionIcons.sidebarToggle : sidebarActionIcons.sidebarOpenToggle}
            />
          </button>
        </div>
      </div>

      <div className="aui-side-list">
        {enabledPrimaryNav.map((item) => (
          <SidebarNavButton
            key={item.route}
            active={item.route !== 'new' && route === item.route}
            icon={item.icon}
            iconFontReady={anthropicIconFontReady}
            label={item.label}
            route={item.route}
            shortcut={item.shortcut}
            sidebarOpen={sidebarOpen}
            onRouteChange={onRouteChange}
          />
        ))}
      </div>

      {!sidebarOpen && enabledProductNav.length ? (
        <div className="aui-side-section">
          <SidebarSectionToggle
            expanded={true}
            label="Products"
            sidebarOpen={sidebarOpen}
            onToggle={() => undefined}
          />
          {enabledProductNav.map((item) => (
            <SidebarNavProduct
              key={item.route}
              active={route === item.route}
              icon={item.icon}
              iconFontReady={anthropicIconFontReady}
              label={item.label}
              route={item.route}
              sidebarOpen={sidebarOpen}
              trailing={item.trailing}
              onRouteChange={onRouteChange}
            />
          ))}
        </div>
      ) : null}

      {sidebarOpen && conversations.length ? (
        <div className="aui-side-recent">
          <div className="aui-side-recent-header">
            <SidebarSectionToggle
              expanded={recentsExpanded}
              label="Recents"
              sidebarOpen={sidebarOpen}
              onToggle={() => setRecentsExpanded((expanded) => !expanded)}
            />
            {sidebarOpen && recentsExpanded ? (
              <>
                <button
                  type="button"
                  aria-label="Group by"
                  aria-expanded={recentGroupMenuOpen}
                  onClick={() => {
                    setOpenRecentMenuId(null);
                    setRecentGroupMenuOpen((open) => !open);
                  }}
                >
                  <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.groupBy} />
                </button>
                {recentGroupMenuOpen ? (
                  <KeyboardMenu className="aui-side-recent-group-menu" onEscape={() => setRecentGroupMenuOpen(false)}>
                    <p>Group by</p>
                    {sidebarGroupOptions.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitem"
                        data-recent-group-option={option.id}
                        aria-current={recentGroupMode === option.id ? 'true' : undefined}
                        onClick={() => {
                          setRecentGroupMode(option.id);
                          setRecentGroupMenuOpen(false);
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </KeyboardMenu>
                ) : null}
              </>
            ) : null}
          </div>
          {recentsExpanded ? (
            <>
              {recentSections.map((section) => (
                <div className="aui-side-recent-group" key={section.label}>
                  {sidebarOpen && section.label ? <p className="aui-side-recent-group-label">{section.label}</p> : null}
                  {section.items.map((conversation) => {
                    const menuOpen = openRecentMenuId === conversation.id;
                    return (
                      <div className="aui-side-recent-row" key={conversation.id} data-active={conversation.id === activeConversationId || undefined}>
                        <button
                          className="aui-side-recent-link"
                          type="button"
                          onClick={() => {
                            setRecentGroupMenuOpen(false);
                            setOpenRecentMenuId(null);
                            onConversationSelect(conversation.id);
                          }}
                        >
                          <span>{conversation.title}</span>
                        </button>
                        <button
                          className="aui-side-recent-more"
                          type="button"
                          aria-label={`More options for ${conversation.title}`}
                          aria-expanded={menuOpen}
                          onClick={(event) => {
                            event.stopPropagation();
                            setRecentGroupMenuOpen(false);
                            setOpenRecentMenuId(menuOpen ? null : conversation.id);
                          }}
                        >
                          <MoreHorizontal size={15} />
                        </button>
                        {menuOpen ? (
                          <KeyboardMenu className="aui-side-recent-menu" onEscape={() => setOpenRecentMenuId(null)}>
                            {sidebarRecentMenuItems.map((item) =>
                              renderSidebarRecentMenuItem({
                                item,
                                conversation,
                                onClose: () => setOpenRecentMenuId(null),
                                onConversationArchive,
                                onConversationDelete,
                                onConversationRename,
                                onConversationShare,
                              }),
                            )}
                          </KeyboardMenu>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
              <button type="button" onClick={() => onRouteChange('chats')}>
                <span>All chats</span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="aui-side-bottom">
        <SidebarAccountMenu
          open={accountMenuOpen}
          settings={settings}
          sidebarOpen={sidebarOpen}
          onOpenChange={setAccountMenuOpen}
          onRouteChange={onRouteChange}
          onSettingsAction={onSettingsAction}
          onSettingsModalChange={onSettingsModalChange}
        />
        {sidebarOpen ? (
          <div className="aui-side-projects" aria-label="Projects shortcuts">
            <a
              className="aui-side-project-link is-all-projects"
              data-route="projects"
              href="/projects"
              aria-label="All projects"
              onClick={(event) => handleRouteClick(event, 'projects', onRouteChange)}
            >
              <span>All projects</span>
            </a>
            {sidebarProjects.slice(0, 5).map((project) => (
              <a
                className="aui-side-project-link"
                data-project-id={project.id}
                data-active={project.id === activeProjectId || undefined}
                href={`/project/${project.id}`}
                aria-label={`Open project ${project.title}`}
                key={project.id}
                onClick={(event) => handleRouteClick(event, 'projects', onRouteChange, `/project/${project.id}`)}
              >
                <span>{project.title}</span>
              </a>
            ))}
          </div>
        ) : null}
      </div>
      {searchDialogOpen ? (
        <SidebarSearchDialog
          conversations={conversations}
          projects={projects}
          onClose={() => onSearchDialogOpenChange(false)}
          onConversationSelect={onConversationSelect}
          onProjectSelect={onProjectSelect}
        />
      ) : null}
    </nav>
  );
}

function groupSidebarConversations(items: WorkspaceListItem[], mode: SidebarRecentGroupMode) {
  if (mode === 'none') return [{ label: '', items }];

  const sections = new Map<string, WorkspaceListItem[]>();
  items.forEach((item) => {
    const label = mode === 'project' ? (item.projectName?.trim() || 'No project') : sidebarDateGroupLabel(item.updatedAt);
    sections.set(label, [...(sections.get(label) ?? []), item]);
  });

  return Array.from(sections.entries()).map(([label, groupedItems]) => ({ label, items: groupedItems }));
}

function sidebarDateGroupLabel(updatedAt?: string) {
  if (!updatedAt) return 'Earlier';

  const value = new Date(updatedAt);
  if (Number.isNaN(value.getTime())) return 'Earlier';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const itemDay = new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDelta = Math.round((today - itemDay) / 86_400_000);

  if (dayDelta <= 0) return 'Today';
  if (dayDelta === 1) return 'Yesterday';
  if (dayDelta <= 7) return 'Previous 7 days';
  return 'Earlier';
}
