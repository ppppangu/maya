import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const paths = {
  packageJson: path.join(workspace, 'package.json'),
  app: path.join(workspace, 'projects', 'web', 'src', 'App.tsx'),
  assistantWorkspace: path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx'),
  publicTypes: path.join(workspace, 'projects', 'claude-ui', 'src', 'public-types.ts'),
  workspaceEntry: path.join(workspace, 'projects', 'claude-ui', 'src', 'workspace.ts'),
  chatBackend: path.join(workspace, 'projects', 'web', 'src', 'adapters', 'chatBackend.ts'),
  workspaceBackend: path.join(workspace, 'projects', 'web', 'src', 'adapters', 'workspaceBackend.ts'),
  workspaceUiMapper: path.join(workspace, 'projects', 'web', 'src', 'adapters', 'workspaceUiMapper.ts'),
  workspacePage: path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx'),
  officialClientHeaders: path.join(workspace, 'projects', 'web', 'src', 'adapters', 'officialClientHeaders.ts'),
  browserStorage: path.join(workspace, 'projects', 'web', 'src', 'utils', 'browserStorage.ts'),
  main: path.join(workspace, 'projects', 'web', 'src', 'main.tsx'),
  rootErrorBoundary: path.join(workspace, 'projects', 'web', 'src', 'components', 'RootErrorBoundary.tsx'),
  smokeChat: path.join(workspace, 'tools', 'smoke-chat-browser.mjs'),
};

const [
  packageJson,
  app,
  assistantWorkspace,
  publicTypes,
  workspaceEntry,
  chatBackend,
  workspaceBackend,
  workspaceUiMapper,
  workspacePage,
  officialClientHeaders,
  browserStorage,
  main,
  rootErrorBoundary,
  smokeChat,
] = await Promise.all([
  readJson(paths.packageJson),
  readFile(paths.app, 'utf8'),
  readFile(paths.assistantWorkspace, 'utf8'),
  readFile(paths.publicTypes, 'utf8'),
  readFile(paths.workspaceEntry, 'utf8'),
  readFile(paths.chatBackend, 'utf8'),
  readFile(paths.workspaceBackend, 'utf8'),
  readFile(paths.workspaceUiMapper, 'utf8'),
  readFile(paths.workspacePage, 'utf8'),
  readFile(paths.officialClientHeaders, 'utf8'),
  readFile(paths.browserStorage, 'utf8'),
  readFile(paths.main, 'utf8'),
  readFile(paths.rootErrorBoundary, 'utf8'),
  readFile(paths.smokeChat, 'utf8'),
]);

const checks = [];

compareEquals('package.verifyRuntimeReliability.command', 'node tools/verify-runtime-reliability.mjs', packageJson.scripts?.['verify:runtime-reliability']);
compareIncludes('package.verify.includesRuntimeReliability', packageJson.scripts?.verify, 'pnpm verify:runtime-reliability');
compareIncludes('package.releaseGate.inheritsRuntimeReliability', packageJson.scripts?.['release:gate'], 'pnpm verify:full');

compareIncludes('publicTypes.accessEntity', publicTypes, 'export interface WorkspaceProjectAccessEntity');
compareIncludes('publicTypes.roleAssignmentsTyped', publicTypes, 'roleAssignments: WorkspaceProjectAccessEntity[];');
compareIncludes('publicTypes.shareGroupsTyped', publicTypes, 'grantableShareGroups: WorkspaceProjectAccessEntity[];');
compareNotIncludes('publicTypes.noProjectAccessUnknownArrays', publicTypes, 'roleAssignments: unknown[]');
compareNotIncludes('publicTypes.noShareGroupUnknownArrays', publicTypes, 'grantableShareGroups: unknown[]');
compareIncludes('workspaceEntry.exportsAccessEntity', workspaceEntry, 'WorkspaceProjectAccessEntity,');
compareIncludes('workspaceEntry.exportsAccessEntityKind', workspaceEntry, 'WorkspaceProjectAccessEntityKind,');
compareIncludes('assistantWorkspace.typedProjectAccessLabels', assistantWorkspace, "function projectAccessEntityLabel(item: WorkspaceProjectAccess['roleAssignments'][number])");
compareNotIncludes('assistantWorkspace.noProjectAccessDisplayNameProbe', assistantWorkspace, 'record.display_name');
compareIncludes('workspaceUiMapper.accessEntityMapper', workspaceUiMapper, 'function toWorkspaceProjectAccessEntity');
compareIncludes('workspaceUiMapper.roleAssignmentsMapped', workspaceUiMapper, 'roleAssignments: item.roleAssignments.map');
compareIncludes('workspaceUiMapper.shareGroupsMapped', workspaceUiMapper, 'grantableShareGroups: item.grantableShareGroups.map');
compareIncludes('workspacePage.usesProjectAccessMapper', workspacePage, 'toWorkspaceProjectAccess,');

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

compareIncludes('workspacePage.activeSendRef', workspacePage, 'activeSendRef');
compareIncludes('workspacePage.latestSendIdRef', workspacePage, 'latestSendIdRef');
compareIncludes('workspacePage.abortController', workspacePage, 'new AbortController()');
compareIncludes('workspacePage.cancelActiveSend', workspacePage, 'cancelActiveSend');
compareIncludes('workspacePage.navigationInterruptHelper', workspacePage, 'interruptSendForNavigation');
compareIncludes('workspacePage.unmountCancel', workspacePage, 'cancelActiveSend(false)');
compareIncludes('workspacePage.streamSignal', workspacePage, '{ signal: sendController.signal }');
compareIncludes('workspacePage.requestIdOwnedBySend', workspacePage, 'id: sendId');
compareIncludes('workspacePage.staleWriteGate', workspacePage, 'isLatestSend(sendId)');
compareIncludes('workspacePage.sendingReleasedBeforeFinalize', workspacePage, 'finishActiveSend(sendId);');
compareIncludes('workspacePage.backgroundFinalize', workspacePage, 'void finalizeCompletedSend(nextConversationId)');
compareIncludes('workspacePage.finalizeInvalidationHelper', workspacePage, 'invalidateCompletedSend');
compareIncludes('workspacePage.streamAssistantLeafCapture', workspacePage, 'streamAssistantMessageId = chunk.messageId');
compareIncludes('workspacePage.messageStopLeafUpdate', workspacePage, 'setCurrentLeafMessageId(streamAssistantMessageId)');
compareIncludes('workspacePage.gatedWorkspaceRefresh', workspacePage, 'refreshWorkspace({ isCurrent: () => isLatestSend(sendId), updateLoading: false })');
compareIncludes('workspacePage.selectProjectInvalidatesSend', workspacePage, 'const selectProject = (projectId: string) => {\n    interruptSendForNavigation();');
compareIncludes('workspacePage.abortCatch', workspacePage, 'sendController.signal.aborted || isAbortError(error) || !isLatestSend(sendId)');
compareIncludes('workspacePage.safeStorageRead', workspacePage, 'readLocalStorage(workspaceSidebarPreferenceStorageKey)');
compareIncludes('workspacePage.safeStorageWrite', workspacePage, 'writeLocalStorage(workspaceSidebarPreferenceStorageKey');
compareNotIncludes('workspacePage.noDirectLocalStorage', workspacePage, 'window.localStorage');

compareIncludes('workspaceBackend.optionalResolver', workspaceBackend, 'resolveOptionalSnapshotResources');
compareIncludes('workspaceBackend.allSettled', workspaceBackend, 'Promise.allSettled');
compareIncludes('workspaceBackend.sessionCoreRequests', workspaceBackend, 'const [appStart, syncSettings] = await Promise.all');
compareIncludes('workspaceBackend.activeSessionsFallback', workspaceBackend, 'emptyActiveSessionsPayload()');
compareIncludes('workspaceBackend.coreConversations', workspaceBackend, 'this.listConversations(query)');
compareIncludes('workspaceBackend.coreProjects', workspaceBackend, "this.listProjects(query, 'active', projectOrderBy)");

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
