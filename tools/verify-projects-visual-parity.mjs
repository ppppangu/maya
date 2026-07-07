import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceMobileSidebarMaxWidth } from '@maya/assistant-ui/routes';
import { hasValidEventSlice, submitFlowEvents } from './browser-summary-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const officialDetailPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '059-official-project-detail-layout-protocol',
  'record.json',
);
const officialDetailActionsPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '070-official-project-detail-actions-protocol',
  'record.json',
);
const officialAddContextPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '071-official-project-add-context-deep-actions',
  'record.json',
);
const officialCustomConnectorPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '073-official-project-custom-connector-modal',
  'record.json',
);
const officialCustomConnectorValidationPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '074-official-project-custom-connector-field-validation',
  'record.json',
);
const officialCustomConnectorAdvancedPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '075-official-project-custom-connector-advanced-toggle',
  'record.json',
);
const officialCreatePath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '058-official-project-create-dialog-layout',
  'record.json',
);
const officialSearchEmptyPath = path.join(
  workspace,
  '.sessions',
  '2026-06-18-assistant-web-replication',
  'evidence',
  'official-web',
  '072-official-projects-search-empty-state',
  'record.json',
);
const officialChromeProjectsDomPath = path.join(
  workspace,
  '.sessions',
  '2026-06-23-claude-projects-chrome-official',
  'official-projects-dom-summary.json',
);
const officialChromeProjectsNetworkPath = path.join(
  workspace,
  '.sessions',
  '2026-06-23-claude-projects-chrome-official',
  'official-projects-network-summary.json',
);
const officialChromeProjectsScreenshotPath = path.join(
  workspace,
  '.sessions',
  '2026-06-23-claude-projects-chrome-official',
  'official-projects-chrome-viewport.png',
);
const officialChromeProjectsScreenshotProvenancePath = path.join(
  workspace,
  '.sessions',
  '2026-06-23-claude-projects-chrome-official',
  'screenshot-provenance.json',
);
const localSummaryPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'projects-list-detail',
  'browser-smoke-summary.json',
);
const officialLiveProjectsPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-cloudflare-blocked',
);
const officialLiveProjectsRouteBoundaryPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-login-boundary-2026-06-23',
);
const officialLiveProjectsChromeAuthenticatedPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-chrome-authenticated-2026-06-23',
);
const officialLiveProjectsChromeInteractionsPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-chrome-interactions-2026-06-23',
);
const officialLiveProjectsDetailChromePath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-chrome-2026-06-23',
);
const officialLiveProjectsDetailInteractionsChromePath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-interactions-chrome-2026-06-23',
);
const officialLiveProjectsDetailModelMenuChromePath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-model-menu-chrome-2026-06-24',
);
const officialLiveProjectsDetailEffortMenuChromePath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-effort-menu-chrome-2026-06-24',
);
const assistantWorkspacePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const newChatSurfacePaths = [
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'NewChatSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ChatComposerAttachments.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'NewChatComposerPanel.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ChatComposerFooter.tsx'),
];
const projectSurfacePaths = [
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListRow.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailHeader.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailComposer.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectChatPanel.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSidePanel.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailDialogs.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDialogs.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAccessDialog.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAddContextMenu.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectGitHubDialog.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectKnowledgeCaptureController.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectVoiceSettingsMenu.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledge.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledgeCapture.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectDetailModel.ts'),
];
const customizeSurfacePaths = [
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizeSurfaces.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizeOverviewSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'SkillsSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ConnectorsSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizePersonalPluginsPanel.tsx'),
];
const projectDirectoryDialogPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'directory', 'ProjectDirectoryDialog.tsx');
const projectCustomConnectorDialogPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'directory', 'ProjectCustomConnectorDialog.tsx');
const sharedComposerPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'chat', 'SharedClaudeComposer.tsx');
const modelMenuPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ModelMenu.tsx');
const stylesPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'styles.css');

const rectTolerance = Number(process.env.PROJECTS_VISUAL_RECT_TOLERANCE ?? 2.25);
const typographyTolerance = Number(process.env.PROJECTS_VISUAL_TYPE_TOLERANCE ?? 0.25);
const checks = [];

const officialDetail = await readJson(officialDetailPath);
const officialDetailActions = await readJson(officialDetailActionsPath);
const officialAddContext = await readJson(officialAddContextPath);
const officialCustomConnector = await readJson(officialCustomConnectorPath);
const officialCustomConnectorValidation = await readJson(officialCustomConnectorValidationPath);
const officialCustomConnectorAdvanced = await readJson(officialCustomConnectorAdvancedPath);
const officialCreate = await readJson(officialCreatePath);
const officialSearchEmpty = await readJson(officialSearchEmptyPath);
const officialChromeProjectsDom = await readJson(officialChromeProjectsDomPath);
const officialChromeProjectsNetwork = await readJson(officialChromeProjectsNetworkPath);
const officialChromeProjectsScreenshot = await stat(officialChromeProjectsScreenshotPath);
const officialChromeProjectsScreenshotProvenance = await readJson(officialChromeProjectsScreenshotProvenancePath);
const officialChromeProjectsScreenshotDimensions = await readImageDimensions(officialChromeProjectsScreenshotPath);
const officialChromeProjectsLocalScreenshotDimensions = new Map(
  await Promise.all(
    (officialChromeProjectsScreenshotProvenance.localComparisonScreenshots ?? []).map(async (record) => [
      record.path,
      await readImageDimensions(path.join(workspace, record.path)),
    ]),
  ),
);
const localSummary = await readJson(localSummaryPath);
const officialLiveProjectsAction = await readJson(path.join(officialLiveProjectsPath, 'action.json'));
const officialLiveProjectsDom = await readJson(path.join(officialLiveProjectsPath, 'dom.json'));
const officialLiveProjectsLayout = await readJson(path.join(officialLiveProjectsPath, 'layout.json'));
const officialLiveProjectsNetwork = await readNdjson(path.join(officialLiveProjectsPath, 'network.ndjson'));
const officialLiveProjectsRouteBoundaryAction = await readJson(path.join(officialLiveProjectsRouteBoundaryPath, 'action.json'));
const officialLiveProjectsRouteBoundaryDom = await readJson(path.join(officialLiveProjectsRouteBoundaryPath, 'dom.json'));
const officialLiveProjectsRouteBoundaryLayout = await readJson(path.join(officialLiveProjectsRouteBoundaryPath, 'layout.json'));
const officialLiveProjectsRouteBoundaryNetwork = await readNdjson(path.join(officialLiveProjectsRouteBoundaryPath, 'network.ndjson'));
const officialLiveProjectsChromeAuthenticatedAction = await readJson(path.join(officialLiveProjectsChromeAuthenticatedPath, 'action.json'));
const officialLiveProjectsChromeAuthenticatedDom = await readJson(path.join(officialLiveProjectsChromeAuthenticatedPath, 'dom.json'));
const officialLiveProjectsChromeAuthenticatedLayout = await readJson(path.join(officialLiveProjectsChromeAuthenticatedPath, 'layout.json'));
const officialLiveProjectsChromeAuthenticatedNetwork = await readNdjson(path.join(officialLiveProjectsChromeAuthenticatedPath, 'network.ndjson'));
const officialLiveProjectsChromeInteractionsAction = await readJson(path.join(officialLiveProjectsChromeInteractionsPath, 'action.json'));
const officialLiveProjectsChromeInteractionsDom = await readJson(path.join(officialLiveProjectsChromeInteractionsPath, 'dom.json'));
const officialLiveProjectsChromeInteractionsLayout = await readJson(path.join(officialLiveProjectsChromeInteractionsPath, 'layout.json'));
const officialLiveProjectsChromeInteractionsNetwork = await readNdjson(path.join(officialLiveProjectsChromeInteractionsPath, 'network.ndjson'));
const officialLiveProjectsDetailChromeLayout = await readJson(path.join(officialLiveProjectsDetailChromePath, 'layout.json'));
const officialLiveProjectsDetailInteractionsChromeAction = await readJson(path.join(officialLiveProjectsDetailInteractionsChromePath, 'action.json'));
const officialLiveProjectsDetailInteractionsChromeDom = await readJson(path.join(officialLiveProjectsDetailInteractionsChromePath, 'dom.json'));
const officialLiveProjectsDetailInteractionsChromeLayout = await readJson(path.join(officialLiveProjectsDetailInteractionsChromePath, 'layout.json'));
const officialLiveProjectsDetailInteractionsChromeNetwork = await readNdjson(path.join(officialLiveProjectsDetailInteractionsChromePath, 'network.ndjson'));
const officialLiveProjectsDetailModelMenuChromeAction = await readJson(path.join(officialLiveProjectsDetailModelMenuChromePath, 'action.json'));
const officialLiveProjectsDetailModelMenuChromeDom = await readJson(path.join(officialLiveProjectsDetailModelMenuChromePath, 'dom.json'));
const officialLiveProjectsDetailModelMenuChromeLayout = await readJson(path.join(officialLiveProjectsDetailModelMenuChromePath, 'layout.json'));
const officialLiveProjectsDetailModelMenuChromeNetwork = await readNdjson(path.join(officialLiveProjectsDetailModelMenuChromePath, 'network.ndjson'));
const officialLiveProjectsDetailEffortMenuChromeAction = await readJson(path.join(officialLiveProjectsDetailEffortMenuChromePath, 'action.json'));
const officialLiveProjectsDetailEffortMenuChromeDom = await readJson(path.join(officialLiveProjectsDetailEffortMenuChromePath, 'dom.json'));
const officialLiveProjectsDetailEffortMenuChromeLayout = await readJson(path.join(officialLiveProjectsDetailEffortMenuChromePath, 'layout.json'));
const officialLiveProjectsDetailEffortMenuChromeNetwork = await readNdjson(path.join(officialLiveProjectsDetailEffortMenuChromePath, 'network.ndjson'));
const assistantWorkspaceSource = await readFile(assistantWorkspacePath, 'utf8');
const newChatSurfaceSource = (await Promise.all(newChatSurfacePaths.map((sourcePath) => readFile(sourcePath, 'utf8')))).join('\n');
const projectSurfacesSource = (await Promise.all(projectSurfacePaths.map((sourcePath) => readFile(sourcePath, 'utf8')))).join('\n');
const customizeSurfacesSource = (await Promise.all(customizeSurfacePaths.map((sourcePath) => readFile(sourcePath, 'utf8')))).join('\n');
const projectDirectoryDialogSource = await readFile(projectDirectoryDialogPath, 'utf8');
const projectCustomConnectorDialogSource = await readFile(projectCustomConnectorDialogPath, 'utf8');
const sharedComposerSource = await readFile(sharedComposerPath, 'utf8');
const modelMenuSource = await readFile(modelMenuPath, 'utf8');
const stylesSource = await readCssWithImports(stylesPath);
const sidebarOpenWidth = cssPixelVariable(stylesSource, '--_aui-sidebar-open-width');
const sidebarMobileScrimLayer = cssVariable(stylesSource, '--_aui-sidebar-mobile-scrim-layer');
const sidebarMobileDrawerLayer = cssVariable(stylesSource, '--_aui-sidebar-mobile-drawer-layer');
const projectId = 'proj-evidence-review';

const localMetrics = localSummary.interactions?.projectDetailVisualMetrics;
if (!localMetrics) throw new Error(`Missing projectDetailVisualMetrics in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localChromeDetailMetrics = localSummary.interactions?.projectDetailChromeViewportMetrics;
if (!localChromeDetailMetrics) throw new Error(`Missing projectDetailChromeViewportMetrics in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localListMetrics = localSummary.interactions?.projectListVisualMetrics;
if (!localListMetrics) throw new Error(`Missing projectListVisualMetrics in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localSidebarAccountMenu = localListMetrics.base?.sidebarAccountMenu;
if (!localSidebarAccountMenu) throw new Error(`Missing projectListVisualMetrics.base.sidebarAccountMenu in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localListRowActions = localSummary.interactions?.projectListRowMenuActions;
if (!localListRowActions) throw new Error(`Missing projectListRowMenuActions in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localProjectListEditDetails = localSummary.interactions?.projectListEditDetails;
if (!localProjectListEditDetails) throw new Error(`Missing projectListEditDetails in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomConnectorMetrics = localSummary.interactions?.projectDetailAddContext?.customConnector;
if (!localCustomConnectorMetrics) throw new Error(`Missing projectDetailAddContext.customConnector in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localAddPluginsDirectMetrics = localSummary.interactions?.projectDetailAddContext?.addPluginsDirect;
if (!localAddPluginsDirectMetrics) throw new Error(`Missing projectDetailAddContext.addPluginsDirect in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localGithubMetrics = localSummary.interactions?.projectDetailAddContext?.github;
if (!localGithubMetrics) throw new Error(`Missing projectDetailAddContext.github in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localDirectoryMetrics = localSummary.interactions?.projectDetailAddContext?.directory;
if (!localDirectoryMetrics) throw new Error(`Missing projectDetailAddContext.directory in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localAddSkillsNavigation = localSummary.interactions?.projectDetailAddSkillsNavigation;
if (!localAddSkillsNavigation) throw new Error(`Missing projectDetailAddSkillsNavigation in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomizeSkills = localSummary.interactions?.customizeSkills;
if (!localCustomizeSkills) throw new Error(`Missing customizeSkills in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomizeOverview = localSummary.interactions?.customizeOverview;
if (!localCustomizeOverview) throw new Error(`Missing customizeOverview in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomizeSidePanelPlugins = localSummary.interactions?.customizeSidePanelPlugins;
if (!localCustomizeSidePanelPlugins) throw new Error(`Missing customizeSidePanelPlugins in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomizeConnectorsDirectory = localSummary.interactions?.customizeConnectorsDirectoryConnector;
if (!localCustomizeConnectorsDirectory) throw new Error(`Missing customizeConnectorsDirectoryConnector in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localCustomizeConnectorsCustomConnector = localSummary.interactions?.customizeConnectorsCustomConnector;
if (!localCustomizeConnectorsCustomConnector) throw new Error(`Missing customizeConnectorsCustomConnector in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localAccessPanel = localSummary.interactions?.projectDetailAccessPanel;
if (!localAccessPanel) throw new Error(`Missing projectDetailAccessPanel in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localDetailStarAction = localSummary.interactions?.projectDetailStarAction;
if (!localDetailStarAction) throw new Error(`Missing projectDetailStarAction in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localArchiveAction = localSummary.interactions?.projectDetailArchiveUnarchiveAction;
if (!localArchiveAction) throw new Error(`Missing projectDetailArchiveUnarchiveAction in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localDetailEditDetails = localSummary.interactions?.projectDetailEditDetailsSaveAction;
if (!localDetailEditDetails) throw new Error(`Missing projectDetailEditDetailsSaveAction in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localDetailInstructions = localSummary.interactions?.projectDetailInstructionsSaveAction;
if (!localDetailInstructions) throw new Error(`Missing projectDetailInstructionsSaveAction in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localScreenshotCapture = localSummary.interactions?.projectDetailScreenshotCapture;
if (!localScreenshotCapture) throw new Error(`Missing projectDetailScreenshotCapture in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localFileKnowledge = localSummary.interactions?.projectDetailFileKnowledge;
if (!localFileKnowledge) throw new Error(`Missing projectDetailFileKnowledge in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localProjectComposerSend = localSummary.interactions?.projectComposerSend;
if (!localProjectComposerSend) throw new Error(`Missing projectComposerSend in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);
const localProjectConversationList = localSummary.interactions?.projectConversationList;
if (!localProjectConversationList) throw new Error(`Missing projectConversationList in ${relativePath(localSummaryPath)}. Run pnpm smoke:projects first.`);

const officialProjectDetailTopbarButtons = officialLiveProjectsDetailInteractionsChromeLayout.anchors?.topbarButtons ?? [];
const officialProjectDetailMoreButton = officialProjectDetailTopbarButtons.find((button) => button.aria === 'More options');
const officialProjectDetailStarButton = officialProjectDetailTopbarButtons.find((button) => button.aria === 'Star project');
const officialProjectDetailAddButtons = officialProjectDetailTopbarButtons.filter((button) => button.aria === 'Add files');
const officialProjectDetailComposerAddButton = officialProjectDetailAddButtons.find((button) => numberValue(button.rect?.w) === 32);
const officialProjectDetailSideAddButton = officialProjectDetailAddButtons.find((button) => numberValue(button.rect?.w) === 28);
// Historical add-context/custom-connector captures already live in the collapsed project-detail coordinate space.
const projectDetailWideMenuDeltaX = 0;
const projectDetailVisualMetricsDeltaX =
  numberValue(localMetrics.addContextMenu?.menu?.rect?.x) - numberValue(officialAddContext.firstLevel?.menus?.[0]?.rect?.x);

checkProjectsEvidenceProvenance();
checkViewport();
checkProjectViewportMatrix();
checkProjectsListControls();
checkOfficialLiveProjectsChromeAuthenticatedNavigationVisual();
checkProjectsSidebarAccountMenuLifecycle();
checkProjectSortMenuLifecycle();
checkProjectRowActionHitTests();
checkProjectEditDetailsLifecycle();
checkProjectCreateDialogLayout();
checkProjectSearchEmptyState();
checkDetailLayout();
checkProjectDetailStarLifecycle();
checkProjectDetailActionsLayout();
checkProjectDetailChromeViewportActionsLayout();
checkProjectDetailEditAndInstructionsLifecycle();
checkProjectKnowledgeEntryPointLifecycle();
checkProjectArchiveComposerLifecycle();
checkProjectComposerSendLifecycle();
checkProjectConversationListLifecycle();
checkProjectAccessDialogLayout();
checkAddContextLayout();
checkProjectAddSkillsNavigationLayout();
checkCustomizeSkillsLifecycleLayout();
checkCustomizeOverviewPluginsLifecycleLayout();
checkCustomizeSidePanelPluginsLifecycleLayout();
checkCustomizeConnectorsDirectoryConnectorLifecycle();
checkCustomizeConnectorsCustomConnectorLifecycle();
checkCustomConnectorLayout();
checkCustomConnectorValidationStates();
checkCustomConnectorAdvancedStates();
checkInteractionStates();
checkProjectGitHubPickerLifecycle();
checkProjectDirectoryInstallLifecycle();
checkAllHitPointCoordinates();
checkOfficialLiveProjectsVisualBoundary();
checkOfficialLiveProjectsRouteBoundaryVisual();
checkOfficialLiveProjectsChromeInteractionsVisual();
checkOfficialLiveProjectsDetailInteractionsChromeVisual();
checkOfficialLiveProjectsDetailModelMenuChromeVisual();
checkOfficialLiveProjectsDetailEffortMenuChromeVisual();
checkSharedComposerSource();

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  tolerance: {
    rectPx: rectTolerance,
    typographyPx: typographyTolerance,
  },
  sources: {
    officialDetail: relativePath(officialDetailPath),
    officialDetailActions: relativePath(officialDetailActionsPath),
    officialAddContext: relativePath(officialAddContextPath),
    officialCustomConnector: relativePath(officialCustomConnectorPath),
    officialCustomConnectorValidation: relativePath(officialCustomConnectorValidationPath),
    officialCustomConnectorAdvanced: relativePath(officialCustomConnectorAdvancedPath),
    officialCreate: relativePath(officialCreatePath),
    officialSearchEmpty: relativePath(officialSearchEmptyPath),
    officialChromeProjectsDom: relativePath(officialChromeProjectsDomPath),
    officialChromeProjectsNetwork: relativePath(officialChromeProjectsNetworkPath),
    officialChromeProjectsScreenshot: relativePath(officialChromeProjectsScreenshotPath),
    officialChromeProjectsScreenshotProvenance: relativePath(officialChromeProjectsScreenshotProvenancePath),
    localSummary: relativePath(localSummaryPath),
    officialLiveProjects: relativePath(officialLiveProjectsPath),
    officialLiveProjectsRouteBoundary: relativePath(officialLiveProjectsRouteBoundaryPath),
    officialLiveProjectsChromeAuthenticated: relativePath(officialLiveProjectsChromeAuthenticatedPath),
    officialLiveProjectsChromeInteractions: relativePath(officialLiveProjectsChromeInteractionsPath),
    officialLiveProjectsDetailChrome: relativePath(officialLiveProjectsDetailChromePath),
    officialLiveProjectsDetailInteractionsChrome: relativePath(officialLiveProjectsDetailInteractionsChromePath),
    officialLiveProjectsDetailModelMenuChrome: relativePath(officialLiveProjectsDetailModelMenuChromePath),
    officialLiveProjectsDetailEffortMenuChrome: relativePath(officialLiveProjectsDetailEffortMenuChromePath),
    assistantWorkspace: relativePath(assistantWorkspacePath),
    projectSurfaces: relativeSource(projectSurfacePaths),
    customizeSurfaces: relativeSource(customizeSurfacePaths),
    projectDirectoryDialog: relativePath(projectDirectoryDialogPath),
    projectCustomConnectorDialog: relativePath(projectCustomConnectorDialogPath),
  },
  checked: checks.length,
  failures,
  checks,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

function checkProjectsEvidenceProvenance() {
  const normalizedScreenshotPath = String(localSummary.screenshotPath ?? '').replace(/\\/g, '/');
  const officialScreenshotPath = relativePath(officialChromeProjectsScreenshotPath);
  const officialScreenshotBasename = path.basename(officialScreenshotPath);
  const officialScreenshotRecord = (officialChromeProjectsScreenshotProvenance.officialScreenshots ?? []).find(
    (record) => record.path === officialScreenshotPath,
  );
  const localComparisonScreenshots = officialChromeProjectsScreenshotProvenance.localComparisonScreenshots ?? [];

  compareString('projectsVisual.provenance.localSummary.source', 'local-controlled-projects-browser-smoke', localSummary.source);
  compareString(
    'projectsVisual.provenance.localSummary.screenshot.projectsListDetail',
    true,
    normalizedScreenshotPath.endsWith('projects/claude-protocol/protocol-captures/actions/projects-list-detail/screenshot.png'),
  );
  compareString(
    'projectsVisual.provenance.localSummary.screenshot.notOfficialLive',
    false,
    normalizedScreenshotPath.includes('/official-live-'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.dom.source',
    'official-chrome-layout-summary-sanitized',
    officialChromeProjectsDom.safety?.source,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.dom.rawVisibleTextPersisted',
    false,
    officialChromeProjectsDom.safety?.rawVisibleTextPersisted,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.dom.dynamicIdentifiersRedacted',
    true,
    officialChromeProjectsDom.safety?.dynamicIdentifiersRedacted,
  );
  compareString('projectsVisual.provenance.officialChromeProjects.dom.url', '/projects', officialChromeProjectsDom.url);
  compareString('projectsVisual.provenance.officialChromeProjects.dom.finalUrl', '/projects', officialChromeProjectsDom.finalUrl);
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.source',
    'official-chrome-network-summary-sanitized',
    officialChromeProjectsNetwork.source,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.rawHeaderValuesPersisted',
    false,
    officialChromeProjectsNetwork.safety?.rawHeaderValuesPersisted,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.requestBodiesPersisted',
    false,
    officialChromeProjectsNetwork.safety?.requestBodiesPersisted,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.responseBodiesPersisted',
    false,
    officialChromeProjectsNetwork.safety?.responseBodiesPersisted,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.dynamicIdentifiersRedacted',
    true,
    officialChromeProjectsNetwork.safety?.dynamicIdentifiersRedacted,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.noRawRegistrationToken',
    false,
    (officialChromeProjectsNetwork.entries ?? []).some((entry) => /\/registrations\/(?!\[redacted-fcm-registration-token\])[^"\\\s]+/i.test(String(entry.path ?? ''))),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.network.hasProjectsV2',
    true,
    (officialChromeProjectsNetwork.entries ?? []).some((entry) => String(entry.path ?? '').includes('/projects_v2')),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.path',
    '.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png',
    officialScreenshotPath,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.notLocalProjectsSmoke',
    false,
    officialScreenshotPath.endsWith('projects/claude-protocol/protocol-captures/actions/projects-list-detail/screenshot.png'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.basenameOfficialPrefix',
    true,
    officialScreenshotBasename.startsWith('official-'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.basenameNotLocalPrefix',
    false,
    officialScreenshotBasename.startsWith('local-'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.image.format',
    'jpeg',
    officialChromeProjectsScreenshotDimensions.format,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.image.signature',
    'ffd8ffe000104a46',
    officialChromeProjectsScreenshotDimensions.signature,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.image.width',
    1707,
    officialChromeProjectsScreenshotDimensions.width,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.screenshot.image.height',
    932,
    officialChromeProjectsScreenshotDimensions.height,
  );
  compareAtLeast('projectsVisual.provenance.officialChromeProjects.screenshot.size', officialChromeProjectsScreenshot.size, 1);
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.session',
    '2026-06-23-claude-projects-chrome-official',
    officialChromeProjectsScreenshotProvenance.session,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.count',
    1,
    officialChromeProjectsScreenshotProvenance.officialScreenshots?.length,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.path',
    officialScreenshotPath,
    officialScreenshotRecord?.path,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.route',
    '/projects',
    officialScreenshotRecord?.route,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.origin',
    'official-claude-ai',
    officialScreenshotRecord?.origin,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.officialClaudeAi',
    true,
    officialScreenshotRecord?.officialClaudeAi,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.imageFormat',
    officialChromeProjectsScreenshotDimensions.format,
    officialScreenshotRecord?.imageFormat,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.viewportWidthMatchesImage',
    officialChromeProjectsScreenshotDimensions.width,
    officialScreenshotRecord?.viewport?.width,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.viewportHeightMatchesImage',
    officialChromeProjectsScreenshotDimensions.height,
    officialScreenshotRecord?.viewport?.height,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.basenameOfficialPrefix',
    true,
    path.basename(String(officialScreenshotRecord?.path ?? '')).startsWith('official-'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.sourceNotLocal',
    false,
    String(officialScreenshotRecord?.source ?? '').startsWith('local-'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.official.companions',
    true,
    (officialScreenshotRecord?.sanitizedCompanions ?? []).includes(
      '.sessions/2026-06-23-claude-projects-chrome-official/official-projects-dom-summary.json',
    ) &&
      (officialScreenshotRecord?.sanitizedCompanions ?? []).includes(
        '.sessions/2026-06-23-claude-projects-chrome-official/official-projects-network-summary.json',
      ),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.count',
    3,
    localComparisonScreenshots.length,
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.allLocalOrigin',
    true,
    localComparisonScreenshots.every((record) => record.origin === 'local-localhost-controlled'),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.noneOfficialClaudeAi',
    true,
    localComparisonScreenshots.every((record) => record.officialClaudeAi === false),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.pathPrefix',
    true,
    localComparisonScreenshots.every((record) => String(record.path ?? '').includes('/local-project-detail-')),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.basenameLocalPrefix',
    true,
    localComparisonScreenshots.every((record) => path.basename(String(record.path ?? '')).startsWith('local-')),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.noneOfficialSource',
    true,
    localComparisonScreenshots.every((record) => !String(record.source ?? '').startsWith('official-')),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.noneOfficialPath',
    true,
    localComparisonScreenshots.every((record) => !path.basename(String(record.path ?? '')).startsWith('official-')),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.pngFormat',
    true,
    localComparisonScreenshots.every((record) => {
      const dimensions = officialChromeProjectsLocalScreenshotDimensions.get(record.path);
      return dimensions?.format === 'png' && dimensions?.signature === '89504e470d0a1a0a' && dimensions?.ihdr === 'IHDR';
    }),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.imageFormatMatchesFile',
    true,
    localComparisonScreenshots.every((record) => officialChromeProjectsLocalScreenshotDimensions.get(record.path)?.format === record.imageFormat),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.viewportWidthMatchesImage',
    true,
    localComparisonScreenshots.every(
      (record) => officialChromeProjectsLocalScreenshotDimensions.get(record.path)?.width === record.viewport?.width,
    ),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.local.viewportHeightMatchesImage',
    true,
    localComparisonScreenshots.every(
      (record) => officialChromeProjectsLocalScreenshotDimensions.get(record.path)?.height === record.viewport?.height,
    ),
  );
  compareString(
    'projectsVisual.provenance.officialChromeProjects.manifest.rules.doNotTreatLocalComparisonsAsOfficial',
    true,
    officialChromeProjectsScreenshotProvenance.rules?.doNotTreatLocalComparisonsAsOfficial,
  );
  compareString(
    'projectsVisual.provenance.officialChromeInteractions.source',
    'official-live-shape-only',
    officialLiveProjectsChromeInteractionsDom.source,
  );
  compareString(
    'projectsVisual.provenance.officialChromeInteractions.noScreenshotPath',
    false,
    Object.hasOwn(officialLiveProjectsChromeInteractionsDom, 'screenshotPath') ||
      Object.hasOwn(officialLiveProjectsChromeInteractionsLayout, 'screenshotPath'),
  );
}

function checkViewport() {
  compareNumber('detail.viewport.width', officialDetail.viewport.width, localMetrics.viewport.width, rectTolerance);
  compareNumber('detail.viewport.height', officialDetail.viewport.height, localMetrics.viewport.height, rectTolerance);
  compareNumber('detailActions.viewport.width', officialDetailActions.viewport.width, localMetrics.viewport.width, rectTolerance);
  compareNumber('detailActions.viewport.height', officialDetailActions.viewport.height, localMetrics.viewport.height, rectTolerance);
  compareNumber('customConnector.viewport.width', officialCustomConnector.viewport.width, localMetrics.viewport.width, rectTolerance);
  compareNumber('customConnector.viewport.height', officialCustomConnector.viewport.height, localMetrics.viewport.height, rectTolerance);
  compareNumber('customConnectorValidation.viewport.width', officialCustomConnectorValidation.viewport.width, localMetrics.viewport.width, rectTolerance);
  compareNumber('customConnectorValidation.viewport.height', officialCustomConnectorValidation.viewport.height, localMetrics.viewport.height, rectTolerance);
  compareNumber('customConnectorAdvanced.viewport.width', officialCustomConnectorAdvanced.viewport.width, localMetrics.viewport.width, rectTolerance);
  compareNumber('customConnectorAdvanced.viewport.height', officialCustomConnectorAdvanced.viewport.height, localMetrics.viewport.height, rectTolerance);
  compareNumber('list.createViewport.width', officialCreate.viewport.width, localListMetrics.viewport.width, rectTolerance);
  compareNumber('list.createViewport.height', officialCreate.viewport.height, localListMetrics.viewport.height, rectTolerance);
  compareNumber('list.searchViewport.width', officialSearchEmpty.viewport.width, localListMetrics.viewport.width, rectTolerance);
  compareNumber('list.searchViewport.height', officialSearchEmpty.viewport.height, localListMetrics.viewport.height, rectTolerance);
}

function checkProjectViewportMatrix() {
  const expectedViewports = [
    ['desktop-1440x900', 1440, 900],
    ['compact-1280x720', 1280, 720],
    ['portrait-900x1100', 900, 1100],
    ['mobile-390x844', 390, 844],
  ];

  for (const [viewportName, width, height] of expectedViewports) {
    const entry = localSummary.interactions?.projectViewportMatrix?.[viewportName];
    compareString(`viewportMatrix.${viewportName}.present`, true, Boolean(entry));
    compareString(`viewportMatrix.${viewportName}.viewport.width`, width, entry?.viewport?.width);
    compareString(`viewportMatrix.${viewportName}.viewport.height`, height, entry?.viewport?.height);
    checkProjectListViewportLayout(viewportName, entry?.list, width, height);
    checkProjectDetailViewportLayout(viewportName, entry?.detail, width, height);
    checkProjectViewportExactAnchors(viewportName, entry);
  }
}

function checkProjectViewportExactAnchors(viewportName, entry) {
  const expected = {
    'desktop-1440x900': {
      listSurface: { x: 416, width: 896, padding: '64px 32px 48px' },
      listHeader: { x: 443, y: 64, width: 832, height: 32, gap: '16px' },
      listActions: { x: 972, width: 304, gap: '12px' },
      listSearch: { x: 443, y: 120, width: 832, height: 40, borderRadius: '8px' },
      listGrid: { x: 443, y: 188, width: 832, height: 100, columns: '404px 404px', gap: '24px' },
      firstRow: { x: 443, width: 404, height: 100, borderRadius: '10px' },
      detailSurface: { x: 48.78, width: 1391.22, padding: '120px 0px 54px' },
      shell: { x: 131.39, width: 1216, height: 319, columns: '709px 507px', gap: '0px' },
      main: { width: 709, columns: '709px' },
      header: { width: 709, height: 49, columns: '631px 60px', gap: '18px' },
      composer: { width: 709, height: 121, columns: '679px', padding: '15px 15px 14px', gap: '12px normal' },
      composerFooter: { width: 679, height: 32, columns: '32px 422px 128px 32px', gap: '8px' },
      sidePanel: { x: 840.39, width: 507, height: 319, columns: '441px', padding: '0px 17px 0px 49px' },
      accessManageButton: { width: 28, height: 28, borderRadius: '7px' },
    },
    'compact-1280x720': {
      listSurface: { x: 336, width: 896, padding: '64px 32px 48px' },
      listHeader: { x: 363, y: 64, width: 832, height: 32, gap: '16px' },
      listActions: { x: 892, width: 304, gap: '12px' },
      listSearch: { x: 363, y: 120, width: 832, height: 40, borderRadius: '8px' },
      listGrid: { x: 363, y: 188, width: 832, height: 100, columns: '404px 404px', gap: '24px' },
      firstRow: { x: 363, width: 404, height: 100, borderRadius: '10px' },
      detailSurface: { x: 48.78, width: 1231.22, padding: '120px 0px 54px' },
      shell: { x: 51.39, width: 1216, height: 319, columns: '709px 507px', gap: '0px' },
      main: { width: 709, columns: '709px' },
      header: { width: 709, height: 49, columns: '631px 60px', gap: '18px' },
      composer: { width: 709, height: 121, columns: '679px', padding: '15px 15px 14px', gap: '12px normal' },
      composerFooter: { width: 679, height: 32, columns: '32px 422px 128px 32px', gap: '8px' },
      sidePanel: { x: 760.39, width: 507, height: 319, columns: '441px', padding: '0px 17px 0px 49px' },
      accessManageButton: { width: 28, height: 28, borderRadius: '7px' },
    },
    'portrait-900x1100': {
      listSurface: { x: 288, width: 612, padding: '64px 32px 48px' },
      listHeader: { x: 315, y: 64, width: 548, height: 32, gap: '16px' },
      listActions: { x: 560, width: 304, gap: '12px' },
      listSearch: { x: 315, y: 120, width: 548, height: 40, borderRadius: '8px' },
      listGrid: { x: 315, y: 188, width: 548, height: 100, columns: '262px 262px', gap: '24px' },
      firstRow: { x: 315, width: 262, height: 100, borderRadius: '10px' },
      detailSurface: { x: 48.78, width: 851.22, padding: '120px 0px 54px' },
      shell: { x: 43.78, width: 851.22, height: 319, columns: '425.609px 425.609px', gap: '0px' },
      main: { width: 425.61, columns: '709px' },
      header: { width: 709, height: 49, columns: '631px 60px', gap: '18px' },
      composer: { width: 709, height: 121, columns: '679px', padding: '15px 15px 14px', gap: '12px normal' },
      composerFooter: { width: 679, height: 32, columns: '32px 422px 128px 32px', gap: '8px' },
      sidePanel: { x: 469.39, width: 425.61, height: 319, columns: '359.609px', padding: '0px 17px 0px 49px' },
      accessManageButton: { width: 28, height: 28, borderRadius: '7px' },
    },
    'mobile-390x844': {
      listSurface: { x: 0, width: 390, padding: '44px 18px' },
      listHeader: { x: 18, y: 44, width: 354, height: 74, gap: '10px' },
      listActions: { x: 18, width: 354, gap: '12px' },
      listSearch: { x: 18, y: 142, width: 354, height: 40, borderRadius: '8px' },
      listGrid: { x: 18, y: 210, width: 354, height: 186, columns: '354px', gap: '10px' },
      firstRow: { x: 18, width: 354, height: 88, borderRadius: '10px' },
      detailSurface: { x: 0, width: 375, padding: '72px 18px 44px' },
      shell: { x: 18, width: 339, height: 694.59, columns: '339px', gap: '28px' },
      main: { width: 339, columns: '339px' },
      header: { width: 339, height: 62.41, columns: '261px 60px', gap: '18px' },
      composer: { width: 339, height: 121, columns: '309px', padding: '15px 15px 14px', gap: '12px normal' },
      composerFooter: { width: 309, height: 32, columns: '34px 89px 128px 34px', gap: '8px' },
      sidePanel: { x: 18, width: 339, height: 319, columns: '273px', padding: '0px 17px 0px 49px' },
      accessManageButton: { width: 28, height: 28, borderRadius: '7px' },
    },
  }[viewportName];

  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.surfaceAnchor`, expected.listSurface, entry?.list?.surface);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.headerAnchor`, expected.listHeader, entry?.list?.header);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.actionsAnchor`, expected.listActions, entry?.list?.actions);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.searchAnchor`, expected.listSearch, entry?.list?.search);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.gridAnchor`, expected.listGrid, entry?.list?.list);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.list.firstRowAnchor`, expected.firstRow, entry?.list?.firstRow);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.surfaceAnchor`, expected.detailSurface, entry?.detail?.surface);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.shellAnchor`, expected.shell, entry?.detail?.shell);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.mainAnchor`, expected.main, entry?.detail?.main);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.headerAnchor`, expected.header, entry?.detail?.header);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.composerAnchor`, expected.composer, entry?.detail?.composer);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.composerFooterAnchor`, expected.composerFooter, entry?.detail?.composerFooter);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.sidePanelAnchor`, expected.sidePanel, entry?.detail?.sidePanel);
  compareViewportAnchorGroup(`viewportMatrix.${viewportName}.detail.accessManageButtonAnchor`, expected.accessManageButton, entry?.detail?.accessManageButton);
}

function compareViewportAnchorGroup(prefix, expected, actual) {
  if (Object.hasOwn(expected, 'x')) compareNumber(`${prefix}.x`, expected.x, actual?.rect?.x, rectTolerance);
  if (Object.hasOwn(expected, 'y')) compareNumber(`${prefix}.y`, expected.y, actual?.rect?.y, rectTolerance);
  if (Object.hasOwn(expected, 'width')) compareNumber(`${prefix}.width`, expected.width, actual?.rect?.width, rectTolerance);
  if (Object.hasOwn(expected, 'height')) compareNumber(`${prefix}.height`, expected.height, actual?.rect?.height, rectTolerance);
  if (Object.hasOwn(expected, 'columns')) compareString(`${prefix}.columns`, expected.columns, actual?.style?.gridTemplateColumns);
  if (Object.hasOwn(expected, 'padding')) compareString(`${prefix}.padding`, expected.padding, actual?.style?.padding);
  if (Object.hasOwn(expected, 'gap')) compareString(`${prefix}.gap`, expected.gap, actual?.style?.gap);
  if (Object.hasOwn(expected, 'borderRadius')) compareString(`${prefix}.borderRadius`, expected.borderRadius, actual?.style?.borderRadius);
}

function checkProjectListViewportLayout(viewportName, layout, width, height) {
  compareString(`viewportMatrix.${viewportName}.list.location`, '/projects', layout?.location);
  compareString(`viewportMatrix.${viewportName}.list.viewport.width`, width, layout?.viewport?.width);
  compareString(`viewportMatrix.${viewportName}.list.viewport.height`, height, layout?.viewport?.height);
  compareString(`viewportMatrix.${viewportName}.list.horizontalOverflow`, false, layout?.horizontalOverflow);
  compareString(`viewportMatrix.${viewportName}.list.text.projects`, true, layout?.visibleTextIncludes?.projects);
  compareString(`viewportMatrix.${viewportName}.list.text.evidenceReview`, true, layout?.visibleTextIncludes?.evidenceReview);
  compareString(`viewportMatrix.${viewportName}.list.rowCount`, true, (layout?.rowCount ?? 0) >= 1);
  compareString(`viewportMatrix.${viewportName}.list.search.aria`, 'Search projects', layout?.searchInput?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.list.sort.aria`, 'Sort projects', layout?.sortButton?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.list.newButton.text`, 'New project', normalizedUiText(layout?.newButton?.text));

  compareWithinViewport(`viewportMatrix.${viewportName}.list.surface`, layout?.surface?.rect, width, height, { bottom: false });
  compareWithinViewport(`viewportMatrix.${viewportName}.list.header`, layout?.header?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.toolbar`, layout?.toolbar?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.search`, layout?.search?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.actions`, layout?.actions?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.sortButton`, layout?.sortButton?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.newButton`, layout?.newButton?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.list.firstRow`, layout?.firstRow?.rect, width, height, { bottom: false });
  compareAtLeast(`viewportMatrix.${viewportName}.list.surface.positiveWidth`, layout?.surface?.rect?.width, 1);
  compareAtLeast(`viewportMatrix.${viewportName}.list.search.positiveHeight`, layout?.search?.rect?.height, 1);

  if (width <= workspaceMobileSidebarMaxWidth) {
    compareString(`viewportMatrix.${viewportName}.list.mobile.sidebarProjectsHidden`, false, layout?.sidebarProjects?.section?.present);
    checkMobileSidebarDrawer(viewportName, layout?.mobileSidebarDrawer, width, height);
    compareString(`viewportMatrix.${viewportName}.list.mobile.listColumns`, true, layout?.list?.style?.gridTemplateColumns?.split(' ').length === 1);
    compareAtLeast(`viewportMatrix.${viewportName}.list.mobile.actionsInHeaderFlow`, layout?.actions?.rect?.top, layout?.header?.rect?.top ?? 0);
  } else {
    compareString(`viewportMatrix.${viewportName}.list.desktop.sidebarProjectsPresent`, true, layout?.sidebarProjects?.section?.present);
    compareString(`viewportMatrix.${viewportName}.list.desktop.sidebarAllProjectsText`, 'All projects', normalizedUiText(layout?.sidebarProjects?.allProjects?.text));
    compareString(`viewportMatrix.${viewportName}.list.desktop.sidebarProjectRows`, true, (layout?.sidebarProjects?.rows ?? []).length >= 1);
    compareString(`viewportMatrix.${viewportName}.list.desktop.actionsRightOfSearch`, true, (layout?.actions?.rect?.left ?? 0) >= (layout?.search?.rect?.left ?? 0));
  }
}

function checkMobileSidebarDrawer(viewportName, drawer, width, height) {
  const prefix = `viewportMatrix.${viewportName}.list.mobile.drawer`;
  compareString(`${prefix}.before.workspaceClosed`, false, drawer?.before?.workspaceOpen);
  compareString(`${prefix}.before.opener.present`, true, drawer?.before?.opener?.present);
  compareString(`${prefix}.before.opener.aria`, 'Open sidebar', drawer?.before?.opener?.ariaLabel);
  compareString(`${prefix}.before.nav.ariaHidden`, 'true', drawer?.before?.nav?.ariaHidden);
  compareString(`${prefix}.before.nav.dataMobileHidden`, 'true', drawer?.before?.nav?.dataMobileHidden);
  compareString(`${prefix}.before.nav.inert`, true, drawer?.before?.nav?.inert);
  compareString(`${prefix}.before.nav.transform`, true, drawer?.before?.nav?.style?.transform?.includes(`-${sidebarOpenWidth}`));
  compareString(`${prefix}.openerClick.method`, 'hit-point-mouse-events', drawer?.openerClick?.method);
  compareString(`${prefix}.openerClick.targetAria`, 'Open sidebar', drawer?.openerClick?.targetAriaLabel ?? drawer?.openerClick?.label);

  compareString(`${prefix}.open.workspaceOpen`, true, drawer?.open?.workspaceOpen);
  compareString(`${prefix}.open.nav.ariaHidden`, null, drawer?.open?.nav?.ariaHidden);
  compareString(`${prefix}.open.nav.dataMobileHidden`, null, drawer?.open?.nav?.dataMobileHidden);
  compareString(`${prefix}.open.nav.inert`, false, drawer?.open?.nav?.inert);
  compareString(`${prefix}.open.nav.position`, 'fixed', drawer?.open?.nav?.style?.position);
  compareString(`${prefix}.open.nav.transform`, 'matrix(1, 0, 0, 1, 0, 0)', drawer?.open?.nav?.style?.transform);
  compareNumber(`${prefix}.open.nav.x`, 0, drawer?.open?.nav?.rect?.x, rectTolerance);
  compareNumber(`${prefix}.open.nav.width`, sidebarOpenWidth, drawer?.open?.nav?.rect?.width, rectTolerance);
  compareNumber(`${prefix}.open.nav.height`, height, drawer?.open?.nav?.rect?.height, rectTolerance);
  compareString(`${prefix}.open.nav.zIndex`, sidebarMobileDrawerLayer, drawer?.open?.nav?.style?.zIndex);
  compareString(`${prefix}.open.scrim.present`, true, drawer?.open?.scrim?.present);
  compareString(`${prefix}.open.scrim.aria`, 'Close sidebar', drawer?.open?.scrim?.ariaLabel);
  compareNumber(`${prefix}.open.scrim.x`, sidebarOpenWidth, drawer?.open?.scrim?.rect?.x, rectTolerance);
  compareNumber(`${prefix}.open.scrim.width`, width - sidebarOpenWidth, drawer?.open?.scrim?.rect?.width, rectTolerance);
  compareNumber(`${prefix}.open.scrim.height`, height, drawer?.open?.scrim?.rect?.height, rectTolerance);
  compareString(`${prefix}.open.scrim.zIndex`, sidebarMobileScrimLayer, drawer?.open?.scrim?.style?.zIndex);
  compareString(`${prefix}.open.sidebarProjectsPresent`, true, drawer?.open?.sidebarProjects?.section?.present);
  compareString(`${prefix}.open.sidebarAllProjectsText`, 'All projects', normalizedUiText(drawer?.open?.sidebarProjects?.allProjects?.text));
  compareString(`${prefix}.open.sidebarProjectRows`, true, (drawer?.open?.sidebarProjects?.rows ?? []).length >= 1);

  compareString(`${prefix}.scrimClick.method`, 'hit-point-mouse-events', drawer?.scrimClick?.method);
  compareString(`${prefix}.scrimClick.targetAria`, 'Close sidebar', drawer?.scrimClick?.targetAriaLabel);
  compareString(`${prefix}.afterClose.workspaceClosed`, false, drawer?.afterClose?.workspaceOpen);
  compareString(`${prefix}.afterClose.scrimGone`, false, drawer?.afterClose?.scrim?.present);
  compareString(`${prefix}.afterClose.nav.ariaHidden`, 'true', drawer?.afterClose?.nav?.ariaHidden);
  compareString(`${prefix}.afterClose.nav.dataMobileHidden`, 'true', drawer?.afterClose?.nav?.dataMobileHidden);
  compareString(`${prefix}.afterClose.nav.inert`, true, drawer?.afterClose?.nav?.inert);
}

function checkProjectDetailViewportLayout(viewportName, layout, width, height) {
  compareString(`viewportMatrix.${viewportName}.detail.location`, `/project/${projectId}`, layout?.location);
  compareString(`viewportMatrix.${viewportName}.detail.viewport.width`, width, layout?.viewport?.width);
  compareString(`viewportMatrix.${viewportName}.detail.viewport.height`, height, layout?.viewport?.height);
  compareString(`viewportMatrix.${viewportName}.detail.horizontalOverflow`, false, layout?.horizontalOverflow);
  compareString(`viewportMatrix.${viewportName}.detail.text.evidenceReview`, true, layout?.visibleTextIncludes?.evidenceReview);
  compareString(`viewportMatrix.${viewportName}.detail.composerTextarea.aria`, 'Write your prompt to Claude', layout?.composerTextarea?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.detail.sidePanel.aria`, 'Project context', layout?.sidePanel?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.detail.sidebarProjectsHidden`, false, layout?.sidebarProjects?.section?.present);
  compareString(`viewportMatrix.${viewportName}.detail.addButton.aria`, 'Add files', layout?.addButton?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.detail.settingsButton.aria`, 'Settings', layout?.settingsButton?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.detail.text.access`, true, layout?.visibleTextIncludes?.access);
  compareString(`viewportMatrix.${viewportName}.detail.accessSection.aria`, 'Access', layout?.accessSection?.ariaLabel);
  compareString(`viewportMatrix.${viewportName}.detail.accessManageButton.aria`, 'Manage access', layout?.accessManageButton?.ariaLabel);

  compareWithinViewport(`viewportMatrix.${viewportName}.detail.surface`, layout?.surface?.rect, width, height, { bottom: false });
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.header`, layout?.header?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.composer`, layout?.composer?.rect, width, height, { bottom: false });
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.addButton`, layout?.addButton?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.modelButton`, layout?.modelButton?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.settingsButton`, layout?.settingsButton?.rect, width, height);
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.accessSection`, layout?.accessSection?.rect, width, height, { bottom: false });
  compareWithinViewport(`viewportMatrix.${viewportName}.detail.accessManageButton`, layout?.accessManageButton?.rect, width, height, { bottom: false });
  compareAtLeast(`viewportMatrix.${viewportName}.detail.shell.positiveWidth`, layout?.shell?.rect?.width, 1);
  compareAtLeast(`viewportMatrix.${viewportName}.detail.composer.positiveHeight`, layout?.composer?.rect?.height, 1);

  if (width <= workspaceMobileSidebarMaxWidth) {
    compareString(`viewportMatrix.${viewportName}.detail.mobile.columns`, true, layout?.shell?.style?.gridTemplateColumns?.split(' ').length === 1);
    compareAtLeast(`viewportMatrix.${viewportName}.detail.mobile.sidePanelBelowMain`, layout?.sidePanel?.rect?.top, (layout?.main?.rect?.bottom ?? 0) - 1);
  } else {
    compareString(`viewportMatrix.${viewportName}.detail.desktop.columns`, true, (layout?.shell?.style?.gridTemplateColumns?.split(' ').length ?? 0) >= 2);
    compareAtLeast(`viewportMatrix.${viewportName}.detail.desktop.sidePanelRightOfMain`, layout?.sidePanel?.rect?.left, (layout?.main?.rect?.right ?? 0) - 1);
  }
}

function checkProjectAccessDialogLayout() {
  const access = localAccessPanel;
  compareString('projectAccess.dialog.role', 'dialog', access.dialog?.role);
  compareString('projectAccess.dialog.ariaLabel', 'Manage access', access.dialog?.ariaLabel);
  compareString('projectAccess.dialog.ariaModal', 'true', access.dialog?.ariaModal);
  compareString('projectAccess.canManageMembers', 'true', access.canManageMembers);
  compareString('projectAccess.dialogClosed', true, access.dialogClosed);
  compareString('projectAccess.escapeClosed', true, access.escapeClosed);
  compareString('projectAccess.closeButtonClosed', true, access.closeButtonClosed);
  compareString('projectAccess.section.ariaLabel', 'Access', access.section?.ariaLabel);
  compareString('projectAccess.section.text.includesAccess', true, normalizedUiText(access.section?.text).includes('Access'));
  compareString('projectAccess.section.text.includesUser', true, normalizedUiText(access.section?.text).includes('Claude user'));
  compareString('projectAccess.section.text.includesRole', true, normalizedUiText(access.section?.text).includes('Can edit'));
  compareString('projectAccess.section.display', 'grid', access.section?.style?.display);
  compareString('projectAccess.section.padding', '16px 22px', access.section?.style?.padding);
  compareString('projectAccess.manageButton.ariaLabel', 'Manage access', access.manageButton?.ariaLabel);
  compareString('projectAccess.manageButton.disabled', false, access.manageButton?.disabled);
  compareNumber('projectAccess.manageButton.width', 28, access.manageButton?.rect?.width, rectTolerance);
  compareNumber('projectAccess.manageButton.height', 28, access.manageButton?.rect?.height, rectTolerance);
  compareString('projectAccess.manageOpenClick.method', 'hit-point-mouse-events', access.manageOpenClick?.method);
  compareString('projectAccess.manageOpenClick.ariaLabel', 'Manage access', access.manageOpenClick?.ariaLabel);
  compareString('projectAccess.manageReopenClick.method', 'hit-point-mouse-events', access.manageReopenClick?.method);
  compareString('projectAccess.manageReopenClick.ariaLabel', 'Manage access', access.manageReopenClick?.ariaLabel);
  compareString('projectAccess.manageButtonState.before.tag', 'button', access.manageButtonState?.before?.tag);
  compareString('projectAccess.manageButtonState.before.ariaLabel', 'Manage access', access.manageButtonState?.before?.ariaLabel);
  compareNumber('projectAccess.manageButtonState.before.width', 28, access.manageButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('projectAccess.manageButtonState.before.height', 28, access.manageButtonState?.before?.rect?.height, rectTolerance);
  compareString('projectAccess.manageButtonState.before.background', 'rgba(0, 0, 0, 0)', access.manageButtonState?.before?.style?.backgroundColor);
  compareString('projectAccess.manageButtonState.before.borderRadius', '7px', access.manageButtonState?.before?.style?.borderRadius);
  compareString('projectAccess.manageButtonState.before.color', 'rgb(11, 11, 11)', access.manageButtonState?.before?.style?.color);
  compareString('projectAccess.manageButtonState.before.transform', 'matrix(1, 0, 0, 1, 8, 0)', access.manageButtonState?.before?.style?.transform);
  compareString('projectAccess.manageButtonState.hover.matchesHover', true, access.manageButtonState?.hover?.matchesHover);
  compareString('projectAccess.manageButtonState.hover.background', 'rgb(239, 238, 235)', access.manageButtonState?.hover?.style?.backgroundColor);
  compareString('projectAccess.manageButtonState.hover.color', 'rgb(11, 11, 11)', access.manageButtonState?.hover?.style?.color);
  compareString('projectAccess.manageButtonState.focus.active', true, access.manageButtonState?.focus?.active);
  compareString('projectAccess.manageButtonState.focus.matchesFocus', true, access.manageButtonState?.focus?.matchesFocus);
  compareString('projectAccess.manageButtonState.focus.outlineStyle', 'solid', access.manageButtonState?.focus?.style?.outlineStyle);
  compareString('projectAccess.manageButtonState.focus.outlineWidth', '2px', access.manageButtonState?.focus?.style?.outlineWidth);
  checkProjectAccessManageButtonExactMetrics(access);
  compareString('projectAccess.closeClick.method', 'hit-point-mouse-events', access.closeClick?.method);
  compareString('projectAccess.closeClick.ariaLabel', 'Close', access.closeClick?.ariaLabel);
  compareString('projectAccess.closeButtonState.closed', true, access.closeButtonState?.closed);
  compareString('projectAccess.closeButtonState.before.tag', 'button', access.closeButtonState?.before?.tag);
  compareString('projectAccess.closeButtonState.before.ariaLabel', 'Close', access.closeButtonState?.before?.ariaLabel);
  compareNumber('projectAccess.closeButtonState.before.width', 32, access.closeButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('projectAccess.closeButtonState.before.height', 32, access.closeButtonState?.before?.rect?.height, rectTolerance);
  compareString('projectAccess.closeButtonState.before.background', 'rgba(0, 0, 0, 0)', access.closeButtonState?.before?.style?.backgroundColor);
  compareString('projectAccess.closeButtonState.before.borderRadius', '8px', access.closeButtonState?.before?.style?.borderRadius);
  compareString('projectAccess.closeButtonState.before.color', 'rgb(18, 18, 18)', access.closeButtonState?.before?.style?.color);
  compareString('projectAccess.closeButtonState.hover.matchesHover', true, access.closeButtonState?.hover?.matchesHover);
  compareString('projectAccess.closeButtonState.hover.background', 'rgb(239, 238, 235)', access.closeButtonState?.hover?.style?.backgroundColor);
  compareString('projectAccess.closeButtonState.hover.color', 'rgb(18, 18, 18)', access.closeButtonState?.hover?.style?.color);
  compareString('projectAccess.closeButtonState.focus.active', true, access.closeButtonState?.focus?.active);
  compareString('projectAccess.closeButtonState.focus.matchesFocus', true, access.closeButtonState?.focus?.matchesFocus);
  compareString('projectAccess.closeButtonState.focus.outlineStyle', 'solid', access.closeButtonState?.focus?.style?.outlineStyle);
  compareString('projectAccess.closeButtonState.focus.outlineWidth', '2px', access.closeButtonState?.focus?.style?.outlineWidth);
  compareWithinViewport('projectAccess.dialog', access.dialog?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareWithinViewport('projectAccess.heading', access.heading?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareWithinViewport('projectAccess.inviteRow', access.inviteRow?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareWithinViewport('projectAccess.membersBlock', access.membersBlock?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareWithinViewport('projectAccess.permissionsBlock', access.permissionsBlock?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareWithinViewport('projectAccess.groupsBlock', access.groupsBlock?.rect, localMetrics.viewport.width, localMetrics.viewport.height);
  compareNumber('projectAccess.dialog.width', 536, access.dialog?.rect?.width, rectTolerance);
  compareNumber('projectAccess.dialog.x', 585.5, access.dialog?.rect?.x, rectTolerance);
  compareNumber('projectAccess.dialog.y', 176, access.dialog?.rect?.y, rectTolerance);
  compareNumber('projectAccess.dialog.height', 524, access.dialog?.rect?.height, rectTolerance);
  compareString('projectAccess.dialog.background', 'rgb(255, 253, 250)', access.dialog?.style?.backgroundColor);
  compareString('projectAccess.dialog.display', 'grid', access.dialog?.style?.display);
  compareString('projectAccess.dialog.padding', '24px', access.dialog?.style?.padding);
  compareString('projectAccess.dialog.gap', '13px', access.dialog?.style?.gap);
  compareNumber('projectAccess.dialog.borderRadius', 12, numberValue(cssNumber(access.dialog?.style?.borderRadius)), rectTolerance);
  compareString('projectAccess.dialog.text.includesProjectName', true, normalizedUiText(access.dialog?.text).includes('Evidence review detail edited'));
  compareString('projectAccess.dialog.text.includesInvite', true, normalizedUiText(access.dialog?.text).includes('Invite'));
  compareString('projectAccess.dialog.text.includesPermissions', true, normalizedUiText(access.dialog?.text).includes('PermissionsManage project settingsEdit project knowledgeManage members'));
  compareString('projectAccess.heading.text', 'Manage accessEvidence review detail edited', normalizedUiText(access.heading?.text));
  compareNumber('projectAccess.heading.x', 610.5, access.heading?.rect?.x, rectTolerance);
  compareNumber('projectAccess.heading.y', 201, access.heading?.rect?.y, rectTolerance);
  compareNumber('projectAccess.heading.width', 492.19, access.heading?.rect?.width, rectTolerance);
  compareNumber('projectAccess.heading.height', 84, access.heading?.rect?.height, rectTolerance);
  compareString('projectAccess.heading.display', 'flex', access.heading?.style?.display);
  compareString('projectAccess.heading.padding', '22px 22px 16px', access.heading?.style?.padding);
  compareString('projectAccess.heading.gap', '24px', access.heading?.style?.gap);
  compareString('projectAccess.inviteRow.text', 'Invite', normalizedUiText(access.inviteRow?.text));
  compareNumber('projectAccess.inviteRow.x', 610.5, access.inviteRow?.rect?.x, rectTolerance);
  compareNumber('projectAccess.inviteRow.y', 298, access.inviteRow?.rect?.y, rectTolerance);
  compareNumber('projectAccess.inviteRow.width', 492.19, access.inviteRow?.rect?.width, rectTolerance);
  compareNumber('projectAccess.inviteRow.height', 54, access.inviteRow?.rect?.height, rectTolerance);
  compareString('projectAccess.inviteRow.display', 'grid', access.inviteRow?.style?.display);
  compareString('projectAccess.inviteRow.padding', '0px 22px 18px', access.inviteRow?.style?.padding);
  compareString('projectAccess.inviteRow.gap', '8px', access.inviteRow?.style?.gap);
  compareString('projectAccess.membersBlock.ariaLabel', 'Members', access.membersBlock?.ariaLabel);
  compareString('projectAccess.membersBlock.text', 'MembersCUClaude userclaude.user@example.comCan edit', normalizedUiText(access.membersBlock?.text));
  compareNumber('projectAccess.membersBlock.x', 610.5, access.membersBlock?.rect?.x, rectTolerance);
  compareNumber('projectAccess.membersBlock.y', 365, access.membersBlock?.rect?.y, rectTolerance);
  compareNumber('projectAccess.membersBlock.width', 492.19, access.membersBlock?.rect?.width, rectTolerance);
  compareNumber('projectAccess.membersBlock.height', 112, access.membersBlock?.rect?.height, rectTolerance);
  compareString('projectAccess.membersBlock.display', 'grid', access.membersBlock?.style?.display);
  compareString('projectAccess.membersBlock.padding', '17px 22px', access.membersBlock?.style?.padding);
  compareString('projectAccess.membersBlock.gap', '10px', access.membersBlock?.style?.gap);
  compareString('projectAccess.permissionsBlock.ariaLabel', 'Permissions', access.permissionsBlock?.ariaLabel);
  compareString('projectAccess.permissionsBlock.text', 'PermissionsManage project settingsEdit project knowledgeManage members', normalizedUiText(access.permissionsBlock?.text));
  compareNumber('projectAccess.permissionsBlock.x', 610.5, access.permissionsBlock?.rect?.x, rectTolerance);
  compareNumber('projectAccess.permissionsBlock.y', 490, access.permissionsBlock?.rect?.y, rectTolerance);
  compareNumber('projectAccess.permissionsBlock.width', 492.19, access.permissionsBlock?.rect?.width, rectTolerance);
  compareNumber('projectAccess.permissionsBlock.height', 91, access.permissionsBlock?.rect?.height, rectTolerance);
  compareString('projectAccess.permissionsBlock.display', 'grid', access.permissionsBlock?.style?.display);
  compareString('projectAccess.permissionsBlock.padding', '17px 22px', access.permissionsBlock?.style?.padding);
  compareString('projectAccess.permissionsBlock.gap', '10px', access.permissionsBlock?.style?.gap);
  compareString('projectAccess.groupsBlock.ariaLabel', 'Groups', access.groupsBlock?.ariaLabel);
  compareString('projectAccess.groupsBlock.text', 'GroupsNo groups available', normalizedUiText(access.groupsBlock?.text));
  compareNumber('projectAccess.groupsBlock.x', 610.5, access.groupsBlock?.rect?.x, rectTolerance);
  compareNumber('projectAccess.groupsBlock.y', 594, access.groupsBlock?.rect?.y, rectTolerance);
  compareNumber('projectAccess.groupsBlock.width', 492.19, access.groupsBlock?.rect?.width, rectTolerance);
  compareNumber('projectAccess.groupsBlock.height', 81, access.groupsBlock?.rect?.height, rectTolerance);
  compareString('projectAccess.groupsBlock.display', 'grid', access.groupsBlock?.style?.display);
  compareString('projectAccess.groupsBlock.padding', '17px 22px', access.groupsBlock?.style?.padding);
  compareString('projectAccess.groupsBlock.gap', '10px', access.groupsBlock?.style?.gap);
  compareString('projectAccess.inviteInput.disabled', true, access.inviteInput?.disabled);
  compareString('projectAccess.inviteInput.ariaLabel', 'Invite people', access.inviteInput?.ariaLabel);
  compareString('projectAccess.inviteInput.text', '', access.inviteInput?.text);
  compareNumber('projectAccess.inviteInput.x', 632.5, access.inviteInput?.rect?.x, rectTolerance);
  compareNumber('projectAccess.inviteInput.y', 298, access.inviteInput?.rect?.y, rectTolerance);
  compareNumber('projectAccess.inviteInput.width', 375.09, access.inviteInput?.rect?.width, rectTolerance);
  compareNumber('projectAccess.inviteInput.height', 36, access.inviteInput?.rect?.height, rectTolerance);
  compareString('projectAccess.inviteInput.background', 'rgb(255, 253, 250)', access.inviteInput?.style?.backgroundColor);
  compareString('projectAccess.inviteInput.borderRadius', '9px', access.inviteInput?.style?.borderRadius);
  compareString('projectAccess.inviteInput.display', 'block', access.inviteInput?.style?.display);
  compareString('projectAccess.inviteInput.fontSize', '14px', access.inviteInput?.style?.fontSize);
  compareString('projectAccess.inviteInput.fontWeight', '400', access.inviteInput?.style?.fontWeight);
  compareString('projectAccess.inviteInput.padding', '10px 11px', access.inviteInput?.style?.padding);
  compareString('projectAccess.inviteButton.disabled', true, access.inviteButton?.disabled);
  compareString('projectAccess.inviteButton.text', 'Invite', normalizedUiText(access.inviteButton?.text));
  compareNumber('projectAccess.inviteButton.x', 1015.59, access.inviteButton?.rect?.x, rectTolerance);
  compareNumber('projectAccess.inviteButton.y', 298, access.inviteButton?.rect?.y, rectTolerance);
  compareNumber('projectAccess.inviteButton.width', 63.03, access.inviteButton?.rect?.width, rectTolerance);
  compareNumber('projectAccess.inviteButton.height', 36, access.inviteButton?.rect?.height, rectTolerance);
  compareString('projectAccess.inviteButton.background', 'rgb(20, 20, 19)', access.inviteButton?.style?.backgroundColor);
  compareString('projectAccess.inviteButton.borderRadius', '9px', access.inviteButton?.style?.borderRadius);
  compareString('projectAccess.inviteButton.display', 'block', access.inviteButton?.style?.display);
  compareString('projectAccess.inviteButton.fontSize', '13px', access.inviteButton?.style?.fontSize);
  compareString('projectAccess.inviteButton.fontWeight', '560', access.inviteButton?.style?.fontWeight);
  compareString('projectAccess.inviteButton.padding', '0px 13px', access.inviteButton?.style?.padding);
  compareString('projectAccess.inviteButton.click.method', 'hit-point-mouse-events', access.inviteAttempt?.click?.method);
  compareString('projectAccess.inviteButton.click.text', 'Invite', access.inviteAttempt?.click?.text);
  compareString('projectAccess.inviteButton.click.disabled', true, access.inviteAttempt?.click?.disabled);
  compareNumber('projectAccess.inviteButton.click.x', 1045.05, access.inviteAttempt?.click?.x, rectTolerance);
  compareNumber('projectAccess.inviteButton.click.y', 316, access.inviteAttempt?.click?.y, rectTolerance);
  compareString('projectAccess.inviteAttempt.inputDisabled', true, access.inviteAttempt?.inputDisabled);
  compareString('projectAccess.inviteAttempt.buttonDisabled', true, access.inviteAttempt?.buttonDisabled);
  compareNumber('projectAccess.inviteAttempt.noMutationEvents', 0, access.inviteAttempt?.mutationEventsAfterDisabledClick?.length, 0);
  compareNumber('projectAccess.sideMemberRows.count', 1, access.memberRows?.length, 0);
  compareString('projectAccess.sideMemberRows.0.text', 'CUClaude userCan edit', normalizedUiText(access.memberRows?.[0]?.text));
  compareNumber('projectAccess.sideMemberRows.0.x', 1044.89, access.memberRows?.[0]?.rect?.x, rectTolerance);
  compareNumber('projectAccess.sideMemberRows.0.y', 485, access.memberRows?.[0]?.rect?.y, rectTolerance);
  compareNumber('projectAccess.sideMemberRows.0.width', 397, access.memberRows?.[0]?.rect?.width, rectTolerance);
  compareNumber('projectAccess.sideMemberRows.0.height', 46, access.memberRows?.[0]?.rect?.height, rectTolerance);
  compareString('projectAccess.sideMemberRows.0.background', 'rgb(251, 250, 247)', access.memberRows?.[0]?.style?.backgroundColor);
  compareString('projectAccess.sideMemberRows.0.borderRadius', '9px', access.memberRows?.[0]?.style?.borderRadius);
  compareString('projectAccess.sideMemberRows.0.display', 'grid', access.memberRows?.[0]?.style?.display);
  compareString('projectAccess.sideMemberRows.0.padding', '0px 6px', access.memberRows?.[0]?.style?.padding);
  compareString('projectAccess.sideMemberRows.0.gap', '8px', access.memberRows?.[0]?.style?.gap);
  compareNumber('projectAccess.dialogMemberRows.count', 1, access.dialogMemberRows?.length, 0);
  compareString('projectAccess.dialogMemberRows.0.text', 'CUClaude userclaude.user@example.comCan edit', normalizedUiText(access.dialogMemberRows?.[0]?.text));
  compareString('projectAccess.dialogMemberRows.0.name', 'Claude user', access.dialogMemberRows?.[0]?.name);
  compareString('projectAccess.dialogMemberRows.0.detail', 'claude.user@example.com', access.dialogMemberRows?.[0]?.detail);
  compareString('projectAccess.dialogMemberRows.0.roleLabel', 'Can edit', access.dialogMemberRows?.[0]?.roleLabel);
  compareNumber('projectAccess.dialogMemberRows.0.x', 632.5, access.dialogMemberRows?.[0]?.rect?.x, rectTolerance);
  compareNumber('projectAccess.dialogMemberRows.0.y', 411, access.dialogMemberRows?.[0]?.rect?.y, rectTolerance);
  compareNumber('projectAccess.dialogMemberRows.0.width', 448.19, access.dialogMemberRows?.[0]?.rect?.width, rectTolerance);
  compareNumber('projectAccess.dialogMemberRows.0.height', 49, access.dialogMemberRows?.[0]?.rect?.height, rectTolerance);
  compareString('projectAccess.dialogMemberRows.0.background', 'rgb(251, 250, 247)', access.dialogMemberRows?.[0]?.style?.backgroundColor);
  compareString('projectAccess.dialogMemberRows.0.borderRadius', '10px', access.dialogMemberRows?.[0]?.style?.borderRadius);
  compareString('projectAccess.dialogMemberRows.0.display', 'grid', access.dialogMemberRows?.[0]?.style?.display);
  compareString('projectAccess.dialogMemberRows.0.padding', '7px 8px', access.dialogMemberRows?.[0]?.style?.padding);
  compareString('projectAccess.dialogMemberRows.0.gap', '10px', access.dialogMemberRows?.[0]?.style?.gap);
  compareJson(
    'projectAccess.permissionChip.order',
    ['Manage project settings', 'Edit project knowledge', 'Manage members'],
    (access.permissionChips ?? []).map((chip) => chip.text),
  );
  compareJson(
    'projectAccess.permissionChip.enabled',
    ['true', 'true', 'true'],
    (access.permissionChips ?? []).map((chip) => chip.enabled),
  );
  compareString('projectAccess.groups.emptyText', 'GroupsNo groups available', normalizedUiText(access.groupText));
  compareAtLeast('projectAccess.heading.beforeInvite', access.inviteRow?.rect?.top, access.heading?.rect?.bottom ?? 0);
  compareAtLeast('projectAccess.invite.beforeMembers', access.membersBlock?.rect?.top, access.inviteRow?.rect?.bottom ?? 0);
  compareAtLeast('projectAccess.members.beforePermissions', access.permissionsBlock?.rect?.top, access.membersBlock?.rect?.bottom ?? 0);
  compareAtLeast('projectAccess.permissions.beforeGroups', access.groupsBlock?.rect?.top, access.permissionsBlock?.rect?.bottom ?? 0);
  for (const [index, chip] of (access.permissionChips ?? []).entries()) {
    const expectedChipRects = [
      { x: 632.5, y: 536, width: 159.31 },
      { x: 797.81, y: 536, width: 152.45 },
      { x: 956.27, y: 536, width: 124.42 },
    ];
    const expectedChipRect = expectedChipRects[index];
    compareNumber(`projectAccess.permissionChip.${index}.x`, expectedChipRect?.x, chip.rect?.x, rectTolerance);
    compareNumber(`projectAccess.permissionChip.${index}.y`, expectedChipRect?.y, chip.rect?.y, rectTolerance);
    compareNumber(`projectAccess.permissionChip.${index}.width`, expectedChipRect?.width, chip.rect?.width, rectTolerance);
    compareAtLeast(`projectAccess.permissionChip.${index}.positiveWidth`, chip.rect?.width, 1);
    compareNumber(`projectAccess.permissionChip.${index}.height`, 28, chip.rect?.height, rectTolerance);
    compareString(`projectAccess.permissionChip.${index}.background`, 'rgb(231, 240, 223)', chip.style?.backgroundColor);
    compareString(`projectAccess.permissionChip.${index}.borderRadius`, '999px', chip.style?.borderRadius);
    compareString(`projectAccess.permissionChip.${index}.display`, 'flex', chip.style?.display);
    compareString(`projectAccess.permissionChip.${index}.fontSize`, '12px', chip.style?.fontSize);
    compareString(`projectAccess.permissionChip.${index}.fontWeight`, '520', chip.style?.fontWeight);
    compareString(`projectAccess.permissionChip.${index}.padding`, '0px 10px', chip.style?.padding);
  }
}

function checkProjectAccessManageButtonExactMetrics(access) {
  const expectedManageButtonX = 1421.89;
  const states = [
    ['before', access.manageButtonState?.before, false, false, false, 'rgba(0, 0, 0, 0)', 'none', '0px'],
    ['hover', access.manageButtonState?.hover, false, true, false, 'rgb(239, 238, 235)', 'none', '0px'],
    ['focus', access.manageButtonState?.focus, true, true, true, 'rgb(239, 238, 235)', 'solid', '2px'],
  ];

  for (const [state, button, active, matchesHover, matchesFocus, backgroundColor, outlineStyle, outlineWidth] of states) {
    const prefix = `projectAccess.manageButtonState.${state}.exact`;
    compareString(`${prefix}.tag`, 'button', button?.tag);
    compareString(`${prefix}.text`, '', button?.text);
    compareString(`${prefix}.ariaLabel`, 'Manage access', button?.ariaLabel);
    compareString(`${prefix}.disabled`, false, button?.disabled);
    compareString(`${prefix}.active`, active, button?.active);
    compareString(`${prefix}.matchesHover`, matchesHover, button?.matchesHover);
    compareString(`${prefix}.matchesFocus`, matchesFocus, button?.matchesFocus);
    compareNumber(`${prefix}.x`, expectedManageButtonX, button?.rect?.x, rectTolerance);
    compareNumber(`${prefix}.y`, 455, button?.rect?.y, rectTolerance);
    compareNumber(`${prefix}.width`, 28, button?.rect?.width, rectTolerance);
    compareNumber(`${prefix}.height`, 28, button?.rect?.height, rectTolerance);
    compareString(`${prefix}.background`, backgroundColor, button?.style?.backgroundColor);
    compareString(`${prefix}.borderColor`, 'rgb(11, 11, 11)', button?.style?.borderColor);
    compareString(`${prefix}.borderRadius`, '7px', button?.style?.borderRadius);
    compareString(`${prefix}.color`, 'rgb(11, 11, 11)', button?.style?.color);
    compareString(`${prefix}.display`, 'grid', button?.style?.display);
    compareString(`${prefix}.fontSize`, '16px', button?.style?.fontSize);
    compareString(`${prefix}.fontWeight`, '400', button?.style?.fontWeight);
    compareString(`${prefix}.outlineStyle`, outlineStyle, button?.style?.outlineStyle);
    compareString(`${prefix}.outlineWidth`, outlineWidth, button?.style?.outlineWidth);
    compareString(`${prefix}.padding`, '1px 6px', button?.style?.padding);
    compareString(`${prefix}.transform`, 'matrix(1, 0, 0, 1, 8, 0)', button?.style?.transform);
  }
}

function checkProjectsListControls() {
  const base = localListMetrics.base;
  const sortButton = officialChromeProjectsControl((control) => control.ariaLabel === 'Sort projects');
  const newButton = officialChromeProjectsControl((control) => normalizedUiText(control.text) === 'New project');
  const searchInput = officialChromeProjectsControl((control) => control.ariaLabel === 'Search projects');
  const projectsHeading = officialChromeProjectsHeading();
  const expectedSearchShell = {
    x: searchInput?.x == null ? undefined : searchInput.x - 44,
    y: searchInput?.y,
    width: searchInput?.width == null ? undefined : searchInput.width + 60,
    height: searchInput?.height,
  };

  compareRect('projectsList.heading.chromeOfficial.rect', projectsHeading, base.heading?.rect, ['x', 'y', 'height']);
  compareRect('projectsList.sortButton.rect', sortButton, base.sortButton?.rect, ['x', 'y', 'width', 'height']);
  compareString('projectsList.sortButton.aria', sortButton?.ariaLabel, base.sortButton?.ariaLabel);
  compareString('projectsList.sortButton.localText', 'Sort by Last updated', normalizedUiText(base.sortButton?.text));
  compareString('projectsList.sortButton.officialTextRedacted', '[redacted official visible text]', normalizedUiText(sortButton?.text));
  compareString('projectsList.sortButtonState.noSortMenuOpened', true, base.sortButtonState?.noSortMenuOpened);
  compareString('projectsList.sortButtonState.before.tag', 'button', base.sortButtonState?.before?.tag);
  compareString('projectsList.sortButtonState.before.aria', 'Sort projects', base.sortButtonState?.before?.ariaLabel);
  compareString('projectsList.sortButtonState.before.text', 'Sort by Last updated', base.sortButtonState?.before?.text);
  compareString('projectsList.sortButtonState.before.expanded', 'false', base.sortButtonState?.before?.ariaExpanded);
  compareNumber('projectsList.sortButtonState.before.width', 185, base.sortButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('projectsList.sortButtonState.before.height', 32, base.sortButtonState?.before?.rect?.height, rectTolerance);
  compareString('projectsList.sortButtonState.before.background', 'rgb(242, 241, 234)', base.sortButtonState?.before?.style?.backgroundColor);
  compareString('projectsList.sortButtonState.before.borderRadius', '8px', base.sortButtonState?.before?.style?.borderRadius);
  compareString('projectsList.sortButtonState.before.color', 'rgb(18, 18, 18)', base.sortButtonState?.before?.style?.color);
  compareString('projectsList.sortButtonState.before.display', 'inline-flex', base.sortButtonState?.before?.style?.display);
  compareString('projectsList.sortButtonState.before.fontSize', '13px', base.sortButtonState?.before?.style?.fontSize);
  compareString('projectsList.sortButtonState.before.fontWeight', '650', base.sortButtonState?.before?.style?.fontWeight);
  compareString('projectsList.sortButtonState.before.padding', '0px 11px', base.sortButtonState?.before?.style?.padding);
  compareString('projectsList.sortButtonState.hover.matchesHover', true, base.sortButtonState?.hover?.matchesHover);
  compareString('projectsList.sortButtonState.hover.expanded', 'false', base.sortButtonState?.hover?.ariaExpanded);
  compareString('projectsList.sortButtonState.hover.background', 'rgb(242, 241, 234)', base.sortButtonState?.hover?.style?.backgroundColor);
  compareString('projectsList.sortButtonState.hover.color', 'rgb(18, 18, 18)', base.sortButtonState?.hover?.style?.color);
  compareString('projectsList.sortButtonState.focus.active', true, base.sortButtonState?.focus?.active);
  compareString('projectsList.sortButtonState.focus.matchesFocus', true, base.sortButtonState?.focus?.matchesFocus);
  compareString('projectsList.sortButtonState.focus.expanded', 'false', base.sortButtonState?.focus?.ariaExpanded);
  compareString('projectsList.sortButtonState.focus.background', 'rgb(242, 241, 234)', base.sortButtonState?.focus?.style?.backgroundColor);
  compareString('projectsList.sortButtonState.focus.outlineStyle', 'solid', base.sortButtonState?.focus?.style?.outlineStyle);
  compareString('projectsList.sortButtonState.focus.outlineWidth', '2px', base.sortButtonState?.focus?.style?.outlineWidth);
  compareString('projectsList.sortButtonState.afterFocus.sortMenuHidden', false, base.sortButtonState?.afterFocus?.sortMenuPresent);
  compareString('projectsList.sortButtonState.afterFocus.expanded', 'false', base.sortButtonState?.afterFocus?.expanded);
  compareString('projectsList.sortButtonState.afterFocus.activeText', 'Sort by Last updated', base.sortButtonState?.afterFocus?.activeText);
  checkProjectsSortButtonExactMetrics(base);

  compareRect('projectsList.newButton.rect', newButton, base.newButton?.rect, ['x', 'y', 'width', 'height']);
  compareString('projectsList.newButton.text', normalizedUiText(newButton?.text), normalizedUiText(base.newButton?.text));
  compareString('projectsList.newProjectButtonState.noDialogOpened', true, base.newProjectButtonState?.noDialogOpened);
  compareString('projectsList.newProjectButtonState.before.tag', 'button', base.newProjectButtonState?.before?.tag);
  compareString('projectsList.newProjectButtonState.before.text', 'New project', base.newProjectButtonState?.before?.text);
  compareNumber('projectsList.newProjectButtonState.before.width', 107, base.newProjectButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('projectsList.newProjectButtonState.before.height', 32, base.newProjectButtonState?.before?.rect?.height, rectTolerance);
  compareString('projectsList.newProjectButtonState.before.background', 'rgb(20, 20, 19)', base.newProjectButtonState?.before?.style?.backgroundColor);
  compareString('projectsList.newProjectButtonState.before.borderRadius', '8px', base.newProjectButtonState?.before?.style?.borderRadius);
  compareString('projectsList.newProjectButtonState.before.color', 'rgb(255, 253, 250)', base.newProjectButtonState?.before?.style?.color);
  compareString('projectsList.newProjectButtonState.before.display', 'flex', base.newProjectButtonState?.before?.style?.display);
  compareString('projectsList.newProjectButtonState.before.fontSize', '13px', base.newProjectButtonState?.before?.style?.fontSize);
  compareString('projectsList.newProjectButtonState.before.fontWeight', '650', base.newProjectButtonState?.before?.style?.fontWeight);
  compareString('projectsList.newProjectButtonState.before.padding', '0px 11px', base.newProjectButtonState?.before?.style?.padding);
  compareString('projectsList.newProjectButtonState.hover.matchesHover', true, base.newProjectButtonState?.hover?.matchesHover);
  compareString('projectsList.newProjectButtonState.hover.background', 'rgb(20, 20, 19)', base.newProjectButtonState?.hover?.style?.backgroundColor);
  compareString('projectsList.newProjectButtonState.hover.color', 'rgb(255, 253, 250)', base.newProjectButtonState?.hover?.style?.color);
  compareString('projectsList.newProjectButtonState.focus.active', true, base.newProjectButtonState?.focus?.active);
  compareString('projectsList.newProjectButtonState.focus.matchesFocus', true, base.newProjectButtonState?.focus?.matchesFocus);
  compareString('projectsList.newProjectButtonState.focus.background', 'rgb(20, 20, 19)', base.newProjectButtonState?.focus?.style?.backgroundColor);
  compareString('projectsList.newProjectButtonState.focus.outlineStyle', 'solid', base.newProjectButtonState?.focus?.style?.outlineStyle);
  compareString('projectsList.newProjectButtonState.focus.outlineWidth', '2px', base.newProjectButtonState?.focus?.style?.outlineWidth);
  compareString('projectsList.newProjectButtonState.afterFocus.dialogHidden', false, base.newProjectButtonState?.afterFocus?.dialogPresent);
  compareString('projectsList.newProjectButtonState.afterFocus.activeText', 'New project', base.newProjectButtonState?.afterFocus?.activeText);
  checkProjectsNewProjectButtonExactMetrics(base);

  compareRect('projectsList.searchShell.rect', expectedSearchShell, base.searchShell?.rect, ['x', 'y', 'width', 'height']);
  compareRect('projectsList.searchInput.rect', searchInput, base.searchInput?.rect, ['x', 'y', 'width', 'height']);
  compareString('projectsList.searchInput.role', searchInput?.role, base.searchInput?.role);
  compareString('projectsList.searchInput.aria', searchInput?.ariaLabel, base.searchInput?.ariaLabel);
  compareString('projectsList.searchInput.placeholder', searchInput?.placeholder, base.searchInput?.placeholder);
  checkProjectsListSearchExactMetrics(base);
  checkProjectsListFirstRowExactMetrics(base);
}

function checkOfficialLiveProjectsChromeAuthenticatedNavigationVisual() {
  const base = localListMetrics.base;
  const localSidebar = base.sidebarTop;
  const localLinks = localSidebar?.links ?? [];
  const officialNavigation = officialLiveProjectsChromeAuthenticatedLayout.navigationAnchors ?? [];
  const expectedNavigation = [
    ['New chat', '/new', 'new', false],
    ['Chats', '/recents', 'chats', false],
    ['Projects', '/projects', 'projects', true],
    ['Artifacts', '/artifacts', 'artifacts', false],
    ['Customize', '/customize', 'customize', false],
  ];

  compareString(
    'projectsList.globalNav.officialAuthenticated.action.id',
    'official-live-projects-chrome-authenticated-2026-06-23',
    officialLiveProjectsChromeAuthenticatedAction.id,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.source',
    'official-live-shape-only',
    officialLiveProjectsChromeAuthenticatedAction.source,
  );
  compareString('projectsList.globalNav.officialAuthenticated.action.route', '/projects', officialLiveProjectsChromeAuthenticatedAction.route);
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.safety.credentialValuesPersisted',
    false,
    officialLiveProjectsChromeAuthenticatedAction.safety?.credentialValuesPersisted,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.safety.requestBodiesPersisted',
    false,
    officialLiveProjectsChromeAuthenticatedAction.safety?.requestBodiesPersisted,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.safety.responseBodiesPersisted',
    false,
    officialLiveProjectsChromeAuthenticatedAction.safety?.responseBodiesPersisted,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.safety.headerValuesPersisted',
    false,
    officialLiveProjectsChromeAuthenticatedAction.safety?.headerValuesPersisted,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.action.safety.browserStorageRead',
    false,
    officialLiveProjectsChromeAuthenticatedAction.safety?.browserStorageRead,
  );
  compareString(
    'projectsList.globalNav.officialAuthenticated.network.noUnsafeAccountBoundaryPaths',
    true,
    officialLiveProjectsChromeAuthenticatedNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
  compareString('projectsList.globalNav.officialAuthenticated.dom.title', 'Projects - Claude', officialLiveProjectsChromeAuthenticatedDom.title);
  compareString('projectsList.globalNav.officialAuthenticated.dom.urlPath', '/projects', officialLiveProjectsChromeAuthenticatedDom.urlPath);
  compareNumber(
    'projectsList.globalNav.sidebarWidth',
    officialLiveProjectsChromeAuthenticatedLayout.mainAnchors?.sidebarWidth,
    localSidebar?.nav?.rect?.width,
    rectTolerance,
  );
  compareNumber(
    'projectsList.globalNav.localLinkCount',
    expectedNavigation.length,
    localLinks.length,
    0,
  );
  compareNumber(
    'projectsList.globalNav.officialLinkCount',
    expectedNavigation.length,
    officialNavigation.length,
    0,
  );
  compareString(
    'projectsList.globalNav.productLinksDeferred',
    0,
    localSidebar?.productLinks?.length ?? 0,
  );

  expectedNavigation.forEach(([label, href, route, active], index) => {
    const officialAnchor = officialNavigation[index];
    const officialControl = (officialLiveProjectsChromeAuthenticatedDom.controls ?? []).find(
      (control) => control.aria === label && control.href === href,
    );
    const localLink = localLinks[index];
    const prefix = `projectsList.globalNav.${route}`;

    compareString(`${prefix}.official.aria`, label, officialAnchor?.aria);
    compareString(`${prefix}.official.href`, href, officialAnchor?.href);
    compareString(`${prefix}.local.aria`, label, localLink?.ariaLabel);
    compareString(`${prefix}.local.href`, href, localLink?.href);
    compareString(`${prefix}.local.route`, route, localLink?.dataRoute);
    compareString(`${prefix}.local.disabled`, false, localLink?.disabled);
    compareString(`${prefix}.local.active`, String(active), localLink?.dataActive);
    compareString(`${prefix}.local.textStartsWithLabel`, true, normalizedUiText(localLink?.text).startsWith(label));
    compareOfficialChromeRect(`${prefix}.rect`, officialAnchor?.rect, localLink?.rect, {
      keys: ['x', 'y', 'width', 'height'],
      tolerance: rectTolerance,
    });
    if (officialControl) {
      compareString(`${prefix}.style.color`, officialControl.style?.color, localLink?.style?.color);
      compareString(`${prefix}.style.backgroundColor`, officialControl.style?.backgroundColor, localLink?.style?.backgroundColor);
      compareString(`${prefix}.style.borderColor`, officialControl.style?.borderColor, localLink?.style?.borderColor);
      compareStyleNumber(`${prefix}.style.borderRadius`, officialControl.style?.borderRadius, localLink?.style?.borderRadius, typographyTolerance);
      compareStyleNumber(`${prefix}.style.fontSize`, officialControl.style?.fontSize, localLink?.style?.fontSize, typographyTolerance);
      compareStyleNumber(`${prefix}.style.fontWeight`, officialControl.style?.fontWeight, localLink?.style?.fontWeight, 1);
      compareStyleNumber(`${prefix}.style.lineHeight`, officialControl.style?.lineHeight, localLink?.style?.lineHeight, typographyTolerance);
    }
  });
}

function checkProjectsSortButtonExactMetrics(base) {
  const states = [
    ['before', false, false, false, 'none', '0px'],
    ['hover', true, false, false, 'none', '0px'],
    ['focus', true, true, true, 'solid', '2px'],
  ];

  for (const [state, matchesHover, matchesFocus, active, outlineStyle, outlineWidth] of states) {
    const button = base.sortButtonState?.[state];
    const prefix = `projectsList.sortButtonState.${state}.exact`;

    compareString(`${prefix}.tag`, 'button', button?.tag);
    compareString(`${prefix}.text`, 'Sort by Last updated', button?.text);
    compareString(`${prefix}.ariaLabel`, 'Sort projects', button?.ariaLabel);
    compareString(`${prefix}.ariaExpanded`, 'false', button?.ariaExpanded);
    compareString(`${prefix}.disabled`, false, button?.disabled);
    compareString(`${prefix}.active`, active, button?.active);
    compareString(`${prefix}.matchesHover`, matchesHover, button?.matchesHover);
    compareString(`${prefix}.matchesFocus`, matchesFocus, button?.matchesFocus);
    compareNumber(`${prefix}.x`, 1105.5, button?.rect?.x, rectTolerance);
    compareNumber(`${prefix}.y`, 64, button?.rect?.y, rectTolerance);
    compareNumber(`${prefix}.width`, 185, button?.rect?.width, rectTolerance);
    compareNumber(`${prefix}.height`, 32, button?.rect?.height, rectTolerance);
    compareString(`${prefix}.background`, 'rgb(242, 241, 234)', button?.style?.backgroundColor);
    compareString(`${prefix}.borderColor`, 'rgb(18, 18, 18)', button?.style?.borderColor);
    compareString(`${prefix}.borderRadius`, '8px', button?.style?.borderRadius);
    compareString(`${prefix}.color`, 'rgb(18, 18, 18)', button?.style?.color);
    compareString(`${prefix}.display`, 'inline-flex', button?.style?.display);
    compareString(`${prefix}.fontSize`, '13px', button?.style?.fontSize);
    compareString(`${prefix}.fontWeight`, '650', button?.style?.fontWeight);
    compareString(`${prefix}.lineHeight`, 'normal', button?.style?.lineHeight);
    compareString(`${prefix}.outlineStyle`, outlineStyle, button?.style?.outlineStyle);
    compareString(`${prefix}.outlineWidth`, outlineWidth, button?.style?.outlineWidth);
    compareString(`${prefix}.padding`, '0px 11px', button?.style?.padding);
  }
}

function checkProjectsNewProjectButtonExactMetrics(base) {
  const states = [
    ['before', false, false, 'none', '0px'],
    ['hover', true, false, 'none', '0px'],
    ['focus', true, true, 'solid', '2px'],
  ];

  for (const [state, matchesHover, matchesFocus, outlineStyle, outlineWidth] of states) {
    const button = base.newProjectButtonState?.[state];
    const prefix = `projectsList.newProjectButtonState.${state}.exact`;

    compareString(`${prefix}.tag`, 'button', button?.tag);
    compareString(`${prefix}.text`, 'New project', button?.text);
    compareString(`${prefix}.ariaLabel`, null, button?.ariaLabel);
    compareString(`${prefix}.disabled`, false, button?.disabled);
    compareString(`${prefix}.matchesHover`, matchesHover, button?.matchesHover);
    compareString(`${prefix}.matchesFocus`, matchesFocus, button?.matchesFocus);
    compareNumber(`${prefix}.x`, 1302.5, button?.rect?.x, rectTolerance);
    compareNumber(`${prefix}.y`, 64, button?.rect?.y, rectTolerance);
    compareNumber(`${prefix}.width`, 107, button?.rect?.width, rectTolerance);
    compareNumber(`${prefix}.height`, 32, button?.rect?.height, rectTolerance);
    compareString(`${prefix}.background`, 'rgb(20, 20, 19)', button?.style?.backgroundColor);
    compareString(`${prefix}.borderColor`, 'rgb(255, 253, 250)', button?.style?.borderColor);
    compareString(`${prefix}.borderRadius`, '8px', button?.style?.borderRadius);
    compareString(`${prefix}.color`, 'rgb(255, 253, 250)', button?.style?.color);
    compareString(`${prefix}.display`, 'flex', button?.style?.display);
    compareString(`${prefix}.fontSize`, '13px', button?.style?.fontSize);
    compareString(`${prefix}.fontWeight`, '650', button?.style?.fontWeight);
    compareString(`${prefix}.lineHeight`, 'normal', button?.style?.lineHeight);
    compareString(`${prefix}.outlineStyle`, outlineStyle, button?.style?.outlineStyle);
    compareString(`${prefix}.outlineWidth`, outlineWidth, button?.style?.outlineWidth);
    compareString(`${prefix}.padding`, '0px 11px', button?.style?.padding);
  }
}

function checkProjectsListSearchExactMetrics(base) {
  compareNumber('projectsList.searchShell.exact.x', 576.5, base.searchShell?.rect?.x, rectTolerance);
  compareNumber('projectsList.searchShell.exact.y', 120, base.searchShell?.rect?.y, rectTolerance);
  compareNumber('projectsList.searchShell.exact.width', 832, base.searchShell?.rect?.width, rectTolerance);
  compareNumber('projectsList.searchShell.exact.height', 40, base.searchShell?.rect?.height, rectTolerance);
  compareString('projectsList.searchShell.exact.background', 'rgb(242, 241, 234)', base.searchShell?.style?.backgroundColor);
  compareString('projectsList.searchShell.exact.color', 'rgb(109, 106, 96)', base.searchShell?.style?.color);
  compareString('projectsList.searchShell.exact.borderColor', 'rgb(109, 106, 96)', base.searchShell?.style?.borderColor);
  compareString('projectsList.searchShell.exact.borderStyle', 'none', base.searchShell?.style?.borderStyle);
  compareString('projectsList.searchShell.exact.borderWidth', '0px', base.searchShell?.style?.borderWidth);
  compareString('projectsList.searchShell.exact.borderRadius', '8px', base.searchShell?.style?.borderRadius);
  compareString('projectsList.searchShell.exact.boxShadow', 'none', base.searchShell?.style?.boxShadow);
  compareString('projectsList.searchShell.exact.fontSize', '16px', base.searchShell?.style?.fontSize);
  compareString('projectsList.searchShell.exact.fontWeight', '400', base.searchShell?.style?.fontWeight);
  compareString('projectsList.searchShell.exact.padding', '0px', base.searchShell?.style?.padding);
  compareString('projectsList.searchShell.exact.display', 'block', base.searchShell?.style?.display);

  compareNumber('projectsList.searchIcon.exact.x', 588.5, base.searchIcon?.rect?.x, rectTolerance);
  compareNumber('projectsList.searchIcon.exact.y', 132, base.searchIcon?.rect?.y, rectTolerance);
  compareNumber('projectsList.searchIcon.exact.width', 16, base.searchIcon?.rect?.width, rectTolerance);
  compareNumber('projectsList.searchIcon.exact.height', 16, base.searchIcon?.rect?.height, rectTolerance);
  compareString('projectsList.searchIcon.exact.color', 'rgb(109, 106, 96)', base.searchIcon?.style?.color);
  compareString('projectsList.searchIcon.exact.background', 'rgba(0, 0, 0, 0)', base.searchIcon?.style?.backgroundColor);
  compareString('projectsList.searchIcon.exact.borderStyle', 'none', base.searchIcon?.style?.borderStyle);
  compareString('projectsList.searchIcon.exact.borderWidth', '0px', base.searchIcon?.style?.borderWidth);
  compareString('projectsList.searchIcon.exact.fontSize', '16px', base.searchIcon?.style?.fontSize);
  compareString('projectsList.searchIcon.exact.fontWeight', '400', base.searchIcon?.style?.fontWeight);
  compareString('projectsList.searchIcon.exact.padding', '0px', base.searchIcon?.style?.padding);
  compareString('projectsList.searchIcon.exact.display', 'block', base.searchIcon?.style?.display);

  compareNumber('projectsList.searchInput.exact.x', 620.5, base.searchInput?.rect?.x, rectTolerance);
  compareNumber('projectsList.searchInput.exact.y', 120, base.searchInput?.rect?.y, rectTolerance);
  compareNumber('projectsList.searchInput.exact.width', 772, base.searchInput?.rect?.width, rectTolerance);
  compareNumber('projectsList.searchInput.exact.height', 40, base.searchInput?.rect?.height, rectTolerance);
  compareString('projectsList.searchInput.exact.value', '', base.searchInput?.value);
  compareString('projectsList.searchInput.exact.disabled', false, base.searchInput?.disabled);
  compareString('projectsList.searchInput.exact.background', 'rgba(0, 0, 0, 0)', base.searchInput?.style?.backgroundColor);
  compareString('projectsList.searchInput.exact.color', 'rgb(18, 18, 18)', base.searchInput?.style?.color);
  compareString('projectsList.searchInput.exact.borderStyle', 'none', base.searchInput?.style?.borderStyle);
  compareString('projectsList.searchInput.exact.borderWidth', '0px', base.searchInput?.style?.borderWidth);
  compareString('projectsList.searchInput.exact.borderRadius', '0px', base.searchInput?.style?.borderRadius);
  compareString('projectsList.searchInput.exact.boxShadow', 'none', base.searchInput?.style?.boxShadow);
  compareString('projectsList.searchInput.exact.fontSize', '14px', base.searchInput?.style?.fontSize);
  compareString('projectsList.searchInput.exact.fontWeight', '400', base.searchInput?.style?.fontWeight);
  compareString('projectsList.searchInput.exact.padding', '0px', base.searchInput?.style?.padding);
  compareString('projectsList.searchInput.exact.display', 'block', base.searchInput?.style?.display);
}

function checkProjectsListFirstRowExactMetrics(base) {
  compareString('projectsList.firstRow.exact.textHasTitle', true, normalizedUiText(base.firstRow?.text).includes('Evidence review'));
  compareString(
    'projectsList.firstRow.exact.textHasDescription',
    true,
    normalizedUiText(base.firstRow?.text).includes('Project used to mirror the projects page layout and controls.'),
  );
  compareString('projectsList.firstRow.exact.textHasMeta', true, normalizedUiText(base.firstRow?.text).includes('0 items · Updated'));
  compareNumber('projectsList.firstRow.exact.x', 576.5, base.firstRow?.rect?.x, rectTolerance);
  compareNumber('projectsList.firstRow.exact.y', 188, base.firstRow?.rect?.y, rectTolerance);
  compareNumber('projectsList.firstRow.exact.width', 404, base.firstRow?.rect?.width, rectTolerance);
  compareNumber('projectsList.firstRow.exact.height', 100, base.firstRow?.rect?.height, rectTolerance);
  compareString('projectsList.firstRow.exact.background', 'rgba(0, 0, 0, 0)', base.firstRow?.style?.backgroundColor);
  compareString('projectsList.firstRow.exact.color', 'rgb(18, 18, 18)', base.firstRow?.style?.color);
  compareString('projectsList.firstRow.exact.borderStyle', 'none', base.firstRow?.style?.borderStyle);
  compareString('projectsList.firstRow.exact.borderWidth', '0px', base.firstRow?.style?.borderWidth);
  compareString('projectsList.firstRow.exact.borderRadius', '10px', base.firstRow?.style?.borderRadius);
  compareString('projectsList.firstRow.exact.boxShadow', 'none', base.firstRow?.style?.boxShadow);
  compareString('projectsList.firstRow.exact.fontSize', '16px', base.firstRow?.style?.fontSize);
  compareString('projectsList.firstRow.exact.fontWeight', '400', base.firstRow?.style?.fontWeight);
  compareString('projectsList.firstRow.exact.padding', '0px', base.firstRow?.style?.padding);
  compareString('projectsList.firstRow.exact.display', 'block', base.firstRow?.style?.display);

  compareString('projectsList.firstTitle.exact.text', 'Evidence review', base.firstTitle?.text);
  compareNumber('projectsList.firstTitle.exact.x', 592.5, base.firstTitle?.rect?.x, rectTolerance);
  compareNumber('projectsList.firstTitle.exact.y', 204, base.firstTitle?.rect?.y, rectTolerance);
  compareNumber('projectsList.firstTitle.exact.width', 112.61, base.firstTitle?.rect?.width, rectTolerance);
  compareNumber('projectsList.firstTitle.exact.height', 20, base.firstTitle?.rect?.height, rectTolerance);
  compareString('projectsList.firstTitle.exact.color', 'rgb(11, 11, 11)', base.firstTitle?.style?.color);
  compareString('projectsList.firstTitle.exact.background', 'rgba(0, 0, 0, 0)', base.firstTitle?.style?.backgroundColor);
  compareString('projectsList.firstTitle.exact.fontSize', '14px', base.firstTitle?.style?.fontSize);
  compareString('projectsList.firstTitle.exact.fontWeight', '550', base.firstTitle?.style?.fontWeight);
  compareString('projectsList.firstTitle.exact.lineHeight', '20px', base.firstTitle?.style?.lineHeight);
  compareString('projectsList.firstTitle.exact.padding', '0px', base.firstTitle?.style?.padding);
  compareString('projectsList.firstTitle.exact.display', 'block', base.firstTitle?.style?.display);

  compareString('projectsList.firstDescription.exact.text', 'Project used to mirror the projects page layout and controls.', base.firstDescription?.text);
  compareNumber('projectsList.firstDescription.exact.x', 592.5, base.firstDescription?.rect?.x, rectTolerance);
  compareNumber('projectsList.firstDescription.exact.y', 240, base.firstDescription?.rect?.y, rectTolerance);
  compareNumber('projectsList.firstDescription.exact.width', 372, base.firstDescription?.rect?.width, rectTolerance);
  compareNumber('projectsList.firstDescription.exact.height', 20, base.firstDescription?.rect?.height, rectTolerance);
  compareString('projectsList.firstDescription.exact.color', 'rgb(77, 73, 66)', base.firstDescription?.style?.color);
  compareString('projectsList.firstDescription.exact.fontSize', '14px', base.firstDescription?.style?.fontSize);
  compareString('projectsList.firstDescription.exact.fontWeight', '400', base.firstDescription?.style?.fontWeight);
  compareString('projectsList.firstDescription.exact.lineHeight', '20px', base.firstDescription?.style?.lineHeight);
  compareString('projectsList.firstDescription.exact.display', 'block', base.firstDescription?.style?.display);

  compareString('projectsList.firstMeta.exact.updatedText', true, normalizedUiText(base.firstMeta?.text).startsWith('0 items · Updated'));
  compareNumber('projectsList.firstMeta.exact.x', 592.5, base.firstMeta?.rect?.x, rectTolerance);
  compareNumber('projectsList.firstMeta.exact.y', 256, base.firstMeta?.rect?.y, rectTolerance);
  compareNumber('projectsList.firstMeta.exact.width', 372, base.firstMeta?.rect?.width, rectTolerance);
  compareNumber('projectsList.firstMeta.exact.height', 16, base.firstMeta?.rect?.height, rectTolerance);
  compareString('projectsList.firstMeta.exact.color', 'rgb(109, 106, 96)', base.firstMeta?.style?.color);
  compareString('projectsList.firstMeta.exact.fontSize', '13px', base.firstMeta?.style?.fontSize);
  compareString('projectsList.firstMeta.exact.fontWeight', '400', base.firstMeta?.style?.fontWeight);
  compareString('projectsList.firstMeta.exact.lineHeight', '16px', base.firstMeta?.style?.lineHeight);
  compareString('projectsList.firstMeta.exact.display', 'block', base.firstMeta?.style?.display);

  compareString('projectsList.firstMoreButton.exact.aria', 'More options for Evidence review', base.firstMoreButton?.ariaLabel);
  compareString('projectsList.firstMoreButton.exact.disabled', false, base.firstMoreButton?.disabled);
  compareNumber('projectsList.firstMoreButton.exact.x', 936.5, base.firstMoreButton?.rect?.x, rectTolerance);
  compareNumber('projectsList.firstMoreButton.exact.y', 200, base.firstMoreButton?.rect?.y, rectTolerance);
  compareNumber('projectsList.firstMoreButton.exact.width', 32, base.firstMoreButton?.rect?.width, rectTolerance);
  compareNumber('projectsList.firstMoreButton.exact.height', 32, base.firstMoreButton?.rect?.height, rectTolerance);
  compareString('projectsList.firstMoreButton.exact.color', 'rgb(77, 73, 66)', base.firstMoreButton?.style?.color);
  compareString('projectsList.firstMoreButton.exact.background', 'rgba(0, 0, 0, 0)', base.firstMoreButton?.style?.backgroundColor);
  compareString('projectsList.firstMoreButton.exact.borderStyle', 'none', base.firstMoreButton?.style?.borderStyle);
  compareString('projectsList.firstMoreButton.exact.borderWidth', '0px', base.firstMoreButton?.style?.borderWidth);
  compareString('projectsList.firstMoreButton.exact.borderRadius', '8px', base.firstMoreButton?.style?.borderRadius);
  compareString('projectsList.firstMoreButton.exact.opacity', '0', base.firstMoreButton?.style?.opacity);
  compareString('projectsList.firstMoreButton.exact.fontSize', '16px', base.firstMoreButton?.style?.fontSize);
  compareString('projectsList.firstMoreButton.exact.fontWeight', '400', base.firstMoreButton?.style?.fontWeight);
  compareString('projectsList.firstMoreButton.exact.padding', '1px 6px', base.firstMoreButton?.style?.padding);
  compareString('projectsList.firstMoreButton.exact.textAlign', 'center', base.firstMoreButton?.style?.textAlign);
  compareString('projectsList.firstMoreButton.exact.display', 'grid', base.firstMoreButton?.style?.display);
}

function checkProjectsSidebarAccountMenuLifecycle() {
  const menu = localSidebarAccountMenu;
  const expectedItems = [
    { id: 'settings', label: 'Settings', detail: 'Ctrl ⇧ ,', tag: 'button', target: null },
    { id: 'language', label: 'Language', detail: '', tag: 'button', target: null },
    { id: 'help', label: 'Get help', detail: '', tag: 'a', target: '_blank', href: 'https://support.anthropic.com/' },
    { id: 'plans', label: 'View all plans', detail: '', tag: 'button', target: null },
    { id: 'apps', label: 'Get apps and extensions', detail: '', tag: 'button', target: null },
    { id: 'learn-more', label: 'Learn more', detail: '', tag: 'a', target: '_blank', href: 'https://www.anthropic.com/claude' },
    { id: 'logout', label: 'Log out', detail: '', tag: 'button', target: null },
  ];
  const actualItems = Array.isArray(menu.items) ? menu.items : [];

  compareString('projectsSidebar.account.profileButton.aria', 'Claude user, Settings', menu.profileButtonBeforeMenu?.ariaLabel);
  compareString('projectsSidebar.account.profileButton.expandedBeforeMenuSnapshot', 'true', menu.profileButtonBeforeMenu?.ariaExpanded);
  compareString('projectsSidebar.account.profileButton.disabled', false, menu.profileButtonBeforeMenu?.disabled);
  compareString('projectsSidebar.account.profileButton.display', 'flex', menu.profileButtonBeforeMenu?.style?.display);
  compareString('projectsSidebar.account.profileButton.fontSize', '14px', menu.profileButtonBeforeMenu?.style?.fontSize);
  compareString('projectsSidebar.account.profileButton.color', 'rgb(55, 55, 52)', menu.profileButtonBeforeMenu?.style?.color);
  compareString('projectsSidebar.account.openClick.method', 'hit-point-mouse-events', menu.accountMenuOpenClick?.method);
  compareString('projectsSidebar.account.openClick.tag', 'button', menu.accountMenuOpenClick?.tag);
  compareString('projectsSidebar.account.openClick.aria', 'Claude user, Settings', menu.accountMenuOpenClick?.ariaLabel);
  compareString('projectsSidebar.account.reopenClick.method', 'hit-point-mouse-events', menu.accountMenuReopenClick?.method);
  compareString('projectsSidebar.account.reopenClick.tag', 'button', menu.accountMenuReopenClick?.tag);
  compareString('projectsSidebar.account.menu.role', 'menu', menu.menu?.role);
  compareString('projectsSidebar.account.identity.text', 'Claude userclaude.user@example.com', normalizedUiText(menu.identity?.text));
  compareString('projectsSidebar.account.items.count', expectedItems.length, actualItems.length);
  compareJson(
    'projectsSidebar.account.items.idOrder',
    expectedItems.map((item) => item.id),
    actualItems.map((item) => item.id),
  );

  expectedItems.forEach((expected, index) => {
    const actual = actualItems[index];
    compareString(`projectsSidebar.account.item.${expected.id}.id`, expected.id, actual?.id);
    compareString(`projectsSidebar.account.item.${expected.id}.label`, expected.label, actual?.label);
    compareString(`projectsSidebar.account.item.${expected.id}.detail`, expected.detail, actual?.detail);
    compareString(`projectsSidebar.account.item.${expected.id}.role`, 'menuitem', actual?.role);
    compareString(`projectsSidebar.account.item.${expected.id}.tag`, expected.tag, actual?.tag);
    compareString(`projectsSidebar.account.item.${expected.id}.target`, expected.target, actual?.target);
    if (expected.href) compareString(`projectsSidebar.account.item.${expected.id}.href`, expected.href, actual?.href);
    compareString(`projectsSidebar.account.item.${expected.id}.disabled`, false, actual?.disabled);
    compareString(`projectsSidebar.account.item.${expected.id}.fontSize`, '13px', actual?.style?.fontSize);
    compareString(`projectsSidebar.account.item.${expected.id}.fontWeight`, '400', actual?.style?.fontWeight);
    compareString(`projectsSidebar.account.item.${expected.id}.borderRadius`, '8px', actual?.style?.borderRadius);
    compareString(`projectsSidebar.account.item.${expected.id}.display`, 'flex', actual?.style?.display);
    compareAtLeast(`projectsSidebar.account.item.${expected.id}.positiveWidth`, actual?.rect?.width, 1);
    compareAtLeast(`projectsSidebar.account.item.${expected.id}.positiveHeight`, actual?.rect?.height, 1);
    if (index > 0) compareAtLeast(`projectsSidebar.account.item.${expected.id}.afterPrevious`, actual?.rect?.top, actualItems[index - 1]?.rect?.bottom ?? 0);
  });

  const settings = menu.settingsFromAccountMenu;
  compareString('projectsSidebar.account.settings.click.method', 'hit-point-mouse-events', settings?.settingsClick?.method);
  compareString('projectsSidebar.account.settings.click.role', 'menuitem', settings?.settingsClick?.role);
  compareString('projectsSidebar.account.settings.click.item', 'settings', settings?.settingsClick?.dataAccountMenuItem);
  compareString('projectsSidebar.account.settings.dialog.role', 'dialog', settings?.dialog?.role);
  compareString('projectsSidebar.account.settings.dialog.aria', 'Settings', settings?.dialog?.ariaLabel);
  compareString('projectsSidebar.account.settings.dialog.display', 'grid', settings?.dialog?.style?.display);
  compareString('projectsSidebar.account.settings.activeSection', 'general', settings?.activeSection);
  compareString('projectsSidebar.account.settings.search.aria', 'Search settings', settings?.searchInput?.ariaLabel);
  compareString('projectsSidebar.account.settings.search.placeholder', 'Search', settings?.searchInput?.placeholder);
  compareString('projectsSidebar.account.settings.close.method', 'hit-point-mouse-events', settings?.closeClick?.method);
  compareString('projectsSidebar.account.settings.close.aria', 'Close', settings?.closeClick?.ariaLabel);

  const logoutEvent = menu.logoutActionFetchEvents?.[0];
  compareString('projectsSidebar.account.logout.click.method', 'hit-point-mouse-events', menu.logoutClick?.method);
  compareString('projectsSidebar.account.logout.click.role', 'menuitem', menu.logoutClick?.role);
  compareString('projectsSidebar.account.logout.click.item', 'logout', menu.logoutClick?.dataAccountMenuItem);
  compareString('projectsSidebar.account.logout.status.role', 'status', menu.logoutActionResult?.role);
  compareString('projectsSidebar.account.logout.status.text', true, normalizedUiText(menu.logoutActionResult?.text).includes('Log out of all devices'));
  compareString('projectsSidebar.account.logout.status.detailText', true, normalizedUiText(menu.logoutActionResult?.text).includes('Recorded a sign-out request'));
  compareString('projectsSidebar.account.logout.fetch.count', 1, menu.logoutActionFetchEvents?.length);
  compareString('projectsSidebar.account.logout.fetch.method', 'POST', logoutEvent?.method);
  compareString(
    'projectsSidebar.account.logout.fetch.path',
    '/api/organizations/00000000-0000-4000-8000-000000000000/settings/actions',
    logoutEvent?.path,
  );
  compareString('projectsSidebar.account.logout.fetch.status', 200, logoutEvent?.status);
  compareJson('projectsSidebar.account.logout.fetch.request', { action: 'logout-all-devices' }, logoutEvent?.requestBody);
  compareJson('projectsSidebar.account.logout.fetch.responseShape.keys', ['receipt'], logoutEvent?.responseBodyShape?.keys);
  compareString('projectsSidebar.account.logout.fetch.responseAction', 'logout-all-devices', logoutEvent?.responseAction);
  compareString('projectsSidebar.account.logout.fetch.responseStatus', 'complete', logoutEvent?.responseStatus);
}

function checkProjectSortMenuLifecycle() {
  const opened = localListRowActions.sortMenuInitial;
  const firstItem = opened?.items?.[0];
  const secondItem = opened?.items?.[1];
  const firstHit = opened?.hitTests?.[0];
  const secondHit = opened?.hitTests?.[1];
  const afterDateCreated = localListRowActions.sortAfterDateCreated;
  const afterRestore = localListRowActions.sortAfterRestore;
  const sortClicks = localListRowActions.sortClicks;

  compareString('projectsSort.initial.button.text', 'Sort by Last updated', opened?.button?.text);
  compareString('projectsSort.initial.button.aria', 'Sort projects', opened?.button?.ariaLabel);
  compareString('projectsSort.initial.button.expanded', 'true', opened?.button?.ariaExpanded);
  compareString('projectsSort.initial.button.clickMethod', 'hit-point-mouse-events', opened?.openClick?.method);
  compareString('projectsSort.initial.button.clickTag', 'button', opened?.openClick?.tag);
  compareString('projectsSort.initial.button.clickText', 'Sort by Last updated', opened?.openClick?.text);
  compareString('projectsSort.initial.button.clickAria', 'Sort projects', opened?.openClick?.ariaLabel);
  compareRect('projectsSort.initial.button.rect', { x: 1105.5, y: 64, width: 185, height: 32 }, opened?.button?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('projectsSort.initial.button.background', 'rgb(242, 241, 234)', opened?.button?.style?.backgroundColor);
  compareString('projectsSort.initial.button.color', 'rgb(18, 18, 18)', opened?.button?.style?.color);
  compareString('projectsSort.initial.button.borderRadius', '8px', opened?.button?.style?.borderRadius);
  compareString('projectsSort.initial.button.fontSize', '13px', opened?.button?.style?.fontSize);
  compareString('projectsSort.initial.button.fontWeight', '650', opened?.button?.style?.fontWeight);
  compareString('projectsSort.initial.button.padding', '0px 11px', opened?.button?.style?.padding);

  compareString('projectsSort.initial.items.count', 2, opened?.items?.length);
  compareString('projectsSort.initial.hitTests.count', 2, opened?.hitTests?.length);
  compareString('projectsSort.initial.firstItem.text', 'Last updated', firstItem?.text);
  compareString('projectsSort.initial.firstItem.role', 'menuitem', firstItem?.role);
  compareString('projectsSort.initial.firstItem.current', 'true', firstItem?.ariaCurrent);
  compareString('projectsSort.initial.firstItem.hitRole', 'menuitem', firstHit?.role);
  compareString('projectsSort.initial.firstItem.hitText', 'Last updated', firstHit?.text);
  compareString('projectsSort.initial.firstItem.hitNotSearch', null, firstHit?.ariaLabel);
  compareRect('projectsSort.initial.firstItem.rect', { x: 1112.5, y: 109, width: 146, height: 32 }, firstItem?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('projectsSort.initial.firstItem.background', 'rgb(240, 238, 231)', firstItem?.style?.backgroundColor);
  compareString('projectsSort.initial.firstItem.borderRadius', '8px', firstItem?.style?.borderRadius);
  compareString('projectsSort.initial.firstItem.fontSize', '14px', firstItem?.style?.fontSize);
  compareString('projectsSort.initial.firstItem.fontWeight', '400', firstItem?.style?.fontWeight);
  compareString('projectsSort.initial.firstItem.lineHeight', '20px', firstItem?.style?.lineHeight);
  compareString('projectsSort.initial.firstItem.padding', '6px 10px', firstItem?.style?.padding);

  compareString('projectsSort.initial.secondItem.text', 'Date created', secondItem?.text);
  compareString('projectsSort.initial.secondItem.role', 'menuitem', secondItem?.role);
  compareString('projectsSort.initial.secondItem.current', null, secondItem?.ariaCurrent);
  compareString('projectsSort.initial.secondItem.hitRole', 'menuitem', secondHit?.role);
  compareString('projectsSort.initial.secondItem.hitText', 'Date created', secondHit?.text);
  compareString('projectsSort.initial.secondItem.clickMethod', 'hit-point-mouse-events', sortClicks?.dateCreated?.method);
  compareString('projectsSort.initial.secondItem.clickTag', 'button', sortClicks?.dateCreated?.tag);
  compareString('projectsSort.initial.secondItem.clickRole', 'menuitem', sortClicks?.dateCreated?.role);
  compareString('projectsSort.initial.secondItem.clickText', 'Date created', sortClicks?.dateCreated?.text);
  compareString('projectsSort.initial.secondItem.hitNotSearch', null, secondHit?.ariaLabel);
  compareRect('projectsSort.initial.secondItem.rect', { x: 1112.5, y: 141, width: 146, height: 32 }, secondItem?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('projectsSort.initial.secondItem.background', 'rgba(0, 0, 0, 0)', secondItem?.style?.backgroundColor);
  compareString('projectsSort.initial.secondItem.borderRadius', '8px', secondItem?.style?.borderRadius);
  compareString('projectsSort.initial.secondItem.fontSize', '14px', secondItem?.style?.fontSize);
  compareString('projectsSort.initial.secondItem.fontWeight', '400', secondItem?.style?.fontWeight);
  compareString('projectsSort.initial.secondItem.padding', '6px 10px', secondItem?.style?.padding);

  compareString('projectsSort.afterDateCreated.text', 'Sort by Date created', afterDateCreated?.text);
  compareString('projectsSort.afterDateCreated.expanded', 'false', afterDateCreated?.ariaExpanded);
  compareRect('projectsSort.afterDateCreated.rectStable', opened?.button?.rect, afterDateCreated?.rect, ['x', 'y', 'width', 'height']);
  compareString('projectsSort.afterDateCreated.background', opened?.button?.style?.backgroundColor, afterDateCreated?.style?.backgroundColor);
  compareString('projectsSort.afterDateCreated.requestObserved', true, localListRowActions.sortDateCreatedRequestObserved);
  compareString('projectsSort.restoreOpen.clickMethod', 'hit-point-mouse-events', sortClicks?.restoreOpen?.method);
  compareString('projectsSort.restoreOpen.clickTag', 'button', sortClicks?.restoreOpen?.tag);
  compareString('projectsSort.restoreOpen.clickText', 'Sort by Date created', sortClicks?.restoreOpen?.text);
  compareString('projectsSort.restoreOpen.clickAria', 'Sort projects', sortClicks?.restoreOpen?.ariaLabel);
  compareString('projectsSort.restore.clickMethod', 'hit-point-mouse-events', sortClicks?.restore?.method);
  compareString('projectsSort.restore.clickTag', 'button', sortClicks?.restore?.tag);
  compareString('projectsSort.restore.clickRole', 'menuitem', sortClicks?.restore?.role);
  compareString('projectsSort.restore.clickText', 'Last updated', sortClicks?.restore?.text);

  compareString('projectsSort.afterRestore.text', 'Sort by Last updated', afterRestore?.text);
  compareString('projectsSort.afterRestore.expanded', 'false', afterRestore?.ariaExpanded);
  compareRect('projectsSort.afterRestore.rectStable', opened?.button?.rect, afterRestore?.rect, ['x', 'y', 'width', 'height']);
  compareString('projectsSort.afterRestore.background', opened?.button?.style?.backgroundColor, afterRestore?.style?.backgroundColor);
  compareString('projectsSort.afterRestore.requestObserved', true, localListRowActions.sortUpdatedAtRequestObserved);
}

function checkProjectRowActionHitTests() {
  const initial = localListRowActions.rowMenuInitial;
  const afterStar = localListRowActions.rowMenuAfterStar;
  const archiveAction = localListRowActions.archiveMenuAction;
  const deleteAction = localListRowActions.deleteMenuAction;
  const events = localListRowActions.fetchEvents ?? [];
  const expectedProjectResponseKeys = [
    'archived_at',
    'archiver',
    'created_at',
    'creator',
    'description',
    'docs_count',
    'files_count',
    'is_harmony_project',
    'is_private',
    'is_starred',
    'is_starter_project',
    'name',
    'organization_role',
    'permissions',
    'prompt_template',
    'settings',
    'subtype',
    'type',
    'updated_at',
    'uuid',
  ];
  const expectedPermissions = [
    'chat_project:knowledge:view',
    'chat_project:knowledge:edit',
    'chat_project:delete',
    'chat_project:members:manage',
    'chat_project:view',
    'chat_project:chat:create',
    'chat_project:chat:view',
    'chat_project:settings:edit',
    'chat_project:owner:manage',
  ];
  const starPutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === true);
  const unstarPutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === false);
  const activeRefreshes = events.filter(
    (event) =>
      event.method === 'GET' &&
      event.path?.includes('/projects_v2?') &&
      event.path?.includes('is_archived=false') &&
      !event.path?.includes('starred=true'),
  );
  const archivedRefreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'),
  );
  const starredProjectsV2Refreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('starred=true'),
  );
  const sortDateCreatedActiveRefresh = events.find(
    (event) =>
      event.method === 'GET' &&
      event.path ===
        '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=created_at&searchQuery=&is_archived=false',
  );
  const sortDateCreatedArchivedRefresh = events.find(
    (event) =>
      event.method === 'GET' &&
      event.path ===
        '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=created_at&is_archived=true',
  );
  const sortUpdatedActiveRefresh = events.find(
    (event) =>
      event.method === 'GET' &&
      event.path ===
        '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false' &&
      event.responseBody?.data?.[0]?.uuid === projectId,
  );
  const sortUpdatedArchivedRefresh = events.find(
    (event) =>
      event.method === 'GET' &&
      event.path ===
        '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true',
  );

  compareString('projectsRowActions.initial.hitTests.count', initial?.items?.length, initial?.hitTests?.length);
  compareString('projectsRowActions.initial.buttonHit.ariaPrefix', 'More options for', initial?.buttonHit?.ariaLabel?.slice(0, 'More options for'.length));
  compareString('projectsRowActions.initial.buttonHit.method', 'hit-point-mouse-events', initial?.buttonHit?.method);
  compareString('projectsRowActions.initial.buttonHit.tag', 'button', initial?.buttonHit?.tag);
  compareString('projectsRowActions.initial.items.order', 'Star,Edit details,Archive,Delete', (initial?.items ?? []).map((item) => item.text).join(','));
  compareString('projectsRowActions.initial.hitTests.order', 'Star,Edit details,Archive,Delete', (initial?.hitTests ?? []).map((hit) => hit.text).join(','));
  compareString('projectsRowActions.initial.star.hitRole', 'menuitem', initial?.hitTests?.[0]?.role);
  compareString('projectsRowActions.initial.star.hitText', 'Star', initial?.hitTests?.[0]?.text);
  compareString('projectsRowActions.initial.star.hitNotSearch', null, initial?.hitTests?.[0]?.ariaLabel);
  compareString('projectsRowActions.actionHits.star.text', 'Star', localListRowActions.actionHits?.star?.text);
  compareString('projectsRowActions.actionHits.star.role', 'menuitem', localListRowActions.actionHits?.star?.role);
  compareString('projectsRowActions.actionHits.star.method', 'hit-point-mouse-events', localListRowActions.actionHits?.star?.method);

  compareString('projectsRowActions.afterStar.hitTests.count', afterStar?.items?.length, afterStar?.hitTests?.length);
  compareString('projectsRowActions.afterStar.buttonHit.ariaPrefix', 'More options for', afterStar?.buttonHit?.ariaLabel?.slice(0, 'More options for'.length));
  compareString('projectsRowActions.afterStar.buttonHit.method', 'hit-point-mouse-events', afterStar?.buttonHit?.method);
  compareString('projectsRowActions.afterStar.buttonHit.tag', 'button', afterStar?.buttonHit?.tag);
  compareString('projectsRowActions.afterStar.items.order', 'Unstar,Edit details,Archive,Delete', (afterStar?.items ?? []).map((item) => item.text).join(','));
  compareString('projectsRowActions.afterStar.hitTests.order', 'Unstar,Edit details,Archive,Delete', (afterStar?.hitTests ?? []).map((hit) => hit.text).join(','));
  compareString('projectsRowActions.afterStar.unstar.hitRole', 'menuitem', afterStar?.hitTests?.[0]?.role);
  compareString('projectsRowActions.afterStar.unstar.hitText', 'Unstar', afterStar?.hitTests?.[0]?.text);
  compareString('projectsRowActions.actionHits.unstar.text', 'Unstar', localListRowActions.actionHits?.unstar?.text);
  compareString('projectsRowActions.actionHits.unstar.role', 'menuitem', localListRowActions.actionHits?.unstar?.role);
  compareString('projectsRowActions.actionHits.unstar.method', 'hit-point-mouse-events', localListRowActions.actionHits?.unstar?.method);

  compareString('projectsRowActions.archive.hitTests.count', archiveAction?.items?.length, archiveAction?.hitTests?.length);
  compareString('projectsRowActions.archive.buttonHit.ariaPrefix', 'More options for', archiveAction?.buttonHit?.ariaLabel?.slice(0, 'More options for'.length));
  compareString('projectsRowActions.archive.buttonHit.method', 'hit-point-mouse-events', archiveAction?.buttonHit?.method);
  compareString('projectsRowActions.archive.action.hitRole', 'menuitem', localListRowActions.actionHits?.archive?.role);
  compareString('projectsRowActions.archive.action.hitText', 'Archive', localListRowActions.actionHits?.archive?.text);
  compareString('projectsRowActions.archive.action.method', 'hit-point-mouse-events', localListRowActions.actionHits?.archive?.method);
  compareString('projectsRowActions.archive.dialog.role', 'alertdialog', localListRowActions.archiveConfirm?.dialog?.role);
  compareString('projectsRowActions.archive.dialog.aria', 'Archive project', localListRowActions.archiveConfirm?.dialog?.ariaLabel);
  compareString('projectsRowActions.archive.title', 'Archive project', localListRowActions.archiveConfirm?.title);
  compareString(
    'projectsRowActions.archive.message',
    true,
    normalizedUiText(localListRowActions.archiveConfirm?.message).startsWith('Are you sure you want to archive '),
  );
  compareString('projectsRowActions.archive.buttons.order', 'Cancel,Archive', (localListRowActions.archiveConfirm?.buttons ?? []).map((button) => button.text).join(','));
  compareString('projectsRowActions.archive.buttonHitTests.order', 'Cancel,Archive', (localListRowActions.archiveConfirm?.buttonHitTests ?? []).map((hit) => hit.text).join(','));
  compareString('projectsRowActions.archive.cancel.hitTag', 'button', localListRowActions.archiveConfirm?.cancelHit?.tag);
  compareString('projectsRowActions.archive.cancel.hitText', 'Cancel', localListRowActions.archiveConfirm?.cancelHit?.text);
  compareString('projectsRowActions.archive.cancel.hitNotSearch', null, localListRowActions.archiveConfirm?.cancelHit?.ariaLabel);
  compareString('projectsRowActions.archive.cancel.method', 'hit-point-mouse-events', localListRowActions.archiveConfirm?.cancelClick?.method);
  compareString('projectsRowActions.archive.mutationAvoided', true, localListRowActions.archiveMutationAvoided);

  compareString('projectsRowActions.delete.hitTests.count', deleteAction?.items?.length, deleteAction?.hitTests?.length);
  compareString('projectsRowActions.delete.buttonHit.ariaPrefix', 'More options for', deleteAction?.buttonHit?.ariaLabel?.slice(0, 'More options for'.length));
  compareString('projectsRowActions.delete.buttonHit.method', 'hit-point-mouse-events', deleteAction?.buttonHit?.method);
  compareString('projectsRowActions.delete.action.hitRole', 'menuitem', localListRowActions.actionHits?.delete?.role);
  compareString('projectsRowActions.delete.action.hitText', 'Delete', localListRowActions.actionHits?.delete?.text);
  compareString('projectsRowActions.delete.action.method', 'hit-point-mouse-events', localListRowActions.actionHits?.delete?.method);
  compareString('projectsRowActions.delete.action.className', 'is-danger', localListRowActions.actionHits?.delete?.className);
  compareString('projectsRowActions.delete.dialog.role', 'alertdialog', localListRowActions.deleteConfirm?.dialog?.role);
  compareString('projectsRowActions.delete.dialog.aria', 'Delete project', localListRowActions.deleteConfirm?.dialog?.ariaLabel);
  compareString('projectsRowActions.delete.title', 'Delete project', localListRowActions.deleteConfirm?.title);
  compareString(
    'projectsRowActions.delete.message',
    true,
    normalizedUiText(localListRowActions.deleteConfirm?.message).startsWith('Are you sure you want to delete '),
  );
  compareString('projectsRowActions.delete.buttons.order', 'Cancel,Delete', (localListRowActions.deleteConfirm?.buttons ?? []).map((button) => button.text).join(','));
  compareString('projectsRowActions.delete.buttonHitTests.order', 'Cancel,Delete', (localListRowActions.deleteConfirm?.buttonHitTests ?? []).map((hit) => hit.text).join(','));
  compareString('projectsRowActions.delete.cancel.hitTag', 'button', localListRowActions.deleteConfirm?.cancelHit?.tag);
  compareString('projectsRowActions.delete.cancel.hitText', 'Cancel', localListRowActions.deleteConfirm?.cancelHit?.text);
  compareString('projectsRowActions.delete.cancel.hitNotSearch', null, localListRowActions.deleteConfirm?.cancelHit?.ariaLabel);
  compareString('projectsRowActions.delete.cancel.method', 'hit-point-mouse-events', localListRowActions.deleteConfirm?.cancelClick?.method);
  compareString('projectsRowActions.delete.mutationAvoided', true, localListRowActions.deleteMutationAvoided);
  compareProjectStarPut('projectsRowActions.starPut', localListRowActions.starPut, true);
  compareProjectStarPut('projectsRowActions.unstarPut', localListRowActions.unstarPut, false);
  compareString('projectsRowActions.starPut.responseUuidStable', localListRowActions.starPut?.responseUuid, localListRowActions.unstarPut?.responseUuid);
  compareString('projectsRowActions.starPut.responseUuid', projectId, localListRowActions.starPut?.responseUuid);
  compareString('projectsRowActions.starPut.archivedAt', null, localListRowActions.starPut?.responseArchivedAt);
  compareString('projectsRowActions.unstarPut.archivedAt', null, localListRowActions.unstarPut?.responseArchivedAt);
  compareAtLeast('projectsRowActions.projectListRefreshCount', localListRowActions.projectListRefreshCount, 10);
  compareAtLeast('projectsRowActions.activeListRefreshCount', localListRowActions.activeListRefreshCount, 6);
  compareAtLeast('projectsRowActions.archivedListRefreshCount', localListRowActions.archivedListRefreshCount, 4);
  compareAtLeast('projectsRowActions.starredProjectsV2RefreshCount', localListRowActions.starredProjectsV2RefreshCount, 4);
  compareString('projectsRowActions.sort.dateCreatedObserved', true, localListRowActions.sortDateCreatedRequestObserved);
  compareString('projectsRowActions.sort.updatedAtObserved', true, localListRowActions.sortUpdatedAtRequestObserved);
  compareProjectsV2SortRefresh('projectsRowActions.sort.dateCreated.active', sortDateCreatedActiveRefresh, {
    path:
      '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=created_at&searchQuery=&is_archived=false',
    expectedNames: ['Evidence review edited', 'Draft workspace'],
    expectedTotal: 2,
    expectedHasMore: false,
    expectedItemKeys: expectedProjectResponseKeys,
  });
  compareProjectsV2SortRefresh('projectsRowActions.sort.dateCreated.archived', sortDateCreatedArchivedRefresh, {
    path:
      '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=created_at&is_archived=true',
    expectedNames: [],
    expectedTotal: 0,
    expectedHasMore: false,
    expectedItemKeys: expectedProjectResponseKeys,
  });
  compareProjectsV2SortRefresh('projectsRowActions.sort.updatedAt.active', sortUpdatedActiveRefresh, {
    path:
      '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false',
    expectedNames: ['Evidence review edited', 'Draft workspace'],
    expectedTotal: 2,
    expectedHasMore: false,
    expectedItemKeys: expectedProjectResponseKeys,
  });
  compareProjectsV2SortRefresh('projectsRowActions.sort.updatedAt.archived', sortUpdatedArchivedRefresh, {
    path:
      '/api/organizations/00000000-0000-4000-8000-000000000000/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true',
    expectedNames: [],
    expectedTotal: 0,
    expectedHasMore: false,
    expectedItemKeys: expectedProjectResponseKeys,
  });
  compareProjectDetailStarPutEvent('projectsRowActions.starPut.fetch', starPutEvent, true, expectedProjectResponseKeys, expectedPermissions);
  compareProjectDetailStarPutEvent('projectsRowActions.unstarPut.fetch', unstarPutEvent, false, expectedProjectResponseKeys, expectedPermissions);
  compareString(
    'projectsRowActions.activeRefresh.starredReadback',
    true,
    activeRefreshes.some((event) => event.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === true)),
  );
  compareString(
    'projectsRowActions.activeRefresh.unstarredReadback',
    true,
    activeRefreshes.some((event) => event.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === false)),
  );
  compareString(
    'projectsRowActions.archivedRefresh.emptyArchiveShape',
    true,
    archivedRefreshes.every(
      (event) =>
        event.status === 200 &&
        Array.isArray(event.responseBody?.data) &&
        event.responseBody?.pagination?.limit === 30 &&
        event.responseBody?.pagination?.offset === 0,
    ),
  );
  compareString(
    'projectsRowActions.starredProjectsV2Refresh.starContainsProject',
    true,
    starredProjectsV2Refreshes.some((event) => event.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === true)),
  );
  compareString(
    'projectsRowActions.starredProjectsV2Refresh.unstarExcludesProject',
    true,
    starredProjectsV2Refreshes.some((event) => !event.responseBody?.data?.some((project) => project.uuid === projectId)),
  );
}

function compareProjectsV2SortRefresh(prefix, event, expected) {
  compareString(`${prefix}.path`, expected.path, event?.path);
  compareString(`${prefix}.status`, 200, event?.status);
  compareJson(`${prefix}.shape`, ['data', 'pagination'], event?.responseBodyShape?.keys);
  compareString(`${prefix}.pagination.limit`, 30, event?.responseBody?.pagination?.limit);
  compareString(`${prefix}.pagination.offset`, 0, event?.responseBody?.pagination?.offset);
  compareString(`${prefix}.pagination.total`, expected.expectedTotal, event?.responseBody?.pagination?.total);
  compareString(`${prefix}.pagination.hasMore`, expected.expectedHasMore, event?.responseBody?.pagination?.has_more);
  compareJson(`${prefix}.names`, expected.expectedNames, (event?.responseBody?.data ?? []).map((item) => item?.name));
  if ((event?.responseBody?.data ?? []).length > 0) {
    compareJson(`${prefix}.firstItemKeys`, expected.expectedItemKeys, Object.keys(event?.responseBody?.data?.[0] ?? {}).sort());
  }
}

function checkProjectEditDetailsLifecycle() {
  const expectedProjectResponseKeys = [
    'archived_at',
    'archiver',
    'created_at',
    'creator',
    'description',
    'docs_count',
    'files_count',
    'is_harmony_project',
    'is_private',
    'is_starred',
    'is_starter_project',
    'name',
    'organization_role',
    'permissions',
    'prompt_template',
    'settings',
    'subtype',
    'type',
    'updated_at',
    'uuid',
  ];
  const expectedPermissions = [
    'chat_project:knowledge:view',
    'chat_project:knowledge:edit',
    'chat_project:delete',
    'chat_project:members:manage',
    'chat_project:view',
    'chat_project:chat:create',
    'chat_project:chat:view',
    'chat_project:settings:edit',
    'chat_project:owner:manage',
  ];
  const events = localProjectListEditDetails.fetchEvents ?? [];
  const put = events.find((event) => event.method === 'PUT' && event.path?.endsWith(`/projects/${projectId}`));
  const activeRefresh = events.find((event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=false'));
  const archivedRefresh = events.find((event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'));
  const detailRefresh = events.find((event) => event.method === 'GET' && event.path?.endsWith(`/projects/${projectId}`));
  const shortcutRefresh = events.find((event) => event.method === 'GET' && event.path?.includes('/projects_v2?limit=1&offset=0'));

  compareString('projectsList.editDetails.dialogOpened', true, localProjectListEditDetails.dialogOpened);
  compareString('projectsList.editDetails.originalTitle', 'Evidence review', localProjectListEditDetails.originalTitle);
  compareString('projectsList.editDetails.editedTitle', 'Evidence review edited', localProjectListEditDetails.editedTitle);
  compareString(
    'projectsList.editDetails.editedDescription',
    'Synthetic project used to mirror the projects page layout and controls.',
    localProjectListEditDetails.editedDescription,
  );
  compareString('projectsList.editDetails.titleVisibleAfterSave', true, localProjectListEditDetails.titleVisibleAfterSave);
  compareString('projectsList.editDetails.staleShortcutTitleAbsent', true, localProjectListEditDetails.staleShortcutTitleAbsent);
  compareString('projectsList.editDetails.updateObserved', true, localProjectListEditDetails.updateObserved);
  compareString('projectsList.editDetails.updateStatus', 202, localProjectListEditDetails.updateStatus);
  compareString('projectsList.editDetails.updateRequestKeys', 'description,name', (localProjectListEditDetails.updateRequestKeys ?? []).join(','));
  compareJson('projectsList.editDetails.updateResponseKeys', expectedProjectResponseKeys, localProjectListEditDetails.updateResponseKeys);
  compareString('projectsList.editDetails.refreshListObserved', true, localProjectListEditDetails.refreshListObserved);
  compareString('projectsList.editDetails.refreshListStatus', 200, localProjectListEditDetails.refreshListStatus);
  compareString('projectsList.editDetails.refreshListContainsEditedTitle', true, localProjectListEditDetails.refreshListContainsEditedTitle);
  compareString('projectsList.editDetails.put.path', `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, put?.path);
  compareString('projectsList.editDetails.put.status', 202, put?.status);
  compareJson('projectsList.editDetails.put.requestKeys', ['description', 'name'], put?.requestBodyShape?.keys);
  compareString('projectsList.editDetails.put.requestName', localProjectListEditDetails.editedTitle, put?.requestBody?.name);
  compareString('projectsList.editDetails.put.requestDescription', localProjectListEditDetails.editedDescription, put?.requestBody?.description);
  compareJson('projectsList.editDetails.put.responseShapeKeys', expectedProjectResponseKeys, put?.responseBodyShape?.keys);
  compareString('projectsList.editDetails.put.responseUuid', projectId, put?.responseBody?.uuid);
  compareString('projectsList.editDetails.put.responseName', localProjectListEditDetails.editedTitle, put?.responseBody?.name);
  compareString('projectsList.editDetails.put.responseDescription', localProjectListEditDetails.editedDescription, put?.responseBody?.description);
  compareString('projectsList.editDetails.put.responsePrivate', true, put?.responseBody?.is_private);
  compareString('projectsList.editDetails.put.responseCreator', 'Claude user', put?.responseBody?.creator?.full_name);
  compareJson('projectsList.editDetails.put.permissions', expectedPermissions, put?.responseBody?.permissions);
  compareString('projectsList.editDetails.put.promptTemplateEmpty', '', put?.responseBody?.prompt_template);
  compareString('projectsList.editDetails.activeRefresh.status', 200, activeRefresh?.status);
  compareJson('projectsList.editDetails.activeRefresh.shape', ['data', 'pagination'], activeRefresh?.responseBodyShape?.keys);
  compareString(
    'projectsList.editDetails.activeRefresh.containsEdited',
    true,
    (activeRefresh?.responseBody?.data ?? []).some((item) => item?.uuid === projectId && item?.name === localProjectListEditDetails.editedTitle),
  );
  compareString('projectsList.editDetails.activeRefresh.paginationTotal', 2, activeRefresh?.responseBody?.pagination?.total);
  compareString('projectsList.editDetails.activeRefresh.paginationHasMore', false, activeRefresh?.responseBody?.pagination?.has_more);
  compareString('projectsList.editDetails.archivedRefresh.status', 200, archivedRefresh?.status);
  compareJson('projectsList.editDetails.archivedRefresh.shape', ['data', 'pagination'], archivedRefresh?.responseBodyShape?.keys);
  compareString('projectsList.editDetails.archivedRefresh.paginationTotal', 0, archivedRefresh?.responseBody?.pagination?.total);
  compareString('projectsList.editDetails.detailRefresh.status', 200, detailRefresh?.status);
  compareJson('projectsList.editDetails.detailRefresh.shapeKeys', expectedProjectResponseKeys, detailRefresh?.responseBodyShape?.keys);
  compareString('projectsList.editDetails.detailRefresh.name', localProjectListEditDetails.editedTitle, detailRefresh?.responseBody?.name);
  compareJson('projectsList.editDetails.detailRefresh.permissions', expectedPermissions, detailRefresh?.responseBody?.permissions);
  compareString('projectsList.editDetails.shortcutRefresh.status', 200, shortcutRefresh?.status);
  compareJson('projectsList.editDetails.shortcutRefresh.shape', ['data', 'pagination'], shortcutRefresh?.responseBodyShape?.keys);
  compareString('projectsList.editDetails.shortcutRefresh.limit', 1, shortcutRefresh?.responseBody?.pagination?.limit);
  compareString('projectsList.editDetails.shortcutRefresh.hasMore', true, shortcutRefresh?.responseBody?.pagination?.has_more);
  compareString('projectsList.editDetails.shortcutRefresh.firstName', localProjectListEditDetails.editedTitle, shortcutRefresh?.responseBody?.data?.[0]?.name);
}

function checkProjectCreateDialogLayout() {
  const official = officialCreate.layout;
  const local = localListMetrics.createDialog;

  compareRect('createDialog.dialog.rect', official.dialog, local.dialog?.rect, ['x', 'y', 'width', 'height']);
  compareString('createDialog.dialog.role', 'dialog', local.dialog?.role);
  compareString('createDialog.dialog.aria', 'Create a project', local.dialog?.ariaLabel);
  compareString('createDialog.dialog.background', 'rgb(255, 253, 250)', local.dialog?.style?.backgroundColor);
  compareStyleNumber('createDialog.dialog.borderRadius', official.dialog.borderRadius, local.dialog?.style?.borderRadius, typographyTolerance);
  compareString('createDialog.openClick.method', 'hit-point-mouse-events', local.openClick?.method);
  compareString('createDialog.openClick.text', 'New project', local.openClick?.text);

  compareCreateNode('heading', official.heading, local.heading, ['x', 'y', 'width', 'height']);
  compareCreateNode('closeButton', official.closeButton, local.closeButton, ['x', 'y', 'width', 'height']);
  compareString('createDialog.closeButton.aria', official.closeButton.ariaLabel, local.closeButton?.ariaLabel);
  compareString('createDialog.closeButtonState.closed', true, local.closeButtonState?.closed);
  compareString('createDialog.closeButtonState.before.tag', 'button', local.closeButtonState?.before?.tag);
  compareString('createDialog.closeButtonState.before.ariaLabel', 'Close', local.closeButtonState?.before?.ariaLabel);
  compareNumber('createDialog.closeButtonState.before.width', 32, local.closeButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('createDialog.closeButtonState.before.height', 32, local.closeButtonState?.before?.rect?.height, rectTolerance);
  compareString('createDialog.closeButtonState.before.background', 'rgba(0, 0, 0, 0)', local.closeButtonState?.before?.style?.backgroundColor);
  compareString('createDialog.closeButtonState.before.borderRadius', '8px', local.closeButtonState?.before?.style?.borderRadius);
  compareString('createDialog.closeButtonState.before.color', 'rgb(11, 11, 11)', local.closeButtonState?.before?.style?.color);
  compareString('createDialog.closeButtonState.before.display', 'flex', local.closeButtonState?.before?.style?.display);
  compareString('createDialog.closeButtonState.hover.matchesHover', true, local.closeButtonState?.hover?.matchesHover);
  compareString('createDialog.closeButtonState.hover.background', 'rgb(239, 238, 235)', local.closeButtonState?.hover?.style?.backgroundColor);
  compareString('createDialog.closeButtonState.hover.color', 'rgb(11, 11, 11)', local.closeButtonState?.hover?.style?.color);
  compareString('createDialog.closeButtonState.focus.active', true, local.closeButtonState?.focus?.active);
  compareString('createDialog.closeButtonState.focus.matchesFocus', true, local.closeButtonState?.focus?.matchesFocus);
  compareString('createDialog.closeButtonState.focus.background', 'rgb(239, 238, 235)', local.closeButtonState?.focus?.style?.backgroundColor);
  compareString('createDialog.closeButtonState.focus.outlineStyle', 'solid', local.closeButtonState?.focus?.style?.outlineStyle);
  compareString('createDialog.closeButtonState.focus.outlineWidth', '2px', local.closeButtonState?.focus?.style?.outlineWidth);
  checkCreateDialogCloseButtonExactMetrics(local);

  compareCreateNode('nameLabel', official.nameLabel, local.nameLabel, ['x', 'y', 'width', 'height']);
  compareCreateNode('nameInput', official.nameInput, local.nameInput, ['x', 'y', 'width', 'height']);
  compareString('createDialog.nameInput.placeholder', official.nameInput.placeholder, local.nameInput?.placeholder);
  compareString('createDialog.nameInput.padding', official.nameInput.padding, local.nameInput?.style?.padding);
  compareStyleNumber('createDialog.nameInput.borderRadius', official.nameInput.borderRadius, local.nameInput?.style?.borderRadius, typographyTolerance);
  compareString('createDialog.nameInput.focusShadowObserved', true, Boolean(local.nameInput?.style?.boxShadow?.includes('139, 90, 43')));

  compareCreateNode('descriptionLabel', official.descriptionLabel, local.descriptionLabel, ['x', 'y', 'width', 'height']);
  compareCreateNode('descriptionTextarea', official.descriptionTextarea, local.descriptionTextarea, ['x', 'y', 'width', 'height']);
  compareString('createDialog.descriptionTextarea.placeholder', official.descriptionTextarea.placeholder, local.descriptionTextarea?.placeholder);
  compareString('createDialog.descriptionTextarea.padding', official.descriptionTextarea.padding, local.descriptionTextarea?.style?.padding);
  compareStyleNumber(
    'createDialog.descriptionTextarea.borderRadius',
    official.descriptionTextarea.borderRadius,
    local.descriptionTextarea?.style?.borderRadius,
    typographyTolerance,
  );

  compareCreateNode('cancelButton', official.cancelButton, local.cancelButton, ['x', 'y', 'width', 'height']);
  compareString('createDialog.cancelButtonState.closed', true, local.cancelButtonState?.closed);
  compareString('createDialog.cancelButtonState.draftAbsent', true, local.cancelButtonState?.draftAbsent);
  compareString('createDialog.cancelButtonState.before.tag', 'button', local.cancelButtonState?.before?.tag);
  compareString('createDialog.cancelButtonState.before.text', 'Cancel', local.cancelButtonState?.before?.text);
  compareNumber('createDialog.cancelButtonState.before.width', 71, local.cancelButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('createDialog.cancelButtonState.before.height', 32, local.cancelButtonState?.before?.rect?.height, rectTolerance);
  compareString('createDialog.cancelButtonState.before.background', 'rgba(0, 0, 0, 0)', local.cancelButtonState?.before?.style?.backgroundColor);
  compareString('createDialog.cancelButtonState.before.borderRadius', '8px', local.cancelButtonState?.before?.style?.borderRadius);
  compareString('createDialog.cancelButtonState.before.color', 'rgb(11, 11, 11)', local.cancelButtonState?.before?.style?.color);
  compareString('createDialog.cancelButtonState.before.display', 'block', local.cancelButtonState?.before?.style?.display);
  compareString('createDialog.cancelButtonState.before.fontSize', '14px', local.cancelButtonState?.before?.style?.fontSize);
  compareString('createDialog.cancelButtonState.before.fontWeight', '550', local.cancelButtonState?.before?.style?.fontWeight);
  compareString('createDialog.cancelButtonState.before.padding', '0px 12px', local.cancelButtonState?.before?.style?.padding);
  compareString('createDialog.cancelButtonState.hover.matchesHover', true, local.cancelButtonState?.hover?.matchesHover);
  compareString('createDialog.cancelButtonState.hover.background', 'rgb(239, 238, 235)', local.cancelButtonState?.hover?.style?.backgroundColor);
  compareString('createDialog.cancelButtonState.hover.color', 'rgb(11, 11, 11)', local.cancelButtonState?.hover?.style?.color);
  compareString('createDialog.cancelButtonState.focus.active', true, local.cancelButtonState?.focus?.active);
  compareString('createDialog.cancelButtonState.focus.matchesFocus', true, local.cancelButtonState?.focus?.matchesFocus);
  compareString('createDialog.cancelButtonState.focus.background', 'rgb(239, 238, 235)', local.cancelButtonState?.focus?.style?.backgroundColor);
  compareString('createDialog.cancelButtonState.focus.outlineStyle', 'solid', local.cancelButtonState?.focus?.style?.outlineStyle);
  compareString('createDialog.cancelButtonState.focus.outlineWidth', '2px', local.cancelButtonState?.focus?.style?.outlineWidth);
  checkCreateDialogCancelButtonExactMetrics(local);
  compareString('createDialog.cancelButtonState.afterCancel.dialogHidden', false, local.cancelButtonState?.afterCancel?.dialogPresent);
  compareString('createDialog.cancelButtonState.afterCancel.draftVisible', false, local.cancelButtonState?.afterCancel?.draftVisible);
  compareString('createDialog.cancelButtonState.afterCancel.newButtonVisible', true, local.cancelButtonState?.afterCancel?.newButtonVisible);
  compareCreateNode('createButton', official.createButton, local.createButton, ['x', 'y', 'width', 'height']);
  compareString('createDialog.createButton.color', 'rgb(255, 253, 250)', local.createButton?.style?.color);
  compareString('createDialog.initialFocus', official.nameInput.placeholder, local.initialFocusPlaceholder);
  compareString('createDialog.submitInitiallyDisabled', false, local.submitInitiallyDisabled);

  const afterEmptySubmit = localListMetrics.afterCreateDialogEmptySubmit;
  compareString('createDialog.afterEmptySubmit.dialogPresent', true, afterEmptySubmit?.dialogPresent);
  compareString('createDialog.afterEmptySubmit.nameValue', '', afterEmptySubmit?.nameInput?.value);
  compareString('createDialog.afterEmptySubmit.descriptionValue', '', afterEmptySubmit?.descriptionTextarea?.value);
  compareString('createDialog.afterEmptySubmit.activeElement', 'Name your project', afterEmptySubmit?.activeElementPlaceholder);
  compareString('createDialog.afterEmptySubmit.submitClick.method', 'hit-point-mouse-events', afterEmptySubmit?.submitClick?.method);
  compareString('createDialog.afterEmptySubmit.submitClick.text', 'Create project', afterEmptySubmit?.submitClick?.text);
  compareString('createDialog.afterEmptySubmit.nameFocusShadowObserved', true, Boolean(afterEmptySubmit?.nameInput?.style?.boxShadow?.includes('139, 90, 43')));
  compareString('createDialog.afterEmptySubmit.createButton.text', 'Create project', afterEmptySubmit?.createButton?.text);
  compareString('createDialog.afterEmptySubmit.createButton.disabled', false, afterEmptySubmit?.createButton?.disabled);
  compareString('createDialog.afterEmptySubmit.list.aria', 'Project list', afterEmptySubmit?.list?.ariaLabel);
  compareString('createDialog.afterEmptySubmit.list.display', 'grid', afterEmptySubmit?.list?.style?.display);
  compareAtLeast('createDialog.afterEmptySubmit.visibleProjectRows', afterEmptySubmit?.visibleProjectRows, 1);
  compareString('createDialog.afterEmptySubmit.firstProjectStillVisible', true, Boolean(afterEmptySubmit?.list?.text?.includes('Evidence review')));

  const afterClose = localListMetrics.afterCreateDialogClose;
  compareString('createDialog.afterClose.dialogHidden', false, afterClose?.dialogPresent);
  compareString('createDialog.afterClose.closeClick.method', 'hit-point-mouse-events', afterClose?.closeClick?.method);
  compareString('createDialog.afterClose.closeClick.aria', 'Close', afterClose?.closeClick?.ariaLabel);
  compareString('createDialog.afterClose.newButton.text', 'New project', afterClose?.newButton?.text);
  compareString('createDialog.afterClose.newButton.background', 'rgb(20, 20, 19)', afterClose?.newButton?.style?.backgroundColor);
  compareString('createDialog.afterClose.searchInput.value', '', afterClose?.searchInput?.value);
  compareString('createDialog.afterClose.searchInput.aria', 'Search projects', afterClose?.searchInput?.ariaLabel);
  compareString('createDialog.afterClose.list.aria', 'Project list', afterClose?.list?.ariaLabel);
  compareString('createDialog.afterClose.list.display', 'grid', afterClose?.list?.style?.display);
  compareAtLeast('createDialog.afterClose.visibleProjectRows', afterClose?.visibleProjectRows, 1);
  compareString('createDialog.afterClose.firstProjectVisible', true, Boolean(afterClose?.list?.text?.includes('Evidence review')));

  const beforeCancel = localListMetrics.beforeCreateDialogCancel;
  compareString('createDialog.beforeCancel.nameValue', 'Do not create smoke project', beforeCancel?.nameInput?.value);
  compareString('createDialog.beforeCancel.descriptionValue', 'Cancelled draft should never create a project.', beforeCancel?.descriptionTextarea?.value);
  compareString('createDialog.beforeCancel.openClick.method', 'hit-point-mouse-events', beforeCancel?.openClick?.method);
  compareString('createDialog.beforeCancel.openClick.text', 'New project', beforeCancel?.openClick?.text);
  compareString('createDialog.beforeCancel.cancelButton.text', 'Cancel', beforeCancel?.cancelButton?.text);
  compareString('createDialog.beforeCancel.cancelButton.fontWeight', '550', beforeCancel?.cancelButton?.style?.fontWeight);
  compareString('createDialog.beforeCancel.createButton.text', 'Create project', beforeCancel?.createButton?.text);
  compareString('createDialog.beforeCancel.createButton.disabled', false, beforeCancel?.createButton?.disabled);
  compareAtLeast('createDialog.beforeCancel.visibleProjectRows', beforeCancel?.visibleProjectRowsBeforeCancel, 1);

  const afterCancel = localListMetrics.afterCreateDialogCancel;
  compareString('createDialog.afterCancel.dialogHidden', false, afterCancel?.dialogPresent);
  compareString('createDialog.afterCancel.cancelClick.method', 'hit-point-mouse-events', afterCancel?.cancelClick?.method);
  compareString('createDialog.afterCancel.cancelClick.text', 'Cancel', afterCancel?.cancelClick?.text);
  compareString('createDialog.afterCancel.newButton.text', 'New project', afterCancel?.newButton?.text);
  compareString('createDialog.afterCancel.newButton.background', 'rgb(20, 20, 19)', afterCancel?.newButton?.style?.backgroundColor);
  compareString('createDialog.afterCancel.searchInput.value', '', afterCancel?.searchInput?.value);
  compareString('createDialog.afterCancel.searchInput.aria', 'Search projects', afterCancel?.searchInput?.ariaLabel);
  compareString('createDialog.afterCancel.list.aria', 'Project list', afterCancel?.list?.ariaLabel);
  compareString('createDialog.afterCancel.list.display', 'grid', afterCancel?.list?.style?.display);
  compareAtLeast('createDialog.afterCancel.visibleProjectRows', afterCancel?.visibleProjectRows, 1);
  compareString('createDialog.afterCancel.firstRowRestored', true, Boolean(afterCancel?.firstRow?.text?.includes('Evidence review')));
  compareString('createDialog.afterCancel.firstRow.borderRadius', '10px', afterCancel?.firstRow?.style?.borderRadius);
  compareString('createDialog.afterCancel.canceledDraftAbsent', false, afterCancel?.canceledDraftVisible);

  const beforeEscape = localListMetrics.beforeCreateDialogEscape;
  compareString('createDialog.beforeEscape.nameValue', 'Do not create escape smoke project', beforeEscape?.nameInput?.value);
  compareString('createDialog.beforeEscape.descriptionValue', 'Escape draft should never create a project.', beforeEscape?.descriptionTextarea?.value);
  compareString('createDialog.beforeEscape.openClick.method', 'hit-point-mouse-events', beforeEscape?.openClick?.method);
  compareString('createDialog.beforeEscape.openClick.text', 'New project', beforeEscape?.openClick?.text);
  compareString('createDialog.beforeEscape.activeElement', 'Name your project', beforeEscape?.activeElementPlaceholder);
  compareString('createDialog.beforeEscape.cancelButton.text', 'Cancel', beforeEscape?.cancelButton?.text);
  compareString('createDialog.beforeEscape.createButton.text', 'Create project', beforeEscape?.createButton?.text);
  compareString('createDialog.beforeEscape.createButton.disabled', false, beforeEscape?.createButton?.disabled);
  compareAtLeast('createDialog.beforeEscape.visibleProjectRows', beforeEscape?.visibleProjectRowsBeforeEscape, 1);

  const afterEscape = localListMetrics.afterCreateDialogEscape;
  compareString('createDialog.afterEscape.dialogHidden', false, afterEscape?.dialogPresent);
  compareString('createDialog.afterEscape.newButton.text', 'New project', afterEscape?.newButton?.text);
  compareString('createDialog.afterEscape.newButton.background', 'rgb(20, 20, 19)', afterEscape?.newButton?.style?.backgroundColor);
  compareString('createDialog.afterEscape.searchInput.value', '', afterEscape?.searchInput?.value);
  compareString('createDialog.afterEscape.searchInput.aria', 'Search projects', afterEscape?.searchInput?.ariaLabel);
  compareString('createDialog.afterEscape.list.aria', 'Project list', afterEscape?.list?.ariaLabel);
  compareString('createDialog.afterEscape.list.display', 'grid', afterEscape?.list?.style?.display);
  compareAtLeast('createDialog.afterEscape.visibleProjectRows', afterEscape?.visibleProjectRows, 1);
  compareString('createDialog.afterEscape.firstRowRestored', true, Boolean(afterEscape?.firstRow?.text?.includes('Evidence review')));
  compareString('createDialog.afterEscape.firstRow.borderRadius', '10px', afterEscape?.firstRow?.style?.borderRadius);
  compareString('createDialog.afterEscape.escapeDraftAbsent', false, afterEscape?.escapeDraftVisible);

  checkProjectCreateSubmitAndCleanupLifecycle(localListMetrics.projectCreateAction);
}

function checkCreateDialogCloseButtonExactMetrics(local) {
  const states = [
    ['before', local.closeButtonState?.before, false, false, false, 'rgba(0, 0, 0, 0)', 'none', '0px'],
    ['hover', local.closeButtonState?.hover, false, true, false, 'rgb(239, 238, 235)', 'none', '0px'],
    ['focus', local.closeButtonState?.focus, true, true, true, 'rgb(239, 238, 235)', 'solid', '2px'],
  ];

  for (const [state, button, active, matchesHover, matchesFocus, backgroundColor, outlineStyle, outlineWidth] of states) {
    const prefix = `createDialog.closeButtonState.${state}.exact`;
    compareString(`${prefix}.tag`, 'button', button?.tag);
    compareString(`${prefix}.text`, '', button?.text);
    compareString(`${prefix}.ariaLabel`, 'Close', button?.ariaLabel);
    compareString(`${prefix}.disabled`, false, button?.disabled);
    compareString(`${prefix}.active`, active, button?.active);
    compareString(`${prefix}.matchesHover`, matchesHover, button?.matchesHover);
    compareString(`${prefix}.matchesFocus`, matchesFocus, button?.matchesFocus);
    compareNumber(`${prefix}.x`, 1065.5, button?.rect?.x, rectTolerance);
    compareNumber(`${prefix}.y`, 290, button?.rect?.y, rectTolerance);
    compareNumber(`${prefix}.width`, 32, button?.rect?.width, rectTolerance);
    compareNumber(`${prefix}.height`, 32, button?.rect?.height, rectTolerance);
    compareString(`${prefix}.background`, backgroundColor, button?.style?.backgroundColor);
    compareString(`${prefix}.borderColor`, 'rgb(11, 11, 11)', button?.style?.borderColor);
    compareString(`${prefix}.borderRadius`, '8px', button?.style?.borderRadius);
    compareString(`${prefix}.color`, 'rgb(11, 11, 11)', button?.style?.color);
    compareString(`${prefix}.display`, 'flex', button?.style?.display);
    compareString(`${prefix}.fontSize`, '16px', button?.style?.fontSize);
    compareString(`${prefix}.fontWeight`, '400', button?.style?.fontWeight);
    compareString(`${prefix}.outlineStyle`, outlineStyle, button?.style?.outlineStyle);
    compareString(`${prefix}.outlineWidth`, outlineWidth, button?.style?.outlineWidth);
    compareString(`${prefix}.padding`, '0px', button?.style?.padding);
  }
}

function checkCreateDialogCancelButtonExactMetrics(local) {
  const states = [
    ['before', local.cancelButtonState?.before, false, false, false, 'rgba(0, 0, 0, 0)', 'none', '0px'],
    ['hover', local.cancelButtonState?.hover, false, true, false, 'rgb(239, 238, 235)', 'none', '0px'],
    ['focus', local.cancelButtonState?.focus, true, true, true, 'rgb(239, 238, 235)', 'solid', '2px'],
  ];

  for (const [state, button, active, matchesHover, matchesFocus, backgroundColor, outlineStyle, outlineWidth] of states) {
    const prefix = `createDialog.cancelButtonState.${state}.exact`;
    compareString(`${prefix}.tag`, 'button', button?.tag);
    compareString(`${prefix}.text`, 'Cancel', button?.text);
    compareString(`${prefix}.ariaLabel`, null, button?.ariaLabel);
    compareString(`${prefix}.disabled`, false, button?.disabled);
    compareString(`${prefix}.active`, active, button?.active);
    compareString(`${prefix}.matchesHover`, matchesHover, button?.matchesHover);
    compareString(`${prefix}.matchesFocus`, matchesFocus, button?.matchesFocus);
    compareNumber(`${prefix}.x`, 883.5, button?.rect?.x, rectTolerance);
    compareNumber(`${prefix}.y`, 554, button?.rect?.y, rectTolerance);
    compareNumber(`${prefix}.width`, 71, button?.rect?.width, rectTolerance);
    compareNumber(`${prefix}.height`, 32, button?.rect?.height, rectTolerance);
    compareString(`${prefix}.background`, backgroundColor, button?.style?.backgroundColor);
    compareString(`${prefix}.borderColor`, 'rgb(11, 11, 11)', button?.style?.borderColor);
    compareString(`${prefix}.borderRadius`, '8px', button?.style?.borderRadius);
    compareString(`${prefix}.color`, 'rgb(11, 11, 11)', button?.style?.color);
    compareString(`${prefix}.display`, 'block', button?.style?.display);
    compareString(`${prefix}.fontSize`, '14px', button?.style?.fontSize);
    compareString(`${prefix}.fontWeight`, '550', button?.style?.fontWeight);
    compareString(`${prefix}.lineHeight`, '20px', button?.style?.lineHeight);
    compareString(`${prefix}.outlineStyle`, outlineStyle, button?.style?.outlineStyle);
    compareString(`${prefix}.outlineWidth`, outlineWidth, button?.style?.outlineWidth);
    compareString(`${prefix}.padding`, '0px 12px', button?.style?.padding);
  }
}

function checkProjectCreateSubmitAndCleanupLifecycle(action) {
  const createPost = action?.createPost;
  compareString('projectCreate.submit.openClick.method', 'hit-point-mouse-events', action?.openClick?.method);
  compareString('projectCreate.submit.openClick.text', 'New project', action?.openClick?.text);
  compareString('projectCreate.submit.openClick.requestedElement.text', 'New project', action?.openClick?.requestedElement?.text);
  compareString('projectCreate.submit.submitClick.method', 'hit-point-mouse-events', action?.submitClick?.method);
  compareString('projectCreate.submit.submitClick.text', 'Create project', action?.submitClick?.text);
  compareString('projectCreate.submit.submitClick.requestedElement.text', 'Create project', action?.submitClick?.requestedElement?.text);
  compareString('projectCreate.submit.createPost.path', '/api/organizations/00000000-0000-4000-8000-000000000000/projects', createPost?.path);
  compareString('projectCreate.submit.createPost.status', 201, createPost?.status);
  compareJson('projectCreate.submit.createPost.requestKeys', ['description', 'is_private', 'name'], createPost?.requestBodyKeys);
  compareString('projectCreate.submit.createPost.requestNameEcho', createPost?.requestName, createPost?.responseName);
  compareString('projectCreate.submit.createPost.requestDescriptionEcho', createPost?.requestDescription, createPost?.responseDescription);
  compareString('projectCreate.submit.createPost.requestPrivate', true, createPost?.requestIsPrivate);
  compareString('projectCreate.submit.createPost.responsePrivate', true, createPost?.responseIsPrivate);
  compareString('projectCreate.submit.createPost.responseStarred', false, createPost?.responseIsStarred);
  compareString('projectCreate.submit.createPost.responseArchivedAt', null, createPost?.responseArchivedAt);
  compareString('projectCreate.submit.createPost.responseUuidMatches', action?.createdProjectId, createPost?.responseUuid);
  compareString('projectCreate.submit.routeAfterCreate', `/project/${action?.createdProjectId}`, action?.routeAfterCreate);
  compareString('projectCreate.submit.responseKeys.uuid', true, (createPost?.responseKeys ?? []).includes('uuid'));
  compareString('projectCreate.submit.responseKeys.permissions', true, (createPost?.responseKeys ?? []).includes('permissions'));
  compareString('projectCreate.submit.responseKeys.prompt_template', true, (createPost?.responseKeys ?? []).includes('prompt_template'));
  compareAtLeast('projectCreate.submit.projectListRefreshCount', action?.projectListRefreshCount, 2);
  compareAtLeast('projectCreate.submit.activeListRefreshCount', action?.activeListRefreshCount, 1);
  compareAtLeast('projectCreate.submit.archivedListRefreshCount', action?.archivedListRefreshCount, 1);
  compareAtLeast('projectCreate.submit.starredProjectsV2RefreshCount', action?.starredProjectsV2RefreshCount, 1);
  compareAtLeast('projectCreate.submit.countRefreshCount', action?.countRefreshCount, 1);

  compareString('projectCreate.cleanup.deleteMenuOpen.method', 'hit-point-mouse-events', action?.deleteMenuOpenClick?.method);
  compareString('projectCreate.cleanup.deleteMenuOpen.tag', 'button', action?.deleteMenuOpenClick?.tag);
  compareString(
    'projectCreate.cleanup.deleteMenuOpen.ariaPrefix',
    true,
    String(action?.deleteMenuOpenClick?.ariaLabel ?? '').startsWith('More options for Browser create protocol smoke'),
  );
  compareString('projectCreate.cleanup.deleteMenuOpen.requestedElement.tag', 'button', action?.deleteMenuOpenClick?.requestedElement?.tag);
  compareString('projectCreate.cleanup.deleteMenuClick.method', 'hit-point-mouse-events', action?.deleteMenuClick?.method);
  compareString('projectCreate.cleanup.deleteMenuClick.role', 'menuitem', action?.deleteMenuClick?.role);
  compareString('projectCreate.cleanup.deleteMenuClick.text', 'Delete', action?.deleteMenuClick?.text);
  compareString('projectCreate.cleanup.deleteMenuClick.requestedElement.text', 'Delete', action?.deleteMenuClick?.requestedElement?.text);
  compareString('projectCreate.cleanup.deleteConfirmClick.method', 'hit-point-mouse-events', action?.deleteConfirmClick?.method);
  compareString('projectCreate.cleanup.deleteConfirmClick.tag', 'button', action?.deleteConfirmClick?.tag);
  compareString('projectCreate.cleanup.deleteConfirmClick.text', 'Delete', action?.deleteConfirmClick?.text);
  compareString('projectCreate.cleanup.deleteConfirmClick.requestedElement.text', 'Delete', action?.deleteConfirmClick?.requestedElement?.text);
  compareString(
    'projectCreate.cleanup.deletePath',
    `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${action?.createdProjectId}`,
    action?.cleanupDeletePath,
  );
  compareString('projectCreate.cleanup.deleteStatus', 204, action?.cleanupDeleteStatus);
  compareString('projectCreate.cleanup.deleteViaUi', true, action?.cleanupDeleteViaUi);
  compareString('projectCreate.cleanup.routeAfterDelete', '/projects', action?.routeAfterDelete);
  compareAtLeast('projectCreate.cleanup.postDeleteProjectListRefreshCount', action?.postDeleteProjectListRefreshCount, 2);
  compareAtLeast('projectCreate.cleanup.postDeleteCountRefreshCount', action?.postDeleteCountRefreshCount, 1);
}

function checkProjectSearchEmptyState() {
  const searchInput = officialSearchControl((control) => control.aria === 'Search projects');
  const clearButton = officialSearchControl((control) => control.aria === 'Clear search');
  const local = localListMetrics.searchEmpty;
  const officialEmpty = officialSearchEmpty.visibleEmptyText;
  const searchXDelta = numberValue(local.searchInput?.rect?.x) - numberValue(searchInput?.rect?.x);

  compareRect('projectsSearch.searchInput.rect', searchInput?.rect, local.searchInput?.rect, ['y', 'width', 'height']);
  compareString('projectsSearch.searchInput.role', searchInput?.role, local.searchInput?.role);
  compareString('projectsSearch.searchInput.aria', searchInput?.aria, local.searchInput?.ariaLabel);
  compareString('projectsSearch.searchInput.placeholder', searchInput?.placeholder, local.searchInput?.placeholder);
  compareString('projectsSearch.searchInput.valueShape', '[query]', normalizedProjectQueryText(local.searchInput?.value));

  compareNumber(
    'projectsSearch.clearButton.rect.xDeltaMatchesSearch',
    searchXDelta,
    numberValue(local.clearButton?.rect?.x) - numberValue(clearButton?.rect?.x),
    rectTolerance,
  );
  compareRect('projectsSearch.clearButton.rect', clearButton?.rect, local.clearButton?.rect, ['y', 'width', 'height']);
  compareString('projectsSearch.clearButton.aria', clearButton?.aria, local.clearButton?.ariaLabel);

  compareNumber(
    'projectsSearch.emptyText.rect.xDeltaMatchesSearch',
    searchXDelta,
    numberValue(local.emptyText?.rect?.x) - numberValue(officialEmpty?.rect?.x),
    rectTolerance,
  );
  compareRect('projectsSearch.emptyText.rect', officialEmpty?.rect, local.emptyText?.rect, ['y', 'width', 'height']);
  compareString('projectsSearch.emptyText.textShape', officialEmpty?.textShape, normalizedProjectQueryText(local.emptyText?.text));
  compareString('projectsSearch.emptyText.color', 'rgb(109, 106, 96)', local.emptyText?.style?.color);
  compareStyleNumber('projectsSearch.emptyText.fontSize', officialEmpty?.style?.fontSize, local.emptyText?.style?.fontSize, typographyTolerance);
  compareStyleNumber('projectsSearch.emptyText.fontWeight', officialEmpty?.style?.fontWeight, local.emptyText?.style?.fontWeight, 1);
  compareStyleNumber('projectsSearch.emptyText.lineHeight', officialEmpty?.style?.lineHeight, local.emptyText?.style?.lineHeight, typographyTolerance);
  compareString('projectsSearch.emptyText.textAlign', officialEmpty?.style?.textAlign, local.emptyText?.style?.textAlign);
  compareString('projectsSearch.srStatus.textShape', 'No projects match "[query]"', normalizedProjectQueryText(local.srStatus?.text));
  compareNumber('projectsSearch.visibleProjectRows', 0, local.visibleProjectRows, 0);
  compareString('projectsSearch.backendRequestObserved', true, hasProjectsSearchBackendRequest());

  const afterClear = localListMetrics.afterSearchClear;
  compareString('projectsSearch.afterClear.searchInput.role', searchInput?.role, afterClear?.searchInput?.role);
  compareString('projectsSearch.afterClear.searchInput.aria', searchInput?.aria, afterClear?.searchInput?.ariaLabel);
  compareString('projectsSearch.afterClear.searchInput.placeholder', searchInput?.placeholder, afterClear?.searchInput?.placeholder);
  compareString('projectsSearch.afterClear.searchInput.value', '', afterClear?.searchInput?.value);
  compareString('projectsSearch.afterClear.clearButtonHidden', null, afterClear?.clearButton?.ariaLabel);
  compareString('projectsSearch.afterClear.emptyStateHidden', false, afterClear?.emptyTextPresent);
  compareAtLeast('projectsSearch.afterClear.visibleProjectRows', afterClear?.visibleProjectRows, 1);
  compareString('projectsSearch.afterClear.firstRowRestored', true, Boolean(afterClear?.firstRow?.text?.includes('Evidence review')));
  compareString('projectsSearch.afterClear.firstRow.borderRadius', '10px', afterClear?.firstRow?.style?.borderRadius);
}

function checkDetailLayout() {
  const base = localMetrics.base;
  const official = officialDetail.layout;

  compareRect('detail.title.rect', official.title, base.title?.rect, ['y', 'height']);
  compareStyleNumber('detail.title.fontSize', official.title.fontSize, base.title?.style?.fontSize, typographyTolerance);
  compareStyleNumber('detail.title.fontWeight', official.title.fontWeight, base.title?.style?.fontWeight, 1);
  compareStyleNumber('detail.title.lineHeight', official.title.lineHeight, base.title?.style?.lineHeight, typographyTolerance);

  compareRect('detail.moreButton.rect', official.moreButton, base.headerMoreButton?.rect, ['y', 'width', 'height']);
  compareString('detail.moreButton.ariaPrefix', 'More options for', base.headerMoreButton?.ariaLabel?.slice(0, 'More options for'.length));
  compareRect('detail.starButton.rect', official.starButton, base.headerStarButton?.rect, ['y', 'width', 'height']);
  compareString('detail.starButton.aria', official.starButton.aria, base.headerStarButton?.ariaLabel);

  compareRect('detail.composer.rect', official.composer, base.composerCard?.rect, ['y', 'width', 'height']);
  compareStyleNumber('detail.composer.borderRadius', official.composer.borderRadius, base.composerCard?.style?.borderRadius, typographyTolerance);
  compareRect('detail.composerText.rect', official.composerText, base.composerTextarea?.rect, ['y', 'width', 'height']);

  compareOfficialChromeRect('detail.addContextButton.rect', officialProjectDetailComposerAddButton?.rect, base.addButton?.rect, {
    keys: ['y', 'width', 'height'],
  });
  compareString('detail.addContextButton.aria', 'Add files', base.addButton?.ariaLabel);
  compareRect('detail.modelButton.rect', official.modelButton, base.modelButton?.rect, ['y', 'width', 'height']);
  compareRect('detail.settingsButton.rect', official.settingsButton, base.settingsButton?.rect, ['y', 'width', 'height']);
  compareString('detail.settingsButton.aria', official.settingsButton.aria, base.settingsButton?.ariaLabel);

  compareRect('detail.sidePanel.rect', official.sidePanel, base.sidePanel?.rect, ['y', 'width', 'height']);
  compareRect('detail.instructionsTitle.rect', official.instructionsTitle, base.instructionsTitle?.rect, ['y', 'height']);
  compareString('detail.instructionsTitle.text', official.instructionsTitle.text, normalizedUiText(base.instructionsTitle?.text));
  compareRect('detail.editInstructionsButton.rect', official.editInstructionsButton, base.editInstructionsButton?.rect, ['y', 'width', 'height']);
  compareString('detail.editInstructionsButton.aria', official.editInstructionsButton.aria, base.editInstructionsButton?.ariaLabel);
  compareRect('detail.filesTitle.rect', official.filesTitle, base.filesTitle?.rect, ['y', 'height']);
  compareString('detail.filesTitle.text', official.filesTitle.text, normalizedUiText(base.filesTitle?.text));
  compareRect('detail.addFilesButton.rect', official.addFilesButton, base.addFilesButton?.rect, ['y', 'width', 'height']);
  compareString('detail.addFilesButton.aria', official.addFilesButton.aria, base.addFilesButton?.ariaLabel);
  compareRect('detail.filesEmptyState.rect', official.filesEmptyState, base.filesEmptyState?.rect, ['y', 'width', 'height']);
  compareString('detail.filesEmptyState.text', official.filesEmptyState.text, normalizedUiText(base.filesEmptyState?.text));
  compareString('detail.filesKnowledgeCard.absent', true, !base.knowledgeCard?.rect);
}

function checkProjectDetailStarLifecycle() {
  const star = localDetailStarAction;
  const initial = star.initialState;
  const afterFirst = star.afterFirst;
  const restored = star.restored;
  const events = star.fetchEvents ?? [];
  const expectedProjectResponseKeys = [
    'archived_at',
    'archiver',
    'created_at',
    'creator',
    'description',
    'docs_count',
    'files_count',
    'is_harmony_project',
    'is_private',
    'is_starred',
    'is_starter_project',
    'name',
    'organization_role',
    'permissions',
    'prompt_template',
    'settings',
    'subtype',
    'type',
    'updated_at',
    'uuid',
  ];
  const expectedPermissions = [
    'chat_project:knowledge:view',
    'chat_project:knowledge:edit',
    'chat_project:delete',
    'chat_project:members:manage',
    'chat_project:view',
    'chat_project:chat:create',
    'chat_project:chat:view',
    'chat_project:settings:edit',
    'chat_project:owner:manage',
  ];
  const starPutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === true);
  const unstarPutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === false);
  const activeRefreshes = events.filter(
    (event) =>
      event.method === 'GET' &&
      event.path?.includes('/projects_v2?') &&
      event.path?.includes('is_archived=false') &&
      !event.path?.includes('starred=true'),
  );
  const archivedRefreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'),
  );
  const starredProjectsV2Refreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('starred=true'),
  );

  compareString('detailStar.initial.starred', false, star.initialStarred);
  compareString('detailStar.initial.aria', 'Star project', initial?.ariaLabel);
  compareString('detailStar.initial.disabled', false, initial?.disabled);
  compareString('detailStar.afterFirst.aria', 'Unstar project', afterFirst?.ariaLabel);
  compareString('detailStar.afterFirst.disabled', false, afterFirst?.disabled);
  compareString('detailStar.restored.aria', initial?.ariaLabel, restored?.ariaLabel);
  compareString('detailStar.restored.disabled', false, restored?.disabled);
  compareString('detailStar.firstTarget', true, star.firstTarget);
  compareString('detailStar.secondTarget', false, star.secondTarget);
  compareString('detailStar.restoredToInitial', true, star.restoredToInitial);
  compareString('detailStar.starPutObserved', true, star.detailStarPutObserved);
  compareString('detailStar.unstarPutObserved', true, star.detailUnstarPutObserved);
  compareProjectStarPut('detailStar.starPut', star.starPut, true);
  compareProjectStarPut('detailStar.unstarPut', star.unstarPut, false);
  compareString('detailStar.responseUuidStable', star.starPut?.responseUuid, star.unstarPut?.responseUuid);
  compareString('detailStar.responseUuid', projectId, star.starPut?.responseUuid);
  compareString('detailStar.starPut.archivedAt', null, star.starPut?.responseArchivedAt);
  compareString('detailStar.unstarPut.archivedAt', null, star.unstarPut?.responseArchivedAt);
  compareAtLeast('detailStar.projectListRefreshCount', star.projectListRefreshCount, 4);
  compareAtLeast('detailStar.activeListRefreshCount', star.activeListRefreshCount, 2);
  compareAtLeast('detailStar.archivedListRefreshCount', star.archivedListRefreshCount, 2);
  compareAtLeast('detailStar.starredProjectsV2RefreshCount', star.starredProjectsV2RefreshCount, 2);
  compareProjectDetailStarPutEvent('detailStar.starPut.fetch', starPutEvent, true, expectedProjectResponseKeys, expectedPermissions);
  compareProjectDetailStarPutEvent('detailStar.unstarPut.fetch', unstarPutEvent, false, expectedProjectResponseKeys, expectedPermissions);
  compareString(
    'detailStar.activeRefresh.starredReadback',
    true,
    activeRefreshes.some((event) => event.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === true)),
  );
  compareString(
    'detailStar.activeRefresh.unstarredReadback',
    true,
    activeRefreshes.some((event) => event.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === false)),
  );
  compareString(
    'detailStar.activeRefresh.paginationShape',
    true,
    activeRefreshes.every((event) => JSON.stringify(Object.keys(event.responseBody?.pagination ?? {})) === JSON.stringify(['limit', 'offset', 'total', 'has_more'])),
  );
  compareString(
    'detailStar.archivedRefresh.emptyArchiveShape',
    true,
    archivedRefreshes.every(
      (event) =>
        event.status === 200 &&
        Array.isArray(event.responseBody?.data) &&
        event.responseBody?.pagination?.limit === 30 &&
        event.responseBody?.pagination?.offset === 0,
    ),
  );
  compareString(
    'detailStar.starredProjectsV2Refresh.starContainsProject',
    true,
    starredProjectsV2Refreshes[0]?.responseBody?.data?.some((project) => project.uuid === projectId && project.is_starred === true),
  );
  compareString(
    'detailStar.starredProjectsV2Refresh.unstarExcludesProject',
    false,
    starredProjectsV2Refreshes[1]?.responseBody?.data?.some((project) => project.uuid === projectId),
  );
}

function compareProjectStarPut(prefix, entry, isStarred) {
  compareString(`${prefix}.path`, `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, entry?.path);
  compareString(`${prefix}.status`, 202, entry?.status);
  compareJson(`${prefix}.requestKeys`, ['is_starred'], entry?.requestBodyKeys);
  compareString(`${prefix}.requestIsStarred`, isStarred, entry?.requestIsStarred);
  compareString(`${prefix}.responseIsStarred`, isStarred, entry?.responseIsStarred);
  compareString(`${prefix}.responseKeys.uuid`, true, (entry?.responseKeys ?? []).includes('uuid'));
  compareString(`${prefix}.responseKeys.is_starred`, true, (entry?.responseKeys ?? []).includes('is_starred'));
  compareString(`${prefix}.responseKeys.permissions`, true, (entry?.responseKeys ?? []).includes('permissions'));
  compareString(`${prefix}.responseKeys.archived_at`, true, (entry?.responseKeys ?? []).includes('archived_at'));
}

function compareProjectDetailStarPutEvent(prefix, event, isStarred, expectedProjectResponseKeys, expectedPermissions) {
  compareString(`${prefix}.path`, `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, event?.path);
  compareString(`${prefix}.status`, 202, event?.status);
  compareJson(`${prefix}.requestBody`, { is_starred: isStarred }, event?.requestBody);
  compareJson(`${prefix}.requestBodyKeys`, ['is_starred'], event?.requestBodyKeys);
  compareJson(`${prefix}.responseShapeKeys`, expectedProjectResponseKeys, event?.responseBodyShape?.keys);
  compareString(`${prefix}.responseUuid`, projectId, event?.responseBody?.uuid);
  compareString(`${prefix}.responseIsStarred`, isStarred, event?.responseBody?.is_starred);
  compareString(`${prefix}.responseArchivedAt`, null, event?.responseBody?.archived_at);
  compareString(`${prefix}.responsePromptTemplate`, '', event?.responseBody?.prompt_template);
  compareJson(`${prefix}.responsePermissions`, expectedPermissions, event?.responseBody?.permissions);
}

function checkProjectDetailActionsLayout() {
  const officialMenu = officialDetailActions.projectTopMenu;
  const localMenu = localMetrics.detailTopMenu;

  compareRect('detailActions.topMenu.rect', officialMenu?.rect, localMenu?.menu?.rect, ['y', 'width', 'height']);
  compareNumber('detailActions.topMenu.itemCount', officialMenu?.items?.length, localMenu?.items?.length, 0);
  for (const [index, officialItem] of (officialMenu?.items ?? []).entries()) {
    const localItem = localMenu?.items?.[index];
    compareString(`detailActions.topMenu.items.${index}.text`, officialItem.text, normalizedUiText(localItem?.text));
    compareString(`detailActions.topMenu.items.${index}.role`, 'menuitem', localItem?.role);
    compareRect(`detailActions.topMenu.items.${index}.rect`, officialItem.rect, localItem?.rect, ['y', 'width', 'height']);
    compareNumber(
      `detailActions.topMenu.items.${index}.relativeX`,
      numberValue(officialItem.rect?.x) - numberValue(officialMenu?.rect?.x),
      numberValue(localItem?.rect?.x) - numberValue(localMenu?.menu?.rect?.x),
      rectTolerance,
    );
  }
  const actionClicks = localMetrics.detailActionClicks;
  compareString('detailActions.topMenu.openClick.method', 'hit-point-mouse-events', actionClicks?.topMenuOpenClick?.method);
  compareString('detailActions.topMenu.openClick.ariaPrefix', true, String(actionClicks?.topMenuOpenClick?.ariaLabel ?? '').startsWith('More options for'));
  compareString('detailActions.editDetails.click.method', 'hit-point-mouse-events', actionClicks?.editDetailsClick?.method);
  compareString('detailActions.editDetails.click.text', 'Edit details', actionClicks?.editDetailsClick?.normalizedText);
  compareString('detailActions.editDetails.cancelClick.method', 'hit-point-mouse-events', actionClicks?.editCancelClick?.method);
  compareString('detailActions.instructions.click.method', 'hit-point-mouse-events', actionClicks?.editInstructionsClick?.method);
  compareString('detailActions.instructions.click.ariaLabel', 'Edit instructions', actionClicks?.editInstructionsClick?.ariaLabel);
  compareString('detailActions.instructions.cancelClick.method', 'hit-point-mouse-events', actionClicks?.instructionsCancelClick?.method);
  compareString('detailActions.archive.menuOpenClick.method', 'hit-point-mouse-events', actionClicks?.archiveMenuOpenClick?.method);
  compareString('detailActions.archive.click.method', 'hit-point-mouse-events', actionClicks?.archiveClick?.method);
  compareString('detailActions.archive.click.text', 'Archive', actionClicks?.archiveClick?.normalizedText);
  compareString('detailActions.delete.menuOpenClick.method', 'hit-point-mouse-events', actionClicks?.deleteMenuOpenClick?.method);
  compareString('detailActions.delete.click.method', 'hit-point-mouse-events', actionClicks?.deleteClick?.method);
  compareString('detailActions.delete.click.text', 'Delete', actionClicks?.deleteClick?.normalizedText);
  compareString('detailActions.delete.cancelClick.method', 'hit-point-mouse-events', actionClicks?.deleteCancelClick?.method);

  compareRect(
    'detailActions.editDetails.dialog.rect',
    officialDetailActions.editDetailsDialog?.dialog?.rect,
    localMetrics.detailEditDialog?.dialog?.rect,
    ['x', 'y', 'width', 'height'],
  );
  compareActionDialogControls(
    'detailActions.editDetails',
    officialDetailActions.editDetailsDialog?.controls ?? [],
    localMetrics.detailEditDialog?.controls ?? [],
    {
      'Edit details': ['x', 'y', 'height'],
    },
  );

  compareRect(
    'detailActions.instructions.dialog.rect',
    officialDetailActions.instructionsDialog?.dialog?.rect,
    localMetrics.detailInstructionsDialog?.dialog?.rect,
    ['x', 'y', 'width', 'height'],
  );
  compareActionDialogControls(
    'detailActions.instructions',
    officialDetailActions.instructionsDialog?.controls ?? [],
    localMetrics.detailInstructionsDialog?.controls ?? [],
  );

  compareActionConfirmDialog('archive', localMetrics.detailArchiveConfirmDialog, ['Archive project', 'Cancel', 'Archive']);
  compareActionConfirmDialog('delete', localMetrics.detailDeleteConfirmDialog, ['Delete project', 'Cancel', 'Delete']);
  compareActionConfirmButtonState('archive', 'Archive', localMetrics.detailArchiveConfirmDialog);
  compareActionConfirmButtonState('delete', 'Delete', localMetrics.detailDeleteConfirmDialog);
  compareString(
    'detailActions.archiveConfirm.noDestructiveRequestBeforeCancel',
    0,
    localMetrics.detailConfirmCancelNetwork?.archivePreCancelDestructiveCount,
  );
  compareString(
    'detailActions.archiveConfirm.noDestructiveRequestAfterCancel',
    0,
    localMetrics.detailConfirmCancelNetwork?.archiveAfterCancelDestructiveCount,
  );
  compareString(
    'detailActions.archiveConfirm.escapeClosed',
    true,
    localMetrics.detailConfirmCancelNetwork?.archiveEscapeClosed,
  );
  compareString(
    'detailActions.deleteConfirm.noDestructiveRequestBeforeCancel',
    0,
    localMetrics.detailConfirmCancelNetwork?.deletePreCancelDestructiveCount,
  );
  compareString(
    'detailActions.deleteConfirm.noDestructiveRequestAfterCancel',
    0,
    localMetrics.detailConfirmCancelNetwork?.deleteAfterCancelDestructiveCount,
  );
  compareString(
    'detailActions.deleteConfirm.cancelClosed',
    true,
    localMetrics.detailConfirmCancelNetwork?.deleteCancelClosed,
  );
}

function checkProjectDetailChromeViewportActionsLayout() {
  const anchors = officialLiveProjectsDetailInteractionsChromeLayout.anchors ?? {};
  const detailAnchors = officialLiveProjectsDetailChromeLayout.detailAnchors ?? {};
  const local = localChromeDetailMetrics;
  const localMenu = local.detailTopMenu;
  const officialActionMenu = anchors.actionMenu;

  compareNumber('detailActionsChromeViewport.viewport.width', officialLiveProjectsDetailInteractionsChromeLayout.viewport?.width, local.viewport?.width, 0);
  compareNumber('detailActionsChromeViewport.viewport.height', officialLiveProjectsDetailInteractionsChromeLayout.viewport?.height, local.viewport?.height, 0);
  compareOfficialChromeRect('detailActionsChromeViewport.title.rect', detailAnchors.projectTitle?.rect, local.base?.title?.rect, {
    keys: ['x', 'y', 'height'],
  });
  compareStyleNumber(
    'detailActionsChromeViewport.title.fontSize',
    detailAnchors.projectTitle?.style?.fontSize,
    local.base?.title?.style?.fontSize,
    typographyTolerance,
  );
  compareStyleNumber(
    'detailActionsChromeViewport.title.lineHeight',
    detailAnchors.projectTitle?.style?.lineHeight,
    local.base?.title?.style?.lineHeight,
    typographyTolerance,
  );
  compareOfficialChromeRect('detailActionsChromeViewport.moreButton.rect', officialProjectDetailMoreButton?.rect, local.base?.headerMoreButton?.rect);
  compareString(
    'detailActionsChromeViewport.moreButton.ariaPrefix',
    true,
    String(local.base?.headerMoreButton?.ariaLabel ?? '').startsWith('More options for'),
  );
  compareOfficialChromeRect('detailActionsChromeViewport.starButton.rect', officialProjectDetailStarButton?.rect, local.base?.headerStarButton?.rect);
  compareString('detailActionsChromeViewport.starButton.aria', officialProjectDetailStarButton?.aria, local.base?.headerStarButton?.ariaLabel);
  compareOfficialChromeRect('detailActionsChromeViewport.composerAddButton.rect', officialProjectDetailComposerAddButton?.rect, local.base?.addButton?.rect);
  compareString('detailActionsChromeViewport.composerAddButton.aria', officialProjectDetailComposerAddButton?.aria, local.base?.addButton?.ariaLabel);
  compareOfficialChromeRect('detailActionsChromeViewport.sideAddFilesButton.rect', officialProjectDetailSideAddButton?.rect, local.base?.addFilesButton?.rect);
  compareString('detailActionsChromeViewport.sideAddFilesButton.aria', officialProjectDetailSideAddButton?.aria, local.base?.addFilesButton?.ariaLabel);
  compareOfficialChromeRect('detailActionsChromeViewport.actionMenu.rect', officialActionMenu?.menu?.rect, localMenu?.menu?.rect);
  compareString('detailActionsChromeViewport.actionMenu.role', officialActionMenu?.menu?.role, localMenu?.menu?.role);
  compareString(
    'detailActionsChromeViewport.actionMenu.backgroundColor',
    officialActionMenu?.menu?.style?.backgroundColor,
    localMenu?.menu?.style?.backgroundColor,
  );
  compareStyleNumber(
    'detailActionsChromeViewport.actionMenu.borderRadius',
    officialActionMenu?.menu?.style?.borderRadius,
    localMenu?.menu?.style?.borderRadius,
    typographyTolerance,
  );
  compareString(
    'detailActionsChromeViewport.actionMenu.order',
    (officialActionMenu?.items ?? []).map((item) => item.text).join(','),
    (localMenu?.items ?? []).map((item) => normalizedUiText(item.text)).join(','),
  );
  for (const [index, officialItem] of (officialActionMenu?.items ?? []).entries()) {
    const localItem = localMenu?.items?.[index];
    compareOfficialChromeRect(`detailActionsChromeViewport.actionMenu.items.${index}.rect`, officialItem.rect, localItem?.rect);
    compareNumber(
      `detailActionsChromeViewport.actionMenu.items.${index}.relativeX`,
      numberValue(officialItem.rect?.x) - numberValue(officialActionMenu?.menu?.rect?.x),
      numberValue(localItem?.rect?.x) - numberValue(localMenu?.menu?.rect?.x),
      rectTolerance,
    );
    compareString(`detailActionsChromeViewport.actionMenu.items.${index}.role`, officialItem.role, localItem?.role);
    compareString(
      `detailActionsChromeViewport.actionMenu.items.${index}.color`,
      officialItem.style?.color === 'rgb(142, 38, 38)' ? 'rgb(155, 47, 37)' : 'rgb(53, 51, 47)',
      localItem?.style?.color,
    );
    compareStyleNumber(`detailActionsChromeViewport.actionMenu.items.${index}.fontSize`, officialItem.style?.fontSize, localItem?.style?.fontSize, typographyTolerance);
    compareStyleNumber(`detailActionsChromeViewport.actionMenu.items.${index}.lineHeight`, officialItem.style?.lineHeight, localItem?.style?.lineHeight, typographyTolerance);
  }

  compareOfficialChromeModal(
    'detailActionsChromeViewport.editDetails',
    anchors.editDetailsDialog,
    local.detailEditDialog,
    {
      primaryText: 'Save',
      titleText: 'Edit details',
    },
  );
  compareOfficialChromeModal(
    'detailActionsChromeViewport.instructions',
    anchors.instructionsDialog,
    local.detailInstructionsDialog,
    {
      primaryText: 'Save instructions',
      titleText: 'Set project instructions',
    },
  );
  compareOfficialChromeConfirm('detailActionsChromeViewport.archiveConfirm', anchors.archiveConfirm, local.detailArchiveConfirmDialog, 'Archive project', 'Archive');
  compareOfficialChromeConfirm('detailActionsChromeViewport.deleteConfirm', anchors.deleteConfirm, local.detailDeleteConfirmDialog, 'Delete project', 'Delete');
  compareString('detailActionsChromeViewport.addFiles.officialEntrypointObserved', true, anchors.addFilesEntrypoint?.entrypointObserved);
  compareString('detailActionsChromeViewport.addFiles.localEntrypointsPresent', true, Boolean(local.base?.addButton?.rect && local.base?.addFilesButton?.rect));
  compareString('detailActionsChromeViewport.addFiles.noUploadSubmitted', false, anchors.addFilesEntrypoint?.submittedUploadOrConnector);
}

function compareOfficialChromeModal(prefix, officialModal, localModal, options) {
  compareOfficialChromeRect(`${prefix}.dialog.rect`, officialModal?.dialog?.rect, localModal?.dialog?.rect);
  compareString(`${prefix}.dialog.backgroundColor`, 'rgb(255, 253, 250)', localModal?.dialog?.style?.backgroundColor);
  compareStyleNumber(`${prefix}.dialog.borderRadius`, officialModal?.dialog?.style?.borderRadius, localModal?.dialog?.style?.borderRadius, typographyTolerance);

  const officialTitle = officialModal?.labels?.find((node) => node.tag === 'h2') ?? officialModal?.textNodes?.find((node) => node.tag === 'h2');
  const localTitle = findLocalDialogControl(localModal, { tag: 'h2', text: options.titleText });
  compareOfficialChromeControl(`${prefix}.title`, officialTitle, localTitle, {
    compareText: isComparableOfficialText(officialTitle?.text),
    localText: options.titleText,
    rectKeys: ['x', 'y', 'height'],
  });

  const officialBody = officialModal?.textNodes?.find((node) => node.tag === 'p');
  if (officialBody) {
    const localBody = findLocalDialogControl(localModal, { tag: 'p' });
    compareOfficialChromeControl(`${prefix}.body`, officialBody, localBody, {
      compareText: isComparableOfficialText(officialBody.text),
      expectedColor: 'rgb(77, 73, 66)',
    });
  }

  const officialInput = officialModal?.visibleFields?.find((field) => field.tag === 'input');
  if (officialInput) {
    compareOfficialChromeControl(`${prefix}.input`, officialInput, findLocalDialogControl(localModal, { tag: 'input' }), {
      expectedColor: 'rgb(18, 18, 18)',
      expectedBackgroundColor: 'rgb(251, 250, 247)',
    });
  }
  const officialTextarea = (officialModal?.visibleFields ?? officialModal?.fields ?? []).find((field) => field.tag === 'textarea');
  if (officialTextarea) {
    compareOfficialChromeControl(`${prefix}.textarea`, officialTextarea, findLocalDialogControl(localModal, { tag: 'textarea' }), {
      expectedColor: 'rgb(18, 18, 18)',
      expectedBackgroundColor: 'rgb(251, 250, 247)',
    });
  }

  const officialCancel = officialModal?.buttons?.find((button) => button.text === 'Cancel');
  const localCancel = findLocalDialogControl(localModal, { tag: 'button', text: 'Cancel' });
  compareOfficialChromeControl(`${prefix}.cancelButton`, officialCancel, localCancel, { compareText: true });

  const officialPrimary =
    officialModal?.buttons?.find((button) => button.text === options.primaryText) ??
    officialModal?.buttons?.find((button) => button.style?.color === 'rgb(255, 255, 255)');
  const localPrimary = findLocalDialogControl(localModal, { tag: 'button', text: options.primaryText });
  compareOfficialChromeControl(`${prefix}.primaryButton`, officialPrimary, localPrimary, { expectedColor: 'rgb(255, 253, 250)' });
  compareString(`${prefix}.primaryButton.localText`, options.primaryText, normalizedUiText(localPrimary?.text));
}

function compareOfficialChromeConfirm(prefix, officialConfirm, localConfirm, titleText, primaryText) {
  compareString(`${prefix}.role`, 'alertdialog', localConfirm?.dialog?.role);
  compareString(`${prefix}.aria`, titleText, localConfirm?.dialog?.ariaLabel);
  compareOfficialChromeControl(`${prefix}.title`, officialConfirm?.textNodes?.find((node) => node.tag === 'h2'), findLocalDialogControl(localConfirm, { tag: 'h2', text: titleText }), {
    compareText: true,
    rect: 'none',
  });
  compareOfficialChromeControl(`${prefix}.body`, officialConfirm?.textNodes?.find((node) => node.tag === 'p'), findLocalDialogControl(localConfirm, { tag: 'p' }), {
    rect: 'none',
    expectedColor: 'rgb(77, 73, 66)',
  });
  compareOfficialChromeControl(`${prefix}.cancelButton`, officialConfirm?.buttons?.find((button) => button.text === 'Cancel'), findLocalDialogControl(localConfirm, { tag: 'button', text: 'Cancel' }), {
    compareText: true,
    rect: 'size',
  });
  compareOfficialChromeControl(`${prefix}.primaryButton`, officialConfirm?.buttons?.find((button) => button.text === primaryText), findLocalDialogControl(localConfirm, { tag: 'button', text: primaryText }), {
    compareText: true,
    rect: 'size',
    rectTolerance: 4,
    expectedColor: 'rgb(255, 253, 250)',
    expectedBackgroundColor: 'rgb(20, 20, 19)',
  });
}

function checkProjectDetailEditAndInstructionsLifecycle() {
  const expectedProjectResponseKeys = [
    'archived_at',
    'archiver',
    'created_at',
    'creator',
    'description',
    'docs_count',
    'files_count',
    'is_harmony_project',
    'is_private',
    'is_starred',
    'is_starter_project',
    'name',
    'organization_role',
    'permissions',
    'prompt_template',
    'settings',
    'subtype',
    'type',
    'updated_at',
    'uuid',
  ];
  const expectedPermissions = [
    'chat_project:knowledge:view',
    'chat_project:knowledge:edit',
    'chat_project:delete',
    'chat_project:members:manage',
    'chat_project:view',
    'chat_project:chat:create',
    'chat_project:chat:view',
    'chat_project:settings:edit',
    'chat_project:owner:manage',
  ];
  const editPut = (localDetailEditDetails.fetchEvents ?? []).find((event) => event.method === 'PUT' && event.path?.endsWith(`/projects/${projectId}`));
  const editActiveRefresh = (localDetailEditDetails.fetchEvents ?? []).find(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=false'),
  );
  const editArchivedRefresh = (localDetailEditDetails.fetchEvents ?? []).find(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'),
  );
  const instructionsPut = (localDetailInstructions.fetchEvents ?? []).find((event) => event.method === 'PUT' && event.path?.endsWith(`/projects/${projectId}`));
  const instructionsActiveRefresh = (localDetailInstructions.fetchEvents ?? []).find(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=false'),
  );
  const instructionsArchivedRefresh = (localDetailInstructions.fetchEvents ?? []).find(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'),
  );

  compareString('detailEdit.save.openClick.method', 'hit-point-mouse-events', localDetailEditDetails.topMenuOpenClick?.method);
  compareString('detailEdit.save.openClick.aria', 'More options for Evidence review edited', localDetailEditDetails.topMenuOpenClick?.ariaLabel);
  compareString('detailEdit.save.editClick.method', 'hit-point-mouse-events', localDetailEditDetails.editClick?.method);
  compareString('detailEdit.save.editClick.text', 'Edit details', normalizedUiText(localDetailEditDetails.editClick?.text));
  compareString('detailEdit.save.dialog.role', 'dialog', localDetailEditDetails.beforeDialog?.dialog?.role);
  compareString('detailEdit.save.dialog.aria', 'Edit project details', localDetailEditDetails.beforeDialog?.dialog?.ariaLabel);
  compareString('detailEdit.save.nameInput.value', 'Evidence review edited', localDetailEditDetails.beforeDialog?.nameInput?.value);
  compareString(
    'detailEdit.save.description.value',
    'Synthetic project used to mirror the projects page layout and controls.',
    localDetailEditDetails.beforeDialog?.descriptionTextarea?.value,
  );
  compareString('detailEdit.save.buttons', 'Close,Cancel,Save', (localDetailEditDetails.beforeDialog?.buttons ?? []).map(buttonLabel).join(','));
  compareString('detailEdit.save.saveClick.method', 'hit-point-mouse-events', localDetailEditDetails.saveClick?.method);
  compareString('detailEdit.save.saveClick.text', 'Save', normalizedUiText(localDetailEditDetails.saveClick?.text));
  compareString('detailEdit.save.dialogClosedAfterSave', true, localDetailEditDetails.dialogClosedAfterSave);
  compareString('detailEdit.save.titleVisibleAfterSave', true, localDetailEditDetails.titleVisibleAfterSave);
  compareString('detailEdit.save.topMenuAriaUpdated', true, localDetailEditDetails.topMenuAriaUpdated);
  compareString('detailEdit.save.updateObserved', true, localDetailEditDetails.updateObserved);
  compareString('detailEdit.save.updateStatus', 202, localDetailEditDetails.updateStatus);
  compareString('detailEdit.save.requestKeys', 'description,name', (localDetailEditDetails.updateRequestKeys ?? []).join(','));
  compareJson('detailEdit.save.responseKeys', expectedProjectResponseKeys, localDetailEditDetails.updateResponseKeys);
  compareString('detailEdit.save.responseName', 'Evidence review detail edited', localDetailEditDetails.responseName);
  compareString('detailEdit.save.responseDescription', 'Synthetic project detail edit save protocol capture.', localDetailEditDetails.responseDescription);
  compareString('detailEdit.save.refreshListObserved', true, localDetailEditDetails.refreshListObserved);
  compareString('detailEdit.save.refreshListStatus', 200, localDetailEditDetails.refreshListStatus);
  compareString('detailEdit.save.refreshListContainsEditedProject', true, localDetailEditDetails.refreshListContainsEditedProject);
  compareString('detailEdit.save.fetch.put.path', `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, editPut?.path);
  compareString('detailEdit.save.fetch.put.status', 202, editPut?.status);
  compareJson('detailEdit.save.fetch.put.requestKeys', ['description', 'name'], editPut?.requestBodyShape?.keys);
  compareString('detailEdit.save.fetch.put.requestName', localDetailEditDetails.nextTitle, editPut?.requestBody?.name);
  compareString('detailEdit.save.fetch.put.requestDescription', localDetailEditDetails.nextDescription, editPut?.requestBody?.description);
  compareJson('detailEdit.save.fetch.put.responseShapeKeys', expectedProjectResponseKeys, editPut?.responseBodyShape?.keys);
  compareString('detailEdit.save.fetch.put.responseUuid', projectId, editPut?.responseBody?.uuid);
  compareString('detailEdit.save.fetch.put.responseName', localDetailEditDetails.nextTitle, editPut?.responseBody?.name);
  compareString('detailEdit.save.fetch.put.responseDescription', localDetailEditDetails.nextDescription, editPut?.responseBody?.description);
  compareString('detailEdit.save.fetch.put.responsePrivate', true, editPut?.responseBody?.is_private);
  compareString('detailEdit.save.fetch.put.responseCreator', 'Claude user', editPut?.responseBody?.creator?.full_name);
  compareJson('detailEdit.save.fetch.put.permissions', expectedPermissions, editPut?.responseBody?.permissions);
  compareString('detailEdit.save.fetch.put.promptTemplatePreserved', 'Use browser-smoked project instructions for protocol parity.', editPut?.responseBody?.prompt_template);
  compareString('detailEdit.save.fetch.activeRefresh.status', 200, editActiveRefresh?.status);
  compareJson('detailEdit.save.fetch.activeRefresh.shape', ['data', 'pagination'], editActiveRefresh?.responseBodyShape?.keys);
  compareString('detailEdit.save.fetch.activeRefresh.containsEdited', true, (editActiveRefresh?.responseBody?.data ?? []).some((item) => item?.uuid === projectId && item?.name === localDetailEditDetails.nextTitle));
  compareString('detailEdit.save.fetch.archivedRefresh.status', 200, editArchivedRefresh?.status);
  compareJson('detailEdit.save.fetch.archivedRefresh.shape', ['data', 'pagination'], editArchivedRefresh?.responseBodyShape?.keys);

  compareString('detailInstructions.beforeSection.aria', 'Instructions', localDetailInstructions.beforeSection?.ariaLabel);
  compareString(
    'detailInstructions.beforeSection.placeholderText',
    true,
    normalizedUiText(localDetailInstructions.beforeSection?.text).includes('Add instructions to tailor Claude'),
  );
  compareString('detailInstructions.dialog.role', 'dialog', localDetailInstructions.beforeDialog?.dialog?.role);
  compareString(
    'detailInstructions.dialog.copy',
    true,
    normalizedUiText(localDetailInstructions.beforeDialog?.dialog?.text).includes('This will work alongside your profile instructions'),
  );
  compareString('detailInstructions.textarea.aria', 'Set project instructions', localDetailInstructions.beforeDialog?.textarea?.ariaLabel);
  compareString(
    'detailInstructions.textarea.placeholder',
    'Think step by step and show reasoning for complex problems. Use specific examples.',
    localDetailInstructions.beforeDialog?.textarea?.placeholder,
  );
  compareString('detailInstructions.buttons', 'Cancel,Save instructions', (localDetailInstructions.beforeDialog?.buttons ?? []).map(buttonLabel).join(','));
  compareString('detailInstructions.nextInstructions', 'Use browser-smoked project instructions for protocol parity.', localDetailInstructions.nextInstructions);
  compareString('detailInstructions.savePutObserved', true, localDetailInstructions.savePutObserved);
  compareString('detailInstructions.savePutStatus', 202, localDetailInstructions.savePutStatus);
  compareString('detailInstructions.requestKeys', 'custom_instructions', (localDetailInstructions.requestBodyKeys ?? []).join(','));
  compareJson('detailInstructions.responseKeys', expectedProjectResponseKeys, localDetailInstructions.responseBodyKeys);
  compareString('detailInstructions.responsePromptTemplate', localDetailInstructions.nextInstructions, localDetailInstructions.responsePromptTemplate);
  compareString('detailInstructions.refreshListObserved', true, localDetailInstructions.refreshListObserved);
  compareString('detailInstructions.refreshListStatus', 200, localDetailInstructions.refreshListStatus);
  compareString('detailInstructions.refreshListPromptTemplateUpdated', true, localDetailInstructions.refreshListPromptTemplateUpdated);
  compareString('detailInstructions.dialogClosedAfterSave', true, localDetailInstructions.dialogClosedAfterSave);
  compareString('detailInstructions.visibleInstructionsUpdated', true, localDetailInstructions.visibleInstructionsUpdated);
  compareString('detailInstructions.afterSection.aria', 'Instructions', localDetailInstructions.afterSection?.ariaLabel);
  compareString(
    'detailInstructions.afterSection.text',
    true,
    normalizedUiText(localDetailInstructions.afterSection?.text).includes(localDetailInstructions.nextInstructions),
  );
  compareString('detailInstructions.fetch.put.path', `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, instructionsPut?.path);
  compareString('detailInstructions.fetch.put.status', 202, instructionsPut?.status);
  compareString('detailInstructions.fetch.put.requestInstructions', localDetailInstructions.nextInstructions, instructionsPut?.requestBody?.custom_instructions);
  compareJson('detailInstructions.fetch.put.responseShapeKeys', expectedProjectResponseKeys, instructionsPut?.responseBodyShape?.keys);
  compareString('detailInstructions.fetch.put.responseUuid', projectId, instructionsPut?.responseBody?.uuid);
  compareString('detailInstructions.fetch.put.responsePromptTemplate', localDetailInstructions.nextInstructions, instructionsPut?.responseBody?.prompt_template);
  compareString('detailInstructions.fetch.put.responseNamePreserved', 'Evidence review edited', instructionsPut?.responseBody?.name);
  compareString('detailInstructions.fetch.put.responseDescriptionPreserved', 'Synthetic project used to mirror the projects page layout and controls.', instructionsPut?.responseBody?.description);
  compareJson('detailInstructions.fetch.put.permissions', expectedPermissions, instructionsPut?.responseBody?.permissions);
  compareString('detailInstructions.fetch.activeRefresh.status', 200, instructionsActiveRefresh?.status);
  compareJson('detailInstructions.fetch.activeRefresh.shape', ['data', 'pagination'], instructionsActiveRefresh?.responseBodyShape?.keys);
  compareString(
    'detailInstructions.fetch.activeRefresh.promptTemplateUpdated',
    true,
    (instructionsActiveRefresh?.responseBody?.data ?? []).some((item) => item?.uuid === projectId && item?.prompt_template === localDetailInstructions.nextInstructions),
  );
  compareString('detailInstructions.fetch.archivedRefresh.status', 200, instructionsArchivedRefresh?.status);
  compareJson('detailInstructions.fetch.archivedRefresh.shape', ['data', 'pagination'], instructionsArchivedRefresh?.responseBodyShape?.keys);
}

function buttonLabel(button) {
  return normalizedUiText(button?.ariaLabel || button?.text);
}

function checkProjectKnowledgeEntryPointLifecycle() {
  const screenshotPost = (localScreenshotCapture.fetchEvents ?? []).find((event) => event.method === 'POST' && event.path?.endsWith(`/projects/${projectId}/knowledge`));
  const docsCreates = (localFileKnowledge.fetchEvents ?? []).filter((event) => event.method === 'POST' && event.path?.endsWith(`/projects/${projectId}/docs`));
  const menuCreateEvent = docsCreates.find((event) => event.requestBody?.file_name === 'project-menu-upload-smoke.txt');
  const sidePanelCreateEvent = docsCreates.find((event) => event.requestBody?.file_name === 'project-side-upload-smoke.txt');
  const deleteEvent = (localFileKnowledge.fetchEvents ?? []).find((event) => event.method === 'DELETE' && event.path === localFileKnowledge.deletePath);

  compareString('projectKnowledge.screenshot.constraints.video', true, localScreenshotCapture.constraints?.video);
  compareString('projectKnowledge.screenshot.constraints.audio', false, localScreenshotCapture.constraints?.audio);
  compareString('projectKnowledge.screenshot.menuClosed', true, localScreenshotCapture.menuClosed);
  compareString('projectKnowledge.screenshot.statusText', true, normalizedUiText(localScreenshotCapture.statusText).includes('added to project files'));
  compareString('projectKnowledge.screenshot.rowTitle', true, normalizedUiText(localScreenshotCapture.knowledgeRowText).includes(localScreenshotCapture.requestTitle));
  compareString('projectKnowledge.screenshot.rowPreview', true, normalizedUiText(localScreenshotCapture.knowledgeRowText).includes('[base64 image/png content stored]'));
  compareString('projectKnowledge.screenshot.postObserved', true, localScreenshotCapture.postObserved);
  compareString('projectKnowledge.screenshot.postStatus', 201, localScreenshotCapture.postStatus);
  compareString('projectKnowledge.screenshot.persistedRequestKeys', 'mimeType,size,sourceType,title', (localScreenshotCapture.requestBodyKeys ?? []).join(','));
  compareString('projectKnowledge.screenshot.requestTitlePrefix', true, String(localScreenshotCapture.requestTitle ?? '').startsWith('Claude screenshot '));
  compareString('projectKnowledge.screenshot.requestSourceType', 'file', localScreenshotCapture.requestSourceType);
  compareString('projectKnowledge.screenshot.requestMimeType', 'image/png', localScreenshotCapture.requestMimeType);
  compareString('projectKnowledge.screenshot.requestSize.positive', true, localScreenshotCapture.requestSize > 0);
  compareString('projectKnowledge.screenshot.requestHasContentBase64', true, localScreenshotCapture.requestHasContentBase64);
  compareString('projectKnowledge.screenshot.requestContentBase64Persisted', false, localScreenshotCapture.requestContentBase64Persisted);
  compareString('projectKnowledge.screenshot.requestContentBase64Length.positive', true, localScreenshotCapture.requestContentBase64Length > 0);
  compareString('projectKnowledge.screenshot.requestContentBase64Sha256', true, String(localScreenshotCapture.requestContentBase64Sha256 ?? '').startsWith('sha256:'));
  compareString('projectKnowledge.screenshot.responseKeys', 'knowledge', (localScreenshotCapture.responseBodyKeys ?? []).join(','));
  compareString(
    'projectKnowledge.screenshot.responseKnowledgeKeys',
    'archived,contentDigest,createdAt,id,mimeType,preview,projectId,size,sourceType,title,updatedAt',
    (localScreenshotCapture.responseKnowledgeKeys ?? []).join(','),
  );
  compareString('projectKnowledge.screenshot.responseIdPresent', true, normalizedUiText(localScreenshotCapture.responseKnowledgeId).length > 0);
  compareString('projectKnowledge.screenshot.responseProjectId', projectId, localScreenshotCapture.responseKnowledgeProjectId);
  compareString('projectKnowledge.screenshot.responseTitleEcho', localScreenshotCapture.requestTitle, localScreenshotCapture.responseKnowledgeTitle);
  compareString('projectKnowledge.screenshot.responseSourceType', 'file', localScreenshotCapture.responseKnowledgeSourceType);
  compareString('projectKnowledge.screenshot.responseMimeType', 'image/png', localScreenshotCapture.responseKnowledgeMimeType);
  compareString('projectKnowledge.screenshot.responseSizeEcho', localScreenshotCapture.requestSize, localScreenshotCapture.responseKnowledgeSize);
  compareString('projectKnowledge.screenshot.responsePreview', '[base64 image/png content stored]', localScreenshotCapture.responseKnowledgePreview);
  compareString('projectKnowledge.screenshot.responseDigestPresent', true, String(localScreenshotCapture.responseKnowledgeContentDigest ?? '').startsWith('sha256:'));
  compareString('projectKnowledge.screenshot.fetch.status', 201, screenshotPost?.status);
  compareString('projectKnowledge.screenshot.fetch.path', `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}/knowledge`, screenshotPost?.path);
  compareString('projectKnowledge.screenshot.fetch.requestTitleEcho', localScreenshotCapture.requestTitle, screenshotPost?.requestBody?.title);
  compareString('projectKnowledge.screenshot.fetch.requestSourceTypeEcho', 'file', screenshotPost?.requestBody?.sourceType);
  compareString('projectKnowledge.screenshot.fetch.requestMimeTypeEcho', 'image/png', screenshotPost?.requestBody?.mimeType);
  compareString('projectKnowledge.screenshot.fetch.requestSizeEcho', localScreenshotCapture.requestSize, screenshotPost?.requestBody?.size);
  compareString('projectKnowledge.screenshot.fetch.responseIdEcho', localScreenshotCapture.responseKnowledgeId, screenshotPost?.responseBody?.knowledge?.id);

  compareString('projectKnowledge.file.menuClosedAfterFileAction', true, localFileKnowledge.menuClosedAfterFileAction);
  compareString('projectKnowledge.file.hiddenInputPresent', true, localFileKnowledge.hiddenInputPresent);
  compareString('projectKnowledge.file.menuUpload.fileName', 'project-menu-upload-smoke.txt', localFileKnowledge.menuUpload?.fileName);
  compareString('projectKnowledge.file.menuUpload.rowText', true, normalizedUiText(localFileKnowledge.menuUpload?.rowText).includes('Project menu upload smoke content'));
  compareString('projectKnowledge.file.sidePanelUpload.fileName', 'project-side-upload-smoke.txt', localFileKnowledge.sidePanelUpload?.fileName);
  compareString(
    'projectKnowledge.file.sidePanelUpload.rowText',
    true,
    normalizedUiText(localFileKnowledge.sidePanelUpload?.rowText).includes('Project side-panel upload smoke content'),
  );
  compareString('projectKnowledge.file.menuUploadRemoved', true, localFileKnowledge.menuUploadRemoved);
  compareString('projectKnowledge.file.remainingSidePanelRowText', true, normalizedUiText(localFileKnowledge.remainingSidePanelRowText).includes('project-side-upload-smoke.txt'));
  compareString(
    'projectKnowledge.file.sidePanel.afterDelete.remainingRowRetained',
    true,
    (localFileKnowledge.remainingKnowledgeRowTexts ?? []).some((rowText) =>
      normalizedUiText(rowText).includes('project-side-upload-smoke.txtProject side-panel upload smoke content'),
    ),
  );
  compareString('projectKnowledge.file.postObserved', 2, localFileKnowledge.postObserved);
  compareString('projectKnowledge.file.docsCreateCount', 2, localFileKnowledge.docsCreateCount);
  compareString('projectKnowledge.file.docsCreateEvents.count', 2, docsCreates.length);
  compareProjectDocsCreate('projectKnowledge.file.menuCreate', localFileKnowledge.menuCreate, 'project-menu-upload-smoke.txt', 'Project menu upload smoke content', 33);
  compareProjectDocsCreateFetchEvent('projectKnowledge.file.menuCreate.fetch', menuCreateEvent, localFileKnowledge.menuCreate, 'project-menu-upload-smoke.txt', 'Project menu upload smoke content', 33);
  compareProjectDocsCreate(
    'projectKnowledge.file.sidePanelCreate',
    localFileKnowledge.sidePanelCreate,
    'project-side-upload-smoke.txt',
    'Project side-panel upload smoke content',
    39,
  );
  compareProjectDocsCreateFetchEvent(
    'projectKnowledge.file.sidePanelCreate.fetch',
    sidePanelCreateEvent,
    localFileKnowledge.sidePanelCreate,
    'project-side-upload-smoke.txt',
    'Project side-panel upload smoke content',
    39,
  );
  compareString('projectKnowledge.file.deleteObserved', true, localFileKnowledge.deleteObserved);
  compareString('projectKnowledge.file.deleteStatus', 200, localFileKnowledge.deleteStatus);
  compareString(
    'projectKnowledge.file.deletePath',
    `/api/organizations/00000000-0000-4000-8000-000000000000/project_knowledge/${localFileKnowledge.menuCreate?.responseUuid}`,
    localFileKnowledge.deletePath,
  );
  compareString('projectKnowledge.file.deleteResponseKeys', 'ok', (localFileKnowledge.deleteResponseKeys ?? []).join(','));
  compareString('projectKnowledge.file.deleteOk', true, localFileKnowledge.deleteOk);
  compareString('projectKnowledge.file.delete.fetch.status', 200, deleteEvent?.status);
  compareString('projectKnowledge.file.delete.fetch.responseOk', true, deleteEvent?.responseBody?.ok);
}

function compareProjectDocsCreate(prefix, create, fileName, content, fileSize) {
  compareString(`${prefix}.status`, 201, create?.status);
  compareString(`${prefix}.requestBodyKeys`, 'content,file_name', (create?.requestBodyKeys ?? []).join(','));
  compareString(`${prefix}.requestFileName`, fileName, create?.requestFileName);
  compareString(`${prefix}.requestContent`, content, create?.requestContent);
  compareString(`${prefix}.responseProjectUuid`, projectId, create?.responseProjectUuid);
  compareString(`${prefix}.responseFileName`, fileName, create?.responseFileName);
  compareString(`${prefix}.responseContent`, content, create?.responseContent);
  compareString(`${prefix}.responseSourceType`, 'text', create?.responseSourceType);
  compareString(`${prefix}.responseFileSize`, fileSize, create?.responseFileSize);
  for (const key of ['content', 'created_at', 'file_name', 'file_size', 'project_uuid', 'source_type', 'updated_at', 'uuid']) {
    compareString(`${prefix}.responseKeys.${key}`, true, (create?.responseKeys ?? []).includes(key));
  }
}

function compareProjectDocsCreateFetchEvent(prefix, event, create, fileName, content, fileSize) {
  compareString(`${prefix}.status`, 201, event?.status);
  compareString(`${prefix}.path`, `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}/docs`, event?.path);
  compareString(`${prefix}.requestBodyKeys`, 'content,file_name', (event?.requestBodyShape?.keys ?? []).join(','));
  compareString(`${prefix}.requestFileName`, fileName, event?.requestBody?.file_name);
  compareString(`${prefix}.requestContent`, content, event?.requestBody?.content);
  compareString(`${prefix}.responseUuidEcho`, create?.responseUuid, event?.responseBody?.uuid);
  compareString(`${prefix}.responseProjectUuid`, projectId, event?.responseBody?.project_uuid);
  compareString(`${prefix}.responseFileName`, fileName, event?.responseBody?.file_name);
  compareString(`${prefix}.responseContent`, content, event?.responseBody?.content);
  compareString(`${prefix}.responseSourceType`, 'text', event?.responseBody?.source_type);
  compareString(`${prefix}.responseFileSize`, fileSize, event?.responseBody?.file_size);
  compareString(`${prefix}.responseShapeKeys`, 'content,created_at,file_name,file_size,project_uuid,source_type,updated_at,uuid', (event?.responseBodyShape?.keys ?? []).join(','));
}

function checkAddContextLayout() {
  const officialMenu = officialAddContext.firstLevel?.menus?.[0];
  const localMenu = localMetrics.addContextMenu?.menu;
  compareRect('addContext.menu.rect', shiftProjectDetailVisualRect(officialMenu?.rect), localMenu?.rect, ['x', 'y', 'width', 'height']);

  const officialItems = officialMenu?.children ?? [];
  const localItems = localMetrics.addContextMenu?.rootItems ?? [];
  compareNumber('addContext.itemCount', officialItems.length, localItems.length, 0);

  for (const [index, officialItem] of officialItems.entries()) {
    const localItem = localItems[index];
    const label = normalizedMenuLabel(officialItem.text);
    compareString(`addContext.items.${index}.text`, label, normalizedMenuLabel(localItem?.text));
    compareString(`addContext.items.${index}.role`, officialItem.role, localItem?.role);
    compareString(`addContext.items.${index}.checked`, officialItem.checked, localItem?.ariaChecked);
    compareString(`addContext.items.${index}.expanded`, officialItem.expanded, localItem?.ariaExpanded);
    compareRect(`addContext.items.${index}.rect`, shiftProjectDetailVisualRect(officialItem.rect), localItem?.rect, ['x', 'y', 'width', 'height']);
    compareStyleNumber(`addContext.items.${index}.fontSize`, 14, localItem?.style?.fontSize, typographyTolerance);
    compareStyleNumber(`addContext.items.${index}.lineHeight`, 20, localItem?.style?.lineHeight, typographyTolerance);
  }

  checkAddPluginsDirectLayout();
}

function checkProjectAddSkillsNavigationLayout() {
  const beforeClick = localAddSkillsNavigation.beforeClick;
  const expectedItems = ['skill-creator', 'Manage skills', 'Add skill'];

  compareString('addContext.skillsNavigation.initialPath', `/project/${projectId}`, beforeClick?.path);
  compareString('addContext.skillsNavigation.trigger.text', 'Skills', normalizedUiText(beforeClick?.trigger?.text));
  compareString('addContext.skillsNavigation.trigger.role', 'menuitem', beforeClick?.trigger?.role);
  compareString('addContext.skillsNavigation.trigger.expanded', 'true', beforeClick?.trigger?.ariaExpanded);
  compareRect('addContext.skillsNavigation.trigger.rect', shiftProjectDetailMenuRect({ x: 285.89, y: 417, width: 237, height: 32 }), beforeClick?.trigger?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareStyleNumber('addContext.skillsNavigation.trigger.fontSize', 14, beforeClick?.trigger?.style?.fontSize, typographyTolerance);
  compareStyleNumber('addContext.skillsNavigation.trigger.lineHeight', 20, beforeClick?.trigger?.style?.lineHeight, typographyTolerance);

  compareString('addContext.skillsNavigation.submenu.role', 'menu', beforeClick?.submenu?.role);
  compareRect('addContext.skillsNavigation.submenu.rect', shiftProjectDetailMenuRect({ x: 528.89, y: 336, width: 145, height: 113 }), beforeClick?.submenu?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareStyleNumber('addContext.skillsNavigation.submenu.borderRadius', 12, beforeClick?.submenu?.style?.borderRadius, typographyTolerance);
  compareString('addContext.skillsNavigation.submenu.backgroundColor', 'rgb(255, 255, 255)', beforeClick?.submenu?.style?.backgroundColor);
  compareString('addContext.skillsNavigation.submenu.borderColor', 'rgb(53, 51, 47)', beforeClick?.submenu?.style?.borderColor);

  compareNumber('addContext.skillsNavigation.items.length', expectedItems.length, beforeClick?.items?.length, 0);
  for (const [index, expectedText] of expectedItems.entries()) {
    const item = beforeClick?.items?.[index];
    compareString(`addContext.skillsNavigation.items.${index}.text`, expectedText, normalizedUiText(item?.text));
    compareString(`addContext.skillsNavigation.items.${index}.role`, 'menuitem', item?.role);
    compareRect(`addContext.skillsNavigation.items.${index}.rect`, shiftProjectDetailMenuRect({ x: 532.89, y: 340 + index * 32, width: 137, height: 32 }), item?.rect, [
      'x',
      'y',
      'width',
      'height',
    ]);
    compareStyleNumber(`addContext.skillsNavigation.items.${index}.fontSize`, 14, item?.style?.fontSize, typographyTolerance);
    compareStyleNumber(`addContext.skillsNavigation.items.${index}.lineHeight`, 20, item?.style?.lineHeight, typographyTolerance);
  }

  compareString('addContext.skillsNavigation.routeAfterClick', '/customize/skills', localAddSkillsNavigation.routeAfterClick);
  compareString('addContext.skillsNavigation.menuClosedAfterNavigation', true, localAddSkillsNavigation.menuClosedAfterNavigation);
  compareString('addContext.skillsNavigation.submenuClosedAfterNavigation', true, localAddSkillsNavigation.submenuClosedAfterNavigation);
  compareString('addContext.skillsNavigation.skillsSurface.aria', 'Skills', localAddSkillsNavigation.skillsSurface?.ariaLabel);
  compareRect('addContext.skillsNavigation.skillsSurface.rect', { x: 303.78, y: 0, width: 360, height: 876 }, localAddSkillsNavigation.skillsSurface?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('addContext.skillsNavigation.skillsSurface.backgroundColor', 'rgb(248, 248, 246)', localAddSkillsNavigation.skillsSurface?.style?.backgroundColor);
  compareString('addContext.skillsNavigation.heading.text', 'Skills', normalizedUiText(localAddSkillsNavigation.skillsHeading?.text));
  compareStyleNumber('addContext.skillsNavigation.heading.fontSize', 16, localAddSkillsNavigation.skillsHeading?.style?.fontSize, typographyTolerance);
  compareStyleNumber('addContext.skillsNavigation.heading.fontWeight', 720, localAddSkillsNavigation.skillsHeading?.style?.fontWeight, 1);
  compareString('addContext.skillsNavigation.activeLink.text', 'Skills', normalizedUiText(localAddSkillsNavigation.activeCustomizeLink?.text));
  compareString('addContext.skillsNavigation.activeLink.current', 'page', localAddSkillsNavigation.activeCustomizeLink?.ariaCurrent);
  compareString('addContext.skillsNavigation.activeLink.backgroundColor', 'rgb(239, 238, 235)', localAddSkillsNavigation.activeCustomizeLink?.style?.backgroundColor);
  compareAtLeast('addContext.skillsNavigation.visibleCards.count', localAddSkillsNavigation.visibleSkillCards?.length, 3);
  compareString(
    'addContext.skillsNavigation.visibleCards.skillCreator',
    true,
    (localAddSkillsNavigation.visibleSkillCards ?? []).some((card) => normalizedUiText(card?.text).includes('skill-creatorEnabled')),
  );
}

function checkCustomizeSkillsLifecycleLayout() {
  const events = localCustomizeSkills.fetchEvents ?? [];
  const createEvent = events.find((event) => event.method === 'POST' && event.path?.endsWith('/skills'));
  const createdSkillId = createEvent?.responseBody?.skill?.id;
  const disableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled');
  const enableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'enabled');
  const expectedCategories = ['All', 'Development', 'Writing'];
  const expectedPlaceholders = [
    'Research notes',
    'Describe when Claude should use this skill',
    'Give Claude concrete rules to follow',
    'Summarize a paper, Draft a PRD',
  ];

  compareString('customizeSkills.location', '/customize/skills', localCustomizeSkills.location);
  compareString('customizeSkills.heading', 'Skills', localCustomizeSkills.heading);
  compareString('customizeSkills.activeCustomizeLink', 'page', localCustomizeSkills.activeCustomizeLink);
  compareNumber('customizeSkills.categories.length', expectedCategories.length, localCustomizeSkills.initialCategories?.length, 0);
  for (const [index, expectedText] of expectedCategories.entries()) {
    const category = localCustomizeSkills.initialCategories?.[index];
    compareString(`customizeSkills.categories.${index}.present`, true, category?.present);
    compareString(`customizeSkills.categories.${index}.text`, expectedText, normalizedUiText(category?.text));
    compareString(`customizeSkills.categories.${index}.pressed`, index === 0 ? 'true' : 'false', category?.ariaPressed);
    compareString(`customizeSkills.categories.${index}.enabled`, false, category?.disabled);
  }

  compareString('customizeSkills.search.query', 'Code review', localCustomizeSkills.searchState?.query);
  compareString('customizeSkills.search.singleVisibleRow', 1, localCustomizeSkills.searchState?.visibleRows?.length);
  compareString('customizeSkills.search.rowText', 'Code reviewEnabled', normalizedUiText(localCustomizeSkills.searchState?.rowText));
  compareString('customizeSkills.createDialog.title', 'Create skill', normalizedUiText(localCustomizeSkills.dialogBeforeSubmit?.title));
  compareString('customizeSkills.createDialog.submit.text', 'Create skill', normalizedUiText(localCustomizeSkills.dialogBeforeSubmit?.submit?.text));
  compareString('customizeSkills.createDialog.submit.enabled', false, localCustomizeSkills.dialogBeforeSubmit?.submit?.disabled);
  compareNumber('customizeSkills.createDialog.placeholders.length', expectedPlaceholders.length, localCustomizeSkills.dialogBeforeSubmit?.placeholders?.length, 0);
  for (const [index, expectedPlaceholder] of expectedPlaceholders.entries()) {
    compareString(`customizeSkills.createDialog.placeholders.${index}`, expectedPlaceholder, localCustomizeSkills.dialogBeforeSubmit?.placeholders?.[index]);
  }

  compareString('customizeSkills.created.rowVisible', true, localCustomizeSkills.rowVisible);
  compareString('customizeSkills.created.rowText', 'Smoke research synthesisEnabled', normalizedUiText(localCustomizeSkills.rowText));
  compareString('customizeSkills.created.detail.includesInstructions', true, normalizedUiText(localCustomizeSkills.detailText).includes('Instructions'));
  compareString('customizeSkills.created.detail.includesPrompt', true, normalizedUiText(localCustomizeSkills.detailText).includes('Preserve source boundaries'));
  compareString('customizeSkills.created.detail.includesExamples', true, normalizedUiText(localCustomizeSkills.detailText).includes('Synthesize interviewsDraft findings'));
  compareString('customizeSkills.afterDisable.button.text', 'Enable', normalizedUiText(localCustomizeSkills.afterDisableButton?.text));
  compareString('customizeSkills.afterDisable.button.enabled', false, localCustomizeSkills.afterDisableButton?.disabled);
  compareString('customizeSkills.afterEnable.button.text', 'Disable', normalizedUiText(localCustomizeSkills.afterEnableButton?.text));
  compareString('customizeSkills.afterEnable.button.enabled', false, localCustomizeSkills.afterEnableButton?.disabled);
  compareString('customizeSkills.lifecycle.createObserved', true, localCustomizeSkills.createObserved);
  compareString('customizeSkills.lifecycle.disableObserved', true, localCustomizeSkills.disableObserved);
  compareString('customizeSkills.lifecycle.enableObserved', true, localCustomizeSkills.enableObserved);
  compareJson('customizeSkills.lifecycle.createRequestKeys', ['category', 'description', 'name', 'prompt', 'triggerExamples'], localCustomizeSkills.createRequestKeys);
  compareJson('customizeSkills.lifecycle.disableRequestKeys', ['status'], localCustomizeSkills.disableRequestKeys);
  compareJson('customizeSkills.lifecycle.enableRequestKeys', ['status'], localCustomizeSkills.enableRequestKeys);
  compareJson('customizeSkills.lifecycle.createResponseKeys', ['category', 'description', 'featured', 'id', 'name', 'prompt', 'status', 'triggerExamples', 'updatedAt'], localCustomizeSkills.createResponseKeys);
  compareString('customizeSkills.create.fetch.status', 201, createEvent?.status);
  compareString('customizeSkills.create.fetch.path', '/api/organizations/00000000-0000-4000-8000-000000000000/skills', createEvent?.path);
  compareJson('customizeSkills.create.fetch.requestKeys', ['category', 'description', 'name', 'prompt', 'triggerExamples'], createEvent?.requestBodyShape?.keys);
  compareCustomizeSkillRequest('customizeSkills.create.fetch.requestBody', createEvent?.requestBody);
  compareJson('customizeSkills.create.fetch.responseKeys', ['skill'], createEvent?.responseBodyShape?.keys);
  compareCustomizeSkillResponse('customizeSkills.create.fetch.skill', createEvent?.responseBody?.skill, {
    id: createdSkillId,
    status: 'enabled',
  });
  compareString('customizeSkills.disable.fetch.status', 200, disableEvent?.status);
  compareString('customizeSkills.disable.fetch.path', `/api/organizations/00000000-0000-4000-8000-000000000000/skills/${createdSkillId}`, disableEvent?.path);
  compareJson('customizeSkills.disable.fetch.requestBody', { status: 'disabled' }, disableEvent?.requestBody);
  compareJson('customizeSkills.disable.fetch.responseKeys', ['skill'], disableEvent?.responseBodyShape?.keys);
  compareCustomizeSkillResponse('customizeSkills.disable.fetch.skill', disableEvent?.responseBody?.skill, {
    id: createdSkillId,
    status: 'disabled',
  });
  compareString('customizeSkills.enable.fetch.status', 200, enableEvent?.status);
  compareString('customizeSkills.enable.fetch.path', `/api/organizations/00000000-0000-4000-8000-000000000000/skills/${createdSkillId}`, enableEvent?.path);
  compareJson('customizeSkills.enable.fetch.requestBody', { status: 'enabled' }, enableEvent?.requestBody);
  compareJson('customizeSkills.enable.fetch.responseKeys', ['skill'], enableEvent?.responseBodyShape?.keys);
  compareCustomizeSkillResponse('customizeSkills.enable.fetch.skill', enableEvent?.responseBody?.skill, {
    id: createdSkillId,
    status: 'enabled',
  });
}

function compareCustomizeSkillRequest(prefix, body) {
  compareString(`${prefix}.name`, 'Smoke research synthesis', body?.name);
  compareString(`${prefix}.category`, 'Research', body?.category);
  compareString(`${prefix}.description`, 'Condense project interviews into sourced findings and open questions.', body?.description);
  compareString(`${prefix}.prompt`, 'Preserve source boundaries, call out uncertainty, and separate findings from recommendations.', body?.prompt);
  compareJson(`${prefix}.triggerExamples`, ['Synthesize interviews', 'Draft findings'], body?.triggerExamples);
}

function compareCustomizeSkillResponse(prefix, skill, expected) {
  compareString(`${prefix}.id`, expected.id, skill?.id);
  compareString(`${prefix}.name`, 'Smoke research synthesis', skill?.name);
  compareString(`${prefix}.description`, 'Condense project interviews into sourced findings and open questions.', skill?.description);
  compareString(`${prefix}.category`, 'Research', skill?.category);
  compareString(`${prefix}.status`, expected.status, skill?.status);
  compareString(`${prefix}.prompt`, 'Preserve source boundaries, call out uncertainty, and separate findings from recommendations.', skill?.prompt);
  compareJson(`${prefix}.triggerExamples`, ['Synthesize interviews', 'Draft findings'], skill?.triggerExamples);
  compareString(`${prefix}.featured`, false, skill?.featured);
  compareString(`${prefix}.updatedAtPresent`, true, normalizedUiText(skill?.updatedAt).length > 0);
}

function checkCustomizeOverviewPluginsLifecycleLayout() {
  const initial = localCustomizeOverview.initial;
  const expectedPanelLinks = [
    { text: 'Skills', href: '/customize/skills' },
    { text: 'Connectors', href: '/customize/connectors' },
  ];
  const expectedActionRows = [
    'Connect your appsLet Claude read and write to the tools you already use.',
    'Create new skillsTeach Claude your processes, team norms, and expertise.',
    'Browse pluginsAdd pre-built knowledge for your field.',
  ];

  compareString('customizeOverview.location', '/customize', localCustomizeOverview.location);
  compareString('customizeOverview.initial.location', '/customize', initial?.location);
  compareString('customizeOverview.shell.present', true, initial?.shell?.present);
  compareString('customizeOverview.shell.aria', 'Customize', initial?.shell?.ariaLabel);
  compareString('customizeOverview.shell.disabled', false, initial?.shell?.disabled);
  compareString('customizeOverview.panelHeading', 'Customize', initial?.panelHeading);
  compareString('customizeOverview.shell.includesPersonalPlugins', true, normalizedUiText(initial?.shell?.text).includes('Personal pluginsGive Claude role-level expertise with pluginsBrowse plugins'));
  compareNumber('customizeOverview.panelLinks.length', expectedPanelLinks.length, initial?.panelLinks?.length, 0);
  for (const [index, expected] of expectedPanelLinks.entries()) {
    const link = initial?.panelLinks?.[index];
    compareString(`customizeOverview.panelLinks.${index}.text`, expected.text, normalizedUiText(link?.text));
    compareString(`customizeOverview.panelLinks.${index}.href`, expected.href, link?.href);
    compareString(`customizeOverview.panelLinks.${index}.current`, null, link?.ariaCurrent);
  }

  compareString('customizeOverview.personalPlugins.text', 'Personal pluginsGive Claude role-level expertise with pluginsBrowse plugins', normalizedUiText(initial?.personalPlugins?.text));
  compareCustomizeControl('customizeOverview.personalPlugins.addButton', initial?.personalPlugins?.addButton, { text: '', ariaLabel: 'Add plugin' });
  compareCustomizeControl('customizeOverview.personalPlugins.browseButton', initial?.personalPlugins?.browseButton, { text: 'Browse plugins', ariaLabel: null });
  compareNumber('customizeOverview.actionRows.length', expectedActionRows.length, initial?.actionRows?.length, 0);
  for (const [index, expectedText] of expectedActionRows.entries()) {
    compareCustomizeControl(`customizeOverview.actionRows.${index}`, initial?.actionRows?.[index], { text: expectedText, ariaLabel: null });
  }

  compareString('customizeOverview.connectAppsNavigation.location', '/customize/connectors', localCustomizeOverview.connectAppsNavigation?.location);
  compareString('customizeOverview.connectAppsNavigation.heading', 'Connectors', localCustomizeOverview.connectAppsNavigation?.heading);
  compareCustomizeControl('customizeOverview.connectAppsNavigation.activeLink', localCustomizeOverview.connectAppsNavigation?.activeCustomizeLink, {
    text: 'Connectors',
    ariaLabel: null,
    ariaCurrent: 'page',
  });
  compareString('customizeOverview.createSkillsNavigation.location', '/customize/skills', localCustomizeOverview.createSkillsNavigation?.location);
  compareString('customizeOverview.createSkillsNavigation.heading', 'Skills', localCustomizeOverview.createSkillsNavigation?.heading);
  compareCustomizeControl('customizeOverview.createSkillsNavigation.activeLink', localCustomizeOverview.createSkillsNavigation?.activeCustomizeLink, {
    text: 'Skills',
    ariaLabel: null,
    ariaCurrent: 'page',
  });

  compareCustomizePluginDirectoryOpen('customizeOverview.mainBrowsePlugins', localCustomizeOverview.mainBrowsePlugins, {
    openerText: 'Browse pluginsAdd pre-built knowledge for your field.',
    openerAriaLabel: null,
  });
  compareCustomizePluginDirectoryOpen('customizeOverview.sideBrowsePlugins', localCustomizeOverview.sideBrowsePlugins, {
    openerText: 'Browse plugins',
    openerAriaLabel: null,
  });
  compareCustomizePluginDirectoryOpen('customizeOverview.addPlugin', localCustomizeOverview.addPlugin, {
    openerText: '',
    openerAriaLabel: 'Add plugin',
  });
}

function checkCustomizeSidePanelPluginsLifecycleLayout() {
  compareCustomizeSidePanelPluginSurface('customizeSidePanelPlugins.connectors', localCustomizeSidePanelPlugins.connectors, {
    location: '/customize/connectors',
    heading: 'Connectors',
    activeLinkText: 'Connectors',
  });
  compareCustomizeSidePanelPluginSurface('customizeSidePanelPlugins.skills', localCustomizeSidePanelPlugins.skills, {
    location: '/customize/skills',
    heading: 'Skills',
    activeLinkText: 'Skills',
  });
}

function checkCustomizeConnectorsDirectoryConnectorLifecycle() {
  const flow = localCustomizeConnectorsDirectory;
  const events = flow.fetchEvents ?? [];
  const createEvent = events.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/v2/connectors'));
  const connectEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'connected');
  const removeEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'available');
  const listEvent = events.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/connectors'));
  const bootstrapEvent = events.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/bootstrap'));
  const createdConnectorId = createEvent?.responseBody?.connector?.id;

  compareString('customizeConnectors.directory.location', '/customize/connectors', flow.location);
  compareCustomizeControl('customizeConnectors.directory.addButton', flow.addButton, { text: '', ariaLabel: 'Add connector' });
  compareNumber('customizeConnectors.directory.addMenuItems.length', 2, flow.addMenuItems?.length, 0);
  compareCustomizeControl('customizeConnectors.directory.addMenuItems.0', flow.addMenuItems?.[0], { text: 'Browse connectors', ariaLabel: null });
  compareCustomizeControl('customizeConnectors.directory.addMenuItems.1', flow.addMenuItems?.[1], { text: 'Add custom connector', ariaLabel: null });
  compareString('customizeConnectors.directory.dialogTitle', 'Directory', flow.dialogTitle);
  compareString('customizeConnectors.directory.initialGridLabel', 'Connectors', flow.initialGridLabel);
  compareJson('customizeConnectors.directory.sections', ['Skills', 'Connectors', 'Plugins'], flow.sections);
  compareString('customizeConnectors.directory.cardTitle', 'Slack', flow.cardTitle);
  compareString('customizeConnectors.directory.provider', 'Slack', flow.provider);
  compareConnectorDirectoryButton('customizeConnectors.directory.beforeButton', flow.beforeButton, { text: '', ariaLabel: `Install ${flow.cardTitle}`, pressed: 'false' });
  compareConnectorDirectoryButton('customizeConnectors.directory.afterInstallButton', flow.afterInstallButton, { text: '✓', ariaLabel: `Remove ${flow.cardTitle}`, pressed: 'true' });
  compareConnectorDirectoryButton('customizeConnectors.directory.afterRemoveButton', flow.afterRemoveButton, { text: '', ariaLabel: `Install ${flow.cardTitle}`, pressed: 'false' });
  compareString('customizeConnectors.directory.rowVisible', true, flow.rowVisible);
  compareString('customizeConnectors.directory.rowText', 'SlackNot connected', normalizedUiText(flow.rowText));
  compareString('customizeConnectors.directory.detail.includesTitle', true, normalizedUiText(flow.detailText).includes('SlackConnectSearch messages'));
  compareString('customizeConnectors.directory.detail.includesStatus', true, normalizedUiText(flow.detailText).includes('StatusNot connected'));
  compareString('customizeConnectors.directory.detail.includesScopes', true, normalizedUiText(flow.detailText).includes('ScopesProject context, Slack messages'));
  compareCustomizeControl('customizeConnectors.directory.detailAction', flow.detailAction, { text: 'Connect', ariaLabel: null });
  compareString('customizeConnectors.directory.createObserved', true, flow.createObserved);
  compareString('customizeConnectors.directory.connectObserved', true, flow.connectObserved);
  compareString('customizeConnectors.directory.removeObserved', true, flow.removeObserved);
  compareString('customizeConnectors.directory.listObserved', true, flow.listObserved);
  compareString('customizeConnectors.directory.bootstrapObserved', true, flow.bootstrapObserved);
  compareJson('customizeConnectors.directory.createRequestKeys', ['category', 'description', 'name', 'provider', 'scopes'], flow.createRequestKeys);
  compareJson('customizeConnectors.directory.connectRequestKeys', ['status'], flow.connectRequestKeys);
  compareJson('customizeConnectors.directory.removeRequestKeys', ['status'], flow.removeRequestKeys);
  compareJson(
    'customizeConnectors.directory.createResponseKeys',
    ['authMode', 'category', 'description', 'detailBullets', 'featured', 'id', 'name', 'provider', 'scopes', 'status', 'updatedAt'],
    flow.createResponseKeys,
  );
  compareJson('customizeConnectors.directory.listResponseShape.keys', ['connectors'], flow.listResponseShape?.keys);
  compareJson('customizeConnectors.directory.bootstrapResponseShape.keys', ['connectors', 'skills'], flow.bootstrapResponseShape?.keys);
  compareAtLeast('customizeConnectors.directory.fetchEvents.count', flow.fetchEvents?.length, 5);
  compareString('customizeConnectors.directory.create.fetch.status', 201, createEvent?.status);
  compareString('customizeConnectors.directory.create.fetch.path', '/api/organizations/00000000-0000-4000-8000-000000000000/mcp/v2/connectors', createEvent?.path);
  compareJson('customizeConnectors.directory.create.fetch.requestKeys', ['category', 'description', 'name', 'provider', 'scopes'], createEvent?.requestBodyShape?.keys);
  compareString('customizeConnectors.directory.create.fetch.requestName', 'Slack', createEvent?.requestBody?.name);
  compareString('customizeConnectors.directory.create.fetch.requestProvider', 'Slack', createEvent?.requestBody?.provider);
  compareString('customizeConnectors.directory.create.fetch.requestCategory', 'Web', createEvent?.requestBody?.category);
  compareString('customizeConnectors.directory.create.fetch.requestDescription', 'Search messages, summarize channels, and bring team context into Claude.', createEvent?.requestBody?.description);
  compareJson('customizeConnectors.directory.create.fetch.requestScopes', ['Project context', 'Slack messages'], createEvent?.requestBody?.scopes);
  compareJson('customizeConnectors.directory.create.fetch.responseKeys', ['connector'], createEvent?.responseBodyShape?.keys);
  compareConnectorDirectoryResponse('customizeConnectors.directory.create.fetch.connector', createEvent?.responseBody?.connector, {
    id: createdConnectorId,
    status: 'available',
  });
  compareString('customizeConnectors.directory.connect.fetch.status', 200, connectEvent?.status);
  compareString('customizeConnectors.directory.connect.fetch.path', `/api/organizations/00000000-0000-4000-8000-000000000000/mcp/v2/connectors/${createdConnectorId}`, connectEvent?.path);
  compareJson('customizeConnectors.directory.connect.fetch.requestBody', { status: 'connected' }, connectEvent?.requestBody);
  compareJson('customizeConnectors.directory.connect.fetch.responseKeys', ['connector'], connectEvent?.responseBodyShape?.keys);
  compareConnectorDirectoryResponse('customizeConnectors.directory.connect.fetch.connector', connectEvent?.responseBody?.connector, {
    id: createdConnectorId,
    status: 'connected',
  });
  compareString('customizeConnectors.directory.remove.fetch.status', 200, removeEvent?.status);
  compareString('customizeConnectors.directory.remove.fetch.path', `/api/organizations/00000000-0000-4000-8000-000000000000/mcp/v2/connectors/${createdConnectorId}`, removeEvent?.path);
  compareJson('customizeConnectors.directory.remove.fetch.requestBody', { status: 'available' }, removeEvent?.requestBody);
  compareConnectorDirectoryResponse('customizeConnectors.directory.remove.fetch.connector', removeEvent?.responseBody?.connector, {
    id: createdConnectorId,
    status: 'available',
  });
  compareString('customizeConnectors.directory.list.fetch.status', 200, listEvent?.status);
  compareJson('customizeConnectors.directory.list.fetch.responseKeys', ['connectors'], listEvent?.responseBodyShape?.keys);
  compareString('customizeConnectors.directory.list.fetch.hasGitHub', true, listEvent?.responseBody?.connectors?.some((connector) => connector.id === 'github-integration'));
  compareString('customizeConnectors.directory.bootstrap.fetch.status', 200, bootstrapEvent?.status);
  compareJson('customizeConnectors.directory.bootstrap.fetch.responseKeys', ['connectors', 'skills'], bootstrapEvent?.responseBodyShape?.keys);
  compareString(
    'customizeConnectors.directory.bootstrap.fetch.hasGitHub',
    true,
    bootstrapEvent?.responseBody?.connectors?.some((connector) => connector.id === 'github-integration' && connector.status === 'connected'),
  );
}

function compareConnectorDirectoryResponse(prefix, connector, expected) {
  compareString(`${prefix}.id`, expected.id, connector?.id);
  compareString(`${prefix}.name`, 'Slack', connector?.name);
  compareString(`${prefix}.provider`, 'Slack', connector?.provider);
  compareString(`${prefix}.category`, 'Web', connector?.category);
  compareString(`${prefix}.description`, 'Search messages, summarize channels, and bring team context into Claude.', connector?.description);
  compareString(`${prefix}.status`, expected.status, connector?.status);
  compareString(`${prefix}.authMode`, 'oauth', connector?.authMode);
  compareJson(`${prefix}.scopes`, ['Project context', 'Slack messages'], connector?.scopes);
  compareJson(`${prefix}.detailBullets`, [
    'Chat - Attach connector context without sending external account credentials.',
    'Projects - Reference this source as project knowledge when an integration is added.',
    'Settings - Manage connection state from this workspace.',
  ], connector?.detailBullets);
  compareString(`${prefix}.featured`, false, connector?.featured);
  compareString(`${prefix}.updatedAtPresent`, true, normalizedUiText(connector?.updatedAt).length > 0);
}

function checkCustomizeConnectorsCustomConnectorLifecycle() {
  const flow = localCustomizeConnectorsCustomConnector;
  const events = flow.fetchEvents ?? [];
  const standardSubmit = flow.standardSubmit ?? flow;
  const oauthSubmit = flow.oauthSubmit;
  compareString('customizeConnectors.custom.standard.eventSlice.valid', true, hasValidEventSlice(events, standardSubmit));
  compareString('customizeConnectors.custom.oauth.eventSlice.valid', true, hasValidEventSlice(events, oauthSubmit));
  const standardEvents = submitFlowEvents(events, standardSubmit);
  const oauthEvents = submitFlowEvents(events, oauthSubmit);
  const postEvent = standardEvents.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/remote_servers'));
  const createdRemoteServerId = postEvent?.responseBody?.uuid;
  const listEvents = standardEvents.filter((event) => event.method === 'GET' && event.path?.endsWith('/mcp/remote_servers'));
  const listEventsWithCreated = listEvents.filter((event) => event?.responseBody?.some((server) => server.uuid === createdRemoteServerId));
  const bootstrapEvent = standardEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/bootstrap'));
  const connectorsListEvent = standardEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/connectors'));
  const oauthPostEvent = oauthEvents.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/remote_servers'));
  const oauthBootstrapEvent = oauthEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/bootstrap'));
  const oauthBootstrapServerListItem = (oauthBootstrapEvent?.sseSummary?.serverListServers ?? []).find((server) => server?.name === 'Customize OAuth smoke connector');
  const expectedPlaceholders = ['Name', 'Remote MCP server URL', 'OAuth Client ID (optional)', 'OAuth Client Secret (optional)'];
  const expectedPostRequestKeys = ['attestations', 'id_jag_config', 'name', 'url'];
  const expectedOauthRequestKeys = ['attestations', 'custom_oauth_client_id', 'custom_oauth_client_secret', 'id_jag_config', 'name', 'url'];
  const expectedPostResponseKeys = [
    'created_at',
    'custom_oauth_client_id',
    'custom_oauth_client_secret_mask',
    'has_custom_oauth_credentials',
    'id_jag_config',
    'install_inputs',
    'install_summary',
    'mcp_directory_server_uuid',
    'name',
    'sensitive_data_types',
    'updated_at',
    'url',
    'uuid',
    'warnings',
  ];

  compareString('customizeConnectors.custom.location', '/customize/connectors', flow.location);
  compareCustomizeControl('customizeConnectors.custom.addButton', flow.addButton, { text: '', ariaLabel: 'Add connector' });
  compareNumber('customizeConnectors.custom.addMenuItems.length', 2, flow.addMenuItems?.length, 0);
  compareCustomizeControl('customizeConnectors.custom.addMenuItems.0', flow.addMenuItems?.[0], { text: 'Browse connectors', ariaLabel: null });
  compareCustomizeControl('customizeConnectors.custom.addMenuItems.1', flow.addMenuItems?.[1], { text: 'Add custom connector', ariaLabel: null });
  compareString('customizeConnectors.custom.initialDialog.title', 'Add custom connectorBETA', normalizedUiText(flow.initialDialog?.title));
  compareJson('customizeConnectors.custom.initialDialog.placeholders', expectedPlaceholders, flow.initialDialog?.placeholders);
  compareString('customizeConnectors.custom.initialDialog.submitDisabled', true, flow.initialDialog?.submitDisabled);
  compareCustomizeControl('customizeConnectors.custom.initialDialog.advancedButton', flow.initialDialog?.advancedButton, { text: 'Advanced settings', ariaLabel: null });
  compareString('customizeConnectors.custom.validation.text', "URL must start with 'https'", flow.validationState?.text);
  compareString('customizeConnectors.custom.validation.invalidAria', 'true', flow.validationState?.invalidUrlAriaInvalid);
  compareString('customizeConnectors.custom.validation.validErrorGone', false, flow.validationState?.validHttpsErrorPresent);
  compareString('customizeConnectors.custom.advanced.initialVisibleInputs', 2, flow.advancedStates?.initial?.visibleInputCount);
  compareString('customizeConnectors.custom.advanced.collapsedVisibleInputs', 0, flow.advancedStates?.collapsed?.visibleInputCount);
  compareString('customizeConnectors.custom.advanced.reexpandedVisibleInputs', 2, flow.advancedStates?.reexpanded?.visibleInputCount);
  compareString('customizeConnectors.custom.cancel.closed', true, flow.cancelState?.closed);
  compareString('customizeConnectors.custom.cancel.noMutation', 0, flow.cancelState?.mutationDelta);
  compareString('customizeConnectors.custom.escape.closed', true, flow.escapeState?.closed);
  compareString('customizeConnectors.custom.escape.noMutation', 0, flow.escapeState?.mutationDelta);
  compareString('customizeConnectors.custom.validDialog.submitDisabled', false, flow.validDialog?.submitDisabled);
  compareString('customizeConnectors.custom.validDialog.urlInvalid', null, flow.validDialog?.urlInvalid);
  compareString('customizeConnectors.custom.connectorName', 'Customize smoke connector', flow.connectorName);
  compareString('customizeConnectors.custom.connectorUrl', 'https://example.invalid/customize-mcp', flow.connectorUrl);
  compareString('customizeConnectors.custom.rowVisible', true, flow.rowVisible);
  compareString('customizeConnectors.custom.rowText', 'Customize smoke connectorNeeds attention', normalizedUiText(flow.rowText));
  compareString('customizeConnectors.custom.detail.includesUrl', true, normalizedUiText(flow.detailText).includes('https://example.invalid/customize-mcp'));
  compareString('customizeConnectors.custom.detail.includesStatus', true, normalizedUiText(flow.detailText).includes('StatusNeeds attention'));
  compareString('customizeConnectors.custom.detail.includesRemoteServer', true, normalizedUiText(flow.detailText).includes('Remote MCP serverhttps://example.invalid/customize-mcp'));
  compareString('customizeConnectors.custom.detailAction.present', true, flow.detailAction?.present);
  compareString('customizeConnectors.custom.detailAction.text', 'Review', normalizedUiText(flow.detailAction?.text));
  compareString('customizeConnectors.custom.detailAction.ariaLabel', null, flow.detailAction?.ariaLabel ?? null);
  compareString('customizeConnectors.custom.detailAction.disabled', true, flow.detailAction?.disabled);
  compareString('customizeConnectors.custom.postObserved', true, flow.postObserved);
  compareString('customizeConnectors.custom.listObserved', true, flow.listObserved);
  compareString('customizeConnectors.custom.bootstrapObserved', true, flow.bootstrapObserved);
  compareJson('customizeConnectors.custom.postRequestKeys', expectedPostRequestKeys, flow.postRequestKeys);
  compareJson('customizeConnectors.custom.postResponseKeys', expectedPostResponseKeys, flow.postResponseKeys);
  compareJson('customizeConnectors.custom.listResponseShape.itemKeys', expectedPostResponseKeys, flow.listResponseShape?.itemKeys);
  compareJson('customizeConnectors.custom.bootstrapEventNames', ['server_list', 'server_base', 'first_pass_complete', 'completed'], flow.bootstrapEventNames);
  compareAtLeast('customizeConnectors.custom.fetchEvents.count', flow.fetchEvents?.length, 5);
  compareString('customizeConnectors.custom.fetchEvents.post.status', 201, postEvent?.status);
  compareString(
    'customizeConnectors.custom.fetchEvents.post.path',
    '/api/organizations/00000000-0000-4000-8000-000000000000/mcp/remote_servers',
    postEvent?.path,
  );
  compareString('customizeConnectors.custom.fetchEvents.post.contentType', 'application/json; charset=utf-8', postEvent?.contentType);
  compareJson('customizeConnectors.custom.fetchEvents.post.requestKeys', expectedPostRequestKeys, postEvent?.requestBodyShape?.keys);
  compareRemoteServerRequest('customizeConnectors.custom.fetchEvents.post.requestBody', postEvent?.requestBody);
  compareJson('customizeConnectors.custom.fetchEvents.post.responseKeys', expectedPostResponseKeys, postEvent?.responseBodyShape?.keys);
  compareRemoteServerResponse('customizeConnectors.custom.fetchEvents.post.responseBody', postEvent?.responseBody, createdRemoteServerId);
  compareAtLeast('customizeConnectors.custom.fetchEvents.remoteServerList.count', listEvents.length, 2);
  compareAtLeast('customizeConnectors.custom.fetchEvents.remoteServerList.withCreatedCount', listEventsWithCreated.length, 1);
  for (const [index, event] of listEventsWithCreated.entries()) {
    compareString(`customizeConnectors.custom.fetchEvents.remoteServerList.${index}.status`, 200, event?.status);
    compareString(
      `customizeConnectors.custom.fetchEvents.remoteServerList.${index}.path`,
      '/api/organizations/00000000-0000-4000-8000-000000000000/mcp/remote_servers',
      event?.path,
    );
    compareString(`customizeConnectors.custom.fetchEvents.remoteServerList.${index}.contentType`, 'application/json; charset=utf-8', event?.contentType);
    compareString(`customizeConnectors.custom.fetchEvents.remoteServerList.${index}.shapeType`, 'array', event?.responseBodyShape?.type);
    compareJson(`customizeConnectors.custom.fetchEvents.remoteServerList.${index}.itemKeys`, expectedPostResponseKeys, event?.responseBodyShape?.itemKeys);
    compareRemoteServerResponse(
      `customizeConnectors.custom.fetchEvents.remoteServerList.${index}.createdServer`,
      event?.responseBody?.find((server) => server.uuid === createdRemoteServerId),
      createdRemoteServerId,
    );
  }
  compareString('customizeConnectors.custom.fetchEvents.bootstrap.status', 200, bootstrapEvent?.status);
  compareString(
    'customizeConnectors.custom.fetchEvents.bootstrap.path',
    '/api/organizations/00000000-0000-4000-8000-000000000000/mcp/v2/bootstrap',
    bootstrapEvent?.path,
  );
  compareString('customizeConnectors.custom.fetchEvents.bootstrap.contentType', 'text/event-stream; charset=utf-8', bootstrapEvent?.contentType);
  compareJson('customizeConnectors.custom.fetchEvents.bootstrap.eventNames', ['server_list', 'server_base', 'first_pass_complete', 'completed'], bootstrapEvent?.eventNames);
  compareString('customizeConnectors.custom.fetchEvents.connectorsList.status', 200, connectorsListEvent?.status);
  compareString(
    'customizeConnectors.custom.fetchEvents.connectorsList.path',
    '/api/organizations/00000000-0000-4000-8000-000000000000/mcp/v2/connectors',
    connectorsListEvent?.path,
  );
  compareJson('customizeConnectors.custom.fetchEvents.connectorsList.responseKeys', ['connectors'], connectorsListEvent?.responseBodyShape?.keys);
  compareString('customizeConnectors.custom.standard.cleanupStatus', 204, standardSubmit?.cleanupStatus);
  compareString('customizeConnectors.custom.standard.cleanupObserved', true, standardSubmit?.cleanupObserved);
  compareString('customizeConnectors.custom.standard.cleanupListContainsCreatedConnector', false, standardSubmit?.cleanupListContainsCreatedConnector);
  compareString('customizeConnectors.custom.oauth.name', 'Customize OAuth smoke connector', oauthSubmit?.name);
  compareString('customizeConnectors.custom.oauth.url', 'https://example.invalid/customize-oauth-mcp', oauthSubmit?.url);
  compareJson('customizeConnectors.custom.oauth.requestKeys', expectedOauthRequestKeys, oauthSubmit?.postRequestKeys);
  compareString('customizeConnectors.custom.oauth.post.status', 201, oauthPostEvent?.status);
  compareString('customizeConnectors.custom.oauth.post.clientId', ':testClientId', oauthPostEvent?.requestBody?.custom_oauth_client_id);
  compareString('customizeConnectors.custom.oauth.post.secretRedacted', '[redacted-credential]', oauthPostEvent?.requestBody?.custom_oauth_client_secret);
  compareString('customizeConnectors.custom.oauth.response.hasCredentials', true, oauthPostEvent?.responseBody?.has_custom_oauth_credentials);
  compareString('customizeConnectors.custom.oauth.response.secretMaskRedacted', '[redacted-credential]', oauthPostEvent?.responseBody?.custom_oauth_client_secret_mask);
  compareString('customizeConnectors.custom.oauth.list.hidesClientId', null, oauthSubmit?.listItem?.custom_oauth_client_id);
  compareString('customizeConnectors.custom.oauth.list.hidesSecretMask', null, oauthSubmit?.listItem?.custom_oauth_client_secret_mask);
  compareString('customizeConnectors.custom.oauth.list.hasCredentialFlag', true, oauthSubmit?.listItem?.has_custom_oauth_credentials);
  compareJson('customizeConnectors.custom.oauth.bootstrapEvents', ['server_list', 'server_base', 'first_pass_complete', 'completed'], oauthSubmit?.bootstrapEventNames);
  compareJson('customizeConnectors.custom.oauth.fetchBootstrapEvents', ['server_list', 'server_base', 'first_pass_complete', 'completed'], oauthBootstrapEvent?.eventNames);
  compareString('customizeConnectors.custom.oauth.fetchBootstrapServerList.hidesClientId', null, oauthBootstrapServerListItem?.custom_oauth_client_id);
  compareString('customizeConnectors.custom.oauth.fetchBootstrapServerList.noSecretMaskKey', false, oauthBootstrapServerListItem?.hasCustomOauthMaskKey);
  compareString('customizeConnectors.custom.oauth.bootstrapServerList.hidesClientId', null, oauthSubmit?.bootstrapServerListItem?.custom_oauth_client_id);
  compareString('customizeConnectors.custom.oauth.bootstrapServerList.noSecretMaskKey', false, oauthSubmit?.bootstrapServerListItem?.hasCustomOauthMaskKey);
  compareString('customizeConnectors.custom.oauth.bootstrap.hidesClientId', null, oauthSubmit?.bootstrapServerBase?.custom_oauth_client_id);
  compareString('customizeConnectors.custom.oauth.bootstrap.noSecretMaskKey', false, oauthSubmit?.bootstrapServerBase?.hasCustomOauthMaskKey);
  compareString('customizeConnectors.custom.oauth.cleanupStatus', 204, oauthSubmit?.cleanupStatus);
  compareString('customizeConnectors.custom.oauth.cleanupObserved', true, oauthSubmit?.cleanupObserved);
  compareString('customizeConnectors.custom.oauth.cleanupListContainsCreatedConnector', false, oauthSubmit?.cleanupListContainsCreatedConnector);
  compareString('customizeConnectors.custom.oauth.noRawSecretInEvents', false, JSON.stringify(oauthEvents).includes(':testClientSecret'));
}

function compareRemoteServerRequest(prefix, body) {
  compareString(`${prefix}.name`, 'Customize smoke connector', body?.name);
  compareString(`${prefix}.url`, 'https://example.invalid/customize-mcp', body?.url);
  compareString(`${prefix}.idJagConfig`, null, body?.id_jag_config);
  compareJson(`${prefix}.attestations`, [], body?.attestations);
}

function compareRemoteServerResponse(prefix, server, expectedId) {
  compareString(`${prefix}.uuid`, expectedId, server?.uuid);
  compareString(`${prefix}.name`, 'Customize smoke connector', server?.name);
  compareString(`${prefix}.url`, 'https://example.invalid/customize-mcp', server?.url);
  compareString(`${prefix}.mcpDirectoryServerUuid`, null, server?.mcp_directory_server_uuid);
  compareString(`${prefix}.customOauthClientId`, null, server?.custom_oauth_client_id);
  compareString(`${prefix}.hasCustomOauthCredentials`, false, server?.has_custom_oauth_credentials);
  compareString(`${prefix}.customOauthClientSecretMask`, null, server?.custom_oauth_client_secret_mask);
  compareString(`${prefix}.sensitiveDataTypes`, null, server?.sensitive_data_types);
  compareString(`${prefix}.idJagConfig`, null, server?.id_jag_config);
  compareString(`${prefix}.installSummary`, null, server?.install_summary);
  compareString(`${prefix}.installInputs`, null, server?.install_inputs);
  compareJson(`${prefix}.warnings`, [], server?.warnings);
  compareString(`${prefix}.createdAtPresent`, true, normalizedUiText(server?.created_at).length > 0);
  compareString(`${prefix}.updatedAtPresent`, true, normalizedUiText(server?.updated_at).length > 0);
}

function compareConnectorDirectoryButton(prefix, button, expected) {
  compareCustomizeControl(prefix, button, { text: expected.text, ariaLabel: expected.ariaLabel });
  compareString(`${prefix}.pressed`, expected.pressed, button?.ariaPressed);
}

function compareCustomizeSidePanelPluginSurface(prefix, surface, expected) {
  compareString(`${prefix}.location`, expected.location, surface?.location);
  compareString(`${prefix}.heading`, expected.heading, surface?.heading);
  compareCustomizeControl(`${prefix}.activeLink`, surface?.activeCustomizeLink, {
    text: expected.activeLinkText,
    ariaLabel: null,
    ariaCurrent: 'page',
  });
  compareCustomizeControl(`${prefix}.personalPlugins`, surface?.personalPlugins, {
    text: 'Personal pluginsGive Claude role-level expertise with pluginsBrowse plugins',
    ariaLabel: null,
  });
  compareCustomizePluginDirectoryOpen(`${prefix}.browsePlugins`, surface?.browsePlugins, {
    openerText: 'Browse plugins',
    openerAriaLabel: null,
  });
  compareCustomizePluginDirectoryOpen(`${prefix}.addPlugin`, surface?.addPlugin, {
    openerText: '',
    openerAriaLabel: 'Add plugin',
  });
}

function compareCustomizePluginDirectoryOpen(prefix, flow, expected) {
  compareCustomizeControl(`${prefix}.opener`, flow?.opener, {
    text: expected.openerText,
    ariaLabel: expected.openerAriaLabel,
  });
  compareString(`${prefix}.opened.present`, true, flow?.opened?.present);
  compareString(`${prefix}.opened.title`, 'Directory', flow?.opened?.title);
  compareString(`${prefix}.opened.selectedSection`, 'Plugins', flow?.opened?.selectedSection);
  compareString(`${prefix}.opened.selectedCategoryTab`, 'Anthropic & Partners', flow?.opened?.selectedCategoryTab);
  compareJson(`${prefix}.opened.sections`, ['Skills', 'Connectors', 'Plugins'], flow?.opened?.sections);
  compareNumber(`${prefix}.opened.cards.length`, 4, flow?.opened?.cards?.length, 0);
  [
    { title: 'Lusha', provider: 'Lusha' },
    { title: 'Carta investors', provider: 'Carta' },
    { title: 'Datadog', provider: 'Datadog' },
    { title: 'Qodo skills', provider: 'Qodo.ai' },
  ].forEach((card, index) => {
    compareCustomizePluginCard(`${prefix}.opened.cards.${index}`, flow?.opened?.cards?.[index], {
      ...card,
      buttonText: '',
      buttonAria: `Install ${card.title}`,
    });
  });
  compareString(`${prefix}.closed`, true, flow?.closed);
}

function compareCustomizePluginCard(prefix, card, expected) {
  compareString(`${prefix}.title`, expected.title, card?.title);
  compareString(`${prefix}.provider`, expected.provider, card?.provider);
  compareCustomizeControl(`${prefix}.button`, card?.button, {
    text: expected.buttonText,
    ariaLabel: expected.buttonAria,
  });
}

function compareCustomizeControl(prefix, control, expected) {
  compareString(`${prefix}.present`, true, control?.present);
  compareString(`${prefix}.text`, expected.text, normalizedUiText(control?.text));
  compareString(`${prefix}.ariaLabel`, expected.ariaLabel, control?.ariaLabel ?? null);
  compareString(`${prefix}.disabled`, false, control?.disabled);
  if ('ariaCurrent' in expected) compareString(`${prefix}.ariaCurrent`, expected.ariaCurrent, control?.ariaCurrent);
}

function checkAddPluginsDirectLayout() {
  const officialAction = officialAddContext.actions?.plugins;
  const officialMenuItem = (officialAddContext.firstLevel?.menus?.[0]?.children ?? []).find((item) => {
    return normalizedMenuLabel(item.text) === 'Add plugins...';
  });
  const officialDialogControls = officialAction?.snapshot?.dialogs?.[0]?.controls ?? [];
  const local = localAddPluginsDirectMetrics;

  compareString('addContext.addPluginsDirect.present', true, Boolean(local));
  if (!local) return;

  compareRect('addContext.addPluginsDirect.entrypoint.rect', shiftProjectDetailMenuRect(officialAction?.targetRect ?? officialMenuItem?.rect), local.entrypoint?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('addContext.addPluginsDirect.entrypoint.text', normalizedMenuLabel(officialAction?.targetRect?.text), normalizedMenuLabel(local.entrypoint?.text));
  compareString('addContext.addPluginsDirect.entrypoint.role', officialMenuItem?.role, local.entrypoint?.role);
  compareStyleNumber('addContext.addPluginsDirect.entrypoint.fontSize', 14, local.entrypoint?.style?.fontSize, typographyTolerance);
  compareStyleNumber('addContext.addPluginsDirect.entrypoint.lineHeight', 20, local.entrypoint?.style?.lineHeight, typographyTolerance);

  compareString('addContext.addPluginsDirect.title', 'Directory', normalizedUiText(local.title));
  compareString('addContext.addPluginsDirect.gridLabel', 'Plugins', local.gridLabel);
  compareString('addContext.addPluginsDirect.escapeClosed', true, local.escapeClosed);
  compareNumber('addContext.addPluginsDirect.escapeMutationDelta', 0, (local.afterEscapeMutationCount ?? 0) - (local.preEscapeMutationCount ?? 0), 0);

  const officialClose = officialDialogControls.find((control) => control.aria === 'Close');
  compareString('addContext.addPluginsDirect.closeButton.aria', officialClose?.aria, local.closeButton?.ariaLabel);
  compareRect('addContext.addPluginsDirect.closeButton.rect', officialClose?.rect, local.closeButton?.rect, ['x', 'y', 'width', 'height']);

  const officialSections = officialDialogControls.filter((control) => {
    return control.tag === 'button' && ['Skills', 'Connectors', 'Plugins'].includes(normalizedUiText(control.text));
  });
  compareNumber('addContext.addPluginsDirect.sections.length', officialSections.length, local.sectionSnapshots?.length, 0);
  for (const [index, officialSection] of officialSections.entries()) {
    const localSection = local.sectionSnapshots?.[index];
    compareString(`addContext.addPluginsDirect.sections.${index}.text`, officialSection.text, normalizedUiText(localSection?.text));
    compareRect(`addContext.addPluginsDirect.sections.${index}.rect`, officialSection.rect, localSection?.rect, ['x', 'y', 'width', 'height']);
  }

  const officialSearch = officialDialogControls.find((control) => control.aria === 'Search directory');
  compareString('addContext.addPluginsDirect.searchInput.aria', officialSearch?.aria, local.searchInput?.ariaLabel);
  compareRect('addContext.addPluginsDirect.searchInput.rect', officialSearch?.rect, local.searchInput?.rect, ['x', 'y', 'width', 'height']);

  const officialTab = officialDialogControls.find((control) => control.role === 'tab');
  compareString('addContext.addPluginsDirect.selectedTab.text', normalizedUiText(officialTab?.text), normalizedUiText(local.selectedTabSnapshot?.text));
  compareString('addContext.addPluginsDirect.selectedTab.role', null, local.selectedTabSnapshot?.role);
  compareRect('addContext.addPluginsDirect.selectedTab.rect', officialTab?.rect, local.selectedTabSnapshot?.rect, ['x', 'y', 'width', 'height']);

  compareDirectoryToolbarButton('filterButton', 'Filter by', local.filterButton, officialDialogControls);
  compareDirectoryToolbarButton('sortButton', 'Sort by', local.sortButton, officialDialogControls);

  const officialCards = officialDialogControls.filter((control) => control.role === 'button' && control.tag === 'div').slice(0, 3);
  const officialInstallButtons = officialDialogControls.filter((control) => control.aria === 'Install').slice(0, 3);
  compareNumber('addContext.addPluginsDirect.cards.length', officialCards.length, local.cardSnapshots?.length, 0);
  for (const [index, officialCard] of officialCards.entries()) {
    const localCard = local.cardSnapshots?.[index];
    compareString(
      `addContext.addPluginsDirect.cards.${index}.titlePrefix`,
      true,
      normalizedUiText(officialCard.text).startsWith(normalizedUiText(localCard?.title)),
    );
    compareRect(`addContext.addPluginsDirect.cards.${index}.rect`, officialCard.rect, localCard?.card?.rect, ['x', 'y', 'width', 'height']);
    compareString(`addContext.addPluginsDirect.cards.${index}.role`, null, localCard?.card?.role);
    const officialAction = localCard?.installButton?.ariaLabel?.startsWith('Remove ') ? 'Remove' : officialInstallButtons[index]?.aria;
    const expectedActionAria = `${officialAction} ${localCard?.title}`;
    compareString(`addContext.addPluginsDirect.cards.${index}.installAria`, expectedActionAria, localCard?.installButton?.ariaLabel);
    compareRect(`addContext.addPluginsDirect.cards.${index}.installRect`, officialInstallButtons[index]?.rect, localCard?.installButton?.rect, [
      'x',
      'y',
      'width',
      'height',
    ]);
  }
}

function compareDirectoryToolbarButton(key, textPrefix, localButton, officialControls) {
  const officialButton = officialControls.find((control) => normalizedUiText(control.text).startsWith(textPrefix));
  compareString(`addContext.addPluginsDirect.${key}.text`, normalizedUiText(officialButton?.text).replace(/\W+$/, ''), normalizedUiText(localButton?.text).replace(/\W+$/, ''));
  compareString(`addContext.addPluginsDirect.${key}.expanded`, officialButton?.expanded, localButton?.ariaExpanded);
  compareRect(`addContext.addPluginsDirect.${key}.rect`, officialButton?.rect, localButton?.rect, ['x', 'y', 'width', 'height']);
}

function checkInteractionStates() {
  const hoverGitHub = localMetrics.hover?.addFromGitHub;
  const hoverConnector = localMetrics.hover?.addConnector;
  const focusWebSearch = localMetrics.focus?.webSearch;
  const toggleMetrics = localMetrics.toolToggles;
  const modelButtonState = localMetrics.modelButtonState;
  const modelAndVoice = localMetrics.modelAndVoice;
  const appStartEvent = (localListRowActions.fetchEvents ?? []).find(
    (event) => event.method === 'GET' && event.path?.includes('/app_start') && event.responseBody?.model_selector_state,
  );

  compareString('addContext.hover.addFromGitHub.matchesHover', true, hoverGitHub?.matchesHover);
  compareString('addContext.hover.addFromGitHub.backgroundColor', 'rgb(239, 238, 235)', hoverGitHub?.style?.backgroundColor);
  compareString('addContext.github.escapeClosed', true, localGithubMetrics?.escapeClosed);
  compareNumber('addContext.github.preEscapeSyncMutationCount', 0, localGithubMetrics?.preEscapeSyncMutationCount, 0);
  compareNumber('addContext.github.afterEscapeSyncMutationCount', 0, localGithubMetrics?.afterEscapeSyncMutationCount, 0);
  compareString('addContext.hover.addConnector.matchesHover', true, hoverConnector?.matchesHover);
  compareString('addContext.hover.addConnector.expanded', 'true', hoverConnector?.ariaExpanded);
  compareString('addContext.hover.addConnector.backgroundColor', 'rgb(239, 238, 235)', hoverConnector?.style?.backgroundColor);
  compareString('addContext.focus.webSearch.matchesFocus', true, focusWebSearch?.matchesFocus);
  compareString('addContext.focus.webSearch.checked', 'true', focusWebSearch?.ariaChecked);
  compareString('addContext.toggle.researchClick.method', 'hit-point-mouse-events', toggleMetrics?.researchClick?.method);
  compareString('addContext.toggle.researchClick.normalizedText', 'Research', toggleMetrics?.researchClick?.normalizedText);
  compareString('addContext.toggle.researchClick.role', 'menuitemcheckbox', toggleMetrics?.researchClick?.role);
  compareString('addContext.toggle.researchClick.beforeChecked', 'false', toggleMetrics?.researchClick?.ariaChecked);
  compareString('addContext.toggle.research.afterClickChecked', 'true', toggleMetrics?.afterResearchClick?.research?.ariaChecked);
  compareString('addContext.toggle.webSearchClick.method', 'hit-point-mouse-events', toggleMetrics?.webSearchClick?.method);
  compareString('addContext.toggle.webSearchClick.normalizedText', 'Web search', toggleMetrics?.webSearchClick?.normalizedText);
  compareString('addContext.toggle.webSearchClick.role', 'menuitemcheckbox', toggleMetrics?.webSearchClick?.role);
  compareString('addContext.toggle.webSearchClick.beforeChecked', 'true', toggleMetrics?.webSearchClick?.ariaChecked);
  compareString('addContext.toggle.webSearch.afterClickChecked', 'false', toggleMetrics?.afterWebSearchClick?.webSearch?.ariaChecked);

  compareString('modelAndVoice.modelButtonState.noModelMenuOpened', true, modelButtonState?.noModelMenuOpened);
  compareString('modelAndVoice.modelButtonState.before.tag', 'button', modelButtonState?.before?.tag);
  compareString('modelAndVoice.modelButtonState.before.text', 'Opus 4.8 Max', modelButtonState?.before?.text);
  compareString('modelAndVoice.modelButtonState.before.ariaLabel', 'Model: Opus 4.8 Max', modelButtonState?.before?.ariaLabel);
  compareString('modelAndVoice.modelButtonState.before.expanded', 'false', modelButtonState?.before?.ariaExpanded);
  compareNumber('modelAndVoice.modelButtonState.before.width', 128, modelButtonState?.before?.rect?.width, rectTolerance);
  compareNumber('modelAndVoice.modelButtonState.before.height', 32, modelButtonState?.before?.rect?.height, rectTolerance);
  compareString('modelAndVoice.modelButtonState.before.background', 'rgba(0, 0, 0, 0)', modelButtonState?.before?.style?.backgroundColor);
  compareString('modelAndVoice.modelButtonState.before.borderRadius', '8px', modelButtonState?.before?.style?.borderRadius);
  compareString('modelAndVoice.modelButtonState.before.color', 'rgb(18, 18, 18)', modelButtonState?.before?.style?.color);
  compareString('modelAndVoice.modelButtonState.before.display', 'inline-flex', modelButtonState?.before?.style?.display);
  compareString('modelAndVoice.modelButtonState.before.fontSize', '12px', modelButtonState?.before?.style?.fontSize);
  compareString('modelAndVoice.modelButtonState.before.fontWeight', '430', modelButtonState?.before?.style?.fontWeight);
  compareString('modelAndVoice.modelButtonState.before.lineHeight', '16px', modelButtonState?.before?.style?.lineHeight);
  compareString('modelAndVoice.modelButtonState.before.padding', '0px 8px 0px 10px', modelButtonState?.before?.style?.padding);
  compareString('modelAndVoice.modelButtonState.hover.matchesHover', true, modelButtonState?.hover?.matchesHover);
  compareString('modelAndVoice.modelButtonState.hover.expanded', 'false', modelButtonState?.hover?.ariaExpanded);
  compareString('modelAndVoice.modelButtonState.hover.background', 'rgb(239, 238, 235)', modelButtonState?.hover?.style?.backgroundColor);
  compareString('modelAndVoice.modelButtonState.hover.color', 'rgb(18, 18, 18)', modelButtonState?.hover?.style?.color);
  compareString('modelAndVoice.modelButtonState.focus.active', true, modelButtonState?.focus?.active);
  compareString('modelAndVoice.modelButtonState.focus.matchesFocus', true, modelButtonState?.focus?.matchesFocus);
  compareString('modelAndVoice.modelButtonState.focus.expanded', 'false', modelButtonState?.focus?.ariaExpanded);
  compareString('modelAndVoice.modelButtonState.focus.background', 'rgb(239, 238, 235)', modelButtonState?.focus?.style?.backgroundColor);
  compareString('modelAndVoice.modelButtonState.focus.outlineStyle', 'solid', modelButtonState?.focus?.style?.outlineStyle);
  compareString('modelAndVoice.modelButtonState.focus.outlineWidth', '2px', modelButtonState?.focus?.style?.outlineWidth);
  compareString('modelAndVoice.modelButtonState.afterFocus.menuHidden', false, modelButtonState?.afterFocus?.menuPresent);
  compareString('modelAndVoice.modelButtonState.afterFocus.expanded', 'false', modelButtonState?.afterFocus?.expanded);
  compareString('modelAndVoice.modelButtonState.afterFocus.activeText', 'Opus 4.8 Max', modelButtonState?.afterFocus?.activeText);
  compareString('modelAndVoice.modelButtonState.afterFocus.activeAriaLabel', 'Model: Opus 4.8 Max', modelButtonState?.afterFocus?.activeAriaLabel);
  compareModelSelectorAppStart('modelAndVoice.appStart', appStartEvent, modelAndVoice);

  compareString('modelAndVoice.modelButtonClick.method', 'hit-point-mouse-events', modelAndVoice?.modelButtonClick?.method);
  compareString('modelAndVoice.modelButtonClick.ariaLabelPrefix', true, String(modelAndVoice?.modelButtonClick?.ariaLabel ?? '').startsWith('Model: '));
  compareString('modelAndVoice.modelMenuInitial.menu.role', 'menu', modelAndVoice?.modelMenuInitial?.menu?.role);
  compareRect('modelAndVoice.modelMenuInitial.menu.rect', shiftProjectDetailVisualRect({ x: 607.89, y: -43, width: 270, height: 309 }), modelAndVoice?.modelMenuInitial?.menu?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('modelAndVoice.modelMenuInitial.menu.background', 'rgb(255, 253, 250)', modelAndVoice?.modelMenuInitial?.menu?.style?.backgroundColor);
  compareString('modelAndVoice.modelMenuInitial.menu.borderColor', 'rgba(31, 31, 30, 0.12)', modelAndVoice?.modelMenuInitial?.menu?.style?.borderColor);
  compareString('modelAndVoice.modelMenuInitial.menu.borderRadius', '13px', modelAndVoice?.modelMenuInitial?.menu?.style?.borderRadius);
  compareString('modelAndVoice.modelMenuInitial.menu.padding', '7px', modelAndVoice?.modelMenuInitial?.menu?.style?.padding);
  compareNumber('modelAndVoice.modelMenuInitial.items.length', 6, modelAndVoice?.modelMenuInitial?.items?.length, 0);
  compareString(
    'modelAndVoice.modelMenuInitial.items.order',
    'Fable 5Currently unavailableFor your toughest challenges|Opus 4.8For complex tasks✓|Sonnet 4.6Most efficient for everyday tasks|Haiku 4.5Fastest for quick answers|EffortMax|More models',
    (modelAndVoice?.modelMenuInitial?.items ?? []).map((item) => item.text).join('|'),
  );
  compareString('modelAndVoice.modelMenuInitial.items.0.role', 'menuitemradio', modelAndVoice?.modelMenuInitial?.items?.[0]?.role);
  compareString('modelAndVoice.modelMenuInitial.items.0.checked', 'false', modelAndVoice?.modelMenuInitial?.items?.[0]?.ariaChecked);
  compareString('modelAndVoice.modelMenuInitial.items.0.disabled', 'true', modelAndVoice?.modelMenuInitial?.items?.[0]?.ariaDisabled);
  compareString('modelAndVoice.modelMenuInitial.items.1.role', 'menuitemradio', modelAndVoice?.modelMenuInitial?.items?.[1]?.role);
  compareString('modelAndVoice.modelMenuInitial.items.1.checked', 'true', modelAndVoice?.modelMenuInitial?.items?.[1]?.ariaChecked);
  compareString('modelAndVoice.modelMenuInitial.items.2.role', 'menuitemradio', modelAndVoice?.modelMenuInitial?.items?.[2]?.role);
  compareString('modelAndVoice.modelMenuInitial.items.2.checked', 'false', modelAndVoice?.modelMenuInitial?.items?.[2]?.ariaChecked);
  compareString('modelAndVoice.modelMenuInitial.items.3.role', 'menuitemradio', modelAndVoice?.modelMenuInitial?.items?.[3]?.role);
  compareString('modelAndVoice.modelMenuInitial.items.4.role', 'menuitemcheckbox', modelAndVoice?.modelMenuInitial?.items?.[4]?.role);
  compareString('modelAndVoice.modelMenuInitial.items.0.width', 254, modelAndVoice?.modelMenuInitial?.items?.[0]?.rect?.width);
  compareString('modelAndVoice.modelMenuInitial.items.0.height', 49.5, modelAndVoice?.modelMenuInitial?.items?.[0]?.rect?.height);
  compareString('modelAndVoice.modelMenuInitial.items.0.borderRadius', '8px', modelAndVoice?.modelMenuInitial?.items?.[0]?.style?.borderRadius);
  compareString('modelAndVoice.modelMenuInitial.items.0.padding', '6px 10px 7.5px', modelAndVoice?.modelMenuInitial?.items?.[0]?.style?.padding);
  compareString('modelAndVoice.modelMenuInitial.moreModels.expanded', 'false', modelAndVoice?.modelMenuInitial?.items?.[5]?.ariaExpanded);
  compareString('modelAndVoice.moreModelsClick.method', 'hit-point-mouse-events', modelAndVoice?.moreModelsOpen?.click?.method);
  compareString('modelAndVoice.moreModelsClick.text', 'More models', modelAndVoice?.moreModelsOpen?.click?.normalizedText);
  compareString('modelAndVoice.moreModelsOpen.button.expanded', 'true', modelAndVoice?.moreModelsOpen?.button?.ariaExpanded);
  compareString('modelAndVoice.moreModelsOpen.panel.role', 'menu', modelAndVoice?.moreModelsOpen?.panel?.role);
  compareString('modelAndVoice.moreModelsOpen.panel.ariaLabel', 'More models', modelAndVoice?.moreModelsOpen?.panel?.ariaLabel);
  compareRect('modelAndVoice.moreModelsOpen.panel.rect', shiftProjectDetailVisualRect({ x: 615.89, y: 75, width: 254, height: 183 }), modelAndVoice?.moreModelsOpen?.panel?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareNumber('modelAndVoice.moreModelsOpen.items.length', 4, modelAndVoice?.moreModelsOpen?.items?.length, 0);
  compareString(
    'modelAndVoice.moreModelsOpen.items.order',
    'Fable 5Currently unavailableFor your toughest challenges|Opus 4.8For complex tasks✓|Sonnet 4.6Most efficient for everyday tasks|Haiku 4.5Fastest for quick answers',
    (modelAndVoice?.moreModelsOpen?.items ?? []).map((item) => item.text).join('|'),
  );
  compareString('modelAndVoice.moreModelsOpen.items.0.role', 'menuitemradio', modelAndVoice?.moreModelsOpen?.items?.[0]?.role);
  compareString('modelAndVoice.moreModelsOpen.items.0.checked', 'false', modelAndVoice?.moreModelsOpen?.items?.[0]?.ariaChecked);
  compareString('modelAndVoice.moreModelsOpen.items.0.disabled', 'true', modelAndVoice?.moreModelsOpen?.items?.[0]?.ariaDisabled);
  compareString('modelAndVoice.moreModelsOpen.items.1.checked', 'true', modelAndVoice?.moreModelsOpen?.items?.[1]?.ariaChecked);
  compareString('modelAndVoice.moreModelsOpen.items.2.checked', 'false', modelAndVoice?.moreModelsOpen?.items?.[2]?.ariaChecked);
  compareString('modelAndVoice.sonnetClick.method', 'hit-point-mouse-events', modelAndVoice?.modelAfterSelection?.selectedClick?.method);
  compareString('modelAndVoice.sonnetClick.textIncludesSonnet', true, modelAndVoice?.modelAfterSelection?.selectedClick?.normalizedText?.includes('Sonnet'));
  compareString('modelAndVoice.modelAfterSelection.button.text', 'Sonnet 4.6 Default', modelAndVoice?.modelAfterSelection?.button?.text);
  compareString('modelAndVoice.modelAfterSelection.button.ariaLabel', 'Model: Sonnet 4.6 Default', modelAndVoice?.modelAfterSelection?.button?.ariaLabel);
  compareString('modelAndVoice.modelAfterSelection.selectedMoreModel.checked', 'true', modelAndVoice?.modelAfterSelection?.selectedMoreModel?.ariaChecked);
  compareString('modelAndVoice.modelAfterSelection.selectedMoreModel.text', 'Sonnet 4.6Most efficient for everyday tasks✓', modelAndVoice?.modelAfterSelection?.selectedMoreModel?.text);
  compareString('modelAndVoice.modelAfterSelection.effort.text', 'EffortDefault', modelAndVoice?.modelAfterSelection?.effortItem?.text);
  compareString('modelAndVoice.modelCloseClick.method', 'hit-point-mouse-events', modelAndVoice?.modelCloseClick?.method);
  compareString('modelAndVoice.voiceSettingsClick.method', 'hit-point-mouse-events', modelAndVoice?.voiceBefore?.click?.method);
  compareString('modelAndVoice.voiceSettingsClick.ariaLabel', 'Settings', modelAndVoice?.voiceBefore?.click?.ariaLabel);
  compareString('modelAndVoice.voiceBefore.button.expanded', 'true', modelAndVoice?.voiceBefore?.button?.ariaExpanded);
  compareString('modelAndVoice.voiceBefore.menu.role', 'menu', modelAndVoice?.voiceBefore?.menu?.role);
  compareRect('modelAndVoice.voiceBefore.menu.rect', shiftProjectDetailVisualRect({ x: 742.89, y: 312, width: 320, height: 177 }), modelAndVoice?.voiceBefore?.menu?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareString('modelAndVoice.voiceBefore.menu.background', 'rgb(255, 255, 255)', modelAndVoice?.voiceBefore?.menu?.style?.backgroundColor);
  compareString('modelAndVoice.voiceBefore.menu.borderColor', 'rgb(53, 51, 47)', modelAndVoice?.voiceBefore?.menu?.style?.borderColor);
  compareString('modelAndVoice.voiceBefore.menu.borderRadius', '12px', modelAndVoice?.voiceBefore?.menu?.style?.borderRadius);
  compareNumber('modelAndVoice.voiceBefore.items.length', 4, modelAndVoice?.voiceBefore?.items?.length, 0);
  compareString(
    'modelAndVoice.voiceBefore.items.order',
    'Microphone Array (AMD Audio Device)✓|默认 - Microphone Array (AMD Audio Device)|通讯 - Microphone Array (AMD Audio Device)|Hold to record',
    (modelAndVoice?.voiceBefore?.items ?? []).map((item) => item.text).join('|'),
  );
  compareString('modelAndVoice.voiceBefore.items.0.role', 'menuitemcheckbox', modelAndVoice?.voiceBefore?.items?.[0]?.role);
  compareString('modelAndVoice.voiceBefore.items.0.checked', 'true', modelAndVoice?.voiceBefore?.items?.[0]?.ariaChecked);
  compareString('modelAndVoice.voiceBefore.items.1.checked', 'false', modelAndVoice?.voiceBefore?.items?.[1]?.ariaChecked);
  compareString('modelAndVoice.voiceBefore.items.0.width', 312, modelAndVoice?.voiceBefore?.items?.[0]?.rect?.width);
  compareString('modelAndVoice.voiceBefore.items.0.height', 32, modelAndVoice?.voiceBefore?.items?.[0]?.rect?.height);
  compareString('modelAndVoice.voiceBefore.items.0.fontSize', '14px', modelAndVoice?.voiceBefore?.items?.[0]?.style?.fontSize);
  compareString('modelAndVoice.voiceBefore.items.0.lineHeight', '20px', modelAndVoice?.voiceBefore?.items?.[0]?.style?.lineHeight);
  compareString('modelAndVoice.voiceBefore.items.0.padding', '6px 10px', modelAndVoice?.voiceBefore?.items?.[0]?.style?.padding);
  compareString('modelAndVoice.secondDeviceClick.method', 'hit-point-mouse-events', modelAndVoice?.voiceAfter?.selectedDeviceClick?.method);
  compareString('modelAndVoice.secondDeviceClick.textIncludesMicrophone', true, modelAndVoice?.voiceAfter?.selectedDeviceClick?.normalizedText?.includes('Microphone Array'));
  compareString('modelAndVoice.holdToRecordClick.method', 'hit-point-mouse-events', modelAndVoice?.voiceAfter?.holdToRecordClick?.method);
  compareString('modelAndVoice.holdToRecordClick.text', 'Hold to record', modelAndVoice?.voiceAfter?.holdToRecordClick?.normalizedText);
  compareString('modelAndVoice.voiceAfter.selectedDevice.checked', 'true', modelAndVoice?.voiceAfter?.selectedDevice?.ariaChecked);
  compareString('modelAndVoice.voiceAfter.selectedDevice.text', '默认 - Microphone Array (AMD Audio Device)✓', modelAndVoice?.voiceAfter?.selectedDevice?.text);
  compareString('modelAndVoice.voiceAfter.holdToRecord.checked', 'true', modelAndVoice?.voiceAfter?.holdToRecord?.ariaChecked);
  compareString('modelAndVoice.voiceAfter.holdToRecord.text', 'Hold to record✓', modelAndVoice?.voiceAfter?.holdToRecord?.text);
  compareString('modelAndVoice.voiceAfter.modelMenuClosedBeforeVoice', true, modelAndVoice?.voiceAfter?.modelMenuClosedBeforeVoice);
}

function compareModelSelectorAppStart(prefix, event, modelAndVoice) {
  const expectedState = [
    { id: 'display-fable-5', model: 'display-fable-5', effort: 'default', source: 'unavailable', displayName: 'Fable 5' },
    { id: 'claude-opus-4-8', model: 'claude-opus-4-8', effort: 'max', source: 'default', displayName: 'Opus 4.8' },
    { id: 'sonnet-4.8', model: 'sonnet-4.8', effort: 'default', source: 'available', displayName: 'Sonnet 4.6' },
    { id: 'haiku-4.5', model: 'haiku-4.5', effort: 'default', source: 'available', displayName: 'Haiku 4.5' },
  ];
  const state = event?.responseBody?.model_selector_state ?? [];
  const configModels = event?.responseBody?.model_selector_config?.[0]?.models ?? [];
  const initialMenuText = (modelAndVoice?.modelMenuInitial?.items ?? []).map((item) => normalizedUiText(item?.text)).join('|');
  const moreModelsText = (modelAndVoice?.moreModelsOpen?.items ?? []).map((item) => normalizedUiText(item?.text)).join('|');

  compareString(`${prefix}.status`, 200, event?.status);
  compareString(
    `${prefix}.path`,
    '/edge-api/bootstrap/00000000-0000-4000-8000-000000000000/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false',
    event?.path,
  );
  compareJson(
    `${prefix}.responseShapeKeys`,
    [
      'account',
      'features',
      'growthbook_format',
      'include_system_prompts',
      'memory_mode',
      'model_selector_config',
      'model_selector_state',
      'organization',
      'statsig_hashing_algorithm',
      'user',
    ],
    event?.responseBodyShape?.keys,
  );
  compareString(`${prefix}.state.length`, expectedState.length, state.length);
  compareString(`${prefix}.config.id`, 'default', event?.responseBody?.model_selector_config?.[0]?.id);
  compareString(`${prefix}.config.models.length`, expectedState.length, configModels.length);

  for (const [index, expected] of expectedState.entries()) {
    const stateItem = state[index];
    const configItem = configModels[index];
    compareString(`${prefix}.state.${index}.id`, expected.id, stateItem?.id);
    compareString(`${prefix}.state.${index}.model`, expected.model, stateItem?.model);
    compareString(`${prefix}.state.${index}.thinking.type`, 'thinking', stateItem?.thinking?.type);
    compareString(`${prefix}.state.${index}.thinking.mode`, 'off', stateItem?.thinking?.mode);
    compareString(`${prefix}.state.${index}.thinking.effort`, expected.effort, stateItem?.thinking?.effort);
    compareJson(`${prefix}.state.${index}.thinkingByModel`, [], stateItem?.thinking_by_model);
    compareString(`${prefix}.state.${index}.selectionSource`, expected.source, stateItem?.selection_source);
    compareString(`${prefix}.config.${index}.modelId`, expected.model, configItem?.model_id);
    compareString(`${prefix}.config.${index}.displayName`, expected.displayName, configItem?.display_name);
    compareString(`${prefix}.menu.initial.includesDisplayName.${index}`, true, initialMenuText.includes(expected.displayName.replace(' Max', '')));
    compareString(`${prefix}.menu.more.includesDisplayName.${index}`, true, moreModelsText.includes(expected.displayName));
  }
}

function compareMenuTextList(prefix, expectedItems, actualItems, options = {}) {
  compareNumber(`${prefix}.length`, expectedItems?.length, actualItems?.length, 0);
  for (const [index, expectedItem] of (expectedItems ?? []).entries()) {
    const normalize = options.ignoreShortcuts ? normalizedMenuLabelWithoutShortcuts : normalizedMenuLabel;
    compareString(`${prefix}.${index}.text`, normalize(expectedItem), normalize(actualItems?.[index]));
  }
}

function compareButtonSnapshot(prefix, expectedButton, actualButton) {
  compareString(`${prefix}.present`, true, Boolean(actualButton));
  if (!expectedButton || !actualButton) return;
  if ('text' in expectedButton) {
    compareString(`${prefix}.text`, normalizedUiText(expectedButton.text), normalizedUiText(actualButton.text));
  }
  compareRect(`${prefix}.rect`, expectedButton.rect, actualButton.rect, ['x', 'y', 'width', 'height']);
}

function compareInputList(prefix, expectedInputs, actualInputs, options = {}) {
  const skipRectForPlaceholders = new Set(options.skipRectForPlaceholders ?? []);
  compareNumber(`${prefix}.length`, expectedInputs.length, actualInputs.length, 0);
  for (const expectedInput of expectedInputs) {
    const localInput = findInputByPlaceholder(actualInputs, expectedInput.placeholder);
    const label = actionControlLabel({ text: expectedInput.placeholder, tag: 'input' });
    compareString(`${prefix}.${label}.present`, true, Boolean(localInput));
    if (!localInput) continue;
    compareString(`${prefix}.${label}.placeholder`, expectedInput.placeholder, localInput.placeholder);
    if (options.compareType && expectedInput.type) {
      compareString(`${prefix}.${label}.type`, expectedInput.type, localInput.type);
    }
    if (options.compareAriaInvalid) {
      compareString(`${prefix}.${label}.ariaInvalid`, expectedInput.ariaInvalid ?? null, localInput.ariaInvalid ?? null);
    }
    if ('visibleDomNode' in expectedInput) {
      compareString(`${prefix}.${label}.visibleDomNode`, expectedInput.visibleDomNode, Boolean(localInput.rect?.width && localInput.rect?.height));
    }
    if (!skipRectForPlaceholders.has(expectedInput.placeholder)) {
      compareRect(`${prefix}.${label}.rect`, expectedInput.rect, localInput.rect, ['x', 'y', 'width', 'height']);
    }
  }
}

function compareLinkList(prefix, expectedLinks, actualLinks) {
  compareNumber(`${prefix}.length`, expectedLinks.length, actualLinks.length, 0);
  for (const [index, expectedLink] of expectedLinks.entries()) {
    const actualLink = actualLinks[index];
    compareString(`${prefix}.${index}.text`, expectedLink.text, normalizedUiText(actualLink?.text));
    compareString(`${prefix}.${index}.href`, expectedLink.href, actualLink?.href);
    compareString(`${prefix}.${index}.target`, expectedLink.target, actualLink?.target);
  }
}

function findInputByPlaceholder(inputs, placeholder) {
  return (inputs ?? []).find((input) => input.placeholder === placeholder);
}

function checkCustomConnectorLayout() {
  const officialMenu = officialCustomConnector.menu;
  const officialSubmenu = officialCustomConnector.submenu;
  const officialDialog = officialCustomConnector.dialog;
  const local = localCustomConnectorMetrics;
  const menuState = local.menuState;
  const initial = local.initialState;

  compareRect(
    'customConnector.addButton.rect',
    { ...officialMenu.addButtonRect, y: numberValue(officialProjectDetailComposerAddButton?.rect?.y) },
    menuState?.addButton?.rect,
    ['x', 'y', 'width', 'height'],
  );
  compareString('customConnector.addButton.expanded', officialMenu.addButtonAriaExpanded, menuState?.addButton?.ariaExpanded);
  compareRect('customConnector.menu.rect', shiftProjectDetailMenuRect(officialMenu.menuRect), menuState?.menu?.rect, ['x', 'y', 'width', 'height']);
  compareRect('customConnector.connectorRow.rect', shiftProjectDetailMenuRect(officialMenu.connectorRowRect), menuState?.connectorRow?.rect, ['x', 'y', 'width', 'height']);
  compareMenuTextList('customConnector.menuItems', officialMenu.menuItems, menuState?.menu ? localSummary.interactions?.projectDetailAddContext?.rootMenuItems?.map((item) => item.text) : [], { ignoreShortcuts: true });

  compareRect('customConnector.submenu.rect', shiftProjectDetailMenuRect(officialSubmenu.submenuRect), menuState?.submenu?.rect, ['x', 'y', 'width', 'height']);
  compareRect('customConnector.submenu.browseConnectors.rect', shiftProjectDetailMenuRect(officialSubmenu.browseConnectorsRowRect), menuState?.browseConnectorsRow?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareRect('customConnector.submenu.addCustomConnector.rect', shiftProjectDetailMenuRect(officialSubmenu.addCustomConnectorRowRect), menuState?.addCustomConnectorRow?.rect, [
    'x',
    'y',
    'width',
    'height',
  ]);
  compareMenuTextList('customConnector.submenuItems', officialSubmenu.menuItems, menuState?.submenuItems?.map((item) => item.text) ?? []);

  compareRect('customConnector.dialog.modal.rect', officialDialog.modalRect, initial?.modal?.rect, ['x', 'y', 'width', 'height']);
  compareString('customConnector.dialog.background', 'rgb(255, 253, 250)', initial?.modal?.style?.backgroundColor);
  compareStyleNumber('customConnector.dialog.borderRadius', officialDialog.modalStyle.borderRadius, initial?.modal?.style?.borderRadius, typographyTolerance);
  compareStyleNumber('customConnector.dialog.fontSize', officialDialog.modalStyle.fontSize, initial?.modal?.style?.fontSize, typographyTolerance);
  compareStyleNumber('customConnector.dialog.fontWeight', officialDialog.modalStyle.fontWeight, initial?.modal?.style?.fontWeight, 1);
  compareStyleNumber('customConnector.dialog.lineHeight', officialDialog.modalStyle.lineHeight, initial?.modal?.style?.lineHeight, typographyTolerance);

  compareString('customConnector.dialog.titleText', normalizedUiText(officialDialog.titleText), normalizedUiText(initial?.title?.text));
  compareString('customConnector.dialog.titleColor', officialDialog.titleStyle.color, initial?.title?.style?.color);
  compareStyleNumber('customConnector.dialog.titleFontSize', officialDialog.titleStyle.fontSize, initial?.title?.style?.fontSize, typographyTolerance);
  compareStyleNumber('customConnector.dialog.titleFontWeight', officialDialog.titleStyle.fontWeight, initial?.title?.style?.fontWeight, 1);
  compareStyleNumber('customConnector.dialog.titleLineHeight', officialDialog.titleStyle.lineHeight, initial?.title?.style?.lineHeight, typographyTolerance);

  compareString('customConnector.closeButton.aria', officialDialog.closeButton.aria, initial?.closeButton?.ariaLabel);
  compareRect('customConnector.closeButton.rect', officialDialog.closeButton.rect, initial?.closeButton?.rect, ['x', 'y', 'width', 'height']);
  compareInputList('customConnector.dialog.inputs', officialDialog.inputs, initial?.inputs ?? [], { compareType: true });
  compareButtonSnapshot('customConnector.dialog.advancedButton', officialDialog.advancedButton, initial?.advancedButton);
  compareButtonSnapshot('customConnector.dialog.cancelButton', officialDialog.cancelButton, initial?.cancelButton);
  compareButtonSnapshot('customConnector.dialog.addButton', officialDialog.addButton, initial?.addButton);
  compareString('customConnector.dialog.addButton.disabled', officialDialog.addButton.disabled, initial?.addButton?.disabled);
  compareLinkList('customConnector.dialog.links', officialDialog.links, initial?.links ?? []);
  compareString('customConnector.cancelClosed', true, local.cancelClosed);
  compareNumber('customConnector.cancelMutationDelta', 0, (local.afterCancelMutationCount ?? 0) - (local.preCancelMutationCount ?? 0), 0);
  compareString('customConnector.escapeClosed', true, local.escapeClosed);
  compareNumber('customConnector.escapeMutationDelta', 0, (local.afterEscapeMutationCount ?? 0) - (local.preEscapeMutationCount ?? 0), 0);
}

function checkCustomConnectorValidationStates() {
  const localInvalid = localCustomConnectorMetrics.invalidUrlState;
  const localValid = localCustomConnectorMetrics.validHttpsState;
  const officialInvalid = officialCustomConnectorValidation.invalidUrlState;
  const officialValid = officialCustomConnectorValidation.validHttpsState;

  compareRect('customConnector.invalid.modal.rect', officialInvalid.modalRect, localInvalid?.modal?.rect, ['x', 'y', 'width', 'height']);
  compareButtonSnapshot('customConnector.invalid.advancedButton', officialInvalid.advancedButton, localInvalid?.advancedButton);
  compareButtonSnapshot('customConnector.invalid.cancelButton', officialInvalid.cancelButton, localInvalid?.cancelButton);
  compareButtonSnapshot('customConnector.invalid.addButton', officialInvalid.addButton, localInvalid?.addButton);
  compareString('customConnector.invalid.addButton.disabled', officialInvalid.addButton.disabled, localInvalid?.addButton?.disabled);
  compareInputList('customConnector.invalid.inputs', officialInvalid.inputs, localInvalid?.inputs ?? [], { compareAriaInvalid: true });
  compareRect('customConnector.invalid.error.rect', officialInvalid.error.rect, localInvalid?.errorText?.rect, ['x', 'y', 'width', 'height']);
  compareString('customConnector.invalid.error.text', officialInvalid.error.text, normalizedUiText(localInvalid?.errorText?.text));
  compareString('customConnector.invalid.error.color', 'rgb(155, 47, 37)', localInvalid?.errorText?.style?.color);
  compareStyleNumber('customConnector.invalid.error.fontSize', officialInvalid.error.fontSize, localInvalid?.errorText?.style?.fontSize, typographyTolerance);
  compareStyleNumber('customConnector.invalid.error.lineHeight', officialInvalid.error.lineHeight, localInvalid?.errorText?.style?.lineHeight, typographyTolerance);
  const localInvalidUrl = findInputByPlaceholder(localInvalid?.inputs, 'Remote MCP server URL');
  compareString(
    'customConnector.invalid.urlInput.dangerBorderObserved',
    true,
    Boolean(localInvalidUrl?.style?.borderColor?.includes('155, 47, 37') || localInvalidUrl?.style?.boxShadow?.includes('155, 47, 37')),
  );

  compareRect('customConnector.valid.modal.rect', officialValid.modalRect, localValid?.modal?.rect, ['x', 'y', 'width', 'height']);
  compareButtonSnapshot('customConnector.valid.advancedButton', officialValid.advancedButton, localValid?.advancedButton);
  compareButtonSnapshot('customConnector.valid.cancelButton', officialValid.cancelButton, localValid?.cancelButton);
  compareButtonSnapshot('customConnector.valid.addButton', officialValid.addButton, localValid?.addButton);
  compareString('customConnector.valid.addButton.disabled', officialValid.addButton.disabled, localValid?.addButton?.disabled);
  compareString('customConnector.valid.errorPresent', officialValid.errorPresent, localValid?.errorPresent);
  compareInputList('customConnector.valid.inputs', officialValid.inputs, localValid?.inputs ?? [], { compareAriaInvalid: true });
}

function checkCustomConnectorAdvancedStates() {
  compareAdvancedConnectorState('defaultExpanded', officialCustomConnectorAdvanced.states.defaultExpanded, localCustomConnectorMetrics.initialState);
  compareAdvancedConnectorState('collapsed', officialCustomConnectorAdvanced.states.collapsed, localCustomConnectorMetrics.collapsedState);
  compareAdvancedConnectorState('reexpanded', officialCustomConnectorAdvanced.states.reexpanded, localCustomConnectorMetrics.reexpandedState);
}

function compareAdvancedConnectorState(name, officialState, localState) {
  compareRect(`customConnectorAdvanced.${name}.modal.rect`, officialState?.modal, localState?.modal?.rect, ['x', 'y', 'width', 'height']);
  const collapsedOauthPlaceholders = ['OAuth Client ID (optional)', 'OAuth Client Secret (optional)'];
  compareInputList(`customConnectorAdvanced.${name}.inputs`, officialState?.inputs ?? [], localState?.inputs ?? [], {
    compareAriaInvalid: true,
    skipRectForPlaceholders: name === 'collapsed' ? collapsedOauthPlaceholders : [],
  });
  if (name === 'collapsed') {
    for (const placeholder of collapsedOauthPlaceholders) {
      const localInput = findInputByPlaceholder(localState?.inputs, placeholder);
      const label = actionControlLabel({ text: placeholder, tag: 'input' });
      compareString(`customConnectorAdvanced.${name}.inputs.${label}.visuallyCollapsed`, true, Number(localInput?.rect?.height ?? 0) < 32);
    }
  }
  const officialAdvancedButton = (officialState?.buttons ?? []).find((button) => normalizedUiText(button.text) === 'Advanced settings');
  compareButtonSnapshot(`customConnectorAdvanced.${name}.advancedButton`, officialAdvancedButton, localState?.advancedButton);
  const officialCancelButton = (officialState?.buttons ?? []).find((button) => normalizedUiText(button.text) === 'Cancel');
  compareButtonSnapshot(`customConnectorAdvanced.${name}.cancelButton`, officialCancelButton, localState?.cancelButton);
  const officialAddButton = (officialState?.buttons ?? []).find((button) => normalizedUiText(button.text) === 'Add');
  compareButtonSnapshot(`customConnectorAdvanced.${name}.addButton`, officialAddButton, localState?.addButton);
  compareString(`customConnectorAdvanced.${name}.addButton.disabled`, officialAddButton?.disabled, localState?.addButton?.disabled);
  const officialCloseButton = (officialState?.buttons ?? []).find((button) => button.ariaLabel === 'Close');
  compareString(`customConnectorAdvanced.${name}.closeButton.aria`, officialCloseButton?.ariaLabel, localState?.closeButton?.ariaLabel);
  compareRect(`customConnectorAdvanced.${name}.closeButton.rect`, officialCloseButton?.rect, localState?.closeButton?.rect, ['x', 'y', 'width', 'height']);
}

function compareCreateNode(key, expected, actual, rectKeys) {
  compareRect(`createDialog.${key}.rect`, expected, actual?.rect, rectKeys);
  if ('text' in (expected ?? {})) compareString(`createDialog.${key}.text`, expected.text, normalizedUiText(actual?.text));
  if ('fontSize' in (expected ?? {})) compareStyleNumber(`createDialog.${key}.fontSize`, expected.fontSize, actual?.style?.fontSize, typographyTolerance);
  if ('fontWeight' in (expected ?? {})) compareStyleNumber(`createDialog.${key}.fontWeight`, expected.fontWeight, actual?.style?.fontWeight, 1);
  if ('lineHeight' in (expected ?? {})) compareStyleNumber(`createDialog.${key}.lineHeight`, expected.lineHeight, actual?.style?.lineHeight, typographyTolerance);
  if ('borderRadius' in (expected ?? {})) compareStyleNumber(`createDialog.${key}.borderRadius`, expected.borderRadius, actual?.style?.borderRadius, typographyTolerance);
}

function compareActionDialogControls(prefix, officialControls, localControls, rectKeyOverrides = {}) {
  compareNumber(`${prefix}.controlCount`, officialControls.length, localControls.length, 0);
  for (const officialControl of officialControls) {
    const localControl = findActionDialogControl(officialControl, localControls);
    const label = actionControlLabel(officialControl);
    compareString(`${prefix}.${label}.present`, true, Boolean(localControl));
    if (!localControl) continue;
    if (!officialControl.valuePresent && normalizedUiText(officialControl.text)) {
      compareString(`${prefix}.${label}.text`, normalizeProjectTitleText(officialControl.text), normalizeProjectTitleText(localControl.text));
    }
    if (officialControl.aria) compareString(`${prefix}.${label}.aria`, officialControl.aria, localControl.ariaLabel);
    if (officialControl.placeholder) compareString(`${prefix}.${label}.placeholder`, officialControl.placeholder, localControl.placeholder);
    const rectKeys = rectKeyOverrides[officialControl.text] ?? ['x', 'y', 'width', 'height'];
    compareRect(`${prefix}.${label}.rect`, officialControl.rect, localControl.rect, rectKeys);
  }
}

function compareActionConfirmDialog(action, localDialog, expectedTexts) {
  const officialConfirm = officialLiveProjectsDetailInteractionsChromeLayout.anchors?.[`${action}Confirm`];
  const officialTitle = officialConfirm?.textNodes?.find((node) => node.tag === 'h2');
  const officialBody = officialConfirm?.textNodes?.find((node) => node.tag === 'p');
  const localTitle = (localDialog?.controls ?? []).find((control) => normalizedUiText(control.text) === expectedTexts[0]);
  const localBody = (localDialog?.controls ?? []).find((control) =>
    normalizedUiText(control.text).startsWith(`Are you sure you want to ${action}`),
  );
  compareString(`detailActions.${action}Confirm.role`, 'alertdialog', localDialog?.dialog?.role);
  compareString(`detailActions.${action}Confirm.aria`, expectedTexts[0], localDialog?.dialog?.ariaLabel);
  for (const expectedText of expectedTexts) {
    const localControl = (localDialog?.controls ?? []).find((control) => normalizedUiText(control.text) === expectedText);
    compareString(`detailActions.${action}Confirm.${expectedText}.present`, true, Boolean(localControl));
  }
  compareStyleNumber(`detailActions.${action}Confirm.dialog.width`, officialTitle?.rect?.w, localTitle?.rect?.width, 10);
  compareStyleNumber(`detailActions.${action}Confirm.title.height`, officialTitle?.rect?.h, localTitle?.rect?.height, rectTolerance);
  compareStyleNumber(`detailActions.${action}Confirm.title.fontSize`, officialTitle?.style?.fontSize, localTitle?.style?.fontSize, typographyTolerance);
  compareStyleNumber(`detailActions.${action}Confirm.title.fontWeight`, officialTitle?.style?.fontWeight, localTitle?.style?.fontWeight, 1);
  compareStyleNumber(`detailActions.${action}Confirm.title.lineHeight`, officialTitle?.style?.lineHeight, localTitle?.style?.lineHeight, typographyTolerance);
  compareString(`detailActions.${action}Confirm.title.color`, officialTitle?.style?.color, localTitle?.style?.color);
  compareStyleNumber(`detailActions.${action}Confirm.body.width`, officialBody?.rect?.w, localBody?.rect?.width, 10);
  compareStyleNumber(`detailActions.${action}Confirm.body.fontSize`, officialBody?.style?.fontSize, localBody?.style?.fontSize, typographyTolerance);
  compareStyleNumber(`detailActions.${action}Confirm.body.fontWeight`, officialBody?.style?.fontWeight, localBody?.style?.fontWeight, 1);
  compareStyleNumber(`detailActions.${action}Confirm.body.lineHeight`, officialBody?.style?.lineHeight, localBody?.style?.lineHeight, typographyTolerance);
  compareString(`detailActions.${action}Confirm.body.color`, 'rgb(77, 73, 66)', localBody?.style?.color);
}

function compareActionConfirmButtonState(action, confirmText, localDialog) {
  const officialConfirm = officialLiveProjectsDetailInteractionsChromeLayout.anchors?.[`${action}Confirm`];
  const officialCancel = officialConfirm?.buttons?.find((button) => button.text === 'Cancel');
  const officialConfirmButton = officialConfirm?.buttons?.find((button) => button.text === confirmText);
  compareConfirmButtonState(`${action}Confirm.cancel`, 'Cancel', localDialog?.buttonStates?.cancel, {
    expectedHeight: officialCancel?.rect?.h ?? 32,
    expectedFontSize: officialCancel?.style?.fontSize ?? 14,
    expectedFontWeight: officialCancel?.style?.fontWeight ?? 550,
    expectedTextColor: officialCancel?.style?.color ?? 'rgb(11, 11, 11)',
    expectedBackgroundColor: officialCancel?.style?.backgroundColor ?? 'rgba(0, 0, 0, 0)',
  });
  compareConfirmButtonState(`${action}Confirm.confirm`, confirmText, localDialog?.buttonStates?.confirm, {
    expectedHeight: officialConfirmButton?.rect?.h ?? 32,
    expectedFontSize: officialConfirmButton?.style?.fontSize ?? 14,
    expectedFontWeight: officialConfirmButton?.style?.fontWeight ?? 550,
    expectedTextColor: 'rgb(255, 253, 250)',
    expectedBackgroundColor: 'rgb(20, 20, 19)',
  });
}

function compareConfirmButtonState(prefix, expectedText, state, expectedStyle) {
  compareString(`detailActions.${prefix}.present`, true, Boolean(state));
  if (!state) return;
  compareString(`detailActions.${prefix}.button.text`, expectedText, normalizedUiText(state.button?.text));
  compareString(`detailActions.${prefix}.button.disabled`, false, state.button?.disabled);
  compareString(`detailActions.${prefix}.hit.method`, 'hit-point-test', state.hit?.method);
  compareString(`detailActions.${prefix}.hit.tag`, 'button', state.hit?.tag);
  compareString(`detailActions.${prefix}.hit.text`, expectedText, normalizedUiText(state.hit?.normalizedText));
  compareString(`detailActions.${prefix}.hit.disabled`, false, state.hit?.disabled);
  compareString(`detailActions.${prefix}.focus.matchesFocus`, true, state.focus?.matchesFocus);
  compareString(`detailActions.${prefix}.focus.activeText`, expectedText, normalizedUiText(state.focus?.activeElementText));
  compareStyleNumber(`detailActions.${prefix}.height`, expectedStyle.expectedHeight, state.button?.rect?.height, 1);
  compareStyleNumber(`detailActions.${prefix}.borderRadius`, 8, state.button?.style?.borderRadius, typographyTolerance);
  compareStyleNumber(`detailActions.${prefix}.fontSize`, expectedStyle.expectedFontSize, state.button?.style?.fontSize, typographyTolerance);
  compareStyleNumber(`detailActions.${prefix}.fontWeight`, expectedStyle.expectedFontWeight, state.button?.style?.fontWeight, 1);
  compareString(`detailActions.${prefix}.color`, expectedStyle.expectedTextColor, state.button?.style?.color);
  compareString(`detailActions.${prefix}.backgroundColor`, expectedStyle.expectedBackgroundColor, state.button?.style?.backgroundColor);
}

function checkProjectArchiveComposerLifecycle() {
  const events = localArchiveAction.fetchEvents ?? [];
  const expectedProjectResponseKeys = [
    'archived_at',
    'archiver',
    'created_at',
    'creator',
    'description',
    'docs_count',
    'files_count',
    'is_harmony_project',
    'is_private',
    'is_starred',
    'is_starter_project',
    'name',
    'organization_role',
    'permissions',
    'prompt_template',
    'settings',
    'subtype',
    'type',
    'updated_at',
    'uuid',
  ];
  const expectedPermissions = [
    'chat_project:knowledge:view',
    'chat_project:knowledge:edit',
    'chat_project:delete',
    'chat_project:members:manage',
    'chat_project:view',
    'chat_project:chat:create',
    'chat_project:chat:view',
    'chat_project:settings:edit',
    'chat_project:owner:manage',
  ];
  const archivePutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_archived === true);
  const unarchivePutEvent = events.find((event) => event.method === 'PUT' && event.requestBody?.is_archived === false);
  const activeRefreshes = events.filter(
    (event) =>
      event.method === 'GET' &&
      event.path?.includes('/projects_v2?') &&
      event.path?.includes('is_archived=false') &&
      !event.path?.includes('starred=true'),
  );
  const archivedRefreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('is_archived=true'),
  );
  const starredProjectsV2Refreshes = events.filter(
    (event) => event.method === 'GET' && event.path?.includes('/projects_v2?') && event.path?.includes('starred=true'),
  );

  compareString('detailArchive.initialComposer.enabled', false, localArchiveAction.initialTextarea?.disabled);
  compareString('detailArchive.confirm.preMutationCount', 0, localArchiveAction.preArchiveConfirmMutationCount);
  compareString('detailArchive.archivePut.observed', true, localArchiveAction.archivePutObserved);
  compareString('detailArchive.archivePut.status', 202, localArchiveAction.archivePut?.status);
  compareString('detailArchive.archivePut.requestIsArchived', true, localArchiveAction.archivePut?.requestIsArchived);
  compareString('detailArchive.archivePut.requestIncludesStarred', true, localArchiveAction.archiveBodyIncludesStarred);
  compareString('detailArchive.archivePut.responseUuid', projectId, localArchiveAction.archivePut?.responseUuid);
  compareString('detailArchive.archivePut.responseArchivedAt.present', true, Boolean(localArchiveAction.archivePut?.responseArchivedAt));
  compareString('detailArchive.archivedMenu.onlyUnarchive', true, localArchiveAction.archivedMenuOnlyUnarchive);
  compareString('detailArchive.archivedMenu.itemCount', 1, localArchiveAction.archivedMenuState?.items?.length);
  compareString('detailArchive.archivedMenu.firstItem', 'Unarchive', normalizedUiText(localArchiveAction.archivedMenuState?.items?.[0]?.text));
  compareString('detailArchive.archivedComposer.disabled', true, localArchiveAction.archivedComposerDisabled);
  compareString('detailArchive.archivedComposer.textareaDisabled', true, localArchiveAction.archivedMenuState?.textarea?.disabled);
  compareString('detailArchive.archivedComposer.textareaAria', 'Write your prompt to Claude', localArchiveAction.archivedMenuState?.textarea?.ariaLabel);
  compareString('detailArchive.archivedComposer.sendDisabled', true, localArchiveAction.archivedMenuState?.sendButton?.disabled);
  compareString('detailArchive.unarchivePut.observed', true, localArchiveAction.unarchivePutObserved);
  compareString('detailArchive.unarchivePut.status', 202, localArchiveAction.unarchivePut?.status);
  compareString('detailArchive.unarchivePut.bodyOnlyArchivedFalse', true, localArchiveAction.unarchiveBodyOnlyArchivedFalse);
  compareString('detailArchive.unarchivePut.requestIsArchived', false, localArchiveAction.unarchivePut?.requestIsArchived);
  compareString('detailArchive.unarchivePut.responseArchivedAt', null, localArchiveAction.unarchivePut?.responseArchivedAt);
  compareString('detailArchive.restoredComposer.enabled', true, localArchiveAction.restoredComposerEnabled);
  compareString('detailArchive.restoredComposer.textareaDisabled', false, localArchiveAction.restoredMenuState?.textarea?.disabled);
  compareString('detailArchive.restoredMenu.activeItemsRestored', true, localArchiveAction.activeMenuRestored);
  compareJson(
    'detailArchive.restoredMenu.items',
    ['Edit details', 'Archive', 'Delete'],
    (localArchiveAction.restoredMenuState?.items ?? []).map((item) => normalizedUiText(item.text)),
  );
  compareProjectDetailArchivePutEvent(
    'detailArchive.archivePut.fetch',
    archivePutEvent,
    { is_archived: true, is_starred: false },
    expectedProjectResponseKeys,
    expectedPermissions,
  );
  compareProjectDetailArchivePutEvent(
    'detailArchive.unarchivePut.fetch',
    unarchivePutEvent,
    { is_archived: false },
    expectedProjectResponseKeys,
    expectedPermissions,
  );
  compareString(
    'detailArchive.activeRefresh.afterArchiveExcludesProject',
    false,
    activeRefreshes[0]?.responseBody?.data?.some((project) => project.uuid === projectId),
  );
  compareString(
    'detailArchive.activeRefresh.afterUnarchiveContainsProject',
    true,
    activeRefreshes[1]?.responseBody?.data?.some((project) => project.uuid === projectId && project.archived_at === null),
  );
  compareString(
    'detailArchive.archivedRefresh.afterArchiveContainsProject',
    true,
    archivedRefreshes[0]?.responseBody?.data?.some((project) => project.uuid === projectId && Boolean(project.archived_at)),
  );
  compareString(
    'detailArchive.archivedRefresh.afterUnarchiveExcludesProject',
    false,
    archivedRefreshes[1]?.responseBody?.data?.some((project) => project.uuid === projectId),
  );
  compareString(
    'detailArchive.starredProjectsV2Refresh.projectExcluded',
    true,
    starredProjectsV2Refreshes.every((event) => event.status === 200 && !event.responseBody?.data?.some((project) => project.uuid === projectId)),
  );
}

function compareProjectDetailArchivePutEvent(prefix, event, requestBody, expectedProjectResponseKeys, expectedPermissions) {
  compareString(`${prefix}.path`, `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`, event?.path);
  compareString(`${prefix}.status`, 202, event?.status);
  compareJson(`${prefix}.requestBody`, requestBody, event?.requestBody);
  compareJson(`${prefix}.requestBodyKeys`, Object.keys(requestBody), event?.requestBodyKeys);
  compareJson(`${prefix}.responseShapeKeys`, expectedProjectResponseKeys, event?.responseBodyShape?.keys);
  compareString(`${prefix}.responseUuid`, projectId, event?.responseBody?.uuid);
  compareString(`${prefix}.responseArchivedMatches`, requestBody.is_archived, Boolean(event?.responseBody?.archived_at));
  compareString(`${prefix}.responseIsStarred`, false, event?.responseBody?.is_starred);
  compareJson(`${prefix}.responsePermissions`, expectedPermissions, event?.responseBody?.permissions);
}

function checkProjectComposerSendLifecycle() {
  const composerSend = localProjectComposerSend;
  const completionFetch = (composerSend.fetchEvents ?? []).find((event) => event.path === composerSend.completionPath);
  const titleFetch = (composerSend.fetchEvents ?? []).find((event) => event.path === composerSend.titlePath);
  const detailFetch = (composerSend.fetchEvents ?? []).find((event) => event.path === composerSend.detailPath);
  const expectedTitle = normalizedUiText(composerSend.prompt).slice(0, 80);

  compareString('projectComposerSend.route.before', `/project/${composerSend.projectId}`, composerSend.routeBefore);
  compareString('projectComposerSend.route.after', `/chat/${composerSend.conversationId}`, composerSend.routeAfter);
  compareString('projectComposerSend.route.routedToChat', true, composerSend.routedToChat);
  compareString('projectComposerSend.composer.before.label', 'Write your prompt to Claude', composerSend.composer?.before?.ariaLabel);
  compareString('projectComposerSend.composer.before.shortcut', 'composer', composerSend.composer?.before?.dataShortcut);
  compareString('projectComposerSend.composer.before.disabled', false, composerSend.composer?.before?.disabled);
  compareString('projectComposerSend.composer.afterTyping.value', composerSend.prompt, composerSend.composer?.afterTyping?.value);
  compareString('projectComposerSend.sendButton.beforeDisabled', true, composerSend.sendButton?.beforeDisabled);
  compareString('projectComposerSend.sendButton.enabledAfterTyping', true, composerSend.sendButton?.enabledAfterTyping);
  compareString('projectComposerSend.transcript.includesPrompt', true, composerSend.transcriptIncludesPrompt);
  compareString('projectComposerSend.transcript.assistantComplete', true, composerSend.transcriptAssistantComplete);

  compareString('projectComposerSend.completion.status', 200, composerSend.completionStatus);
  compareString('projectComposerSend.completion.fetch.status', 200, completionFetch?.status);
  compareString('projectComposerSend.completion.fetch.contentType', true, String(completionFetch?.contentType ?? '').startsWith('text/event-stream'));
  compareString('projectComposerSend.completion.path', true, composerSend.completionPath?.endsWith(`/chat_conversations/${composerSend.conversationId}/completion`));
  compareString('projectComposerSend.completion.projectUuid', composerSend.projectId, composerSend.completionCreateParams?.project_uuid);
  compareString('projectComposerSend.completion.prompt', composerSend.prompt, composerSend.completionPrompt);
  compareString('projectComposerSend.completion.emptyAttachments', 0, composerSend.completionAttachmentsCount);
  compareString('projectComposerSend.completion.emptyFiles', 0, composerSend.completionFilesCount);
  compareString('projectComposerSend.completion.emptySyncSources', 0, composerSend.completionSyncSourcesCount);
  compareString(
    'projectComposerSend.completion.toolProjectKnowledge',
    true,
    (completionFetch?.requestBody?.tools ?? []).some((tool) => tool?.name === 'project_knowledge_search' || tool?.type === 'project_knowledge_search'),
  );

  compareString('projectComposerSend.sse.messageStop', true, (composerSend.sseEventNames ?? []).includes('message_stop'));
  compareString('projectComposerSend.sse.messageLimit', true, (composerSend.sseEventNames ?? []).includes('message_limit'));
  compareString('projectComposerSend.sse.eventCountMin', true, composerSend.sseEventCount >= 4);
  compareString('projectComposerSend.sse.textDeltaLength', true, composerSend.sseTextDeltaLength > 0);

  compareString('projectComposerSend.title.status', 200, composerSend.titleStatus);
  compareString('projectComposerSend.title.fetch.status', 200, titleFetch?.status);
  compareJson('projectComposerSend.title.requestKeys', ['message_content', 'recent_titles'], composerSend.titleRequestKeys);
  compareString('projectComposerSend.detail.status', 200, composerSend.detailStatus);
  compareString('projectComposerSend.detail.fetch.status', 200, detailFetch?.status);
  compareString('projectComposerSend.detail.title', expectedTitle, composerSend.detailTitle);
  compareString('projectComposerSend.detail.projectUuid', composerSend.projectId, composerSend.detailProjectUuid);
  compareString('projectComposerSend.detail.messageCount', 2, composerSend.messageCount);
  compareString('projectComposerSend.detail.humanSender', 'human', composerSend.humanMessageSender);
  compareString('projectComposerSend.detail.assistantSender', 'assistant', composerSend.assistantMessageSender);

  for (const key of ['organization', 'memory', 'bootstrap', 'artifactVersions', 'projectDetail', 'eventualDetail', 'strongDetail', 'title']) {
    compareString(`projectComposerSend.postCompletionFanout.${key}`, true, composerSend.postCompletionFanout?.[key]);
  }

  compareString('projectComposerSend.seeded.conversationId', composerSend.conversationId, composerSend.seededConversation?.conversationId);
  compareString('projectComposerSend.seeded.projectId', composerSend.projectId, composerSend.seededConversation?.projectId);
  compareString('projectComposerSend.seeded.title', expectedTitle, composerSend.seededConversation?.title);
}

function checkProjectConversationListLifecycle() {
  const conversationList = localProjectConversationList;
  const seeded = conversationList.seededConversation;
  const row = conversationList.row;
  const conversationRow = conversationList.conversationRow;
  const conversationsFetch = (conversationList.fetchEvents ?? []).find((event) => event.path === conversationList.conversationsPath);
  const detailFetch = (conversationList.fetchEvents ?? []).find(
    (event) =>
      event.method === 'GET' &&
      event.path?.includes(`/chat_conversations/${seeded?.conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=eventual`),
  );
  const detailBody = detailFetch?.responseBody;
  const humanMessage = detailBody?.chat_messages?.[0];
  const assistantMessage = detailBody?.chat_messages?.[1];
  const expectedDetailKeys = [
    'chat_messages',
    'created_at',
    'current_leaf_message_uuid',
    'effective_thinking_mode',
    'is_starred',
    'is_temporary',
    'is_wiggle_enabled',
    'model',
    'name',
    'platform',
    'project_uuid',
    'settings',
    'summary',
    'updated_at',
    'uuid',
  ];
  const expectedSettingsKeys = [
    'effort_level',
    'enabled_monkeys_in_a_barrel',
    'enabled_turmeric',
    'enabled_web_search',
    'preview_feature_uses_artifacts',
    'thinking_mode',
    'tool_search_mode',
  ];
  const expectedAssistantMessageKeys = [
    'active_version_index',
    'attachments',
    'content',
    'created_at',
    'error_code',
    'feedback',
    'files',
    'index',
    'message_limit',
    'parent_message_uuid',
    'read_aloud_at',
    'recoverable',
    'retry_after_ms',
    'sender',
    'status',
    'stop_reason',
    'stream_artifacts',
    'stream_citations',
    'stream_interaction',
    'stream_tool_results',
    'stream_tools',
    'sync_sources',
    'text',
    'truncated',
    'updated_at',
    'uuid',
    'versions',
  ];
  const expectedHumanMessageKeys = [
    ...expectedAssistantMessageKeys.slice(0, 10),
    'privacy',
    ...expectedAssistantMessageKeys.slice(10),
  ];
  const expectedMessageLimitKeys = [
    'overageDisabledReason',
    'overageInUse',
    'representativeClaim',
    'resolved',
    'type',
    'windows',
  ];
  const expectedConversationRowKeys = [
    'created_at',
    'current_leaf_message_uuid',
    'effective_thinking_mode',
    'is_starred',
    'is_temporary',
    'is_wiggle_enabled',
    'model',
    'name',
    'platform',
    'project_uuid',
    'session_id',
    'settings',
    'summary',
    'updated_at',
    'user_uuid',
    'uuid',
  ];
  const conversationsResponseRow = conversationsFetch?.responseBody?.data?.[0];

  compareString('projectConversationList.seeded.completionStatus', 200, seeded?.completionStatus);
  compareString('projectConversationList.seeded.projectConversationsStatus', 200, seeded?.projectConversationsStatus);
  compareString('projectConversationList.seeded.titleFromPrompt', normalizedUiText(seeded?.prompt).slice(0, 80), seeded?.title);
  compareString('projectConversationList.conversations.status', 200, conversationList.conversationsStatus);
  compareString(
    'projectConversationList.conversations.path',
    true,
    conversationList.conversationsPath?.endsWith(`/projects/${seeded?.projectId}/conversations_v2?limit=30&offset=0`),
  );
  compareJson('projectConversationList.conversations.responseKeys', ['data', 'pagination'], conversationList.conversationsResponseKeys);
  compareString('projectConversationList.conversations.responseShape.type', 'object', conversationList.conversationsResponseShape?.type);
  compareString('projectConversationList.conversations.pagination.limit', 30, conversationList.conversationsPagination?.limit);
  compareString('projectConversationList.conversations.pagination.offset', 0, conversationList.conversationsPagination?.offset);
  compareString('projectConversationList.conversations.pagination.total', 1, conversationList.conversationsPagination?.total);
  compareString('projectConversationList.conversations.pagination.hasMore', false, conversationList.conversationsPagination?.hasMore);
  compareString('projectConversationList.conversations.fetch.status', 200, conversationsFetch?.status);
  compareString('projectConversationList.conversations.fetch.method', 'GET', conversationsFetch?.method);
  compareString('projectConversationList.conversations.responseBody.limit', 30, conversationsFetch?.responseBody?.pagination?.limit);
  compareString('projectConversationList.conversations.responseBody.offset', 0, conversationsFetch?.responseBody?.pagination?.offset);
  compareString('projectConversationList.conversations.responseBody.total', 1, conversationsFetch?.responseBody?.pagination?.total);
  compareString('projectConversationList.conversations.responseBody.hasMore', false, conversationsFetch?.responseBody?.pagination?.has_more);
  compareString('projectConversationList.conversations.responseBody.rows', 1, conversationsFetch?.responseBody?.data?.length);
  compareJson('projectConversationList.conversations.row.keys', expectedConversationRowKeys, Object.keys(conversationsResponseRow ?? {}).sort());
  compareString('projectConversationList.conversations.row.id', seeded?.conversationId, conversationsResponseRow?.uuid);
  compareString('projectConversationList.conversations.row.projectId', seeded?.projectId, conversationsResponseRow?.project_uuid);
  compareString('projectConversationList.conversations.row.title', seeded?.title, conversationsResponseRow?.name);
  compareString('projectConversationList.conversations.row.model', 'claude-opus-4-8', conversationsResponseRow?.model);
  compareString('projectConversationList.conversations.row.isTemporary', false, conversationsResponseRow?.is_temporary);
  compareString('projectConversationList.conversations.row.starred', false, conversationsResponseRow?.is_starred);
  compareString('projectConversationList.conversations.row.previewPresent', true, normalizedUiText(conversationsResponseRow?.summary).length > 0);
  compareString('projectConversationList.conversations.row.currentLeafPresent', true, normalizedUiText(conversationsResponseRow?.current_leaf_message_uuid).length > 0);
  compareString('projectConversationList.conversations.row.updatedAtPresent', true, normalizedUiText(conversationsResponseRow?.updated_at).length > 0);

  compareString('projectConversationList.emptyState.absent', false, conversationList.emptyStatePresent);
  compareString('projectConversationList.rowCount.nonEmpty', true, conversationList.rowCount >= 1);
  compareString('projectConversationList.panel.includesTitle', true, normalizedUiText(conversationList.panelText).includes(normalizedUiText(seeded?.title)));
  compareString('projectConversationList.row.tag', 'button', row?.tag);
  compareString('projectConversationList.row.role', null, row?.role);
  compareString('projectConversationList.row.ariaLabel', null, row?.ariaLabel);
  compareString('projectConversationList.row.disabled', false, row?.disabled);
  compareString('projectConversationList.row.includesTitle', true, normalizedUiText(row?.text).includes(normalizedUiText(seeded?.title)));

  compareString('projectConversationList.rowBinding.id', seeded?.conversationId, conversationRow?.id);
  compareString('projectConversationList.rowBinding.projectId', seeded?.projectId, conversationRow?.projectId);
  compareString('projectConversationList.rowBinding.title', seeded?.title, conversationRow?.title);
  compareString('projectConversationList.rowBinding.model', 'claude-opus-4-8', conversationRow?.model);
  compareString('projectConversationList.rowBinding.isTemporary', false, conversationRow?.isTemporary);
  compareString('projectConversationList.rowBinding.starred', false, conversationRow?.starred);
  compareString('projectConversationList.rowBinding.previewPresent', true, normalizedUiText(conversationRow?.preview).length > 0);
  compareString('projectConversationList.rowBinding.currentLeafPresent', true, normalizedUiText(conversationRow?.currentLeafMessageUuid).length > 0);
  compareString('projectConversationList.rowBinding.updatedAtPresent', true, normalizedUiText(conversationRow?.updatedAt).length > 0);
  compareJson('projectConversationList.rowBinding.keys', expectedConversationRowKeys, conversationRow?.keys);
  compareString('projectConversationList.rowBinding.matchesResponse.id', conversationsResponseRow?.uuid, conversationRow?.id);
  compareString('projectConversationList.rowBinding.matchesResponse.projectId', conversationsResponseRow?.project_uuid, conversationRow?.projectId);
  compareString('projectConversationList.rowBinding.matchesResponse.title', conversationsResponseRow?.name, conversationRow?.title);
  compareString('projectConversationList.rowBinding.matchesResponse.preview', conversationsResponseRow?.summary, conversationRow?.preview);
  compareString('projectConversationList.rowBinding.matchesResponse.model', conversationsResponseRow?.model, conversationRow?.model);
  compareString('projectConversationList.rowBinding.matchesResponse.starred', conversationsResponseRow?.is_starred, conversationRow?.starred);
  compareString(
    'projectConversationList.rowBinding.matchesResponse.currentLeaf',
    conversationsResponseRow?.current_leaf_message_uuid,
    conversationRow?.currentLeafMessageUuid,
  );
  compareString('projectConversationList.rowBinding.matchesResponse.updatedAt', conversationsResponseRow?.updated_at, conversationRow?.updatedAt);

  compareString('projectConversationList.click.routed', true, conversationList.routedToSeededConversation);
  compareString('projectConversationList.click.location', `/chat/${seeded?.conversationId}`, conversationList.locationAfterClick);
  compareString('projectConversationList.click.detailFetch.status', 200, detailFetch?.status);
  compareString('projectConversationList.click.detailFetch.path', true, detailFetch?.path?.includes(`/chat_conversations/${seeded?.conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=eventual`));
  compareString('projectConversationList.click.detailFetch.shapeType', 'object', detailFetch?.responseBodyShape?.type);
  compareJson('projectConversationList.click.detailFetch.shapeKeys', expectedDetailKeys, detailFetch?.responseBodyShape?.keys);
  compareString('projectConversationList.click.detailFetch.uuid', seeded?.conversationId, detailBody?.uuid);
  compareString('projectConversationList.click.detailFetch.name', seeded?.title, detailBody?.name);
  compareString('projectConversationList.click.detailFetch.summary', conversationRow?.preview, detailBody?.summary);
  compareString('projectConversationList.click.detailFetch.model', conversationRow?.model, detailBody?.model);
  compareString('projectConversationList.click.detailFetch.projectUuid', seeded?.projectId, detailBody?.project_uuid);
  compareString('projectConversationList.click.detailFetch.platform', 'claude_web', detailBody?.platform);
  compareString('projectConversationList.click.detailFetch.isStarred', false, detailBody?.is_starred);
  compareString('projectConversationList.click.detailFetch.isTemporary', false, detailBody?.is_temporary);
  compareString('projectConversationList.click.detailFetch.wiggle', false, detailBody?.is_wiggle_enabled);
  compareString('projectConversationList.click.detailFetch.effectiveThinking', 'off', detailBody?.effective_thinking_mode);
  compareJson('projectConversationList.click.detailFetch.settingsKeys', expectedSettingsKeys, Object.keys(detailBody?.settings ?? {}).sort());
  compareString('projectConversationList.click.detailFetch.settings.webSearch', true, detailBody?.settings?.enabled_web_search);
  compareString('projectConversationList.click.detailFetch.settings.toolSearchMode', 'auto', detailBody?.settings?.tool_search_mode);
  compareString('projectConversationList.click.detailFetch.settings.thinkingMode', 'off', detailBody?.settings?.thinking_mode);
  compareString('projectConversationList.click.detailFetch.settings.effortLevel', 'max', detailBody?.settings?.effort_level);
  compareString('projectConversationList.click.detailFetch.messages', 2, detailBody?.chat_messages?.length);
  compareJson('projectConversationList.click.detailFetch.human.keys', expectedHumanMessageKeys, Object.keys(humanMessage ?? {}).sort());
  compareJson('projectConversationList.click.detailFetch.assistant.keys', expectedAssistantMessageKeys, Object.keys(assistantMessage ?? {}).sort());
  compareString('projectConversationList.click.detailFetch.firstSender', 'human', humanMessage?.sender);
  compareString('projectConversationList.click.detailFetch.secondSender', 'assistant', assistantMessage?.sender);
  compareString('projectConversationList.click.detailFetch.human.index', 0, humanMessage?.index);
  compareString('projectConversationList.click.detailFetch.assistant.index', 1, assistantMessage?.index);
  compareString('projectConversationList.click.detailFetch.human.status', 'complete', humanMessage?.status);
  compareString('projectConversationList.click.detailFetch.assistant.status', 'complete', assistantMessage?.status);
  compareString('projectConversationList.click.detailFetch.human.parent', '00000000-0000-4000-8000-000000000000', humanMessage?.parent_message_uuid);
  compareString('projectConversationList.click.detailFetch.assistant.parent', humanMessage?.uuid, assistantMessage?.parent_message_uuid);
  compareString('projectConversationList.click.detailFetch.human.privacy.training', false, humanMessage?.privacy?.dataTrainingEnabled);
  compareString('projectConversationList.click.detailFetch.human.privacy.retentionDays', 30, humanMessage?.privacy?.retentionDays);
  compareString('projectConversationList.click.detailFetch.human.contentType', 'text', humanMessage?.content?.[0]?.type);
  compareJson('projectConversationList.click.detailFetch.assistant.contentTypes', ['text', 'message_delta', 'message_limit'], (assistantMessage?.content ?? []).map((part) => part?.type));
  compareString('projectConversationList.click.detailFetch.assistant.stopReason', 'end_turn', assistantMessage?.stop_reason);
  compareString('projectConversationList.click.detailFetch.assistant.deltaStopReason', 'end_turn', assistantMessage?.content?.[1]?.stop_reason);
  compareJson('projectConversationList.click.detailFetch.assistant.messageLimit.keys', expectedMessageLimitKeys, Object.keys(assistantMessage?.message_limit ?? {}).sort());
  compareString('projectConversationList.click.detailFetch.assistant.messageLimit.model', 'session', assistantMessage?.message_limit?.representativeClaim);
  compareString('projectConversationList.click.detailFetch.assistant.messageLimit.resolved', 'ok', assistantMessage?.message_limit?.resolved?.status);
  compareString('projectConversationList.click.detailFetch.assistant.versionCount', 1, assistantMessage?.versions?.length);
  compareString('projectConversationList.click.detailFetch.assistant.versionModel', 'claude-opus-4-8', assistantMessage?.versions?.[0]?.model);
  compareString('projectConversationList.click.detailFetch.leafMessage', assistantMessage?.uuid, detailBody?.current_leaf_message_uuid);
}

function findActionDialogControl(officialControl, localControls) {
  if (officialControl.aria) {
    const byAria = localControls.find((control) => control.ariaLabel === officialControl.aria);
    if (byAria) return byAria;
  }

  const expectedText = normalizedUiText(officialControl.text);
  if (expectedText) {
    const byText = localControls.find((control) => normalizedUiText(control.text) === expectedText);
    if (byText) return byText;
  }

  if (officialControl.tag === 'input') return localControls.find((control) => control.tag === 'input');
  if (officialControl.tag === 'textarea') return localControls.find((control) => control.tag === 'textarea');
  return localControls.find((control) => control.tag === officialControl.tag);
}

function actionControlLabel(control) {
  const text = normalizedUiText(control.text);
  const aria = normalizedUiText(control.aria);
  const fallback = text || aria || control.tag || 'control';
  return fallback.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'control';
}

function officialSearchControl(predicate) {
  return (officialSearchEmpty.state?.controls ?? []).find(predicate);
}

function officialChromeProjectsControl(predicate) {
  return (officialChromeProjectsDom.controls ?? []).find(predicate);
}

function officialChromeProjectsHeading() {
  return (officialChromeProjectsDom.headings ?? []).find((heading) => heading.text === 'Projects' && heading.width > 0);
}

function hasProjectsSearchBackendRequest() {
  return (localSummary.checkedBackendRequests ?? []).some((request) => {
    const pathValue = String(request.path ?? '');
    return (
      (request.status == null || request.status === 200) &&
      request.category === 'projects-route' &&
      pathValue.includes('/projects_v2?') &&
      pathValue.includes('searchQuery=zz-project-empty-local') &&
      pathValue.includes('is_archived=false')
    );
  });
}

function checkOfficialLiveProjectsVisualBoundary() {
  compareString('officialLiveProjects.action.id', 'official-live-projects-cloudflare-blocked', officialLiveProjectsAction.id);
  compareString('officialLiveProjects.action.surface', 'projects', officialLiveProjectsAction.surface);
  compareString('officialLiveProjects.action.route', '/projects', officialLiveProjectsAction.route);
  compareString('officialLiveProjects.action.source', 'official-live-shape-only', officialLiveProjectsAction.source);
  compareString('officialLiveProjects.action.safety.credentialValuesPersisted', false, officialLiveProjectsAction.safety?.credentialValuesPersisted);
  compareString('officialLiveProjects.action.safety.browserProfileDataPersisted', false, officialLiveProjectsAction.safety?.browserProfileDataPersisted);
  compareString('officialLiveProjects.action.safety.requestBodiesPersisted', false, officialLiveProjectsAction.safety?.requestBodiesPersisted);
  compareString('officialLiveProjects.action.safety.responseBodiesPersisted', false, officialLiveProjectsAction.safety?.responseBodiesPersisted);
  compareString('officialLiveProjects.action.safety.browserStorageRead', false, officialLiveProjectsAction.safety?.browserStorageRead);
  compareString(
    'officialLiveProjects.action.safety.cloudflareDynamicValuesPersisted',
    false,
    officialLiveProjectsAction.safety?.cloudflareDynamicValuesPersisted,
  );

  compareString('officialLiveProjects.dom.source', 'official-live-shape-only', officialLiveProjectsDom.source);
  compareString('officialLiveProjects.dom.blocker', 'cloudflare_challenge_or_login_gate', officialLiveProjectsDom.blocker);
  compareString('officialLiveProjects.dom.title', 'Just a moment...', officialLiveProjectsDom.title);
  compareString('officialLiveProjects.dom.urlPath', '/login', officialLiveProjectsDom.urlPath);
  compareString('officialLiveProjects.dom.heading.title.text', 'claude.ai', officialLiveProjectsDom.headings?.[0]?.text);
  compareString(
    'officialLiveProjects.dom.heading.security.text',
    'Performing security verification',
    officialLiveProjectsDom.headings?.[1]?.text,
  );
  compareString('officialLiveProjects.dom.heading.title.fontSize', '40px', officialLiveProjectsDom.headings?.[0]?.style?.fontSize);
  compareString('officialLiveProjects.dom.heading.title.fontWeight', '600', officialLiveProjectsDom.headings?.[0]?.style?.fontWeight);
  compareString('officialLiveProjects.dom.heading.security.fontSize', '24px', officialLiveProjectsDom.headings?.[1]?.style?.fontSize);
  compareString('officialLiveProjects.dom.heading.security.fontWeight', '600', officialLiveProjectsDom.headings?.[1]?.style?.fontWeight);
  compareString('officialLiveProjects.dom.cloudflareLink.text', 'Cloudflare', officialLiveProjectsDom.controls?.[1]?.text);
  compareString('officialLiveProjects.dom.cloudflareLink.fontSize', '12px', officialLiveProjectsDom.controls?.[1]?.style?.fontSize);
  compareString('officialLiveProjects.dom.cloudflareLink.color', 'rgb(0, 0, 238)', officialLiveProjectsDom.controls?.[1]?.style?.color);
  compareString('officialLiveProjects.dom.privacyLink.text', 'Privacy', officialLiveProjectsDom.controls?.[2]?.text);

  compareString('officialLiveProjects.layout.source', 'official-live-shape-only', officialLiveProjectsLayout.source);
  compareNumber('officialLiveProjects.layout.viewport.width', 1280, officialLiveProjectsLayout.viewport?.width, 0);
  compareNumber('officialLiveProjects.layout.viewport.height', 720, officialLiveProjectsLayout.viewport?.height, 0);
  compareNumber('officialLiveProjects.layout.body.width', 1280, officialLiveProjectsLayout.body?.w, 0);
  compareNumber('officialLiveProjects.layout.body.height', 720, officialLiveProjectsLayout.body?.h, 0);
  compareRect('officialLiveProjects.layout.heading.title.rect', { x: 248, y: 128, w: 160, h: 50 }, officialLiveProjectsLayout.headingRects?.[0]?.rect, [
    'x',
    'y',
    'w',
    'h',
  ]);
  compareRect(
    'officialLiveProjects.layout.heading.security.rect',
    { x: 192, y: 186, w: 896, h: 30 },
    officialLiveProjectsLayout.headingRects?.[1]?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareRect('officialLiveProjects.layout.cloudflareLink.rect', { x: 663, y: 686, w: 54, h: 18 }, officialLiveProjectsLayout.controlRects?.[1]?.rect, [
    'x',
    'y',
    'w',
    'h',
  ]);

  compareAtLeast('officialLiveProjects.network.count', officialLiveProjectsNetwork.length, 20);
  compareString(
    'officialLiveProjects.network.sourceOnly',
    true,
    officialLiveProjectsNetwork.every((record) => record.source === 'official-live-shape-only'),
  );
  compareString(
    'officialLiveProjects.network.routeOrLoginProbe',
    true,
    officialLiveProjectsNetwork.some((record) => record.path === '/projects' || record.path === '/login'),
  );
  compareString(
    'officialLiveProjects.network.loginGate',
    true,
    officialLiveProjectsNetwork.some((record) => record.origin === 'https://claude.ai' && record.path === '/login' && record.status === 403),
  );
  compareString(
    'officialLiveProjects.network.cloudflareChallenge',
    true,
    officialLiveProjectsNetwork.some(
      (record) => record.blockedBy === 'cloudflare_challenge' && record.path === '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]',
    ),
  );
  compareString(
    'officialLiveProjects.network.noBodies',
    true,
    officialLiveProjectsNetwork.every((record) => record.bodyPersisted === false && !Object.hasOwn(record, 'requestBody') && !Object.hasOwn(record, 'responseBody')),
  );
  compareString(
    'officialLiveProjects.network.noCredentialOrProfileData',
    true,
    officialLiveProjectsNetwork.every(
      (record) =>
        record.credentialValuesPersisted === false &&
        record.browserProfileDataPersisted === false &&
        credentialHeaderNames(record.requestHeaderNames).length === 0 &&
        credentialHeaderNames(record.responseHeaderNames).length === 0,
    ),
  );
  compareString(
    'officialLiveProjects.network.redactedDynamicPaths',
    true,
    officialLiveProjectsNetwork.every((record) => !/[A-Za-z0-9_-]{80,}/.test(String(record.path ?? ''))),
  );
  compareString(
    'officialLiveProjects.network.noUnsafeAccountBoundaryPaths',
    true,
    officialLiveProjectsNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveProjectsRouteBoundaryVisual() {
  compareString('officialLiveProjectsRouteBoundary.action.id', 'official-live-projects-login-boundary-2026-06-23', officialLiveProjectsRouteBoundaryAction.id);
  compareString('officialLiveProjectsRouteBoundary.action.surface', 'projects', officialLiveProjectsRouteBoundaryAction.surface);
  compareString('officialLiveProjectsRouteBoundary.action.route', '/projects', officialLiveProjectsRouteBoundaryAction.route);
  compareString('officialLiveProjectsRouteBoundary.action.source', 'official-live-shape-only', officialLiveProjectsRouteBoundaryAction.source);
  compareString(
    'officialLiveProjectsRouteBoundary.action.safety.credentialValuesPersisted',
    false,
    officialLiveProjectsRouteBoundaryAction.safety?.credentialValuesPersisted,
  );
  compareString(
    'officialLiveProjectsRouteBoundary.action.safety.browserProfileDataPersisted',
    false,
    officialLiveProjectsRouteBoundaryAction.safety?.browserProfileDataPersisted,
  );
  compareString(
    'officialLiveProjectsRouteBoundary.action.safety.requestBodiesPersisted',
    false,
    officialLiveProjectsRouteBoundaryAction.safety?.requestBodiesPersisted,
  );
  compareString(
    'officialLiveProjectsRouteBoundary.action.safety.responseBodiesPersisted',
    false,
    officialLiveProjectsRouteBoundaryAction.safety?.responseBodiesPersisted,
  );
  compareString('officialLiveProjectsRouteBoundary.action.safety.browserStorageRead', false, officialLiveProjectsRouteBoundaryAction.safety?.browserStorageRead);

  compareString('officialLiveProjectsRouteBoundary.dom.source', 'official-live-shape-only', officialLiveProjectsRouteBoundaryDom.source);
  compareString('officialLiveProjectsRouteBoundary.dom.title', 'Projects - Claude', officialLiveProjectsRouteBoundaryDom.title);
  compareString('officialLiveProjectsRouteBoundary.dom.urlPath', '/projects', officialLiveProjectsRouteBoundaryDom.urlPath);
  compareString('officialLiveProjectsRouteBoundary.dom.headings.empty', 0, officialLiveProjectsRouteBoundaryDom.headings?.length);

  const expectedControls = [
    { aria: 'Home', tag: 'a', rect: { x: 16, y: 14, w: 68, h: 20 }, color: 'rgb(11, 11, 11)', backgroundColor: 'rgba(0, 0, 0, 0)', fontSize: '14px', fontWeight: '400', borderRadius: '0px' },
    { aria: 'Open sidebar', tag: 'button', rect: { x: 14, y: 8, w: 24, h: 24 }, color: 'rgb(82, 81, 78)', backgroundColor: 'rgba(0, 0, 0, 0)', fontSize: '13px', fontWeight: '550', borderRadius: '6px' },
    { aria: 'New chat', tag: 'a', rect: { x: 8, y: 56, w: 32, h: 32 }, color: 'rgb(55, 55, 52)', backgroundColor: 'rgba(0, 0, 0, 0)', fontSize: '12px', fontWeight: '430', borderRadius: '9px' },
    { aria: 'Chats', tag: 'a', rect: { x: 8, y: 105, w: 32, h: 32 }, color: 'rgb(55, 55, 52)', backgroundColor: 'rgba(0, 0, 0, 0)', fontSize: '12px', fontWeight: '430', borderRadius: '9px' },
    { aria: 'Projects', tag: 'a', rect: { x: 8, y: 138, w: 32, h: 32 }, color: 'rgb(18, 18, 18)', backgroundColor: 'rgb(239, 238, 235)', fontSize: '12px', fontWeight: '430', borderRadius: '9px' },
  ];

  compareString('officialLiveProjectsRouteBoundary.controls.count', expectedControls.length, officialLiveProjectsRouteBoundaryDom.controls?.length);
  for (const expectedControl of expectedControls) {
    const actualControl = officialLiveProjectsRouteBoundaryDom.controls?.find((control) => control.aria === expectedControl.aria);
    compareString(`officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.tag`, expectedControl.tag, actualControl?.tag);
    compareRect(`officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.rect`, expectedControl.rect, actualControl?.rect, ['x', 'y', 'w', 'h']);
    compareString(`officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.color`, expectedControl.color, actualControl?.style?.color);
    compareString(
      `officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.backgroundColor`,
      expectedControl.backgroundColor,
      actualControl?.style?.backgroundColor,
    );
    compareString(`officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.fontSize`, expectedControl.fontSize, actualControl?.style?.fontSize);
    compareString(`officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.fontWeight`, expectedControl.fontWeight, actualControl?.style?.fontWeight);
    compareString(
      `officialLiveProjectsRouteBoundary.control.${expectedControl.aria}.borderRadius`,
      expectedControl.borderRadius,
      actualControl?.style?.borderRadius,
    );
  }

  compareString('officialLiveProjectsRouteBoundary.layout.source', 'official-live-shape-only', officialLiveProjectsRouteBoundaryLayout.source);
  compareNumber('officialLiveProjectsRouteBoundary.layout.viewport.width', 1280, officialLiveProjectsRouteBoundaryLayout.viewport?.width, 0);
  compareNumber('officialLiveProjectsRouteBoundary.layout.viewport.height', 720, officialLiveProjectsRouteBoundaryLayout.viewport?.height, 0);
  compareNumber('officialLiveProjectsRouteBoundary.layout.body.width', 1280, officialLiveProjectsRouteBoundaryLayout.body?.w, 0);
  compareNumber('officialLiveProjectsRouteBoundary.layout.body.height', 720, officialLiveProjectsRouteBoundaryLayout.body?.h, 0);
  compareString('officialLiveProjectsRouteBoundary.layout.controls.count', expectedControls.length, officialLiveProjectsRouteBoundaryLayout.controlRects?.length);

  compareAtLeast('officialLiveProjectsRouteBoundary.network.count', officialLiveProjectsRouteBoundaryNetwork.length, 5);
  compareString(
    'officialLiveProjectsRouteBoundary.network.sourceOnly',
    true,
    officialLiveProjectsRouteBoundaryNetwork.every((record) => record.source === 'official-live-shape-only'),
  );
  compareString(
    'officialLiveProjectsRouteBoundary.network.routeProbe',
    true,
    officialLiveProjectsRouteBoundaryNetwork.some((record) => record.origin === 'https://claude.ai' && record.path === '/projects'),
  );
  compareString(
    'officialLiveProjectsRouteBoundary.network.bootstrapShape',
    true,
    officialLiveProjectsRouteBoundaryNetwork.some((record) => record.origin === 'https://claude.ai' && record.path === '/edge-api/bootstrap'),
  );
  compareString(
    'officialLiveProjectsRouteBoundary.network.noBodies',
    true,
    officialLiveProjectsRouteBoundaryNetwork.every(
      (record) => record.bodyPersisted === false && !Object.hasOwn(record, 'requestBody') && !Object.hasOwn(record, 'responseBody'),
    ),
  );
  compareString(
    'officialLiveProjectsRouteBoundary.network.noCredentialOrProfileData',
    true,
    officialLiveProjectsRouteBoundaryNetwork.every(
      (record) =>
        record.credentialValuesPersisted === false &&
        record.browserProfileDataPersisted === false &&
        credentialHeaderNames(record.requestHeaderNames).length === 0 &&
        credentialHeaderNames(record.responseHeaderNames).length === 0,
    ),
  );
  compareString(
    'officialLiveProjectsRouteBoundary.network.noUnsafeAccountBoundaryPaths',
    true,
    officialLiveProjectsRouteBoundaryNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveProjectsChromeInteractionsVisual() {
  compareString('officialLiveProjectsChromeInteractions.action.id', 'official-live-projects-chrome-interactions-2026-06-23', officialLiveProjectsChromeInteractionsAction.id);
  compareString('officialLiveProjectsChromeInteractions.action.browser', 'google-chrome-extension', officialLiveProjectsChromeInteractionsAction.browser);
  compareString(
    'officialLiveProjectsChromeInteractions.action.captureMode',
    'authenticated-non-mutating-interaction-shape-only',
    officialLiveProjectsChromeInteractionsAction.captureMode,
  );
  compareString('officialLiveProjectsChromeInteractions.action.route', '/projects', officialLiveProjectsChromeInteractionsAction.route);
  compareString(
    'officialLiveProjectsChromeInteractions.action.safety.noOfficialMutations',
    false,
    officialLiveProjectsChromeInteractionsAction.safety?.mutatingOfficialRequestsSubmitted,
  );
  compareString(
    'officialLiveProjectsChromeInteractions.action.safety.noBrowserStorageRead',
    false,
    officialLiveProjectsChromeInteractionsAction.safety?.browserStorageRead,
  );

  const interactions = officialLiveProjectsChromeInteractionsDom.interactions ?? {};
  const controlsFor = (name) => interactions[name]?.controls ?? [];
  const textFor = (control) => normalizedUiText(control?.text);
  const visibleTextsFor = (name, predicate = () => true) => controlsFor(name).filter(predicate).map(textFor);
  const sortMenuItems = visibleTextsFor('sortMenuOpen', (control) => control.role === 'menuitemradio');
  const rowMenuItems = visibleTextsFor('rowMenuOpen', (control) => control.role === 'menuitem');
  const rowMenuItemControls = controlsFor('rowMenuOpen').filter((control) => control.role === 'menuitem');
  const rowMenuOpenTrigger = controlsFor('rowMenuOpen').find(
    (control) => typeof control.aria === 'string' && control.aria.startsWith('More options for ') && control.ariaExpanded === 'true',
  );
  const rowMenuContainer = interactions.rowMenuOpen?.menus?.find((menu) => menu.role === 'menu');
  const dialogText = [
    ...visibleTextsFor('newProjectDialogOpen'),
    ...(interactions.newProjectDialogOpen?.headings ?? []).map((heading) => normalizedUiText(heading.text)),
    ...(interactions.newProjectDialogOpen?.dialogs ?? []).map((dialog) => normalizedUiText(dialog.text)),
    ...(interactions.newProjectDialogOpen?.inputs ?? []).map((input) => normalizedUiText(input.placeholder)),
  ].join(' ');
  const searchControl = controlsFor('searchResearch').find((control) => control.aria === 'Search projects');
  const domTextSafety = officialAuthenticatedDomTextSafety(officialLiveProjectsChromeInteractionsDom);

  compareString('officialLiveProjectsChromeInteractions.dom.title', 'Projects - Claude', officialLiveProjectsChromeInteractionsDom.title);
  compareString('officialLiveProjectsChromeInteractions.dom.urlPath', '/projects', officialLiveProjectsChromeInteractionsDom.urlPath);
  compareString('officialLiveProjectsChromeInteractions.dom.safeTextFields', 0, domTextSafety.unsafeCount);
  compareString('officialLiveProjectsChromeInteractions.dom.noCjkTextFields', 0, domTextSafety.cjkCount);
  compareString('officialLiveProjectsChromeInteractions.dom.noEmailTextFields', 0, domTextSafety.emailCount);
  compareString('officialLiveProjectsChromeInteractions.dom.noChatUuidTextFields', 0, domTextSafety.chatUuidCount);
  compareAtLeast('officialLiveProjectsChromeInteractions.dom.redactedTextFields', domTextSafety.redactedCount, 1);
  compareString('officialLiveProjectsChromeInteractions.dom.snapshots.sortMenuOpen', true, Boolean(interactions.sortMenuOpen));
  compareString('officialLiveProjectsChromeInteractions.dom.snapshots.newProjectDialogOpen', true, Boolean(interactions.newProjectDialogOpen));
  compareString('officialLiveProjectsChromeInteractions.dom.snapshots.rowMenuOpen', true, Boolean(interactions.rowMenuOpen));
  compareJson('officialLiveProjectsChromeInteractions.dom.sortMenu.options', ['Last updated', 'Date created'], [
    sortMenuItems.find((text) => text.includes('Last updated'))?.replace(/\s+/g, ' ').trim().replace(/\uFE3B/g, '') ?? '',
    sortMenuItems.find((text) => text === 'Date created') ?? '',
  ]);
  compareString('officialLiveProjectsChromeInteractions.dom.sortMenu.noNameOption', false, sortMenuItems.includes('Name'));
  compareString(
    'officialLiveProjectsChromeInteractions.dom.sortSelected.dateCreated',
    true,
    controlsFor('sortDateCreatedSelected').some(
      (control) =>
        control.aria === 'Sort projects' &&
        control.ariaExpanded === 'false' &&
        control.tag === 'button' &&
        textFor(control) === 'Date created',
    ),
  );
  compareString(
    'officialLiveProjectsChromeInteractions.dom.sortSelected.lastUpdated',
    true,
    controlsFor('sortLastUpdatedRestored').some(
      (control) =>
        control.aria === 'Sort projects' &&
        control.ariaExpanded === 'false' &&
        control.tag === 'button' &&
        textFor(control) === 'Last updated',
    ),
  );
  compareString('officialLiveProjectsChromeInteractions.dom.searchControl.role', 'searchbox', searchControl?.role);
  compareString('officialLiveProjectsChromeInteractions.dom.searchControl.placeholder', 'Search projects...', searchControl?.placeholder);
  for (const snippet of ['Create a project', 'What are you working on?', 'What are you trying to achieve?', 'Cancel', 'Create project']) {
    compareString(`officialLiveProjectsChromeInteractions.dom.newProjectDialog.${snippet}`, true, dialogText.includes(snippet));
  }
  compareString('officialLiveProjectsChromeInteractions.dom.rowMenu.itemCount', 4, rowMenuItems.length);
  compareString('officialLiveProjectsChromeInteractions.dom.rowMenu.triggerExpanded', true, Boolean(rowMenuOpenTrigger));
  compareString('officialLiveProjectsChromeInteractions.dom.rowMenu.containerShape', true, rowMenuContainer?.rect?.h > 140 && rowMenuContainer?.rect?.w > 120);
  compareString(
    'officialLiveProjectsChromeInteractions.dom.rowMenu.itemShape',
    true,
    rowMenuItemControls.every((control) => control.tag === 'div' && control.rect?.h === 32 && control.style?.borderRadius === '8px'),
  );
  compareString('officialLiveProjectsChromeInteractions.dom.rowMenu.dangerColor', 'rgb(142, 38, 38)', rowMenuItemControls.at(-1)?.style?.color);

  const anchors = officialLiveProjectsChromeInteractionsLayout.interactionAnchors ?? {};
  compareNumber('officialLiveProjectsChromeInteractions.layout.viewport.width', 1707, officialLiveProjectsChromeInteractionsLayout.viewport?.width, 0);
  compareNumber('officialLiveProjectsChromeInteractions.layout.viewport.height', 876, officialLiveProjectsChromeInteractionsLayout.viewport?.height, 0);
  compareRect(
    'officialLiveProjectsChromeInteractions.layout.sortMenu.rect',
    { x: 1135.33, y: 102, w: 154.89, h: 72 },
    anchors.sortMenu,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsChromeInteractions.layout.newProjectDialog.rect',
    { x: 598.87, y: 269.44, w: 509.6, h: 337.12 },
    anchors.newProjectDialog,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsChromeInteractions.layout.rowMenu.rect',
    { x: 838.67, y: 238, w: 129.8, h: 145 },
    anchors.rowMenu,
    ['x', 'y', 'w', 'h'],
  );

  compareAtLeast('officialLiveProjectsChromeInteractions.network.count', officialLiveProjectsChromeInteractionsNetwork.length, 5);
  compareString(
    'officialLiveProjectsChromeInteractions.network.createdAtSortObserved',
    true,
    officialLiveProjectsChromeInteractionsNetwork.some(
      (record) => record.path === '/api/organizations/:organization_uuid/projects_v2' && record.query?.order_by === 'created_at',
    ),
  );
  compareString(
    'officialLiveProjectsChromeInteractions.network.noBodies',
    true,
    officialLiveProjectsChromeInteractionsNetwork.every(
      (record) => record.bodyPersisted === false && !Object.hasOwn(record, 'requestBody') && !Object.hasOwn(record, 'responseBody'),
    ),
  );
  compareString(
    'officialLiveProjectsChromeInteractions.network.noCredentialOrProfileData',
    true,
    officialLiveProjectsChromeInteractionsNetwork.every(
      (record) =>
        record.credentialValuesPersisted === false &&
        record.browserProfileDataPersisted === false &&
        credentialHeaderNames(record.requestHeaderNames).length === 0 &&
        credentialHeaderNames(record.responseHeaderNames).length === 0,
    ),
  );
  compareString(
    'officialLiveProjectsChromeInteractions.network.noUnsafeAccountBoundaryPaths',
    true,
    officialLiveProjectsChromeInteractionsNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveProjectsDetailInteractionsChromeVisual() {
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.action.id',
    'official-live-projects-detail-interactions-chrome-2026-06-23',
    officialLiveProjectsDetailInteractionsChromeAction.id,
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.action.captureMode',
    'authenticated-project-detail-non-mutating-interactions-shape-only',
    officialLiveProjectsDetailInteractionsChromeAction.captureMode,
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.action.safety.noUserMutations',
    false,
    officialLiveProjectsDetailInteractionsChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.action.safety.noScreenshot',
    false,
    officialLiveProjectsDetailInteractionsChromeAction.safety?.screenshotPersisted,
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.dom.safeTextFields',
    0,
    officialAuthenticatedDomTextSafety(officialLiveProjectsDetailInteractionsChromeDom).unsafeCount,
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.dom.noCjkTextFields',
    0,
    officialAuthenticatedDomTextSafety(officialLiveProjectsDetailInteractionsChromeDom).cjkCount,
  );

  const anchors = officialLiveProjectsDetailInteractionsChromeLayout.anchors ?? {};
  const actionItems = anchors.actionMenu?.items ?? [];
  compareNumber('officialLiveProjectsDetailInteractionsChrome.layout.viewport.width', 1707, officialLiveProjectsDetailInteractionsChromeLayout.viewport?.width, 0);
  compareNumber('officialLiveProjectsDetailInteractionsChrome.layout.viewport.height', 932, officialLiveProjectsDetailInteractionsChromeLayout.viewport?.height, 0);
  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.actionMenu.rect',
    { x: 932, y: 154, w: 129.8, h: 113 },
    anchors.actionMenu?.menu?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.layout.actionMenu.order',
    'Edit details,Archive,Delete',
    actionItems.map((item) => item.text).join(','),
  );
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.actionMenu.deleteColor', 'rgb(142, 38, 38)', actionItems.at(-1)?.style?.color);
  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.editDialog.rect',
    { x: 598.87, y: 289.6, w: 509.6, h: 352.8 },
    anchors.editDetailsDialog?.dialog?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.editDialog.nameInput',
    { x: 622.39, y: 369.96, w: 462.56, h: 31.36 },
    anchors.editDetailsDialog?.visibleFields?.find((field) => field.tag === 'input')?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.editDialog.descriptionTextarea',
    { x: 622.39, y: 438.56, w: 462.56, h: 133.28 },
    anchors.editDetailsDialog?.visibleFields?.find((field) => field.tag === 'textarea')?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.editDialog.cancelPresent', true, anchors.editDetailsDialog?.buttons?.some((button) => button.text === 'Cancel'));
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.editDialog.savePresent', true, anchors.editDetailsDialog?.buttons?.some((button) => button.text === 'Save'));

  compareString('officialLiveProjectsDetailInteractionsChrome.layout.archive.noConfirm', false, anchors.archiveConfirm?.confirmed);
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.archive.title', 'Archive project', anchors.archiveConfirm?.title);
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.archive.cancelPresent', true, anchors.archiveConfirm?.buttons?.some((button) => button.text === 'Cancel'));
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.archive.confirmButtonPresent', true, anchors.archiveConfirm?.buttons?.some((button) => button.text === 'Archive'));
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.delete.noConfirm', false, anchors.deleteConfirm?.confirmed);
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.delete.title', 'Delete project', anchors.deleteConfirm?.title);
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.delete.cancelPresent', true, anchors.deleteConfirm?.buttons?.some((button) => button.text === 'Cancel'));
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.delete.confirmButtonPresent', true, anchors.deleteConfirm?.buttons?.some((button) => button.text === 'Delete'));

  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.instructionsDialog.rect',
    { x: 500.87, y: 216.1, w: 705.6, h: 499.8 },
    anchors.instructionsDialog?.dialog?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailInteractionsChrome.layout.instructionsDialog.textarea',
    { x: 524.39, y: 316.06, w: 658.56, h: 313.6 },
    anchors.instructionsDialog?.fields?.find((field) => field.tag === 'textarea')?.rect,
    ['x', 'y', 'w', 'h'],
  );
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.instructionsDialog.cancelPresent', true, anchors.instructionsDialog?.buttons?.some((button) => button.text === 'Cancel'));
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.addFiles.entrypoint', 'Add files', anchors.addFilesEntrypoint?.entrypoint?.aria);
  compareString('officialLiveProjectsDetailInteractionsChrome.layout.addFiles.noUploadSubmitted', false, anchors.addFilesEntrypoint?.submittedUploadOrConnector);
  compareAtLeast('officialLiveProjectsDetailInteractionsChrome.network.count', officialLiveProjectsDetailInteractionsChromeNetwork.length, 100);
  compareString(
    'officialLiveProjectsDetailInteractionsChrome.network.noUnsafeAccountBoundaryPaths',
    true,
    officialLiveProjectsDetailInteractionsChromeNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveProjectsDetailModelMenuChromeVisual() {
  const menuItems = officialLiveProjectsDetailModelMenuChromeDom.menuItems ?? [];
  const anchors = officialLiveProjectsDetailModelMenuChromeLayout.anchors ?? {};
  const normalizedItemText = menuItems.map((item) => normalizedUiText(item.text));

  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.id',
    'official-live-projects-detail-model-menu-chrome-2026-06-24',
    officialLiveProjectsDetailModelMenuChromeAction.id,
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.captureMode',
    'authenticated-project-detail-model-menu-shape-only',
    officialLiveProjectsDetailModelMenuChromeAction.captureMode,
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.safety.noUserMutations',
    false,
    officialLiveProjectsDetailModelMenuChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.safety.noModelSelection',
    false,
    officialLiveProjectsDetailModelMenuChromeAction.safety?.officialModelSelectionSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.safety.noScreenshot',
    false,
    officialLiveProjectsDetailModelMenuChromeAction.safety?.screenshotPersisted,
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.action.safety.noBodies',
    false,
    officialLiveProjectsDetailModelMenuChromeAction.safety?.requestBodiesPersisted || officialLiveProjectsDetailModelMenuChromeAction.safety?.responseBodiesPersisted,
  );
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.origin', 'official-claude-ai', officialLiveProjectsDetailModelMenuChromeDom.origin);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.title', 'Claude', officialLiveProjectsDetailModelMenuChromeDom.title);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.urlPathShape', '/project/:project_uuid', officialLiveProjectsDetailModelMenuChromeDom.urlPathShape);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.modelButton.aria', 'Model: Opus 4.8 Max', officialLiveProjectsDetailModelMenuChromeDom.modelButton?.aria);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.modelButton.expanded', 'true', officialLiveProjectsDetailModelMenuChromeDom.modelButton?.ariaExpanded);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.modelButton.text', 'Opus 4.8 Max', normalizedUiText(officialLiveProjectsDetailModelMenuChromeDom.modelButton?.text));
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.menu.role', 'menu', officialLiveProjectsDetailModelMenuChromeDom.menu?.role);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.menu.background', 'rgb(255, 255, 255)', officialLiveProjectsDetailModelMenuChromeDom.menu?.style?.backgroundColor);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.menu.borderRadius', '12px', officialLiveProjectsDetailModelMenuChromeDom.menu?.style?.borderRadius);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.menu.fontSize', '14px', officialLiveProjectsDetailModelMenuChromeDom.menu?.style?.fontSize);
  compareString('officialLiveProjectsDetailModelMenuChrome.dom.menuItems.count', 6, menuItems.length);
  compareJson('officialLiveProjectsDetailModelMenuChrome.dom.menuItems.order', [
    'Fable 5Currently unavailableFor your toughest challenges',
    'Opus 4.8For complex tasks',
    'Sonnet 4.6Most efficient for everyday tasks',
    'Haiku 4.5Fastest for quick answers',
    'EffortMax',
    'More models',
  ], normalizedItemText);
  compareJson(
    'officialLiveProjectsDetailModelMenuChrome.dom.menuItems.roles',
    ['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitem', 'menuitem'],
    menuItems.map((item) => item.role),
  );
  compareJson(
    'officialLiveProjectsDetailModelMenuChrome.dom.menuItems.checked',
    ['false', 'true', 'false', 'false', null, null],
    menuItems.map((item) => item.ariaChecked ?? null),
  );
  compareJson(
    'officialLiveProjectsDetailModelMenuChrome.dom.menuItems.disabled',
    ['true', null, null, null, null, null],
    menuItems.map((item) => item.ariaDisabled ?? null),
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.dom.noRawProjectText',
    false,
    officialLiveProjectsDetailModelMenuChromeDom.rawProjectTitlePersisted ||
      officialLiveProjectsDetailModelMenuChromeDom.rawProjectIdentifierPersisted ||
      officialLiveProjectsDetailModelMenuChromeDom.rawVisibleProjectTextPersisted,
  );

  compareNumber('officialLiveProjectsDetailModelMenuChrome.layout.viewport.width', 1707, officialLiveProjectsDetailModelMenuChromeLayout.viewport?.width, 0);
  compareNumber('officialLiveProjectsDetailModelMenuChrome.layout.viewport.height', 876, officialLiveProjectsDetailModelMenuChromeLayout.viewport?.height, 0);
  compareRect(
    'officialLiveProjectsDetailModelMenuChrome.layout.modelButton',
    { x: 871.01, y: 274.66, w: 128.32, h: 32 },
    anchors.modelButton,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailModelMenuChrome.layout.modelMenu',
    { x: 729.33, y: 310.67, w: 269.84, h: 288 },
    anchors.modelMenu,
    ['x', 'y', 'w', 'h'],
  );
  for (const [index, item] of (anchors.menuItems ?? []).entries()) {
    compareRect(
      `officialLiveProjectsDetailModelMenuChrome.layout.menuItems.${index}`,
      index < 4
        ? { x: 733.33, y: 314.67 + index * 49.5, w: 261.84, h: 49.5 }
        : { x: 733.33, y: index === 4 ? 521.67 : 562.67, w: 261.84, h: 32 },
      item.rect,
      ['x', 'y', 'w', 'h'],
    );
  }

  compareAtLeast('officialLiveProjectsDetailModelMenuChrome.network.count', officialLiveProjectsDetailModelMenuChromeNetwork.length, 20);
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.network.noBodies',
    true,
    officialLiveProjectsDetailModelMenuChromeNetwork.every(
      (record) => record.bodyPersisted === false && !Object.hasOwn(record, 'requestBody') && !Object.hasOwn(record, 'responseBody'),
    ),
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.network.noHeaderValues',
    true,
    officialLiveProjectsDetailModelMenuChromeNetwork.every((record) => record.headerValuesPersisted === false),
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.network.noCredentialOrProfileValues',
    true,
    officialLiveProjectsDetailModelMenuChromeNetwork.every(
      (record) => record.credentialValuesPersisted === false && record.browserProfileDataPersisted === false,
    ),
  );
  compareString(
    'officialLiveProjectsDetailModelMenuChrome.network.noUnsafeMutatingBoundaryPaths',
    true,
    officialLiveProjectsDetailModelMenuChromeNetwork.every(
      (record) => !isUnsafeOfficialLivePath(record.path) || isAllowedOfficialModelMenuStartupRead(record),
    ),
  );
}

function checkOfficialLiveProjectsDetailEffortMenuChromeVisual() {
  const primaryItems = officialLiveProjectsDetailEffortMenuChromeDom.primaryMenuItems ?? [];
  const effortItems = officialLiveProjectsDetailEffortMenuChromeDom.effortSubmenuItems ?? [];
  const anchors = officialLiveProjectsDetailEffortMenuChromeLayout.anchors ?? {};

  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.id',
    'official-live-projects-detail-effort-menu-chrome-2026-06-24',
    officialLiveProjectsDetailEffortMenuChromeAction.id,
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.captureMode',
    'authenticated-project-detail-effort-submenu-shape-only',
    officialLiveProjectsDetailEffortMenuChromeAction.captureMode,
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.safety.noUserMutations',
    false,
    officialLiveProjectsDetailEffortMenuChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.safety.noModelSelection',
    false,
    officialLiveProjectsDetailEffortMenuChromeAction.safety?.officialModelSelectionSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.safety.noEffortSelection',
    false,
    officialLiveProjectsDetailEffortMenuChromeAction.safety?.officialEffortSelectionSubmitted,
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.action.safety.noScreenshot',
    false,
    officialLiveProjectsDetailEffortMenuChromeAction.safety?.screenshotPersisted,
  );
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.origin', 'official-claude-ai', officialLiveProjectsDetailEffortMenuChromeDom.origin);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.title', 'Claude', officialLiveProjectsDetailEffortMenuChromeDom.title);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.urlPathShape', '/project/:project_uuid', officialLiveProjectsDetailEffortMenuChromeDom.urlPathShape);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.modelButton.aria', 'Model: Opus 4.8 Max', officialLiveProjectsDetailEffortMenuChromeDom.modelButton?.aria);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.modelButton.expanded', 'true', officialLiveProjectsDetailEffortMenuChromeDom.modelButton?.ariaExpanded);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.primaryMenu.role', 'menu', officialLiveProjectsDetailEffortMenuChromeDom.primaryMenu?.role);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.primaryMenu.background', 'rgb(255, 255, 255)', officialLiveProjectsDetailEffortMenuChromeDom.primaryMenu?.style?.backgroundColor);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.primaryMenu.borderRadius', '12px', officialLiveProjectsDetailEffortMenuChromeDom.primaryMenu?.style?.borderRadius);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.primaryItems.count', 6, primaryItems.length);
  compareJson(
    'officialLiveProjectsDetailEffortMenuChrome.dom.primaryItems.order',
    [
      'Fable 5Currently unavailableFor your toughest challenges',
      'Opus 4.8For complex tasks',
      'Sonnet 4.6Most efficient for everyday tasks',
      'Haiku 4.5Fastest for quick answers',
      'EffortMax',
      'More models',
    ],
    primaryItems.map((item) => normalizedUiText(item.text)),
  );
  compareJson(
    'officialLiveProjectsDetailEffortMenuChrome.dom.primaryItems.expanded',
    [null, null, null, null, 'true', 'false'],
    primaryItems.map((item) => item.ariaExpanded ?? null),
  );
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.effortSubmenu.role', 'menu', officialLiveProjectsDetailEffortMenuChromeDom.effortSubmenu?.role);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.effortSubmenu.background', 'rgb(255, 255, 255)', officialLiveProjectsDetailEffortMenuChromeDom.effortSubmenu?.style?.backgroundColor);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.effortSubmenu.borderRadius', '12px', officialLiveProjectsDetailEffortMenuChromeDom.effortSubmenu?.style?.borderRadius);
  compareString('officialLiveProjectsDetailEffortMenuChrome.dom.effortItems.count', 6, effortItems.length);
  compareJson(
    'officialLiveProjectsDetailEffortMenuChrome.dom.effortItems.order',
    ['Low', 'Medium', 'HighDefault', 'Extra', 'Max', 'ThinkingCan think for more complex tasks'],
    effortItems.map((item) => normalizedUiText(item.text)),
  );
  compareJson(
    'officialLiveProjectsDetailEffortMenuChrome.dom.effortItems.roles',
    ['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitem'],
    effortItems.map((item) => item.role),
  );
  compareJson(
    'officialLiveProjectsDetailEffortMenuChrome.dom.effortItems.checked',
    ['false', 'false', 'false', 'false', 'true', null],
    effortItems.map((item) => item.ariaChecked ?? null),
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.dom.noRawProjectText',
    false,
    officialLiveProjectsDetailEffortMenuChromeDom.rawProjectTitlePersisted ||
      officialLiveProjectsDetailEffortMenuChromeDom.rawProjectIdentifierPersisted ||
      officialLiveProjectsDetailEffortMenuChromeDom.rawVisibleProjectTextPersisted,
  );

  compareNumber('officialLiveProjectsDetailEffortMenuChrome.layout.viewport.width', 1707, officialLiveProjectsDetailEffortMenuChromeLayout.viewport?.width, 0);
  compareNumber('officialLiveProjectsDetailEffortMenuChrome.layout.viewport.height', 876, officialLiveProjectsDetailEffortMenuChromeLayout.viewport?.height, 0);
  compareRect(
    'officialLiveProjectsDetailEffortMenuChrome.layout.modelButton',
    { x: 751.41, y: 274.66, w: 128.32, h: 32 },
    anchors.modelButton,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailEffortMenuChrome.layout.primaryMenu',
    { x: 610, y: 310.67, w: 269.84, h: 288 },
    anchors.primaryMenu,
    ['x', 'y', 'w', 'h'],
  );
  compareRect(
    'officialLiveProjectsDetailEffortMenuChrome.layout.effortSubmenu',
    { x: 882, y: 284.67, w: 320, h: 269 },
    anchors.effortSubmenu,
    ['x', 'y', 'w', 'h'],
  );
  for (const [index, item] of (anchors.effortSubmenuItems ?? []).entries()) {
    compareRect(
      `officialLiveProjectsDetailEffortMenuChrome.layout.effortSubmenuItems.${index}`,
      index < 5
        ? { x: 886, y: 328.67 + index * 32, w: 312, h: 32 }
        : { x: 886, y: 497.67, w: 312, h: 52 },
      item.rect,
      ['x', 'y', 'w', 'h'],
    );
  }

  compareAtLeast('officialLiveProjectsDetailEffortMenuChrome.network.count', officialLiveProjectsDetailEffortMenuChromeNetwork.length, 40);
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.network.noBodies',
    true,
    officialLiveProjectsDetailEffortMenuChromeNetwork.every(
      (record) => record.bodyPersisted === false && record.bodyOmitted === true && !Object.hasOwn(record, 'requestBody') && !Object.hasOwn(record, 'responseBody'),
    ),
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.network.noHeaderValues',
    true,
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((record) => record.headerValuesPersisted === false),
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.network.noUnsafeMutatingBoundaryPaths',
    true,
    officialLiveProjectsDetailEffortMenuChromeNetwork.every(
      (record) => !isUnsafeOfficialLivePath(record.path) || isAllowedOfficialModelMenuStartupRead(record),
    ),
  );
  compareString(
    'officialLiveProjectsDetailEffortMenuChrome.network.noCloudflareDynamicPaths',
    true,
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((record) => !String(record.path ?? '').startsWith('/cdn-cgi/')),
  );
}

function checkSharedComposerSource() {
  const attachmentUploadSource =
    sourceSliceBetween(newChatSurfaceSource, 'attachmentUploads.map((upload) => {', 'footer={') ||
    sourceSliceBetween(newChatSurfaceSource, 'attachmentUploads.map((upload) => (', 'footer={');
  const chatModelButtonSource = sourceSliceBetween(
    newChatSurfaceSource,
    'data-testid="model-selector-dropdown"',
    '</button>',
  );
  const projectModelButtonSource = sourceSliceBetween(
    projectSurfacesSource,
    'className="aui-project-model-pill"',
    '</button>',
  );
  compareString('projects.source.sharedComposerComponent', true, sharedComposerSource.includes('function SharedClaudeComposer'));
  compareString('projects.source.sharedComposerChatVariant', true, newChatSurfaceSource.includes('variant="chat"'));
  compareString('projects.source.sharedComposerProjectVariant', true, projectSurfacesSource.includes('variant="project"'));
  compareString('projects.source.sharedComposerProjectPromptLabel', true, projectSurfacesSource.includes('ariaLabel={text.workspace.projectPromptLabel}'));
  compareString(
    'projects.source.sharedComposerSingleTextareaShortcut',
    1,
    countOccurrences(sharedComposerSource, 'data-aui-shortcut="composer"'),
  );
  compareString('projects.source.attachmentUpload.progressbarRole', true, attachmentUploadSource.includes('role="progressbar"'));
  compareString('projects.source.attachmentUpload.progressbarValueNow', true, attachmentUploadSource.includes('aria-valuenow='));
  compareString('projects.source.attachmentUpload.progressbarValueMin', true, attachmentUploadSource.includes('aria-valuemin={0}'));
  compareString('projects.source.attachmentUpload.progressbarValueMax', true, attachmentUploadSource.includes('aria-valuemax={100}'));
  compareString(
    'projects.source.attachmentUpload.liveRegion',
    true,
    attachmentUploadSource.includes("upload.status === 'error' ? 'alert'") &&
      attachmentUploadSource.includes("upload.status === 'uploading' ? undefined : 'status'") &&
      attachmentUploadSource.includes("aria-live={upload.status === 'error' ? 'assertive' : upload.status === 'uploading' ? undefined : 'polite'}") &&
      attachmentUploadSource.includes('aria-describedby={uploadStatusId}'),
  );
  compareString('projects.source.chatModelButton.hasPopupMenu', true, chatModelButtonSource.includes('aria-haspopup="menu"'));
  compareString('projects.source.chatModelButton.expandedState', true, chatModelButtonSource.includes("aria-expanded={activeMenu === 'model'}"));
  compareString('projects.source.projectModelButton.hasPopupMenu', true, projectModelButtonSource.includes('aria-haspopup="menu"'));
  compareString('projects.source.projectModelButton.expandedState', true, projectModelButtonSource.includes("aria-expanded={activeMenu === 'model'}"));
  compareString('projects.source.modelMenu.menuRole', true, modelMenuSource.includes('className="aui-popover aui-model-menu" role="menu"'));
  compareAtLeast('projects.source.modelMenu.radioRoles.count', countOccurrences(modelMenuSource, 'role="menuitemradio"'), 2);
  compareAtLeast(
    'projects.source.modelMenu.radioChecked.count',
    countOccurrences(modelMenuSource, 'aria-checked={settings.selectedModel === model.id}'),
    2,
  );
  compareString(
    'projects.source.modelMenu.morePanelNamed',
    true,
    modelMenuSource.includes('<KeyboardMenu className="aui-model-more-panel"') &&
      modelMenuSource.includes('aria-label={text.workspace.moreModels}') &&
      modelMenuSource.includes('onEscape={() => setMoreModelsOpen(false)}'),
  );
  compareJson(
    'projects.source.dialogControls.allNamed',
    [],
    collectUnnamedDialogControls(
      [
        assistantWorkspaceSource,
        projectSurfacesSource,
        customizeSurfacesSource,
        projectDirectoryDialogSource,
        projectCustomConnectorDialogSource,
      ].join('\n'),
    ),
  );
}

function compareWithinViewport(name, rect, width, height, options = {}) {
  compareAtLeast(`${name}.leftWithinViewport`, rect?.left, -1);
  compareAtLeast(`${name}.topWithinViewport`, rect?.top, -1);
  compareAtMost(`${name}.rightWithinViewport`, rect?.right, width + 1);
  if (options.bottom !== false) compareAtMost(`${name}.bottomWithinViewport`, rect?.bottom, height + 1);
  compareAtLeast(`${name}.positiveWidth`, rect?.width, 1);
  compareAtLeast(`${name}.positiveHeight`, rect?.height, 1);
}

function compareRect(name, expectedRect, actualRect, keys) {
  for (const key of keys) {
    compareNumber(`${name}.${key}`, numberValue(expectedRect?.[key]), numberValue(actualRect?.[key]), rectTolerance);
  }
}

function shiftProjectDetailMenuRect(rect) {
  return shiftRectX(rect, projectDetailWideMenuDeltaX);
}

function shiftProjectDetailVisualRect(rect) {
  return shiftRectX(rect, projectDetailVisualMetricsDeltaX);
}

function shiftRectX(rect, deltaX) {
  if (!rect) return rect;
  return {
    ...rect,
    x: numberValue(rect.x) + deltaX,
  };
}

function compareOfficialChromeRect(name, officialRect, localRect, options = {}) {
  const keys = options.keys ?? ['x', 'y', 'width', 'height'];
  const tolerance = options.tolerance ?? rectTolerance;
  const officialValues = {
    x: numberValue(officialRect?.x),
    y: numberValue(officialRect?.y),
    width: numberValue(officialRect?.w ?? officialRect?.width),
    height: numberValue(officialRect?.h ?? officialRect?.height),
  };
  const localValues = {
    x: numberValue(localRect?.x),
    y: numberValue(localRect?.y),
    width: numberValue(localRect?.width),
    height: numberValue(localRect?.height),
  };
  for (const key of keys) {
    compareNumber(`${name}.${key}`, officialValues[key], localValues[key], tolerance);
  }
}

function compareOfficialChromeControl(prefix, officialControl, localControl, options = {}) {
  compareString(`${prefix}.present`, true, Boolean(officialControl && localControl));
  if (!officialControl || !localControl) return;
  if (options.compareText) {
    compareString(`${prefix}.text`, normalizedUiText(officialControl.text), normalizedUiText(localControl.text));
  }
  if (options.localText) {
    compareString(`${prefix}.localText`, options.localText, normalizedUiText(localControl.text));
  }
  const rectMode = options.rect ?? 'full';
  if (rectMode === 'size') {
    compareOfficialChromeRect(`${prefix}.rect`, officialControl.rect, localControl.rect, {
      keys: ['width', 'height'],
      tolerance: options.rectTolerance ?? rectTolerance,
    });
  } else if (rectMode !== 'none') {
    compareOfficialChromeRect(`${prefix}.rect`, officialControl.rect, localControl.rect, {
      keys: options.rectKeys ?? ['x', 'y', 'width', 'height'],
      tolerance: options.rectTolerance ?? rectTolerance,
    });
  }
  if (officialControl.style?.color || options.expectedColor) compareString(`${prefix}.color`, options.expectedColor ?? officialControl.style.color, localControl.style?.color);
  if (officialControl.style?.backgroundColor || options.expectedBackgroundColor) {
    compareString(`${prefix}.backgroundColor`, options.expectedBackgroundColor ?? officialControl.style.backgroundColor, localControl.style?.backgroundColor);
  }
  if (officialControl.style?.borderRadius) compareStyleNumber(`${prefix}.borderRadius`, officialControl.style.borderRadius, localControl.style?.borderRadius, typographyTolerance);
  if (officialControl.style?.fontSize) compareStyleNumber(`${prefix}.fontSize`, officialControl.style.fontSize, localControl.style?.fontSize, typographyTolerance);
  if (officialControl.style?.fontWeight) compareStyleNumber(`${prefix}.fontWeight`, officialControl.style.fontWeight, localControl.style?.fontWeight, 1);
  if (officialControl.style?.lineHeight) compareStyleNumber(`${prefix}.lineHeight`, officialControl.style.lineHeight, localControl.style?.lineHeight, typographyTolerance);
}

function findLocalDialogControl(dialog, options) {
  return (dialog?.controls ?? []).find((control) => {
    if (options.tag && control.tag !== options.tag) return false;
    if (options.text && normalizedUiText(control.text) !== options.text) return false;
    return true;
  });
}

function isComparableOfficialText(text) {
  const normalized = normalizedUiText(text);
  return Boolean(normalized && !normalized.includes('[redacted official visible text]'));
}

function compareStyleNumber(name, expected, actual, tolerance) {
  compareNumber(name, numberValue(cssNumber(expected)), numberValue(cssNumber(actual)), tolerance);
}

function compareNumber(name, expected, actual, tolerance) {
  const delta = Number.isFinite(expected) && Number.isFinite(actual) ? round(actual - expected) : null;
  checks.push({
    name,
    ok: Number.isFinite(expected) && Number.isFinite(actual) && Math.abs(delta) <= tolerance,
    expected,
    actual,
    delta,
    tolerance,
  });
}

function compareString(name, expected, actual) {
  checks.push({
    name,
    ok: expected === actual,
    expected,
    actual,
  });
}

function compareJson(name, expected, actual) {
  checks.push({
    name,
    ok: JSON.stringify(expected) === JSON.stringify(actual),
    expected,
    actual,
  });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({
    name,
    ok: Number(actual) >= minimum,
    minimum,
    actual,
  });
}

function compareAtMost(name, actual, maximum) {
  checks.push({
    name,
    ok: Number(actual) <= maximum,
    maximum,
    actual,
  });
}

function checkProjectGitHubPickerLifecycle() {
  const github = localGithubMetrics;
  const fetchEvents = github.fetchEvents ?? [];
  const authEvents = fetchEvents.filter((event) => event.method === 'GET' && event.path?.endsWith('/sync/github/auth'));
  const repoEvents = fetchEvents.filter((event) => event.method === 'GET' && event.path?.endsWith('/sync/github/repos'));
  const projectRefreshEvents = fetchEvents.filter(
    (event) => event.method === 'GET' && event.path === `/api/organizations/00000000-0000-4000-8000-000000000000/projects/${projectId}`,
  );
  const syncCreate = fetchEvents.find(
    (event) => event.method === 'POST' && event.path?.endsWith(`/projects/${projectId}/syncs`) && event.requestBody?.sync_source_type === 'github',
  );
  const syncList = fetchEvents.find(
    (event) =>
      event.method === 'GET' &&
      event.path?.endsWith(`/projects/${projectId}/syncs?calculate_size=false`) &&
      Array.isArray(event.responseBody) &&
      event.responseBody.some((item) => item.uuid === syncCreate?.responseBody?.uuid && item.type === 'github'),
  );

  compareString('addContext.github.title', 'Add content from GitHub', github.title);
  compareString('addContext.github.subtitle', 'Select the files you would like to add to this project', github.subtitle);
  compareString('addContext.github.hasRepositoryCombobox', false, github.hasRepositoryCombobox);
  compareString('addContext.github.hasPasteUrlButton', true, github.hasPasteUrlButton);
  compareString('addContext.github.repositoryButton.text', 'Select a repository', normalizedUiText(github.repositoryButton?.text));
  compareString('addContext.github.repositoryButton.role', null, github.repositoryButton?.role);
  compareString('addContext.github.repositoryButton.expandedAfterPaste', 'false', github.repositoryButton?.ariaExpanded);
  compareString('addContext.github.pasteUrlButton.aria', 'Paste GitHub URL', github.pasteUrlButton?.ariaLabel);
  compareString('addContext.github.pasteUrlButton.expanded', 'true', github.pasteUrlButton?.ariaExpanded);
  compareString('addContext.github.repoMenu.items.count', 2, github.repoMenuItems?.length);
  compareString('addContext.github.repoMenu.first.text', 'No repositories connected', normalizedUiText(github.repoMenuItems?.[0]?.text));
  compareString('addContext.github.repoMenu.first.role', 'option', github.repoMenuItems?.[0]?.role);
  compareString('addContext.github.repoMenu.first.disabled', true, github.repoMenuItems?.[0]?.disabled);
  compareString('addContext.github.repoMenu.second.text', 'Paste repository URL instead', normalizedUiText(github.repoMenuItems?.[1]?.text));
  compareString('addContext.github.repoMenu.second.role', 'option', github.repoMenuItems?.[1]?.role);
  compareString('addContext.github.repoMenu.second.disabled', false, github.repoMenuItems?.[1]?.disabled);
  compareString('addContext.github.repoMenu.closedByPaste', true, github.repoMenuClosedByPaste);
  compareString('addContext.github.urlInput.aria', 'GitHub URL', github.urlInput?.ariaLabel);
  compareString('addContext.github.urlInput.placeholder', 'Paste a GitHub URL', github.urlInput?.placeholder);
  compareString('addContext.github.urlInput.value', 'https://github.com/anthropics/claude-code', github.urlInput?.value);
  compareString('addContext.github.emptyText', 'Add this repository to project sources', github.emptyText);
  compareString('addContext.github.emptyAfterUrl', 'Add this repository to project sources', github.emptyAfterUrl);

  compareString('addContext.github.capacity.detail', '1.9 MB available', github.capacity?.detail);
  compareString('addContext.github.capacity.label', '0% of capacity used', github.capacity?.label);
  compareString('addContext.github.capacity.dataset.knowledgeSize', '0', github.capacity?.dataset?.knowledgeSize);
  compareString('addContext.github.capacity.dataset.maxKnowledgeSize', '2000000', github.capacity?.dataset?.maxKnowledgeSize);
  compareString('addContext.github.capacity.dataset.projectKnowledgeSearchThreshold', '50000', github.capacity?.dataset?.projectKnowledgeSearchThreshold);
  compareString('addContext.github.capacity.dataset.projectKnowledgeSearchEnabled', 'true', github.capacity?.dataset?.projectKnowledgeSearchEnabled);
  compareString('addContext.github.capacity.dataset.overCapacity', 'false', github.capacity?.dataset?.overCapacity);

  compareString('addContext.github.authFetch.countAtLeast', true, authEvents.length >= 1);
  compareString('addContext.github.reposFetch.countAtLeast', true, repoEvents.length >= 1);
  compareString('addContext.github.projectRefresh.countAtLeast', true, projectRefreshEvents.length >= 1);
  compareJson('addContext.github.authFetch.shape', ['connected', 'provider', 'scopes'], authEvents[0]?.responseBodyShape?.keys);
  compareJson('addContext.github.reposFetch.shape', ['has_more', 'next_page', 'repos', 'repositories'], repoEvents[0]?.responseBodyShape?.keys);
  compareString('addContext.github.syncCreate.status', 201, syncCreate?.status);
  compareJson('addContext.github.syncCreate.requestKeys', ['sync_source_config', 'sync_source_type'], syncCreate?.requestBodyShape?.keys);
  compareString('addContext.github.syncCreate.type', 'github', syncCreate?.requestBody?.sync_source_type);
  compareString('addContext.github.syncCreate.config.uri', 'https://github.com/anthropics/claude-code', syncCreate?.requestBody?.sync_source_config?.uri);
  compareString('addContext.github.syncCreate.config.repo', 'anthropics/claude-code', syncCreate?.requestBody?.sync_source_config?.repo);
  compareString('addContext.github.syncCreate.config.branch', 'main', syncCreate?.requestBody?.sync_source_config?.branch);
  compareString('addContext.github.syncCreate.config.path', '', syncCreate?.requestBody?.sync_source_config?.path);
  compareJson('addContext.github.syncCreate.responseKeys', ['config', 'created_at', 'status', 'type', 'updated_at', 'uuid'], syncCreate?.responseBodyShape?.keys);
  compareString('addContext.github.syncCreate.response.type', 'github', syncCreate?.responseBody?.type);
  compareString('addContext.github.syncCreate.response.configEcho', syncCreate?.requestBody?.sync_source_config?.uri, syncCreate?.responseBody?.config?.uri);
  compareString('addContext.github.syncCreate.response.statusState', 'ready', syncCreate?.responseBody?.status?.state);
  compareString('addContext.github.syncCreate.response.statusExtra', 'anthropics/claude-code', syncCreate?.responseBody?.status?.extra);
  compareString('addContext.github.syncList.readback', true, Boolean(syncList));
  compareString('addContext.github.syncList.status', 200, syncList?.status);
  compareString('addContext.github.syncList.itemType', 'github', syncList?.responseBody?.find((item) => item.uuid === syncCreate?.responseBody?.uuid)?.type);

  compareString('addContext.github.sourceItems.count', true, (github.sourceItems ?? []).length >= 1);
  compareString('addContext.github.sourceItems.first.title', 'https://github.com/anthropics/claude-code', github.sourceItems?.[0]?.title);
  compareString('addContext.github.sourceItems.first.meta', 'ready · anthropics/claude-code · 7 KB', github.sourceItems?.[0]?.meta);
  compareString('addContext.github.sourceItems.first.icon', 'lucide lucide-github', github.sourceItems?.[0]?.icon);
}

function checkProjectDirectoryInstallLifecycle() {
  const directory = localDirectoryMetrics;
  const skillInstall = directory.skillInstall;
  const pluginInstall = directory.pluginInstall;
  const connectorInstall = directory.connectorInstall ?? directory.installState;
  const installedFilter = directory.installedFilter;

  compareProjectDirectoryPluginInstall('addContext.directory.skillInstall', skillInstall, {
    title: 'skill-creator',
    provider: 'Anthropic',
    createName: 'skill-creator',
    category: 'Development',
    endpoint: '/skills',
    responseKey: 'skill',
    createRequestKeys: ['category', 'description', 'name', 'prompt', 'triggerExamples'],
    createResponseKeys: ['category', 'description', 'featured', 'id', 'name', 'prompt', 'status', 'triggerExamples', 'updatedAt'],
    fetchEventsCount: 3,
  });
  compareProjectDirectoryPluginInstall('addContext.directory.pluginInstall', pluginInstall, {
    title: 'Lusha',
    provider: 'Lusha',
    createName: 'Lusha',
    category: 'Sales',
    endpoint: '/plugins',
    responseKey: 'plugin',
    createRequestKeys: ['category', 'description', 'directoryUrl', 'name', 'prompt', 'provider', 'triggerExamples'],
    createResponseKeys: ['category', 'description', 'directoryUrl', 'featured', 'id', 'name', 'prompt', 'provider', 'status', 'triggerExamples', 'updatedAt'],
    fetchEventsCount: 5,
  });
  compareProjectDirectoryConnectorInstall(connectorInstall);
  compareProjectDirectoryInstalledFilter(installedFilter);
}

function compareProjectDirectoryPluginInstall(prefix, install, expected) {
  const events = install?.fetchEvents ?? [];
  const createEvent = events.find((event) => event.method === 'POST' && event.path?.endsWith(expected.endpoint));
  const disableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled');
  const enableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'enabled');
  const createResponse = createEvent?.responseBody?.[expected.responseKey];
  const disableResponse = disableEvent?.responseBody?.[expected.responseKey];
  const enableResponse = enableEvent?.responseBody?.[expected.responseKey];

  compareString(`${prefix}.cardTitle`, expected.title, install?.cardTitle);
  compareString(`${prefix}.provider`, expected.provider, install?.provider);
  compareProjectDirectoryInstallButton(`${prefix}.beforeButton`, install?.beforeButton, { ariaLabel: `Install ${install?.cardTitle}`, text: '' });
  compareProjectDirectoryInstallButton(`${prefix}.afterInstallButton`, install?.afterInstallButton, { ariaLabel: `Remove ${install?.cardTitle}`, text: '✓' });
  compareProjectDirectoryInstallButton(`${prefix}.afterRemoveButton`, install?.afterRemoveButton, { ariaLabel: `Install ${install?.cardTitle}`, text: '' });
  compareProjectDirectoryInstallButton(`${prefix}.afterReinstallButton`, install?.afterReinstallButton, { ariaLabel: `Remove ${install?.cardTitle}`, text: '✓' });
  compareString(`${prefix}.createObserved`, true, install?.createObserved);
  compareString(`${prefix}.disableObserved`, true, install?.disableObserved);
  compareString(`${prefix}.enableObserved`, true, install?.enableObserved);
  compareString(`${prefix}.fetchEvents.count`, expected.fetchEventsCount, events.length);

  compareString(`${prefix}.create.status`, 201, createEvent?.status);
  compareString(`${prefix}.create.path`, `/api/organizations/00000000-0000-4000-8000-000000000000${expected.endpoint}`, createEvent?.path);
  compareJson(`${prefix}.create.requestKeys`, expected.createRequestKeys, createEvent?.requestBodyShape?.keys);
  compareJson(`${prefix}.create.responseKeys`, [expected.responseKey], createEvent?.responseBodyShape?.keys);
  compareString(`${prefix}.create.request.name`, expected.createName, createEvent?.requestBody?.name);
  compareString(`${prefix}.create.request.category`, expected.category, createEvent?.requestBody?.category);
  if (expected.responseKey === 'plugin') {
    compareString(`${prefix}.create.request.provider`, expected.provider, createEvent?.requestBody?.provider);
    compareString(`${prefix}.create.request.directoryUrl`, true, typeof createEvent?.requestBody?.directoryUrl === 'string' && createEvent.requestBody.directoryUrl.includes('/directory/'));
    compareString(`${prefix}.create.response.provider`, expected.provider, createResponse?.provider);
    compareString(`${prefix}.create.response.directoryUrl`, createEvent?.requestBody?.directoryUrl, createResponse?.directoryUrl);
  }
  compareJson(`${prefix}.create.response.objectKeys`, expected.createResponseKeys, Object.keys(createResponse ?? {}).sort());
  compareString(`${prefix}.create.response.name`, expected.createName, createResponse?.name);
  compareString(`${prefix}.create.response.status`, 'enabled', createResponse?.status);
  compareString(`${prefix}.disable.status`, 200, disableEvent?.status);
  compareString(`${prefix}.disable.path`, `/api/organizations/00000000-0000-4000-8000-000000000000${expected.endpoint}/${createResponse?.id}`, disableEvent?.path);
  compareJson(`${prefix}.disable.requestKeys`, ['status'], disableEvent?.requestBodyShape?.keys);
  compareString(`${prefix}.disable.request.status`, 'disabled', disableEvent?.requestBody?.status);
  compareString(`${prefix}.disable.response.status`, 'disabled', disableResponse?.status);
  compareString(`${prefix}.enable.status`, 200, enableEvent?.status);
  compareString(`${prefix}.enable.path`, `/api/organizations/00000000-0000-4000-8000-000000000000${expected.endpoint}/${createResponse?.id}`, enableEvent?.path);
  compareJson(`${prefix}.enable.requestKeys`, ['status'], enableEvent?.requestBodyShape?.keys);
  compareString(`${prefix}.enable.request.status`, 'enabled', enableEvent?.requestBody?.status);
  compareString(`${prefix}.enable.response.status`, 'enabled', enableResponse?.status);
}

function compareProjectDirectoryConnectorInstall(install) {
  const prefix = 'addContext.directory.connectorInstall';
  const events = install?.fetchEvents ?? [];
  const createEvent = events.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/v2/connectors'));
  const connectEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'connected');
  const syncCreate = events.find((event) => event.method === 'POST' && event.path?.endsWith(`/projects/${projectId}/syncs`));
  const syncList = events.find((event) => event.method === 'GET' && event.path?.endsWith(`/projects/${projectId}/syncs?calculate_size=false`));
  const removeEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'available');
  const googleDriveSource = (install?.sourceItems ?? []).find((item) => item?.title === 'Google Drive');

  compareString(`${prefix}.cardTitle`, 'Google Drive', install?.cardTitle);
  compareString(`${prefix}.provider`, 'Google', install?.provider);
  compareProjectDirectoryInstallButton(`${prefix}.beforeButton`, install?.beforeButton, { ariaLabel: `Install ${install?.cardTitle}`, text: '' });
  compareProjectDirectoryInstallButton(`${prefix}.afterInstallButton`, install?.afterInstallButton, { ariaLabel: `Remove ${install?.cardTitle}`, text: '✓' });
  compareProjectDirectoryInstallButton(`${prefix}.afterRemoveButton`, install?.afterRemoveButton, { ariaLabel: `Install ${install?.cardTitle}`, text: '' });
  compareString(`${prefix}.createObserved`, true, install?.createObserved);
  compareString(`${prefix}.connectObserved`, true, install?.connectObserved);
  compareString(`${prefix}.syncCreateObserved`, true, install?.syncCreateObserved);
  compareString(`${prefix}.syncListObserved`, true, install?.syncListObserved);
  compareString(`${prefix}.sourceListVisible`, true, install?.sourceListVisible);
  compareString(`${prefix}.removeObserved`, true, install?.removeObserved);
  compareString(`${prefix}.fetchEvents.count`, 5, events.length);

  compareString(`${prefix}.create.status`, 201, createEvent?.status);
  compareJson(`${prefix}.create.requestKeys`, ['category', 'description', 'name', 'provider', 'scopes'], createEvent?.requestBodyShape?.keys);
  compareJson(`${prefix}.create.responseKeys`, ['connector'], createEvent?.responseBodyShape?.keys);
  compareString(`${prefix}.create.request.name`, 'Google Drive', createEvent?.requestBody?.name);
  compareString(`${prefix}.create.request.provider`, 'Google', createEvent?.requestBody?.provider);
  compareString(`${prefix}.create.response.status`, 'available', createEvent?.responseBody?.connector?.status);
  compareString(`${prefix}.connect.status`, 200, connectEvent?.status);
  compareJson(`${prefix}.connect.requestKeys`, ['status'], connectEvent?.requestBodyShape?.keys);
  compareString(`${prefix}.connect.request.status`, 'connected', connectEvent?.requestBody?.status);
  compareString(`${prefix}.connect.response.status`, 'connected', connectEvent?.responseBody?.connector?.status);
  compareString(`${prefix}.syncCreate.status`, 201, syncCreate?.status);
  compareJson(`${prefix}.syncCreate.requestKeys`, ['sync_source_config', 'sync_source_type'], syncCreate?.requestBodyShape?.keys);
  compareString(`${prefix}.syncCreate.request.type`, 'gdrive', syncCreate?.requestBody?.sync_source_type);
  compareString(`${prefix}.syncCreate.config.uri`, 'gdrive://google-drive', syncCreate?.requestBody?.sync_source_config?.uri);
  compareString(`${prefix}.syncCreate.config.title`, 'Google Drive', syncCreate?.requestBody?.sync_source_config?.title);
  compareString(`${prefix}.syncCreate.response.type`, 'gdrive', syncCreate?.responseBody?.type);
  compareString(`${prefix}.syncCreate.response.statusState`, 'ready', syncCreate?.responseBody?.status?.state);
  compareString(`${prefix}.syncList.status`, 200, syncList?.status);
  compareString(
    `${prefix}.syncList.readback`,
    true,
    Boolean(syncList?.responseBody?.some((item) => item?.uuid === syncCreate?.responseBody?.uuid && item?.type === 'gdrive')),
  );
  compareString(`${prefix}.sourceItems.googleDrive.visible`, true, Boolean(googleDriveSource));
  compareString(`${prefix}.sourceItems.googleDrive.meta`, 'ready · 5 KB', googleDriveSource?.meta);
  compareString(`${prefix}.sourceItems.googleDrive.icon`, 'lucide lucide-file-text', googleDriveSource?.icon);
  compareString(`${prefix}.remove.status`, 200, removeEvent?.status);
  compareString(`${prefix}.remove.request.status`, 'available', removeEvent?.requestBody?.status);
  compareString(`${prefix}.remove.response.status`, 'available', removeEvent?.responseBody?.connector?.status);
}

function compareProjectDirectoryInstalledFilter(filter) {
  const prefix = 'addContext.directory.installedFilter';
  compareProjectDirectoryFilterButton(`${prefix}.before.button`, filter?.beforeMenu?.button);
  compareProjectDirectoryFilterButton(`${prefix}.installed.button`, filter?.installedMenu?.button);
  compareProjectDirectoryFilterItem(`${prefix}.before.items.0`, filter?.beforeMenu?.items?.[0], {
    text: 'Anthropic & Partners✓',
    checked: 'true',
  });
  compareProjectDirectoryFilterItem(`${prefix}.before.items.1`, filter?.beforeMenu?.items?.[1], {
    text: 'Installed',
    checked: 'false',
  });
  compareProjectDirectoryFilterItem(`${prefix}.installed.items.0`, filter?.installedMenu?.items?.[0], {
    text: 'Anthropic & Partners',
    checked: 'false',
  });
  compareProjectDirectoryFilterItem(`${prefix}.installed.items.1`, filter?.installedMenu?.items?.[1], {
    text: 'Installed✓',
    checked: 'true',
  });
  compareString(`${prefix}.installedCards.count`, 1, filter?.installedCards?.length);
  compareString(`${prefix}.installedCards.first.title`, filter?.installedPluginTitle, filter?.installedCards?.[0]?.title);
  compareString(`${prefix}.installedCards.first.provider`, true, normalizedUiText(filter?.installedCards?.[0]?.provider).length > 0);
  compareProjectDirectoryInstallButton(`${prefix}.installedCards.first.button`, filter?.installedCards?.[0]?.button, { ariaLabel: `Remove ${filter?.installedCards?.[0]?.title}`, text: '✓' });
  compareJson(`${prefix}.restoredCards`, ['Lusha', 'Carta investors', 'Datadog', 'Qodo skills', 'Base44', 'monday CRM'], filter?.restoredCards);
  compareString(`${prefix}.installedVisibleOnlyAfterInstalled`, true, filter?.installedVisibleOnlyAfterInstalled);
  compareString(`${prefix}.restoredAnthropicAndPartners`, true, filter?.restoredAnthropicAndPartners);
}

function compareProjectDirectoryInstallButton(prefix, button, expected) {
  compareString(`${prefix}.present`, true, Boolean(button));
  compareString(`${prefix}.text`, expected.text, normalizedUiText(button?.text));
  compareString(`${prefix}.ariaLabel`, expected.ariaLabel, button?.ariaLabel);
  compareString(`${prefix}.type`, 'button', button?.type);
  compareString(`${prefix}.disabled`, false, button?.disabled);
  compareRect(`${prefix}.rect`, { width: 32, height: 32 }, button?.rect, ['width', 'height']);
  compareStyleNumber(`${prefix}.borderRadius`, 8, button?.style?.borderRadius, typographyTolerance);
  compareStyleNumber(`${prefix}.fontSize`, 16, button?.style?.fontSize, typographyTolerance);
  compareString(`${prefix}.backgroundColor`, 'rgb(242, 241, 234)', button?.style?.backgroundColor);
  compareString(`${prefix}.color`, 'rgb(53, 51, 47)', button?.style?.color);
  compareString(`${prefix}.display`, 'grid', button?.style?.display);
}

function compareProjectDirectoryFilterButton(prefix, button) {
  compareString(`${prefix}.text`, 'Filter by', normalizedUiText(button?.text));
  compareString(`${prefix}.expanded`, 'true', button?.ariaExpanded);
  compareString(`${prefix}.disabled`, false, button?.disabled);
  compareRect(`${prefix}.rect`, { width: 120, height: 32 }, button?.rect, ['width', 'height']);
  compareStyleNumber(`${prefix}.borderRadius`, 8, button?.style?.borderRadius, typographyTolerance);
  compareStyleNumber(`${prefix}.fontSize`, 14, button?.style?.fontSize, typographyTolerance);
  compareString(`${prefix}.backgroundColor`, 'rgb(242, 241, 234)', button?.style?.backgroundColor);
  compareString(`${prefix}.display`, 'flex', button?.style?.display);
}

function compareProjectDirectoryFilterItem(prefix, item, expected) {
  compareString(`${prefix}.text`, expected.text, normalizedUiText(item?.text));
  compareString(`${prefix}.role`, 'menuitemcheckbox', item?.role);
  compareString(`${prefix}.checked`, expected.checked, item?.ariaChecked);
  compareString(`${prefix}.disabled`, false, item?.disabled);
  compareRect(`${prefix}.rect`, { width: 254.13, height: 32 }, item?.rect, ['width', 'height']);
  compareStyleNumber(`${prefix}.borderRadius`, 8, item?.style?.borderRadius, typographyTolerance);
  compareStyleNumber(`${prefix}.fontSize`, 14, item?.style?.fontSize, typographyTolerance);
  compareString(`${prefix}.display`, 'inline-flex', item?.style?.display);
}

function checkAllHitPointCoordinates() {
  const hitPoints = [];
  collectHitPoints(localSummary, 'localSummary', hitPoints);
  compareAtLeast('projects.hitPointCoordinates.count', hitPoints.length, 1);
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

function normalizedMenuLabel(value) {
  return normalizedUiText(value)
    .replace(/✓/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizedMenuLabelWithoutShortcuts(value) {
  return normalizedMenuLabel(value)
    .replace(/Ctrl\+[A-Z]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizedProjectQueryText(value) {
  return normalizedUiText(value).replace(/zz-project-empty-[\w-]+/g, '[query]');
}

function normalizeProjectTitleText(value) {
  return normalizedUiText(value)
    .replace(/within .*?\. This will work alongside/, 'within [project]. This will work alongside')
    .replace(/Evidence review edited/g, '[project]')
    .replace(/Evidence review/g, '[project]');
}

function normalizedUiText(value) {
  return String(value ?? '')
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cssNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return NaN;
  return Number.parseFloat(value);
}

function cssPixelVariable(source, name) {
  return numberValue(cssNumber(cssVariable(source, name)));
}

function cssVariable(source, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return source.match(new RegExp(`${escapedName}\\s*:\\s*([^;]+);`))?.[1]?.trim() ?? '';
}

function numberValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : NaN;
}

function countOccurrences(source, needle) {
  if (!needle) return 0;
  let count = 0;
  let offset = 0;
  while (true) {
    const next = source.indexOf(needle, offset);
    if (next === -1) return count;
    count += 1;
    offset = next + needle.length;
  }
}

function sourceSliceBetween(source, startNeedle, endNeedle) {
  const start = source.indexOf(startNeedle);
  const end = source.indexOf(endNeedle, Math.max(start, 0));
  if (start === -1 || end === -1 || end <= start) return '';
  return source.slice(start, end);
}

function collectUnnamedDialogControls(source) {
  const unnamed = [];
  const dialogControlPattern = /<(?:section|form)\b[^>]*\brole=(?:"(?:alert)?dialog"|'(?:alert)?dialog')[^>]*>/g;
  for (const match of source.matchAll(dialogControlPattern)) {
    const tag = match[0];
    if (!/\baria-label(?:ledby)?=/.test(tag)) {
      unnamed.push(tag.replace(/\s+/g, ' ').trim().slice(0, 180));
    }
  }
  return unnamed;
}

function round(value) {
  return Math.round(value * 100) / 100;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readCssWithImports(filePath, seen = new Set()) {
  const resolvedPath = path.resolve(filePath);
  if (seen.has(resolvedPath)) throw new Error(`CSS import cycle detected at ${relativePath(resolvedPath)}`);

  seen.add(resolvedPath);
  const source = await readFile(resolvedPath, 'utf8');
  const chunks = [source];
  for (const match of source.matchAll(/@import\s+["']([^"']+)["'];?/g)) {
    chunks.push(await readCssWithImports(path.resolve(path.dirname(resolvedPath), match[1]), seen));
  }
  seen.delete(resolvedPath);
  return chunks.join('\n');
}

async function readNdjson(filePath) {
  const content = await readFile(filePath, 'utf8');
  return content
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function credentialHeaderNames(headerNames) {
  const forbidden = ['cookie', 'authorization', 'proxy-authorization', 'x-csrf-token', 'x-xsrf-token', 'set-cookie'];
  return (Array.isArray(headerNames) ? headerNames : []).filter((key) => forbidden.includes(String(key).toLowerCase()));
}

function officialAuthenticatedDomTextSafety(dom) {
  const allowed = new Set([
    'Projects - Claude',
    'Projects',
    'Open sidebar',
    'Close sidebar',
    'New chat',
    'Chats',
    'Artifacts',
    'Customize',
    'Code',
    'Design',
    'Recents',
    'All projects',
    'Sort projects',
    'Sort by Last updated',
    'Sort by Date created',
    'Last updated',
    'Date created',
    'Search projects',
    'Search projects...',
    'Create a project',
    'What are you working on?',
    'What are you trying to achieve?',
    'Cancel',
    'Create project',
    'Claude',
    'New project',
    'Star',
    'Star project',
    'Unstar',
    'Edit details',
    'Save',
    'Description',
    'Archive',
    'Archive project',
    'Are you sure you want to archive [redacted official visible text]?',
    'Delete',
    'Delete project',
    'Are you sure you want to delete [redacted official visible text]?',
    'More options',
    'Add files',
    'More options for [redacted]',
    'Open project [redacted]',
    '[official-glyph]',
    '[redacted official visible text]',
    'Star Edit details Archive Delete',
    'Create a project What are you working on? What are you trying to achieve? Cancel Create project',
  ]);
  const textKeys = new Set(['text', 'title', 'name', 'aria', 'placeholder', 'label', 'value']);
  const counts = {
    cjkCount: 0,
    chatUuidCount: 0,
    emailCount: 0,
    redactedCount: 0,
    unsafeCount: 0,
  };
  const visit = (value) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;

    for (const [key, child] of Object.entries(value)) {
      if (textKeys.has(key) && typeof child === 'string' && child) {
        if (/[\u4e00-\u9fff]/.test(child)) counts.cjkCount += 1;
        if (/\/chat\/[0-9a-f-]{36}/i.test(child)) counts.chatUuidCount += 1;
        if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(child)) counts.emailCount += 1;
        if (child.includes('[redacted')) counts.redactedCount += 1;
        if (!allowed.has(child)) counts.unsafeCount += 1;
      } else {
        visit(child);
      }
    }
  };

  visit(dom);
  return counts;
}

function isUnsafeOfficialLivePath(value) {
  const pathValue = String(value ?? '').toLowerCase();
  return (
    pathValue === '/logout' ||
    pathValue === '/api/auth/logout' ||
    pathValue.includes('/delete') ||
    pathValue.includes('delete-account') ||
    pathValue.includes('/billing/') ||
    pathValue.includes('/subscription')
  );
}

function isAllowedOfficialModelMenuStartupRead(record) {
  if (record?.method !== 'GET') return false;
  return String(record.path ?? '') === '/api/billing/:organization_uuid/gift/purchase_eligibility';
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function relativeSource(value) {
  if (Array.isArray(value)) return value.map(relativePath);
  return relativePath(value);
}

async function readImageDimensions(filePath) {
  const buffer = await readFile(filePath);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature === '89504e470d0a1a0a') {
    return {
      format: 'png',
      signature,
      ihdr: buffer.subarray(12, 16).toString('ascii'),
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    const dimensions = readJpegDimensions(buffer);
    return {
      format: 'jpeg',
      signature,
      ...dimensions,
    };
  }
  return {
    format: 'unknown',
    signature,
    width: null,
    height: null,
  };
}

function readJpegDimensions(buffer) {
  const sofMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    let marker = buffer[offset + 1];
    offset += 2;
    while (marker === 0xff && offset < buffer.length) marker = buffer[offset++];
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (offset + 2 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) break;
    if (sofMarkers.has(marker)) {
      return {
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      };
    }
    offset += segmentLength;
  }
  return { width: null, height: null };
}
