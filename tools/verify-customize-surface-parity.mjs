import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';
import {
  officialConnectorCreateKeys,
  officialConnectorUpdateKeys,
  officialMcpBootstrapStreamEventTypes,
  officialPluginCreateKeys,
  officialPluginUpdateKeys,
  officialRemoteServerCreateKeys,
  officialResponsiveViewportMatrix,
  officialSkillCreateKeys,
  officialSkillUpdateKeys,
} from '../projects/claude-protocol/src/official.ts';
import { hasValidEventSlice, submitFlowEvents } from './browser-summary-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const actionDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'customize-surface');
const projectsSummaryPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'projects-list-detail',
  'browser-smoke-summary.json',
);
const summaryPath = path.join(actionDir, 'browser-smoke-summary.json');
const actionPath = path.join(actionDir, 'action.json');
const domPath = path.join(actionDir, 'dom.json');
const layoutPath = path.join(actionDir, 'layout.json');
const networkPath = path.join(actionDir, 'network.ndjson');
const ssePath = path.join(actionDir, 'sse.ndjson');
const notesPath = path.join(actionDir, 'notes.md');
const packageJsonPath = path.join(workspace, 'package.json');
const coverageMatrixPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'COVERAGE_MATRIX.md');
const workspaceRoutesPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspaceRoutes.ts');
const smokeCustomizeSourcePath = path.join(workspace, 'tools', 'smoke-customize-browser.mjs');

const checks = [];
const verifySequence = [...gateSequences.verify, ...(gateSequences['verify-built'] ?? [])].join(' && ');

const summary = await readJson(summaryPath);
const projectsSummary = await readJson(projectsSummaryPath);
const action = await readJson(actionPath);
const dom = await readJson(domPath);
const layout = await readJson(layoutPath);
const network = await readNdjson(networkPath);
const sse = await readNdjson(ssePath);
const notes = await readText(notesPath);
const packageJson = await readJson(packageJsonPath);
const coverageMatrix = await readText(coverageMatrixPath);
const workspaceRoutes = await readText(workspaceRoutesPath);
const smokeCustomizeSource = await readText(smokeCustomizeSourcePath);

checkSummaryProvenance();
checkScriptsAndDocs();
checkRoutesAndDom();
checkPluginLifecycle();
checkConnectorDirectory();
checkCustomConnector();
checkSkills();
checkNetworkAndSse();
checkSourceGuards();

const failures = checks.filter((check) => !check.ok);
const result = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  sources: {
    summary: relativePath(summaryPath),
    action: relativePath(actionPath),
    dom: relativePath(domPath),
    layout: relativePath(layoutPath),
    network: relativePath(networkPath),
    sse: relativePath(ssePath),
    projectsSummary: relativePath(projectsSummaryPath),
  },
  failures,
};

console.log(JSON.stringify(result, null, 2));
if (failures.length) process.exitCode = 1;

function checkSummaryProvenance() {
  compareEquals('summary.ok', true, summary.ok);
  compareEquals('summary.source', 'local-controlled-customize-surface', summary.source);
  compareEquals('summary.derivedFrom.actionId', 'projects-list-detail', summary.derivedFrom?.actionId);
  compareEquals('summary.derivedFrom.source', 'local-controlled-projects-browser-smoke', summary.derivedFrom?.source);
  compareEquals('summary.derivedFrom.runId.matchesProjectsSummary', projectsSummary.runId, summary.derivedFrom?.runId);
  compareEquals('summary.runId.boundToProjectsRun', `customize-${projectsSummary.runId}`, summary.runId);
  compareEquals('action.id', 'customize-surface', action.id);
  compareEquals('action.source', summary.source, action.source);
  compareEquals('action.safety.credentialValuesPersisted', false, action.safety?.credentialValuesPersisted);
  compareEquals('action.safety.browserProfileDataPersisted', false, action.safety?.browserProfileDataPersisted);
  compareJson(
    'action.viewportMatrix',
    officialResponsiveViewportMatrix.map(({ width, height }) => ({ width, height })),
    action.viewportMatrix,
  );
  compareIncludes('notes.singleTruth', notes, 'single Projects browser smoke walker');
  compareIncludes('notes.protocolSource', notes, '@maya/assistant-protocol');
  compareEquals('summary.protocolSource.pluginCreateKeys', 'officialPluginCreateKeys', summary.protocolSource?.pluginCreateKeys);
  compareEquals('summary.protocolSource.pluginUpdateKeys', 'officialPluginUpdateKeys', summary.protocolSource?.pluginUpdateKeys);
}

function checkScriptsAndDocs() {
  compareEquals('package.smokeCustomize.command', 'node tools/smoke-customize-browser.mjs', packageJson.scripts?.['smoke:customize']);
  compareEquals(
    'package.smokeCustomizeReuse.command',
    'node tools/smoke-customize-browser.mjs --reuse-projects-smoke',
    packageJson.scripts?.['smoke:customize:reuse'],
  );
  compareEquals(
    'package.verifyCustomizeSurface.command',
    'node tools/verify-customize-surface-parity.mjs',
    packageJson.scripts?.['verify:customize-surface'],
  );
  compareEquals('package.verify.runner', 'node tools/run-gate.mjs verify', packageJson.scripts?.verify);
  compareIncludes('gate.verify.includesCustomizeSurface', verifySequence, 'pnpm verify:customize-surface');
  compareIncludes('package.evidenceVisual.includesCustomizeReuse', packageJson.scripts?.['evidence:visual'], 'pnpm smoke:customize:reuse');
  compareIncludes('coverageMatrix.customizeSurface.row', coverageMatrix, '| customize-surface | Customize |');
  compareIncludes('coverageMatrix.customizeSurface.independent', coverageMatrix, '`customize-surface` action');
}

function checkRoutesAndDom() {
  compareJson('summary.routes', ['/customize', '/customize/connectors', '/customize/skills'], summary.routes);
  compareEquals('summary.excludedRoutes.noPluginsRoute', true, summary.excludedRoutes?.includes('/customize/plugins'));
  compareEquals('dom.overview.location', '/customize', dom.overview?.location);
  compareEquals('dom.overview.panelHeading', 'Customize', dom.overview?.panelHeading);
  compareJson(
    'dom.overview.panelLinks',
    [
      { text: 'Skills', href: '/customize/skills', ariaCurrent: null },
      { text: 'Connectors', href: '/customize/connectors', ariaCurrent: null },
    ],
    dom.overview?.panelLinks,
  );
  compareEquals('dom.overview.personalPlugins.addButton.aria', 'Add plugin', dom.overview?.personalPlugins?.addButton?.ariaLabel);
  compareEquals('dom.overview.personalPlugins.browseButton.text', 'Browse plugins', dom.overview?.personalPlugins?.browseButton?.text);
  compareEquals('dom.overview.actionRows.count', 3, dom.overview?.actionRows?.length);
  compareEquals('dom.overview.actionRows.connectApps', true, normalizedText(dom.overview?.actionRows?.[0]?.text).includes('Connect your apps'));
  compareEquals('dom.overview.actionRows.createSkills', true, normalizedText(dom.overview?.actionRows?.[1]?.text).includes('Create new skills'));
  compareEquals('dom.overview.actionRows.browsePlugins', true, normalizedText(dom.overview?.actionRows?.[2]?.text).includes('Browse plugins'));
  compareEquals('dom.overview.connectApps.location', '/customize/connectors', dom.overview?.connectAppsNavigation?.location);
  compareEquals('dom.overview.createSkills.location', '/customize/skills', dom.overview?.createSkillsNavigation?.location);
  const workspaceRouteUnion = workspaceRoutes.match(/export type WorkspaceRoute = ([^;]+);/)?.[1] ?? '';
  compareEquals(
    'workspaceRoutes.noPluginsRouteUnion',
    false,
    workspaceRouteUnion.includes("'plugins'") || workspaceRoutes.includes("plugins: { href: '/customize/plugins'"),
  );
  compareIncludes('workspaceRoutes.overviewRoute', workspaceRoutes, "overview: { href: '/customize'");
  compareIncludes('workspaceRoutes.skillsRoute', workspaceRoutes, "skills: { href: '/customize/skills'");
  compareIncludes('workspaceRoutes.connectorsRoute', workspaceRoutes, "connectors: { href: '/customize/connectors'");
}

function checkPluginLifecycle() {
  const flow = summary.interactions?.customizePluginsLifecycle;
  const domFlow = dom.plugins?.lifecycle;
  const events = flow?.fetchEvents ?? [];
  const createEvent = events.find((event) => event.method === 'POST' && event.path?.endsWith('/plugins'));
  const disableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled');
  const enableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'enabled');
  const disableEvents = events.filter((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled');
  const cleanupDisableEvent = disableEvents.at(-1);
  const createIndex = events.indexOf(createEvent);
  const disableIndex = events.indexOf(disableEvent);
  const enableIndex = events.indexOf(enableEvent);
  const cleanupDisableIndex = events.lastIndexOf(cleanupDisableEvent);
  const createdPlugin = createEvent?.responseBody?.plugin;
  const pluginId = createdPlugin?.id;

  compareEquals('plugins.lifecycle.location', '/customize', flow?.location);
  compareEquals(
    'plugins.lifecycle.sourceInteractionPath',
    'projects-list-detail.interactions.customizePluginsLifecycle',
    flow?.sourceInteractionPath,
  );
  compareEquals('plugins.lifecycle.dom.location', '/customize', domFlow?.location);
  compareEquals('plugins.lifecycle.dialogTitle', 'Directory', flow?.dialogTitle);
  compareEquals('plugins.lifecycle.dom.dialogTitle', 'Directory', domFlow?.dialogTitle);
  compareEquals('plugins.lifecycle.selectedSection', 'Plugins', flow?.selectedSection);
  compareEquals('plugins.lifecycle.dom.selectedSection', 'Plugins', domFlow?.selectedSection);
  compareJson('plugins.lifecycle.sections', ['Skills', 'Connectors', 'Plugins'], flow?.sections);
  compareEquals('plugins.lifecycle.cardTitle', 'Carta investors', flow?.cardTitle);
  compareEquals('plugins.lifecycle.provider', 'Carta', flow?.provider);
  compareDirectoryActionLabel('plugins.lifecycle.beforeButton.aria', 'Install', flow?.cardTitle, flow?.beforeButton?.ariaLabel);
  compareDirectoryActionLabel('plugins.lifecycle.afterInstallButton.aria', 'Remove', flow?.cardTitle, flow?.afterInstallButton?.ariaLabel);
  compareDirectoryActionLabel('plugins.lifecycle.afterRemoveButton.aria', 'Install', flow?.cardTitle, flow?.afterRemoveButton?.ariaLabel);
  compareDirectoryActionLabel('plugins.lifecycle.afterReinstallButton.aria', 'Remove', flow?.cardTitle, flow?.afterReinstallButton?.ariaLabel);
  compareDirectoryActionLabel('plugins.lifecycle.afterCleanupButton.aria', 'Install', flow?.cardTitle, flow?.afterCleanupButton?.ariaLabel);
  compareEquals('plugins.lifecycle.afterInstallButton.pressed', 'true', flow?.afterInstallButton?.ariaPressed);
  compareEquals('plugins.lifecycle.afterRemoveButton.pressed', 'false', flow?.afterRemoveButton?.ariaPressed);
  compareEquals('plugins.lifecycle.closed', true, flow?.closed);
  compareEquals('plugins.lifecycle.createObserved', true, flow?.createObserved);
  compareEquals('plugins.lifecycle.disableObserved', true, flow?.disableObserved);
  compareEquals('plugins.lifecycle.enableObserved', true, flow?.enableObserved);
  compareEquals('plugins.lifecycle.cleanupDisableObserved', true, flow?.cleanupDisableObserved);
  compareEquals('plugins.lifecycle.disabledPatchCount', 2, disableEvents.length);
  compareEquals(
    'plugins.lifecycle.eventOrder.createDisableEnableCleanup',
    true,
    createIndex !== -1 && disableIndex > createIndex && enableIndex > disableIndex && cleanupDisableIndex > enableIndex,
  );

  compareJson('plugins.lifecycle.createRequestKeys', sorted(officialPluginCreateKeys), flow?.createRequestKeys);
  compareJson('plugins.lifecycle.disableRequestKeys', sorted(officialPluginUpdateKeys), flow?.disableRequestKeys);
  compareJson('plugins.lifecycle.enableRequestKeys', sorted(officialPluginUpdateKeys), flow?.enableRequestKeys);
  compareJson('plugins.lifecycle.cleanupDisableRequestKeys', sorted(officialPluginUpdateKeys), flow?.cleanupDisableRequestKeys);

  compareEquals('plugins.lifecycle.fetchEvents.minCount', true, events.length >= 4);
  compareEquals('plugins.lifecycle.create.status', 201, createEvent?.status);
  compareEquals('plugins.lifecycle.create.path', true, createEvent?.path?.endsWith('/plugins'));
  compareJson('plugins.lifecycle.create.requestKeys', sorted(officialPluginCreateKeys), createEvent?.requestBodyShape?.keys);
  compareEquals('plugins.lifecycle.create.request.name', 'Carta investors', createEvent?.requestBody?.name);
  compareEquals('plugins.lifecycle.create.request.category', 'Finance', createEvent?.requestBody?.category);
  compareEquals('plugins.lifecycle.create.request.provider', 'Carta', createEvent?.requestBody?.provider);
  compareEquals(
    'plugins.lifecycle.create.request.directoryUrl',
    true,
    typeof createEvent?.requestBody?.directoryUrl === 'string' && createEvent.requestBody.directoryUrl.endsWith('/directory/carta-investors'),
  );
  compareJson('plugins.lifecycle.create.responseKeys', ['plugin'], createEvent?.responseBodyShape?.keys);
  compareJson(
    'plugins.lifecycle.create.response.objectKeys',
    ['category', 'description', 'directoryUrl', 'featured', 'id', 'name', 'prompt', 'provider', 'status', 'triggerExamples', 'updatedAt'],
    Object.keys(createdPlugin ?? {}).sort(),
  );
  compareEquals('plugins.lifecycle.create.response.idPresent', true, typeof pluginId === 'string' && pluginId.length > 0);
  compareEquals('plugins.lifecycle.create.response.name', 'Carta investors', createdPlugin?.name);
  compareEquals('plugins.lifecycle.create.response.provider', 'Carta', createdPlugin?.provider);
  compareEquals('plugins.lifecycle.create.response.status', 'enabled', createdPlugin?.status);

  compareEquals('plugins.lifecycle.disable.status', 200, disableEvent?.status);
  compareEquals('plugins.lifecycle.disable.path', true, typeof pluginId === 'string' && disableEvent?.path?.endsWith(`/plugins/${pluginId}`));
  compareJson('plugins.lifecycle.disable.requestKeys', sorted(officialPluginUpdateKeys), disableEvent?.requestBodyShape?.keys);
  compareEquals('plugins.lifecycle.disable.request.status', 'disabled', disableEvent?.requestBody?.status);
  compareEquals('plugins.lifecycle.disable.response.id', pluginId, disableEvent?.responseBody?.plugin?.id);
  compareEquals('plugins.lifecycle.disable.response.status', 'disabled', disableEvent?.responseBody?.plugin?.status);

  compareEquals('plugins.lifecycle.enable.status', 200, enableEvent?.status);
  compareEquals('plugins.lifecycle.enable.path', true, typeof pluginId === 'string' && enableEvent?.path?.endsWith(`/plugins/${pluginId}`));
  compareJson('plugins.lifecycle.enable.requestKeys', sorted(officialPluginUpdateKeys), enableEvent?.requestBodyShape?.keys);
  compareEquals('plugins.lifecycle.enable.request.status', 'enabled', enableEvent?.requestBody?.status);
  compareEquals('plugins.lifecycle.enable.response.id', pluginId, enableEvent?.responseBody?.plugin?.id);
  compareEquals('plugins.lifecycle.enable.response.status', 'enabled', enableEvent?.responseBody?.plugin?.status);

  compareEquals('plugins.lifecycle.cleanupDisable.status', 200, cleanupDisableEvent?.status);
  compareEquals('plugins.lifecycle.cleanupDisable.response.status', 'disabled', cleanupDisableEvent?.responseBody?.plugin?.status);
}

function checkConnectorDirectory() {
  const flow = summary.interactions?.customizeConnectorsDirectoryConnector;
  compareEquals('connectors.directory.location', '/customize/connectors', flow?.location);
  compareEquals('connectors.directory.addButton.aria', 'Add connector', flow?.addButton?.ariaLabel);
  compareJson(
    'connectors.directory.addMenuItems',
    ['Browse connectors', 'Add custom connector'],
    (flow?.addMenuItems ?? []).map((item) => item.text),
  );
  compareEquals('connectors.directory.dialogTitle', 'Directory', flow?.dialogTitle);
  compareEquals('connectors.directory.initialGridLabel', 'Connectors', flow?.initialGridLabel);
  compareJson('connectors.directory.sections', ['Skills', 'Connectors', 'Plugins'], flow?.sections);
  compareEquals('connectors.directory.cardTitle', 'Slack', flow?.cardTitle);
  compareEquals('connectors.directory.provider', 'Slack', flow?.provider);
  compareDirectoryActionLabel('connectors.directory.beforeButton.aria', 'Install', flow?.cardTitle, flow?.beforeButton?.ariaLabel);
  compareDirectoryActionLabel('connectors.directory.afterInstallButton.aria', 'Remove', flow?.cardTitle, flow?.afterInstallButton?.ariaLabel);
  compareDirectoryActionLabel('connectors.directory.afterRemoveButton.aria', 'Install', flow?.cardTitle, flow?.afterRemoveButton?.ariaLabel);
  compareEquals('connectors.directory.rowVisible', true, flow?.rowVisible);
  compareEquals('connectors.directory.detailAction.text', 'Connect', flow?.detailAction?.text);
  compareEquals('connectors.directory.createObserved', true, flow?.createObserved);
  compareEquals('connectors.directory.connectObserved', true, flow?.connectObserved);
  compareEquals('connectors.directory.removeObserved', true, flow?.removeObserved);
  compareEquals('connectors.directory.listObserved', true, flow?.listObserved);
  compareEquals('connectors.directory.bootstrapObserved', true, flow?.bootstrapObserved);
  compareJson('connectors.directory.createRequestKeys', sorted(officialConnectorCreateKeys), flow?.createRequestKeys);
  compareJson('connectors.directory.connectRequestKeys', sorted(officialConnectorUpdateKeys), flow?.connectRequestKeys);
  compareJson('connectors.directory.removeRequestKeys', sorted(officialConnectorUpdateKeys), flow?.removeRequestKeys);
}

function checkCustomConnector() {
  const flow = summary.interactions?.customizeConnectorsCustomConnector;
  const domFlow = dom.connectors?.customConnector;
  const events = flow?.fetchEvents ?? [];
  const standardSubmit = flow?.standardSubmit;
  const oauthSubmit = flow?.oauthSubmit;
  compareEquals('connectors.custom.standardSubmit.eventSlice.valid', true, hasValidEventSlice(events, standardSubmit));
  compareEquals('connectors.custom.oauthSubmit.eventSlice.valid', true, hasValidEventSlice(events, oauthSubmit));
  const standardEvents = submitFlowEvents(events, standardSubmit);
  const oauthEvents = submitFlowEvents(events, oauthSubmit);
  const standardPost = standardEvents.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/remote_servers'));
  const standardBootstrap = standardEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/bootstrap'));
  const standardConnectorsList = standardEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/connectors'));
  const oauthPost = oauthEvents.find((event) => event.method === 'POST' && event.path?.endsWith('/mcp/remote_servers'));
  const oauthBootstrap = oauthEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/bootstrap'));
  const oauthConnectorsList = oauthEvents.find((event) => event.method === 'GET' && event.path?.endsWith('/mcp/v2/connectors'));

  compareEquals('connectors.custom.location', '/customize/connectors', flow?.location);
  compareEquals('connectors.custom.dom.location', '/customize/connectors', domFlow?.location);
  compareEquals('connectors.custom.initialDialog.title', 'Add custom connectorBETA', normalizedText(flow?.initialDialog?.title));
  compareJson(
    'connectors.custom.placeholders',
    ['Name', 'Remote MCP server URL', 'OAuth Client ID (optional)', 'OAuth Client Secret (optional)'],
    flow?.initialDialog?.placeholders,
  );
  compareEquals('connectors.custom.initialDialog.submitDisabled', true, flow?.initialDialog?.submitDisabled);
  compareEquals('connectors.custom.validation.text', "URL must start with 'https'", flow?.validationState?.text);
  compareEquals('connectors.custom.validation.invalidAria', 'true', flow?.validationState?.invalidUrlAriaInvalid);
  compareEquals('connectors.custom.validation.validErrorGone', false, flow?.validationState?.validHttpsErrorPresent);
  compareEquals('connectors.custom.validation.validSubmitEnabled', false, flow?.validationState?.validHttpsSubmitDisabled);
  compareEquals('connectors.custom.advanced.initialOpen', true, flow?.advancedStates?.initial?.open);
  compareEquals('connectors.custom.advanced.initialVisibleInputs', 2, flow?.advancedStates?.initial?.visibleInputCount);
  compareEquals('connectors.custom.advanced.collapsed', true, flow?.advancedStates?.collapsed?.collapsed);
  compareEquals('connectors.custom.advanced.collapsedVisibleInputs', 0, flow?.advancedStates?.collapsed?.visibleInputCount);
  compareEquals('connectors.custom.advanced.reexpandedOpen', true, flow?.advancedStates?.reexpanded?.open);
  compareEquals('connectors.custom.advanced.reexpandedVisibleInputs', 2, flow?.advancedStates?.reexpanded?.visibleInputCount);
  compareEquals('connectors.custom.cancel.closed', true, flow?.cancelState?.closed);
  compareEquals('connectors.custom.cancel.noMutation', 0, flow?.cancelState?.mutationDelta);
  compareEquals('connectors.custom.escape.closed', true, flow?.escapeState?.closed);
  compareEquals('connectors.custom.escape.noMutation', 0, flow?.escapeState?.mutationDelta);
  compareEquals('connectors.custom.dom.validation.text', flow?.validationState?.text, domFlow?.validationState?.text);
  compareEquals('connectors.custom.dom.cancel.noMutation', 0, domFlow?.cancelState?.mutationDelta);
  compareEquals('connectors.custom.dom.escape.noMutation', 0, domFlow?.escapeState?.mutationDelta);
  compareEquals('connectors.custom.validDialog.submitDisabled', false, flow?.validDialog?.submitDisabled);
  compareEquals('connectors.custom.connectorName', 'Customize smoke connector', flow?.connectorName);
  compareEquals('connectors.custom.connectorUrl', 'https://example.invalid/customize-mcp', flow?.connectorUrl);
  compareEquals('connectors.custom.rowVisible', true, flow?.rowVisible);
  compareEquals('connectors.custom.detailAction.text', 'Review', flow?.detailAction?.text);
  compareEquals('connectors.custom.detailAction.disabled', true, flow?.detailAction?.disabled);
  compareEquals('connectors.custom.postObserved', true, flow?.postObserved);
  compareEquals('connectors.custom.listObserved', true, flow?.listObserved);
  compareEquals('connectors.custom.bootstrapObserved', true, flow?.bootstrapObserved);
  compareJson(
    'connectors.custom.postRequestKeys.allowedOfficialSubset',
    [],
    (flow?.postRequestKeys ?? []).filter((key) => !officialRemoteServerCreateKeys.includes(key)),
  );
  compareJson('connectors.custom.postRequestKeys.requiredObserved', ['attestations', 'id_jag_config', 'name', 'url'], flow?.postRequestKeys);
  compareJson('connectors.custom.bootstrapEventNames', [...officialMcpBootstrapStreamEventTypes], flow?.bootstrapEventNames);
  compareRemoteServerSubmit('connectors.custom.standardSubmit', standardSubmit, {
    name: 'Customize smoke connector',
    url: 'https://example.invalid/customize-mcp',
    oauth: false,
    requestKeys: ['attestations', 'id_jag_config', 'name', 'url'],
    postEvent: standardPost,
    bootstrapEvent: standardBootstrap,
    connectorsListEvent: standardConnectorsList,
  });
  compareRemoteServerSubmit('connectors.custom.oauthSubmit', oauthSubmit, {
    name: 'Customize OAuth smoke connector',
    url: 'https://example.invalid/customize-oauth-mcp',
    oauth: true,
    requestKeys: ['attestations', 'custom_oauth_client_id', 'custom_oauth_client_secret', 'id_jag_config', 'name', 'url'],
    postEvent: oauthPost,
    bootstrapEvent: oauthBootstrap,
    connectorsListEvent: oauthConnectorsList,
  });
  compareEquals('connectors.custom.standard.post.status', 201, standardPost?.status);
  compareEquals('connectors.custom.standard.post.path', true, standardPost?.path?.endsWith('/mcp/remote_servers'));
  compareJson('connectors.custom.standard.post.requestKeys', standardSubmit?.postRequestKeys, standardPost?.requestBodyShape?.keys);
  compareEquals('connectors.custom.standard.post.responseBareRemoteServer', true, standardPost?.responseBodyShape?.keys?.includes('uuid'));
  compareEquals('connectors.custom.standard.bootstrap.status', 200, standardBootstrap?.status);
  compareJson('connectors.custom.standard.bootstrap.eventNames', [...officialMcpBootstrapStreamEventTypes], standardBootstrap?.eventNames);
  compareEquals('connectors.custom.standard.connectorsList.status', 200, standardConnectorsList?.status);
  compareJson('connectors.custom.standard.connectorsList.responseKeys', ['connectors'], standardConnectorsList?.responseBodyShape?.keys);
  compareEquals('connectors.custom.oauth.request.clientId', ':testClientId', oauthPost?.requestBody?.custom_oauth_client_id);
  compareEquals('connectors.custom.oauth.request.secretRedacted', '[redacted-credential]', oauthPost?.requestBody?.custom_oauth_client_secret);
  compareEquals('connectors.custom.oauth.response.hasCredentials', true, oauthPost?.responseBody?.has_custom_oauth_credentials);
  compareEquals('connectors.custom.oauth.response.secretMaskRedacted', '[redacted-credential]', oauthPost?.responseBody?.custom_oauth_client_secret_mask);
  compareEquals('connectors.custom.oauth.list.hidesClientId', null, oauthSubmit?.listItem?.custom_oauth_client_id);
  compareEquals('connectors.custom.oauth.list.hidesSecretMask', null, oauthSubmit?.listItem?.custom_oauth_client_secret_mask);
  compareEquals('connectors.custom.oauth.list.preservesCredentialFlag', true, oauthSubmit?.listItem?.has_custom_oauth_credentials);
  compareEquals('connectors.custom.oauth.bootstrapServerList.hidesClientId', null, oauthSubmit?.bootstrapServerListItem?.custom_oauth_client_id);
  compareEquals('connectors.custom.oauth.bootstrapServerList.noSecretMaskKey', false, oauthSubmit?.bootstrapServerListItem?.hasCustomOauthMaskKey);
  compareEquals('connectors.custom.oauth.bootstrap.hidesClientId', null, oauthSubmit?.bootstrapServerBase?.custom_oauth_client_id);
  compareEquals('connectors.custom.oauth.bootstrap.noSecretMaskKey', false, oauthSubmit?.bootstrapServerBase?.hasCustomOauthMaskKey);
  compareEquals('connectors.custom.oauth.noRawSecretInEvents', false, JSON.stringify(oauthEvents).includes(':testClientSecret'));
}

function compareRemoteServerSubmit(prefix, flow, expected) {
  const expectedServerListItem = (expected.bootstrapEvent?.sseSummary?.serverListServers ?? []).find((server) => server?.name === expected.name);
  compareEquals(`${prefix}.name`, expected.name, flow?.name);
  compareEquals(`${prefix}.url`, expected.url, flow?.url);
  compareEquals(`${prefix}.oauth`, expected.oauth, flow?.oauth);
  compareEquals(`${prefix}.dialogClosed`, true, flow?.dialogClosed);
  compareEquals(`${prefix}.rowVisible`, true, flow?.rowVisible);
  compareEquals(`${prefix}.detailAction`, 'Review', flow?.detailAction?.text);
  compareEquals(`${prefix}.detailActionDisabled`, true, flow?.detailAction?.disabled);
  compareEquals(`${prefix}.postObserved`, true, flow?.postObserved);
  compareEquals(`${prefix}.listObserved`, true, flow?.listObserved);
  compareEquals(`${prefix}.bootstrapObserved`, true, flow?.bootstrapObserved);
  compareEquals(`${prefix}.connectorsListObserved`, true, flow?.connectorsListObserved);
  compareEquals(`${prefix}.postStatus`, 201, flow?.postStatus);
  compareEquals(`${prefix}.listStatus`, 200, flow?.listStatus);
  compareEquals(`${prefix}.bootstrapStatus`, 200, flow?.bootstrapStatus);
  compareEquals(`${prefix}.connectorsListStatus`, 200, flow?.connectorsListStatus);
  compareEquals(`${prefix}.bootstrapServerListItem.hidesClientId`, null, flow?.bootstrapServerListItem?.custom_oauth_client_id);
  compareEquals(`${prefix}.bootstrapServerListItem.noSecretMaskKey`, false, flow?.bootstrapServerListItem?.hasCustomOauthMaskKey);
  compareEquals(`${prefix}.bootstrapEvent.serverList.hidesClientId`, null, expectedServerListItem?.custom_oauth_client_id);
  compareEquals(`${prefix}.bootstrapEvent.serverList.noSecretMaskKey`, false, expectedServerListItem?.hasCustomOauthMaskKey);
  compareJson(`${prefix}.requestKeys`, expected.requestKeys, flow?.postRequestKeys);
  compareJson(`${prefix}.requestKeys.allowedOfficial`, [], (flow?.postRequestKeys ?? []).filter((key) => !officialRemoteServerCreateKeys.includes(key)));
  compareEquals(`${prefix}.postEvent.status`, 201, expected.postEvent?.status);
  compareJson(`${prefix}.postEvent.requestKeys`, expected.requestKeys, expected.postEvent?.requestBodyShape?.keys);
  compareEquals(`${prefix}.postEvent.name`, expected.name, expected.postEvent?.requestBody?.name);
  compareEquals(`${prefix}.postEvent.url`, expected.url, expected.postEvent?.requestBody?.url);
  compareEquals(`${prefix}.response.uuid`, true, typeof flow?.postResponseBody?.uuid === 'string' && flow.postResponseBody.uuid.length > 0);
  compareEquals(`${prefix}.response.name`, expected.name, flow?.postResponseBody?.name);
  compareEquals(`${prefix}.response.url`, expected.url, flow?.postResponseBody?.url);
  compareJson(`${prefix}.bootstrapEventNames`, [...officialMcpBootstrapStreamEventTypes], flow?.bootstrapEventNames);
  compareJson(`${prefix}.bootstrapEvent.eventNames`, [...officialMcpBootstrapStreamEventTypes], expected.bootstrapEvent?.eventNames);
  compareEquals(`${prefix}.bootstrapServerBase.name`, expected.name, flow?.bootstrapServerBase?.name);
  compareEquals(`${prefix}.bootstrapServerBase.url`, expected.url, flow?.bootstrapServerBase?.url);
  compareEquals(`${prefix}.connectorsList.status`, 200, expected.connectorsListEvent?.status);
  compareJson(`${prefix}.connectorsList.responseKeys`, ['connectors'], expected.connectorsListEvent?.responseBodyShape?.keys);
  compareEquals(`${prefix}.cleanupStatus`, 204, flow?.cleanupStatus);
  compareEquals(`${prefix}.cleanupObserved`, true, flow?.cleanupObserved);
  compareEquals(`${prefix}.cleanupListStatus`, 200, flow?.cleanupListStatus);
  compareEquals(`${prefix}.cleanupListContainsCreatedConnector`, false, flow?.cleanupListContainsCreatedConnector);
}

function checkSkills() {
  const flow = summary.interactions?.customizeSkills;
  compareEquals('skills.location', '/customize/skills', flow?.location);
  compareEquals('skills.heading', 'Skills', flow?.heading);
  compareEquals('skills.activeCustomizeLink', 'page', flow?.activeCustomizeLink);
  compareEquals('skills.categories.count', 3, flow?.initialCategories?.length);
  compareJson('skills.categories.labels', ['All', 'Development', 'Writing'], (flow?.initialCategories ?? []).map((item) => item.text));
  compareEquals('skills.search.query', 'Code review', flow?.searchState?.query);
  compareEquals('skills.createDialog.title', 'Create skill', flow?.dialogBeforeSubmit?.title);
  compareEquals('skills.skillName', 'Smoke research synthesis', flow?.skillName);
  compareEquals('skills.skillCategory', 'Research', flow?.skillCategory);
  compareEquals('skills.rowVisible', true, flow?.rowVisible);
  compareEquals('skills.afterDisableButton.text', 'Enable', flow?.afterDisableButton?.text);
  compareEquals('skills.afterEnableButton.text', 'Disable', flow?.afterEnableButton?.text);
  compareEquals('skills.createObserved', true, flow?.createObserved);
  compareEquals('skills.disableObserved', true, flow?.disableObserved);
  compareEquals('skills.enableObserved', true, flow?.enableObserved);
  compareJson('skills.createRequestKeys', sorted(officialSkillCreateKeys), flow?.createRequestKeys);
  compareJson('skills.disableRequestKeys', sorted(officialSkillUpdateKeys), flow?.disableRequestKeys);
  compareJson('skills.enableRequestKeys', sorted(officialSkillUpdateKeys), flow?.enableRequestKeys);
}

function checkNetworkAndSse() {
  compareAtLeast('network.records.count', network.length, 10);
  compareEquals('network.records.apiScoped', true, network.every((record) => /^\/(?:api|edge-api)\//.test(record.path ?? '')));
  compareEquals('network.records.localControlledPhases', true, network.every((record) => typeof record.phase === 'string' && record.phase.length > 0));
  compareEquals('network.records.noCredentialHeaders', true, network.every((record) => !record.requestHeaders && !record.responseHeaders));
  compareEquals(
    'network.customConnectorPost.present',
    true,
    network.some((record) => record.method === 'POST' && record.path?.endsWith('/mcp/remote_servers') && record.status === 201),
  );
  compareEquals(
    'network.customConnectorPost.count',
    2,
    network.filter((record) => record.phase === 'connectors-custom' && record.method === 'POST' && record.path?.endsWith('/mcp/remote_servers') && record.status === 201).length,
  );
  compareEquals(
    'network.customConnectorDelete.count',
    2,
    network.filter((record) => record.phase === 'connectors-custom' && record.method === 'DELETE' && /\/mcp\/remote_servers\/[^/?]+$/.test(record.path ?? '') && record.status === 204).length,
  );
  compareEquals(
    'network.customConnectorOauth.secretRedacted',
    true,
    network.some(
      (record) =>
        record.phase === 'connectors-custom' &&
        record.method === 'POST' &&
        record.requestBody?.name === 'Customize OAuth smoke connector' &&
        record.requestBody?.custom_oauth_client_secret === '[redacted-credential]' &&
        record.responseBody?.custom_oauth_client_secret_mask === '[redacted-credential]',
    ),
  );
  compareEquals(
    'network.connectorCreate.present',
    true,
    network.some((record) => record.method === 'POST' && record.path?.endsWith('/mcp/v2/connectors') && record.status === 201),
  );
  compareEquals(
    'network.skillCreate.present',
    true,
    network.some((record) => record.method === 'POST' && record.path?.endsWith('/skills') && record.status === 201),
  );
  compareEquals(
    'network.pluginCreate.present',
    true,
    network.some((record) => record.phase === 'plugins' && record.method === 'POST' && record.path?.endsWith('/plugins') && record.status === 201),
  );
  compareEquals(
    'network.pluginDisable.present',
    true,
    network.some((record) => record.phase === 'plugins' && record.method === 'PATCH' && record.requestBody?.status === 'disabled' && record.status === 200),
  );
  compareEquals(
    'network.pluginEnable.present',
    true,
    network.some((record) => record.phase === 'plugins' && record.method === 'PATCH' && record.requestBody?.status === 'enabled' && record.status === 200),
  );
  const standardSse = sse.filter((record) => record.flow === 'standard');
  const oauthSse = sse.filter((record) => record.flow === 'oauth');
  compareJson('sse.standard.bootstrapEventOrder', [...officialMcpBootstrapStreamEventTypes], standardSse.map((record) => record.type));
  compareJson('sse.oauth.bootstrapEventOrder', [...officialMcpBootstrapStreamEventTypes], oauthSse.map((record) => record.type));
  compareEquals(
    'sse.observedSource',
    true,
    sse.every((record) => /^projects-list-detail\.customizeConnectorsCustomConnector\.(standard|oauth)Submit\.bootstrapEventNames$/.test(record.observedSource ?? '')),
  );
  compareEquals(
    'sse.expectedProtocolSource',
    true,
    sse.every((record) => record.expectedProtocolSource === 'officialMcpBootstrapStreamEventTypes'),
  );
  compareJson(
    'layout.viewportMatrix.names',
    officialResponsiveViewportMatrix.map((viewport) => viewport.name),
    (layout.viewportMatrix ?? []).map((viewport) => viewport.name),
  );
}

function checkSourceGuards() {
  compareIncludes('smokeCustomize.usesProjectsSummary', smokeCustomizeSource, 'projects-list-detail');
  compareIncludes('smokeCustomize.singleTruthReason', smokeCustomizeSource, 'avoid duplicate browser-interaction truth sources');
  compareIncludes('smokeCustomize.protocolResponsiveMatrix', smokeCustomizeSource, 'officialResponsiveViewportMatrix');
  compareIncludes('smokeCustomize.protocolSseEvents', smokeCustomizeSource, 'officialMcpBootstrapStreamEventTypes');
  compareIncludes('smokeCustomize.protocolPluginCreateKeys', smokeCustomizeSource, 'officialPluginCreateKeys');
  compareIncludes('smokeCustomize.protocolPluginUpdateKeys', smokeCustomizeSource, 'officialPluginUpdateKeys');
  compareIncludes('smokeCustomize.stagingPublisher', smokeCustomizeSource, 'publishCustomizeEvidence');
  compareIncludes('smokeCustomize.atomicStagingRename', smokeCustomizeSource, 'rename(customizeStagingDir, customizeActionDir)');
  compareEquals(
    'smokeCustomize.noDirectChromeLauncher',
    false,
    smokeCustomizeSource.includes('launchChrome') || smokeCustomizeSource.includes('chrome-launcher'),
  );
}

async function readJson(filePath) {
  return JSON.parse(await readText(filePath));
}

async function readText(filePath) {
  return readFile(filePath, 'utf8');
}

async function readNdjson(filePath) {
  const text = await readText(filePath);
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));
}

function compareDirectoryActionLabel(name, action, title, actual) {
  compareEquals(name, `${action} ${title}`, actual);
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: Object.is(expected, actual), expected, actual });
}

function compareJson(name, expected, actual) {
  const expectedText = JSON.stringify(expected);
  const actualText = JSON.stringify(actual);
  checks.push({ name, ok: expectedText === actualText, expected, actual });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, expected: `>= ${minimum}`, actual });
}

function compareIncludes(name, haystack, needle) {
  checks.push({ name, ok: String(haystack ?? '').includes(needle), expected: needle, actual: String(haystack ?? '').slice(0, 500) });
}

function normalizedText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function sorted(values) {
  return [...values].sort();
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
