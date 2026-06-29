import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const officialChromeEvidenceDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-chat-sidebar-chrome-2026-06-23',
);
const officialProjectsChromeEvidenceDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-chrome-authenticated-2026-06-23',
);
const officialProjectsDetailChromeEvidenceDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-chrome-2026-06-23',
);
const officialSettingsGlobalCustomizeChromeEvidenceDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-settings-global-customize-chrome-2026-06-24',
);
const coverageMatrixPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'COVERAGE_MATRIX.md');
const stylesPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'styles.css');
const tokenSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'tokens', 'theme.ts');
const workspaceRoutesPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspaceRoutes.ts');
const workspacePagePath = path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx');
const assistantWorkspacePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const workspaceSidebarPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'WorkspaceSidebar.tsx');
const sidebarNavigationPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'SidebarNavigation.tsx');
const sidebarIconsPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'sidebarIcons.tsx');
const sidebarSearchDialogPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'sidebarSearchDialog.tsx');
const sidebarAccountMenuPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'sidebarAccountMenu.tsx');
const conversationMenuPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'conversationMenu.tsx');
const sidebarResponsivePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'sidebarResponsive.ts');
const workspaceShellStatePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'workspaceShellState.ts');
const protocolPath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'official.ts');
const protocolRootRuntimePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'rootRuntime.ts');
const projectsBrowserSummaryPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'projects-list-detail',
  'browser-smoke-summary.json',
);

const checks = [];
const expectedPrimaryRoutes = ['new', 'chats', 'projects', 'artifacts', 'customize'];
const expectedProductRoutes = ['code', 'design'];
const expectedOfficialNavLabels = ['New chat', 'Chats', 'Projects', 'Artifacts', 'Customize'];
const expectedOfficialGlyphs = {
  new: '\\uE001',
  chats: '\\uE039',
  projects: '\\uE0C9',
  artifacts: '\\uE017',
  customize: '\\uE100',
  code: '\\uE048',
  design: '\\uE0B8',
};
const expectedOfficialIconCodepoints = {
  new: ['U+E001'],
  chats: ['U+E039'],
  projects: ['U+E0C9'],
  artifacts: ['U+E017'],
  customize: ['U+E100'],
  code: ['U+E048'],
  design: ['U+E0B8'],
  search: ['U+E0D3'],
  sidebarToggle: ['U+E0DD'],
  sidebarOpenToggle: ['U+E0DD', 'U+E0DF'],
  groupBy: ['U+E070'],
};
const expectedOfficialSidebarButtons = {
  expanded: [
    { ariaLabel: 'Search', x: 223.333, y: 8, width: 24, height: 24, codepoints: ['U+E0D3'], color: 'rgb(82, 81, 78)' },
    { ariaLabel: 'Close sidebar', x: 251.333, y: 8, width: 24, height: 24, codepoints: ['U+E0DD'], color: 'rgb(82, 81, 78)' },
    { ariaLabel: 'Group by', x: 241.333, y: 280.667, width: 24, height: 24, codepoints: ['U+E070'], color: 'rgb(123, 121, 116)' },
  ],
  closed: [
    { ariaLabel: 'Open sidebar', x: 14.125, y: 8, width: 24, height: 24, codepoints: ['U+E0DD', 'U+E0DF'], color: 'rgb(82, 81, 78)' },
  ],
};
const expectedOfficialSidebarLinks = {
  expanded: [
    { path: '/new', ariaLabel: 'Home', x: 16, y: 14, width: 68.333, height: 20, codepoints: [], color: 'rgb(11, 11, 11)', fontSize: '14px', padding: '0px' },
    { path: '/new', ariaLabel: 'New chat', x: 8, y: 56, width: 271.333, height: 32, codepoints: ['U+E001', 'U+004E'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/recents', ariaLabel: 'Chats', x: 8, y: 89.667, width: 261.333, height: 32, codepoints: ['U+E039', 'U+0043'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/projects', ariaLabel: 'Projects', x: 8, y: 122.667, width: 261.333, height: 32, codepoints: ['U+E0C9', 'U+0050'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/artifacts', ariaLabel: 'Artifacts', x: 8, y: 155.667, width: 261.333, height: 32, codepoints: ['U+E017', 'U+0041'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/customize', ariaLabel: 'Customize', x: 8, y: 188.667, width: 261.333, height: 32, codepoints: ['U+E100', 'U+0043'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
  ],
  closed: [
    { path: '/new', ariaLabel: 'Home', x: 16, y: 14, width: 68.333, height: 20, codepoints: [], color: 'rgb(11, 11, 11)', fontSize: '14px', padding: '0px' },
    { path: '/new', ariaLabel: 'New chat', x: 8, y: 56, width: 32.125, height: 32, codepoints: ['U+E001', 'U+004E'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/recents', ariaLabel: 'Chats', x: 8, y: 89.667, width: 32, height: 32, codepoints: ['U+E039', 'U+0043'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/projects', ariaLabel: 'Projects', x: 8, y: 122.667, width: 32, height: 32, codepoints: ['U+E0C9', 'U+0050'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/artifacts', ariaLabel: 'Artifacts', x: 8, y: 155.667, width: 32, height: 32, codepoints: ['U+E017', 'U+0041'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/customize', ariaLabel: 'Customize', x: 8, y: 188.667, width: 32, height: 32, codepoints: ['U+E100', 'U+0043'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/code', ariaLabel: 'Code', x: 8, y: 264.667, width: 32, height: 32, codepoints: ['U+E048', 'U+0043'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
    { path: '/design', ariaLabel: 'Design', x: 8, y: 297.667, width: 32, height: 32, codepoints: ['U+E0B8', 'U+0044'], color: 'rgb(55, 55, 52)', fontSize: '12px', padding: '6px 16px' },
  ],
};
const expectedOfficialSidebarDomPrimaryLinks = [
  { path: '/new', ariaLabel: 'Home', iconCodepoint: null },
  { path: '/new', ariaLabel: 'New chat', iconCodepoint: 'U+E001' },
  { path: '/recents', ariaLabel: 'Chats', iconCodepoint: 'U+E039' },
  { path: '/projects', ariaLabel: 'Projects', iconCodepoint: 'U+E0C9' },
  { path: '/artifacts', ariaLabel: 'Artifacts', iconCodepoint: 'U+E017' },
  { path: '/customize', ariaLabel: 'Customize', iconCodepoint: 'U+E100' },
];
const expectedOfficialSidebarDomProductLinks = [
  { path: '/code', ariaLabel: 'Code', iconCodepoint: 'U+E048' },
  { path: '/design', ariaLabel: 'Design', iconCodepoint: 'U+E0B8' },
];
const expectedOfficialProjectsSidebarControls = [
  {
    aria: 'Home',
    tag: 'a',
    href: '/new',
    text: '',
    x: 16,
    y: 14,
    width: 68.33,
    height: 20,
    color: 'rgb(11, 11, 11)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)',
    fontSize: '14px',
    fontWeight: '400',
    lineHeight: '21px',
    borderRadius: '0px',
  },
  {
    aria: 'Search',
    tag: 'button',
    href: null,
    text: 'search-glyph',
    x: 223.33,
    y: 8,
    width: 24,
    height: 24,
    color: 'rgb(82, 81, 78)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)',
    fontSize: '13px',
    fontWeight: '550',
    lineHeight: '20px',
    borderRadius: '6px',
  },
  {
    aria: 'Close sidebar',
    tag: 'button',
    href: null,
    text: 'close-sidebar-glyph',
    x: 251.33,
    y: 8,
    width: 24,
    height: 24,
    color: 'rgb(82, 81, 78)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)',
    fontSize: '13px',
    fontWeight: '550',
    lineHeight: '20px',
    borderRadius: '6px',
  },
];
const expectedOfficialProjectsSidebarRows = [
  {
    aria: 'New chat',
    href: '/new',
    text: 'New chat',
    x: 8,
    y: 56,
    width: 271.33,
    height: 32,
    color: 'rgb(55, 55, 52)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  },
  {
    aria: 'Chats',
    href: '/recents',
    text: 'Chats',
    x: 8,
    y: 89.67,
    width: 261.33,
    height: 32,
    color: 'rgb(55, 55, 52)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  },
  {
    aria: 'Projects',
    href: '/projects',
    text: 'Projects',
    x: 8,
    y: 122.67,
    width: 261.33,
    height: 32,
    color: 'rgb(18, 18, 18)',
    backgroundColor: 'rgb(239, 238, 235)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  },
  {
    aria: 'Artifacts',
    href: '/artifacts',
    text: 'Artifacts',
    x: 8,
    y: 155.67,
    width: 261.33,
    height: 32,
    color: 'rgb(55, 55, 52)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  },
  {
    aria: 'Customize',
    href: '/customize',
    text: 'Customize',
    x: 8,
    y: 188.67,
    width: 261.33,
    height: 32,
    color: 'rgb(55, 55, 52)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  },
];
const expectedOfficialProjectsDetailSidebarRows = expectedOfficialProjectsSidebarRows.map((row) =>
  row.aria === 'Projects'
    ? {
        ...row,
        color: 'rgb(55, 55, 52)',
        backgroundColor: 'rgba(0, 0, 0, 0)',
      }
    : row,
);
const expectedLocalClosedPrimaryRows = expectedPrimaryRoutes.map((route, index) => {
  const label = expectedOfficialNavLabels[index];
  const officialClosed = expectedOfficialSidebarLinks.closed.find((link) => link.ariaLabel === label);
  const expandedStyle = expectedOfficialProjectsSidebarRows[index];
  return {
    aria: label,
    route,
    x: officialClosed?.x,
    y: officialClosed?.y,
    width: officialClosed?.width,
    height: officialClosed?.height,
    color: route === 'projects' ? 'rgb(18, 18, 18)' : expandedStyle.color,
    backgroundColor: route === 'projects' ? 'rgb(239, 238, 235)' : 'rgba(0, 0, 0, 0)',
    borderColor: expandedStyle.borderColor,
    fontSize: expandedStyle.fontSize,
    fontWeight: expandedStyle.fontWeight,
    lineHeight: expandedStyle.lineHeight,
    borderRadius: expandedStyle.borderRadius,
  };
});
const expectedLocalClosedProductRows = expectedProductRoutes.map((route) => {
  const label = route === 'code' ? 'Code' : 'Design';
  const officialClosed = expectedOfficialSidebarLinks.closed.find((link) => link.ariaLabel === label);
  return {
    aria: label,
    route,
    x: officialClosed?.x,
    y: officialClosed?.y,
    width: officialClosed?.width,
    height: officialClosed?.height,
    color: 'rgb(55, 55, 52)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
    fontSize: '12px',
    fontWeight: '430',
    lineHeight: '16px',
    borderRadius: '9px',
  };
});
const expectedCompletionRequestKeys = [
  'prompt',
  'timezone',
  'locale',
  'model',
  'effort',
  'thinking_mode',
  'tools',
  'turn_message_uuids',
  'attachments',
  'files',
  'sync_sources',
  'rendering_mode',
  'create_conversation_params',
];
const expectedCreateConversationKeys = [
  'name',
  'model',
  'include_conversation_preferences',
  'paprika_mode',
  'compass_mode',
  'tool_search_mode',
  'is_temporary',
  'enabled_imagine',
];

await main();

async function main() {
  const [
    officialChromeAction,
    officialChromeLayout,
    officialChromeDom,
    officialChromeNetwork,
    officialChromeSse,
    officialProjectsChromeAction,
    officialProjectsChromeLayout,
    officialProjectsChromeDom,
    officialProjectsDetailChromeAction,
    officialProjectsDetailChromeLayout,
    officialProjectsDetailChromeDom,
    officialSettingsGlobalCustomizeChromeAction,
    officialSettingsGlobalCustomizeChromeLayout,
    officialSettingsGlobalCustomizeChromeDom,
    projectsBrowserSummary,
    coverageMatrix,
    styles,
    tokenSource,
    workspacePage,
    assistantWorkspace,
    workspaceSidebar,
    sidebarNavigation,
    sidebarIcons,
    sidebarSearchDialog,
    sidebarAccountMenu,
    conversationMenu,
    sidebarResponsive,
    workspaceShellState,
    protocol,
    protocolRootRuntime,
  ] = await Promise.all([
    readJson(path.join(officialChromeEvidenceDir, 'action.json')),
    readJson(path.join(officialChromeEvidenceDir, 'layout.json')),
    readJson(path.join(officialChromeEvidenceDir, 'dom.json')),
    readNdjson(path.join(officialChromeEvidenceDir, 'network.ndjson')),
    readNdjson(path.join(officialChromeEvidenceDir, 'sse.ndjson')),
    readJson(path.join(officialProjectsChromeEvidenceDir, 'action.json')),
    readJson(path.join(officialProjectsChromeEvidenceDir, 'layout.json')),
    readJson(path.join(officialProjectsChromeEvidenceDir, 'dom.json')),
    readJson(path.join(officialProjectsDetailChromeEvidenceDir, 'action.json')),
    readJson(path.join(officialProjectsDetailChromeEvidenceDir, 'layout.json')),
    readJson(path.join(officialProjectsDetailChromeEvidenceDir, 'dom.json')),
    readJson(path.join(officialSettingsGlobalCustomizeChromeEvidenceDir, 'action.json')),
    readJson(path.join(officialSettingsGlobalCustomizeChromeEvidenceDir, 'layout.json')),
    readJson(path.join(officialSettingsGlobalCustomizeChromeEvidenceDir, 'dom.json')),
    readJson(projectsBrowserSummaryPath),
    readFile(coverageMatrixPath, 'utf8'),
    readCssWithImports(stylesPath),
    readFile(tokenSourcePath, 'utf8'),
    readFile(workspacePagePath, 'utf8'),
    readFile(assistantWorkspacePath, 'utf8'),
    readFile(workspaceSidebarPath, 'utf8'),
    readFile(sidebarNavigationPath, 'utf8'),
    readFile(sidebarIconsPath, 'utf8'),
    readFile(sidebarSearchDialogPath, 'utf8'),
    readFile(sidebarAccountMenuPath, 'utf8'),
    readFile(conversationMenuPath, 'utf8'),
    readFile(sidebarResponsivePath, 'utf8'),
    readFile(workspaceShellStatePath, 'utf8'),
    readFile(protocolPath, 'utf8'),
    readFile(protocolRootRuntimePath, 'utf8'),
  ]);
  const sidebarImplementation = [
    assistantWorkspace,
    workspaceSidebar,
    sidebarNavigation,
    sidebarIcons,
    sidebarSearchDialog,
    sidebarAccountMenu,
    conversationMenu,
    sidebarResponsive,
    workspaceShellState,
  ].join('\n');
  const protocolImplementation = [protocol, protocolRootRuntime].join('\n');
  const routesModule = await import(pathToFileURL(workspaceRoutesPath).href);
  const protocolModule = await import(pathToFileURL(protocolPath).href);

  checkOfficialEvidenceSafety(officialChromeAction, 'officialChrome.action', 'official-chrome-controlled-shape');
  checkOfficialChromeSidebarEvidence(officialChromeLayout, officialChromeDom);
  checkOfficialEvidenceSafety(officialProjectsChromeAction, 'officialProjectsChrome.action', 'official-live-shape-only');
  checkOfficialProjectsChromeSidebarEvidence(officialProjectsChromeLayout, officialProjectsChromeDom);
  checkOfficialEvidenceSafety(officialProjectsDetailChromeAction, 'officialProjectsDetailChrome.action', 'official-live-shape-only');
  checkOfficialProjectsDetailChromeSidebarEvidence(officialProjectsDetailChromeLayout, officialProjectsDetailChromeDom);
  checkOfficialSettingsGlobalCustomizeSidebarEvidence(
    officialSettingsGlobalCustomizeChromeAction,
    officialSettingsGlobalCustomizeChromeLayout,
    officialSettingsGlobalCustomizeChromeDom,
    routesModule,
    protocolModule,
  );
  checkOfficialChromeCompletionEvidence(officialChromeNetwork, officialChromeSse);
  checkLocalTopSidebarEvidence(projectsBrowserSummary, routesModule);
  checkLocalSidebarSearchDialogEvidence(projectsBrowserSummary, styles);
  checkLocalDesktopClosedSidebarEvidence(projectsBrowserSummary, routesModule);
  checkLocalExpandedAccountMenuEvidence(projectsBrowserSummary);
  checkLocalMobileSidebarDrawerEvidence(projectsBrowserSummary);
  checkCoverageMatrix(coverageMatrix);
  checkRouteMeta(routesModule);
  checkStyleTokens(styles, tokenSource);
  checkSidebarImplementation(sidebarImplementation, workspacePage, styles, protocolImplementation);
  checkSidebarHitPointCoordinates(projectsBrowserSummary);

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    officialEvidence: [
      relativePath(officialChromeEvidenceDir),
      relativePath(officialProjectsChromeEvidenceDir),
      relativePath(officialProjectsDetailChromeEvidenceDir),
      relativePath(officialSettingsGlobalCustomizeChromeEvidenceDir),
    ],
    crossSurfaceChecks: {
      officialSettingsGlobalCustomize: checks.filter((check) => check.name.startsWith('officialSettingsGlobalCustomize.')).length,
    },
    checked: checks.length,
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

function checkOfficialEvidenceSafety(action, prefix, source) {
  compareEquals(`${prefix}.source`, source, action?.source);
  compareEquals(`${prefix}.safety.credentialValuesPersisted`, false, action?.safety?.credentialValuesPersisted);
  compareEquals(`${prefix}.safety.browserProfileDataPersisted`, false, action?.safety?.browserProfileDataPersisted);
  compareEquals(`${prefix}.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${prefix}.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${prefix}.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
}

function checkOfficialChromeSidebarEvidence(layout, dom) {
  const expanded = layout?.sidebar?.expanded;
  const closed = layout?.sidebar?.closed;
  compareEquals('officialChrome.sidebar.layoutSource', 'official-chrome-controlled-shape', layout?.source);
  compareApprox('officialChrome.sidebar.viewportWidth', 1707, Number(layout?.viewport?.width), 0.25);
  compareApprox('officialChrome.sidebar.viewportHeight', 876, Number(layout?.viewport?.height), 0.25);
  compareApprox('officialChrome.sidebar.devicePixelRatio', 1.5, Number(layout?.viewport?.devicePixelRatio), 0.01);
  compareEquals('officialChrome.sidebar.domSource', 'official-chrome-controlled-shape', dom?.source);
  compareEquals('officialChrome.sidebar.locationPathBeforeChat', '/new', dom?.locationPathBeforeChat);
  compareEquals('officialChrome.sidebar.locationPathAfterChat', '/chat/:conversationId', dom?.locationPathAfterChat);
  compareEquals('officialChrome.sidebar.controlledResponseFoundInDom', true, dom?.controlledResponseFoundInDom);
  compareEquals('officialChrome.sidebar.navigationAriaLabel', 'Sidebar', dom?.sidebar?.navigationAriaLabel);
  compareEquals('officialChrome.sidebar.expandedButtonLabels', ['Search', 'Close sidebar', 'Group by'], dom?.sidebar?.expandedButtonLabels);
  compareEquals('officialChrome.sidebar.closedButtonLabels', ['Open sidebar'], dom?.sidebar?.closedButtonLabels);
  compareEquals('officialChrome.sidebar.domPrimaryLinks', expectedOfficialSidebarDomPrimaryLinks, dom?.sidebar?.primaryLinks);
  compareEquals('officialChrome.sidebar.domProductLinksCollapsed', expectedOfficialSidebarDomProductLinks, dom?.sidebar?.productLinksObservedWhenCollapsed);
  compareEquals(
    'officialChrome.sidebar.capabilityNoteMentionsGating',
    true,
    typeof dom?.sidebar?.capabilityNote === 'string' && dom.sidebar.capabilityNote.includes('capability-gated'),
  );

  compareApprox('officialChrome.sidebar.expanded.navX', 0, Number(expanded?.nav?.x), 0.25);
  compareApprox('officialChrome.sidebar.expanded.navY', 0, Number(expanded?.nav?.y), 0.25);
  compareApprox('officialChrome.sidebar.expanded.width', 288, Number(expanded?.nav?.width), 0.25);
  compareApprox('officialChrome.sidebar.expanded.height', 876, Number(expanded?.nav?.height), 0.25);
  compareApprox('officialChrome.sidebar.closed.navX', 0, Number(closed?.nav?.x), 0.25);
  compareApprox('officialChrome.sidebar.closed.navY', 0, Number(closed?.nav?.y), 0.25);
  compareApprox('officialChrome.sidebar.closed.width', 48.7917, Number(closed?.nav?.width), 0.25);
  compareApprox('officialChrome.sidebar.closed.height', 876, Number(closed?.nav?.height), 0.25);
  compareApprox('officialChrome.sidebar.expanded.mainX', 352.667, Number(expanded?.main?.x), 0.25);
  compareApprox('officialChrome.sidebar.expanded.mainWidth', 1280, Number(expanded?.main?.width), 0.25);
  compareApprox('officialChrome.sidebar.closed.mainX', 233.063, Number(closed?.main?.x), 0.25);
  compareApprox('officialChrome.sidebar.closed.mainWidth', 1280, Number(closed?.main?.width), 0.25);

  checkOfficialSidebarButtonMetrics('officialChrome.sidebar.expanded.buttons', expanded?.buttons, expectedOfficialSidebarButtons.expanded);
  checkOfficialSidebarButtonMetrics('officialChrome.sidebar.closed.buttons', closed?.buttons, expectedOfficialSidebarButtons.closed);
  checkOfficialSidebarLinkMetrics('officialChrome.sidebar.expanded.links', expanded?.links, expectedOfficialSidebarLinks.expanded);
  checkOfficialSidebarLinkMetrics('officialChrome.sidebar.closed.links', closed?.links, expectedOfficialSidebarLinks.closed);
}

function checkOfficialSidebarButtonMetrics(prefix, actualButtons, expectedButtons) {
  const actual = actualButtons ?? [];
  const actualByLabel = Object.fromEntries(actual.map((button) => [button.ariaLabel, button]));
  compareEquals(`${prefix}.labels`, expectedButtons.map((button) => button.ariaLabel), actual.map((button) => button.ariaLabel));

  for (const expected of expectedButtons) {
    const button = actualByLabel[expected.ariaLabel];
    const key = metricKey(expected.ariaLabel);
    compareApprox(`${prefix}.${key}.x`, expected.x, Number(button?.x), 0.25);
    compareApprox(`${prefix}.${key}.y`, expected.y, Number(button?.y), 0.25);
    compareApprox(`${prefix}.${key}.width`, expected.width, Number(button?.width), 0.25);
    compareApprox(`${prefix}.${key}.height`, expected.height, Number(button?.height), 0.25);
    compareEquals(`${prefix}.${key}.codepoints`, expected.codepoints, button?.codepoints);
    compareEquals(`${prefix}.${key}.color`, expected.color, button?.color);
  }
}

function checkOfficialSidebarLinkMetrics(prefix, actualLinks, expectedLinks) {
  const actual = actualLinks ?? [];
  const actualByLabel = Object.fromEntries(actual.map((link) => [link.ariaLabel, link]));
  compareEquals(`${prefix}.labels`, expectedLinks.map((link) => link.ariaLabel), actual.map((link) => link.ariaLabel));
  compareEquals(`${prefix}.paths`, expectedLinks.map((link) => link.path), actual.map((link) => link.path));

  for (const expected of expectedLinks) {
    const link = actualByLabel[expected.ariaLabel];
    const key = metricKey(expected.ariaLabel);
    compareApprox(`${prefix}.${key}.x`, expected.x, Number(link?.x), 0.25);
    compareApprox(`${prefix}.${key}.y`, expected.y, Number(link?.y), 0.25);
    compareApprox(`${prefix}.${key}.width`, expected.width, Number(link?.width), 0.25);
    compareApprox(`${prefix}.${key}.height`, expected.height, Number(link?.height), 0.25);
    compareEquals(`${prefix}.${key}.codepoints`, expected.codepoints, link?.codepoints);
    compareEquals(`${prefix}.${key}.color`, expected.color, link?.color);
    compareEquals(`${prefix}.${key}.fontSize`, expected.fontSize, link?.fontSize);
    compareEquals(`${prefix}.${key}.padding`, expected.padding, link?.padding);
  }
}

function checkOfficialProjectsChromeSidebarEvidence(layout, dom) {
  compareEquals('officialChrome.projects.source', 'official-live-shape-only', layout?.source);
  compareEquals('officialChrome.projects.state', 'authenticated_projects_route', layout?.state);
  compareEquals('officialChrome.projects.domSource', 'official-live-shape-only', dom?.source);
  compareEquals('officialChrome.projects.domState', 'authenticated_projects_route', dom?.state);
  compareEquals('officialChrome.projects.domTitle', 'Projects - Claude', dom?.title);
  compareEquals('officialChrome.projects.domUrlPath', '/projects', dom?.urlPath);
  compareApprox('officialChrome.projects.viewportWidth', 1707, Number(layout?.viewport?.width), 0.25);
  compareApprox('officialChrome.projects.viewportHeight', 876, Number(layout?.viewport?.height), 0.25);
  compareApprox('officialChrome.projects.devicePixelRatio', 1.5, Number(layout?.viewport?.devicePixelRatio), 0.01);
  compareApprox('officialChrome.projects.domViewportWidth', 1707, Number(dom?.viewport?.width), 0.25);
  compareApprox('officialChrome.projects.domViewportHeight', 876, Number(dom?.viewport?.height), 0.25);
  compareApprox('officialChrome.projects.domDevicePixelRatio', 1.5, Number(dom?.viewport?.devicePixelRatio), 0.01);
  compareApprox('officialChrome.projects.sidebarWidth', 287.33, Number(layout?.mainAnchors?.sidebarWidth), 0.25);
  compareEquals('officialChrome.projects.heading', 'Projects', layout?.mainAnchors?.heading?.text);
  compareEquals('officialChrome.projects.newProjectButton', 'New project', layout?.mainAnchors?.newProjectButton?.text);
  compareEquals('officialChrome.projects.searchAria', 'Search projects', layout?.mainAnchors?.searchInput?.aria);
  compareEquals('officialChrome.projects.searchPlaceholder', 'Search projects...', layout?.mainAnchors?.searchInput?.placeholder);
  checkOfficialProjectsNavigationAnchors(layout?.navigationAnchors);
  checkOfficialProjectsDomSidebarControls(dom?.controls);
}

function checkOfficialProjectsNavigationAnchors(navigationAnchors) {
  const actual = navigationAnchors ?? [];
  const actualByAria = Object.fromEntries(actual.map((anchor) => [anchor.aria, anchor]));
  compareEquals('officialChrome.projects.navLabels', expectedOfficialNavLabels, actual.map((link) => link.aria));
  compareEquals('officialChrome.projects.navHrefs', expectedOfficialProjectsSidebarRows.map((row) => row.href), actual.map((link) => link.href));

  for (const expected of expectedOfficialProjectsSidebarRows) {
    const row = actualByAria[expected.aria];
    const key = metricKey(expected.aria);
    checkRect(`officialChrome.projects.navigationAnchors.${key}.rect`, expected, row?.rect);
    if (expected.aria === 'Projects') {
      compareEquals(`officialChrome.projects.navigationAnchors.${key}.activeBackground`, expected.backgroundColor, row?.style?.backgroundColor);
      compareEquals(`officialChrome.projects.navigationAnchors.${key}.activeText`, expected.color, row?.style?.color);
    }
  }
}

function checkOfficialProjectsDomSidebarControls(controls) {
  const actual = controls ?? [];
  const expectedControls = [...expectedOfficialProjectsSidebarControls, ...expectedOfficialProjectsSidebarRows];
  const expectedAria = expectedControls.map((control) => control.aria);
  const actualSidebarControls = actual.filter((control) => expectedAria.includes(control.aria));
  const actualByAria = Object.fromEntries(actualSidebarControls.map((control) => [control.aria, control]));
  compareEquals('officialChrome.projects.domSidebarControls.ariaOrder', expectedAria, actualSidebarControls.map((control) => control.aria));

  for (const expected of expectedControls) {
    const control = actualByAria[expected.aria];
    const key = metricKey(expected.aria);
    compareEquals(`officialChrome.projects.domSidebarControls.${key}.tag`, expected.tag ?? 'a', control?.tag);
    compareEquals(`officialChrome.projects.domSidebarControls.${key}.href`, expected.href, control?.href);
    compareEquals(`officialChrome.projects.domSidebarControls.${key}.text`, expected.text, control?.text);
    checkRect(`officialChrome.projects.domSidebarControls.${key}.rect`, expected, control?.rect);
    checkOfficialStyle(`officialChrome.projects.domSidebarControls.${key}.style`, expected, control?.style);
  }
}

function checkOfficialProjectsDetailChromeSidebarEvidence(layout, dom) {
  const controls = dom?.controls ?? [];
  const controlsByAria = Object.fromEntries(controls.filter((control) => control.aria).map((control) => [control.aria, control]));
  const expectedControlAria = ['Home', 'Search', 'Close sidebar', ...expectedOfficialNavLabels];
  const actualControlAria = controls.filter((control) => expectedControlAria.includes(control.aria)).map((control) => control.aria);

  compareEquals('officialChrome.projectDetail.source', 'official-live-shape-only', layout?.source);
  compareEquals('officialChrome.projectDetail.route', '/project/:project_uuid', layout?.route);
  compareEquals('officialChrome.projectDetail.domSource', 'official-live-shape-only', dom?.source);
  compareEquals('officialChrome.projectDetail.domState', 'authenticated_project_detail_route', dom?.state);
  compareEquals('officialChrome.projectDetail.domUrlPath', '/project/:project_uuid', dom?.urlPath);
  compareEquals('officialChrome.projectDetail.screenshotPersisted', false, layout?.screenshotPersisted);
  compareApprox('officialChrome.projectDetail.viewportWidth', 1707, Number(layout?.viewport?.width), 0.25);
  compareApprox('officialChrome.projectDetail.viewportHeight', 932, Number(layout?.viewport?.height), 0.25);
  compareApprox('officialChrome.projectDetail.devicePixelRatio', 1.5, Number(layout?.viewport?.devicePixelRatio), 0.01);
  compareApprox('officialChrome.projectDetail.bodyWidth', 1707.33, Number(layout?.body?.w), 0.25);
  compareApprox('officialChrome.projectDetail.sidebarWidthFromDetailHeading', 288, Number(layout?.detailAnchors?.chatsHeading?.rect?.w), 0.25);
  checkRect('officialChrome.projectDetail.sidebarProjectsLink.rect', expectedOfficialProjectsDetailSidebarRows[2], layout?.detailAnchors?.sidebarProjectsLink?.rect);
  checkOfficialStyle('officialChrome.projectDetail.sidebarProjectsLink.style', expectedOfficialProjectsDetailSidebarRows[2], layout?.detailAnchors?.sidebarProjectsLink?.style);
  compareEquals('officialChrome.projectDetail.domSidebarControls.ariaOrder', expectedControlAria, actualControlAria);

  for (const expected of expectedOfficialProjectsSidebarControls) {
    const control = controlsByAria[expected.aria];
    const key = metricKey(expected.aria);
    compareEquals(`officialChrome.projectDetail.domSidebarControls.${key}.tag`, expected.tag, control?.tag);
    compareEquals(`officialChrome.projectDetail.domSidebarControls.${key}.hrefShape`, expected.href, control?.hrefShape);
    checkRect(`officialChrome.projectDetail.domSidebarControls.${key}.rect`, expected, control?.rect);
    checkOfficialStyle(`officialChrome.projectDetail.domSidebarControls.${key}.style`, expected, control?.style);
  }

  for (const expected of expectedOfficialProjectsDetailSidebarRows) {
    const control = controlsByAria[expected.aria];
    const key = metricKey(expected.aria);
    compareEquals(`officialChrome.projectDetail.domSidebarControls.${key}.tag`, 'a', control?.tag);
    compareEquals(`officialChrome.projectDetail.domSidebarControls.${key}.hrefShape`, expected.href, control?.hrefShape);
    checkRect(`officialChrome.projectDetail.domSidebarControls.${key}.rect`, expected, control?.rect);
    checkOfficialStyle(`officialChrome.projectDetail.domSidebarControls.${key}.style`, expected, control?.style);
  }
}

function checkOfficialSettingsGlobalCustomizeSidebarEvidence(action, layout, dom, routesModule, protocolModule) {
  checkOfficialEvidenceSafety(action, 'officialSettingsGlobalCustomize.action', 'official-live-shape-only');

  const customizeHref = routesModule.workspaceHrefForRoute('customize');
  const expectedCustomizeLabels = protocolModule.officialSettingsCustomizeSections.map((section) => section.label);
  const controls = dom?.controls ?? [];
  const controlRects = layout?.controlRects ?? [];
  const controlsByText = (text, tag) => controls.filter((control) => control.text === text && (!tag || control.tag === tag));
  const controlRectByText = (text, tag) => controlRects.find((control) => control.text === text && (!tag || control.tag === tag));
  const globalCustomizeLink = controls.find((control) => control.text === 'Customize' && control.tag === 'a' && control.href === customizeHref);
  const globalCustomizeRect = controlRectByText('Customize', 'a');
  const settingsCustomizeGroupLabelIndex = controls.findIndex((control) => control.text === 'Customize' && control.tag === 'div');
  const settingsCustomizeGroupLabel = controls[settingsCustomizeGroupLabelIndex];
  const settingsCustomizeButtons = controlsByText('Customize', 'button');
  const clickableCustomizeControls = controls.filter((control) => control.text === 'Customize' && ['a', 'button'].includes(control.tag));
  const customizeEntryButtons =
    settingsCustomizeGroupLabelIndex >= 0
      ? controls.slice(settingsCustomizeGroupLabelIndex + 1).filter((control) => control.tag === 'button')
      : [];

  compareEquals('officialSettingsGlobalCustomize.action.id', 'official-live-settings-global-customize-chrome-2026-06-24', action?.id);
  compareEquals('officialSettingsGlobalCustomize.action.surface', 'settings', action?.surface);
  compareEquals('officialSettingsGlobalCustomize.action.route', '/new#settings/data-privacy-controls', action?.route);
  compareEquals('officialSettingsGlobalCustomize.dom.source', 'official-live-shape-only', dom?.source);
  compareEquals('officialSettingsGlobalCustomize.dom.title', 'New chat - Claude', dom?.title);
  compareEquals('officialSettingsGlobalCustomize.dom.urlPath', '/new', dom?.urlPath);
  compareEquals('officialSettingsGlobalCustomize.layout.source', 'official-live-shape-only', layout?.source);
  compareApprox('officialSettingsGlobalCustomize.layout.viewport.width', 1707, Number(layout?.viewport?.width), 0.25);
  compareApprox('officialSettingsGlobalCustomize.layout.viewport.height', 876, Number(layout?.viewport?.height), 0.25);
  compareApprox('officialSettingsGlobalCustomize.layout.viewport.devicePixelRatio', 1.5, Number(layout?.viewport?.devicePixelRatio), 0.01);

  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.tag', 'a', globalCustomizeLink?.tag);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.href', customizeHref, globalCustomizeLink?.href);
  checkRect(
    'officialSettingsGlobalCustomize.sidebarAnchor.domRect',
    {
      x: 8,
      y: 189,
      width: 261,
      height: 32,
    },
    globalCustomizeLink?.rect,
    0.5,
  );
  checkRect(
    'officialSettingsGlobalCustomize.sidebarAnchor.layoutRect',
    {
      x: 8,
      y: 189,
      width: 261,
      height: 32,
    },
    globalCustomizeRect?.rect,
    0.5,
  );
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.color', 'rgb(55, 55, 52)', globalCustomizeLink?.style?.color);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.background', 'rgba(0, 0, 0, 0)', globalCustomizeLink?.style?.backgroundColor);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.border', 'rgba(0, 0, 0, 0)', globalCustomizeLink?.style?.borderColor);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.fontSize', '12px', globalCustomizeLink?.style?.fontSize);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.fontWeight', '430', globalCustomizeLink?.style?.fontWeight);
  compareEquals('officialSettingsGlobalCustomize.sidebarAnchor.radius', '9px', globalCustomizeLink?.style?.borderRadius);

  compareEquals('officialSettingsGlobalCustomize.settingsCustomize.buttonCount', 0, settingsCustomizeButtons.length);
  compareEquals('officialSettingsGlobalCustomize.settingsCustomize.groupLabelCount', 1, controlsByText('Customize', 'div').length);
  compareEquals('officialSettingsGlobalCustomize.settingsCustomize.groupLabelTag', 'div', settingsCustomizeGroupLabel?.tag);
  compareEquals('officialSettingsGlobalCustomize.settingsCustomize.clickableCustomizeCount', 1, clickableCustomizeControls.length);
  compareEquals('officialSettingsGlobalCustomize.settingsCustomize.entryLabels', expectedCustomizeLabels, customizeEntryButtons.map((button) => button?.text));
  compareEquals(
    'officialSettingsGlobalCustomize.settingsCustomize.entryTags',
    expectedCustomizeLabels.map(() => 'button'),
    customizeEntryButtons.map((button) => button?.tag),
  );
  compareEquals(
    'officialSettingsGlobalCustomize.settingsCustomize.entryHrefs',
    expectedCustomizeLabels.map(() => null),
    customizeEntryButtons.map((button) => button?.href ?? null),
  );
}

function checkRect(prefix, expected, rect, tolerance = 0.25) {
  compareApprox(`${prefix}.x`, expected.x, Number(rect?.x), tolerance);
  compareApprox(`${prefix}.y`, expected.y, Number(rect?.y), tolerance);
  compareApprox(`${prefix}.width`, expected.width, Number(rect?.w ?? rect?.width), tolerance);
  compareApprox(`${prefix}.height`, expected.height, Number(rect?.h ?? rect?.height), tolerance);
}

function checkOfficialStyle(prefix, expected, style) {
  for (const property of ['color', 'backgroundColor', 'borderColor', 'fontSize', 'fontWeight', 'lineHeight', 'borderRadius']) {
    const expectedValue = expected[property];
    const actualValue = style?.[property];
    if (property === 'borderColor') {
      compareEquals(`${prefix}.${property}`, normalizeSidebarBorderColor(expectedValue), normalizeSidebarBorderColor(actualValue));
    } else {
      compareEquals(`${prefix}.${property}`, expectedValue, actualValue);
    }
  }
}

function normalizeSidebarBorderColor(value) {
  if (value === 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)') return 'rgba(11, 11, 11, 0.1)';
  return value;
}

function checkAnthropicIcon(prefix, icon, expectedCodepoints) {
  compareEquals(`${prefix}.present`, true, icon?.present);
  compareEquals(`${prefix}.source`, 'anthropicons', icon?.source);
  compareEquals(`${prefix}.intendedCodepoints`, expectedCodepoints, icon?.intendedCodepoints);
  compareEquals(`${prefix}.renderedCodepoints`, expectedCodepoints, icon?.renderedCodepoints);
  compareEquals(`${prefix}.renderedMatchesIntended`, icon?.intendedCodepoints, icon?.renderedCodepoints);
  compareEquals(`${prefix}.glyphMounted`, true, Boolean(icon?.glyphRect));
}

function checkOfficialChromeCompletionEvidence(network, sse) {
  const completion = network.find((record) => record.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion');
  compareEquals('officialChrome.completion.method', 'POST', completion?.method);
  compareEquals('officialChrome.completion.status', 200, completion?.status);
  compareEquals('officialChrome.completion.mimeType', 'text/event-stream', completion?.mimeType);
  compareEquals('officialChrome.completion.acceptHeader', 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals('officialChrome.completion.platformHeader', 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals('officialChrome.completion.bodyPersisted', false, completion?.requestBodyPersisted);
  compareEquals('officialChrome.completion.responsePersisted', false, completion?.responseBodyPersisted);
  compareEquals('officialChrome.completion.requestKeys', expectedCompletionRequestKeys, completion?.requestBodyShape?.topLevelKeys);
  compareEquals('officialChrome.completion.createParamsKeys', expectedCreateConversationKeys, completion?.requestBodyShape?.createConversationParams?.keys);
  compareEquals('officialChrome.completion.toolsLength', 13, completion?.requestBodyShape?.toolsLength);
  compareEquals('officialChrome.completion.model', 'claude-opus-4-8', completion?.requestBodyShape?.model);
  compareEquals('officialChrome.completion.effort', 'max', completion?.requestBodyShape?.effort);
  compareEquals('officialChrome.completion.networkSseSummaryMatchesSseNdjson', sse.map((event) => event.type), completion?.sseEventTypes);
  compareEquals(
    'officialChrome.completion.sseOrder',
    ['conversation_ready', 'message_start', 'content_block_start', 'content_block_delta', 'content_block_delta', 'content_block_stop', 'message_delta', 'message_limit', 'message_stop'],
    sse.map((event) => event.type),
  );
  compareEquals('officialChrome.completion.contentBlockDeltaCount', 2, sse.filter((event) => event.type === 'content_block_delta').length);
  compareEquals('officialChrome.completion.messageLimitClaim', 'five_hour', sse.find((event) => event.type === 'message_limit')?.dataShape?.message_limit?.representativeClaim);
}

function checkCoverageMatrix(matrix) {
  const sidebarRow = matrix
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.startsWith('| sidebar-surface |'));
  const cells = sidebarRow ? sidebarRow.slice(1, -1).split('|').map((cell) => cell.trim()) : [];
  compareEquals('coverage.sidebarSurface.row', true, Boolean(sidebarRow));
  compareEquals('coverage.sidebarSurface.statusImplemented', 'implemented', cells[3]);
  compareEquals('coverage.sidebarSurface.namesLocalAccountMenuSmoke', true, matrix.includes('expanded/account-menu browser-smoke evidence'));
  compareEquals('coverage.sidebarSurface.namesLocalDesktopClosedSmoke', true, matrix.includes('local desktop closed browser-smoke evidence'));
  compareEquals('coverage.sidebarSurface.namesChromeEvidence', true, matrix.includes('official Chrome `/new` expanded/closed sidebar'));
  compareEquals('coverage.sidebarSurface.namesChromeProjectsEvidence', true, matrix.includes('official Chrome authenticated `/projects` expanded sidebar'));
  compareEquals(
    'coverage.sidebarSurface.namesSettingsGlobalCustomizeEvidence',
    true,
    Boolean(
      sidebarRow?.includes('`official-live-settings-global-customize-chrome-2026-06-24`') &&
        sidebarRow.includes('global sidebar `Customize`') &&
        sidebarRow.includes('Settings dialog `Customize` group label'),
    ),
  );
  compareEquals('coverage.chatSimple.namesChromeCompletionEvidence', true, matrix.includes('official Chrome controlled completion SSE'));
  compareEquals('coverage.chatWebSearch.namesChromeWebSearchEvidence', true, matrix.includes('official Chrome web_search tool completion request/SSE/fan-out shape evidence'));
}

function checkLocalTopSidebarEvidence(projectsBrowserSummary, routesModule) {
  const top = projectsBrowserSummary?.interactions?.projectListVisualMetrics?.base?.sidebarTop;
  const controls = top?.controls ?? [];
  const links = top?.links ?? [];
  const productLinks = top?.productLinks ?? [];
  const groupButton = top?.groupButton;
  const expectedHrefs = expectedPrimaryRoutes.map((route) => routesModule.workspaceHrefForRoute(route));
  const expectedLabels = expectedPrimaryRoutes.map((route) => routesModule.workspaceLabelForRoute(route));
  const expectedControls = expectedOfficialProjectsSidebarControls.filter((control) => ['Search', 'Close sidebar'].includes(control.aria));
  const expectedControlGlyphs = [expectedOfficialIconCodepoints.search, expectedOfficialIconCodepoints.sidebarToggle];

  compareEquals('local.sidebar.top.navLabel', 'Sidebar', top?.nav?.ariaLabel);
  compareEquals('local.sidebar.top.brandHref', '/new', top?.brand?.href);
  compareEquals('local.sidebar.top.controlLabels', ['Search', 'Close sidebar'], controls.map((control) => control.ariaLabel));
  compareEquals(
    'local.sidebar.top.controlOfficialGlyphs',
    [expectedOfficialIconCodepoints.search, expectedOfficialIconCodepoints.sidebarToggle],
    controls.map((control) => control.icon?.intendedCodepoints),
  );
  compareEquals('local.sidebar.top.controlIconSources', ['anthropicons', 'anthropicons'], controls.map((control) => control.icon?.source));
  compareEquals('local.sidebar.top.controlRenderedGlyphs', expectedControlGlyphs, controls.map((control) => control.icon?.renderedCodepoints));
  expectedControls.forEach((expected, index) => {
    const control = controls[index];
    const key = metricKey(expected.aria);
    checkRect(`local.sidebar.top.controls.${key}.rect`, expected, control?.rect);
    checkOfficialStyle(`local.sidebar.top.controls.${key}.style`, expected, control?.style);
    checkAnthropicIcon(`local.sidebar.top.controls.${key}.icon`, control?.icon, expectedControlGlyphs[index]);
  });
  compareEquals('local.sidebar.top.primaryRoutes', expectedPrimaryRoutes, links.map((link) => link.dataRoute));
  compareEquals('local.sidebar.top.primaryLabels', expectedLabels, links.map((link) => link.ariaLabel));
  compareEquals('local.sidebar.top.primaryHrefs', expectedHrefs, links.map((link) => link.href));
  compareEquals(
    'local.sidebar.top.primaryOfficialGlyphs',
    expectedPrimaryRoutes.map((route) => expectedOfficialIconCodepoints[route]),
    links.map((link) => link.icon?.intendedCodepoints),
  );
  compareEquals('local.sidebar.top.primaryIconSources', expectedPrimaryRoutes.map(() => 'anthropicons'), links.map((link) => link.icon?.source));
  compareEquals(
    'local.sidebar.top.primaryRenderedGlyphs',
    expectedPrimaryRoutes.map((route) => expectedOfficialIconCodepoints[route]),
    links.map((link) => link.icon?.renderedCodepoints),
  );
  expectedOfficialProjectsSidebarRows.forEach((expected, index) => {
    const link = links[index];
    const route = expectedPrimaryRoutes[index];
    const key = metricKey(expected.aria);
    checkRect(`local.sidebar.top.primaryRows.${key}.rect`, expected, link?.rect, 0.5);
    checkOfficialStyle(`local.sidebar.top.primaryRows.${key}.style`, expected, link?.style);
    checkAnthropicIcon(`local.sidebar.top.primaryRows.${key}.icon`, link?.icon, expectedOfficialIconCodepoints[route]);
  });
  compareEquals('local.sidebar.top.activeRoute', 'projects', links.find((link) => link.dataActive === 'true')?.dataRoute);
  compareEquals('local.sidebar.top.expandedProductRoutesAbsent', [], productLinks.map((link) => link.dataRoute));
  compareEquals('local.sidebar.top.expandedProductToggleLabelAbsent', null, top?.productToggle?.dataLabel ?? null);
  compareEquals(
    'local.sidebar.top.expandedNoProductsBetweenCustomizeAndRecents',
    false,
    String(top?.nav?.text ?? '').includes('CustomizeProducts') || String(top?.nav?.text ?? '').includes('DesignRecents'),
  );
  compareEquals('local.sidebar.top.groupButtonLabel', 'Group by', groupButton?.ariaLabel);
  compareApprox('local.sidebar.top.groupButtonWidth', 24, Number(groupButton?.rect?.width), 0.25);
  compareApprox('local.sidebar.top.groupButtonHeight', 24, Number(groupButton?.rect?.height), 0.25);
  compareEquals('local.sidebar.top.groupButtonColor', 'rgb(123, 121, 116)', groupButton?.style?.color);
  compareEquals('local.sidebar.top.groupButtonBackground', 'rgba(0, 0, 0, 0)', groupButton?.style?.backgroundColor);
  compareEquals('local.sidebar.top.groupButtonRadius', '6px', groupButton?.style?.borderRadius);
  compareEquals('local.sidebar.top.groupOfficialGlyph', expectedOfficialIconCodepoints.groupBy, groupButton?.icon?.intendedCodepoints);
  compareApprox('local.sidebar.top.groupIconWidth', 14, Number(groupButton?.icon?.rect?.width), 0.25);
  compareApprox('local.sidebar.top.groupIconHeight', 14, Number(groupButton?.icon?.rect?.height), 0.25);
  checkAnthropicIcon('local.sidebar.top.groupIcon', groupButton?.icon, expectedOfficialIconCodepoints.groupBy);
}

function checkLocalSidebarSearchDialogEvidence(projectsBrowserSummary, styles) {
  const search = projectsBrowserSummary?.interactions?.projectListVisualMetrics?.base?.sidebarSearchDialog;
  compareEquals('local.sidebar.search.openClick.method', 'hit-point-mouse-events', search?.openClick?.method);
  compareEquals('local.sidebar.search.openClick.ariaLabel', 'Search', search?.openClick?.ariaLabel);
  compareEquals('local.sidebar.search.dialog.role', 'dialog', search?.dialog?.role);
  compareEquals('local.sidebar.search.dialog.ariaLabel', 'Search chats and projects', search?.dialog?.ariaLabel);
  compareApprox('local.sidebar.search.dialog.width', 638.4, Number(search?.dialog?.rect?.width), 0.75);
  compareEquals('local.sidebar.search.dialog.background', 'rgb(255, 255, 255)', search?.dialog?.style?.backgroundColor);
  compareEquals('local.sidebar.search.dialog.borderColor', 'rgba(31, 31, 30, 0.3)', search?.dialog?.style?.borderColor);
  compareEquals('local.sidebar.search.dialog.radius', '12px', search?.dialog?.style?.borderRadius);
  compareEquals('local.sidebar.search.dialog.shadowToken', 'var(--aui-shadow-modal)', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'box-shadow'));
  compareEquals('local.sidebar.search.input.role', 'combobox', search?.input?.role);
  compareEquals('local.sidebar.search.input.ariaLabel', 'Search chats and projects', search?.input?.ariaLabel);
  compareEquals('local.sidebar.search.input.placeholder', 'Search chats and projects', search?.input?.placeholder);
  compareEquals('local.sidebar.search.input.color', 'rgb(18, 18, 18)', search?.input?.style?.color);
  compareEquals('local.sidebar.search.input.fontSize', '14px', search?.input?.style?.fontSize);
  compareEquals('local.sidebar.search.input.fontWeight', '430', search?.input?.style?.fontWeight);
  compareEquals('local.sidebar.search.input.lineHeight', '19.6px', search?.input?.style?.lineHeight);
  compareEquals('local.sidebar.search.listbox.role', 'listbox', search?.listbox?.role);
  compareEquals('local.sidebar.search.listbox.ariaLabel', 'Search results', search?.listbox?.ariaLabel);
  compareAtLeast('local.sidebar.search.results.count', search?.results?.length ?? 0, 1);
  compareEquals('local.sidebar.search.results.firstSelected', 'true', search?.firstResultSelected);
  compareEquals('local.sidebar.search.results.firstKindConversation', 'conversation', search?.resultKinds?.[0]);
  compareEquals('local.sidebar.search.activeElement.role', 'combobox', search?.activeElement?.role);
  compareEquals('local.sidebar.search.activeElement.ariaLabel', 'Search chats and projects', search?.activeElement?.ariaLabel);
  compareEquals('local.sidebar.search.closeKey.method', 'keyboard-event', search?.closeKey?.method);
  compareEquals('local.sidebar.search.closeKey.key', 'Escape', search?.closeKey?.key);
}

function checkLocalDesktopClosedSidebarEvidence(projectsBrowserSummary, routesModule) {
  const closed = projectsBrowserSummary?.interactions?.projectListVisualMetrics?.base?.sidebarClosed;
  const controls = closed?.controls ?? [];
  const links = closed?.links ?? [];
  const productLinks = closed?.productLinks ?? [];
  const openControl = controls[0];
  const primaryLabels = expectedPrimaryRoutes.map((route) => routesModule.workspaceLabelForRoute(route));
  const productLabels = expectedProductRoutes.map((route) => routesModule.workspaceLabelForRoute(route));

  compareEquals('local.sidebar.closed.workspaceOpen', false, closed?.workspaceOpen);
  compareEquals('local.sidebar.closed.closeClick.method', 'hit-point-mouse-events', closed?.closeClick?.method);
  compareEquals('local.sidebar.closed.openClick.method', 'hit-point-mouse-events', closed?.openClick?.method);
  compareEquals('local.sidebar.closed.navLabel', 'Sidebar', closed?.nav?.ariaLabel);
  compareApprox('local.sidebar.closed.navX', 0, Number(closed?.nav?.rect?.x), 0.25);
  compareApprox('local.sidebar.closed.navY', 0, Number(closed?.nav?.rect?.y), 0.25);
  compareApprox('local.sidebar.closed.navWidth', 48.7917, Number(closed?.nav?.rect?.width), 0.5);
  compareApprox('local.sidebar.closed.navHeight', 876, Number(closed?.nav?.rect?.height), 0.5);
  compareEquals('local.sidebar.closed.navBackground', 'rgb(248, 248, 246)', closed?.nav?.style?.backgroundColor);
  compareEquals('local.sidebar.closed.navBorderIncludesOfficialRightColor', true, String(closed?.nav?.style?.borderColor).includes('rgba(31, 31, 30, 0.15)'));
  compareApprox('local.sidebar.closed.mainX', 48.7917, Number(closed?.main?.rect?.x), 0.5);
  compareEquals('local.sidebar.closed.mobileOpenerHidden', 'none', closed?.mobileOpener?.style?.display);

  compareEquals('local.sidebar.closed.controlLabels', ['Open sidebar'], controls.map((control) => control.ariaLabel));
  checkRect('local.sidebar.closed.controls.openSidebar.rect', expectedOfficialSidebarButtons.closed[0], openControl?.rect, 0.5);
  compareEquals('local.sidebar.closed.controls.openSidebar.color', expectedOfficialSidebarButtons.closed[0].color, openControl?.style?.color);
  compareEquals('local.sidebar.closed.controls.openSidebar.background', 'rgba(0, 0, 0, 0)', openControl?.style?.backgroundColor);
  compareEquals('local.sidebar.closed.controls.openSidebar.radius', '6px', openControl?.style?.borderRadius);
  checkAnthropicIcon('local.sidebar.closed.controls.openSidebar.icon', openControl?.icon, expectedOfficialIconCodepoints.sidebarOpenToggle);

  compareEquals('local.sidebar.closed.primaryRoutes', expectedPrimaryRoutes, links.map((link) => link.dataRoute));
  compareEquals('local.sidebar.closed.primaryLabels', primaryLabels, links.map((link) => link.ariaLabel));
  compareEquals('local.sidebar.closed.primaryHrefs', expectedPrimaryRoutes.map((route) => routesModule.workspaceHrefForRoute(route)), links.map((link) => link.href));
  compareEquals('local.sidebar.closed.primaryTooltips', primaryLabels, links.map((link) => link.dataTooltip));
  compareEquals(
    'local.sidebar.closed.primaryIconSources',
    expectedPrimaryRoutes.map(() => 'anthropicons'),
    links.map((link) => link.icon?.source),
  );
  compareEquals(
    'local.sidebar.closed.primaryRenderedGlyphs',
    expectedPrimaryRoutes.map((route) => expectedOfficialIconCodepoints[route]),
    links.map((link) => link.icon?.renderedCodepoints),
  );
  expectedLocalClosedPrimaryRows.forEach((expected, index) => {
    const link = links[index];
    const key = metricKey(expected.aria);
    checkRect(`local.sidebar.closed.primaryRows.${key}.rect`, expected, link?.rect, 0.75);
    checkOfficialStyle(`local.sidebar.closed.primaryRows.${key}.style`, expected, link?.style);
    checkAnthropicIcon(`local.sidebar.closed.primaryRows.${key}.icon`, link?.icon, expectedOfficialIconCodepoints[expected.route]);
  });
  compareEquals('local.sidebar.closed.activeRoute', 'projects', links.find((link) => link.dataActive === 'true')?.dataRoute);

  compareEquals('local.sidebar.closed.productToggleHidden', 'true', closed?.productToggle?.ariaHidden);
  compareEquals('local.sidebar.closed.productToggleLabel', 'Products', closed?.productToggle?.dataLabel);
  compareEquals('local.sidebar.closed.productRoutes', expectedProductRoutes, productLinks.map((link) => link.dataRoute));
  compareEquals('local.sidebar.closed.productLabels', productLabels, productLinks.map((link) => link.ariaLabel));
  compareEquals('local.sidebar.closed.productHrefs', expectedProductRoutes.map((route) => routesModule.workspaceHrefForRoute(route)), productLinks.map((link) => link.href));
  compareEquals('local.sidebar.closed.productTooltips', productLabels, productLinks.map((link) => link.dataTooltip));
  expectedLocalClosedProductRows.forEach((expected, index) => {
    const link = productLinks[index];
    const key = metricKey(expected.aria);
    checkRect(`local.sidebar.closed.productRows.${key}.rect`, expected, link?.rect, 0.75);
    checkOfficialStyle(`local.sidebar.closed.productRows.${key}.style`, expected, link?.style);
    checkAnthropicIcon(`local.sidebar.closed.productRows.${key}.icon`, link?.icon, expectedOfficialIconCodepoints[expected.route]);
  });

  compareApprox('local.sidebar.closed.profileButton.width', 47.7917, Number(closed?.profileButton?.rect?.width), 0.5);
  compareApprox('local.sidebar.closed.profileButton.height', 64, Number(closed?.profileButton?.rect?.height), 0.5);
  compareEquals('local.sidebar.closed.profileButton.ariaLabel', 'Claude user, Settings', closed?.profileButton?.ariaLabel);
}

function checkLocalExpandedAccountMenuEvidence(projectsBrowserSummary) {
  const base = projectsBrowserSummary?.interactions?.projectListVisualMetrics?.base;
  const shortcuts = base?.sidebarProjectShortcuts;
  const accountMenu = base?.sidebarAccountMenu;
  compareEquals('local.sidebar.openedShortcuts.allProjects', 'All projects', shortcuts?.allProjects?.text);
  compareEquals('local.sidebar.openedShortcuts.nonEmptyProjectRows', true, Number(shortcuts?.projectRowCount ?? 0) >= 1);
  compareEquals('local.sidebar.accountMenu.role', 'menu', accountMenu?.menu?.role);
  compareEquals('local.sidebar.accountMenu.openClick.method', 'hit-point-mouse-events', accountMenu?.accountMenuOpenClick?.method);
  compareEquals('local.sidebar.accountMenu.reopenClick.method', 'hit-point-mouse-events', accountMenu?.accountMenuReopenClick?.method);
  compareEquals(
    'local.sidebar.accountMenu.itemIds',
    ['settings', 'language', 'help', 'plans', 'apps', 'learn-more', 'logout'],
    (accountMenu?.items ?? []).map((item) => item.id),
  );
  compareEquals(
    'local.sidebar.accountMenu.itemLabels',
    ['Settings', 'Language', 'Get help', 'View all plans', 'Get apps and extensions', 'Learn more', 'Log out'],
    (accountMenu?.items ?? []).map((item) => item.label),
  );
  compareEquals('local.sidebar.accountMenu.helpTargetBlank', '_blank', accountMenu?.items?.find((item) => item.id === 'help')?.target);
  compareEquals('local.sidebar.accountMenu.learnMoreTargetBlank', '_blank', accountMenu?.items?.find((item) => item.id === 'learn-more')?.target);
  compareEquals('local.sidebar.accountMenu.settingsOpensDialog', 'Settings', accountMenu?.settingsFromAccountMenu?.dialog?.ariaLabel);
  compareEquals('local.sidebar.accountMenu.settingsActiveSection', 'general', accountMenu?.settingsFromAccountMenu?.activeSection);
  compareEquals('local.sidebar.accountMenu.settingsClick.method', 'hit-point-mouse-events', accountMenu?.settingsFromAccountMenu?.settingsClick?.method);
  compareEquals('local.sidebar.accountMenu.settingsCloseClick.method', 'hit-point-mouse-events', accountMenu?.settingsFromAccountMenu?.closeClick?.method);
  compareEquals('local.sidebar.accountMenu.logoutClick.method', 'hit-point-mouse-events', accountMenu?.logoutClick?.method);
  compareEquals('local.sidebar.accountMenu.logoutReceiptTitle', 'Log out of all devices', accountMenu?.logoutActionResult?.text?.includes('Log out of all devices') ? 'Log out of all devices' : null);
  compareEquals(
    'local.sidebar.accountMenu.logoutOfficialActionPost',
    true,
    (accountMenu?.logoutActionFetchEvents ?? []).some(
      (event) =>
        event.method === 'POST' &&
        /\/api\/organizations\/[^/]+\/settings\/actions$/.test(event.path ?? '') &&
        event.requestBody?.action === 'logout-all-devices' &&
        event.responseAction === 'logout-all-devices' &&
        event.responseStatus === 'complete',
    ),
  );
}

function checkLocalMobileSidebarDrawerEvidence(projectsBrowserSummary) {
  const drawer = projectsBrowserSummary?.interactions?.projectViewportMatrix?.['mobile-390x844']?.list?.mobileSidebarDrawer;
  compareEquals('local.sidebar.mobileDrawer.before.workspaceClosed', false, drawer?.before?.workspaceOpen);
  compareEquals('local.sidebar.mobileDrawer.before.navHidden', 'true', drawer?.before?.nav?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.before.navInert', true, drawer?.before?.nav?.inert);
  compareEquals('local.sidebar.mobileDrawer.before.mainInteractive', false, drawer?.before?.main?.inert);
  compareEquals('local.sidebar.mobileDrawer.before.mainAriaVisible', null, drawer?.before?.main?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.openerClick.method', 'hit-point-mouse-events', drawer?.openerClick?.method);
  compareEquals('local.sidebar.mobileDrawer.open.workspaceOpen', true, drawer?.open?.workspaceOpen);
  compareEquals('local.sidebar.mobileDrawer.open.navVisible', null, drawer?.open?.nav?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.open.navInteractive', false, drawer?.open?.nav?.inert);
  compareEquals('local.sidebar.mobileDrawer.open.mainInert', true, drawer?.open?.main?.inert);
  compareEquals('local.sidebar.mobileDrawer.open.mainAriaHidden', 'true', drawer?.open?.main?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.open.mainCoveredMarker', 'true', drawer?.open?.main?.dataMobileDrawerCovered);
  compareEquals('local.sidebar.mobileDrawer.open.mainPointerEvents', 'none', drawer?.open?.main?.style?.pointerEvents);
  compareEquals('local.sidebar.mobileDrawer.open.focusWithinDrawer', true, drawer?.open?.activeElement?.withinSidebar);
  compareEquals('local.sidebar.mobileDrawer.open.focusOutsideMain', false, drawer?.open?.activeElement?.withinMain);
  compareEquals('local.sidebar.mobileDrawer.open.focusLabel', 'Search', drawer?.open?.activeElement?.ariaLabel);
  compareEquals('local.sidebar.mobileDrawer.open.scrimLabel', 'Close sidebar', drawer?.open?.scrim?.ariaLabel);
  compareEquals('local.sidebar.mobileDrawer.open.scrimLayer', '110', drawer?.open?.scrim?.style?.zIndex);
  compareEquals('local.sidebar.mobileDrawer.open.drawerLayer', '111', drawer?.open?.nav?.style?.zIndex);
  compareEquals('local.sidebar.mobileDrawer.scrimClick.method', 'hit-point-mouse-events', drawer?.scrimClick?.method);
  compareEquals('local.sidebar.mobileDrawer.afterClose.workspaceClosed', false, drawer?.afterClose?.workspaceOpen);
  compareEquals('local.sidebar.mobileDrawer.afterClose.navHidden', 'true', drawer?.afterClose?.nav?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.afterClose.navInert', true, drawer?.afterClose?.nav?.inert);
  compareEquals('local.sidebar.mobileDrawer.afterClose.mainInteractive', false, drawer?.afterClose?.main?.inert);
  compareEquals('local.sidebar.mobileDrawer.afterClose.mainAriaVisible', null, drawer?.afterClose?.main?.ariaHidden);
  compareEquals('local.sidebar.mobileDrawer.afterClose.mainCoveredMarkerCleared', null, drawer?.afterClose?.main?.dataMobileDrawerCovered);
  compareEquals('local.sidebar.mobileDrawer.afterClose.focusOnOpener', true, drawer?.afterClose?.activeElement?.withinOpener);
  compareEquals('local.sidebar.mobileDrawer.afterClose.focusLabel', 'Open sidebar', drawer?.afterClose?.activeElement?.ariaLabel);
}

function checkSidebarHitPointCoordinates(projectsBrowserSummary) {
  const base = projectsBrowserSummary?.interactions?.projectListVisualMetrics?.base;
  const hitPoints = [];
  collectHitPoints(base?.sidebarAccountMenu, 'local.sidebar.accountMenu', hitPoints);
  compareEquals('local.sidebar.hitPointCoordinates.count', 5, hitPoints.length);
  for (const hitPoint of hitPoints) {
    compareAtLeast(`${hitPoint.path}.xWithinViewport`, hitPoint.value?.x, 0);
    compareAtLeast(`${hitPoint.path}.yWithinViewport`, hitPoint.value?.y, 0);
  }
}

function collectHitPoints(value, pathName, hits) {
  if (!value || typeof value !== 'object') return;
  if (value.method === 'hit-point-mouse-events') {
    hits.push({ path: pathName, value });
  }
  for (const [key, child] of Object.entries(value)) {
    collectHitPoints(child, `${pathName}.${key}`, hits);
  }
}

function checkRouteMeta({
  workspaceRouteMeta,
  workspacePrimaryRoutes,
  workspaceProductRoutes,
  workspaceRoutesForSidebarSection,
  workspaceRouteEnabledByCapabilities,
  workspaceRouteFromPath,
  workspaceCustomizeViewFromPath,
  workspaceHrefForCustomizeView,
  workspaceMobileSidebarMediaQuery,
  workspaceProjectDetailExpandedMinWidth,
  workspaceSidebarCanPersistPreference,
  workspaceShouldCollapseSidebar,
  workspaceShouldForceClosedSidebar,
  workspaceResolveSidebarOpen,
}) {
  compareEquals('routes.primary.order', expectedPrimaryRoutes, workspacePrimaryRoutes);
  compareEquals('routes.product.order', expectedProductRoutes, workspaceProductRoutes);
  compareEquals('routes.primary.helperOrder', expectedPrimaryRoutes, workspaceRoutesForSidebarSection('primary'));
  compareEquals('routes.product.helperOrder', expectedProductRoutes, workspaceRoutesForSidebarSection('product'));

  for (const route of expectedPrimaryRoutes) {
    compareEquals(`routes.${route}.section`, 'primary', workspaceRouteMeta[route]?.sidebarSection);
    compareEquals(`routes.${route}.officialGlyph`, expectedOfficialGlyphs[route], escapeGlyph(workspaceRouteMeta[route]?.sidebarIconGlyph));
  }
  for (const route of expectedProductRoutes) {
    compareEquals(`routes.${route}.section`, 'product', workspaceRouteMeta[route]?.sidebarSection);
    compareEquals(`routes.${route}.officialGlyph`, expectedOfficialGlyphs[route], escapeGlyph(workspaceRouteMeta[route]?.sidebarIconGlyph));
  }

  compareEquals('routes.artifacts.capability', 'artifacts', workspaceRouteMeta.artifacts?.requiredCapability);
  compareEquals('routes.code.capability', 'code', workspaceRouteMeta.code?.requiredCapability);
  compareEquals('routes.design.capability', 'design', workspaceRouteMeta.design?.requiredCapability);

  const enabledProductCapabilities = { artifacts: true, code: true, design: true };
  compareEquals(
    'routes.enabledWithOfficialObservedProducts',
    [...expectedPrimaryRoutes, ...expectedProductRoutes],
    [...expectedPrimaryRoutes, ...expectedProductRoutes].filter((route) => workspaceRouteEnabledByCapabilities(route, enabledProductCapabilities)),
  );

  const disabledProductCapabilities = { artifacts: true, code: false, design: false };
  compareEquals(
    'routes.enabledWithDeferredProducts',
    ['new', 'chats', 'projects', 'artifacts', 'customize'],
    [...expectedPrimaryRoutes, ...expectedProductRoutes].filter((route) => workspaceRouteEnabledByCapabilities(route, disabledProductCapabilities)),
  );

  const artifactsDisabledCapabilities = { artifacts: false, code: false, design: false };
  compareEquals(
    'routes.enabledWithoutArtifacts',
    ['new', 'chats', 'projects', 'customize'],
    [...expectedPrimaryRoutes, ...expectedProductRoutes].filter((route) => workspaceRouteEnabledByCapabilities(route, artifactsDisabledCapabilities)),
  );
  compareEquals('routes.sidebar.newDesktopDefaultsOpen', true, workspaceResolveSidebarOpen({ route: 'new', viewportWidth: 1707 }));
  compareEquals('routes.sidebar.projectsListMatchesOfficialExpanded', true, workspaceResolveSidebarOpen({ route: 'projects', viewportWidth: 1707 }));
  compareEquals(
    'routes.sidebar.projectDetailShouldNotCollapseWithOfficialDetailEvidence',
    false,
    workspaceShouldCollapseSidebar('projects', { activeProjectId: 'proj-evidence-review' }),
  );
  compareEquals(
    'routes.sidebar.projectDetailMatchesOfficialExpanded',
    true,
    workspaceResolveSidebarOpen({ route: 'projects', viewportWidth: 1707, activeProjectId: 'proj-evidence-review' }),
  );
  compareEquals('routes.sidebar.projectDetailExpandedMinWidth', 1500, workspaceProjectDetailExpandedMinWidth);
  compareEquals(
    'routes.sidebar.projectDetailResponsiveForcedClosed',
    true,
    workspaceShouldForceClosedSidebar('projects', 1440, { activeProjectId: 'proj-evidence-review' }),
  );
  compareEquals(
    'routes.sidebar.projectDetailResponsiveCollapsed',
    false,
    workspaceResolveSidebarOpen({ route: 'projects', viewportWidth: 1440, activeProjectId: 'proj-evidence-review' }),
  );
  compareEquals(
    'routes.sidebar.projectDetailResponsiveNoPreferencePersist',
    false,
    workspaceSidebarCanPersistPreference(1440, 'projects', { activeProjectId: 'proj-evidence-review' }),
  );
  compareEquals('routes.sidebar.customizeCollapsed', false, workspaceResolveSidebarOpen({ route: 'customize', viewportWidth: 1707 }));
  compareEquals('routes.sidebar.mobileClosed', false, workspaceResolveSidebarOpen({ route: 'new', viewportWidth: 390 }));
  compareEquals('routes.path.projects.segmentExact', 'projects', workspaceRouteFromPath('/projects'));
  compareEquals('routes.path.projectDetail.segmentPrefix', 'projects', workspaceRouteFromPath('/project/proj-evidence-review'));
  compareEquals('routes.path.projectsNoOvermatch', 'new', workspaceRouteFromPath('/projects-old'));
  compareEquals('routes.path.customizeNoOvermatch', 'new', workspaceRouteFromPath('/customized'));
  compareEquals('routes.path.codeNoOvermatch', 'new', workspaceRouteFromPath('/codex'));
  compareEquals('routes.path.chatSegmentPrefix', 'chats', workspaceRouteFromPath('/chat/conv-evidence'));
  compareEquals('routes.path.chatNoOvermatch', 'new', workspaceRouteFromPath('/chatty/conv-evidence'));
  compareEquals('routes.customize.href.skills', '/customize/skills', workspaceHrefForCustomizeView('skills'));
  compareEquals('routes.customize.href.connectors', '/customize/connectors', workspaceHrefForCustomizeView('connectors'));
  compareEquals('routes.customize.path.skills', 'skills', workspaceCustomizeViewFromPath('/customize/skills'));
  compareEquals('routes.customize.path.connectors', 'connectors', workspaceCustomizeViewFromPath('/customize/connectors'));
  compareEquals('routes.mobileSidebar.mediaQuery', '(max-width: 760px)', workspaceMobileSidebarMediaQuery);
}

function checkStyleTokens(styles, tokenSource) {
  compareEquals(
    'styles.sidebar.evidenceComment',
    true,
    styles.includes('Official Claude Web sidebar evidence, 2026-06-23') && styles.includes('collapsed 48.7917px') && styles.includes('authenticated sample 287.33px'),
  );
  compareEquals('styles.sidebar.openWidth', '288px', cssVariable(styles, '--_aui-sidebar-open-width'));
  compareApprox('styles.sidebar.collapsedWidth', 49, cssNumber(cssVariable(styles, '--_aui-sidebar-collapsed-width')), 0.25);
  compareEquals('tokens.sidebar.background', true, tokenSource.includes("bg: '#f8f8f6'"));
  compareEquals('tokens.sidebar.border', true, tokenSource.includes("border: 'rgba(31, 31, 30, 0.15)'"));
  compareEquals('tokens.sidebar.control', true, tokenSource.includes("control: '#52514e'"));
  compareEquals('styles.sidebar.mobileOpenerLayer', '45', cssVariable(styles, '--_aui-sidebar-mobile-opener-layer'));
  compareEquals('styles.sidebar.mobileScrimLayer', '110', cssVariable(styles, '--_aui-sidebar-mobile-scrim-layer'));
  compareEquals('styles.sidebar.mobileDrawerLayer', '111', cssVariable(styles, '--_aui-sidebar-mobile-drawer-layer'));
  compareEquals('styles.sidebar.mobileCoveredMainPointerEvents', 'none', cssPropertyForSelector(styles, '.aui-workspace-main[data-mobile-drawer-covered="true"]', 'pointer-events'));
  compareEquals('styles.sidebar.groupByButtonWidth', '24px', cssPropertyForSelector(styles, '.aui-side-recent-header button', 'width'));
  compareEquals('styles.sidebar.groupByButtonHeight', '24px', cssPropertyForSelector(styles, '.aui-side-recent-header button', 'height'));
  compareEquals('styles.sidebar.groupByButtonRadius', '6px', cssPropertyForSelector(styles, '.aui-side-recent-header button', 'border-radius'));
  compareEquals('styles.sidebar.groupByButtonColor', 'var(--aui-sidebar-muted)', cssPropertyForSelector(styles, '.aui-side-recent-header button', 'color'));
  compareEquals('styles.sidebar.groupByIconWidth', '14px', cssPropertyForSelector(styles, '.aui-side-recent-header .aui-sidebar-route-icon', 'width'));
  compareEquals('styles.sidebar.groupByIconHeight', '14px', cssPropertyForSelector(styles, '.aui-side-recent-header .aui-sidebar-route-icon', 'height'));
  compareEquals(
    'styles.sidebar.mobileDrawerCoversChatTopbar',
    true,
    cssNumber(cssVariable(styles, '--_aui-sidebar-mobile-scrim-layer')) > cssZIndexForSelector(styles, '.aui-chat-detail-topbar') &&
      cssNumber(cssVariable(styles, '--_aui-sidebar-mobile-drawer-layer')) > cssNumber(cssVariable(styles, '--_aui-sidebar-mobile-scrim-layer')),
  );
  compareEquals(
    'styles.sidebar.anthropiconsFontFace',
    true,
    styles.includes('font-family: "Anthropicons-Variable"') &&
      styles.includes('../assets/fonts/c0f671921-BBxv-EyX.woff2') &&
      !/url\(["']?\/fonts\/c0f671921-BBxv-EyX\.woff2/.test(styles) &&
      styles.includes('unicode-range: U+E000-E122'),
  );
  compareEquals('styles.sidebar.actionButtonFontSize', '13px', cssPropertyForSelector(styles, '.aui-side-icon', 'font-size'));
  compareEquals('styles.sidebar.actionButtonFontWeight', '550', cssPropertyForSelector(styles, '.aui-side-icon', 'font-weight'));
  compareEquals('styles.sidebar.actionButtonLineHeight', '20px', cssPropertyForSelector(styles, '.aui-side-icon', 'line-height'));
  compareEquals('styles.sidebar.topActionButtonColor', 'var(--aui-sidebar-control)', cssPropertyForSelector(styles, '.aui-side-top .aui-side-icon', 'color'));
  compareEquals(
    'styles.sidebar.actionButtonBorderColor',
    'var(--aui-color-divider-subtle)',
    cssPropertyForSelector(styles, '.aui-side-icon', 'border-color'),
  );
  compareEquals('styles.sidebar.primaryRowBorderColor', 'transparent', cssPropertyForSelector(styles, '.aui-side-link', 'border-color'));
  compareEquals('styles.sidebar.primaryFirstRowWidth', '271.333px', cssPropertyForSelector(styles, '.aui-side-list > .aui-side-link:first-child', 'width'));
  compareEquals(
    'styles.sidebar.primaryLaterRowWidth',
    '261.333px',
    cssPropertyForSelector(styles, '.aui-workspace.is-sidebar-open .aui-side-list > .aui-side-link:not(:first-child)', 'width'),
  );
  compareEquals('styles.sidebar.searchDialogTop', '26.443%', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'top'));
  compareEquals('styles.sidebar.searchDialogWidth', 'min(638.4px, calc(100vw - 40px))', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'width'));
  compareEquals('styles.sidebar.searchDialogMaxHeight', 'min(480.532px, calc(100vh - 64px))', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'max-height'));
  compareEquals('styles.sidebar.searchDialogBorder', '1px solid var(--aui-color-overlay-border)', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'border'));
  compareEquals('styles.sidebar.searchDialogRadius', '12px', cssPropertyForSelector(styles, '.aui-sidebar-search-dialog', 'border-radius'));
  compareEquals('styles.sidebar.searchFieldMinHeight', '71.4px', cssPropertyForSelector(styles, '.aui-sidebar-search-field', 'min-height'));
  compareEquals('styles.sidebar.searchInputFontSize', '14px', cssPropertyForSelector(styles, '.aui-sidebar-search-field textarea', 'font-size'));
  compareEquals('styles.sidebar.searchInputFontWeight', '430', cssPropertyForSelector(styles, '.aui-sidebar-search-field textarea', 'font-weight'));
  compareEquals('styles.sidebar.searchInputLineHeight', '19.6px', cssPropertyForSelector(styles, '.aui-sidebar-search-field textarea', 'line-height'));
  compareEquals(
    'styles.sidebar.mobileMainGridColumnReset',
    '1',
    cssPropertyForSelectorInMedia(styles, '(max-width: 760px)', '.aui-workspace-main', 'grid-column'),
  );
  for (const selector of ['.aui-side-link', '.aui-side-icon', '.aui-profile-button', '.aui-mobile-sidebar-opener']) {
    compareEquals(`styles.sidebar.focusVisible.${selector}.outline`, true, cssFocusVisibleSelectorHasOutline(styles, selector));
  }
}

function checkSidebarImplementation(assistantWorkspace, workspacePage, styles, protocol) {
  const mobileDrawerBranchMatch = workspacePage.match(/if\s*\(!workspaceSidebarDefaultOpen\(viewportWidth\)\)\s*\{\s*setSidebarOpen\(open\);\s*return;\s*\}/);
  const mobileDrawerBranchIndex = mobileDrawerBranchMatch?.index ?? -1;
  const sidebarResolverIndex = workspacePage.indexOf('const nextOpen = workspaceResolveSidebarOpen({');
  const mobileDrawerBranch = mobileDrawerBranchIndex >= 0 && sidebarResolverIndex > mobileDrawerBranchIndex;

  compareEquals('implementation.primaryNav.fromRouteSource', true, assistantWorkspace.includes('workspacePrimaryRoutes.map'));
  compareEquals('implementation.productNav.fromRouteSource', true, assistantWorkspace.includes('workspaceProductRoutes.map'));
  compareEquals(
    'implementation.productNav.renderedOnlyWhenCollapsed',
    true,
    assistantWorkspace.includes('{!sidebarOpen && enabledProductNav.length ? (') &&
      !assistantWorkspace.includes('{sidebarOpen && enabledProductNav.length ? (') &&
      !assistantWorkspace.includes('sidebarOpen && enabledProductNav.map'),
  );
  compareEquals(
    'implementation.nav.filtersCapabilities',
    true,
    assistantWorkspace.includes('primaryNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities))') &&
      assistantWorkspace.includes('productNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities))'),
  );
  compareEquals('implementation.nav.dataRouteMarkers', true, (assistantWorkspace.match(/data-route=\{route\}/g) ?? []).length >= 2);
  compareEquals('implementation.icon.routeGlyphsFromRouteMeta', true, assistantWorkspace.includes('workspaceRouteMeta.new.sidebarIconGlyph') && assistantWorkspace.includes('workspaceRouteMeta.design.sidebarIconGlyph'));
  compareEquals('implementation.icon.openSidebar.officialDoubleGlyph', true, assistantWorkspace.includes("sidebarOpenToggle: {") && assistantWorkspace.includes("glyph: '\\uE0DD\\uE0DF'"));
  compareEquals('implementation.icon.openSidebar.usedInClosedState', true, assistantWorkspace.includes('spec={sidebarOpen ? sidebarActionIcons.sidebarToggle : sidebarActionIcons.sidebarOpenToggle}'));
  compareEquals('implementation.icon.groupBy.officialGlyph', true, assistantWorkspace.includes("groupBy: { fallback: SlidersHorizontal, glyph: '\\uE070'") && assistantWorkspace.includes('spec={sidebarActionIcons.groupBy}'));
  compareEquals(
    'implementation.icon.exposesCodepointEvidence',
    true,
    assistantWorkspace.includes('data-icon-codepoints={glyphCodepoints}') && assistantWorkspace.includes('data-icon-source={canUseGlyph ?'),
  );
  compareEquals(
    'implementation.icon.explicitAnthropiconsLoad',
    true,
    assistantWorkspace.includes('fontFaceSet.load') && assistantWorkspace.includes('20px "Anthropicons-Variable"') && assistantWorkspace.includes("'\\uE039'"),
  );
  compareEquals('implementation.recentMenu.sharedSource', true, assistantWorkspace.includes("conversationMenuItemsForContext('sidebar-recent')"));
  compareEquals('implementation.accountMenu.dataDriven', true, assistantWorkspace.includes('sidebarAccountMenuItems') && assistantWorkspace.includes('renderSidebarAccountMenuItem'));
  compareEquals('implementation.accountMenu.closesWithSidebar', true, assistantWorkspace.includes('setAccountMenuOpen(false);') && assistantWorkspace.includes('[sidebarOpen]'));
  compareEquals(
    'implementation.shortcuts.newChatOfficialO',
    true,
    assistantWorkspace.includes("event.shiftKey && event.key.toLowerCase() === 'o'") && assistantWorkspace.includes("onRouteChange('new')"),
  );
  compareEquals(
    'implementation.shortcuts.settingsOfficialComma',
    true,
    assistantWorkspace.includes("event.shiftKey && (event.key === ',' || event.code === 'Comma')") &&
      assistantWorkspace.includes("onSettingsModalChange(true, 'general')"),
  );
  compareEquals('implementation.shortcuts.noNewChatNConflict', false, assistantWorkspace.includes("event.key.toLowerCase() === 'n'"));
  compareEquals(
    'implementation.searchDialog.singleState',
    true,
    assistantWorkspace.includes('const [sidebarSearchOpen, setSidebarSearchOpen] = useState(false);') &&
      assistantWorkspace.includes('searchDialogOpen={sidebarSearchOpen}') &&
      assistantWorkspace.includes('onSearchDialogOpenChange={setSidebarSearchOpen}'),
  );
  compareEquals(
    'implementation.searchDialog.officialCombobox',
    true,
    assistantWorkspace.includes('function SidebarSearchDialog') &&
      assistantWorkspace.includes('aria-label={text.workspace.sidebarSearchLabel}') &&
      assistantWorkspace.includes('placeholder={text.workspace.sidebarSearchLabel}') &&
      assistantWorkspace.includes('role="combobox"') &&
      assistantWorkspace.includes('role="listbox"'),
  );
  compareEquals(
    'implementation.productCapabilities.defaultEnabled',
    true,
    protocol.includes('export const defaultSessionCapabilities: SessionCapabilities = {') &&
      protocol.includes('code: true,') &&
      protocol.includes('design: true,') &&
      workspacePage.includes('const capabilities = workspace?.session.capabilities ?? workspaceUi.workspaceDefaultSessionCapabilities;'),
  );
  compareEquals('implementation.sidebarOpen.desktopForcedCollapseUsesResolver', true, workspacePage.includes('const nextOpen = workspaceResolveSidebarOpen({'));
  compareEquals('implementation.sidebarOpen.mobileDrawerRemainsTemporary', true, mobileDrawerBranch);
  compareEquals(
    'implementation.customizeView.segmentAware',
    true,
    workspacePage.includes('function customizeViewFromPath(pathname: string): WorkspaceCustomizeView') && workspacePage.includes('return workspaceCustomizeViewFromPath(pathname);'),
  );
  compareEquals(
    'implementation.customizeView.hrefsSingleSource',
    true,
    assistantWorkspace.includes('workspaceHrefForCustomizeView') &&
      !assistantWorkspace.includes("'/customize/connectors'") &&
      !assistantWorkspace.includes("'/customize/skills'") &&
      !assistantWorkspace.includes('`/customize/${'),
  );
  compareEquals('implementation.mobile.drawerOpener', true, assistantWorkspace.includes('aui-mobile-sidebar-opener'));
  compareEquals('implementation.mobile.scrimStartsAfterDrawer', true, styles.includes('left: min(var(--_aui-sidebar-open-width), 86vw)'));
  compareEquals(
    'implementation.mobile.drawerModeSingleSource',
    true,
    assistantWorkspace.includes('const isMobileSidebarMode = useMobileSidebarMode();') &&
      assistantWorkspace.includes('const effectiveSidebarOpen = isIncognito ? false : sidebarOpen;') &&
      assistantWorkspace.includes('const mobileDrawerCoveringMain = useWorkspaceMobileSidebarFocus({') &&
      assistantWorkspace.includes('return isMobileSidebarMode && effectiveSidebarOpen;') &&
      assistantWorkspace.includes('isMobileSidebarMode={isMobileSidebarMode}') &&
      assistantWorkspace.includes('isMobileSidebarMode: boolean;'),
  );
  compareEquals(
    'implementation.mobile.openDrawerInertsMain',
    true,
    assistantWorkspace.includes("aria-hidden={mobileDrawerCoveringMain ? 'true' : undefined}") &&
      assistantWorkspace.includes("data-mobile-drawer-covered={mobileDrawerCoveringMain ? 'true' : undefined}") &&
      assistantWorkspace.includes('inert={mobileDrawerCoveringMain}'),
  );
  compareEquals(
    'implementation.mobile.drawerFocusLifecycle',
    true,
    assistantWorkspace.includes('mobileSidebarPriorFocusRef') &&
      assistantWorkspace.includes("document.querySelector<HTMLElement>('.aui-mobile-sidebar-opener')?.focus()") &&
      assistantWorkspace.includes("'.aui-side-nav button:not([disabled]), .aui-side-nav a[href]"),
  );
  compareEquals(
    'implementation.mobile.hiddenSidebarUsesInert',
    true,
    assistantWorkspace.includes('const mobileSidebarHidden = isMobileSidebarMode && !sidebarOpen') &&
      assistantWorkspace.includes("aria-hidden={mobileSidebarHidden ? 'true' : undefined}") &&
      assistantWorkspace.includes("data-mobile-hidden={mobileSidebarHidden ? 'true' : undefined}") &&
      assistantWorkspace.includes('inert={mobileSidebarHidden}'),
  );
  compareEquals(
    'implementation.mobile.hiddenSidebarUsesMobileMedia',
    true,
    assistantWorkspace.includes('workspaceMobileSidebarMediaQuery') &&
      assistantWorkspace.includes('window.matchMedia(workspaceMobileSidebarMediaQuery)') &&
      assistantWorkspace.includes("useState(() =>\n    typeof window === 'undefined' ? false : window.matchMedia(workspaceMobileSidebarMediaQuery).matches"),
  );
  compareEquals(
    'implementation.sidebar.projectGroupingReceivesNames',
    true,
    workspacePage.includes('const projectNameById = projectNameMap([...sidebarProjects, ...projects, ...archivedProjects]);') &&
      workspacePage.includes('projectName: conversation.projectId ? projectNameById.get(conversation.projectId) : undefined') &&
      assistantWorkspace.includes("return { id: 'project:none', label: text.workspace.groupNoProject };") &&
      assistantWorkspace.includes("id: item.projectId ? `project:${item.projectId}` : `project-name:${projectName}`"),
  );
  compareEquals(
    'implementation.mobile.drawerLayersUseTokens',
    true,
    styles.includes('z-index: var(--_aui-sidebar-mobile-scrim-layer)') &&
      styles.includes('z-index: var(--_aui-sidebar-mobile-drawer-layer)') &&
      styles.includes('.aui-side-nav[data-mobile-hidden="true"]'),
  );
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readCssWithImports(filePath, seen = new Set()) {
  const normalizedPath = path.resolve(filePath);
  if (seen.has(normalizedPath)) return '';
  seen.add(normalizedPath);

  const source = await readFile(normalizedPath, 'utf8');
  const chunks = [];
  let offset = 0;
  const importPattern = /@import\s+["']([^"']+)["'];/g;
  for (const match of source.matchAll(importPattern)) {
    chunks.push(source.slice(offset, match.index));
    chunks.push(await readCssWithImports(path.resolve(path.dirname(normalizedPath), match[1]), seen));
    offset = match.index + match[0].length;
  }
  chunks.push(source.slice(offset));
  return chunks.join('\n');
}

async function readNdjson(filePath) {
  return (await readFile(filePath, 'utf8'))
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));
}

function cssVariable(source, name) {
  const match = source.match(new RegExp(`${escapeRegExp(name)}\\s*:\\s*([^;]+);`));
  return match?.[1].trim();
}

function cssNumber(value) {
  return Number.parseFloat(String(value ?? '').replace(/px$/, ''));
}

function cssZIndexForSelector(source, selector) {
  const match = source.match(new RegExp(`${escapeRegExp(selector)}\\s*\\{[\\s\\S]*?z-index:\\s*([\\d.]+)`));
  return Number.parseFloat(match?.[1] ?? 'NaN');
}

function cssPropertyForSelector(source, selector, property) {
  const block = source.match(new RegExp(`(?:^|\\n)\\s*${escapeRegExp(selector)}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
  const match = block.match(new RegExp(`(?:^|\\n|;)\\s*${escapeRegExp(property)}\\s*:\\s*([^;]+);`));
  return match?.[1].trim();
}

function cssPropertyForSelectorInMedia(source, mediaQuery, selector, property) {
  const match = source.match(
    new RegExp(
      `@media\\s+${escapeRegExp(mediaQuery)}\\s*\\{[\\s\\S]*?${escapeRegExp(selector)}\\s*\\{([\\s\\S]*?)\\}`,
    ),
  );
  const block = match?.[1] ?? '';
  return block.match(new RegExp(`(?:^|\\n|;)\\s*${escapeRegExp(property)}\\s*:\\s*([^;]+);`))?.[1].trim();
}

function cssFocusVisibleSelectorHasOutline(source, selector) {
  const match = source.match(new RegExp(`${escapeRegExp(selector)}:focus-visible[\\s\\S]*?\\{([\\s\\S]*?)\\}`));
  const block = match?.[1] ?? '';
  return /(?:^|\n|;)\s*outline\s*:/.test(block);
}

function escapeGlyph(value) {
  if (typeof value !== 'string') return value;
  return [...value].map((char) => `\\u${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join('');
}

function metricKey(label) {
  return String(label)
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase())
    .replace(/^[A-Z]/, (char) => char.toLowerCase());
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareApprox(name, expected, actual, tolerance) {
  checks.push({ name, ok: Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, expected, actual, tolerance });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number.isFinite(actual) && actual >= minimum, expected: `>= ${minimum}`, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
