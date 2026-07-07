import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  officialChatStreamContentBlockEventTypes,
  officialChatStreamInitialEventTypes,
  officialChatStreamTerminalEventTypes,
  officialConnectorCreateKeys,
  officialConnectorUpdateKeys,
  officialDirectoryServers,
  officialMcpBootstrapStreamEventTypes,
  officialProjectDirectoryCardsBySection,
  officialProjectDocumentCreateKeys,
  officialProjectGDriveSyncConfigKeys,
  officialProjectGitHubSyncConfigKeys,
  officialProjectKnowledgeCreateKeys,
  officialProjectMcpResourceSyncConfigKeys,
  officialProjectMutationKeys,
  officialProjectSyncCreateKeys,
  officialProjectSyncDeleteManyKeys,
  officialProjectSyncUpdateKeys,
  officialRemoteServerCreateKeys,
  officialPluginCreateKeys,
  officialPluginUpdateKeys,
  officialSkillCreateKeys,
  officialSkillUpdateKeys,
} from '../projects/claude-protocol/src/official.ts';
import { collectSummaryFetchEvents } from './browser-summary-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sessionRoot = path.join(workspace, '.sessions', '2026-06-18-assistant-web-replication');
const officialRoot = path.join(sessionRoot, 'evidence', 'official-web');
const localRoot = path.join(sessionRoot, 'evidence', 'local-web');
const projectsActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'projects-list-detail',
);
const projectChatActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'project-chat',
);
const officialLiveProjectsActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-cloudflare-blocked',
);
const officialLiveProjectsLoginBoundaryActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-login-boundary-2026-06-23',
);
const officialLiveProjectsChromeAuthenticatedActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-chrome-authenticated-2026-06-23',
);
const officialLiveProjectsChromeInteractionsActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-chrome-interactions-2026-06-23',
);
const officialLiveProjectsDetailChromeActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-chrome-2026-06-23',
);
const officialLiveProjectsDetailInteractionsChromeActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-interactions-chrome-2026-06-23',
);
const officialLiveProjectsDetailModelMenuChromeActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-model-menu-chrome-2026-06-24',
);
const officialLiveProjectsDetailEffortMenuChromeActionDir = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-projects-detail-effort-menu-chrome-2026-06-24',
);
const assistantWorkspaceSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const projectSurfaceSources = [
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
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectGitHubRepositoryMenu.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectKnowledgeCaptureController.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectVoiceSettingsMenu.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledge.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledgeCapture.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectDetailModel.ts'),
];
const customizeSurfaceSources = [
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizeSurfaces.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizeOverviewSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'SkillsSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ConnectorsSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CustomizePersonalPluginsPanel.tsx'),
];
const workspaceSidebarSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'WorkspaceSidebar.tsx');
const workspaceRouteSurfaceSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'WorkspaceRouteSurface.tsx');
const workspaceMainSurfaceSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'WorkspaceMainSurface.tsx');
const workspaceNavigationSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'navigation.ts');
const projectDirectoryDialogSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'directory', 'ProjectDirectoryDialog.tsx');
const projectCustomConnectorDialogSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'directory', 'ProjectCustomConnectorDialog.tsx');
const modelMenuSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ModelMenu.tsx');
const viewMetadataSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'viewMetadata.ts');
const assistantProtocolSource = path.join(workspace, 'projects', 'claude-protocol', 'src', 'official.ts');
const workspaceBackendSource = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts');
const workspacePageSource = path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx');
const workspaceUiMapperSource = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'mappers', 'workspaceUiMapper.ts');
const backendStoreSource = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'store.ts');
const backendServerSource = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'server.ts');
const smokeProjectsSource = path.join(workspace, 'tools', 'smoke-projects-browser.mjs');
const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);
const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);
const [officialChatStreamConversationReadyEvent, officialChatStreamMessageStartEvent] = officialChatStreamInitialEventTypes;
const legacyInternalProjectChatRawSseTopLevelFields = [
  'conversationId',
  'requestId',
  'messageId',
  'model',
  'createdAt',
  'contentBlockIndex',
  'metadata',
  'tool_use',
  'tool_result',
  'artifact',
  'interaction',
];
const expectedStarMutationKeys = officialProjectMutationKeys.filter((key) => key === 'is_starred').sort();
const expectedArchiveMutationKeys = officialProjectMutationKeys.filter((key) => ['is_archived', 'is_starred'].includes(key)).sort();
const expectedUnarchiveMutationKeys = officialProjectMutationKeys.filter((key) => key === 'is_archived').sort();
const expectedInstructionsMutationKeys = officialProjectMutationKeys.filter((key) => key === 'custom_instructions').sort();
const expectedEditDetailsMutationKeys = officialProjectMutationKeys.filter((key) => ['description', 'name'].includes(key)).sort();
const expectedCreateMutationKeys = officialProjectMutationKeys.filter((key) => ['description', 'is_private', 'name'].includes(key)).sort();
const expectedCreateWithInstructionsMutationKeys = officialProjectMutationKeys.filter((key) =>
  ['custom_instructions', 'description', 'is_private', 'name'].includes(key),
).sort();
const expectedProjectSyncUpdateRequestKeys = officialProjectSyncUpdateKeys.filter((key) => ['sync_source_config', 'uuid'].includes(key)).sort();

const sources = {
  official053: path.join(officialRoot, '053-official-projects-route-protocol', 'record.json'),
  official054: path.join(officialRoot, '054-official-customize-settings-protocol', 'record.json'),
  official070: path.join(officialRoot, '070-official-project-detail-actions-protocol', 'record.json'),
  official076: path.join(officialRoot, '076-official-project-custom-connector-submit-protocol', 'record.json'),
  official077: path.join(officialRoot, '077-official-project-custom-connector-oauth-submit-protocol', 'record.json'),
  official078: path.join(officialRoot, '078-official-project-archive-delete-lifecycle-protocol', 'record.json'),
  official079: path.join(officialRoot, '079-official-project-chat-completion-protocol', 'record.json'),
  official080: path.join(officialRoot, '080-official-projects-v2-list-count-schema', 'record.json'),
  official081: path.join(officialRoot, '081-official-project-detail-subresource-schema', 'record.json'),
  official082: path.join(officialRoot, '082-official-project-syncs-lifecycle-schema', 'record.json'),
  iabLoginDrop: path.join(workspace, '.sessions', '2026-06-22-claude-projects-iab-login-drop', 'record.json'),
  local122: path.join(localRoot, '122-project-custom-connector-submit-parity', 'record.json'),
  local123: path.join(localRoot, '123-project-custom-connector-oauth-submit-parity', 'record.json'),
  localProjectsBrowserSummary: path.join(projectsActionDir, 'browser-smoke-summary.json'),
  localProjectsBrowserNetwork: path.join(projectsActionDir, 'browser-network.ndjson'),
  localProjectsNetwork: path.join(projectsActionDir, 'network.ndjson'),
  localProjectChatNetwork: path.join(projectChatActionDir, 'network.ndjson'),
  localProjectChatSse: path.join(projectChatActionDir, 'sse.ndjson'),
  officialLiveProjectsAction: path.join(officialLiveProjectsActionDir, 'action.json'),
  officialLiveProjectsNetwork: path.join(officialLiveProjectsActionDir, 'network.ndjson'),
  officialLiveProjectsDom: path.join(officialLiveProjectsActionDir, 'dom.json'),
  officialLiveProjectsLoginBoundaryAction: path.join(officialLiveProjectsLoginBoundaryActionDir, 'action.json'),
  officialLiveProjectsLoginBoundaryNetwork: path.join(officialLiveProjectsLoginBoundaryActionDir, 'network.ndjson'),
  officialLiveProjectsLoginBoundaryDom: path.join(officialLiveProjectsLoginBoundaryActionDir, 'dom.json'),
  officialLiveProjectsChromeAuthenticatedAction: path.join(officialLiveProjectsChromeAuthenticatedActionDir, 'action.json'),
  officialLiveProjectsChromeAuthenticatedNetwork: path.join(officialLiveProjectsChromeAuthenticatedActionDir, 'network.ndjson'),
  officialLiveProjectsChromeAuthenticatedDom: path.join(officialLiveProjectsChromeAuthenticatedActionDir, 'dom.json'),
  officialLiveProjectsChromeAuthenticatedLayout: path.join(officialLiveProjectsChromeAuthenticatedActionDir, 'layout.json'),
  officialLiveProjectsChromeInteractionsAction: path.join(officialLiveProjectsChromeInteractionsActionDir, 'action.json'),
  officialLiveProjectsChromeInteractionsNetwork: path.join(officialLiveProjectsChromeInteractionsActionDir, 'network.ndjson'),
  officialLiveProjectsChromeInteractionsDom: path.join(officialLiveProjectsChromeInteractionsActionDir, 'dom.json'),
  officialLiveProjectsChromeInteractionsLayout: path.join(officialLiveProjectsChromeInteractionsActionDir, 'layout.json'),
  officialLiveProjectsDetailChromeAction: path.join(officialLiveProjectsDetailChromeActionDir, 'action.json'),
  officialLiveProjectsDetailChromeNetwork: path.join(officialLiveProjectsDetailChromeActionDir, 'network.ndjson'),
  officialLiveProjectsDetailChromeFocusedNetwork: path.join(officialLiveProjectsDetailChromeActionDir, 'network-focused-001.ndjson'),
  officialLiveProjectsDetailChromeDom: path.join(officialLiveProjectsDetailChromeActionDir, 'dom.json'),
  officialLiveProjectsDetailChromeLayout: path.join(officialLiveProjectsDetailChromeActionDir, 'layout.json'),
  officialLiveProjectsDetailInteractionsChromeAction: path.join(officialLiveProjectsDetailInteractionsChromeActionDir, 'action.json'),
  officialLiveProjectsDetailInteractionsChromeNetwork: path.join(officialLiveProjectsDetailInteractionsChromeActionDir, 'network.ndjson'),
  officialLiveProjectsDetailInteractionsChromeDom: path.join(officialLiveProjectsDetailInteractionsChromeActionDir, 'dom.json'),
  officialLiveProjectsDetailInteractionsChromeLayout: path.join(officialLiveProjectsDetailInteractionsChromeActionDir, 'layout.json'),
  officialLiveProjectsDetailModelMenuChromeAction: path.join(officialLiveProjectsDetailModelMenuChromeActionDir, 'action.json'),
  officialLiveProjectsDetailModelMenuChromeNetwork: path.join(officialLiveProjectsDetailModelMenuChromeActionDir, 'network.ndjson'),
  officialLiveProjectsDetailModelMenuChromeDom: path.join(officialLiveProjectsDetailModelMenuChromeActionDir, 'dom.json'),
  officialLiveProjectsDetailModelMenuChromeLayout: path.join(officialLiveProjectsDetailModelMenuChromeActionDir, 'layout.json'),
  officialLiveProjectsDetailEffortMenuChromeAction: path.join(officialLiveProjectsDetailEffortMenuChromeActionDir, 'action.json'),
  officialLiveProjectsDetailEffortMenuChromeNetwork: path.join(officialLiveProjectsDetailEffortMenuChromeActionDir, 'network.ndjson'),
  officialLiveProjectsDetailEffortMenuChromeDom: path.join(officialLiveProjectsDetailEffortMenuChromeActionDir, 'dom.json'),
  officialLiveProjectsDetailEffortMenuChromeLayout: path.join(officialLiveProjectsDetailEffortMenuChromeActionDir, 'layout.json'),
  assistantWorkspaceSource,
  modelMenuSource,
  viewMetadataSource,
  assistantProtocolSource,
  workspaceBackendSource,
  workspacePageSource,
  workspaceUiMapperSource,
  backendStoreSource,
  backendServerSource,
  smokeProjectsSource,
  projectSurfacesSource: projectSurfaceSources,
  customizeSurfacesSource: customizeSurfaceSources,
  workspaceSidebarSource,
  workspaceRouteSurfaceSource,
  workspaceMainSurfaceSource,
  workspaceNavigationSource,
  projectDirectoryDialogSource,
  projectCustomConnectorDialogSource,
  officialClientHeadersSource: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'officialClientHeaders.ts'),
};

const [
  official053,
  official054,
  official070,
  official076,
  official077,
  official078,
  official079,
  official080,
  official081,
  official082,
  iabLoginDrop,
  local122,
  local123,
  localProjectsBrowserSummary,
  localProjectsBrowserNetwork,
  projectsNetwork,
  projectChatNetwork,
  projectChatSse,
  officialLiveProjectsAction,
  officialLiveProjectsNetwork,
  officialLiveProjectsDom,
  officialLiveProjectsLoginBoundaryAction,
  officialLiveProjectsLoginBoundaryNetwork,
  officialLiveProjectsLoginBoundaryDom,
  officialLiveProjectsChromeAuthenticatedAction,
  officialLiveProjectsChromeAuthenticatedNetwork,
  officialLiveProjectsChromeAuthenticatedDom,
  officialLiveProjectsChromeAuthenticatedLayout,
  officialLiveProjectsChromeInteractionsAction,
  officialLiveProjectsChromeInteractionsNetwork,
  officialLiveProjectsChromeInteractionsDom,
  officialLiveProjectsChromeInteractionsLayout,
  officialLiveProjectsDetailChromeAction,
  officialLiveProjectsDetailChromeNetwork,
  officialLiveProjectsDetailChromeFocusedNetwork,
  officialLiveProjectsDetailChromeDom,
  officialLiveProjectsDetailChromeLayout,
  officialLiveProjectsDetailInteractionsChromeAction,
  officialLiveProjectsDetailInteractionsChromeNetwork,
  officialLiveProjectsDetailInteractionsChromeDom,
  officialLiveProjectsDetailInteractionsChromeLayout,
  officialLiveProjectsDetailModelMenuChromeAction,
  officialLiveProjectsDetailModelMenuChromeNetwork,
  officialLiveProjectsDetailModelMenuChromeDom,
  officialLiveProjectsDetailModelMenuChromeLayout,
  officialLiveProjectsDetailEffortMenuChromeAction,
  officialLiveProjectsDetailEffortMenuChromeNetwork,
  officialLiveProjectsDetailEffortMenuChromeDom,
  officialLiveProjectsDetailEffortMenuChromeLayout,
  assistantWorkspaceText,
  modelMenuText,
  viewMetadataText,
  assistantProtocolText,
  workspaceBackendText,
  workspacePageText,
  workspaceUiMapperText,
  backendStoreText,
  backendServerText,
  smokeProjectsText,
  officialClientHeadersText,
] = await Promise.all([
  readJson(sources.official053),
  readJson(sources.official054),
  readJson(sources.official070),
  readJson(sources.official076),
  readJson(sources.official077),
  readJson(sources.official078),
  readJson(sources.official079),
  readJson(sources.official080),
  readJson(sources.official081),
  readJson(sources.official082),
  readJson(sources.iabLoginDrop),
  readJson(sources.local122),
  readJson(sources.local123),
  readJson(sources.localProjectsBrowserSummary),
  readNdjson(sources.localProjectsBrowserNetwork),
  readNdjson(sources.localProjectsNetwork),
  readNdjson(sources.localProjectChatNetwork),
  readNdjson(sources.localProjectChatSse),
  readJson(sources.officialLiveProjectsAction),
  readNdjson(sources.officialLiveProjectsNetwork),
  readJson(sources.officialLiveProjectsDom),
  readJson(sources.officialLiveProjectsLoginBoundaryAction),
  readNdjson(sources.officialLiveProjectsLoginBoundaryNetwork),
  readJson(sources.officialLiveProjectsLoginBoundaryDom),
  readJson(sources.officialLiveProjectsChromeAuthenticatedAction),
  readNdjson(sources.officialLiveProjectsChromeAuthenticatedNetwork),
  readJson(sources.officialLiveProjectsChromeAuthenticatedDom),
  readJson(sources.officialLiveProjectsChromeAuthenticatedLayout),
  readJson(sources.officialLiveProjectsChromeInteractionsAction),
  readNdjson(sources.officialLiveProjectsChromeInteractionsNetwork),
  readJson(sources.officialLiveProjectsChromeInteractionsDom),
  readJson(sources.officialLiveProjectsChromeInteractionsLayout),
  readJson(sources.officialLiveProjectsDetailChromeAction),
  readNdjson(sources.officialLiveProjectsDetailChromeNetwork),
  readNdjson(sources.officialLiveProjectsDetailChromeFocusedNetwork),
  readJson(sources.officialLiveProjectsDetailChromeDom),
  readJson(sources.officialLiveProjectsDetailChromeLayout),
  readJson(sources.officialLiveProjectsDetailInteractionsChromeAction),
  readNdjson(sources.officialLiveProjectsDetailInteractionsChromeNetwork),
  readJson(sources.officialLiveProjectsDetailInteractionsChromeDom),
  readJson(sources.officialLiveProjectsDetailInteractionsChromeLayout),
  readJson(sources.officialLiveProjectsDetailModelMenuChromeAction),
  readNdjson(sources.officialLiveProjectsDetailModelMenuChromeNetwork),
  readJson(sources.officialLiveProjectsDetailModelMenuChromeDom),
  readJson(sources.officialLiveProjectsDetailModelMenuChromeLayout),
  readJson(sources.officialLiveProjectsDetailEffortMenuChromeAction),
  readNdjson(sources.officialLiveProjectsDetailEffortMenuChromeNetwork),
  readJson(sources.officialLiveProjectsDetailEffortMenuChromeDom),
  readJson(sources.officialLiveProjectsDetailEffortMenuChromeLayout),
  readUiWorkspaceSourceBundle(),
  readFile(sources.modelMenuSource, 'utf8'),
  readFile(sources.viewMetadataSource, 'utf8'),
  readFile(sources.assistantProtocolSource, 'utf8'),
  readFile(sources.workspaceBackendSource, 'utf8'),
  readFile(sources.workspacePageSource, 'utf8'),
  readFile(sources.workspaceUiMapperSource, 'utf8'),
  readFile(sources.backendStoreSource, 'utf8'),
  readFile(sources.backendServerSource, 'utf8'),
  readFile(sources.smokeProjectsSource, 'utf8'),
  readFile(sources.officialClientHeadersSource, 'utf8'),
]);

const checks = [];

function checkCustomConnectorSubmit() {
  const officialPost = official076.network[0];
  const officialList = official076.network[1];
  const officialBootstrap = official076.network[2];
  const localPost = local122.network[0];
  const localList = local122.network[1];
  const localBootstrap = local122.network[2];
  const expectedRequestKeys = keysOf(official076.behavior.submitBody);
  const expectedResponseKeys = keysOf(responseBody(officialPost));

  check(
    '076.standard-connector.post-path-status',
    localPost.method === 'POST' &&
      localPost.path === officialPost.request.path &&
      localPost.status === official076.assertions.postResponseStatus,
    { actual: compactEntry(localPost) },
  );
  check('076.standard-connector.request-body-keys', sameKeys(requestBody(localPost), expectedRequestKeys), {
    expected: expectedRequestKeys,
    actual: keysOf(requestBody(localPost)),
  });
  check('076.standard-connector.core-headers', hasCoreJsonHeaders(localPost.explicitHeaders), {
    actual: Object.keys(localPost.explicitHeaders ?? {}).sort(),
  });
  check('076.standard-connector.response-keys', sameKeys(responseBody(localPost), expectedResponseKeys), {
    expected: expectedResponseKeys,
    actual: keysOf(responseBody(localPost)),
  });
  check('076.standard-connector.no-oauth-echo', responseBody(localPost)?.custom_oauth_client_id === null, {
    actual: responseBody(localPost)?.custom_oauth_client_id,
  });
  check('076.standard-connector.no-secret-mask', responseBody(localPost)?.custom_oauth_client_secret_mask === null, {
    actual: responseBody(localPost)?.custom_oauth_client_secret_mask,
  });
  check(
    '076.standard-connector.list-bare-array',
    localList.method === 'GET' &&
      localList.path === officialList.request.path &&
      localList.status === 200 &&
      Array.isArray(responseBody(localList)),
    { actual: compactEntry(localList) },
  );
  check(
    '076.standard-connector.bootstrap-sse',
    localBootstrap.method === 'GET' &&
      localBootstrap.path === officialBootstrap.request.path &&
      localBootstrap.status === 200 &&
      String(localBootstrap.contentType).startsWith(official076.assertions.bootstrapMimeType) &&
      localBootstrap.explicitHeaders?.accept === 'text/event-stream',
    { actual: compactEntry(localBootstrap) },
  );
  check('076.standard-connector.bootstrap-events', sameArray(localBootstrap.response?.eventNames, bootstrapEventNames()), {
    expected: bootstrapEventNames(),
    actual: localBootstrap.response?.eventNames,
  });
  check('076.standard-connector.cleanup', local122.assertions.cleanupStatus === official076.assertions.deleteCleanupStatus, {
    expected: official076.assertions.deleteCleanupStatus,
    actual: local122.assertions.cleanupStatus,
  });
  check('076.standard-connector.capture-comparisons', allBooleansTrue(local122.comparisonToOfficial), {
    actual: local122.comparisonToOfficial,
  });
}

function checkCustomConnectorOauthSubmit() {
  const officialPost = official077.network[0];
  const officialList = official077.network[1];
  const officialBootstrap = official077.network[2];
  const localPost = local123.network[0];
  const localList = local123.network[1];
  const localBootstrap = local123.network[2];
  const expectedRequestKeys = keysOf(officialPost.request.postData);
  const expectedResponseKeys = keysOf(responseBody(officialPost));
  const localPostBody = responseBody(localPost);
  const localListItem = responseBody(localList)?.[0];
  const [, serverBaseEvent] = officialMcpBootstrapStreamEventTypes;
  const localServerBase = localBootstrap.response?.events?.find((event) => event.event === serverBaseEvent)?.data;

  check(
    '077.oauth-connector.post-path-status',
    localPost.method === 'POST' && localPost.path === officialPost.request.path && localPost.status === 201,
    { actual: compactEntry(localPost) },
  );
  check('077.oauth-connector.request-body-keys', sameKeys(requestBody(localPost), expectedRequestKeys), {
    expected: expectedRequestKeys,
    actual: keysOf(requestBody(localPost)),
  });
  check('077.oauth-connector.core-headers', hasCoreJsonHeaders(localPost.explicitHeaders), {
    actual: Object.keys(localPost.explicitHeaders ?? {}).sort(),
  });
  check('077.oauth-connector.response-keys', sameKeys(localPostBody, expectedResponseKeys), {
    expected: expectedResponseKeys,
    actual: keysOf(localPostBody),
  });
  check('077.oauth-connector.create-echoes-client-id', localPostBody?.custom_oauth_client_id === requestBody(localPost)?.custom_oauth_client_id);
  check('077.oauth-connector.create-preserves-credential-flag', localPostBody?.has_custom_oauth_credentials === true);
  check(
    '077.oauth-connector.request-secret-redacted',
    requestBody(localPost)?.custom_oauth_client_secret === '[redacted-credential]',
    { actual: requestBody(localPost)?.custom_oauth_client_secret },
  );
  check(
    '077.oauth-connector.create-secret-mask-redacted',
    localPostBody?.custom_oauth_client_secret_mask === '[redacted-credential]',
    { actual: typeof localPostBody?.custom_oauth_client_secret_mask },
  );
  check(
    '077.oauth-connector.list-hides-oauth-fields',
    localList.method === 'GET' &&
      localList.path === officialList.request.path &&
      localList.status === 200 &&
      Array.isArray(responseBody(localList)) &&
      localListItem?.custom_oauth_client_id === null &&
      localListItem?.custom_oauth_client_secret_mask === null &&
      localListItem?.has_custom_oauth_credentials === true,
    { actual: listOauthSummary(localListItem) },
  );
  check(
    '077.oauth-connector.bootstrap-sse',
    localBootstrap.method === 'GET' &&
      localBootstrap.path === officialBootstrap.request.path &&
      localBootstrap.status === 200 &&
      String(localBootstrap.contentType).startsWith('text/event-stream') &&
      localBootstrap.explicitHeaders?.accept === 'text/event-stream',
    { actual: compactEntry(localBootstrap) },
  );
  check('077.oauth-connector.bootstrap-events', sameArray(localBootstrap.response?.eventNames, official077.assertions.bootstrapEvents), {
    expected: official077.assertions.bootstrapEvents,
    actual: localBootstrap.response?.eventNames,
  });
  check(
    '077.oauth-connector.bootstrap-hides-oauth-client-id',
    localServerBase?.custom_oauth_client_id === null && !('custom_oauth_client_secret_mask' in (localServerBase ?? {})),
    { actual: localServerBase ? { custom_oauth_client_id: localServerBase.custom_oauth_client_id } : null },
  );
  check('077.oauth-connector.cleanup', local123.assertions.cleanupStatus === official077.assertions.cleanupStatus, {
    expected: official077.assertions.cleanupStatus,
    actual: local123.assertions.cleanupStatus,
  });
  check('077.oauth-connector.capture-comparisons', allBooleansTrue(local123.comparisonToOfficial), {
    actual: local123.comparisonToOfficial,
  });
}

function checkCustomizeConnectorsCustomConnectorSingleSource() {
  const customizeConnectorSmoke = localProjectsBrowserSummary.interactions?.customizeConnectorsCustomConnector;
  const expectedRequestKeys = keysOf(official076.behavior.submitBody);
  const expectedOauthRequestKeys = keysOf(official077.network[0].request.postData);
  const expectedResponseKeys = keysOf(responseBody(official076.network[0]));

  check(
    '077.customize-connectors.uses-project-custom-connector-dialog-source',
    assistantWorkspaceText.includes('onCustomConnectorOpen') &&
      assistantWorkspaceText.includes('onCustomConnectorSubmit') &&
      assistantWorkspaceText.includes('setCustomConnectorDialogOpen(true);') &&
      assistantWorkspaceText.includes('<ProjectCustomConnectorDialog onClose={() => setCustomConnectorDialogOpen(false)} onSubmit={onCustomConnectorSubmit} />') &&
      !assistantWorkspaceText.includes('Create a connector entry without external OAuth or API keys.'),
  );
  check(
    '077.customize-connectors.remote-server-snapshot-source',
    workspaceBackendText.includes('this.listRemoteServers()') &&
      workspaceBackendText.includes('remoteServers.map(toRemoteServerConnector)') &&
      workspaceBackendText.includes('function toRemoteServerConnector(remoteServer: RemoteServerSummary): ConnectorSummary') &&
      workspaceBackendText.includes("source: 'remote_server'") &&
      assistantProtocolText.includes("source?: 'mcp_connector' | 'remote_server';"),
  );
  check(
    '077.customize-connectors.page-callback-source',
    workspacePageText.includes('const openCustomConnector = () => {') &&
      workspacePageText.includes('onCustomConnectorOpen: openCustomConnector') &&
      workspacePageText.includes('onCustomConnectorSubmit: createProjectCustomConnector') &&
      workspacePageText.includes('await workspaceAdapter.createProjectCustomConnector(input);'),
  );
  check(
    '077.customize-connectors.browser-smoke-source',
    smokeProjectsText.includes('captureCustomizeConnectorsCustomConnectorInteraction') &&
      smokeProjectsText.includes('submitConnectorFlow') &&
      smokeProjectsText.includes('cleanupRemoteServer') &&
      smokeProjectsText.includes('Customize OAuth smoke connector') &&
      smokeProjectsText.includes('validationState') &&
      smokeProjectsText.includes("detailAction?.disabled !== true"),
  );
  check(
    '077.customize-connectors.browser-smoke-ui-state',
    customizeConnectorSmoke?.location === '/customize/connectors' &&
      customizeConnectorSmoke?.initialDialog?.placeholders?.includes('Remote MCP server URL') &&
      customizeConnectorSmoke?.initialDialog?.placeholders?.includes('OAuth Client ID (optional)') &&
      customizeConnectorSmoke?.validationState?.text === "URL must start with 'https'" &&
      customizeConnectorSmoke?.validationState?.invalidUrlAriaInvalid === 'true' &&
      customizeConnectorSmoke?.validationState?.validHttpsErrorPresent === false &&
      customizeConnectorSmoke?.advancedStates?.initial?.visibleInputCount === 2 &&
      customizeConnectorSmoke?.advancedStates?.collapsed?.visibleInputCount === 0 &&
      customizeConnectorSmoke?.advancedStates?.reexpanded?.visibleInputCount === 2 &&
      customizeConnectorSmoke?.cancelState?.closed === true &&
      customizeConnectorSmoke?.cancelState?.mutationDelta === 0 &&
      customizeConnectorSmoke?.escapeState?.closed === true &&
      customizeConnectorSmoke?.escapeState?.mutationDelta === 0 &&
      customizeConnectorSmoke?.validDialog?.submitDisabled === false &&
      customizeConnectorSmoke?.rowVisible === true &&
      String(customizeConnectorSmoke?.rowText).includes('Needs attention') &&
      String(customizeConnectorSmoke?.detailText).includes(customizeConnectorSmoke?.connectorUrl) &&
      customizeConnectorSmoke?.detailAction?.disabled === true,
    { actual: customizeConnectorSmoke },
  );
  check('077.customize-connectors.browser-smoke-request-keys', sameArray(customizeConnectorSmoke?.postRequestKeys, expectedRequestKeys), {
    expected: expectedRequestKeys,
    actual: customizeConnectorSmoke?.postRequestKeys,
  });
  check('077.customize-connectors.browser-smoke-response-keys', sameArray(customizeConnectorSmoke?.postResponseKeys, expectedResponseKeys), {
    expected: expectedResponseKeys,
    actual: customizeConnectorSmoke?.postResponseKeys,
  });
  check('077.customize-connectors.browser-smoke-bootstrap-events', sameArray(customizeConnectorSmoke?.bootstrapEventNames, bootstrapEventNames()), {
    expected: bootstrapEventNames(),
    actual: customizeConnectorSmoke?.bootstrapEventNames,
  });
  check('077.customize-connectors.browser-smoke-standard-cleanup', customizeConnectorSmoke?.standardSubmit?.cleanupStatus === 204, {
    actual: customizeConnectorSmoke?.standardSubmit,
  });
  check('077.customize-connectors.browser-smoke-oauth-request-keys', sameArray(customizeConnectorSmoke?.oauthSubmit?.postRequestKeys, expectedOauthRequestKeys), {
    expected: expectedOauthRequestKeys,
    actual: customizeConnectorSmoke?.oauthSubmit?.postRequestKeys,
  });
  check(
    '077.customize-connectors.browser-smoke-oauth-redaction',
    customizeConnectorSmoke?.oauthSubmit?.postRequestBody?.custom_oauth_client_id === ':testClientId' &&
      customizeConnectorSmoke?.oauthSubmit?.postRequestBody?.custom_oauth_client_secret === '[redacted-credential]' &&
      customizeConnectorSmoke?.oauthSubmit?.postResponseBody?.has_custom_oauth_credentials === true &&
      customizeConnectorSmoke?.oauthSubmit?.postResponseBody?.custom_oauth_client_secret_mask === '[redacted-credential]' &&
      !JSON.stringify(customizeConnectorSmoke?.oauthSubmit ?? {}).includes(':testClientSecret'),
    { actual: customizeConnectorSmoke?.oauthSubmit },
  );
  check(
    '077.customize-connectors.browser-smoke-oauth-list-and-bootstrap-hide-credentials',
    customizeConnectorSmoke?.oauthSubmit?.listItem?.custom_oauth_client_id === null &&
      customizeConnectorSmoke?.oauthSubmit?.listItem?.custom_oauth_client_secret_mask === null &&
      customizeConnectorSmoke?.oauthSubmit?.listItem?.has_custom_oauth_credentials === true &&
      customizeConnectorSmoke?.oauthSubmit?.bootstrapServerListItem?.custom_oauth_client_id === null &&
      customizeConnectorSmoke?.oauthSubmit?.bootstrapServerListItem?.hasCustomOauthMaskKey === false &&
      customizeConnectorSmoke?.oauthSubmit?.bootstrapServerBase?.custom_oauth_client_id === null &&
      customizeConnectorSmoke?.oauthSubmit?.bootstrapServerBase?.hasCustomOauthMaskKey === false,
    { actual: customizeConnectorSmoke?.oauthSubmit },
  );
  check('077.customize-connectors.browser-smoke-oauth-bootstrap-events', sameArray(customizeConnectorSmoke?.oauthSubmit?.bootstrapEventNames, bootstrapEventNames()), {
    expected: bootstrapEventNames(),
    actual: customizeConnectorSmoke?.oauthSubmit?.bootstrapEventNames,
  });
  check('077.customize-connectors.browser-smoke-oauth-cleanup', customizeConnectorSmoke?.oauthSubmit?.cleanupStatus === 204, {
    actual: customizeConnectorSmoke?.oauthSubmit,
  });
}

function checkCustomizeConnectorsDirectoryConnector() {
  const customizeDirectorySmoke = localProjectsBrowserSummary.interactions?.customizeConnectorsDirectoryConnector;
  const fetchEvents = Array.isArray(customizeDirectorySmoke?.fetchEvents) ? customizeDirectorySmoke.fetchEvents : [];
  const listConnectors = findSummaryRequest(fetchEvents, {
    method: 'GET',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors$/,
  });
  const bootstrap = findSummaryRequest(fetchEvents, {
    method: 'GET',
    status: 200,
    pathRegex: /\/mcp\/v2\/bootstrap$/,
  });
  const create = findSummaryRequest(fetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/v2\/connectors$/,
    requestPredicate: (body) =>
      body?.name === customizeDirectorySmoke?.cardTitle && body?.provider === customizeDirectorySmoke?.provider,
  });
  const connect = findSummaryRequest(fetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'connected',
  });
  const remove = findSummaryRequest(fetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'available',
  });

  check(
    '071.customize-connectors.directory-source',
    assistantWorkspaceText.includes('onConnectorDirectoryBrowse') &&
      assistantWorkspaceText.includes('setDirectoryDialogOpen(true);') &&
      assistantWorkspaceText.includes("const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Connectors');") &&
      assistantWorkspaceText.includes('initialSection={directoryInitialSection}') &&
      assistantWorkspaceText.includes("setDirectoryInitialSection('Connectors');") &&
      assistantWorkspaceText.includes("setDirectoryInitialSection('Plugins');"),
  );
  check(
    '071.customize-connectors.directory-prefetch-source',
    workspaceBackendText.includes('async prefetchConnectorDirectory(): Promise<void>') &&
      workspaceBackendText.includes("this.request<OfficialConnectorListPayload>('/api/organizations/:organizationId/mcp/v2/connectors')") &&
      workspaceBackendText.includes("this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap')") &&
      workspacePageText.includes('const browseConnectorDirectory = () => {') &&
      workspacePageText.includes('workspaceAdapter.prefetchConnectorDirectory()') &&
      workspacePageText.includes('onConnectorDirectoryBrowse: browseConnectorDirectory'),
  );
  check(
    '071.customize-connectors.directory-browser-smoke-source',
    smokeProjectsText.includes('captureCustomizeConnectorsDirectoryConnectorInteraction') &&
      smokeProjectsText.includes('Customize Directory connector create POST') &&
      smokeProjectsText.includes('Customize Directory connector connect PATCH') &&
      smokeProjectsText.includes('Customize Directory connector remove PATCH'),
  );
  check(
    '071.customize-connectors.directory-browser-smoke-ui-state',
      customizeDirectorySmoke?.location === '/customize/connectors' &&
      customizeDirectorySmoke?.initialGridLabel === 'Connectors' &&
      customizeDirectorySmoke?.cardTitle === 'Slack' &&
      customizeDirectorySmoke?.provider === 'Slack' &&
      directoryInstallFlowLabelsMatch(customizeDirectorySmoke) &&
      customizeDirectorySmoke?.rowVisible === true &&
      String(customizeDirectorySmoke?.rowText).includes('Not connected') &&
      customizeDirectorySmoke?.detailAction?.text === 'Connect' &&
      customizeDirectorySmoke?.detailAction?.disabled === false,
    { actual: customizeDirectorySmoke },
  );
  check('071.customize-connectors.directory-prefetch-list-shape', shapeHasObjectKeys(listConnectors?.responseBodyShape, ['connectors']), {
    actual: listConnectors?.responseBodyShape,
  });
  check('071.customize-connectors.directory-prefetch-bootstrap-shape', shapeHasObjectKeys(bootstrap?.responseBodyShape, ['connectors', 'skills']), {
    actual: bootstrap?.responseBodyShape,
  });
  check(
    '071.customize-connectors.directory-create-request-keys',
    sameArray(customizeDirectorySmoke?.createRequestKeys, [...officialConnectorCreateKeys].sort()),
    { expected: [...officialConnectorCreateKeys].sort(), actual: customizeDirectorySmoke?.createRequestKeys },
  );
  check(
    '071.customize-connectors.directory-create-official-request-keys',
    sameArray(customizeDirectorySmoke?.createRequestKeys, [...officialConnectorCreateKeys].sort()),
    { expected: [...officialConnectorCreateKeys].sort(), actual: customizeDirectorySmoke?.createRequestKeys },
  );
  check('071.customize-connectors.directory-connect-request-keys', sameArray(customizeDirectorySmoke?.connectRequestKeys, [...officialConnectorUpdateKeys].sort()), {
    expected: [...officialConnectorUpdateKeys].sort(),
    actual: customizeDirectorySmoke?.connectRequestKeys,
  });
  check('071.customize-connectors.directory-connect-official-request-keys', sameArray(customizeDirectorySmoke?.connectRequestKeys, [...officialConnectorUpdateKeys].sort()), {
    expected: [...officialConnectorUpdateKeys].sort(),
    actual: customizeDirectorySmoke?.connectRequestKeys,
  });
  check('071.customize-connectors.directory-remove-request-keys', sameArray(customizeDirectorySmoke?.removeRequestKeys, [...officialConnectorUpdateKeys].sort()), {
    expected: [...officialConnectorUpdateKeys].sort(),
    actual: customizeDirectorySmoke?.removeRequestKeys,
  });
  check('071.customize-connectors.directory-remove-official-request-keys', sameArray(customizeDirectorySmoke?.removeRequestKeys, [...officialConnectorUpdateKeys].sort()), {
    expected: [...officialConnectorUpdateKeys].sort(),
    actual: customizeDirectorySmoke?.removeRequestKeys,
  });
  check('071.customize-connectors.directory-create-response', shapeHasObjectKeys(create?.responseBodyShape, ['connector']) && responseBody(create)?.connector?.status === 'available', {
    actual: responseBody(create) ?? create?.responseBodyShape,
  });
  check('071.customize-connectors.directory-connect-request', Boolean(connect), {
    actual: connect ? { path: connect.path, body: requestBody(connect), status: connect.status } : fetchEvents,
  });
  check('071.customize-connectors.directory-remove-request', Boolean(remove), {
    actual: remove ? { path: remove.path, body: requestBody(remove), status: remove.status } : fetchEvents,
  });
}

function checkCustomizeSkillsLifecycle() {
  const customizeSkillsSmoke = localProjectsBrowserSummary.interactions?.customizeSkills;
  const fetchEvents = Array.isArray(customizeSkillsSmoke?.fetchEvents) ? customizeSkillsSmoke.fetchEvents : [];
  const create = findSummaryRequest(fetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/skills$/,
    requestPredicate: (body) => body?.name === customizeSkillsSmoke?.skillName,
  });
  const disable = findSummaryRequest(fetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled',
  });
  const enable = findSummaryRequest(fetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled',
  });

  check(
    '071.customize-skills.lifecycle-source',
    assistantWorkspaceText.includes('function SkillsSurface({') &&
      assistantWorkspaceText.includes('onSkillCreate') &&
      assistantWorkspaceText.includes('onSkillStatusChange') &&
      assistantWorkspaceText.includes('aria-label={text.workspace.addSkill}') &&
      assistantWorkspaceText.includes("t('searchSkills', 'Search skills')") &&
      workspacePageText.includes('const createSkill = async (input: WorkspaceSkillCreateInput) => {') &&
      workspacePageText.includes('const updateSkillStatus = async (skillId: string, status: string) => {') &&
      workspacePageText.includes('isSkillStatus(status)') &&
      workspaceBackendText.includes("this.request<OfficialSkillResponsePayload>('/api/organizations/:organizationId/skills'") &&
      workspaceBackendText.includes("this.request<OfficialSkillResponsePayload>(`/api/organizations/:organizationId/skills/${encodeURIComponent(skillId)}`"),
  );
  check(
    '071.customize-skills.browser-smoke-source',
    smokeProjectsText.includes('captureCustomizeSkillsInteraction') &&
      smokeProjectsText.includes('Customize Skills create POST') &&
      smokeProjectsText.includes('Customize Skills disable PATCH') &&
      smokeProjectsText.includes('Customize Skills enable PATCH'),
  );
  check(
    '071.customize-skills.browser-smoke-ui-state',
    customizeSkillsSmoke?.location === '/customize/skills' &&
      customizeSkillsSmoke?.heading === 'Skills' &&
      customizeSkillsSmoke?.activeCustomizeLink === 'page' &&
      String(customizeSkillsSmoke?.searchState?.rowText).includes('Code review') &&
      customizeSkillsSmoke?.rowVisible === true &&
      String(customizeSkillsSmoke?.rowText).includes(customizeSkillsSmoke?.skillName) &&
      String(customizeSkillsSmoke?.detailText).includes('Preserve source boundaries') &&
      customizeSkillsSmoke?.afterDisableButton?.text === 'Enable' &&
      customizeSkillsSmoke?.afterEnableButton?.text === 'Disable',
    { actual: customizeSkillsSmoke },
  );
  check(
    '071.customize-skills.create-request-keys',
    sameArray(customizeSkillsSmoke?.createRequestKeys, [...officialSkillCreateKeys].sort()),
    { expected: [...officialSkillCreateKeys].sort(), actual: customizeSkillsSmoke?.createRequestKeys },
  );
  check(
    '071.customize-skills.create-official-request-keys',
    sameArray(customizeSkillsSmoke?.createRequestKeys, [...officialSkillCreateKeys].sort()),
    { expected: [...officialSkillCreateKeys].sort(), actual: customizeSkillsSmoke?.createRequestKeys },
  );
  check('071.customize-skills.disable-request-keys', sameArray(customizeSkillsSmoke?.disableRequestKeys, [...officialSkillUpdateKeys].sort()), {
    expected: [...officialSkillUpdateKeys].sort(),
    actual: customizeSkillsSmoke?.disableRequestKeys,
  });
  check('071.customize-skills.disable-official-request-keys', sameArray(customizeSkillsSmoke?.disableRequestKeys, [...officialSkillUpdateKeys].sort()), {
    expected: [...officialSkillUpdateKeys].sort(),
    actual: customizeSkillsSmoke?.disableRequestKeys,
  });
  check('071.customize-skills.enable-request-keys', sameArray(customizeSkillsSmoke?.enableRequestKeys, [...officialSkillUpdateKeys].sort()), {
    expected: [...officialSkillUpdateKeys].sort(),
    actual: customizeSkillsSmoke?.enableRequestKeys,
  });
  check('071.customize-skills.enable-official-request-keys', sameArray(customizeSkillsSmoke?.enableRequestKeys, [...officialSkillUpdateKeys].sort()), {
    expected: [...officialSkillUpdateKeys].sort(),
    actual: customizeSkillsSmoke?.enableRequestKeys,
  });
  check('071.customize-skills.create-response', shapeHasObjectKeys(create?.responseBodyShape, ['skill']) && responseBody(create)?.skill?.status === 'enabled', {
    actual: responseBody(create) ?? create?.responseBodyShape,
  });
  check('071.customize-skills.disable-request', Boolean(disable), {
    actual: disable ? { path: disable.path, body: requestBody(disable), status: disable.status } : fetchEvents,
  });
  check('071.customize-skills.enable-request', Boolean(enable), {
    actual: enable ? { path: enable.path, body: requestBody(enable), status: enable.status } : fetchEvents,
  });
}

function checkCustomizeOverviewActions() {
  const customizeOverviewSmoke = localProjectsBrowserSummary.interactions?.customizeOverview;
  const customizeSidePanelPluginsSmoke = localProjectsBrowserSummary.interactions?.customizeSidePanelPlugins;
  const officialOverview = official054.officialCustomizeOverview ?? {};
  const officialVisibleStructure = Array.isArray(officialOverview.visibleStructure)
    ? officialOverview.visibleStructure.join('\n')
    : '';
  const officialFanout = Array.isArray(officialOverview.networkFanout) ? officialOverview.networkFanout.join('\n') : '';
  const actionRows = Array.isArray(customizeOverviewSmoke?.initial?.actionRows)
    ? customizeOverviewSmoke.initial.actionRows.map((item) => item?.text ?? '')
    : [];
  const panelLinks = Array.isArray(customizeOverviewSmoke?.initial?.panelLinks)
    ? customizeOverviewSmoke.initial.panelLinks.map((item) => item?.text ?? '')
    : [];
  const pluginOpenings = [
    customizeOverviewSmoke?.mainBrowsePlugins,
    customizeOverviewSmoke?.sideBrowsePlugins,
    customizeOverviewSmoke?.addPlugin,
  ];
  const pluginOpeningCards = pluginOpenings.flatMap((entry) =>
    Array.isArray(entry?.opened?.cards) ? entry.opened.cards.map((card) => card?.title) : [],
  );
  const sidePanelPluginOpenings = [
    customizeSidePanelPluginsSmoke?.connectors?.browsePlugins,
    customizeSidePanelPluginsSmoke?.connectors?.addPlugin,
    customizeSidePanelPluginsSmoke?.skills?.browsePlugins,
    customizeSidePanelPluginsSmoke?.skills?.addPlugin,
  ];
  const sidePanelPluginCards = sidePanelPluginOpenings.flatMap((entry) =>
    Array.isArray(entry?.opened?.cards) ? entry.opened.cards.map((card) => card?.title) : [],
  );
  const skillsSurfaceSource = sourceSliceBetween(assistantWorkspaceText, 'function SkillsSurface({', 'function ConnectorsSurface({');
  const connectorsSurfaceSource = sourceSliceBetween(assistantWorkspaceText, 'function ConnectorsSurface({', 'function handleCustomizeLinkClick(');

  check(
    '054.customize-overview.official-actions-evidence',
    officialOverview.route === 'https://claude.ai/customize' &&
      officialVisibleStructure.includes('Secondary Customize panel exposes Skills, Connectors, Personal plugins, Add plugin, and Browse plugins.') &&
      officialVisibleStructure.includes('Main overview exposes three large action rows: Connect your apps, Create new skills, and Browse plugins.'),
    { actual: officialOverview },
  );
  check(
    '054.customize-overview.official-fanout-evidence',
    officialFanout.includes('GET /api/organizations/[uuid]/marketplaces/list-default-marketplaces') &&
      officialFanout.includes('GET /api/organizations/[uuid]/plugins/list-plugins?enabled_only=true') &&
      officialFanout.includes('GET /api/organizations/[uuid]/memory/settings') &&
      officialFanout.includes('GET /api/claude_code/organizations/[uuid]/user_settings'),
    { actual: officialOverview.networkFanout },
  );
  check(
    '054.customize-overview.source-uses-shared-directory',
    assistantWorkspaceText.includes('function CustomizeOverviewSurface({') &&
      assistantWorkspaceText.includes('function CustomizePersonalPluginsPanel({ onOpenPluginsDirectory }') &&
      assistantWorkspaceText.includes('const openPluginsDirectory = () => setDirectoryDialogOpen(true);') &&
      assistantWorkspaceText.includes('<CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />') &&
      assistantWorkspaceText.includes('<ProjectDirectoryDialog') &&
      assistantWorkspaceText.includes('initialSection="Plugins"') &&
      !sourceSliceBetween(assistantWorkspaceText, 'function CustomizeOverviewSurface({', 'function RouteSurface({').includes('<button type="button">\n          <span>\n            <strong>Browse plugins</strong>'),
  );
  check(
    '054.customize-side-panel-plugins.source-shared-entrypoints',
    skillsSurfaceSource.includes('<CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />') &&
      skillsSurfaceSource.includes('const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);') &&
      skillsSurfaceSource.includes('initialSection="Plugins"') &&
      connectorsSurfaceSource.includes('<CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />') &&
      connectorsSurfaceSource.includes("const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Connectors');") &&
      connectorsSurfaceSource.includes("setDirectoryInitialSection('Plugins');") &&
      connectorsSurfaceSource.includes('initialSection={directoryInitialSection}') &&
      !skillsSurfaceSource.includes('<button type="button">Browse plugins</button>') &&
      !connectorsSurfaceSource.includes('<button type="button">Browse plugins</button>'),
  );
  check(
    '054.customize-overview.route-prefetch-source',
    workspacePageText.includes('workspaceAdapter.prefetchCustomizeRoute(customizeView)') &&
      workspaceBackendText.includes("async prefetchCustomizeRoute(view: 'overview' | 'connectors' | 'skills'): Promise<void>") &&
      workspaceBackendText.includes("this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces')") &&
      workspaceBackendText.includes("this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true')") &&
      workspaceBackendText.includes("this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings')"),
  );
  check(
    '054.customize-overview.browser-smoke-source',
      smokeProjectsText.includes('captureCustomizeOverviewInteraction') &&
      smokeProjectsText.includes('captureCustomizeSidePanelPluginEntrypoints') &&
      smokeProjectsText.includes('Connect your apps') &&
      smokeProjectsText.includes('Create new skills') &&
      smokeProjectsText.includes('Browse plugins') &&
      smokeProjectsText.includes("sections.includes('Plugins')") &&
      smokeProjectsText.includes("entry.opened.sections?.includes('Plugins')") &&
      smokeProjectsText.includes("cards.includes('Datadog') || cards.includes('Lusha')"),
  );
  check(
    '054.customize-overview.browser-smoke-ui-state',
    customizeOverviewSmoke?.initial?.location === '/customize' &&
      customizeOverviewSmoke?.initial?.panelHeading === 'Customize' &&
      panelLinks.includes('Skills') &&
      panelLinks.includes('Connectors') &&
      actionRows.some((label) => label.includes('Connect your apps')) &&
      actionRows.some((label) => label.includes('Create new skills')) &&
      actionRows.some((label) => label.includes('Browse plugins')) &&
      String(customizeOverviewSmoke?.initial?.personalPlugins?.text ?? '').includes('Personal plugins') &&
      String(customizeOverviewSmoke?.initial?.personalPlugins?.text ?? '').includes('Browse plugins'),
    { actual: customizeOverviewSmoke?.initial },
  );
  check(
    '054.customize-overview.browser-smoke-navigation-state',
    customizeOverviewSmoke?.connectAppsNavigation?.location === '/customize/connectors' &&
      customizeOverviewSmoke?.connectAppsNavigation?.heading === 'Connectors' &&
      customizeOverviewSmoke?.connectAppsNavigation?.activeCustomizeLink?.ariaCurrent === 'page' &&
      customizeOverviewSmoke?.createSkillsNavigation?.location === '/customize/skills' &&
      customizeOverviewSmoke?.createSkillsNavigation?.heading === 'Skills' &&
      customizeOverviewSmoke?.createSkillsNavigation?.activeCustomizeLink?.ariaCurrent === 'page',
    { actual: customizeOverviewSmoke },
  );
  check(
    '054.customize-overview.browser-smoke-plugin-directory-state',
    pluginOpenings.length === 3 &&
      pluginOpenings.every((entry) => entry?.opened?.present === true && entry.opened.sections?.includes('Plugins') && entry.closed === true) &&
      pluginOpeningCards.includes('Datadog') &&
      pluginOpeningCards.includes('Lusha'),
    { actual: pluginOpenings },
  );
  check(
    '054.customize-side-panel-plugins.browser-smoke-state',
    customizeSidePanelPluginsSmoke?.connectors?.location === '/customize/connectors' &&
      customizeSidePanelPluginsSmoke?.connectors?.heading === 'Connectors' &&
      customizeSidePanelPluginsSmoke?.connectors?.activeCustomizeLink?.ariaCurrent === 'page' &&
      customizeSidePanelPluginsSmoke?.skills?.location === '/customize/skills' &&
      customizeSidePanelPluginsSmoke?.skills?.heading === 'Skills' &&
      customizeSidePanelPluginsSmoke?.skills?.activeCustomizeLink?.ariaCurrent === 'page' &&
      sidePanelPluginOpenings.length === 4 &&
      sidePanelPluginOpenings.every((entry) => entry?.opened?.present === true && entry.opened.selectedSection === 'Plugins' && entry.closed === true) &&
      sidePanelPluginCards.includes('Datadog') &&
      sidePanelPluginCards.includes('Lusha'),
    { actual: customizeSidePanelPluginsSmoke },
  );
}

function checkProjectsProtocolRequestKeySingleSource() {
  for (const exportName of [
    'officialProjectMutationKeys',
    'officialProjectDocumentCreateKeys',
    'officialProjectSyncCreateKeys',
    'officialProjectSyncUpdateKeys',
    'officialProjectSyncDeleteManyKeys',
    'officialProjectSyncSourceTypes',
    'officialProjectSyncStatusStates',
    'officialConnectorCreateKeys',
    'officialConnectorUpdateKeys',
    'officialRemoteServerCreateKeys',
    'officialSkillCreateKeys',
    'officialSkillUpdateKeys',
  ]) {
    check(`projectsProtocol.${exportName}.protocol-export`, assistantProtocolText.includes(`export const ${exportName}`));
    check(`projectsProtocol.${exportName}.backend-import`, backendServerText.includes(exportName));
  }

  for (const [setName, sourceName] of [
    ['officialProjectMutationKeySet', 'officialProjectMutationKeys'],
    ['officialProjectDocumentCreateKeySet', 'officialProjectDocumentCreateKeys'],
    ['officialProjectSyncCreateKeySet', 'officialProjectSyncCreateKeys'],
    ['officialProjectSyncUpdateKeySet', 'officialProjectSyncUpdateKeys'],
    ['officialProjectSyncDeleteManyKeySet', 'officialProjectSyncDeleteManyKeys'],
    ['officialProjectSyncSourceTypeSet', 'officialProjectSyncSourceTypes'],
    ['officialProjectSyncStatusStateSet', 'officialProjectSyncStatusStates'],
    ['officialConnectorCreateKeySet', 'officialConnectorCreateKeys'],
    ['officialConnectorUpdateKeySet', 'officialConnectorUpdateKeys'],
    ['officialRemoteServerCreateKeySet', 'officialRemoteServerCreateKeys'],
    ['officialSkillCreateKeySet', 'officialSkillCreateKeys'],
    ['officialSkillUpdateKeySet', 'officialSkillUpdateKeys'],
  ]) {
    check(
      `projectsProtocol.${setName}.derived-from-protocol`,
      backendServerText.includes(`const ${setName}: ReadonlySet<string> = new Set(${sourceName});`),
    );
  }

  check(
    'projectsProtocol.server.no-local-project-mutation-key-array',
    !backendServerText.includes("const officialProjectMutationKeys = new Set(['name'"),
  );
  check(
    'projectsProtocol.server.no-local-project-sync-source-type-array',
    !backendServerText.includes('const officialProjectSyncSourceTypes = new Set(['),
  );
  check(
    'projectsProtocol.server.no-local-connector-create-key-array',
    !backendServerText.includes("const officialConnectorCreateKeys = new Set(['name'"),
  );
  check(
    'projectsProtocol.server.no-local-remote-server-create-key-array',
    !backendServerText.includes('const officialRemoteServerCreateKeys = new Set(['),
  );
  check(
    'projectsProtocol.server.no-local-skill-create-key-array',
    !backendServerText.includes("const officialSkillCreateKeys = new Set(['name'"),
  );
}

function checkProjectsRouteOfficialHeaders() {
  const observed = official053.commonRequestHeaderNames ?? [];
  const appManagedHeaders = [
    'anthropic-anonymous-id',
    'anthropic-client-platform',
    'anthropic-client-sha',
    'anthropic-client-version',
    'anthropic-device-id',
    'content-type',
    'traceparent',
    'tracestate',
    'x-activity-session-id',
    'x-datadog-origin',
    'x-datadog-parent-id',
    'x-datadog-sampling-priority',
    'x-datadog-trace-id',
  ];
  const browserManagedHeaders = [
    'Referer',
    'User-Agent',
    'sec-ch-ua',
    'sec-ch-ua-mobile',
    'sec-ch-ua-platform',
  ];
  const dynamicSensitiveHeaders = [
    'anthropic-anonymous-id',
    'anthropic-client-sha',
    'anthropic-device-id',
    'traceparent',
    'tracestate',
    'x-activity-session-id',
    'x-datadog-parent-id',
    'x-datadog-trace-id',
  ];

  check('053.projects-route.header-evidence-present', official053.route === '/projects' && official053.source.includes('official Claude web'));
  check('053.projects-route.official-app-managed-headers', appManagedHeaders.every((header) => includesHeaderName(observed, header)), {
    expected: appManagedHeaders,
    actual: observed,
  });
  check('053.projects-route.official-browser-managed-headers', browserManagedHeaders.every((header) => includesHeaderName(observed, header)), {
    expected: browserManagedHeaders,
    actual: observed,
  });
  check(
    '053.projects-route.dynamic-header-redaction-boundary',
    dynamicSensitiveHeaders.every((header) => includesHeaderName(official053.sensitiveHeaderValuesRedacted ?? [], header)),
    { expected: dynamicSensitiveHeaders, actual: official053.sensitiveHeaderValuesRedacted },
  );
  check(
    '053.projects-route.frontend-single-helper-source',
    appManagedHeaders.every((header) => sourceIncludesHeaderName(officialClientHeadersText, header)) &&
      officialClientHeadersText.includes('function officialTraceHeaders()') &&
      officialClientHeadersText.includes('function randomHex(byteCount: number)') &&
      officialClientHeadersText.includes('function decimalIdFromHex(hex: string)') &&
      workspaceBackendText.includes("import { officialClientHeaders } from './officialClientHeaders';") &&
      workspaceBackendText.includes('...officialClientHeaders(),'),
  );
}

function checkProjectsInAppBrowserLoginBoundary() {
  check('iab.projects-login-boundary.result', iabLoginDrop.result === 'login_boundary_after_reload', {
    actual: iabLoginDrop.result,
  });
  check('iab.projects-login-boundary.route', iabLoginDrop.startUrl === 'https://claude.ai/projects', {
    actual: iabLoginDrop.startUrl,
  });
  check('iab.projects-login-boundary.final-url', iabLoginDrop.finalUrl === 'https://claude.ai/login?from=logout', {
    actual: iabLoginDrop.finalUrl,
  });
  check('iab.projects-login-boundary.title', iabLoginDrop.finalTitle === 'Sign in - Claude', {
    actual: iabLoginDrop.finalTitle,
  });
  check(
    'iab.projects-login-boundary.observations',
    Array.isArray(iabLoginDrop.observations) &&
      iabLoginDrop.observations.some((item) => String(item).includes('authenticated Projects shell')) &&
      iabLoginDrop.observations.some((item) => String(item).includes('no Projects workspace API fan-out')),
    { actual: iabLoginDrop.observations },
  );
  check(
    'iab.projects-login-boundary.safety',
    iabLoginDrop.safety?.credentialHeadersPersisted === false &&
      iabLoginDrop.safety?.dynamicTraceValuesPersisted === false &&
      iabLoginDrop.safety?.requestBodiesPersisted === false,
    { actual: iabLoginDrop.safety },
  );
}

function checkProjectsV2AndCountSchema() {
  const active = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'is_archived=false'],
    bodyPredicate: (body) => Array.isArray(body?.data) && isObject(body?.pagination),
  });
  const archived = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'is_archived=true'],
    bodyPredicate: (body) => Array.isArray(body?.data) && isObject(body?.pagination),
  });
  const count = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects/count'],
    bodyPredicate: (body) => Number.isFinite(body?.count),
  });
  const legacyStarred = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects?', 'include_harmony_projects=true', 'starred=true'],
    pathExcludes: ['include_counts=true'],
    bodyPredicate: Array.isArray,
  });
  const invalidOrg = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 404,
    pathIncludes: ['/organizations/not-a-uuid/projects_v2'],
  });
  const projectFields = official080.evidence.projectsV2Hook.projectFieldsConsumedByOfficialClient;
  const activeBody = responseBody(active);
  const archivedBody = responseBody(archived);
  const firstActiveProject = activeBody?.data?.[0];
  const expectedProjectKeys = [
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
  const expectedProjectPermissions = [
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
  const officialSidebarPreview = official077.ui?.afterSubmit?.bodyPreview ?? '';
  const sidebarSmoke = localProjectsBrowserSummary.interactions?.projectListVisualMetrics?.base?.sidebarProjectShortcuts;

  check('080.projects-v2.active-shape', Boolean(active), { actual: compactEntry(active) });
  check('080.projects-v2.archived-shape', Boolean(archived), { actual: compactEntry(archived) });
  check('080.projects-v2.pagination-fields', hasPaginationShape(responseBody(active)?.pagination), {
    actual: responseBody(active)?.pagination,
  });
  check(
    '080.projects-v2.active-pagination-values',
    activeBody?.pagination?.limit === 30 &&
      activeBody?.pagination?.offset === 0 &&
      Number.isInteger(activeBody?.pagination?.total) &&
      activeBody?.pagination?.total === activeBody?.data?.length &&
      activeBody?.pagination?.has_more === false,
    { actual: activeBody?.pagination, rowCount: activeBody?.data?.length },
  );
  check(
    '080.projects-v2.archived-pagination-values',
    archivedBody?.pagination?.limit === 30 &&
      archivedBody?.pagination?.offset === 0 &&
      Number.isInteger(archivedBody?.pagination?.total) &&
      archivedBody?.pagination?.total === archivedBody?.data?.length &&
      archivedBody?.pagination?.has_more === false,
    { actual: archivedBody?.pagination, rowCount: archivedBody?.data?.length },
  );
  check(
    '080.projects-v2.project-fields',
    responseBody(active)?.data?.every((project) => projectFields.every((field) => hasDeepField(project, field))),
    { expected: projectFields },
  );
  check('080.projects-v2.project-item-keys', sameArray(keysOf(firstActiveProject), expectedProjectKeys), {
    expected: expectedProjectKeys,
    actual: keysOf(firstActiveProject),
  });
  check(
    '080.projects-v2.project-item-official-scalars',
    typeof firstActiveProject?.uuid === 'string' &&
      typeof firstActiveProject?.name === 'string' &&
      typeof firstActiveProject?.description === 'string' &&
      firstActiveProject?.is_private === true &&
      typeof firstActiveProject?.is_starred === 'boolean' &&
      firstActiveProject?.is_starter_project === false &&
      firstActiveProject?.is_harmony_project === false &&
      firstActiveProject?.type === null &&
      firstActiveProject?.subtype === null &&
      firstActiveProject?.archiver === null &&
      firstActiveProject?.archived_at === null &&
      typeof firstActiveProject?.created_at === 'string' &&
      typeof firstActiveProject?.updated_at === 'string' &&
      isIntegerOrNull(firstActiveProject?.docs_count) &&
      isIntegerOrNull(firstActiveProject?.files_count) &&
      typeof firstActiveProject?.prompt_template === 'string' &&
      firstActiveProject?.organization_role === 'none',
    { actual: firstActiveProject },
  );
  check(
    '080.projects-v2.project-item-creator-settings-permissions',
    firstActiveProject?.creator?.uuid === '00000000-0000-4000-8000-000000000001' &&
      firstActiveProject?.creator?.full_name === 'Claude user' &&
      isObject(firstActiveProject?.settings) &&
      sameArray(Object.keys(firstActiveProject?.settings).sort(), []) &&
      sameArray(firstActiveProject?.permissions, expectedProjectPermissions),
    {
      actual: {
        creator: firstActiveProject?.creator,
        settings: firstActiveProject?.settings,
        permissions: firstActiveProject?.permissions,
      },
    },
  );
  check('080.projects-v2.count-shape', Boolean(count), { actual: responseBody(count) });
  check('080.projects-v2.legacy-starred-array', Boolean(legacyStarred), { actual: compactEntry(legacyStarred) });
  check('080.projects-v2.invalid-org-404', Boolean(invalidOrg), { actual: compactEntry(invalidOrg) });
  check('077.sidebar-projects.official-all-projects-basis', officialSidebarPreview.includes('All projects') && official077.ui?.afterSubmit?.href === 'https://claude.ai/project/:projectId', {
    actual: { includesAllProjects: officialSidebarPreview.includes('All projects'), href: official077.ui?.afterSubmit?.href },
  });
  check(
    '077.sidebar-projects.starred-source',
      workspaceBackendText.includes('sidebarProjects: ProjectSummary[]') &&
      workspaceBackendText.includes('async listSidebarProjects()') &&
      workspaceBackendText.includes('this.starredProjectsV2Path()') &&
      workspacePageText.includes('const sidebarProjects = (workspace?.sidebarProjects ?? []).map(toProjectItem)') &&
      workspacePageText.includes('sidebarProjects,') &&
      backendStoreText.includes("id: 'proj-draft-workspace'") &&
      backendStoreText.includes('starred: true'),
  );
  check(
    '077.sidebar-projects.ui-source',
    assistantWorkspaceText.includes("| 'sidebarProjects'") &&
      assistantWorkspaceText.includes('aria-label={text.workspace.projectsShortcuts}') &&
      assistantWorkspaceText.includes('aria-label={text.workspace.allProjects}') &&
      assistantWorkspaceText.includes('<span>{text.workspace.allProjects}</span>') &&
      assistantWorkspaceText.includes('sidebarProjects.slice(0, 5)') &&
      assistantWorkspaceText.includes("handleRouteClick(event, 'projects', onRouteChange, `/project/${project.id}`)"),
  );
  check(
    '077.sidebar-projects.browser-smoke-state',
    sidebarSmoke?.section?.ariaLabel === 'Projects shortcuts' &&
      sidebarSmoke?.allProjects?.text === 'All projects' &&
      sidebarSmoke?.allProjects?.href === '/projects' &&
      Array.isArray(sidebarSmoke?.rows) &&
      sidebarSmoke?.projectRowCount >= 1 &&
      sidebarSmoke?.rows.every((row) => typeof row.href === 'string' && row.href.startsWith('/project/') && typeof row.dataProjectId === 'string' && row.dataProjectId.length > 0 && typeof row.text === 'string' && row.text.length > 0),
    { actual: sidebarSmoke },
  );
}

function checkProjectDetailSubresources() {
  const detail = findProjectDetailEntry(projectsNetwork);
  const accounts = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/accounts$/,
    bodyPredicate: (body) => Array.isArray(body) && body.every((entry) => entry?.account?.uuid && entry?.role),
  });
  const permissions = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/permissions$/,
    bodyPredicate: (body) => Array.isArray(body?.permissions),
  });
  const roles = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/roles$/,
    bodyPredicate: (body) => Array.isArray(body?.group_assignments),
  });
  const grantableGroups = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/grantable_share_groups'],
    bodyPredicate: (body) => Array.isArray(body?.groups),
  });
  const organizationShares = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/organizations\/[^/]+\/shares$/,
    bodyPredicate: (body) =>
      Array.isArray(body) &&
      !Object.prototype.hasOwnProperty.call(body, 'shares') &&
      !Object.prototype.hasOwnProperty.call(body, 'has_more'),
  });
  const kbStats = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/kb\/stats$/,
    bodyPredicate: hasKbStatsShape,
  });
  const docsList = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    bodyPredicate: Array.isArray,
  });
  const docsCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    bodyPredicate: hasDocShape,
  });
  const docsInvalidField = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    requestPredicate: (body) => body?.localPreview === 'retired local alias',
    bodyPredicate: (body) => JSON.stringify(body).includes('project document field is not supported: localPreview'),
  });
  const docsDetail = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/docs\/[^/]+$/,
    bodyPredicate: hasDocShape,
  });
  const docsDelete = findNetworkEntry(projectsNetwork, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/docs\/[^/]+$/,
    bodyPredicate: (body) => Boolean(body?.uuid),
  });
  const docsDetailAfterDelete = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 404,
    pathRegex: /\/projects\/[^/]+\/docs\/[^/]+$/,
    bodyPredicate: (body) => JSON.stringify(body).includes('Project document not found'),
  });
  const syncsList = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\?calculate_size=false$/,
    bodyPredicate: Array.isArray,
  });
  const filesList = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/files$/,
    bodyPredicate: Array.isArray,
  });
  const syncStatus = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/sync$/,
    bodyPredicate: (body) => Boolean(body?.project_uuid && body?.status && Array.isArray(body?.pending_syncs)),
  });
  const knowledge = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    bodyPredicate: (body) => Array.isArray(body?.knowledge),
  });
  const knowledgeTextRetiredSourceRejected = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'text' && !Object.prototype.hasOwnProperty.call(body ?? {}, 'unsupportedFieldProbe'),
    bodyPredicate: (body) => JSON.stringify(body).includes('project knowledge source type is not supported'),
  });
  const syncPost = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 202,
    pathRegex: /\/projects\/[^/]+\/sync$/,
    bodyPredicate: (body) =>
      body?.kb_resync_status === 'no_op' &&
      body?.conversation_backfill_triggered === true &&
      body?.gdrive_resource_backfill_triggered === false,
  });
  const requiredPermissions = official081.evidence.permissionsHook.fieldsConsumed
    .map((item) => item.match(/permissions\.includes\(([^)]+)\)/)?.[1])
    .filter(Boolean);
  const docsCreateRequest = requestBody(docsCreate);
  const docsCreateResponse = responseBody(docsCreate);
  const docsDetailResponse = responseBody(docsDetail);
  const docsDeleteResponse = responseBody(docsDelete);
  const docsProjectId = docsCreate?.path?.match(/\/projects\/([^/]+)\/docs$/)?.[1];
  const expectedDocumentKeys = ['content', 'created_at', 'file_name', 'file_size', 'project_uuid', 'source_type', 'updated_at', 'uuid'];
  const rolesResponse = responseBody(roles);
  const grantableGroupsResponse = responseBody(grantableGroups);
  const organizationSharesResponse = responseBody(organizationShares);
  const kbStatsResponse = responseBody(kbStats);
  const expectedKbStatsKeys = ['knowledge_size', 'max_knowledge_size', 'project_knowledge_search_threshold', 'use_project_knowledge_search'];

  check('081.project-detail.detail-object', hasProjectDetailShape(responseBody(detail)), { actual: compactEntry(detail) });
  check('081.project-detail.accounts-array', Boolean(accounts), { actual: compactEntry(accounts) });
  check(
    '081.project-detail.permissions-array',
    Boolean(permissions) && requiredPermissions.every((permission) => responseBody(permissions).permissions.includes(permission)),
    { expected: requiredPermissions, actual: responseBody(permissions)?.permissions },
  );
  check('081.project-detail.roles-shape', Boolean(roles), { actual: compactEntry(roles) });
  check('081.project-detail.grantable-groups-shape', Boolean(grantableGroups), { actual: compactEntry(grantableGroups) });
  check('081.project-detail.organization-shares-shape', Boolean(organizationShares), { actual: responseBody(organizationShares) });
  check('081.project-detail.kb-stats-shape', Boolean(kbStats), { actual: responseBody(kbStats) });
  check(
    '081.project-detail.roles-response-keys',
    sameArray(keysOf(rolesResponse), ['group_assignments']) && Array.isArray(rolesResponse?.group_assignments),
    { actual: rolesResponse },
  );
  check(
    '081.project-detail.grantable-groups-response-keys',
    sameArray(keysOf(grantableGroupsResponse), ['groups']) && Array.isArray(grantableGroupsResponse?.groups),
    { actual: grantableGroupsResponse },
  );
  check(
    '081.project-detail.organization-shares-response-keys',
    Array.isArray(organizationSharesResponse) &&
      !Object.prototype.hasOwnProperty.call(organizationSharesResponse, 'shares') &&
      !Object.prototype.hasOwnProperty.call(organizationSharesResponse, 'has_more'),
    { actual: organizationSharesResponse },
  );
  check(
    '081.project-detail.kb-stats-response-keys',
    sameArray(keysOf(kbStatsResponse), expectedKbStatsKeys) && hasKbStatsShape(kbStatsResponse) && kbStatsResponse?.max_knowledge_size > 0,
    { expected: expectedKbStatsKeys, actual: kbStatsResponse },
  );
  check(
    '081.project-detail.kb-stats-bundle-source',
    assistantProtocolText.includes('knowledgeStats: OfficialProjectKnowledgeStatsPayload;') &&
      workspaceBackendText.includes('knowledgeStats, knowledge, syncSources') &&
      workspaceBackendText.includes('this.request<OfficialProjectKnowledgeStatsPayload>') &&
      workspaceBackendText.includes('/kb/stats') &&
      workspacePageText.includes('projectKnowledgeStats: [') &&
      workspacePageText.includes('toProjectKnowledgeStatsSummary(projectId, detail)') &&
      workspacePageText.includes('stats: detail.knowledgeStats'),
  );
  check('081.project-detail.docs-list-array', Boolean(docsList), { actual: compactEntry(docsList) });
  check('081.project-detail.docs-create-shape', Boolean(docsCreate), { actual: keysOf(responseBody(docsCreate)) });
  check('081.project-detail.docs-detail-shape', Boolean(docsDetail), { actual: keysOf(responseBody(docsDetail)) });
  check('081.project-detail.docs-delete-shape', Boolean(docsDelete), { actual: responseBody(docsDelete) });
  check('081.project-detail.docs-invalid-field-rejected', Boolean(docsInvalidField), { actual: compactEntry(docsInvalidField) });
  check('081.project-detail.docs-create-request-keys', sameKeys(docsCreateRequest, officialProjectDocumentCreateKeys), {
    expected: [...officialProjectDocumentCreateKeys].sort(),
    actual: keysOf(docsCreateRequest),
  });
  check('081.project-detail.docs-create-official-request-keys', requestKeysAllowed(docsCreateRequest, officialProjectDocumentCreateKeys), {
    allowed: [...officialProjectDocumentCreateKeys].sort(),
    actual: keysOf(docsCreateRequest),
  });
  check('081.project-detail.docs-create-response-keys', sameArray(keysOf(docsCreateResponse), expectedDocumentKeys), {
    expected: expectedDocumentKeys,
    actual: keysOf(docsCreateResponse),
  });
  check(
    '081.project-detail.docs-create-response-roundtrip',
      docsCreateResponse?.file_name === docsCreateRequest?.file_name &&
      docsCreateResponse?.content === docsCreateRequest?.content &&
      docsCreateResponse?.source_type === 'text' &&
      docsCreateResponse?.project_uuid === docsProjectId &&
      Number.isInteger(docsCreateResponse?.file_size) &&
      docsCreateResponse?.file_size === Buffer.byteLength(docsCreateRequest?.content ?? '', 'utf8') &&
      typeof docsCreateResponse?.created_at === 'string' &&
      typeof docsCreateResponse?.updated_at === 'string',
    { request: docsCreateRequest, response: docsCreateResponse },
  );
  check(
    '081.project-detail.docs-detail-readback',
    sameArray(keysOf(docsDetailResponse), expectedDocumentKeys) &&
      docsDetailResponse?.uuid === docsCreateResponse?.uuid &&
      docsDetailResponse?.project_uuid === docsCreateResponse?.project_uuid &&
      docsDetailResponse?.file_name === docsCreateResponse?.file_name &&
      docsDetailResponse?.content === docsCreateResponse?.content &&
      docsDetailResponse?.source_type === docsCreateResponse?.source_type &&
      docsDetailResponse?.file_size === docsCreateResponse?.file_size,
    { create: docsCreateResponse, detail: docsDetailResponse },
  );
  check(
    '081.project-detail.docs-delete-readback',
    docsDeleteResponse?.uuid === docsCreateResponse?.uuid &&
      docsDetailAfterDelete?.path === docsDelete?.path &&
      responseBody(docsDetailAfterDelete)?.error === 'Project document not found',
    {
      deleteResponse: docsDeleteResponse,
      missingAfterDelete: compactEntry(docsDetailAfterDelete),
      missingBody: responseBody(docsDetailAfterDelete),
    },
  );
  check('081.project-detail.syncs-list-array', Boolean(syncsList), { actual: compactEntry(syncsList) });
  check('081.project-detail.files-list-array', Boolean(filesList), { actual: compactEntry(filesList) });
  check('081.project-detail.sync-status-shape', Boolean(syncStatus), { actual: responseBody(syncStatus) });
  check('081.project-detail.knowledge-shape', Boolean(knowledge), { actual: compactEntry(knowledge) });
  check('081.project-detail.text-knowledge-retired-source-rejected', Boolean(knowledgeTextRetiredSourceRejected), {
    actual: compactEntry(knowledgeTextRetiredSourceRejected),
  });
  check('081.project-detail.sync-post-shape-from-079', Boolean(syncPost), { actual: responseBody(syncPost) });
  check(
    '081.project-detail.access-bundle-source',
      assistantProtocolText.includes('accounts: OfficialProjectAccountsPayload;') &&
      assistantProtocolText.includes('permissions: OfficialProjectPermissionsPayload;') &&
      assistantProtocolText.includes('roles: OfficialProjectRolesPayload;') &&
      assistantProtocolText.includes('grantableShareGroups: OfficialGrantableShareGroupsPayload;') &&
      workspaceBackendText.includes('this.request<OfficialProjectAccountsPayload>') &&
      workspaceBackendText.includes('this.request<OfficialProjectPermissionsPayload>') &&
      workspaceBackendText.includes('this.request<OfficialProjectRolesPayload>') &&
      workspaceBackendText.includes('this.request<OfficialGrantableShareGroupsPayload>'),
  );
  check(
    '081.project-detail.official-permission-source',
    assistantProtocolText.includes('export const officialProjectPermission = {') &&
      assistantProtocolText.includes('export const officialProjectPermissions = [') &&
      requiredPermissions.every((permission) => assistantProtocolText.includes(permission)) &&
      backendServerText.includes('officialProjectPermissions') &&
      backendServerText.includes('permissions: [...officialProjectPermissions]') &&
      !backendServerText.includes("const officialProjectPermissions = ["),
  );
  check(
    '081.project-detail.workspace-access-state-source',
    workspacePageText.includes('projectAccess: [') &&
      workspacePageText.includes('toProjectAccessSummary(projectId, detail)') &&
      workspaceUiMapperText.includes('export function toProjectAccessSummary(projectId: string, detail: ProjectDetailBundle): ProjectAccessSummary') &&
      workspaceUiMapperText.includes('permissions: detail.permissions.permissions') &&
      workspaceUiMapperText.includes('roleAssignments: detail.roles.group_assignments') &&
      workspaceUiMapperText.includes('grantableShareGroups: detail.grantableShareGroups.groups'),
  );
  check(
    '081.project-detail.ui-permission-gating-source',
    /export const projectPermission(?::[^=]+)?= \{/.test(viewMetadataText) &&
      viewMetadataText.includes("settingsEdit: 'chat_project:settings:edit'") &&
      viewMetadataText.includes("knowledgeEdit: 'chat_project:knowledge:edit'") &&
      viewMetadataText.includes("membersManage: 'chat_project:members:manage'") &&
      assistantWorkspaceText.includes('hasProjectPermission(projectPermission.settingsEdit)') &&
      assistantWorkspaceText.includes('hasProjectPermission(projectPermission.knowledgeEdit)') &&
      assistantWorkspaceText.includes('hasProjectPermission(projectPermission.membersManage)') &&
      assistantWorkspaceText.includes('data-can-manage-members') &&
      assistantWorkspaceText.includes('showProjectAccessSection = hasProjectAccess && canManageProjectMembers') &&
      assistantWorkspaceText.includes('disabled={!canEditProjectKnowledge}'),
  );
  check(
    '081.project-detail.access-management-ui-source',
      assistantWorkspaceText.includes('ProjectAccessDialog') &&
      assistantWorkspaceText.includes("aria-label={t('manage', 'Manage access')}") &&
      assistantWorkspaceText.includes("aria-label={t('invitePeople', 'Invite people')}") &&
      assistantWorkspaceText.includes('useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });') &&
      assistantWorkspaceText.includes('projectAccessAccountName(entry)') &&
      assistantWorkspaceText.includes('localizedProjectAccessRoleLabel(entry.role, text)') &&
      assistantWorkspaceText.includes("t('noGroups', 'No groups available')") &&
      assistantWorkspaceText.includes('projectPermission.membersManage'),
  );
  check(
    '081.project-detail.kb-stats-ui-source',
    assistantWorkspaceText.includes('projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;') &&
      assistantWorkspaceText.includes('localizedProjectKnowledgeCapacityLabel(projectKnowledgeStats, text)') &&
      assistantWorkspaceText.includes('localizedProjectKnowledgeCapacityDetail(projectKnowledgeStats, text)') &&
      assistantWorkspaceText.includes('data-knowledge-size={projectKnowledgeStats?.knowledgeSize}') &&
      assistantWorkspaceText.includes('data-project-knowledge-search-threshold={projectKnowledgeStats?.projectKnowledgeSearchThreshold}') &&
      assistantWorkspaceText.includes('projectKnowledgeOverCapacity(projectKnowledgeStats)') &&
      !assistantWorkspaceText.includes('184% of capacity used'),
  );
  check(
    '081.project-detail.access-management-browser-smoke-source',
      smokeProjectsText.includes('captureProjectDetailAccessPanel') &&
      smokeProjectsText.includes('project detail access panel did not match official access-bundle state') &&
      smokeProjectsText.includes("chip.text === 'Manage members'") &&
      smokeProjectsText.includes('mutationEventsAfterDisabledClick') &&
      smokeProjectsText.includes("document.querySelector('.aui-project-access-modal[role=\"dialog\"][aria-label=\"Manage access\"]')"),
  );
  const accessPanel = localProjectsBrowserSummary.interactions?.projectDetailAccessPanel;
  check(
    '081.project-detail.access-management-browser-ui-state',
    accessPanel?.canManageMembers === 'true' &&
      accessPanel?.section?.text?.includes('Access') &&
      accessPanel?.memberRows?.length >= 1 &&
      accessPanel?.dialog?.role === 'dialog' &&
      accessPanel?.dialog?.ariaModal === 'true' &&
      accessPanel?.inviteInput?.disabled === true &&
      accessPanel?.inviteButton?.disabled === true &&
      accessPanel?.inviteAttempt?.inputDisabled === true &&
      accessPanel?.inviteAttempt?.buttonDisabled === true &&
      accessPanel?.inviteAttempt?.mutationEventsAfterDisabledClick?.length === 0 &&
      accessPanel?.escapeClosed === true &&
      accessPanel?.closeButtonClosed === true &&
      accessPanel?.dialogMemberRows?.length >= 1 &&
      String(accessPanel?.groupText).includes('No groups available') &&
      accessPanel?.dialogClosed === true,
    { actual: accessPanel },
  );
  check(
    '081.project-detail.access-management-browser-permission-chips',
    ['Manage members', 'Edit project knowledge', 'Manage project settings'].every((label) =>
      (accessPanel?.permissionChips ?? []).some((chip) => chip.text === label && chip.enabled === 'true'),
    ),
    { actual: accessPanel?.permissionChips },
  );
  const githubCapacity = localProjectsBrowserSummary.interactions?.projectDetailAddContext?.github?.capacity;
  check(
    '081.project-detail.kb-stats-browser-capacity-state',
    Number(githubCapacity?.dataset?.knowledgeSize) >= 0 &&
      Number(githubCapacity?.dataset?.maxKnowledgeSize) > 0 &&
      Number(githubCapacity?.dataset?.projectKnowledgeSearchThreshold) > 0 &&
      ['true', 'false'].includes(githubCapacity?.dataset?.projectKnowledgeSearchEnabled) &&
      ['true', 'false'].includes(githubCapacity?.dataset?.overCapacity) &&
      String(githubCapacity?.label).includes('% of capacity used') &&
      !String(githubCapacity?.text).includes('184% of capacity used'),
    { actual: githubCapacity },
  );
}

function checkProjectDetailBrowserFanoutEvidence() {
  const summaryRequests = localProjectsBrowserSummary.checkedBackendRequests ?? [];
  const measuredRequests = summaryRequests.filter((request) => ['project-detail-fanout', 'project-detail-core'].includes(request.category));
  const missingStatusOrShape = summaryRequests.filter((request) => !Number.isInteger(request.status) || !isObject(request.responseBodyShape));
  const officialFetches = uniqueOfficialDetailFetches();
  const missingOfficialFetches = officialFetches.filter(
    (officialRequest) =>
      !measuredRequests.some(
        (localRequest) =>
          localRequest.method === officialRequest.method &&
          localRequest.status === officialRequest.status &&
          pathMatchesOfficialPattern(localRequest.path, officialRequest.urlPattern),
      ),
  );
  const accounts = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/accounts$/ });
  const permissions = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/permissions$/ });
  const roles = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/roles$/ });
  const grantableGroups = findSummaryRequest(measuredRequests, { method: 'GET', pathIncludes: ['/grantable_share_groups'] });
  const organizationShares = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/organizations\/[^/]+\/shares$/ });
  const docs = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/docs$/ });
  const files = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/files$/ });
  const syncStatus = findSummaryRequest(measuredRequests, { method: 'GET', pathRegex: /\/projects\/[^/]+\/sync$/ });
  const syncPost = findSummaryRequest(measuredRequests, { method: 'POST', pathRegex: /\/projects\/[^/]+\/sync$/ });
  const plugins = findSummaryRequest(measuredRequests, { method: 'GET', pathIncludes: ['/plugins/list-plugins?enabled_only=true'] });

  check('070.project-detail.browser-smoke-status-shapes-persisted', missingStatusOrShape.length === 0, {
    missing: missingStatusOrShape.map((request) => ({ method: request.method, path: request.path, status: request.status })),
  });
  check('070.project-detail.browser-smoke-covers-official-fetch-fanout', missingOfficialFetches.length === 0, {
    expected: officialFetches,
    missing: missingOfficialFetches,
    actual: measuredRequests.map((request) => ({ method: request.method, path: request.path, status: request.status })),
  });
  check('070.project-detail.browser-smoke-accounts-shape', shapeHasArrayItems(accounts?.responseBodyShape, ['account', 'role']), {
    actual: accounts?.responseBodyShape,
  });
  check('070.project-detail.browser-smoke-permissions-shape', shapeHasObjectKeys(permissions?.responseBodyShape, ['permissions']), {
    actual: permissions?.responseBodyShape,
  });
  check('070.project-detail.browser-smoke-roles-shape', shapeHasObjectKeys(roles?.responseBodyShape, ['group_assignments']), {
    actual: roles?.responseBodyShape,
  });
  check('070.project-detail.browser-smoke-grantable-groups-shape', shapeHasObjectKeys(grantableGroups?.responseBodyShape, ['groups']), {
    actual: grantableGroups?.responseBodyShape,
  });
  check('070.project-detail.browser-smoke-organization-shares-shape', organizationShares?.responseBodyShape?.type === 'array', {
    actual: organizationShares?.responseBodyShape,
  });
  check('070.project-detail.browser-smoke-docs-shape', docs?.responseBodyShape?.type === 'array', { actual: docs?.responseBodyShape });
  check('070.project-detail.browser-smoke-files-shape', files?.responseBodyShape?.type === 'array', { actual: files?.responseBodyShape });
  check('070.project-detail.browser-smoke-sync-status-shape', shapeHasObjectKeys(syncStatus?.responseBodyShape, ['project_uuid', 'status', 'pending_syncs']), {
    actual: syncStatus?.responseBodyShape,
  });
  check(
    '070.project-detail.browser-smoke-sync-post-shape',
    shapeHasObjectKeys(syncPost?.responseBodyShape, ['kb_resync_status', 'conversation_backfill_triggered', 'gdrive_resource_backfill_triggered']),
    { actual: syncPost?.responseBodyShape },
  );
  check('070.project-detail.browser-smoke-plugins-shape', shapeHasObjectKeys(plugins?.responseBodyShape, ['plugins']), {
    actual: plugins?.responseBodyShape,
  });
}

function checkProjectsBrowserNetworkSidecar() {
  const summaryFetchEvents = collectSummaryFetchEvents(localProjectsBrowserSummary.interactions, ['interactions']);
  const expectedInteractionPaths = [
    'interactions.projectListEditDetails',
    'interactions.projectListRowMenuActions',
    'interactions.projectDetailStarAction',
    'interactions.projectDetailArchiveUnarchiveAction',
    'interactions.projectDetailInstructionsSaveAction',
    'interactions.projectDetailEditDetailsSaveAction',
    'interactions.projectListVisualMetrics.projectCreateAction',
    'interactions.projectDetailAddContext.github',
    'interactions.projectDetailAddContext.directory.skillInstall',
    'interactions.projectDetailAddContext.directory.pluginInstall',
    'interactions.projectDetailAddContext.directory.connectorInstall',
    'interactions.projectDetailScreenshotCapture',
    'interactions.projectDetailFileKnowledge',
    'interactions.customizeConnectorsDirectoryConnector',
    'interactions.customizeConnectorsCustomConnector',
    'interactions.customizeSkills',
    'interactions.projectComposerSend',
    'interactions.projectConversationList',
  ];
  const interactionPaths = new Set(localProjectsBrowserNetwork.map((record) => record?.provenance?.interactionPath).filter(Boolean));
  const bindingMismatches = localProjectsBrowserNetwork.flatMap((record, index) => {
    const summaryEvent = summaryFetchEvents[index];
    const mismatches = [];
    if (!summaryEvent) mismatches.push('missing-summary-event');
    if (record?.step !== index + 1 || record?.order !== index + 1) mismatches.push('order');
    if (record?.provenance?.summaryPath !== summaryEvent?.summaryPath) mismatches.push('summaryPath');
    if (record?.provenance?.interactionPath !== summaryEvent?.interactionPath) mismatches.push('interactionPath');
    if (record?.method !== summaryEvent?.event?.method) mismatches.push('method');
    if (record?.path !== summaryEvent?.event?.path) mismatches.push('path');
    if (record?.status !== summaryEvent?.event?.status) mismatches.push('status');
    return mismatches.length ? [{ index, path: record?.path, mismatches }] : [];
  });
  const schemaMismatches = localProjectsBrowserNetwork.flatMap((record, index) => {
    const ok =
      record?.schemaVersion === 1 &&
      record?.source === 'local-controlled-projects-browser-smoke' &&
      record?.provenance?.captureKind === 'browser-smoke-fetch-event' &&
      record?.provenance?.origin === 'local-localhost-controlled' &&
      record?.timing?.captured === false &&
      record?.credentialValuesPersisted === false &&
      record?.browserProfileDataPersisted === false &&
      Array.isArray(record?.request?.bodyKeys) &&
      Array.isArray(record?.response?.bodyKeys);
    return ok ? [] : [{ index, path: record?.path }];
  });
  const expectedRunId = localProjectsBrowserSummary.runId;
  const runIdMismatches = localProjectsBrowserNetwork.flatMap((record, index) => {
    const ok =
      typeof expectedRunId === 'string' &&
      expectedRunId.length >= 10 &&
      localProjectsBrowserSummary.browserNetwork?.runId === expectedRunId &&
      record?.runId === expectedRunId &&
      record?.provenance?.runId === expectedRunId;
    return ok ? [] : [{ index, path: record?.path, runId: record?.runId, provenanceRunId: record?.provenance?.runId }];
  });
  const criticalRequests = [
    ['list-edit-put', { method: 'PUT', status: 202, pathRegex: /\/projects\/[^/?]+$/, requestPredicate: (body) => body?.name === 'Evidence review edited' }],
    ['instructions-put', { method: 'PUT', status: 202, pathRegex: /\/projects\/[^/?]+$/, requestPredicate: (body) => typeof body?.custom_instructions === 'string' }],
    ['github-sync-create', { method: 'POST', status: 201, pathRegex: /\/projects\/[^/?]+\/syncs$/, requestPredicate: (body) => body?.sync_source_type === 'github' }],
    ['directory-skill-create', { method: 'POST', status: 201, pathRegex: /\/skills$/, requestPredicate: (body) => body?.name === 'skill-creator' }],
    ['directory-plugin-create', { method: 'POST', status: 201, pathRegex: /\/plugins$/ }],
    ['directory-connector-create', { method: 'POST', status: 201, pathRegex: /\/mcp\/v2\/connectors$/ }],
    ['customize-skill-create', { method: 'POST', status: 201, pathRegex: /\/skills$/, requestPredicate: (body) => body?.name === localProjectsBrowserSummary.interactions?.customizeSkills?.skillName }],
    [
      'project-composer-send-completion',
      {
        method: 'POST',
        status: 200,
        pathRegex: /\/chat_conversations\/[^/?]+\/completion$/,
        requestPredicate: (body) => typeof body?.create_conversation_params?.project_uuid === 'string',
      },
    ],
  ];
  const missingCriticalRequests = criticalRequests
    .filter(([, matcher]) => !findSummaryRequest(localProjectsBrowserNetwork, matcher))
    .map(([id]) => id);

  check('projects.browser-network.sidecar-present', localProjectsBrowserNetwork.length >= 300, {
    actual: localProjectsBrowserNetwork.length,
  });
  check('projects.browser-network.summary-record-count', localProjectsBrowserSummary.browserNetwork?.recordCount === localProjectsBrowserNetwork.length, {
    expected: localProjectsBrowserSummary.browserNetwork?.recordCount,
    actual: localProjectsBrowserNetwork.length,
  });
  check('projects.browser-network.summary-fetch-binding', summaryFetchEvents.length === localProjectsBrowserNetwork.length && bindingMismatches.length === 0, {
    summaryFetchEvents: summaryFetchEvents.length,
    records: localProjectsBrowserNetwork.length,
    mismatches: bindingMismatches.slice(0, 5),
  });
  check('projects.browser-network.schema', schemaMismatches.length === 0, {
    actual: schemaMismatches.slice(0, 5),
  });
  check('projects.browser-network.run-id-binding', runIdMismatches.length === 0, {
    summaryRunId: expectedRunId,
    browserNetworkRunId: localProjectsBrowserSummary.browserNetwork?.runId,
    actual: runIdMismatches.slice(0, 5),
  });
  check('projects.browser-network.expected-interactions', expectedInteractionPaths.every((item) => interactionPaths.has(item)), {
    missing: expectedInteractionPaths.filter((item) => !interactionPaths.has(item)),
  });
  check('projects.browser-network.critical-requests', missingCriticalRequests.length === 0, {
    missing: missingCriticalRequests,
  });
}

function checkProjectSyncsLifecycle() {
  const officialTypes = official082.evidence.enums.sync_source_type;
  const officialStates = official082.evidence.enums['status.state'];
  const invalidCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.unsupported_field === 'retired local alias',
    bodyPredicate: (body) => JSON.stringify(body).includes('project sync field is not supported'),
  });
  const githubCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) =>
      body?.sync_source_type === 'github' &&
      body?.sync_source_config?.uri === 'https://github.com/anthropic/claude-web-parity/tree/main/docs' &&
      body?.sync_source_config?.repo === 'anthropic/claude-web-parity' &&
      body?.sync_source_config?.branch === 'main' &&
      body?.sync_source_config?.path === 'docs',
    bodyPredicate: (body) => hasSyncShape(body, officialTypes, officialStates),
  });
  const githubCreateRequest = requestBody(githubCreate);
  const githubCreateResponse = responseBody(githubCreate);
  const githubCreateConfig = githubCreateResponse?.config;
  const syncsAfterCreate = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\?calculate_size=false$/,
    bodyPredicate: (body) => Array.isArray(body) && body.some((item) => item.uuid === githubCreateResponse?.uuid),
  });
  const update = findNetworkEntry(projectsNetwork, {
    method: 'PUT',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => Boolean(body?.uuid && isObject(body?.sync_source_config)),
    bodyPredicate: (body) => hasSyncShape(body, officialTypes, officialStates),
  });
  const updateRequest = requestBody(update);
  const updateResponse = responseBody(update);
  const updateConfig = updateResponse?.config;
  const deleteOne = findNetworkEntry(projectsNetwork, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\/[^/]+$/,
    bodyPredicate: (body) => Boolean(body?.uuid),
  });
  const deleteOneResponse = responseBody(deleteOne);
  const syncsAfterDeleteOne = findNetworkEntryAfter(projectsNetwork, deleteOne, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\?calculate_size=false$/,
    bodyPredicate: (body) => Array.isArray(body) && !body.some((item) => item?.uuid === deleteOneResponse?.uuid),
  });
  const gdriveCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.sync_source_type === 'gdrive',
    bodyPredicate: (body) => hasSyncShape(body, officialTypes, officialStates),
  });
  const mcpresCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.sync_source_type === 'mcpres',
    bodyPredicate: (body) => hasSyncShape(body, officialTypes, officialStates),
  });
  const mcpresCreateRequest = requestBody(mcpresCreate);
  const mcpresCreateResponse = responseBody(mcpresCreate);
  const mcpresCreateConfig = mcpresCreateResponse?.config;
  const slackCreate = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) =>
      body?.sync_source_type === 'slack' &&
      body?.sync_source_config?.uri === 'slack://controlled/channel' &&
      body?.sync_source_config?.title === 'Controlled Slack channel',
    bodyPredicate: (body) => hasSyncShape(body, officialTypes, officialStates),
  });
  const slackCreateRequest = requestBody(slackCreate);
  const slackCreateResponse = responseBody(slackCreate);
  const slackCreateConfig = slackCreateResponse?.config;
  const deleteMany = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => Array.isArray(body?.sync_source_uuids),
    bodyPredicate: (body) => Array.isArray(body?.sync_source_uuids),
  });
  const deleteManyRequest = requestBody(deleteMany);
  const deleteManyResponse = responseBody(deleteMany);
  const invalidDeleteManyField = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => body?.unsupported_field === 'retired local alias',
    bodyPredicate: (body) => JSON.stringify(body).includes('project sync field is not supported'),
  });
  const invalidDeleteManyShape = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => typeof body?.sync_source_uuids === 'string',
  });
  const syncsAfterDeleteMany = findLastNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\?calculate_size=false$/,
    bodyPredicate: (body) => Array.isArray(body) && body.length === 0,
  });

  check('082.project-syncs.invalid-create-rejected', Boolean(invalidCreate), { actual: compactEntry(invalidCreate) });
  check('082.project-syncs.github-create-shape', Boolean(githubCreate), { actual: syncSummary(responseBody(githubCreate)) });
  check('082.project-syncs.github-create-request-keys', sameKeys(githubCreateRequest, officialProjectSyncCreateKeys), {
    expected: [...officialProjectSyncCreateKeys].sort(),
    actual: keysOf(githubCreateRequest),
  });
  check(
    '082.project-syncs.github-create-config-roundtrip',
    githubCreateResponse?.type === 'github' &&
      sameKeys(githubCreateConfig, officialProjectGitHubSyncConfigKeys) &&
      githubCreateConfig?.uri === githubCreateRequest?.sync_source_config?.uri &&
      githubCreateConfig?.repo === githubCreateRequest?.sync_source_config?.repo &&
      githubCreateConfig?.branch === githubCreateRequest?.sync_source_config?.branch &&
      githubCreateConfig?.path === githubCreateRequest?.sync_source_config?.path,
    { request: githubCreateRequest, response: syncSummary(githubCreateResponse) },
  );
  check(
    '082.project-syncs.github-create-config-official-keys',
    sameKeys(githubCreateConfig, officialProjectGitHubSyncConfigKeys) &&
      requestKeysAllowed(githubCreateRequest?.sync_source_config, officialProjectGitHubSyncConfigKeys),
    { expected: [...officialProjectGitHubSyncConfigKeys].sort(), request: githubCreateRequest?.sync_source_config, response: githubCreateConfig },
  );
  check(
    '082.project-syncs.github-create-response-no-wire-field-leaks',
    sameKeys(githubCreateResponse, ['created_at', 'config', 'status', 'type', 'updated_at', 'uuid']) &&
      !Object.prototype.hasOwnProperty.call(githubCreateResponse ?? {}, 'sync_source_type') &&
      !Object.prototype.hasOwnProperty.call(githubCreateResponse ?? {}, 'sync_source_config') &&
      !Object.prototype.hasOwnProperty.call(githubCreateResponse ?? {}, 'projectId'),
    { actual: keysOf(githubCreateResponse) },
  );
  check('082.project-syncs.list-includes-created', Boolean(syncsAfterCreate), { actual: compactEntry(syncsAfterCreate) });
  check('082.project-syncs.update-shape', Boolean(update), { actual: syncSummary(responseBody(update)) });
  check(
    '082.project-syncs.update-request-keys',
    requestKeysAllowed(updateRequest, officialProjectSyncUpdateKeys) && sameKeys(updateRequest, expectedProjectSyncUpdateRequestKeys),
    {
    allowed: [...officialProjectSyncUpdateKeys].sort(),
      expectedActual: expectedProjectSyncUpdateRequestKeys,
    actual: keysOf(updateRequest),
    },
  );
  check(
    '082.project-syncs.update-request-keys-derived-from-official-sync-update-keys',
    sameArray(expectedProjectSyncUpdateRequestKeys, ['sync_source_config', 'uuid']) &&
      expectedProjectSyncUpdateRequestKeys.every((key) => officialProjectSyncUpdateKeys.includes(key)),
    { official: [...officialProjectSyncUpdateKeys].sort(), derived: expectedProjectSyncUpdateRequestKeys },
  );
  check(
    '082.project-syncs.update-config-roundtrip',
    updateResponse?.uuid === updateRequest?.uuid &&
      updateResponse?.type === 'github' &&
      requestKeysAllowed(updateConfig, officialProjectGitHubSyncConfigKeys) &&
      sameKeys(updateConfig, officialProjectGitHubSyncConfigKeys.filter((key) => key !== 'uri')) &&
      updateConfig?.repo === updateRequest?.sync_source_config?.repo &&
      updateConfig?.branch === updateRequest?.sync_source_config?.branch &&
      updateConfig?.path === updateRequest?.sync_source_config?.path,
    { request: updateRequest, response: syncSummary(updateResponse) },
  );
  check(
    '082.project-syncs.update-github-config-official-keys',
    requestKeysAllowed(updateConfig, officialProjectGitHubSyncConfigKeys) &&
      requestKeysAllowed(updateRequest?.sync_source_config, officialProjectGitHubSyncConfigKeys),
    { expected: [...officialProjectGitHubSyncConfigKeys].sort(), request: updateRequest?.sync_source_config, response: updateConfig },
  );
  check(
    '082.project-syncs.update-response-no-wire-field-leaks',
    sameKeys(updateResponse, ['created_at', 'config', 'status', 'type', 'updated_at', 'uuid']) &&
      !Object.prototype.hasOwnProperty.call(updateResponse ?? {}, 'sync_source_type') &&
      !Object.prototype.hasOwnProperty.call(updateResponse ?? {}, 'sync_source_config') &&
      !Object.prototype.hasOwnProperty.call(updateResponse ?? {}, 'projectId'),
    { actual: keysOf(updateResponse) },
  );
  check('082.project-syncs.delete-one-shape', Boolean(deleteOne), { actual: responseBody(deleteOne) });
  check('082.project-syncs.delete-one-response-keys', sameKeys(deleteOneResponse, ['uuid']), {
    actual: keysOf(deleteOneResponse),
  });
  check('082.project-syncs.delete-one-readback', Boolean(syncsAfterDeleteOne) && deleteOneResponse?.uuid === updateResponse?.uuid, {
    deleteResponse: deleteOneResponse,
    afterDelete: compactEntry(syncsAfterDeleteOne),
  });
  check('082.project-syncs.gdrive-create-shape', Boolean(gdriveCreate), { actual: syncSummary(responseBody(gdriveCreate)) });
  check('082.project-syncs.mcpres-create-shape', Boolean(mcpresCreate), { actual: syncSummary(responseBody(mcpresCreate)) });
  check(
    '082.project-syncs.mcpres-create-request-keys',
    sameKeys(mcpresCreateRequest, officialProjectSyncCreateKeys) &&
      mcpresCreateRequest?.sync_source_config?.server_uuid === '00000000-0000-4000-8000-000000000099' &&
      mcpresCreateRequest?.sync_source_config?.resource?.uri === 'file://controlled/resource.md' &&
      mcpresCreateRequest?.sync_source_config?.resource?.name === 'Controlled MCP resource',
    { actual: mcpresCreateRequest },
  );
  check(
    '082.project-syncs.mcpres-create-config-roundtrip',
    mcpresCreateResponse?.type === 'mcpres' &&
      sameKeys(mcpresCreateConfig, officialProjectMcpResourceSyncConfigKeys) &&
      mcpresCreateConfig?.server_uuid === mcpresCreateRequest?.sync_source_config?.server_uuid &&
      mcpresCreateConfig?.resource?.uri === mcpresCreateRequest?.sync_source_config?.resource?.uri &&
      mcpresCreateConfig?.resource?.name === mcpresCreateRequest?.sync_source_config?.resource?.name,
    { request: mcpresCreateRequest, response: syncSummary(mcpresCreateResponse) },
  );
  check(
    '082.project-syncs.mcpres-create-config-official-keys',
    sameKeys(mcpresCreateConfig, officialProjectMcpResourceSyncConfigKeys) &&
      sameKeys(mcpresCreateRequest?.sync_source_config, officialProjectMcpResourceSyncConfigKeys),
    { expected: [...officialProjectMcpResourceSyncConfigKeys].sort(), request: mcpresCreateRequest?.sync_source_config, response: mcpresCreateConfig },
  );
  check(
    '082.project-syncs.mcpres-create-response-no-wire-field-leaks',
    sameKeys(mcpresCreateResponse, ['created_at', 'config', 'status', 'type', 'updated_at', 'uuid']) &&
      !Object.prototype.hasOwnProperty.call(mcpresCreateResponse ?? {}, 'sync_source_type') &&
      !Object.prototype.hasOwnProperty.call(mcpresCreateResponse ?? {}, 'sync_source_config') &&
      !Object.prototype.hasOwnProperty.call(mcpresCreateResponse ?? {}, 'projectId'),
    { actual: keysOf(mcpresCreateResponse) },
  );
  check('082.project-syncs.slack-generic-create-shape', Boolean(slackCreate), { actual: syncSummary(responseBody(slackCreate)) });
  check(
    '082.project-syncs.slack-generic-create-request-keys',
    sameKeys(slackCreateRequest, officialProjectSyncCreateKeys) &&
      slackCreateRequest?.sync_source_config?.uri === 'slack://controlled/channel' &&
      slackCreateRequest?.sync_source_config?.title === 'Controlled Slack channel',
    { actual: slackCreateRequest },
  );
  check(
    '082.project-syncs.slack-generic-create-config-roundtrip',
    slackCreateResponse?.type === 'slack' &&
      sameKeys(slackCreateConfig, ['title', 'uri']) &&
      slackCreateConfig?.uri === slackCreateRequest?.sync_source_config?.uri &&
      slackCreateConfig?.title === slackCreateRequest?.sync_source_config?.title,
    { request: slackCreateRequest, response: syncSummary(slackCreateResponse) },
  );
  check(
    '082.project-syncs.slack-generic-create-response-no-wire-field-leaks',
    sameKeys(slackCreateResponse, ['created_at', 'config', 'status', 'type', 'updated_at', 'uuid']) &&
      !Object.prototype.hasOwnProperty.call(slackCreateResponse ?? {}, 'sync_source_type') &&
      !Object.prototype.hasOwnProperty.call(slackCreateResponse ?? {}, 'sync_source_config') &&
      !Object.prototype.hasOwnProperty.call(slackCreateResponse ?? {}, 'projectId'),
    { actual: keysOf(slackCreateResponse) },
  );
  check('082.project-syncs.delete-many-shape', Boolean(deleteMany), {
    request: requestBody(deleteMany),
    response: responseBody(deleteMany),
  });
  check('082.project-syncs.delete-many-request-keys', sameKeys(deleteManyRequest, officialProjectSyncDeleteManyKeys), {
    expected: [...officialProjectSyncDeleteManyKeys].sort(),
    actual: keysOf(deleteManyRequest),
  });
  check('082.project-syncs.delete-many-official-request-keys', requestKeysAllowed(deleteManyRequest, officialProjectSyncDeleteManyKeys), {
    allowed: [...officialProjectSyncDeleteManyKeys].sort(),
    actual: keysOf(deleteManyRequest),
  });
  check('082.project-syncs.delete-many-response-keys', sameKeys(deleteManyResponse, ['sync_source_uuids']), {
    actual: keysOf(deleteManyResponse),
  });
  check(
    '082.project-syncs.delete-many-request-response-set',
    sameStringSet(deleteManyRequest?.sync_source_uuids, deleteManyResponse?.sync_source_uuids) &&
      [gdriveCreate, mcpresCreate, slackCreate].every((entry) => deleteManyRequest?.sync_source_uuids?.includes(responseBody(entry)?.uuid)),
    {
      request: deleteManyRequest,
      response: deleteManyResponse,
      expectedDeleted: [responseBody(gdriveCreate)?.uuid, responseBody(mcpresCreate)?.uuid, responseBody(slackCreate)?.uuid],
    },
  );
  check('082.project-syncs.delete-many-retired-field-rejected', Boolean(invalidDeleteManyField), {
    actual: compactEntry(invalidDeleteManyField),
  });
  check('082.project-syncs.delete-many-non-array-rejected', Boolean(invalidDeleteManyShape), {
    actual: compactEntry(invalidDeleteManyShape),
  });
  check(
    '082.project-syncs.empty-after-delete-many',
    Boolean(syncsAfterDeleteMany) &&
      (deleteManyResponse?.sync_source_uuids ?? []).every((uuid) => !(responseBody(syncsAfterDeleteMany) ?? []).some((item) => item?.uuid === uuid)),
    { actual: compactEntry(syncsAfterDeleteMany), deleted: deleteManyResponse?.sync_source_uuids },
  );
  check(
    '082.project-syncs.detail-bundle-source',
    assistantProtocolText.includes('syncSources: OfficialProjectSyncSourcePayload[];') &&
      workspaceBackendText.includes('this.listProjectSyncSources(projectId)') &&
      workspaceBackendText.includes('/syncs?calculate_size=false') &&
      workspaceBackendText.includes('syncSources,'),
  );
  check(
    '082.project-syncs.workspace-state-source',
    workspaceBackendText.includes('projectSyncSources: OfficialProjectSyncSourcePayload[];') &&
      workspaceBackendText.includes('projectSyncSources: []') &&
      workspacePageText.includes('projectSyncSources: detail.syncSources') &&
      workspacePageText.includes('toProjectSyncSourceItem') &&
      workspaceUiMapperText.includes('export function toProjectSyncSourceItem(item: OfficialProjectSyncSourcePayload): WorkspaceProjectSyncSource'),
  );
  check(
    '082.project-syncs.official-field-mapping-source',
    workspaceUiMapperText.includes("stringConfigValue(item.config, 'uri')") &&
      workspaceUiMapperText.includes("stringConfigValue(item.config, 'repo')") &&
      workspaceUiMapperText.includes("stringConfigValue(item.config, 'resource')") &&
      workspaceUiMapperText.includes('officialProjectSyncSourceLabel(item.type)') &&
      workspaceUiMapperText.includes('status: item.status.state') &&
      workspaceUiMapperText.includes('statusExtra: item.status.extra') &&
      workspaceUiMapperText.includes('sizeBytes: item.status.current_size_bytes'),
  );
  check(
    '082.project-syncs.official-source-label-source',
    assistantProtocolText.includes('export const officialProjectSyncSourceLabels: Record<OfficialProjectSyncSourceType, string>') &&
      assistantProtocolText.includes('export function officialProjectSyncSourceLabel(type: OfficialProjectSyncSourceType): string') &&
      backendStoreText.includes('officialProjectSyncSourceLabel') &&
      backendStoreText.includes('resource?.name ?? resource?.uri') &&
      workspaceUiMapperText.includes('officialProjectSyncSourceLabel(item.type)') &&
      !viewMetadataText.includes('projectSyncSourceLabels') &&
      assistantWorkspaceText.includes('return source.title.trim() || source.type;'),
  );
  check(
    '082.project-syncs.project-context-ui-source',
    assistantWorkspaceText.includes('projectSyncSources: WorkspaceProjectSyncSource[]') &&
      assistantWorkspaceText.includes("aria-label={t('sources.label', 'Sources')}") &&
      assistantWorkspaceText.includes('localizedProjectSyncSourceMeta(source, text)') &&
      assistantWorkspaceText.includes('source.statusExtra?.trim()') &&
      assistantWorkspaceText.includes('function projectSyncSourceIconFor(type: ProjectSyncSourceType): LucideIcon') &&
      assistantWorkspaceText.includes('projectSyncSourceIconFor(source.type)') &&
      assistantWorkspaceText.includes("case 'github':") &&
      assistantWorkspaceText.includes("case 'slack':") &&
      assistantWorkspaceText.includes("case 'gcal':") &&
      assistantWorkspaceText.includes("case 'mcpres':"),
  );
  check(
    '082.project-syncs.polling-cadence-source',
    workspacePageText.includes("new Set(['created', 'pending', 'updating'])") &&
      workspacePageText.includes('projectSyncPollingIntervalFor') &&
      workspacePageText.includes('? 5_000 : 300_000') &&
      workspacePageText.includes('window.setInterval(refreshProjectSyncSources, projectSyncPollingIntervalMs)') &&
      workspacePageText.includes('listProjectSyncSources(activeProjectId)'),
  );
}

function checkProjectArchiveDeleteLifecycle() {
  const create = findNetworkEntry(projectsNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/organizations\/[^/]+\/projects$/,
    requestPredicate: (body) => Boolean(body?.name && body?.description && body?.is_private === true),
    bodyPredicate: hasProjectDetailShape,
  });
  const archive = findNetworkEntry(projectsNetwork, {
    method: 'PUT',
    status: 202,
    pathRegex: /\/projects\/[^/]+$/,
    requestPredicate: (body) => body?.is_archived === true && typeof body?.is_starred === 'boolean',
    bodyPredicate: (body) => hasProjectDetailShape(body) && Boolean(body.archived_at && body.archiver?.uuid),
  });
  const archivedList = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'is_archived=true'],
    bodyPredicate: (body) =>
      Array.isArray(body?.data) && body.data.some((project) => project.uuid === responseBody(archive)?.uuid && project.archived_at),
  });
  const unarchive = findNetworkEntry(projectsNetwork, {
    method: 'PUT',
    status: 202,
    pathRegex: /\/projects\/[^/]+$/,
    requestPredicate: (body) => sameKeys(body, ['is_archived']) && body?.is_archived === false,
    bodyPredicate: (body) => hasProjectDetailShape(body) && body.archived_at === null && body.archiver === null,
  });
  const activeAfterUnarchive = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'searchQuery=&is_archived=false'],
    bodyPredicate: (body) =>
      Array.isArray(body?.data) && body.data.some((project) => project.uuid === responseBody(unarchive)?.uuid && project.archived_at === null),
  });
  const archivedAfterUnarchive = findLastNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'is_archived=true'],
    bodyPredicate: (body) =>
      Array.isArray(body?.data) && !body.data.some((project) => project.uuid === responseBody(unarchive)?.uuid),
  });
  const detailAfterUnarchive = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+$/,
    bodyPredicate: (body) => body?.uuid === responseBody(unarchive)?.uuid && body.archived_at === null && body.archiver === null,
  });
  const deleteProject = findNetworkEntry(projectsNetwork, {
    method: 'DELETE',
    status: 204,
    pathRegex: /\/projects\/[^/]+$/,
  });
  const detailAfterDelete = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 404,
    pathRegex: /\/projects\/[^/]+$/,
  });
  const knowledgeAfterDelete = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 404,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
  });
  const starterProject = findNetworkEntry(projectsNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/starter_project'],
    bodyPredicate: (body) => body === null,
  });
  const createStarterFanout = findNetworkEntryAfter(projectsNetwork, create, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/starter_project'],
  });
  const createIndexFanout = officialIndexFanoutAfter(create);
  const createContentFanout = {
    conversations: findNetworkEntryAfter(projectsNetwork, create, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/conversations_v2\?limit=30&offset=0$/,
    }),
    docs: findNetworkEntryAfter(projectsNetwork, create, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/docs$/,
    }),
    syncs: findNetworkEntryAfter(projectsNetwork, create, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/syncs\?calculate_size=false$/,
    }),
    files: findNetworkEntryAfter(projectsNetwork, create, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/files$/,
    }),
    syncPost: findNetworkEntryAfter(projectsNetwork, create, {
      method: 'POST',
      status: 202,
      pathRegex: /\/projects\/[^/]+\/sync$/,
    }),
  };
  const archiveFanout = {
    ...officialIndexFanoutAfter(archive),
    starred: findNetworkEntryAfter(projectsNetwork, archive, officialStarredProjectsMatcher()),
    detail: findNetworkEntryAfter(projectsNetwork, archive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+$/,
    }),
    conversations: findNetworkEntryAfter(projectsNetwork, archive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/conversations_v2\?limit=30&offset=0$/,
    }),
    accounts: findNetworkEntryAfter(projectsNetwork, archive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/accounts$/,
    }),
  };
  const unarchiveFanout = {
    ...officialIndexFanoutAfter(unarchive),
    starred: findNetworkEntryAfter(projectsNetwork, unarchive, officialStarredProjectsMatcher()),
    detail: findNetworkEntryAfter(projectsNetwork, unarchive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+$/,
      bodyPredicate: (body) => body?.uuid === responseBody(unarchive)?.uuid && body.archived_at === null,
    }),
    conversations: findNetworkEntryAfter(projectsNetwork, unarchive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/conversations_v2\?limit=30&offset=0$/,
    }),
    accounts: findNetworkEntryAfter(projectsNetwork, unarchive, {
      method: 'GET',
      status: 200,
      pathRegex: /\/projects\/[^/]+\/accounts$/,
    }),
  };
  const deleteFanout = {
    ...officialIndexFanoutAfter(deleteProject),
    starred: findNetworkEntryAfter(projectsNetwork, deleteProject, officialStarredProjectsMatcher()),
    archivedList: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects_v2?', 'is_archived=true'],
    }),
    activeList: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects_v2?', 'searchQuery=&is_archived=false'],
    }),
    count: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects/count'],
    }),
    detail: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      pathRegex: /\/projects\/[^/]+$/,
    }),
    accounts: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      pathRegex: /\/projects\/[^/]+\/accounts$/,
    }),
    activeNextPage: findNetworkEntryAfter(projectsNetwork, deleteProject, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects_v2?', 'offset=30', 'is_archived=false'],
    }),
  };
  const createRequest = requestBody(create);
  const createResponse = responseBody(create);
  const archiveRequest = requestBody(archive);
  const archiveResponse = responseBody(archive);
  const unarchiveRequest = requestBody(unarchive);
  const unarchiveResponse = responseBody(unarchive);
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

  check('078.archive-delete.official-observations-present', includesKeys(official078.observations, [
    'createProjectRequest',
    'archiveDialog',
    'archiveMutation',
    'archivedMenu',
    'unarchiveMutation',
    'deleteDialog',
    'deleteMutation',
  ]));
  check('078.archive-delete.starter-project-endpoint', Boolean(starterProject), { actual: compactEntry(starterProject) });
  check('078.archive-delete.create-project', Boolean(create), { actual: compactEntry(create) });
  check(
    '078.archive-delete.create-request-keys',
    requestKeysAllowed(createRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(createRequest), expectedCreateWithInstructionsMutationKeys) &&
      createRequest?.is_private === true,
    { allowed: officialProjectMutationKeys, actual: createRequest },
  );
  check(
    '078.archive-delete.create-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedCreateWithInstructionsMutationKeys, ['custom_instructions', 'description', 'is_private', 'name']) &&
      expectedCreateWithInstructionsMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedCreateWithInstructionsMutationKeys },
  );
  check(
    '078.archive-delete.create-response-roundtrip',
    sameArray(keysOf(createResponse), expectedProjectResponseKeys) &&
      createResponse?.name === createRequest?.name &&
      createResponse?.description === createRequest?.description &&
      createResponse?.prompt_template === createRequest?.custom_instructions &&
      createResponse?.is_private === true &&
      createResponse?.is_starred === false &&
      createResponse?.archived_at === null &&
      createResponse?.archiver === null &&
      Array.isArray(createResponse?.permissions),
    { request: createRequest, response: pick(createResponse, ['uuid', 'name', 'description', 'prompt_template', 'is_private', 'is_starred', 'archived_at', 'archiver']) },
  );
  check('078.archive-delete.create-starter-fanout', Boolean(createStarterFanout), { actual: compactEntry(createStarterFanout) });
  check('078.archive-delete.create-index-fanout', allEntriesPresent(createIndexFanout), {
    actual: compactFanout(createIndexFanout),
  });
  check('078.archive-delete.create-content-fanout', allEntriesPresent(createContentFanout), {
    actual: compactFanout(createContentFanout),
  });
  check('078.archive-delete.archive-mutation', Boolean(archive), {
    request: requestBody(archive),
    response: archiveSummary(responseBody(archive)),
  });
  check(
    '078.archive-delete.archive-request-response-state',
    sameArray(keysOf(archiveRequest), expectedArchiveMutationKeys) &&
      archiveRequest?.is_archived === true &&
      typeof archiveRequest?.is_starred === 'boolean' &&
      archiveResponse?.uuid === createResponse?.uuid &&
      archiveResponse?.is_starred === archiveRequest?.is_starred &&
      typeof archiveResponse?.archived_at === 'string' &&
      Boolean(archiveResponse?.archiver?.uuid),
    { request: archiveRequest, response: archiveSummary(archiveResponse) },
  );
  check('078.archive-delete.archive-official-fanout', allEntriesPresent(archiveFanout), {
    actual: compactFanout(archiveFanout),
  });
  check('078.archive-delete.archived-list-includes-project', Boolean(archivedList), { actual: compactEntry(archivedList) });
  check('078.archive-delete.unarchive-mutation', Boolean(unarchive), {
    request: requestBody(unarchive),
    response: archiveSummary(responseBody(unarchive)),
  });
  check(
    '078.archive-delete.unarchive-request-response-state',
    sameArray(keysOf(unarchiveRequest), expectedUnarchiveMutationKeys) &&
      unarchiveRequest?.is_archived === false &&
      unarchiveResponse?.uuid === archiveResponse?.uuid &&
      unarchiveResponse?.archived_at === null &&
      unarchiveResponse?.archiver === null,
    { request: unarchiveRequest, response: archiveSummary(unarchiveResponse) },
  );
  check('078.archive-delete.unarchive-official-fanout', allEntriesPresent(unarchiveFanout), {
    actual: compactFanout(unarchiveFanout),
  });
  check('078.archive-delete.active-list-includes-unarchived-project', Boolean(activeAfterUnarchive), { actual: compactEntry(activeAfterUnarchive) });
  check('078.archive-delete.archived-list-removes-unarchived-project', Boolean(archivedAfterUnarchive), { actual: compactEntry(archivedAfterUnarchive) });
  check('078.archive-delete.detail-after-unarchive-active', Boolean(detailAfterUnarchive), { actual: compactEntry(detailAfterUnarchive) });
  check('078.archive-delete.delete-project-204', Boolean(deleteProject), { actual: compactEntry(deleteProject) });
  check(
    '078.archive-delete.delete-no-body-and-404-readback',
    requestBody(deleteProject) === undefined &&
      responseBody(deleteProject) === undefined &&
      responseBody(detailAfterDelete)?.error === 'Project not found' &&
      responseBody(knowledgeAfterDelete)?.error === 'Project not found',
    {
      deleteEntry: compactEntry(deleteProject),
      detailAfterDelete: responseBody(detailAfterDelete),
      knowledgeAfterDelete: responseBody(knowledgeAfterDelete),
    },
  );
  check('078.archive-delete.delete-official-fanout', allEntriesPresent(deleteFanout), {
    actual: compactFanout(deleteFanout),
  });
  check('078.archive-delete.detail-after-delete-404', Boolean(detailAfterDelete), { actual: compactEntry(detailAfterDelete) });
  check('078.archive-delete.knowledge-after-delete-404', Boolean(knowledgeAfterDelete), { actual: compactEntry(knowledgeAfterDelete) });
}

function checkProjectCreateDialogEntryPoints() {
  const createModalOpenCalls = assistantWorkspaceText.match(/setCreateModalOpen\(true\)/g) ?? [];
  const openerMatch = assistantWorkspaceText.match(/const openCreateModal = \(trigger: HTMLButtonElement\) => \{[\s\S]*?\n\s+\};/);
  const opener = openerMatch?.[0] ?? '';
  const openerCalls = assistantWorkspaceText.match(/onClick=\{\(event\) => openCreateModal\(event\.currentTarget\)\}/g) ?? [];
  const createAction = localProjectsBrowserSummary.interactions?.projectListVisualMetrics?.projectCreateAction;
  const createPostEvent = findSummaryRequest(createAction?.fetchEvents ?? [], {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects$/,
    requestPredicate: (body) => body?.name === createAction?.createdProjectName,
  });
  const createRequest = requestBody(createPostEvent);
  const createResponse = responseBody(createPostEvent);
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

  check(
    '078.archive-delete.create-dialog-unified-opener',
    createModalOpenCalls.length === 1 &&
      opener.includes('createModalRestoreRef.current = trigger;') &&
      opener.includes('onProjectCreateOpen();') &&
      opener.includes('setCreateModalOpen(true);') &&
      assistantWorkspaceText.includes('restoreFocusRef={createModalRestoreRef}'),
    {
      setCreateModalOpenCalls: createModalOpenCalls.length,
      openerFound: Boolean(openerMatch),
      opener,
    },
  );
  check('078.archive-delete.create-dialog-all-buttons-use-opener', openerCalls.length >= 2, {
    openerButtonCount: openerCalls.length,
  });
  check(
    '078.archive-delete.create-dialog-browser-submit-source',
    smokeProjectsText.includes('projectCreateAction') &&
      smokeProjectsText.includes('Create project protocol submit') &&
      smokeProjectsText.includes("event.method === 'POST' && event.status === 201") &&
      smokeProjectsText.includes('created project count refresh') &&
      smokeProjectsText.includes('created project detail More menu for delete') &&
      smokeProjectsText.includes('created project Delete confirm') &&
      smokeProjectsText.includes('created project delete count refresh') &&
      smokeProjectsText.includes('cleanupDeleteViaUi') &&
      workspacePageText.includes("await workspaceAdapter.prefetchProjectsRoute('', projectOrderByFromSortMode(projectSortMode));") &&
      workspacePageText.includes('await workspaceAdapter.getProjectCounts();') &&
      smokeProjectsText.includes('cleanupDeleteStatus'),
  );
  check(
    '078.archive-delete.create-dialog-browser-submit-request-response-shape',
      createAction?.routeAfterCreate === '/project/' + createAction?.createdProjectId &&
      createAction?.createPost?.status === 201 &&
      sameArray(createAction?.createPost?.requestBodyKeys, expectedCreateMutationKeys) &&
      createAction?.createPost?.requestName === createAction?.createdProjectName &&
      createAction?.createPost?.requestDescription === 'Temporary project created by browser smoke to verify official create protocol.' &&
      createAction?.createPost?.requestIsPrivate === true &&
      createAction?.createPost?.responseUuid === createAction?.createdProjectId &&
      createAction?.createPost?.responseName === createAction?.createdProjectName &&
      createAction?.createPost?.responseDescription === createAction?.createPost?.requestDescription &&
      createAction?.createPost?.responseIsPrivate === true &&
      createAction?.createPost?.responseIsStarred === false &&
      createAction?.createPost?.responseArchivedAt === null &&
      expectedProjectResponseKeys.every((key) => createAction?.createPost?.responseKeys?.includes(key)),
    { actual: pick(createAction, ['routeAfterCreate', 'createdProjectId', 'createdProjectName', 'createPost']) },
  );
  check(
    '078.archive-delete.create-dialog-browser-submit-official-mutation-keys',
    requestKeysAllowed(createRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(createRequest), expectedCreateMutationKeys) &&
      createRequest?.name === createAction?.createdProjectName &&
      createRequest?.description === createAction?.createPost?.requestDescription &&
      createRequest?.is_private === true,
    {
      expectedAllowedKeys: officialProjectMutationKeys,
      actual: createRequest,
    },
  );
  check(
    '078.archive-delete.create-dialog-browser-submit-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedCreateMutationKeys, ['description', 'is_private', 'name']) &&
      expectedCreateMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedCreateMutationKeys },
  );
  check(
    '078.archive-delete.create-dialog-browser-submit-response-roundtrip',
    sameArray(keysOf(createResponse), expectedProjectResponseKeys) &&
      createResponse?.uuid === createAction?.createdProjectId &&
      createResponse?.name === createRequest?.name &&
      createResponse?.description === createRequest?.description &&
      createResponse?.is_private === true &&
      createResponse?.is_starred === false &&
      createResponse?.archived_at === null &&
      createResponse?.archiver === null &&
      typeof createResponse?.prompt_template === 'string' &&
      Array.isArray(createResponse?.permissions) &&
      !('instructions' in createResponse) &&
      !('custom_instructions' in createResponse),
    {
      actual: {
        keys: keysOf(createResponse),
        uuid: createResponse?.uuid,
        name: createResponse?.name,
        promptTemplate: createResponse?.prompt_template,
      },
    },
  );
  check(
    '078.archive-delete.create-dialog-browser-submit-refresh-fanout',
    createAction?.activeListRefreshCount >= 1 &&
      createAction?.archivedListRefreshCount >= 1 &&
      createAction?.starredProjectsV2RefreshCount >= 1 &&
      createAction?.countRefreshCount >= 1 &&
      createAction?.cleanupDeleteStatus === 204 &&
      createAction?.cleanupDeleteViaUi === true &&
      createAction?.cleanupDeletePath?.endsWith('/projects/' + createAction?.createdProjectId) &&
      createAction?.routeAfterDelete === '/projects' &&
      createAction?.postDeleteProjectListRefreshCount >= 1 &&
      createAction?.postDeleteCountRefreshCount >= 1,
    {
      actual: pick(createAction, [
        'projectListRefreshCount',
        'activeListRefreshCount',
        'archivedListRefreshCount',
        'starredProjectsV2RefreshCount',
        'countRefreshCount',
        'cleanupDeleteStatus',
        'cleanupDeletePath',
        'cleanupDeleteViaUi',
        'routeAfterDelete',
        'postDeleteProjectListRefreshCount',
        'postDeleteCountRefreshCount',
      ]),
    },
  );
}

function checkProjectListRowMenuInteractions() {
  const listRowActions = localProjectsBrowserSummary.interactions?.projectListRowMenuActions;
  const listEditDetails = localProjectsBrowserSummary.interactions?.projectListEditDetails;
  const officialArchiveConfirm = officialLiveProjectsDetailInteractionsChromeLayout.anchors?.archiveConfirm;
  const officialDeleteConfirm = officialLiveProjectsDetailInteractionsChromeLayout.anchors?.deleteConfirm;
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
  const starUpdateEvent = findSummaryRequest(listRowActions?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_starred === true,
  });
  const unstarUpdateEvent = findSummaryRequest(listRowActions?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_starred === false,
  });
  const starRequest = requestBody(starUpdateEvent);
  const unstarRequest = requestBody(unstarUpdateEvent);
  const starResponse = responseBody(starUpdateEvent);
  const unstarResponse = responseBody(unstarUpdateEvent);
  check(
    '099.project-list.sort-menu-source',
    assistantWorkspaceText.includes("(['Last updated', 'Date created'] as const).map((option)") &&
      assistantWorkspaceText.includes('onProjectSortChange(option);') &&
      assistantWorkspaceText.includes("aria-label={t('sort.label', 'Sort projects')}"),
  );
  check(
    '099.project-list.row-menu-actions-source',
    assistantWorkspaceText.includes("starred ? t('unstar', 'Unstar') : t('star', 'Star')") &&
      assistantWorkspaceText.includes("onConfirmProject={(action) => setProjectConfirmation({ action, project })}") &&
      assistantWorkspaceText.includes("projectConfirmation.action === 'archive'") &&
      assistantWorkspaceText.includes('runAsyncAction(() => onProjectDelete(projectConfirmation.project.id))') &&
      assistantWorkspaceText.includes('ProjectActionConfirmDialog'),
  );
  check(
    '099.project-list.star-mutation-source',
    assistantWorkspaceText.includes('onStarProject={onProjectStar}') &&
      assistantWorkspaceText.includes('runAsyncAction(() => onStarProject(project.id, !starred))') &&
      assistantWorkspaceText.includes('runAsyncAction(() => onProjectArchive(projectConfirmation.project.id, true))') &&
      assistantWorkspaceText.includes('runAsyncAction(() => onProjectDelete(projectConfirmation.project.id))'),
  );
  check(
    '099.project-list.row-menu-browser-smoke-covered',
    smokeProjectsText.includes('projectListRowMenuActions') &&
      smokeProjectsText.includes('captureProjectListRowMenuActions') &&
      smokeProjectsText.includes("requestBody?.is_starred === true") &&
      smokeProjectsText.includes("requestBody?.is_starred === false") &&
      smokeProjectsText.includes('archiveMutationAvoided') &&
      smokeProjectsText.includes('deleteMutationAvoided') &&
      smokeProjectsText.includes('responseIsStarred') &&
      smokeProjectsText.includes('starredProjectsV2RefreshCount') &&
      smokeProjectsText.includes('order_by=created_at'),
  );
  check(
    '099.project-list.row-star-unstar-request-response-shape',
    sameArray(listRowActions?.starPut?.requestBodyKeys, expectedStarMutationKeys) &&
      listRowActions?.starPut?.requestIsStarred === true &&
      listRowActions?.starPut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => listRowActions?.starPut?.responseKeys?.includes(key)) &&
      listRowActions?.starPut?.responseIsStarred === true &&
      sameArray(listRowActions?.unstarPut?.requestBodyKeys, expectedStarMutationKeys) &&
      listRowActions?.unstarPut?.requestIsStarred === false &&
      listRowActions?.unstarPut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => listRowActions?.unstarPut?.responseKeys?.includes(key)) &&
      listRowActions?.unstarPut?.responseIsStarred === false &&
      listRowActions?.starPut?.responseUuid === listRowActions?.unstarPut?.responseUuid,
    { actual: pick(listRowActions, ['starPut', 'unstarPut']) },
  );
  check(
    '099.project-list.row-star-unstar-request-official-mutation-keys',
    requestKeysAllowed(starRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(starRequest), expectedStarMutationKeys) &&
      starRequest?.is_starred === true &&
      requestKeysAllowed(unstarRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(unstarRequest), expectedStarMutationKeys) &&
      unstarRequest?.is_starred === false,
    {
      expectedAllowedKeys: officialProjectMutationKeys,
      actual: {
        star: keysOf(starRequest),
        unstar: keysOf(unstarRequest),
      },
    },
  );
  check(
    '099.project-list.row-star-unstar-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedStarMutationKeys, ['is_starred']) && expectedStarMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedStarMutationKeys },
  );
  check(
    '099.project-list.row-star-unstar-response-roundtrip',
    sameArray(keysOf(starResponse), expectedProjectResponseKeys) &&
      sameArray(keysOf(unstarResponse), expectedProjectResponseKeys) &&
      starResponse?.uuid === unstarResponse?.uuid &&
      starResponse?.uuid === listRowActions?.starPut?.responseUuid &&
      starResponse?.is_starred === true &&
      unstarResponse?.is_starred === false &&
      Array.isArray(starResponse?.permissions) &&
      Array.isArray(unstarResponse?.permissions) &&
      !('instructions' in starResponse) &&
      !('custom_instructions' in starResponse) &&
      !('instructions' in unstarResponse) &&
      !('custom_instructions' in unstarResponse),
    {
      actual: {
        starKeys: keysOf(starResponse),
        unstarKeys: keysOf(unstarResponse),
        starIsStarred: starResponse?.is_starred,
        unstarIsStarred: unstarResponse?.is_starred,
      },
    },
  );
  check(
    '099.project-list.row-star-unstar-refresh-fanout',
    listRowActions?.activeListRefreshCount >= 2 &&
      listRowActions?.archivedListRefreshCount >= 2 &&
      listRowActions?.starredProjectsV2RefreshCount >= 2,
    {
      actual: pick(listRowActions, ['projectListRefreshCount', 'activeListRefreshCount', 'archivedListRefreshCount', 'starredProjectsV2RefreshCount']),
    },
  );
  check(
    '099.project-list.edit-details-source',
      assistantWorkspaceText.includes('onEditProject={() => setEditingProject(project)}') &&
      assistantWorkspaceText.includes('onProjectUpdate(editingProject.id, input)') &&
      workspacePageText.includes('const updateProject = async (projectId: string, input: WorkspaceProjectUpdateInput) => {') &&
      workspacePageText.includes('await workspaceAdapter.updateProject(projectId, input);') &&
      workspaceBackendText.includes('officialProjectMutationRequestBody({') &&
      workspaceBackendText.includes("method: 'PUT'") &&
      smokeProjectsText.includes('project edit details protocol refresh'),
  );
  check(
    '099.project-list.edit-details-browser-state',
    listEditDetails?.dialogOpened === true &&
      listEditDetails?.titleVisibleAfterSave === true &&
      listEditDetails?.staleShortcutTitleAbsent === true &&
      listEditDetails?.updateObserved === true &&
      listEditDetails?.refreshListObserved === true &&
      listEditDetails?.refreshListContainsEditedTitle === true,
    { actual: listEditDetails },
  );
  check('099.project-list.edit-details-request-keys', sameArray(listEditDetails?.updateRequestKeys, expectedEditDetailsMutationKeys), {
    expected: expectedEditDetailsMutationKeys,
    actual: listEditDetails?.updateRequestKeys,
  });
  check(
    '099.project-list.edit-details-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedEditDetailsMutationKeys, ['description', 'name']) &&
      expectedEditDetailsMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedEditDetailsMutationKeys },
  );
  const editUpdateEvent = Array.isArray(listEditDetails?.fetchEvents)
    ? listEditDetails.fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.name === listEditDetails.editedTitle)
    : undefined;
  check(
    '099.project-list.edit-details-response-echo',
    listEditDetails?.updateStatus === 202 &&
      editUpdateEvent?.responseBody?.name === listEditDetails?.editedTitle &&
      editUpdateEvent?.responseBody?.description === listEditDetails?.editedDescription &&
      editUpdateEvent?.responseBody?.uuid &&
      editUpdateEvent?.responseBody?.updated_at,
    {
      status: listEditDetails?.updateStatus,
      response: editUpdateEvent?.responseBody
        ? {
            keys: keysOf(editUpdateEvent.responseBody),
            name: editUpdateEvent.responseBody.name,
            description: editUpdateEvent.responseBody.description,
          }
        : null,
    },
  );
  check('099.project-list.edit-details-refresh-list', listEditDetails?.refreshListStatus === 200, {
    actual: {
      refreshListObserved: listEditDetails?.refreshListObserved,
      refreshListStatus: listEditDetails?.refreshListStatus,
      refreshListContainsEditedTitle: listEditDetails?.refreshListContainsEditedTitle,
    },
  });
  check(
    '099.project-list.sort-menu-visual-metrics',
    listRowActions?.sortMenuInitial?.button?.rect?.width === 185 &&
      listRowActions?.sortMenuInitial?.button?.rect?.height === 32 &&
      listRowActions?.sortMenuInitial?.button?.style?.backgroundColor === 'rgb(242, 241, 234)' &&
      listRowActions?.sortMenuInitial?.button?.style?.borderRadius === '8px' &&
      listRowActions?.sortMenuInitial?.button?.style?.fontSize === '13px' &&
      listRowActions?.sortMenuInitial?.button?.style?.fontWeight === '650' &&
      listRowActions?.sortMenuInitial?.items?.[0]?.rect?.width === 146 &&
      listRowActions?.sortMenuInitial?.items?.[0]?.rect?.height === 32 &&
      listRowActions?.sortMenuInitial?.items?.[0]?.style?.backgroundColor === 'rgb(240, 238, 231)' &&
      listRowActions?.sortMenuInitial?.items?.[0]?.style?.padding === '6px 10px' &&
      listRowActions?.sortMenuInitial?.items?.[1]?.style?.backgroundColor === 'rgba(0, 0, 0, 0)' &&
      listRowActions?.sortAfterDateCreated?.ariaExpanded === 'false',
    {
      actual: {
        button: listRowActions?.sortMenuInitial?.button,
        firstItem: listRowActions?.sortMenuInitial?.items?.[0],
        secondItem: listRowActions?.sortMenuInitial?.items?.[1],
        afterDateCreated: listRowActions?.sortAfterDateCreated,
      },
    },
  );
  check(
    '099.project-list.row-menu-confirm-visual-metrics',
    listRowActions?.rowMenuInitial?.button?.rect?.width === 32 &&
      listRowActions?.rowMenuInitial?.button?.rect?.height === 32 &&
      listRowActions?.rowMenuInitial?.button?.style?.borderRadius === '8px' &&
      listRowActions?.rowMenuInitial?.menu?.rect?.width === 130 &&
      listRowActions?.rowMenuInitial?.menu?.rect?.height === 145 &&
      listRowActions?.rowMenuInitial?.menu?.style?.backgroundColor === 'rgb(255, 255, 255)' &&
      listRowActions?.rowMenuInitial?.menu?.style?.borderRadius === '12px' &&
      listRowActions?.rowMenuInitial?.items?.[0]?.rect?.width === 122 &&
      listRowActions?.rowMenuInitial?.items?.[0]?.rect?.height === 32 &&
      listRowActions?.rowMenuInitial?.items?.[0]?.style?.padding === '6px 10px' &&
      listRowActions?.rowMenuInitial?.items?.[3]?.style?.color === 'rgb(155, 47, 37)' &&
      localConfirmMatchesOfficialDetailShape(listRowActions?.archiveConfirm, officialArchiveConfirm, 'Archive project', 'Archive') &&
      localConfirmMatchesOfficialDetailShape(listRowActions?.deleteConfirm, officialDeleteConfirm, 'Delete project', 'Delete'),
    {
      actual: {
        rowButton: listRowActions?.rowMenuInitial?.button,
        menu: listRowActions?.rowMenuInitial?.menu,
        firstItem: listRowActions?.rowMenuInitial?.items?.[0],
        deleteItem: listRowActions?.rowMenuInitial?.items?.[3],
        archiveDialog: listRowActions?.archiveConfirm?.dialog,
        archivePrimary: listRowActions?.archiveConfirm?.buttons?.[1],
        deleteDialog: listRowActions?.deleteConfirm?.dialog,
        deletePrimary: listRowActions?.deleteConfirm?.buttons?.[1],
      },
    },
  );
}

function localConfirmMatchesOfficialDetailShape(localConfirm, officialConfirm, expectedTitle, expectedPrimaryText) {
  const officialTitle = officialConfirm?.textNodes?.find((node) => node.tag === 'h2');
  const officialBody = officialConfirm?.textNodes?.find((node) => node.tag === 'p');
  const officialCancel = officialConfirm?.buttons?.find((button) => button.text === 'Cancel');
  const officialPrimary = officialConfirm?.buttons?.find((button) => button.text === expectedPrimaryText);
  const localCancel = localConfirm?.buttons?.find((button) => button.text === 'Cancel');
  const localPrimary = localConfirm?.buttons?.find((button) => button.text === expectedPrimaryText);

  return (
    localConfirm?.dialog?.role === 'alertdialog' &&
    localConfirm?.dialog?.ariaLabel === expectedTitle &&
    localConfirm?.title === expectedTitle &&
    String(localConfirm?.message ?? '').startsWith(`Are you sure you want to ${expectedPrimaryText.toLowerCase()}`) &&
    localConfirm?.dialog?.style?.backgroundColor === 'rgb(255, 253, 250)' &&
    localConfirm?.dialog?.style?.borderRadius === '12px' &&
    numberWithin(localConfirm?.dialog?.rect?.width, Number(officialTitle?.rect?.w) + 48, 1.5) &&
    numberWithin(localCancel?.rect?.height, officialCancel?.rect?.h, 1) &&
    numberWithin(localPrimary?.rect?.height, officialPrimary?.rect?.h, 1) &&
    localCancel?.style?.backgroundColor === officialCancel?.style?.backgroundColor &&
    localPrimaryButtonStyleMatchesOfficialVisiblePrimary(localPrimary, officialPrimary) &&
    localCancel?.style?.borderRadius === officialCancel?.style?.borderRadius &&
    localPrimary?.style?.borderRadius === officialPrimary?.style?.borderRadius &&
    localCancel?.style?.color === officialCancel?.style?.color &&
    localCancel?.style?.fontSize === officialCancel?.style?.fontSize &&
    localPrimary?.style?.fontSize === officialPrimary?.style?.fontSize &&
    localCancel?.style?.fontWeight === officialCancel?.style?.fontWeight &&
    localPrimary?.style?.fontWeight === officialPrimary?.style?.fontWeight &&
    localCancel?.style?.lineHeight === officialCancel?.style?.lineHeight &&
    localPrimary?.style?.lineHeight === officialPrimary?.style?.lineHeight &&
    officialBody?.style?.color === 'rgb(82, 81, 78)'
  );
}

function localPrimaryButtonStyleMatchesOfficialVisiblePrimary(localPrimary, officialPrimary) {
  const officialUsesPseudoBackground = officialPrimary?.style?.backgroundColor === 'rgba(0, 0, 0, 0)';
  const expectedBackground = officialUsesPseudoBackground ? 'rgb(20, 20, 19)' : officialPrimary?.style?.backgroundColor;
  const expectedColor = officialUsesPseudoBackground ? 'rgb(255, 253, 250)' : officialPrimary?.style?.color;
  return localPrimary?.style?.backgroundColor === expectedBackground && localPrimary?.style?.color === expectedColor;
}

function checkProjectDetailStarInteraction() {
  const detailStar = localProjectsBrowserSummary.interactions?.projectDetailStarAction;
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
  const starUpdateEvent = findSummaryRequest(detailStar?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_starred === true,
  });
  const unstarUpdateEvent = findSummaryRequest(detailStar?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_starred === false,
  });
  const starRequest = requestBody(starUpdateEvent);
  const unstarRequest = requestBody(unstarUpdateEvent);
  const starResponse = responseBody(starUpdateEvent);
  const unstarResponse = responseBody(unstarUpdateEvent);

  check(
    '070.project-detail.star-button-source',
    assistantWorkspaceText.includes("aria-label={project.starred ? t('unstarProject', 'Unstar project') : t('starProject', 'Star project')}") &&
      assistantWorkspaceText.includes('onProjectStar(project.id, !project.starred)') &&
      assistantWorkspaceText.includes("fill={project.starred ? 'currentColor' : 'none'}"),
  );
  check(
    '070.project-detail.star-browser-smoke-covered',
      smokeProjectsText.includes('projectDetailStarAction') &&
      smokeProjectsText.includes('captureProjectDetailStarAction') &&
      smokeProjectsText.includes('detailStarPutObserved') &&
      smokeProjectsText.includes('detailUnstarPutObserved') &&
      smokeProjectsText.includes('starredProjectsV2RefreshCount') &&
      smokeProjectsText.includes('responseIsStarred') &&
      smokeProjectsText.includes('restoredToInitial'),
  );
  check(
    '070.project-detail.star-unstar-browser-state',
    detailStar?.detailStarPutObserved === true &&
      detailStar?.detailUnstarPutObserved === true &&
      detailStar?.restoredToInitial === true &&
      detailStar?.afterFirst?.ariaLabel !== detailStar?.initialState?.ariaLabel &&
      detailStar?.restored?.ariaLabel === detailStar?.initialState?.ariaLabel,
    { actual: pick(detailStar, ['initialState', 'afterFirst', 'restored', 'detailStarPutObserved', 'detailUnstarPutObserved', 'restoredToInitial']) },
  );
  check(
    '070.project-detail.star-unstar-request-response-shape',
    sameArray(detailStar?.starPut?.requestBodyKeys, expectedStarMutationKeys) &&
      detailStar?.starPut?.requestIsStarred === true &&
      detailStar?.starPut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => detailStar?.starPut?.responseKeys?.includes(key)) &&
      detailStar?.starPut?.responseIsStarred === true &&
      sameArray(detailStar?.unstarPut?.requestBodyKeys, expectedStarMutationKeys) &&
      detailStar?.unstarPut?.requestIsStarred === false &&
      detailStar?.unstarPut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => detailStar?.unstarPut?.responseKeys?.includes(key)) &&
      detailStar?.unstarPut?.responseIsStarred === false &&
      detailStar?.starPut?.responseUuid === detailStar?.unstarPut?.responseUuid,
    { actual: pick(detailStar, ['starPut', 'unstarPut']) },
  );
  check(
    '070.project-detail.star-unstar-request-official-mutation-keys',
    requestKeysAllowed(starRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(starRequest), expectedStarMutationKeys) &&
      starRequest?.is_starred === true &&
      requestKeysAllowed(unstarRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(unstarRequest), expectedStarMutationKeys) &&
      unstarRequest?.is_starred === false,
    {
      expectedAllowedKeys: officialProjectMutationKeys,
      actual: {
        star: keysOf(starRequest),
        unstar: keysOf(unstarRequest),
      },
    },
  );
  check(
    '070.project-detail.star-unstar-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedStarMutationKeys, ['is_starred']) && expectedStarMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedStarMutationKeys },
  );
  check(
    '070.project-detail.star-unstar-response-roundtrip',
    sameArray(keysOf(starResponse), expectedProjectResponseKeys) &&
      sameArray(keysOf(unstarResponse), expectedProjectResponseKeys) &&
      starResponse?.uuid === unstarResponse?.uuid &&
      starResponse?.uuid === detailStar?.starPut?.responseUuid &&
      starResponse?.is_starred === true &&
      unstarResponse?.is_starred === false &&
      Array.isArray(starResponse?.permissions) &&
      Array.isArray(unstarResponse?.permissions) &&
      !('instructions' in starResponse) &&
      !('custom_instructions' in starResponse) &&
      !('instructions' in unstarResponse) &&
      !('custom_instructions' in unstarResponse),
    {
      actual: {
        starKeys: keysOf(starResponse),
        unstarKeys: keysOf(unstarResponse),
        starIsStarred: starResponse?.is_starred,
        unstarIsStarred: unstarResponse?.is_starred,
      },
    },
  );
  check(
    '070.project-detail.star-unstar-refresh-fanout',
    detailStar?.activeListRefreshCount >= 2 &&
      detailStar?.archivedListRefreshCount >= 2 &&
      detailStar?.starredProjectsV2RefreshCount >= 2,
    {
      actual: pick(detailStar, ['projectListRefreshCount', 'activeListRefreshCount', 'archivedListRefreshCount', 'starredProjectsV2RefreshCount']),
    },
  );
}

function checkProjectDetailArchiveUnarchiveInteraction() {
  const detailArchiveUnarchive = localProjectsBrowserSummary.interactions?.projectDetailArchiveUnarchiveAction;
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
  const archiveUpdateEvent = findSummaryRequest(detailArchiveUnarchive?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_archived === true,
  });
  const unarchiveUpdateEvent = findSummaryRequest(detailArchiveUnarchive?.fetchEvents ?? [], {
    method: 'PUT',
    status: 202,
    requestPredicate: (body) => body?.is_archived === false,
  });
  const archiveRequest = requestBody(archiveUpdateEvent);
  const unarchiveRequest = requestBody(unarchiveUpdateEvent);
  const archiveResponse = responseBody(archiveUpdateEvent);
  const unarchiveResponse = responseBody(unarchiveUpdateEvent);

  check(
    '078.project-detail.archive-unarchive-source',
    assistantWorkspaceText.includes('projectArchived ? (') &&
      assistantWorkspaceText.includes('runAsyncAction(() => onProjectArchive(project.id, false))') &&
      assistantWorkspaceText.includes("setProjectConfirmation('archive');") &&
      assistantWorkspaceText.includes('disabled={projectArchived}') &&
      hasModalDialogSource(assistantWorkspaceText, { initialFocusRef: 'cancelButtonRef', onEscape: 'onCancel' }) &&
      assistantWorkspaceText.includes('runAsyncAction(() => onProjectArchive(project.id, true))'),
  );
  check(
    '078.project-detail.archive-unarchive-browser-smoke-covered',
      smokeProjectsText.includes('projectDetailArchiveUnarchiveAction') &&
      smokeProjectsText.includes('captureProjectDetailArchiveUnarchiveAction') &&
      smokeProjectsText.includes('preArchiveConfirmMutationCount') &&
      smokeProjectsText.includes('archiveEscapeClosed') &&
      smokeProjectsText.includes('deleteCancelClosed') &&
      smokeProjectsText.includes('archiveBodyIncludesStarred') &&
      smokeProjectsText.includes('unarchiveBodyOnlyArchivedFalse') &&
      smokeProjectsText.includes('responseArchivedAt') &&
      smokeProjectsText.includes('activeListRefreshCount') &&
      smokeProjectsText.includes('archivedMenuOnlyUnarchive') &&
      smokeProjectsText.includes('restoredComposerEnabled'),
  );
  check(
    '078.project-detail.archive-confirm-no-mutation-before-confirm',
    detailArchiveUnarchive?.preArchiveConfirmMutationCount === 0,
    { actual: detailArchiveUnarchive?.preArchiveConfirmMutationCount },
  );
  check(
    '078.project-detail.archive-unarchive-request-response-shape',
    sameArray(detailArchiveUnarchive?.archivePut?.requestBodyKeys, expectedArchiveMutationKeys) &&
      detailArchiveUnarchive?.archivePut?.requestIsArchived === true &&
      typeof detailArchiveUnarchive?.archivePut?.requestIsStarred === 'boolean' &&
      detailArchiveUnarchive?.archivePut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => detailArchiveUnarchive?.archivePut?.responseKeys?.includes(key)) &&
      detailArchiveUnarchive?.archivePut?.responseArchivedAt &&
      detailArchiveUnarchive?.archivePut?.responseIsStarred === detailArchiveUnarchive?.archivePut?.requestIsStarred &&
      sameArray(detailArchiveUnarchive?.unarchivePut?.requestBodyKeys, expectedUnarchiveMutationKeys) &&
      detailArchiveUnarchive?.unarchivePut?.requestIsArchived === false &&
      detailArchiveUnarchive?.unarchivePut?.requestIsStarred === null &&
      detailArchiveUnarchive?.unarchivePut?.status === 202 &&
      expectedProjectResponseKeys.every((key) => detailArchiveUnarchive?.unarchivePut?.responseKeys?.includes(key)) &&
      detailArchiveUnarchive?.unarchivePut?.responseArchivedAt === null &&
      detailArchiveUnarchive?.archivePut?.responseUuid === detailArchiveUnarchive?.unarchivePut?.responseUuid,
    { actual: pick(detailArchiveUnarchive, ['archivePut', 'unarchivePut']) },
  );
  check(
    '078.project-detail.archive-unarchive-request-official-mutation-keys',
    requestKeysAllowed(archiveRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(archiveRequest), expectedArchiveMutationKeys) &&
      archiveRequest?.is_archived === true &&
      typeof archiveRequest?.is_starred === 'boolean' &&
      requestKeysAllowed(unarchiveRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(unarchiveRequest), expectedUnarchiveMutationKeys) &&
      unarchiveRequest?.is_archived === false,
    {
      expectedAllowedKeys: officialProjectMutationKeys,
      actual: {
        archive: keysOf(archiveRequest),
        unarchive: keysOf(unarchiveRequest),
      },
    },
  );
  check(
    '078.project-detail.archive-unarchive-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedArchiveMutationKeys, ['is_archived', 'is_starred']) &&
      sameArray(expectedUnarchiveMutationKeys, ['is_archived']) &&
      expectedArchiveMutationKeys.every((key) => officialProjectMutationKeys.includes(key)) &&
      expectedUnarchiveMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    {
      official: [...officialProjectMutationKeys].sort(),
      archive: expectedArchiveMutationKeys,
      unarchive: expectedUnarchiveMutationKeys,
    },
  );
  check(
    '078.project-detail.archive-unarchive-response-roundtrip',
    sameArray(keysOf(archiveResponse), expectedProjectResponseKeys) &&
      sameArray(keysOf(unarchiveResponse), expectedProjectResponseKeys) &&
      archiveResponse?.uuid === unarchiveResponse?.uuid &&
      archiveResponse?.uuid === detailArchiveUnarchive?.archivePut?.responseUuid &&
      archiveResponse?.archived_at &&
      archiveResponse?.archiver &&
      archiveResponse?.is_starred === archiveRequest?.is_starred &&
      unarchiveResponse?.archived_at === null &&
      unarchiveResponse?.archiver === null &&
      Array.isArray(archiveResponse?.permissions) &&
      Array.isArray(unarchiveResponse?.permissions) &&
      !('instructions' in archiveResponse) &&
      !('custom_instructions' in archiveResponse) &&
      !('instructions' in unarchiveResponse) &&
      !('custom_instructions' in unarchiveResponse),
    {
      actual: {
        archiveKeys: keysOf(archiveResponse),
        unarchiveKeys: keysOf(unarchiveResponse),
        archiveArchivedAt: archiveResponse?.archived_at,
        unarchiveArchivedAt: unarchiveResponse?.archived_at,
      },
    },
  );
  check(
    '078.project-detail.archive-unarchive-refresh-fanout',
    detailArchiveUnarchive?.activeListRefreshCount >= 2 &&
      detailArchiveUnarchive?.archivedListRefreshCount >= 2 &&
      detailArchiveUnarchive?.starredProjectsV2RefreshCount >= 2,
    {
      actual: pick(detailArchiveUnarchive, ['projectListRefreshCount', 'activeListRefreshCount', 'archivedListRefreshCount', 'starredProjectsV2RefreshCount']),
    },
  );
  const detailVisualMetrics = localProjectsBrowserSummary.interactions?.projectDetailVisualMetrics;
  check(
    '078.project-detail.confirm-dialog-escape-and-cancel-close',
    detailVisualMetrics?.detailConfirmCancelNetwork?.archiveEscapeClosed === true &&
      detailVisualMetrics?.detailConfirmCancelNetwork?.deleteCancelClosed === true &&
      detailVisualMetrics?.detailConfirmCancelNetwork?.archiveAfterCancelDestructiveCount === 0 &&
      detailVisualMetrics?.detailConfirmCancelNetwork?.deleteAfterCancelDestructiveCount === 0,
    { actual: detailVisualMetrics?.detailConfirmCancelNetwork },
  );
}

function checkProjectDetailInstructionsSaveInteraction() {
  const instructions = localProjectsBrowserSummary.interactions?.projectDetailInstructionsSaveAction;
  const instructionsPut = instructions?.fetchEvents?.find((event) => event.method === 'PUT' && event.status === 202);
  const instructionsRequest = instructionsPut?.requestBody;
  const instructionsResponse = instructionsPut?.responseBody;
  const expectedResponseKeys = [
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

  check(
    '070.project-detail.instructions-save-source',
    assistantWorkspaceText.includes('function ProjectInstructionsDialog') &&
      assistantWorkspaceText.includes('onProjectUpdate(project.id, { instructions })') &&
      workspacePageText.includes('await workspaceAdapter.updateProject(projectId, input);') &&
      workspaceBackendText.includes('custom_instructions: input.instructions'),
  );
  check(
    '070.project-detail.instructions-save-browser-state',
    instructions?.savePutObserved === true &&
      instructions?.dialogClosedAfterSave === true &&
      instructions?.visibleInstructionsUpdated === true &&
      instructions?.refreshListObserved === true,
    { actual: pick(instructions, ['savePutObserved', 'dialogClosedAfterSave', 'visibleInstructionsUpdated', 'refreshListObserved']) },
  );
  check('070.project-detail.instructions-save-request-keys', sameArray(instructions?.requestBodyKeys, expectedInstructionsMutationKeys), {
    expected: expectedInstructionsMutationKeys,
    actual: instructions?.requestBodyKeys,
  });
  check(
    '070.project-detail.instructions-save-request-official-mutation-keys',
    requestKeysAllowed(instructionsRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(instructionsRequest), expectedInstructionsMutationKeys) &&
      instructionsRequest?.custom_instructions === instructions?.nextInstructions,
    { allowed: officialProjectMutationKeys, actual: instructionsRequest },
  );
  check(
    '070.project-detail.instructions-save-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedInstructionsMutationKeys, ['custom_instructions']) &&
      expectedInstructionsMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedInstructionsMutationKeys },
  );
  check(
    '070.project-detail.instructions-save-response-echo',
    instructions?.savePutStatus === 202 &&
      instructions?.responsePromptTemplate === instructions?.nextInstructions &&
      expectedResponseKeys.every((key) => instructions?.responseBodyKeys?.includes(key)),
    {
      actual: pick(instructions, ['savePutStatus', 'responsePromptTemplate', 'nextInstructions', 'responseBodyKeys']),
    },
  );
  check(
    '070.project-detail.instructions-save-response-roundtrip',
    sameArray(keysOf(instructionsResponse), expectedResponseKeys) &&
      instructionsResponse?.uuid === 'proj-evidence-review' &&
      instructionsResponse?.prompt_template === instructionsRequest?.custom_instructions &&
      instructionsResponse?.name === instructionsPut?.responseBody?.name &&
      Array.isArray(instructionsResponse?.permissions) &&
      !Object.prototype.hasOwnProperty.call(instructionsResponse ?? {}, 'custom_instructions') &&
      !Object.prototype.hasOwnProperty.call(instructionsResponse ?? {}, 'instructions'),
    { request: instructionsRequest, response: pick(instructionsResponse, ['uuid', 'name', 'description', 'prompt_template']) },
  );
  check(
    '080.project-detail.instructions-save-list-refresh',
    instructions?.refreshListStatus === 200 && instructions?.refreshListPromptTemplateUpdated === true,
    { actual: pick(instructions, ['refreshListStatus', 'refreshListPromptTemplateUpdated']) },
  );
}

function checkProjectDetailEditDetailsSaveInteraction() {
  const editDetails = localProjectsBrowserSummary.interactions?.projectDetailEditDetailsSaveAction;
  const editPut = editDetails?.fetchEvents?.find((event) => event.method === 'PUT' && event.status === 202);
  const editRequest = editPut?.requestBody;
  const editResponse = editPut?.responseBody;
  const expectedResponseKeys = [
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

  check(
    '070.project-detail.edit-details-save-source',
    assistantWorkspaceText.includes('function ProjectEditDialog') &&
      assistantWorkspaceText.includes('onProjectUpdate(project.id, input)') &&
      workspacePageText.includes('await workspaceAdapter.updateProject(projectId, input);') &&
      workspaceBackendText.includes('officialProjectMutationRequestBody({') &&
      workspaceBackendText.includes("method: 'PUT'") &&
      smokeProjectsText.includes('captureProjectDetailEditDetailsSaveAction'),
  );
  check(
    '070.project-detail.edit-details-save-browser-state',
    editDetails?.updateObserved === true &&
      editDetails?.dialogClosedAfterSave === true &&
      editDetails?.titleVisibleAfterSave === true &&
      editDetails?.topMenuAriaUpdated === true &&
      editDetails?.refreshListObserved === true,
    { actual: pick(editDetails, ['updateObserved', 'dialogClosedAfterSave', 'titleVisibleAfterSave', 'topMenuAriaUpdated', 'refreshListObserved']) },
  );
  check('070.project-detail.edit-details-save-request-keys', sameArray(editDetails?.updateRequestKeys, expectedEditDetailsMutationKeys), {
    expected: expectedEditDetailsMutationKeys,
    actual: editDetails?.updateRequestKeys,
  });
  check(
    '070.project-detail.edit-details-save-request-official-mutation-keys',
    requestKeysAllowed(editRequest, officialProjectMutationKeys) &&
      sameArray(keysOf(editRequest), expectedEditDetailsMutationKeys) &&
      editRequest?.name === editDetails?.nextTitle &&
      editRequest?.description === editDetails?.nextDescription,
    { allowed: officialProjectMutationKeys, actual: editRequest },
  );
  check(
    '070.project-detail.edit-details-save-request-keys-derived-from-official-mutation-keys',
    sameArray(expectedEditDetailsMutationKeys, ['description', 'name']) &&
      expectedEditDetailsMutationKeys.every((key) => officialProjectMutationKeys.includes(key)),
    { official: [...officialProjectMutationKeys].sort(), derived: expectedEditDetailsMutationKeys },
  );
  check(
    '070.project-detail.edit-details-save-response-echo',
    editDetails?.updateStatus === 202 &&
      editDetails?.responseName === editDetails?.nextTitle &&
      editDetails?.responseDescription === editDetails?.nextDescription &&
      expectedResponseKeys.every((key) => editDetails?.updateResponseKeys?.includes(key)),
    { actual: pick(editDetails, ['updateStatus', 'responseName', 'nextTitle', 'responseDescription', 'nextDescription', 'updateResponseKeys']) },
  );
  check(
    '070.project-detail.edit-details-save-response-roundtrip',
    sameArray(keysOf(editResponse), expectedResponseKeys) &&
      editResponse?.uuid === 'proj-evidence-review' &&
      editResponse?.name === editRequest?.name &&
      editResponse?.description === editRequest?.description &&
      Array.isArray(editResponse?.permissions) &&
      !Object.prototype.hasOwnProperty.call(editResponse ?? {}, 'custom_instructions') &&
      !Object.prototype.hasOwnProperty.call(editResponse ?? {}, 'instructions'),
    { request: editRequest, response: pick(editResponse, ['uuid', 'name', 'description', 'prompt_template']) },
  );
  check(
    '080.project-detail.edit-details-save-list-refresh',
    editDetails?.refreshListStatus === 200 && editDetails?.refreshListContainsEditedProject === true,
    { actual: pick(editDetails, ['refreshListStatus', 'refreshListContainsEditedProject']) },
  );
}

function checkProjectScreenshotEntryPoint() {
  const screenshotItemMatch = assistantWorkspaceText.match(/\{ id: 'screenshot'[\s\S]*?label: text\.workspace\.takeScreenshot[\s\S]*?onClick: onTakeScreenshot[\s\S]*?\}/);
  const screenshotCapture = localProjectsBrowserSummary.interactions?.projectDetailScreenshotCapture;
  const screenshotPost = findSummaryRequest(screenshotCapture?.fetchEvents ?? [], {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'file' && body?.mimeType === 'image/png',
  });
  const screenshotRequest = requestBody(screenshotPost);
  const screenshotResponse = responseBody(screenshotPost);
  const screenshotKnowledge = screenshotResponse?.knowledge;
  const expectedKnowledgeKeys = [
    'archived',
    'contentDigest',
    'createdAt',
    'id',
    'mimeType',
    'preview',
    'projectId',
    'size',
    'sourceType',
    'title',
    'updatedAt',
  ];
  const expectedScreenshotKnowledgeRequestKeys = officialProjectKnowledgeCreateKeys.filter((key) => key !== 'contentText').sort();
  const expectedPersistedScreenshotKnowledgeRequestKeys = expectedScreenshotKnowledgeRequestKeys.filter((key) => key !== 'contentBase64');

  check('071.add-context.screenshot-menuitem-has-handler', Boolean(screenshotItemMatch), {
    found: Boolean(screenshotItemMatch),
  });
  check(
    '071.add-context.screenshot-captures-display-media',
    assistantWorkspaceText.includes('navigator.mediaDevices?.getDisplayMedia') &&
      assistantWorkspaceText.includes('getDisplayMedia({ video: true, audio: false })'),
  );
  check(
    '071.add-context.screenshot-stops-media-tracks',
    assistantWorkspaceText.includes('stream.getTracks().forEach((track) => track.stop())'),
  );
  check(
    '071.add-context.screenshot-writes-project-knowledge',
    assistantWorkspaceText.includes('const file = await captureDisplayScreenshot();') &&
      assistantWorkspaceText.includes('await createFileKnowledge(file);') &&
      assistantWorkspaceText.includes("text.translate('workspace.projects.knowledge.screenshotSaved', `${file.name} added to project files`"),
  );
  check(
    '071.add-context.screenshot-browser-smoke-covered',
    smokeProjectsText.includes('projectDetailScreenshotCapture') &&
      smokeProjectsText.includes('getDisplayMedia: async') &&
      smokeProjectsText.includes('.aui-project-screenshot-status.is-saved') &&
      smokeProjectsText.includes('postObserved') &&
      smokeProjectsText.includes('requestHasContentBase64') &&
      smokeProjectsText.includes('requestContentBase64Persisted') &&
      smokeProjectsText.includes('responseKnowledgeContentDigest'),
  );
  check(
    '071.add-context.screenshot-browser-state',
    screenshotCapture?.postObserved === true &&
      screenshotCapture?.menuClosed === true &&
      String(screenshotCapture?.statusText).includes('added to project files') &&
      String(screenshotCapture?.knowledgeRowText).includes('[base64 image/png content stored]'),
    { actual: pick(screenshotCapture, ['postObserved', 'menuClosed', 'statusText', 'knowledgeRowText']) },
  );
  check(
    '071.add-context.screenshot-request-shape',
    screenshotCapture?.postStatus === 201 &&
      sameArray(screenshotCapture?.requestBodyKeys, expectedPersistedScreenshotKnowledgeRequestKeys) &&
      String(screenshotCapture?.requestTitle).startsWith('Claude screenshot ') &&
      screenshotCapture?.requestSourceType === 'file' &&
      screenshotCapture?.requestMimeType === 'image/png' &&
      Number.isFinite(screenshotCapture?.requestSize) &&
      screenshotCapture?.requestHasContentBase64 === true &&
      screenshotCapture?.requestContentBase64Persisted === false &&
      Number.isFinite(screenshotCapture?.requestContentBase64Length) &&
      String(screenshotCapture?.requestContentBase64Sha256).startsWith('sha256:'),
    {
      actual: pick(screenshotCapture, [
        'postStatus',
        'requestBodyKeys',
        'requestTitle',
        'requestSourceType',
        'requestMimeType',
        'requestSize',
        'requestHasContentBase64',
        'requestContentBase64Persisted',
        'requestContentBase64Length',
        'requestContentBase64Sha256',
      ]),
    },
  );
  check(
    '071.add-context.screenshot-response-shape',
    sameArray(screenshotCapture?.responseBodyKeys, ['knowledge']) &&
      ['id', 'projectId', 'title', 'sourceType', 'mimeType', 'size', 'preview', 'contentDigest', 'createdAt', 'updatedAt'].every((key) =>
        screenshotCapture?.responseKnowledgeKeys?.includes(key),
      ) &&
      screenshotCapture?.responseKnowledgeProjectId === 'proj-evidence-review' &&
      screenshotCapture?.responseKnowledgeTitle === screenshotCapture?.requestTitle &&
      screenshotCapture?.responseKnowledgeSourceType === 'file' &&
      screenshotCapture?.responseKnowledgeMimeType === 'image/png' &&
      Number.isFinite(screenshotCapture?.responseKnowledgeSize) &&
      String(screenshotCapture?.responseKnowledgePreview).includes('[base64 image/png content stored]') &&
      Boolean(screenshotCapture?.responseKnowledgeContentDigest),
    {
      actual: pick(screenshotCapture, [
        'responseBodyKeys',
        'responseKnowledgeKeys',
        'responseKnowledgeProjectId',
        'responseKnowledgeTitle',
        'responseKnowledgeSourceType',
        'responseKnowledgeMimeType',
        'responseKnowledgeSize',
        'responseKnowledgePreview',
        'responseKnowledgeContentDigest',
      ]),
    },
  );
  check(
    '071.add-context.screenshot-request-official-knowledge-keys',
    requestKeysAllowed(screenshotRequest, officialProjectKnowledgeCreateKeys) &&
      sameArray(keysOf(screenshotRequest), expectedPersistedScreenshotKnowledgeRequestKeys) &&
      sameArray(screenshotPost?.requestBodyKeys, expectedScreenshotKnowledgeRequestKeys) &&
      String(screenshotRequest?.title).startsWith('Claude screenshot ') &&
      screenshotRequest?.sourceType === 'file' &&
      screenshotRequest?.mimeType === 'image/png' &&
      Number.isFinite(screenshotRequest?.size) &&
      typeof screenshotRequest?.contentBase64 === 'undefined' &&
      Number.isFinite(screenshotPost?.requestBodyContentBase64Length) &&
      screenshotPost.requestBodyContentBase64Length > 100 &&
      String(screenshotPost?.requestBodyContentBase64Sha256).startsWith('sha256:'),
    {
      expectedAllowedKeys: officialProjectKnowledgeCreateKeys,
      actual: {
        keys: keysOf(screenshotRequest),
        rawRequestKeys: screenshotPost?.requestBodyKeys,
        title: screenshotRequest?.title,
        sourceType: screenshotRequest?.sourceType,
        mimeType: screenshotRequest?.mimeType,
        size: screenshotRequest?.size,
        contentBase64Persisted: typeof screenshotRequest?.contentBase64 === 'string',
        contentBase64Length: screenshotPost?.requestBodyContentBase64Length ?? null,
        contentBase64Sha256: screenshotPost?.requestBodyContentBase64Sha256 ?? null,
      },
    },
  );
  check(
    '071.add-context.screenshot-request-keys-derived-from-official-knowledge-keys',
    expectedScreenshotKnowledgeRequestKeys.every((key) => officialProjectKnowledgeCreateKeys.includes(key)) &&
      !expectedScreenshotKnowledgeRequestKeys.includes('contentText'),
    {
      official: [...officialProjectKnowledgeCreateKeys].sort(),
      derived: expectedScreenshotKnowledgeRequestKeys,
    },
  );
  check(
    '071.add-context.screenshot-response-roundtrip',
    sameArray(keysOf(screenshotResponse), ['knowledge']) &&
      sameArray(keysOf(screenshotKnowledge), expectedKnowledgeKeys) &&
      screenshotKnowledge?.projectId === 'proj-evidence-review' &&
      screenshotKnowledge?.title === screenshotRequest?.title &&
      screenshotKnowledge?.sourceType === screenshotRequest?.sourceType &&
      screenshotKnowledge?.mimeType === screenshotRequest?.mimeType &&
      screenshotKnowledge?.size === screenshotRequest?.size &&
      screenshotKnowledge?.preview === '[base64 image/png content stored]' &&
      screenshotKnowledge?.archived === false &&
      typeof screenshotKnowledge?.contentDigest === 'string' &&
      screenshotKnowledge.contentDigest.startsWith('sha256:') &&
      typeof screenshotKnowledge?.createdAt === 'string' &&
      typeof screenshotKnowledge?.updatedAt === 'string',
    {
      actual: {
        responseKeys: keysOf(screenshotResponse),
        knowledgeKeys: keysOf(screenshotKnowledge),
        knowledge: pick(screenshotKnowledge, ['id', 'projectId', 'title', 'sourceType', 'mimeType', 'size', 'preview', 'contentDigest', 'archived']),
      },
    },
  );
}

function checkProjectFileKnowledgeEntryPoints() {
  const fileKnowledgeMetrics = localProjectsBrowserSummary.interactions?.projectDetailFileKnowledge;
  const fileKnowledgeEvents = Array.isArray(fileKnowledgeMetrics?.fetchEvents) ? fileKnowledgeMetrics.fetchEvents : [];
  const textDocumentCreates = fileKnowledgeEvents.filter(
    (event) => event?.method === 'POST' && event?.status === 201 && /\/projects\/[^/]+\/docs$/.test(event?.path ?? ''),
  );
  const retiredTextKnowledgeCreates = fileKnowledgeEvents.filter(
    (event) => event?.method === 'POST' && /\/projects\/[^/]+\/knowledge$/.test(event?.path ?? ''),
  );

  check(
    '071.add-context.file-upload-menu-entrypoint-source',
    assistantWorkspaceText.includes('onAddFiles={onAddFiles}') &&
      assistantWorkspaceText.includes("aria-label={text.translate('workspace.projects.knowledge.fileInput', 'Project knowledge file')}") &&
      assistantWorkspaceText.includes('hidden') &&
      assistantWorkspaceText.includes('if (file) runAsyncAction(() => createFileKnowledge(file));'),
  );
  check(
    '071.project-detail.file-upload-side-panel-entrypoint-source',
    /<button[^>]+type="button"[^>]+aria-label={text\.workspace\.addFiles}[^>]+disabled={!canEditProjectKnowledge}[^>]+onClick={onChooseProjectFiles}[^>]*>/.test(
      assistantWorkspaceText,
    ) &&
      assistantWorkspaceText.includes('fileInputRef.current?.click();'),
  );
  check(
    '071.project-detail.file-knowledge-payload-source',
    assistantWorkspaceText.includes('await onProjectKnowledgeCreate(projectId, await projectKnowledgeInputFromFile(file));') &&
      assistantWorkspaceText.includes('export async function projectKnowledgeInputFromFile(file: File)') &&
      assistantWorkspaceText.includes('contentText: await file.text()') &&
      assistantWorkspaceText.includes('contentBase64: await readFileAsBase64(file)'),
  );
  check(
    '081.project-detail.text-file-upload-uses-official-docs-source',
    workspaceBackendText.includes("input.sourceType === 'text' && typeof input.contentText === 'string'") &&
      workspaceBackendText.includes('await this.createProjectDocument(projectId, {') &&
      workspaceBackendText.includes('file_name: input.title ||') &&
      workspaceBackendText.includes('projectKnowledgeFromOfficialDocument(document)') &&
      workspaceBackendText.includes('/docs'),
  );
  check(
    '071.project-detail.file-knowledge-delete-source',
    assistantWorkspaceText.includes('runAsyncAction(() => onProjectKnowledgeDelete(item.id))') &&
      assistantWorkspaceText.includes('aria-label={text.workspace.removeAttachment(item.title)}'),
  );
  check(
    '071.project-detail.file-knowledge-browser-smoke-covered',
    smokeProjectsText.includes('projectDetailFileKnowledge') &&
      smokeProjectsText.includes('new DataTransfer()') &&
      smokeProjectsText.includes('project-menu-upload-smoke.txt') &&
      smokeProjectsText.includes('project-side-upload-smoke.txt') &&
      smokeProjectsText.includes('/\\\\/projects\\\\/[^/]+\\\\/docs$/.test(event.path)') &&
      smokeProjectsText.includes("event.method === 'DELETE'") &&
      smokeProjectsText.includes('capture.postObserved < 2'),
  );
  check('081.project-detail.text-file-upload-docs-post-browser-smoke', textDocumentCreates.length >= 2, {
    actual: fileKnowledgeEvents,
  });
  check('081.project-detail.text-file-upload-no-retired-knowledge-post-browser-smoke', retiredTextKnowledgeCreates.length === 0, {
    actual: retiredTextKnowledgeCreates,
  });
  check(
    '081.project-detail.text-file-upload-browser-state',
    fileKnowledgeMetrics?.menuClosedAfterFileAction === true &&
      fileKnowledgeMetrics?.hiddenInputPresent === true &&
      fileKnowledgeMetrics?.menuUploadRemoved === true &&
      String(fileKnowledgeMetrics?.remainingSidePanelRowText).includes('project-side-upload-smoke.txt') &&
      fileKnowledgeMetrics?.docsCreateCount === 2,
    {
      actual: pick(fileKnowledgeMetrics, ['menuClosedAfterFileAction', 'hiddenInputPresent', 'menuUploadRemoved', 'remainingSidePanelRowText', 'docsCreateCount']),
    },
  );
  const expectedDocumentKeys = ['content', 'created_at', 'file_name', 'file_size', 'project_uuid', 'source_type', 'updated_at', 'uuid'];
  const createSummaries = [fileKnowledgeMetrics?.menuCreate, fileKnowledgeMetrics?.sidePanelCreate];
  check(
    '081.project-detail.text-file-upload-docs-create-official-request-keys',
    createSummaries.every(
      (entry) =>
        entry?.status === 201 &&
        sameArray(entry?.requestBodyKeys, [...officialProjectDocumentCreateKeys].sort()),
    ),
    { expected: [...officialProjectDocumentCreateKeys].sort(), actual: createSummaries },
  );
  check(
    '081.project-detail.text-file-upload-docs-create-response-keys',
    createSummaries.every(
      (entry) =>
        entry?.status === 201 &&
        sameArray(entry?.responseKeys, expectedDocumentKeys),
    ),
    { expected: expectedDocumentKeys, actual: createSummaries },
  );
  check(
    '081.project-detail.text-file-upload-docs-create-response-roundtrip',
    createSummaries.every(
      (entry) =>
        entry?.status === 201 &&
        entry?.responseFileName === entry?.requestFileName &&
        entry?.responseContent === entry?.requestContent &&
        entry?.responseProjectUuid === 'proj-evidence-review' &&
        entry?.responseSourceType === 'text' &&
        Number.isFinite(entry?.responseFileSize),
    ),
    { actual: createSummaries },
  );
  check(
    '081.project-detail.file-knowledge-delete-response',
    fileKnowledgeMetrics?.deleteObserved === true &&
      fileKnowledgeMetrics?.deleteStatus === 200 &&
      sameArray(fileKnowledgeMetrics?.deleteResponseKeys, ['ok']) &&
      fileKnowledgeMetrics?.deleteOk === true,
    {
      actual: pick(fileKnowledgeMetrics, ['deleteObserved', 'deleteStatus', 'deletePath', 'deleteResponseKeys', 'deleteOk']),
    },
  );
}

function checkProjectConversationListProtocol() {
  const conversationList = localProjectsBrowserSummary.interactions?.projectConversationList;
  const seeded = conversationList?.seededConversation;
  const expectedResponseKeys = ['data', 'pagination'];
  const expectedConversationKeys = [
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
  const conversationsEvent = findSummaryRequest(conversationList?.fetchEvents ?? [], {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/conversations_v2\?limit=30&offset=0$/,
    bodyPredicate: (body) => body?.data?.some((conversation) => conversation?.uuid === seeded?.conversationId),
  });
  const conversationsResponse = responseBody(conversationsEvent);
  const responseConversation = conversationsResponse?.data?.find((conversation) => conversation?.uuid === seeded?.conversationId);
  const chatDetailEvent = findSummaryRequest(conversationList?.fetchEvents ?? [], {
    method: 'GET',
    status: 200,
    pathRegex: /\/chat_conversations\/[^/?]+\?tree=True&rendering_mode=messages&render_all_tools=true&consistency=eventual$/,
    bodyPredicate: (body) => body?.uuid === seeded?.conversationId,
  });
  const chatDetailResponse = responseBody(chatDetailEvent);
  const [humanMessage, assistantMessage] = Array.isArray(chatDetailResponse?.chat_messages) ? chatDetailResponse.chat_messages : [];
  const assistantContentTypes = Array.isArray(assistantMessage?.content) ? assistantMessage.content.map((block) => block?.type) : [];
  const expectedChatDetailKeys = [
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
  const expectedMessageKeys = [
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
  const expectedHumanMessageKeys = [...expectedMessageKeys.slice(0, 10), 'privacy', ...expectedMessageKeys.slice(10)];

  check(
    '079.project-conversations-v2-browser-smoke-covered',
    smokeProjectsText.includes('captureProjectConversationList') &&
      smokeProjectsText.includes('/conversations_v2?limit=30&offset=0') &&
      smokeProjectsText.includes('conversationsResponseShape') &&
      smokeProjectsText.includes('event.responseBody?.data?.some') &&
      smokeProjectsText.includes('pagination?.has_more') &&
      smokeProjectsText.includes('conversationRow'),
  );
  check(
    '079.project-conversations-v2-request-response-shape',
    conversationList?.conversationsStatus === 200 &&
      /\/projects\/[^/]+\/conversations_v2\?limit=30&offset=0$/.test(conversationList?.conversationsPath ?? '') &&
      sameArray(conversationList?.conversationsResponseKeys, expectedResponseKeys) &&
      conversationList?.conversationsResponseShape?.type === 'object' &&
      sameArray(conversationList?.conversationsResponseShape?.keys, expectedResponseKeys) &&
      conversationList?.conversationsPagination?.limit === 30 &&
      conversationList?.conversationsPagination?.offset === 0 &&
      Number.isInteger(conversationList?.conversationsPagination?.total) &&
      typeof conversationList?.conversationsPagination?.hasMore === 'boolean',
    {
      actual: pick(conversationList, [
        'conversationsStatus',
        'conversationsPath',
        'conversationsResponseKeys',
        'conversationsResponseShape',
        'conversationsPagination',
      ]),
    },
  );
  check(
    '079.project-conversations-v2-response-roundtrip',
    sameArray(keysOf(conversationsResponse), expectedResponseKeys) &&
      Array.isArray(conversationsResponse?.data) &&
      conversationsResponse?.data.length === conversationsResponse?.pagination?.total &&
      conversationsResponse?.pagination?.limit === 30 &&
      conversationsResponse?.pagination?.offset === 0 &&
      conversationsResponse?.pagination?.has_more === false &&
      sameArray(keysOf(responseConversation), expectedConversationKeys) &&
      responseConversation?.uuid === seeded?.conversationId &&
      responseConversation?.project_uuid === seeded?.projectId &&
      responseConversation?.name === seeded?.title &&
      responseConversation?.is_temporary === false &&
      responseConversation?.is_starred === false &&
      typeof responseConversation?.current_leaf_message_uuid === 'string',
    {
      actual: {
        keys: keysOf(conversationsResponse),
        pagination: conversationsResponse?.pagination,
        conversation: responseConversation,
      },
    },
  );
  check(
    '079.project-conversations-v2-row-project-binding',
    sameArray(conversationList?.conversationRow?.keys, expectedConversationKeys) &&
      conversationList?.conversationRow?.id === seeded?.conversationId &&
      conversationList?.conversationRow?.projectId === seeded?.projectId &&
      conversationList?.conversationRow?.title === seeded?.title &&
      typeof conversationList?.conversationRow?.preview === 'string' &&
      typeof conversationList?.conversationRow?.model === 'string' &&
      conversationList?.conversationRow?.isTemporary === false &&
      typeof conversationList?.conversationRow?.starred === 'boolean' &&
      typeof conversationList?.conversationRow?.currentLeafMessageUuid === 'string' &&
      typeof conversationList?.conversationRow?.updatedAt === 'string',
    {
      actual: {
        seeded,
        conversationRow: conversationList?.conversationRow,
      },
    },
  );
  check(
    '079.project-conversations-v2-ui-click-binding',
    conversationList?.rowCount >= 1 &&
      conversationList?.emptyStatePresent === false &&
      String(conversationList?.panelText).includes(seeded?.title ?? 'missing-seeded-title') &&
      conversationList?.routedToSeededConversation === true &&
      conversationList?.locationAfterClick === `/chat/${seeded?.conversationId}`,
    {
      actual: pick(conversationList, ['panelText', 'emptyStatePresent', 'rowCount', 'row', 'routedToSeededConversation', 'locationAfterClick']),
    },
  );
  check(
    '079.project-conversations-v2-chat-detail-readback',
    sameArray(keysOf(chatDetailResponse), expectedChatDetailKeys) &&
      chatDetailResponse?.uuid === seeded?.conversationId &&
      chatDetailResponse?.project_uuid === seeded?.projectId &&
      chatDetailResponse?.name === seeded?.title &&
      chatDetailResponse?.platform === 'claude_web' &&
      chatDetailResponse?.is_temporary === false &&
      sameArray(keysOf(humanMessage), expectedHumanMessageKeys) &&
      sameArray(keysOf(assistantMessage), expectedMessageKeys) &&
      humanMessage?.sender === 'human' &&
      humanMessage?.privacy?.dataTrainingEnabled === false &&
      typeof humanMessage?.privacy?.retentionDays === 'number' &&
      assistantMessage?.sender === 'assistant' &&
      assistantMessage?.message_limit?.type === 'within_limit' &&
      typeof assistantMessage?.message_limit?.representativeClaim === 'string' &&
      assistantMessage?.message_limit?.resolved?.status === 'ok' &&
      assistantMessage?.stop_reason === 'end_turn' &&
      sameArray(assistantContentTypes, ['text', 'message_delta', 'message_limit']),
    {
      actual: {
        keys: keysOf(chatDetailResponse),
        projectUuid: chatDetailResponse?.project_uuid,
        humanKeys: keysOf(humanMessage),
        assistantKeys: keysOf(assistantMessage),
        assistantContentTypes,
      },
    },
  );
}

function checkProjectComposerSendProtocol() {
  const projectComposer = localProjectsBrowserSummary.interactions?.projectComposerSend;
  const officialCompletion = official079.network[0];
  const officialCompletionBody = requestBody(officialCompletion);
  const expectedTopKeys = keysOf(officialCompletionBody);
  const expectedConversationKeys = keysOf(officialCompletionBody.create_conversation_params);
  const expectedToolNames = officialCompletionBody.tools.map((tool) => tool.name ?? tool.type).filter(Boolean);
  const expectedToolTypes = officialCompletionBody.tools.map((tool) => tool.type ?? null);
  const completion = findSummaryRequest(projectComposer?.fetchEvents ?? [], {
    method: 'POST',
    status: 200,
    pathRegex: /\/chat_conversations\/[^/?]+\/completion$/,
    requestPredicate: (body) => body?.create_conversation_params?.project_uuid === projectComposer?.projectId,
  });
  const title = findSummaryRequest(projectComposer?.fetchEvents ?? [], {
    method: 'POST',
    status: 200,
    pathRegex: /\/chat_conversations\/[^/?]+\/title$/,
  });
  const eventualDetail = findSummaryRequest(projectComposer?.fetchEvents ?? [], {
    method: 'GET',
    status: 200,
    pathIncludes: [`/chat_conversations/${projectComposer?.conversationId}?`, 'consistency=eventual'],
    bodyPredicate: (body) => body?.uuid === projectComposer?.conversationId && body?.project_uuid === projectComposer?.projectId,
  });
  const strongDetail = findSummaryRequest(projectComposer?.fetchEvents ?? [], {
    method: 'GET',
    status: 200,
    pathIncludes: [`/chat_conversations/${projectComposer?.conversationId}?`, 'consistency=strong'],
    bodyPredicate: (body) => body?.uuid === projectComposer?.conversationId && body?.project_uuid === projectComposer?.projectId,
  });
  const completionRequest = requestBody(completion);
  const completionParams = completionRequest?.create_conversation_params;
  const localToolNames = (completionRequest?.tools ?? []).map((tool) => tool.name ?? tool.type).filter(Boolean);
  const localToolTypes = (completionRequest?.tools ?? []).map((tool) => tool.type ?? null);
  const expectedTitle = String(projectComposer?.prompt ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);

  check(
    '079.project-composer-send.browser-smoke-covered',
    smokeProjectsText.includes('captureProjectComposerSend') &&
      smokeProjectsText.includes('.aui-project-composer-card textarea[aria-label="Write your prompt to Claude"][data-aui-shortcut="composer"]') &&
      smokeProjectsText.includes('.aui-project-composer-card button.aui-send-button[aria-label="Send"]') &&
      smokeProjectsText.includes('eventStreamSummary') &&
      smokeProjectsText.includes('postCompletionFanout'),
  );
  check(
    '079.project-composer-send-route-and-dom-lifecycle',
    Boolean(projectComposer) &&
      projectComposer.routeBefore === `/project/${projectComposer.projectId}` &&
      projectComposer.routeAfter === `/chat/${projectComposer.conversationId}` &&
      projectComposer.routedToChat === true &&
      projectComposer.composer?.before?.ariaLabel === 'Write your prompt to Claude' &&
      projectComposer.composer?.before?.dataShortcut === 'composer' &&
      projectComposer.sendButton?.beforeDisabled === true &&
      projectComposer.sendButton?.enabledAfterTyping === true &&
      projectComposer.transcriptIncludesPrompt === true &&
      projectComposer.transcriptAssistantComplete === true,
    {
      actual: pick(projectComposer, [
        'routeBefore',
        'routeAfter',
        'routedToChat',
        'composer',
        'sendButton',
        'transcriptIncludesPrompt',
        'transcriptAssistantComplete',
      ]),
    },
  );
  check('079.project-composer-send-completion-top-level-keys', sameKeys(completionRequest, expectedTopKeys), {
    expected: expectedTopKeys,
    actual: keysOf(completionRequest),
  });
  check(
    '079.project-composer-send-completion-response-event-stream',
    String(completion?.contentType ?? '').startsWith('text/event-stream') &&
      completion?.responseBodyShape?.type === 'event-stream' &&
      completion.responseBodyShape.bodyBytesObservedInMemoryOnly > 0,
    { actual: pick(completion, ['contentType', 'responseBodyShape', 'eventNames']) },
  );
  check('079.project-composer-send-create-conversation-keys', sameKeys(completionParams, expectedConversationKeys), {
    expected: expectedConversationKeys,
    actual: keysOf(completionParams),
  });
  check(
    '079.project-composer-send-completion-request-core-fields',
    completionRequest?.timezone === officialCompletionBody.timezone &&
      completionRequest?.locale === officialCompletionBody.locale &&
      completionRequest?.model === officialCompletionBody.model &&
      completionRequest?.effort === officialCompletionBody.effort &&
      completionRequest?.thinking_mode === officialCompletionBody.thinking_mode &&
      completionRequest?.rendering_mode === officialCompletionBody.rendering_mode,
    {
      expected: {
        timezone: officialCompletionBody.timezone,
        locale: officialCompletionBody.locale,
        model: officialCompletionBody.model,
        effort: officialCompletionBody.effort,
        thinking_mode: officialCompletionBody.thinking_mode,
        rendering_mode: officialCompletionBody.rendering_mode,
      },
      actual: pick(completionRequest, ['timezone', 'locale', 'model', 'effort', 'thinking_mode', 'rendering_mode']),
    },
  );
  check(
    '079.project-composer-send-empty-context-arrays',
    sameArray(completionRequest?.attachments, officialCompletionBody.attachments) &&
      sameArray(completionRequest?.files, officialCompletionBody.files) &&
      sameArray(completionRequest?.sync_sources, officialCompletionBody.sync_sources),
    {
      expected: {
        attachments: officialCompletionBody.attachments,
        files: officialCompletionBody.files,
        sync_sources: officialCompletionBody.sync_sources,
      },
      actual: pick(completionRequest, ['attachments', 'files', 'sync_sources']),
    },
  );
  check(
    '079.project-composer-send-turn-message-uuids',
    isUuidLike(completionRequest?.turn_message_uuids?.human_message_uuid) &&
      isUuidLike(completionRequest?.turn_message_uuids?.assistant_message_uuid) &&
      completionRequest?.turn_message_uuids?.human_message_uuid !== completionRequest?.turn_message_uuids?.assistant_message_uuid,
    { actual: completionRequest?.turn_message_uuids },
  );
  check(
    '079.project-composer-send-project-binding',
    isUuidLike(projectComposer?.conversationId) &&
      completion?.path === `/api/organizations/00000000-0000-4000-8000-000000000000/chat_conversations/${projectComposer.conversationId}/completion` &&
      completionParams?.project_uuid === projectComposer.projectId &&
      completionParams.name === '' &&
      completionParams.model === completionRequest?.model &&
      completionParams.include_conversation_preferences === true &&
      completionParams.paprika_mode === null &&
      completionParams.compass_mode === null &&
      completionParams.tool_search_mode === 'auto' &&
      completionParams.is_temporary === false &&
      completionParams.enabled_imagine === true,
    { actual: { path: completion?.path, params: conversationParamSummary(completionParams) } },
  );
  check('079.project-composer-send-tool-manifest-names', sameStringSet(localToolNames, expectedToolNames), {
    expected: expectedToolNames,
    actual: localToolNames,
  });
  check('079.project-composer-send-tool-manifest-types', sameArray(localToolTypes, expectedToolTypes), {
    expected: expectedToolTypes,
    actual: localToolTypes,
  });
  check('079.project-composer-send-sse-lifecycle-order', containsSubsequence(projectComposer?.sseEventNames ?? [], [
    'conversation_ready',
    'message_start',
    'content_block_start',
    'content_block_delta',
    'content_block_stop',
    'message_delta',
    'message_limit',
    'message_stop',
  ]), { actual: projectComposer?.sseEventNames });
  check(
    '079.project-composer-send-post-completion-fanout',
    allBooleansTrue(projectComposer?.postCompletionFanout) && Boolean(title) && Boolean(eventualDetail) && Boolean(strongDetail),
    {
      actual: {
        postCompletionFanout: projectComposer?.postCompletionFanout,
        title: compactEntry(title),
        eventualDetail: compactEntry(eventualDetail),
        strongDetail: compactEntry(strongDetail),
      },
    },
  );
  check(
    '079.project-composer-send-title-and-detail-readback',
    projectComposer?.titleStatus === 200 &&
      sameArray(projectComposer?.titleRequestKeys, ['message_content', 'recent_titles']) &&
      projectComposer?.detailStatus === 200 &&
      projectComposer?.detailProjectUuid === projectComposer?.projectId &&
      projectComposer?.detailTitle === expectedTitle &&
      projectComposer?.messageCount === 2 &&
      projectComposer?.humanMessageSender === 'human' &&
      projectComposer?.assistantMessageSender === 'assistant' &&
      projectComposer?.seededConversation?.conversationId === projectComposer?.conversationId &&
      projectComposer?.seededConversation?.projectId === projectComposer?.projectId &&
      projectComposer?.seededConversation?.title === expectedTitle,
    { actual: pick(projectComposer, ['titleStatus', 'titleRequestKeys', 'detailStatus', 'detailProjectUuid', 'detailTitle', 'messageCount', 'seededConversation']) },
  );
}

function checkProjectAddContextInteractiveControls() {
  const githubMetrics = localProjectsBrowserSummary.interactions?.projectDetailAddContext?.github;
  const githubFetchEvents = Array.isArray(githubMetrics?.fetchEvents) ? githubMetrics.fetchEvents : [];
  const githubAuth = findSummaryRequest(githubFetchEvents, { method: 'GET', status: 200, pathIncludes: ['/sync/github/auth'] });
  const githubRepos = findSummaryRequest(githubFetchEvents, { method: 'GET', status: 200, pathIncludes: ['/sync/github/repos'] });
  const githubProjectRefresh = findSummaryRequest(githubFetchEvents, { method: 'GET', status: 200, pathRegex: /\/projects\/[^/?]+$/ });
  const githubSyncCreate = findSummaryRequest(githubFetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/?]+\/syncs$/,
    requestPredicate: (body) => body?.sync_source_type === 'github' && body?.sync_source_config?.repo === 'anthropics/claude-code',
  });
  const githubSyncList = findSummaryRequest(githubFetchEvents, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/?]+\/syncs\?calculate_size=false$/,
    bodyPredicate: (body) => Array.isArray(body) && body.some((item) => item?.uuid === responseBody(githubSyncCreate)?.uuid && item?.type === 'github'),
  });
  const githubSyncCreateRequest = requestBody(githubSyncCreate);
  const githubSyncCreateResponse = responseBody(githubSyncCreate);
  const addPluginsDirectMetrics = localProjectsBrowserSummary.interactions?.projectDetailAddContext?.addPluginsDirect;
  const directoryMetrics = localProjectsBrowserSummary.interactions?.projectDetailAddContext?.directory;
  const githubDialogSource = sourceSliceBetween(
    assistantWorkspaceText,
    'function ProjectGitHubDialog',
    'function ProjectDirectoryDialog',
  );
  const projectDirectorySource = sourceSliceBetween(
    assistantWorkspaceText,
    'function ProjectDirectoryDialog',
    'function ProjectCustomConnectorDialog',
  );
  const projectCustomConnectorSource = sourceSliceBetween(
    assistantWorkspaceText,
    'function ProjectCustomConnectorDialog',
    'function ProjectVoiceSettingsMenu',
  );
  const protocolDirectoryCards = Object.values(officialProjectDirectoryCardsBySection).flat();
  const protocolDirectoryPluginTitles = officialDirectoryServers().map((server) => server.server_label || server.display_name);
  const slackDirectoryCard = officialProjectDirectoryCardsBySection.Connectors.find((card) => card.title === 'Slack');
  const skillsNavigation = localProjectsBrowserSummary.interactions?.projectDetailAddSkillsNavigation;
  const skillNavigationItems = Array.isArray(skillsNavigation?.beforeClick?.items)
    ? skillsNavigation.beforeClick.items.map((item) => item?.text)
    : [];
  const skillInstall = directoryMetrics?.skillInstall;
  const skillInstallFetchEvents = Array.isArray(skillInstall?.fetchEvents) ? skillInstall.fetchEvents : [];
  const skillCreate = findSummaryRequest(skillInstallFetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/skills$/,
    requestPredicate: (body) => body?.name === skillInstall?.cardTitle,
  });
  const skillDisable = findSummaryRequest(skillInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled',
  });
  const skillEnable = findSummaryRequest(skillInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled',
  });
  const pluginInstall = directoryMetrics?.pluginInstall;
  const pluginInstallFetchEvents = Array.isArray(pluginInstall?.fetchEvents) ? pluginInstall.fetchEvents : [];
  const pluginCreate = findSummaryRequest(pluginInstallFetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/plugins$/,
    requestPredicate: (body) => body?.name === pluginInstall?.cardTitle,
  });
  const pluginDisable = findSummaryRequest(pluginInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/plugins\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled',
  });
  const pluginEnable = findSummaryRequest(pluginInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/plugins\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled',
  });
  const installedFilter = directoryMetrics?.installedFilter;
  const connectorInstall = directoryMetrics?.connectorInstall ?? directoryMetrics?.installState;
  const connectorInstallFetchEvents = Array.isArray(connectorInstall?.fetchEvents) ? connectorInstall.fetchEvents : [];
  const connectorCreate = findSummaryRequest(connectorInstallFetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/v2\/connectors$/,
    requestPredicate: (body) => body?.name === connectorInstall?.cardTitle && body?.provider === connectorInstall?.provider,
  });
  const connectorConnect = findSummaryRequest(connectorInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'connected',
  });
  const connectorRemove = findSummaryRequest(connectorInstallFetchEvents, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'available',
  });
  const connectorSyncCreate = findSummaryRequest(connectorInstallFetchEvents, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/?]+\/syncs$/,
    requestPredicate: (body) =>
      body?.sync_source_type === 'gdrive' &&
      body?.sync_source_config?.uri === 'gdrive://google-drive' &&
      body?.sync_source_config?.title === 'Google Drive',
  });
  const connectorSyncList = findSummaryRequest(connectorInstallFetchEvents, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/?]+\/syncs\?calculate_size=false$/,
    bodyPredicate: (body) =>
      Array.isArray(body) &&
      body.some((item) => item?.uuid === responseBody(connectorSyncCreate)?.uuid && item?.type === 'gdrive' && item?.config?.title === 'Google Drive'),
  });
  const modelAndVoice = localProjectsBrowserSummary.interactions?.projectDetailVisualMetrics?.modelAndVoice;

  check(
    '071.add-context.github-picker-mutually-exclusive',
    assistantWorkspaceText.includes('setUrlInputOpen(false);') && assistantWorkspaceText.includes('setRepositoryOpen(false);'),
  );
  check(
    '071.add-context.github-repository-menu-source',
    assistantWorkspaceText.includes("className=\"aui-project-github-repo-menu\"") &&
      assistantWorkspaceText.includes('role="menuitem"') &&
      assistantWorkspaceText.includes('itemSelector="[role=\'menuitem\']:not([disabled])"') &&
      assistantWorkspaceText.includes('Paste repository URL instead'),
  );
  check(
    '071.add-context.github-url-input-source',
    assistantWorkspaceText.includes("className=\"aui-project-github-url-input\"") &&
      assistantWorkspaceText.includes("aria-label={t('urlLabel', 'GitHub URL')}") &&
      assistantWorkspaceText.includes('setGithubUrl(event.target.value)'),
  );
  check(
    '071.add-context.github-browser-smoke-covered',
      smokeProjectsText.includes('githubRepoMenuItems') &&
    smokeProjectsText.includes('repoMenuClosedByPaste') &&
      smokeProjectsText.includes('input[aria-label="GitHub URL"]') &&
      smokeProjectsText.includes('emptyAfterUrl') &&
      smokeProjectsText.includes('syncCreateObserved') &&
      smokeProjectsText.includes('sourceListVisible'),
  );
  check(
    '071.add-context.github-dialog-escape-source',
    hasModalDialogSource(githubDialogSource, { initialFocusRef: 'repositoryButtonRef' }) &&
      githubDialogSource.includes('onEscape: repositoryOpen ? closeRepositoryMenu : onClose') &&
      githubDialogSource.includes('onEscape={closeRepositoryMenu}') &&
      githubDialogSource.includes("aria-label={t('title', 'Add content from GitHub')}") &&
      smokeProjectsText.includes('githubPreEscapeSyncMutationCount') &&
      smokeProjectsText.includes('githubAfterEscapeSyncMutationCount') &&
      smokeProjectsText.includes('githubEscapeClosed'),
  );
  check(
    '071.add-context.github-picker-browser-fanout-smoke-source',
    smokeProjectsText.includes('githubFetchEvents') &&
      smokeProjectsText.includes("path.includes('/sync/github/auth')") &&
      smokeProjectsText.includes("path.includes('/sync/github/repos')") &&
      smokeProjectsText.includes('isProjectSyncsPath') &&
      smokeProjectsText.includes('authRequestObserved') &&
      smokeProjectsText.includes('reposRequestObserved') &&
      smokeProjectsText.includes('projectRefreshObserved') &&
      smokeProjectsText.includes('syncListRefreshObserved'),
  );
  check(
    '071.add-context.github-sync-import-source',
    assistantProtocolText.includes('export interface OfficialProjectGitHubSyncConfig') &&
      workspaceBackendText.includes('createProjectSyncSource(projectId') &&
      workspaceBackendText.includes('officialProjectSyncCreateRequestBody(body)') &&
      workspaceBackendText.includes('Promise<OfficialProjectSyncSourcePayload>') &&
      workspacePageText.includes('githubSyncCreateRequestFromUrl(url)') &&
      workspaceUiMapperText.includes('officialProjectGitHubSyncCreateRequestBody(githubSyncConfigFromUrl(rawUrl))') &&
      workspaceUiMapperText.includes('function githubSyncConfigFromUrl(rawUrl: string): OfficialProjectGitHubSyncConfig') &&
      !workspacePageText.includes('sync_source_type: \'github\'') &&
      assistantWorkspaceText.includes('onProjectGitHubImport') &&
      assistantWorkspaceText.includes("aria-label={t('addSource', 'Add GitHub source')}"),
  );
  check('071.add-context.github-picker-auth-shape', shapeHasObjectKeys(githubAuth?.responseBodyShape, ['connected', 'provider', 'scopes']), {
    actual: githubAuth?.responseBodyShape,
  });
  check('071.add-context.github-picker-repos-shape', shapeHasObjectKeys(githubRepos?.responseBodyShape, ['repositories', 'repos', 'has_more', 'next_page']), {
    actual: githubRepos?.responseBodyShape,
  });
  check('071.add-context.github-picker-project-refresh-shape', shapeHasObjectKeys(githubProjectRefresh?.responseBodyShape, ['uuid', 'name', 'is_private', 'creator']), {
    actual: githubProjectRefresh?.responseBodyShape,
  });
  check('071.add-context.github-sync-create-shape', shapeHasObjectKeys(githubSyncCreate?.responseBodyShape, ['uuid', 'type', 'config', 'status', 'created_at', 'updated_at']), {
    actual: githubSyncCreate?.responseBodyShape,
  });
  check(
    '071.add-context.github-sync-create-request-shape',
    sameKeys(githubSyncCreateRequest, officialProjectSyncCreateKeys) &&
      sameKeys(githubSyncCreateRequest?.sync_source_config, officialProjectGitHubSyncConfigKeys) &&
      githubSyncCreateRequest?.sync_source_type === 'github' &&
      githubSyncCreateRequest?.sync_source_config?.uri === 'https://github.com/anthropics/claude-code' &&
      githubSyncCreateRequest?.sync_source_config?.repo === 'anthropics/claude-code' &&
      githubSyncCreateRequest?.sync_source_config?.branch === 'main' &&
      githubSyncCreateRequest?.sync_source_config?.path === '',
    { actual: githubSyncCreateRequest },
  );
  check(
    '071.add-context.github-sync-create-config-official-keys',
    sameKeys(githubSyncCreateRequest?.sync_source_config, officialProjectGitHubSyncConfigKeys) &&
      sameKeys(githubSyncCreateResponse?.config, officialProjectGitHubSyncConfigKeys),
    { expected: [...officialProjectGitHubSyncConfigKeys].sort(), request: githubSyncCreateRequest?.sync_source_config, response: githubSyncCreateResponse?.config },
  );
  check(
    '071.add-context.github-sync-create-response-no-wire-field-leaks',
    sameKeys(githubSyncCreateResponse, ['created_at', 'config', 'status', 'type', 'updated_at', 'uuid']) &&
      githubSyncCreateResponse?.config?.uri === githubSyncCreateRequest?.sync_source_config?.uri &&
      githubSyncCreateResponse?.config?.repo === githubSyncCreateRequest?.sync_source_config?.repo &&
      !Object.prototype.hasOwnProperty.call(githubSyncCreateResponse ?? {}, 'sync_source_type') &&
      !Object.prototype.hasOwnProperty.call(githubSyncCreateResponse ?? {}, 'sync_source_config') &&
      !Object.prototype.hasOwnProperty.call(githubSyncCreateResponse ?? {}, 'projectId'),
    { actual: responseBody(githubSyncCreate) },
  );
  check('071.add-context.github-sync-list-readback', Boolean(githubSyncList), {
    actual: responseBody(githubSyncList),
  });
  check(
    '071.add-context.github-escape-no-sync-mutation',
    githubMetrics?.escapeClosed === true &&
      githubMetrics?.preEscapeSyncMutationCount === 0 &&
      githubMetrics?.afterEscapeSyncMutationCount === 0,
    {
      actual: {
        escapeClosed: githubMetrics?.escapeClosed,
        preEscapeSyncMutationCount: githubMetrics?.preEscapeSyncMutationCount,
        afterEscapeSyncMutationCount: githubMetrics?.afterEscapeSyncMutationCount,
      },
    },
  );
  check('071.add-context.github-sync-source-visible', Boolean(githubMetrics?.sourceItems?.some((item) => item?.title === 'https://github.com/anthropics/claude-code' || item?.title === 'anthropics/claude-code')), {
    actual: githubMetrics?.sourceItems,
  });
  check(
    '071.add-context.directory-section-search-state',
    assistantWorkspaceText.includes('type ProjectDirectorySection = WorkspaceProjectDirectorySection;') &&
      assistantWorkspaceText.includes('type ProjectDirectoryCard = WorkspaceProjectDirectoryCard;') &&
      assistantWorkspaceText.includes("useState<ProjectDirectorySection>('Plugins')") &&
      assistantWorkspaceText.includes('setActiveSection(section)') &&
      assistantWorkspaceText.includes('matchesTextQuery(query, card.title, card.provider, card.detail)'),
  );
  check(
    '071.add-context.directory-card-source-section-count',
    Object.keys(officialProjectDirectoryCardsBySection).length === 3 &&
      Array.isArray(officialProjectDirectoryCardsBySection.Skills) &&
      Array.isArray(officialProjectDirectoryCardsBySection.Connectors) &&
      Array.isArray(officialProjectDirectoryCardsBySection.Plugins),
    {
      actual: {
        sections: Object.keys(officialProjectDirectoryCardsBySection),
      },
    },
  );
  check('071.add-context.directory-card-source-card-count', protocolDirectoryCards.length === 12, {
    actual: protocolDirectoryCards.map((card) => card.title),
  });
  check(
    '071.add-context.directory-card-source-skills-inventory',
    officialProjectDirectoryCardsBySection.Skills.some((card) => card.title === 'skill-creator') &&
      officialProjectDirectoryCardsBySection.Skills.some((card) => card.title === 'Engineering') &&
      officialProjectDirectoryCardsBySection.Skills.some((card) => card.title === 'Data'),
  );
  check(
    '071.add-context.directory-card-source-connectors-inventory',
    officialProjectDirectoryCardsBySection.Connectors.some((card) => card.title === 'Google Drive' && card.provider === 'Google') &&
      slackDirectoryCard?.provider === 'Slack' &&
      officialProjectDirectoryCardsBySection.Connectors.some((card) => card.title === 'GitHub'),
  );
  check(
    '071.add-context.directory-card-source-plugins-inventory',
    protocolDirectoryPluginTitles.includes('Datadog') &&
      protocolDirectoryPluginTitles.includes('Base44') &&
      protocolDirectoryPluginTitles.includes('monday CRM') &&
      officialProjectDirectoryCardsBySection.Plugins.filter((card) => card.category === 'Development').length >= 2,
  );
  check(
    '071.add-context.directory-card-source-single-protocol-catalog',
    assistantProtocolText.includes('export const officialDirectoryServerCatalog') &&
      assistantProtocolText.includes('export const officialProjectDirectoryCardsBySection') &&
      workspaceUiMapperText.includes('officialProjectDirectoryCardsBySection') &&
      workspaceUiMapperText.includes('workspaceProjectDirectoryCardsBySection = toWorkspaceProjectDirectoryCardsBySection(officialProjectDirectoryCardsBySection)') &&
      (workspacePageText.includes('projectDirectoryCardsBySection: workspaceProjectDirectoryCardsBySection') ||
        workspacePageText.includes('projectDirectoryCardsBySection: workspaceUi.workspaceProjectDirectoryCardsBySection')) &&
      projectDirectorySource.includes('cardsBySection: WorkspaceProjectDirectoryCardsBySection;') &&
      !projectDirectorySource.includes("title: 'Google Drive'") &&
      !viewMetadataText.includes("title: 'Google Drive'") &&
      backendServerText.includes('officialDirectoryServers,') &&
      !backendServerText.includes('function officialDirectoryServers()'),
  );
  check(
    '071.add-context.directory-card-source-accessible-actions',
    projectDirectorySource.includes("aria-label={installed ? t('removeCard', `Remove ${card.title}`, { title: card.title }) : t('installCard', `Install ${card.title}`, { title: card.title })}") &&
      projectDirectorySource.includes('aria-pressed={installed}') &&
      projectDirectorySource.includes('disabled={pending}') &&
      projectDirectorySource.includes('aria-busy={pending || undefined}') &&
      projectDirectorySource.includes('onClick={() => toggleDirectoryCard(card)}'),
  );
  check(
    '071.add-context.directory-card-source-empty-state',
    projectDirectorySource.includes('matchesTextQuery(query, card.title, card.provider, card.detail)') &&
      projectDirectorySource.includes("<p className=\"aui-project-directory-empty\">{t('noResults', 'No results')}</p>"),
  );
  check(
    '071.add-context.add-plugins-entrypoint-source',
    assistantWorkspaceText.includes("{ id: 'plugins', label: text.workspace.addPlugins, icon: Sparkles, role: 'menuitem', onClick: onAddPlugins, submenu: null }") &&
      assistantWorkspaceText.includes('onAddPlugins={() => {') &&
      assistantWorkspaceText.includes("onDirectoryDialogOpen('Plugins');") &&
      assistantWorkspaceText.includes('onProjectDirectoryBrowse(project.id);'),
  );
  check(
    '071.add-context.add-plugins-browser-smoke-covered',
    smokeProjectsText.includes('addPluginsDirect') &&
      smokeProjectsText.includes('Add plugins Directory dialog') &&
      smokeProjectsText.includes('Add plugins Directory Plugins grid') &&
      smokeProjectsText.includes("gridLabel: pluginsDialog.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label')"),
  );
  check(
    '071.add-context.directory-dialog-escape-source',
    hasModalDialogSource(projectDirectorySource, { initialFocusRef: 'closeButtonRef', onEscape: 'onClose' }) &&
      projectDirectorySource.includes("aria-label={t('title', 'Directory')}") &&
      smokeProjectsText.includes('addPluginsPreEscapeMutationCount') &&
      smokeProjectsText.includes('addPluginsDirect.afterEscapeMutationCount') &&
      smokeProjectsText.includes('addPluginsDirect.escapeClosed'),
  );
  check(
    '071.add-context.directory-dialog-escape-no-mutation',
    addPluginsDirectMetrics?.escapeClosed === true &&
      Number.isInteger(addPluginsDirectMetrics?.preEscapeMutationCount) &&
      addPluginsDirectMetrics?.afterEscapeMutationCount === addPluginsDirectMetrics?.preEscapeMutationCount,
    {
      actual: addPluginsDirectMetrics,
    },
  );
  const customConnectorMetrics = localProjectsBrowserSummary.interactions?.projectDetailAddContext?.customConnector;
  const customConnectorSubmitState = customConnectorMetrics?.submitState;
  const expectedCustomConnectorRequestKeys = keysOf(official076.behavior.submitBody);
  const expectedCustomConnectorResponseKeys = keysOf(responseBody(official076.network[0]));
  check(
    '071.add-context.custom-connector-dialog-escape-source',
    hasModalDialogSource(projectCustomConnectorSource, { initialFocusRef: 'nameInputRef', onEscape: 'onClose' }) &&
      projectCustomConnectorSource.includes("aria-label={t('title', 'Add custom connector')}") &&
      smokeProjectsText.includes('customConnectorPreCancelMutationCount') &&
      smokeProjectsText.includes('customConnectorAfterCancelMutationCount') &&
      smokeProjectsText.includes('customConnectorPreEscapeMutationCount') &&
      smokeProjectsText.includes('customConnectorAfterEscapeMutationCount'),
  );
  check(
    '071.add-context.custom-connector-dialog-cancel-no-remote-server-mutation',
    customConnectorMetrics?.cancelClosed === true &&
      customConnectorMetrics?.preCancelMutationCount === 0 &&
      customConnectorMetrics?.afterCancelMutationCount === 0,
    {
      actual: {
        cancelClosed: customConnectorMetrics?.cancelClosed,
        preCancelMutationCount: customConnectorMetrics?.preCancelMutationCount,
        afterCancelMutationCount: customConnectorMetrics?.afterCancelMutationCount,
      },
    },
  );
  check(
    '071.add-context.custom-connector-dialog-escape-no-remote-server-mutation',
    customConnectorMetrics?.escapeClosed === true &&
      customConnectorMetrics?.preEscapeMutationCount === 0 &&
      customConnectorMetrics?.afterEscapeMutationCount === 0,
    {
      actual: {
        escapeClosed: customConnectorMetrics?.escapeClosed,
        preEscapeMutationCount: customConnectorMetrics?.preEscapeMutationCount,
        afterEscapeMutationCount: customConnectorMetrics?.afterEscapeMutationCount,
      },
    },
  );
  check(
    '071.add-context.custom-connector-submit-source',
    workspacePageText.includes('onProjectCustomConnectorSubmit: createProjectCustomConnector') &&
      workspacePageText.includes('await workspaceAdapter.createProjectCustomConnector(input);') &&
      workspaceBackendText.includes("this.request<OfficialRemoteServerResponsePayload>('/api/organizations/:organizationId/mcp/remote_servers'") &&
      workspaceBackendText.includes("this.request<OfficialRemoteServerListPayload>('/api/organizations/:organizationId/mcp/remote_servers')") &&
      workspaceBackendText.includes("this.requestEventStream<OfficialMcpBootstrapStreamEvent>('/api/organizations/:organizationId/mcp/v2/bootstrap')") &&
      workspaceBackendText.includes("headers: officialClientHeaders({ accept: 'text/event-stream' })") &&
      smokeProjectsText.includes('custom connector project-detail submit protocol') &&
      smokeProjectsText.includes('customConnectorSubmitStartIndex') &&
      smokeProjectsText.includes('customConnectorSubmitState') &&
      smokeProjectsText.includes('customConnectorSubmitCleanupStatus'),
  );
  check(
    '071.add-context.custom-connector-submit-browser-state',
    customConnectorSubmitState?.dialogClosed === true &&
      customConnectorSubmitState?.postObserved === true &&
      customConnectorSubmitState?.listObserved === true &&
      customConnectorSubmitState?.bootstrapObserved === true &&
      customConnectorSubmitState?.postStatus === 201 &&
      customConnectorSubmitState?.listStatus === 200 &&
      customConnectorSubmitState?.bootstrapStatus === 200 &&
      customConnectorSubmitState?.listContainsCreatedConnector === true,
    { actual: customConnectorSubmitState },
  );
  check('071.add-context.custom-connector-submit-request-keys', sameArray(customConnectorSubmitState?.postRequestKeys, expectedCustomConnectorRequestKeys), {
    expected: expectedCustomConnectorRequestKeys,
    actual: customConnectorSubmitState?.postRequestKeys,
  });
  check(
    '071.add-context.custom-connector-submit-official-remote-server-request-keys',
    Array.isArray(customConnectorSubmitState?.postRequestKeys) &&
      customConnectorSubmitState.postRequestKeys.every((key) => officialRemoteServerCreateKeys.includes(key)) &&
      ['attestations', 'id_jag_config', 'name', 'url'].every((key) => customConnectorSubmitState.postRequestKeys.includes(key)) &&
      !customConnectorSubmitState.postRequestKeys.includes('custom_oauth_client_id') &&
      !customConnectorSubmitState.postRequestKeys.includes('custom_oauth_client_secret'),
    {
      allowed: [...officialRemoteServerCreateKeys].sort(),
      required: ['attestations', 'id_jag_config', 'name', 'url'],
      actual: customConnectorSubmitState?.postRequestKeys,
    },
  );
  check('071.add-context.custom-connector-submit-response-keys', sameArray(customConnectorSubmitState?.postResponseKeys, expectedCustomConnectorResponseKeys), {
    expected: expectedCustomConnectorResponseKeys,
    actual: customConnectorSubmitState?.postResponseKeys,
  });
  check('071.add-context.custom-connector-submit-bootstrap-events', sameArray(customConnectorSubmitState?.bootstrapEventNames, bootstrapEventNames()), {
    expected: bootstrapEventNames(),
    actual: customConnectorSubmitState?.bootstrapEventNames,
  });
  check('071.add-context.custom-connector-submit-cleanup', customConnectorSubmitState?.cleanupStatus === 204, {
    expected: 204,
    actual: customConnectorSubmitState?.cleanupStatus,
  });
  check(
    '071.add-context.skills-submenu-navigation-source',
    assistantWorkspaceText.includes("className=\"aui-project-add-context-submenu is-skills\"") &&
      assistantWorkspaceText.includes('onAddSkills={() => {') &&
      assistantWorkspaceText.includes("onRouteChange('customize', workspaceHrefForCustomizeView('skills'));") &&
      assistantWorkspaceText.includes('text.workspace.skillCreator') &&
      assistantWorkspaceText.includes('text.workspace.manageSkills') &&
      assistantWorkspaceText.includes('text.workspace.addSkill'),
  );
  check(
    '071.add-context.skills-submenu-browser-smoke-source',
    smokeProjectsText.includes('captureProjectAddSkillsNavigation') &&
      smokeProjectsText.includes('Skills submenu trigger') &&
      smokeProjectsText.includes("capture.routeAfterClick !== '/customize/skills'") &&
      smokeProjectsText.includes('projectDetailAddSkillsNavigation: detailAddSkillsNavigation'),
  );
  check(
    '071.add-context.skills-submenu-browser-state',
    skillsNavigation?.beforeClick?.path === '/project/proj-evidence-review' &&
      skillsNavigation?.beforeClick?.trigger?.ariaExpanded === 'true' &&
      sameArray(skillNavigationItems, ['skill-creator', 'Manage skills', 'Add skill']) &&
      skillsNavigation?.clickedItem?.text === 'skill-creator' &&
      skillsNavigation?.routeAfterClick === '/customize/skills' &&
      skillsNavigation?.skillsHeading?.text === 'Skills' &&
      skillsNavigation?.activeCustomizeLink?.ariaCurrent === 'page' &&
      skillsNavigation?.menuClosedAfterNavigation === true &&
      skillsNavigation?.submenuClosedAfterNavigation === true &&
      Array.isArray(skillsNavigation?.visibleSkillCards) &&
      skillsNavigation.visibleSkillCards.length >= 1,
    { actual: skillsNavigation },
  );
  check(
    '071.add-context.directory-filter-sort-state',
    assistantWorkspaceText.includes('const [filterOpen, setFilterOpen] = useState(false);') &&
      assistantWorkspaceText.includes("const [filterMode, setFilterMode] = useState<DirectoryFilterMode>('partners');") &&
      assistantWorkspaceText.includes(".filter((card) => (filterMode === 'installed' ? isDirectoryCardInstalled(card) : true))") &&
      assistantWorkspaceText.includes("aria-checked={filterMode === 'partners'}") &&
      assistantWorkspaceText.includes("aria-checked={filterMode === 'installed'}") &&
      assistantWorkspaceText.includes("setFilterMode('installed');") &&
      assistantWorkspaceText.includes("setFilterMode('partners');") &&
      assistantWorkspaceText.includes("const [sortMode, setSortMode] = useState<DirectorySortMode>('recommended');") &&
      assistantWorkspaceText.includes("className=\"aui-project-directory-popover is-filter\"") &&
      assistantWorkspaceText.includes("className=\"aui-project-directory-popover is-sort\""),
  );
  check(
    '071.add-context.directory-install-toggle-state',
      !assistantWorkspaceText.includes('const [installedCards, setInstalledCards]') &&
      assistantWorkspaceText.includes('const [pendingConnectorTitle, setPendingConnectorTitle]') &&
      assistantWorkspaceText.includes('const [pendingSkillTitle, setPendingSkillTitle]') &&
      assistantWorkspaceText.includes('const [pendingPluginTitle, setPendingPluginTitle]') &&
      assistantWorkspaceText.includes('const connectorForCard = (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const skillForCard = (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const pluginForCard = (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const toggleConnectorCard = async (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const toggleSkillCard = async (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const togglePluginCard = async (card: ProjectDirectoryCard) =>') &&
      assistantWorkspaceText.includes('const isDirectoryCardInstalled = (card: ProjectDirectoryCard) => {') &&
      assistantWorkspaceText.includes("activeSection !== 'Connectors'") &&
      assistantWorkspaceText.includes("activeSection !== 'Skills'") &&
      assistantWorkspaceText.includes("activeSection !== 'Plugins'") &&
      assistantWorkspaceText.includes("existingConnector.status === 'connected' ? 'available' : 'connected'") &&
      assistantWorkspaceText.includes("existingSkill.status === 'enabled' ? 'disabled' : 'enabled'") &&
      assistantWorkspaceText.includes("existingPlugin.status === 'enabled' ? 'disabled' : 'enabled'") &&
      assistantWorkspaceText.includes('await onConnectorCreate({') &&
      assistantWorkspaceText.includes('await onSkillCreate({') &&
      assistantWorkspaceText.includes("await onConnectorStatusChange(createdConnector.id, 'connected');") &&
      assistantWorkspaceText.includes("return pluginForCard(card)?.status === 'enabled';") &&
      assistantWorkspaceText.includes('aria-pressed={installed}') &&
      assistantWorkspaceText.includes('onClick={() => toggleDirectoryCard(card)}'),
  );
  check(
    '071.add-context.directory-browser-smoke-covered',
    smokeProjectsText.includes('filterMenuState') &&
      smokeProjectsText.includes('skillsSection') &&
      smokeProjectsText.includes('filteredSearch') &&
      smokeProjectsText.includes('sortedPlugins') &&
      smokeProjectsText.includes('skillInstall') &&
      smokeProjectsText.includes('Directory skill create POST') &&
      smokeProjectsText.includes("event.requestBody?.status === 'disabled'") &&
      smokeProjectsText.includes("event.requestBody?.status === 'enabled'") &&
      smokeProjectsText.includes('pluginInstall') &&
      smokeProjectsText.includes('Directory plugin create POST') &&
      smokeProjectsText.includes('installedFilter') &&
      smokeProjectsText.includes('Directory installed filter cards') &&
      smokeProjectsText.includes('connectorInstall') &&
      smokeProjectsText.includes('Directory connector create POST') &&
      smokeProjectsText.includes('Directory connector project sync create POST') &&
      smokeProjectsText.includes('Directory connector project sync readback') &&
      smokeProjectsText.includes("event.requestBody?.status === 'connected'") &&
      smokeProjectsText.includes("event.requestBody?.status === 'available'"),
  );
  check('071.add-context.directory-skill-install-ui-state', directoryInstallFlowLabelsMatch(skillInstall, { includeReinstall: true }), {
    actual: {
      before: skillInstall?.beforeButton?.ariaLabel,
      afterInstall: skillInstall?.afterInstallButton?.ariaLabel,
      afterRemove: skillInstall?.afterRemoveButton?.ariaLabel,
      afterReinstall: skillInstall?.afterReinstallButton?.ariaLabel,
    },
  });
  check('071.add-context.directory-skill-install-create-request', Boolean(skillCreate), {
    actual: skillCreate ? { path: skillCreate.path, body: requestBody(skillCreate), status: skillCreate.status } : skillInstallFetchEvents,
  });
  const expectedSkillKeys = ['category', 'description', 'featured', 'id', 'name', 'prompt', 'status', 'triggerExamples', 'updatedAt'];
  const expectedPluginKeys = ['category', 'description', 'directoryUrl', 'featured', 'id', 'name', 'prompt', 'provider', 'status', 'triggerExamples', 'updatedAt'];
  const skillCreateRequest = requestBody(skillCreate);
  const skillCreateResponse = responseBody(skillCreate)?.skill;
  const skillDisableRequest = requestBody(skillDisable);
  const skillDisableResponse = responseBody(skillDisable)?.skill;
  const skillEnableRequest = requestBody(skillEnable);
  const skillEnableResponse = responseBody(skillEnable)?.skill;
  check(
    '071.add-context.directory-skill-install-create-official-request-keys',
    skillCreate?.status === 201 && sameArray(keysOf(skillCreateRequest), [...officialSkillCreateKeys].sort()),
    { expected: [...officialSkillCreateKeys].sort(), actual: skillCreateRequest },
  );
  check('071.add-context.directory-skill-install-create-response-keys', sameArray(keysOf(skillCreateResponse), expectedSkillKeys), {
    expected: expectedSkillKeys,
    actual: skillCreateResponse,
  });
  check('071.add-context.directory-skill-install-create-response-roundtrip', skillCreateResponse?.status === 'enabled' && skillCreateResponse?.name === skillCreateRequest?.name && skillCreateResponse?.description === skillCreateRequest?.description && skillCreateResponse?.category === skillCreateRequest?.category && skillCreateResponse?.prompt === skillCreateRequest?.prompt && sameArray(skillCreateResponse?.triggerExamples, skillCreateRequest?.triggerExamples), {
    actual: responseBody(skillCreate) ?? skillCreate?.responseBodyShape,
  });
  check('071.add-context.directory-skill-install-disable-request', Boolean(skillDisable), {
    actual: skillDisable ? { path: skillDisable.path, body: requestBody(skillDisable), status: skillDisable.status } : skillInstallFetchEvents,
  });
  check(
    '071.add-context.directory-skill-install-disable-official-request-keys',
    skillDisable?.status === 200 && sameArray(keysOf(skillDisableRequest), [...officialSkillUpdateKeys].sort()) && skillDisableRequest?.status === 'disabled',
    { expected: [...officialSkillUpdateKeys].sort(), actual: skillDisableRequest },
  );
  check(
    '071.add-context.directory-skill-install-disable-response-roundtrip',
    sameArray(keysOf(skillDisableResponse), expectedSkillKeys) &&
      skillDisableResponse?.id === skillCreateResponse?.id &&
      skillDisableResponse?.name === skillCreateResponse?.name &&
      skillDisableResponse?.status === skillDisableRequest?.status,
    { actual: skillDisableResponse },
  );
  check('071.add-context.directory-skill-install-enable-request', Boolean(skillEnable), {
    actual: skillEnable ? { path: skillEnable.path, body: requestBody(skillEnable), status: skillEnable.status } : skillInstallFetchEvents,
  });
  check(
    '071.add-context.directory-skill-install-enable-official-request-keys',
    skillEnable?.status === 200 && sameArray(keysOf(skillEnableRequest), [...officialSkillUpdateKeys].sort()) && skillEnableRequest?.status === 'enabled',
    { expected: [...officialSkillUpdateKeys].sort(), actual: skillEnableRequest },
  );
  check(
    '071.add-context.directory-skill-install-enable-response-roundtrip',
    sameArray(keysOf(skillEnableResponse), expectedSkillKeys) &&
      skillEnableResponse?.id === skillCreateResponse?.id &&
      skillEnableResponse?.name === skillCreateResponse?.name &&
      skillEnableResponse?.status === skillEnableRequest?.status,
    { actual: skillEnableResponse },
  );
  check('071.add-context.directory-plugin-install-ui-state', directoryInstallFlowLabelsMatch(pluginInstall, { includeReinstall: true }), {
    actual: {
      before: pluginInstall?.beforeButton?.ariaLabel,
      afterInstall: pluginInstall?.afterInstallButton?.ariaLabel,
      afterRemove: pluginInstall?.afterRemoveButton?.ariaLabel,
      afterReinstall: pluginInstall?.afterReinstallButton?.ariaLabel,
    },
  });
  check('071.add-context.directory-plugin-install-create-request', Boolean(pluginCreate), {
    actual: pluginCreate ? { path: pluginCreate.path, body: requestBody(pluginCreate), status: pluginCreate.status } : pluginInstallFetchEvents,
  });
  const pluginCreateRequest = requestBody(pluginCreate);
  const pluginCreateResponse = responseBody(pluginCreate)?.plugin;
  const pluginDisableRequest = requestBody(pluginDisable);
  const pluginDisableResponse = responseBody(pluginDisable)?.plugin;
  const pluginEnableRequest = requestBody(pluginEnable);
  const pluginEnableResponse = responseBody(pluginEnable)?.plugin;
  check(
    '071.add-context.directory-plugin-install-create-official-request-keys',
    pluginCreate?.status === 201 && sameArray(keysOf(pluginCreateRequest), [...officialPluginCreateKeys].sort()),
    { expected: [...officialPluginCreateKeys].sort(), actual: pluginCreateRequest },
  );
  check(
    '071.add-context.directory-plugin-install-create-official-allowed-request-keys',
    keysOf(pluginCreateRequest).every((key) => officialPluginCreateKeys.includes(key)),
    { expectedAllowed: officialPluginCreateKeys, actual: pluginCreateRequest },
  );
  check('071.add-context.directory-plugin-install-create-response-keys', sameArray(keysOf(pluginCreateResponse), expectedPluginKeys), {
    expected: expectedPluginKeys,
    actual: pluginCreateResponse,
  });
  check(
    '071.add-context.directory-plugin-install-create-response-roundtrip',
    pluginCreateResponse?.status === 'enabled' &&
      pluginCreateResponse?.name === pluginCreateRequest?.name &&
      pluginCreateResponse?.description === pluginCreateRequest?.description &&
      pluginCreateResponse?.category === pluginCreateRequest?.category &&
      pluginCreateResponse?.provider === pluginCreateRequest?.provider &&
      pluginCreateResponse?.prompt === pluginCreateRequest?.prompt &&
      pluginCreateResponse?.directoryUrl === pluginCreateRequest?.directoryUrl &&
      sameArray(pluginCreateResponse?.triggerExamples, pluginCreateRequest?.triggerExamples),
    {
      actual: responseBody(pluginCreate) ?? pluginCreate?.responseBodyShape,
    },
  );
  check('071.add-context.directory-plugin-install-disable-request', Boolean(pluginDisable), {
    actual: pluginDisable ? { path: pluginDisable.path, body: requestBody(pluginDisable), status: pluginDisable.status } : pluginInstallFetchEvents,
  });
  check(
    '071.add-context.directory-plugin-install-disable-official-request-keys',
    pluginDisable?.status === 200 && sameArray(keysOf(pluginDisableRequest), [...officialPluginUpdateKeys].sort()) && pluginDisableRequest?.status === 'disabled',
    { expected: [...officialPluginUpdateKeys].sort(), actual: pluginDisableRequest },
  );
  check(
    '071.add-context.directory-plugin-install-disable-response-roundtrip',
    sameArray(keysOf(pluginDisableResponse), expectedPluginKeys) &&
      pluginDisableResponse?.id === pluginCreateResponse?.id &&
      pluginDisableResponse?.name === pluginCreateResponse?.name &&
      pluginDisableResponse?.status === pluginDisableRequest?.status,
    { actual: pluginDisableResponse },
  );
  check('071.add-context.directory-plugin-install-enable-request', Boolean(pluginEnable), {
    actual: pluginEnable ? { path: pluginEnable.path, body: requestBody(pluginEnable), status: pluginEnable.status } : pluginInstallFetchEvents,
  });
  check(
    '071.add-context.directory-plugin-install-enable-official-request-keys',
    pluginEnable?.status === 200 && sameArray(keysOf(pluginEnableRequest), [...officialPluginUpdateKeys].sort()) && pluginEnableRequest?.status === 'enabled',
    { expected: [...officialPluginUpdateKeys].sort(), actual: pluginEnableRequest },
  );
  check(
    '071.add-context.directory-plugin-install-enable-response-roundtrip',
    sameArray(keysOf(pluginEnableResponse), expectedPluginKeys) &&
      pluginEnableResponse?.id === pluginCreateResponse?.id &&
      pluginEnableResponse?.name === pluginCreateResponse?.name &&
      pluginEnableResponse?.status === pluginEnableRequest?.status,
    { actual: pluginEnableResponse },
  );
  check(
    '071.add-context.directory-installed-filter-browser-state',
    Boolean(installedFilter?.installedPluginTitle) &&
      installedFilter?.installedPluginVisibleAfterInstalled === true &&
      installedFilter?.installedCardsAllRemove === true &&
      installedFilter?.restoredAnthropicAndPartners === true &&
      installedFilter?.beforeMenu?.items?.some((item) => item?.text === 'Anthropic & Partners✓' && item?.ariaChecked === 'true') &&
      installedFilter?.beforeMenu?.items?.some((item) => item?.text === 'Installed' && item?.ariaChecked === 'false') &&
      installedFilter?.installedMenu?.items?.some((item) => item?.text === 'Installed✓' && item?.ariaChecked === 'true') &&
      installedFilter?.installedCards?.some((card) => card?.title === installedFilter?.installedPluginTitle && card?.button?.ariaLabel === `Remove ${card?.title}`) &&
      installedFilter?.restoredCards?.includes('Lusha') &&
      installedFilter?.restoredCards?.includes('Datadog'),
    { actual: installedFilter },
  );
  check('071.add-context.directory-connector-install-ui-state', directoryInstallFlowLabelsMatch(connectorInstall), {
    actual: {
      before: connectorInstall?.beforeButton?.ariaLabel,
      afterInstall: connectorInstall?.afterInstallButton?.ariaLabel,
      afterRemove: connectorInstall?.afterRemoveButton?.ariaLabel,
    },
  });
  check('071.add-context.directory-connector-install-create-request', Boolean(connectorCreate), {
    actual: connectorCreate ? { path: connectorCreate.path, body: requestBody(connectorCreate), status: connectorCreate.status } : connectorInstallFetchEvents,
  });
  const expectedConnectorKeys = ['authMode', 'category', 'description', 'detailBullets', 'featured', 'id', 'name', 'provider', 'scopes', 'status', 'updatedAt'];
  const connectorCreateRequest = requestBody(connectorCreate);
  const connectorCreateResponse = responseBody(connectorCreate)?.connector;
  const connectorConnectRequest = requestBody(connectorConnect);
  const connectorConnectResponse = responseBody(connectorConnect)?.connector;
  const connectorRemoveRequest = requestBody(connectorRemove);
  const connectorRemoveResponse = responseBody(connectorRemove)?.connector;
  check(
    '071.add-context.directory-connector-install-create-official-request-keys',
    connectorCreate?.status === 201 && sameArray(keysOf(connectorCreateRequest), [...officialConnectorCreateKeys].sort()),
    { expected: [...officialConnectorCreateKeys].sort(), actual: connectorCreateRequest },
  );
  check('071.add-context.directory-connector-install-create-response-keys', sameArray(keysOf(connectorCreateResponse), expectedConnectorKeys), {
    expected: expectedConnectorKeys,
    actual: connectorCreateResponse,
  });
  check('071.add-context.directory-connector-install-create-response-roundtrip', connectorCreateResponse?.status === 'available' && connectorCreateResponse?.name === connectorCreateRequest?.name && connectorCreateResponse?.provider === connectorCreateRequest?.provider && connectorCreateResponse?.category === connectorCreateRequest?.category && connectorCreateResponse?.description === connectorCreateRequest?.description && sameArray(connectorCreateResponse?.scopes, connectorCreateRequest?.scopes), {
    actual: responseBody(connectorCreate) ?? connectorCreate?.responseBodyShape,
  });
  check('071.add-context.directory-connector-install-connect-request', Boolean(connectorConnect), {
    actual: connectorConnect ? { path: connectorConnect.path, body: requestBody(connectorConnect), status: connectorConnect.status } : connectorInstallFetchEvents,
  });
  check(
    '071.add-context.directory-connector-install-connect-official-request-keys',
    connectorConnect?.status === 200 &&
      sameArray(keysOf(connectorConnectRequest), [...officialConnectorUpdateKeys].sort()) &&
      connectorConnectRequest?.status === 'connected',
    { expected: [...officialConnectorUpdateKeys].sort(), actual: connectorConnectRequest },
  );
  check(
    '071.add-context.directory-connector-install-connect-response-roundtrip',
    sameArray(keysOf(connectorConnectResponse), expectedConnectorKeys) &&
      connectorConnectResponse?.id === connectorCreateResponse?.id &&
      connectorConnectResponse?.name === connectorCreateResponse?.name &&
      connectorConnectResponse?.status === connectorConnectRequest?.status,
    { actual: connectorConnectResponse },
  );
  check('071.add-context.directory-connector-install-remove-request', Boolean(connectorRemove), {
    actual: connectorRemove ? { path: connectorRemove.path, body: requestBody(connectorRemove), status: connectorRemove.status } : connectorInstallFetchEvents,
  });
  check(
    '071.add-context.directory-connector-install-remove-official-request-keys',
    connectorRemove?.status === 200 &&
      sameArray(keysOf(connectorRemoveRequest), [...officialConnectorUpdateKeys].sort()) &&
      connectorRemoveRequest?.status === 'available',
    { expected: [...officialConnectorUpdateKeys].sort(), actual: connectorRemoveRequest },
  );
  check(
    '071.add-context.directory-connector-install-remove-response-roundtrip',
    sameArray(keysOf(connectorRemoveResponse), expectedConnectorKeys) &&
      connectorRemoveResponse?.id === connectorCreateResponse?.id &&
      connectorRemoveResponse?.name === connectorCreateResponse?.name &&
      connectorRemoveResponse?.status === connectorRemoveRequest?.status,
    { actual: connectorRemoveResponse },
  );
  check(
    '071.add-context.directory-connector-project-sync-source',
      assistantWorkspaceText.includes('onProjectConnectorSyncCreate') &&
      assistantWorkspaceText.includes('projectConnectorSyncInput(card)') &&
      workspacePageText.includes('projectDirectoryConnectorSyncCreateRequest') &&
      workspaceUiMapperText.includes('officialProjectGDriveSyncCreateRequestBody({') &&
      workspaceUiMapperText.includes("uri: 'gdrive://google-drive'") &&
      workspaceUiMapperText.includes('const projectDirectoryGenericSyncSources = [') &&
      workspaceUiMapperText.includes("syncSourceType: 'slack'") &&
      workspaceUiMapperText.includes("uri: 'slack://slack'") &&
      workspaceUiMapperText.includes("syncSourceType: 'sfdc'") &&
      workspaceUiMapperText.includes("uri: 'sfdc://salesforce'") &&
      !workspaceUiMapperText.includes("normalizedProvider === 'salesforce'") &&
      !workspaceUiMapperText.includes("uri: 'slack://salesforce/slack'") &&
      workspacePageText.includes('workspaceAdapter.listProjectSyncSources(projectId)'),
  );
  check('071.add-context.directory-connector-project-sync-create-request', Boolean(connectorSyncCreate), {
    actual: connectorSyncCreate
      ? { path: connectorSyncCreate.path, body: requestBody(connectorSyncCreate), status: connectorSyncCreate.status }
      : connectorInstallFetchEvents,
  });
  check(
    '071.add-context.directory-connector-project-sync-create-response',
    shapeHasObjectKeys(connectorSyncCreate?.responseBodyShape, ['uuid', 'type', 'config', 'status', 'created_at', 'updated_at']) &&
      responseBody(connectorSyncCreate)?.type === 'gdrive' &&
      responseBody(connectorSyncCreate)?.config?.title === 'Google Drive',
    { actual: responseBody(connectorSyncCreate) ?? connectorSyncCreate?.responseBodyShape },
  );
  check('071.add-context.directory-connector-project-sync-list-readback', Boolean(connectorSyncList), {
    actual: responseBody(connectorSyncList),
  });
  check('071.add-context.directory-connector-project-sync-source-visible', Boolean(connectorInstall?.sourceItems?.some((item) => item?.title === 'Google Drive')), {
    actual: connectorInstall?.sourceItems,
  });
  check(
    '071.add-context.voice-device-state-source',
    assistantWorkspaceText.includes('const [selectedDevice, setSelectedDevice] = useState(devices[0]);') &&
      assistantWorkspaceText.includes('aria-checked={selectedDevice === device}') &&
      assistantWorkspaceText.includes('onClick={() => setSelectedDevice(device)}'),
  );
  check(
    '071.add-context.voice-hold-to-record-toggle-source',
    assistantWorkspaceText.includes('const [holdToRecord, setHoldToRecord] = useState(false);') &&
      assistantWorkspaceText.includes('aria-checked={holdToRecord}') &&
      assistantWorkspaceText.includes('onClick={() => setHoldToRecord((enabled) => !enabled)}'),
  );
  check(
    '071.project-model-menu-default-effort-source',
    modelMenuText.includes('defaultEffortForModel') &&
      modelMenuText.includes('effort: defaultEffortForModel(modelId)'),
  );
  check(
    '071.project-model-menu-more-models-state-source',
    modelMenuText.includes('const [moreModelsOpen, setMoreModelsOpen] = useState(false);') &&
      modelMenuText.includes('aria-expanded={moreModelsOpen}') &&
      modelMenuText.includes('className="aui-model-more-panel"') &&
      modelMenuText.includes('role="menuitemradio"'),
  );
  check(
    '071.project-menu-mutual-exclusion-source',
    countOccurrences(assistantWorkspaceText, 'onMenuChange(null);') >= 4 &&
      assistantWorkspaceText.includes('setAddMenuOpen(false);') &&
      assistantWorkspaceText.includes('setVoiceSettingsOpen(false);'),
  );
  check(
    '071.project-model-voice-browser-smoke-covered',
    smokeProjectsText.includes('modelAndVoiceMetrics') &&
      smokeProjectsText.includes('.aui-model-more-panel') &&
      smokeProjectsText.includes('project model changed to Sonnet') &&
      smokeProjectsText.includes('hold to record enabled') &&
      smokeProjectsText.includes('modelMenuClosedBeforeVoice'),
  );
  check(
    '071.project-model-menu-browser-state',
    modelAndVoice?.modelBefore?.ariaLabel === 'Model: Opus 4.8 Max' &&
      modelAndVoice?.modelBefore?.ariaExpanded === 'false' &&
      modelAndVoice?.modelMenuInitial?.menu?.role === 'menu' &&
      sameArray(
        (modelAndVoice?.modelMenuInitial?.items ?? []).map((item) => item?.role),
        ['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemcheckbox', 'menuitem'],
      ) &&
      modelAndVoice?.modelMenuInitial?.items?.[0]?.ariaChecked === 'false' &&
      modelAndVoice?.modelMenuInitial?.items?.[0]?.ariaDisabled === 'true' &&
      modelAndVoice?.modelMenuInitial?.items?.[1]?.ariaChecked === 'true' &&
      modelAndVoice?.modelMenuInitial?.items?.[4]?.ariaChecked === 'true' &&
      modelAndVoice?.moreModelsOpen?.button?.ariaExpanded === 'true' &&
      modelAndVoice?.moreModelsOpen?.panel?.role === 'menu' &&
      modelAndVoice?.moreModelsOpen?.panel?.ariaLabel === 'More models' &&
      sameArray(
        (modelAndVoice?.moreModelsOpen?.items ?? []).map((item) => item?.role),
        ['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio'],
      ) &&
      sameArray(
        (modelAndVoice?.moreModelsOpen?.items ?? []).map((item) => item?.ariaChecked),
        ['false', 'true', 'false', 'false'],
      ) &&
      modelAndVoice?.modelAfterSelection?.button?.ariaLabel === 'Model: Sonnet 4.6 Default' &&
      modelAndVoice?.modelAfterSelection?.selectedMoreModel?.ariaChecked === 'true' &&
      modelAndVoice?.modelAfterSelection?.effortItem?.text === 'EffortDefault',
    { actual: modelAndVoice },
  );
  check(
    '071.project-model-menu-visual-metrics',
    modelAndVoice?.modelBefore?.rect?.width === 128 &&
      modelAndVoice?.modelBefore?.rect?.height === 32 &&
      modelAndVoice?.modelBefore?.style?.borderRadius === '8px' &&
      modelAndVoice?.modelBefore?.style?.fontSize === '12px' &&
      modelAndVoice?.modelBefore?.style?.fontWeight === '430' &&
      modelAndVoice?.modelMenuInitial?.menu?.rect?.width === 270 &&
      modelAndVoice?.modelMenuInitial?.menu?.rect?.height === 309 &&
      modelAndVoice?.modelMenuInitial?.menu?.style?.backgroundColor === 'rgb(255, 253, 250)' &&
      modelAndVoice?.modelMenuInitial?.menu?.style?.borderRadius === '13px' &&
      modelAndVoice?.modelMenuInitial?.items?.[0]?.rect?.width === 254 &&
      modelAndVoice?.modelMenuInitial?.items?.[0]?.rect?.height === 49.5 &&
      modelAndVoice?.modelMenuInitial?.items?.[0]?.style?.padding === '6px 10px 7.5px' &&
      modelAndVoice?.moreModelsOpen?.panel?.rect?.width === 254 &&
      modelAndVoice?.moreModelsOpen?.panel?.rect?.height === 183 &&
      modelAndVoice?.moreModelsOpen?.items?.[0]?.rect?.height === 42 &&
      modelAndVoice?.modelAfterSelection?.button?.rect?.height === 32 &&
      modelAndVoice?.modelAfterSelection?.effortItem?.rect?.height === 32,
    {
      actual: {
        modelBefore: modelAndVoice?.modelBefore,
        menu: modelAndVoice?.modelMenuInitial?.menu,
        firstItem: modelAndVoice?.modelMenuInitial?.items?.[0],
        morePanel: modelAndVoice?.moreModelsOpen?.panel,
        moreItem: modelAndVoice?.moreModelsOpen?.items?.[0],
        selectedButton: modelAndVoice?.modelAfterSelection?.button,
        effortItem: modelAndVoice?.modelAfterSelection?.effortItem,
      },
    },
  );
  check(
    '071.project-voice-menu-browser-state',
    modelAndVoice?.voiceBefore?.button?.ariaLabel === 'Settings' &&
      modelAndVoice?.voiceBefore?.button?.ariaExpanded === 'true' &&
      modelAndVoice?.voiceBefore?.menu?.role === 'menu' &&
      (modelAndVoice?.voiceBefore?.items ?? []).length >= 4 &&
      sameArray(
        (modelAndVoice?.voiceBefore?.items ?? []).slice(0, 4).map((item) => item?.role),
        ['menuitemcheckbox', 'menuitemcheckbox', 'menuitemcheckbox', 'menuitemcheckbox'],
      ) &&
      sameArray(
        (modelAndVoice?.voiceBefore?.items ?? []).slice(0, 4).map((item) => item?.ariaChecked),
        ['true', 'false', 'false', 'false'],
      ) &&
      modelAndVoice?.voiceAfter?.selectedDevice?.ariaChecked === 'true' &&
      modelAndVoice?.voiceAfter?.holdToRecord?.ariaChecked === 'true' &&
      modelAndVoice?.voiceAfter?.modelMenuClosedBeforeVoice === true,
    { actual: modelAndVoice?.voiceAfter ?? modelAndVoice },
  );
  check(
    '071.project-voice-menu-visual-metrics',
    modelAndVoice?.voiceBefore?.button?.rect?.width === 32 &&
      modelAndVoice?.voiceBefore?.button?.rect?.height === 32 &&
      modelAndVoice?.voiceBefore?.button?.style?.borderRadius === '8px' &&
      modelAndVoice?.voiceBefore?.button?.style?.display === 'flex' &&
      modelAndVoice?.voiceBefore?.menu?.rect?.width === 320 &&
      modelAndVoice?.voiceBefore?.menu?.rect?.height === 177 &&
      modelAndVoice?.voiceBefore?.menu?.style?.backgroundColor === 'rgb(255, 255, 255)' &&
      modelAndVoice?.voiceBefore?.menu?.style?.borderRadius === '12px' &&
      modelAndVoice?.voiceBefore?.menu?.style?.padding === '4px' &&
      modelAndVoice?.voiceBefore?.items?.[0]?.rect?.width === 312 &&
      modelAndVoice?.voiceBefore?.items?.[0]?.rect?.height === 32 &&
      modelAndVoice?.voiceBefore?.items?.[0]?.style?.fontSize === '14px' &&
      modelAndVoice?.voiceBefore?.items?.[0]?.style?.lineHeight === '20px' &&
      modelAndVoice?.voiceBefore?.items?.[0]?.style?.padding === '6px 10px' &&
      modelAndVoice?.voiceAfter?.selectedDevice?.rect?.height === 32 &&
      modelAndVoice?.voiceAfter?.holdToRecord?.rect?.height === 32,
    {
      actual: {
        button: modelAndVoice?.voiceBefore?.button,
        menu: modelAndVoice?.voiceBefore?.menu,
        firstItem: modelAndVoice?.voiceBefore?.items?.[0],
        selectedDevice: modelAndVoice?.voiceAfter?.selectedDevice,
        holdToRecord: modelAndVoice?.voiceAfter?.holdToRecord,
      },
    },
  );
}

function checkProjectChatCompletionProtocol() {
  const officialCompletion = official079.network[0];
  const officialCompletionBody = requestBody(officialCompletion);
  const officialCompletionHeaders = officialCompletion.requestHeaders ?? {};
  const expectedTopKeys = keysOf(officialCompletionBody);
  const expectedConversationKeys = keysOf(officialCompletionBody.create_conversation_params);
  const expectedToolNames = officialCompletionBody.tools.map((tool) => tool.name ?? tool.type).filter(Boolean);
  const expectedToolTypes = officialCompletionBody.tools.map((tool) => tool.type ?? null);
  const malformed = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 400,
    pathIncludes: ['/completion'],
    requestPredicate: (body) => typeof body?.create_conversation_params?.project_uuid !== 'string',
    bodyPredicate: (body) => JSON.stringify(body).includes('project_uuid is malformed'),
  });
  const missingProject = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 400,
    pathIncludes: ['/completion'],
    requestPredicate: (body) => body?.create_conversation_params?.project_uuid === 'missing-project',
    bodyPredicate: (body) => JSON.stringify(body).includes('project_uuid was not found'),
  });
  const docsCreate = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    requestPredicate: (body) => typeof body?.file_name === 'string' && typeof body?.content === 'string',
    bodyPredicate: hasDocShape,
  });
  const retiredTextKnowledgeCreate = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'text',
  });
  const completion = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 200,
    pathIncludes: ['/completion'],
    requestPredicate: (body) => Boolean(body?.create_conversation_params?.project_uuid),
    bodyPredicate: (body) => body?.toolUseNames?.includes('project_knowledge_search'),
  });
  const completionRequest = requestBody(completion);
  const completionHeaders = completion?.requestHeaders ?? {};
  const completionParams = completionRequest?.create_conversation_params;
  const localToolNames = (completionRequest?.tools ?? []).map((tool) => tool.name ?? tool.type).filter(Boolean);
  const localToolTypes = (completionRequest?.tools ?? []).map((tool) => tool.type ?? null);
  const conversationDetail = findNetworkEntry(projectChatNetwork, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/chat_conversations/', 'consistency=strong'],
    bodyPredicate: (body) => body?.project_uuid === completionParams?.project_uuid && Array.isArray(body?.chat_messages),
  });
  const syncPost = findNetworkEntry(projectChatNetwork, {
    method: 'POST',
    status: 202,
    pathRegex: /\/projects\/[^/]+\/sync$/,
    requestPredicate: (body) => body?.projectUuid === completionParams?.project_uuid,
  });
  const eventTypes = projectChatSse.map((event) => event.type);
  const toolUse = projectChatSse.find(
    (event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_use' && event.content_block?.name === 'project_knowledge_search',
  );
  const toolResult = projectChatSse.find((event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_result');
  const sseOrder = validatePersistedProjectChatSseOrder(projectChatSse);
  const projectKnowledgeOrder = validateProjectKnowledgeSseOrder(projectChatSse);

  check('079.project-chat.malformed-project-uuid-rejected', Boolean(malformed), { actual: compactEntry(malformed) });
  check('079.project-chat.missing-project-uuid-rejected', Boolean(missingProject), { actual: compactEntry(missingProject) });
  check('079.project-chat.context-document-create-shape', Boolean(docsCreate), { actual: compactEntry(docsCreate) });
  check('079.project-chat.no-retired-text-knowledge-create', !retiredTextKnowledgeCreate, { actual: compactEntry(retiredTextKnowledgeCreate) });
  check('079.project-chat.completion-top-level-keys', sameKeys(completionRequest, expectedTopKeys), {
    expected: expectedTopKeys,
    actual: keysOf(completionRequest),
  });
  check(
    '079.project-chat.completion-response-event-stream',
    String(completion?.mimeType ?? '').startsWith('text/event-stream'),
    { actual: completion?.mimeType },
  );
  check(
    '079.project-chat.completion-request-core-headers',
    headerValue(completionHeaders, 'accept') === headerValue(officialCompletionHeaders, 'accept') &&
      headerValue(completionHeaders, 'content-type') === headerValue(officialCompletionHeaders, 'content-type') &&
      headerValue(completionHeaders, 'anthropic-client-platform') === headerValue(officialCompletionHeaders, 'anthropic-client-platform'),
    {
      expected: {
        accept: headerValue(officialCompletionHeaders, 'accept'),
        contentType: headerValue(officialCompletionHeaders, 'content-type'),
        platform: headerValue(officialCompletionHeaders, 'anthropic-client-platform'),
      },
      actual: {
        accept: headerValue(completionHeaders, 'accept'),
        contentType: headerValue(completionHeaders, 'content-type'),
        platform: headerValue(completionHeaders, 'anthropic-client-platform'),
      },
    },
  );
  check('079.project-chat.completion-request-trace-headers-redacted', hasRedactedTraceHeaders(completionHeaders), {
    actual: redactedTraceHeaderSummary(completionHeaders),
  });
  check('079.project-chat.create-conversation-keys', sameKeys(completionParams, expectedConversationKeys), {
    expected: expectedConversationKeys,
    actual: keysOf(completionParams),
  });
  check(
    '079.project-chat.completion-request-core-fields',
    completionRequest?.timezone === officialCompletionBody.timezone &&
      completionRequest?.locale === officialCompletionBody.locale &&
      completionRequest?.model === officialCompletionBody.model &&
      completionRequest?.effort === officialCompletionBody.effort &&
      completionRequest?.thinking_mode === officialCompletionBody.thinking_mode &&
      completionRequest?.rendering_mode === officialCompletionBody.rendering_mode,
    {
      expected: {
        timezone: officialCompletionBody.timezone,
        locale: officialCompletionBody.locale,
        model: officialCompletionBody.model,
        effort: officialCompletionBody.effort,
        thinking_mode: officialCompletionBody.thinking_mode,
        rendering_mode: officialCompletionBody.rendering_mode,
      },
      actual: {
        timezone: completionRequest?.timezone,
        locale: completionRequest?.locale,
        model: completionRequest?.model,
        effort: completionRequest?.effort,
        thinking_mode: completionRequest?.thinking_mode,
        rendering_mode: completionRequest?.rendering_mode,
      },
    },
  );
  check(
    '079.project-chat.completion-request-empty-context-arrays',
    sameArray(completionRequest?.attachments, officialCompletionBody.attachments) &&
      sameArray(completionRequest?.files, officialCompletionBody.files) &&
      sameArray(completionRequest?.sync_sources, officialCompletionBody.sync_sources),
    {
      expected: {
        attachments: officialCompletionBody.attachments,
        files: officialCompletionBody.files,
        sync_sources: officialCompletionBody.sync_sources,
      },
      actual: {
        attachments: completionRequest?.attachments,
        files: completionRequest?.files,
        sync_sources: completionRequest?.sync_sources,
      },
    },
  );
  check(
    '079.project-chat.completion-request-turn-message-uuids',
    isUuidLike(completionRequest?.turn_message_uuids?.human_message_uuid) &&
      isUuidLike(completionRequest?.turn_message_uuids?.assistant_message_uuid) &&
      completionRequest?.turn_message_uuids?.human_message_uuid !== completionRequest?.turn_message_uuids?.assistant_message_uuid,
    { actual: completionRequest?.turn_message_uuids },
  );
  check(
    '079.project-chat.project-binding',
    Boolean(completionParams?.project_uuid) &&
      completionParams.name === '' &&
      completionParams.model === completionRequest?.model &&
      completionParams.include_conversation_preferences === true &&
      completionParams.paprika_mode === null &&
      completionParams.compass_mode === null &&
      completionParams.tool_search_mode === 'auto' &&
      completionParams.is_temporary === false &&
      completionParams.enabled_imagine === true,
    { actual: conversationParamSummary(completionParams) },
  );
  check('079.project-chat.tool-manifest-names', sameArray(localToolNames, expectedToolNames), {
    expected: expectedToolNames,
    actual: localToolNames,
  });
  check('079.project-chat.tool-manifest-types', sameArray(localToolTypes, expectedToolTypes), {
    expected: expectedToolTypes,
    actual: localToolTypes,
  });
  check('079.project-chat.sync-before-completion', Boolean(syncPost), { actual: compactEntry(syncPost) });
  check('079.project-chat.sse-lifecycle-order', containsSubsequence(eventTypes, [
    'conversation_ready',
    'message_start',
    'content_block_start',
    'content_block_delta',
    'content_block_stop',
    'message_delta',
    'message_limit',
    'message_stop',
  ]), { actual: eventTypes });
  check('079.project-chat.sse-strict-initialization-and-terminal-order', sseOrder.initializationAndTerminal, {
    actual: sseOrder.summary,
    errors: sseOrder.errors,
  });
  check('079.project-chat.sse-content-block-lifecycle', sseOrder.contentBlockLifecycle, {
    actual: sseOrder.summary,
    errors: sseOrder.errors,
  });
  check('079.project-chat.raw-sse-no-legacy-internal-top-level-fields', sseOrder.noLegacyInternalTopLevelFields, {
    forbidden: legacyInternalProjectChatRawSseTopLevelFields,
    actual: sseOrder.legacyInternalTopLevelFieldLeaks,
  });
  check('079.project-chat.project-knowledge-before-text-order', projectKnowledgeOrder.ok, {
    actual: projectKnowledgeOrder.summary,
  });
  check('079.project-chat.project-knowledge-tool-use', Boolean(toolUse), {
    actual: toolUse ? { type: toolUse.type, contentType: toolUse.content_block?.type, toolName: toolUse.content_block?.name } : null,
  });
  check('079.project-chat.project-knowledge-tool-result', Boolean(toolResult), {
    actual: toolResult ? { type: toolResult.type, contentType: toolResult.content_block?.type } : null,
  });
  check('079.project-chat.conversation-detail-preserves-project', Boolean(conversationDetail), {
    actual: compactEntry(conversationDetail),
  });
}

function validatePersistedProjectChatSseOrder(events) {
  const eventTypes = events.map((event) => event.type);
  const errors = [];
  const legacyInternalTopLevelFieldLeaks = [];
  const blockStates = new Map();
  let messageDeltaSeen = false;
  let messageLimitSeen = false;
  let terminalIndex = -1;

  if (events[0]?.type !== officialChatStreamConversationReadyEvent) errors.push('missing leading conversation_ready');
  if (events[1]?.type !== officialChatStreamMessageStartEvent) errors.push('missing message_start immediately after conversation_ready');
  if (!officialChatStreamTerminalEventTypeSet.has(events.at(-1)?.type)) errors.push('missing terminal message_stop/error');

  events.forEach((event, index) => {
    const leakedFields = legacyInternalProjectChatRawSseTopLevelFields.filter((field) =>
      Object.prototype.hasOwnProperty.call(event, field),
    );
    if (leakedFields.length) {
      legacyInternalTopLevelFieldLeaks.push({
        eventIndex: index,
        type: event.type,
        fields: leakedFields,
      });
    }

    if (terminalIndex !== -1 && index > terminalIndex) errors.push(`event after terminal at index ${index}`);
    if (officialChatStreamTerminalEventTypeSet.has(event.type)) terminalIndex = index;

    const isContentBlockEvent = officialChatStreamContentBlockEventTypeSet.has(event.type);
    const hasOfficialContentBlockIndex = Number.isInteger(event.index);
    if (isContentBlockEvent && !hasOfficialContentBlockIndex) {
      errors.push(`missing official content block index at event ${index}`);
    }

    if (isContentBlockEvent && messageDeltaSeen) {
      errors.push(`content block event after message_delta at index ${index}`);
    }

    if (event.type === 'content_block_start' && hasOfficialContentBlockIndex) {
      const existing = blockStates.get(event.index);
      if (existing && !existing.stopped) errors.push(`restarted open content block ${event.index}`);
      blockStates.set(event.index, { stopped: false });
    }
    if (event.type === 'content_block_delta' && hasOfficialContentBlockIndex) {
      const existing = blockStates.get(event.index);
      if (!existing) errors.push(`delta before start for content block ${event.index}`);
      else if (existing.stopped) errors.push(`delta after stop for content block ${event.index}`);
    }
    if (event.type === 'content_block_stop' && hasOfficialContentBlockIndex) {
      const existing = blockStates.get(event.index);
      if (!existing) errors.push(`stop before start for content block ${event.index}`);
      else if (existing.stopped) errors.push(`duplicate stop for content block ${event.index}`);
      else existing.stopped = true;
    }
    if (event.type === 'message_delta') {
      for (const [officialIndex, state] of blockStates) {
        if (!state.stopped) errors.push(`message_delta before content block ${officialIndex} stopped`);
      }
      messageDeltaSeen = true;
    }
    if (event.type === 'message_limit') {
      if (!messageDeltaSeen) errors.push('message_limit before message_delta');
      messageLimitSeen = true;
    }
    if (event.type === 'message_stop') {
      if (!messageDeltaSeen) errors.push('message_stop before message_delta');
      if (!messageLimitSeen) errors.push('message_stop before message_limit');
    }
  });

  return {
    initializationAndTerminal:
      events[0]?.type === officialChatStreamConversationReadyEvent &&
      events[1]?.type === officialChatStreamMessageStartEvent &&
      officialChatStreamTerminalEventTypeSet.has(events.at(-1)?.type) &&
      terminalIndex === events.length - 1,
    contentBlockLifecycle: errors.length === 0,
    noLegacyInternalTopLevelFields: legacyInternalTopLevelFieldLeaks.length === 0,
    errors,
    legacyInternalTopLevelFieldLeaks,
    summary: {
      eventTypes,
      terminalIndex,
      blockIndexes: [...blockStates.keys()].sort((a, b) => a - b),
    },
  };
}

function validateProjectKnowledgeSseOrder(events) {
  const toolUseIndex = events.findIndex((event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_use' && event.content_block?.name === 'project_knowledge_search');
  const toolResultIndex = events.findIndex((event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_result');
  const textIndex = events.findIndex((event) => event.type === 'content_block_start' && event.content_block?.type === 'text');
  return {
    ok: toolUseIndex !== -1 && toolResultIndex > toolUseIndex && textIndex > toolResultIndex,
    summary: {
      toolUseIndex,
      toolResultIndex,
      textIndex,
    },
  };
}

function checkOfficialLiveProjectsShapeEvidence() {
  check('official-live-projects.action.id', officialLiveProjectsAction.id === 'official-live-projects-cloudflare-blocked', {
    actual: officialLiveProjectsAction.id,
  });
  check('official-live-projects.action.source', officialLiveProjectsAction.source === 'official-live-shape-only', {
    actual: officialLiveProjectsAction.source,
  });
  check('official-live-projects.action.route', officialLiveProjectsAction.route === '/projects', {
    actual: officialLiveProjectsAction.route,
  });
  check(
    'official-live-projects.action.safety',
    officialLiveProjectsAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsAction.safety?.browserStorageRead === false &&
      officialLiveProjectsAction.safety?.cloudflareDynamicValuesPersisted === false,
    { actual: officialLiveProjectsAction.safety },
  );
  check('official-live-projects.network.non-empty-shape', officialLiveProjectsNetwork.length >= 20, {
    actual: officialLiveProjectsNetwork.length,
  });
  check(
    'official-live-projects.network.source-only',
    officialLiveProjectsNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects.network.no-body-or-header-values',
    officialLiveProjectsNetwork.every(
      (entry) =>
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData') &&
        entry.bodyPersisted === false &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false,
    ),
  );
  check(
    'official-live-projects.network.cloudflare-challenge-shape',
    officialLiveProjectsNetwork.some(
      (entry) =>
        entry.blockedBy === 'cloudflare_challenge' &&
        entry.path === '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]',
    ),
  );
  check(
    'official-live-projects.network.login-gate-shape',
    officialLiveProjectsNetwork.some((entry) => entry.origin === 'https://claude.ai' && entry.path === '/login' && entry.status === 403),
  );
  check(
    'official-live-projects.network.claude-origin-shape',
    officialLiveProjectsNetwork.some((entry) => entry.origin === 'https://claude.ai' || entry.origin === 'https://a.claude.ai'),
  );
  check(
    'official-live-projects.network.redacted-dynamic-paths',
    officialLiveProjectsNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );
  check('official-live-projects.dom.blocker', officialLiveProjectsDom.blocker === 'cloudflare_challenge_or_login_gate', {
    actual: officialLiveProjectsDom.blocker,
  });
  check(
    'official-live-projects.dom.visible-controls',
    Array.isArray(officialLiveProjectsDom.controls) && officialLiveProjectsDom.controls.length > 0,
    { actual: officialLiveProjectsDom.controls?.length },
  );

  check('official-live-projects-login-boundary.action.id', officialLiveProjectsLoginBoundaryAction.id === 'official-live-projects-login-boundary-2026-06-23', {
    actual: officialLiveProjectsLoginBoundaryAction.id,
  });
  check('official-live-projects-login-boundary.action.source', officialLiveProjectsLoginBoundaryAction.source === 'official-live-shape-only', {
    actual: officialLiveProjectsLoginBoundaryAction.source,
  });
  check('official-live-projects-login-boundary.action.route', officialLiveProjectsLoginBoundaryAction.route === '/projects', {
    actual: officialLiveProjectsLoginBoundaryAction.route,
  });
  check(
    'official-live-projects-login-boundary.action.safety',
    officialLiveProjectsLoginBoundaryAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsLoginBoundaryAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsLoginBoundaryAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsLoginBoundaryAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsLoginBoundaryAction.safety?.browserStorageRead === false &&
      officialLiveProjectsLoginBoundaryAction.safety?.cloudflareDynamicValuesPersisted === false,
    { actual: officialLiveProjectsLoginBoundaryAction.safety },
  );
  check('official-live-projects-login-boundary.network.non-empty-shape', officialLiveProjectsLoginBoundaryNetwork.length >= 5, {
    actual: officialLiveProjectsLoginBoundaryNetwork.length,
  });
  check(
    'official-live-projects-login-boundary.network.source-only',
    officialLiveProjectsLoginBoundaryNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-login-boundary.network.no-body-or-header-values',
    officialLiveProjectsLoginBoundaryNetwork.every(
      (entry) =>
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData') &&
        entry.bodyPersisted === false &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false,
    ),
  );
  check(
    'official-live-projects-login-boundary.network.route-probe',
    officialLiveProjectsLoginBoundaryNetwork.some((entry) => entry.origin === 'https://claude.ai' && entry.path === '/projects'),
    { actual: officialLiveProjectsLoginBoundaryNetwork.map((entry) => ({ origin: entry.origin, path: entry.path, status: entry.status })) },
  );
  check(
    'official-live-projects-login-boundary.network.bootstrap-shape',
    officialLiveProjectsLoginBoundaryNetwork.some((entry) => entry.origin === 'https://claude.ai' && entry.path === '/edge-api/bootstrap'),
    { actual: officialLiveProjectsLoginBoundaryNetwork.map((entry) => ({ origin: entry.origin, path: entry.path, status: entry.status })) },
  );
  check(
    'official-live-projects-login-boundary.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsLoginBoundaryNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsLoginBoundaryNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );
  check('official-live-projects-login-boundary.dom.title', officialLiveProjectsLoginBoundaryDom.title === 'Projects - Claude', {
    actual: officialLiveProjectsLoginBoundaryDom.title,
  });
  check('official-live-projects-login-boundary.dom.urlPath', officialLiveProjectsLoginBoundaryDom.urlPath === '/projects', {
    actual: officialLiveProjectsLoginBoundaryDom.urlPath,
  });
  check(
    'official-live-projects-login-boundary.dom.collapsed-sidebar-controls',
    ['Home', 'Open sidebar', 'New chat', 'Chats', 'Projects'].every((label) => officialLiveProjectsLoginBoundaryDom.controls?.some((control) => control.aria === label)),
    { actual: officialLiveProjectsLoginBoundaryDom.controls?.map((control) => control.aria) },
  );
  check(
    'official-live-projects-login-boundary.dom.projects-active-control',
    officialLiveProjectsLoginBoundaryDom.controls?.some(
      (control) => control.aria === 'Projects' && control.href === 'https://claude.ai/projects' && control.style?.backgroundColor === 'rgb(239, 238, 235)',
    ),
    { actual: officialLiveProjectsLoginBoundaryDom.controls?.find((control) => control.aria === 'Projects') },
  );

  check(
    'official-live-projects-chrome-authenticated.action.id',
    officialLiveProjectsChromeAuthenticatedAction.id === 'official-live-projects-chrome-authenticated-2026-06-23',
    { actual: officialLiveProjectsChromeAuthenticatedAction.id },
  );
  check(
    'official-live-projects-chrome-authenticated.action.browser',
    officialLiveProjectsChromeAuthenticatedAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsChromeAuthenticatedAction.browser },
  );
  check(
    'official-live-projects-chrome-authenticated.action.source',
    officialLiveProjectsChromeAuthenticatedAction.source === 'official-live-shape-only',
    { actual: officialLiveProjectsChromeAuthenticatedAction.source },
  );
  check('official-live-projects-chrome-authenticated.action.route', officialLiveProjectsChromeAuthenticatedAction.route === '/projects', {
    actual: officialLiveProjectsChromeAuthenticatedAction.route,
  });
  check(
    'official-live-projects-chrome-authenticated.action.safety',
    officialLiveProjectsChromeAuthenticatedAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.browserStorageRead === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsChromeAuthenticatedAction.safety?.pathIdentifiersGeneralized === true,
    { actual: officialLiveProjectsChromeAuthenticatedAction.safety },
  );
  check('official-live-projects-chrome-authenticated.network.non-empty-shape', officialLiveProjectsChromeAuthenticatedNetwork.length >= 18, {
    actual: officialLiveProjectsChromeAuthenticatedNetwork.length,
  });
  check(
    'official-live-projects-chrome-authenticated.network.source-only',
    officialLiveProjectsChromeAuthenticatedNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-chrome-authenticated.network.no-body-or-header-values',
    officialLiveProjectsChromeAuthenticatedNetwork.every(
      (entry) =>
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData') &&
        entry.bodyPersisted === false &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false,
    ),
  );
  for (const [name, path] of [
    ['route-probe', '/projects'],
    ['app-start', '/edge-api/bootstrap/:organization_uuid/app_start'],
    ['sync-settings', '/api/organizations/:organization_uuid/sync/settings'],
    ['projects-legacy', '/api/organizations/:organization_uuid/projects'],
    ['projects-v2', '/api/organizations/:organization_uuid/projects_v2'],
    ['projects-count', '/api/organizations/:organization_uuid/projects/count'],
    ['experience-config', '/api/organizations/:organization_uuid/experiences/claude_web'],
  ]) {
    check(
      `official-live-projects-chrome-authenticated.network.${name}`,
      officialLiveProjectsChromeAuthenticatedNetwork.some((entry) => entry.origin === 'https://claude.ai' && entry.path === path && entry.status === 200),
      {
        actual: officialLiveProjectsChromeAuthenticatedNetwork.map((entry) => ({
          method: entry.method,
          path: entry.path,
          status: entry.status,
        })),
      },
    );
  }
  check(
    'official-live-projects-chrome-authenticated.network.query-keys.projects-v2',
    sameStringSet(
      officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects_v2')?.searchKeys,
      ['filter', 'is_archived', 'limit', 'offset', 'order_by', 'searchQuery'],
    ),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects_v2')?.searchKeys,
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.query-keys.app-start',
    sameStringSet(
      officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/edge-api/bootstrap/:organization_uuid/app_start')?.searchKeys,
      ['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm'],
    ),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/edge-api/bootstrap/:organization_uuid/app_start')?.searchKeys,
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.query-keys.legacy-starred',
    sameStringSet(
      officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects')?.searchKeys,
      ['include_harmony_projects', 'limit', 'starred'],
    ),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects')?.searchKeys,
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.query-keys.experience-locale',
    sameStringSet(
      officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/experiences/claude_web')?.searchKeys,
      ['locale'],
    ),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/experiences/claude_web')?.searchKeys,
    },
  );
  const officialAuthenticatedFetchRecords = officialLiveProjectsChromeAuthenticatedNetwork.filter(
    (entry) =>
      entry.origin === 'https://claude.ai' &&
      entry.resourceType === 'Fetch' &&
      (String(entry.path ?? '').startsWith('/api/') || String(entry.path ?? '').startsWith('/edge-api/')),
  );
  const officialProjectsAppManagedHeaderNames = [
    'anthropic-anonymous-id',
    'anthropic-client-platform',
    'anthropic-client-sha',
    'anthropic-client-version',
    'anthropic-device-id',
    'x-activity-session-id',
  ];
  check(
    'official-live-projects-chrome-authenticated.network.fetch-request-app-header-names',
    officialAuthenticatedFetchRecords.length >= 10 &&
      officialAuthenticatedFetchRecords.every((entry) =>
        officialProjectsAppManagedHeaderNames.every((headerName) => includesHeaderName(entry.requestHeaderNames, headerName)),
      ),
    {
      actual: officialAuthenticatedFetchRecords.map((entry) => ({
        path: entry.path,
        missing: officialProjectsAppManagedHeaderNames.filter((headerName) => !includesHeaderName(entry.requestHeaderNames, headerName)),
      })),
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.fetch-request-browser-header-names',
    officialAuthenticatedFetchRecords.every(
      (entry) =>
        includesHeaderName(entry.requestHeaderNames, 'Referer') &&
        includesHeaderName(entry.requestHeaderNames, 'User-Agent') &&
        includesHeaderName(entry.requestHeaderNames, 'sec-ch-ua') &&
        includesHeaderName(entry.requestHeaderNames, 'sec-ch-ua-platform'),
    ),
    {
      actual: officialAuthenticatedFetchRecords.map((entry) => ({
        path: entry.path,
        requestHeaderNames: entry.requestHeaderNames,
      })),
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.api-fetch-content-type-header-name',
    officialAuthenticatedFetchRecords
      .filter((entry) => String(entry.path ?? '').startsWith('/api/'))
      .every((entry) => includesHeaderName(entry.requestHeaderNames, 'content-type')),
    {
      actual: officialAuthenticatedFetchRecords
        .filter((entry) => String(entry.path ?? '').startsWith('/api/'))
        .map((entry) => ({ path: entry.path, requestHeaderNames: entry.requestHeaderNames })),
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.fetch-response-observability-header-names',
    officialAuthenticatedFetchRecords.every(
      (entry) => includesHeaderName(entry.responseHeaderNames, 'request-id') && includesHeaderName(entry.responseHeaderNames, 'x-robots-tag'),
    ),
    {
      actual: officialAuthenticatedFetchRecords.map((entry) => ({
        path: entry.path,
        responseHeaderNames: entry.responseHeaderNames,
      })),
    },
  );
  const officialProjectsDocumentRecord = officialLiveProjectsChromeAuthenticatedNetwork.find((entry) => entry.path === '/projects');
  check(
    'official-live-projects-chrome-authenticated.network.document-browser-only-header-names',
    officialProjectsDocumentRecord &&
      includesHeaderName(officialProjectsDocumentRecord.requestHeaderNames, 'Upgrade-Insecure-Requests') &&
      officialProjectsAppManagedHeaderNames.every((headerName) => !includesHeaderName(officialProjectsDocumentRecord.requestHeaderNames, headerName)),
    {
      actual: officialProjectsDocumentRecord?.requestHeaderNames,
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.cloudflare-challenge-redacted',
    officialLiveProjectsChromeAuthenticatedNetwork.some(
      (entry) => entry.method === 'GET' && entry.path === '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]' && entry.resourceType === 'Script',
    ) &&
      officialLiveProjectsChromeAuthenticatedNetwork.some(
        (entry) => entry.method === 'POST' && entry.path === '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]' && entry.resourceType === 'XHR',
      ),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork
        .filter((entry) => String(entry.path ?? '').includes('/cdn-cgi/challenge-platform/'))
        .map((entry) => ({ method: entry.method, path: entry.path, resourceType: entry.resourceType })),
    },
  );
  check(
    'official-live-projects-chrome-authenticated.network.generalized-identifiers',
    officialLiveProjectsChromeAuthenticatedNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsChromeAuthenticatedNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-chrome-authenticated.network.redacted-dynamic-paths',
    officialLiveProjectsChromeAuthenticatedNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-chrome-authenticated.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsChromeAuthenticatedNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsChromeAuthenticatedNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );
  check('official-live-projects-chrome-authenticated.dom.title', officialLiveProjectsChromeAuthenticatedDom.title === 'Projects - Claude', {
    actual: officialLiveProjectsChromeAuthenticatedDom.title,
  });
  check('official-live-projects-chrome-authenticated.dom.urlPath', officialLiveProjectsChromeAuthenticatedDom.urlPath === '/projects', {
    actual: officialLiveProjectsChromeAuthenticatedDom.urlPath,
  });
  check(
    'official-live-projects-chrome-authenticated.dom.safe-controls-only',
    officialAuthenticatedDomSafety(officialLiveProjectsChromeAuthenticatedDom).unsafeCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsChromeAuthenticatedDom).cjkCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsChromeAuthenticatedDom).emailCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsChromeAuthenticatedDom).chatUuidCount === 0,
    { actual: officialAuthenticatedDomSafety(officialLiveProjectsChromeAuthenticatedDom) },
  );
  check(
    'official-live-projects-chrome-authenticated.dom.projects-active-control',
    officialLiveProjectsChromeAuthenticatedDom.controls?.some(
      (control) => control.aria === 'Projects' && control.href === '/projects' && control.style?.backgroundColor === 'rgb(239, 238, 235)',
    ),
    { actual: officialLiveProjectsChromeAuthenticatedDom.controls?.find((control) => control.aria === 'Projects') },
  );
  check(
    'official-live-projects-chrome-authenticated.dom.search-projects-control',
    officialLiveProjectsChromeAuthenticatedDom.controls?.some(
      (control) => control.aria === 'Search projects' && control.role === 'searchbox' && control.placeholder === 'Search projects...',
    ),
    { actual: officialLiveProjectsChromeAuthenticatedDom.controls?.find((control) => control.aria === 'Search projects') },
  );
  check(
    'official-live-projects-chrome-authenticated.layout.main-anchors',
    officialLiveProjectsChromeAuthenticatedLayout.mainAnchors?.heading?.text === 'Projects' &&
      officialLiveProjectsChromeAuthenticatedLayout.mainAnchors?.newProjectButton?.text === 'New project' &&
      officialLiveProjectsChromeAuthenticatedLayout.mainAnchors?.searchInput?.aria === 'Search projects',
    { actual: officialLiveProjectsChromeAuthenticatedLayout.mainAnchors },
  );
}

function checkOfficialLiveProjectsChromeInteractionsEvidence() {
  check(
    'official-live-projects-chrome-interactions.action.id',
    officialLiveProjectsChromeInteractionsAction.id === 'official-live-projects-chrome-interactions-2026-06-23',
    { actual: officialLiveProjectsChromeInteractionsAction.id },
  );
  check(
    'official-live-projects-chrome-interactions.action.browser',
    officialLiveProjectsChromeInteractionsAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsChromeInteractionsAction.browser },
  );
  check(
    'official-live-projects-chrome-interactions.action.capture-mode',
    officialLiveProjectsChromeInteractionsAction.captureMode === 'authenticated-non-mutating-interaction-shape-only',
    { actual: officialLiveProjectsChromeInteractionsAction.captureMode },
  );
  check('official-live-projects-chrome-interactions.action.route', officialLiveProjectsChromeInteractionsAction.route === '/projects', {
    actual: officialLiveProjectsChromeInteractionsAction.route,
  });
  check(
    'official-live-projects-chrome-interactions.action.safety',
    officialLiveProjectsChromeInteractionsAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.browserStorageRead === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsChromeInteractionsAction.safety?.pathIdentifiersGeneralized === true &&
      officialLiveProjectsChromeInteractionsAction.safety?.mutatingOfficialRequestsSubmitted === false,
    { actual: officialLiveProjectsChromeInteractionsAction.safety },
  );

  check('official-live-projects-chrome-interactions.network.non-empty-shape', officialLiveProjectsChromeInteractionsNetwork.length >= 5, {
    actual: officialLiveProjectsChromeInteractionsNetwork.length,
  });
  check(
    'official-live-projects-chrome-interactions.network.source-only',
    officialLiveProjectsChromeInteractionsNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-chrome-interactions.network.no-body-or-header-values',
    officialLiveProjectsChromeInteractionsNetwork.every(
      (entry) =>
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData') &&
        entry.bodyPersisted === false &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false,
    ),
  );
  check(
    'official-live-projects-chrome-interactions.network.get-only',
    officialLiveProjectsChromeInteractionsNetwork.every((entry) => entry.method === 'GET' && entry.status === 200),
    { actual: officialLiveProjectsChromeInteractionsNetwork.map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })) },
  );

  const projectsV2Entries = officialLiveProjectsChromeInteractionsNetwork.filter((entry) => entry.path === '/api/organizations/:organization_uuid/projects_v2');
  const hasProjectsV2Query = (query) =>
    projectsV2Entries.some((entry) => Object.entries(query).every(([key, value]) => entry.query?.[key] === value));
  check(
    'official-live-projects-chrome-interactions.network.projects-v2-query-keys',
    projectsV2Entries.length >= 3 &&
      projectsV2Entries.every((entry) => sameStringSet(entry.searchKeys, ['filter', 'is_archived', 'limit', 'offset', 'order_by', 'searchQuery'])),
    { actual: projectsV2Entries.map((entry) => entry.searchKeys) },
  );
  check(
    'official-live-projects-chrome-interactions.network.date-created-query',
    hasProjectsV2Query({ filter: 'is_creator', is_archived: 'false', limit: '30', offset: '0', order_by: 'created_at', searchQuery: '' }),
    { actual: projectsV2Entries.map((entry) => entry.query) },
  );
  check(
    'official-live-projects-chrome-interactions.network.last-updated-query',
    hasProjectsV2Query({ filter: 'is_creator', is_archived: 'false', limit: '30', offset: '0', order_by: 'updated_at', searchQuery: '' }),
    { actual: projectsV2Entries.map((entry) => entry.query) },
  );
  check(
    'official-live-projects-chrome-interactions.network.search-query',
    hasProjectsV2Query({ filter: 'is_creator', is_archived: 'false', limit: '30', offset: '0', order_by: 'updated_at', searchQuery: 'research' }),
    { actual: projectsV2Entries.map((entry) => entry.query) },
  );
  check(
    'official-live-projects-chrome-interactions.network.count-and-starter-project',
    officialLiveProjectsChromeInteractionsNetwork.some((entry) => entry.path === '/api/organizations/:organization_uuid/projects/count') &&
      officialLiveProjectsChromeInteractionsNetwork.some((entry) => entry.path === '/api/organizations/:organization_uuid/starter_project'),
    { actual: officialLiveProjectsChromeInteractionsNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-chrome-interactions.network.generalized-identifiers',
    officialLiveProjectsChromeInteractionsNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsChromeInteractionsNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-chrome-interactions.network.redacted-dynamic-paths',
    officialLiveProjectsChromeInteractionsNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-chrome-interactions.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsChromeInteractionsNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsChromeInteractionsNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );

  const interactions = officialLiveProjectsChromeInteractionsDom.interactions ?? {};
  check(
    'official-live-projects-chrome-interactions.dom.snapshots',
    sameStringSet(Object.keys(interactions), [
      'base',
      'newProjectDialogEscapeClosed',
      'newProjectDialogOpen',
      'rowMenuEscapeClosed',
      'rowMenuOpen',
      'searchCleared',
      'searchResearch',
      'sortDateCreatedSelected',
      'sortLastUpdatedRestored',
      'sortMenuOpen',
    ]),
    { actual: Object.keys(interactions).sort() },
  );

  const controlsFor = (name) => interactions[name]?.controls ?? [];
  const textFor = (control) => String(control?.text ?? '').replace(/\s+/g, ' ').trim();
  const controlTextsFor = (name, predicate = () => true) => controlsFor(name).filter(predicate).map(textFor);
  const sortMenuItems = controlTextsFor('sortMenuOpen', (control) => control.role === 'menuitemradio');
  check(
    'official-live-projects-chrome-interactions.dom.sort-menu-options',
    sortMenuItems.some((text) => text.includes('Last updated')) &&
      sortMenuItems.some((text) => text === 'Date created') &&
      !sortMenuItems.some((text) => text === 'Name'),
    { actual: sortMenuItems },
  );
  check(
    'official-live-projects-chrome-interactions.dom.sort-selected-state',
    controlsFor('sortDateCreatedSelected').some(
      (control) =>
        control.aria === 'Sort projects' &&
        control.ariaExpanded === 'false' &&
        control.tag === 'button' &&
        textFor(control) === 'Date created',
    ) &&
      controlsFor('sortLastUpdatedRestored').some(
        (control) =>
          control.aria === 'Sort projects' &&
          control.ariaExpanded === 'false' &&
          control.tag === 'button' &&
          textFor(control) === 'Last updated',
      ),
  );

  const dialogText = [
    ...controlTextsFor('newProjectDialogOpen'),
    ...(interactions.newProjectDialogOpen?.headings ?? []).map((heading) => textFor(heading)),
    ...(interactions.newProjectDialogOpen?.dialogs ?? []).map((dialog) => textFor(dialog)),
    ...(interactions.newProjectDialogOpen?.inputs ?? []).map((input) => String(input?.placeholder ?? '').replace(/\s+/g, ' ').trim()),
  ].join(' ');
  check(
    'official-live-projects-chrome-interactions.dom.new-project-dialog-copy',
    ['Create a project', 'What are you working on?', 'What are you trying to achieve?', 'Cancel', 'Create project'].every((snippet) =>
      dialogText.includes(snippet),
    ),
  );
  const rowMenuItems = controlTextsFor('rowMenuOpen', (control) => control.role === 'menuitem');
  const rowMenuItemControls = controlsFor('rowMenuOpen').filter((control) => control.role === 'menuitem');
  const rowMenuOpenTrigger = controlsFor('rowMenuOpen').find(
    (control) => typeof control.aria === 'string' && control.aria.startsWith('More options for ') && control.ariaExpanded === 'true',
  );
  const rowMenuContainer = interactions.rowMenuOpen?.menus?.find((menu) => menu.role === 'menu');
  check(
    'official-live-projects-chrome-interactions.dom.row-menu-options',
    rowMenuItems.length === 4 &&
      Boolean(rowMenuOpenTrigger) &&
      rowMenuContainer?.rect?.h > 140 &&
      rowMenuContainer?.rect?.w > 120 &&
      rowMenuItemControls.every((control) => control.tag === 'div' && control.rect?.h === 32 && control.style?.borderRadius === '8px') &&
      rowMenuItemControls.at(-1)?.style?.color === 'rgb(142, 38, 38)',
    {
      actual: rowMenuItemControls.map((control) => ({
        role: control.role,
        tag: control.tag,
        rect: control.rect,
        color: control.style?.color,
      })),
    },
  );
  check(
    'official-live-projects-chrome-interactions.layout.anchors',
    officialLiveProjectsChromeInteractionsLayout.interactionAnchors?.sortMenu?.w > 140 &&
      officialLiveProjectsChromeInteractionsLayout.interactionAnchors?.newProjectDialog?.w > 500 &&
      officialLiveProjectsChromeInteractionsLayout.interactionAnchors?.rowMenu?.h > 140,
    { actual: officialLiveProjectsChromeInteractionsLayout.interactionAnchors },
  );
}

function checkOfficialLiveProjectsDetailChromeEvidence() {
  check(
    'official-live-projects-detail-chrome.action.id',
    officialLiveProjectsDetailChromeAction.id === 'official-live-projects-detail-chrome-2026-06-23',
    { actual: officialLiveProjectsDetailChromeAction.id },
  );
  check(
    'official-live-projects-detail-chrome.action.browser',
    officialLiveProjectsDetailChromeAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsDetailChromeAction.browser },
  );
  check(
    'official-live-projects-detail-chrome.action.capture-mode',
    officialLiveProjectsDetailChromeAction.captureMode === 'authenticated-project-detail-reload-shape-only',
    { actual: officialLiveProjectsDetailChromeAction.captureMode },
  );
  check('official-live-projects-detail-chrome.action.route', officialLiveProjectsDetailChromeAction.route === '/project/:project_uuid', {
    actual: officialLiveProjectsDetailChromeAction.route,
  });
  check(
    'official-live-projects-detail-chrome.action.safety',
    officialLiveProjectsDetailChromeAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.browserStorageRead === false &&
      officialLiveProjectsDetailChromeAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.pathIdentifiersGeneralized === true &&
      officialLiveProjectsDetailChromeAction.safety?.rawVisibleTextPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.screenshotPersisted === false &&
      officialLiveProjectsDetailChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted === false &&
      officialLiveProjectsDetailChromeAction.safety?.automaticOfficialSyncRequestObserved === true,
    { actual: officialLiveProjectsDetailChromeAction.safety },
  );

  check('official-live-projects-detail-chrome.network.non-empty-shape', officialLiveProjectsDetailChromeNetwork.length >= 40, {
    actual: officialLiveProjectsDetailChromeNetwork.length,
  });
  check(
    'official-live-projects-detail-chrome.network.source-only',
    officialLiveProjectsDetailChromeNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-detail-chrome.network.no-body-or-header-values',
    officialLiveProjectsDetailChromeNetwork.every(
      (entry) =>
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData') &&
        entry.bodyPersisted === false &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false,
    ),
  );
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.non-empty',
    officialLiveProjectsDetailChromeFocusedNetwork.length >= 10 &&
      officialLiveProjectsDetailChromeFocusedNetwork.every(
        (entry) =>
          entry.source === 'official-live-wire-shape' &&
          entry.bodyPersisted === false &&
          entry.credentialValuesPersisted === false &&
          entry.browserProfileDataPersisted === false &&
          entry.headerValuesPersisted === false &&
          !Object.hasOwn(entry, 'requestBody') &&
          !Object.hasOwn(entry, 'responseBody') &&
          !Object.hasOwn(entry, 'postData'),
      ),
    {
      actual: officialLiveProjectsDetailChromeFocusedNetwork.map((entry) => ({
        method: entry.method,
        path: entry.path,
        status: entry.status,
        source: entry.source,
      })),
    },
  );

  const focusedProjectsV2 = findOfficialFocusedShape({
    method: 'GET',
    path: '/api/organizations/:organization_uuid/projects_v2',
    searchKeys: ['filter', 'is_archived', 'limit', 'offset', 'order_by', 'searchQuery'],
  });
  const focusedCount = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/count' });
  const focusedDetail = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid' });
  const focusedAccounts = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/accounts' });
  const focusedPermissions = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/permissions' });
  const focusedKbStats = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/kb/stats' });
  const focusedDocs = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/docs' });
  const focusedConversations = findOfficialFocusedShape({
    method: 'GET',
    path: '/api/organizations/:organization_uuid/projects/:project_uuid/conversations_v2',
    searchKeys: ['limit', 'offset'],
  });
  const focusedSyncs = findOfficialFocusedShape({
    method: 'GET',
    path: '/api/organizations/:organization_uuid/projects/:project_uuid/syncs',
    searchKeys: ['calculate_size'],
  });
  const focusedFiles = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/files' });
  const focusedSyncTrigger = findOfficialFocusedShape({ method: 'POST', path: '/api/organizations/:organization_uuid/projects/:project_uuid/sync' });
  const focusedShares = findOfficialFocusedShape({ method: 'GET', path: '/api/organizations/:organization_uuid/shares' });
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.projects-v2',
    shapeHasObjectKeys(focusedProjectsV2?.responseBodyShape, ['data', 'pagination']) &&
      shapeChildHasArrayItems(focusedProjectsV2?.responseBodyShape, 'data', ['uuid', 'name', 'is_private', 'creator', 'permissions']) &&
      shapeChildHasObjectKeys(focusedProjectsV2?.responseBodyShape, 'pagination', ['limit', 'offset', 'total', 'has_more']),
    { actual: focusedProjectsV2?.responseBodyShape },
  );
  check('official-live-projects-detail-chrome.focused-wire-shape.count', shapeHasObjectKeys(focusedCount?.responseBodyShape, ['count']), {
    actual: focusedCount?.responseBodyShape,
  });
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.project-detail',
    shapeHasObjectKeys(focusedDetail?.responseBodyShape, [
      'uuid',
      'name',
      'description',
      'is_private',
      'creator',
      'is_starred',
      'permissions',
      'docs_count',
      'files_count',
      'prompt_template',
      'organization_role',
    ]),
    { actual: focusedDetail?.responseBodyShape },
  );
  check('official-live-projects-detail-chrome.focused-wire-shape.accounts', shapeHasArrayItems(focusedAccounts?.responseBodyShape, ['account', 'role']), {
    actual: focusedAccounts?.responseBodyShape,
  });
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.permissions',
    shapeHasObjectKeys(focusedPermissions?.responseBodyShape, ['permissions']),
    { actual: focusedPermissions?.responseBodyShape },
  );
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.kb-stats',
    shapeHasObjectKeys(focusedKbStats?.responseBodyShape, [
      'knowledge_size',
      'max_knowledge_size',
      'project_knowledge_search_threshold',
      'use_project_knowledge_search',
    ]),
    { actual: focusedKbStats?.responseBodyShape },
  );
  check('official-live-projects-detail-chrome.focused-wire-shape.docs-array', focusedDocs?.responseBodyShape?.type === 'array', {
    actual: focusedDocs?.responseBodyShape,
  });
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.conversations-v2',
    shapeHasObjectKeys(focusedConversations?.responseBodyShape, ['data', 'pagination']) &&
      shapeChildHasArrayItems(focusedConversations?.responseBodyShape, 'data', [
        'uuid',
        'name',
        'summary',
        'model',
        'project_uuid',
        'settings',
        'current_leaf_message_uuid',
        'is_temporary',
      ]) &&
      shapeChildHasObjectKeys(focusedConversations?.responseBodyShape, 'pagination', ['limit', 'offset', 'total', 'has_more']),
    { actual: focusedConversations?.responseBodyShape },
  );
  check('official-live-projects-detail-chrome.focused-wire-shape.syncs-array', focusedSyncs?.responseBodyShape?.type === 'array', {
    actual: focusedSyncs?.responseBodyShape,
  });
  check('official-live-projects-detail-chrome.focused-wire-shape.files', shapeHasArrayItems(focusedFiles?.responseBodyShape, ['uuid', 'file_uuid', 'file_name']), {
    actual: focusedFiles?.responseBodyShape,
  });
  check(
    'official-live-projects-detail-chrome.focused-wire-shape.sync-trigger',
    shapeHasObjectKeys(focusedSyncTrigger?.responseBodyShape, [
      'kb_resync_status',
      'conversation_backfill_triggered',
      'gdrive_resource_backfill_triggered',
    ]),
    { actual: focusedSyncTrigger?.responseBodyShape },
  );
  check('official-live-projects-detail-chrome.focused-wire-shape.organization-shares-array', focusedShares?.responseBodyShape?.type === 'array', {
    actual: focusedShares?.responseBodyShape,
  });
  for (const [name, expected] of [
    ['route-probe', { method: 'GET', path: '/project/:project_uuid' }],
    ['app-start', { method: 'GET', path: '/edge-api/bootstrap/:organization_uuid/app_start' }],
    ['sync-settings', { method: 'GET', path: '/api/organizations/:organization_uuid/sync/settings' }],
    ['legacy-starred-projects', { method: 'GET', path: '/api/organizations/:organization_uuid/projects' }],
    ['projects-v2-limit-one', { method: 'GET', path: '/api/organizations/:organization_uuid/projects_v2' }],
    ['project-detail', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid' }],
    ['project-accounts', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/accounts' }],
    ['project-permissions', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/permissions' }],
    ['project-kb-stats', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/kb/stats' }],
    ['project-conversations', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/conversations_v2' }],
    ['project-docs', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/docs' }],
    ['project-syncs', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/syncs' }],
    ['project-files', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/files' }],
    ['project-sync-trigger', { method: 'POST', path: '/api/organizations/:organization_uuid/projects/:project_uuid/sync' }],
    ['organization-shares', { method: 'GET', path: '/api/organizations/:organization_uuid/shares' }],
    ['github-auth', { method: 'GET', path: '/api/organizations/:organization_uuid/sync/github/auth' }],
    ['oauth-tokens', { method: 'GET', path: '/api/oauth/organizations/:organization_uuid/oauth_tokens' }],
    ['mcp-remote-servers', { method: 'GET', path: '/api/organizations/:organization_uuid/mcp/remote_servers' }],
  ]) {
    check(
      `official-live-projects-detail-chrome.network.${name}`,
      officialLiveProjectsDetailChromeNetwork.some(
        (entry) => entry.origin === 'https://claude.ai' && entry.method === expected.method && entry.path === expected.path && entry.status >= 200 && entry.status < 300,
      ),
      {
        actual: officialLiveProjectsDetailChromeNetwork.map((entry) => ({
          method: entry.method,
          path: entry.path,
          status: entry.status,
        })),
      },
    );
  }

  const appStart = officialLiveProjectsDetailChromeNetwork.find((entry) => entry.path === '/edge-api/bootstrap/:organization_uuid/app_start');
  const legacyProjects = officialLiveProjectsDetailChromeNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects');
  const projectsV2 = officialLiveProjectsDetailChromeNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects_v2');
  const syncs = officialLiveProjectsDetailChromeNetwork.find((entry) => entry.path === '/api/organizations/:organization_uuid/projects/:project_uuid/syncs');
  const oauthTokens = officialLiveProjectsDetailChromeNetwork.find((entry) => entry.path === '/api/oauth/organizations/:organization_uuid/oauth_tokens');
  check(
    'official-live-projects-detail-chrome.network.query-keys.app-start',
    sameStringSet(appStart?.searchKeys, ['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm']) &&
      appStart?.query?.growthbook_format === 'sdk' &&
      appStart?.query?.include_system_prompts === 'false' &&
      appStart?.query?.statsig_hashing_algorithm === 'djb2',
    { actual: { searchKeys: appStart?.searchKeys, query: appStart?.query } },
  );
  check(
    'official-live-projects-detail-chrome.network.query-keys.legacy-starred-projects',
    sameStringSet(legacyProjects?.searchKeys, ['include_harmony_projects', 'limit', 'starred']) &&
      legacyProjects?.query?.include_harmony_projects === 'true' &&
      legacyProjects?.query?.limit === '30' &&
      legacyProjects?.query?.starred === 'true',
    { actual: { searchKeys: legacyProjects?.searchKeys, query: legacyProjects?.query } },
  );
  check(
    'official-live-projects-detail-chrome.network.query-keys.projects-v2',
    sameStringSet(projectsV2?.searchKeys, ['limit', 'offset']) && projectsV2?.query?.limit === '1' && projectsV2?.query?.offset === '0',
    { actual: { searchKeys: projectsV2?.searchKeys, query: projectsV2?.query } },
  );
  check(
    'official-live-projects-detail-chrome.network.query-keys.syncs',
    sameStringSet(syncs?.searchKeys, ['calculate_size']) && syncs?.query?.calculate_size === 'false',
    { actual: { searchKeys: syncs?.searchKeys, query: syncs?.query } },
  );
  check(
    'official-live-projects-detail-chrome.network.query-keys.oauth',
    sameStringSet(oauthTokens?.searchKeys, ['application_slug']) && typeof oauthTokens?.query?.application_slug === 'string',
    { actual: { searchKeys: oauthTokens?.searchKeys, query: oauthTokens?.query } },
  );
  check(
    'official-live-projects-detail-chrome.network.generalized-identifiers',
    officialLiveProjectsDetailChromeNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsDetailChromeNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-detail-chrome.network.redacted-dynamic-paths',
    officialLiveProjectsDetailChromeNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-detail-chrome.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsDetailChromeNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsDetailChromeNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );

  check('official-live-projects-detail-chrome.dom.title', officialLiveProjectsDetailChromeDom.title === 'Claude', {
    actual: officialLiveProjectsDetailChromeDom.title,
  });
  check('official-live-projects-detail-chrome.dom.urlPath', officialLiveProjectsDetailChromeDom.urlPath === '/project/:project_uuid', {
    actual: officialLiveProjectsDetailChromeDom.urlPath,
  });
  check(
    'official-live-projects-detail-chrome.dom.safe-controls-only',
    officialAuthenticatedDomSafety(officialLiveProjectsDetailChromeDom).unsafeCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailChromeDom).cjkCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailChromeDom).emailCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailChromeDom).chatUuidCount === 0,
    { actual: officialAuthenticatedDomSafety(officialLiveProjectsDetailChromeDom) },
  );
  check(
    'official-live-projects-detail-chrome.dom.sidebar-projects-control',
    officialLiveProjectsDetailChromeDom.controls?.some(
      (control) => control.aria === 'Projects' && control.hrefShape === '/projects' && control.tag === 'a',
    ),
    { actual: officialLiveProjectsDetailChromeDom.controls?.find((control) => control.aria === 'Projects') },
  );
  check(
    'official-live-projects-detail-chrome.layout.detail-anchors',
    officialLiveProjectsDetailChromeLayout.detailAnchors?.projectTitle?.rect?.w > 100 &&
      officialLiveProjectsDetailChromeLayout.detailAnchors?.sidebarProjectsLink?.text === 'Projects' &&
      officialLiveProjectsDetailChromeLayout.screenshotPersisted === false,
    { actual: officialLiveProjectsDetailChromeLayout.detailAnchors },
  );
}

function checkOfficialLiveProjectsDetailInteractionsChromeEvidence() {
  check(
    'official-live-projects-detail-interactions-chrome.action.id',
    officialLiveProjectsDetailInteractionsChromeAction.id === 'official-live-projects-detail-interactions-chrome-2026-06-23',
    { actual: officialLiveProjectsDetailInteractionsChromeAction.id },
  );
  check(
    'official-live-projects-detail-interactions-chrome.action.browser',
    officialLiveProjectsDetailInteractionsChromeAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsDetailInteractionsChromeAction.browser },
  );
  check(
    'official-live-projects-detail-interactions-chrome.action.capture-mode',
    officialLiveProjectsDetailInteractionsChromeAction.captureMode === 'authenticated-project-detail-non-mutating-interactions-shape-only',
    { actual: officialLiveProjectsDetailInteractionsChromeAction.captureMode },
  );
  check(
    'official-live-projects-detail-interactions-chrome.action.route',
    officialLiveProjectsDetailInteractionsChromeAction.route === '/project/:project_uuid',
    { actual: officialLiveProjectsDetailInteractionsChromeAction.route },
  );
  check(
    'official-live-projects-detail-interactions-chrome.action.safety',
    officialLiveProjectsDetailInteractionsChromeAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.browserStorageRead === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.pathIdentifiersGeneralized === true &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.rawVisibleTextPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.screenshotPersisted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.officialEditSaveSubmitted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.officialInstructionsSaveSubmitted === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.officialArchiveConfirmed === false &&
      officialLiveProjectsDetailInteractionsChromeAction.safety?.officialDeleteConfirmed === false,
    { actual: officialLiveProjectsDetailInteractionsChromeAction.safety },
  );

  check(
    'official-live-projects-detail-interactions-chrome.network.non-empty-shape',
    officialLiveProjectsDetailInteractionsChromeNetwork.length >= 100,
    { actual: officialLiveProjectsDetailInteractionsChromeNetwork.length },
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.source-only',
    officialLiveProjectsDetailInteractionsChromeNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.no-body-or-header-values',
    officialLiveProjectsDetailInteractionsChromeNetwork.every(
      (entry) =>
        entry.headerValuesPersisted === false &&
        entry.bodyOmitted === true &&
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData'),
    ),
  );
  const interactionMutatingRequests = officialLiveProjectsDetailInteractionsChromeNetwork.filter(
    (entry) => entry.phase === 'request' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(entry.method),
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.only-automatic-posts',
    interactionMutatingRequests.length === 2 &&
      interactionMutatingRequests.some(
        (entry) => entry.method === 'POST' && entry.path === '/api/organizations/:organization_uuid/notification/channels',
      ) &&
      interactionMutatingRequests.some(
        (entry) => entry.method === 'POST' && entry.path === '/api/organizations/:organization_uuid/projects/:project_uuid/sync',
      ),
    { actual: interactionMutatingRequests.map((entry) => ({ method: entry.method, path: entry.path, hasPostData: entry.hasPostData })) },
  );
  for (const [name, expected] of [
    ['project-detail', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid' }],
    ['project-accounts', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/accounts' }],
    ['project-permissions', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/permissions' }],
    ['project-kb-stats', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/kb/stats' }],
    ['project-conversations', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/conversations_v2' }],
    ['project-docs', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/docs' }],
    ['project-syncs', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/syncs' }],
    ['project-files', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid/files' }],
    ['project-sync-trigger', { method: 'POST', path: '/api/organizations/:organization_uuid/projects/:project_uuid/sync' }],
    ['notification-channels', { method: 'POST', path: '/api/organizations/:organization_uuid/notification/channels' }],
  ]) {
    check(
      `official-live-projects-detail-interactions-chrome.network.${name}`,
      officialLiveProjectsDetailInteractionsChromeNetwork.some(
        (entry) =>
          entry.path === expected.path &&
          entry.method === expected.method &&
          (entry.phase === 'request' || (entry.status >= 200 && entry.status < 300)),
      ),
      {
        actual: officialLiveProjectsDetailInteractionsChromeNetwork.map((entry) => ({
          phase: entry.phase,
          method: entry.method,
          path: entry.path,
          status: entry.status,
        })),
      },
    );
  }
  check(
    'official-live-projects-detail-interactions-chrome.network.generalized-identifiers',
    officialLiveProjectsDetailInteractionsChromeNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsDetailInteractionsChromeNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.redacted-dynamic-paths',
    officialLiveProjectsDetailInteractionsChromeNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.no-cloudflare-challenge-paths',
    officialLiveProjectsDetailInteractionsChromeNetwork.every((entry) => !String(entry.path ?? '').startsWith('/cdn-cgi/')),
  );
  check(
    'official-live-projects-detail-interactions-chrome.network.no-unsafe-account-boundary-paths',
    officialLiveProjectsDetailInteractionsChromeNetwork.every((entry) => !isUnsafeOfficialLivePath(entry.path)),
    {
      actual: officialLiveProjectsDetailInteractionsChromeNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );

  check('official-live-projects-detail-interactions-chrome.dom.title', officialLiveProjectsDetailInteractionsChromeDom.title === 'Claude', {
    actual: officialLiveProjectsDetailInteractionsChromeDom.title,
  });
  check(
    'official-live-projects-detail-interactions-chrome.dom.urlPath',
    officialLiveProjectsDetailInteractionsChromeDom.urlPath === '/project/:project_uuid',
    { actual: officialLiveProjectsDetailInteractionsChromeDom.urlPath },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.safe-controls-only',
    officialAuthenticatedDomSafety(officialLiveProjectsDetailInteractionsChromeDom).unsafeCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailInteractionsChromeDom).cjkCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailInteractionsChromeDom).emailCount === 0 &&
      officialAuthenticatedDomSafety(officialLiveProjectsDetailInteractionsChromeDom).chatUuidCount === 0,
    { actual: officialAuthenticatedDomSafety(officialLiveProjectsDetailInteractionsChromeDom) },
  );
  const states = officialLiveProjectsDetailInteractionsChromeDom.states ?? {};
  check(
    'official-live-projects-detail-interactions-chrome.dom.action-menu-order',
    JSON.stringify(states.actionMenu?.observedOrder) === JSON.stringify(['Edit details', 'Archive', 'Delete']),
    { actual: states.actionMenu?.observedOrder },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.edit-dialog',
    states.editDetailsDialog?.present === true &&
      states.editDetailsDialog?.saved === false &&
      states.editDetailsDialog?.visibleFields?.some((field) => field.tag === 'input' && field.valueRedacted === true) &&
      states.editDetailsDialog?.visibleFields?.some((field) => field.tag === 'textarea') &&
      states.editDetailsDialog?.buttons?.some((button) => button.text === 'Cancel') &&
      states.editDetailsDialog?.buttons?.some((button) => button.text === 'Save'),
    { actual: states.editDetailsDialog },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.archive-confirm-no-submit',
    states.archiveConfirm?.present === true &&
      states.archiveConfirm?.confirmed === false &&
      states.archiveConfirm?.title === 'Archive project' &&
      states.archiveConfirm?.bodyTemplate === 'Are you sure you want to archive [redacted official visible text]?' &&
      states.archiveConfirm?.buttons?.some((button) => button.text === 'Cancel') &&
      states.archiveConfirm?.buttons?.some((button) => button.text === 'Archive'),
    { actual: states.archiveConfirm },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.delete-confirm-no-submit',
    states.deleteConfirm?.present === true &&
      states.deleteConfirm?.confirmed === false &&
      states.deleteConfirm?.title === 'Delete project' &&
      states.deleteConfirm?.bodyTemplate === 'Are you sure you want to delete [redacted official visible text]?' &&
      states.deleteConfirm?.buttons?.some((button) => button.text === 'Cancel') &&
      states.deleteConfirm?.buttons?.some((button) => button.text === 'Delete'),
    { actual: states.deleteConfirm },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.instructions-dialog-no-submit',
    states.instructionsDialog?.present === true &&
      states.instructionsDialog?.saved === false &&
      states.instructionsDialog?.fields?.some((field) => field.tag === 'textarea' && field.rect?.w > 650 && field.rect?.h > 300) &&
      states.instructionsDialog?.buttons?.some((button) => button.text === 'Cancel'),
    { actual: states.instructionsDialog },
  );
  check(
    'official-live-projects-detail-interactions-chrome.dom.add-files-entrypoint',
    states.addFilesEntrypoint?.entrypointObserved === true &&
      states.addFilesEntrypoint?.submittedUploadOrConnector === false &&
      states.addFilesEntrypoint?.entrypoint?.aria === 'Add files',
    { actual: states.addFilesEntrypoint },
  );
  const anchors = officialLiveProjectsDetailInteractionsChromeLayout.anchors ?? {};
  check(
    'official-live-projects-detail-interactions-chrome.layout.anchors',
    officialLiveProjectsDetailInteractionsChromeLayout.viewport?.width === 1707 &&
      officialLiveProjectsDetailInteractionsChromeLayout.viewport?.height === 932 &&
      anchors.actionMenu?.menu?.rect?.w === 129.8 &&
      anchors.actionMenu?.items?.at(-1)?.style?.color === 'rgb(142, 38, 38)' &&
      anchors.editDetailsDialog?.dialog?.rect?.w === 509.6 &&
      anchors.instructionsDialog?.dialog?.rect?.w === 705.6 &&
      officialLiveProjectsDetailInteractionsChromeLayout.screenshotPersisted === false,
    { actual: anchors },
  );
}

function checkOfficialLiveProjectsDetailModelMenuChromeEvidence() {
  check(
    'official-live-projects-detail-model-menu-chrome.action.id',
    officialLiveProjectsDetailModelMenuChromeAction.id === 'official-live-projects-detail-model-menu-chrome-2026-06-24',
    { actual: officialLiveProjectsDetailModelMenuChromeAction.id },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.action.browser',
    officialLiveProjectsDetailModelMenuChromeAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsDetailModelMenuChromeAction.browser },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.action.capture-mode',
    officialLiveProjectsDetailModelMenuChromeAction.captureMode === 'authenticated-project-detail-model-menu-shape-only',
    { actual: officialLiveProjectsDetailModelMenuChromeAction.captureMode },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.action.route-origin',
    officialLiveProjectsDetailModelMenuChromeAction.route === '/project/:project_uuid' &&
      officialLiveProjectsDetailModelMenuChromeAction.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailModelMenuChromeAction.officialClaudeAi === true,
    {
      actual: {
        route: officialLiveProjectsDetailModelMenuChromeAction.route,
        origin: officialLiveProjectsDetailModelMenuChromeAction.origin,
        officialClaudeAi: officialLiveProjectsDetailModelMenuChromeAction.officialClaudeAi,
      },
    },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.action.safety',
    officialLiveProjectsDetailModelMenuChromeAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.browserStorageRead === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.pathIdentifiersGeneralized === true &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.rawProjectTitlePersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.rawProjectIdentifierPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.rawVisibleProjectTextPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.rawPromptOrResponsePersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.screenshotPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted === false &&
      officialLiveProjectsDetailModelMenuChromeAction.safety?.officialModelSelectionSubmitted === false,
    { actual: officialLiveProjectsDetailModelMenuChromeAction.safety },
  );

  check(
    'official-live-projects-detail-model-menu-chrome.network.non-empty-shape',
    officialLiveProjectsDetailModelMenuChromeNetwork.length >= 40,
    { actual: officialLiveProjectsDetailModelMenuChromeNetwork.length },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.network.source-only',
    officialLiveProjectsDetailModelMenuChromeNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-detail-model-menu-chrome.network.no-body-or-header-values',
    officialLiveProjectsDetailModelMenuChromeNetwork.every(
      (entry) =>
        entry.headerValuesPersisted === false &&
        entry.bodyPersisted === false &&
        entry.bodyOmitted === true &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false &&
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData'),
    ),
  );
  check(
    'official-live-projects-detail-model-menu-chrome.network.generalized-identifiers',
    officialLiveProjectsDetailModelMenuChromeNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsDetailModelMenuChromeNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.network.redacted-dynamic-paths',
    officialLiveProjectsDetailModelMenuChromeNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-detail-model-menu-chrome.network.no-unsafe-mutating-boundary-paths',
    officialLiveProjectsDetailModelMenuChromeNetwork.every(
      (entry) => !isUnsafeOfficialLivePath(entry.path) || isAllowedOfficialModelMenuStartupRead(entry),
    ),
    {
      actual: officialLiveProjectsDetailModelMenuChromeNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path) && !isAllowedOfficialModelMenuStartupRead(entry))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );
  for (const [name, expected] of [
    ['route-html', { method: 'GET', path: '/project/:project_uuid' }],
    ['app-start', { method: 'GET', path: '/edge-api/bootstrap/:uuid/app_start' }],
    ['project-detail', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid' }],
    ['sync-settings', { method: 'GET', path: '/api/organizations/:organization_uuid/sync/settings' }],
    ['memory-settings', { method: 'GET', path: '/api/organizations/:organization_uuid/memory/settings' }],
    ['notification-channels', { method: 'POST', path: '/api/organizations/:organization_uuid/notification/channels' }],
  ]) {
    check(
      `official-live-projects-detail-model-menu-chrome.network.${name}`,
      officialLiveProjectsDetailModelMenuChromeNetwork.some(
        (entry) =>
          entry.path === expected.path &&
          entry.method === expected.method &&
          (entry.phase === 'request' || (entry.status >= 200 && entry.status < 300)),
      ),
      {
        actual: officialLiveProjectsDetailModelMenuChromeNetwork.map((entry) => ({
          phase: entry.phase,
          method: entry.method,
          path: entry.path,
          status: entry.status,
        })),
      },
    );
  }

  const menuItems = officialLiveProjectsDetailModelMenuChromeDom.menuItems ?? [];
  const itemTexts = menuItems.map((item) => String(item.text ?? '').replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, ''));
  check(
    'official-live-projects-detail-model-menu-chrome.dom.safe-origin',
    officialLiveProjectsDetailModelMenuChromeDom.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailModelMenuChromeDom.officialClaudeAi === true &&
      officialLiveProjectsDetailModelMenuChromeDom.urlPathShape === '/project/:project_uuid' &&
      officialLiveProjectsDetailModelMenuChromeDom.screenshotPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeDom.rawProjectTitlePersisted === false &&
      officialLiveProjectsDetailModelMenuChromeDom.rawProjectIdentifierPersisted === false &&
      officialLiveProjectsDetailModelMenuChromeDom.rawVisibleProjectTextPersisted === false,
    {
      actual: {
        origin: officialLiveProjectsDetailModelMenuChromeDom.origin,
        officialClaudeAi: officialLiveProjectsDetailModelMenuChromeDom.officialClaudeAi,
        urlPathShape: officialLiveProjectsDetailModelMenuChromeDom.urlPathShape,
        screenshotPersisted: officialLiveProjectsDetailModelMenuChromeDom.screenshotPersisted,
      },
    },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.dom.model-button',
    officialLiveProjectsDetailModelMenuChromeDom.modelButton?.aria === 'Model: Opus 4.8 Max' &&
      officialLiveProjectsDetailModelMenuChromeDom.modelButton?.ariaExpanded === 'true' &&
      officialLiveProjectsDetailModelMenuChromeDom.modelButton?.rect?.w === 128.32 &&
      officialLiveProjectsDetailModelMenuChromeDom.modelButton?.rect?.h === 32,
    { actual: officialLiveProjectsDetailModelMenuChromeDom.modelButton },
  );
  check(
    'official-live-projects-detail-model-menu-chrome.dom.menu-items',
    menuItems.length === 6 &&
      JSON.stringify(menuItems.map((item) => item.role)) ===
        JSON.stringify(['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitem', 'menuitem']) &&
      JSON.stringify(menuItems.map((item) => item.ariaChecked ?? null)) === JSON.stringify(['false', 'true', 'false', 'false', null, null]) &&
      JSON.stringify(menuItems.map((item) => item.ariaDisabled ?? null)) === JSON.stringify(['true', null, null, null, null, null]) &&
      itemTexts[0]?.includes('Fable5CurrentlyunavailableForyourtoughestchallenges') &&
      itemTexts[1]?.includes('Opus4.8Forcomplextasks') &&
      itemTexts[2]?.includes('Sonnet4.6Mostefficientforeverydaytasks') &&
      itemTexts[3]?.includes('Haiku4.5Fastestforquickanswers') &&
      itemTexts[4]?.includes('EffortMax') &&
      itemTexts[5]?.includes('Moremodels'),
    {
      actual: menuItems.map((item) => ({
        text: item.text,
        role: item.role,
        ariaChecked: item.ariaChecked ?? null,
        ariaDisabled: item.ariaDisabled ?? null,
      })),
    },
  );
  const anchors = officialLiveProjectsDetailModelMenuChromeLayout.anchors ?? {};
  check(
    'official-live-projects-detail-model-menu-chrome.layout.anchors',
    officialLiveProjectsDetailModelMenuChromeLayout.viewport?.width === 1707 &&
      officialLiveProjectsDetailModelMenuChromeLayout.viewport?.height === 876 &&
      officialLiveProjectsDetailModelMenuChromeLayout.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailModelMenuChromeLayout.officialClaudeAi === true &&
      officialLiveProjectsDetailModelMenuChromeLayout.screenshotPersisted === false &&
      anchors.modelButton?.w === 128.32 &&
      anchors.modelMenu?.w === 269.84 &&
      anchors.menuItems?.length === 6,
    { actual: officialLiveProjectsDetailModelMenuChromeLayout },
  );
}

function checkOfficialLiveProjectsDetailEffortMenuChromeEvidence() {
  check(
    'official-live-projects-detail-effort-menu-chrome.action.id',
    officialLiveProjectsDetailEffortMenuChromeAction.id === 'official-live-projects-detail-effort-menu-chrome-2026-06-24',
    { actual: officialLiveProjectsDetailEffortMenuChromeAction.id },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.action.browser',
    officialLiveProjectsDetailEffortMenuChromeAction.browser === 'google-chrome-extension',
    { actual: officialLiveProjectsDetailEffortMenuChromeAction.browser },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.action.capture-mode',
    officialLiveProjectsDetailEffortMenuChromeAction.captureMode === 'authenticated-project-detail-effort-submenu-shape-only',
    { actual: officialLiveProjectsDetailEffortMenuChromeAction.captureMode },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.action.route-origin',
    officialLiveProjectsDetailEffortMenuChromeAction.route === '/project/:project_uuid' &&
      officialLiveProjectsDetailEffortMenuChromeAction.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailEffortMenuChromeAction.officialClaudeAi === true,
    {
      actual: {
        route: officialLiveProjectsDetailEffortMenuChromeAction.route,
        origin: officialLiveProjectsDetailEffortMenuChromeAction.origin,
        officialClaudeAi: officialLiveProjectsDetailEffortMenuChromeAction.officialClaudeAi,
      },
    },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.action.safety',
    officialLiveProjectsDetailEffortMenuChromeAction.safety?.credentialValuesPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.browserProfileDataPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.requestBodiesPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.responseBodiesPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.headerValuesPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.browserStorageRead === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.cloudflareDynamicValuesPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.pathIdentifiersGeneralized === true &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.rawProjectTitlePersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.rawProjectIdentifierPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.rawVisibleProjectTextPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.rawPromptOrResponsePersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.screenshotPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.userInitiatedMutatingOfficialRequestsSubmitted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.officialModelSelectionSubmitted === false &&
      officialLiveProjectsDetailEffortMenuChromeAction.safety?.officialEffortSelectionSubmitted === false,
    { actual: officialLiveProjectsDetailEffortMenuChromeAction.safety },
  );

  check(
    'official-live-projects-detail-effort-menu-chrome.network.non-empty-shape',
    officialLiveProjectsDetailEffortMenuChromeNetwork.length >= 40,
    { actual: officialLiveProjectsDetailEffortMenuChromeNetwork.length },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.source-only',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((entry) => entry.source === 'official-live-shape-only'),
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.no-body-or-header-values',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every(
      (entry) =>
        entry.headerValuesPersisted === false &&
        entry.bodyPersisted === false &&
        entry.bodyOmitted === true &&
        entry.credentialValuesPersisted === false &&
        entry.browserProfileDataPersisted === false &&
        !Object.hasOwn(entry, 'requestHeaders') &&
        !Object.hasOwn(entry, 'responseHeaders') &&
        !Object.hasOwn(entry, 'headers') &&
        !Object.hasOwn(entry, 'requestBody') &&
        !Object.hasOwn(entry, 'responseBody') &&
        !Object.hasOwn(entry, 'postData'),
    ),
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.generalized-identifiers',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((entry) => !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(entry.path ?? ''))),
    { actual: officialLiveProjectsDetailEffortMenuChromeNetwork.map((entry) => entry.path) },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.no-cloudflare-dynamic-paths',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((entry) => !String(entry.path ?? '').startsWith('/cdn-cgi/')),
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.redacted-dynamic-paths',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every((entry) => !/[A-Za-z0-9_-]{80,}/.test(String(entry.path ?? ''))),
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.network.no-unsafe-mutating-boundary-paths',
    officialLiveProjectsDetailEffortMenuChromeNetwork.every(
      (entry) => !isUnsafeOfficialLivePath(entry.path) || isAllowedOfficialModelMenuStartupRead(entry),
    ),
    {
      actual: officialLiveProjectsDetailEffortMenuChromeNetwork
        .filter((entry) => isUnsafeOfficialLivePath(entry.path) && !isAllowedOfficialModelMenuStartupRead(entry))
        .map((entry) => ({ method: entry.method, path: entry.path, status: entry.status })),
    },
  );
  for (const [name, expected] of [
    ['route-html', { method: 'GET', path: '/project/:project_uuid' }],
    ['app-start', { method: 'GET', path: '/edge-api/bootstrap/:uuid/app_start' }],
    ['project-detail', { method: 'GET', path: '/api/organizations/:organization_uuid/projects/:project_uuid' }],
    ['sync-settings', { method: 'GET', path: '/api/organizations/:organization_uuid/sync/settings' }],
    ['notification-channels', { method: 'POST', path: '/api/organizations/:organization_uuid/notification/channels' }],
  ]) {
    check(
      `official-live-projects-detail-effort-menu-chrome.network.${name}`,
      officialLiveProjectsDetailEffortMenuChromeNetwork.some(
        (entry) =>
          entry.path === expected.path &&
          entry.method === expected.method &&
          (entry.phase === 'request' || (entry.status >= 200 && entry.status < 300)),
      ),
      {
        actual: officialLiveProjectsDetailEffortMenuChromeNetwork.map((entry) => ({
          phase: entry.phase,
          method: entry.method,
          path: entry.path,
          status: entry.status,
        })),
      },
    );
  }

  const primaryItems = officialLiveProjectsDetailEffortMenuChromeDom.primaryMenuItems ?? [];
  const effortItems = officialLiveProjectsDetailEffortMenuChromeDom.effortSubmenuItems ?? [];
  const normalizeMenuText = (text) => String(text ?? '').replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, '');
  check(
    'official-live-projects-detail-effort-menu-chrome.dom.safe-origin',
    officialLiveProjectsDetailEffortMenuChromeDom.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailEffortMenuChromeDom.officialClaudeAi === true &&
      officialLiveProjectsDetailEffortMenuChromeDom.urlPathShape === '/project/:project_uuid' &&
      officialLiveProjectsDetailEffortMenuChromeDom.screenshotPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeDom.rawProjectTitlePersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeDom.rawProjectIdentifierPersisted === false &&
      officialLiveProjectsDetailEffortMenuChromeDom.rawVisibleProjectTextPersisted === false,
    { actual: pick(officialLiveProjectsDetailEffortMenuChromeDom, ['origin', 'officialClaudeAi', 'urlPathShape', 'screenshotPersisted']) },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.dom.primary-menu',
    primaryItems.length === 6 &&
      primaryItems[4]?.ariaExpanded === 'true' &&
      primaryItems[5]?.ariaExpanded === 'false' &&
      normalizeMenuText(primaryItems[4]?.text) === 'EffortMax' &&
      normalizeMenuText(primaryItems[5]?.text) === 'Moremodels',
    { actual: primaryItems.map((item) => pick(item, ['text', 'role', 'ariaChecked', 'ariaExpanded'])) },
  );
  check(
    'official-live-projects-detail-effort-menu-chrome.dom.effort-menu-items',
    effortItems.length === 6 &&
      JSON.stringify(effortItems.map((item) => item.role)) ===
        JSON.stringify(['menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitemradio', 'menuitem']) &&
      JSON.stringify(effortItems.map((item) => item.ariaChecked ?? null)) ===
        JSON.stringify(['false', 'false', 'false', 'false', 'true', null]) &&
      normalizeMenuText(effortItems[0]?.text) === 'Low' &&
      normalizeMenuText(effortItems[1]?.text) === 'Medium' &&
      normalizeMenuText(effortItems[2]?.text) === 'HighDefault' &&
      normalizeMenuText(effortItems[3]?.text) === 'Extra' &&
      normalizeMenuText(effortItems[4]?.text) === 'Max' &&
      normalizeMenuText(effortItems[5]?.text) === 'ThinkingCanthinkformorecomplextasks',
    { actual: effortItems.map((item) => pick(item, ['text', 'role', 'ariaChecked', 'rect'])) },
  );
  const anchors = officialLiveProjectsDetailEffortMenuChromeLayout.anchors ?? {};
  check(
    'official-live-projects-detail-effort-menu-chrome.layout.anchors',
    officialLiveProjectsDetailEffortMenuChromeLayout.viewport?.width === 1707 &&
      officialLiveProjectsDetailEffortMenuChromeLayout.viewport?.height === 876 &&
      officialLiveProjectsDetailEffortMenuChromeLayout.origin === 'official-claude-ai' &&
      officialLiveProjectsDetailEffortMenuChromeLayout.officialClaudeAi === true &&
      officialLiveProjectsDetailEffortMenuChromeLayout.screenshotPersisted === false &&
      anchors.primaryMenu?.w === 269.84 &&
      anchors.effortSubmenu?.w === 320 &&
      anchors.effortSubmenuItems?.length === 6,
    { actual: officialLiveProjectsDetailEffortMenuChromeLayout },
  );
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

function check(id, ok, details = {}) {
  checks.push({
    id,
    ok: Boolean(ok),
    ...details,
  });
}

function pick(value, keys) {
  if (!value || typeof value !== 'object') return null;
  return Object.fromEntries(keys.map((key) => [key, value[key]]));
}

function findNetworkEntry(entries, options) {
  return entries.find((entry) => networkEntryMatches(entry, options));
}

function findNetworkEntryAfter(entries, marker, options) {
  const markerIndex = entries.indexOf(marker);
  if (markerIndex === -1) return undefined;
  return entries.slice(markerIndex + 1).find((entry) => networkEntryMatches(entry, options));
}

function findLastNetworkEntry(entries, options) {
  return [...entries].reverse().find((entry) => networkEntryMatches(entry, options));
}

function officialStarredProjectsMatcher() {
  return {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects?', 'include_harmony_projects=true', 'starred=true'],
    pathExcludes: ['include_counts=true'],
  };
}

function officialIndexFanoutAfter(marker) {
  return {
    creatorProjects: findNetworkEntryAfter(projectsNetwork, marker, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects?', 'include_harmony_projects=true', 'limit=200', 'creator_filter=is_creator'],
      pathExcludes: ['creator_filter=is_not_creator'],
    }),
    nonCreatorProjects: findNetworkEntryAfter(projectsNetwork, marker, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects?', 'include_harmony_projects=true', 'limit=200', 'creator_filter=is_not_creator'],
    }),
    projectsV2LimitOne: findNetworkEntryAfter(projectsNetwork, marker, {
      method: 'GET',
      status: 200,
      pathIncludes: ['/projects_v2?', 'limit=1', 'offset=0'],
    }),
  };
}

function networkEntryMatches(entry, options) {
  if (!entry) return false;
  if (options.method && entry.method !== options.method) return false;
  if (options.status !== undefined && entry.status !== options.status) return false;
  if (options.pathIncludes && !options.pathIncludes.every((fragment) => entry.path?.includes(fragment))) return false;
  if (options.pathExcludes && options.pathExcludes.some((fragment) => entry.path?.includes(fragment))) return false;
  if (options.pathRegex && !options.pathRegex.test(entry.path ?? '')) return false;
  if (options.requestPredicate && !options.requestPredicate(requestBody(entry))) return false;
  if (options.bodyPredicate && !options.bodyPredicate(responseBody(entry))) return false;
  return true;
}

function findSummaryRequest(entries, options) {
  return entries.find((entry) => summaryRequestMatches(entry, options));
}

function summaryRequestMatches(entry, options) {
  if (!entry) return false;
  if (options.method && entry.method !== options.method) return false;
  if (options.status !== undefined && entry.status !== options.status) return false;
  if (options.pathIncludes && !options.pathIncludes.every((fragment) => entry.path?.includes(fragment))) return false;
  if (options.pathRegex && !options.pathRegex.test(entry.path ?? '')) return false;
  if (options.requestPredicate && !options.requestPredicate(requestBody(entry))) return false;
  if (options.bodyPredicate && !options.bodyPredicate(responseBody(entry))) return false;
  return true;
}

function uniqueOfficialDetailFetches() {
  const seen = new Set();
  return (official070.detailClickNetworkRequests ?? [])
    .filter((request) => request.type === 'Fetch')
    .map((request) => ({
      method: request.method,
      status: request.status,
      urlPattern: request.urlPattern,
    }))
    .filter((request) => {
      const key = `${request.method} ${request.status} ${request.urlPattern}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function pathMatchesOfficialPattern(pathValue, officialPattern) {
  if (!pathValue || !officialPattern) return false;
  const regex = new RegExp(`^${escapeRegExp(officialPattern).replaceAll('\\[uuid\\]', '[^/?]+')}$`);
  return regex.test(pathValue);
}

function findOfficialFocusedShape({ method, path: pathValue, searchKeys = [] }) {
  return officialLiveProjectsDetailChromeFocusedNetwork.find(
    (entry) =>
      entry.method === method &&
      entry.path === pathValue &&
      entry.status >= 200 &&
      entry.status < 300 &&
      sameStringSet(entry.searchKeys ?? [], searchKeys),
  );
}

function shapeHasObjectKeys(shape, keys) {
  return isObject(shape) && shape.type === 'object' && Array.isArray(shape.keys) && keys.every((key) => shape.keys.includes(key));
}

function shapeHasArrayItems(shape, itemKeys) {
  return isObject(shape) && shape.type === 'array' && Array.isArray(shape.itemKeys) && itemKeys.every((key) => shape.itemKeys.includes(key));
}

function shapeChildHasObjectKeys(shape, childKey, keys) {
  return shapeHasObjectKeys(shape?.children?.[childKey], keys);
}

function shapeChildHasArrayItems(shape, childKey, itemKeys) {
  return shapeHasArrayItems(shape?.children?.[childKey], itemKeys);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findProjectDetailEntry(entries) {
  return findNetworkEntry(entries, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/?]+$/,
    bodyPredicate: hasProjectDetailShape,
  });
}

function requestBody(entry) {
  if (!entry) return undefined;
  return entry.requestBody ?? entry.request?.postData ?? entry.request?.body ?? undefined;
}

function responseBody(entry) {
  if (!entry) return undefined;
  if ('responseBody' in entry) return entry.responseBody;
  if (entry.response && 'body' in entry.response) return entry.response.body;
  return entry.response;
}

function keysOf(value) {
  if (!isObject(value)) return [];
  return Object.keys(value).sort();
}

function sameKeys(value, expectedKeys) {
  return sameArray(keysOf(value), [...expectedKeys].sort());
}

function requestKeysAllowed(value, allowedKeys) {
  if (!isObject(value)) return false;
  const allowed = new Set(allowedKeys);
  return Object.keys(value).every((key) => allowed.has(key));
}

function sameArray(actual, expected) {
  return Array.isArray(actual) && Array.isArray(expected) && actual.length === expected.length && actual.every((item, index) => item === expected[index]);
}

function directoryInstallFlowLabelsMatch(flow, { includeReinstall = false } = {}) {
  const title = flow?.cardTitle;
  return (
    flow?.beforeButton?.ariaLabel === `Install ${title}` &&
    flow?.afterInstallButton?.ariaLabel === `Remove ${title}` &&
    flow?.afterRemoveButton?.ariaLabel === `Install ${title}` &&
    (!includeReinstall || flow?.afterReinstallButton?.ariaLabel === `Remove ${title}`)
  );
}

function numberWithin(actual, expected, tolerance) {
  const actualNumber = Number.parseFloat(actual);
  const expectedNumber = Number.parseFloat(expected);
  return Number.isFinite(actualNumber) && Number.isFinite(expectedNumber) && Math.abs(actualNumber - expectedNumber) <= tolerance;
}

function sameStringSet(actual, expected) {
  return (
    Array.isArray(actual) &&
    Array.isArray(expected) &&
    actual.every((item) => typeof item === 'string') &&
    expected.every((item) => typeof item === 'string') &&
    actual.length === expected.length &&
    actual.every((item) => expected.includes(item))
  );
}

function isUuidLike(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function allBooleansTrue(value) {
  return isObject(value) && Object.values(value).every((entry) => entry === true);
}

function allEntriesPresent(value) {
  return isObject(value) && Object.values(value).every(Boolean);
}

function includesKeys(value, keys) {
  return isObject(value) && keys.every((key) => key in value);
}

function hasCoreJsonHeaders(headers) {
  return (
    isObject(headers) &&
    headers['anthropic-client-platform'] === 'web_claude_ai' &&
    headers['content-type'] === 'application/json' &&
    typeof headers['anthropic-device-id'] === 'string' &&
    typeof headers['x-activity-session-id'] === 'string'
  );
}

function headerValue(headers, name) {
  if (!isObject(headers)) return undefined;
  const expected = String(name).toLowerCase();
  const key = Object.keys(headers).find((entry) => entry.toLowerCase() === expected);
  return key ? headers[key] : undefined;
}

function hasRedactedTraceHeaders(headers) {
  return (
    headerValue(headers, 'traceparent') === '[redacted]' &&
    headerValue(headers, 'tracestate') === '[redacted]' &&
    headerValue(headers, 'x-datadog-origin') === 'rum' &&
    headerValue(headers, 'x-datadog-parent-id') === '[redacted]' &&
    headerValue(headers, 'x-datadog-sampling-priority') === '1' &&
    headerValue(headers, 'x-datadog-trace-id') === '[redacted]'
  );
}

function redactedTraceHeaderSummary(headers) {
  return {
    traceparent: headerValue(headers, 'traceparent'),
    tracestate: headerValue(headers, 'tracestate'),
    xDatadogOrigin: headerValue(headers, 'x-datadog-origin'),
    xDatadogParentId: headerValue(headers, 'x-datadog-parent-id'),
    xDatadogSamplingPriority: headerValue(headers, 'x-datadog-sampling-priority'),
    xDatadogTraceId: headerValue(headers, 'x-datadog-trace-id'),
  };
}

function includesHeaderName(headers, expected) {
  return (Array.isArray(headers) ? headers : []).some((header) => String(header).toLowerCase() === expected.toLowerCase());
}

function sourceIncludesHeaderName(source, expected) {
  return source.toLowerCase().includes(`'${expected.toLowerCase()}'`) || source.toLowerCase().includes(`${expected.toLowerCase()}:`);
}

function officialAuthenticatedDomSafety(dom) {
  const allowed = new Set([
    'Projects - Claude',
    'Projects',
    'Home',
    'Open sidebar',
    'Close sidebar',
    'Search',
    'search-glyph',
    'close-sidebar-glyph',
    'New chat',
    'Chats',
    'Artifacts',
    'Customize',
    'Code',
    'Design',
    'Recents',
    'All projects',
    'Sort projects',
    'Search projects',
    'Search projects...',
    'New project',
    'Claude',
    'Group by',
    'More options',
    'Star project',
    'Add files',
    'Edit details',
    'Save',
    'Cancel',
    'Description',
    'Archive',
    'Archive project',
    'Are you sure you want to archive [redacted official visible text]?',
    'Delete',
    'Delete project',
    'Are you sure you want to delete [redacted official visible text]?',
    '[official-glyph]',
    '[redacted official visible text]',
  ]);
  const textKeys = new Set(['text', 'title', 'name', 'aria', 'ariaLabel', 'placeholder', 'label', 'value', 'body', 'visibleTextSample']);
  const counts = { unsafeCount: 0, cjkCount: 0, emailCount: 0, chatUuidCount: 0, redactedCount: 0 };

  const visit = (value) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;

    for (const [key, child] of Object.entries(value)) {
      if (textKeys.has(key) && typeof child === 'string' && child) {
        if (/[\u4e00-\u9fff]/.test(child)) counts.cjkCount += 1;
        if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(child)) counts.emailCount += 1;
        if (/\/chat\/[0-9a-f-]{36}/i.test(child)) counts.chatUuidCount += 1;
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

function bootstrapEventNames() {
  return official077.assertions.bootstrapEvents;
}

function hasDeepField(value, dottedPath) {
  const parts = dottedPath.split('.');
  let cursor = value;
  for (const part of parts) {
    if (!isObject(cursor) || !(part in cursor)) return false;
    cursor = cursor[part];
  }
  return cursor !== undefined;
}

function hasPaginationShape(value) {
  return (
    isObject(value) &&
    Number.isFinite(value.total) &&
    Number.isFinite(value.limit) &&
    Number.isFinite(value.offset) &&
    typeof value.has_more === 'boolean'
  );
}

function hasProjectDetailShape(value) {
  const requiredFields = [
    'uuid',
    'name',
    'description',
    'is_private',
    'creator',
    'is_starred',
    'created_at',
    'updated_at',
    'archived_at',
    'permissions',
    'docs_count',
    'files_count',
    'prompt_template',
    'organization_role',
  ];
  return (
    isObject(value) &&
    requiredFields.every((field) => field in value) &&
    isObject(value.creator) &&
    typeof value.creator.uuid === 'string' &&
    Array.isArray(value.permissions)
  );
}

function hasKbStatsShape(value) {
  return (
    isObject(value) &&
    Number.isFinite(value.knowledge_size) &&
    Number.isFinite(value.max_knowledge_size) &&
    Number.isFinite(value.project_knowledge_search_threshold) &&
    typeof value.use_project_knowledge_search === 'boolean'
  );
}

function hasDocShape(value) {
  return (
    isObject(value) &&
    ['uuid', 'project_uuid', 'file_name', 'content', 'source_type', 'file_size', 'created_at', 'updated_at'].every((field) => field in value)
  );
}

function hasSyncShape(value, allowedTypes, allowedStates) {
  return (
    isObject(value) &&
    typeof value.uuid === 'string' &&
    allowedTypes.includes(value.type) &&
    isObject(value.config) &&
    isObject(value.status) &&
    allowedStates.includes(value.status.state) &&
    Number.isFinite(value.status.current_size_bytes) &&
    'extra' in value.status &&
    'created_at' in value &&
    'updated_at' in value
  );
}

function containsSubsequence(actual, expected) {
  if (!Array.isArray(actual)) return false;
  let index = 0;
  for (const item of actual) {
    if (item === expected[index]) index += 1;
    if (index === expected.length) return true;
  }
  return false;
}

function countOccurrences(value, needle) {
  return value.split(needle).length - 1;
}

function sourceSliceBetween(source, start, end) {
  const startIndex = source.indexOf(start);
  const endIndex = source.indexOf(end, startIndex === -1 ? 0 : startIndex + start.length);
  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) return '';
  return source.slice(startIndex, endIndex);
}

function hasModalDialogSource(source, { containerRef = 'dialogRef', initialFocusRef, onEscape }) {
  for (const { refName, options } of modalDialogCalls(source)) {
    if (refName !== containerRef) continue;
    if (initialFocusRef && !new RegExp(`\\binitialFocusRef\\s*:\\s*${escapeRegExp(initialFocusRef)}\\b`).test(options)) continue;
    if (onEscape && !new RegExp(`\\bonEscape\\s*:\\s*${escapeRegExp(onEscape)}\\b`).test(options)) continue;
    return true;
  }
  return false;
}

function modalDialogCalls(source) {
  const calls = [];
  const callPattern = /useModalDialog\s*\(/g;
  for (let match = callPattern.exec(source); match; match = callPattern.exec(source)) {
    const argsStart = callPattern.lastIndex;
    const argsEnd = findMatchingDelimiter(source, argsStart - 1, '(', ')');
    if (argsEnd === -1) continue;
    const args = source.slice(argsStart, argsEnd);
    const refMatch = args.match(/^\s*([A-Za-z0-9_$]+)\s*,/);
    if (!refMatch) continue;
    const optionsStart = args.indexOf('{', refMatch[0].length);
    if (optionsStart === -1) continue;
    const optionsEnd = findMatchingDelimiter(args, optionsStart, '{', '}');
    if (optionsEnd === -1) continue;
    calls.push({ refName: refMatch[1], options: args.slice(optionsStart + 1, optionsEnd) });
  }
  return calls;
}

function findMatchingDelimiter(source, startIndex, open, close) {
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let index = startIndex; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === quote) {
        quote = '';
      }
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === open) depth += 1;
    if (char === close) {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isIntegerOrNull(value) {
  return value === null || Number.isInteger(value);
}

function compactEntry(entry) {
  if (!entry) return null;
  return {
    method: entry.method,
    path: entry.path,
    status: entry.status,
    responseShape: shapeOf(responseBody(entry)),
  };
}

function compactFanout(fanout) {
  if (!isObject(fanout)) return {};
  return Object.fromEntries(Object.entries(fanout).map(([key, entry]) => [key, compactEntry(entry)]));
}

function shapeOf(value) {
  if (Array.isArray(value)) {
    return {
      type: 'array',
      length: value.length,
      itemKeys: value[0] ? keysOf(value[0]) : [],
    };
  }
  if (isObject(value)) return { type: 'object', keys: keysOf(value) };
  return { type: typeof value };
}

function listOauthSummary(item) {
  if (!item) return null;
  return {
    custom_oauth_client_id: item.custom_oauth_client_id,
    custom_oauth_client_secret_mask: item.custom_oauth_client_secret_mask,
    has_custom_oauth_credentials: item.has_custom_oauth_credentials,
  };
}

function syncSummary(value) {
  if (!value) return null;
  return {
    uuid: value.uuid ? ':syncSourceId' : value.uuid,
    type: value.type,
    statusState: value.status?.state,
    configKeys: keysOf(value.config),
  };
}

function archiveSummary(value) {
  if (!value) return null;
  return {
    uuid: value.uuid ? ':projectId' : value.uuid,
    archived_at: value.archived_at ? ':timestamp' : value.archived_at,
    archiverUuid: value.archiver?.uuid ? ':accountId' : value.archiver?.uuid,
    is_starred: value.is_starred,
  };
}

function conversationParamSummary(value) {
  if (!value) return null;
  return {
    name: value.name,
    project_uuid: value.project_uuid ? ':projectId' : value.project_uuid,
    tool_search_mode: value.tool_search_mode,
    is_temporary: value.is_temporary,
    enabled_imagine: value.enabled_imagine,
  };
}

async function readJson(filePath) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`Unable to read ${relativePath(filePath)}: ${error.message}`);
  }
}

async function readNdjson(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8');
    return raw
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line, index) => {
        try {
          return JSON.parse(line);
        } catch (error) {
          throw new Error(`Invalid NDJSON at ${relativePath(filePath)}:${index + 1}: ${error.message}`);
        }
      });
  } catch (error) {
    if (error.message.startsWith('Invalid NDJSON')) throw error;
    throw new Error(`Unable to read ${relativePath(filePath)}: ${error.message}`);
  }
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function relativeSource(value) {
  if (Array.isArray(value)) return value.map(relativePath);
  return relativePath(value);
}

async function readUiWorkspaceSourceBundle() {
  const customConnector = await readFile(sources.projectCustomConnectorDialogSource, 'utf8');
  const projectSurfaceParts = await Promise.all(sources.projectSurfacesSource.map((sourcePath) => readFile(sourcePath, 'utf8')));
  const customizeSurfaceParts = await Promise.all(sources.customizeSurfacesSource.map((sourcePath) => readFile(sourcePath, 'utf8')));
  const parts = await Promise.all([
    readFile(sources.projectDirectoryDialogSource, 'utf8'),
    readFile(sources.workspaceNavigationSource, 'utf8'),
    readFile(sources.workspaceSidebarSource, 'utf8'),
    readFile(sources.workspaceRouteSurfaceSource, 'utf8'),
    readFile(sources.workspaceMainSurfaceSource, 'utf8'),
    readFile(sources.assistantWorkspaceSource, 'utf8'),
  ]);

  return [
    customConnector,
    ...projectSurfaceParts,
    parts[0],
    customConnector,
    ...customizeSurfaceParts,
    ...parts.slice(1),
  ].join('\n');
}

checkCustomConnectorSubmit();
checkCustomConnectorOauthSubmit();
checkCustomizeOverviewActions();
checkCustomizeConnectorsCustomConnectorSingleSource();
checkCustomizeConnectorsDirectoryConnector();
checkCustomizeSkillsLifecycle();
checkProjectsProtocolRequestKeySingleSource();
checkProjectsRouteOfficialHeaders();
checkProjectsInAppBrowserLoginBoundary();
checkProjectsV2AndCountSchema();
checkProjectDetailSubresources();
checkProjectDetailBrowserFanoutEvidence();
checkProjectsBrowserNetworkSidecar();
checkProjectSyncsLifecycle();
checkProjectArchiveDeleteLifecycle();
checkProjectCreateDialogEntryPoints();
checkProjectListRowMenuInteractions();
checkProjectDetailStarInteraction();
checkProjectDetailArchiveUnarchiveInteraction();
checkProjectDetailInstructionsSaveInteraction();
checkProjectDetailEditDetailsSaveInteraction();
checkProjectScreenshotEntryPoint();
checkProjectFileKnowledgeEntryPoints();
checkProjectComposerSendProtocol();
checkProjectConversationListProtocol();
checkProjectAddContextInteractiveControls();
checkProjectChatCompletionProtocol();
checkOfficialLiveProjectsShapeEvidence();
checkOfficialLiveProjectsChromeInteractionsEvidence();
checkOfficialLiveProjectsDetailChromeEvidence();
checkOfficialLiveProjectsDetailInteractionsChromeEvidence();
checkOfficialLiveProjectsDetailModelMenuChromeEvidence();
checkOfficialLiveProjectsDetailEffortMenuChromeEvidence();

const failures = checks.filter((entry) => !entry.ok);
const summary = {
  ok: failures.length === 0,
  checks: checks.length,
  failures,
  sources: Object.fromEntries(Object.entries(sources).map(([key, value]) => [key, relativeSource(value)])),
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;
