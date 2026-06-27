import type { AssistantCustomizeView, AssistantSettingsSection } from './types/shared';

export type WorkspaceRoute = 'new' | 'chats' | 'projects' | 'artifacts' | 'customize' | 'code' | 'design';

export type WorkspaceRouteCapabilityKey = 'artifacts' | 'code' | 'design';
export type WorkspaceRouteCapabilities = Record<WorkspaceRouteCapabilityKey, boolean>;
export type WorkspaceSidebarSection = 'primary' | 'product';
export type WorkspaceCustomizeView = AssistantCustomizeView;
export type WorkspaceSettingsRouteSection = AssistantSettingsSection;

export type WorkspaceRouteMeta = {
  href: string;
  label: string;
  pathMatchers: readonly string[];
  requiredCapability?: WorkspaceRouteCapabilityKey;
  sidebarSection: WorkspaceSidebarSection;
  sidebarIconGlyph: string;
};

export const workspaceRouteMeta: Record<WorkspaceRoute, WorkspaceRouteMeta> = {
  new: {
    href: '/new',
    label: 'New chat',
    pathMatchers: ['/new', '/settings'],
    sidebarIconGlyph: '\uE001',
    sidebarSection: 'primary',
  },
  chats: {
    href: '/recents',
    label: 'Chats',
    pathMatchers: ['/recents', '/chats', '/chat/'],
    sidebarIconGlyph: '\uE039',
    sidebarSection: 'primary',
  },
  projects: {
    href: '/projects',
    label: 'Projects',
    pathMatchers: ['/projects', '/project/'],
    sidebarIconGlyph: '\uE0C9',
    sidebarSection: 'primary',
  },
  artifacts: {
    href: '/artifacts',
    label: 'Artifacts',
    pathMatchers: ['/artifacts'],
    requiredCapability: 'artifacts',
    sidebarIconGlyph: '\uE017',
    sidebarSection: 'primary',
  },
  customize: {
    href: '/customize',
    label: 'Customize',
    pathMatchers: ['/customize'],
    sidebarIconGlyph: '\uE100',
    sidebarSection: 'primary',
  },
  code: {
    href: '/code',
    label: 'Code',
    pathMatchers: ['/code'],
    requiredCapability: 'code',
    sidebarIconGlyph: '\uE048',
    sidebarSection: 'product',
  },
  design: {
    href: '/design',
    label: 'Design',
    pathMatchers: ['/design'],
    requiredCapability: 'design',
    sidebarIconGlyph: '\uE0B8',
    sidebarSection: 'product',
  },
};

export const workspacePrimaryRoutes = workspaceRoutesForSidebarSection('primary');
export const workspaceProductRoutes = workspaceRoutesForSidebarSection('product');

export const workspaceMobileSidebarMaxWidth = 760;
export const workspaceDesktopSidebarMinWidth = workspaceMobileSidebarMaxWidth + 1;
export const workspaceProjectDetailExpandedMinWidth = 1500;
export const workspaceMobileSidebarMediaQuery = `(max-width: ${workspaceMobileSidebarMaxWidth}px)`;

export const workspaceCustomizeViewMeta: Record<WorkspaceCustomizeView, { href: string; label: string }> = {
  overview: { href: '/customize', label: 'Plugins' },
  skills: { href: '/customize/skills', label: 'Skills' },
  connectors: { href: '/customize/connectors', label: 'Connectors' },
};
export const workspaceCustomizeViews = Object.keys(workspaceCustomizeViewMeta) as WorkspaceCustomizeView[];

export const workspaceSettingsSectionHashes = {
  general: 'general',
  account: 'account',
  privacy: 'data-privacy-controls',
  billing: 'billing',
  usage: 'usage',
  capabilities: 'capabilities',
  skills: 'customize-skills',
  connectors: 'customize-connectors',
  plugins: 'customize-plugins',
  developer: 'claude-code',
  experience: 'browser-extension',
} as const satisfies Record<WorkspaceSettingsRouteSection, string>;

export const workspaceSettingsSectionRoutes = {
  general: workspaceSettingsRoute(workspaceSettingsSectionHashes.general),
  account: workspaceSettingsRoute(workspaceSettingsSectionHashes.account),
  privacy: workspaceSettingsRoute(workspaceSettingsSectionHashes.privacy),
  billing: workspaceSettingsRoute(workspaceSettingsSectionHashes.billing),
  usage: workspaceSettingsRoute(workspaceSettingsSectionHashes.usage),
  capabilities: workspaceSettingsRoute(workspaceSettingsSectionHashes.capabilities),
  skills: workspaceSettingsRoute(workspaceSettingsSectionHashes.skills),
  connectors: workspaceSettingsRoute(workspaceSettingsSectionHashes.connectors),
  plugins: workspaceSettingsRoute(workspaceSettingsSectionHashes.plugins),
  developer: workspaceSettingsRoute(workspaceSettingsSectionHashes.developer),
  experience: workspaceSettingsRoute(workspaceSettingsSectionHashes.experience),
} as const satisfies Record<WorkspaceSettingsRouteSection, `/new#settings/${string}`>;

const workspaceSettingsSectionByHash = Object.fromEntries(
  Object.entries(workspaceSettingsSectionHashes).map(([section, hash]) => [hash, section]),
) as Record<string, WorkspaceSettingsRouteSection>;

export type WorkspaceSidebarPolicyContext = {
  activeProjectId?: string;
  customizeView?: WorkspaceCustomizeView;
};

export type WorkspaceSidebarPreference = 'open' | 'closed';

export type WorkspaceSidebarResolutionInput = WorkspaceSidebarPolicyContext & {
  route: WorkspaceRoute;
  viewportWidth: number;
  preference?: WorkspaceSidebarPreference;
};

export const workspaceSidebarPreferenceStorageKey = 'maya:claude-sidebar-preference';

export function workspaceHrefForRoute(route: WorkspaceRoute) {
  return workspaceRouteMeta[route].href;
}

export function workspaceLabelForRoute(route: WorkspaceRoute) {
  return workspaceRouteMeta[route].label;
}

export function workspaceRouteFromPath(pathname: string): WorkspaceRoute {
  const normalizedPathname = normalizeWorkspacePathname(pathname);
  const route = (Object.keys(workspaceRouteMeta) as WorkspaceRoute[]).find((candidate) =>
    workspaceRouteMeta[candidate].pathMatchers.some((matcher) => workspacePathMatchesRouteMatcher(normalizedPathname, matcher)),
  );

  return route ?? 'new';
}

export function workspaceHrefForCustomizeView(view: WorkspaceCustomizeView) {
  return workspaceCustomizeViewMeta[view].href;
}

export function workspaceSettingsPathForSection(section: WorkspaceSettingsRouteSection) {
  return workspaceSettingsSectionRoutes[section];
}

export function workspaceLabelForCustomizeView(view: WorkspaceCustomizeView) {
  return workspaceCustomizeViewMeta[view].label;
}

export function workspaceCustomizeViewFromPath(pathname: string): WorkspaceCustomizeView {
  const normalizedPathname = normalizeWorkspacePathname(pathname);
  const view = (Object.keys(workspaceCustomizeViewMeta) as WorkspaceCustomizeView[]).find((candidate) => {
    if (candidate === 'overview') return normalizedPathname === workspaceCustomizeViewMeta.overview.href;
    return workspacePathMatchesRouteMatcher(normalizedPathname, workspaceCustomizeViewMeta[candidate].href);
  });

  return view ?? 'overview';
}

export function workspaceSettingsSectionFromLocation(pathname: string, _search: string, hash: string): WorkspaceSettingsRouteSection {
  return workspaceSettingsSectionKeyFromLocation(pathname, hash) ?? 'general';
}

export function workspaceHasSettingsSectionLocation(pathname: string, _search: string, hash: string) {
  return Boolean(workspaceSettingsSectionKeyFromLocation(pathname, hash));
}

export function workspaceSettingsRouteFromLocation(pathname: string, hash: string) {
  const section = workspaceSettingsSectionKeyFromLocation(pathname, hash);
  return section ? workspaceSettingsSectionRoutes[section] : undefined;
}

export function normalizeWorkspacePathname(pathname: string) {
  const normalized = (pathname || '/new').split(/[?#]/, 1)[0] || '/new';
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function workspaceSettingsSectionKeyFromLocation(pathname: string, hash: string): WorkspaceSettingsRouteSection | undefined {
  const hashSection = hash.match(/^#settings\/([^/?#]+)/)?.[1];
  if (hashSection && workspaceSettingsHashAllowedOnPath(pathname)) {
    return workspaceSettingsSectionKeyFromId(hashSection) ?? 'general';
  }

  if (hash.startsWith('#settings') && workspaceSettingsHashAllowedOnPath(pathname)) return 'general';

  const settingsPathMatch = pathname.match(/^\/settings(?:\/([^/?#]+))?/);
  if (settingsPathMatch && /^\/settings(?:\/|$)/.test(pathname)) {
    return workspaceSettingsSectionKeyFromId(settingsPathMatch[1]) ?? 'general';
  }

  return undefined;
}

function workspaceSettingsSectionKeyFromId(value: string | null | undefined): WorkspaceSettingsRouteSection | undefined {
  if (!value) return undefined;
  if (isWorkspaceSettingsRouteSection(value)) return value;
  return workspaceSettingsSectionByHash[value];
}

function workspaceSettingsRoute<Hash extends string>(hash: Hash): `/new#settings/${Hash}` {
  return `/new#settings/${hash}`;
}

function isWorkspaceSettingsRouteSection(value: string): value is WorkspaceSettingsRouteSection {
  return Object.prototype.hasOwnProperty.call(workspaceSettingsSectionHashes, value);
}

function workspaceSettingsHashAllowedOnPath(pathname: string): boolean {
  return (
    pathname === '' ||
    pathname === '/' ||
    /^\/(?:new|chats|projects|artifacts|customize|code|design)(?:\/|$)/.test(pathname)
  );
}

export function workspacePathMatchesRouteMatcher(pathname: string, matcher: string) {
  const normalizedPathname = normalizeWorkspacePathname(pathname);
  if (matcher.endsWith('/')) return normalizedPathname.startsWith(matcher);
  return normalizedPathname === matcher || normalizedPathname.startsWith(`${matcher}/`);
}

export function workspaceRoutesForSidebarSection(section: WorkspaceSidebarSection) {
  return (Object.keys(workspaceRouteMeta) as WorkspaceRoute[]).filter((route) => workspaceRouteMeta[route].sidebarSection === section);
}

export function workspaceCapabilityForRoute(route: WorkspaceRoute) {
  return workspaceRouteMeta[route].requiredCapability;
}

export function workspaceRouteEnabledByCapabilities(route: WorkspaceRoute, capabilities: WorkspaceRouteCapabilities) {
  const capability = workspaceCapabilityForRoute(route);
  return capability ? capabilities[capability] === true : true;
}

export function workspaceSidebarDefaultOpen(viewportWidth: number) {
  return viewportWidth >= workspaceDesktopSidebarMinWidth;
}

export function workspaceShouldCollapseSidebar(route: WorkspaceRoute, _context: WorkspaceSidebarPolicyContext = {}) {
  if (route === 'customize') return true;
  return false;
}

export function workspaceShouldForceClosedSidebar(route: WorkspaceRoute, viewportWidth: number, context: WorkspaceSidebarPolicyContext = {}) {
  if (workspaceShouldCollapseSidebar(route, context)) return true;
  return route === 'projects' && Boolean(context.activeProjectId) && viewportWidth < workspaceProjectDetailExpandedMinWidth;
}

export function workspaceSidebarPreferenceFromBoolean(open: boolean): WorkspaceSidebarPreference {
  return open ? 'open' : 'closed';
}

export function workspaceSidebarPreferenceToBoolean(preference: WorkspaceSidebarPreference | undefined) {
  if (preference === 'open') return true;
  if (preference === 'closed') return false;
  return undefined;
}

export function workspaceSidebarCanPersistPreference(
  viewportWidth: number,
  route?: WorkspaceRoute,
  context: WorkspaceSidebarPolicyContext = {},
) {
  if (!workspaceSidebarDefaultOpen(viewportWidth)) return false;
  if (route && workspaceShouldForceClosedSidebar(route, viewportWidth, context)) return false;
  return true;
}

export function workspaceResolveSidebarOpen({ route, viewportWidth, preference, ...context }: WorkspaceSidebarResolutionInput) {
  if (!workspaceSidebarDefaultOpen(viewportWidth)) return false;
  if (workspaceShouldForceClosedSidebar(route, viewportWidth, context)) return false;
  return workspaceSidebarPreferenceToBoolean(preference) ?? true;
}
