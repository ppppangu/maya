import { spawn } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { officialMcpBootstrapStreamEventTypes, officialResponsiveViewportMatrix } from '../projects/claude-protocol/src/official.ts';
import { sanitizeEvidencePayload } from './evidence-sanitizers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const actionsRoot = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions');
const projectsActionDir = path.join(actionsRoot, 'projects-list-detail');
const customizeActionDir = path.join(actionsRoot, 'customize-surface');
const projectsSummaryPath = path.join(projectsActionDir, 'browser-smoke-summary.json');
const customizeSummaryPath = path.join(customizeActionDir, 'browser-smoke-summary.json');

const requiredInteractionNames = [
  'customizeOverview',
  'customizePluginsLifecycle',
  'customizeSidePanelPlugins',
  'customizeConnectorsDirectoryConnector',
  'customizeConnectorsCustomConnector',
  'customizeSkills',
];

const args = new Set(process.argv.slice(2));
const reuseProjectsSmoke =
  args.has('--reuse-projects-smoke') || process.env.CUSTOMIZE_BROWSER_REUSE_PROJECTS_SMOKE === '1';

if (!reuseProjectsSmoke) {
  await runPnpmScript('smoke:projects');
}

const projectsSummary = await readJson(projectsSummaryPath);
assert(projectsSummary?.ok === true, 'projects-list-detail browser smoke summary must be ok');
assert(projectsSummary?.source === 'local-controlled-projects-browser-smoke', 'projects-list-detail summary must be local browser smoke');
assert(typeof projectsSummary?.runId === 'string' && projectsSummary.runId.length > 0, 'projects-list-detail summary must have a runId');

for (const name of requiredInteractionNames) {
  assert(projectsSummary.interactions?.[name], `projects-list-detail summary is missing ${name}`);
}

const generatedAt = new Date().toISOString();
const customizeSummary = buildCustomizeSummary(projectsSummary, generatedAt);
const networkRecords = buildNetworkRecords(customizeSummary);
const sseRecords = buildSseRecords(customizeSummary);
const customizeStagingDir = path.join(workspace, '.tmp', `customize-surface-${projectsSummary.runId}`);

assert(networkRecords.length > 0, 'customize-surface network evidence must be non-empty');
assert(sseRecords.length > 0, 'customize-surface SSE evidence must be non-empty');

await publishCustomizeEvidence(customizeSummary, generatedAt, networkRecords, sseRecords);

console.log(
  JSON.stringify(
    {
      ok: true,
      actionId: 'customize-surface',
      reusedProjectsSmoke: reuseProjectsSmoke,
      sourceProjectsSmokeRunId: projectsSummary.runId,
      networkRecords: networkRecords.length,
      sseRecords: sseRecords.length,
      summaryPath: relativePath(customizeSummaryPath),
    },
    null,
    2,
  ),
);

async function publishCustomizeEvidence(summary, generatedAt, networkRecords, sseRecords) {
  await rm(customizeStagingDir, { recursive: true, force: true });
  await mkdir(customizeStagingDir, { recursive: true });

  try {
    await writeJson(path.join(customizeStagingDir, 'action.json'), buildAction(summary, generatedAt));
    await writeJson(path.join(customizeStagingDir, 'dom.json'), buildDomSummary(summary));
    await writeJson(path.join(customizeStagingDir, 'layout.json'), buildLayoutSummary(summary));
    await writeNdjson(path.join(customizeStagingDir, 'network.ndjson'), networkRecords);
    await writeNdjson(path.join(customizeStagingDir, 'sse.ndjson'), sseRecords);
    await writeFile(path.join(customizeStagingDir, 'notes.md'), buildNotes(summary, networkRecords, sseRecords), 'utf8');
    await writeJson(path.join(customizeStagingDir, 'browser-smoke-summary.json'), summary);
    await rm(customizeActionDir, { recursive: true, force: true });
    await rename(customizeStagingDir, customizeActionDir);
  } catch (error) {
    await rm(customizeStagingDir, { recursive: true, force: true });
    throw error;
  }
}

function buildCustomizeSummary(projectsSummary, generatedAt) {
  const interactions = Object.fromEntries(
    requiredInteractionNames.map((name) => [name, projectsSummary.interactions[name]]),
  );
  const projectViewportMatrix = projectsSummary.interactions?.projectViewportMatrix ?? {};

  return {
    ok: true,
    runId: `customize-${projectsSummary.runId}`,
    source: 'local-controlled-customize-surface',
    generatedAt,
    routes: ['/customize', '/customize/connectors', '/customize/skills'],
    excludedRoutes: ['/code', '/design', '/customize/plugins'],
    derivedFrom: {
      actionId: 'projects-list-detail',
      source: projectsSummary.source,
      runId: projectsSummary.runId,
      summaryPath: relativePath(projectsSummaryPath),
      reuseMode: reuseProjectsSmoke ? 'existing-projects-smoke-summary' : 'fresh-projects-smoke-run',
      reason: 'Customize interactions are walked once by smoke-projects-browser.mjs and extracted here to avoid duplicate browser-interaction truth sources.',
    },
    protocolSource: {
      package: '@maya/assistant-protocol',
      connectorCreateKeys: 'officialConnectorCreateKeys',
      connectorUpdateKeys: 'officialConnectorUpdateKeys',
      skillCreateKeys: 'officialSkillCreateKeys',
      skillUpdateKeys: 'officialSkillUpdateKeys',
      pluginCreateKeys: 'officialPluginCreateKeys',
      pluginUpdateKeys: 'officialPluginUpdateKeys',
      remoteServerCreateKeys: 'officialRemoteServerCreateKeys',
      mcpBootstrapStreamEventTypes: 'officialMcpBootstrapStreamEventTypes',
      responsiveViewportMatrix: 'officialResponsiveViewportMatrix',
    },
    viewportMatrix: officialResponsiveViewportMatrix,
    projectViewportMatrixNames: Object.keys(projectViewportMatrix),
    interactions,
    safety: {
      credentialValuesPersisted: false,
      browserProfileDataPersisted: false,
      controlledPromptOrResponseMayBePersisted: true,
      omittedCredentialHeaderNames: [],
    },
  };
}

function buildAction(summary, generatedAt) {
  return {
    id: 'customize-surface',
    surface: 'customize',
    route: '/customize,/customize/connectors,/customize/skills',
    action: 'extract standalone Customize overview, plugins, connectors, skills, and shared directory browser evidence',
    createdAt: generatedAt,
    source: summary.source,
    viewportMatrix: officialResponsiveViewportMatrix.map(({ width, height }) => ({ width, height })),
    safety: summary.safety,
    browserSmokeRunId: summary.runId,
    derivedFromProjectsBrowserSmokeRunId: summary.derivedFrom.runId,
    notes:
      'Standalone Customize surface evidence extracted from the single Projects browser smoke walker to avoid duplicate interaction truth sources.',
  };
}

function buildDomSummary(summary) {
  const overview = summary.interactions.customizeOverview;
  const pluginsLifecycle = summary.interactions.customizePluginsLifecycle;
  const sidePanel = summary.interactions.customizeSidePanelPlugins;
  const connectorDirectory = summary.interactions.customizeConnectorsDirectoryConnector;
  const customConnector = summary.interactions.customizeConnectorsCustomConnector;
  const skills = summary.interactions.customizeSkills;

  return {
    source: summary.source,
    routes: summary.routes,
    excludedRoutes: summary.excludedRoutes,
    overview: {
      location: overview.location,
      panelHeading: overview.initial?.panelHeading,
      panelLinks: overview.initial?.panelLinks,
      personalPlugins: overview.initial?.personalPlugins,
      actionRows: overview.initial?.actionRows,
      connectAppsNavigation: overview.connectAppsNavigation,
      createSkillsNavigation: overview.createSkillsNavigation,
      pluginDirectoryEntrypoints: {
        mainBrowsePlugins: summarizeDirectoryOpen(overview.mainBrowsePlugins),
        sideBrowsePlugins: summarizeDirectoryOpen(overview.sideBrowsePlugins),
        addPlugin: summarizeDirectoryOpen(overview.addPlugin),
      },
    },
    sidePanelPlugins: {
      connectors: summarizeSidePanelRoute(sidePanel.connectors),
      skills: summarizeSidePanelRoute(sidePanel.skills),
    },
    plugins: {
      lifecycle: {
        location: pluginsLifecycle.location,
        sourceInteractionPath: pluginsLifecycle.sourceInteractionPath,
        opener: pluginsLifecycle.opener,
        dialogTitle: pluginsLifecycle.dialogTitle,
        selectedSection: pluginsLifecycle.selectedSection,
        selectedCategoryTab: pluginsLifecycle.selectedCategoryTab,
        sections: pluginsLifecycle.sections,
        cardTitle: pluginsLifecycle.cardTitle,
        provider: pluginsLifecycle.provider,
        beforeButton: pluginsLifecycle.beforeButton,
        afterInstallButton: pluginsLifecycle.afterInstallButton,
        afterRemoveButton: pluginsLifecycle.afterRemoveButton,
        afterReinstallButton: pluginsLifecycle.afterReinstallButton,
        afterCleanupButton: pluginsLifecycle.afterCleanupButton,
        closed: pluginsLifecycle.closed,
      },
    },
    connectors: {
      directory: {
        location: connectorDirectory.location,
        addButton: connectorDirectory.addButton,
        addMenuItems: connectorDirectory.addMenuItems,
        dialogTitle: connectorDirectory.dialogTitle,
        initialGridLabel: connectorDirectory.initialGridLabel,
        sections: connectorDirectory.sections,
        cardTitle: connectorDirectory.cardTitle,
        provider: connectorDirectory.provider,
        beforeButton: connectorDirectory.beforeButton,
        afterInstallButton: connectorDirectory.afterInstallButton,
        afterRemoveButton: connectorDirectory.afterRemoveButton,
        rowVisible: connectorDirectory.rowVisible,
        rowText: connectorDirectory.rowText,
        detailAction: connectorDirectory.detailAction,
      },
      customConnector: {
        location: customConnector.location,
        addButton: customConnector.addButton,
        addMenuItems: customConnector.addMenuItems,
        initialDialog: customConnector.initialDialog,
        collapsedDialog: customConnector.collapsedDialog,
        reexpandedDialog: customConnector.reexpandedDialog,
        invalidUrlState: customConnector.invalidUrlState,
        validDialog: customConnector.validDialog,
        validationState: customConnector.validationState,
        advancedStates: customConnector.advancedStates,
        cancelState: customConnector.cancelState,
        escapeState: customConnector.escapeState,
        connectorName: customConnector.connectorName,
        connectorUrl: customConnector.connectorUrl,
        rowVisible: customConnector.rowVisible,
        rowText: customConnector.rowText,
        detailAction: customConnector.detailAction,
        standardSubmit: summarizeRemoteServerSubmit(customConnector.standardSubmit),
        oauthSubmit: summarizeRemoteServerSubmit(customConnector.oauthSubmit),
      },
    },
    skills: {
      location: skills.location,
      heading: skills.heading,
      activeCustomizeLink: skills.activeCustomizeLink,
      initialCategories: skills.initialCategories,
      searchState: skills.searchState,
      dialogBeforeSubmit: skills.dialogBeforeSubmit,
      skillName: skills.skillName,
      skillCategory: skills.skillCategory,
      rowVisible: skills.rowVisible,
      rowText: skills.rowText,
      afterDisableButton: skills.afterDisableButton,
      afterEnableButton: skills.afterEnableButton,
    },
  };
}

function buildLayoutSummary(summary) {
  return {
    source: summary.source,
    routeCoverage: summary.routes.map((route) => ({
      route,
      coveredByInteraction: route === '/customize'
        ? 'customizeOverview'
        : route === '/customize/connectors'
          ? 'customizeConnectorsDirectoryConnector/customizeConnectorsCustomConnector'
          : 'customizeSkills',
    })),
    viewportMatrix: officialResponsiveViewportMatrix.map((viewport) => ({
      ...viewport,
      projectSmokeViewportMatrixPresent: summary.projectViewportMatrixNames.includes(viewport.name),
      horizontalOverflowGuard: 'inherited-from-projects-browser-smoke-projectViewportMatrix',
    })),
    directoryModal: {
      sections: summary.interactions.customizeConnectorsDirectoryConnector.sections,
      pluginEntrypoints: ['overview-main', 'overview-side', 'overview-add', 'connectors-side', 'skills-side'],
      pluginLifecycle: 'customizePluginsLifecycle',
    },
  };
}

function buildNetworkRecords(summary) {
  const flows = [
    ['overview', summary.interactions.customizeOverview],
    ['plugins', summary.interactions.customizePluginsLifecycle],
    ['side-panel-connectors', summary.interactions.customizeSidePanelPlugins.connectors],
    ['side-panel-skills', summary.interactions.customizeSidePanelPlugins.skills],
    ['connectors-directory', summary.interactions.customizeConnectorsDirectoryConnector],
    ['connectors-custom', summary.interactions.customizeConnectorsCustomConnector],
    ['skills', summary.interactions.customizeSkills],
  ];

  let step = 0;
  return flows.flatMap(([phase, flow]) => {
    const events = Array.isArray(flow?.fetchEvents) ? flow.fetchEvents : [];
    return events
      .filter((event) => typeof event?.method === 'string' && typeof event?.path === 'string' && /^\/(?:api|edge-api)\//.test(event.path))
      .map((event) => sanitizeNetworkEvent(event, phase, ++step));
  });
}

function sanitizeNetworkEvent(event, phase, step) {
  const record = {
    step,
    phase,
    method: event.method,
    path: event.path,
    status: event.status,
    contentType: event.contentType ?? event.mimeType ?? null,
    requestBodyShape: event.requestBodyShape ?? summarizeBodyShape(event.requestBody),
    responseBodyShape: event.responseBodyShape ?? summarizeBodyShape(event.responseBody),
    requestBody: sanitizeEvidencePayload(event.requestBody),
    responseBody: sanitizeEvidencePayload(event.responseBody),
    eventNames: Array.isArray(event.eventNames) ? event.eventNames : undefined,
    sseSummary: event.sseSummary ? sanitizeEvidencePayload(event.sseSummary) : undefined,
    omittedCredentialHeaderNames: [],
  };

  for (const key of Object.keys(record)) {
    if (record[key] === undefined) delete record[key];
  }
  return record;
}

function buildSseRecords(summary) {
  const customConnector = summary.interactions.customizeConnectorsCustomConnector;
  const flows = [
    ['standard', customConnector.standardSubmit?.bootstrapEventNames ?? customConnector.bootstrapEventNames ?? []],
    ['oauth', customConnector.oauthSubmit?.bootstrapEventNames ?? []],
  ];
  for (const [name, eventNames] of flows) {
    assert(eventNames.length > 0, `customize-surface requires observed ${name} custom connector bootstrap SSE events`);
  }
  return flows.flatMap(([flow, eventNames]) =>
    eventNames.map((type, index) => ({
      type,
      index,
      flow,
      phase: 'customize-connectors-custom-bootstrap',
      observedSource: `projects-list-detail.customizeConnectorsCustomConnector.${flow}Submit.bootstrapEventNames`,
      expectedProtocolSource: 'officialMcpBootstrapStreamEventTypes',
    })),
  );
}

function buildNotes(summary, networkRecords, sseRecords) {
  return `# customize-surface

- Routes: ${summary.routes.join(', ')}
- Excluded routes: ${summary.excludedRoutes.join(', ')}
- Source: local localhost-controlled evidence extracted from \`${summary.derivedFrom.summaryPath}\`.
- Projects browser smoke run id: ${summary.derivedFrom.runId}
- Customize browser smoke run id: ${summary.runId}
- Single truth source: Customize interactions are walked by the single Projects browser smoke walker \`smoke-projects-browser.mjs\` and extracted here so Tasks for Customize can verify independently without duplicating browser interaction logic.
- Network records: ${networkRecords.length}
- SSE records: ${sseRecords.length}
- Covered UI: Customize overview action rows, Skills/Connectors nav, Personal plugins, Plugins Directory entrypoints, Plugins Directory Carta investors install/disable/enable/cleanup, Connectors Directory Slack install/connect/remove, Add custom connector validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/readback/cleanup, and Skills search/create/disable/enable.
- Protocol source: request keys and MCP bootstrap event order are verified against \`@maya/assistant-protocol\` exports.
- Credential values: not persisted.
- Browser profile/session storage: not used or persisted.
`;
}

function summarizeDirectoryOpen(flow) {
  return {
    opener: flow?.opener,
    opened: {
      present: flow?.opened?.present,
      title: flow?.opened?.title,
      selectedSection: flow?.opened?.selectedSection,
      selectedCategoryTab: flow?.opened?.selectedCategoryTab,
      sections: flow?.opened?.sections,
      cards: (flow?.opened?.cards ?? []).map((card) => ({
        title: card.title,
        provider: card.provider,
        button: card.button,
      })),
    },
  };
}

function summarizeSidePanelRoute(route) {
  return {
    location: route?.location,
    heading: route?.heading,
    activeCustomizeLink: route?.activeCustomizeLink,
    personalPlugins: route?.personalPlugins,
    browsePlugins: summarizeDirectoryOpen(route?.browsePlugins),
    addPlugin: summarizeDirectoryOpen(route?.addPlugin),
  };
}

function summarizeRemoteServerSubmit(flow) {
  if (!flow) return null;
  return {
    name: flow.name,
    url: flow.url,
    oauth: flow.oauth,
    eventStartIndex: flow.eventStartIndex,
    eventCount: flow.eventCount,
    dialogClosed: flow.dialogClosed,
    rowVisible: flow.rowVisible,
    rowText: flow.rowText,
    detailAction: flow.detailAction,
    postObserved: flow.postObserved,
    listObserved: flow.listObserved,
    bootstrapObserved: flow.bootstrapObserved,
    connectorsListObserved: flow.connectorsListObserved,
    postStatus: flow.postStatus,
    listStatus: flow.listStatus,
    bootstrapStatus: flow.bootstrapStatus,
    connectorsListStatus: flow.connectorsListStatus,
    postRequestKeys: flow.postRequestKeys,
    postResponseKeys: flow.postResponseKeys,
    listResponseShape: flow.listResponseShape,
    listItem: flow.listItem
      ? {
          custom_oauth_client_id: flow.listItem.custom_oauth_client_id ?? null,
          custom_oauth_client_secret_mask: flow.listItem.custom_oauth_client_secret_mask ?? null,
          has_custom_oauth_credentials: flow.listItem.has_custom_oauth_credentials ?? null,
        }
      : null,
    bootstrapEventNames: flow.bootstrapEventNames,
    bootstrapServerListItem: flow.bootstrapServerListItem
      ? {
          custom_oauth_client_id: flow.bootstrapServerListItem.custom_oauth_client_id ?? null,
          hasCustomOauthMaskKey: flow.bootstrapServerListItem.hasCustomOauthMaskKey,
        }
      : null,
    bootstrapServerBase: flow.bootstrapServerBase
        ? {
          custom_oauth_client_id: flow.bootstrapServerBase.custom_oauth_client_id ?? null,
          hasCustomOauthMaskKey: flow.bootstrapServerBase.hasCustomOauthMaskKey,
        }
      : null,
    cleanupStatus: flow.cleanupStatus,
    cleanupObserved: flow.cleanupObserved,
    cleanupListStatus: flow.cleanupListStatus,
    cleanupListContainsCreatedConnector: flow.cleanupListContainsCreatedConnector,
  };
}

function summarizeBodyShape(value) {
  if (value === undefined) return null;
  if (value === null) return { type: 'null' };
  if (Array.isArray(value)) {
    return {
      type: 'array',
      length: value.length,
      itemKeys: Array.from(new Set(value.flatMap((item) => (item && typeof item === 'object' && !Array.isArray(item) ? Object.keys(item) : [])))).sort(),
    };
  }
  if (typeof value === 'object') {
    return {
      type: 'object',
      keys: Object.keys(value).sort(),
    };
  }
  return { type: typeof value };
}

async function runPnpmScript(script) {
  await new Promise((resolve, reject) => {
    const child = spawn('pnpm', [script], {
      cwd: workspace,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: process.env,
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`pnpm ${script} exited with code ${code}`));
    });
  });
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function writeNdjson(filePath, records) {
  await writeFile(filePath, records.map((record) => JSON.stringify(record)).join('\n') + '\n', 'utf8');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
