import { FlaskConical, MoreHorizontal } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import {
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
import { useAssistantUiText } from '../localizationContext';

export { IncognitoGlyph, SidebarGlyphIcon, sidebarActionIcons, useAnthropicIconFontReady } from './sidebarIcons';
export { useMobileSidebarMode, useResolvedTheme } from './sidebarResponsive';

const primaryNav: Array<{ route: WorkspaceRoute; icon: SidebarIconSpec; shortcut?: string }> = workspacePrimaryRoutes.map((route) => ({
  route,
  icon: sidebarIcons[route],
  shortcut: route === 'new' ? 'Ctrl+\u21E7+O' : undefined,
}));

const productNav: Array<{ route: WorkspaceRoute; icon: SidebarIconSpec; trailing?: ReactNode }> = workspaceProductRoutes.map((route) => ({
  route,
  icon: sidebarIcons[route],
  trailing: route === 'design' ? <FlaskConical size={15} /> : undefined,
}));

export type SidebarRecentGroupMode = 'none' | 'date' | 'project';
export type SidebarRecentSection = {
  id: string;
  label: string;
  items: WorkspaceListItem[];
};
type SidebarDateBucket = 'today' | 'yesterday' | 'previous-7-days' | 'earlier';

const sidebarGroupOptions: SidebarRecentGroupMode[] = ['none', 'date', 'project'];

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
  const text = useAssistantUiText();
  const [openRecentMenuId, setOpenRecentMenuId] = useState<string | null>(null);
  const [recentGroupMenuOpen, setRecentGroupMenuOpen] = useState(false);
  const [recentGroupMode, setRecentGroupMode] = useState<SidebarRecentGroupMode>('none');
  const [recentsExpanded, setRecentsExpanded] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const recentSections = groupSidebarConversations(conversations.slice(0, 16), recentGroupMode, text);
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
      aria-label={text.workspace.sidebarLabel}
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
              aria-label={text.workspace.search}
              aria-controls="aui-sidebar-search-dialog"
              aria-expanded={searchDialogOpen}
              data-sidebar-action="search"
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
            aria-label={sidebarOpen ? text.workspace.closeSidebar : text.workspace.openSidebar}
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
            label={workspaceRouteLabel(item.route, text)}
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
            label={text.workspace.products}
            sidebarOpen={sidebarOpen}
            onToggle={() => undefined}
          />
          {enabledProductNav.map((item) => (
            <SidebarNavProduct
              key={item.route}
              active={route === item.route}
              icon={item.icon}
              iconFontReady={anthropicIconFontReady}
              label={workspaceRouteLabel(item.route, text)}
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
              label={text.workspace.recents}
              sidebarOpen={sidebarOpen}
              onToggle={() => setRecentsExpanded((expanded) => !expanded)}
            />
            {sidebarOpen && recentsExpanded ? (
              <>
                <button
                  type="button"
                  aria-label={text.workspace.groupBy}
                  aria-expanded={recentGroupMenuOpen}
                  data-sidebar-action="group-by"
                  onClick={() => {
                    setOpenRecentMenuId(null);
                    setRecentGroupMenuOpen((open) => !open);
                  }}
                >
                  <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.groupBy} />
                </button>
                {recentGroupMenuOpen ? (
                  <KeyboardMenu className="aui-side-recent-group-menu" onEscape={() => setRecentGroupMenuOpen(false)}>
                    <p>{text.workspace.groupBy}</p>
                    {sidebarGroupOptions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="menuitem"
                        data-recent-group-option={option}
                        aria-current={recentGroupMode === option ? 'true' : undefined}
                        onClick={() => {
                          setRecentGroupMode(option);
                          setRecentGroupMenuOpen(false);
                        }}
                      >
                        {sidebarGroupLabel(option, text)}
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
                <div className="aui-side-recent-group" key={section.id}>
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
                          aria-label={text.workspace.moreOptionsFor(conversation.title)}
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
                                text,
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
                <span>{text.workspace.allChats}</span>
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
          <div className="aui-side-projects" aria-label={text.workspace.projectsShortcuts}>
            <a
              className="aui-side-project-link is-all-projects"
              data-route="projects"
              href="/projects"
              aria-label={text.workspace.allProjects}
              onClick={(event) => handleRouteClick(event, 'projects', onRouteChange)}
            >
              <span>{text.workspace.allProjects}</span>
            </a>
            {sidebarProjects.slice(0, 5).map((project) => (
              <a
                className="aui-side-project-link"
                data-project-id={project.id}
                data-active={project.id === activeProjectId || undefined}
                href={`/project/${project.id}`}
                aria-label={text.workspace.openProject(project.title)}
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

function workspaceRouteLabel(route: WorkspaceRoute, text: ReturnType<typeof useAssistantUiText>) {
  if (route === 'new') return text.workspace.routeNewChat;
  if (route === 'chats') return text.workspace.routeChats;
  if (route === 'projects') return text.workspace.routeProjects;
  if (route === 'artifacts') return text.workspace.routeArtifacts;
  if (route === 'customize') return text.workspace.routeCustomize;
  if (route === 'code') return text.workspace.routeCode;
  return text.workspace.routeDesign;
}

function sidebarGroupLabel(mode: SidebarRecentGroupMode, text: ReturnType<typeof useAssistantUiText>) {
  if (mode === 'date') return text.workspace.groupDate;
  if (mode === 'project') return text.workspace.groupProject;
  return text.workspace.groupNone;
}

export function groupSidebarConversations(items: WorkspaceListItem[], mode: SidebarRecentGroupMode, text: ReturnType<typeof useAssistantUiText>): SidebarRecentSection[] {
  if (mode === 'none') return [{ id: 'none', label: '', items }];

  const sections = new Map<string, SidebarRecentSection>();
  items.forEach((item) => {
    const section = mode === 'project' ? sidebarProjectGroup(item, text) : sidebarDateGroup(item.updatedAt, text);
    const existing = sections.get(section.id);
    if (existing) {
      existing.items.push(item);
      return;
    }
    sections.set(section.id, { ...section, items: [item] });
  });

  return Array.from(sections.values());
}

function sidebarProjectGroup(item: WorkspaceListItem, text: ReturnType<typeof useAssistantUiText>): Omit<SidebarRecentSection, 'items'> {
  const projectName = item.projectName?.trim();
  if (!projectName) return { id: 'project:none', label: text.workspace.groupNoProject };
  return { id: item.projectId ? `project:${item.projectId}` : `project-name:${projectName}`, label: projectName };
}

function sidebarDateGroup(updatedAt: string | undefined, text: ReturnType<typeof useAssistantUiText>): Omit<SidebarRecentSection, 'items'> {
  const bucket = sidebarDateBucket(updatedAt);
  return { id: `date:${bucket}`, label: sidebarDateGroupLabel(bucket, text) };
}

function sidebarDateBucket(updatedAt: string | undefined): SidebarDateBucket {
  if (!updatedAt) return 'earlier';

  const value = new Date(updatedAt);
  if (Number.isNaN(value.getTime())) return 'earlier';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const itemDay = new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDelta = Math.round((today - itemDay) / 86_400_000);

  if (dayDelta <= 0) return 'today';
  if (dayDelta === 1) return 'yesterday';
  if (dayDelta <= 7) return 'previous-7-days';
  return 'earlier';
}

function sidebarDateGroupLabel(bucket: SidebarDateBucket, text: ReturnType<typeof useAssistantUiText>) {
  if (bucket === 'today') return text.workspace.groupToday;
  if (bucket === 'yesterday') return text.workspace.groupYesterday;
  if (bucket === 'previous-7-days') return text.workspace.groupPrevious7Days;
  return text.workspace.groupEarlier;
}
