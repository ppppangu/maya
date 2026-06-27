import { spawn } from 'node:child_process';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  officialResponsiveViewportMatrix,
  officialSettingsSectionHashes,
  officialSettingsSectionRoutes,
} from '../projects/claude-protocol/src/official.ts';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runId = Date.now().toString(36);
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const backendPort = Number(process.env.SETTINGS_BROWSER_BACKEND_PORT ?? (await findAvailablePort(8998)));
const webPort = Number(process.env.SETTINGS_BROWSER_WEB_PORT ?? (await findAvailablePort(5198)));
const cdpPort = Number(process.env.SETTINGS_BROWSER_CDP_PORT ?? (await findAvailablePort(9348)));
const cdpCommandTimeoutMs = Number(process.env.SETTINGS_BROWSER_CDP_TIMEOUT_MS ?? 180000);
const viewport = {
  width: Number(process.env.SETTINGS_BROWSER_VIEWPORT_WIDTH ?? 1707),
  height: Number(process.env.SETTINGS_BROWSER_VIEWPORT_HEIGHT ?? 876),
};
const viewportMatrixViewports = officialResponsiveViewportMatrix;
const tempStorePath = path.join(workspace, '.tmp', `settings-browser-smoke-${runId}.json`);
const chromeProfileDir = path.join(workspace, '.tmp', `chrome-settings-smoke-${runId}`);
const captureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'settings-visual');
const actionPath = path.join(captureDir, 'action.json');
const domPath = path.join(captureDir, 'dom.json');
const layoutPath = path.join(captureDir, 'layout.json');
const networkPath = path.join(captureDir, 'network.ndjson');
const notesPath = path.join(captureDir, 'notes.md');
const screenshotPath = path.join(captureDir, 'screenshot.png');
const ssePath = path.join(captureDir, 'sse.ndjson');
const summaryPath = path.join(captureDir, 'browser-smoke-summary.json');

const children = [];

try {
  await mkdir(path.dirname(tempStorePath), { recursive: true });
  await mkdir(chromeProfileDir, { recursive: true });
  await mkdir(captureDir, { recursive: true });

  const backend = startBackend();
  children.push(backend);
  await waitForHttp(`http://127.0.0.1:${backendPort}/health`, 15000);

  const web = startWeb();
  children.push(web);
  await waitForHttp(`http://127.0.0.1:${webPort}/customize`, 20000);

  const chromePath = await findChromePath();
  const chrome = startChrome(chromePath);
  children.push(chrome);

  const wsUrl = await waitForChromeBrowserWebSocket();
  const cdp = await connectCdp(wsUrl);
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    const networkRecorder = await createNetworkRecorder(cdp, sessionId);
    const sections = officialSettingsSectionHashes;
    const sectionRoutes = officialSettingsSectionRoutes;
    const metrics = {};

    await setViewport(cdp, sessionId, viewport);
    networkRecorder.setContext({ phase: 'settings-route-lifecycle', section: 'general', route: sectionRoutes.general });
    const routeLifecycle = await captureSettingsRouteLifecycle(cdp, sessionId);
    for (const [name, hashSection] of Object.entries(sections)) {
      networkRecorder.setContext({ phase: 'primary-section', section: name, route: sectionRoutes[name] });
      await navigateAndWait(cdp, sessionId, settingsUrl(hashSection), '.aui-settings-dialog');
      const sectionMetrics = await captureSettingsMetrics(cdp, sessionId, name);
      if (['general', 'account', 'privacy', 'billing', 'usage', 'capabilities', 'skills', 'connectors', 'plugins', 'developer', 'experience'].includes(name)) {
        sectionMetrics.interactions = await captureSettingsInteractions(cdp, sessionId, name);
      }
      metrics[name] = sectionMetrics;
    }
    networkRecorder.setContext({ phase: 'settings-nav-click-sequence', section: 'all', route: sectionRoutes.general });
    const navClickSequence = await captureSettingsNavClickSequence(cdp, sessionId);
    networkRecorder.setContext({ phase: 'settings-customize-nav-links', section: 'all', route: sectionRoutes.general });
    const customizeNavLinks = await captureSettingsCustomizeNavLinks(cdp, sessionId);
    const viewportMatrix = await captureSettingsViewportMatrix(cdp, sessionId, sections, networkRecorder);
    networkRecorder.setContext({ phase: 'settings-screenshot', section: 'general', route: sectionRoutes.general });
    await navigateAndWait(cdp, sessionId, settingsUrl(sections.general), '.aui-settings-dialog');
    await captureCdpScreenshot(cdp, sessionId, screenshotPath);
    const network = await networkRecorder.flush();

    const summary = {
      ok: true,
      source: 'local-controlled-settings-browser-smoke',
      renderedRoutes: Object.values(sectionRoutes),
      viewport,
      routeLifecycle,
      navClickSequence,
      customizeNavLinks,
      settingsSidebarStructure: summarizeSettingsSidebarStructure(metrics, customizeNavLinks),
      viewportMatrix,
      metrics,
      network,
      networkBySection: summarizeNetworkBySection(network),
      screenshot: {
        path: relativePath(screenshotPath),
        route: sectionRoutes.general,
        viewport,
        source: 'local-controlled-settings-browser-smoke',
        origin: 'local-localhost-controlled',
        officialClaudeAi: false,
      },
      evidenceSafety: {
        persistedCookies: false,
        persistedTokens: false,
        persistedBrowserProfile: false,
        chromeProfileDirPersisted: false,
        screenshotIsLocalControlled: true,
      },
    };

    await writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
    await writeSettingsActionEvidence(summary);
    networkRecorder.dispose();
    console.log(JSON.stringify({ ok: true, summaryPath: relativePath(summaryPath), sections: Object.keys(metrics) }, null, 2));
  } finally {
    await cdp.close();
  }
} finally {
  for (const child of children.reverse()) {
    await killProcessTree(child);
  }
  await sleep(1000);
  await rm(tempStorePath, { force: true });
  await rmWithRetry(chromeProfileDir, { recursive: true, force: true });
}

async function setViewport(cdp, sessionId, targetViewport) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: targetViewport.width,
    height: targetViewport.height,
    deviceScaleFactor: 1,
    mobile: targetViewport.width <= 520,
  }, sessionId);
}

async function captureSettingsViewportMatrix(cdp, sessionId, sections, networkRecorder) {
  const matrix = {};
  for (const targetViewport of viewportMatrixViewports) {
    await setViewport(cdp, sessionId, targetViewport);
    matrix[targetViewport.name] = {
      viewport: targetViewport,
      sections: {},
    };

    for (const [sectionName, hashSection] of Object.entries(sections)) {
      networkRecorder.setContext({
        phase: 'viewport-matrix',
        section: sectionName,
        route: officialSettingsSectionRoutes[sectionName],
        viewport: targetViewport.name,
      });
      await navigateAndWait(cdp, sessionId, settingsUrl(hashSection), '.aui-settings-dialog');
      matrix[targetViewport.name].sections[sectionName] = await captureSettingsViewportLayout(cdp, sessionId, sectionName);
    }
  }
  await setViewport(cdp, sessionId, viewport);
  return matrix;
}

async function captureCdpScreenshot(cdp, sessionId, targetPath) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true }, sessionId);
  await writeFile(targetPath, Buffer.from(data, 'base64'));
}

async function captureSettingsRouteLifecycle(cdp, sessionId) {
  const entries = [
    { key: 'settingsGeneralPath', url: `http://127.0.0.1:${webPort}/settings/general` },
    { key: 'rootSettingsHash', url: `http://127.0.0.1:${webPort}/#settings/${officialSettingsSectionHashes.general}` },
    { key: 'settingsTrailingSlash', url: `http://127.0.0.1:${webPort}/settings/` },
    { key: 'settingsUnknownDeepPath', url: `http://127.0.0.1:${webPort}/settings/unknown/deep` },
    { key: 'legacyCustomizeHash', url: `http://127.0.0.1:${webPort}/customize#settings/${officialSettingsSectionHashes.general}` },
  ];
  const results = {};

  for (const entry of entries) {
    await navigateAndWait(cdp, sessionId, entry.url, '.aui-settings-dialog');
    await waitFor(
      async () =>
        evaluate(
          cdp,
          sessionId,
          `location.pathname === '/new' && location.hash === '#settings/${officialSettingsSectionHashes.general}' && Boolean(document.querySelector('.aui-settings-dialog'))`,
        ),
      `${entry.key} canonicalizes to /new#settings/general`,
    );
    results[entry.key] = await evaluate(cdp, sessionId, `
      (() => ({
        pathname: location.pathname,
        hash: location.hash,
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        activeNavText: Array.from(document.querySelectorAll('.aui-settings-nav [aria-current="page"]'))[0]?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
      }))()
    `);
  }

  return results;
}

async function writeSettingsActionEvidence(summary) {
  const action = {
    id: 'settings-visual',
    surface: 'settings',
    route: summary.renderedRoutes.join(','),
    action: 'render Settings sections and capture responsive visual/control metrics',
    createdAt: new Date().toISOString(),
    source: summary.source,
    viewport,
    routeLifecycle: summary.routeLifecycle,
    settingsSidebarStructure: summary.settingsSidebarStructure,
    viewportMatrix: viewportMatrixViewports.map(({ width, height }) => ({ width, height })),
    screenshot: summary.screenshot,
    safety: {
      credentialValuesPersisted: false,
      browserProfileDataPersisted: false,
      controlledPromptOrResponseMayBePersisted: false,
      omittedCredentialHeaderNames: [],
    },
    notes: 'Controlled local Settings visual browser smoke capture.',
  };
  const dom = {
    source: summary.source,
    renderedRoutes: summary.renderedRoutes,
    settingsSidebarStructure: summary.settingsSidebarStructure,
    sections: Object.fromEntries(
      Object.entries(summary.metrics).map(([name, metrics]) => [
        name,
        {
          activeSection: metrics.activeSection,
          navButtons: metrics.navButtons,
          headings: metrics.headings,
          keyElements: metrics.keyElements,
          visibleTextIncludes: metrics.visibleTextIncludes,
        },
      ]),
    ),
  };
  const layout = {
    source: summary.source,
    viewport: summary.viewport,
    viewportMatrix: summary.viewportMatrix,
    settingsSidebarStructure: summary.settingsSidebarStructure,
    metrics: Object.fromEntries(
      Object.entries(summary.metrics).map(([name, metrics]) => [
        name,
        {
          dialog: metrics.dialog,
          sidebar: metrics.sidebar,
          search: metrics.search,
          searchInput: metrics.searchInput,
          closeButton: metrics.closeButton,
          activeSection: metrics.activeSection,
          headings: metrics.headings,
          keyElements: metrics.keyElements,
        },
      ]),
    ),
  };
  const notes = [
    '# settings-visual',
    '',
    '- Captures Settings dialog visual parity metrics for General, Account, Privacy, Billing, Usage, Capabilities, Connectors, Claude Code, and Claude in Chrome.',
    '- Includes responsive viewport matrix for 1440x900, 1280x720, 900x1100, and 390x844.',
    '- Includes per-section interactive-control rect/name/aria snapshots in the viewport matrix.',
    '- `screenshot.png` is local localhost-controlled Settings smoke evidence captured at `/new#settings/general`; it is not an official `claude.ai` screenshot.',
    '- Includes Settings search result/no-result/Enter-selection/Escape-clear behavior that keeps the dialog open plus real click-selection hit-point mouse-event behavior with hit-test/click-layer guards, full Settings left-nav hit-point click sequence across the current official Settings group plus exact Settings/Customize nav geometry/style state including nav group label geometry/style state and named entry button geometry/style state, Customize Skills/Connectors/Plugins entry navigation plus Skills Add and Plugins Add navigation into the standalone Customize surfaces plus Settings search selection into Customize Skills/Connectors/Plugins, Settings search shell/input exact geometry/style state, Settings dialog/sidebar/close exact geometry/style state, Settings active content section exact geometry/style state, Settings section heading exact geometry/style state, Settings key element exact geometry/style state, left-nav before/hover/focus geometry/style state, action receipt dialogs plus action-row, Done, Close, Privacy Export data, Privacy Memory preferences, Connectors Open navigation, and Developer classify switch hit-point mouse-event clicks with hit-test/click-layer guards for General, Account active-session, Privacy export/shared-chat/memory-navigation, Usage credits visual switch/help links, Capabilities, Connectors navigation, and Developer Delete/Manage/classify actions, plus Settings action receipt Done before/hover/focus state, Privacy Export data button exact geometry/style state, Privacy Shared chats button exact geometry/style state, Privacy Memory preferences button exact geometry/style state, Account Active sessions More button exact geometry/style state, Account Active sessions `Terminate`/`Log out` menu geometry/style state, Settings Close lifecycle before/hover/focus state and Escape close lifecycle checks that clear `/new#settings/...` back to `/new`.',
    '- `pnpm verify:settings-surface` compares this visual smoke evidence plus Settings action evidence against official Settings evidence 060, 066, 067, 068, and 069; the current suite checks 31830 DOM, rect/style, hover/focus/search including Skills Add and Plugins Add navigation into standalone Customize surfaces plus Settings search selection into Customize Skills/Connectors/Plugins, full Settings left-nav hit-point click sequence across the current official Settings group plus exact Settings/Customize nav geometry/style state including nav group label geometry/style state, a structured sidebar summary and source-level guard proving zero left-nav `Customize` buttons, one non-clickable `Customize` group-label `div`, and exactly three named Customize entries (`Skills`, `Connectors`, `Plugins`) whose button DOM `href` is null while standalone route targets are recorded separately as `targetHref`, Settings search shell/input exact geometry/style state, Settings dialog/sidebar/close exact geometry/style state, Settings active content section exact geometry/style state, Settings section heading exact geometry/style state, Settings key element exact geometry/style state, left-nav before/hover/focus geometry/style state, Settings action receipt Done before/hover/focus state, Privacy Export data button exact geometry/style state, Privacy Shared chats button exact geometry/style state, Privacy Memory preferences button exact geometry/style state, Usage help links/switch exact geometry/style state, Account Active sessions More button exact geometry/style state, Account Active sessions `Terminate`/`Log out` menu geometry/style state, Settings Close lifecycle before/hover/focus state, Developer classify switch before/hover/focus state, Developer classify switch exact geometry/style state, Developer Delete/Manage row hover state, Developer Delete/Manage row exact geometry/style state, Developer code select before/hover/focus visual state, Developer code select exact geometry/style state, action receipt dialogs with visible action-row hit-point/raw-hit guards, all Settings hit-point coordinate visibility, close lifecycle, auxiliary-panel, responsive viewport-matrix, exact Settings viewport matrix layout anchors, interactive-control, action, source-level Settings hash routing including all official forward/reverse section mappings and UI navigation/search metadata official-key guards plus exact navigation order guards and Settings search index order/limit/keyboard guards, exact Settings update/action DTOs including selected_model rejection/model-effort/app_start readback, General malformed theme/top-level-field/action-field rejection, Privacy unknown settings/notification-channel field rejection, notification validation/channels readback, Billing consumer pricing validation, Capabilities MCP bootstrap search filtering, Claude Code user-settings/app_start readback, and Claude in Chrome experience `experiences[]` plus `rules.placements` response-shape readback, policy select option/order/change-event evidence, Developer code select option/order/change-event evidence, `official-live-settings-cloudflare-blocked` shape-only evidence for the current in-app browser official `/settings` Cloudflare/login-gate boundary without credential/body persistence or unsafe account boundary paths, `official-live-settings-chrome-authenticated-2026-06-23` Chrome authenticated Settings route/hash modal/network/layout shape with current Settings/Customize sidebar groups and generalized account and organization identifiers, `official-live-settings-customize-nav-chrome-2026-06-23` Chrome authenticated Settings Customize Skills/Connectors/Plugins click/hash/nav/network shape with generalized account and organization identifiers, `official-live-settings-capabilities-moved-link-chrome-2026-06-23` Chrome authenticated Capabilities moved-link evidence proving no left-nav `Customize` button, one non-clickable `Customize` group label, three named `Skills`/`Connectors`/`Plugins` buttons, and one body `/customize/skills` text link labeled `Customize`, plus `official-live-settings-global-customize-chrome-2026-06-24` Chrome authenticated evidence proving the global sidebar `Customize` is an `<a href="/customize">` while the Settings dialog `Customize` label is a non-clickable `div`, plus `official-settings-billing-usage-sanitized-2026-06-24` safe derived Billing/Usage official action evidence with generalized endpoint shapes and omitted pricing bodies, and per-section Settings network fan-out, network-shape, and credential-safety assertions.',
    '- Network evidence captures safe local `/api` and `/edge-api` request summaries, response-shape records, and safe Settings action receipt summaries from the Settings visual smoke, tagged by Settings section/route where available; SSE is empty because Settings visual flows do not open a completion stream.',
    '- Settings visual smoke also guards Skills Add and Plugins Add navigation into standalone Customize surfaces.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: temporary profile removed after capture and not persisted.',
    '',
  ].join('\n');

  const networkLines = (summary.network ?? []).map((event) => JSON.stringify(event)).join('\n');
  await Promise.all([
    writeFile(actionPath, `${JSON.stringify(action, null, 2)}\n`),
    writeFile(domPath, `${JSON.stringify(dom, null, 2)}\n`),
    writeFile(layoutPath, `${JSON.stringify(layout, null, 2)}\n`),
    writeFile(networkPath, networkLines ? `${networkLines}\n` : ''),
    writeFile(notesPath, notes),
    writeFile(ssePath, ''),
  ]);
}

function summarizeSettingsSidebarStructure(metrics, customizeNavLinks) {
  const general = metrics?.general ?? {};
  const navButtons = Array.isArray(general.navButtons) ? general.navButtons : [];
  const groupLabels = Array.isArray(general.navGroupLabels) ? general.navGroupLabels : [];
  const customizeEntries = Array.isArray(customizeNavLinks?.before?.links) ? customizeNavLinks.before.links : [];
  const capabilitiesMovedLink = metrics?.capabilities?.interactions?.skillsMovedLink?.before ?? null;
  const globalRouteCustomizeEntry = general.globalRouteCustomizeEntry ?? null;
  const compact = (control) => ({
    present: Boolean(control?.present),
    tag: control?.tag ?? null,
    text: control?.text ?? null,
    href: control?.href ?? null,
    targetHref: control?.targetHref ?? null,
    dataRoute: control?.dataRoute ?? null,
    role: control?.role ?? null,
    ariaCurrent: control?.ariaCurrent ?? null,
    rect: control?.rect ?? null,
    style: control?.style
      ? {
          color: control.style.color,
          backgroundColor: control.style.backgroundColor,
          borderColor: control.style.borderColor,
          borderRadius: control.style.borderRadius,
          fontSize: control.style.fontSize,
          fontWeight: control.style.fontWeight,
          lineHeight: control.style.lineHeight,
          padding: control.style.padding,
          display: control.style.display,
        }
      : null,
  });

  return {
    source: 'local-controlled-settings-browser-smoke',
    groupLabelOrder: groupLabels.map((label) => label.text),
    groupLabels: groupLabels.map(compact),
    settingsEntryLabels: customizeNavLinks?.before?.settingsLabels ?? [],
    settingsEntryCount: customizeNavLinks?.before?.settingsLabels?.length ?? 0,
    customizeGroupLabel: compact(groupLabels.find((label) => label.text === 'Customize')),
    customizeEntryLabels: customizeEntries.map((entry) => entry.text),
    customizeEntryCount: customizeEntries.length,
    customizeNamedEntryButtonCount: customizeEntries.filter((entry) => entry.tag === 'button').length,
    customizeEntries: customizeEntries.map(compact),
    customizeTextLeftNavButtonCount: navButtons.filter((entry) => entry.text === 'Customize' && entry.tag === 'button').length,
    customizeTextLeftNavLinkCount: navButtons.filter((entry) => entry.text === 'Customize' && entry.tag === 'a').length,
    globalRouteCustomizeEntry: compact(globalRouteCustomizeEntry),
    capabilitiesMovedTextLink: compact(capabilitiesMovedLink),
  };
}

async function createNetworkRecorder(cdp, sessionId) {
  const requests = new Map();
  const records = [];
  const pendingBodies = new Set();
  const responseShapeCache = new Map();
  const backendOrigin = `http://127.0.0.1:${backendPort}`;
  let currentContext = {
    phase: 'startup',
    section: null,
    route: null,
    viewport: null,
  };
  const shouldCapture = (url) => {
    if (!url?.startsWith(backendOrigin)) return false;
    const pathname = new URL(url).pathname;
    return pathname.startsWith('/api/') || pathname.startsWith('/edge-api/');
  };

  await cdp.send('Network.enable', {}, sessionId);
  const unsubscribeRequest = cdp.on('Network.requestWillBeSent', (event) => {
    if (event.sessionId !== sessionId || !shouldCapture(event.params?.request?.url)) return;
    const request = event.params.request;
    const url = new URL(request.url);
    const parsedRequestBody = parseBody(request.postData);
    requests.set(event.params.requestId, {
      requestId: event.params.requestId,
      method: request.method,
      path: `${url.pathname}${url.search}`,
      url: `${url.origin}${url.pathname}${url.search}`,
      requestHeaders: safeHeaders(request.headers ?? {}),
      requestBody: summarizeRequestBodyForEvidence(parsedRequestBody, `${url.pathname}${url.search}`),
      requestBodyShape: parsedRequestBody === null ? null : summarizeBodyShape(parsedRequestBody),
      wallTime: event.params.wallTime ?? null,
      initiatorType: event.params.initiator?.type ?? null,
      settingsPhase: currentContext.phase,
      settingsSection: currentContext.section,
      settingsRoute: currentContext.route,
      settingsViewport: currentContext.viewport,
    });
  });
  const unsubscribeResponse = cdp.on('Network.responseReceived', (event) => {
    if (event.sessionId !== sessionId || !requests.has(event.params?.requestId)) return;
    const record = requests.get(event.params.requestId);
    record.status = event.params.response?.status ?? null;
    record.mimeType = event.params.response?.mimeType ?? null;
    record.responseHeaders = safeHeaders(event.params.response?.headers ?? {});
  });
  const unsubscribeFinished = cdp.on('Network.loadingFinished', (event) => {
    if (event.sessionId !== sessionId || !requests.has(event.params?.requestId)) return;
    const record = requests.get(event.params.requestId);
    const cacheKey = networkShapeCacheKey(record);
    const cachedOrLightweightShape = responseShapeCache.get(cacheKey) ?? lightweightSettingsResponseShape(record);
    if (record.settingsPhase === 'viewport-matrix' && cachedOrLightweightShape) {
      record.encodedDataLength = event.params.encodedDataLength ?? null;
      record.responseBodyShape = cachedOrLightweightShape;
      records.push(record);
      requests.delete(event.params.requestId);
      return;
    }
    const bodyPromise = cdp
      .send('Network.getResponseBody', { requestId: event.params.requestId }, sessionId)
      .then((bodyResult) => {
        const responseBody = parseBody(bodyResult.body);
        record.encodedDataLength = event.params.encodedDataLength ?? null;
        record.responseBodyBase64Encoded = Boolean(bodyResult.base64Encoded);
        record.responseBodyShape = summarizeBodyShape(responseBody);
        responseShapeCache.set(cacheKey, record.responseBodyShape);
        const persistedResponseBody = summarizeResponseBodyForEvidence(responseBody, record.path);
        if (persistedResponseBody !== undefined) record.responseBody = persistedResponseBody;
      })
      .catch((error) => {
        record.responseBodyError = error instanceof Error ? error.message : String(error);
      })
      .finally(() => {
        pendingBodies.delete(bodyPromise);
        records.push(record);
        requests.delete(event.params.requestId);
      });
    pendingBodies.add(bodyPromise);
  });
  const unsubscribeFailed = cdp.on('Network.loadingFailed', (event) => {
    if (event.sessionId !== sessionId || !requests.has(event.params?.requestId)) return;
    const record = requests.get(event.params.requestId);
    record.errorText = event.params.errorText ?? 'loading failed';
    records.push(record);
    requests.delete(event.params.requestId);
  });

  return {
    setContext(nextContext) {
      currentContext = {
        phase: nextContext.phase ?? currentContext.phase,
        section: nextContext.section ?? null,
        route: nextContext.route ?? null,
        viewport: nextContext.viewport ?? null,
      };
    },
    async flush() {
      if (pendingBodies.size) await Promise.allSettled([...pendingBodies]);
      for (const record of requests.values()) records.push(record);
      requests.clear();
      return records
        .slice()
        .sort((a, b) => (a.wallTime ?? 0) - (b.wallTime ?? 0))
        .map(({ wallTime, url, ...record }) => record);
    },
    dispose() {
      unsubscribeRequest();
      unsubscribeResponse();
      unsubscribeFinished();
      unsubscribeFailed();
    },
  };
}

function summarizeNetworkBySection(records) {
  const groups = {};
  for (const record of records) {
    const section = record.settingsSection ?? 'startup';
    const route = officialSettingsSectionRoutes[section] ?? record.settingsRoute ?? null;
    const group = groups[section] ?? {
      route,
      total: 0,
      primaryTotal: 0,
      viewportMatrixTotal: 0,
      statuses: {},
      paths: [],
    };
    group.route = officialSettingsSectionRoutes[section] ?? group.route ?? record.settingsRoute ?? null;
    group.total += 1;
    if (record.settingsPhase === 'primary-section') group.primaryTotal += 1;
    if (record.settingsPhase === 'viewport-matrix') group.viewportMatrixTotal += 1;
    group.statuses[String(record.status ?? 'unknown')] = (group.statuses[String(record.status ?? 'unknown')] ?? 0) + 1;
    if (typeof record.path === 'string' && !group.paths.some((item) => item.method === record.method && item.path === record.path)) {
      group.paths.push({
        method: record.method,
        path: record.path,
        status: record.status ?? null,
        responseBodyShape: record.responseBodyShape ?? null,
      });
    }
    groups[section] = group;
  }
  for (const group of Object.values(groups)) {
    group.paths.sort((a, b) => `${a.method} ${a.path}`.localeCompare(`${b.method} ${b.path}`));
  }
  return Object.fromEntries(Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)));
}

function networkShapeCacheKey(record) {
  return `${record?.method ?? ''} ${record?.path ?? ''} ${record?.status ?? ''}`;
}

function lightweightSettingsResponseShape(record) {
  if (!record || record.status === 204 || !isJsonMimeType(record.mimeType)) return null;
  const pathName = String(record.path ?? '');
  if (pathName.includes('/sync/settings')) return { type: 'array', itemKeys: ['config', 'enabled', 'type'] };
  if (pathName.includes('/auth/sessions/list-active')) return { type: 'object', keys: ['data', 'pagination'] };
  if (pathName.includes('/chat_conversations_v2')) return { type: 'object', keys: ['data', 'has_more'] };
  if (pathName.includes('/projects_v2')) return { type: 'object', keys: ['data', 'pagination'] };
  if (pathName.includes('/project_knowledge')) return { type: 'object', keys: ['knowledge'] };
  if (pathName.includes('/mcp/v2/connectors')) return { type: 'object', keys: ['connectors'] };
  if (pathName.includes('/mcp/v2/bootstrap')) return { type: 'object', keys: ['connectors', 'remoteServers', 'syncSources'] };
  if (pathName.includes('/mcp/remote_servers')) return { type: 'array', itemKeys: [] };
  if (pathName.includes('/skills/list-skills')) return { type: 'object', keys: ['skills'] };
  if (pathName.includes('/plugins/list-plugins')) return { type: 'object', keys: ['has_more', 'next_page', 'plugins'] };
  if (pathName.includes('/shared_chats')) return { type: 'object', keys: ['sharedChats'] };
  if (pathName.includes('/artifacts')) return { type: 'object', keys: ['artifacts'] };
  if (pathName.includes('/memory/settings')) return { type: 'object', keys: ['enabled_saffron_search', 'memory_enabled'] };
  if (pathName.includes('/memory')) return { type: 'object', keys: ['memory'] };
  if (pathName.includes('/settings/export')) return { type: 'object', keys: ['export'] };
  if (pathName.includes('/settings/actions')) return { type: 'object', keys: ['receipt'] };
  if (pathName.includes('/app_start')) {
    return {
      type: 'object',
      keys: ['account', 'features', 'growthbook_format', 'include_system_prompts', 'memory_mode', 'model_selector_config', 'model_selector_state', 'organization', 'statsig_hashing_algorithm', 'user'],
    };
  }
  if (pathName.includes('/api/account_profile')) return { type: 'object', keys: ['account'] };
  if (pathName.includes('/notification/channels')) return { type: 'object', keys: ['channels'] };
  if (pathName.includes('/notification/preferences')) return { type: 'object', keys: ['preferences'] };
  if (pathName.includes('/consumer_pricing')) return { type: 'object', keys: ['pricing'] };
  if (pathName.includes('/experiences/claude_web')) return { type: 'object', keys: ['experiences', 'rules'] };
  return { type: 'object', keys: [] };
}

function isJsonMimeType(mimeType) {
  return typeof mimeType === 'string' && mimeType.toLowerCase().includes('json');
}

function safeHeaders(headers) {
  const forbidden = new Set([
    'anthropic-anonymous-id',
    'anthropic-device-id',
    'authorization',
    'cookie',
    'proxy-authorization',
    'set-cookie',
    'traceparent',
    'tracestate',
    'x-activity-session-id',
    'x-csrf-token',
    'x-datadog-parent-id',
    'x-datadog-trace-id',
    'x-xsrf-token',
  ]);
  return Object.fromEntries(
    Object.entries(headers)
      .filter(([key]) => !forbidden.has(key.toLowerCase()))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

function parseBody(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw.length > 4000 ? { type: 'text', length: raw.length, preview: raw.slice(0, 4000) } : raw;
  }
}

function summarizeRequestBodyForEvidence(body, pathName) {
  if (body === null) return null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return summarizePrimitiveBodyForEvidence(body);
  if (String(pathName).includes('/settings/actions')) {
    return { action: typeof body.action === 'string' ? body.action : '<non-string>' };
  }
  if ('settings' in body) {
    return {
      settingsKeys: body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
        ? Object.keys(body.settings).sort()
        : [],
    };
  }
  return { type: 'object', keys: Object.keys(body).sort() };
}

function summarizeResponseBodyForEvidence(body, pathName) {
  if (body === null || body === undefined) return undefined;
  if (Array.isArray(body)) return undefined;
  if (!body || typeof body !== 'object') return summarizePrimitiveBodyForEvidence(body);
  if (String(pathName).includes('/settings/export') && body.export && typeof body.export === 'object') {
    return {
      export: {
        source: typeof body.export.source === 'string' ? body.export.source : null,
        version: Number.isFinite(body.export.version) ? body.export.version : null,
        counts: {
          conversations: Number.isFinite(body.export.counts?.conversations) ? body.export.counts.conversations : null,
          projects: Number.isFinite(body.export.counts?.projects) ? body.export.counts.projects : null,
        },
        safety: {
          excludes: Array.isArray(body.export.safety?.excludes)
            ? body.export.safety.excludes.filter((item) => typeof item === 'string' && item.length < 120)
            : [],
        },
        data: {
          sharedChatsLength: Array.isArray(body.export.data?.sharedChats) ? body.export.data.sharedChats.length : null,
        },
      },
    };
  }
  if (String(pathName).includes('/settings/actions') && body.receipt && typeof body.receipt === 'object') {
    return {
      receipt: {
        action: typeof body.receipt.action === 'string' ? body.receipt.action : null,
        status: typeof body.receipt.status === 'string' ? body.receipt.status : null,
        metadata: safeReceiptMetadata(body.receipt.metadata),
      },
    };
  }
  return undefined;
}

function summarizePrimitiveBodyForEvidence(body) {
  if (typeof body === 'string') return { type: 'text', length: body.length };
  return body;
}

function safeReceiptMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return undefined;
  const safe = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (['boolean', 'number'].includes(typeof value)) safe[key] = value;
    if (typeof value === 'string' && /^[A-Za-z0-9 _.-]{1,80}$/.test(value)) safe[key] = value;
  }
  return Object.keys(safe).length ? safe : undefined;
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
  return {
    type: value === null ? 'null' : typeof value,
  };
}

async function captureSettingsViewportLayout(cdp, sessionId, sectionName) {
  return evaluate(cdp, sessionId, `
    (() => {
      const sectionName = ${JSON.stringify(sectionName)};
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return {
          x: Math.round(rect.x * 100) / 100,
          y: Math.round(rect.y * 100) / 100,
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
          top: Math.round(rect.top * 100) / 100,
          right: Math.round(rect.right * 100) / 100,
          bottom: Math.round(rect.bottom * 100) / 100,
          left: Math.round(rect.left * 100) / 100,
        };
      };
      const styleOf = (element) => {
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderRadius: style.borderRadius,
          color: style.color,
          display: style.display,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          gridTemplateColumns: style.gridTemplateColumns,
          lineHeight: style.lineHeight,
          overflowX: style.overflowX,
          overflowY: style.overflowY,
          padding: style.padding,
        };
      };
      const snapshot = (element, options = {}) => ({
        present: Boolean(element),
        ariaCurrent: element?.getAttribute('aria-current') ?? null,
        ariaChecked: element?.getAttribute('aria-checked') ?? null,
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        dataSection: element?.getAttribute('data-section') ?? null,
        disabled: 'disabled' in (element ?? {}) ? Boolean(element.disabled) : null,
        checked: 'checked' in (element ?? {}) ? Boolean(element.checked) : null,
        placeholder: element?.getAttribute('placeholder') ?? null,
        value: 'value' in (element ?? {}) ? element.value : null,
        role: element?.getAttribute('role') ?? element?.role ?? null,
        tag: element?.tagName?.toLowerCase() ?? null,
        href: element?.getAttribute?.('href') ?? null,
        dataRoute: element?.getAttribute?.('data-route') ?? null,
        text: options.text === false ? '' : text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const activeSection = document.querySelector('.aui-settings-section');
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page');
      const navButtons = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a'));
      const visibleInteractiveControls = Array.from(activeSection?.querySelectorAll('button,a,input,select,textarea,[role="switch"]') ?? [])
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const type = element.getAttribute('type');
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && type !== 'hidden';
        })
        .slice(0, 24)
        .map((element) => {
          const item = snapshot(element);
          return {
            ...item,
            accessibleName: element.getAttribute('aria-label') || element.getAttribute('placeholder') || text(element) || element.getAttribute('name') || null,
            href: element instanceof HTMLAnchorElement ? element.getAttribute('href') : null,
            type: element.getAttribute('type') ?? null,
          };
        });
      return {
        sectionName,
        location: location.pathname + location.hash,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          documentClientWidth: document.documentElement.clientWidth,
          documentScrollWidth: document.documentElement.scrollWidth,
          documentScrollHeight: document.documentElement.scrollHeight,
        },
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        bodyStyle: styleOf(document.body),
        dialog: snapshot(document.querySelector('.aui-settings-dialog'), { text: false }),
        sidebar: snapshot(document.querySelector('.aui-settings-sidebar'), { text: false }),
        main: snapshot(document.querySelector('.aui-settings-main'), { text: false }),
        search: snapshot(document.querySelector('.aui-settings-search'), { text: false }),
        searchInput: snapshot(document.querySelector('.aui-settings-search input'), { text: false }),
        closeButton: snapshot(document.querySelector('.aui-settings-close'), { text: false }),
        activeSection: snapshot(activeSection),
        activeNav: snapshot(activeNav),
        navCount: navButtons.length,
        controls: visibleInteractiveControls,
        controlCount: visibleInteractiveControls.length,
        headingText: activeSection?.querySelector('h2,h3')?.textContent?.trim() ?? null,
        visibleTextIncludes: {
          settings: document.body.textContent.includes('Settings'),
          sectionRendered: Boolean(activeSection),
        },
      };
    })()
  `);
}

function startBackend() {
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  return withSpawnError(spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(backendPort),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: 'simple',
      ASSISTANT_STORE_PATH: tempStorePath,
      SILICONFLOW_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  }));
}

function startWeb() {
  const pnpmArgs = ['--filter', '@maya/assistant-web', 'exec', 'vite', '--host', '127.0.0.1', '--port', String(webPort), '--strictPort'];
  const command = process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'pnpm';
  const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'pnpm', ...pnpmArgs] : pnpmArgs;
  return withSpawnError(spawn(command, args, {
    cwd: workspace,
    env: {
      ...process.env,
      VITE_ASSISTANT_API_BASE: `http://127.0.0.1:${backendPort}`,
      VITE_CLAUDE_ORGANIZATION_ID: organizationId,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  }));
}

function startChrome(chromePath) {
  return withSpawnError(spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${chromeProfileDir}`,
    `--window-size=${viewport.width},${viewport.height}`,
    '--disable-gpu',
    '--disable-gpu-compositing',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    '--disable-client-side-phishing-detection',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-dev-shm-usage',
    '--disable-features=Vulkan,UseSkiaRenderer,DawnGraphite,CanvasOopRasterization,CalculateNativeWinOcclusion',
    '--disable-hang-monitor',
    '--disable-popup-blocking',
    '--disable-renderer-backgrounding',
    '--disable-sync',
    '--metrics-recording-only',
    '--no-first-run',
    '--no-default-browser-check',
    '--run-all-compositor-stages-before-draw',
    'about:blank',
  ], {
    cwd: workspace,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  }));
}

async function captureSettingsMetrics(cdp, sessionId, sectionName) {
  return evaluate(cdp, sessionId, `
    (() => {
      const sectionName = ${JSON.stringify(sectionName)};
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return {
          x: Math.round(rect.x * 100) / 100,
          y: Math.round(rect.y * 100) / 100,
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
          top: Math.round(rect.top * 100) / 100,
          right: Math.round(rect.right * 100) / 100,
          bottom: Math.round(rect.bottom * 100) / 100,
          left: Math.round(rect.left * 100) / 100,
        };
      };
      const styleOf = (element) => {
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow,
          color: style.color,
          display: style.display,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          padding: style.padding,
        };
      };
      const snapshot = (element, options = {}) => ({
        present: Boolean(element),
        ariaCurrent: element?.getAttribute('aria-current') ?? null,
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        placeholder: element?.getAttribute('placeholder') ?? null,
        dataSection: element?.getAttribute('data-section') ?? null,
        ariaChecked: element?.getAttribute('aria-checked') ?? null,
        checked: 'checked' in (element ?? {}) ? Boolean(element.checked) : null,
        value: 'value' in (element ?? {}) ? element.value : null,
        role: element?.getAttribute('role') ?? element?.role ?? null,
        tag: element?.tagName?.toLowerCase() ?? null,
        href: element?.getAttribute?.('href') ?? null,
        dataRoute: element?.getAttribute?.('data-route') ?? null,
        text: options.text === false ? '' : text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const findByText = (selector, label, root = document) => {
        const candidates = Array.from(root.querySelectorAll(selector))
          .slice(0, 500)
          .filter((element) => {
            const value = text(element);
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && (value === label || value.includes(label)) && value.length <= Math.max(label.length + 80, 120);
          })
          .sort((a, b) => text(a).length - text(b).length);
        return candidates[0] ?? null;
      };
      const dialog = document.querySelector('.aui-settings-dialog');
      const navGroupLabels = Array.from(document.querySelectorAll('.aui-settings-nav-label')).map(snapshot);
      const navButtons = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).map(snapshot);
      const activeSection = document.querySelector('.aui-settings-section');
      const headings = Array.from(document.querySelectorAll('.aui-settings-section h2, .aui-settings-section h3')).slice(0, 8).map(snapshot);
      const keyLabelsBySection = {
        general: ['Profile', 'Full name', 'What should Claude call you?', 'Instructions for Claude'],
        account: ['Account', 'Log out of all devices', 'Delete account', 'Organization ID'],
        privacy: ['How we protect your data', 'How we use your data', 'Location metadata', 'Export data'],
        billing: ['Max plan', '20x more usage than Pro', 'Adjust plan', 'Subscribed via'],
        usage: ['Plan usage limits', 'Weekly limits', 'Usage credits', 'Turn on usage credits'],
        capabilities: ['Memory', 'Search and reference chats', 'Artifacts', 'Code execution and file creation'],
        skills: ['Skills', 'Add', 'Code review'],
        connectors: ['Connectors', 'Connector', 'Type', 'Status'],
        plugins: ['Plugins', 'Add', 'Plugin name', 'Plugin provider', 'Enabled'],
        developer: ['General', 'Classify session states', 'Code appearance', 'Authorization tokens', 'Claude Code (CLI, Desktop, IDE)'],
        experience: ['Claude in Chrome settings', 'Site permissions', 'Select default policy'],
      };
      const keyElements = {};
      const keyElementSelector = 'h1,h2,h3,h4,p,a,button,label,span,strong,small,th,td';
      for (const label of keyLabelsBySection[sectionName] ?? []) {
        const direct = (() => {
          if (sectionName === 'usage' && label === 'Turn on usage credits') {
            return activeSection?.querySelector('.aui-settings-usage-credit-row');
          }
          if (sectionName === 'plugins' && label === 'Plugin name') {
            return activeSection?.querySelector('.aui-settings-mini-row strong');
          }
          if (sectionName === 'plugins' && label === 'Plugin provider') {
            return activeSection?.querySelector('.aui-settings-mini-row span');
          }
          return null;
        })();
        const scoped = direct ?? (activeSection ? findByText(keyElementSelector, label, activeSection) : null);
        keyElements[label] = snapshot(scoped ?? findByText(keyElementSelector, label));
      }
      const globalRouteCustomizeEntry = snapshot(
        Array.from(document.querySelectorAll('.aui-side-nav .aui-side-link')).find(
          (element) => element.getAttribute('data-route') === 'customize' && element.getAttribute('href') === '/customize',
        ),
      );
      return {
        url: location.href,
        bodyStyle: styleOf(document.body),
        dialog: snapshot(dialog, { text: false }),
        sidebar: snapshot(document.querySelector('.aui-settings-sidebar'), { text: false }),
        globalRouteCustomizeEntry,
        search: snapshot(document.querySelector('.aui-settings-search'), { text: false }),
        searchInput: snapshot(document.querySelector('.aui-settings-search input')),
        closeButton: snapshot(document.querySelector('.aui-settings-close')),
        activeSection: snapshot(activeSection),
        navGroupLabels,
        navButtons,
        headings,
        keyElements,
        visibleTextIncludes: {
          settings: document.body.textContent.includes('Settings'),
          searchPlaceholder: document.querySelector('.aui-settings-search input')?.getAttribute('placeholder') === 'Search',
          searchAriaLabel: document.querySelector('.aui-settings-search input')?.getAttribute('aria-label') === 'Search settings',
          sectionRendered: Boolean(activeSection),
        },
      };
    })()
  `);
}

async function captureSettingsInteractions(cdp, sessionId, sectionName) {
  const targetExpressionsBySection = {
    general: {
      navAccount: "Array.from(document.querySelectorAll('.aui-settings-nav button')).find((element) => element.textContent.replace(/\\s+/g, ' ').trim() === 'Account')",
      searchInput: "document.querySelector('.aui-settings-search input')",
      closeButton: "document.querySelector('.aui-settings-close')",
    },
    billing: {
      adjustPlan: "Array.from(document.querySelectorAll('.aui-settings-billing-plan a')).find((element) => element.textContent.replace(/\\s+/g, ' ').trim() === 'Adjust plan')",
    },
    usage: {
      usageHelpLink: "document.querySelector('.aui-settings-usage-help')",
      creditsHelpLink: "document.querySelector('.aui-settings-usage-credit-row a')",
      creditsSwitch: "document.querySelector('.aui-settings-usage-credit-switch')",
    },
    privacy: {
      exportDataButton: "Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === 'Export data')?.querySelector('button')",
      sharedChatsButton: "Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === 'Shared chats')?.querySelector('button')",
      memoryPreferencesButton: "Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === 'Memory preferences')?.querySelector('button')",
    },
    account: {
      desktopSessionButton: "document.querySelector('button[aria-label^=\"Session actions for Claude Desktop (Windows)\"]')",
      oldChromeSessionButton: "document.querySelector('button[aria-label^=\"Session actions for Chrome (Windows) created Jun 18\"]')",
      chromeSessionButton: "document.querySelector('button[aria-label=\"Session actions for Chrome (Windows) (current session)\"]')",
      safariSessionButton: "document.querySelector('button[aria-label^=\"Session actions for Safari (Mac OS X)\"]')",
    },
    skills: {
      addButton: "document.querySelector('.aui-settings-section[data-section=\"customize-skills\"] .aui-settings-inline-action')",
    },
    connectors: {
      openButton: "document.querySelector('.aui-settings-section[data-section=\"customize-connectors\"] .aui-settings-inline-action')",
    },
    plugins: {
      addButton: "document.querySelector('.aui-settings-section[data-section=\"customize-plugins\"] .aui-settings-inline-action')",
    },
    capabilities: {
      startImportButton: "Array.from(document.querySelectorAll('.aui-settings-section button')).find((element) => element.querySelector('strong')?.textContent?.trim() === 'Start import')",
      skillsMovedLink: "document.querySelector('.aui-settings-section[data-section=\"capabilities\"] .aui-settings-moved-note a')",
    },
    developer: {
      classifySwitch: "document.querySelector('input[role=\"switch\"][aria-label=\"Classify session states\"]')",
      codeAppearanceSelect: "document.querySelector('select[aria-label=\"Code appearance\"]')",
      codeFontSelect: "document.querySelector('select[aria-label=\"Code font family\"]')",
      deleteButton: "Array.from(document.querySelectorAll('.aui-settings-section button')).find((element) => element.querySelector('strong')?.textContent?.trim() === 'Delete')",
      manageButton: "Array.from(document.querySelectorAll('.aui-settings-section button')).find((element) => element.querySelector('strong')?.textContent?.trim() === 'Manage')",
    },
    experience: {
      policySelect: "document.querySelector('select[aria-label=\"Select default policy\"]')",
    },
  };

  const targetExpressions = targetExpressionsBySection[sectionName] ?? {};
  const interactions = {};
  for (const [name, expression] of Object.entries(targetExpressions)) {
    interactions[name] = {
      before: await snapshotTarget(cdp, sessionId, expression),
      hover: await hoverTarget(cdp, sessionId, expression),
      focus: await focusTarget(cdp, sessionId, expression),
    };
  }

  if (sectionName === 'general') {
    interactions.searchResults = await captureSettingsSearchResults(cdp, sessionId);
    interactions.actionReceipt = await captureSettingsActionReceipt(cdp, sessionId, {
      section: 'account',
      rowTitle: 'Organization ID',
      expectedDialogLabel: 'Organization ID result',
    });
    interactions.closeLifecycle = await captureSettingsCloseLifecycle(cdp, sessionId);
  } else if (sectionName === 'privacy') {
    interactions.dataExport = await captureSettingsDataExport(cdp, sessionId);
    interactions.memoryPreferencesNavigation = await captureSettingsMemoryPreferencesNavigation(cdp, sessionId);
    interactions.actionReceipt = await captureSettingsActionReceipt(cdp, sessionId, {
      section: 'privacy',
      rowTitle: 'Shared chats',
      expectedDialogLabel: 'Shared chats result',
    });
  } else if (sectionName === 'account') {
    interactions.oldChromeSessionMenu = await captureSettingsSessionMenu(cdp, sessionId, {
      section: 'account',
      buttonExpression: targetExpressions.oldChromeSessionButton,
    });
    interactions.chromeSessionMenu = await captureSettingsSessionMenu(cdp, sessionId, {
      section: 'account',
      buttonExpression: targetExpressions.chromeSessionButton,
    });
  } else if (sectionName === 'skills') {
    interactions.openNavigation = await captureSettingsSkillsOpen(cdp, sessionId);
  } else if (sectionName === 'connectors') {
    interactions.openNavigation = await captureSettingsConnectorsOpen(cdp, sessionId);
  } else if (sectionName === 'plugins') {
    interactions.openNavigation = await captureSettingsPluginsOpen(cdp, sessionId);
  } else if (sectionName === 'usage') {
    interactions.usageCredits = await captureSettingsUsageCredits(cdp, sessionId);
  } else if (sectionName === 'capabilities') {
    interactions.startImportReceipt = await captureSettingsActionReceipt(cdp, sessionId, {
      section: 'capabilities',
      rowTitle: 'Start import',
      expectedDialogLabel: 'Start import result',
    });
    interactions.skillsMovedLink = {
      ...interactions.skillsMovedLink,
      context: await evaluate(
        cdp,
        sessionId,
        "document.querySelector('.aui-settings-section[data-section=\"capabilities\"] .aui-settings-moved-note')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null",
      ),
    };
  } else if (sectionName === 'developer') {
    interactions.controlChanges = await captureSettingsDeveloperControlChanges(cdp, sessionId);
    interactions.tokenDeleteReceipt = await captureSettingsActionReceipt(cdp, sessionId, {
      section: 'developer',
      rowTitle: 'Delete',
      expectedDialogLabel: 'Delete result',
    });
    interactions.actionReceipt = await captureSettingsActionReceipt(cdp, sessionId, {
      section: 'developer',
      rowTitle: 'Manage',
      expectedDialogLabel: 'Manage result',
    });
  } else if (sectionName === 'experience') {
    interactions.policyChange = await captureSettingsExperiencePolicyChange(cdp, sessionId);
  }

  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await evaluate(cdp, sessionId, 'document.activeElement?.blur?.()');
  return interactions;
}

async function captureSettingsNavClickSequence(cdp, sessionId) {
  const sequence = [
    { section: 'account', label: 'Account', hash: officialSettingsSectionHashes.account, dataSection: 'account' },
    { section: 'privacy', label: 'Privacy', hash: officialSettingsSectionHashes.privacy, dataSection: 'privacy' },
    { section: 'billing', label: 'Billing', hash: officialSettingsSectionHashes.billing, dataSection: 'billing' },
    { section: 'usage', label: 'Usage', hash: officialSettingsSectionHashes.usage, dataSection: 'usage' },
    { section: 'capabilities', label: 'Capabilities', hash: officialSettingsSectionHashes.capabilities, dataSection: 'capabilities' },
    { section: 'developer', label: 'Claude Code', hash: officialSettingsSectionHashes.developer, dataSection: 'claude-code' },
    { section: 'experience', label: 'Claude in Chrome', hash: officialSettingsSectionHashes.experience, dataSection: 'browser-extension' },
    { section: 'general', label: 'General', hash: officialSettingsSectionHashes.general, dataSection: 'general' },
  ];

  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.general), '.aui-settings-dialog');
  const before = await captureSettingsNavClickState(cdp, sessionId);
  const clicks = [];

  for (const target of sequence) {
    const expression = navButtonExpression(target.label);
    const beforeClick = await snapshotTarget(cdp, sessionId, expression);
    const hover = await hoverTarget(cdp, sessionId, expression);
    const focus = await focusTarget(cdp, sessionId, expression);
    const click = await clickHitPoint(cdp, sessionId, expression);
    await waitFor(
      async () =>
        evaluate(
          cdp,
          sessionId,
          `location.hash === ${JSON.stringify(`#settings/${target.hash}`)} && document.querySelector('.aui-settings-section')?.getAttribute('data-section') === ${JSON.stringify(target.dataSection)}`,
        ),
      `Settings nav click to ${target.label}`,
    );
    clicks.push({
      ...target,
      beforeClick,
      hover,
      focus,
      click,
      afterClick: await captureSettingsNavClickState(cdp, sessionId),
    });
  }

  return {
    start: before,
    clicks,
  };
}

function navButtonExpression(label) {
  return `Array.from(document.querySelectorAll('.aui-settings-nav button')).find((element) => element.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(label)})`;
}

function customizeNavLinkExpression(label) {
  return `Array.from(document.querySelectorAll('.aui-settings-nav [data-settings-customize-link]')).find((element) => element.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(label)})`;
}

async function captureSettingsNavClickState(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeSection = document.querySelector('.aui-settings-section');
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page') ?? null;
      return {
        pathname: location.pathname,
        hash: location.hash,
        activeSection: activeSection?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
        resultListPresent: Boolean(document.querySelector('.aui-settings-search-results')),
        searchValue: document.querySelector('.aui-settings-search input')?.value ?? null,
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      };
    })()
  `);
}

async function captureSettingsCustomizeNavLinks(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.general), '.aui-settings-dialog');
  await evaluate(cdp, sessionId, "document.querySelector('.aui-settings-sidebar')?.scrollTo?.(0, 0); document.querySelector('.aui-settings-main')?.scrollTo?.(0, 0); window.scrollTo?.(0, 0)");
  const before = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const labels = (selector) => Array.from(document.querySelectorAll(selector)).map((element) => element.textContent.replace(/\\s+/g, ' ').trim());
      const links = Array.from(document.querySelectorAll('.aui-settings-nav [data-settings-customize-link]')).map((element) => ({
        ...snapshot(element),
        targetHref: element.getAttribute('data-settings-customize-href'),
      }));
      return {
        pathname: location.pathname,
        hash: location.hash,
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
        groupLabels: labels('.aui-settings-nav-label'),
        settingsLabels: labels('.aui-settings-nav button:not([data-settings-customize-link])'),
        customizeLabels: labels('.aui-settings-nav [data-settings-customize-link]'),
        links,
      };
    })()
  `);
  const customizeClicks = {};
  for (const item of [
    { key: 'skills', label: 'Skills', hash: officialSettingsSectionHashes.skills },
    { key: 'connectors', label: 'Connectors', hash: officialSettingsSectionHashes.connectors },
    { key: 'plugins', label: 'Plugins', hash: officialSettingsSectionHashes.plugins },
  ]) {
    await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.general), '.aui-settings-dialog');
    await evaluate(cdp, sessionId, "document.querySelector('.aui-settings-sidebar')?.scrollTo?.(0, 0); document.querySelector('.aui-settings-main')?.scrollTo?.(0, 0); window.scrollTo?.(0, 0)");
    const expression = customizeNavLinkExpression(item.label);
    const beforeClick = await snapshotTarget(cdp, sessionId, expression);
    const hover = await hoverTarget(cdp, sessionId, expression);
    const focus = await focusTarget(cdp, sessionId, expression);
    const click = await clickHitPoint(cdp, sessionId, expression);
    await waitFor(
      async () =>
        evaluate(
          cdp,
          sessionId,
          `location.pathname === '/new' && location.hash === '#settings/${item.hash}' && Boolean(document.querySelector('.aui-settings-dialog'))`,
        ),
      `Settings Customize ${item.label} nav link`,
    );
    const afterClick = await evaluate(cdp, sessionId, `
      (() => {
        const dataSection = ${JSON.stringify(item.hash)};
        const section = document.querySelector('.aui-settings-section[data-section="' + dataSection + '"]');
        return {
          pathname: location.pathname,
          hash: location.hash,
          settingsDialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
          surfacePresent: Boolean(section),
          dataSection: section?.getAttribute('data-section') ?? null,
          headingText: section?.querySelector('h2')?.textContent?.trim() ?? null,
          activeNavText: Array.from(document.querySelectorAll('.aui-settings-nav [aria-current="page"]'))[0]?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
        };
      })()
    `);
    customizeClicks[item.key] = {
      before: beforeClick,
      hover,
      focus,
      click,
      afterClick,
    };
  }

  return {
    before,
    ...customizeClicks,
  };
}

async function captureSettingsUsageCredits(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.usage), '.aui-settings-dialog');
  await waitFor(
    async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'usage'"),
    'settings Usage section before usage credits capture',
  );
  return evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const section = document.querySelector('.aui-settings-usage-section');
      const heading = section?.querySelector('.aui-settings-usage-heading');
      const currentSessionMeter = section?.querySelector(':scope > .aui-settings-usage-meter');
      const weeklyMeterList = section?.querySelector('.aui-settings-usage-meter-list');
      const updated = section?.querySelector('.aui-settings-usage-updated');
      const creditsPanel = section?.querySelector('.aui-settings-usage-credits');
      const creditsRow = section?.querySelector('.aui-settings-usage-credit-row');
      const creditsSwitch = section?.querySelector('.aui-settings-usage-credit-switch');
      const creditsKnob = creditsSwitch?.querySelector('span');
      const usageHelpLink = section?.querySelector('.aui-settings-usage-help');
      const creditsHelpLink = section?.querySelector('.aui-settings-usage-credit-row a');
      const meterLabels = Array.from(section?.querySelectorAll('.aui-settings-usage-meter-copy > span') ?? []).map((element) => element.textContent?.trim() ?? '');
      const progressLabels = Array.from(section?.querySelectorAll('.aui-settings-usage-progress small') ?? []).map((element) => element.textContent?.trim() ?? '');
      return {
        pathname: location.pathname,
        hash: location.hash,
        activeSection: section?.getAttribute('data-section') ?? null,
        heading: snapshot(heading),
        currentSessionMeter: snapshot(currentSessionMeter),
        weeklyMeterList: snapshot(weeklyMeterList),
        updated: snapshot(updated),
        creditsPanel: snapshot(creditsPanel),
        creditsRow: snapshot(creditsRow),
        creditsSwitch: snapshot(creditsSwitch),
        creditsKnob: snapshot(creditsKnob),
        usageHelpLink: snapshot(usageHelpLink),
        creditsHelpLink: snapshot(creditsHelpLink),
        meterLabels,
        progressLabels,
        switchAriaHidden: creditsSwitch?.getAttribute('aria-hidden') ?? null,
        interactiveSwitchInputPresent: Boolean(section?.querySelector('.aui-settings-usage-credit-row input, .aui-settings-usage-credit-row button')),
      };
    })()
  `);
}

async function captureSettingsDataExport(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.privacy), '.aui-settings-dialog');
  await waitFor(
    async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'privacy'"),
    'settings Privacy section before Export data action',
  );
  const rowExpression = "Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === 'Export data')";
  const buttonExpression = `${rowExpression}?.querySelector('button')`;
  const before = await snapshotTarget(cdp, sessionId, buttonExpression);
  const click = await clickHitPoint(cdp, sessionId, buttonExpression);
  await waitFor(
    async () =>
      evaluate(
        cdp,
        sessionId,
        `${buttonExpression}?.textContent?.trim() === 'Exported'`,
      ),
    'settings Privacy Export data action settles',
  );
  return {
    before,
    click,
    after: await snapshotTarget(cdp, sessionId, buttonExpression),
    row: await snapshotTarget(cdp, sessionId, rowExpression),
    activeSection: await evaluate(cdp, sessionId, "document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null"),
    pathname: await evaluate(cdp, sessionId, 'location.pathname'),
    hash: await evaluate(cdp, sessionId, 'location.hash'),
  };
}

async function captureSettingsMemoryPreferencesNavigation(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.privacy), '.aui-settings-dialog');
  await waitFor(
    async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'privacy'"),
    'settings Privacy section before Memory preferences navigation',
  );
  const rowExpression = "Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === 'Memory preferences')";
  const buttonExpression = `${rowExpression}?.querySelector('button')`;
  const before = await snapshotTarget(cdp, sessionId, buttonExpression);
  const click = await clickHitPoint(cdp, sessionId, buttonExpression);
  await waitFor(
    async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'capabilities'"),
    'settings Memory preferences navigates to Capabilities section',
  );
  return evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page') ?? null;
      const memoryHeading = Array.from(document.querySelectorAll('.aui-settings-section h2, .aui-settings-section h3')).find((heading) => heading.textContent?.trim() === 'Memory') ?? null;
      const searchToggle = document.querySelector('input[role="switch"][aria-label="Search and reference chats"]');
      return {
        before: ${JSON.stringify(before)},
        click: ${JSON.stringify(click)},
        pathname: location.pathname,
        hash: location.hash,
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
        memoryHeading: snapshot(memoryHeading),
        searchToggle: snapshot(searchToggle),
        settingsDialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      };
    })()
  `);
}

async function captureSettingsCloseLifecycle(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, settingsUrl('general'), '.aui-settings-dialog');
  const closeButtonBefore = await snapshotTarget(cdp, sessionId, "document.querySelector('.aui-settings-close')");
  const closeButtonHover = await hoverTarget(cdp, sessionId, "document.querySelector('.aui-settings-close')");
  const closeButtonFocus = await focusTarget(cdp, sessionId, "document.querySelector('.aui-settings-close')");
  const closeClick = await clickHitPoint(cdp, sessionId, "document.querySelector('.aui-settings-close')");
  await waitFor(
    async () => evaluate(cdp, sessionId, "location.pathname === '/new' && location.hash === '' && !document.querySelector('.aui-settings-dialog')"),
    'settings Close button removes hash and closes dialog',
  );
  const afterCloseButton = await evaluate(cdp, sessionId, `({
    pathname: location.pathname,
    hash: location.hash,
    dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
    customizeSurfacePresent: Boolean(document.querySelector('.aui-customize-overview')),
    newChatSurfacePresent: Boolean(document.querySelector('.aui-new-chat')),
  })`);

  await navigateAndWait(cdp, sessionId, settingsUrl('usage'), '.aui-settings-dialog');
  const beforeEscape = await evaluate(cdp, sessionId, `({
    pathname: location.pathname,
    hash: location.hash,
    dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
    activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
  })`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }, sessionId);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }, sessionId);
  await waitFor(
    async () => evaluate(cdp, sessionId, "location.pathname === '/new' && location.hash === '' && !document.querySelector('.aui-settings-dialog')"),
    'settings Escape removes hash and closes dialog',
  );
  const afterEscape = await evaluate(cdp, sessionId, `({
    pathname: location.pathname,
    hash: location.hash,
    dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
    customizeSurfacePresent: Boolean(document.querySelector('.aui-customize-overview')),
    newChatSurfacePresent: Boolean(document.querySelector('.aui-new-chat')),
  })`);

  return {
    closeButtonBefore,
    closeButtonHover,
    closeButtonFocus,
    closeClick,
    afterCloseButton,
    beforeEscape,
    afterEscape,
  };
}

async function captureSettingsConnectorsOpen(cdp, sessionId) {
  const actionExpression =
    "document.querySelector('.aui-settings-section[data-section=\"customize-connectors\"] .aui-settings-inline-action')";
  const before = await snapshotTarget(cdp, sessionId, actionExpression);
  const click = await clickHitPoint(cdp, sessionId, actionExpression);
  await waitFor(async () => evaluate(cdp, sessionId, "location.pathname === '/customize/connectors' && !document.querySelector('.aui-settings-dialog')"), 'settings connector Open navigation');
  return evaluate(cdp, sessionId, `
    (() => ({
      before: ${JSON.stringify(before)},
      click: ${JSON.stringify(click)},
      pathname: location.pathname,
      hash: location.hash,
      settingsDialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      connectorsSurfacePresent: Boolean(document.querySelector('.aui-connector-list-panel')),
      headingText: document.querySelector('.aui-connector-list-panel h1')?.textContent?.trim() ?? null,
    }))()
  `);
}

async function captureSettingsSkillsOpen(cdp, sessionId) {
  const actionExpression =
    "document.querySelector('.aui-settings-section[data-section=\"customize-skills\"] .aui-settings-inline-action')";
  const before = await snapshotTarget(cdp, sessionId, actionExpression);
  const click = await clickHitPoint(cdp, sessionId, actionExpression);
  await waitFor(async () => evaluate(cdp, sessionId, "location.pathname === '/customize/skills' && !document.querySelector('.aui-settings-dialog')"), 'settings Skills Add navigation');
  return evaluate(cdp, sessionId, `
    (() => ({
      before: ${JSON.stringify(before)},
      click: ${JSON.stringify(click)},
      pathname: location.pathname,
      hash: location.hash,
      settingsDialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      skillsSurfacePresent: Boolean(document.querySelector('.aui-connector-list-panel[aria-label="Skills"]')),
      headingText: document.querySelector('.aui-connector-list-panel[aria-label="Skills"] h1')?.textContent?.trim() ?? null,
    }))()
  `);
}

async function captureSettingsPluginsOpen(cdp, sessionId) {
  const actionExpression =
    "document.querySelector('.aui-settings-section[data-section=\"customize-plugins\"] .aui-settings-inline-action')";
  const before = await snapshotTarget(cdp, sessionId, actionExpression);
  const click = await clickHitPoint(cdp, sessionId, actionExpression);
  await waitFor(async () => evaluate(cdp, sessionId, "location.pathname === '/customize' && !document.querySelector('.aui-settings-dialog')"), 'settings Plugins Add navigation');
  return evaluate(cdp, sessionId, `
    (() => ({
      before: ${JSON.stringify(before)},
      click: ${JSON.stringify(click)},
      pathname: location.pathname,
      hash: location.hash,
      settingsDialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      pluginsSurfacePresent: Boolean(document.querySelector('.aui-customize-overview')),
      browsePluginsPresent: Array.from(document.querySelectorAll('.aui-customize-overview button')).some((button) => button.textContent.replace(/\\s+/g, ' ').trim().includes('Browse plugins')),
    }))()
  `);
}

async function captureSettingsDeveloperControlChanges(cdp, sessionId) {
  const before = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const options = (select) => Array.from(select?.options ?? []).map((option) => ({
        value: option.value,
        text: option.textContent?.trim() ?? '',
        selected: option.selected,
      }));
      const selectedOptionText = (select) => select?.selectedOptions?.[0]?.textContent?.trim() ?? null;
      const classifySwitch = document.querySelector('input[role="switch"][aria-label="Classify session states"]');
      const codeAppearanceSelect = document.querySelector('select[aria-label="Code appearance"]');
      const codeFontSelect = document.querySelector('select[aria-label="Code font family"]');
      return {
        classifySwitch: snapshot(classifySwitch),
        codeAppearanceSelect: snapshot(codeAppearanceSelect),
        codeAppearanceOptions: options(codeAppearanceSelect),
        codeAppearanceSelectedOptionText: selectedOptionText(codeAppearanceSelect),
        codeFontSelect: snapshot(codeFontSelect),
        codeFontOptions: options(codeFontSelect),
        codeFontSelectedOptionText: selectedOptionText(codeFontSelect),
      };
    })()
  `);
  const switchClick = await clickHitPoint(cdp, sessionId, "document.querySelector('input[role=\"switch\"][aria-label=\"Classify session states\"]')");
  const after = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const options = (select) => Array.from(select?.options ?? []).map((option) => ({
        value: option.value,
        text: option.textContent?.trim() ?? '',
        selected: option.selected,
      }));
      const selectedOptionText = (select) => select?.selectedOptions?.[0]?.textContent?.trim() ?? null;
      const events = {
        codeAppearanceInput: false,
        codeAppearanceChange: false,
        codeFontInput: false,
        codeFontChange: false,
      };
      const setNativeValue = (element, value) => {
        const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        setter?.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        if (element.getAttribute('aria-label') === 'Code appearance') events.codeAppearanceInput = true;
        if (element.getAttribute('aria-label') === 'Code font family') events.codeFontInput = true;
        element.dispatchEvent(new Event('change', { bubbles: true }));
        if (element.getAttribute('aria-label') === 'Code appearance') events.codeAppearanceChange = true;
        if (element.getAttribute('aria-label') === 'Code font family') events.codeFontChange = true;
      };
      const codeAppearanceSelect = document.querySelector('select[aria-label="Code appearance"]');
      const codeFontSelect = document.querySelector('select[aria-label="Code font family"]');
      if (codeAppearanceSelect) setNativeValue(codeAppearanceSelect, 'dark');
      if (codeFontSelect) setNativeValue(codeFontSelect, 'JetBrains Mono');
      const afterCodeAppearanceSelect = document.querySelector('select[aria-label="Code appearance"]');
      const afterCodeFontSelect = document.querySelector('select[aria-label="Code font family"]');
      return {
        method: 'native-select-value-set-with-input-change-events',
        events,
        classifySwitch: snapshot(document.querySelector('input[role="switch"][aria-label="Classify session states"]')),
        codeAppearanceSelect: snapshot(afterCodeAppearanceSelect),
        codeAppearanceOptions: options(afterCodeAppearanceSelect),
        codeAppearanceSelectedOptionText: selectedOptionText(afterCodeAppearanceSelect),
        codeFontSelect: snapshot(afterCodeFontSelect),
        codeFontOptions: options(afterCodeFontSelect),
        codeFontSelectedOptionText: selectedOptionText(afterCodeFontSelect),
      };
    })()
  `);
  return { before, switchClick, after };
}

async function captureSettingsExperiencePolicyChange(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const policySelect = document.querySelector('select[aria-label="Select default policy"]');
      const options = (select) => Array.from(select?.options ?? []).map((option) => ({
        value: option.value,
        text: option.textContent?.trim() ?? '',
        selected: option.selected,
      }));
      const selectedOptionText = (select) => select?.selectedOptions?.[0]?.textContent?.trim() ?? null;
      const before = snapshot(policySelect);
      const beforeOptions = options(policySelect);
      const beforeSelectedOptionText = selectedOptionText(policySelect);
      let inputEventDispatched = false;
      let changeEventDispatched = false;
      if (policySelect) {
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
        setter?.call(policySelect, 'allow');
        policySelect.dispatchEvent(new Event('input', { bubbles: true }));
        inputEventDispatched = true;
        policySelect.dispatchEvent(new Event('change', { bubbles: true }));
        changeEventDispatched = true;
      }
      const afterSelect = document.querySelector('select[aria-label="Select default policy"]');
      return {
        before,
        beforeOptions,
        beforeSelectedOptionText,
        method: 'native-select-value-set-with-input-change-events',
        inputEventDispatched,
        changeEventDispatched,
        after: snapshot(afterSelect),
        afterOptions: options(afterSelect),
        afterSelectedOptionText: selectedOptionText(afterSelect),
      };
    })()
  `);
}

async function captureSettingsActionReceipt(cdp, sessionId, { section, rowTitle, expectedDialogLabel }) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes[section] ?? section), '.aui-settings-dialog');
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(80);
  const actionRowExpression =
    `Array.from(document.querySelectorAll('.aui-settings-section button')).find((element) => element.querySelector('strong')?.textContent?.trim() === ${JSON.stringify(rowTitle)}) ?? Array.from(document.querySelectorAll('button.aui-settings-large-row')).find((element) => (element.textContent || '').replace(/\\s+/g, ' ').trim().includes(${JSON.stringify(rowTitle)})) ?? Array.from(document.querySelectorAll('.aui-settings-privacy-data-row')).find((row) => row.querySelector('span')?.textContent?.trim() === ${JSON.stringify(rowTitle)})?.querySelector('button')`;
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  const before = await snapshotTarget(cdp, sessionId, actionRowExpression);
  if (!before?.rect) throw new Error(`settings action receipt row target missing rect for ${rowTitle}`);
  const actionClick = await clickHitPoint(cdp, sessionId, actionRowExpression);
  await waitFor(
    async () =>
      evaluate(
        cdp,
        sessionId,
        `(() => {
          const result = document.querySelector('.aui-settings-action-result[role="status"][aria-live="polite"]');
          return result?.getAttribute('aria-label') === ${JSON.stringify(expectedDialogLabel)};
        })()`,
      ),
    'settings action receipt status',
  );
  const receipt = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const hitTest = ${hitTestTargetFunctionSource()};
      const result = document.querySelector('.aui-settings-action-result[role="status"][aria-live="polite"]');
      const doneButton = Array.from(result?.querySelectorAll('button') ?? []).find((button) => button.textContent?.trim() === 'Done');
      doneButton?.scrollIntoView({ block: 'center', inline: 'center' });
      return {
        result: snapshot(result),
        ariaLive: result?.getAttribute('aria-live') ?? null,
        status: result?.querySelector('.aui-settings-action-status')?.textContent?.trim() ?? null,
        statusClass: result?.querySelector('.aui-settings-action-status')?.className ?? null,
        title: result?.querySelector('strong')?.textContent?.trim() ?? null,
        summary: result?.querySelector('p')?.textContent?.trim() ?? null,
        details: Array.from(result?.querySelectorAll('li') ?? []).map((item) => item.textContent?.trim() ?? ''),
        metadata: Object.fromEntries(
          Array.from(result?.querySelectorAll('dl > div') ?? [])
            .map((row) => [
              row.querySelector('dt')?.textContent?.trim() ?? '',
              row.querySelector('dd')?.textContent?.trim() ?? '',
            ])
            .filter(([key]) => Boolean(key)),
        ),
        doneButton: snapshot(doneButton),
        doneButtonHit: hitTest(doneButton),
      };
    })()
  `);
  if (!receipt?.doneButton?.rect) throw new Error('settings action receipt Done target missing rect');
  const doneButtonExpression =
    "Array.from(document.querySelectorAll('.aui-settings-action-result[role=\"status\"][aria-live=\"polite\"] button')).find((button) => button.textContent?.trim() === 'Done')";
  const doneButtonBefore = await snapshotTarget(cdp, sessionId, doneButtonExpression);
  const doneButtonHover = await hoverTarget(cdp, sessionId, doneButtonExpression);
  const doneButtonFocus = await focusTarget(cdp, sessionId, doneButtonExpression);
  const doneClick = await clickHitPoint(
    cdp,
    sessionId,
    doneButtonExpression,
  );
  await waitFor(
    async () => evaluate(cdp, sessionId, "!document.querySelector('.aui-settings-action-result[role=\"status\"][aria-live=\"polite\"]')"),
    'settings action receipt Done clears status',
  );
  const afterDone = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        resultPresent: Boolean(document.querySelector('.aui-settings-action-result[role="status"][aria-live="polite"]')),
        actionRow: snapshot(${actionRowExpression}),
      };
    })()
  `);
  return {
    before,
    actionClick,
    receipt,
    doneButtonBefore,
    doneButtonHover,
    doneButtonFocus,
    doneClick,
    afterDone,
  };
}

async function captureSettingsSessionMenu(cdp, sessionId, { section, buttonExpression }) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes[section] ?? section), '.aui-settings-dialog');
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(80);
  const before = await snapshotTarget(cdp, sessionId, buttonExpression);
  if (!before?.rect) throw new Error('settings session menu button target missing rect');
  const actionClick = await clickHitPoint(cdp, sessionId, buttonExpression);
  await waitFor(
    async () => evaluate(cdp, sessionId, "Boolean(document.querySelector('.aui-settings-session-menu[role=\"menu\"]'))"),
    'settings session menu opens',
  );
  const menu = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const hitTest = ${hitTestTargetFunctionSource()};
      const menu = document.querySelector('.aui-settings-session-menu[role="menu"]');
      const item = menu?.querySelector('[role="menuitem"]');
      return {
        menu: snapshot(menu),
        item: snapshot(item),
        itemHit: hitTest(item),
      };
    })()
  `);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1, y: 1, button: 'left', clickCount: 1 }, sessionId);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1, y: 1, button: 'left', clickCount: 1 }, sessionId);
  await waitFor(
    async () => evaluate(cdp, sessionId, "!document.querySelector('.aui-settings-session-menu[role=\"menu\"]')"),
    'settings session menu closes',
  );
  const afterClose = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        menuPresent: Boolean(document.querySelector('.aui-settings-session-menu[role="menu"]')),
        actionButton: snapshot(${buttonExpression}),
      };
    })()
  `);
  return {
    before,
    actionClick,
    menu,
    afterClose,
  };
}

async function captureSettingsSearchResults(cdp, sessionId) {
  await setSettingsSearchQuery(cdp, sessionId, 'usage');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelectorAll('.aui-settings-search-results button').length > 0"), 'settings search results for usage');

  const usageResults = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const hitTest = ${hitTestTargetFunctionSource()};
      const resultList = document.querySelector('.aui-settings-search-results');
      const buttons = Array.from(document.querySelectorAll('.aui-settings-search-results button'));
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        list: snapshot(resultList),
        buttons: buttons.map((button) => snapshot(button)),
        hitTests: buttons.map((button) => hitTest(button)),
        firstStrongText: buttons[0]?.querySelector('strong')?.textContent?.trim() ?? null,
        firstSmallText: buttons[0]?.querySelector('small')?.textContent?.trim() ?? null,
      };
    })()
  `);

  const firstResultExpression = "document.querySelector('.aui-settings-search-results button')";
  const firstResultHover = await hoverTarget(cdp, sessionId, firstResultExpression);
  const firstResultFocus = await focusTarget(cdp, sessionId, firstResultExpression);

  await setSettingsSearchQuery(cdp, sessionId, 'zz-no-settings');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-search-results p')?.textContent?.includes('No matching settings') === true"), 'settings search no results');
  const noResults = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        list: snapshot(document.querySelector('.aui-settings-search-results')),
        message: snapshot(document.querySelector('.aui-settings-search-results p')),
      };
    })()
  `);

  await setSettingsSearchQuery(cdp, sessionId, 'Customize');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelector('.aui-settings-search-results p')?.textContent?.includes('No matching settings') === true"), 'settings search Customize no results');
  const customizeNoResults = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        list: snapshot(document.querySelector('.aui-settings-search-results')),
        message: snapshot(document.querySelector('.aui-settings-search-results p')),
        resultCount: document.querySelectorAll('.aui-settings-search-results button').length,
      };
    })()
  `);

  await setSettingsSearchQuery(cdp, sessionId, 'usage');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelectorAll('.aui-settings-search-results button').length > 0"), 'settings search results before Enter');
  await evaluate(cdp, sessionId, "document.querySelector('.aui-settings-search input')?.focus()");
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }, sessionId);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }, sessionId);
  await waitFor(async () => evaluate(cdp, sessionId, `
    document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'usage' &&
    !document.querySelector('.aui-settings-search-results')
  `), 'settings search Enter selects Usage');
  const afterEnter = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page');
      return {
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
        searchInputValue: document.querySelector('.aui-settings-search input')?.value ?? '',
        resultListPresent: Boolean(document.querySelector('.aui-settings-search-results')),
      };
    })()
  `);

  await setSettingsSearchQuery(cdp, sessionId, 'usage');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelectorAll('.aui-settings-search-results button').length > 0"), 'settings search results before Escape clear');
  const beforeEscapeClear = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        input: snapshot(document.querySelector('.aui-settings-search input')),
        list: snapshot(document.querySelector('.aui-settings-search-results')),
        resultCount: document.querySelectorAll('.aui-settings-search-results button').length,
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      };
    })()
  `);
  await evaluate(cdp, sessionId, "document.querySelector('.aui-settings-search input')?.focus()");
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }, sessionId);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }, sessionId);
  await waitFor(async () => evaluate(cdp, sessionId, `
    document.querySelector('.aui-settings-search input')?.value === '' &&
    !document.querySelector('.aui-settings-search-results') &&
    Boolean(document.querySelector('.aui-settings-dialog'))
  `), 'settings search Escape clears query without closing dialog');
  const afterEscapeClear = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page');
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        input: snapshot(document.querySelector('.aui-settings-search input')),
        resultListPresent: Boolean(document.querySelector('.aui-settings-search-results')),
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
      };
    })()
  `);

  await setSettingsSearchQuery(cdp, sessionId, 'privacy');
  await waitFor(async () => evaluate(cdp, sessionId, "document.querySelectorAll('.aui-settings-search-results button').length > 0"), 'settings search results before click selection');
  const beforeClickSelection = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const hitTest = ${hitTestTargetFunctionSource()};
      const buttons = Array.from(document.querySelectorAll('.aui-settings-search-results button'));
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        list: snapshot(document.querySelector('.aui-settings-search-results')),
        firstButton: snapshot(buttons[0]),
        firstButtonHit: hitTest(buttons[0]),
        firstStrongText: buttons[0]?.querySelector('strong')?.textContent?.trim() ?? null,
        firstSmallText: buttons[0]?.querySelector('small')?.textContent?.trim() ?? null,
        resultCount: buttons.length,
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
      };
    })()
  `);
  if (!beforeClickSelection?.firstButton?.rect) throw new Error('settings search click target missing rect');
  const clickSelectionClick = await clickHitPoint(cdp, sessionId, "document.querySelector('.aui-settings-search-results button')");
  await waitFor(async () => evaluate(cdp, sessionId, `
    document.querySelector('.aui-settings-section')?.getAttribute('data-section') === 'privacy' &&
    document.querySelector('.aui-settings-search input')?.value === '' &&
    !document.querySelector('.aui-settings-search-results')
  `), 'settings search click selects Privacy');
  const afterClickSelection = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page');
      return {
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        resultListPresent: Boolean(document.querySelector('.aui-settings-search-results')),
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
        sectionHeading: snapshot(document.querySelector('.aui-settings-section h2')),
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
      };
    })()
  `);

  const customizeSearchSelections = {};
  for (const item of [
    { key: 'skills', label: 'Skills', query: 'create skill', hash: officialSettingsSectionHashes.skills },
    { key: 'connectors', label: 'Connectors', query: 'browse connectors', hash: officialSettingsSectionHashes.connectors },
    { key: 'plugins', label: 'Plugins', query: 'browse plugins', hash: officialSettingsSectionHashes.plugins },
  ]) {
    customizeSearchSelections[item.key] = await captureSettingsCustomizeSearchSelection(cdp, sessionId, item);
  }

  return {
    usageResults,
    firstResultHover,
    firstResultFocus,
    noResults,
    customizeNoResults,
    afterEnter,
    beforeEscapeClear,
    afterEscapeClear,
    beforeClickSelection,
    clickSelectionClick,
    afterClickSelection,
    customizeSearchSelections,
  };
}

async function captureSettingsCustomizeSearchSelection(cdp, sessionId, { key, label, query, hash }) {
  await navigateAndWait(cdp, sessionId, settingsUrl(officialSettingsSectionHashes.general), '.aui-settings-dialog');
  await setSettingsSearchQuery(cdp, sessionId, query);
  await waitFor(
    async () => evaluate(cdp, sessionId, "document.querySelectorAll('.aui-settings-search-results button').length > 0"),
    `settings search results before selecting ${label}`,
  );
  const before = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const hitTest = ${hitTestTargetFunctionSource()};
      const buttons = Array.from(document.querySelectorAll('.aui-settings-search-results button'));
      return {
        key: ${JSON.stringify(key)},
        label: ${JSON.stringify(label)},
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        pathname: location.pathname,
        hash: location.hash,
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        list: snapshot(document.querySelector('.aui-settings-search-results')),
        firstButton: snapshot(buttons[0]),
        firstButtonHit: hitTest(buttons[0]),
        firstStrongText: buttons[0]?.querySelector('strong')?.textContent?.trim() ?? null,
        firstSmallText: buttons[0]?.querySelector('small')?.textContent?.trim() ?? null,
        resultCount: buttons.length,
      };
    })()
  `);
  if (!before?.firstButton?.rect) throw new Error(`settings search ${label} selection target missing rect`);
  const click = await clickHitPoint(cdp, sessionId, "document.querySelector('.aui-settings-search-results button')");
  await waitFor(
    async () =>
      evaluate(
        cdp,
        sessionId,
        `
          location.pathname === '/new' &&
          location.hash === '#settings/${hash}' &&
          document.querySelector('.aui-settings-section')?.getAttribute('data-section') === ${JSON.stringify(hash)} &&
          document.querySelector('.aui-settings-search input')?.value === '' &&
          !document.querySelector('.aui-settings-search-results') &&
          Boolean(document.querySelector('.aui-settings-dialog'))
        `,
      ),
    `settings search selects ${label}`,
  );
  const after = await evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const activeNav = Array.from(document.querySelectorAll('.aui-settings-nav button, .aui-settings-nav a')).find((button) => button.getAttribute('aria-current') === 'page');
      const section = document.querySelector('.aui-settings-section');
      return {
        key: ${JSON.stringify(key)},
        label: ${JSON.stringify(label)},
        pathname: location.pathname,
        hash: location.hash,
        query: document.querySelector('.aui-settings-search input')?.value ?? '',
        resultListPresent: Boolean(document.querySelector('.aui-settings-search-results')),
        dialogPresent: Boolean(document.querySelector('.aui-settings-dialog')),
        activeSection: section?.getAttribute('data-section') ?? null,
        activeNav: snapshot(activeNav),
        sectionHeading: snapshot(section?.querySelector('h2')),
      };
    })()
  `);

  return { before, click, after };
}

async function setSettingsSearchQuery(cdp, sessionId, query) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await evaluate(cdp, sessionId, `
    (() => {
      const input = document.querySelector('.aui-settings-search input');
      if (!input) throw new Error('Settings search input not found');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(input, ${JSON.stringify(query)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    })()
  `);
  await sleep(120);
}

async function hoverTarget(cdp, sessionId, targetExpression) {
  const before = await snapshotTarget(cdp, sessionId, targetExpression);
  const rect = before?.rect;
  if (!rect) return before;
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2),
  }, sessionId);
  await sleep(120);
  return snapshotTarget(cdp, sessionId, targetExpression);
}

async function focusTarget(cdp, sessionId, targetExpression) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, sessionId);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, sessionId);
  await sleep(80);
  return evaluate(cdp, sessionId, `
    (() => {
      const target = ${targetExpression};
      if (target?.focus) {
        try {
          target.focus({ focusVisible: true });
        } catch {
          target.focus();
        }
      }
      const snapshot = ${snapshotTargetFunctionSource()};
      return {
        active: document.activeElement === target,
        snapshot: snapshot(target),
      };
    })()
  `);
}

async function snapshotTarget(cdp, sessionId, targetExpression) {
  return evaluate(cdp, sessionId, `
    (() => {
      const target = ${targetExpression};
      const snapshot = ${snapshotTargetFunctionSource()};
      return snapshot(target);
    })()
  `);
}

function snapshotTargetFunctionSource() {
  return `((element) => {
    const text = (node) => (node?.textContent || '').replace(/\\s+/g, ' ').trim();
    const rectOf = (node) => {
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return {
        x: Math.round(rect.x * 100) / 100,
        y: Math.round(rect.y * 100) / 100,
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
        top: Math.round(rect.top * 100) / 100,
        right: Math.round(rect.right * 100) / 100,
        bottom: Math.round(rect.bottom * 100) / 100,
        left: Math.round(rect.left * 100) / 100,
      };
    };
    const styleOf = (node) => {
      if (!node) return null;
      const style = getComputedStyle(node);
      return {
        backgroundColor: style.backgroundColor,
        borderColor: style.borderColor,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
        color: style.color,
        display: style.display,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        padding: style.padding,
      };
    };
    return {
      present: Boolean(element),
      ariaCurrent: element?.getAttribute('aria-current') ?? null,
      ariaLabel: element?.getAttribute('aria-label') ?? null,
      placeholder: element?.getAttribute('placeholder') ?? null,
      href: element?.getAttribute('href') ?? null,
      dataSection: element?.getAttribute('data-section') ?? null,
      ariaChecked: element?.getAttribute('aria-checked') ?? null,
      checked: 'checked' in (element ?? {}) ? Boolean(element.checked) : null,
      value: 'value' in (element ?? {}) ? element.value : null,
      role: element?.getAttribute('role') ?? element?.role ?? null,
      tag: element?.tagName?.toLowerCase() ?? null,
      text: text(element),
      rect: rectOf(element),
      style: styleOf(element),
    };
  })`;
}

function hitTestTargetFunctionSource() {
  return `((element) => {
    const text = (node) => (node?.textContent || '').replace(/\\s+/g, ' ').trim();
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      tag: hit?.tagName?.toLowerCase() ?? null,
      text: text(hit),
      role: hit?.getAttribute?.('role') ?? hit?.role ?? null,
      ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
      className: typeof hit?.className === 'string' ? hit.className : null,
    };
  })`;
}

async function clickHitPoint(cdp, sessionId, expression) {
  return evaluate(cdp, sessionId, `
    (() => {
      const snapshot = ${snapshotTargetFunctionSource()};
      const element = ${expression};
      if (!element) return null;
      element.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = element.getBoundingClientRect();
      const clientX = rect.left + rect.width / 2;
      const clientY = rect.top + rect.height / 2;
      const rawHit = document.elementFromPoint(clientX, clientY);
      const target = rawHit?.closest?.('button,[role="button"],[role="menuitem"],a,input,textarea,select') ?? element;
      const eventInit = { bubbles: true, cancelable: true, view: window, clientX, clientY, button: 0 };
      target.dispatchEvent(new MouseEvent('mousemove', eventInit));
      target.dispatchEvent(new MouseEvent('mousedown', eventInit));
      target.dispatchEvent(new MouseEvent('mouseup', eventInit));
      target.dispatchEvent(new MouseEvent('click', eventInit));
      return {
        method: 'hit-point-mouse-events',
        x: Math.round(clientX),
        y: Math.round(clientY),
        target: snapshot(target),
        rawHit: snapshot(rawHit),
      };
    })()
  `);
}

async function navigateAndWait(cdp, sessionId, url, selector) {
  await cdp.send('Page.navigate', { url }, sessionId);
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`);
    return result === true;
  }, `selector ${selector} after navigating to ${url}`);
  await sleep(750);
}

async function evaluate(cdp, sessionId, expression) {
  try {
    const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (result.exceptionDetails) {
      const details = result.exceptionDetails.exception?.description ?? result.exceptionDetails.exception?.value ?? result.exceptionDetails.text;
      throw new Error(details ?? 'Runtime.evaluate failed');
    }
    return result.result?.value;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('CDP command timed out: Runtime.evaluate') || message.includes('Object reference chain is too long')) {
      throw new Error(`${message}: ${compactExpressionForLog(expression)}`);
    }
    throw error;
  }
}

function compactExpressionForLog(expression) {
  return expression.replace(/\s+/g, ' ').trim().slice(0, 320);
}

async function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  const eventHandlers = new Map();
  let nextId = 1;
  let receivedMessages = 0;
  let lastMessageError = '';
  let intentionalClose = false;

  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  socket.addEventListener('message', (event) => {
    receivedMessages += 1;
    let payload;
    try {
      payload = JSON.parse(event.data);
    } catch (error) {
      lastMessageError = error instanceof Error ? error.message : String(error);
      return;
    }
    if (!payload.id) {
      const handlers = eventHandlers.get(payload.method);
      if (handlers) {
        for (const handler of handlers) handler(payload);
      }
      return;
    }
    if (!pending.has(payload.id)) return;
    const { resolve, reject, timeout } = pending.get(payload.id);
    clearTimeout(timeout);
    pending.delete(payload.id);
    if (payload.error) reject(new Error(JSON.stringify(payload.error)));
    else resolve(payload.result ?? {});
  });

  socket.addEventListener('close', () => {
    for (const [id, request] of pending.entries()) {
      clearTimeout(request.timeout);
      pending.delete(id);
      if (intentionalClose) {
        request.resolve({});
        continue;
      }
      const expressionSummary = typeof request.params?.expression === 'string'
        ? `; expression=${JSON.stringify(request.params.expression.slice(0, 240))}`
        : '';
      request.reject(new Error(`CDP connection closed before response: ${request.method}${expressionSummary}; receivedMessages=${receivedMessages}; lastMessageError=${lastMessageError || 'none'}`));
    }
  });

  return {
    on(method, handler) {
      const handlers = eventHandlers.get(method) ?? new Set();
      handlers.add(handler);
      eventHandlers.set(method, handlers);
      return () => handlers.delete(handler);
    },
    send(method, params = {}, sessionId) {
      const id = nextId++;
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      socket.send(JSON.stringify(payload));
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          if (!pending.has(id)) return;
          pending.delete(id);
          const expressionSummary = typeof params.expression === 'string'
            ? `; expression=${JSON.stringify(params.expression.slice(0, 240))}`
            : '';
          reject(new Error(`CDP command timed out: ${method}${expressionSummary}; readyState=${socket.readyState}; receivedMessages=${receivedMessages}; lastMessageError=${lastMessageError || 'none'}`));
        }, cdpCommandTimeoutMs);
        pending.set(id, { resolve, reject, timeout, method, params });
      });
    },
    close() {
      intentionalClose = true;
      socket.close();
      return Promise.resolve();
    },
  };
}

async function waitForChromeBrowserWebSocket() {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${cdpPort}/json/version`);
      if (response.ok) {
        const body = await response.json();
        if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl;
      }
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`Chrome browser debugging target on port ${cdpPort} did not become available`);
}

async function findChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium-1228', 'chrome-win64', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium-1194', 'chrome-win', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1228', 'chrome-win64', 'headless_shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1194', 'chrome-win', 'headless_shell.exe'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      await stat(candidate);
      return candidate;
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error('Chrome was not found. Set CHROME_PATH to a Chrome or Chromium executable.');
}

async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitFor(predicate, label) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function settingsUrl(hashSection) {
  return `http://127.0.0.1:${webPort}${settingsRouteForHash(hashSection)}`;
}

function settingsRouteForHash(hashSection) {
  const route = Object.entries(officialSettingsSectionHashes)
    .map(([key, hash]) => [hash, officialSettingsSectionRoutes[key]])
    .find(([hash]) => hash === hashSection)?.[1];
  return route ?? `/new#settings/${hashSection}`;
}

async function findAvailablePort(startPort) {
  for (let port = startPort; port < startPort + 200; port += 1) {
    const available = await new Promise((resolve) => {
      const server = createServer();
      server.once('error', () => resolve(false));
      server.once('listening', () => {
        server.close(() => resolve(true));
      });
      server.listen(port, '127.0.0.1');
    });
    if (available) return port;
  }
  throw new Error(`No available local port found from ${startPort}`);
}

function withSpawnError(child) {
  child.on('error', (error) => {
    child.spawnError = error;
  });
  return child;
}

async function killProcessTree(child) {
  if (!child?.pid) return;
  if (process.platform === 'win32') {
    await new Promise((resolve) => {
      if (child.exitCode !== null) {
        resolve();
        return;
      }
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      const timeout = setTimeout(resolve, 5000);
      killer.on('error', () => {
        clearTimeout(timeout);
        resolve();
      });
      killer.on('close', () => {
        clearTimeout(timeout);
        resolve();
      });
    });
    await killCurrentChromeSettingsSmokeProcesses();
    return;
  }
  child.kill('SIGTERM');
  await new Promise((resolve) => {
    const timeout = setTimeout(resolve, 5000);
    child.once('close', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

function killCurrentChromeSettingsSmokeProcesses() {
  if (process.platform !== 'win32') return Promise.resolve();

  const profileNeedle = chromeProfileDir.replace(/'/g, "''");
  const portNeedle = `--remote-debugging-port=${cdpPort}`.replace(/'/g, "''");
  const command = [
    '$profile = ' + `'${profileNeedle}'`,
    '$port = ' + `'${portNeedle}'`,
    "Get-CimInstance Win32_Process | Where-Object {",
    "  ($_.Name -in @('chrome.exe','headless_shell.exe')) -and",
    "  ($_.CommandLine -like ('*' + $profile + '*') -or $_.CommandLine -like ('*' + $port + '*'))",
    '} | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
  ].join('; ');

  return new Promise((resolve) => {
    const killer = spawn('powershell.exe', ['-NoProfile', '-Command', command], {
      stdio: 'ignore',
      windowsHide: true,
    });
    const timeout = setTimeout(resolve, 5000);
    killer.on('error', () => {
      clearTimeout(timeout);
      resolve();
    });
    killer.on('close', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function rmWithRetry(targetPath, options) {
  let lastError;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      await rm(targetPath, options);
      return;
    } catch (error) {
      lastError = error;
      await sleep(1000);
    }
  }

  if (isBusyCleanupError(lastError)) {
    console.warn(`warning: temporary cleanup deferred for locked path ${targetPath}`);
    return;
  }
  throw lastError;
}

function isBusyCleanupError(error) {
  return ['EBUSY', 'ENOTEMPTY', 'EPERM'].includes(error?.code);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replaceAll(path.sep, '/');
}
