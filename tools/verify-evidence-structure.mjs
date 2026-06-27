import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  expectedSettingsActionReceiptStatus,
  officialArtifactCreateKeys,
  officialArtifactDownloadBundleKeys,
  officialArtifactUpdateKeys,
  officialChatCompletionCreateConversationKeys,
  officialChatCompletionFollowupKeys,
  officialChatCompletionKeys,
  officialChatStreamContentBlockEventTypes,
  officialChatStreamEventTypes,
  officialChatStreamInitialEventTypes,
  officialChatStreamTerminalEventTypes,
  officialMcpBootstrapStreamEventTypes,
  officialAttachmentCreateKeys,
  chatEvidenceScenarioByActionId,
  officialConnectorCreateKeys,
  officialConnectorUpdateKeys,
  officialMessageUpdateKeys,
  officialPluginCreateKeys,
  officialPluginUpdateKeys,
  officialProjectDocumentCreateKeys,
  officialProjectKnowledgeCreateKeys,
  officialProjectMutationKeys,
  officialProjectSyncCreateKeys,
  officialProjectSyncDeleteManyKeys,
  officialProjectSyncUpdateKeys,
  officialRemoteServerCreateKeys,
  officialResponsiveViewportMatrix,
  officialSettingsActionKeys,
  officialSettingsSectionHashes,
  officialSettingsSectionRoutes,
  officialSettingsSearchItems,
  officialSettingsWireKeys,
  officialSkillCreateKeys,
  officialSkillUpdateKeys,
  settingsActionEvidenceDirById,
  settingsActionIds,
} from '../projects/claude-protocol/src/official.ts';
import { collectSummaryFetchEvents } from './browser-summary-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const actionsRoot = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions');
const officialChromeProjectsScreenshotSession = '2026-06-23-claude-projects-chrome-official';
const officialChromeProjectsScreenshotSessionPath = path.join(workspace, '.sessions', officialChromeProjectsScreenshotSession);
const officialChromeProjectsScreenshotProvenancePath = path.join(
  officialChromeProjectsScreenshotSessionPath,
  'screenshot-provenance.json',
);
const requiredFiles = ['action.json', 'network.ndjson', 'sse.ndjson', 'dom.json', 'layout.json', 'notes.md'];
const settingsActionEvidenceDirs = settingsActionEvidenceDirById;
const settingsActionIdSet = new Set(settingsActionIds);
const settingsVisualSections = officialSettingsSectionRoutes;
const settingsVisualViewports = officialResponsiveViewportMatrix.map((viewport) => viewport.name);
const officialChatStreamEventTypeSet = new Set(officialChatStreamEventTypes);
const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);
const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);
const [officialChatStreamConversationReadyEvent, officialChatStreamMessageStartEvent] = officialChatStreamInitialEventTypes;
const legacyCompletionHeaderKeys = ['Accept', 'Content-Type', 'anthropic-client-platform', 'anthropic-device-id'];
const officialCompletionHeaderKeys = [
  ...legacyCompletionHeaderKeys,
  'traceparent',
  'tracestate',
  'x-datadog-origin',
  'x-datadog-parent-id',
  'x-datadog-sampling-priority',
  'x-datadog-trace-id',
];
const officialWorkspaceClientHeaderKeys = [
  'Content-Type',
  'anthropic-client-platform',
  'anthropic-client-sha',
  'anthropic-client-version',
  'anthropic-device-id',
];
const chatSseEvidenceExpectations = chatEvidenceScenarioByActionId;
const expectedNotesIncludes = new Map([
  ['projects-list-detail', 'Network records:'],
  ['customize-surface', 'Network records:'],
  ['settings-visual', 'Network evidence captures safe local `/api` and `/edge-api` request summaries, response-shape records, and safe Settings action receipt summaries'],
]);
const requiredOfficialLiveShapeActions = {
  'official-live-projects-cloudflare-blocked': {
    surface: 'projects',
    route: '/projects',
    networkPath: '/projects',
  },
  'official-live-settings-cloudflare-blocked': {
    surface: 'settings',
    route: '/settings',
    networkPath: '/settings',
  },
};
const forbiddenHeaderKeys = new Set(['authorization', 'cookie', 'proxy-authorization', 'set-cookie', 'x-csrf-token', 'x-session-token', 'x-xsrf-token']);
const forbiddenCredentialKeys = new Set([
  'access_token',
  'authorization',
  'cookie',
  'csrf_token',
  'id_token',
  'password',
  'refresh_token',
  'session_token',
  'set-cookie',
  'xsrf_token',
]);
const forbiddenRawSseTopLevelKeys = new Set([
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
]);
const sensitiveCredentialValueKeys = new Set(['anthropic-anonymous-id', 'anthropic-device-id', 'registration_token', 'x-activity-session-id']);
const checks = [];

async function main() {
  const actionDirs = await listActionDirs(actionsRoot);
  compareAtLeast('actions.count', actionDirs.length, 1);

  for (const actionDir of actionDirs) {
    await checkActionDirectory(actionDir);
  }
  await checkRequiredOfficialLiveShapeEvidence(actionDirs);
  await checkSettingsActionProtocolEvidenceCoverage();
  await checkOfficialChromeProjectsScreenshotProvenance();

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    actionsRoot: relativePath(actionsRoot),
    actionDirectories: actionDirs.map((dir) => path.basename(dir)),
    failures,
    checkSummary: summarizeChecks(),
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function checkOfficialChromeProjectsScreenshotProvenance() {
  const manifestName = 'officialChromeProjectsScreenshotProvenance';
  const manifest = await readJsonFile(officialChromeProjectsScreenshotProvenancePath, manifestName);
  compareEquals(`${manifestName}.session`, officialChromeProjectsScreenshotSession, manifest?.session);
  compareEquals(`${manifestName}.rules.doNotTreatLocalComparisonsAsOfficial`, true, manifest?.rules?.doNotTreatLocalComparisonsAsOfficial);
  compareEquals(`${manifestName}.rules.officialScreenshotBasenamePrefix`, 'official-', manifest?.rules?.officialScreenshotBasenamePrefix);
  compareEquals(`${manifestName}.rules.localComparisonBasenamePrefix`, 'local-', manifest?.rules?.localComparisonBasenamePrefix);

  const officialScreenshots = Array.isArray(manifest?.officialScreenshots) ? manifest.officialScreenshots : [];
  const localComparisonScreenshots = Array.isArray(manifest?.localComparisonScreenshots) ? manifest.localComparisonScreenshots : [];
  compareAtLeast(`${manifestName}.officialScreenshots.nonEmpty`, officialScreenshots.length, 1);
  compareAtLeast(`${manifestName}.localComparisonScreenshots.nonEmpty`, localComparisonScreenshots.length, 1);

  const screenshotPaths = new Set();
  for (const [index, record] of officialScreenshots.entries()) {
    await checkSessionScreenshotRecord(`${manifestName}.officialScreenshots.${index}`, record, {
      basenamePrefix: 'official-',
      origin: 'official-claude-ai',
      officialClaudeAi: true,
      forbiddenSourcePrefix: 'local-',
    });
    compareEquals(
      `${manifestName}.officialScreenshots.${index}.path.notProjectsLocalSmoke`,
      false,
      String(record?.path ?? '').endsWith('/projects-list-detail/screenshot.png'),
    );
    compareAtLeast(
      `${manifestName}.officialScreenshots.${index}.sanitizedCompanions.nonEmpty`,
      Array.isArray(record?.sanitizedCompanions) ? record.sanitizedCompanions.length : 0,
      1,
    );
    for (const [companionIndex, companionPath] of (record?.sanitizedCompanions ?? []).entries()) {
      compareEquals(
        `${manifestName}.officialScreenshots.${index}.sanitizedCompanions.${companionIndex}.path.inSession`,
        true,
        String(companionPath).startsWith(`.sessions/${officialChromeProjectsScreenshotSession}/official-`),
      );
      await readJsonFile(path.join(workspace, companionPath), `${manifestName}.officialScreenshots.${index}.sanitizedCompanions.${companionIndex}`);
    }
    screenshotPaths.add(record?.path);
  }

  for (const [index, record] of localComparisonScreenshots.entries()) {
    await checkSessionScreenshotRecord(`${manifestName}.localComparisonScreenshots.${index}`, record, {
      basenamePrefix: 'local-',
      origin: 'local-localhost-controlled',
      officialClaudeAi: false,
      forbiddenSourcePrefix: 'official-',
    });
    screenshotPaths.add(record?.path);
  }
  compareEquals(
    `${manifestName}.paths.unique`,
    officialScreenshots.length + localComparisonScreenshots.length,
    screenshotPaths.size,
  );
}

async function checkSessionScreenshotRecord(name, record, expectation) {
  const recordPath = String(record?.path ?? '');
  const basename = path.basename(recordPath);
  compareEquals(`${name}.path.inOfficialSession`, true, recordPath.startsWith(`.sessions/${officialChromeProjectsScreenshotSession}/`));
  compareEquals(`${name}.path.basenamePrefix`, true, basename.startsWith(expectation.basenamePrefix));
  compareEquals(`${name}.path.basenameNotOppositePrefix`, false, basename.startsWith(expectation.basenamePrefix === 'official-' ? 'local-' : 'official-'));
  compareTruthy(`${name}.route`, record?.route);
  compareTruthy(`${name}.source`, record?.source);
  compareEquals(`${name}.source.notForbiddenPrefix`, false, String(record?.source ?? '').startsWith(expectation.forbiddenSourcePrefix));
  compareEquals(`${name}.origin`, expectation.origin, record?.origin);
  compareEquals(`${name}.officialClaudeAi`, expectation.officialClaudeAi, record?.officialClaudeAi);

  const absolutePath = path.join(workspace, recordPath);
  const screenshotStats = await stat(absolutePath);
  compareAtLeast(`${name}.file.size`, screenshotStats.size, 1);
  const image = await readImageDimensions(absolutePath);
  compareEquals(`${name}.image.supportedFormat`, true, ['jpeg', 'png'].includes(image.format));
  compareEquals(`${name}.image.format`, image.format, record?.imageFormat);
  compareEquals(`${name}.image.width`, image.width, record?.viewport?.width);
  compareEquals(`${name}.image.height`, image.height, record?.viewport?.height);
}

async function listActionDirs(root) {
  const entries = await readdir(root, { withFileTypes: true });
  const directories = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const directory = path.join(root, entry.name);
    const childEntries = await readdir(directory, { withFileTypes: true });
    if (!childEntries.some((child) => child.isFile())) continue;
    directories.push(directory);
  }
  return directories.sort((a, b) => a.localeCompare(b));
}

async function checkActionDirectory(actionDir) {
  const name = path.basename(actionDir);
  const files = new Set((await readdir(actionDir, { withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => entry.name));
  const lowerRelative = relativePath(actionDir).toLowerCase();
  compareEquals(`${name}.path.noBrowserProfile`, false, /(chrome-profile|local storage|session storage|login data|network\/cookies|default\/sessions)/i.test(lowerRelative));

  for (const file of requiredFiles) {
    compareEquals(`${name}.file.${file}.present`, true, files.has(file));
  }
  for (const file of [...files].filter((entry) => /^network-focused-\d+\.ndjson$/.test(entry)).sort()) {
    const focusedLineCount = await checkNdjsonFile(path.join(actionDir, file), `${name}.${file}`, checkFocusedNetworkRecord);
    compareAtLeast(`${name}.${file}.nonEmpty`, focusedLineCount, 1);
  }

  const action = await readJsonFile(path.join(actionDir, 'action.json'), `${name}.action`);
  compareEquals(`${name}.action.id`, name, action?.id);
  compareTruthy(`${name}.action.surface`, action?.surface);
  compareTruthy(`${name}.action.route`, action?.route);
  compareTruthy(`${name}.action.source`, action?.source);
  compareTruthy(`${name}.action.createdAt`, action?.createdAt);
  compareEquals(`${name}.action.safety.credentialValuesPersisted`, false, action?.safety?.credentialValuesPersisted);
  compareEquals(`${name}.action.safety.browserProfileDataPersisted`, false, action?.safety?.browserProfileDataPersisted);

  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${name}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${name}.layout`);
  compareTruthy(`${name}.dom.nonEmpty`, dom && Object.keys(dom).length > 0);
  compareTruthy(`${name}.layout.nonEmpty`, layout && Object.keys(layout).length > 0);

  const networkLineCount = await checkNdjsonFile(path.join(actionDir, 'network.ndjson'), `${name}.network`, (recordName, value) =>
    checkNetworkRecord(recordName, value, { actionName: name, source: action?.source }),
  );
  compareAtLeast(`${name}.network.nonEmpty`, networkLineCount, 1);
  await checkNdjsonFile(path.join(actionDir, 'sse.ndjson'), `${name}.sse`, checkGenericRecordSafety);

  const notes = await readTextFile(path.join(actionDir, 'notes.md'), `${name}.notes`);
  compareAtLeast(`${name}.notes.length`, notes.trim().length, 24);
  const expectedNote = expectedNotesIncludes.get(name);
  if (expectedNote) {
    compareEquals(`${name}.notes.includesExpectedEvidenceNote`, true, notes.includes(expectedNote));
  }

  if (name === 'projects-list-detail') {
    await checkProjectsListDetailEvidence(actionDir, action, notes);
  }
  if (name === 'project-chat') {
    await checkProjectChatSseEvidence(actionDir);
    await checkChatCompletionNetworkEvidence(actionDir, name, { projectChat: true, projectToolName: 'project_knowledge_search' });
  }
  if (chatSseEvidenceExpectations[name]) {
    await checkChatSseEvidence(actionDir, name, chatSseEvidenceExpectations[name]);
    await checkChatCompletionNetworkEvidence(actionDir, name, chatSseEvidenceExpectations[name]);
    await checkChatTranscriptSurfaceEvidence(actionDir, name, chatSseEvidenceExpectations[name]);
  }
  if (name === 'official-live-chat-sidebar-chrome-2026-06-23') {
    await checkOfficialLiveChatSidebarEvidence(actionDir);
  }
  if (name === 'official-live-chat-simple-chrome-2026-06-23') {
    await checkOfficialLiveChatSimpleEvidence(actionDir, action);
  }
  if (name === 'official-live-chat-web-search-chrome-2026-06-23') {
    await checkOfficialLiveChatWebSearchEvidence(actionDir, action);
  }
  if (name === 'official-live-chat-mermaid-code-table-chrome-2026-06-23') {
    await checkOfficialLiveChatMermaidCodeTableEvidence(actionDir, action);
  }
  if (settingsNetworkExpectations[name]) {
    await checkSettingsActionEvidence(actionDir, name);
  }
  if (name === 'settings-visual') {
    await checkSettingsVisualNetworkContextEvidence(actionDir);
  }
  if (name === 'artifacts-route') {
    await checkArtifactsRouteEvidence(actionDir);
  }
  if (name === 'chat-attachment') {
    await checkChatAttachmentEvidence(actionDir);
  }
  if (name === 'chat-message-actions') {
    await checkChatMessageActionsEvidence(actionDir);
  }
  if (name === 'connectors-skills') {
    await checkConnectorsSkillsEvidence(actionDir);
  }
  if (name === 'customize-surface') {
    await checkCustomizeSurfaceEvidence(actionDir);
  }
  if (name === 'auth-entry') {
    await checkAuthEntryEvidence(actionDir);
  }
  if (name === 'anonymous-qna') {
    await checkAnonymousQnaEvidence(actionDir);
  }
  if (name === 'official-live-incognito-chat-chrome-2026-06-23') {
    await checkOfficialLiveIncognitoChatEvidence(actionDir, action);
  }
  if (name === 'official-live-incognito-followup-chrome-2026-06-24') {
    await checkOfficialLiveIncognitoFollowupEvidence(actionDir, action);
  }
  if (name === 'sharing') {
    await checkSharingLifecycleEvidence(actionDir);
  }
  if (name.startsWith('startup-reload')) {
    await checkStartupReloadEvidence(actionDir, name);
  }
  if (action?.source === 'official-live-shape-only') {
    await checkOfficialLiveShapeOnlyEvidence(actionDir, name, action);
  }
  if (name.startsWith('official-live-projects-')) {
    checkOfficialProjectsEvidenceProvenance(name, action, notes);
  }

  if (files.has('screenshot.png')) {
    const screenshotStats = await stat(path.join(actionDir, 'screenshot.png'));
    compareAtLeast(`${name}.screenshot.size`, screenshotStats.size, 1);
    await checkScreenshotProvenance(name, action, path.join(actionDir, 'screenshot.png'));
  } else {
    compareEquals(`${name}.screenshot.metadataRequiresFile`, false, Boolean(action?.screenshot));
    checkOptionalFalseFlag(`${name}.screenshot`, action, 'screenshotPersisted');
    checkOptionalFalseFlag(`${name}.screenshot.safety`, action?.safety, 'screenshotPersisted');
  }
}

async function checkScreenshotProvenance(name, action, screenshotPath) {
  const screenshot = action?.screenshot;
  const expectedPath = relativePath(screenshotPath);
  const screenshotBasename = path.basename(expectedPath);
  const image = await readImageDimensions(screenshotPath);
  compareEquals(`${name}.screenshot.provenance.present`, true, Boolean(screenshot));
  compareEquals(`${name}.screenshot.provenance.path`, expectedPath, screenshot?.path);
  compareTruthy(`${name}.screenshot.provenance.route`, screenshot?.route);
  compareTruthy(`${name}.screenshot.provenance.source`, screenshot?.source);
  compareEquals(`${name}.screenshot.provenance.image.supportedFormat`, true, ['jpeg', 'png'].includes(image.format));
  if (screenshot?.imageFormat) {
    compareEquals(`${name}.screenshot.provenance.image.format`, screenshot.imageFormat, image.format);
  }
  compareEquals(`${name}.screenshot.provenance.image.width`, screenshot?.viewport?.width, image.width);
  compareEquals(`${name}.screenshot.provenance.image.height`, screenshot?.viewport?.height, image.height);

  const actionSource = String(action?.source ?? '');
  const screenshotSource = String(screenshot?.source ?? '');
  const localControlled = actionSource.startsWith('local-controlled') && screenshotSource.startsWith('local-controlled');
  const officialControlled = actionSource.startsWith('official-') && screenshotSource.startsWith('official-');

  if (localControlled) {
    compareEquals(`${name}.screenshot.provenance.origin`, 'local-localhost-controlled', screenshot?.origin);
    compareEquals(`${name}.screenshot.provenance.officialClaudeAi`, false, screenshot?.officialClaudeAi);
    compareEquals(`${name}.screenshot.provenance.path.notOfficialPrefix`, false, screenshotBasename.startsWith('official-'));
    compareEquals(`${name}.screenshot.provenance.path.notOfficialLiveDir`, false, expectedPath.includes('/official-live-'));
    compareEquals(
      `${name}.screenshot.provenance.path.localActionOrPrefix`,
      true,
      expectedPath.includes('/protocol-captures/actions/') || screenshotBasename.startsWith('local-'),
    );
    return;
  }

  if (officialControlled) {
    compareEquals(`${name}.screenshot.provenance.origin`, 'official-claude-ai', screenshot?.origin);
    compareEquals(`${name}.screenshot.provenance.officialClaudeAi`, true, screenshot?.officialClaudeAi);
    compareEquals(`${name}.screenshot.provenance.path.officialPrefix`, true, screenshotBasename.startsWith('official-'));
    compareEquals(`${name}.screenshot.provenance.path.notLocalPrefix`, false, screenshotBasename.startsWith('local-'));
    compareEquals(
      `${name}.screenshot.provenance.path.notLocalProjectsSmoke`,
      false,
      expectedPath.endsWith('/projects-list-detail/screenshot.png'),
    );
    return;
  }

  compareEquals(`${name}.screenshot.provenance.sourceFamily`, true, false);
}

const settingsNetworkExpectations = {
  'settings-general-account': {
    minimumRecords: 31,
    required: [
      ['syncSettings', { method: 'GET', status: 200, pathIncludes: ['/sync/settings'] }],
      ['memorySettings', { method: 'GET', status: 200, pathIncludes: ['/memory/settings'] }],
      ['kycStatus', { method: 'GET', status: 200, pathIncludes: ['/kyc_status'] }],
      ['accountProfile', { method: 'GET', status: 200, pathIncludes: ['/api/account_profile'] }],
      ['ravenEligible', { method: 'GET', status: 200, pathIncludes: ['/api/account/raven_eligible'] }],
      ['discoverableOrganizations', { method: 'GET', status: 200, pathIncludes: ['/api/organizations/discoverable'] }],
      ['organizationRoot', { method: 'GET', status: 200, pathRegex: /\/api\/organizations\/[^/?]+$/ }],
      ['pendingDomainClaim', { method: 'GET', status: 200, pathIncludes: ['/pending_domain_claim'] }],
      ['notificationPreferences', { method: 'GET', status: 200, pathIncludes: ['/notification/preferences'] }],
      ['tokenBakeoff', { method: 'POST', status: 204, pathIncludes: ['/api/auth/token_bakeoff'] }],
      ['deletionAllowed', { method: 'GET', status: 200, pathIncludes: ['/api/account/deletion-allowed'] }],
      ['activeSessions', { method: 'GET', status: 200, pathIncludes: ['/api/auth/sessions/list-active'] }],
      ['accountInvites', { method: 'GET', status: 200, pathIncludes: ['/invites'] }],
      ['coworkSettings', { method: 'GET', status: 200, pathIncludes: ['/cowork_settings'] }],
      ['profileUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.display_name === 'Controlled profile user' }],
      ['appearanceUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.theme === 'dark' }],
      ['appearanceValidation', { method: 'PUT', status: 400, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.theme === 'neon' }],
      [
        'settingsUpdateUnsupportedTopLevelField',
        {
          method: 'PUT',
          status: 400,
          pathIncludes: ['/sync/settings'],
          requestPredicate: (body) => body?.credentialMetadata === 'retired-local-alias',
          responsePredicate: (body) => JSON.stringify(body).includes('settings update field is not supported'),
        },
      ],
      ['unknownModelRejected', { method: 'PUT', status: 400, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.selected_model === 'unsupported-model-probe' }],
      ['modelDefaultUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.selected_model === 'sonnet-4.8' && body?.settings?.effort === 'default' }],
      [
        'modelDefaultAppStartReadback',
        {
          method: 'GET',
          status: 200,
          pathIncludes: ['/app_start'],
          responsePredicate: (body) =>
            body?.account?.settings?.selected_model === 'sonnet-4.8' &&
            body?.account?.settings?.default_model === 'sonnet-4.8' &&
            body?.account?.settings?.effort === 'default' &&
            body?.model_selector_state?.some((item) => item?.model === 'sonnet-4.8' && item?.selection_source === 'default'),
        },
      ],
      ['notificationValidation', { method: 'PUT', status: 400, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.notifications_enabled === 'yes' }],
      ['notificationsUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.notifications_enabled === true }],
      ['notificationChannels', { method: 'POST', status: 200, pathIncludes: ['/notification/channels'], requestPredicate: (body) => body && Object.keys(body).length === 0, responsePredicate: (body) => Array.isArray(body?.channels) }],
      ['copyOrganizationIdAction', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'copy-organization-id' }],
      ['logoutCurrentDeviceGuard', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'logout-current-device' }],
      ['logoutAllDevicesGuard', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'logout-all-devices' }],
      ['deleteAccountGuard', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'delete-account' }],
      ['unknownActionRejected', { method: 'POST', status: 400, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'remove-account-now' }],
      [
        'settingsActionUnsupportedFieldRejected',
        {
          method: 'POST',
          status: 400,
          pathIncludes: ['/settings/actions'],
          requestPredicate: (body) => body?.action === 'copy-organization-id' && body?.credentialMetadata === 'retired-local-alias',
          responsePredicate: (body) => JSON.stringify(body).includes('settings action field is not supported'),
        },
      ],
    ],
  },
  'settings-privacy': {
    minimumRecords: 18,
    required: [
      ['syncSettings', { method: 'GET', status: 200, pathIncludes: ['/sync/settings'] }],
      ['accountProfile', { method: 'GET', status: 200, pathIncludes: ['/api/account_profile'] }],
      ['memorySettings', { method: 'GET', status: 200, pathIncludes: ['/memory/settings'] }],
      ['kycStatus', { method: 'GET', status: 200, pathIncludes: ['/kyc_status'] }],
      ['tokenBakeoff', { method: 'POST', status: 204, pathIncludes: ['/api/auth/token_bakeoff'] }],
      ['notificationChannels', { method: 'POST', status: 200, pathIncludes: ['/notification/channels'] }],
      ['sharedChatsList', { method: 'GET', status: 200, pathIncludes: ['/shared_chats?include_revoked=true'] }],
      ['locationMetadataValidation', { method: 'PUT', status: 400, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.location_metadata_enabled === 'true' }],
      [
        'privacyUnknownFieldValidation',
        {
          method: 'PUT',
          status: 400,
          pathIncludes: ['/sync/settings'],
          requestPredicate: (body) => body?.settings?.privacyCompatibilityAlias === true,
          responsePredicate: (body) => JSON.stringify(body).includes('settings field is not supported'),
        },
      ],
      ['retentionValidation', { method: 'PUT', status: 400, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.data_retention_days === -1 }],
      ['privacyUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.data_training_enabled === true && body?.settings?.data_retention_days === 14 }],
      ['memoryUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.memory_enabled === true && body?.settings?.chat_search_enabled === false }],
      ['settingsReadback', { method: 'GET', status: 200, pathIncludes: ['/sync/settings'] }],
      ['memoryReadback', { method: 'GET', status: 200, pathIncludes: ['/memory/settings'] }],
      [
        'notificationChannelsUnknownFieldValidation',
        {
          method: 'POST',
          status: 400,
          pathIncludes: ['/notification/channels'],
          requestPredicate: (body) => body?.unsupportedFieldProbe === true,
          responsePredicate: (body) => JSON.stringify(body).includes('notification channels field is not supported'),
        },
      ],
      ['sharedChatsAction', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'shared-chats' }],
      ['export', { method: 'GET', status: 200, pathIncludes: ['/settings/export'] }],
      ['unknownActionRejected', { method: 'POST', status: 400, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'logout-official-session' }],
    ],
  },
  'settings-billing-usage': {
    minimumRecords: 18,
    required: [
      ['discoverableOrganizations', { method: 'GET', status: 200, pathIncludes: ['/api/organizations/discoverable'] }],
      ['subscriptionDetails', { method: 'GET', status: 200, pathIncludes: ['/subscription_details'] }],
      ['stripeBalance', { method: 'GET', status: 200, pathIncludes: ['/api/stripe/'] }],
      ['giftPurchaseEligibility', { method: 'GET', status: 200, pathIncludes: ['/gift/purchase_eligibility'] }],
      ['currentUserAccess', { method: 'GET', status: 200, pathIncludes: ['/current_user_access'] }],
      ['accountMarketplaces', { method: 'GET', status: 200, pathIncludes: ['/marketplaces/list-account-marketplaces'] }],
      ['defaultMarketplaces', { method: 'GET', status: 200, pathIncludes: ['/marketplaces/list-default-marketplaces'] }],
      ['monthlyPricing', { method: 'POST', status: 200, pathIncludes: ['/consumer_pricing'], requestPredicate: (body) => body?.billingInterval === 'monthly' }],
      ['yearlyPricing', { method: 'POST', status: 200, pathIncludes: ['/consumer_pricing'], requestPredicate: (body) => body?.billingInterval === 'yearly' }],
      [
        'pricingValidation',
        {
          method: 'POST',
          status: 400,
          pathIncludes: ['/consumer_pricing'],
          requestPredicate: (body) => body?.billingInterval === 'lifetime',
          responsePredicate: (body) => JSON.stringify(body).includes('billingInterval is not supported'),
        },
      ],
      [
        'pricingUnknownFieldValidation',
        {
          method: 'POST',
          status: 400,
          pathIncludes: ['/consumer_pricing'],
          requestPredicate: (body) => body?.unsupportedFieldProbe === true,
          responsePredicate: (body) => JSON.stringify(body).includes('consumer pricing field is not supported'),
        },
      ],
      ['pausedSubscription', { method: 'GET', status: 200, pathIncludes: ['/paused_subscription_details'] }],
      ['overageSpendLimit', { method: 'GET', status: 200, pathIncludes: ['/overage_spend_limit'] }],
      ['cachedSubscription', { method: 'GET', status: 200, pathIncludes: ['/subscription_details?cached=true'] }],
      ['overageCreditGrant', { method: 'GET', status: 200, pathIncludes: ['/overage_credit_grant'] }],
      ['prepaidCredits', { method: 'GET', status: 200, pathIncludes: ['/prepaid/credits'] }],
      ['paymentMethod', { method: 'GET', status: 200, pathIncludes: ['/payment_method'] }],
      ['usage', { method: 'GET', status: 200, pathIncludes: ['/usage'] }],
    ],
  },
  'settings-capabilities-developer': {
    minimumRecords: 19,
    required: [
      ['memorySettings', { method: 'GET', status: 200, pathIncludes: ['/memory/settings'] }],
      ['memoryList', { method: 'GET', status: 200, pathRegex: /\/memory$/ }],
      ['capabilityUpdate', { method: 'PUT', status: 200, pathIncludes: ['/sync/settings'], requestPredicate: (body) => body?.settings?.memory_enabled === true && body?.settings?.chat_search_enabled === true }],
      ['memoryReadback', { method: 'GET', status: 200, pathIncludes: ['/memory/settings'] }],
      ['memoryListReadback', { method: 'GET', status: 200, pathRegex: /\/memory$/ }],
      [
        'claudeCodeUserSettingsReadback',
        {
          method: 'GET',
          status: 200,
          pathIncludes: ['/claude_code/organizations/', '/user_settings'],
          responsePredicate: (body) => body?.content?.entries?.['ccd/dframe-starred-cowork-remote'] === 'false',
        },
      ],
      [
        'capabilitiesAppStartReadback',
        {
          method: 'GET',
          status: 200,
          pathIncludes: ['/app_start'],
          responsePredicate: (body) =>
            body?.features?.memory === true &&
            body?.features?.ai_powered_artifacts === true &&
            body?.account?.settings?.enabled_artifacts_attachments === true,
        },
      ],
      ['memoryStartImportAction', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'memory-start-import' }],
      ['mcpBootstrap', { method: 'GET', status: 200, pathIncludes: ['/mcp/v2/bootstrap'] }],
      ['mcpBootstrapSearch', { method: 'GET', status: 200, pathIncludes: ['/mcp/v2/bootstrap?searchQuery=Code'], responsePredicate: (body) => body?.skills?.some((skill) => skill.name === 'Code review') }],
      ['claudeCodeOauthTokens', { method: 'GET', status: 200, pathIncludes: ['/oauth_tokens?application_slug=claude-code'] }],
      ['claudeCodeReferral', { method: 'GET', status: 200, pathIncludes: ['/referral/eligibility?campaign=claude_code_guest_pass'] }],
      ['claudeCodeTokenDeleteAction', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'claude-code-token-delete' }],
      ['claudeCodeManageAction', { method: 'POST', status: 200, pathIncludes: ['/settings/actions'], requestPredicate: (body) => body?.action === 'claude-code-manage' }],
      [
        'chromeExperience',
        {
          method: 'GET',
          status: 200,
          pathIncludes: ['/experiences/claude_web?locale=en-US'],
          responsePredicate: (body) =>
            Array.isArray(body?.experiences) &&
            body.experiences.some((experience) => experience?.key === 'claude_web' && experience.enabled === true) &&
            body?.rules?.global &&
            body?.rules?.placements,
        },
      ],
      ['ravenEligible', { method: 'GET', status: 200, pathIncludes: ['/api/account/raven_eligible'] }],
      [
        'domainValidation',
        {
          method: 'PUT',
          status: 400,
          pathIncludes: ['/sync/settings'],
          requestPredicate: (body) => Array.isArray(body?.settings?.code_execution_allowed_domains),
          responsePredicate: (body) => JSON.stringify(body).includes('code_execution_allowed_domains must be a non-empty string array'),
        },
      ],
      [
        'chromePolicyValidation',
        {
          method: 'PUT',
          status: 400,
          pathIncludes: ['/sync/settings'],
          requestPredicate: (body) => body?.settings?.browser_extension_default_policy === 'always',
          responsePredicate: (body) => JSON.stringify(body).includes('browser_extension_default_policy is not supported'),
        },
      ],
      [
        'codeAppearanceValidation',
        {
          method: 'PUT',
          status: 400,
          pathIncludes: ['/sync/settings'],
          requestPredicate: (body) => body?.settings?.claude_code_appearance === 'neon',
          responsePredicate: (body) => JSON.stringify(body).includes('claude_code_appearance is not supported'),
        },
      ],
    ],
  },
};

await main();

async function checkSettingsActionEvidence(actionDir, actionName) {
  const expectations = settingsNetworkExpectations[actionName];
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.settingsRecords`);
  compareAtLeast(`${actionName}.network.settingsRecordCount`, networkRecords.length, expectations.minimumRecords);
  for (const [id, matcher] of expectations.required) {
    const found = networkRecords.find((record) => matchesNetworkRecord(record, matcher));
    compareTruthy(`${actionName}.network.${id}`, found);
  }
  checkSettingsRequestShapes(actionName, networkRecords);
}

function checkSettingsRequestShapes(actionName, networkRecords) {
  const syncSettingsWrites = networkRecords.filter(
    (record) => record.method === 'PUT' && typeof record.path === 'string' && record.path.includes('/sync/settings'),
  );
  const actionRequests = networkRecords.filter(
    (record) => record.method === 'POST' && typeof record.path === 'string' && record.path.includes('/settings/actions'),
  );

  if (actionName === 'settings-billing-usage') {
    compareEquals(`${actionName}.network.syncSettingsWriteShape.readOnly`, 0, syncSettingsWrites.length);
    compareEquals(`${actionName}.network.settingsActionShape.readOnly`, 0, actionRequests.length);
    return;
  }

  compareAtLeast(`${actionName}.network.syncSettingsWriteShape.records`, syncSettingsWrites.length, 1);
  for (const [index, record] of syncSettingsWrites.entries()) {
    if (record.status >= 200 && record.status < 300) {
      compareEquals(`${actionName}.network.syncSettingsWriteShape.${index}.topLevelKeys`, true, requestBodyKeysMatch(record.requestBody, ['settings']));
    } else if (record.status === 400) {
      compareEquals(
        `${actionName}.network.syncSettingsWriteShape.${index}.rejectedUnsupportedShape`,
        true,
        requestBodyKeysMatch(record.requestBody, ['settings']) || JSON.stringify(record.responseBody).includes('settings update field is not supported'),
      );
    }
    if (record.status >= 200 && record.status < 300) {
      compareEquals(
        `${actionName}.network.syncSettingsWriteShape.${index}.settingsKeys`,
        true,
        requestBodyKeysAllowed(record.requestBody?.settings, officialSettingsWireKeys),
      );
    } else if (record.status === 400) {
      compareEquals(
        `${actionName}.network.syncSettingsWriteShape.${index}.settingsKeysOrRejectedUnsupportedField`,
        true,
        requestBodyKeysAllowed(record.requestBody?.settings, officialSettingsWireKeys) ||
          JSON.stringify(record.responseBody).includes('settings field is not supported'),
      );
    }
  }

  compareAtLeast(`${actionName}.network.settingsActionShape.records`, actionRequests.length, 1);
  for (const [index, record] of actionRequests.entries()) {
    if (record.status >= 200 && record.status < 300) {
      compareEquals(`${actionName}.network.settingsActionShape.${index}.topLevelKeys`, true, requestBodyKeysMatch(record.requestBody, officialSettingsActionKeys));
      compareEquals(
        `${actionName}.network.settingsActionShape.${index}.knownProtocolAction`,
        true,
        settingsActionIdSet.has(record.requestBody?.action),
      );
    } else if (record.status === 400) {
      compareEquals(
        `${actionName}.network.settingsActionShape.${index}.rejectedUnknownAction`,
        true,
        (typeof record.requestBody?.action === 'string' && !settingsActionIdSet.has(record.requestBody.action)) ||
          JSON.stringify(record.responseBody).includes('settings action field is not supported'),
      );
    }
  }
}

async function checkSettingsActionProtocolEvidenceCoverage() {
  const protocolActionIds = new Set(settingsActionIds);
  compareEquals('settingsActions.protocol.countMatchesEvidenceMap', settingsActionIds.length, Object.keys(settingsActionEvidenceDirs).length);

  for (const mappedAction of Object.keys(settingsActionEvidenceDirs)) {
    compareTruthy(`settingsActions.evidenceMap.${mappedAction}.knownProtocolAction`, protocolActionIds.has(mappedAction));
  }

  const recordsByActionDir = new Map();
  for (const actionId of settingsActionIds) {
    const evidenceDir = settingsActionEvidenceDirs[actionId];
    compareTruthy(`settingsActions.${actionId}.evidenceDirMapped`, evidenceDir);
    if (!evidenceDir) continue;

    if (!recordsByActionDir.has(evidenceDir)) {
      recordsByActionDir.set(
        evidenceDir,
        await readNdjsonRecords(
          path.join(actionsRoot, evidenceDir, 'network.ndjson'),
          `${evidenceDir}.network.settingsActionProtocolCoverage`,
        ),
      );
    }

    const found = recordsByActionDir.get(evidenceDir).find((record) =>
      matchesNetworkRecord(record, {
        method: 'POST',
        status: 200,
        pathIncludes: ['/settings/actions'],
        requestPredicate: (body) => body?.action === actionId,
        responsePredicate: (body) => isSettingsActionReceipt(body?.receipt, actionId),
      }),
    );
    compareTruthy(`settingsActions.${actionId}.networkReceipt`, found);
  }
}

function isSettingsActionReceipt(receipt, actionId) {
  const expectedStatus = expectedSettingsActionReceiptStatus(actionId);
  return (
    receipt &&
    typeof receipt === 'object' &&
    typeof receipt.id === 'string' &&
    receipt.id.startsWith('settings-action-') &&
    receipt.action === actionId &&
    receipt.status === expectedStatus &&
    typeof receipt.generatedAt === 'string' &&
    !Number.isNaN(Date.parse(receipt.generatedAt)) &&
    typeof receipt.title === 'string' &&
    receipt.title.trim().length > 0 &&
    typeof receipt.summary === 'string' &&
    receipt.summary.trim().length > 0 &&
    Array.isArray(receipt.details) &&
    receipt.details.length > 0 &&
    receipt.details.every((detail) => typeof detail === 'string' && detail.trim().length > 0) &&
    (receipt.metadata === undefined || (receipt.metadata && typeof receipt.metadata === 'object' && !Array.isArray(receipt.metadata)))
  );
}

async function checkSettingsVisualNetworkContextEvidence(actionDir) {
  const actionName = 'settings-visual';
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.contextRecords`);
  const summary = await readJsonFile(path.join(actionDir, 'browser-smoke-summary.json'), `${actionName}.browserSmokeSummary`);
  const sectionEntries = Object.entries(settingsVisualSections);
  const expectedRoutes = sectionEntries.map(([, route]) => route);
  const phases = [...new Set(networkRecords.map((record) => record.settingsPhase).filter(Boolean))].sort();

  compareEquals(`${actionName}.browserSmokeSummary.ok`, true, summary?.ok);
  compareEquals(`${actionName}.browserSmokeSummary.renderedRoutes`, expectedRoutes, summary?.renderedRoutes);
  checkSettingsVisualRouteLifecycle(actionName, summary);
  compareEquals(
    `${actionName}.network.contextPhases`,
    [
      'primary-section',
      'settings-customize-nav-links',
      'settings-nav-click-sequence',
      'settings-route-lifecycle',
      'settings-screenshot',
      'viewport-matrix',
    ],
    phases,
  );
  compareAtLeast(`${actionName}.network.contextRecords`, networkRecords.length, 500);
  checkSettingsVisualActionReceipt(actionName, summary, networkRecords);
  checkSettingsVisualCustomizeSearchEvidence(actionName, summary);
  checkSettingsVisualCustomizeEntryTargets(actionName, summary);

  for (const [section, route] of sectionEntries) {
    const sectionRecords = networkRecords.filter((record) => record.settingsSection === section);
    const primaryRecords = sectionRecords.filter((record) => record.settingsPhase === 'primary-section');
    const viewportRecords = sectionRecords.filter((record) => record.settingsPhase === 'viewport-matrix');
    const summaryGroup = summary?.networkBySection?.[section];

    compareAtLeast(`${actionName}.network.${section}.records`, sectionRecords.length, 1);
    compareAtLeast(`${actionName}.network.${section}.primaryRecords`, primaryRecords.length, 1);
    compareAtLeast(`${actionName}.network.${section}.viewportMatrixRecords`, viewportRecords.length, settingsVisualViewports.length);
    compareEquals(`${actionName}.network.${section}.primaryRoute`, true, primaryRecords.every((record) => record.settingsRoute === route));
    compareEquals(`${actionName}.network.${section}.viewportRoute`, true, viewportRecords.every((record) => record.settingsRoute === route));
    compareTruthy(
      `${actionName}.network.${section}.jsonShape`,
      sectionRecords.find((record) => record.status === 200 && isJsonResponse(record) && record.responseBodyShape),
    );
    const acceptedSummaryRoutes = section === 'general' ? [route, '/settings/general'] : [route];
    compareEquals(`${actionName}.networkBySection.${section}.route`, true, acceptedSummaryRoutes.includes(summaryGroup?.route));
    compareEquals(`${actionName}.networkBySection.${section}.totalMatchesRaw`, sectionRecords.length, summaryGroup?.total);
    compareEquals(`${actionName}.networkBySection.${section}.primaryMatchesRaw`, primaryRecords.length, summaryGroup?.primaryTotal);
    compareEquals(`${actionName}.networkBySection.${section}.viewportMatchesRaw`, viewportRecords.length, summaryGroup?.viewportMatrixTotal);
    compareAtLeast(`${actionName}.networkBySection.${section}.paths`, summaryGroup?.paths?.length ?? 0, 1);
    checkSettingsVisualNetworkSummaryPaths(actionName, section, sectionRecords, summaryGroup?.paths ?? []);

    for (const viewport of settingsVisualViewports) {
      const viewportSectionRecords = viewportRecords.filter((record) => record.settingsViewport === viewport);
      const effectiveViewportSectionRecords =
        viewport === 'desktop-1440x900' && viewportSectionRecords.length === 0 ? primaryRecords : viewportSectionRecords;
      compareAtLeast(`${actionName}.network.${viewport}.${section}.records`, effectiveViewportSectionRecords.length, 1);
      compareTruthy(
        `${actionName}.network.${viewport}.${section}.jsonShape`,
        effectiveViewportSectionRecords.find((record) => record.status === 200 && isJsonResponse(record) && record.responseBodyShape),
      );
      compareTruthy(`${actionName}.viewportMatrix.${viewport}.${section}.summaryPresent`, summary?.viewportMatrix?.[viewport]?.sections?.[section]);
    }
  }
}

function checkSettingsVisualRouteLifecycle(actionName, summary) {
  for (const key of [
    'settingsGeneralPath',
    'rootSettingsHash',
    'settingsTrailingSlash',
    'settingsUnknownDeepPath',
    'legacyCustomizeHash',
  ]) {
    const lifecycle = summary?.routeLifecycle?.[key];
    compareTruthy(`${actionName}.browserSmokeSummary.routeLifecycle.${key}.present`, lifecycle);
    compareEquals(`${actionName}.browserSmokeSummary.routeLifecycle.${key}.pathname`, '/new', lifecycle?.pathname);
    compareEquals(
      `${actionName}.browserSmokeSummary.routeLifecycle.${key}.hash`,
      `#settings/${officialSettingsSectionHashes.general}`,
      lifecycle?.hash,
    );
    compareEquals(`${actionName}.browserSmokeSummary.routeLifecycle.${key}.dialogPresent`, true, lifecycle?.dialogPresent);
    compareEquals(`${actionName}.browserSmokeSummary.routeLifecycle.${key}.activeSection`, 'general', lifecycle?.activeSection);
    compareEquals(`${actionName}.browserSmokeSummary.routeLifecycle.${key}.activeNavText`, 'General', lifecycle?.activeNavText);
  }
}

function checkSettingsVisualCustomizeSearchEvidence(actionName, summary) {
  const customizeNoResults = summary?.metrics?.general?.interactions?.searchResults?.customizeNoResults;
  compareEquals(`${actionName}.search.customizeNoResults.query`, 'Customize', customizeNoResults?.query);
  compareEquals(`${actionName}.search.customizeNoResults.resultCount`, 0, customizeNoResults?.resultCount);
  compareEquals(`${actionName}.search.customizeNoResults.message`, 'No matching settings', customizeNoResults?.message?.text);
  compareEquals(`${actionName}.search.customizeNoResults.listRole`, 'listbox', customizeNoResults?.list?.role);
  compareEquals(
    `${actionName}.search.sourceItems.excludeCustomizeToken`,
    0,
    officialSettingsSearchItems.filter((item) => {
      const searchableText = [item.title, item.detail, ...(item.keywords ?? [])].join(' ').toLowerCase();
      return searchableText.includes('customize');
    }).length,
  );
}

function checkSettingsVisualCustomizeEntryTargets(actionName, summary) {
  const expected = [
    ['Skills', '/customize/skills'],
    ['Connectors', '/customize/connectors'],
    ['Plugins', '/customize'],
  ];
  const sidebarEntries = summary?.settingsSidebarStructure?.customizeEntries ?? [];
  const smokeEntries = summary?.customizeNavLinks?.before?.links ?? [];

  compareEquals(`${actionName}.customizeEntryTargets.sidebar.count`, expected.length, sidebarEntries.length);
  compareEquals(`${actionName}.customizeEntryTargets.smoke.count`, expected.length, smokeEntries.length);

  for (const [index, [label, targetHref]] of expected.entries()) {
    const sidebarEntry = sidebarEntries[index];
    const smokeEntry = smokeEntries[index];
    compareEquals(`${actionName}.customizeEntryTargets.sidebar.${label}.tag`, 'button', sidebarEntry?.tag);
    compareEquals(`${actionName}.customizeEntryTargets.sidebar.${label}.href`, null, sidebarEntry?.href ?? null);
    compareEquals(`${actionName}.customizeEntryTargets.sidebar.${label}.targetHref`, targetHref, sidebarEntry?.targetHref);
    compareEquals(`${actionName}.customizeEntryTargets.smoke.${label}.tag`, 'button', smokeEntry?.tag);
    compareEquals(`${actionName}.customizeEntryTargets.smoke.${label}.href`, null, smokeEntry?.href ?? null);
    compareEquals(`${actionName}.customizeEntryTargets.smoke.${label}.targetHref`, targetHref, smokeEntry?.targetHref);
  }
}

function checkSettingsVisualActionReceipt(actionName, summary, networkRecords) {
  const receipt = summary?.metrics?.general?.interactions?.actionReceipt;
  const actionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'general' &&
      record.requestBody?.action === 'copy-organization-id',
  );

  compareEquals(`${actionName}.browserSmoke.actionReceipt.beforePresent`, true, receipt?.before?.present);
  compareSettingsActionReceiptResult(`${actionName}.browserSmoke.actionReceipt`, receipt, 'Organization ID result');
  compareEquals(`${actionName}.browserSmoke.actionReceipt.status`, 'Complete', receipt?.receipt?.status);
  compareEquals(`${actionName}.browserSmoke.actionReceipt.title`, 'Organization ID', receipt?.receipt?.title);
  compareEquals(`${actionName}.browserSmoke.actionReceipt.doneCloses`, false, receipt?.afterDone?.resultPresent);
  compareTruthy(`${actionName}.network.actionReceipt.post`, actionRecord);
  compareEquals(`${actionName}.network.actionReceipt.requestShape`, true, requestBodyKeysMatch(actionRecord?.requestBody, officialSettingsActionKeys));
  compareEquals(`${actionName}.network.actionReceipt.responseAction`, 'copy-organization-id', actionRecord?.responseBody?.receipt?.action);
  compareEquals(`${actionName}.network.actionReceipt.responseStatus`, 'complete', actionRecord?.responseBody?.receipt?.status);

  const chromeSessionMenu = summary?.metrics?.account?.interactions?.chromeSessionMenu;
  const oldChromeSessionMenu = summary?.metrics?.account?.interactions?.oldChromeSessionMenu;
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.beforePresent`, true, oldChromeSessionMenu?.before?.present);
  compareEquals(
    `${actionName}.browserSmoke.oldChromeSessionMenu.beforeAria`,
    true,
    (oldChromeSessionMenu?.before?.ariaLabel ?? '').includes('Session actions for Chrome (Windows) created Jun 18'),
  );
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.role`, 'menu', oldChromeSessionMenu?.menu?.menu?.role);
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.text`, 'Terminate', oldChromeSessionMenu?.menu?.menu?.text);
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.itemRole`, 'menuitem', oldChromeSessionMenu?.menu?.item?.role);
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.itemText`, 'Terminate', oldChromeSessionMenu?.menu?.item?.text);
  compareEquals(`${actionName}.browserSmoke.oldChromeSessionMenu.closes`, false, oldChromeSessionMenu?.afterClose?.menuPresent);

  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.beforePresent`, true, chromeSessionMenu?.before?.present);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.beforeAria`, 'Session actions for Chrome (Windows) (current session)', chromeSessionMenu?.before?.ariaLabel);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.role`, 'menu', chromeSessionMenu?.menu?.menu?.role);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.text`, 'Log out', chromeSessionMenu?.menu?.menu?.text);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.itemRole`, 'menuitem', chromeSessionMenu?.menu?.item?.role);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.itemText`, 'Log out', chromeSessionMenu?.menu?.item?.text);
  compareEquals(`${actionName}.browserSmoke.chromeSessionMenu.closes`, false, chromeSessionMenu?.afterClose?.menuPresent);
  compareEquals(
    `${actionName}.network.chromeSessionMenu.noImmediateSettingsAction`,
    false,
    networkRecords.some(
      (record) =>
        record.method === 'POST' &&
        typeof record.path === 'string' &&
        record.path.includes('/settings/actions') &&
        record.settingsSection === 'account' &&
        (record.requestBody?.action === 'chrome-session' || record.requestBody?.action === 'backend-session'),
    ),
  );

  const usageCredits = summary?.metrics?.usage?.interactions?.usageCredits;
  compareEquals(`${actionName}.browserSmoke.usageCredits.hash`, '#settings/usage', usageCredits?.hash);
  compareEquals(`${actionName}.browserSmoke.usageCredits.activeSection`, 'usage', usageCredits?.activeSection);
  compareEquals(`${actionName}.browserSmoke.usageCredits.heading`, 'Plan usage limitsMax (20x)', usageCredits?.heading?.text);
  compareEquals(`${actionName}.browserSmoke.usageCredits.creditText`, 'Turn on usage credits to keep using Claude if you hit a limit. Learn more', usageCredits?.creditsRow?.text);
  compareEquals(`${actionName}.browserSmoke.usageCredits.switchAriaHidden`, 'true', usageCredits?.switchAriaHidden);
  compareEquals(`${actionName}.browserSmoke.usageCredits.interactiveSwitchInputPresent`, false, usageCredits?.interactiveSwitchInputPresent);
  compareEquals(`${actionName}.browserSmoke.usageCredits.meterLabels`, ['Current session', 'All models', 'Sonnet only'], usageCredits?.meterLabels);
  compareEquals(`${actionName}.browserSmoke.usageCredits.progressLabels`, ['7% used', '6% used', '0% used'], usageCredits?.progressLabels);

  const privacyReceipt = summary?.metrics?.privacy?.interactions?.actionReceipt;
  const privacyActionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'privacy' &&
      record.requestBody?.action === 'shared-chats',
  );

  compareEquals(`${actionName}.browserSmoke.privacyActionReceipt.beforePresent`, true, privacyReceipt?.before?.present);
  compareSettingsActionReceiptResult(`${actionName}.browserSmoke.privacyActionReceipt`, privacyReceipt, 'Shared chats result');
  compareEquals(`${actionName}.browserSmoke.privacyActionReceipt.status`, 'Complete', privacyReceipt?.receipt?.status);
  compareEquals(`${actionName}.browserSmoke.privacyActionReceipt.title`, 'Shared chats', privacyReceipt?.receipt?.title);
  compareEquals(`${actionName}.browserSmoke.privacyActionReceipt.doneCloses`, false, privacyReceipt?.afterDone?.resultPresent);
  compareTruthy(`${actionName}.network.privacyActionReceipt.post`, privacyActionRecord);
  compareEquals(`${actionName}.network.privacyActionReceipt.requestShape`, true, requestBodyKeysMatch(privacyActionRecord?.requestBody, officialSettingsActionKeys));
  compareEquals(`${actionName}.network.privacyActionReceipt.responseAction`, 'shared-chats', privacyActionRecord?.responseBody?.receipt?.action);
  compareEquals(`${actionName}.network.privacyActionReceipt.responseStatus`, 'complete', privacyActionRecord?.responseBody?.receipt?.status);
  compareEquals(`${actionName}.network.privacyActionReceipt.externalPublish`, false, privacyActionRecord?.responseBody?.receipt?.metadata?.externalPublish);

  const dataExport = summary?.metrics?.privacy?.interactions?.dataExport;
  const dataExportRecord = networkRecords.find(
    (record) =>
      record.method === 'GET' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/export') &&
      record.settingsSection === 'privacy',
  );

  compareEquals(`${actionName}.browserSmoke.dataExport.beforePresent`, true, dataExport?.before?.present);
  compareEquals(`${actionName}.browserSmoke.dataExport.beforeText`, 'Export data', dataExport?.before?.text);
  compareEquals(`${actionName}.browserSmoke.dataExport.afterPresent`, true, dataExport?.after?.present);
  compareEquals(`${actionName}.browserSmoke.dataExport.afterText`, 'Exported', dataExport?.after?.text);
  compareEquals(`${actionName}.browserSmoke.dataExport.activeSection`, 'privacy', dataExport?.activeSection);
  compareEquals(`${actionName}.browserSmoke.dataExport.hash`, '#settings/data-privacy-controls', dataExport?.hash);
  compareTruthy(`${actionName}.network.dataExport.get`, dataExportRecord);
  compareEquals(`${actionName}.network.dataExport.status`, 200, dataExportRecord?.status);
  compareEquals(`${actionName}.network.dataExport.shape`, true, Array.isArray(dataExportRecord?.responseBodyShape?.keys) && dataExportRecord.responseBodyShape.keys.includes('export'));
  compareEquals(`${actionName}.network.dataExport.source`, 'claude-web', dataExportRecord?.responseBody?.export?.source);
  compareEquals(`${actionName}.network.dataExport.version`, 1, dataExportRecord?.responseBody?.export?.version);
  compareEquals(`${actionName}.network.dataExport.conversationCount`, 1, dataExportRecord?.responseBody?.export?.counts?.conversations);
  compareEquals(`${actionName}.network.dataExport.projectCount`, 2, dataExportRecord?.responseBody?.export?.counts?.projects);
  compareEquals(
    `${actionName}.network.dataExport.safety.cookiesExcluded`,
    true,
    (dataExportRecord?.responseBody?.export?.safety?.excludes ?? []).includes('official Claude cookies'),
  );
  compareEquals(
    `${actionName}.network.dataExport.safety.authExcluded`,
    true,
    (dataExportRecord?.responseBody?.export?.safety?.excludes ?? []).includes('official Claude authorization headers'),
  );
  compareEquals(
    `${actionName}.network.dataExport.sharedChatsLength`,
    true,
    Number.isInteger(dataExportRecord?.responseBody?.export?.data?.sharedChatsLength) &&
      dataExportRecord.responseBody.export.data.sharedChatsLength >= 0,
  );

  const memoryPreferencesNavigation = summary?.metrics?.privacy?.interactions?.memoryPreferencesNavigation;
  const memorySettingsRecord = networkRecords.find(
    (record) =>
      record.method === 'GET' &&
      typeof record.path === 'string' &&
      record.path.includes('/memory/settings') &&
      record.settingsSection === 'privacy' &&
      record.status === 200,
  );
  const memoryRecord = networkRecords.find(
    (record) =>
      record.method === 'GET' &&
      typeof record.path === 'string' &&
      /\/memory$/.test(record.path) &&
      record.settingsSection === 'privacy' &&
      record.status === 200,
  );

  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.beforePresent`, true, memoryPreferencesNavigation?.before?.present);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.beforeText`, 'Manage', memoryPreferencesNavigation?.before?.text);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.hash`, '#settings/capabilities', memoryPreferencesNavigation?.hash);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.activeSection`, 'capabilities', memoryPreferencesNavigation?.activeSection);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.activeNav`, 'Capabilities', memoryPreferencesNavigation?.activeNav?.text);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.memoryHeading`, 'Memory', memoryPreferencesNavigation?.memoryHeading?.text);
  compareEquals(`${actionName}.browserSmoke.memoryPreferencesNavigation.searchToggle`, true, memoryPreferencesNavigation?.searchToggle?.checked);
  compareTruthy(`${actionName}.network.memoryPreferencesNavigation.memorySettings`, memorySettingsRecord);
  compareEquals(`${actionName}.network.memoryPreferencesNavigation.memorySettingsShape`, true, Array.isArray(memorySettingsRecord?.responseBodyShape?.keys) && memorySettingsRecord.responseBodyShape.keys.includes('enabled_saffron_search'));
  compareTruthy(`${actionName}.network.memoryPreferencesNavigation.memory`, memoryRecord);
  compareEquals(`${actionName}.network.memoryPreferencesNavigation.memoryShape`, true, Array.isArray(memoryRecord?.responseBodyShape?.keys) && memoryRecord.responseBodyShape.keys.includes('memory'));

  const startImportReceipt = summary?.metrics?.capabilities?.interactions?.startImportReceipt;
  const startImportActionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'capabilities' &&
      record.requestBody?.action === 'memory-start-import',
  );

  compareEquals(`${actionName}.browserSmoke.startImportReceipt.beforePresent`, true, startImportReceipt?.before?.present);
  compareSettingsActionReceiptResult(`${actionName}.browserSmoke.startImportReceipt`, startImportReceipt, 'Start import result');
  compareEquals(`${actionName}.browserSmoke.startImportReceipt.status`, 'Complete', startImportReceipt?.receipt?.status);
  compareEquals(`${actionName}.browserSmoke.startImportReceipt.title`, 'Start import', startImportReceipt?.receipt?.title);
  compareEquals(`${actionName}.browserSmoke.startImportReceipt.doneCloses`, false, startImportReceipt?.afterDone?.resultPresent);
  compareTruthy(`${actionName}.network.startImportReceipt.post`, startImportActionRecord);
  compareEquals(`${actionName}.network.startImportReceipt.requestShape`, true, requestBodyKeysMatch(startImportActionRecord?.requestBody, officialSettingsActionKeys));
  compareEquals(`${actionName}.network.startImportReceipt.responseAction`, 'memory-start-import', startImportActionRecord?.responseBody?.receipt?.action);
  compareEquals(`${actionName}.network.startImportReceipt.responseStatus`, 'complete', startImportActionRecord?.responseBody?.receipt?.status);
  compareEquals(`${actionName}.network.startImportReceipt.importedExternalData`, false, startImportActionRecord?.responseBody?.receipt?.metadata?.importedExternalData);

  const skillsMovedLink = summary?.metrics?.capabilities?.interactions?.skillsMovedLink;
  const retiredCustomizeActionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'capabilities' &&
      record.requestBody?.action === 'skills-customize',
  );

  compareEquals(`${actionName}.browserSmoke.skillsMovedLink.present`, true, skillsMovedLink?.before?.present);
  compareEquals(`${actionName}.browserSmoke.skillsMovedLink.text`, 'Customize', skillsMovedLink?.before?.text);
  compareEquals(`${actionName}.browserSmoke.skillsMovedLink.href`, '/customize/skills', skillsMovedLink?.before?.href);
  compareEquals(`${actionName}.browserSmoke.skillsMovedLink.context`, 'Skills have moved to Customize.', skillsMovedLink?.context);
  compareEquals(`${actionName}.network.retiredSkillsCustomizeAction.absent`, undefined, retiredCustomizeActionRecord?.requestBody?.action);

  const tokenDeleteReceipt = summary?.metrics?.developer?.interactions?.tokenDeleteReceipt;
  const tokenDeleteActionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'developer' &&
      record.requestBody?.action === 'claude-code-token-delete',
  );

  compareEquals(`${actionName}.browserSmoke.tokenDeleteReceipt.beforePresent`, true, tokenDeleteReceipt?.before?.present);
  compareSettingsActionReceiptResult(`${actionName}.browserSmoke.tokenDeleteReceipt`, tokenDeleteReceipt, 'Delete result');
  compareEquals(`${actionName}.browserSmoke.tokenDeleteReceipt.status`, 'Complete', tokenDeleteReceipt?.receipt?.status);
  compareEquals(`${actionName}.browserSmoke.tokenDeleteReceipt.title`, 'Delete', tokenDeleteReceipt?.receipt?.title);
  compareEquals(`${actionName}.browserSmoke.tokenDeleteReceipt.doneCloses`, false, tokenDeleteReceipt?.afterDone?.resultPresent);
  compareTruthy(`${actionName}.network.tokenDeleteReceipt.post`, tokenDeleteActionRecord);
  compareEquals(`${actionName}.network.tokenDeleteReceipt.requestShape`, true, requestBodyKeysMatch(tokenDeleteActionRecord?.requestBody, officialSettingsActionKeys));
  compareEquals(`${actionName}.network.tokenDeleteReceipt.responseAction`, 'claude-code-token-delete', tokenDeleteActionRecord?.responseBody?.receipt?.action);
  compareEquals(`${actionName}.network.tokenDeleteReceipt.responseStatus`, 'complete', tokenDeleteActionRecord?.responseBody?.receipt?.status);
  compareEquals(`${actionName}.network.tokenDeleteReceipt.officialTokenStored`, false, tokenDeleteActionRecord?.responseBody?.receipt?.metadata?.officialTokenStored);
  compareEquals(`${actionName}.network.tokenDeleteReceipt.officialCredentialsTouched`, false, tokenDeleteActionRecord?.responseBody?.receipt?.metadata?.officialCredentialsTouched);

  const developerReceipt = summary?.metrics?.developer?.interactions?.actionReceipt;
  const developerActionRecord = networkRecords.find(
    (record) =>
      record.method === 'POST' &&
      typeof record.path === 'string' &&
      record.path.includes('/settings/actions') &&
      record.settingsSection === 'developer' &&
      record.requestBody?.action === 'claude-code-manage',
  );

  compareEquals(`${actionName}.browserSmoke.developerActionReceipt.beforePresent`, true, developerReceipt?.before?.present);
  compareSettingsActionReceiptResult(`${actionName}.browserSmoke.developerActionReceipt`, developerReceipt, 'Manage result');
  compareEquals(`${actionName}.browserSmoke.developerActionReceipt.status`, 'Complete', developerReceipt?.receipt?.status);
  compareEquals(`${actionName}.browserSmoke.developerActionReceipt.title`, 'Manage', developerReceipt?.receipt?.title);
  compareEquals(`${actionName}.browserSmoke.developerActionReceipt.doneCloses`, false, developerReceipt?.afterDone?.resultPresent);
  compareTruthy(`${actionName}.network.developerActionReceipt.post`, developerActionRecord);
  compareEquals(`${actionName}.network.developerActionReceipt.requestShape`, true, requestBodyKeysMatch(developerActionRecord?.requestBody, officialSettingsActionKeys));
  compareEquals(`${actionName}.network.developerActionReceipt.responseAction`, 'claude-code-manage', developerActionRecord?.responseBody?.receipt?.action);
  compareEquals(`${actionName}.network.developerActionReceipt.responseStatus`, 'complete', developerActionRecord?.responseBody?.receipt?.status);
  compareEquals(`${actionName}.network.developerActionReceipt.codeFontFamily`, 'System', developerActionRecord?.responseBody?.receipt?.metadata?.codeFontFamily);
}

function compareSettingsActionReceiptResult(name, receipt, ariaLabel) {
  compareEquals(`${name}.resultRole`, 'status', receipt?.receipt?.result?.role);
  compareEquals(`${name}.resultLabel`, ariaLabel, receipt?.receipt?.result?.ariaLabel);
  compareEquals(`${name}.ariaLive`, 'polite', receipt?.receipt?.ariaLive);
}

function checkSettingsVisualNetworkSummaryPaths(actionName, section, sectionRecords, summaryPaths) {
  for (const [index, summaryPath] of summaryPaths.entries()) {
    const rawRecord = sectionRecords.find(
      (record) => record.method === summaryPath.method && record.path === summaryPath.path && record.status === summaryPath.status,
    );
    const checkName = `${actionName}.networkBySection.${section}.paths.${index}.${summaryPath.method}`;
    compareEquals(`${checkName}.apiScopedPath`, true, /^\/(?:api|edge-api)\//.test(summaryPath.path ?? ''));
    compareEquals(`${checkName}.methodPresent`, true, typeof summaryPath.method === 'string' && summaryPath.method.length > 0);
    compareEquals(`${checkName}.statusPresent`, true, Number.isInteger(summaryPath.status));
    compareTruthy(`${checkName}.rawRecord`, rawRecord);
    if (rawRecord && summaryPath.responseBodyShape) {
      compareEquals(`${checkName}.responseShapeMatchesRaw`, true, bodyShapesStructurallyMatch(summaryPath.responseBodyShape, rawRecord.responseBodyShape));
    }
  }
}

async function checkProjectsListDetailEvidence(actionDir, action, notes) {
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), 'projects-list-detail.network.projectRecords');
  compareAtLeast('projects-list-detail.network.lifecycleRecordCount', networkRecords.length, 90);

  requireProjectNetworkRecord('invalidOrgRejected', networkRecords, {
    method: 'GET',
    status: 404,
    pathIncludes: ['/organizations/not-a-uuid/projects_v2'],
  });
  requireProjectNetworkRecord('projectsV2ActiveList', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects_v2?', 'is_archived=false'],
  });
  requireProjectNetworkRecord('projectsCount', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/projects/count'],
  });
  requireProjectNetworkRecord('projectCreateTypeValidation', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects$/,
    requestPredicate: (body) => typeof body?.name !== 'string',
  });
  requireProjectNetworkRecord('projectCreateRetiredFieldRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects$/,
    requestPredicate: (body) => body?.unsupported_field === 'retired-alias',
    responsePredicate: (body) => JSON.stringify(body).includes('project mutation field is not supported'),
  });
  requireProjectNetworkRecord('projectCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects$/,
    requestPredicate: (body) =>
      body?.custom_instructions === 'Use only local controlled project evidence.' &&
      requestBodyKeysAllowed(body, officialProjectMutationKeys),
  });
  requireProjectNetworkRecord('detailAccounts', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/accounts$/,
  });
  requireProjectNetworkRecord('detailPermissions', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/permissions$/,
  });
  requireProjectNetworkRecord('detailRoles', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/roles$/,
  });
  requireProjectNetworkRecord('grantableShareGroups', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/grantable_share_groups'],
  });
  requireProjectNetworkRecord('organizationSharesFanout', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/organizations\/[^/]+\/shares$/,
    responsePredicate: (body) =>
      Array.isArray(body) &&
      !Object.prototype.hasOwnProperty.call(body, 'shares') &&
      !Object.prototype.hasOwnProperty.call(body, 'has_more'),
  });
  requireProjectNetworkRecord('docsCreateRetiredFieldRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    requestPredicate: (body) => body?.localPreview === 'retired local alias',
    responsePredicate: (body) => JSON.stringify(body).includes('project document field is not supported'),
  });
  requireProjectNetworkRecord('docsCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/docs$/,
    requestPredicate: (body) =>
      typeof body?.file_name === 'string' &&
      typeof body?.content === 'string' &&
      requestBodyKeysMatch(body, officialProjectDocumentCreateKeys),
  });
  requireProjectNetworkRecord('docsDelete', networkRecords, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/docs\/[^/?]+$/,
  });
  requireProjectNetworkRecord('syncCreateRetiredFieldRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.unsupported_field === 'retired local alias',
    responsePredicate: (body) => JSON.stringify(body).includes('project sync field is not supported'),
  });
  requireProjectNetworkRecord('syncCreateUnsupportedTypeRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.sync_source_type === 'dropbox',
  });
  requireProjectNetworkRecord('syncCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => requestBodyKeysMatch(body, officialProjectSyncCreateKeys),
  });
  requireProjectNetworkRecord('syncUpdate', networkRecords, {
    method: 'PUT',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => requestBodyKeysAllowed(body, officialProjectSyncUpdateKeys),
  });
  requireProjectNetworkRecord('syncUpdateUnsupportedStatusRejected', networkRecords, {
    method: 'PUT',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs$/,
    requestPredicate: (body) => body?.status?.state === 'paused',
    responsePredicate: (body) => JSON.stringify(body).includes('status.state is not supported'),
  });
  requireProjectNetworkRecord('syncDeleteMany', networkRecords, {
    method: 'POST',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => Array.isArray(body?.sync_source_uuids) && requestBodyKeysMatch(body, officialProjectSyncDeleteManyKeys),
  });
  requireProjectNetworkRecord('syncDeleteManyRetiredFieldRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => body?.unsupported_field === 'retired local alias',
    responsePredicate: (body) => JSON.stringify(body).includes('project sync field is not supported'),
  });
  requireProjectNetworkRecord('syncDeleteManyShapeRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/syncs\/delete_many$/,
    requestPredicate: (body) => typeof body?.sync_source_uuids === 'string',
  });
  forbidProjectNetworkRecord('knowledgeCreateTextRetired', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'text',
  });
  requireProjectNetworkRecord('knowledgeUnsupportedSourceRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'profile-store',
    responsePredicate: (body) => JSON.stringify(body).includes('project knowledge source type is not supported'),
  });
  requireProjectNetworkRecord('knowledgeUnknownFieldRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'text' && body?.unsupportedFieldProbe === true,
    responsePredicate: (body) => JSON.stringify(body).includes('project knowledge field is not supported'),
  });
  requireProjectNetworkRecord('knowledgeTextSourceRejected', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) => body?.sourceType === 'text' && !Object.prototype.hasOwnProperty.call(body ?? {}, 'unsupportedFieldProbe'),
    responsePredicate: (body) => JSON.stringify(body).includes('project knowledge source type is not supported'),
  });
  requireProjectNetworkRecord('knowledgeCreateFile', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
    requestPredicate: (body) =>
      body?.sourceType === 'file' &&
      typeof body?.contentBase64 === 'string' &&
      requestBodyKeysAllowed(body, officialProjectKnowledgeCreateKeys),
  });
  requireProjectNetworkRecord('projectKnowledgeDelete', networkRecords, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/project_knowledge\/[^/?]+$/,
  });
  requireProjectNetworkRecord('filesList', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/projects\/[^/]+\/files$/,
  });
  requireProjectNetworkRecord('projectStar', networkRecords, {
    method: 'PUT',
    status: 202,
    pathRegex: /\/projects\/[^/?]+$/,
    requestPredicate: (body) => body?.is_starred === true,
  });
  requireProjectNetworkRecord('projectArchive', networkRecords, {
    method: 'PUT',
    status: 202,
    pathRegex: /\/projects\/[^/?]+$/,
    requestPredicate: (body) => body?.is_archived === true,
  });
  requireProjectNetworkRecord('projectUnarchive', networkRecords, {
    method: 'PUT',
    status: 202,
    pathRegex: /\/projects\/[^/?]+$/,
    requestPredicate: (body) => body?.is_archived === false,
  });
  requireProjectNetworkRecord('projectDelete', networkRecords, {
    method: 'DELETE',
    status: 204,
    pathRegex: /\/projects\/[^/?]+$/,
  });
  requireProjectNetworkRecord('knowledgeAfterDelete404', networkRecords, {
    method: 'GET',
    status: 404,
    pathRegex: /\/projects\/[^/]+\/knowledge$/,
  });

  const summary = await readJsonFile(path.join(actionDir, 'browser-smoke-summary.json'), 'projects-list-detail.browserSmokeSummary');
  const browserNetworkRecords = await readNdjsonRecords(
    path.join(actionDir, 'browser-network.ndjson'),
    'projects-list-detail.browserNetwork',
  );
  await checkNdjsonFile(path.join(actionDir, 'browser-network.ndjson'), 'projects-list-detail.browserNetwork', checkBrowserNetworkRecord);
  checkProjectsEvidenceProvenance(action, summary, notes);
  checkProjectsBrowserNetworkEvidence(summary, browserNetworkRecords);
  await checkProjectsFocusedConnectorEvidence(actionDir);
  checkProjectsBrowserSmokeBackendRequests(networkRecords, summary);
  checkProjectsBrowserSmokeProjectComposerSend(summary);
  checkProjectsBrowserSmokeProjectConversationList(summary);
  checkProjectsBrowserSmokeInstructionsSave(summary);
  checkProjectsBrowserSmokeSkillsNavigation(summary);
  checkProjectsBrowserSmokeCustomizeOverview(summary);
  checkProjectsBrowserSmokeCustomizePluginsLifecycle(summary);
  checkProjectsBrowserSmokeCustomizeSidePanelPlugins(summary);
  checkProjectsBrowserSmokeGitHubImport(summary);
  checkProjectsBrowserSmokeDirectoryInstalledFilter(summary);
  checkProjectsBrowserSmokeDirectoryConnectorSync(summary);
  checkProjectsBrowserSmokeCustomizeSkills(summary);
  const directory = summary?.interactions?.projectDetailAddContext?.directory;
  checkDirectoryInstallFlow('skill', directory?.skillInstall, {
    createMethod: 'POST',
    createStatus: 201,
    createPathRegex: /\/skills$/,
    disableStatus: 'disabled',
    enableStatus: 'enabled',
  });
  checkDirectoryInstallFlow('plugin', directory?.pluginInstall, {
    createMethod: 'POST',
    createStatus: 201,
    createPathRegex: /\/plugins$/,
    disableStatus: 'disabled',
    enableStatus: 'enabled',
  });
  checkDirectoryInstallFlow('connector', directory?.connectorInstall ?? directory?.installState, {
    createMethod: 'POST',
    createStatus: 201,
    createPathRegex: /\/mcp\/v2\/connectors$/,
    disableStatus: 'available',
    enableStatus: 'connected',
  });
}

function checkProjectsEvidenceProvenance(action, summary, notes) {
  compareEquals('projects-list-detail.provenance.action.source.localControlled', 'local-controlled-projects-lifecycle', action?.source);
  compareEquals('projects-list-detail.provenance.browserSmoke.source.localControlled', 'local-controlled-projects-browser-smoke', summary?.source);
  compareEquals(
    'projects-list-detail.provenance.browserSmoke.runId.present',
    true,
    typeof summary?.runId === 'string' && summary.runId.length >= 10,
  );
  compareEquals('projects-list-detail.provenance.action.browserSmokeRunId', summary?.runId, action?.browserSmokeRunId);
  compareEquals(
    'projects-list-detail.provenance.notes.localScreenshotNotOfficial',
    true,
    notes.includes('`screenshot.png` and `browser-smoke-summary.json` in this directory are local localhost-controlled smoke evidence, not official `claude.ai` screenshots'),
  );
  compareEquals(
    'projects-list-detail.provenance.notes.officialElsewhere',
    true,
    notes.includes(
      'official Projects captures live only in `official-live-projects-*` action directories, `.sessions/.../official-web` records, or the sanitized `.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png` Google Chrome Projects viewport screenshot and companion DOM/network summaries',
    ),
  );
}

function checkOfficialProjectsEvidenceProvenance(name, action, notes) {
  compareEquals(`${name}.provenance.action.source.officialShapeOnly`, 'official-live-shape-only', action?.source);
  compareEquals(`${name}.provenance.action.surface.projects`, 'projects', action?.surface);
  compareEquals(`${name}.provenance.action.route.projects`, true, ['/projects', '/project/:project_uuid'].includes(action?.route));

  if (name.includes('chrome')) {
    compareEquals(`${name}.provenance.action.browser.googleChrome`, 'google-chrome-extension', action?.browser);
    compareTruthy(`${name}.provenance.action.captureMode.shapeOnly`, String(action?.captureMode ?? '').includes('shape-only'));
    compareEquals(`${name}.provenance.notes.googleChrome`, true, notes.includes('Google Chrome'));
  } else {
    compareTruthy(
      `${name}.provenance.notes.inAppBrowser`,
      notes.includes('in-app browser') || notes.includes('in-app-browser') || notes.includes('in-app browser on Claude Projects'),
    );
  }
}

async function checkArtifactsRouteEvidence(actionDir) {
  const actionName = 'artifacts-route';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.artifactsRoute`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.artifactsRoute`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.artifactRecords`);
  compareEquals(`${actionName}.dom.route.title`, 'Artifacts', dom?.route?.title);
  compareEquals(`${actionName}.dom.route.primaryAction`, 'Create artifact', dom?.route?.primaryAction);
  compareEquals(`${actionName}.dom.route.searchPlaceholder`, 'Search artifacts', dom?.route?.searchPlaceholder);
  compareEquals(`${actionName}.dom.route.bulkActions`, ['Select all', 'Archive', 'Delete', 'Download', 'Clear'], dom?.route?.bulkActions);
  compareEquals(`${actionName}.dom.card.title`, 'Controlled route artifact v2', dom?.expectedCard?.title);
  compareEquals(`${actionName}.dom.card.subtitle`, 'Updated controlled route artifact preview.', dom?.expectedCard?.subtitle);
  compareEquals(`${actionName}.dom.card.actions`, ['Open', 'Download', 'Archive', 'Delete'], dom?.expectedCard?.actions);
  compareEquals(`${actionName}.dom.preview.ariaLabel`, 'Artifact workspace', dom?.expectedPreviewPanel?.ariaLabel);
  compareEquals(`${actionName}.dom.preview.heading`, 'Controlled route artifact v2', dom?.expectedPreviewPanel?.heading);
  compareEquals(`${actionName}.dom.preview.tabs`, ['Preview', 'Source'], dom?.expectedPreviewPanel?.tabs);
  compareEquals(`${actionName}.dom.preview.versionLabel`, 'Version 2/2', dom?.expectedPreviewPanel?.versionLabel);
  compareEquals(`${actionName}.dom.preview.footerActions`, ['Download', 'Save'], dom?.expectedPreviewPanel?.footerActions);
  compareTruthy(
    `${actionName}.dom.preview.currentVersionContent`,
    String(dom?.expectedPreviewPanel?.currentVersionContent ?? '').includes('Updated controlled route body.'),
  );
  compareEquals(`${actionName}.dom.lifecycle.activeListContainsBeforeArchive`, true, dom?.lifecycleState?.activeListContainsBeforeArchive);
  compareEquals(`${actionName}.dom.lifecycle.activeListContainsAfterArchive`, false, dom?.lifecycleState?.activeListContainsAfterArchive);
  compareEquals(`${actionName}.dom.lifecycle.archivedListContains`, true, dom?.lifecycleState?.archivedListContains);
  compareEquals(`${actionName}.dom.lifecycle.deletedDetailStatus`, 404, dom?.lifecycleState?.deletedDetailStatus);
  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  const expectedColumnsByWidth = new Map([
    [1440, 3],
    [1280, 3],
    [900, 2],
    [390, 1],
  ]);
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    compareEquals(`${actionName}.layout.${viewportName}.gridColumns`, expectedColumnsByWidth.get(viewport.width), viewport.gridColumns);
    compareAtLeast(`${actionName}.layout.${viewportName}.previewPanelWidth`, viewport.previewPanelWidth, 360);
  }
  const create = requireActionNetworkRecord(actionName, 'create', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/artifacts$/,
    requestPredicate: (body) =>
      body?.artifactType === 'document' &&
      typeof body?.title === 'string' &&
      requestBodyKeysAllowed(body, officialArtifactCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.artifact?.id) &&
      body?.artifact?.archived === false &&
      body?.artifact?.activeVersionIndex === 0 &&
      Array.isArray(body?.artifact?.versions) &&
      body.artifact.versions.length === 1,
  });
  const artifactId = create?.responseBody?.artifact?.id;

  requireActionNetworkRecord(actionName, 'listIncludesCreated', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/artifacts$/,
    responsePredicate: (body) => Array.isArray(body?.artifacts) && body.artifacts.some((item) => item.id === artifactId),
  });
  requireActionNetworkRecord(actionName, 'detail', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/artifacts\/[^/?]+$/,
    responsePredicate: (body) => body?.artifact?.id === artifactId,
  });
  requireActionNetworkRecord(actionName, 'updateCreatesVersion', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/artifacts\/[^/?]+$/,
    requestPredicate: (body) => body?.title === 'Controlled route artifact v2' && requestBodyKeysAllowed(body, officialArtifactUpdateKeys),
    responsePredicate: (body) =>
      body?.artifact?.id === artifactId &&
      body?.artifact?.activeVersionIndex === 1 &&
      Array.isArray(body?.artifact?.versions) &&
      body.artifact.versions.length >= 2,
  });
  requireActionNetworkRecord(actionName, 'versions', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/artifacts\/[^/]+\/versions\?source=w$/,
    responsePredicate: (body) => Array.isArray(body?.artifact_versions) && body.artifact_versions.length >= 2,
  });
  requireActionNetworkRecord(actionName, 'download', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/artifacts\/[^/]+\/download$/,
    responsePredicate: (body) =>
      body?.artifact?.id === artifactId &&
      typeof body?.artifact?.contentBase64 === 'string' &&
      body.artifact.contentBase64.length > 0 &&
      String(body.artifact.filename ?? '').endsWith('.md'),
  });
  requireActionNetworkRecord(actionName, 'downloadBundleDedupes', networkRecords, {
    method: 'POST',
    status: 200,
    pathRegex: /\/artifacts\/download-bundle$/,
    requestPredicate: (body) => Array.isArray(body?.artifactIds) && requestBodyKeysMatch(body, officialArtifactDownloadBundleKeys),
    responsePredicate: (body) => Array.isArray(body?.bundle?.artifacts) && body.bundle.artifacts.length === 1,
  });
  requireActionNetworkRecord(actionName, 'unsupportedCreateField400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/artifacts$/,
    requestPredicate: (body) => body?.unsupportedFieldProbe === true,
    responsePredicate: (body) => JSON.stringify(body).includes('artifact create field is not supported: unsupportedFieldProbe'),
  });
  requireActionNetworkRecord(actionName, 'emptyUpdate400', networkRecords, {
    method: 'PATCH',
    status: 400,
    pathRegex: /\/artifacts\/[^/?]+$/,
    requestPredicate: (body) => body && Object.keys(body).length === 0,
    responsePredicate: (body) => JSON.stringify(body).includes('artifact update is empty'),
  });
  requireActionNetworkRecord(actionName, 'malformedArchived400', networkRecords, {
    method: 'PATCH',
    status: 400,
    pathRegex: /\/artifacts\/[^/?]+$/,
    requestPredicate: (body) => body?.archived === 'yes',
    responsePredicate: (body) => JSON.stringify(body).includes('artifact archived must be a boolean'),
  });
  requireActionNetworkRecord(actionName, 'malformedBundle400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/artifacts\/download-bundle$/,
    requestPredicate: (body) => typeof body?.artifactIds === 'string',
    responsePredicate: (body) => JSON.stringify(body).includes('artifactIds must be an array'),
  });
  requireActionNetworkRecord(actionName, 'unsupportedBundleField400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/artifacts\/download-bundle$/,
    requestPredicate: (body) => body?.unsupportedFieldProbe === true,
    responsePredicate: (body) => JSON.stringify(body).includes('artifact download bundle field is not supported: unsupportedFieldProbe'),
  });
  requireActionNetworkRecord(actionName, 'archive', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/artifacts\/[^/?]+$/,
    requestPredicate: (body) => body?.archived === true && requestBodyKeysAllowed(body, officialArtifactUpdateKeys),
    responsePredicate: (body) => body?.artifact?.id === artifactId && body?.artifact?.archived === true,
  });
  requireActionNetworkRecord(actionName, 'activeListAfterArchive', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/artifacts$/,
    responsePredicate: (body) => Array.isArray(body?.artifacts) && !body.artifacts.some((item) => item.id === artifactId),
  });
  requireActionNetworkRecord(actionName, 'archivedListIncludesArtifact', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/artifacts?is_archived=true'],
    responsePredicate: (body) => Array.isArray(body?.artifacts) && body.artifacts.some((item) => item.id === artifactId && item.archived === true),
  });
  requireActionNetworkRecord(actionName, 'unarchive', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/artifacts\/[^/?]+$/,
    requestPredicate: (body) => body?.archived === false && requestBodyKeysAllowed(body, officialArtifactUpdateKeys),
    responsePredicate: (body) => body?.artifact?.id === artifactId && body?.artifact?.archived === false,
  });
  requireActionNetworkRecord(actionName, 'delete', networkRecords, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/artifacts\/[^/?]+$/,
    responsePredicate: (body) => body?.ok === true,
  });
  requireActionNetworkRecord(actionName, 'detailAfterDelete404', networkRecords, {
    method: 'GET',
    status: 404,
    pathRegex: /\/artifacts\/[^/?]+$/,
    responsePredicate: (body) => JSON.stringify(body).includes('Artifact not found'),
  });
}

async function checkChatAttachmentEvidence(actionDir) {
  const actionName = 'chat-attachment';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.attachment`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.attachment`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.attachmentRecords`);
  compareEquals(`${actionName}.dom.composerChip.name`, 'controlled-attachment.txt', dom?.expectedComposerChip?.name);
  compareEquals(`${actionName}.dom.composerChip.label`, '59 B · text', dom?.expectedComposerChip?.label);
  compareEquals(`${actionName}.dom.composerChip.removeAction`, true, dom?.expectedComposerChip?.removeAction);
  compareEquals(`${actionName}.dom.transcriptFileCard.name`, 'controlled-attachment.txt', dom?.expectedTranscriptFileCard?.name);
  compareEquals(`${actionName}.dom.transcriptFileCard.downloadAction`, true, dom?.expectedTranscriptFileCard?.downloadAction);
  compareAtLeast(`${actionName}.dom.detailAttachmentIds.count`, dom?.detailAttachmentIds?.length ?? 0, 1);
  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    const expectedMaxWidth = viewport.width <= 390 ? 342 : 414;
    compareEquals(`${actionName}.layout.${viewportName}.composerChipMaxWidth`, expectedMaxWidth, viewport.composerChipMaxWidth);
    compareEquals(`${actionName}.layout.${viewportName}.transcriptCardMaxWidth`, expectedMaxWidth, viewport.transcriptCardMaxWidth);
  }
  const create = requireActionNetworkRecord(actionName, 'attachmentCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/attachments$/,
    requestPredicate: (body) =>
      body?.name === 'controlled-attachment.txt' &&
      body?.mimeType === 'text/plain' &&
      requestBodyKeysAllowed(body, officialAttachmentCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.attachment?.id) &&
      body?.attachment?.encoding === 'text' &&
      String(body?.attachment?.contentDigest ?? '').startsWith('sha256:') &&
      body?.attachment?.contentPreview === 'Controlled attachment evidence body. Line two is preserved.',
  });
  const attachmentId = create?.responseBody?.attachment?.id;
  const contentDigest = create?.responseBody?.attachment?.contentDigest;

  requireActionNetworkRecord(actionName, 'unsupportedCreateField400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/attachments$/,
    requestPredicate: (body) => body?.unsupportedFieldProbe === true,
    responsePredicate: (body) => JSON.stringify(body).includes('attachment create field is not supported: unsupportedFieldProbe'),
  });
  requireActionNetworkRecord(actionName, 'missingName400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/attachments$/,
    requestPredicate: (body) => !Object.hasOwn(body ?? {}, 'name') && body?.mimeType === 'text/plain',
    responsePredicate: (body) => JSON.stringify(body).includes('name, mimeType, and size are required'),
  });
  requireActionNetworkRecord(actionName, 'malformedContentText400', networkRecords, {
    method: 'POST',
    status: 400,
    pathRegex: /\/attachments$/,
    requestPredicate: (body) => body?.name === 'controlled-attachment.txt' && typeof body?.contentText === 'object',
    responsePredicate: (body) => JSON.stringify(body).includes('attachment contentText must be a string'),
  });
  requireActionNetworkRecord(actionName, 'completionCarriesAttachment', networkRecords, {
    method: 'POST',
    status: 200,
    pathIncludes: ['/completion'],
    requestPredicate: (body) =>
      Array.isArray(body?.attachments) &&
      body.attachments.some((item) => item.id === attachmentId && item.name === 'controlled-attachment.txt' && item.contentDigest === contentDigest),
    responsePredicate: (body) => Array.isArray(body?.eventTypes) && body.eventTypes.includes('message_stop'),
  });
  requireActionNetworkRecord(actionName, 'conversationDetailPreservesAttachment', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/chat_conversations/', 'consistency=strong'],
    responsePredicate: (body) =>
      Array.isArray(body?.chat_messages) &&
      body.chat_messages.some(
        (message) =>
          message.sender === 'human' &&
          Array.isArray(message.attachments) &&
          message.attachments.some((item) => item.id === attachmentId && item.contentDigest === contentDigest),
      ),
  });
  requireActionNetworkRecord(actionName, 'attachmentDownload', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/attachments\/[^/]+\/download$/,
    responsePredicate: (body) =>
      body?.attachment?.id === attachmentId &&
      body?.attachment?.filename === 'controlled-attachment.txt' &&
      body?.attachment?.encoding === 'text' &&
      typeof body?.attachment?.contentBase64 === 'string' &&
      body.attachment.contentBase64.length > 0,
  });
  requireActionNetworkRecord(actionName, 'attachmentListIncludesCreated', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/attachments$/,
    responsePredicate: (body) => Array.isArray(body?.attachments) && body.attachments.some((item) => item.id === attachmentId),
  });
}

async function checkChatMessageActionsEvidence(actionDir) {
  const actionName = 'chat-message-actions';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.messageActions`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.messageActions`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.messageActionRecords`);
  compareEquals(`${actionName}.dom.userActionBar.ariaLabel`, 'Message actions', dom?.actionBars?.user?.ariaLabel);
  compareEquals(
    `${actionName}.dom.userActionBar.buttons`,
    ['Retry:RotateCcw:false', 'Edit:PenLine:false', 'Copy:Copy:false'],
    (dom?.actionBars?.user?.buttons ?? []).map((button) => `${button.ariaLabel}:${button.icon}:${button.network}`),
  );
  compareEquals(`${actionName}.dom.userActionBar.retryFocusTarget`, 'composer', dom?.actionBars?.user?.buttons?.find((button) => button.ariaLabel === 'Retry')?.expectedFocusTarget);
  compareEquals(`${actionName}.dom.userActionBar.editFocusTarget`, 'composer', dom?.actionBars?.user?.buttons?.find((button) => button.ariaLabel === 'Edit')?.expectedFocusTarget);
  compareEquals(`${actionName}.dom.userActionBar.copyReceipt`, 'Copied', dom?.actionBars?.user?.buttons?.find((button) => button.ariaLabel === 'Copy')?.receiptLabel);
  compareEquals(`${actionName}.dom.assistantActionBar.ariaLabel`, 'Message actions', dom?.actionBars?.assistant?.ariaLabel);
  compareEquals(
    `${actionName}.dom.assistantActionBar.buttons`,
    [
      'Copy:Copy:false:undefined',
      'Read aloud:Volume2:true:true',
      'Give positive feedback:ThumbsUp:true:true',
      'Give negative feedback:ThumbsDown:true:false',
      'Retry:RotateCcw:false:undefined',
    ],
    (dom?.actionBars?.assistant?.buttons ?? []).map((button) => `${button.ariaLabel}:${button.icon}:${button.network}:${button.ariaPressedAfterAction}`),
  );
  compareEquals(`${actionName}.dom.assistantActionBar.copyReceipt`, 'Copied', dom?.actionBars?.assistant?.buttons?.find((button) => button.ariaLabel === 'Copy')?.receiptLabel);
  compareEquals(`${actionName}.dom.assistantActionBar.retryFocusTarget`, 'composer', dom?.actionBars?.assistant?.buttons?.find((button) => button.ariaLabel === 'Retry')?.expectedFocusTarget);
  compareEquals(`${actionName}.dom.versionControls.ariaLabel`, 'Message versions', dom?.versionControls?.ariaLabel);
  compareEquals(`${actionName}.dom.versionControls.showMoreLabel`, 'Show message version details', dom?.versionControls?.showMoreLabel);
  compareEquals(`${actionName}.dom.versionControls.currentVersionLabel`, 'Current message version', dom?.versionControls?.currentVersionLabel);
  compareEquals(`${actionName}.dom.versionControls.before.activeVersionIndex`, 0, dom?.versionControls?.before?.activeVersionIndex);
  compareAtLeast(`${actionName}.dom.versionControls.before.versionCount`, dom?.versionControls?.before?.versionCount, 2);
  compareEquals(`${actionName}.dom.versionControls.after.activeVersionIndex`, 1, dom?.versionControls?.after?.activeVersionIndex);
  compareEquals(`${actionName}.dom.versionControls.after.versionCount`, dom?.versionControls?.before?.versionCount, dom?.versionControls?.after?.versionCount);
  compareTruthy(`${actionName}.dom.versionControls.after.currentText`, dom?.versionControls?.after?.currentText);
  compareEquals(`${actionName}.dom.persistedState.feedback`, 'positive', dom?.persistedState?.feedback);
  compareEquals(`${actionName}.dom.persistedState.readAloudAt`, '2026-06-20T00:00:00.000Z', dom?.persistedState?.readAloudAt);
  compareEquals(`${actionName}.dom.persistedState.detailReloadPreservesActionState`, true, dom?.persistedState?.detailReloadPreservesActionState);
  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    compareEquals(`${actionName}.layout.${viewportName}.actionButtonSize`, 28, viewport.actionButtonSize);
    compareEquals(`${actionName}.layout.${viewportName}.actionBarGap`, 4, viewport.actionBarGap);
    compareAtLeast(`${actionName}.layout.${viewportName}.transcriptMaxWidth`, viewport.transcriptMaxWidth, 342);
  }

  const before = requireActionNetworkRecord(actionName, 'conversationBeforeActions', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/chat_conversations/conv-welcome', 'consistency=strong'],
    responsePredicate: (body) =>
      Array.isArray(body?.chat_messages) &&
      body.chat_messages.some((message) => message.uuid === 'asst-welcome' && Array.isArray(message.versions) && message.versions.length >= 2),
  });
  const assistantBefore = before?.responseBody?.chat_messages?.find((message) => message.uuid === 'asst-welcome');
  const secondVersionContent = assistantBefore?.versions?.[1]?.content;

  requireActionNetworkRecord(actionName, 'messageUpdateFeedbackReadAloudVersion', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/chat_conversations\/[^/]+\/messages\/[^/?]+$/,
    requestPredicate: (body) =>
      body?.feedback === 'positive' &&
      body?.readAloudAt === '2026-06-20T00:00:00.000Z' &&
      body?.activeVersionIndex === 1 &&
      requestBodyKeysAllowed(body, officialMessageUpdateKeys),
    responsePredicate: (body) =>
      body?.message?.id === 'asst-welcome' &&
      body?.message?.feedback === 'positive' &&
      body?.message?.readAloudAt === '2026-06-20T00:00:00.000Z' &&
      body?.message?.activeVersionIndex === 1 &&
      (!secondVersionContent || body?.message?.content === secondVersionContent),
  });
  requireActionNetworkRecord(actionName, 'conversationAfterActions', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/chat_conversations/conv-welcome', 'consistency=strong'],
    responsePredicate: (body) =>
      Array.isArray(body?.chat_messages) &&
      body.chat_messages.some(
        (message) =>
          message.uuid === 'asst-welcome' &&
          message.feedback === 'positive' &&
          message.read_aloud_at === '2026-06-20T00:00:00.000Z' &&
          message.active_version_index === 1 &&
          (!secondVersionContent || message.text === secondVersionContent),
      ),
  });
  requireActionNetworkRecord(actionName, 'messageClearFeedback', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/chat_conversations\/[^/]+\/messages\/[^/?]+$/,
    requestPredicate: (body) => body?.feedback === null && requestBodyKeysAllowed(body, officialMessageUpdateKeys),
    responsePredicate: (body) =>
      body?.message?.id === 'asst-welcome' &&
      !Object.prototype.hasOwnProperty.call(body?.message ?? {}, 'feedback') &&
      body?.message?.activeVersionIndex === 1,
  });
}

async function checkConnectorsSkillsEvidence(actionDir) {
  const actionName = 'connectors-skills';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.connectorsSkills`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.connectorsSkills`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.connectorSkillRecords`);

  compareEquals(`${actionName}.dom.customizeShell.route`, '/customize/connectors and /customize/skills', dom?.customizeShell?.route);
  compareEquals(`${actionName}.dom.customizeShell.navigationTabs`, ['Skills', 'Connectors'], dom?.customizeShell?.navigationTabs);
  compareEquals(`${actionName}.dom.connectors.ariaLabel`, 'Customize connectors', dom?.connectorsPane?.ariaLabel);
  compareEquals(`${actionName}.dom.connectors.listLabel`, 'Connector list', dom?.connectorsPane?.listLabel);
  compareEquals(`${actionName}.dom.connectors.searchPlaceholder`, 'Search connectors', dom?.connectorsPane?.searchPlaceholder);
  compareEquals(`${actionName}.dom.connectors.addMenuItems`, ['Browse connectors', 'Add custom connector'], dom?.connectorsPane?.addMenuItems);
  compareEquals(`${actionName}.dom.connectors.created.name`, 'Controlled connector', dom?.connectorsPane?.createdConnector?.name);
  compareEquals(`${actionName}.dom.connectors.created.provider`, 'Controlled Provider', dom?.connectorsPane?.createdConnector?.provider);
  compareEquals(`${actionName}.dom.connectors.created.category`, 'Research', dom?.connectorsPane?.createdConnector?.category);
  compareEquals(`${actionName}.dom.connectors.created.status`, 'attention', dom?.connectorsPane?.createdConnector?.status);
  compareEquals(`${actionName}.dom.connectors.created.actionLabel`, 'Reconnect', dom?.connectorsPane?.createdConnector?.actionLabel);
  compareEquals(`${actionName}.dom.skills.ariaLabel`, 'Customize skills', dom?.skillsPane?.ariaLabel);
  compareEquals(`${actionName}.dom.skills.searchPlaceholder`, 'Search skills', dom?.skillsPane?.searchPlaceholder);
  compareEquals(`${actionName}.dom.skills.createDialog`, 'Create skill', dom?.skillsPane?.createDialog);
  compareEquals(`${actionName}.dom.skills.created.name`, 'Controlled skill', dom?.skillsPane?.createdSkill?.name);
  compareEquals(`${actionName}.dom.skills.created.category`, 'Research', dom?.skillsPane?.createdSkill?.category);
  compareEquals(`${actionName}.dom.skills.created.status`, 'enabled', dom?.skillsPane?.createdSkill?.status);
  compareEquals(`${actionName}.dom.skills.created.actionLabel`, 'Disable', dom?.skillsPane?.createdSkill?.actionLabel);
  compareEquals(`${actionName}.dom.lifecycle.bootstrapContainsConnector`, true, dom?.lifecycleState?.bootstrapContainsConnector);
  compareEquals(`${actionName}.dom.lifecycle.bootstrapContainsSkill`, true, dom?.lifecycleState?.bootstrapContainsSkill);
  compareEquals(`${actionName}.dom.lifecycle.pluginListContainsSkill`, false, dom?.lifecycleState?.pluginListContainsSkill);

  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  const expectedWidths = {
    '1440x900': { listPanelWidth: 360, detailPanelMinWidth: 520 },
    '1280x720': { listPanelWidth: 340, detailPanelMinWidth: 460 },
    '900x1100': { listPanelWidth: 320, detailPanelMinWidth: 420 },
    '390x844': { listPanelWidth: 390, detailPanelMinWidth: 390 },
  };
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    compareEquals(`${actionName}.layout.${viewportName}.listPanelWidth`, expectedWidths[viewportName]?.listPanelWidth, viewport.listPanelWidth);
    compareEquals(`${actionName}.layout.${viewportName}.detailPanelMinWidth`, expectedWidths[viewportName]?.detailPanelMinWidth, viewport.detailPanelMinWidth);
  }

  requireActionNetworkRecord(actionName, 'marketplacesDefaultList', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/marketplaces/list-default-marketplaces'],
    responsePredicate: (body) => Array.isArray(body?.marketplaces) && body.marketplaces.some((item) => item.id === 'github'),
  });
  requireActionNetworkRecord(actionName, 'marketplaceGithubDetail', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/marketplaces/github'],
    responsePredicate: (body) => body?.marketplace?.id === 'github' && Array.isArray(body?.marketplace?.connectors),
  });
  requireActionNetworkRecord(actionName, 'bootstrapBefore', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/mcp\/v2\/bootstrap$/,
    responsePredicate: (body) => Array.isArray(body?.connectors) && Array.isArray(body?.skills),
  });
  requireActionNetworkRecord(actionName, 'connectorListBefore', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors$/,
    responsePredicate: (body) => Array.isArray(body?.connectors),
  });
  requireActionNetworkRecord(actionName, 'skillListBefore', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/skills\/list-skills$/,
    responsePredicate: (body) => Array.isArray(body?.skills),
  });
  requireActionNetworkRecord(actionName, 'pluginListBefore', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/plugins\/list-plugins$/,
    responsePredicate: (body) => Array.isArray(body?.plugins) && typeof body?.has_more === 'boolean',
  });

  const connectorCreate = requireActionNetworkRecord(actionName, 'connectorCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/v2\/connectors$/,
    requestPredicate: (body) =>
      body?.name === 'Controlled connector' &&
      body?.provider === 'Controlled Provider' &&
      Array.isArray(body?.scopes) &&
      requestBodyKeysMatch(body, officialConnectorCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.connector?.id) &&
      body?.connector?.status === 'available' &&
      body?.connector?.authMode === 'oauth' &&
      body?.connector?.featured === false,
  });
  const connectorId = connectorCreate?.responseBody?.connector?.id;
  requireActionNetworkRecord(actionName, 'connectorConnected', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'connected' && requestBodyKeysMatch(body, officialConnectorUpdateKeys),
    responsePredicate: (body) => body?.connector?.id === connectorId && body?.connector?.status === 'connected',
  });
  requireActionNetworkRecord(actionName, 'connectorAttention', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'attention' && requestBodyKeysMatch(body, officialConnectorUpdateKeys),
    responsePredicate: (body) => body?.connector?.id === connectorId && body?.connector?.status === 'attention',
  });
  requireActionNetworkRecord(actionName, 'connectorSearch', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/mcp/v2/connectors?searchQuery=Controlled'],
    responsePredicate: (body) => Array.isArray(body?.connectors) && body.connectors.some((item) => item.id === connectorId && item.status === 'attention'),
  });

  const skillCreate = requireActionNetworkRecord(actionName, 'skillCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/skills$/,
    requestPredicate: (body) =>
      body?.name === 'Controlled skill' &&
      body?.category === 'Research' &&
      Array.isArray(body?.triggerExamples) &&
      requestBodyKeysMatch(body, officialSkillCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.skill?.id) &&
      body?.skill?.status === 'enabled' &&
      body?.skill?.featured === false &&
      Array.isArray(body?.skill?.triggerExamples),
  });
  const skillId = skillCreate?.responseBody?.skill?.id;
  requireActionNetworkRecord(actionName, 'skillDisabled', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled' && requestBodyKeysMatch(body, officialSkillUpdateKeys),
    responsePredicate: (body) => body?.skill?.id === skillId && body?.skill?.status === 'disabled',
  });
  requireActionNetworkRecord(actionName, 'skillEnabled', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled' && requestBodyKeysMatch(body, officialSkillUpdateKeys),
    responsePredicate: (body) => body?.skill?.id === skillId && body?.skill?.status === 'enabled',
  });
  requireActionNetworkRecord(actionName, 'skillListSearch', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/skills/list-skills?searchQuery=Controlled'],
    responsePredicate: (body) => Array.isArray(body?.skills) && body.skills.some((item) => item.id === skillId && item.status === 'enabled'),
  });
  requireActionNetworkRecord(actionName, 'pluginListSearch', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/plugins/list-plugins?searchQuery=Controlled'],
    responsePredicate: (body) =>
      Array.isArray(body?.plugins) &&
      !body.plugins.some((item) => item.id === skillId) &&
      body?.has_more === false,
  });
  const pluginCreate = requireActionNetworkRecord(actionName, 'pluginCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/plugins$/,
    requestPredicate: (body) =>
      body?.name === 'Controlled plugin' &&
      body?.provider === 'Controlled Provider' &&
      body?.category === 'Research' &&
      Array.isArray(body?.triggerExamples) &&
      requestBodyKeysMatch(body, officialPluginCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.plugin?.id) &&
      body?.plugin?.provider === 'Controlled Provider' &&
      body?.plugin?.status === 'enabled' &&
      body?.plugin?.featured === false &&
      Array.isArray(body?.plugin?.triggerExamples),
  });
  const pluginId = pluginCreate?.responseBody?.plugin?.id;
  requireActionNetworkRecord(actionName, 'pluginDisabled', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/plugins\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled' && requestBodyKeysMatch(body, officialPluginUpdateKeys),
    responsePredicate: (body) => body?.plugin?.id === pluginId && body?.plugin?.status === 'disabled',
  });
  requireActionNetworkRecord(actionName, 'pluginEnabled', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/plugins\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled' && requestBodyKeysMatch(body, officialPluginUpdateKeys),
    responsePredicate: (body) => body?.plugin?.id === pluginId && body?.plugin?.status === 'enabled',
  });
  requireActionNetworkRecord(actionName, 'pluginListSearchAfterCreate', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/plugins/list-plugins?searchQuery=Controlled'],
    responsePredicate: (body) =>
      Array.isArray(body?.plugins) &&
      body.plugins.some((item) => item.id === pluginId && item.status === 'enabled') &&
      !body.plugins.some((item) => item.id === skillId) &&
      body?.has_more === false,
  });
  requireActionNetworkRecord(actionName, 'bootstrapAfterSearch', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/mcp/v2/bootstrap?searchQuery=Controlled'],
    responsePredicate: (body) =>
      Array.isArray(body?.connectors) &&
      Array.isArray(body?.skills) &&
      body.connectors.some((item) => item.id === connectorId && item.status === 'attention') &&
      body.skills.some((item) => item.id === skillId && item.status === 'enabled'),
  });
}

async function checkCustomizeSurfaceEvidence(actionDir) {
  const actionName = 'customize-surface';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.customizeSurface`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.customizeSurface`);
  const summary = await readJsonFile(path.join(actionDir, 'browser-smoke-summary.json'), `${actionName}.browserSmokeSummary`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const actionFiles = await readdir(actionDir);

  compareEquals(`${actionName}.summary.source`, 'local-controlled-customize-surface', summary?.source);
  compareEquals(`${actionName}.summary.derivedFrom.actionId`, 'projects-list-detail', summary?.derivedFrom?.actionId);
  compareEquals(`${actionName}.summary.derivedFrom.source`, 'local-controlled-projects-browser-smoke', summary?.derivedFrom?.source);
  compareEquals(`${actionName}.summary.routes`, ['/customize', '/customize/connectors', '/customize/skills'], summary?.routes);
  compareEquals(`${actionName}.summary.excludedPluginsRoute`, true, summary?.excludedRoutes?.includes('/customize/plugins'));
  compareEquals(`${actionName}.summary.excludedCodeRoute`, true, summary?.excludedRoutes?.includes('/code'));
  compareEquals(`${actionName}.summary.excludedDesignRoute`, true, summary?.excludedRoutes?.includes('/design'));

  compareEquals(`${actionName}.dom.overview.location`, '/customize', dom?.overview?.location);
  compareEquals(`${actionName}.dom.overview.panelHeading`, 'Customize', dom?.overview?.panelHeading);
  compareEquals(`${actionName}.dom.overview.links`, ['Skills', 'Connectors'], (dom?.overview?.panelLinks ?? []).map((link) => link.text));
  compareEquals(`${actionName}.dom.overview.personalPlugins.addAria`, 'Add plugin', dom?.overview?.personalPlugins?.addButton?.ariaLabel);
  compareEquals(`${actionName}.dom.overview.personalPlugins.browseText`, 'Browse plugins', dom?.overview?.personalPlugins?.browseButton?.text);
  compareEquals(`${actionName}.dom.overview.actionRows.count`, 3, dom?.overview?.actionRows?.length);
  compareEquals(`${actionName}.dom.overview.connectApps.route`, '/customize/connectors', dom?.overview?.connectAppsNavigation?.location);
  compareEquals(`${actionName}.dom.overview.createSkills.route`, '/customize/skills', dom?.overview?.createSkillsNavigation?.location);
  compareEquals(`${actionName}.dom.overview.pluginsDirectory.sections`, ['Skills', 'Connectors', 'Plugins'], dom?.overview?.pluginDirectoryEntrypoints?.mainBrowsePlugins?.opened?.sections);
  compareEquals(`${actionName}.dom.overview.pluginsDirectory.selected`, 'Plugins', dom?.overview?.pluginDirectoryEntrypoints?.mainBrowsePlugins?.opened?.selectedSection);
  compareEquals(`${actionName}.dom.plugins.lifecycle.location`, '/customize', dom?.plugins?.lifecycle?.location);
  compareEquals(`${actionName}.dom.plugins.lifecycle.sourceInteractionPath`, 'projects-list-detail.interactions.customizePluginsLifecycle', dom?.plugins?.lifecycle?.sourceInteractionPath);
  compareEquals(`${actionName}.dom.plugins.lifecycle.dialogTitle`, 'Directory', dom?.plugins?.lifecycle?.dialogTitle);
  compareEquals(`${actionName}.dom.plugins.lifecycle.selectedSection`, 'Plugins', dom?.plugins?.lifecycle?.selectedSection);
  compareEquals(`${actionName}.dom.plugins.lifecycle.cardTitle`, 'Carta investors', dom?.plugins?.lifecycle?.cardTitle);
  compareEquals(`${actionName}.dom.plugins.lifecycle.provider`, 'Carta', dom?.plugins?.lifecycle?.provider);
  compareDirectoryActionLabel(`${actionName}.dom.plugins.lifecycle.beforeButton`, 'Install', dom?.plugins?.lifecycle?.cardTitle, dom?.plugins?.lifecycle?.beforeButton?.ariaLabel);
  compareDirectoryActionLabel(`${actionName}.dom.plugins.lifecycle.afterInstallButton`, 'Remove', dom?.plugins?.lifecycle?.cardTitle, dom?.plugins?.lifecycle?.afterInstallButton?.ariaLabel);
  compareDirectoryActionLabel(`${actionName}.dom.plugins.lifecycle.afterRemoveButton`, 'Install', dom?.plugins?.lifecycle?.cardTitle, dom?.plugins?.lifecycle?.afterRemoveButton?.ariaLabel);
  compareDirectoryActionLabel(`${actionName}.dom.plugins.lifecycle.afterReinstallButton`, 'Remove', dom?.plugins?.lifecycle?.cardTitle, dom?.plugins?.lifecycle?.afterReinstallButton?.ariaLabel);
  compareDirectoryActionLabel(`${actionName}.dom.plugins.lifecycle.afterCleanupButton`, 'Install', dom?.plugins?.lifecycle?.cardTitle, dom?.plugins?.lifecycle?.afterCleanupButton?.ariaLabel);

  compareEquals(`${actionName}.dom.connectors.directory.location`, '/customize/connectors', dom?.connectors?.directory?.location);
  compareEquals(`${actionName}.dom.connectors.directory.addMenu`, ['Browse connectors', 'Add custom connector'], (dom?.connectors?.directory?.addMenuItems ?? []).map((item) => item.text));
  compareEquals(`${actionName}.dom.connectors.directory.card`, 'Slack', dom?.connectors?.directory?.cardTitle);
  compareEquals(`${actionName}.dom.connectors.directory.detailAction`, 'Connect', dom?.connectors?.directory?.detailAction?.text);
  compareEquals(`${actionName}.dom.connectors.custom.validationText`, "URL must start with 'https'", dom?.connectors?.customConnector?.validationState?.text);
  compareEquals(`${actionName}.dom.connectors.custom.advanced.initialVisibleInputs`, 2, dom?.connectors?.customConnector?.advancedStates?.initial?.visibleInputCount);
  compareEquals(`${actionName}.dom.connectors.custom.advanced.collapsedVisibleInputs`, 0, dom?.connectors?.customConnector?.advancedStates?.collapsed?.visibleInputCount);
  compareEquals(`${actionName}.dom.connectors.custom.advanced.reexpandedVisibleInputs`, 2, dom?.connectors?.customConnector?.advancedStates?.reexpanded?.visibleInputCount);
  compareEquals(`${actionName}.dom.connectors.custom.cancelNoMutation`, 0, dom?.connectors?.customConnector?.cancelState?.mutationDelta);
  compareEquals(`${actionName}.dom.connectors.custom.escapeNoMutation`, 0, dom?.connectors?.customConnector?.escapeState?.mutationDelta);
  compareEquals(`${actionName}.dom.connectors.custom.actionDisabled`, true, dom?.connectors?.customConnector?.detailAction?.disabled);
  compareEquals(`${actionName}.dom.connectors.custom.connectorUrl`, 'https://example.invalid/customize-mcp', dom?.connectors?.customConnector?.connectorUrl);
  compareEquals(`${actionName}.dom.connectors.custom.standardCleanup`, 204, dom?.connectors?.customConnector?.standardSubmit?.cleanupStatus);
  compareEquals(`${actionName}.dom.connectors.custom.oauthCleanup`, 204, dom?.connectors?.customConnector?.oauthSubmit?.cleanupStatus);
  compareEquals(`${actionName}.dom.connectors.custom.oauthListHidesClientId`, null, dom?.connectors?.customConnector?.oauthSubmit?.listItem?.custom_oauth_client_id);
  compareEquals(`${actionName}.dom.connectors.custom.oauthListHidesSecretMask`, null, dom?.connectors?.customConnector?.oauthSubmit?.listItem?.custom_oauth_client_secret_mask);
  compareEquals(`${actionName}.dom.connectors.custom.oauthListCredentialFlag`, true, dom?.connectors?.customConnector?.oauthSubmit?.listItem?.has_custom_oauth_credentials);
  compareEquals(`${actionName}.dom.skills.location`, '/customize/skills', dom?.skills?.location);
  compareEquals(`${actionName}.dom.skills.heading`, 'Skills', dom?.skills?.heading);
  compareEquals(`${actionName}.dom.skills.categories`, ['All', 'Development', 'Writing'], (dom?.skills?.initialCategories ?? []).map((item) => item.text));
  compareEquals(`${actionName}.dom.skills.skillName`, 'Smoke research synthesis', dom?.skills?.skillName);
  compareEquals(`${actionName}.dom.skills.afterDisable`, 'Enable', dom?.skills?.afterDisableButton?.text);
  compareEquals(`${actionName}.dom.skills.afterEnable`, 'Disable', dom?.skills?.afterEnableButton?.text);

  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => viewport.name),
    (layout?.viewportMatrix ?? []).map((viewport) => viewport.name),
  );
  compareEquals(`${actionName}.layout.directorySections`, ['Skills', 'Connectors', 'Plugins'], layout?.directoryModal?.sections);

  requireActionNetworkRecord(actionName, 'connectorCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/v2\/connectors$/,
    requestPredicate: (body) => requestBodyKeysMatch(body, officialConnectorCreateKeys),
    responsePredicate: (body) => Boolean(body?.connector?.id) && body?.connector?.name === 'Slack',
  });
  requireActionNetworkRecord(actionName, 'connectorConnect', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'connected' && requestBodyKeysMatch(body, officialConnectorUpdateKeys),
    responsePredicate: (body) => body?.connector?.status === 'connected',
  });
  requireActionNetworkRecord(actionName, 'connectorRemove', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'available' && requestBodyKeysMatch(body, officialConnectorUpdateKeys),
    responsePredicate: (body) => body?.connector?.status === 'available',
  });
  requireActionNetworkRecord(actionName, 'customConnectorCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/remote_servers$/,
    requestPredicate: (body) =>
      body?.name === 'Customize smoke connector' &&
      body?.url === 'https://example.invalid/customize-mcp' &&
      requestBodyKeysAllowed(body, officialRemoteServerCreateKeys),
    responsePredicate: (body) => Boolean(body?.uuid) && body?.name === 'Customize smoke connector',
  });
  requireActionNetworkRecord(actionName, 'customConnectorOauthCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/mcp\/remote_servers$/,
    requestPredicate: (body) =>
      body?.name === 'Customize OAuth smoke connector' &&
      body?.url === 'https://example.invalid/customize-oauth-mcp' &&
      body?.custom_oauth_client_id === ':testClientId' &&
      body?.custom_oauth_client_secret === '[redacted-credential]' &&
      requestBodyKeysMatch(body, officialRemoteServerCreateKeys),
    responsePredicate: (body) =>
      Boolean(body?.uuid) &&
      body?.name === 'Customize OAuth smoke connector' &&
      body?.has_custom_oauth_credentials === true &&
      body?.custom_oauth_client_secret_mask === '[redacted-credential]',
  });
  const customConnectorDeletes = networkRecords.filter(
    (record) =>
      record?.phase === 'connectors-custom' &&
      record?.method === 'DELETE' &&
      record?.status === 204 &&
      /\/mcp\/remote_servers\/[^/?]+$/.test(networkPath(record)),
  );
  compareEquals(`${actionName}.network.customConnectorCleanup.count`, 2, customConnectorDeletes.length);
  const customBootstrap = networkRecords.find(
    (record) =>
      record?.phase === 'connectors-custom' &&
      record?.method === 'GET' &&
      record?.status === 200 &&
      /\/mcp\/v2\/bootstrap$/.test(networkPath(record)) &&
      Array.isArray(record?.eventNames),
  );
  compareTruthy(`${actionName}.network.customConnectorBootstrap`, customBootstrap);
  compareEquals(`${actionName}.network.customConnectorBootstrap.events`, officialMcpBootstrapStreamEventTypes, customBootstrap?.eventNames);
  const oauthBootstrap = networkRecords.find(
    (record) =>
      record?.phase === 'connectors-custom' &&
      record?.method === 'GET' &&
      record?.status === 200 &&
      /\/mcp\/v2\/bootstrap$/.test(networkPath(record)) &&
      Array.isArray(record?.eventNames) &&
      (record?.sseSummary?.serverListNames ?? []).includes('Customize OAuth smoke connector'),
  );
  compareTruthy(`${actionName}.network.customConnectorOauthBootstrap`, oauthBootstrap);
  compareEquals(`${actionName}.network.customConnectorOauthBootstrap.events`, officialMcpBootstrapStreamEventTypes, oauthBootstrap?.eventNames);
  compareEquals(
    `${actionName}.network.customConnectorOauthBootstrap.serverListHidesClientId`,
    null,
    (oauthBootstrap?.sseSummary?.serverListServers ?? []).find((server) => server?.name === 'Customize OAuth smoke connector')?.custom_oauth_client_id,
  );
  compareEquals(
    `${actionName}.network.customConnectorOauthBootstrap.serverListNoSecretMaskKey`,
    false,
    (oauthBootstrap?.sseSummary?.serverListServers ?? []).find((server) => server?.name === 'Customize OAuth smoke connector')?.hasCustomOauthMaskKey,
  );
  compareEquals(
    `${actionName}.network.customConnectorOauthBootstrap.hidesClientId`,
    null,
    (oauthBootstrap?.sseSummary?.serverBases ?? []).find((server) => server?.name === 'Customize OAuth smoke connector')?.custom_oauth_client_id,
  );
  compareEquals(
    `${actionName}.network.customConnectorOauthBootstrap.noSecretMaskKey`,
    false,
    (oauthBootstrap?.sseSummary?.serverBases ?? []).find((server) => server?.name === 'Customize OAuth smoke connector')?.hasCustomOauthMaskKey,
  );
  requireActionNetworkRecord(actionName, 'customConnectorProjection', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/mcp\/v2\/connectors$/,
    responsePredicate: (body) => Array.isArray(body?.connectors),
  });
  requireActionNetworkRecord(actionName, 'skillCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/skills$/,
    requestPredicate: (body) => body?.name === 'Smoke research synthesis' && requestBodyKeysMatch(body, officialSkillCreateKeys),
    responsePredicate: (body) => body?.skill?.name === 'Smoke research synthesis',
  });
  requireActionNetworkRecord(actionName, 'skillDisable', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'disabled' && requestBodyKeysMatch(body, officialSkillUpdateKeys),
    responsePredicate: (body) => body?.skill?.status === 'disabled',
  });
  requireActionNetworkRecord(actionName, 'skillEnable', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/skills\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled' && requestBodyKeysMatch(body, officialSkillUpdateKeys),
    responsePredicate: (body) => body?.skill?.status === 'enabled',
  });
  const pluginDisabledRecords = networkRecords.filter(
    (record) =>
      record?.method === 'PATCH' &&
      record?.status === 200 &&
      /\/plugins\/[^/?]+$/.test(networkPath(record)) &&
      record?.requestBody?.status === 'disabled' &&
      requestBodyKeysMatch(record?.requestBody, officialPluginUpdateKeys),
  );
  const pluginCreate = requireActionNetworkRecord(actionName, 'pluginCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/plugins$/,
    requestPredicate: (body) =>
      body?.name === 'Carta investors' &&
      body?.provider === 'Carta' &&
      body?.category === 'Finance' &&
      requestBodyKeysMatch(body, officialPluginCreateKeys),
    responsePredicate: (body) => Boolean(body?.plugin?.id) && body?.plugin?.name === 'Carta investors' && body?.plugin?.status === 'enabled',
  });
  const pluginId = pluginCreate?.responseBody?.plugin?.id;
  const pluginDisable = pluginDisabledRecords[0];
  compareEquals(`${actionName}.network.pluginDisable.present`, true, Boolean(pluginDisable));
  compareEquals(`${actionName}.network.pluginDisable.response`, true, pluginDisable?.responseBody?.plugin?.id === pluginId && pluginDisable?.responseBody?.plugin?.status === 'disabled');
  requireActionNetworkRecord(actionName, 'pluginEnable', networkRecords, {
    method: 'PATCH',
    status: 200,
    pathRegex: /\/plugins\/[^/?]+$/,
    requestPredicate: (body) => body?.status === 'enabled' && requestBodyKeysMatch(body, officialPluginUpdateKeys),
    responsePredicate: (body) => body?.plugin?.id === pluginId && body?.plugin?.status === 'enabled',
  });
  const pluginCleanupDisable = pluginDisabledRecords[1];
  compareEquals(`${actionName}.network.pluginDisable.distinctCount`, 2, pluginDisabledRecords.length);
  compareEquals(`${actionName}.network.pluginCleanupDisable.present`, true, Boolean(pluginCleanupDisable));
  compareEquals(
    `${actionName}.network.pluginCleanupDisable.response`,
    true,
    pluginCleanupDisable?.responseBody?.plugin?.id === pluginId && pluginCleanupDisable?.responseBody?.plugin?.status === 'disabled',
  );
  compareEquals(
    `${actionName}.sse.standardBootstrapEvents`,
    officialMcpBootstrapStreamEventTypes,
    sseRecords.filter((record) => record.flow === 'standard').map((record) => record.type),
  );
  compareEquals(
    `${actionName}.sse.oauthBootstrapEvents`,
    officialMcpBootstrapStreamEventTypes,
    sseRecords.filter((record) => record.flow === 'oauth').map((record) => record.type),
  );
  compareEquals(
    `${actionName}.noCopiedFocusedNetworkSidecars`,
    [],
    actionFiles.filter((file) => /^network-focused-\d+\.ndjson$/.test(file)),
  );
}

async function checkAuthEntryEvidence(actionDir) {
  const actionName = 'auth-entry';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.authBoundary`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.authBoundary`);
  compareEquals(`${actionName}.dom.route`, '/login', dom?.route);
  compareEquals(`${actionName}.dom.authCard.controls`, ['Continue with Google', 'Email', 'Continue with email', 'Continue with SSO', 'Download desktop app'], dom?.authCard?.controls);
  compareEquals(`${actionName}.dom.authCard.noVisibleStatusText`, false, dom?.authCard?.visibleStatusTextAdded);
  compareEquals(`${actionName}.dom.authCard.screenReaderStatus`, true, dom?.authCard?.screenReaderStatus);
  compareEquals(`${actionName}.dom.boundary.path`, '/api/auth/start', dom?.boundary?.authStartPath);
  compareEquals(`${actionName}.dom.boundary.methods`, ['email', 'google', 'sso'], dom?.boundary?.methods);
  compareEquals(`${actionName}.dom.boundary.applicationSlug`, 'claude-ai', dom?.boundary?.applicationSlug);
  compareEquals(`${actionName}.dom.boundary.anonymousPreserved`, true, dom?.boundary?.anonymousSessionPreserved);
  compareEquals(`${actionName}.dom.boundary.noCredentials`, false, dom?.boundary?.credentialValuesPersisted);
  compareEquals(`${actionName}.dom.boundary.noRealSession`, false, dom?.boundary?.realSessionCreated);

  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    const expectedCardWidth = viewport.width <= 390 ? 358 : 360;
    compareEquals(`${actionName}.layout.${viewportName}.cardWidth`, expectedCardWidth, viewport.cardWidth);
    compareEquals(`${actionName}.layout.${viewportName}.firstViewportRoute`, '/login', viewport.firstViewportRoute);
  }
  compareEquals(`${actionName}.layout.controls.googleButton`, ['default', 'hover', 'focus-visible'], layout?.controlStates?.googleButton);
  compareEquals(`${actionName}.layout.controls.emailInput`, ['default', 'focus-visible', 'invalid'], layout?.controlStates?.emailInput);
  compareEquals(`${actionName}.layout.controls.emailButton`, ['default', 'hover', 'focus-visible'], layout?.controlStates?.emailButton);
  compareEquals(`${actionName}.layout.controls.ssoButton`, ['default', 'hover', 'focus-visible'], layout?.controlStates?.ssoButton);

  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.authRecords`);
  for (const [method, nextStep] of [
    ['email', 'email_link'],
    ['google', 'oauth_redirect'],
    ['sso', 'sso_redirect'],
  ]) {
    requireActionNetworkRecord(actionName, `authStart.${method}`, networkRecords, {
      method: 'POST',
      status: 202,
      pathIncludes: ['/api/auth/start'],
      requestPredicate: (body) => body?.method === method && body?.application_slug === 'claude-ai',
      responsePredicate: (body) =>
        body?.receipt?.method === method &&
        body?.receipt?.next_step === nextStep &&
        body?.receipt?.credential_values_persisted === false &&
        body?.receipt?.is_anonymous_session_preserved === true,
    });
  }

  requireActionNetworkRecord(actionName, 'malformedEmail400', networkRecords, {
    method: 'POST',
    status: 400,
    pathIncludes: ['/api/auth/start'],
    requestPredicate: (body) => body?.method === 'email' && body?.email === 'not-an-email',
    responsePredicate: (body) => JSON.stringify(body).includes('email is required'),
  });
  requireActionNetworkRecord(actionName, 'unsupportedField400', networkRecords, {
    method: 'POST',
    status: 400,
    pathIncludes: ['/api/auth/start'],
    requestPredicate: (body) => body?.unsupportedFieldProbe === true,
    responsePredicate: (body) => JSON.stringify(body).includes('auth start field is not supported'),
  });
}

async function checkAnonymousQnaEvidence(actionDir) {
  const actionName = 'anonymous-qna';
  const action = await readJsonFile(path.join(actionDir, 'action.json'), `${actionName}.action.incognitoBoundary`);
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.incognitoBoundary`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.incognitoBoundary`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const browserRecords = networkRecords.filter((record) => record?.client === 'browser');
  const completion = browserRecords.find((record) => record?.method === 'POST' && /\/chat_conversations\/[^/?]+\/completion$/.test(record?.path ?? ''));
  const title = browserRecords.find((record) => record?.method === 'POST' && /\/chat_conversations\/[^/?]+\/title$/.test(record?.path ?? ''));
  const details = browserRecords.filter((record) => record?.method === 'GET' && /\/chat_conversations\/[^/?]+\?/.test(record?.path ?? ''));
  const directDetailProbe = networkRecords.find((record) => record?.client === 'direct-verification' && record?.method === 'GET' && /\/chat_conversations\/[^/?]+\?/.test(record?.path ?? ''));
  const ordinaryConversationListProbes = networkRecords.filter(
    (record) => record?.client === 'direct-verification' && record?.method === 'GET' && /\/chat_conversations_v2\?/.test(record?.path ?? ''),
  );
  const organization = browserRecords.find((record) => record?.method === 'GET' && /^\/api\/organizations\/[^/?]+$/.test(record?.path ?? ''));
  const memory = browserRecords.find((record) => record?.method === 'GET' && /\/memory(?:\?|$)/.test(record?.path ?? ''));
  const mcpBootstrap = browserRecords.find((record) => record?.method === 'GET' && /\/mcp\/v2\/bootstrap/.test(record?.path ?? ''));
  const artifactVersions = browserRecords.find((record) => record?.method === 'GET' && /\/artifacts\/[^/?]+\/versions/.test(record?.path ?? ''));
  const activeSessions = browserRecords.find((record) => record?.method === 'GET' && /\/api\/auth\/sessions\/list-active/.test(record?.path ?? ''));
  const body = completion?.requestBody;
  const createParams = body?.create_conversation_params;
  const temporaryConversationId = completion
    ? decodeURIComponent(String(completion.path ?? '').match(/\/chat_conversations\/([^/]+)\/completion$/)?.[1] ?? '')
    : null;
  const headerKeys = Object.keys(completion?.requestHeaders ?? {});
  const createKeys = Object.keys(createParams ?? {});
  const expectedCreateKeys = officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid');
  const eventTypes = sseRecords.map((event) => event.type);
  const networkEventTypes = completion?.responseBody?.eventTypes ?? completion?.responseEventTypes ?? [];
  const lifecycle = validateChatSseLifecycle(sseRecords);
  const toolNames = Array.isArray(body?.tools) ? body.tools.map((tool) => tool?.name) : [];

  compareEquals(`${actionName}.action.route`, '/new?incognito=', action?.route);
  compareEquals(`${actionName}.action.surface`, 'chat', action?.surface);
  compareEquals(`${actionName}.action.source`, 'local-controlled-incognito-chat', action?.source);
  compareEquals(`${actionName}.dom.route`, '/new?incognito=', dom?.route);
  compareEquals(`${actionName}.dom.before.route`, '/new?incognito=', dom?.before?.route);
  compareEquals(`${actionName}.dom.before.heading`, 'Greetings, whoever you are', dom?.before?.headingLabel);
  compareEquals(`${actionName}.dom.before.placeholder`, 'How can I help you today?', dom?.before?.promptPlaceholder);
  compareEquals(`${actionName}.dom.before.chatInputAria`, 'Write your prompt to Claude', dom?.before?.controls?.chatInput?.ariaLabel);
  compareTruthy(`${actionName}.dom.before.modelButtonMax`, String(dom?.before?.controls?.modelButton?.ariaLabel ?? '').includes('Opus 4.8 Max'));
  compareEquals(`${actionName}.dom.before.exitIncognito`, 'Exit incognito', dom?.before?.controls?.exitIncognitoButton?.ariaLabel);
  compareEquals(`${actionName}.dom.before.sendButtonDisabled`, true, dom?.before?.controls?.sendButton?.disabled);
  compareEquals(`${actionName}.dom.before.sidebarAbsent`, false, dom?.before?.workspaceSignals?.sidebarPresent);
  compareEquals(`${actionName}.dom.before.noOldAnonymousComposer`, false, dom?.before?.workspaceSignals?.anonymousComposerPresent);
  compareEquals(`${actionName}.dom.after.chatInputAria`, 'Write your prompt to Claude', dom?.after?.controls?.chatInput?.ariaLabel);
  compareEquals(`${actionName}.dom.after.sendButtonDisabled`, true, dom?.after?.controls?.sendButton?.disabled);
  compareEquals(`${actionName}.dom.after.sidebarAbsent`, false, dom?.after?.workspaceSignals?.sidebarPresent);
  compareTruthy(`${actionName}.dom.after.assistantPong`, (dom?.after?.transcript?.messages ?? []).some((message) => message?.role === 'assistant' && String(message?.text ?? '').includes('pong')));
  compareTruthy(`${actionName}.dom.after.userMessage`, (dom?.after?.transcript?.messages ?? []).some((message) => message?.role === 'user'));
  compareEquals(`${actionName}.dom.after.actionButtons`, ['action-bar-edit', 'action-bar-copy', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry'], dom?.after?.transcript?.actionButtons);
  compareEquals(`${actionName}.dom.ask404.route`, '/ask', dom?.ask404?.route);
  compareEquals(`${actionName}.dom.ask404.heading`, 'Page not found', dom?.ask404?.headingLabel);
  compareEquals(`${actionName}.dom.ask404.goBackHref`, '/new', dom?.ask404?.goBackHome?.href);
  compareEquals(`${actionName}.dom.ask404.noWorkspace`, false, dom?.ask404?.workspaceSignals?.workspacePresent);
  compareEquals(`${actionName}.dom.ask404.noOldAnonymousComposer`, false, dom?.ask404?.workspaceSignals?.anonymousComposerPresent);
  compareEquals(`${actionName}.dom.exit.before.route`, '/new?incognito=', dom?.exitIncognito?.before?.route);
  compareEquals(`${actionName}.dom.exit.before.heading`, 'Greetings, whoever you are', dom?.exitIncognito?.before?.headingLabel);
  compareEquals(`${actionName}.dom.exit.before.button`, 'Exit incognito', dom?.exitIncognito?.before?.controls?.incognitoButton?.ariaLabel);
  compareEquals(`${actionName}.dom.exit.after.route`, '/new', dom?.exitIncognito?.after?.route);
  compareEquals(`${actionName}.dom.exit.after.sidebarPresent`, true, dom?.exitIncognito?.after?.workspaceSignals?.sidebarPresent);
  compareEquals(`${actionName}.dom.exit.after.incognitoUrl`, false, dom?.exitIncognito?.after?.workspaceSignals?.incognitoUrl);
  compareEquals(`${actionName}.dom.exit.after.button`, 'Use incognito', dom?.exitIncognito?.after?.controls?.incognitoButton?.ariaLabel);
  compareEquals(`${actionName}.dom.boundary.temporaryFlag`, true, dom?.boundary?.temporaryConversationFlag);
  compareEquals(`${actionName}.dom.boundary.toolSearchAuto`, 'auto', dom?.boundary?.toolSearchMode);
  compareEquals(`${actionName}.dom.boundary.enabledImagine`, true, dom?.boundary?.enabledImagine);
  compareEquals(`${actionName}.dom.boundary.noProjectUuid`, false, dom?.boundary?.projectUuidPresent);
  compareEquals(`${actionName}.dom.boundary.workspaceFanout`, true, dom?.boundary?.workspaceFanoutRequested);
  compareEquals(`${actionName}.dom.boundary.directDetail200`, 200, dom?.boundary?.directDetailProbeStatus);
  compareEquals(`${actionName}.dom.boundary.ordinaryListProbeStatuses`, [200, 200], dom?.boundary?.ordinaryConversationListProbeStatuses);
  compareEquals(`${actionName}.dom.boundary.temporaryNotListed`, false, dom?.boundary?.temporaryConversationListed);
  compareEquals(`${actionName}.layout.source`, 'local-controlled-incognito-chat', layout?.source);
  compareAtLeast(`${actionName}.layout.before.mainWidth`, layout?.before?.main?.rect?.width ?? 0, 358);
  compareAtLeast(`${actionName}.layout.before.composerWidth`, layout?.before?.composer?.rect?.width ?? 0, 358);
  compareEquals(`${actionName}.layout.before.sidebarAbsent`, false, dom?.before?.workspaceSignals?.sidebarPresent);
  compareEquals(`${actionName}.layout.after.transcriptText`, true, String(layout?.after?.page?.text ?? '').includes('pong'));
  compareEquals(`${actionName}.layout.ask404.heading`, 'Page not found', layout?.ask404?.heading?.text);
  compareEquals(`${actionName}.layout.ask404.headingFont`, '36px', layout?.ask404?.heading?.style?.fontSize);
  compareEquals(`${actionName}.layout.ask404.subheadingColor`, 'rgb(123, 121, 116)', layout?.ask404?.subheading?.style?.color);
  compareEquals(`${actionName}.layout.exit.beforeButton`, 'Exit incognito', layout?.exitIncognito?.before?.incognitoButton?.ariaLabel);
  compareEquals(`${actionName}.layout.exit.afterButton`, 'Use incognito', layout?.exitIncognito?.after?.incognitoButton?.ariaLabel);
  compareTruthy(`${actionName}.layout.exit.afterSidebar`, layout?.exitIncognito?.after?.sidebar?.present);
  compareEquals(
    `${actionName}.layout.persistence.deviceIdStable`,
    layout?.clientPersistence?.deviceIdKeyPresentBefore,
    layout?.clientPersistence?.deviceIdKeyPresentAfter,
  );
  compareEquals(`${actionName}.layout.persistence.keyCountStable`, layout?.clientPersistence?.keyCountBefore, layout?.clientPersistence?.keyCountAfter);
  compareEquals(`${actionName}.layout.controlStates.chatInput`, ['default', 'focus-visible', 'submitting'], layout?.controlStates?.chatInput);
  compareEquals(`${actionName}.layout.controlStates.sendButton`, ['disabled', 'enabled', 'submitting', 'disabled-after-response'], layout?.controlStates?.sendButton);
  compareEquals(`${actionName}.layout.controlStates.incognitoToggle`, ['active', 'hover', 'focus-visible'], layout?.controlStates?.incognitoToggle);
  compareEquals(`${actionName}.layout.controlStates.exitIncognito`, ['active', 'click-to-new'], layout?.controlStates?.exitIncognito);
  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((targetViewport) => `${targetViewport.width}x${targetViewport.height}`),
    (layout?.viewportMatrix ?? []).map((targetViewport) => `${targetViewport.width}x${targetViewport.height}`),
  );
  for (const targetViewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${targetViewport.width}x${targetViewport.height}`;
    compareEquals(`${actionName}.layout.${viewportName}.route`, '/new?incognito=', targetViewport.route);
    compareEquals(`${actionName}.layout.${viewportName}.heading`, 'Greetings, whoever you are', targetViewport.headingLabel);
    compareEquals(`${actionName}.layout.${viewportName}.placeholder`, 'How can I help you today?', targetViewport.promptPlaceholder);
    compareEquals(`${actionName}.layout.${viewportName}.sidebarAbsent`, false, targetViewport.sidebarPresent);
    compareEquals(`${actionName}.layout.${viewportName}.noHorizontalOverflow`, false, targetViewport.horizontalOverflow);
    compareAtLeast(`${actionName}.layout.${viewportName}.mainWidth`, targetViewport.mainWidth, 358);
    const minComposerWidth = targetViewport.width <= 520 ? 320 : 358;
    compareAtLeast(`${actionName}.layout.${viewportName}.composerWidth`, targetViewport.composerWidth, minComposerWidth);
    compareAtLeast(`${actionName}.layout.${viewportName}.chatInputWidth`, targetViewport.chatInputWidth, 200);
    compareAtMost(`${actionName}.layout.${viewportName}.composerWithinViewport`, targetViewport.composerWidth, targetViewport.width);
    compareEquals(`${actionName}.layout.${viewportName}.sendButtonDisabled`, true, targetViewport.sendButtonDisabled);
  }

  compareAtLeast(`${actionName}.network.browser.records`, browserRecords.length, 1);
  compareTruthy(`${actionName}.network.organization`, organization);
  compareTruthy(`${actionName}.network.memory`, memory);
  compareTruthy(`${actionName}.network.mcpBootstrap`, mcpBootstrap);
  compareTruthy(`${actionName}.network.artifactVersions`, artifactVersions);
  compareTruthy(`${actionName}.network.activeSessions`, activeSessions);
  compareEquals(`${actionName}.network.activeSessions.status`, 200, activeSessions?.status);
  compareEquals(`${actionName}.network.activeSessions.shape`, ['data', 'pagination'], activeSessions?.responseBodyShape?.keys);
  compareEquals(`${actionName}.network.activeSessions.data`, true, Array.isArray(activeSessions?.responseBody?.data));
  compareEquals(`${actionName}.network.activeSessions.pagination`, true, Boolean(activeSessions?.responseBody?.pagination));
  compareEquals(`${actionName}.network.activeSessions.noLegacySessionsEnvelope`, false, Object.hasOwn(activeSessions?.responseBody ?? {}, 'sessions'));
  compareTruthy(`${actionName}.network.completion.success`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, true, /text\/event-stream/i.test(completion?.mimeType ?? ''));
  compareTruthy(`${actionName}.network.completion.headerKeys`, completionHeaderKeysMatch(headerKeys));
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.requestHeaders?.Accept);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.requestHeaders?.['Content-Type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, Array.from(officialChatCompletionKeys), Object.keys(body ?? {}));
  compareEquals(`${actionName}.network.completion.createConversationKeys`, expectedCreateKeys, createKeys);
  compareEquals(`${actionName}.network.completion.isTemporary`, true, createParams?.is_temporary);
  compareEquals(`${actionName}.network.completion.noProjectUuid`, false, Object.hasOwn(createParams ?? {}, 'project_uuid'));
  compareEquals(`${actionName}.network.completion.toolSearchMode`, 'auto', createParams?.tool_search_mode);
  compareEquals(`${actionName}.network.completion.enabledImagine`, true, createParams?.enabled_imagine);
  compareEquals(`${actionName}.network.completion.conversationName`, '', createParams?.name);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', body?.rendering_mode);
  compareEquals(`${actionName}.network.completion.effort`, 'max', body?.effort);
  compareEquals(`${actionName}.network.completion.filesArray`, true, Array.isArray(body?.files) && body.files.length === 0);
  compareEquals(`${actionName}.network.completion.syncSourcesArray`, true, Array.isArray(body?.sync_sources) && body.sync_sources.length === 0);
  compareEquals(`${actionName}.network.completion.attachmentsArray`, true, Array.isArray(body?.attachments) && body.attachments.length === 0);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, eventTypes, networkEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesOfficial`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  for (const requiredToolName of ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl']) {
    compareTruthy(`${actionName}.network.completion.tool.${requiredToolName}`, toolNames.includes(requiredToolName));
  }
  compareTruthy(`${actionName}.network.title`, title);
  compareEquals(`${actionName}.network.title.status`, 200, title?.status);
  compareTruthy(`${actionName}.network.title.clientHeaders`, workspaceClientHeaderKeysMatch(Object.keys(title?.requestHeaders ?? {})));
  compareEquals(`${actionName}.network.title.requestKeys`, ['message_content', 'recent_titles'], Object.keys(title?.requestBody ?? {}));
  compareAtLeast(`${actionName}.network.details`, details.length, 1);
  compareEquals(
    `${actionName}.network.details.clientHeaders`,
    true,
    details.every((record) => workspaceClientHeaderKeysMatch(Object.keys(record?.requestHeaders ?? {}))),
  );
  compareEquals(
    `${actionName}.network.details.temporaryReadback`,
    true,
    details.every((record) => record?.status === 200 && record?.responseBody?.is_temporary === true),
  );
  compareTruthy(`${actionName}.network.directDetailProbe`, directDetailProbe);
  compareEquals(`${actionName}.network.directDetailProbe.status`, 200, directDetailProbe?.status);
  compareTruthy(
    `${actionName}.network.directDetailProbe.clientHeaders`,
    workspaceClientHeaderKeysMatch(Object.keys(directDetailProbe?.requestHeaders ?? {})),
  );
  compareEquals(`${actionName}.network.directDetailProbe.temporary`, true, directDetailProbe?.responseBody?.is_temporary);
  compareEquals(`${actionName}.network.ordinaryLists.count`, 2, ordinaryConversationListProbes.length);
  compareEquals(
    `${actionName}.network.ordinaryLists.starredTruePath`,
    true,
    ordinaryConversationListProbes.some((record) =>
      String(record?.path ?? '').includes('/chat_conversations_v2?limit=30&consistency=eventual&starred=true'),
    ),
  );
  compareEquals(
    `${actionName}.network.ordinaryLists.starredFalsePath`,
    true,
    ordinaryConversationListProbes.some((record) =>
      String(record?.path ?? '').includes('/chat_conversations_v2?limit=30&consistency=eventual&starred=false'),
    ),
  );
  compareEquals(
    `${actionName}.network.ordinaryLists.statuses`,
    [200, 200],
    ordinaryConversationListProbes.map((record) => record.status),
  );
  compareEquals(
    `${actionName}.network.ordinaryLists.shapes`,
    true,
    ordinaryConversationListProbes.every((record) => Array.isArray(record?.responseBody?.data) && typeof record?.responseBody?.has_more === 'boolean'),
  );
  compareEquals(
    `${actionName}.network.ordinaryLists.temporaryConversationExcluded`,
    false,
    ordinaryConversationListProbes.some((record) =>
      (record?.responseBody?.data ?? []).some((conversation) => (conversation?.uuid ?? conversation?.id) === temporaryConversationId),
    ),
  );

  compareAtLeast(`${actionName}.sse.eventCount`, sseRecords.length, 8);
  compareEquals(`${actionName}.sse.startsWithConversationReady`, officialChatStreamConversationReadyEvent, eventTypes[0]);
  compareEquals(`${actionName}.sse.secondMessageStart`, officialChatStreamMessageStartEvent, eventTypes[1]);
  compareAtLeast(`${actionName}.sse.textDeltaCount`, sseRecords.filter((event) => event.type === 'content_block_delta').length, 1);
  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));
  compareEquals(`${actionName}.sse.lifecycle`, [], lifecycle.errors);
  compareEquals(
    `${actionName}.sse.textDeltaJoined`,
    'pong',
    sseRecords.filter((event) => event.type === 'content_block_delta').map((event) => event.delta?.text ?? '').join(''),
  );
}

async function checkOfficialLiveIncognitoChatEvidence(actionDir, action) {
  const actionName = 'official-live-incognito-chat-chrome-2026-06-23';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const completion = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion',
  );
  const title = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/title',
  );
  const details = networkRecords.filter(
    (record) =>
      record?.method === 'GET' &&
      String(record?.path ?? '').startsWith('/api/organizations/:organizationId/chat_conversations/:conversationId?'),
  );
  const organization = networkRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId');
  const memory = networkRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/memory');
  const mcpBootstrap = networkRecords.find(
    (record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/mcp/v2/bootstrap',
  );
  const artifactVersions = networkRecords.find(
    (record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/artifacts/:artifactId/versions?source',
  );
  const conversationListRefresh = networkRecords.find(
    (record) =>
      record?.method === 'GET' &&
      record?.path === '/api/organizations/:organizationId/chat_conversations_v2?consistency&limit&starred',
  );
  const requestShape = completion?.requestBodyShape ?? {};
  const createShape = requestShape.createConversationParams ?? {};
  const eventTypes = sseRecords.map((event) => event.type);
  const completionEventTypes = completion?.responseBodyShape?.eventTypes ?? [];
  const lifecycle = validateChatSseLifecycle(sseRecords);
  const simpleLifecycleOrderOk =
    eventTypes[0] === 'conversation_ready' &&
    eventTypes[1] === 'message_start' &&
    eventTypes.includes('content_block_start') &&
    eventTypes.includes('content_block_delta') &&
    eventTypes.includes('content_block_stop') &&
    eventTypes.includes('message_delta') &&
    eventTypes.includes('message_limit') &&
    eventTypes.at(-1) === 'message_stop' &&
    eventTypes.indexOf('content_block_start') < eventTypes.indexOf('content_block_delta') &&
    eventTypes.indexOf('content_block_delta') < eventTypes.indexOf('content_block_stop') &&
    eventTypes.indexOf('content_block_stop') < eventTypes.indexOf('message_delta') &&
    eventTypes.indexOf('message_delta') < eventTypes.indexOf('message_limit');

  compareEquals(
    `${actionName}.officialShape.noRawPromptAssistantPayloads`,
    [],
    collectOfficialChatRawShapeValues({ networkRecords, sseRecords }),
  );

  compareEquals(`${actionName}.action.source`, 'official-live-shape-only', action?.source);
  compareEquals(`${actionName}.action.browser`, 'google-chrome-extension', action?.browser);
  compareEquals(`${actionName}.action.route`, '/new?incognito=', action?.route);
  compareEquals(`${actionName}.action.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${actionName}.action.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${actionName}.action.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${actionName}.action.safety.rawPromptPersisted`, false, action?.safety?.rawPromptPersisted);
  compareEquals(`${actionName}.action.safety.rawAssistantTextPersisted`, false, action?.safety?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.action.safety.rawTitlePersisted`, false, action?.safety?.rawTitlePersisted);
  compareEquals(`${actionName}.action.safety.pathIdentifiersGeneralized`, true, action?.safety?.pathIdentifiersGeneralized);

  compareAtLeast(`${actionName}.network.records`, networkRecords.length, 8);
  compareTruthy(`${actionName}.network.organization`, organization);
  compareTruthy(`${actionName}.network.memory`, memory);
  compareTruthy(`${actionName}.network.mcpBootstrap`, mcpBootstrap);
  compareEquals(`${actionName}.network.mcpBootstrap.mimeType`, 'text/event-stream', mcpBootstrap?.mimeType);
  compareTruthy(`${actionName}.network.completion`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, 'text/event-stream', completion?.mimeType);
  compareEquals(`${actionName}.network.completion.bodyPersisted`, false, completion?.bodyPersisted);
  compareEquals(`${actionName}.network.completion.requestPersisted`, false, completion?.requestBodyPersisted);
  compareEquals(`${actionName}.network.completion.responsePersisted`, false, completion?.responseBodyPersisted);
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals(`${actionName}.network.completion.platformHeader`, 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.selectedRequestHeaders?.['content-type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, Array.from(officialChatCompletionKeys), requestShape.topLevelKeys);
  compareEquals(
    `${actionName}.network.completion.createConversationKeys`,
    officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid'),
    createShape.keys,
  );
  compareEquals(`${actionName}.network.completion.model`, 'claude-opus-4-8', requestShape.model);
  compareEquals(`${actionName}.network.completion.effort`, 'max', requestShape.effort);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', requestShape.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', requestShape.rendering_mode);
  compareEquals(`${actionName}.network.completion.promptPersisted`, false, requestShape.promptShape?.persisted);
  compareEquals(`${actionName}.network.completion.toolsLength`, 13, requestShape.toolsLength);
  compareEquals(`${actionName}.network.completion.firstTools`, ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl'], (requestShape.toolNames ?? []).slice(0, 5));
  for (const requiredToolName of ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl']) {
    compareTruthy(`${actionName}.network.completion.tool.${requiredToolName}`, (requestShape.toolNames ?? []).includes(requiredToolName));
  }
  compareEquals(`${actionName}.network.completion.emptyArrayFields`, ['attachments', 'files', 'sync_sources'], requestShape.emptyArrayFields);
  compareEquals(`${actionName}.network.completion.turnMessageUuidKeys`, ['assistant_message_uuid', 'human_message_uuid'], requestShape.turnMessageUuidKeys);
  compareEquals(`${actionName}.network.completion.noProjectUuid`, false, createShape.hasProjectUuid);
  compareEquals(`${actionName}.network.completion.toolSearchMode`, 'auto', createShape.tool_search_mode);
  compareEquals(`${actionName}.network.completion.isTemporary`, true, createShape.is_temporary);
  compareEquals(`${actionName}.network.completion.enabledImagine`, true, createShape.enabled_imagine);
  compareEquals(`${actionName}.network.completion.includePreferences`, true, createShape.include_conversation_preferences);
  compareEquals(`${actionName}.network.completion.eventTypes`, eventTypes, completionEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, eventTypes, completion?.sseEventTypes);
  compareTruthy(`${actionName}.network.title`, title);
  compareEquals(`${actionName}.network.title.requestKeys`, ['message_content', 'recent_titles'], title?.requestBodyShape?.topLevelKeys);
  compareEquals(`${actionName}.network.title.messageContentPersisted`, false, title?.requestBodyShape?.messageContentPersisted);
  compareEquals(`${actionName}.network.title.titlePersisted`, false, title?.responseBodyShape?.titlePersisted);
  compareTruthy(`${actionName}.network.artifactVersions`, artifactVersions);
  compareTruthy(`${actionName}.network.conversationListStarredRefresh`, conversationListRefresh);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.status`, 200, conversationListRefresh?.status);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.mimeType`, 'application/json', conversationListRefresh?.mimeType);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.searchKeys`, ['consistency', 'limit', 'starred'], conversationListRefresh?.searchKeys);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.searchShape`, { consistency: 'eventual', limit: '30', starred: 'true' }, conversationListRefresh?.searchShape);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.requestPersisted`, false, conversationListRefresh?.requestBodyPersisted);
  compareEquals(`${actionName}.network.conversationListStarredRefresh.responsePersisted`, false, conversationListRefresh?.responseBodyPersisted);
  compareAtLeast(`${actionName}.network.details`, details.length, 2);
  compareEquals(
    `${actionName}.network.details.temporaryReadback`,
    true,
    details.every((record) => record?.status === 200 && record?.responseBodyShape?.isTemporary === true),
  );

  compareTruthy(`${actionName}.sse.simpleLifecycleOrder`, simpleLifecycleOrderOk);
  compareAtLeast(`${actionName}.sse.textDeltaCount`, sseRecords.filter((event) => event.type === 'content_block_delta').length, 1);
  compareEquals(`${actionName}.sse.eventTypesOfficial`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.sse.lifecycle`, [], lifecycle.errors);
  compareEquals(
    `${actionName}.sse.textOmitted`,
    true,
    sseRecords.filter((event) => event.delta?.type === 'text_delta').every((event) => event.delta?.text === 'OMITTED_OFFICIAL_CONTENT'),
  );
  compareEquals(`${actionName}.sse.messageDeltaStopReason`, 'end_turn', sseRecords.find((event) => event.type === 'message_delta')?.delta?.stop_reason);
  compareEquals(`${actionName}.sse.messageLimitType`, 'within_limit', sseRecords.find((event) => event.type === 'message_limit')?.message_limit?.type);

  compareEquals(`${actionName}.dom.source`, 'official-live-shape-only', dom?.source);
  compareEquals(`${actionName}.dom.route`, '/new?incognito=', dom?.route);
  compareEquals(`${actionName}.dom.incognito.heading`, 'Greetings, whoever you are', dom?.incognito?.headingLabel);
  compareEquals(`${actionName}.dom.incognito.placeholder`, 'How can I help you today?', dom?.incognito?.promptPlaceholder);
  compareEquals(`${actionName}.dom.incognito.rawNoticeOmitted`, false, dom?.incognito?.rawNoticeTextPersisted);
  compareEquals(`${actionName}.dom.incognito.sidebarPresent`, false, dom?.incognito?.workspaceSignals?.sidebarPresent);
  compareEquals(`${actionName}.dom.incognito.rawPromptPersisted`, false, dom?.incognito?.transcript?.rawPromptPersisted);
  compareEquals(`${actionName}.dom.incognito.rawAssistantTextPersisted`, false, dom?.incognito?.transcript?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.dom.incognito.chatInputAria`, 'Write your prompt to Claude', dom?.incognito?.controls?.chatInput?.ariaLabel);
  compareEquals(`${actionName}.dom.incognito.modelAria`, 'Model: Opus 4.8 Max', dom?.incognito?.controls?.modelButton?.ariaLabel);
  compareEquals(`${actionName}.dom.incognito.exitAria`, 'Exit incognito', dom?.incognito?.controls?.exitIncognitoButton?.ariaLabel);
  compareEquals(
    `${actionName}.dom.incognito.actionButtons`,
    ['action-bar-edit', 'action-bar-copy', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry'],
    dom?.incognito?.transcript?.actionButtons,
  );
  compareEquals(`${actionName}.dom.ask404.route`, '/ask', dom?.ask404?.route);
  compareEquals(`${actionName}.dom.ask404.heading`, 'Page not found', dom?.ask404?.headingLabel);
  compareEquals(`${actionName}.dom.ask404.goBackHref`, '/new', dom?.ask404?.goBackHome?.href);

  compareEquals(`${actionName}.layout.source`, 'official-live-shape-only', layout?.source);
  compareEquals(`${actionName}.layout.viewportWidth`, 1707, Number(layout?.viewport?.width));
  compareEquals(`${actionName}.layout.viewportHeight`, 876, Number(layout?.viewport?.height));
  for (const [controlName, control] of Object.entries(layout?.incognito?.composer ?? {})) {
    compareAtLeast(`${actionName}.layout.${controlName}.width`, control?.rect?.width ?? 0, 1);
    compareAtLeast(`${actionName}.layout.${controlName}.height`, control?.rect?.height ?? 0, 1);
    compareAtMost(
      `${actionName}.layout.${controlName}.withinViewportX`,
      (control?.rect?.x ?? 0) + (control?.rect?.width ?? 0),
      Number(layout?.viewport?.width ?? 0) + 1,
    );
  }
  compareEquals(`${actionName}.layout.message.user.rawTextPersisted`, false, layout?.incognito?.messages?.user?.rawTextPersisted);
  compareEquals(`${actionName}.layout.message.assistant.rawTextPersisted`, false, layout?.incognito?.messages?.assistant?.rawTextPersisted);
  compareEquals(`${actionName}.layout.ask404.headingFont`, '36px', layout?.ask404?.heading?.style?.fontSize);
  compareEquals(`${actionName}.layout.ask404.headingWeight`, '400', layout?.ask404?.heading?.style?.fontWeight);
  compareEquals(`${actionName}.layout.ask404.subheadingColor`, 'rgb(123, 121, 116)', layout?.ask404?.subheading?.style?.color);
}

async function checkOfficialLiveIncognitoFollowupEvidence(actionDir, action) {
  const actionName = 'official-live-incognito-followup-chrome-2026-06-24';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout`);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const mcpBootstrap = networkRecords.find(
    (record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/mcp/v2/bootstrap',
  );
  const completion = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion',
  );
  const requestShape = completion?.requestBodyShape ?? {};
  const eventTypes = sseRecords.map((event) => event.type);
  const completionEventTypes = completion?.responseBodyShape?.eventTypes ?? [];
  const lifecycle = validateProjectChatSseLifecycle(sseRecords);

  compareEquals(
    `${actionName}.officialShape.noRawPromptAssistantPayloads`,
    [],
    collectOfficialChatRawShapeValues({ networkRecords, sseRecords, dom, layout }),
  );

  compareEquals(`${actionName}.action.source`, 'official-live-shape-only', action?.source);
  compareEquals(`${actionName}.action.browser`, 'google-chrome-extension', action?.browser);
  compareEquals(`${actionName}.action.route`, '/new?incognito=', action?.route);
  compareEquals(`${actionName}.action.scenario`, 'incognito_followup', action?.scenario);
  compareEquals(`${actionName}.action.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${actionName}.action.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${actionName}.action.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${actionName}.action.safety.rawPromptPersisted`, false, action?.safety?.rawPromptPersisted);
  compareEquals(`${actionName}.action.safety.rawAssistantTextPersisted`, false, action?.safety?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.action.safety.pathIdentifiersGeneralized`, true, action?.safety?.pathIdentifiersGeneralized);

  compareAtLeast(`${actionName}.network.records`, networkRecords.length, 2);
  compareTruthy(`${actionName}.network.mcpBootstrap`, mcpBootstrap);
  compareEquals(`${actionName}.network.mcpBootstrap.status`, 200, mcpBootstrap?.status);
  compareEquals(`${actionName}.network.mcpBootstrap.mimeType`, 'text/event-stream', mcpBootstrap?.mimeType);
  compareTruthy(`${actionName}.network.completion`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, 'text/event-stream', completion?.mimeType);
  compareEquals(`${actionName}.network.completion.bodyPersisted`, false, completion?.bodyPersisted);
  compareEquals(`${actionName}.network.completion.requestPersisted`, false, completion?.requestBodyPersisted);
  compareEquals(`${actionName}.network.completion.responsePersisted`, false, completion?.responseBodyPersisted);
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals(`${actionName}.network.completion.platformHeader`, 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals(`${actionName}.network.completion.deviceHeaderRedacted`, '[redacted-credential]', completion?.selectedRequestHeaders?.['anthropic-device-id']);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.selectedRequestHeaders?.['content-type']);
  compareEquals(
    `${actionName}.network.completion.requestKeys`,
    true,
    sameStringSet(requestShape.topLevelKeys, Array.from(officialChatCompletionFollowupKeys)),
  );
  compareEquals(`${actionName}.network.completion.parentMessageUuidShape`, 'string', requestShape.parentMessageUuidShape);
  compareEquals(`${actionName}.network.completion.parentMessageUuidPersisted`, false, requestShape.parentMessageUuidPersisted);
  compareEquals(`${actionName}.network.completion.noCreateConversationParamsFlag`, false, requestShape.hasCreateConversationParams);
  compareEquals(`${actionName}.network.completion.noCreateConversationParamsBody`, null, requestShape.createConversationParams);
  compareEquals(`${actionName}.network.completion.model`, 'claude-opus-4-8', requestShape.model);
  compareEquals(`${actionName}.network.completion.effort`, 'max', requestShape.effort);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', requestShape.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', requestShape.rendering_mode);
  compareEquals(`${actionName}.network.completion.promptPersisted`, false, requestShape.promptShape?.persisted);
  compareEquals(`${actionName}.network.completion.toolsLength`, 13, requestShape.toolsLength);
  compareEquals(`${actionName}.network.completion.firstTools`, ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl'], (requestShape.toolNames ?? []).slice(0, 5));
  compareEquals(`${actionName}.network.completion.emptyArrayFields`, ['attachments', 'files', 'sync_sources'], requestShape.emptyArrayFields);
  compareEquals(`${actionName}.network.completion.turnMessageUuidKeys`, true, sameStringSet(requestShape.turnMessageUuidKeys, ['assistant_message_uuid', 'human_message_uuid']));
  compareEquals(`${actionName}.network.completion.eventTypes`, eventTypes, completionEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, eventTypes, completion?.sseEventTypes);
  compareEquals(`${actionName}.network.completion.bodyBytesShape`, 'number', completion?.responseBodyShape?.bodyBytesObservedInMemoryOnlyShape);

  compareEquals(`${actionName}.sse.noConversationReady`, false, eventTypes.includes('conversation_ready'));
  compareEquals(`${actionName}.sse.startsWithMessageStart`, 'message_start', eventTypes[0]);
  compareAtLeast(`${actionName}.sse.textDeltaCount`, sseRecords.filter((event) => event.type === 'content_block_delta').length, 1);
  compareEquals(`${actionName}.sse.eventTypesOfficial`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.sse.lifecycle`, [], lifecycle.errors);
  compareEquals(
    `${actionName}.sse.textOmitted`,
    true,
    sseRecords.filter((event) => event.delta?.type === 'text_delta' || event.content_block?.type === 'text').every((event) => {
      if (event.delta?.type === 'text_delta') return event.delta.text === 'OMITTED_OFFICIAL_CONTENT';
      return event.content_block?.text === 'OMITTED_OFFICIAL_CONTENT';
    }),
  );
  compareEquals(`${actionName}.sse.messageDeltaStopReason`, 'end_turn', sseRecords.find((event) => event.type === 'message_delta')?.delta?.stop_reason);
  compareEquals(`${actionName}.sse.messageLimitType`, 'within_limit', sseRecords.find((event) => event.type === 'message_limit')?.message_limit?.type);
  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));

  compareEquals(`${actionName}.dom.source`, 'official-live-shape-only', dom?.source);
  compareEquals(`${actionName}.dom.route`, '/new?incognito=', dom?.route);
  compareEquals(`${actionName}.dom.followupRequestShape`, 'parent_message_uuid without create_conversation_params', dom?.incognito?.followupRequest?.requestShape);
  compareEquals(`${actionName}.dom.followupStreamShape`, 'message_start without conversation_ready', dom?.incognito?.followupRequest?.streamShape);
  compareEquals(`${actionName}.dom.rawPromptPersisted`, false, dom?.incognito?.transcript?.rawPromptPersisted);
  compareEquals(`${actionName}.dom.rawAssistantTextPersisted`, false, dom?.incognito?.transcript?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.dom.chatInputAria`, 'Write your prompt to Claude', dom?.incognito?.controls?.chatInput?.ariaLabel);
  compareEquals(`${actionName}.dom.exitAria`, 'Exit incognito', dom?.incognito?.controls?.exitIncognitoButton?.ariaLabel);

  compareEquals(`${actionName}.layout.source`, 'official-live-shape-only', layout?.source);
  compareEquals(`${actionName}.layout.shapeOnly`, true, layout?.shapeOnly);
  compareEquals(`${actionName}.layout.screenshotPersisted`, false, layout?.screenshotPersisted);
  compareEquals(`${actionName}.layout.rawPromptPersisted`, false, layout?.rawPromptPersisted);
  compareEquals(`${actionName}.layout.rawAssistantTextPersisted`, false, layout?.rawAssistantTextPersisted);
}

async function checkSharingLifecycleEvidence(actionDir) {
  const actionName = 'sharing';
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.publicRoute`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.sharing`);
  compareEquals(`${actionName}.dom.conversationMenu.item`, 'Share', dom?.conversationMenu?.item);
  compareEquals(`${actionName}.dom.conversationMenu.opensDialog`, true, dom?.conversationMenu?.opensDialog);
  compareEquals(`${actionName}.dom.conversationMenu.disabledWhenConversationMissing`, true, dom?.conversationMenu?.disabledWhenConversationMissing);
  compareEquals(`${actionName}.dom.shareDialog.title`, 'Share chat', dom?.shareDialog?.title);
  compareEquals(`${actionName}.dom.shareDialog.states`, ['idle', 'creating link', 'link ready', 'revoked'], dom?.shareDialog?.states);
  compareEquals(`${actionName}.dom.shareDialog.controls`, ['Copy link', 'Stop sharing', 'Close'], dom?.shareDialog?.controls);
  compareEquals(`${actionName}.dom.shareDialog.activeLinkVisibleBeforeRevoke`, true, dom?.shareDialog?.activeLinkVisibleBeforeRevoke);
  compareEquals(`${actionName}.dom.shareDialog.activeLinkVisibleAfterRevoke`, false, dom?.shareDialog?.activeLinkVisibleAfterRevoke);
  compareEquals(`${actionName}.dom.publicRoute.routePattern`, '/share/:sharedChatId', dom?.publicRoute?.routePattern);
  compareEquals(
    `${actionName}.dom.publicRoute.requestBoundary`,
    'GET /api/organizations/:organizationId/shared_chats/:sharedChatId/conversation',
    dom?.publicRoute?.requestBoundary,
  );
  compareEquals(`${actionName}.dom.publicRoute.loadsConversation`, true, dom?.publicRoute?.loadsConversation);
  compareEquals(`${actionName}.dom.publicRoute.revokedStateStatus`, 410, dom?.publicRoute?.revokedStateStatus);
  compareEquals(`${actionName}.dom.publicRoute.noSummaryAfterRevokedDetail`, true, dom?.publicRoute?.doesNotRequestSummaryAfterRevokedDetail);
  compareEquals(
    `${actionName}.layout.viewportMatrix`,
    officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`),
    (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`),
  );
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    compareAtLeast(`${actionName}.layout.${viewportName}.dialogWidth`, viewport.dialogWidth, 358);
    compareAtLeast(`${actionName}.layout.${viewportName}.publicContentMaxWidth`, viewport.publicContentMaxWidth, 358);
  }
  compareEquals(`${actionName}.layout.shareButtonStates`, ['default', 'hover', 'focus-visible', 'loading'], layout?.controlStates?.shareButton);
  compareEquals(`${actionName}.layout.copyButtonStates`, ['default', 'hover', 'focus-visible'], layout?.controlStates?.copyButton);
  compareEquals(`${actionName}.layout.revokeButtonStates`, ['default', 'hover', 'focus-visible'], layout?.controlStates?.revokeButton);
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.sharingRecords`);
  const shareCreate = requireActionNetworkRecord(actionName, 'shareCreate', networkRecords, {
    method: 'POST',
    status: 201,
    pathRegex: /\/chat_conversations\/[^/]+\/share$/,
    responsePredicate: (body) =>
      Boolean(body?.sharedChat?.id) &&
      Boolean(body?.sharedChat?.conversationId) &&
      String(body?.sharedChat?.url ?? '').startsWith('/share/') &&
      body?.sharedChat?.visibility === 'link',
  });
  const sharedChatId = shareCreate?.responseBody?.sharedChat?.id;
  const conversationId = shareCreate?.responseBody?.sharedChat?.conversationId;

  requireActionNetworkRecord(actionName, 'listActiveIncludesShare', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/shared_chats$/,
    responsePredicate: (body) => Array.isArray(body?.sharedChats) && body.sharedChats.some((item) => item.id === sharedChatId && !item.revokedAt),
  });
  requireActionNetworkRecord(actionName, 'searchIncludesShare', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/shared_chats?searchQuery=sharing%20lifecycle'],
    responsePredicate: (body) => Array.isArray(body?.sharedChats) && body.sharedChats.some((item) => item.id === sharedChatId),
  });
  requireActionNetworkRecord(actionName, 'detail', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/shared_chats\/[^/?]+$/,
    responsePredicate: (body) => body?.sharedChat?.id === sharedChatId,
  });
  requireActionNetworkRecord(actionName, 'publicConversation', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/shared_chats\/[^/]+\/conversation$/,
    responsePredicate: (body) =>
      body?.sharedChat?.id === sharedChatId &&
      body?.conversation?.id === conversationId &&
      Array.isArray(body?.conversation?.messages) &&
      body.conversation.messages.some((message) => message.role === 'assistant'),
  });
  requireActionNetworkRecord(actionName, 'revoke', networkRecords, {
    method: 'DELETE',
    status: 200,
    pathRegex: /\/shared_chats\/[^/?]+$/,
    responsePredicate: (body) => body?.sharedChat?.id === sharedChatId && Boolean(body?.sharedChat?.revokedAt),
  });
  requireActionNetworkRecord(actionName, 'publicAfterRevoke410', networkRecords, {
    method: 'GET',
    status: 410,
    pathRegex: /\/shared_chats\/[^/]+\/conversation$/,
    responsePredicate: (body) => JSON.stringify(body).includes('Shared chat link has been revoked'),
  });
  requireActionNetworkRecord(actionName, 'activeListExcludesRevoked', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/shared_chats$/,
    responsePredicate: (body) => Array.isArray(body?.sharedChats) && !body.sharedChats.some((item) => item.id === sharedChatId),
  });
  requireActionNetworkRecord(actionName, 'includeRevokedListIncludesShare', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/shared_chats?include_revoked=true'],
    responsePredicate: (body) => Array.isArray(body?.sharedChats) && body.sharedChats.some((item) => item.id === sharedChatId && item.revokedAt),
  });
  requireActionNetworkRecord(actionName, 'missingConversationShare404', networkRecords, {
    method: 'POST',
    status: 404,
    pathIncludes: ['/chat_conversations/missing-conversation/share'],
    responsePredicate: (body) => JSON.stringify(body).includes('Conversation not found'),
  });
}

async function checkStartupReloadEvidence(actionDir, actionName) {
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);

  if (actionName === 'startup-reload') {
    requireActionNetworkRecord(actionName, 'invalidOrgAppStart404', networkRecords, {
      method: 'GET',
      status: 404,
      pathIncludes: ['/edge-api/bootstrap/not-a-uuid/app_start'],
      responsePredicate: (body) => JSON.stringify(body).includes('Organization not found'),
    });
    compareAtLeast(`${actionName}.network.minimumControlledFanout`, networkRecords.length, 30);
  } else {
    compareAtLeast(`${actionName}.network.minimumOfficialFanout`, networkRecords.length, 31);
    checkOfficialStartupReloadShapeEvidence(actionName, networkRecords);
    return;
  }

  const appStart = requireActionNetworkRecord(actionName, 'appStart', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/edge-api\/bootstrap\/[^/?]+\/app_start\?/,
    responsePredicate: startupAppStartResponsePredicate,
  });
  compareEquals(`${actionName}.network.appStart.noCredentialLikeBodyKeys`, false, credentialLikeResponseKey(appStart?.responseBody));

  const requiredSharedRecords = [
    ['syncSettings', { method: 'GET', status: 200, pathIncludes: ['/sync/settings'], responsePredicate: (body) => Array.isArray(body) && body.some((item) => item?.type === 'github') }],
    ['experience', { method: 'GET', status: 200, pathIncludes: ['/experiences/claude_web'], responsePredicate: isOfficialExperienceResponse }],
    ['projectsLegacyStarred', { method: 'GET', status: 200, pathIncludes: ['/projects?', 'include_harmony_projects=true', 'starred=true'], responsePredicate: Array.isArray }],
    ['conversationsStarred', { method: 'GET', status: 200, pathIncludes: ['/chat_conversations_v2', 'starred=true'], responsePredicate: startupConversationListPredicate }],
    ['conversationsUnstarred', { method: 'GET', status: 200, pathIncludes: ['/chat_conversations_v2', 'starred=false'], responsePredicate: startupConversationListPredicate }],
    ['projectsActive', { method: 'GET', status: 200, pathIncludes: ['/projects_v2', 'is_archived=false'], responsePredicate: startupProjectsListPredicate }],
    ['projectsArchived', { method: 'GET', status: 200, pathIncludes: ['/projects_v2', 'is_archived=true'], responsePredicate: startupProjectsListPredicate }],
    ['subscriptionCached', { method: 'GET', status: 200, pathIncludes: ['/subscription_details?cached=true'], responsePredicate: (body) => body?.status === 'active' }],
    ['coworkSettings', { method: 'GET', status: 200, pathIncludes: ['/cowork_settings'], responsePredicate: (body) => typeof body?.enabled === 'boolean' }],
    ['claudeCodeUserSettings', { method: 'GET', status: 200, pathIncludes: ['/claude_code/organizations/', '/user_settings'], responsePredicate: (body) => body?.content?.entries && Number.isInteger(body?.version) }],
    ['accountProfile', { method: 'GET', status: 200, pathIncludes: ['/api/account_profile'], responsePredicate: isOfficialAccountProfileResponse }],
    ['accountInvites', { method: 'GET', status: 200, pathRegex: /\/api\/accounts\/[^/?]+\/invites$/, responsePredicate: Array.isArray }],
    ['organizationsDiscoverable', { method: 'GET', status: 200, pathIncludes: ['/api/organizations/discoverable'], responsePredicate: (body) => Array.isArray(body?.organizations) && typeof body?.can_create_personal === 'boolean' }],
    ['billingGiftEligibility', { method: 'GET', status: 200, pathIncludes: ['/gift/purchase_eligibility'], responsePredicate: (body) => typeof body?.eligible === 'boolean' }],
    ['overageSpendLimit', { method: 'GET', status: 200, pathIncludes: ['/overage_spend_limit'] }],
    ['marketplacesDefault', { method: 'GET', status: 200, pathIncludes: ['/marketplaces/list-default-marketplaces'], responsePredicate: (body) => Array.isArray(body?.marketplaces) }],
    ['notificationChannels', { method: 'POST', status: 200, pathIncludes: ['/notification/channels'], responsePredicate: startupNotificationChannelsPredicate }],
  ];

  for (const [id, matcher] of requiredSharedRecords) {
    requireActionNetworkRecord(actionName, id, networkRecords, matcher);
  }

  const projectDetailRecords = networkRecords.filter((record) =>
    matchesNetworkRecord(record, { method: 'GET', status: 200, pathRegex: /\/projects\/[0-9a-f-]{36}$/i }),
  );
  if (projectDetailRecords.length) {
    compareAtLeast(`${actionName}.network.projectDetailFanout.detailCount`, projectDetailRecords.length, 1);
    for (const [index, record] of projectDetailRecords.entries()) {
      compareTruthy(`${actionName}.network.projectDetailFanout.${index}.uuid`, record?.responseBody?.uuid);
      compareTruthy(`${actionName}.network.projectDetailFanout.${index}.permissions`, Array.isArray(record?.responseBody?.permissions));
      const projectPath = networkPath(record);
      requireActionNetworkRecord(actionName, `projectDetailFanout.${index}.accounts`, networkRecords, {
        method: 'GET',
        status: 200,
        pathIncludes: [`${projectPath}/accounts`],
        responsePredicate: Array.isArray,
      });
      requireActionNetworkRecord(actionName, `projectDetailFanout.${index}.permissions`, networkRecords, {
        method: 'GET',
        status: 200,
        pathIncludes: [`${projectPath}/permissions`],
        responsePredicate: (body) => Array.isArray(body?.permissions),
      });
    }
    return;
  }

  requireActionNetworkRecord(actionName, 'organizationRoot', networkRecords, {
    method: 'GET',
    status: 200,
    pathRegex: /\/api\/organizations\/[^/?]+$/,
    responsePredicate: (body) => Boolean(body?.id && body?.name),
  });
  requireActionNetworkRecord(actionName, 'currentUserAccess', networkRecords, {
    method: 'GET',
    status: 200,
    pathIncludes: ['/current_user_access'],
    responsePredicate: (body) => Array.isArray(body?.features) || Array.isArray(body?.account_permissions),
  });
  for (const [id, pathSuffix, responsePredicate] of [
    ['projectKnowledge', '/project_knowledge', (body) => Array.isArray(body?.knowledge)],
    ['artifacts', '/artifacts', (body) => Array.isArray(body?.artifacts)],
    ['attachments', '/attachments', (body) => Array.isArray(body?.attachments)],
    ['connectors', '/mcp/v2/connectors', (body) => Array.isArray(body?.connectors)],
    ['skills', '/skills/list-skills', (body) => Array.isArray(body?.skills)],
    ['sharedChats', '/shared_chats?include_revoked=true', (body) => Array.isArray(body?.sharedChats)],
    ['marketplacesAccount', '/marketplaces/list-account-marketplaces', (body) => Array.isArray(body?.marketplaces)],
  ]) {
    requireActionNetworkRecord(actionName, id, networkRecords, { method: 'GET', status: 200, pathIncludes: [pathSuffix], responsePredicate });
  }
}

function checkOfficialStartupReloadShapeEvidence(actionName, networkRecords) {
  const requiredShapeRecords = [
    ['appStart', { method: 'GET', status: 200, pathRegex: /\/edge-api\/bootstrap\/[^/?]+\/app_start\?/, responseShape: { type: 'object' } }],
    ['syncSettings', { method: 'GET', status: 200, pathIncludes: ['/sync/settings'], responseShape: { type: 'array' } }],
    ['experience', { method: 'GET', status: 200, pathIncludes: ['/experiences/claude_web'], responseShape: { type: 'object', keys: ['experiences', 'rules'] } }],
    ['projectsLegacyStarred', { method: 'GET', status: 200, pathIncludes: ['/projects?', 'include_harmony_projects=true', 'starred=true'], responseShape: { type: 'array' } }],
    ['conversationsStarred', { method: 'GET', status: 200, pathIncludes: ['/chat_conversations_v2', 'starred=true'], responseShape: { type: 'object', keys: ['data', 'has_more'] } }],
    ['conversationsUnstarred', { method: 'GET', status: 200, pathIncludes: ['/chat_conversations_v2', 'starred=false'], responseShape: { type: 'object', keys: ['data', 'has_more'] } }],
    ['projectsActive', { method: 'GET', status: 200, pathIncludes: ['/projects_v2', 'is_archived=false'], responseShape: { type: 'object', keys: ['data', 'pagination'] } }],
    ['projectsArchived', { method: 'GET', status: 200, pathIncludes: ['/projects_v2', 'is_archived=true'], responseShape: { type: 'object', keys: ['data', 'pagination'] } }],
    ['subscriptionCached', { method: 'GET', status: 200, pathIncludes: ['/subscription_details?cached=true'], responseShape: { type: 'object' } }],
    ['coworkSettings', { method: 'GET', status: 200, pathIncludes: ['/cowork_settings'], responseShape: { type: 'object' } }],
    ['claudeCodeUserSettings', { method: 'GET', status: 200, pathIncludes: ['/claude_code/organizations/', '/user_settings'], responseShape: { type: 'object', keys: ['content', 'version'] } }],
    ['accountProfile', { method: 'GET', status: 200, pathIncludes: ['/api/account_profile'], responseShape: { type: 'object' } }],
    ['accountInvites', { method: 'GET', status: 200, pathRegex: /\/api\/accounts\/[^/?]+\/invites$/, responseShape: { type: 'array' } }],
    ['organizationsDiscoverable', { method: 'GET', status: 200, pathIncludes: ['/api/organizations/discoverable'], responseShape: { type: 'object', keys: ['can_create_personal', 'organizations'] } }],
    ['billingGiftEligibility', { method: 'GET', status: 200, pathIncludes: ['/gift/purchase_eligibility'], responseShape: { type: 'object' } }],
    ['overageSpendLimit', { method: 'GET', status: 200, pathIncludes: ['/overage_spend_limit'] }],
    ['marketplacesDefault', { method: 'GET', status: 200, pathIncludes: ['/marketplaces/list-default-marketplaces'], responseShape: { type: 'object', keys: ['marketplaces'] } }],
    ['notificationChannels', { method: 'POST', status: 200, pathIncludes: ['/notification/channels'], responseShape: { type: 'object' } }],
  ];

  for (const [id, matcher] of requiredShapeRecords) {
    const found = networkRecords.find(
      (record) => matchesNetworkRecord(record, matcher) && (!matcher.responseShape || responseShapeMatches(record?.responseShape, matcher.responseShape)),
    );
    compareTruthy(`${actionName}.network.${id}`, found);
  }

  const projectShapeRecords = networkRecords.filter((record) =>
    matchesNetworkRecord(record, { method: 'GET', status: 200, pathRegex: /\/projects\/[^/?]+$/ }) &&
      responseShapeMatches(record?.responseShape, { type: 'object', keys: ['permissions', 'uuid'] }),
  );
  compareAtLeast(`${actionName}.network.projectDetailFanout.detailCount`, projectShapeRecords.length, 1);
  for (const [index, record] of projectShapeRecords.entries()) {
    const projectPath = networkPath(record);
    compareTruthy(
      `${actionName}.network.projectDetailFanout.${index}.accounts`,
      networkRecords.find(
        (candidate) =>
          matchesNetworkRecord(candidate, { method: 'GET', status: 200, pathIncludes: [`${projectPath}/accounts`] }) &&
          responseShapeMatches(candidate?.responseShape, { type: 'array' }),
      ),
    );
    compareTruthy(
      `${actionName}.network.projectDetailFanout.${index}.permissions`,
      networkRecords.find(
        (candidate) =>
          matchesNetworkRecord(candidate, { method: 'GET', status: 200, pathIncludes: [`${projectPath}/permissions`] }) &&
          responseShapeMatches(candidate?.responseShape, { type: 'object', keys: ['permissions'] }),
      ),
    );
  }
}

function responseShapeMatches(actual, expected) {
  if (!actual || actual.type !== expected.type) return false;
  if (!expected.keys) return true;
  const actualKeys = Array.isArray(actual.keys) ? actual.keys : [];
  return expected.keys.every((key) => actualKeys.includes(key));
}

function startupAppStartResponsePredicate(body) {
  const text = startupBodyText(body);
  if (text) {
    return text.includes('"account"') && text.includes('"settings"') && text.includes('"memberships"') && text.includes('claude') && text.includes('model');
  }

  return (
    Boolean(body?.account?.settings) &&
    Array.isArray(body?.account?.memberships) &&
    (Array.isArray(body?.model_selector_state) || Array.isArray(body?.account?.memberships?.[0]?.organization?.claude_ai_bootstrap_models_config)) &&
    (body?.features?.projects === true || Boolean(body?.account?.memberships?.[0]?.organization))
  );
}

function startupConversationListPredicate(body) {
  return (
    Boolean(body) &&
    Array.isArray(body?.data) &&
    typeof body?.has_more === 'boolean' &&
    !Object.prototype.hasOwnProperty.call(body, 'conversations') &&
    !Object.prototype.hasOwnProperty.call(body, 'hasMore')
  );
}

function startupProjectsListPredicate(body) {
  return Array.isArray(body?.data) && Number.isInteger(body?.pagination?.limit) && Number.isInteger(body?.pagination?.offset);
}

function startupNotificationChannelsPredicate(body) {
  return Array.isArray(body?.channels) || (body?.channel_type === 'FCM' && body?.status === 'ACTIVE');
}

function isOfficialExperienceResponse(body) {
  return (
    !Object.prototype.hasOwnProperty.call(body ?? {}, 'locale') &&
    Array.isArray(body?.experiences) &&
    body.experiences.length === 11 &&
    body.experiences.every(isOfficialExperienceItem) &&
    body?.rules?.global &&
    body?.rules?.placements
  );
}

function isOfficialExperienceItem(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.key === 'string' &&
    typeof item.exp_id === 'string' &&
    typeof item.placement_key === 'string' &&
    (item.template_key === null || typeof item.template_key === 'string') &&
    (item.variant_key === null || typeof item.variant_key === 'string') &&
    typeof item.enabled === 'boolean' &&
    item.config &&
    typeof item.config === 'object' &&
    item.config.platform &&
    typeof item.config.platform === 'object' &&
    (item.config.platform.allowed_paths === null || Array.isArray(item.config.platform.allowed_paths)) &&
    (item.content === null || (typeof item.content === 'object' && !Array.isArray(item.content)))
  );
}

function isOfficialAccountProfileResponse(body) {
  return (
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    !Object.prototype.hasOwnProperty.call(body, 'account') &&
    Object.prototype.hasOwnProperty.call(body, 'work_function') &&
    (body.work_function === null || typeof body.work_function === 'string') &&
    (body.conversation_preferences === null ||
      (body.conversation_preferences &&
        typeof body.conversation_preferences === 'object' &&
        !Array.isArray(body.conversation_preferences))) &&
    typeof body.locale === 'string' &&
    Array.isArray(body.onboarding_topics) &&
    Object.prototype.hasOwnProperty.call(body, 'avatar') &&
    Object.prototype.hasOwnProperty.call(body, 'pixel_avatar') &&
    Object.prototype.hasOwnProperty.call(body, 'avatar_image_url')
  );
}

function startupBodyText(body) {
  if (typeof body?.truncatedTextPrefix === 'string') return body.truncatedTextPrefix;
  if (typeof body?.text === 'string') return body.text;
  return '';
}

function credentialLikeResponseKey(value) {
  if (Array.isArray(value)) return value.some(credentialLikeResponseKey);
  if (!value || typeof value !== 'object') return false;

  return Object.entries(value).some(([key, entry]) => {
    if (/^(authorization|cookie|set-cookie|access_token|refresh_token|id_token|session_token|csrf_token|xsrf_token|password)$/i.test(key)) {
      return true;
    }
    return credentialLikeResponseKey(entry);
  });
}

async function checkProjectsFocusedConnectorEvidence(actionDir) {
  const standardRecords = await readNdjsonRecords(
    path.join(actionDir, 'network-focused-122.ndjson'),
    'projects-list-detail.focusedConnector.standard',
  );
  const oauthRecords = await readNdjsonRecords(
    path.join(actionDir, 'network-focused-123.ndjson'),
    'projects-list-detail.focusedConnector.oauth',
  );

  checkFocusedConnectorFlow('standard', standardRecords, {
    postAction: 'project-custom-connector-submit-parity',
    oauth: false,
  });
  checkFocusedConnectorFlow('oauth', oauthRecords, {
    postAction: 'project-custom-connector-oauth-submit-parity',
    oauth: true,
  });
}

function checkFocusedConnectorFlow(name, records, { postAction, oauth }) {
  const officialRecords = records.filter((record) => record?.source === 'official-web');
  const localRecords = records.filter((record) => record?.source === 'local-web');
  compareAtLeast(`projects-list-detail.focusedConnector.${name}.officialRecords`, officialRecords.length, 3);
  compareAtLeast(`projects-list-detail.focusedConnector.${name}.localRecords`, localRecords.length, 4);

  const create = localRecords.find((record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/mcp/remote_servers');
  compareTruthy(`projects-list-detail.focusedConnector.${name}.create`, create);
  compareEquals(`projects-list-detail.focusedConnector.${name}.createStatus`, 201, create?.status);
  compareEquals(
    `projects-list-detail.focusedConnector.${name}.createKeys`,
    true,
    requestBodyKeysAllowed(create?.requestBody, officialRemoteServerCreateKeys),
  );
  compareEquals(`projects-list-detail.focusedConnector.${name}.createAction`, postAction, create?.action);
  compareTruthy(`projects-list-detail.focusedConnector.${name}.responseShape.uuid`, create?.responseShape?.keys?.includes('uuid'));
  compareTruthy(
    `projects-list-detail.focusedConnector.${name}.responseShape.oauthMask`,
    create?.responseShape?.keys?.includes('custom_oauth_client_secret_mask'),
  );

  if (oauth) {
    compareEquals(`projects-list-detail.focusedConnector.${name}.oauthClientIdPlaceholder`, ':testClientId', create?.requestBody?.custom_oauth_client_id);
    compareEquals(
      `projects-list-detail.focusedConnector.${name}.oauthClientSecretRedacted`,
      '[redacted-credential]',
      create?.requestBody?.custom_oauth_client_secret,
    );
    compareEquals(
      `projects-list-detail.focusedConnector.${name}.oauthClientSecretMaskRedacted`,
      '[redacted-credential]',
      create?.response?.custom_oauth_client_secret_mask,
    );
  } else {
    compareEquals(`projects-list-detail.focusedConnector.${name}.noOauthClientId`, false, 'custom_oauth_client_id' in (create?.requestBody ?? {}));
    compareEquals(
      `projects-list-detail.focusedConnector.${name}.noOauthClientSecret`,
      false,
      'custom_oauth_client_secret' in (create?.requestBody ?? {}),
    );
  }

  const list = localRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/mcp/remote_servers');
  compareTruthy(`projects-list-detail.focusedConnector.${name}.list`, list);
  compareEquals(`projects-list-detail.focusedConnector.${name}.listStatus`, 200, list?.status);
  compareEquals(`projects-list-detail.focusedConnector.${name}.listShape`, 'array', list?.responseShape?.type);

  const bootstrap = localRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/mcp/v2/bootstrap');
  const eventNames = bootstrap?.response?.eventNames ?? [];
  compareTruthy(`projects-list-detail.focusedConnector.${name}.bootstrap`, bootstrap);
  compareEquals(`projects-list-detail.focusedConnector.${name}.bootstrapStatus`, 200, bootstrap?.status);
  for (const eventName of officialMcpBootstrapStreamEventTypes) {
    compareTruthy(`projects-list-detail.focusedConnector.${name}.bootstrap.${eventName}`, eventNames.includes(eventName));
  }

  const cleanup = localRecords.find((record) => record?.request?.method === 'DELETE' && record?.request?.path === '/api/organizations/:organizationId/mcp/remote_servers/:remoteServerId');
  compareTruthy(`projects-list-detail.focusedConnector.${name}.cleanup`, cleanup);
  compareEquals(`projects-list-detail.focusedConnector.${name}.cleanupStatus`, 204, cleanup?.request?.status);
}

function checkProjectsBrowserSmokeBackendRequests(networkRecords, summary) {
  const expectedRenderedRoutes = ['/projects', '/project/proj-evidence-review', '/customize', '/customize/connectors', '/customize/skills'];
  const expectedCategoryCounts = new Map([
    ['global-projects-bootstrap', 12],
    ['project-connectors', 5],
    ['project-detail-core', 12],
    ['project-detail-fanout', 11],
    ['projects-route', 6],
  ]);
  const requests = Array.isArray(summary?.checkedBackendRequests) ? summary.checkedBackendRequests : [];
  const countsByCategory = requests.reduce((counts, request) => {
    counts[request.category] = (counts[request.category] ?? 0) + 1;
    return counts;
  }, {});

  compareEquals('projects-list-detail.browserSmoke.ok', true, summary?.ok);
  compareEquals('projects-list-detail.browserSmoke.renderedRoutes', expectedRenderedRoutes, summary?.renderedRoutes);
  compareEquals('projects-list-detail.browserSmoke.checkedBackendRequestCount', 46, requests.length);
  for (const [category, count] of expectedCategoryCounts) {
    compareEquals(`projects-list-detail.browserSmoke.checkedBackendCategoryCounts.${category}`, count, countsByCategory[category]);
  }

  for (const [index, request] of requests.entries()) {
    const rawRecord = networkRecords.find(
      (record) => record.method === request.method && record.path === request.path && record.status === request.status,
    );
    const checkName = `projects-list-detail.browserSmoke.checkedBackendRequests.${index}.${request.category}.${request.method}`;
    compareEquals(`${checkName}.apiScopedPath`, true, /^\/(?:api|edge-api)\//.test(request.path ?? ''));
    compareEquals(`${checkName}.methodPresent`, true, typeof request.method === 'string' && request.method.length > 0);
    compareEquals(`${checkName}.status2xx`, true, Number(request.status) >= 200 && Number(request.status) < 300);
    compareTruthy(`${checkName}.responseShape`, request.responseBodyShape);
    if (rawRecord && request.responseBodyShape) {
      compareEquals(`${checkName}.responseShapeMatchesRaw`, true, bodyShapesStructurallyMatch(request.responseBodyShape, summarizeBodyShape(rawRecord.responseBody)));
    }
  }
}

function checkProjectsBrowserNetworkEvidence(summary, browserNetworkRecords) {
  const summaryFetchEvents = collectSummaryFetchEvents(summary?.interactions, ['interactions']);

  compareEquals(
    'projects-list-detail.browserNetwork.path',
    'projects/claude-protocol/protocol-captures/actions/projects-list-detail/browser-network.ndjson',
    summary?.browserNetwork?.path,
  );
  compareEquals('projects-list-detail.browserNetwork.source', 'local-controlled-projects-browser-smoke', summary?.browserNetwork?.source);
  compareEquals('projects-list-detail.browserNetwork.origin', 'local-localhost-controlled', summary?.browserNetwork?.origin);
  compareEquals('projects-list-detail.browserNetwork.runId', summary?.runId, summary?.browserNetwork?.runId);
  compareEquals('projects-list-detail.browserNetwork.credentialValuesPersisted', false, summary?.browserNetwork?.credentialValuesPersisted);
  compareEquals('projects-list-detail.browserNetwork.browserProfileDataPersisted', false, summary?.browserNetwork?.browserProfileDataPersisted);
  compareAtLeast('projects-list-detail.browserNetwork.recordCount', browserNetworkRecords.length, 300);
  compareEquals('projects-list-detail.browserNetwork.summaryRecordCount', browserNetworkRecords.length, summary?.browserNetwork?.recordCount);
  compareEquals('projects-list-detail.browserNetwork.summaryFetchEventCount', summaryFetchEvents.length, browserNetworkRecords.length);

  for (const [index, record] of browserNetworkRecords.entries()) {
    const summaryEvent = summaryFetchEvents[index];
    const checkName = `projects-list-detail.browserNetwork.record.${index}`;
    compareEquals(`${checkName}.step`, index + 1, record?.step);
    compareEquals(`${checkName}.order`, index + 1, record?.order);
    compareEquals(`${checkName}.summaryPath`, summaryEvent?.summaryPath, record?.provenance?.summaryPath);
    compareEquals(`${checkName}.interactionPath`, summaryEvent?.interactionPath, record?.provenance?.interactionPath);
    compareEquals(`${checkName}.eventIndex`, summaryEvent?.eventIndex, record?.provenance?.eventIndex);
    compareEquals(`${checkName}.runId`, summary?.runId, record?.runId);
    compareEquals(`${checkName}.provenance.runId`, summary?.runId, record?.provenance?.runId);
    compareEquals(`${checkName}.method`, summaryEvent?.event?.method, record?.method);
    compareEquals(`${checkName}.path`, summaryEvent?.event?.path, record?.path);
    compareEquals(`${checkName}.status`, summaryEvent?.event?.status, record?.status);
  }

  requireBrowserNetworkRecord('githubSyncCreate', browserNetworkRecords, {
    method: 'POST',
    status: 201,
    interactionPath: 'interactions.projectDetailAddContext.github',
    pathRegex: /\/projects\/[^/?]+\/syncs$/,
    requestPredicate: (body) => body?.sync_source_type === 'github',
  });
  requireBrowserNetworkRecord('directorySkillCreate', browserNetworkRecords, {
    method: 'POST',
    status: 201,
    interactionPath: 'interactions.projectDetailAddContext.directory.skillInstall',
    pathRegex: /\/skills$/,
    requestPredicate: (body) => body?.name === 'skill-creator',
  });
  requireBrowserNetworkRecord('directoryPluginCreate', browserNetworkRecords, {
    method: 'POST',
    status: 201,
    interactionPath: 'interactions.projectDetailAddContext.directory.pluginInstall',
    pathRegex: /\/plugins$/,
  });
  requireBrowserNetworkRecord('customizeSkillCreate', browserNetworkRecords, {
    method: 'POST',
    status: 201,
    interactionPath: 'interactions.customizeSkills',
    pathRegex: /\/skills$/,
    requestPredicate: (body) => body?.name === summary?.interactions?.customizeSkills?.skillName,
  });
  requireBrowserNetworkRecord('projectComposerSendCompletion', browserNetworkRecords, {
    method: 'POST',
    status: 200,
    interactionPath: 'interactions.projectComposerSend',
    pathRegex: /\/chat_conversations\/[^/?]+\/completion$/,
    requestPredicate: (body) =>
      requestBodyKeysMatch(body, officialChatCompletionKeys) &&
      requestBodyKeysMatch(body?.create_conversation_params, officialChatCompletionCreateConversationKeys) &&
      typeof body?.create_conversation_params?.project_uuid === 'string' &&
      Array.isArray(body?.attachments) &&
      body.attachments.length === 0 &&
      Array.isArray(body?.files) &&
      body.files.length === 0 &&
      Array.isArray(body?.sync_sources) &&
      body.sync_sources.length === 0 &&
      Array.isArray(body?.tools) &&
      body.tools.some((tool) => tool?.name === 'project_knowledge_search' || tool?.type === 'project_knowledge_search'),
    responsePredicate: (body) => body === null,
  });
}

function requireBrowserNetworkRecord(id, records, matcher) {
  const found = records.find((record) => matchesBrowserNetworkRecord(record, matcher));
  compareTruthy(`projects-list-detail.browserNetwork.${id}`, found);
  return found;
}

function matchesBrowserNetworkRecord(record, matcher) {
  const pathValue = networkPath(record);
  if (matcher.interactionPath && record?.provenance?.interactionPath !== matcher.interactionPath) return false;
  if (matcher.method && record?.method !== matcher.method) return false;
  if (matcher.status !== undefined && record?.status !== matcher.status) return false;
  if (matcher.pathRegex && !matcher.pathRegex.test(pathValue)) return false;
  if (matcher.pathIncludes && !matcher.pathIncludes.every((item) => pathValue.includes(item))) return false;
  if (matcher.requestPredicate && !matcher.requestPredicate(record?.request?.body)) return false;
  if (matcher.responsePredicate && !matcher.responsePredicate(record?.response?.body)) return false;
  return true;
}

function checkBrowserNetworkRecord(name, value) {
  compareEquals(`${name}.schemaVersion`, 1, value?.schemaVersion);
  compareEquals(`${name}.source`, 'local-controlled-projects-browser-smoke', value?.source);
  compareEquals(`${name}.order`, value?.step, value?.order);
  compareEquals(`${name}.runId.present`, true, typeof value?.runId === 'string' && value.runId.length >= 10);
  compareEquals(`${name}.provenance.runId`, value?.runId, value?.provenance?.runId);
  compareEquals(`${name}.provenance.origin`, 'local-localhost-controlled', value?.provenance?.origin);
  compareEquals(`${name}.provenance.captureKind`, 'browser-smoke-fetch-event', value?.provenance?.captureKind);
  compareEquals(`${name}.provenance.derivedFrom`, 'browser-smoke-summary.json fetchEvents', value?.provenance?.derivedFrom);
  compareEquals(`${name}.credentialValuesPersisted`, false, value?.credentialValuesPersisted);
  compareEquals(`${name}.browserProfileDataPersisted`, false, value?.browserProfileDataPersisted);
  compareEquals(`${name}.provenance.credentialValuesPersisted`, false, value?.provenance?.credentialValuesPersisted);
  compareEquals(`${name}.provenance.browserProfileDataPersisted`, false, value?.provenance?.browserProfileDataPersisted);
  compareEquals(`${name}.request.bodyKeys.array`, true, Array.isArray(value?.request?.bodyKeys));
  compareEquals(`${name}.response.bodyKeys.array`, true, Array.isArray(value?.response?.bodyKeys));
  compareEquals(`${name}.request.bodyRedactedFields.array`, true, Array.isArray(value?.request?.bodyRedactedFields));
  compareEquals(`${name}.response.eventNames.array`, true, Array.isArray(value?.response?.eventNames));
  compareEquals(`${name}.timing.captured`, false, value?.timing?.captured);
  compareEquals(`${name}.timing.startTimeMs`, null, value?.timing?.startTimeMs);
  compareEquals(`${name}.timing.durationMs`, null, value?.timing?.durationMs);
  compareEquals(`${name}.requestHeaderNames`, [], value?.requestHeaderNames);
  compareEquals(`${name}.responseHeaderNames`, [], value?.responseHeaderNames);
  compareEquals(`${name}.omittedCredentialHeaderNames`, [], value?.omittedCredentialHeaderNames);
  compareEquals(`${name}.provenance.omittedCredentialHeaderNames`, [], value?.provenance?.omittedCredentialHeaderNames);
  compareEquals(`${name}.summaryPath.present`, true, typeof value?.provenance?.summaryPath === 'string' && value.provenance.summaryPath.includes('.fetchEvents['));
  compareEquals(`${name}.interactionPath.present`, true, typeof value?.provenance?.interactionPath === 'string' && value.provenance.interactionPath.startsWith('interactions.'));
  compareEquals(`${name}.method.present`, true, typeof value?.method === 'string' && value.method.length > 0);
  compareEquals(`${name}.path.apiScoped`, true, isApiScopedPath(value?.path));
  compareEquals(`${name}.status.present`, true, Number.isInteger(value?.status));
  compareEquals(`${name}.request.method`, value?.method, value?.request?.method);
  compareEquals(`${name}.request.path`, value?.path, value?.request?.path);
  compareEquals(`${name}.response.status`, value?.status, value?.response?.status);
  checkFocusedNetworkRecord(name, value);
}

function checkProjectsBrowserSmokeProjectConversationList(summary) {
  const flow = summary?.interactions?.projectConversationList;
  const seeded = flow?.seededConversation ?? {};
  const rowText = normalizedText(flow?.row?.text);
  const panelText = normalizedText(flow?.panelText);
  const titleText = normalizedText(seeded.title);

  compareTruthy('projects-list-detail.browserSmoke.projectConversationList.flow', flow);
  compareTruthy(
    'projects-list-detail.browserSmoke.projectConversationList.conversationId',
    typeof seeded.conversationId === 'string' && /^[0-9a-f-]{36}$/i.test(seeded.conversationId),
  );
  compareTruthy(
    'projects-list-detail.browserSmoke.projectConversationList.projectId',
    typeof seeded.projectId === 'string' && seeded.projectId.startsWith('proj-'),
  );
  compareTruthy(
    'projects-list-detail.browserSmoke.projectConversationList.realPrompt',
    normalizedText(seeded.prompt).includes('层级笔记') && normalizedText(seeded.prompt).includes('产品调研'),
  );
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.completionStatus', 200, seeded.completionStatus);
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.projectConversationsStatus', 200, seeded.projectConversationsStatus);
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.emptyStatePresent', false, flow?.emptyStatePresent);
  compareAtLeast('projects-list-detail.browserSmoke.projectConversationList.rowCount', flow?.rowCount ?? 0, 1);
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.rowTag', 'button', flow?.row?.tag);
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.rowDisabled', false, flow?.row?.disabled);
  compareTruthy('projects-list-detail.browserSmoke.projectConversationList.rowIncludesTitle', titleText && rowText.includes(titleText));
  compareTruthy('projects-list-detail.browserSmoke.projectConversationList.panelIncludesTitle', titleText && panelText.includes(titleText));
  compareEquals('projects-list-detail.browserSmoke.projectConversationList.routedToSeededConversation', true, flow?.routedToSeededConversation);
  compareEquals(
    'projects-list-detail.browserSmoke.projectConversationList.locationAfterClick',
    `/chat/${seeded.conversationId}`,
    flow?.locationAfterClick,
  );
}

function checkProjectsBrowserSmokeProjectComposerSend(summary) {
  const flow = summary?.interactions?.projectComposerSend;
  const completion = Array.isArray(flow?.fetchEvents)
    ? flow.fetchEvents.find((event) => event.method === 'POST' && /\/chat_conversations\/[^/?]+\/completion$/.test(event.path ?? ''))
    : undefined;
  const completionBody = completion?.requestBody ?? {};
  const createParams = completionBody.create_conversation_params ?? {};
  const streamShape = completion?.responseBodyShape ?? {};
  const projectId = flow?.projectId;
  const conversationId = flow?.conversationId;
  const expectedTitle = normalizedText(flow?.prompt).slice(0, 80);

  compareTruthy('projects-list-detail.browserSmoke.projectComposerSend.flow', flow);
  compareTruthy(
    'projects-list-detail.browserSmoke.projectComposerSend.conversationId',
    typeof conversationId === 'string' && /^[0-9a-f-]{36}$/i.test(conversationId),
  );
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.routeBefore', `/project/${projectId}`, flow?.routeBefore);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.routeAfter', `/chat/${conversationId}`, flow?.routeAfter);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.routedToChat', true, flow?.routedToChat);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.composerLabel', 'Write your prompt to Claude', flow?.composer?.before?.ariaLabel);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.composerShortcut', 'composer', flow?.composer?.before?.dataShortcut);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.sendInitiallyDisabled', true, flow?.sendButton?.beforeDisabled);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.sendEnabledAfterTyping', true, flow?.sendButton?.enabledAfterTyping);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.promptRoundtrip', flow?.prompt, flow?.completionPrompt);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.completionStatus', 200, flow?.completionStatus);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.completionEventStatus', 200, completion?.status);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.completionContentType', true, /text\/event-stream/i.test(flow?.completionContentType ?? ''));
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.completionRequestKeys', true, requestBodyKeysMatch(completionBody, officialChatCompletionKeys));
  compareEquals(
    'projects-list-detail.browserSmoke.projectComposerSend.createConversationKeys',
    true,
    requestBodyKeysMatch(createParams, officialChatCompletionCreateConversationKeys),
  );
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.projectUuid', projectId, createParams.project_uuid);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.createName', '', createParams.name);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.createToolSearchMode', 'auto', createParams.tool_search_mode);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.createTemporary', false, createParams.is_temporary);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.enabledImagine', true, createParams.enabled_imagine);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.emptyAttachments', 0, flow?.completionAttachmentsCount);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.emptyFiles', 0, flow?.completionFilesCount);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.emptySyncSources', 0, flow?.completionSyncSourcesCount);
  compareTruthy(
    'projects-list-detail.browserSmoke.projectComposerSend.projectKnowledgeTool',
    Array.isArray(completionBody.tools) &&
      completionBody.tools.some((tool) => tool?.name === 'project_knowledge_search' || tool?.type === 'project_knowledge_search'),
  );
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.eventStreamType', 'event-stream', streamShape.type);
  compareAtLeast('projects-list-detail.browserSmoke.projectComposerSend.eventStreamBytes', streamShape.bodyBytesObservedInMemoryOnly ?? 0, 1);
  compareEquals(
    'projects-list-detail.browserSmoke.projectComposerSend.eventNamesOfficial',
    [],
    (flow?.sseEventNames ?? []).filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)),
  );
  compareTruthy('projects-list-detail.browserSmoke.projectComposerSend.messageStop', flow?.sseEventNames?.includes('message_stop'));
  compareAtLeast('projects-list-detail.browserSmoke.projectComposerSend.sseEventCount', flow?.sseEventCount ?? 0, 4);
  compareAtLeast('projects-list-detail.browserSmoke.projectComposerSend.sseTextDeltaLength', flow?.sseTextDeltaLength ?? 0, 1);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.titleStatus', 200, flow?.titleStatus);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.titleRequestKeys', ['message_content', 'recent_titles'], flow?.titleRequestKeys);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.detailStatus', 200, flow?.detailStatus);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.detailProjectUuid', projectId, flow?.detailProjectUuid);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.detailTitle', expectedTitle, flow?.detailTitle);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.messageCount', 2, flow?.messageCount);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.humanSender', 'human', flow?.humanMessageSender);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.assistantSender', 'assistant', flow?.assistantMessageSender);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.transcriptPrompt', true, flow?.transcriptIncludesPrompt);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.transcriptAssistant', true, flow?.transcriptAssistantComplete);
  for (const key of ['organization', 'memory', 'bootstrap', 'artifactVersions', 'projectDetail', 'eventualDetail', 'strongDetail', 'title']) {
    compareEquals(`projects-list-detail.browserSmoke.projectComposerSend.postCompletionFanout.${key}`, true, flow?.postCompletionFanout?.[key]);
  }
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.seededConversationId', conversationId, flow?.seededConversation?.conversationId);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.seededProjectId', projectId, flow?.seededConversation?.projectId);
  compareEquals('projects-list-detail.browserSmoke.projectComposerSend.seededTitle', expectedTitle, flow?.seededConversation?.title);
}

function checkProjectsBrowserSmokeInstructionsSave(summary) {
  const flow = summary?.interactions?.projectDetailInstructionsSaveAction;
  const putEvents = Array.isArray(flow?.fetchEvents)
    ? flow.fetchEvents.filter((event) => event.method === 'PUT' && /\/projects\/[^/?]+$/.test(event.path ?? ''))
    : [];
  const saveEvent = putEvents.find((event) => event.requestBody?.custom_instructions === flow?.nextInstructions);

  compareTruthy('projects-list-detail.browserSmoke.instructionsSave.flow', flow);
  compareEquals('projects-list-detail.browserSmoke.instructionsSave.savePutObserved', true, flow?.savePutObserved);
  compareEquals('projects-list-detail.browserSmoke.instructionsSave.dialogClosed', true, flow?.dialogClosedAfterSave);
  compareEquals('projects-list-detail.browserSmoke.instructionsSave.visibleUpdated', true, flow?.visibleInstructionsUpdated);
  compareEquals('projects-list-detail.browserSmoke.instructionsSave.requestBodyKeys', ['custom_instructions'], flow?.requestBodyKeys);
  compareTruthy('projects-list-detail.browserSmoke.instructionsSave.saveEvent', saveEvent);
  compareEquals('projects-list-detail.browserSmoke.instructionsSave.saveEventStatus', 202, saveEvent?.status);
  compareEquals(
    'projects-list-detail.browserSmoke.instructionsSave.requestKeysAllowed',
    true,
    requestBodyKeysAllowed(saveEvent?.requestBody ?? {}, officialProjectMutationKeys),
  );
}

function checkProjectsBrowserSmokeSkillsNavigation(summary) {
  const flow = summary?.interactions?.projectDetailAddSkillsNavigation;
  const itemLabels = Array.isArray(flow?.beforeClick?.items) ? flow.beforeClick.items.map((item) => normalizedText(item?.text)) : [];
  const cardCount = Array.isArray(flow?.visibleSkillCards) ? flow.visibleSkillCards.length : 0;

  compareTruthy('projects-list-detail.browserSmoke.skillsNavigation.flow', flow);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.beforePath', '/project/proj-evidence-review', flow?.beforeClick?.path);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.triggerExpanded', 'true', flow?.beforeClick?.trigger?.ariaExpanded);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.itemLabels', ['skill-creator', 'Manage skills', 'Add skill'], itemLabels);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.clickedItem', 'skill-creator', normalizedText(flow?.clickedItem?.text));
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.routeAfterClick', '/customize/skills', flow?.routeAfterClick);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.heading', 'Skills', normalizedText(flow?.skillsHeading?.text));
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.activeCustomizeLink', 'page', flow?.activeCustomizeLink?.ariaCurrent);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.menuClosed', true, flow?.menuClosedAfterNavigation);
  compareEquals('projects-list-detail.browserSmoke.skillsNavigation.submenuClosed', true, flow?.submenuClosedAfterNavigation);
  compareAtLeast('projects-list-detail.browserSmoke.skillsNavigation.visibleSkillCards', cardCount, 1);
}

function checkProjectsBrowserSmokeCustomizeOverview(summary) {
  const overview = summary?.interactions?.customizeOverview;
  const actionRows = Array.isArray(overview?.initial?.actionRows) ? overview.initial.actionRows.map((item) => normalizedText(item?.text)) : [];
  const panelLinks = Array.isArray(overview?.initial?.panelLinks) ? overview.initial.panelLinks.map((item) => normalizedText(item?.text)) : [];
  const pluginOpenings = [overview?.mainBrowsePlugins, overview?.sideBrowsePlugins, overview?.addPlugin];
  const pluginCards = pluginOpenings.flatMap((entry) =>
    Array.isArray(entry?.opened?.cards) ? entry.opened.cards.map((card) => normalizedText(card?.title)) : [],
  );

  compareTruthy('projects-list-detail.browserSmoke.customizeOverview.flow', overview);
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.location', '/customize', overview?.initial?.location);
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.panelHeading', 'Customize', normalizedText(overview?.initial?.panelHeading));
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.skillsPanelLink', true, panelLinks.includes('Skills'));
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.connectorsPanelLink', true, panelLinks.includes('Connectors'));
  compareEquals(
    'projects-list-detail.browserSmoke.customizeOverview.connectAppsAction',
    true,
    actionRows.some((label) => label.includes('Connect your apps')),
  );
  compareEquals(
    'projects-list-detail.browserSmoke.customizeOverview.createSkillsAction',
    true,
    actionRows.some((label) => label.includes('Create new skills')),
  );
  compareEquals(
    'projects-list-detail.browserSmoke.customizeOverview.browsePluginsAction',
    true,
    actionRows.some((label) => label.includes('Browse plugins')),
  );
  compareTruthy(
    'projects-list-detail.browserSmoke.customizeOverview.personalPluginsText',
    normalizedText(overview?.initial?.personalPlugins?.text).includes('Personal plugins') &&
      normalizedText(overview?.initial?.personalPlugins?.text).includes('Browse plugins'),
  );
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.connectRoute', '/customize/connectors', overview?.connectAppsNavigation?.location);
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.connectHeading', 'Connectors', normalizedText(overview?.connectAppsNavigation?.heading));
  compareEquals(
    'projects-list-detail.browserSmoke.customizeOverview.connectActiveLink',
    'page',
    overview?.connectAppsNavigation?.activeCustomizeLink?.ariaCurrent,
  );
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.skillsRoute', '/customize/skills', overview?.createSkillsNavigation?.location);
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.skillsHeading', 'Skills', normalizedText(overview?.createSkillsNavigation?.heading));
  compareEquals(
    'projects-list-detail.browserSmoke.customizeOverview.skillsActiveLink',
    'page',
    overview?.createSkillsNavigation?.activeCustomizeLink?.ariaCurrent,
  );
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.pluginOpeningCount', 3, pluginOpenings.length);
  for (const [index, opening] of pluginOpenings.entries()) {
    compareEquals(`projects-list-detail.browserSmoke.customizeOverview.pluginOpenings.${index}.present`, true, opening?.opened?.present);
    compareEquals(
      `projects-list-detail.browserSmoke.customizeOverview.pluginOpenings.${index}.sectionsIncludePlugins`,
      true,
      opening?.opened?.sections?.includes('Plugins') ?? false,
    );
    compareEquals(`projects-list-detail.browserSmoke.customizeOverview.pluginOpenings.${index}.closed`, true, opening?.closed);
  }
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.pluginCards.datadog', true, pluginCards.includes('Datadog'));
  compareEquals('projects-list-detail.browserSmoke.customizeOverview.pluginCards.lusha', true, pluginCards.includes('Lusha'));
}

function checkProjectsBrowserSmokeCustomizePluginsLifecycle(summary) {
  const flow = summary?.interactions?.customizePluginsLifecycle;
  const events = Array.isArray(flow?.fetchEvents) ? flow.fetchEvents : [];
  const createEvent = events.find((event) => event?.method === 'POST' && /\/plugins$/.test(event?.path ?? ''));
  const pluginId = createEvent?.responseBody?.plugin?.id;
  const disableEvent = events.find((event) => event?.method === 'PATCH' && event?.requestBody?.status === 'disabled');
  const enableEvent = events.find((event) => event?.method === 'PATCH' && event?.requestBody?.status === 'enabled');

  compareTruthy('projects-list-detail.browserSmoke.customizePluginsLifecycle.flow', flow);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.location', '/customize', flow?.location);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.dialogTitle', 'Directory', flow?.dialogTitle);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.selectedSection', 'Plugins', flow?.selectedSection);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.cardTitle', 'Carta investors', flow?.cardTitle);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.provider', 'Carta', flow?.provider);
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.customizePluginsLifecycle.beforeButton', 'Install', flow?.cardTitle, flow?.beforeButton?.ariaLabel);
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.customizePluginsLifecycle.afterInstallButton', 'Remove', flow?.cardTitle, flow?.afterInstallButton?.ariaLabel);
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.customizePluginsLifecycle.afterRemoveButton', 'Install', flow?.cardTitle, flow?.afterRemoveButton?.ariaLabel);
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.customizePluginsLifecycle.afterReinstallButton', 'Remove', flow?.cardTitle, flow?.afterReinstallButton?.ariaLabel);
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.customizePluginsLifecycle.afterCleanupButton', 'Install', flow?.cardTitle, flow?.afterCleanupButton?.ariaLabel);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.closed', true, flow?.closed);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createObserved', true, flow?.createObserved);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.disableObserved', true, flow?.disableObserved);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.enableObserved', true, flow?.enableObserved);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.cleanupDisableObserved', true, flow?.cleanupDisableObserved);
  compareAtLeast('projects-list-detail.browserSmoke.customizePluginsLifecycle.fetchEvents', events.length, 4);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createRequestKeys', [...officialPluginCreateKeys].sort(), flow?.createRequestKeys);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.disableRequestKeys', [...officialPluginUpdateKeys].sort(), flow?.disableRequestKeys);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.enableRequestKeys', [...officialPluginUpdateKeys].sort(), flow?.enableRequestKeys);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createStatus', 201, createEvent?.status);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createName', 'Carta investors', createEvent?.requestBody?.name);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createProvider', 'Carta', createEvent?.requestBody?.provider);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.createResponseStatus', 'enabled', createEvent?.responseBody?.plugin?.status);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.disableStatus', 200, disableEvent?.status);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.disableResponseId', pluginId, disableEvent?.responseBody?.plugin?.id);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.disableResponseStatus', 'disabled', disableEvent?.responseBody?.plugin?.status);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.enableStatus', 200, enableEvent?.status);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.enableResponseId', pluginId, enableEvent?.responseBody?.plugin?.id);
  compareEquals('projects-list-detail.browserSmoke.customizePluginsLifecycle.enableResponseStatus', 'enabled', enableEvent?.responseBody?.plugin?.status);
}

function checkProjectsBrowserSmokeCustomizeSidePanelPlugins(summary) {
  const flow = summary?.interactions?.customizeSidePanelPlugins;
  const routeStates = [
    ['connectors', '/customize/connectors', 'Connectors', flow?.connectors],
    ['skills', '/customize/skills', 'Skills', flow?.skills],
  ];

  compareTruthy('projects-list-detail.browserSmoke.customizeSidePanelPlugins.flow', flow);
  for (const [key, expectedLocation, expectedHeading, state] of routeStates) {
    const openings = [state?.browsePlugins, state?.addPlugin];
    const cards = openings.flatMap((entry) =>
      Array.isArray(entry?.opened?.cards) ? entry.opened.cards.map((card) => normalizedText(card?.title)) : [],
    );

    compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.location`, expectedLocation, state?.location);
    compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.heading`, expectedHeading, normalizedText(state?.heading));
    compareEquals(
      `projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.activeCustomizeLink`,
      'page',
      state?.activeCustomizeLink?.ariaCurrent,
    );
    compareTruthy(
      `projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.personalPluginsText`,
      normalizedText(state?.personalPlugins?.text).includes('Personal plugins') &&
        normalizedText(state?.personalPlugins?.text).includes('Browse plugins'),
    );
    for (const [index, opening] of openings.entries()) {
      compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.openings.${index}.present`, true, opening?.opened?.present);
      compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.openings.${index}.selectedSection`, 'Plugins', opening?.opened?.selectedSection);
      compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.openings.${index}.closed`, true, opening?.closed);
    }
    compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.pluginCards.datadog`, true, cards.includes('Datadog'));
    compareEquals(`projects-list-detail.browserSmoke.customizeSidePanelPlugins.${key}.pluginCards.lusha`, true, cards.includes('Lusha'));
  }
}

function checkProjectsBrowserSmokeGitHubImport(summary) {
  const github = summary?.interactions?.projectDetailAddContext?.github;
  const events = Array.isArray(github?.fetchEvents) ? github.fetchEvents : [];
  const syncCreate = events.find(
    (event) =>
      event?.method === 'POST' &&
      event?.status === 201 &&
      /\/projects\/[^/?]+\/syncs$/.test(event?.path ?? '') &&
      event?.requestBody?.sync_source_type === 'github',
  );
  const syncList = events.find(
    (event) =>
      event?.method === 'GET' &&
      event?.status === 200 &&
      /\/projects\/[^/?]+\/syncs\?calculate_size=false$/.test(event?.path ?? '') &&
      Array.isArray(event?.responseBody) &&
      event.responseBody.some((item) => item?.uuid === syncCreate?.responseBody?.uuid && item?.type === 'github'),
  );
  const sourceTitles = Array.isArray(github?.sourceItems) ? github.sourceItems.map((item) => normalizedText(item?.title)) : [];
  const sourceMetas = Array.isArray(github?.sourceItems) ? github.sourceItems.map((item) => normalizedText(item?.meta)) : [];

  compareTruthy('projects-list-detail.browserSmoke.githubImport.flow', github);
  compareEquals('projects-list-detail.browserSmoke.githubImport.authRequestObserved', true, github?.authRequestObserved);
  compareEquals('projects-list-detail.browserSmoke.githubImport.reposRequestObserved', true, github?.reposRequestObserved);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateObserved', true, github?.syncCreateObserved);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncListRefreshObserved', true, github?.syncListRefreshObserved);
  compareEquals('projects-list-detail.browserSmoke.githubImport.dialogClosedAfterImport', true, github?.dialogClosedAfterImport);
  compareEquals('projects-list-detail.browserSmoke.githubImport.sourceListVisible', true, github?.sourceListVisible);
  compareTruthy('projects-list-detail.browserSmoke.githubImport.addButtonEnabled', github?.importButtonBefore && github.importButtonBefore.disabled === false);
  compareTruthy('projects-list-detail.browserSmoke.githubImport.syncCreate', syncCreate);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateStatus', 201, syncCreate?.status);
  compareEquals(
    'projects-list-detail.browserSmoke.githubImport.syncCreateKeysAllowed',
    true,
    requestBodyKeysAllowed(syncCreate?.requestBody ?? {}, officialProjectSyncCreateKeys),
  );
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateType', 'github', syncCreate?.requestBody?.sync_source_type);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateRepo', 'anthropics/claude-code', syncCreate?.requestBody?.sync_source_config?.repo);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateUri', 'https://github.com/anthropics/claude-code', syncCreate?.requestBody?.sync_source_config?.uri);
  compareTruthy('projects-list-detail.browserSmoke.githubImport.syncCreateResponseUuid', syncCreate?.responseBody?.uuid);
  compareEquals('projects-list-detail.browserSmoke.githubImport.syncCreateResponseType', 'github', syncCreate?.responseBody?.type);
  compareTruthy('projects-list-detail.browserSmoke.githubImport.syncListReadback', syncList);
  compareEquals(
    'projects-list-detail.browserSmoke.githubImport.sourceVisibleTitle',
    true,
    sourceTitles.includes('https://github.com/anthropics/claude-code') || sourceTitles.includes('anthropics/claude-code'),
  );
  compareEquals(
    'projects-list-detail.browserSmoke.githubImport.sourceVisibleStatusExtra',
    true,
    sourceMetas.some((meta) => meta.includes('anthropics/claude-code')),
  );
}

function checkProjectsBrowserSmokeDirectoryConnectorSync(summary) {
  const connector = summary?.interactions?.projectDetailAddContext?.directory?.connectorInstall;
  const events = Array.isArray(connector?.fetchEvents) ? connector.fetchEvents : [];
  const syncCreate = events.find(
    (event) =>
      event?.method === 'POST' &&
      event?.status === 201 &&
      /\/projects\/[^/?]+\/syncs$/.test(event?.path ?? '') &&
      event?.requestBody?.sync_source_type === 'gdrive',
  );
  const syncList = events.find(
    (event) =>
      event?.method === 'GET' &&
      event?.status === 200 &&
      /\/projects\/[^/?]+\/syncs\?calculate_size=false$/.test(event?.path ?? '') &&
      Array.isArray(event?.responseBody) &&
      event.responseBody.some((item) => item?.uuid === syncCreate?.responseBody?.uuid && item?.type === 'gdrive'),
  );
  const sourceTitles = Array.isArray(connector?.sourceItems) ? connector.sourceItems.map((item) => normalizedText(item?.title).toLowerCase()) : [];

  compareTruthy('projects-list-detail.browserSmoke.directoryConnectorSync.flow', connector);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.cardTitle', 'Google Drive', connector?.cardTitle);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.provider', 'Google', connector?.provider);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateObserved', true, connector?.syncCreateObserved);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncListObserved', true, connector?.syncListObserved);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.sourceListVisible', true, connector?.sourceListVisible);
  compareTruthy('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreate', syncCreate);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateStatus', 201, syncCreate?.status);
  compareEquals(
    'projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateKeysAllowed',
    true,
    requestBodyKeysAllowed(syncCreate?.requestBody ?? {}, officialProjectSyncCreateKeys),
  );
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateType', 'gdrive', syncCreate?.requestBody?.sync_source_type);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateUri', 'gdrive://google-drive', syncCreate?.requestBody?.sync_source_config?.uri);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateTitle', 'Google Drive', syncCreate?.requestBody?.sync_source_config?.title);
  compareTruthy('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateResponseUuid', syncCreate?.responseBody?.uuid);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.syncCreateResponseType', 'gdrive', syncCreate?.responseBody?.type);
  compareTruthy('projects-list-detail.browserSmoke.directoryConnectorSync.syncListReadback', syncList);
  compareEquals('projects-list-detail.browserSmoke.directoryConnectorSync.sourceVisibleTitle', true, sourceTitles.includes('google drive'));
}

function checkProjectsBrowserSmokeDirectoryInstalledFilter(summary) {
  const directory = summary?.interactions?.projectDetailAddContext?.directory;
  const filter = directory?.installedFilter;
  const beforeItems = Array.isArray(filter?.beforeMenu?.items) ? filter.beforeMenu.items : [];
  const installedItems = Array.isArray(filter?.installedMenu?.items) ? filter.installedMenu.items : [];
  const installedCards = Array.isArray(filter?.installedCards) ? filter.installedCards : [];
  const installedCardTitles = installedCards.map((card) => normalizedText(card?.title)).filter(Boolean);
  const restoredCards = Array.isArray(filter?.restoredCards) ? filter.restoredCards.map(normalizedText) : [];
  const installedPluginTitle = normalizedText(filter?.installedPluginTitle ?? directory?.pluginInstall?.cardTitle);
  const installedPluginCard = installedCards.find((card) => normalizedText(card?.title) === installedPluginTitle);

  compareTruthy('projects-list-detail.browserSmoke.directoryInstalledFilter.flow', filter);
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.beforeAnthropicChecked', true, beforeItems.some((item) => normalizedText(item?.text) === 'Anthropic & Partners✓' && item?.ariaChecked === 'true'));
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.beforeInstalledUnchecked', true, beforeItems.some((item) => normalizedText(item?.text) === 'Installed' && item?.ariaChecked === 'false'));
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.installedChecked', true, installedItems.some((item) => normalizedText(item?.text) === 'Installed✓' && item?.ariaChecked === 'true'));
  compareTruthy('projects-list-detail.browserSmoke.directoryInstalledFilter.installedPluginTitle', installedPluginTitle);
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.installedPluginVisible', true, installedCardTitles.includes(installedPluginTitle));
  compareDirectoryActionLabel('projects-list-detail.browserSmoke.directoryInstalledFilter.installedPluginRemoveButton', 'Remove', installedPluginCard?.title, installedPluginCard?.button?.ariaLabel);
  compareEquals(
    'projects-list-detail.browserSmoke.directoryInstalledFilter.installedCardsAllRemove',
    true,
    installedCards.length > 0 && installedCards.every((card) => card?.button?.ariaLabel === `Remove ${card?.title}`),
  );
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.restoredAnthropicAndPartners', true, filter?.restoredAnthropicAndPartners);
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.restoredInstalledPlugin', true, restoredCards.includes(installedPluginTitle));
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.restoredDatadog', true, restoredCards.includes('Datadog'));
  compareEquals('projects-list-detail.browserSmoke.directoryInstalledFilter.restoredLusha', true, restoredCards.includes('Lusha'));
}

function checkProjectsBrowserSmokeCustomizeSkills(summary) {
  const skills = summary?.interactions?.customizeSkills;
  const events = Array.isArray(skills?.fetchEvents) ? skills.fetchEvents : [];
  const create = events.find(
    (event) =>
      event?.method === 'POST' &&
      event?.status === 201 &&
      /\/skills$/.test(event?.path ?? '') &&
      event?.requestBody?.name === skills?.skillName,
  );
  const disable = events.find(
    (event) =>
      event?.method === 'PATCH' &&
      event?.status === 200 &&
      /\/skills\/[^/?]+$/.test(event?.path ?? '') &&
      event?.requestBody?.status === 'disabled',
  );
  const enable = events.find(
    (event) =>
      event?.method === 'PATCH' &&
      event?.status === 200 &&
      /\/skills\/[^/?]+$/.test(event?.path ?? '') &&
      event?.requestBody?.status === 'enabled',
  );
  const categories = Array.isArray(skills?.initialCategories) ? skills.initialCategories.map((item) => normalizedText(item?.text)) : [];

  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.flow', skills);
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.location', '/customize/skills', skills?.location);
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.heading', 'Skills', normalizedText(skills?.heading));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.activeCustomizeLink', 'page', skills?.activeCustomizeLink);
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.categoryAll', true, categories.includes('All'));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.searchQuery', 'Code review', skills?.searchState?.query);
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.searchRow', normalizedText(skills?.searchState?.rowText).includes('Code review'));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.dialogTitle', 'Create skill', normalizedText(skills?.dialogBeforeSubmit?.title));
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.rowVisible', skills?.rowVisible);
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.rowText', normalizedText(skills?.rowText).includes(skills?.skillName));
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.detailText', normalizedText(skills?.detailText).includes('Preserve source boundaries'));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.afterDisableButton', 'Enable', normalizedText(skills?.afterDisableButton?.text));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.afterEnableButton', 'Disable', normalizedText(skills?.afterEnableButton?.text));
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.create', create);
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.disable', disable);
  compareTruthy('projects-list-detail.browserSmoke.customizeSkills.enable', enable);
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.createKeys', true, requestBodyKeysMatch(create?.requestBody ?? {}, officialSkillCreateKeys));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.disableKeys', true, requestBodyKeysMatch(disable?.requestBody ?? {}, officialSkillUpdateKeys));
  compareEquals('projects-list-detail.browserSmoke.customizeSkills.enableKeys', true, requestBodyKeysMatch(enable?.requestBody ?? {}, officialSkillUpdateKeys));
}

async function checkProjectChatSseEvidence(actionDir) {
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), 'project-chat.sse.records');
  const eventTypes = sseRecords.map((event) => event.type);
  const lifecycle = validateProjectChatSseLifecycle(sseRecords);
  const projectKnowledge = validateProjectKnowledgeSseOrder(sseRecords);

  compareAtLeast('project-chat.sse.eventCount', sseRecords.length, 8);
  compareEquals('project-chat.sse.eventTypes.official', [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals('project-chat.sse.startsWithConversationReady', officialChatStreamConversationReadyEvent, eventTypes[0]);
  compareEquals('project-chat.sse.secondMessageStart', officialChatStreamMessageStartEvent, eventTypes[1]);
  compareEquals('project-chat.sse.endsWithMessageStop', 'message_stop', eventTypes.at(-1));
  compareEquals('project-chat.sse.contentBlockLifecycle', [], lifecycle.errors);
  compareTruthy('project-chat.sse.projectKnowledgeToolUseBeforeResultBeforeText', projectKnowledge.ok);
  compareTruthy(
    'project-chat.sse.inputJsonDelta',
    sseRecords.find((event) => event.type === 'content_block_delta' && event.delta?.type === 'input_json_delta' && typeof event.delta.partial_json === 'string'),
  );
  compareTruthy(
    'project-chat.sse.textDelta',
    sseRecords.find((event) => event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && typeof event.delta.text === 'string'),
  );
  compareTruthy('project-chat.sse.messageLimit', sseRecords.find((event) => event.type === 'message_limit' && event.message_limit?.type));
}

async function checkOfficialLiveChatSidebarEvidence(actionDir) {
  const actionName = 'official-live-chat-sidebar-chrome-2026-06-23';
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const eventTypes = sseRecords.map((event) => event.type);
  const lifecycle = validateChatSseLifecycle(sseRecords);

  compareAtLeast(`${actionName}.sse.eventCount`, sseRecords.length, 8);
  compareEquals(`${actionName}.sse.eventTypes.official`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.sse.startsWithConversationReady`, officialChatStreamConversationReadyEvent, eventTypes[0]);
  compareEquals(`${actionName}.sse.secondMessageStart`, officialChatStreamMessageStartEvent, eventTypes[1]);
  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));
  compareEquals(`${actionName}.sse.contentBlockLifecycle`, [], lifecycle.errors);
  compareEquals(
    `${actionName}.sse.contentBlockEventNumericIndex`,
    true,
    sseRecords.filter((event) => officialChatStreamContentBlockEventTypeSet.has(event.type)).every((event) => Number.isInteger(event.index)),
  );
}

async function checkOfficialLiveChatSimpleEvidence(actionDir, action) {
  const actionName = 'official-live-chat-simple-chrome-2026-06-23';
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout`);
  const completion = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion',
  );
  const title = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/title',
  );
  const details = networkRecords.filter(
    (record) => record?.method === 'GET' && String(record?.path ?? '').startsWith('/api/organizations/:organizationId/chat_conversations/:conversationId?'),
  );
  const artifactVersions = networkRecords.filter(
    (record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/artifacts/:artifactId/versions?source',
  );
  const memoryRefreshes = networkRecords.filter(
    (record) =>
      record?.method === 'GET' &&
      ['/api/organizations/:organizationId', '/api/organizations/:organizationId/memory/settings', '/api/organizations/:organizationId/memory'].includes(
        record?.path,
      ),
  );
  const requestShape = completion?.requestBodyShape ?? {};
  const createShape = requestShape.createConversationParams ?? {};
  const eventTypes = sseRecords.map((event) => event.type);
  const controlTestIds = (dom?.controls ?? []).map((control) => control?.testid).filter(Boolean);

  compareEquals(
    `${actionName}.officialShape.noRawPromptAssistantToolCitationPayloads`,
    [],
    collectOfficialChatRawShapeValues({ networkRecords, sseRecords, dom, layout }),
  );

  compareEquals(`${actionName}.action.source`, 'official-chrome-controlled-shape', action?.source);
  compareEquals(`${actionName}.action.scenario`, 'simple', action?.scenario);
  compareEquals(`${actionName}.action.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${actionName}.action.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${actionName}.action.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${actionName}.action.safety.rawPromptOrResponsePersisted`, false, action?.safety?.rawPromptOrResponsePersisted);
  compareEquals(`${actionName}.action.safety.rawToolInputOrResultPersisted`, false, action?.safety?.rawToolInputOrResultPersisted);
  compareEquals(`${actionName}.action.safety.streamBodyPartial`, true, action?.safety?.streamBodyPartial);

  compareAtLeast(`${actionName}.network.records`, networkRecords.length, 8);
  compareTruthy(`${actionName}.network.completion.present`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, 'text/event-stream', completion?.mimeType);
  compareEquals(`${actionName}.network.completion.requestPersisted`, false, completion?.requestBodyPersisted);
  compareEquals(`${actionName}.network.completion.responsePersisted`, false, completion?.responseBodyPersisted);
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals(`${actionName}.network.completion.platformHeader`, 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.selectedRequestHeaders?.['content-type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, true, sameStringSet(requestShape.topLevelKeys, Array.from(officialChatCompletionKeys)));
  compareEquals(
    `${actionName}.network.completion.createConversationKeys`,
    true,
    sameStringSet(createShape.keys, officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid')),
  );
  compareEquals(`${actionName}.network.completion.model`, 'claude-opus-4-8', requestShape.model);
  compareEquals(`${actionName}.network.completion.effort`, 'max', requestShape.effort);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', requestShape.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', requestShape.rendering_mode);
  compareEquals(`${actionName}.network.completion.promptPersisted`, false, requestShape.promptShape?.persisted);
  compareAtLeast(`${actionName}.network.completion.promptBytesObservedInMemoryOnly`, requestShape.promptShape?.bytes ?? 0, 1);
  compareEquals(`${actionName}.network.completion.toolsLength`, 13, requestShape.toolsLength);
  compareEquals(`${actionName}.network.completion.firstTools`, ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl'], (requestShape.toolNames ?? []).slice(0, 5));
  compareEquals(`${actionName}.network.completion.emptyArrayFields`, ['attachments', 'files', 'sync_sources'], requestShape.emptyArrayFields);
  compareEquals(`${actionName}.network.completion.turnMessageUuidKeys`, ['assistant_message_uuid', 'human_message_uuid'], requestShape.turnMessageUuidKeys);
  compareEquals(`${actionName}.network.completion.toolSearchMode`, 'auto', createShape.tool_search_mode);
  compareEquals(`${actionName}.network.completion.isTemporaryShape`, 'boolean', createShape.is_temporary);
  compareEquals(`${actionName}.network.completion.enabledImagineShape`, 'boolean', createShape.enabled_imagine);
  compareEquals(`${actionName}.network.completion.includePreferencesShape`, 'boolean', createShape.include_conversation_preferences);
  compareEquals(`${actionName}.network.completion.paprikaNull`, null, createShape.paprika_mode);
  compareEquals(`${actionName}.network.completion.compassNull`, null, createShape.compass_mode);
  compareEquals(`${actionName}.network.completion.streamBodyPartialEventTypes`, [officialChatStreamConversationReadyEvent], completion?.sseEventTypes);
  compareEquals(`${actionName}.network.completion.responseShapeEventCount`, sseRecords.length, completion?.responseBodyShape?.eventCount);
  compareAtLeast(`${actionName}.network.completion.responseBodyBytesObservedInMemoryOnly`, completion?.responseBodyShape?.bodyBytesObservedInMemoryOnly ?? 0, 1);
  compareEquals(`${actionName}.network.title.requestKeys`, ['message_content', 'recent_titles'], title?.requestBodyShape?.topLevelKeys);
  compareAtLeast(`${actionName}.network.detail.readbacks`, details.length, 1);
  compareAtLeast(`${actionName}.network.artifactVersion.readbacks`, artifactVersions.length, 1);
  compareAtLeast(`${actionName}.network.memoryRefreshes`, memoryRefreshes.length, 3);

  compareEquals(`${actionName}.sse.partialReadback`, [officialChatStreamConversationReadyEvent], eventTypes);
  compareEquals(`${actionName}.sse.partialShapeOnly`, officialChatStreamConversationReadyEvent, sseRecords[0]?.dataShape?.type);

  compareEquals(`${actionName}.dom.source`, 'official-chrome-controlled-shape', dom?.source);
  compareEquals(`${actionName}.dom.scenario`, 'simple', dom?.scenario);
  compareEquals(`${actionName}.dom.urlAfter`, '/chat/:conversationId', dom?.urlPathAfterChat);
  compareEquals(`${actionName}.dom.rawPromptPersisted`, false, dom?.transcript?.rawPromptPersisted);
  compareEquals(`${actionName}.dom.rawAssistantTextPersisted`, false, dom?.transcript?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.dom.rawToolInputOrResultPersisted`, false, dom?.transcript?.rawToolInputOrResultPersisted);
  compareTruthy(`${actionName}.dom.userMessageVisible`, dom?.transcript?.userMessageVisible);
  compareEquals(
    `${actionName}.dom.actionButtons`,
    ['action-bar-edit', 'action-bar-copy', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry'],
    dom?.transcript?.actionButtons,
  );
  for (const requiredTestId of ['chat-input', 'model-selector-dropdown', 'user-message', 'action-bar-edit', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry']) {
    compareTruthy(`${actionName}.dom.control.${requiredTestId}`, controlTestIds.includes(requiredTestId));
  }

  compareEquals(`${actionName}.layout.source`, 'official-chrome-controlled-shape', layout?.source);
  compareEquals(`${actionName}.layout.scenario`, 'simple', layout?.scenario);
  compareEquals(`${actionName}.layout.viewportWidth`, 1707, Number(layout?.viewport?.width));
  compareEquals(`${actionName}.layout.viewportHeight`, 876, Number(layout?.viewport?.height));
  compareEquals(`${actionName}.layout.devicePixelRatio`, 1.5, Number(layout?.viewport?.devicePixelRatio));
  compareTruthy(`${actionName}.layout.composerInput`, layout?.composer?.input?.rect?.width > 0);
  compareTruthy(`${actionName}.layout.modelSelector`, layout?.composer?.model?.rect?.width > 0);
  compareAtLeast(`${actionName}.layout.messageNodeCount`, layout?.messageNodeCount ?? 0, 1);
  compareEquals(`${actionName}.layout.noToolCardExpected`, false, layout?.expectedCards?.tool);
  compareEquals(`${actionName}.layout.partialStreamReadback`, true, layout?.sseBodyReadback?.partial);
  compareEquals(`${actionName}.layout.fullLifecycleEvidence`, 'official-live-chat-sidebar-chrome-2026-06-23', layout?.sseBodyReadback?.fullLifecycleEvidence);
}

async function checkOfficialLiveChatMermaidCodeTableEvidence(actionDir, action) {
  const actionName = 'official-live-chat-mermaid-code-table-chrome-2026-06-23';
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout`);
  const completion = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion',
  );
  const details = networkRecords.filter(
    (record) => record?.method === 'GET' && String(record?.path ?? '').startsWith('/api/organizations/:organizationId/chat_conversations/:conversationId?'),
  );
  const ordinaryLists = networkRecords.filter(
    (record) =>
      record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/chat_conversations_v2?consistency&limit&starred',
  );
  const settingsRefresh = networkRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/sync/settings');
  const coworkRefresh = networkRecords.find((record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/cowork_settings');
  const requestShape = completion?.requestBodyShape ?? {};
  const eventTypes = sseRecords.map((event) => event.type);
  const expectedEventTypes = [
    'message_start',
    'content_block_start',
    'content_block_delta',
    'content_block_delta',
    'content_block_delta',
    'content_block_delta',
    'content_block_stop',
    'message_delta',
    'message_limit',
    'message_stop',
  ];
  const textDeltas = sseRecords.filter((event) => event.type === 'content_block_delta' && event.delta?.type === 'text_delta');
  const controlTestIds = (dom?.controls ?? []).map((control) => control?.testid).filter(Boolean);
  const controlAriaShapes = (dom?.controls ?? []).map((control) => control?.ariaShape).filter(Boolean);

  compareEquals(
    `${actionName}.officialShape.noRawPromptAssistantToolCitationPayloads`,
    [],
    collectOfficialChatRawShapeValues({ networkRecords, sseRecords, dom, layout }),
  );

  compareEquals(`${actionName}.action.source`, 'official-chrome-controlled-shape', action?.source);
  compareEquals(`${actionName}.action.scenario`, 'mermaid_code_table_followup', action?.scenario);
  compareEquals(`${actionName}.action.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${actionName}.action.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${actionName}.action.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${actionName}.action.safety.rawPromptOrResponsePersisted`, false, action?.safety?.rawPromptOrResponsePersisted);
  compareEquals(`${actionName}.action.safety.rawToolInputOrResultPersisted`, false, action?.safety?.rawToolInputOrResultPersisted);
  compareEquals(`${actionName}.action.safety.pathIdentifiersGeneralized`, true, action?.safety?.pathIdentifiersGeneralized);
  compareEquals(`${actionName}.action.safety.streamBodyPartial`, false, action?.safety?.streamBodyPartial);
  compareEquals(`${actionName}.action.requestBodyFamily`, 'followup_parent_message_uuid', action?.observedBoundaries?.requestBodyFamily);

  compareAtLeast(`${actionName}.network.records`, networkRecords.length, 7);
  compareTruthy(`${actionName}.network.completion.present`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, 'text/event-stream', completion?.mimeType);
  compareEquals(`${actionName}.network.completion.requestPersisted`, false, completion?.requestBodyPersisted);
  compareEquals(`${actionName}.network.completion.responsePersisted`, false, completion?.responseBodyPersisted);
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals(`${actionName}.network.completion.platformHeader`, 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.selectedRequestHeaders?.['content-type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, true, sameStringSet(requestShape.topLevelKeys, Array.from(officialChatCompletionFollowupKeys)));
  compareEquals(`${actionName}.network.completion.createConversationParamsAbsent`, false, requestShape.createConversationParamsPresent);
  compareEquals(`${actionName}.network.completion.parentMessageUuidShape`, 'string', requestShape.parentMessageUuidShape);
  compareEquals(`${actionName}.network.completion.model`, 'claude-opus-4-8', requestShape.model);
  compareEquals(`${actionName}.network.completion.effort`, 'max', requestShape.effort);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', requestShape.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', requestShape.rendering_mode);
  compareEquals(`${actionName}.network.completion.promptPersisted`, false, requestShape.promptShape?.persisted);
  compareAtLeast(`${actionName}.network.completion.promptBytesObservedInMemoryOnly`, requestShape.promptShape?.bytes ?? 0, 1);
  compareEquals(`${actionName}.network.completion.toolsLength`, 13, requestShape.toolsLength);
  compareEquals(`${actionName}.network.completion.firstTools`, ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl'], (requestShape.toolNames ?? []).slice(0, 5));
  compareEquals(`${actionName}.network.completion.emptyArrayFields`, ['attachments', 'files', 'sync_sources'], requestShape.emptyArrayFields);
  compareEquals(`${actionName}.network.completion.turnMessageUuidKeys`, ['assistant_message_uuid', 'human_message_uuid'], requestShape.turnMessageUuidKeys);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, eventTypes, completion?.sseEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesOfficial`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.network.completion.responseShapeEventCount`, sseRecords.length, completion?.responseBodyShape?.eventCount);
  compareEquals(`${actionName}.network.completion.textDeltaCount`, textDeltas.length, completion?.responseBodyShape?.textDeltaCount);
  compareAtLeast(`${actionName}.network.completion.responseBodyBytesObservedInMemoryOnly`, completion?.responseBodyShape?.bodyBytesObservedInMemoryOnly ?? 0, 1);
  compareAtLeast(`${actionName}.network.detail.readbacks`, details.length, 2);
  compareAtLeast(`${actionName}.network.ordinaryLists`, ordinaryLists.length, 2);
  compareTruthy(`${actionName}.network.settingsRefresh`, settingsRefresh);
  compareTruthy(`${actionName}.network.coworkRefresh`, coworkRefresh);
  compareEquals(
    `${actionName}.network.ordinaryListStarredModes`,
    ['false', 'true'],
    ordinaryLists.map((record) => record?.searchShape?.starred).sort(),
  );

  compareEquals(`${actionName}.sse.followupSequence`, expectedEventTypes, eventTypes);
  compareEquals(`${actionName}.sse.eventTypes.official`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.sse.startsWithMessageStart`, 'message_start', eventTypes[0]);
  compareEquals(`${actionName}.sse.contentBlockStart`, 'content_block_start', eventTypes[1]);
  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));
  compareEquals(`${actionName}.sse.textDeltaCount`, 4, textDeltas.length);
  compareEquals(`${actionName}.sse.textOmitted`, true, textDeltas.every((event) => event.delta?.text === 'OMITTED_OFFICIAL_CONTENT' && event.delta?.textPersisted === false));
  compareTruthy(`${actionName}.sse.mermaidFenceObserved`, textDeltas.find((event) => event.delta?.hasMermaidFence));
  compareTruthy(`${actionName}.sse.typeScriptFenceObserved`, textDeltas.find((event) => event.delta?.hasTypeScriptFence));
  compareAtLeast(`${actionName}.sse.markdownTableDeltaCount`, textDeltas.filter((event) => event.delta?.hasMarkdownTable).length, 2);
  compareEquals(`${actionName}.sse.contentBlockIndex`, true, sseRecords.filter((event) => officialChatStreamContentBlockEventTypeSet.has(event.type)).every((event) => Number.isInteger(event.index)));
  compareEquals(`${actionName}.sse.messageDeltaStopReason`, 'end_turn', sseRecords.find((event) => event.type === 'message_delta')?.delta?.stop_reason);
  compareEquals(`${actionName}.sse.messageLimitType`, 'within_limit', sseRecords.find((event) => event.type === 'message_limit')?.message_limit?.type);

  compareEquals(`${actionName}.dom.source`, 'official-chrome-controlled-shape', dom?.source);
  compareEquals(`${actionName}.dom.scenario`, 'mermaid_code_table_followup', dom?.scenario);
  compareEquals(`${actionName}.dom.urlAfter`, '/new', dom?.urlPathAfterChat);
  compareEquals(`${actionName}.dom.rawPromptPersisted`, false, dom?.transcript?.rawPromptPersisted);
  compareEquals(`${actionName}.dom.rawAssistantTextPersisted`, false, dom?.transcript?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.dom.rawToolInputOrResultPersisted`, false, dom?.transcript?.rawToolInputOrResultPersisted);
  compareTruthy(`${actionName}.dom.userMessageVisible`, dom?.transcript?.userMessageVisible);
  compareEquals(`${actionName}.dom.markdown.mermaidSvg`, true, dom?.transcript?.markdownBlocks?.mermaidSvg);
  compareEquals(`${actionName}.dom.markdown.codeBlock`, true, dom?.transcript?.markdownBlocks?.codeBlock);
  compareEquals(`${actionName}.dom.markdown.table`, true, dom?.transcript?.markdownBlocks?.table);
  compareAtLeast(`${actionName}.dom.counts.mermaidCandidates`, dom?.counts?.mermaidCandidates ?? 0, 1);
  compareAtLeast(`${actionName}.dom.counts.pre`, dom?.counts?.pre ?? 0, 1);
  compareAtLeast(`${actionName}.dom.counts.code`, dom?.counts?.code ?? 0, 1);
  compareAtLeast(`${actionName}.dom.counts.table`, dom?.counts?.table ?? 0, 1);
  compareEquals(`${actionName}.dom.counts.tableRows`, 3, dom?.counts?.tableRows);
  compareEquals(`${actionName}.dom.counts.tableCells`, 6, dom?.counts?.tableCells);
  compareEquals(`${actionName}.dom.counts.languageTsBlocks`, 1, dom?.counts?.languageTsBlocks);
  compareAtLeast(`${actionName}.dom.counts.actionBarCopyButtons`, dom?.counts?.actionBarCopyButtons ?? 0, 3);
  compareTruthy(`${actionName}.dom.control.codeCopy`, controlAriaShapes.includes('Copy to clipboard'));
  for (const requiredTestId of ['chat-input', 'model-selector-dropdown', 'user-message', 'action-bar-edit', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry']) {
    compareTruthy(`${actionName}.dom.control.${requiredTestId}`, controlTestIds.includes(requiredTestId));
  }

  compareEquals(`${actionName}.layout.source`, 'official-chrome-controlled-shape', layout?.source);
  compareEquals(`${actionName}.layout.scenario`, 'mermaid_code_table_followup', layout?.scenario);
  compareEquals(`${actionName}.layout.viewportWidth`, 1707, Number(layout?.viewport?.width));
  compareEquals(`${actionName}.layout.viewportHeight`, 932, Number(layout?.viewport?.height));
  compareEquals(`${actionName}.layout.devicePixelRatio`, 1.5, Number(layout?.viewport?.devicePixelRatio));
  compareEquals(`${actionName}.layout.requestBodyFamily`, 'followup_parent_message_uuid', layout?.requestBodyFamily);
  compareTruthy(`${actionName}.layout.composerInput`, layout?.composer?.input?.rect?.width > 0);
  compareTruthy(`${actionName}.layout.modelSelector`, layout?.composer?.model?.rect?.width > 0);
  compareAtLeast(`${actionName}.layout.messageNodeCount`, layout?.messageNodeCount ?? 0, 1);
  compareEquals(`${actionName}.layout.expectedMermaidSvg`, true, layout?.expectedCards?.mermaidSvg);
  compareEquals(`${actionName}.layout.expectedCodeBlock`, true, layout?.expectedCards?.codeBlock);
  compareEquals(`${actionName}.layout.expectedCodeCopy`, true, layout?.expectedCards?.codeCopyButton);
  compareEquals(`${actionName}.layout.expectedTable`, true, layout?.expectedCards?.table);
  compareEquals(`${actionName}.layout.expectedLimit`, true, layout?.expectedCards?.limit);
  compareEquals(`${actionName}.layout.sseFullReadback`, false, layout?.sseBodyReadback?.partial);
  compareEquals(`${actionName}.layout.deltaTextPersisted`, false, layout?.sseBodyReadback?.deltaTextPersisted);
  compareTruthy(`${actionName}.layout.mermaidRect`, layout?.blocks?.mermaidSvg?.rect?.width > 0);
  compareTruthy(`${actionName}.layout.codeRect`, layout?.blocks?.codeBlock?.rect?.width > 0);
  compareTruthy(`${actionName}.layout.tableRect`, layout?.blocks?.table?.rect?.width > 0);
  compareEquals(
    `${actionName}.layout.sseBlockSequence`,
    expectedEventTypes,
    (layout?.sseBlockSequence ?? []).map((entry) => entry?.event),
  );
  compareEquals(
    `${actionName}.layout.sseBlockSequenceFlags`,
    true,
    (layout?.sseBlockSequence ?? []).some((entry) => entry?.hasMermaidFence) &&
      (layout?.sseBlockSequence ?? []).some((entry) => entry?.hasTypeScriptFence) &&
      (layout?.sseBlockSequence ?? []).some((entry) => entry?.hasMarkdownTable),
  );
}

async function checkOfficialLiveChatWebSearchEvidence(actionDir, action) {
  const actionName = 'official-live-chat-web-search-chrome-2026-06-23';
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout`);
  const completion = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/completion',
  );
  const title = networkRecords.find(
    (record) => record?.method === 'POST' && record?.path === '/api/organizations/:organizationId/chat_conversations/:conversationId/title',
  );
  const details = networkRecords.filter(
    (record) => record?.method === 'GET' && String(record?.path ?? '').startsWith('/api/organizations/:organizationId/chat_conversations/:conversationId?'),
  );
  const artifactVersions = networkRecords.filter(
    (record) => record?.method === 'GET' && record?.path === '/api/organizations/:organizationId/artifacts/:artifactId/versions?source',
  );
  const memoryRefreshes = networkRecords.filter(
    (record) => record?.method === 'GET' && ['/api/organizations/:organizationId', '/api/organizations/:organizationId/memory/settings', '/api/organizations/:organizationId/memory'].includes(record?.path),
  );
  const requestShape = completion?.requestBodyShape ?? {};
  const createShape = requestShape.createConversationParams ?? {};
  const eventTypes = sseRecords.map((event) => event.type);
  const lifecycle = validateChatSseLifecycle(sseRecords);
  const toolUseIndex = sseRecords.findIndex(
    (event) => event.content_block?.type === 'tool_use' && event.content_block?.name === 'web_search',
  );
  const inputJsonIndex = sseRecords.findIndex((event, index) => index > toolUseIndex && event.delta?.type === 'input_json_delta');
  const toolResultIndex = sseRecords.findIndex(
    (event) => event.content_block?.type === 'tool_result' && event.content_block?.name === 'web_search',
  );
  const textIndex = sseRecords.findIndex((event) => event.content_block?.type === 'text');
  const citationStartIndex = sseRecords.findIndex((event) => event.delta?.type === 'citation_start_delta');
  const citationEndIndex = sseRecords.findIndex((event) => event.delta?.type === 'citation_end_delta');
  const messageDeltaIndex = sseRecords.findIndex((event) => event.type === 'message_delta');
  const messageLimitIndex = sseRecords.findIndex((event) => event.type === 'message_limit');
  const messageStopIndex = sseRecords.findIndex((event) => event.type === 'message_stop');
  const controlTestIds = (dom?.controls ?? []).map((control) => control?.testid).filter(Boolean);

  compareEquals(
    `${actionName}.officialShape.noRawPromptAssistantToolCitationPayloads`,
    [],
    collectOfficialChatRawShapeValues({ networkRecords, sseRecords, dom, layout }),
  );

  compareEquals(`${actionName}.action.source`, 'official-chrome-controlled-shape', action?.source);
  compareEquals(`${actionName}.action.scenario`, 'web_search_tool', action?.scenario);
  compareEquals(`${actionName}.action.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${actionName}.action.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${actionName}.action.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${actionName}.action.safety.rawPromptOrResponsePersisted`, false, action?.safety?.rawPromptOrResponsePersisted);
  compareEquals(`${actionName}.action.safety.rawToolInputOrResultPersisted`, false, action?.safety?.rawToolInputOrResultPersisted);
  compareEquals(`${actionName}.action.safety.rawCitationPayloadPersisted`, false, action?.safety?.rawCitationPayloadPersisted);

  compareAtLeast(`${actionName}.network.records`, networkRecords.length, 8);
  compareTruthy(`${actionName}.network.completion.present`, completion);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, 'text/event-stream', completion?.mimeType);
  compareEquals(`${actionName}.network.completion.requestPersisted`, false, completion?.requestBodyPersisted);
  compareEquals(`${actionName}.network.completion.responsePersisted`, false, completion?.responseBodyPersisted);
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.selectedRequestHeaders?.accept);
  compareEquals(`${actionName}.network.completion.platformHeader`, 'web_claude_ai', completion?.selectedRequestHeaders?.['anthropic-client-platform']);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.selectedRequestHeaders?.['content-type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, true, sameStringSet(requestShape.topLevelKeys, Array.from(officialChatCompletionKeys)));
  compareEquals(
    `${actionName}.network.completion.createConversationKeys`,
    true,
    sameStringSet(createShape.keys, officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid')),
  );
  compareEquals(`${actionName}.network.completion.model`, 'claude-opus-4-8', requestShape.model);
  compareEquals(`${actionName}.network.completion.effort`, 'max', requestShape.effort);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', requestShape.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', requestShape.rendering_mode);
  compareEquals(`${actionName}.network.completion.promptPersisted`, false, requestShape.promptShape?.persisted);
  compareEquals(`${actionName}.network.completion.toolsLength`, 13, requestShape.toolsLength);
  compareEquals(`${actionName}.network.completion.firstTools`, ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl'], (requestShape.toolNames ?? []).slice(0, 5));
  for (const requiredToolName of ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl']) {
    compareTruthy(`${actionName}.network.completion.tool.${requiredToolName}`, (requestShape.toolNames ?? []).includes(requiredToolName));
  }
  for (const requiredToolType of ['web_search_v0', 'artifacts_v0', 'repl_v0', 'widget']) {
    compareTruthy(`${actionName}.network.completion.toolType.${requiredToolType}`, (requestShape.toolTypes ?? []).includes(requiredToolType));
  }
  compareEquals(`${actionName}.network.completion.emptyArrayFields`, ['attachments', 'files', 'sync_sources'], requestShape.emptyArrayFields);
  compareEquals(`${actionName}.network.completion.turnMessageUuidKeys`, ['assistant_message_uuid', 'human_message_uuid'], requestShape.turnMessageUuidKeys);
  compareEquals(`${actionName}.network.completion.toolSearchMode`, 'auto', createShape.tool_search_mode);
  compareEquals(`${actionName}.network.completion.isTemporaryShape`, 'boolean', createShape.is_temporary);
  compareEquals(`${actionName}.network.completion.enabledImagineShape`, 'boolean', createShape.enabled_imagine);
  compareEquals(`${actionName}.network.completion.includePreferencesShape`, 'boolean', createShape.include_conversation_preferences);
  compareEquals(`${actionName}.network.completion.paprikaNull`, null, createShape.paprika_mode);
  compareEquals(`${actionName}.network.completion.compassNull`, null, createShape.compass_mode);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, eventTypes, completion?.sseEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesOfficial`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.network.completion.responseShapeEventCount`, sseRecords.length, completion?.responseBodyShape?.eventCount);
  compareAtLeast(`${actionName}.network.completion.responseBodyBytesObservedInMemoryOnly`, completion?.responseBodyShape?.bodyBytesObservedInMemoryOnly ?? 0, 1);
  compareEquals(`${actionName}.network.title.requestKeys`, ['message_content', 'recent_titles'], title?.requestBodyShape?.topLevelKeys);
  compareAtLeast(`${actionName}.network.detail.readbacks`, details.length, 1);
  compareAtLeast(`${actionName}.network.artifactVersion.readbacks`, artifactVersions.length, 1);
  compareAtLeast(`${actionName}.network.memoryRefreshes`, memoryRefreshes.length, 3);

  compareAtLeast(`${actionName}.sse.eventCount`, sseRecords.length, 21);
  compareEquals(`${actionName}.sse.startsWithConversationReady`, officialChatStreamConversationReadyEvent, eventTypes[0]);
  compareEquals(`${actionName}.sse.secondMessageStart`, officialChatStreamMessageStartEvent, eventTypes[1]);
  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));
  compareEquals(`${actionName}.sse.lifecycle`, [], lifecycle.errors);
  compareEquals(
    `${actionName}.sse.webSearchToolUseResultTextOrder`,
    true,
    toolUseIndex !== -1 &&
      inputJsonIndex > toolUseIndex &&
      toolResultIndex > inputJsonIndex &&
      textIndex > toolResultIndex &&
      citationStartIndex > textIndex &&
      citationEndIndex > citationStartIndex &&
      messageDeltaIndex > citationEndIndex &&
      messageLimitIndex > messageDeltaIndex &&
      messageStopIndex > messageLimitIndex,
  );
  compareTruthy(
    `${actionName}.sse.webSearchToolUse`,
    sseRecords.find((event) => event.content_block?.type === 'tool_use' && event.content_block?.name === 'web_search'),
  );
  compareTruthy(
    `${actionName}.sse.webSearchToolResult`,
    sseRecords.find((event) => event.content_block?.type === 'tool_result' && event.content_block?.name === 'web_search'),
  );
  compareAtLeast(`${actionName}.sse.inputJsonDeltaCount`, sseRecords.filter((event) => event.delta?.type === 'input_json_delta').length, 4);
  compareAtLeast(`${actionName}.sse.textDeltaCount`, sseRecords.filter((event) => event.delta?.type === 'text_delta').length, 1);
  compareTruthy(`${actionName}.sse.citationStart`, sseRecords.find((event) => event.delta?.type === 'citation_start_delta'));
  compareTruthy(`${actionName}.sse.citationEnd`, sseRecords.find((event) => event.delta?.type === 'citation_end_delta'));
  compareEquals(
    `${actionName}.sse.inputJsonOmitted`,
    true,
    sseRecords.filter((event) => event.delta?.type === 'input_json_delta').every((event) => event.delta?.partialJsonPersisted === false),
  );
  compareEquals(`${actionName}.sse.textOmitted`, true, sseRecords.filter((event) => event.delta?.type === 'text_delta').every((event) => event.delta?.text === 'OMITTED_OFFICIAL_CONTENT'));
  compareEquals(`${actionName}.sse.messageDeltaStopReason`, 'end_turn', sseRecords.find((event) => event.type === 'message_delta')?.delta?.stop_reason);
  compareEquals(`${actionName}.sse.messageLimitType`, 'within_limit', sseRecords.find((event) => event.type === 'message_limit')?.message_limit?.type);

  compareEquals(`${actionName}.dom.source`, 'official-chrome-controlled-shape', dom?.source);
  compareEquals(`${actionName}.dom.scenario`, 'web_search_tool', dom?.scenario);
  compareEquals(`${actionName}.dom.urlAfter`, '/chat/:conversationId', dom?.urlPathAfterChat);
  compareEquals(`${actionName}.dom.rawPromptPersisted`, false, dom?.transcript?.rawPromptPersisted);
  compareEquals(`${actionName}.dom.rawAssistantTextPersisted`, false, dom?.transcript?.rawAssistantTextPersisted);
  compareEquals(`${actionName}.dom.rawToolInputOrResultPersisted`, false, dom?.transcript?.rawToolInputOrResultPersisted);
  compareTruthy(`${actionName}.dom.userMessageVisible`, dom?.transcript?.userMessageVisible);
  compareEquals(`${actionName}.dom.toolBlocksObserved`, [{ type: 'tool_use', name: 'web_search' }, { type: 'tool_result', name: 'web_search' }], dom?.transcript?.toolBlocksObservedFromSse);
  compareEquals(`${actionName}.dom.citationDeltaTypes`, ['citation_start_delta', 'citation_end_delta'], dom?.transcript?.citationDeltaTypesObservedFromSse);
  for (const requiredTestId of ['chat-input', 'model-selector-dropdown', 'user-message', 'action-bar-edit', 'action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry']) {
    compareTruthy(`${actionName}.dom.control.${requiredTestId}`, controlTestIds.includes(requiredTestId));
  }

  compareEquals(`${actionName}.layout.source`, 'official-chrome-controlled-shape', layout?.source);
  compareEquals(`${actionName}.layout.scenario`, 'web_search_tool', layout?.scenario);
  compareEquals(`${actionName}.layout.viewportWidth`, 1707, Number(layout?.viewport?.width));
  compareEquals(`${actionName}.layout.viewportHeight`, 876, Number(layout?.viewport?.height));
  compareEquals(`${actionName}.layout.devicePixelRatio`, 1.5, Number(layout?.viewport?.devicePixelRatio));
  compareTruthy(`${actionName}.layout.composerInput`, layout?.composer?.input?.rect?.width > 0);
  compareTruthy(`${actionName}.layout.modelSelector`, layout?.composer?.model?.rect?.width > 0);
  compareAtLeast(`${actionName}.layout.messageNodeCount`, layout?.messageNodeCount ?? 0, 1);
  compareEquals(`${actionName}.layout.expectedToolCard`, true, layout?.expectedCards?.tool);
  compareEquals(`${actionName}.layout.expectedWebSearchToolUse`, true, layout?.expectedCards?.webSearchToolUse);
  compareEquals(`${actionName}.layout.expectedWebSearchToolResult`, true, layout?.expectedCards?.webSearchToolResult);
  compareEquals(`${actionName}.layout.expectedCitations`, true, layout?.expectedCards?.citations);
  compareEquals(`${actionName}.layout.expectedLimit`, true, layout?.expectedCards?.limit);
  compareEquals(
    `${actionName}.layout.sseBlockSequenceIncludesCitation`,
    true,
    (layout?.sseBlockSequence ?? []).some((entry) => entry?.deltaType === 'citation_start_delta') &&
      (layout?.sseBlockSequence ?? []).some((entry) => entry?.deltaType === 'citation_end_delta'),
  );
}

async function checkChatSseEvidence(actionDir, actionName, expectation) {
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.records`);
  const eventTypes = sseRecords.map((event) => event.type);
  const lifecycle = validateChatSseLifecycle(sseRecords);
  const textFromDelta = sseRecords.map((event) => event.delta?.text ?? '').join('');

  compareAtLeast(`${actionName}.sse.eventCount`, sseRecords.length, expectation.rateLimitError ? 3 : 8);
  compareEquals(`${actionName}.sse.eventTypes.official`, [], eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));
  compareEquals(`${actionName}.sse.startsWithConversationReady`, officialChatStreamConversationReadyEvent, eventTypes[0]);
  compareEquals(`${actionName}.sse.secondMessageStart`, officialChatStreamMessageStartEvent, eventTypes[1]);
  compareEquals(`${actionName}.sse.lifecycle`, [], lifecycle.errors);
  compareTruthy(
    `${actionName}.sse.messageStartPayload`,
    sseRecords.find((event) => event.type === 'message_start' && event.message?.type === 'message' && event.message?.role === 'assistant' && event.message?.uuid && event.message?.model),
  );

  if (expectation.rateLimitError) {
    const errorEvent = sseRecords.find((event) => event.type === 'error' && event.code === 'rate_limited' && event.message_limit?.type);
    compareEquals(`${actionName}.sse.endsWithError`, 'error', eventTypes.at(-1));
    compareTruthy(`${actionName}.sse.rateLimitError`, errorEvent);
    compareEquals(`${actionName}.sse.rateLimit.retryAfterMs`, expectation.retryAfterMs, errorEvent?.retryAfterMs);
    compareEquals(`${actionName}.sse.rateLimit.recoverable`, true, errorEvent?.recoverable);
    await checkRateLimitNetworkEvidence(actionDir, actionName, expectation, eventTypes);
    return;
  }

  compareEquals(`${actionName}.sse.endsWithMessageStop`, 'message_stop', eventTypes.at(-1));
  compareTruthy(`${actionName}.sse.textDelta`, sseRecords.find((event) => event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && typeof event.delta.text === 'string'));
  compareTruthy(`${actionName}.sse.messageLimit`, sseRecords.find((event) => event.type === 'message_limit' && event.message_limit?.type));
  compareTruthy(`${actionName}.sse.messageStop`, sseRecords.find((event) => event.type === 'message_stop'));

  if (expectation.toolName) {
    compareTruthy(
      `${actionName}.sse.toolUse.${expectation.toolName}`,
      sseRecords.find((event) => event.content_block?.type === 'tool_use' && event.content_block?.name === expectation.toolName),
    );
  }
  if (expectation.mermaidCodeTable) {
    compareTruthy(`${actionName}.sse.mermaidFence`, textFromDelta.includes('```mermaid'));
    compareTruthy(`${actionName}.sse.codeFence`, textFromDelta.includes('```ts'));
    compareTruthy(`${actionName}.sse.markdownTable`, textFromDelta.includes('| Surface | Evidence |'));
  }
  if (expectation.stopReason) {
    compareTruthy(
      `${actionName}.sse.stopReason.${expectation.stopReason}`,
      sseRecords.find((event) => event.delta?.stop_reason === expectation.stopReason),
    );
  }
  if (expectation.retry) {
    compareTruthy(`${actionName}.sse.retryMessageStart`, sseRecords.find((event) => event.type === 'message_start' && event.message?.uuid));
  }
}

async function checkRateLimitNetworkEvidence(actionDir, actionName, expectation, eventTypes) {
  const records = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.rateLimit.networkRecords`);
  const completionRecord = records.find((record) => record?.method === 'POST' && String(record?.path ?? '').endsWith('/completion'));
  const detailRecord = records.find((record) => record?.method === 'GET' && String(record?.path ?? '').includes('/chat_conversations/'));
  const assistantMessage = detailRecord?.responseBody?.chat_messages?.find((message) => message?.sender === 'assistant');
  const retryAfterSeconds = String(Math.ceil(expectation.retryAfterMs / 1000));

  compareTruthy(`${actionName}.network.rateLimit.completion`, completionRecord);
  compareEquals(`${actionName}.network.rateLimit.completion.status`, 200, completionRecord?.status);
  compareTruthy(`${actionName}.network.rateLimit.completion.eventStream`, String(completionRecord?.mimeType ?? '').includes('text/event-stream'));
  compareEquals(`${actionName}.network.rateLimit.completion.retryAfter`, retryAfterSeconds, headerValue(completionRecord?.responseHeaders, 'Retry-After'));
  compareEquals(`${actionName}.network.rateLimit.completion.eventTypes`, eventTypes, completionRecord?.responseBody?.eventTypes);
  compareEquals(`${actionName}.network.rateLimit.detail.status`, 200, detailRecord?.status);
  compareEquals(`${actionName}.network.rateLimit.detail.assistantStatus`, 'error', assistantMessage?.status);
  compareEquals(`${actionName}.network.rateLimit.detail.errorCode`, 'rate_limited', assistantMessage?.error_code);
  compareEquals(`${actionName}.network.rateLimit.detail.retryAfterMs`, expectation.retryAfterMs, assistantMessage?.retry_after_ms);
  compareEquals(`${actionName}.network.rateLimit.detail.recoverable`, true, assistantMessage?.recoverable);
  compareEquals(`${actionName}.network.rateLimit.detail.messageLimitResolvedStatus`, 'limited', assistantMessage?.message_limit?.resolved?.status);
}

async function checkChatTranscriptSurfaceEvidence(actionDir, actionName, expectation) {
  const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${actionName}.dom.chatTranscriptSurface`);
  const layout = await readJsonFile(path.join(actionDir, 'layout.json'), `${actionName}.layout.chatTranscriptSurface`);
  const requiresTranscriptSurface = expectation.requiresTranscriptSurface === true;
  const hasExpectedTranscript = Boolean(dom?.expectedTranscript);
  const hasExpectedCards = Boolean(layout?.expectedCards);

  compareEquals(`${actionName}.dom.expectedTranscript.present`, requiresTranscriptSurface, hasExpectedTranscript);
  compareEquals(`${actionName}.layout.expectedCards.present`, requiresTranscriptSurface, hasExpectedCards);

  if (!requiresTranscriptSurface || !hasExpectedTranscript || !hasExpectedCards) {
    return;
  }
  const transcript = dom?.expectedTranscript ?? {};
  const markdownBlocks = transcript.markdownBlocks ?? {};
  const expectedCards = layout?.expectedCards ?? {};

  compareEquals(`${actionName}.dom.transcript.scenario`, expectation.scenario, transcript.scenario);
  compareEquals(`${actionName}.dom.transcript.status`, expectation.rateLimitError ? 'error' : 'complete', transcript.messageStatus);
  compareTruthy(`${actionName}.dom.transcript.contentText`, typeof transcript.contentText === 'string' && transcript.contentText.length > 0);
  compareEquals(`${actionName}.dom.transcript.messageLimit`, true, transcript.messageLimit);
  compareEquals(`${actionName}.dom.transcript.toolCards`, expectation.toolName ? 1 : 0, transcript.toolCards);
  compareEquals(`${actionName}.dom.transcript.artifactCards`, expectation.artifact ? 1 : 0, transcript.artifactCards);
  compareEquals(`${actionName}.dom.transcript.choiceCard`, Boolean(expectation.interaction), transcript.choiceCard);
  compareEquals(`${actionName}.dom.transcript.markdownMermaid`, Boolean(expectation.mermaidCodeTable), markdownBlocks.mermaidFence);
  compareEquals(`${actionName}.dom.transcript.markdownCode`, Boolean(expectation.mermaidCodeTable), markdownBlocks.codeFence);
  compareEquals(`${actionName}.dom.transcript.markdownTable`, Boolean(expectation.mermaidCodeTable), markdownBlocks.table);
  compareEquals(`${actionName}.dom.transcript.stopReason`, expectation.stopReason ?? (expectation.rateLimitError ? null : 'end_turn'), transcript.stopReason);

  compareEquals(`${actionName}.layout.viewportMatrix`, officialResponsiveViewportMatrix.map((viewport) => `${viewport.width}x${viewport.height}`), (layout?.viewportMatrix ?? []).map((viewport) => `${viewport.width}x${viewport.height}`));
  for (const viewport of layout?.viewportMatrix ?? []) {
    const viewportName = `${viewport.width}x${viewport.height}`;
    const expectedTranscriptWidth = viewport.width <= 390 ? 342 : viewport.width <= 900 ? 740 : 820;
    const expectedMessageWidth = viewport.width <= 390 ? 342 : 720;
    compareEquals(`${actionName}.layout.${viewportName}.transcriptMaxWidth`, expectedTranscriptWidth, viewport.transcriptMaxWidth);
    compareEquals(`${actionName}.layout.${viewportName}.messageMaxWidth`, expectedMessageWidth, viewport.messageMaxWidth);
  }

  compareEquals(`${actionName}.layout.cards.tool`, Boolean(expectation.toolName), expectedCards.tool);
  compareEquals(`${actionName}.layout.cards.artifact`, Boolean(expectation.artifact), expectedCards.artifact);
  compareEquals(`${actionName}.layout.cards.choice`, Boolean(expectation.interaction), expectedCards.choice);
  compareEquals(`${actionName}.layout.cards.mermaid`, Boolean(expectation.mermaidCodeTable), expectedCards.mermaid);
  compareEquals(`${actionName}.layout.cards.code`, Boolean(expectation.mermaidCodeTable), expectedCards.code);
  compareEquals(`${actionName}.layout.cards.table`, Boolean(expectation.mermaidCodeTable), expectedCards.table);
  compareEquals(`${actionName}.layout.cards.limit`, true, expectedCards.limit);
  compareEquals(`${actionName}.layout.cards.stop`, Boolean(expectation.stopReason), expectedCards.stop);
  compareEquals(`${actionName}.layout.cards.error`, Boolean(expectation.rateLimitError), expectedCards.error);
}

async function checkChatCompletionNetworkEvidence(actionDir, actionName, expectation) {
  const networkRecords = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${actionName}.network.records`);
  const sseRecords = await readNdjsonRecords(path.join(actionDir, 'sse.ndjson'), `${actionName}.sse.recordsForNetwork`);
  const completionRecords = networkRecords.filter((record) => /\/chat_conversations\/[^/?]+\/completion$/.test(record?.path ?? ''));
  const completion = completionRecords.find((record) => record?.method === 'POST' && record?.status === 200);
  const body = completion?.requestBody;
  const createParams = body?.create_conversation_params;
  const completionConversationId = String(completion?.path ?? '').match(/\/chat_conversations\/([^/?]+)\/completion$/)?.[1];
  const detailRecord = networkRecords.find(
    (record) =>
      record?.method === 'GET' &&
      record?.status === 200 &&
      completionConversationId &&
      String(record?.path ?? '').includes(`/chat_conversations/${completionConversationId}`),
  );
  const humanMessage = detailRecord?.responseBody?.chat_messages?.find((message) => message?.sender === 'human');
  const assistantMessage = detailRecord?.responseBody?.chat_messages?.find((message) => message?.sender === 'assistant');
  const humanPrivacy = humanMessage?.privacy;
  const headerKeys = Object.keys(completion?.requestHeaders ?? {});
  const requestKeys = Object.keys(body ?? {});
  const createKeys = Object.keys(createParams ?? {});
  const expectedCreateKeys = expectation.projectChat
    ? Array.from(officialChatCompletionCreateConversationKeys)
    : officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid');
  const expectedEventTypes = sseRecords.map((event) => event.type);
  const networkEventTypes = completion?.responseBody?.eventTypes ?? completion?.responseEventTypes ?? [];
  const toolNames = Array.isArray(body?.tools) ? body.tools.map((tool) => tool?.name) : [];

  compareAtLeast(`${actionName}.network.completion.records`, completionRecords.length, 1);
  compareTruthy(`${actionName}.network.completion.success`, completion);
  compareEquals(`${actionName}.network.completion.method`, 'POST', completion?.method);
  compareEquals(`${actionName}.network.completion.status`, 200, completion?.status);
  compareEquals(`${actionName}.network.completion.mimeType`, true, /text\/event-stream/i.test(completion?.mimeType ?? ''));
  compareTruthy(`${actionName}.network.completion.headerKeys`, completionHeaderKeysMatch(headerKeys));
  compareEquals(`${actionName}.network.completion.acceptHeader`, 'text/event-stream', completion?.requestHeaders?.Accept);
  compareEquals(`${actionName}.network.completion.contentTypeHeader`, 'application/json', completion?.requestHeaders?.['Content-Type']);
  compareEquals(`${actionName}.network.completion.requestKeys`, Array.from(officialChatCompletionKeys), requestKeys);
  compareEquals(`${actionName}.network.completion.createConversationKeys`, expectedCreateKeys, createKeys);
  compareEquals(`${actionName}.network.completion.omitsLocalPrivacyBodyField`, false, Object.hasOwn(body ?? {}, 'privacy'));
  compareEquals(`${actionName}.network.completion.omitsLocalOptionsBodyField`, false, Object.hasOwn(body ?? {}, 'options'));
  compareTruthy(`${actionName}.network.detail.humanMessagePrivacy`, humanPrivacy && typeof humanPrivacy === 'object');
  compareEquals(`${actionName}.network.detail.humanPrivacyDataTraining`, true, typeof humanPrivacy?.dataTrainingEnabled === 'boolean');
  compareEquals(`${actionName}.network.detail.humanPrivacyRetentionDays`, true, typeof humanPrivacy?.retentionDays === 'number');
  compareEquals(`${actionName}.network.detail.humanPrivacyAttachmentCount`, body?.attachments?.length ?? 0, humanPrivacy?.attachmentCount);
  compareEquals(`${actionName}.network.detail.humanPrivacySubmittedAt`, true, typeof humanPrivacy?.submittedAt === 'string' && humanPrivacy.submittedAt.length > 0);
  compareEquals(`${actionName}.network.completion.thinkingMode`, 'off', body?.thinking_mode);
  compareEquals(`${actionName}.network.completion.renderingMode`, 'messages', body?.rendering_mode);
  compareEquals(`${actionName}.network.completion.effort`, 'max', body?.effort);
  compareTruthy(`${actionName}.network.completion.prompt`, typeof body?.prompt === 'string' && body.prompt.length > 0);
  compareTruthy(`${actionName}.network.completion.model`, typeof body?.model === 'string' && body.model.length > 0);
  compareEquals(`${actionName}.network.completion.createModelMatches`, body?.model, createParams?.model);
  compareTruthy(`${actionName}.network.completion.turnHumanUuid`, typeof body?.turn_message_uuids?.human_message_uuid === 'string');
  compareTruthy(`${actionName}.network.completion.turnAssistantUuid`, typeof body?.turn_message_uuids?.assistant_message_uuid === 'string');
  compareEquals(`${actionName}.network.completion.filesArray`, true, Array.isArray(body?.files));
  compareEquals(`${actionName}.network.completion.syncSourcesArray`, true, Array.isArray(body?.sync_sources));
  compareEquals(`${actionName}.network.completion.attachmentsArray`, true, Array.isArray(body?.attachments));
  compareEquals(`${actionName}.network.completion.includePreferences`, true, createParams?.include_conversation_preferences);
  compareEquals(`${actionName}.network.completion.paprikaNull`, null, createParams?.paprika_mode);
  compareEquals(`${actionName}.network.completion.compassNull`, null, createParams?.compass_mode);
  compareEquals(`${actionName}.network.completion.isTemporary`, false, createParams?.is_temporary);
  compareEquals(`${actionName}.network.completion.eventTypesMatchSse`, expectedEventTypes, networkEventTypes);
  compareEquals(`${actionName}.network.completion.eventTypesOfficial`, [], networkEventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType)));

  for (const requiredToolName of ['show_widget', 'read_me', 'web_search', 'artifacts', 'repl']) {
    compareTruthy(`${actionName}.network.completion.tool.${requiredToolName}`, toolNames.includes(requiredToolName));
  }
  if (expectation.toolName) {
    compareEquals(`${actionName}.network.completion.toolSearchMode`, 'auto', createParams?.tool_search_mode);
    compareTruthy(`${actionName}.network.completion.requestTool.${expectation.toolName}`, toolNames.includes(expectation.toolName));
    compareTruthy(
      `${actionName}.network.detail.toolResult.${expectation.toolName}`,
      messageToolResults(assistantMessage).some((result) => result?.name === expectation.toolName),
    );
    if (expectation.toolName === 'web_search') {
      const citations = messageCitations(assistantMessage);
      compareTruthy(`${actionName}.network.detail.citation.web_search`, citations.some((citation) => citation?.uuid));
      compareTruthy(`${actionName}.network.detail.citation.web_search.complete`, citations.some(isCompleteCitation));
    }
  } else if (!expectation.projectChat) {
    compareEquals(`${actionName}.network.completion.toolSearchMode`, 'off', createParams?.tool_search_mode);
  }
  if (expectation.artifact) {
    compareEquals(`${actionName}.network.completion.enabledImagine`, true, createParams?.enabled_imagine);
  }
  if (actionName === 'chat-attachment') {
    compareAtLeast(`${actionName}.network.completion.attachmentCount`, body?.attachments?.length ?? 0, 1);
  }
  if (expectation.projectChat) {
    compareEquals(`${actionName}.network.completion.projectUuid`, 'proj-evidence-review', createParams?.project_uuid);
    compareEquals(`${actionName}.network.completion.projectConversationName`, '', createParams?.name);
    compareEquals(`${actionName}.network.completion.projectToolSearchMode`, 'auto', createParams?.tool_search_mode);
    compareEquals(`${actionName}.network.completion.projectEnabledImagine`, true, createParams?.enabled_imagine);
    compareTruthy(`${actionName}.network.completion.projectKnowledgeTool`, toolNames.includes(expectation.projectToolName));
    compareTruthy(
      `${actionName}.network.detail.projectKnowledgeToolResult`,
      messageToolResults(assistantMessage).some((result) => result?.name === expectation.projectToolName),
    );
    compareEquals(
      `${actionName}.network.completion.projectBadUuidRejected`,
      true,
      completionRecords.some((record) => record?.status === 400 && String(record?.requestBody?.create_conversation_params?.project_uuid) === '123'),
    );
    compareEquals(
      `${actionName}.network.completion.projectMissingRejected`,
      true,
      completionRecords.some((record) => record?.status === 400 && record?.requestBody?.create_conversation_params?.project_uuid === 'missing-project'),
    );
  }
}

function messageToolResults(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_tool_results) && message.stream_tool_results.length) return message.stream_tool_results;
  return (message.content ?? []).map((part) => part.tool_result).filter(Boolean);
}

function messageCitations(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_citations) && message.stream_citations.length) return message.stream_citations;
  return (message.content ?? []).flatMap((part) => part.citations ?? []).filter(Boolean);
}

function isCompleteCitation(citation) {
  return citation?.ended === true || citation?.isEnded === true || citation?.is_ended === true || ['complete', 'completed', 'ended'].includes(citation?.status);
}

function validateChatSseLifecycle(events) {
  const errors = [];
  const blockStates = new Map();
  let messageDeltaSeen = false;
  let messageLimitSeen = false;
  let terminalSeen = false;

  if (events[0]?.type !== officialChatStreamConversationReadyEvent) errors.push('missing leading conversation_ready');
  if (events[1]?.type !== officialChatStreamMessageStartEvent) errors.push('missing message_start immediately after conversation_ready');
  if (!officialChatStreamTerminalEventTypeSet.has(events.at(-1)?.type)) errors.push('missing terminal message_stop/error');

  events.forEach((event, index) => {
    validateOfficialStopReasonPayload(event, index, errors);
    if (terminalSeen) errors.push(`event after terminal at index ${index}`);
    if (officialChatStreamTerminalEventTypeSet.has(event.type)) terminalSeen = true;

    if (officialChatStreamContentBlockEventTypeSet.has(event.type) && messageDeltaSeen) {
      errors.push(`content block event after message_delta at index ${index}`);
    }
    if (event.type === 'content_block_start') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (existing && !existing.stopped) errors.push(`restarted open content block ${blockIndex}`);
      blockStates.set(blockIndex, { stopped: false });
    }
    if (event.type === 'content_block_delta') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (!existing) errors.push(`delta before start for content block ${blockIndex}`);
      else if (existing.stopped) errors.push(`delta after stop for content block ${blockIndex}`);
    }
    if (event.type === 'content_block_stop') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (!existing) errors.push(`stop before start for content block ${blockIndex}`);
      else if (existing.stopped) errors.push(`duplicate stop for content block ${blockIndex}`);
      else existing.stopped = true;
    }
    if (event.type === 'message_delta') {
      for (const [contentBlockIndex, state] of blockStates) {
        if (!state.stopped) errors.push(`message_delta before content block ${contentBlockIndex} stopped`);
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

  return { errors };
}

function validateProjectChatSseLifecycle(events) {
  const errors = [];
  const blockStates = new Map();
  let messageDeltaSeen = false;
  let messageLimitSeen = false;
  let terminalSeen = false;

  events.forEach((event, index) => {
    validateOfficialStopReasonPayload(event, index, errors);
    if (terminalSeen) errors.push(`event after terminal at index ${index}`);
    if (officialChatStreamTerminalEventTypeSet.has(event.type)) terminalSeen = true;

    if (officialChatStreamContentBlockEventTypeSet.has(event.type) && messageDeltaSeen) {
      errors.push(`content block event after message_delta at index ${index}`);
    }
    if (event.type === 'content_block_start') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (existing && !existing.stopped) errors.push(`restarted open content block ${blockIndex}`);
      blockStates.set(blockIndex, { stopped: false });
    }
    if (event.type === 'content_block_delta') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (!existing) errors.push(`delta before start for content block ${blockIndex}`);
      else if (existing.stopped) errors.push(`delta after stop for content block ${blockIndex}`);
    }
    if (event.type === 'content_block_stop') {
      const blockIndex = officialContentBlockIndex(event, index, errors);
      const existing = blockStates.get(blockIndex);
      if (!existing) errors.push(`stop before start for content block ${blockIndex}`);
      else if (existing.stopped) errors.push(`duplicate stop for content block ${blockIndex}`);
      else existing.stopped = true;
    }
    if (event.type === 'message_delta') {
      for (const [contentBlockIndex, state] of blockStates) {
        if (!state.stopped) errors.push(`message_delta before content block ${contentBlockIndex} stopped`);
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

  return { errors };
}

function officialContentBlockIndex(event, eventIndex, errors) {
  if (!Number.isInteger(event.index)) {
    errors.push(`${event.type} missing numeric index at event ${eventIndex}`);
  }
  return event.index;
}

function validateOfficialStopReasonPayload(event, index, errors) {
  if (event.type === 'message_delta') {
    if (!event.delta?.stop_reason) errors.push(`message_delta missing delta.stop_reason at index ${index}`);
    if ('stopReason' in event || 'stop_reason' in event || 'stop_sequence' in event || 'stop_details' in event) {
      errors.push(`message_delta used non-official top-level stop fields at index ${index}`);
    }
  }
  if (event.type === 'message_stop' && ('stopReason' in event || 'stop_reason' in event || 'delta' in event)) {
    errors.push(`message_stop used non-official stop fields at index ${index}`);
  }
}

function validateProjectKnowledgeSseOrder(events) {
  const toolUseIndex = events.findIndex(
    (event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_use' && event.content_block?.name === 'project_knowledge_search',
  );
  const toolResultIndex = events.findIndex((event) => event.type === 'content_block_start' && event.content_block?.type === 'tool_result');
  const textIndex = events.findIndex((event) => event.type === 'content_block_start' && event.content_block?.type === 'text');
  return {
    ok: toolUseIndex !== -1 && toolResultIndex > toolUseIndex && textIndex > toolResultIndex,
    toolUseIndex,
    toolResultIndex,
    textIndex,
  };
}

async function readNdjsonRecords(filePath, name) {
  const text = await readTextFile(filePath, name);
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .flatMap((line, index) => {
      try {
        return [JSON.parse(line)];
      } catch (error) {
        checks.push({ name: `${name}.line.${index}.json.validForProjectCheck`, ok: false, expected: true, actual: error.message });
        return [];
      }
    });
}

function requireProjectNetworkRecord(id, records, matcher) {
  const found = records.find((record) => matchesNetworkRecord(record, matcher));
  compareTruthy(`projects-list-detail.network.${id}`, found);
}

function requireActionNetworkRecord(actionName, id, records, matcher) {
  const found = records.find((record) => matchesNetworkRecord(record, matcher));
  compareTruthy(`${actionName}.network.${id}`, found);
  return found;
}

function forbidProjectNetworkRecord(id, records, matcher) {
  const found = records.find((record) => matchesNetworkRecord(record, matcher));
  compareEquals(`projects-list-detail.network.${id}`, undefined, found);
}

function matchesNetworkRecord(record, matcher) {
  const pathValue = networkPath(record);
  if (matcher.method && record?.method !== matcher.method) return false;
  if (matcher.status !== undefined && record?.status !== matcher.status) return false;
  if (matcher.pathRegex && !matcher.pathRegex.test(pathValue)) return false;
  if (matcher.pathIncludes && !matcher.pathIncludes.every((item) => pathValue.includes(item))) return false;
  if (matcher.requestPredicate && !matcher.requestPredicate(record?.requestBody)) return false;
  if (matcher.responsePredicate && !matcher.responsePredicate(record?.responseBody)) return false;
  return true;
}

function networkPath(record) {
  return String(record?.path ?? record?.url ?? '');
}

function checkDirectoryInstallFlow(name, flow, { createMethod, createStatus, createPathRegex, disableStatus, enableStatus }) {
  const events = Array.isArray(flow?.fetchEvents) ? flow.fetchEvents : [];
  compareDirectoryActionLabel(`projects-list-detail.browserSmoke.${name}.beforeButton`, 'Install', flow?.cardTitle, flow?.beforeButton?.ariaLabel);
  compareDirectoryActionLabel(`projects-list-detail.browserSmoke.${name}.afterInstallButton`, 'Remove', flow?.cardTitle, flow?.afterInstallButton?.ariaLabel);
  compareDirectoryActionLabel(`projects-list-detail.browserSmoke.${name}.afterRemoveButton`, 'Install', flow?.cardTitle, flow?.afterRemoveButton?.ariaLabel);
  compareAtLeast(`projects-list-detail.browserSmoke.${name}.fetchEvents`, events.length, 3);
  compareTruthy(
    `projects-list-detail.browserSmoke.${name}.createEvent`,
    events.find((event) => event?.method === createMethod && event?.status === createStatus && createPathRegex.test(event?.path ?? '')),
  );
  compareTruthy(
    `projects-list-detail.browserSmoke.${name}.disableOrRemoveEvent`,
    events.find((event) => event?.method === 'PATCH' && event?.status === 200 && event?.requestBody?.status === disableStatus),
  );
  compareTruthy(
    `projects-list-detail.browserSmoke.${name}.enableOrConnectEvent`,
    events.find((event) => event?.method === 'PATCH' && event?.status === 200 && event?.requestBody?.status === enableStatus),
  );
}

async function readJsonFile(filePath, name) {
  try {
    const text = await readFile(filePath, 'utf8');
    const value = JSON.parse(text);
    compareEquals(`${name}.json.valid`, true, true);
    return value;
  } catch (error) {
    checks.push({ name: `${name}.json.valid`, ok: false, expected: true, actual: error.message });
    return undefined;
  }
}

async function readTextFile(filePath, name) {
  try {
    const text = await readFile(filePath, 'utf8');
    compareEquals(`${name}.readable`, true, true);
    return text;
  } catch (error) {
    checks.push({ name: `${name}.readable`, ok: false, expected: true, actual: error.message });
    return '';
  }
}

async function checkNdjsonFile(filePath, name, recordCheck = checkGenericRecordSafety) {
  const text = await readTextFile(filePath, name);
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  compareAtLeast(`${name}.lines`, lines.length, 0);
  for (const [index, line] of lines.entries()) {
    try {
      const value = JSON.parse(line);
      compareEquals(`${name}.line.${index}.json.valid`, true, true);
      recordCheck(`${name}.line.${index}`, value);
    } catch (error) {
      checks.push({ name: `${name}.line.${index}.json.valid`, ok: false, expected: true, actual: error.message });
    }
  }
  return lines.length;
}

function checkNetworkRecord(name, value, { actionName, source }) {
  compareEquals(`${name}.requestHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.requestHeaders, forbiddenHeaderKeys));
  compareEquals(`${name}.responseHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.responseHeaders, forbiddenHeaderKeys));
  if (String(source).startsWith('local-controlled')) {
    compareEquals(`${name}.method.present`, true, typeof value?.method === 'string' && value.method.length > 0);
    compareEquals(`${name}.path.present`, true, typeof value?.path === 'string' && value.path.length > 0);
    compareEquals(`${name}.path.apiScoped`, true, /^\/(?:api|edge-api)\//.test(value?.path ?? ''));
    compareEquals(`${name}.status.present`, true, Number.isInteger(value?.status));
  }
  if (actionName === 'settings-visual' && value?.status === 200 && isJsonResponse(value)) {
    compareEquals(`${name}.responseBodyShape.orError.present`, true, Boolean(value?.responseBodyShape) || typeof value?.responseBodyError === 'string');
    compareEquals(
      `${name}.responseBody.rawOmittedOrReceiptOnly`,
      true,
      !Object.hasOwn(value ?? {}, 'responseBody') || Boolean(value?.responseBody?.receipt) || Boolean(value?.responseBody?.export),
    );
  }
  checkGenericRecordSafety(name, value);
}

function checkFocusedNetworkRecord(name, value) {
  compareEquals(`${name}.requestHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.requestHeaders, forbiddenHeaderKeys));
  compareEquals(`${name}.responseHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.responseHeaders, forbiddenHeaderKeys));
  compareEquals(`${name}.nestedRequestHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.request?.headers, forbiddenHeaderKeys));
  compareEquals(`${name}.nestedResponseHeaders.noCredentialKeys`, [], collectForbiddenKeys(value?.response?.headers, forbiddenHeaderKeys));
  checkOptionalFalseFlag(name, value, 'bodyPersisted');
  checkOptionalFalseFlag(name, value, 'credentialValuesPersisted');
  checkOptionalFalseFlag(name, value, 'browserProfileDataPersisted');
  checkOptionalEmptyArray(name, value, 'omittedCredentialHeaderNames');

  const method = value?.method ?? value?.request?.method;
  const pathOrUrl = value?.path ?? value?.url ?? value?.request?.path ?? value?.request?.url;
  const status = value?.status ?? value?.request?.status ?? value?.response?.status;
  const hasRequestShape = method !== undefined || pathOrUrl !== undefined || status !== undefined;

  if (hasRequestShape && method !== undefined && method !== null) {
    compareEquals(`${name}.method.shape`, true, typeof method === 'string' && method.length > 0);
  }
  if (hasRequestShape && pathOrUrl !== undefined && pathOrUrl !== null) {
    compareEquals(`${name}.path.apiScoped`, true, isApiScopedPath(pathOrUrl));
  }
  if (hasRequestShape && status !== undefined && status !== null) {
    compareEquals(`${name}.status.shape`, true, Number.isInteger(status));
  }
  checkGenericRecordSafety(name, value);
}

function checkOptionalFalseFlag(name, value, key) {
  if (!value || typeof value !== 'object' || !(key in value)) return;
  compareEquals(`${name}.${key}.false`, false, value[key]);
}

function checkOptionalEmptyArray(name, value, key) {
  if (!value || typeof value !== 'object' || !(key in value)) return;
  compareEquals(`${name}.${key}.emptyArray`, [], value[key]);
}

function checkGenericRecordSafety(name, value) {
  compareEquals(`${name}.payload.noCredentialKeys`, [], collectForbiddenKeys(value, forbiddenCredentialKeys));
  compareEquals(`${name}.payload.noCredentialHeaderNames`, [], collectForbiddenHeaderNames(value));
  compareEquals(`${name}.payload.noCredentialValues`, [], collectUnsafeCredentialValues(value, sensitiveCredentialValueKeys));
  compareEquals(`${name}.payload.noBrowserStorageKeys`, [], collectForbiddenKeys(value, new Set(['browserstorage', 'indexeddb', 'localstorage', 'sessionstorage'])));
  compareEquals(`${name}.payload.noLongContentBase64`, [], collectLongContentBase64(value));
  compareEquals(`${name}.payload.noNonEmptyCredentialArrays`, [], collectNonEmptyCredentialArrays(value));
  if (/\.sse(?:\.|$)/.test(name)) {
    compareEquals(`${name}.payload.noLegacyInternalSseTopLevelFields`, [], collectForbiddenRootKeys(value, forbiddenRawSseTopLevelKeys));
  }
}

async function checkOfficialLiveShapeOnlyEvidence(actionDir, name, action) {
  compareEquals(`${name}.officialLive.safety.requestBodiesPersisted`, false, action?.safety?.requestBodiesPersisted);
  compareEquals(`${name}.officialLive.safety.responseBodiesPersisted`, false, action?.safety?.responseBodiesPersisted);
  compareEquals(`${name}.officialLive.safety.browserStorageRead`, false, action?.safety?.browserStorageRead);
  compareEquals(`${name}.officialLive.safety.cloudflareDynamicValuesPersisted`, false, action?.safety?.cloudflareDynamicValuesPersisted);

  const records = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${name}.officialLive.network`);
  compareAtLeast(`${name}.officialLive.network.shapeRecords`, records.length, 1);
  for (const [index, record] of records.entries()) {
    const prefix = `${name}.officialLive.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record?.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record?.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record?.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record?.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record ?? {}, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record ?? {}, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record ?? {}, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record ?? {}, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record ?? {}, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.array`, true, Array.isArray(record?.requestHeaderNames));
    compareEquals(`${prefix}.responseHeaderNames.array`, true, Array.isArray(record?.responseHeaderNames));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record?.path ?? '')));
    compareEquals(`${prefix}.path.noUnsafeAccountBoundary`, false, isUnsafeOfficialLivePath(record?.path));
  }
}

async function checkRequiredOfficialLiveShapeEvidence(actionDirs) {
  const names = new Set(actionDirs.map((actionDir) => path.basename(actionDir)));
  for (const [name, expected] of Object.entries(requiredOfficialLiveShapeActions)) {
    compareEquals(`${name}.requiredOfficialLive.present`, true, names.has(name));
    if (!names.has(name)) continue;

    const actionDir = path.join(actionsRoot, name);
    const action = await readJsonFile(path.join(actionDir, 'action.json'), `${name}.requiredOfficialLive.action`);
    const dom = await readJsonFile(path.join(actionDir, 'dom.json'), `${name}.requiredOfficialLive.dom`);
    const records = await readNdjsonRecords(path.join(actionDir, 'network.ndjson'), `${name}.requiredOfficialLive.network`);

    compareEquals(`${name}.requiredOfficialLive.source`, 'official-live-shape-only', action?.source);
    compareEquals(`${name}.requiredOfficialLive.surface`, expected.surface, action?.surface);
    compareEquals(`${name}.requiredOfficialLive.route`, expected.route, action?.route);
    compareEquals(`${name}.requiredOfficialLive.blocker`, 'cloudflare_challenge_or_login_gate', dom?.blocker);
    compareEquals(
      `${name}.requiredOfficialLive.network.routeProbe`,
      true,
      records.some((record) => record?.method === 'GET' && record?.path === expected.networkPath) || action?.route === expected.route,
    );
    compareEquals(
      `${name}.requiredOfficialLive.network.cloudflareGate`,
      true,
      records.some((record) => record?.blockedBy === 'cloudflare_challenge' || record?.path === '/login'),
    );
  }
}

function collectForbiddenKeys(value, forbiddenKeys, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenKeys(item, forbiddenKeys, `${prefix}[${index}]`));
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const hits = forbiddenKeys.has(key.toLowerCase()) ? [currentPath] : [];
    return hits.concat(collectForbiddenKeys(child, forbiddenKeys, currentPath));
  });
}

function collectForbiddenRootKeys(value, forbiddenKeys) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.keys(value).filter((key) => forbiddenKeys.has(key));
}

function collectUnsafeCredentialValues(value, sensitiveKeys, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectUnsafeCredentialValues(item, sensitiveKeys, `${prefix}[${index}]`));
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const normalizedKey = key.toLowerCase();
    const hits =
      sensitiveKeys.has(normalizedKey) && typeof child === 'string' && !isSafeCredentialPlaceholder(child) ? [currentPath] : [];
    return hits.concat(collectUnsafeCredentialValues(child, sensitiveKeys, currentPath));
  });
}

function collectLongContentBase64(value, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectLongContentBase64(item, `${prefix}[${index}]`));
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const hits = key === 'contentBase64' && typeof child === 'string' && child.length > 100 ? [currentPath] : [];
    return hits.concat(collectLongContentBase64(child, currentPath));
  });
}

function collectNonEmptyCredentialArrays(value, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectNonEmptyCredentialArrays(item, `${prefix}[${index}]`));
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const normalizedKey = key.toLowerCase();
    const hits = ['tokens', 'credentials'].includes(normalizedKey) && Array.isArray(child) && child.length > 0 ? [currentPath] : [];
    return hits.concat(collectNonEmptyCredentialArrays(child, currentPath));
  });
}

function collectForbiddenHeaderNames(value, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenHeaderNames(item, `${prefix}[${index}]`));
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const hits =
      /^(?:request|response)HeaderNames$/i.test(key) && Array.isArray(child)
        ? child
            .map((name, index) => ({ name: String(name).toLowerCase(), index }))
            .filter(({ name }) => forbiddenHeaderKeys.has(name))
            .map(({ name, index }) => `${currentPath}[${index}]=${name}`)
        : [];
    return hits.concat(collectForbiddenHeaderNames(child, currentPath));
  });
}

function collectOfficialChatRawShapeValues(value, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectOfficialChatRawShapeValues(item, `${prefix}[${index}]`));
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const normalizedKey = key.toLowerCase();
    const hits = [];

    if (['requestbody', 'responsebody', 'postdata'].includes(normalizedKey)) {
      hits.push(`${currentPath}: raw official body field`);
    }
    if (normalizedKey === 'partial_json' && child !== 'OMITTED_OFFICIAL_TOOL_INPUT_JSON') {
      hits.push(`${currentPath}: raw official tool input JSON`);
    }
    if (normalizedKey === 'text' && typeof child === 'string' && !isSafeOfficialChatPlaceholder(child)) {
      hits.push(`${currentPath}: raw official chat text`);
    }
    if (isOfficialCitationPayloadPath(currentPath) && !isShapeOnlyEvidenceValue(child) && !isSafeOfficialChatPlaceholder(child)) {
      hits.push(`${currentPath}: raw official citation payload`);
    }
    if (isOfficialToolPayloadPath(currentPath) && !isShapeOnlyEvidenceValue(child) && !isSafeOfficialChatPlaceholder(child)) {
      hits.push(`${currentPath}: raw official tool payload`);
    }

    return hits.concat(collectOfficialChatRawShapeValues(child, currentPath));
  });
}

function isOfficialCitationPayloadPath(pathname) {
  return /\.citation(?:\.|$)/i.test(pathname) && /\.(?:title|url|sources|metadata|uuid)$/i.test(pathname);
}

function isOfficialToolPayloadPath(pathname) {
  return /\.(?:tool_result|tool_use|content_block)\.(?:content|structured_content|display_content|input)$/i.test(pathname);
}

function isShapeOnlyEvidenceValue(value) {
  if (value === null) return true;
  if (typeof value === 'string') return isSafeOfficialChatPlaceholder(value);
  if (typeof value !== 'object') return ['boolean', 'number'].includes(typeof value);
  if (Array.isArray(value)) return false;
  if (typeof value.type === 'string' && Object.keys(value).length === 1) return true;
  if (typeof value.type === 'string' && Array.isArray(value.keys)) return true;
  if (typeof value.type === 'string' && typeof value.length === 'number' && Array.isArray(value.itemKeys)) return true;
  return false;
}

function isSafeOfficialChatPlaceholder(value) {
  return (
    value === 'OMITTED_OFFICIAL_CONTENT' ||
    value === 'OMITTED_OFFICIAL_TOOL_INPUT_JSON' ||
    value === 'CONTROLLED_TEXT_REDACTED' ||
    value === '<redacted-id>' ||
    value === '<datetime>' ||
    value === 'omitted-official-visible-text'
  );
}

function isSafeCredentialPlaceholder(value) {
  return /^(?:\[redacted(?:-credential)?\]|<redacted(?:-id)?>|<string>|:uuid|null)$/i.test(value);
}

function isUnsafeOfficialLivePath(value) {
  const pathValue = String(value ?? '').toLowerCase();
  return (
    pathValue === '/logout' ||
    pathValue === '/api/auth/logout' ||
    pathValue.includes('/delete') ||
    pathValue.includes('delete-account') ||
    (pathValue.includes('/billing/') && !pathValue.includes('/gift/purchase_eligibility')) ||
    (pathValue.includes('/subscription') && !pathValue.includes('/subscription_details'))
  );
}

function isJsonResponse(value) {
  const headers = value?.responseHeaders ?? {};
  const contentType = headers['Content-Type'] ?? headers['content-type'] ?? value?.mimeType ?? '';
  return /json/i.test(String(contentType));
}

function headerValue(headers, expectedName) {
  if (!headers || typeof headers !== 'object') return undefined;
  const normalizedName = expectedName.toLowerCase();
  const match = Object.entries(headers).find(([name]) => name.toLowerCase() === normalizedName);
  return match?.[1];
}

function isApiScopedPath(value) {
  if (typeof value !== 'string') return false;
  return /^\/(?:api|edge-api)\//.test(value) || /^https?:\/\/[^/]+\/(?:api|edge-api)\//.test(value);
}

function summarizeBodyShape(value) {
  if (Array.isArray(value)) {
    const firstObject = value.find((item) => item && typeof item === 'object' && !Array.isArray(item));
    return {
      type: 'array',
      length: value.length,
      itemKeys: firstObject ? Object.keys(firstObject).sort() : [],
    };
  }
  if (value && typeof value === 'object') {
    return {
      type: 'object',
      keys: Object.keys(value).sort(),
    };
  }
  if (value === null) return { type: 'null' };
  return { type: typeof value };
}

function bodyShapesStructurallyMatch(actual, expected) {
  if (!actual || !expected || actual.type !== expected.type) return false;
  if (actual.type === 'array') return valuesEqual(actual.itemKeys ?? [], expected.itemKeys ?? []);
  if (actual.type === 'object') return valuesEqual(actual.keys ?? [], expected.keys ?? []);
  return true;
}

function requestBodyKeysMatch(body, expectedKeys) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  return valuesEqual(Object.keys(body).sort(), [...expectedKeys].sort());
}

function requestBodyKeysAllowed(body, expectedKeys) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  const allowed = new Set(expectedKeys);
  return Object.keys(body).every((key) => allowed.has(key));
}

function isParseableDate(value) {
  return typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value));
}

function normalizedText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function summarizeChecks() {
  const byStatus = checks.reduce(
    (summary, check) => {
      summary[check.ok ? 'passed' : 'failed'] += 1;
      return summary;
    },
    { passed: 0, failed: 0 },
  );
  const lineChecks = checks.filter((check) => /\.line\.\d+\.json\.valid$/.test(check.name)).length;
  const namedChecks = checks.length - lineChecks;
  const networkLineChecks = checks.filter((check) => /\.network\.lines$/.test(check.name));
  const sseLineChecks = checks.filter((check) => /\.sse\.lines$/.test(check.name));
  return {
    ...byStatus,
    namedChecks,
    ndjsonLineChecks: lineChecks,
    networkLinesByAction: Object.fromEntries(networkLineChecks.map((check) => [check.name.replace(/\.network\.lines$/, ''), check.actual])),
    sseLinesByAction: Object.fromEntries(sseLineChecks.map((check) => [check.name.replace(/\.sse\.lines$/, ''), check.actual])),
  };
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareDirectoryActionLabel(name, action, title, actual) {
  compareEquals(name, `${action} ${title}`, actual);
}

function compareTruthy(name, actual) {
  checks.push({ name, ok: Boolean(actual), expected: true, actual: Boolean(actual) });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, minimum, actual });
}

function compareAtMost(name, actual, maximum) {
  checks.push({ name, ok: Number(actual) <= maximum, maximum, actual });
}

function completionHeaderKeysMatch(actual) {
  return sameStringSet(actual, legacyCompletionHeaderKeys) || sameStringSet(actual, officialCompletionHeaderKeys);
}

function workspaceClientHeaderKeysMatch(actual) {
  return sameStringSet(actual, officialWorkspaceClientHeaderKeys) || sameStringSet(actual, ['Accept', ...officialWorkspaceClientHeaderKeys]);
}

function sameStringSet(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  const normalizedActual = actual.map((item) => String(item).toLowerCase()).sort();
  const normalizedExpected = expected.map((item) => item.toLowerCase()).sort();
  return valuesEqual(normalizedActual, normalizedExpected);
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

async function readImageDimensions(filePath) {
  const buffer = await readFile(filePath);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature === '89504e470d0a1a0a' && buffer.subarray(12, 16).toString('ascii') === 'IHDR') {
    return {
      format: 'png',
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    return readJpegDimensions(buffer);
  }
  return { format: 'unknown', width: null, height: null };
}

function readJpegDimensions(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (buffer[offset] === 0xff) offset += 1;
    const marker = buffer[offset];
    offset += 1;
    if (marker === 0xd9 || marker === 0xda) break;
    if (offset + 2 > buffer.length) break;
    const length = buffer.readUInt16BE(offset);
    offset += 2;
    const isStartOfFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isStartOfFrame && offset + 5 <= buffer.length) {
      return {
        format: 'jpeg',
        width: buffer.readUInt16BE(offset + 3),
        height: buffer.readUInt16BE(offset + 1),
      };
    }
    offset += length - 2;
  }
  return { format: 'jpeg', width: null, height: null };
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
