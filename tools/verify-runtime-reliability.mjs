import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const paths = {
  packageJson: path.join(workspace, 'package.json'),
  app: path.join(workspace, 'projects', 'web', 'src', 'App.tsx'),
  assistantWorkspace: path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx'),
  projectAccessDialog: path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAccessDialog.tsx'),
  projectSurfaces: [
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListSurface.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListRow.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSurface.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailHeader.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailComposer.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectChatPanel.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSidePanel.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailDialogs.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDialogs.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAddContextMenu.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectGitHubDialog.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectKnowledgeCaptureController.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectVoiceSettingsMenu.tsx'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledge.ts'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledgeCapture.ts'),
    path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectDetailModel.ts'),
  ],
  workspaceDomainTypes: path.join(workspace, 'projects', 'claude-ui', 'src', 'types', 'workspace', 'domain', 'index.ts'),
  workspaceProjectDomainTypes: path.join(workspace, 'projects', 'claude-ui', 'src', 'types', 'workspace', 'domain', 'projects.ts'),
  workspaceEntry: path.join(workspace, 'projects', 'claude-ui', 'src', 'workspace.ts'),
  backendServer: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'server.ts'),
  backendProvider: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'provider.ts'),
  backendStore: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'store.ts'),
  chatBackend: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'chatBackend.ts'),
  workspaceBackend: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts'),
  workspaceUiMapper: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'mappers', 'workspaceUiMapper.ts'),
  workspacePage: path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx'),
  runtimeCommands: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'commands.ts'),
  runtimeReadback: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'readback.ts'),
  runtimeRequests: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'requests.ts'),
  runtimeSendLifecycle: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'sendLifecycle.ts'),
  runtimeStreamReducer: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'streamReducer.ts'),
  runtimeTerminalPolicy: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime', 'terminalPolicy.ts'),
  officialClientHeaders: path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'officialClientHeaders.ts'),
  backendStreamPersistence: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'chat', 'streamPersistence.ts'),
  backendStreamProjection: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'chat', 'streamProjection.ts'),
  backendTerminalPolicy: path.join(workspace, 'projects', 'claude-webbackend', 'src', 'chat', 'terminalPolicy.ts'),
  browserStorage: path.join(workspace, 'projects', 'web', 'src', 'utils', 'browserStorage.ts'),
  main: path.join(workspace, 'projects', 'web', 'src', 'main.tsx'),
  rootErrorBoundary: path.join(workspace, 'projects', 'web', 'src', 'components', 'RootErrorBoundary.tsx'),
  smokeChat: path.join(workspace, 'tools', 'smoke-chat-browser.mjs'),
};

const [
  packageJson,
  app,
  assistantWorkspace,
  projectAccessDialog,
  projectSurfaces,
  workspaceDomainTypes,
  workspaceProjectDomainTypes,
  workspaceEntry,
  backendServer,
  backendProvider,
  backendStore,
  chatBackend,
  workspaceBackend,
  workspaceUiMapper,
  workspacePage,
  runtimeCommands,
  runtimeReadback,
  runtimeRequests,
  runtimeSendLifecycle,
  runtimeStreamReducer,
  runtimeTerminalPolicy,
  officialClientHeaders,
  backendStreamPersistence,
  backendStreamProjection,
  backendTerminalPolicy,
  browserStorage,
  main,
  rootErrorBoundary,
  smokeChat,
] = await Promise.all([
  readJson(paths.packageJson),
  readFile(paths.app, 'utf8'),
  readFile(paths.assistantWorkspace, 'utf8'),
  readFile(paths.projectAccessDialog, 'utf8'),
  Promise.all(paths.projectSurfaces.map((sourcePath) => readFile(sourcePath, 'utf8'))).then((parts) => parts.join('\n')),
  readFile(paths.workspaceDomainTypes, 'utf8'),
  readFile(paths.workspaceProjectDomainTypes, 'utf8'),
  readFile(paths.workspaceEntry, 'utf8'),
  readFile(paths.backendServer, 'utf8'),
  readFile(paths.backendProvider, 'utf8'),
  readFile(paths.backendStore, 'utf8'),
  readFile(paths.chatBackend, 'utf8'),
  readFile(paths.workspaceBackend, 'utf8'),
  readFile(paths.workspaceUiMapper, 'utf8'),
  readFile(paths.workspacePage, 'utf8'),
  readFile(paths.runtimeCommands, 'utf8'),
  readFile(paths.runtimeReadback, 'utf8'),
  readFile(paths.runtimeRequests, 'utf8'),
  readFile(paths.runtimeSendLifecycle, 'utf8'),
  readFile(paths.runtimeStreamReducer, 'utf8'),
  readFile(paths.runtimeTerminalPolicy, 'utf8'),
  readFile(paths.officialClientHeaders, 'utf8'),
  readFile(paths.backendStreamPersistence, 'utf8'),
  readFile(paths.backendStreamProjection, 'utf8'),
  readFile(paths.backendTerminalPolicy, 'utf8'),
  readFile(paths.browserStorage, 'utf8'),
  readFile(paths.main, 'utf8'),
  readFile(paths.rootErrorBoundary, 'utf8'),
  readFile(paths.smokeChat, 'utf8'),
]);

const checks = [];
const verifySequence = [...gateSequences.verify, ...(gateSequences['verify-built'] ?? [])].join(' && ');
const releaseSequence = gateSequences.release.join(' && ');

compareEquals('package.verifyRuntimeReliability.command', 'node tools/verify-runtime-reliability.mjs', packageJson.scripts?.['verify:runtime-reliability']);
compareEquals('package.verify.runner', 'node tools/run-gate.mjs verify', packageJson.scripts?.verify);
compareIncludes('gate.verify.includesRuntimeReliability', verifySequence, 'pnpm verify:runtime-reliability');
compareEquals('package.releaseGate.runner', 'node tools/run-gate.mjs release', packageJson.scripts?.['release:gate']);
compareIncludes('gate.release.inheritsBuiltVerification', releaseSequence, 'pnpm verify:built');
compareIncludes('gate.verifyBuilt.includesRuntimeReliability', gateSequences['verify-built'].join(' && '), 'pnpm verify:runtime-reliability');

compareIncludes('workspaceEntry.exportsWorkspaceDomain', workspaceEntry, "from './types/workspace/domain/index'");
compareIncludes('workspaceDomainTypes.exportsAccessEntity', workspaceDomainTypes, 'WorkspaceProjectAccessEntity,');
compareIncludes('workspaceProjectDomainTypes.accessEntity', workspaceProjectDomainTypes, 'export interface WorkspaceProjectAccessEntity');
compareIncludes('workspaceProjectDomainTypes.roleAssignmentsTyped', workspaceProjectDomainTypes, 'roleAssignments: WorkspaceProjectAccessEntity[];');
compareIncludes('workspaceProjectDomainTypes.shareGroupsTyped', workspaceProjectDomainTypes, 'grantableShareGroups: WorkspaceProjectAccessEntity[];');
compareNotIncludes('workspaceProjectDomainTypes.noProjectAccessUnknownArrays', workspaceProjectDomainTypes, 'roleAssignments: unknown[]');
compareNotIncludes('workspaceProjectDomainTypes.noShareGroupUnknownArrays', workspaceProjectDomainTypes, 'grantableShareGroups: unknown[]');
compareIncludes('workspaceEntry.exportsAccessEntity', workspaceEntry, 'WorkspaceProjectAccessEntity,');
compareIncludes('workspaceEntry.exportsAccessEntityKind', workspaceEntry, 'WorkspaceProjectAccessEntityKind,');
compareIncludes('projectAccessDialog.typedProjectAccessLabels', projectAccessDialog, "function projectAccessEntityLabel(item: WorkspaceProjectAccess['roleAssignments'][number])");
compareNotIncludes('assistantWorkspace.noProjectAccessDisplayNameProbe', assistantWorkspace, 'record.display_name');
compareNotIncludes('projectAccessDialog.noProjectAccessDisplayNameProbe', projectAccessDialog, 'record.display_name');
compareNotIncludes('projectSurfaces.noProjectAccessDisplayNameProbe', projectSurfaces, 'record.display_name');
compareIncludes('workspaceUiMapper.accessEntityMapper', workspaceUiMapper, 'function toWorkspaceProjectAccessEntity');
compareIncludes('workspaceUiMapper.roleAssignmentsMapped', workspaceUiMapper, 'roleAssignments: item.roleAssignments.map');
compareIncludes('workspaceUiMapper.shareGroupsMapped', workspaceUiMapper, 'grantableShareGroups: item.grantableShareGroups.map');
compareIncludes('workspacePage.usesProjectAccessMapperFacade', workspacePage, 'workspaceUi.toWorkspaceProjectAccess');

compareIncludes('app.routeBoundaryResetKeyProp', app, 'resetKey={locationPath}');
compareIncludes('app.routeBoundaryResetOnNavigation', app, 'previousProps.resetKey !== this.props.resetKey');
compareIncludes('app.routeErrorBoundaryName', app, 'class RouteErrorBoundary');
compareIncludes('smokeChat.lazyMermaidScroll', smokeChat, 'target?.scrollIntoView({ block:');
compareIncludes('smokeChat.viewportMatrixMermaidWait', smokeChat, 'await waitForMermaidRendered(cdp, sessionId, 2);');

compareIncludes('chatBackend.optionsType', chatBackend, 'export interface ChatBackendRequestOptions');
compareIncludes('chatBackend.signalOption', chatBackend, 'signal?: AbortSignal');
compareIncludes('chatBackend.adapterOption', chatBackend, 'sendMessage(request: ChatRequest, options?: ChatBackendRequestOptions)');
compareIncludes('chatBackend.fetchSignal', chatBackend, 'signal: options.signal');
compareIncludes('chatBackend.abortGuard', chatBackend, 'isAbortError(error, options.signal)');
compareIncludes('chatBackend.readerRelease', chatBackend, 'reader.releaseLock()');

compareIncludes('runtimeCommands.sendCommand', runtimeCommands, "type: 'send-message'");
compareIncludes('runtimeReadback.versionOwner', runtimeReadback, 'export type WorkspaceReadbackVersion');
compareIncludes('runtimeRequests.requestIdOwner', runtimeRequests, 'export function createWorkspaceRequestId');
compareIncludes('runtimeRequests.currentRequestGuard', runtimeRequests, 'export function isCurrentWorkspaceRequest');
compareIncludes('runtimeRequests.abortGuard', runtimeRequests, 'export function isWorkspaceAbortError');
compareIncludes('runtimeSendLifecycle.owner', runtimeSendLifecycle, 'export class WorkspaceSendLifecycle');
compareIncludes('runtimeSendLifecycle.privateActiveSend', runtimeSendLifecycle, 'private activeSend');
compareIncludes('runtimeSendLifecycle.privateLatestSendId', runtimeSendLifecycle, 'private latestSendId');
compareIncludes('runtimeSendLifecycle.requestIdOwner', runtimeSendLifecycle, 'createWorkspaceRequestId()');
compareIncludes('runtimeSendLifecycle.abortControllerOwner', runtimeSendLifecycle, 'new AbortController()');
compareIncludes('runtimeSendLifecycle.cancelOwner', runtimeSendLifecycle, 'cancelActiveSend()');
compareIncludes('runtimeSendLifecycle.finishOwner', runtimeSendLifecycle, 'finishActiveSend(requestId');
compareIncludes('runtimeSendLifecycle.finalizeInvalidationOwner', runtimeSendLifecycle, 'invalidateCompletedSend()');
compareIncludes('runtimeSendLifecycle.firstTerminalWinsOwner', runtimeSendLifecycle, 'claimWorkspaceRuntimeTerminal(terminalType, next)');
compareNotIncludes('workspacePage.noActiveSendRefOwner', workspacePage, 'activeSendRef');
compareNotIncludes('workspacePage.noLatestSendIdRefOwner', workspacePage, 'latestSendIdRef');
compareNotIncludes('workspacePage.noRequestIdFactoryOwner', workspacePage, 'createWorkspaceRequestId()');
compareNotIncludes('workspacePage.noTerminalPolicyOwner', workspacePage, 'claimWorkspaceRuntimeTerminal(');
compareIncludes('runtimeStreamReducer.messageReducer', runtimeStreamReducer, 'export function reduceWorkspaceStreamMessage');
compareIncludes('runtimeTerminalPolicy.firstTerminalWins', runtimeTerminalPolicy, 'export function claimWorkspaceRuntimeTerminal');
compareIncludes('workspacePage.cancelActiveSend', workspacePage, 'cancelActiveSend');
compareIncludes('workspacePage.navigationInterruptHelper', workspacePage, 'interruptSendForNavigation');
compareIncludes('workspacePage.unmountCancel', workspacePage, 'cancelActiveSend(false)');
compareIncludes('workspacePage.streamSignal', workspacePage, '{ signal: sendRun.signal }');
compareIncludes('workspacePage.sendLifecycleOwner', workspacePage, 'createWorkspaceSendLifecycle()');
compareIncludes('workspacePage.requestIdFromRuntimeSession', workspacePage, 'requestId: sendRun.requestId');
compareIncludes('workspacePage.sendCommandSnapshot', workspacePage, 'createWorkspaceSendCommand({');
compareIncludes('workspacePage.staleWriteGate', workspacePage, 'sendRun.isCurrent()');
compareIncludes('workspacePage.sendingReleasedBeforeFinalize', workspacePage, 'sendRun.finish()');
compareIncludes('workspacePage.backgroundFinalize', workspacePage, 'void finalizeCompletedSend(nextConversationId)');
compareIncludes('workspacePage.finalizeInvalidationHelper', workspacePage, 'sendLifecycleRef.current.invalidateCompletedSend()');
compareIncludes('workspacePage.streamAssistantLeafCapture', workspacePage, 'streamAssistantMessageId = chunk.messageId');
compareIncludes('workspacePage.messageStopLeafUpdate', workspacePage, 'setCurrentLeafMessageId(streamAssistantMessageId)');
compareIncludes('workspacePage.gatedWorkspaceRefresh', workspacePage, 'refreshWorkspace({ isCurrent: sendRun.isCurrent, updateLoading: false })');
compareIncludes('workspacePage.workspaceRefreshSequence', workspacePage, 'workspaceRefreshSeqRef');
compareIncludes('workspacePage.conversationReadbackSequence', workspacePage, 'conversationReadbackSeqRef');
compareIncludes('workspacePage.conversationReadbackInvalidatesOnNavigation', workspacePage, 'conversationReadbackSeqRef.current = nextWorkspaceReadbackVersion(conversationReadbackSeqRef.current);');
compareIncludes('workspacePage.conversationReadbackLatestGate', workspacePage, 'isCurrentWorkspaceReadbackVersion(conversationReadbackSeqRef.current, requestSeq)');
compareIncludes('workspacePage.projectsRouteListSequence', workspacePage, 'projectsRouteListSeqRef');
compareIncludes('workspacePage.projectsRouteListLatestGate', workspacePage, 'isCurrentWorkspaceReadbackVersion(projectsRouteListSeqRef.current, requestSeq)');
compareIncludes('workspacePage.selectProjectInvalidatesSend', workspacePage, 'const selectProject = (projectId: string) => {\n    interruptSendForNavigation();');
compareIncludes('workspacePage.abortCatch', workspacePage, 'sendRun.isAbortError(error)');
compareIncludes('workspacePage.selectConversationCatchesReadback', workspacePage, "setWorkspaceError(error instanceof Error ? error.message : 'Conversation request failed.')");
compareIncludes('workspacePage.safeStorageRead', workspacePage, 'readLocalStorage(workspaceSidebarPreferenceStorageKey)');
compareIncludes('workspacePage.safeStorageWrite', workspacePage, 'writeLocalStorage(workspaceSidebarPreferenceStorageKey');
compareNotIncludes('workspacePage.noDirectLocalStorage', workspacePage, 'window.localStorage');
compareIncludes('workspacePage.codeRouteWorkspaceReadyGuard', workspacePage, 'const workspaceReady = Boolean(workspace && !isWorkspaceLoading);');
compareIncludes('workspacePage.codeRouteCapabilityGuard', workspacePage, "const codeRouteEnabled = workspaceRouteEnabledByCapabilities('code', capabilities);");
compareIncludes('workspacePage.codeRouteSkipsBeforeWorkspaceReady', workspacePage, 'if (!workspaceReady) return;');
compareIncludes('workspacePage.codeRouteSkipsWhenDisabled', workspacePage, 'if (!codeRouteEnabled) {');
compareOrder('workspacePage.codeRouteCapabilityBeforeFanout', workspacePage, "if (!codeRouteEnabled) {", 'workspaceAdapter\n      .getCodeRoute()');

compareIncludes('workspaceBackend.optionalResolver', workspaceBackend, 'resolveOptionalSnapshotResources');
compareIncludes('workspaceBackend.allSettled', workspaceBackend, 'Promise.allSettled');
compareIncludes('workspaceBackend.sessionCoreRequests', workspaceBackend, 'const [appStart, syncSettings] = await Promise.all');
compareIncludes('workspaceBackend.activeSessionsFallback', workspaceBackend, 'emptyActiveSessionsPayload()');
compareIncludes('workspaceBackend.coreConversations', workspaceBackend, 'this.listConversations(query)');
compareIncludes('workspaceBackend.coreProjects', workspaceBackend, "this.listProjects(query, 'active', projectOrderBy)");

compareIncludes('backendServer.bindResponseAbort', backendServer, 'function bindResponseAbort(response: ServerResponse, controller: AbortController)');
compareIncludes('backendServer.sendEventStreamSignal', backendServer, 'options: { retryAfterSeconds?: number; signal?: AbortSignal }');
compareIncludes('backendServer.streamAndPersistSignal', backendServer, 'options: { isTemporary?: boolean; signal?: AbortSignal }');
compareIncludes('backendServer.streamAbortPropagation', backendServer, 'streamAndPersistChat(chatRequest, { isTemporary: chatRequest.isTemporary, signal: streamAbortController.signal })');
compareIncludes('backendServer.usesTerminalPolicy', backendServer, "import { isChatTerminalChunk } from './chat/terminalPolicy.js'");
compareIncludes('backendServer.usesStreamProjection', backendServer, "from './chat/streamProjection.js'");
compareIncludes('backendServer.usesStreamPersistence', backendServer, "from './chat/streamPersistence.js'");
compareNotIncludes('backendServer.noInlineProjectionOwner', backendServer, 'function streamProjectionFromContentBlocks');
compareNotIncludes('backendServer.noInlineMessageProjectionOwner', backendServer, 'function streamProjectionFromMessage');
compareNotIncludes('backendServer.noInlineStreamPersistenceOwner', backendServer, 'async function persistStreamArtifacts');
compareNotIncludes('backendServer.noInlineStreamArtifactContentOwner', backendServer, 'function streamArtifactContent');
compareIncludes('backendServer.nonEmptyMessageIds', backendServer, '!body.turn_message_uuids.human_message_uuid.trim()');
compareIncludes('backendStreamProjection.collectsStreamContentBlocks', backendStreamProjection, 'export function collectStreamMetadata');
compareIncludes('backendStreamProjection.projectsContentBlocks', backendStreamProjection, 'export function streamProjectionFromContentBlocks');
compareIncludes('backendStreamProjection.projectsMessages', backendStreamProjection, 'export function streamProjectionFromMessage');
compareIncludes('backendStreamProjection.officialContentBlocks', backendStreamProjection, 'export function officialMessageContentBlocks');
compareIncludes('backendStreamProjection.canonicalStorage', backendStreamProjection, 'streamContentBlocks');
compareIncludes('backendStreamPersistence.persistsArtifacts', backendStreamPersistence, 'export async function persistStreamArtifacts');
compareIncludes('backendStreamPersistence.noGlobalStoreDependency', backendStreamPersistence, 'store: StreamArtifactStore');
compareIncludes('backendTerminalPolicy.firstTerminalWinsPrimitive', backendTerminalPolicy, 'export function isChatTerminalChunk');
compareIncludes('backendProvider.streamOptions', backendProvider, 'interface ProviderStreamOptions');
compareIncludes('backendProvider.fetchSignal', backendProvider, 'signal: providerAbortController.signal');
compareIncludes('backendProvider.timeout', backendProvider, 'providerRequestTimeoutMs');
compareIncludes('backendProvider.readerCancelOnAbort', backendProvider, 'await reader.cancel().catch(() => undefined)');
compareIncludes('backendStore.syncSourceTypesFromProtocol', backendStore, 'new Set(officialProjectSyncSourceTypes)');
compareIncludes('backendStore.syncStatusStatesFromProtocol', backendStore, 'new Set(officialProjectSyncStatusStates)');
compareNotIncludes('backendStore.noInlineGdriveSyncTypeChain', backendStore, "value === 'gdrive' ||");
compareNotIncludes('backendStore.noInlineCreatedSyncStatusChain', backendStore, "value === 'created' ||");

compareIncludes('browserStorage.read', browserStorage, 'export function readLocalStorage');
compareIncludes('browserStorage.write', browserStorage, 'export function writeLocalStorage');
compareIncludes('browserStorage.tryCatch', browserStorage, 'try {');
compareIncludes('officialClientHeaders.safeRead', officialClientHeaders, 'readLocalStorage(storageKey)');
compareIncludes('officialClientHeaders.safeWrite', officialClientHeaders, 'writeLocalStorage(storageKey, next)');
compareNotIncludes('officialClientHeaders.noDirectLocalStorage', officialClientHeaders, 'localStorage.getItem');

compareIncludes('main.rootBoundaryImport', main, "import { RootErrorBoundary } from './components/RootErrorBoundary'");
compareIncludes('main.rootBoundaryWrap', main, '<RootErrorBoundary>');
compareIncludes('rootBoundary.alertFallback', rootErrorBoundary, 'role="alert"');
compareIncludes('rootBoundary.reloadAction', rootErrorBoundary, 'window.location.reload()');

const failures = checks.filter((check) => !check.ok);
if (failures.length) {
  console.error(JSON.stringify({ ok: false, checks, failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, checks: checks.length }, null, 2));

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function compareIncludes(name, actual, expected) {
  checks.push({
    name,
    ok: String(actual).includes(expected),
    expected,
  });
}

function compareNotIncludes(name, actual, forbidden) {
  checks.push({
    name,
    ok: !String(actual).includes(forbidden),
    forbidden,
  });
}

function compareEquals(name, expected, actual) {
  checks.push({
    name,
    ok: Object.is(expected, actual),
    expected,
    actual,
  });
}

function compareOrder(name, actual, first, second) {
  const source = String(actual);
  const firstIndex = source.indexOf(first);
  const secondIndex = source.indexOf(second);
  checks.push({
    name,
    ok: firstIndex !== -1 && secondIndex !== -1 && firstIndex < secondIndex,
    first,
    second,
    firstIndex,
    secondIndex,
  });
}
