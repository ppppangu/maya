import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  officialMcpBootstrapStreamEventTypes,
  officialResponsiveViewportMatrix,
} from '../projects/claude-protocol/src/official.ts';
import {
  workspaceMobileSidebarMaxWidth,
  workspaceShouldForceClosedSidebar,
} from '@maya/assistant-ui/routes';
import { collectSummaryFetchEvents } from './browser-summary-helpers.mjs';
import { sanitizeEvidencePayload } from './evidence-sanitizers.mjs';
import { projectMutationRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const backendPort = Number(process.env.PROJECTS_BROWSER_BACKEND_PORT ?? 8997);
const webPort = Number(process.env.PROJECTS_BROWSER_WEB_PORT ?? 5197);
const cdpPort = process.env.PROJECTS_BROWSER_CDP_PORT
  ? Number(process.env.PROJECTS_BROWSER_CDP_PORT)
  : await chooseFreeLoopbackPort();
const cdpCommandTimeoutMs = Number(process.env.PROJECTS_BROWSER_CDP_TIMEOUT_MS ?? 180000);
const chromeOnceTimeoutMs = Number(process.env.PROJECTS_BROWSER_CHROME_ONCE_TIMEOUT_MS ?? 45000);
const projectId = process.env.PROJECTS_BROWSER_PROJECT_ID ?? 'proj-evidence-review';
const projectsSmokeRunId = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;
const visualViewport = {
  width: Number(process.env.PROJECTS_BROWSER_VIEWPORT_WIDTH ?? 1707),
  height: Number(process.env.PROJECTS_BROWSER_VIEWPORT_HEIGHT ?? 876),
};
const officialChromeDetailInteractionsViewport = {
  width: 1707,
  height: 932,
};
const projectComposerAddButtonSelector =
  '.aui-project-composer-card button[aria-label="Add files"], .aui-project-composer-card button[aria-label="Add files, connectors, and more"]';
const projectComposerExpandedAddButtonSelector =
  '.aui-project-composer-card button[aria-label="Add files"][aria-expanded="true"], .aui-project-composer-card button[aria-label="Add files, connectors, and more"][aria-expanded="true"]';
const viewportMatrixViewports = officialResponsiveViewportMatrix;
const tempStorePath = path.join(workspace, '.tmp', `projects-browser-smoke-${projectsSmokeRunId}.json`);
const chromeProfileDir = path.join(workspace, '.tmp', `chrome-projects-smoke-${projectsSmokeRunId}`);
const projectsSmokeLockPath = path.join(workspace, '.tmp', 'projects-browser-smoke.lock');
const projectsSmokeStagingDir = path.join(workspace, '.tmp', `projects-browser-smoke-output-${projectsSmokeRunId}`);
const projectsCaptureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'projects-list-detail');
const actionPath = path.join(projectsCaptureDir, 'action.json');
const screenshotPath = path.join(projectsCaptureDir, 'screenshot.png');
const smokeSummaryPath = path.join(projectsCaptureDir, 'browser-smoke-summary.json');
const browserNetworkPath = path.join(projectsCaptureDir, 'browser-network.ndjson');
const stagingActionPath = path.join(projectsSmokeStagingDir, 'action.json');
const stagingScreenshotPath = path.join(projectsSmokeStagingDir, 'screenshot.png');
const stagingSmokeSummaryPath = path.join(projectsSmokeStagingDir, 'browser-smoke-summary.json');
const stagingBrowserNetworkPath = path.join(projectsSmokeStagingDir, 'browser-network.ndjson');
const firstViewportScreenshotPath = process.env.PROJECTS_BROWSER_FIRST_VIEWPORT_SCREENSHOT_PATH
  ? path.resolve(process.env.PROJECTS_BROWSER_FIRST_VIEWPORT_SCREENSHOT_PATH)
  : null;
const traceProjectsSmoke = process.env.PROJECTS_BROWSER_TRACE === '1';

function trace(message, details) {
  if (!traceProjectsSmoke) return;
  const suffix = details === undefined ? '' : ` ${JSON.stringify(details)}`;
  console.error(`[projects-smoke] ${message}${suffix}`);
}

// `pnpm verify:projects-visual` compares this smoke summary against official Projects visual evidence,
// including exact Projects viewport matrix layout anchors and shared /new/Project composer source wiring,
// archived Project composer/send disabled lifecycle, and all Projects hit-point coordinate visibility
// plus Project list Edit details PUT request echo, response shape, permissions, detail/shortcut/list refresh readback, Projects New project button before/hover/focus state, Projects New project button exact geometry/style state, Projects Sort button before/hover/focus state, Projects Sort button exact geometry/style state, Projects list search shell/input/icon exact geometry/style state, Projects first row card/title/meta/more-button exact geometry/style state, Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence, Manage access button before/hover/focus state, Manage access button exact geometry/style state, Manage access Close before/hover/focus state,
// Create project Close before/hover/focus state, Create project Close exact geometry/style state, Create project Cancel before/hover/focus state, Create project Cancel exact geometry/style state, Project model button before/hover/focus state,
// list sort menu hit-point open/Date created/Last updated restore lifecycle with projects_v2 query/pagination/order readback, list Edit details PUT/save/list-refresh protocol with derived mutation-key guard, Project detail Edit details PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, Project instructions PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards,
// model/voice menu structure and selected-state assertions,
// official-live-projects-cloudflare-blocked, and
// official-live-projects-login-boundary-2026-06-23 shape-only DOM/layout/network boundary evidence without unsafe account paths.
const children = [];
let projectsSmokeLockHandle;

try {
  trace('start');
  await mkdir(path.dirname(tempStorePath), { recursive: true });
  projectsSmokeLockHandle = await acquireProjectsSmokeLock();
  await mkdir(chromeProfileDir, { recursive: true });
  await mkdir(projectsCaptureDir, { recursive: true });
  await mkdir(projectsSmokeStagingDir, { recursive: true });
  if (firstViewportScreenshotPath) await mkdir(path.dirname(firstViewportScreenshotPath), { recursive: true });

  trace('start backend', { backendPort });
  const backend = startBackend();
  children.push(backend);
  await waitForHttp(`http://127.0.0.1:${backendPort}/health`, 15000);

  trace('start web', { webPort });
  const web = startWeb();
  children.push(web);
  await waitForHttp(`http://127.0.0.1:${webPort}/projects`, 20000);

  trace('find chrome');
  const chromePath = await findChromePath();
  trace('dump projects dom');
  const projectsDom = await dumpDom(chromePath, `http://127.0.0.1:${webPort}/projects`, '.aui-projects-surface');
  const detailUrl = `http://127.0.0.1:${webPort}/project/${encodeURIComponent(projectId)}`;
  const projectsUrl = `http://127.0.0.1:${webPort}/projects`;
  const customizeUrl = `http://127.0.0.1:${webPort}/customize`;
  const customizeConnectorsUrl = `http://127.0.0.1:${webPort}/customize/connectors`;
  const customizeSkillsUrl = `http://127.0.0.1:${webPort}/customize/skills`;
  trace('capture project interactions');
  const projectInteractions = await smokeProjectInteractions(chromePath, projectsUrl, detailUrl, customizeUrl, customizeConnectorsUrl, customizeSkillsUrl);
  trace('dump detail dom');
  const detailDom = await dumpDom(chromePath, detailUrl, '.aui-project-detail-surface');
  trace('capture screenshot');
  await captureScreenshot(chromePath, detailUrl, stagingScreenshotPath);

  const requiredDomText = [
    [projectsDom, 'Projects'],
    [projectsDom, 'Search projects...'],
    [projectsDom, 'Evidence review'],
    [detailDom, 'Evidence review'],
    [detailDom, 'How can I help you today?'],
    [detailDom, 'Project context'],
  ];
  const missingDomText = requiredDomText.filter(([dom, text]) => !dom.includes(text)).map(([, text]) => text);
  if (missingDomText.length) throw new Error(`headless Chrome DOM missed expected project text: ${missingDomText.join(', ')}`);

  const expectedBackendRequests = projectsSmokeBackendRequests();
  const routeChecks = await Promise.all(
    expectedBackendRequests.map((item) => requestJson(item.method ?? 'GET', `http://127.0.0.1:${backendPort}${item.path}`, item.body)),
  );
  const badStatuses = routeChecks
    .map((response, index) => ({
      category: expectedBackendRequests[index].category,
      method: expectedBackendRequests[index].method ?? 'GET',
      path: expectedBackendRequests[index].path,
      status: response.status,
    }))
    .filter((response) => response.status >= 400);
  if (badStatuses.length) throw new Error(`backend route checks failed: ${JSON.stringify(badStatuses)}`);

  let smokeSummary = {
    ok: true,
    runId: projectsSmokeRunId,
    source: 'local-controlled-projects-browser-smoke',
    renderedRoutes: ['/projects', `/project/${projectId}`, '/customize', '/customize/connectors', '/customize/skills'],
    checkedBackendRequests: expectedBackendRequests.map((item, index) => ({
      category: item.category,
      method: item.method ?? 'GET',
      path: item.path,
      status: routeChecks[index].status,
      requestBodyShape: item.body === undefined ? null : summarizeBodyShape(item.body),
      responseBodyShape: summarizeBodyShape(routeChecks[index].body),
    })),
    checkedBackendCategories: checkedBackendCategories(expectedBackendRequests),
    domSummary: {
      projectsHasEvidenceReview: projectsDom.includes('Evidence review'),
      detailHasProjectPrompt: detailDom.includes('How can I help you today?'),
      detailHasProjectContext: detailDom.includes('Project context'),
    },
    interactions: {
      ...projectInteractions,
    },
    screenshot: {
      path: relativePath(screenshotPath),
      route: `/project/${projectId}`,
      viewport: visualViewport,
      source: 'local-controlled-projects-browser-smoke',
      origin: 'local-localhost-controlled',
      officialClaudeAi: false,
    },
    screenshotPath: relativePath(screenshotPath),
  };
  smokeSummary = sanitizeEvidencePayload(smokeSummary);
  const browserNetworkRecords = collectBrowserNetworkRecords(smokeSummary);
  smokeSummary.browserNetwork = {
    path: relativePath(browserNetworkPath),
    runId: projectsSmokeRunId,
    recordCount: browserNetworkRecords.length,
    source: 'local-controlled-projects-browser-smoke',
    origin: 'local-localhost-controlled',
    derivedFrom: 'browser-smoke-summary.json fetchEvents',
    credentialValuesPersisted: false,
    browserProfileDataPersisted: false,
  };
  await writeFile(stagingBrowserNetworkPath, `${browserNetworkRecords.map((record) => JSON.stringify(record)).join('\n')}\n`, 'utf8');
  await writeFile(stagingSmokeSummaryPath, `${JSON.stringify(smokeSummary, null, 2)}\n`, 'utf8');
  await updateProjectsActionScreenshotEvidence(smokeSummary.screenshot, stagingActionPath);
  await publishProjectsSmokeEvidence();
  trace('complete');
  console.log(JSON.stringify(smokeSummary, null, 2));
} finally {
  for (const child of children.reverse()) {
    await killProcessTree(child);
  }
  await rm(tempStorePath, { force: true });
  await rmWithRetry(chromeProfileDir, { recursive: true, force: true });
  await rmWithRetry(projectsSmokeStagingDir, { recursive: true, force: true });
  await releaseProjectsSmokeLock();
}

async function acquireProjectsSmokeLock() {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const handle = await open(projectsSmokeLockPath, 'wx');
      await handle.writeFile(`${JSON.stringify({
        pid: process.pid,
        runId: projectsSmokeRunId,
        startedAt: new Date().toISOString(),
      })}\n`);
      return handle;
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error;
      const lockInfo = await readProjectsSmokeLockInfo();
      if (attempt === 0 && lockInfo?.pid && !(await isProcessRunning(lockInfo.pid))) {
        await rm(projectsSmokeLockPath, { force: true });
        continue;
      }
      throw new Error(
        `Projects browser smoke is already running or left an active lock at ${projectsSmokeLockPath}: ${JSON.stringify(lockInfo)}`,
      );
    }
  }
  throw new Error(`Could not acquire Projects browser smoke lock at ${projectsSmokeLockPath}`);
}

async function readProjectsSmokeLockInfo() {
  try {
    return JSON.parse(await readFile(projectsSmokeLockPath, 'utf8'));
  } catch {
    return null;
  }
}

async function isProcessRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  if (process.platform === 'win32') {
    return await new Promise((resolve) => {
      const checker = spawn('powershell.exe', ['-NoProfile', '-Command', `if (Get-CimInstance Win32_Process -Filter "ProcessId=${pid}" -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }`], {
        stdio: 'ignore',
        windowsHide: true,
      });
      const timeout = setTimeout(() => {
        checker.kill();
        resolve(true);
      }, 3000);
      checker.on('error', () => {
        clearTimeout(timeout);
        resolve(true);
      });
      checker.on('close', (code) => {
        clearTimeout(timeout);
        resolve(code === 0);
      });
    });
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

async function releaseProjectsSmokeLock() {
  if (!projectsSmokeLockHandle) return;
  try {
    await projectsSmokeLockHandle.close();
  } finally {
    projectsSmokeLockHandle = undefined;
    await rm(projectsSmokeLockPath, { force: true });
  }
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
  const pnpmArgs = ['--filter', '@maya/assistant-web', 'exec', 'vite', '--force', '--host', '127.0.0.1', '--port', String(webPort), '--strictPort'];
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

async function chooseFreeLoopbackPort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : undefined;
      server.close((error) => {
        if (error) reject(error);
        else if (typeof port === 'number') resolve(port);
        else reject(new Error('Could not allocate a local CDP port'));
      });
    });
  });
}

async function dumpDom(chromePath, url, selector) {
  return withCdpPage(chromePath, async (cdp, sessionId) => {
    await navigateAndWait(cdp, sessionId, url, selector);
    return evaluate(cdp, sessionId, 'document.documentElement.outerHTML');
  });
}

async function captureScreenshot(chromePath, url, targetPath) {
  await withCdpPage(chromePath, async (cdp, sessionId) => {
    await navigateAndWait(cdp, sessionId, url, '.aui-project-detail-surface');
    await captureCdpScreenshot(cdp, sessionId, targetPath);
  });
}

async function captureCdpScreenshot(cdp, sessionId, targetPath) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true }, sessionId);
  await writeFile(targetPath, Buffer.from(data, 'base64'));
}

async function updateProjectsActionScreenshotEvidence(screenshot, targetPath) {
  const action = JSON.parse(await readFile(actionPath, 'utf8'));
  action.screenshot = screenshot;
  action.browserSmokeRunId = projectsSmokeRunId;
  await writeFile(targetPath, `${JSON.stringify(action, null, 2)}\n`, 'utf8');
}

async function publishProjectsSmokeEvidence() {
  await replaceEvidenceFile(stagingScreenshotPath, screenshotPath);
  await replaceEvidenceFile(stagingBrowserNetworkPath, browserNetworkPath);
  await replaceEvidenceFile(stagingSmokeSummaryPath, smokeSummaryPath);
  await replaceEvidenceFile(stagingActionPath, actionPath);
}

async function replaceEvidenceFile(sourcePath, targetPath) {
  await retryFileOperation(async () => {
    await rm(targetPath, { force: true });
    try {
      await rename(sourcePath, targetPath);
    } catch (error) {
      if (!isRecoverableReplaceError(error)) throw error;
      await copyFile(sourcePath, targetPath);
      await rm(sourcePath, { force: true });
    }
  });
}

async function retryFileOperation(operation) {
  let lastError;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isRecoverableReplaceError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
  throw lastError;
}

function isRecoverableReplaceError(error) {
  return ['EACCES', 'EPERM', 'EXDEV'].includes(error?.code);
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function collectBrowserNetworkRecords(summary) {
  return collectSummaryFetchEvents(summary?.interactions, ['interactions']).map(({ event, summaryPath, interactionPath, eventIndex }, index) =>
    toBrowserNetworkRecord(event, {
      step: index + 1,
      summaryPath,
      interactionPath,
      eventIndex,
    }),
  );
}

function toBrowserNetworkRecord(event, context) {
  const requestBody = Object.hasOwn(event, 'requestBody') ? sanitizeEvidencePayload(event.requestBody) : undefined;
  const responseBody = Object.hasOwn(event, 'responseBody') ? sanitizeEvidencePayload(event.responseBody) : undefined;
  const requestBodyShape = event.requestBodyShape ?? summarizeBodyShape(requestBody);
  const responseBodyShape = event.responseBodyShape ?? summarizeBodyShape(responseBody);
  const record = {
    schemaVersion: 1,
    runId: projectsSmokeRunId,
    step: context.step,
    source: 'local-controlled-projects-browser-smoke',
    order: context.step,
    method: event.method,
    path: event.path,
    status: event.status,
    requestHeaderNames: [],
    responseHeaderNames: [],
    omittedCredentialHeaderNames: [],
    credentialValuesPersisted: false,
    browserProfileDataPersisted: false,
    request: {
      method: event.method,
      url: event.url ?? null,
      path: event.path,
      body: requestBody ?? null,
      bodyShape: requestBodyShape,
      bodyKeys: bodyKeys(requestBody),
      bodyRedactedFields: [],
      headerNames: [],
      omittedCredentialHeaderNames: [],
    },
    response: {
      status: event.status,
      contentType: event.contentType ?? '',
      body: responseBody ?? null,
      bodyShape: responseBodyShape,
      bodyKeys: bodyKeys(responseBody),
      eventNames: Array.isArray(event.eventNames) ? event.eventNames : [],
      headerNames: [],
    },
    timing: {
      captured: false,
      startTimeMs: null,
      durationMs: null,
    },
    provenance: {
      summaryPath: context.summaryPath,
      interactionPath: context.interactionPath,
      eventIndex: context.eventIndex,
      derivedFrom: 'browser-smoke-summary.json fetchEvents',
      captureKind: 'browser-smoke-fetch-event',
      origin: 'local-localhost-controlled',
      credentialValuesPersisted: false,
      browserProfileDataPersisted: false,
      omittedCredentialHeaderNames: [],
      runId: projectsSmokeRunId,
    },
  };
  return sanitizeEvidencePayload(record);
}

function bodyKeys(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value).sort() : [];
}

async function withCdpPage(chromePath, task) {
  const chrome = startChrome(chromePath);
  let cdp;
  try {
    const wsUrl = await waitForChromeBrowserWebSocket(chrome);
    cdp = await connectCdp(wsUrl);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await configureProjectSmokeSession(cdp, sessionId);
    return await task(cdp, sessionId);
  } finally {
    if (cdp) await cdp.close();
    await killProcessTree(chrome);
  }
}

async function configureProjectSmokeSession(cdp, sessionId) {
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Network.enable', {}, sessionId);
  await cdp.send('Network.setExtraHTTPHeaders', {
    headers: {
      'Accept-Language': 'en-US,en;q=0.9',
    },
  }, sessionId);
  await cdp.send('Emulation.setLocaleOverride', { locale: 'en-US' }, sessionId).catch(() => {});
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      Object.defineProperty(navigator, 'language', { get: () => 'en-US' });
      Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
    `,
  }, sessionId);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: visualViewport.width,
    height: visualViewport.height,
    deviceScaleFactor: 1,
    mobile: false,
  }, sessionId);
}

async function smokeProjectInteractions(chromePath, projectsUrl, detailUrl, customizeUrl, customizeConnectorsUrl, customizeSkillsUrl) {
  const chrome = startChrome(chromePath);
  children.push(chrome);
  let cdp;

  try {
    const wsUrl = await waitForChromeBrowserWebSocket(chrome);
    cdp = await connectCdp(wsUrl);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await configureProjectSmokeSession(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, projectsUrl, '.aui-project-row');
    const listVisualMetrics = await captureProjectListVisualMetrics(cdp, sessionId);
    await ensureProjectsSidebarOpen(cdp, sessionId);
    listVisualMetrics.base.newProjectButtonState = await captureProjectNewProjectButtonState(cdp, sessionId);
    await ensureProjectsSidebarOpen(cdp, sessionId);
    listVisualMetrics.base.sortButtonState = await captureProjectSortButtonState(cdp, sessionId);
    listVisualMetrics.createDialog.closeButtonState = await captureProjectCreateCloseButtonState(cdp, sessionId);
    listVisualMetrics.createDialog.cancelButtonState = await captureProjectCreateCancelButtonState(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, projectsUrl, '.aui-project-row');

    const projectDetailChromeViewportMetrics = await captureProjectDetailChromeViewportMetrics(cdp, sessionId, detailUrl);
    if (!projectDetailChromeViewportMetrics?.viewport) {
      throw new Error(`project detail Chrome viewport metrics missing after capture: ${JSON.stringify(projectDetailChromeViewportMetrics)}`);
    }
    await navigateAndWait(cdp, sessionId, projectsUrl, '.aui-project-row');

    const listEditDetails = await evaluate(cdp, sessionId, `
      (async () => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const waitFor = async (predicate, label) => {
          const deadline = Date.now() + 12000;
          while (Date.now() < deadline) {
            const value = predicate();
            if (value) return value;
            await sleep(50);
          }
          throw new Error('Timed out waiting for ' + label);
        };
        const setNativeValue = (element, value) => {
          element.focus();
          element.select?.();
          const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
          descriptor.set.call(element, value);
          element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: String(value) }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const parseJsonBody = (raw) => {
          try {
            return JSON.parse(raw);
          } catch {
            return raw;
          }
        };
        const summarizeBodyShape = (value) => {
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
        };
        const projectUpdateEvents = [];
        const originalFetch = window.fetch.bind(window);
        window.fetch = async (input, init = {}) => {
          const method = String(init?.method || input?.method || 'GET').toUpperCase();
          const rawUrl = String(input?.url || input);
          const parsed = new URL(rawUrl, location.href);
          const path = parsed.pathname + parsed.search;
          const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
          const response = await originalFetch(input, init);
          const capturesProjectUpdate =
            /^\\/api\\/organizations\\/[^/]+\\/projects\\/[^/?]+$/.test(parsed.pathname) ||
            (method === 'GET' && parsed.pathname.includes('/projects_v2'));
          if (capturesProjectUpdate) {
            let responseBody = null;
            try {
              responseBody = await response.clone().json();
            } catch {
              responseBody = null;
            }
            projectUpdateEvents.push({
              method,
              path,
              status: response.status,
              requestBody,
              requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
              responseBody,
              responseBodyShape: summarizeBodyShape(responseBody),
            });
          }
          return response;
        };

        try {
          const originalTitle = 'Evidence review';
          const editedTitle = 'Evidence review edited';
          const editedDescription = 'Synthetic project used to mirror the projects page layout and controls.';
          const row = await waitFor(
            () => Array.from(document.querySelectorAll('.aui-project-row')).find((item) => item.textContent.includes(originalTitle)),
            'project row',
          );
          row.querySelector('button[aria-label^="More options for"]')?.click();
          const editButton = await waitFor(
            () => Array.from(document.querySelectorAll('.aui-project-row-menu button')).find((item) => item.textContent.trim() === 'Edit details'),
            'Edit details menu item',
          );
          editButton.click();
          const dialog = await waitFor(
            () => document.querySelector('[role="dialog"][aria-label="Edit project details"]'),
            'Edit project details dialog',
          );
          const input = dialog.querySelector('input[name="name"]');
          const textarea = dialog.querySelector('textarea[name="description"]');
          setNativeValue(input, editedTitle);
          setNativeValue(textarea, editedDescription);
          const saveButton = await waitFor(() => dialog.querySelector('button[type="submit"]:not(:disabled)'), 'enabled save button');
          saveButton.click();

          await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Edit project details"]'), 'dialog close');
          await waitFor(() => document.body.textContent.includes(editedTitle), 'updated project title');
          await waitFor(
            () =>
              projectUpdateEvents.some(
                (event) =>
                  event.method === 'PUT' &&
                  /\\/projects\\/[^/?]+$/.test(event.path.split('?')[0]) &&
                  event.status === 202 &&
                  event.requestBody?.name === editedTitle &&
                  event.requestBody?.description === editedDescription,
              ) &&
              projectUpdateEvents.some(
                (event) =>
                  event.method === 'GET' &&
                  event.path.includes('/projects_v2?') &&
                  event.status === 200 &&
                  Array.isArray(event.responseBody?.data) &&
                  event.responseBody.data.some((project) => project?.name === editedTitle),
              ) &&
              projectUpdateEvents.some(
                (event) =>
                  event.method === 'GET' &&
                  event.path.includes('/projects_v2?limit=1&offset=0') &&
                  event.status === 200 &&
                  Array.isArray(event.responseBody?.data) &&
                  event.responseBody.data[0]?.name === editedTitle,
              ),
            'project edit details protocol refresh',
          );

          const updateEvent = projectUpdateEvents.find(
            (event) => event.method === 'PUT' && /\\/projects\\/[^/?]+$/.test(event.path.split('?')[0]) && event.requestBody?.name === editedTitle,
          );
          const refreshedListEvent = projectUpdateEvents.find(
            (event) =>
              event.method === 'GET' &&
              event.path.includes('/projects_v2?') &&
              Array.isArray(event.responseBody?.data) &&
              event.responseBody.data.some((project) => project?.name === editedTitle),
          );

          return {
            dialogOpened: Boolean(dialog),
            originalTitle,
            editedTitle,
            editedDescription,
            titleVisibleAfterSave: document.body.textContent.includes(editedTitle),
            staleShortcutTitleAbsent: !document.body.textContent.includes('Edited Evidence review'),
            updateObserved: Boolean(updateEvent),
            updateStatus: updateEvent?.status ?? null,
            updateRequestKeys: Object.keys(updateEvent?.requestBody ?? {}).sort(),
            updateResponseKeys: Object.keys(updateEvent?.responseBody ?? {}).sort(),
            refreshListObserved: Boolean(refreshedListEvent),
            refreshListStatus: refreshedListEvent?.status ?? null,
            refreshListContainsEditedTitle: Boolean(refreshedListEvent),
            fetchEvents: projectUpdateEvents,
          };
        } finally {
          window.fetch = originalFetch;
        }
      })()
    `);
    await navigateAndWait(cdp, sessionId, projectsUrl, '.aui-project-row');
    const listRowMenuActions = await captureProjectListRowMenuActions(cdp, sessionId);

    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    if (firstViewportScreenshotPath) await captureCdpScreenshot(cdp, sessionId, firstViewportScreenshotPath);
    const detailVisualMetrics = await captureProjectVisualMetrics(cdp, sessionId);
    const detailStarAction = await captureProjectDetailStarAction(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailArchiveUnarchiveAction = await captureProjectDetailArchiveUnarchiveAction(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailInstructionsSaveAction = await captureProjectDetailInstructionsSaveAction(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailEditDetailsSaveAction = await captureProjectDetailEditDetailsSaveAction(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailAccessPanel = await captureProjectDetailAccessPanel(cdp, sessionId);

    const detailAddContext = await evaluate(cdp, sessionId, `
      (async () => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const waitFor = async (predicate, label, timeoutMs = 10000) => {
          const deadline = Date.now() + timeoutMs;
          while (Date.now() < deadline) {
            const value = predicate();
            if (value) return value;
            await sleep(50);
          }
          const timeoutLabel = typeof label === 'function' ? label() : label;
          throw new Error('Timed out waiting for ' + timeoutLabel);
        };
        const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
        const buttonsIn = (root) => Array.from(root.querySelectorAll('button'));
        const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item).includes(label));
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
            color: style.color,
            backgroundColor: style.backgroundColor,
            borderColor: style.borderColor,
            borderStyle: style.borderStyle,
            borderWidth: style.borderWidth,
            borderRadius: style.borderRadius,
            boxShadow: style.boxShadow,
            opacity: style.opacity,
            fontFamily: style.fontFamily,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            lineHeight: style.lineHeight,
            letterSpacing: style.letterSpacing,
            textAlign: style.textAlign,
            padding: style.padding,
            margin: style.margin,
            display: style.display,
          };
        };
        const snapshot = (element) => ({
          text: text(element),
          role: element?.getAttribute?.('role') ?? null,
          ariaLabel: element?.getAttribute?.('aria-label') ?? null,
          ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
          ariaChecked: element?.getAttribute?.('aria-checked') ?? null,
          ariaSelected: element?.getAttribute?.('aria-selected') ?? null,
          ariaDisabled: element?.getAttribute?.('aria-disabled') ?? null,
          ariaInvalid: element?.getAttribute?.('aria-invalid') ?? null,
          placeholder: element?.getAttribute?.('placeholder') ?? null,
          type: element?.getAttribute?.('type') ?? null,
          value: 'value' in (element ?? {}) ? element.value : null,
          disabled: Boolean(element?.disabled),
          rect: rectOf(element),
          style: styleOf(element),
        });
        const linkSnapshot = (element) => ({
          text: text(element),
          href: element?.getAttribute('href') ?? null,
          target: element?.getAttribute('target') ?? null,
        });
        const setNativeValue = (element, value) => {
          const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
          descriptor.set.call(element, value);
          element.dispatchEvent(new Event('input', { bubbles: true }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const summarizeBodyShape = (value) => {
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
        };
        const parseJsonBody = (raw) => {
          try {
            return JSON.parse(raw);
          } catch {
            return raw;
          }
        };
        const eventNamesFromText = (bodyText) =>
          String(bodyText)
            .split('\\n')
            .map((line) => line.trim())
            .filter((line) => line.startsWith('event: '))
            .map((line) => line.slice('event: '.length));
        const pathWithoutQuery = (path) => path.split('?')[0];
        const isOrganizationPath = (path) => path.startsWith('/api/organizations/');
        const isConnectorPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).includes('/mcp/v2/connectors');
        const isRemoteServersPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).includes('/mcp/remote_servers');
        const isBootstrapPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).includes('/mcp/v2/bootstrap');
        const isSkillCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/skills');
        const isSkillItemPath = (path) => {
          const basePath = pathWithoutQuery(path);
          return isOrganizationPath(path) && basePath.includes('/skills/') && !basePath.endsWith('/skills/list-skills');
        };
        const isSkillPath = (path) => isSkillCollectionPath(path) || isSkillItemPath(path);
        const isPluginCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/plugins');
        const isPluginItemPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).includes('/plugins/');
        const isPluginPath = (path) => isPluginCollectionPath(path) || isPluginItemPath(path);
        const isProjectDetailPath = (path) => {
          if (!isOrganizationPath(path)) return false;
          const basePath = pathWithoutQuery(path);
          const marker = '/projects/';
          const markerIndex = basePath.indexOf(marker);
          if (markerIndex === -1) return false;
          const projectId = basePath.slice(markerIndex + marker.length);
          return Boolean(projectId) && !projectId.includes('/');
        };
        const isProjectSyncsPath = (path) => {
          if (!isOrganizationPath(path)) return false;
          const basePath = pathWithoutQuery(path);
          return basePath.includes('/projects/') && basePath.endsWith('/syncs');
        };
        const githubFetchEvents = [];
        const originalFetch = window.fetch.bind(window);
        window.fetch = async (input, init = {}) => {
          const method = String(init?.method || input?.method || 'GET').toUpperCase();
          const rawUrl = String(input?.url || input);
          let parsed;
          try {
            parsed = new URL(rawUrl, location.href);
          } catch {
            parsed = new URL(location.href);
          }
          const path = parsed.pathname + parsed.search;
          const shouldCapture =
            path.includes('/sync/github/') ||
            isProjectSyncsPath(path) ||
            isConnectorPath(path) ||
            isRemoteServersPath(path) ||
            isBootstrapPath(path) ||
            isSkillPath(path) ||
            isPluginPath(path) ||
            isProjectDetailPath(path);
          const shouldCaptureBody = isConnectorPath(path) || isRemoteServersPath(path) || isSkillPath(path) || isPluginPath(path) || isProjectSyncsPath(path);
          const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : undefined;
          const response = await originalFetch(input, init);
          if (shouldCapture) {
            const contentType = response.headers.get('content-type') || '';
            let responseBody = null;
            let responseText = '';
            try {
              if (contentType.includes('text/event-stream')) {
                responseText = await response.clone().text();
              } else {
                responseBody = await response.clone().json();
              }
            } catch {
              responseBody = null;
            }
            githubFetchEvents.push({
              method,
              url: parsed.href,
              path,
              status: response.status,
              contentType,
              requestBodyShape: requestBody === undefined ? null : summarizeBodyShape(requestBody),
              responseBodyShape: summarizeBodyShape(responseBody),
              requestBody: shouldCaptureBody ? requestBody ?? null : undefined,
              responseBody: shouldCaptureBody ? responseBody : undefined,
              eventNames: responseText ? eventNamesFromText(responseText) : undefined,
            });
          }
          return response;
        };
        const closeDialog = async () => {
          document.querySelector('[role="dialog"] button[aria-label="Close"]')?.click();
          await waitFor(() => !document.querySelector('[role="dialog"]'), 'dialog close');
        };
        const openAddMenu = async () => {
          document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})?.click();
          return await waitFor(() => document.querySelector('.aui-project-add-context-menu'), 'add context menu');
        };
        const openSubmenu = async (menu, label, selector) => {
          const trigger = buttonByText(menu, label);
          trigger.focus();
          trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: null }));
          return await waitFor(() => document.querySelector(selector), label + ' submenu');
        };

        let menu = await openAddMenu();
        const rootMenuItems = buttonsIn(menu).map((item) => ({
          text: text(item),
          role: item.getAttribute('role'),
          ariaChecked: item.getAttribute('aria-checked'),
          ariaExpanded: item.getAttribute('aria-expanded'),
        }));
        const skillsSubmenu = await openSubmenu(menu, 'Skills', '.aui-project-add-context-submenu.is-skills');
        const skillsSubmenuItems = buttonsIn(skillsSubmenu).map(text);
        const connectorsSubmenu = await openSubmenu(menu, 'Add connector', '.aui-project-add-context-submenu.is-connectors');
        const connectorsSubmenuItems = buttonsIn(connectorsSubmenu).map(text);

        const githubSyncMutationCount = () =>
          githubFetchEvents.filter(
            (event) => event.method === 'POST' && isProjectSyncsPath(event.path) && event.requestBody?.sync_source_type === 'github',
          ).length;
        const directoryMutationCount = () =>
          githubFetchEvents.filter(
            (event) =>
              ['POST', 'PATCH', 'DELETE'].includes(event.method) &&
              (isSkillPath(event.path) || isPluginPath(event.path) || isConnectorPath(event.path) || isProjectSyncsPath(event.path)),
          ).length;
        const customConnectorMutationCount = () =>
          githubFetchEvents.filter((event) => ['POST', 'PATCH', 'DELETE'].includes(event.method) && isRemoteServersPath(event.path)).length;

        buttonByText(menu, 'Add from GitHub').click();
        const escapeGithubDialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]'),
          'GitHub dialog for Escape close',
        );
        const githubFanoutObserved = () =>
          githubFetchEvents.some((event) => event.method === 'GET' && event.path.includes('/sync/github/auth') && event.status < 400) &&
          githubFetchEvents.some((event) => event.method === 'GET' && event.path.includes('/sync/github/repos') && event.status < 400);
        const githubFanoutDebug = () =>
          JSON.stringify({
            href: location.href,
            dialogText: text(document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]')),
            events: githubFetchEvents.map((event) => ({
              method: event.method,
              path: event.path,
              status: event.status,
              keys: event.responseBodyShape?.keys ?? null,
            })),
          });
        await waitFor(() => githubFanoutObserved(), () => 'GitHub picker backend fan-out before Escape ' + githubFanoutDebug(), 20000);
        const githubPreEscapeSyncMutationCount = githubSyncMutationCount();
        const escapeDialogSnapshot = snapshot(escapeGithubDialog);
        (document.activeElement instanceof HTMLElement ? document.activeElement : escapeGithubDialog).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]'), 'GitHub dialog closes with Escape');
        const githubAfterEscapeSyncMutationCount = githubSyncMutationCount();
        const githubEscapeClosed = !document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]');

        menu = await openAddMenu();
        buttonByText(menu, 'Add from GitHub').click();
        const githubDialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]'),
          'GitHub dialog',
        );
        await waitFor(() => githubFanoutObserved(), () => 'GitHub picker backend fan-out ' + githubFanoutDebug(), 20000);
        const repositoryButton = githubDialog.querySelector('button[aria-haspopup="listbox"][aria-controls="project-github-repository-list"]');
        const pasteUrlButton = githubDialog.querySelector('button[aria-label="Paste GitHub URL"]');
        repositoryButton.click();
        const githubRepoMenu = await waitFor(() => githubDialog.querySelector('.aui-project-github-repo-menu'), 'GitHub repository menu');
        const githubRepoMenuItems = buttonsIn(githubRepoMenu).map(snapshot);
        pasteUrlButton.click();
        const githubUrlInput = await waitFor(() => githubDialog.querySelector('input[aria-label="GitHub URL"]'), 'GitHub URL input');
        setNativeValue(githubUrlInput, 'https://github.com/anthropics/claude-code');
        await waitFor(
          () => text(githubDialog.querySelector('.aui-project-github-empty')).includes('Add this repository to project sources'),
          'GitHub URL loaded empty state',
        );
        const addGithubSourceButton = await waitFor(
          () => githubDialog.querySelector('button[aria-label="Add GitHub source"]:not(:disabled)'),
          'GitHub source add button enabled',
        );
        const githubCapacityFooter = githubDialog.querySelector('.aui-project-github-capacity');
        const githubCapacity = githubCapacityFooter
          ? {
              text: text(githubCapacityFooter),
              detail: text(githubCapacityFooter.querySelector('span')),
              label: text(githubCapacityFooter.querySelector('strong')),
              dataset: { ...githubCapacityFooter.dataset },
            }
          : null;
        const importButtonBefore = snapshot(addGithubSourceButton);
        addGithubSourceButton.click();
        const syncCreateObserved = () =>
          githubFetchEvents.some(
            (event) =>
              event.method === 'POST' &&
              isProjectSyncsPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.sync_source_type === 'github' &&
              event.requestBody?.sync_source_config?.repo === 'anthropics/claude-code',
          );
        await waitFor(syncCreateObserved, 'GitHub sync source create POST');
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]'), 'GitHub dialog closes after import');
        const githubSourceList = await waitFor(
          () => document.querySelector('.aui-project-sync-list[aria-label="Project sync sources"]'),
          'project sync source list after GitHub import',
        );
        const githubSourceItems = Array.from(githubSourceList.querySelectorAll('article')).map((item) => ({
          text: text(item),
          title: text(item.querySelector('strong')),
          meta: text(item.querySelector('small')),
          icon: item.querySelector('svg')?.getAttribute('class') ?? null,
        }));
        const github = {
          title: text(githubDialog.querySelector('h2')),
          subtitle: text(githubDialog.querySelector('header p')),
          hasRepositoryCombobox: Boolean(githubDialog.querySelector('[role="combobox"]')),
          hasPasteUrlButton: Boolean(githubDialog.querySelector('button[aria-label="Paste GitHub URL"]')),
          emptyText: text(githubDialog.querySelector('.aui-project-github-empty')),
          emptyAfterUrl: text(githubDialog.querySelector('.aui-project-github-empty')),
          capacityText: githubCapacity?.text ?? '',
          capacity: githubCapacity,
          repositoryButton: snapshot(repositoryButton),
          pasteUrlButton: snapshot(pasteUrlButton),
          repoMenuItems: githubRepoMenuItems,
          repoMenuClosedByPaste: !githubDialog.querySelector('.aui-project-github-repo-menu'),
          urlInput: snapshot(githubUrlInput),
          importButtonBefore,
          escapeDialog: escapeDialogSnapshot,
          escapeClosed: githubEscapeClosed,
          preEscapeSyncMutationCount: githubPreEscapeSyncMutationCount,
          afterEscapeSyncMutationCount: githubAfterEscapeSyncMutationCount,
          dialogClosedAfterImport: !document.querySelector('[role="dialog"][aria-label="Add content from GitHub"]'),
          syncCreateObserved: syncCreateObserved(),
          sourceListVisible: Boolean(githubSourceList),
          sourceItems: githubSourceItems,
          fetchEvents: githubFetchEvents,
          authRequestObserved: githubFetchEvents.some((event) => event.method === 'GET' && event.path.includes('/sync/github/auth') && event.status < 400),
          reposRequestObserved: githubFetchEvents.some((event) => event.method === 'GET' && event.path.includes('/sync/github/repos') && event.status < 400),
          projectRefreshObserved: githubFetchEvents.some(
            (event) => event.method === 'GET' && isProjectDetailPath(event.path) && event.status < 400,
          ),
          syncListRefreshObserved: githubFetchEvents.some(
            (event) => event.method === 'GET' && isProjectSyncsPath(event.path) && event.status < 400,
          ),
        };

        menu = await openAddMenu();
        const addPluginsButton = buttonByText(menu, 'Add plugins');
        const addPluginsButtonState = snapshot(addPluginsButton);
        addPluginsButton.click();
        const pluginsDialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Directory"]'),
          'Add plugins Directory dialog',
        );
        await waitFor(() => pluginsDialog.querySelector('.aui-project-directory-grid[aria-label="Plugins"]'), 'Add plugins Directory Plugins grid');
        const pluginsControls = pluginsDialog.querySelector('.aui-project-directory-controls');
        const pluginCards = Array.from(pluginsDialog.querySelectorAll('.aui-project-directory-grid article')).slice(0, 3);
        const addPluginsPreEscapeMutationCount = directoryMutationCount();
        const addPluginsEscapeDialog = snapshot(pluginsDialog);
        const addPluginsDirect = {
          entrypoint: addPluginsButtonState,
          dialog: addPluginsEscapeDialog,
          closeButton: snapshot(pluginsDialog.querySelector('button[aria-label="Close"]')),
          title: text(pluginsDialog.querySelector('h2')),
          sections: Array.from(pluginsDialog.querySelectorAll('aside button')).map(text),
          sectionSnapshots: Array.from(pluginsDialog.querySelectorAll('aside button')).map(snapshot),
          searchInput: snapshot(pluginsDialog.querySelector('input[aria-label="Search directory"]')),
          selectedTab: text(pluginsDialog.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]')),
          selectedTabSnapshot: snapshot(pluginsDialog.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]')),
          filterButton: snapshot(buttonByText(pluginsControls, 'Filter by')),
          sortButton: snapshot(buttonByText(pluginsControls, 'Sort by')),
          gridLabel: pluginsDialog.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label') ?? null,
          grid: snapshot(pluginsDialog.querySelector('.aui-project-directory-grid')),
          firstCards: pluginCards.map((card) => text(card.querySelector('strong'))),
          cardSnapshots: pluginCards.map((card) => ({
            title: text(card.querySelector('strong')),
            card: snapshot(card),
            installButton: snapshot(card.querySelector('button[aria-label^="Install"], button[aria-label^="Remove"]')),
          })),
          escapeDialog: addPluginsEscapeDialog,
          preEscapeMutationCount: addPluginsPreEscapeMutationCount,
        };
        (document.activeElement instanceof HTMLElement ? document.activeElement : pluginsDialog).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Add plugins Directory dialog closes with Escape');
        addPluginsDirect.afterEscapeMutationCount = directoryMutationCount();
        addPluginsDirect.escapeClosed = !document.querySelector('[role="dialog"][aria-label="Directory"]');

        menu = await openAddMenu();
        const directorySubmenu = await openSubmenu(menu, 'Add connector', '.aui-project-add-context-submenu.is-connectors');
        buttonByText(directorySubmenu, 'Browse connectors').click();
        const directoryDialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Directory"]'),
          'Directory dialog',
        );
        const directoryControls = directoryDialog.querySelector('.aui-project-directory-controls');
        const filterButton = buttonByText(directoryControls, 'Filter by');
        filterButton.click();
        const filterMenu = await waitFor(() => directoryDialog.querySelector('.aui-project-directory-popover.is-filter'), 'Directory filter menu');
        const filterMenuState = {
          button: snapshot(filterButton),
          items: buttonsIn(filterMenu).map(snapshot),
        };
        filterButton.click();
        await waitFor(() => !directoryDialog.querySelector('.aui-project-directory-popover.is-filter'), 'Directory filter menu close');

        buttonByText(directoryDialog.querySelector('aside'), 'Skills').click();
        await waitFor(() => directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Skills"]'), 'Directory Skills section');
        const skillsSection = {
          gridLabel: directoryDialog.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label') ?? null,
          cards: Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text),
        };
        const directorySkillsSearchInput = directoryDialog.querySelector('input[aria-label="Search directory"]');
        setNativeValue(directorySkillsSearchInput, 'Data');
        await waitFor(
          () => Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text).includes('Data'),
          'Directory filtered search',
        );
        const filteredSearch = {
          query: directorySkillsSearchInput.value,
          cards: Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text),
          emptyText: text(directoryDialog.querySelector('.aui-project-directory-empty')),
        };
        setNativeValue(directorySkillsSearchInput, '');
        await waitFor(
          () => Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text).length >= 3,
          'Directory search clear',
        );
        const skillCardByTitle = (title) =>
          Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article')).find((card) => text(card.querySelector('strong')) === title);
        const skillEventsStart = githubFetchEvents.length;
        const installableSkillCard = await waitFor(
          () => skillCardByTitle('skill-creator')?.querySelector('button[aria-label^="Install"]')?.closest('article'),
          'Directory skill-creator installable card',
        );
        const dataSkillTitle = text(installableSkillCard.querySelector('strong'));
        const dataSkillCard = () => skillCardByTitle(dataSkillTitle);
        const dataSkillInstallButton = installableSkillCard.querySelector('button[aria-label^="Install"]');
        const skillInstallBefore = snapshot(dataSkillInstallButton);
        dataSkillInstallButton.click();
        const skillCreateObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= skillEventsStart &&
              event.method === 'POST' &&
              isSkillCollectionPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.name === dataSkillTitle,
          );
        await waitFor(skillCreateObserved, 'Directory skill create POST');
        const skillInstalledButton = await waitFor(
          () => dataSkillCard()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]:not(:disabled)'),
          'Directory skill installed state',
        );
        const skillInstallAfter = snapshot(skillInstalledButton);
        skillInstalledButton.click();
        const skillDisableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= skillEventsStart &&
              event.method === 'PATCH' &&
              isSkillItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(skillDisableObserved, 'Directory skill disable PATCH');
        const skillRemoveAfter = snapshot(
          await waitFor(
            () => dataSkillCard()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]:not(:disabled)'),
            'Directory skill removed state',
          ),
        );
        const dataSkillReinstallButton = await waitFor(
          () => dataSkillCard()?.querySelector('button[aria-label^="Install"]:not(:disabled)'),
          'Directory Data skill reinstall button',
        );
        dataSkillReinstallButton.click();
        const skillEnableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= skillEventsStart &&
              event.method === 'PATCH' &&
              isSkillItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'enabled',
          );
        await waitFor(skillEnableObserved, 'Directory skill enable PATCH');
        const skillReinstallAfter = snapshot(
          await waitFor(
            () => dataSkillCard()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]:not(:disabled)'),
            'Directory skill reinstalled state',
          ),
        );
        const dataSkillCardAfter = dataSkillCard();
        const skillInstall = {
          cardTitle: dataSkillTitle,
          provider: text(dataSkillCardAfter?.querySelector('small')),
          beforeButton: skillInstallBefore,
          afterInstallButton: skillInstallAfter,
          afterRemoveButton: skillRemoveAfter,
          afterReinstallButton: skillReinstallAfter,
          createObserved: skillCreateObserved(),
          disableObserved: skillDisableObserved(),
          enableObserved: skillEnableObserved(),
          fetchEvents: githubFetchEvents
            .slice(skillEventsStart)
            .filter((event) => isSkillPath(event.path)),
        };

        buttonByText(directoryDialog.querySelector('aside'), 'Connectors').click();
        await waitFor(() => directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Connectors"]'), 'Directory Connectors section');
        const connectorEventsStart = githubFetchEvents.length;
        const connectorCardByTitle = (title) =>
          Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article')).find((card) => text(card.querySelector('strong')) === title);
        const googleDriveCard = connectorCardByTitle('Google Drive') || directoryDialog.querySelector('.aui-project-directory-grid article');
        const initialGoogleDriveButton = googleDriveCard.querySelector('button[aria-label^="Install"]');
        const connectorInstallBefore = snapshot(initialGoogleDriveButton);
        initialGoogleDriveButton.click();
        const connectorCreateObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'POST' &&
              pathWithoutQuery(event.path).endsWith('/mcp/v2/connectors') &&
              event.status === 201 &&
              event.requestBody?.name === text(googleDriveCard.querySelector('strong')),
          );
        const connectorConnectObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'PATCH' &&
              isConnectorPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'connected',
          );
        const connectorSyncCreateObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'POST' &&
              isProjectSyncsPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.sync_source_type === 'gdrive' &&
              event.requestBody?.sync_source_config?.title === 'Google Drive',
          );
        await waitFor(connectorCreateObserved, 'Directory connector create POST');
        await waitFor(connectorConnectObserved, 'Directory connector connect PATCH');
        await waitFor(connectorSyncCreateObserved, 'Directory connector project sync create POST');
        const installedButton = await waitFor(
          () => googleDriveCard.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Directory connector installed state',
        );
        const connectorSyncListObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'GET' &&
              isProjectSyncsPath(event.path) &&
              event.status === 200 &&
              Array.isArray(event.responseBody) &&
              event.responseBody.some((item) => item?.type === 'gdrive' && item?.config?.title === 'Google Drive'),
          );
        await waitFor(connectorSyncListObserved, 'Directory connector project sync readback');
        const connectorSourceList = await waitFor(
          () => document.querySelector('.aui-project-sync-list[aria-label="Project sync sources"]'),
          'project sync source list after connector install',
        );
        const connectorSourceItems = Array.from(connectorSourceList.querySelectorAll('article')).map((item) => ({
          text: text(item),
          title: text(item.querySelector('strong')),
          meta: text(item.querySelector('small')),
          icon: item.querySelector('svg')?.getAttribute('class') ?? null,
        }));
        const connectorInstallAfter = snapshot(installedButton);
        installedButton.click();
        await waitFor(
          () =>
            githubFetchEvents.some(
              (event, index) =>
                index >= connectorEventsStart &&
                event.method === 'PATCH' &&
                isConnectorPath(event.path) &&
                event.status === 200 &&
                event.requestBody?.status === 'available',
            ),
          'Directory connector remove PATCH',
        );
        const connectorRemoveAfter = snapshot(
          await waitFor(
            () => googleDriveCard.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Directory connector removed state',
          ),
        );
        const connectorInstall = {
          cardTitle: text(googleDriveCard.querySelector('strong')),
          provider: text(googleDriveCard.querySelector('small')),
          beforeButton: connectorInstallBefore,
          afterInstallButton: connectorInstallAfter,
          afterRemoveButton: connectorRemoveAfter,
          createObserved: connectorCreateObserved(),
          connectObserved: connectorConnectObserved(),
          syncCreateObserved: connectorSyncCreateObserved(),
          syncListObserved: connectorSyncListObserved(),
          sourceListVisible: Boolean(connectorSourceList),
          sourceItems: connectorSourceItems,
          removeObserved: githubFetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'PATCH' &&
              isConnectorPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'available',
          ),
          fetchEvents: githubFetchEvents
            .slice(connectorEventsStart)
            .filter((event) => isConnectorPath(event.path) || isProjectSyncsPath(event.path)),
        };

        buttonByText(directoryDialog.querySelector('aside'), 'Plugins').click();
        await waitFor(() => directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Plugins"]'), 'Directory Plugins section');
        const pluginEventsStart = githubFetchEvents.length;
        const pluginCardByTitle = (title) =>
          Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article')).find((card) => text(card.querySelector('strong')) === title);
        const installablePluginCard = await waitFor(
          () => pluginCardByTitle('Lusha')?.querySelector('button[aria-label^="Install"]')?.closest('article'),
          'Directory Lusha installable plugin card',
        );
        const pluginTitle = text(installablePluginCard.querySelector('strong'));
        const pluginCard = () => pluginCardByTitle(pluginTitle);
        const pluginInstallButton = installablePluginCard.querySelector('button[aria-label^="Install"]');
        const pluginInstallBefore = snapshot(pluginInstallButton);
        pluginInstallButton.click();
        const pluginCreateObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'POST' &&
              isPluginCollectionPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.name === pluginTitle,
          );
        await waitFor(pluginCreateObserved, 'Directory plugin create POST');
        const pluginInstalledButton = await waitFor(
          () => pluginCard()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Directory plugin installed state',
        );
        const pluginInstallAfter = snapshot(pluginInstalledButton);
        pluginInstalledButton.click();
        const pluginDisableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(pluginDisableObserved, 'Directory plugin disable PATCH');
        const pluginRemoveAfter = snapshot(
          await waitFor(
            () => pluginCard()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Directory plugin removed state',
          ),
        );
        pluginCard()?.querySelector('button[aria-label^="Install"]')?.click();
        const pluginEnableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'enabled',
          );
        await waitFor(pluginEnableObserved, 'Directory plugin enable PATCH');
        const pluginReinstalledButton = await waitFor(
          () => pluginCard()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Directory plugin reinstalled state',
        );
        const pluginReinstallAfter = snapshot(pluginReinstalledButton);
        const pluginCleanupEventsStart = githubFetchEvents.length;
        pluginReinstalledButton.click();
        const pluginCleanupDisableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= pluginCleanupEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(pluginCleanupDisableObserved, 'Directory plugin cleanup disable PATCH');
        const pluginCleanupAfter = snapshot(
          await waitFor(
            () => pluginCard()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Directory plugin cleanup removed state',
          ),
        );
        const pluginFilterEnableEventsStart = githubFetchEvents.length;
        pluginCard()?.querySelector('button[aria-label^="Install"]')?.click();
        const pluginFilterEnableObserved = () =>
          githubFetchEvents.some(
            (event, index) =>
              index >= pluginFilterEnableEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'enabled',
          );
        await waitFor(pluginFilterEnableObserved, 'Directory installed filter plugin enable PATCH');
        await waitFor(
          () => pluginCard()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Directory installed filter plugin enabled state',
        );
        const pluginInstall = {
          cardTitle: pluginTitle,
          provider: text(pluginCard()?.querySelector('small')),
          beforeButton: pluginInstallBefore,
          afterInstallButton: pluginInstallAfter,
          afterRemoveButton: pluginRemoveAfter,
          afterReinstallButton: pluginReinstallAfter,
          afterCleanupButton: pluginCleanupAfter,
          createObserved: pluginCreateObserved(),
          disableObserved: pluginDisableObserved(),
          enableObserved: pluginEnableObserved(),
          cleanupDisableObserved: pluginCleanupDisableObserved(),
          filterEnableObserved: pluginFilterEnableObserved(),
          fetchEvents: githubFetchEvents
            .slice(pluginEventsStart)
            .filter((event) => isPluginPath(event.path)),
        };
        const pluginFilterSearchInput = directoryDialog.querySelector('input[aria-label="Search directory"]');
        if (pluginFilterSearchInput?.value) {
          setNativeValue(pluginFilterSearchInput, '');
          pluginFilterSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
          await waitFor(
            () => Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid[aria-label="Plugins"] article strong')).some((node) => text(node) === pluginTitle),
            'Directory plugin visible after clearing search',
          );
        }
        const installedFilterButton = buttonByText(directoryControls, 'Filter by');
        installedFilterButton.click();
        const installedFilterMenuBefore = await waitFor(
          () => directoryDialog.querySelector('.aui-project-directory-popover.is-filter'),
          'Directory installed filter menu',
        );
        const installedFilterMenuBeforeState = {
          button: snapshot(installedFilterButton),
          items: buttonsIn(installedFilterMenuBefore).map(snapshot),
        };
        buttonByText(installedFilterMenuBefore, 'Installed').click();
        await waitFor(() => !directoryDialog.querySelector('.aui-project-directory-popover.is-filter'), 'Directory installed filter menu close');
        await waitFor(
          () => {
            const grid = directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Plugins"]');
            const cards = Array.from(grid?.querySelectorAll('article') ?? []);
            const titles = cards.map((card) => text(card.querySelector('strong')));
            return titles.includes(pluginTitle) && cards.every((card) => card.querySelector('button[aria-label^="Remove"]'));
          },
          'Directory installed filter cards',
        );
        const installedFilterGrid = directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Plugins"]');
        const installedFilterCards = Array.from(installedFilterGrid?.querySelectorAll('article') ?? []).map((card) => ({
          title: text(card.querySelector('strong')),
          provider: text(card.querySelector('small')),
          button: snapshot(card.querySelector('button')),
        }));
        installedFilterButton.click();
        const installedFilterMenuAfter = await waitFor(
          () => directoryDialog.querySelector('.aui-project-directory-popover.is-filter'),
          'Directory installed filter selected menu',
        );
        const installedFilterMenuAfterState = {
          button: snapshot(installedFilterButton),
          items: buttonsIn(installedFilterMenuAfter).map(snapshot),
        };
        buttonByText(installedFilterMenuAfter, 'Anthropic & Partners').click();
        await waitFor(() => !directoryDialog.querySelector('.aui-project-directory-popover.is-filter'), 'Directory Anthropic filter menu close');
        await waitFor(
          () => {
            const titles = Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text);
            return titles.includes(pluginTitle) && titles.length >= 3;
          },
          'Directory Anthropic filter restore',
        );
        const anthropicFilterCards = Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text);
        const installedFilter = {
          beforeMenu: installedFilterMenuBeforeState,
          installedMenu: installedFilterMenuAfterState,
          installedCards: installedFilterCards,
          restoredCards: anthropicFilterCards,
          installedPluginTitle: pluginTitle,
          lifecyclePluginTitle: pluginTitle,
          installedPluginVisibleAfterInstalled: installedFilterCards.some(
            (card) => card.title === pluginTitle && card.button?.ariaLabel === 'Remove ' + card.title,
          ),
          installedCardsAllRemove: installedFilterCards.every((card) => card.button?.ariaLabel === 'Remove ' + card.title),
          installedVisibleOnlyAfterInstalled:
            installedFilterCards.some((card) => card.title === pluginTitle) &&
            installedFilterCards.every((card) => card.button?.ariaLabel === 'Remove ' + card.title),
          restoredAnthropicAndPartners:
            anthropicFilterCards.includes(pluginTitle) &&
            anthropicFilterCards.includes('Datadog') &&
            anthropicFilterCards.includes('Lusha') &&
            anthropicFilterCards.length >= installedFilterCards.length,
        };
        const pluginPostFilterCleanupEventsStart = githubFetchEvents.length;
        pluginCard()?.querySelector('button[aria-label^="Remove"]')?.click();
        await waitFor(
          () =>
            githubFetchEvents.some(
              (event, index) =>
                index >= pluginPostFilterCleanupEventsStart &&
                event.method === 'PATCH' &&
                isPluginItemPath(event.path) &&
                event.status === 200 &&
                event.requestBody?.status === 'disabled',
            ),
          'Directory plugin post-filter cleanup disable PATCH',
        );
        await waitFor(
          () => pluginCard()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
          'Directory plugin post-filter cleanup removed state',
        );
        pluginInstall.postFilterCleanupDisableObserved = githubFetchEvents.some(
          (event, index) =>
            index >= pluginPostFilterCleanupEventsStart &&
            event.method === 'PATCH' &&
            isPluginItemPath(event.path) &&
            event.status === 200 &&
            event.requestBody?.status === 'disabled',
        );
        pluginInstall.postFilterCleanupButton = snapshot(pluginCard()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'));
        const sortButton = buttonByText(directoryControls, 'Sort by');
        sortButton.click();
        const sortMenu = await waitFor(() => directoryDialog.querySelector('.aui-project-directory-popover.is-sort'), 'Directory sort menu');
        const sortMenuState = {
          button: snapshot(sortButton),
          items: buttonsIn(sortMenu).map(snapshot),
        };
        buttonByText(sortMenu, 'A-Z').click();
        await waitFor(() => !directoryDialog.querySelector('.aui-project-directory-popover.is-sort'), 'Directory sort menu close');
        const sortedPlugins = Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article strong')).map(text);
        const directory = {
          title: text(directoryDialog.querySelector('h2')),
          sections: Array.from(directoryDialog.querySelectorAll('aside button')).map(text),
          selectedTab: text(directoryDialog.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]')),
          controls: buttonsIn(directoryDialog.querySelector('.aui-project-directory-controls')).map(text),
          cards: Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article'))
            .slice(0, 4)
            .map((card) => ({
              title: text(card.querySelector('strong')),
              provider: text(card.querySelector('small')),
              installButton: Boolean(card.querySelector('button[aria-label^="Install"], button[aria-label^="Remove"]')),
            })),
          filterMenu: filterMenuState,
          skillsSection,
          filteredSearch,
          skillInstall,
          pluginInstall,
          installedFilter,
          sortMenu: sortMenuState,
          sortedPlugins,
          installState: connectorInstall,
          connectorInstall,
        };
        await closeDialog();

        menu = await openAddMenu();
        const customConnectorSubmenu = await openSubmenu(menu, 'Add connector', '.aui-project-add-context-submenu.is-connectors');
        const customConnectorMenuState = {
          addButton: snapshot(document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})),
          menu: snapshot(menu),
          connectorRow: snapshot(buttonByText(menu, 'Add connector')),
          submenu: snapshot(customConnectorSubmenu),
          submenuItems: buttonsIn(customConnectorSubmenu).map(snapshot),
          browseConnectorsRow: snapshot(buttonByText(customConnectorSubmenu, 'Browse connectors')),
          addCustomConnectorRow: snapshot(buttonByText(customConnectorSubmenu, 'Add custom connector')),
        };
        buttonByText(customConnectorSubmenu, 'Add custom connector').click();
        const customDialog = await waitFor(
          () => document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          'custom connector dialog',
        );
        const customConnectorSnapshot = () => {
          const currentInputs = Array.from(customDialog.querySelectorAll('input'));
          return {
            modal: snapshot(customDialog),
            title: snapshot(customDialog.querySelector('h2')),
            closeButton: snapshot(customDialog.querySelector('button[aria-label="Close"]')),
            inputs: currentInputs.map(snapshot),
            advancedButton: snapshot(buttonByText(customDialog, 'Advanced settings')),
            cancelButton: snapshot(buttonByText(customDialog, 'Cancel')),
            addButton: snapshot(buttonByText(customDialog, 'Add')),
            error: snapshot(customDialog.querySelector('.aui-project-custom-url-error')),
            errorText: snapshot(customDialog.querySelector('.aui-project-custom-url-error span')),
            errorPresent: Boolean(customDialog.querySelector('.aui-project-custom-url-error')),
            links: Array.from(customDialog.querySelectorAll('a')).map(linkSnapshot),
            text: text(customDialog),
            advancedOpen: Boolean(customDialog.querySelector('.aui-project-custom-advanced-fields')) && !customDialog.classList.contains('is-advanced-collapsed'),
            advancedCollapsed: customDialog.classList.contains('is-advanced-collapsed'),
          };
        };
        let inputs = Array.from(customDialog.querySelectorAll('input'));
        const nameInput = inputs.find((item) => item.placeholder === 'Name');
        const urlInput = inputs.find((item) => item.placeholder === 'Remote MCP server URL');
        const submitButton = buttonsIn(customDialog).find((item) => text(item) === 'Add');
        const initialCustomConnector = customConnectorSnapshot();
        buttonByText(customDialog, 'Advanced settings')?.click();
        await waitFor(() => customDialog.classList.contains('is-advanced-collapsed'), 'advanced collapsed');
        await sleep(250);
        const collapsedCustomConnector = customConnectorSnapshot();
        buttonByText(customDialog, 'Advanced settings')?.click();
        await waitFor(() => !customDialog.classList.contains('is-advanced-collapsed'), 'advanced reexpanded');
        await sleep(250);
        const reexpandedCustomConnector = customConnectorSnapshot();

        const initialCustomConnectorSummary = {
          title: text(customDialog.querySelector('h2')),
          advancedOpen: Boolean(customDialog.querySelector('.aui-project-custom-advanced-fields')),
          submitDisabledInitially: Boolean(submitButton?.disabled),
          placeholders: inputs.map((item) => item.placeholder).filter(Boolean),
        };
        setNativeValue(nameInput, 'Smoke connector');
        setNativeValue(urlInput, 'http://example.invalid/mcp');
        await waitFor(() => document.body.textContent.includes("URL must start with 'https'"), 'custom connector URL validation');
        const validationText = text(customDialog.querySelector('.aui-project-custom-url-error'));
        const invalidUrlCustomConnector = customConnectorSnapshot();
        setNativeValue(urlInput, 'https://example.invalid/mcp');
        await waitFor(() => !customDialog.querySelector('.aui-project-custom-url-error'), 'custom connector URL validation clear');
        const validHttpsCustomConnector = customConnectorSnapshot();
        const afterValidCustomConnector = {
          validationText,
          submitEnabledAfterValidHttps: !submitButton.disabled,
          advancedCollapsed: validHttpsCustomConnector.advancedCollapsed,
        };
        const customConnectorPreCancelMutationCount = customConnectorMutationCount();
        buttonByText(customDialog, 'Cancel')?.click();
        await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'custom connector dialog Cancel close');
        const customConnectorAfterCancelMutationCount = customConnectorMutationCount();
        const customConnectorCancelClosed = !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]');

        menu = await openAddMenu();
        const customConnectorEscapeSubmenu = await openSubmenu(menu, 'Add connector', '.aui-project-add-context-submenu.is-connectors');
        buttonByText(customConnectorEscapeSubmenu, 'Add custom connector').click();
        const customEscapeDialog = await waitFor(
          () => document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          'custom connector dialog for Escape close',
        );
        const customConnectorEscapeState = {
          modal: snapshot(customEscapeDialog),
          closeButton: snapshot(customEscapeDialog.querySelector('button[aria-label="Close"]')),
          cancelButton: snapshot(buttonByText(customEscapeDialog, 'Cancel')),
          addButton: snapshot(buttonByText(customEscapeDialog, 'Add')),
        };
        const customConnectorPreEscapeMutationCount = customConnectorMutationCount();
        (document.activeElement instanceof HTMLElement ? document.activeElement : customEscapeDialog).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'custom connector dialog Escape close');
        const customConnectorAfterEscapeMutationCount = customConnectorMutationCount();
        const customConnectorEscapeClosed = !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]');

        menu = await openAddMenu();
        const customConnectorSubmitSubmenu = await openSubmenu(menu, 'Add connector', '.aui-project-add-context-submenu.is-connectors');
        buttonByText(customConnectorSubmitSubmenu, 'Add custom connector').click();
        const customSubmitDialog = await waitFor(
          () => document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          'custom connector dialog for submit',
        );
        const submitInputs = Array.from(customSubmitDialog.querySelectorAll('input'));
        const submitNameInput = submitInputs.find((item) => item.placeholder === 'Name');
        const submitUrlInput = submitInputs.find((item) => item.placeholder === 'Remote MCP server URL');
        const customConnectorSubmitName = 'Project detail smoke connector';
        const customConnectorSubmitUrl = 'https://example.invalid/project-detail-mcp';
        setNativeValue(submitNameInput, customConnectorSubmitName);
        setNativeValue(submitUrlInput, customConnectorSubmitUrl);
        const customConnectorSubmitButton = buttonByText(customSubmitDialog, 'Add');
        await waitFor(() => !customConnectorSubmitButton.disabled, 'custom connector submit enabled');
        const customConnectorSubmitStartIndex = githubFetchEvents.length;
        customConnectorSubmitButton.click();
        await waitFor(
          () => {
            const submitEvents = githubFetchEvents.slice(customConnectorSubmitStartIndex);
            return (
              submitEvents.some(
                (event) =>
                  event.method === 'POST' &&
                  isRemoteServersPath(event.path) &&
                  event.status === 201 &&
                  event.requestBody?.name === customConnectorSubmitName,
              ) &&
              submitEvents.some(
                (event) =>
                  event.method === 'GET' &&
                  isRemoteServersPath(event.path) &&
                  event.status === 200 &&
                  Array.isArray(event.responseBody) &&
                  event.responseBody.some((item) => item?.name === customConnectorSubmitName),
              ) &&
              submitEvents.some((event) => event.method === 'GET' && isBootstrapPath(event.path) && event.status === 200)
            );
          },
          'custom connector project-detail submit protocol',
        );
        await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'custom connector submit dialog close');
        const customConnectorSubmitEvents = githubFetchEvents.slice(customConnectorSubmitStartIndex);
        const customConnectorSubmitPost = customConnectorSubmitEvents.find(
          (event) => event.method === 'POST' && isRemoteServersPath(event.path) && event.requestBody?.name === customConnectorSubmitName,
        );
        const customConnectorSubmitList = customConnectorSubmitEvents.find(
          (event) =>
            event.method === 'GET' &&
            isRemoteServersPath(event.path) &&
            Array.isArray(event.responseBody) &&
            event.responseBody.some((item) => item?.name === customConnectorSubmitName),
        );
        const customConnectorSubmitBootstrap = customConnectorSubmitEvents.find(
          (event) => event.method === 'GET' && isBootstrapPath(event.path) && event.status === 200,
        );
        const customConnectorSubmitRemoteServerId = customConnectorSubmitPost?.responseBody?.uuid;
        let customConnectorSubmitCleanupStatus = null;
        if (customConnectorSubmitRemoteServerId && customConnectorSubmitPost?.path) {
          const cleanupPath = pathWithoutQuery(customConnectorSubmitPost.path) + '/' + encodeURIComponent(customConnectorSubmitRemoteServerId);
          const cleanupUrl = new URL(cleanupPath, customConnectorSubmitPost.url || location.href).href;
          const cleanupResponse = await window.fetch(cleanupUrl, { method: 'DELETE' });
          customConnectorSubmitCleanupStatus = cleanupResponse.status;
        }
        const customConnectorSubmitState = {
          name: customConnectorSubmitName,
          url: customConnectorSubmitUrl,
          dialogClosed: !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          postObserved: Boolean(customConnectorSubmitPost),
          listObserved: Boolean(customConnectorSubmitList),
          bootstrapObserved: Boolean(customConnectorSubmitBootstrap),
          postStatus: customConnectorSubmitPost?.status ?? null,
          listStatus: customConnectorSubmitList?.status ?? null,
          bootstrapStatus: customConnectorSubmitBootstrap?.status ?? null,
          postRequestKeys: Object.keys(customConnectorSubmitPost?.requestBody ?? {}).sort(),
          postResponseKeys: Object.keys(customConnectorSubmitPost?.responseBody ?? {}).sort(),
          listResponseShape: customConnectorSubmitList?.responseBodyShape ?? null,
          bootstrapEventNames: customConnectorSubmitBootstrap?.eventNames ?? [],
          cleanupStatus: customConnectorSubmitCleanupStatus,
          listContainsCreatedConnector: Boolean(
            customConnectorSubmitList?.responseBody?.some((item) => item?.name === customConnectorSubmitName && item?.url === customConnectorSubmitUrl),
          ),
        };

        return {
          rootMenuItems,
          skillsSubmenuItems,
          connectorsSubmenuItems,
          github,
          addPluginsDirect,
          directory,
          customConnector: {
            ...initialCustomConnectorSummary,
            ...afterValidCustomConnector,
            menuState: customConnectorMenuState,
            initialState: initialCustomConnector,
            collapsedState: collapsedCustomConnector,
            reexpandedState: reexpandedCustomConnector,
            invalidUrlState: invalidUrlCustomConnector,
            validHttpsState: validHttpsCustomConnector,
            cancelClosed: customConnectorCancelClosed,
            preCancelMutationCount: customConnectorPreCancelMutationCount,
            afterCancelMutationCount: customConnectorAfterCancelMutationCount,
            escapeState: customConnectorEscapeState,
            escapeClosed: customConnectorEscapeClosed,
            preEscapeMutationCount: customConnectorPreEscapeMutationCount,
            afterEscapeMutationCount: customConnectorAfterEscapeMutationCount,
            submitState: customConnectorSubmitState,
          },
        };
      })()
    `);
    const directoryReadbackRepair = await ensureDirectoryReadbackState(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailAddSkillsNavigation = await captureProjectAddSkillsNavigation(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailScreenshotCapture = await captureProjectScreenshotInteraction(cdp, sessionId);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    const detailFileKnowledge = await captureProjectFileKnowledgeInteraction(cdp, sessionId);
    const customizeOverview = await captureCustomizeOverviewInteraction(cdp, sessionId, customizeUrl);
    const customizePluginsLifecycle = await captureCustomizePluginsLifecycleInteraction(cdp, sessionId, customizeUrl);
    const customizeSidePanelPlugins = await captureCustomizeSidePanelPluginEntrypoints(cdp, sessionId, customizeConnectorsUrl, customizeSkillsUrl);
    const customizeConnectorsDirectoryConnector = await captureCustomizeConnectorsDirectoryConnectorInteraction(cdp, sessionId, customizeConnectorsUrl);
    const customizeConnectorsCustomConnector = await captureCustomizeConnectorsCustomConnectorInteraction(cdp, sessionId, customizeConnectorsUrl);
    const customizeSkills = await captureCustomizeSkillsInteraction(cdp, sessionId, customizeSkillsUrl);
    const projectViewportMatrix = await captureProjectViewportMatrix(cdp, sessionId, projectsUrl, detailUrl);
    const projectConversationListSmokeProject = await createProjectConversationListSmokeProject();
    const projectConversationDetailUrl = `http://127.0.0.1:${webPort}/project/${encodeURIComponent(projectConversationListSmokeProject.projectId)}`;
    const projectComposerSend = await captureProjectComposerSend(cdp, sessionId, projectConversationDetailUrl, projectConversationListSmokeProject.projectId);
    const projectConversationList = await captureProjectConversationList(
      cdp,
      sessionId,
      projectConversationDetailUrl,
      projectComposerSend.seededConversation,
    );

    return {
      projectListEditDetails: listEditDetails,
      projectListRowMenuActions: listRowMenuActions,
      projectDetailStarAction: detailStarAction,
      projectDetailArchiveUnarchiveAction: detailArchiveUnarchiveAction,
      projectDetailInstructionsSaveAction: detailInstructionsSaveAction,
      projectDetailEditDetailsSaveAction: detailEditDetailsSaveAction,
      projectDetailAccessPanel: detailAccessPanel,
      projectListVisualMetrics: listVisualMetrics,
      projectDetailAddContext: detailAddContext,
      projectDetailDirectoryReadbackRepair: directoryReadbackRepair,
      projectDetailAddSkillsNavigation: detailAddSkillsNavigation,
      projectDetailVisualMetrics: detailVisualMetrics,
      projectDetailScreenshotCapture: detailScreenshotCapture,
      projectDetailFileKnowledge: detailFileKnowledge,
      projectDetailChromeViewportMetrics,
      customizeOverview,
      customizePluginsLifecycle,
      customizeSidePanelPlugins,
      customizeConnectorsDirectoryConnector,
      customizeConnectorsCustomConnector,
      customizeSkills,
      projectViewportMatrix,
      projectComposerSend,
      projectConversationList,
    };
  } finally {
    if (cdp) await cdp.close();
    await killProcessTree(chrome);
  }
}

async function captureProjectDetailStarAction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const starButtonSelector = '.aui-project-detail-surface button[aria-label="Star project"], .aui-project-detail-surface button[aria-label="Unstar project"]';
      const fetchEvents = [];
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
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
      };
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let responseBody = null;
        let responseBodyShape = null;
        try {
          responseBody = await response.clone().json();
          responseBodyShape = summarizeBodyShape(responseBody);
        } catch {
          try {
            const textBody = await response.clone().text();
            responseBody = textBody ? JSON.parse(textBody) : null;
            responseBodyShape = summarizeBodyShape(responseBody);
          } catch {}
        }
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          responseBody,
          responseBodyShape,
        });
        return response;
      };

      try {
        const initialButton = await waitFor(() => document.querySelector(starButtonSelector), 'project detail star button');
        const initialState = snapshot(initialButton);
        const initialStarred = initialState.ariaLabel === 'Unstar project';
        const firstTarget = !initialStarred;
        const secondTarget = initialStarred;

        initialButton.click();
        await waitFor(
          () => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === firstTarget && event.status === 202),
          'project detail first star PUT',
        );
        const firstLabel = firstTarget ? 'Unstar project' : 'Star project';
        const afterFirstButton = await waitFor(
          () => Array.from(document.querySelectorAll(starButtonSelector)).find((button) => button.getAttribute('aria-label') === firstLabel),
          'project detail first star label',
        );
        const afterFirst = snapshot(afterFirstButton);

        afterFirstButton.click();
        await waitFor(
          () => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === secondTarget && event.status === 202),
          'project detail restore star PUT',
        );
        const restoredLabel = initialStarred ? 'Unstar project' : 'Star project';
        const restoredButton = await waitFor(
          () => Array.from(document.querySelectorAll(starButtonSelector)).find((button) => button.getAttribute('aria-label') === restoredLabel),
          'project detail restored star label',
        );
        const restored = snapshot(restoredButton);
        const starPut = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === true && event.status === 202);
        const unstarPut = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === false && event.status === 202);
        const projectListRefreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path);
        });
        const starredProjectsV2Refreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path) && event.path.includes('starred=true');
        });
        const summarizePut = (event) => ({
          path: event?.path ?? null,
          status: event?.status ?? null,
          requestBodyKeys: event?.requestBodyKeys ?? [],
          requestIsStarred: event?.requestBody?.is_starred ?? null,
          responseKeys: event?.responseBodyShape?.keys ?? [],
          responseUuid: event?.responseBody?.uuid ?? null,
          responseIsStarred: event?.responseBody?.is_starred ?? null,
          responseArchivedAt: event?.responseBody?.archived_at ?? null,
        });

        return {
          initialState,
          afterFirst,
          restored,
          initialStarred,
          firstTarget,
          secondTarget,
          detailStarPutObserved: fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === true && event.status === 202),
          detailUnstarPutObserved: fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === false && event.status === 202),
          starPut: summarizePut(starPut),
          unstarPut: summarizePut(unstarPut),
          projectListRefreshCount: projectListRefreshes.length,
          activeListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=false')).length,
          archivedListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=true')).length,
          starredProjectsV2RefreshCount: starredProjectsV2Refreshes.length,
          restoredToInitial: restored.ariaLabel === initialState.ariaLabel,
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.detailStarPutObserved ||
    !capture.detailUnstarPutObserved ||
    capture.starPut?.requestIsStarred !== true ||
    capture.starPut?.responseIsStarred !== true ||
    capture.unstarPut?.requestIsStarred !== false ||
    capture.unstarPut?.responseIsStarred !== false ||
    capture.activeListRefreshCount < 2 ||
    capture.starredProjectsV2RefreshCount < 2 ||
    !capture.restoredToInitial
  ) {
    throw new Error(`project detail star action did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function createProjectConversationListSmokeProject() {
  const name = `Project chat list smoke ${Date.now().toString(36)}`;
  const requestBody = projectMutationRequestBody({
    name,
    description: 'Controlled temporary project for project conversations_v2 browser smoke.',
    custom_instructions: 'Use this temporary project to verify project chat list rendering.',
    is_private: true,
  }, ['is_private']);
  const created = await requestJson('POST', `http://127.0.0.1:${backendPort}/api/organizations/${organizationId}/projects`, requestBody);
  if (created.status !== 201 || typeof created.body?.uuid !== 'string') {
    throw new Error(`project conversation list smoke project create failed: ${JSON.stringify(created)}`);
  }

  return {
    projectId: created.body.uuid,
    name,
    status: created.status,
  };
}

async function captureProjectComposerSend(cdp, sessionId, detailUrl, targetProjectId) {
  const prompt = '请比较层级笔记和双向链接在长期项目研究中的优缺点，并给出一个适合产品调研的用法。';
  await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const expectedProjectId = ${JSON.stringify(targetProjectId)};
      const prompt = ${JSON.stringify(prompt)};
      const originalFetch = window.fetch.bind(window);
      const fetchEvents = [];
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label, timeoutMs = 16000) => {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item).includes(label));
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
        descriptor.set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const snapshot = (element) => ({
        text: text(element),
        value: 'value' in (element ?? {}) ? element.value : undefined,
        tag: element?.tagName?.toLowerCase() ?? null,
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        dataShortcut: element?.getAttribute?.('data-aui-shortcut') ?? null,
        placeholder: element?.getAttribute?.('placeholder') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const closeModelMenu = async () => {
        if (!document.querySelector('.aui-model-menu')) return;
        document.querySelector('.aui-project-model-pill')?.click();
        await waitFor(() => !document.querySelector('.aui-model-menu'), 'project model menu closed');
      };
      const openModelMenu = async (label) => {
        if (!document.querySelector('.aui-model-menu')) {
          (await waitFor(() => document.querySelector('.aui-project-model-pill'), 'project model pill')).click();
        }
        return await waitFor(() => document.querySelector('.aui-model-menu'), label);
      };
      const resetCompletionModelDefaults = async () => {
        const modelButton = await waitFor(() => document.querySelector('.aui-project-model-pill'), 'project model pill');
        let menu = await openModelMenu('project model menu for completion defaults');
        let opusButton = buttonByText(menu, 'Opus');
        if (!opusButton) {
          buttonByText(menu, 'More models')?.click();
          const morePanel = await waitFor(() => document.querySelector('.aui-model-more-panel'), 'project more models for completion defaults');
          opusButton = buttonByText(morePanel, 'Opus');
        }
        if (!opusButton) throw new Error('Could not find Opus model button before project composer send');
        if (!text(modelButton).includes('Opus')) {
          opusButton.click();
          await waitFor(() => text(document.querySelector('.aui-project-model-pill')).includes('Opus'), 'project model reset to Opus');
        }

        menu = await openModelMenu('project model menu after model reset');
        const effortButton = buttonByText(menu, 'Effort');
        if (effortButton && text(effortButton).includes('Default')) {
          effortButton.click();
          await waitFor(() => text(document.querySelector('.aui-project-model-pill')).includes('Max'), 'project effort reset to Max');
        }
        await closeModelMenu();
        await waitFor(() => text(document.querySelector('.aui-project-model-pill')).includes('Opus') && text(document.querySelector('.aui-project-model-pill')).includes('Max'), 'project completion model defaults visible');
      };
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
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
      };
      const parseJsonBody = (raw) => {
        try {
          return JSON.parse(raw);
        } catch {
          return raw;
        }
      };
      const eventStreamSummary = (bodyText) => {
        const events = bodyText
          .split(/\\r?\\n\\r?\\n/)
          .map((block) => {
            const lines = block.split(/\\r?\\n/);
            const eventName = lines.find((line) => line.startsWith('event:'))?.slice('event:'.length).trim() || null;
            const dataText = lines
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice('data:'.length).trim())
              .join('\\n');
            if (!eventName && !dataText) return null;
            let data = null;
            try {
              data = dataText ? JSON.parse(dataText) : null;
            } catch {}
            return { eventName, data };
          })
          .filter(Boolean);
        const eventNames = events.map((event) => event.eventName || event.data?.type).filter(Boolean);
        const dataKeys = Array.from(
          new Set(events.flatMap((event) => (event.data && typeof event.data === 'object' ? Object.keys(event.data) : []))),
        ).sort();
        return {
          type: 'event-stream',
          eventCount: events.length,
          eventNames,
          dataKeys,
          bodyBytesObservedInMemoryOnly: bodyText.length,
          conversationIdFromStream: events.find((event) => typeof event.data?.conversationId === 'string')?.data?.conversationId ?? null,
          textDeltaLength: events.reduce((total, event) => total + (typeof event.data?.delta?.text === 'string' ? event.data.delta.text.length : 0), 0),
          messageLimitKeys: Object.keys(events.find((event) => event.data?.message_limit)?.data?.message_limit ?? {}).sort(),
          messageStopObserved: eventNames.includes('message_stop'),
        };
      };
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = new URL(String(input?.url || input), location.href);
        let requestBody;
        if (typeof init?.body === 'string') requestBody = parseJsonBody(init.body);
        const response = await originalFetch(input, init);
        const contentType = response.headers.get('content-type') ?? '';
        const record = {
          method,
          path: url.pathname + url.search,
          status: response.status,
          contentType,
          requestBody,
          requestBodyShape: summarizeBodyShape(requestBody),
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          responseBody: null,
          responseBodyShape: null,
          eventNames: [],
        };
        fetchEvents.push(record);
        if (contentType.includes('text/event-stream')) {
          response
            .clone()
            .text()
            .then((bodyText) => {
              const stream = eventStreamSummary(bodyText);
              record.responseBodyShape = stream;
              record.eventNames = stream.eventNames;
            })
            .catch(() => {});
        } else {
          response
            .clone()
            .text()
            .then((bodyText) => {
              const responseBody = bodyText ? parseJsonBody(bodyText) : null;
              record.responseBody = responseBody;
              record.responseBodyShape = summarizeBodyShape(responseBody);
            })
            .catch(() => {});
        }
        return response;
      };

      try {
        const composerSelector = '.aui-project-composer-card textarea[aria-label="Write your prompt to Claude"][data-aui-shortcut="composer"]';
        const sendButtonSelector = '.aui-project-composer-card button.aui-send-button[aria-label="Send"]';
        await resetCompletionModelDefaults();
        const routeBefore = location.pathname;
        const textarea = await waitFor(() => document.querySelector(composerSelector), 'project composer textarea');
        const sendButton = await waitFor(() => document.querySelector(sendButtonSelector), 'project composer send button');
        const composerBefore = snapshot(textarea);
        const sendButtonBefore = snapshot(sendButton);
        setNativeValue(textarea, prompt);
        const enabledSendButton = await waitFor(
          () => {
            const button = document.querySelector(sendButtonSelector);
            return button && !button.disabled ? button : null;
          },
          'project composer send enabled',
        );
        const composerAfterTyping = snapshot(textarea);
        const sendButtonAfterTyping = snapshot(enabledSendButton);
        enabledSendButton.click();
        const completionEvent = await waitFor(
          () =>
            fetchEvents.find((event) => {
              return event.method === 'POST' &&
                event.status === 200 &&
                /\\/chat_conversations\\/[^/?]+\\/completion$/.test(event.path) &&
                event.requestBody?.create_conversation_params?.project_uuid === expectedProjectId;
            }),
          'project composer completion request',
        );
        const streamEvent = await waitFor(
          () => (completionEvent.responseBodyShape?.messageStopObserved ? completionEvent : null),
          'project composer completion stream',
          22000,
        );
        await waitFor(() => location.pathname.startsWith('/chat/'), 'project composer route to chat');
        const conversationId = location.pathname.split('/').filter(Boolean)[1] ?? null;
        await waitFor(
          () => {
            const transcript = document.querySelector('.aui-message-transcript[aria-label="Conversation"]');
            const user = Array.from(document.querySelectorAll('.aui-message[data-role="user"]')).find((message) => text(message).includes(prompt));
            const assistant = Array.from(document.querySelectorAll('.aui-message[data-role="assistant"][data-status="complete"]')).find((message) => {
              const messageText = text(message);
              return messageText && messageText !== 'Thinking...';
            });
            return transcript && user && assistant ? { transcript, user, assistant } : null;
          },
          'project composer transcript complete',
          22000,
        );
        const titleEvent = await waitFor(
          () => fetchEvents.find((event) => event.method === 'POST' && /\\/chat_conversations\\/[^/?]+\\/title$/.test(event.path) && event.status === 200),
          'project composer title request',
          16000,
        );
        const eventualDetail = await waitFor(
          () =>
            fetchEvents.find((event) => {
              return event.method === 'GET' &&
                event.status === 200 &&
                event.path.includes('/chat_conversations/' + conversationId + '?') &&
                event.path.includes('consistency=eventual') &&
                event.responseBody?.uuid === conversationId;
            }),
          'project composer eventual conversation detail',
          16000,
        );
        const strongDetail = await waitFor(
          () =>
            fetchEvents.find((event) => {
              return event.method === 'GET' &&
                event.status === 200 &&
                event.path.includes('/chat_conversations/' + conversationId + '?') &&
                event.path.includes('consistency=strong') &&
                event.responseBody?.uuid === conversationId;
            }),
          'project composer strong conversation detail',
          16000,
        );
        const chatMessages = Array.isArray(strongDetail.responseBody?.chat_messages)
          ? strongDetail.responseBody.chat_messages
          : [];
        const [humanMessage, assistantMessage] = chatMessages;
        const transcriptText = text(document.querySelector('.aui-message-transcript[aria-label="Conversation"]'));
        const projectDetailRefresh = fetchEvents.find((event) => event.method === 'GET' && event.status === 200 && event.path.endsWith('/projects/' + expectedProjectId));
        const organizationRefresh = fetchEvents.find((event) => event.method === 'GET' && event.status === 200 && /\\/api\\/organizations\\/[^/?]+$/.test(event.path));
        const memoryRefresh = fetchEvents.find((event) => event.method === 'GET' && event.status === 200 && /\\/memory$/.test(event.path));
        const bootstrapRefresh = fetchEvents.find((event) => event.method === 'GET' && event.status === 200 && /\\/mcp\\/v2\\/bootstrap$/.test(event.path));
        const artifactsVersions = fetchEvents.find((event) => {
          return event.method === 'GET' && event.status === 200 && event.path.includes('/artifacts/' + conversationId + '/versions?source=w');
        });

        return {
          projectId: expectedProjectId,
          conversationId,
          prompt,
          promptLength: prompt.length,
          routeBefore,
          routeAfter: location.pathname,
          routedToChat: location.pathname === '/chat/' + conversationId,
          composer: {
            before: composerBefore,
            afterTyping: composerAfterTyping,
            afterResponse: snapshot(document.querySelector('textarea[aria-label="Write your prompt to Claude"][data-aui-shortcut="composer"]')),
          },
          sendButton: {
            beforeDisabled: sendButtonBefore.disabled,
            enabledAfterTyping: !sendButtonAfterTyping.disabled,
            afterResponse: snapshot(document.querySelector('button.aui-send-button[aria-label="Send"]')),
          },
          completionStatus: completionEvent.status,
          completionPath: completionEvent.path,
          completionContentType: completionEvent.contentType,
          completionRequestKeys: completionEvent.requestBodyKeys,
          createConversationKeys: Object.keys(completionEvent.requestBody?.create_conversation_params ?? {}).sort(),
          completionCreateParams: {
            project_uuid: completionEvent.requestBody?.create_conversation_params?.project_uuid ?? null,
            name: completionEvent.requestBody?.create_conversation_params?.name ?? null,
            model: completionEvent.requestBody?.create_conversation_params?.model ?? null,
            tool_search_mode: completionEvent.requestBody?.create_conversation_params?.tool_search_mode ?? null,
            is_temporary: completionEvent.requestBody?.create_conversation_params?.is_temporary ?? null,
            enabled_imagine: completionEvent.requestBody?.create_conversation_params?.enabled_imagine ?? null,
          },
          completionPrompt: completionEvent.requestBody?.prompt ?? null,
          completionAttachmentsCount: completionEvent.requestBody?.attachments?.length ?? null,
          completionFilesCount: completionEvent.requestBody?.files?.length ?? null,
          completionSyncSourcesCount: completionEvent.requestBody?.sync_sources?.length ?? null,
          completionToolTypes: Array.isArray(completionEvent.requestBody?.tools)
            ? completionEvent.requestBody.tools.map((tool) => tool?.type).filter(Boolean).sort()
            : [],
          sseEventNames: streamEvent.responseBodyShape?.eventNames ?? [],
          sseEventCount: streamEvent.responseBodyShape?.eventCount ?? null,
          sseTextDeltaLength: streamEvent.responseBodyShape?.textDeltaLength ?? null,
          sseMessageLimitKeys: streamEvent.responseBodyShape?.messageLimitKeys ?? [],
          sseConversationIdFromStream: streamEvent.responseBodyShape?.conversationIdFromStream ?? null,
          titleStatus: titleEvent.status,
          titlePath: titleEvent.path,
          titleRequestKeys: titleEvent.requestBodyKeys,
          detailStatus: strongDetail.status,
          detailPath: strongDetail.path,
          detailResponseKeys: strongDetail.responseBodyShape?.keys ?? [],
          messageCount: chatMessages.length,
          humanMessageSender: humanMessage?.sender ?? null,
          assistantMessageSender: assistantMessage?.sender ?? null,
          detailTitle: strongDetail.responseBody?.name ?? null,
          detailProjectUuid: strongDetail.responseBody?.project_uuid ?? null,
          transcriptIncludesPrompt: transcriptText.includes(prompt),
          transcriptAssistantComplete: Boolean(document.querySelector('.aui-message[data-role="assistant"][data-status="complete"]')),
          postCompletionFanout: {
            organization: Boolean(organizationRefresh),
            memory: Boolean(memoryRefresh),
            bootstrap: Boolean(bootstrapRefresh),
            artifactVersions: Boolean(artifactsVersions),
            projectDetail: Boolean(projectDetailRefresh),
            eventualDetail: Boolean(eventualDetail),
            strongDetail: Boolean(strongDetail),
            title: Boolean(titleEvent),
          },
          seededConversation: {
            conversationId,
            projectId: expectedProjectId,
            prompt,
            title: strongDetail.responseBody?.name ?? titleEvent.responseBody?.title ?? prompt,
            completionStatus: completionEvent.status,
            projectConversationsStatus: 200,
          },
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    capture.projectId !== targetProjectId ||
    !capture.routedToChat ||
    !capture.conversationId ||
    capture.completionStatus !== 200 ||
    capture.completionCreateParams?.project_uuid !== targetProjectId ||
    capture.completionPrompt !== prompt ||
    capture.completionAttachmentsCount !== 0 ||
    capture.completionFilesCount !== 0 ||
    capture.completionSyncSourcesCount !== 0 ||
    !capture.sseEventNames?.includes('message_stop') ||
    capture.titleStatus !== 200 ||
    capture.detailStatus !== 200 ||
    capture.detailProjectUuid !== targetProjectId ||
    capture.messageCount !== 2 ||
    capture.humanMessageSender !== 'human' ||
    capture.assistantMessageSender !== 'assistant' ||
    !capture.transcriptIncludesPrompt ||
    !capture.transcriptAssistantComplete ||
    Object.values(capture.postCompletionFanout ?? {}).some((value) => value !== true)
  ) {
    throw new Error(`project composer send did not complete through UI: ${JSON.stringify(capture)}`);
  }

  return capture;
}

async function captureProjectConversationList(cdp, sessionId, detailUrl, seededConversation) {
  await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
  await reloadAndWait(cdp, sessionId, '.aui-project-detail-surface');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const expectedConversationId = ${JSON.stringify(seededConversation.conversationId)};
      const expectedTitle = ${JSON.stringify(seededConversation.title)};
      const expectedProjectId = ${JSON.stringify(seededConversation.projectId)};
      const organizationId = ${JSON.stringify(organizationId)};
      const backendBaseUrl = ${JSON.stringify(`http://127.0.0.1:${backendPort}`)};
      const originalFetch = window.fetch.bind(window);
      const fetchEvents = [];
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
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
      };
      window.fetch = async (...args) => {
        const method = String(args[1]?.method || 'GET').toUpperCase();
        const url = new URL(String(args[0]), location.origin);
        const response = await originalFetch(...args);
        let responseBody = null;
        let responseBodyShape = null;
        try {
          responseBody = await response.clone().json();
          responseBodyShape = summarizeBodyShape(responseBody);
        } catch {
          try {
            const textBody = await response.clone().text();
            responseBody = textBody ? JSON.parse(textBody) : null;
            responseBodyShape = summarizeBodyShape(responseBody);
          } catch {}
        }
        fetchEvents.push({
          method,
          path: url.pathname + url.search,
          status: response.status,
          responseBody,
          responseBodyShape,
        });
        return response;
      };
      await window.fetch(
        backendBaseUrl + '/api/organizations/' + encodeURIComponent(organizationId) + '/projects/' + encodeURIComponent(expectedProjectId) + '/conversations_v2?limit=30&offset=0',
        { headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, cache: 'no-store' },
      );
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 12000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        tag: element?.tagName?.toLowerCase() ?? null,
        disabled: Boolean(element?.disabled),
      });

      const row = await waitFor(
        () => Array.from(document.querySelectorAll('.aui-project-chat-list button')).find((button) => text(button).includes(expectedTitle)),
        'seeded project chat row',
      );
      const rows = Array.from(document.querySelectorAll('.aui-project-chat-list button'));
      const beforeClick = {
        panelText: text(document.querySelector('.aui-project-chat-panel')),
        emptyStatePresent: Boolean(document.querySelector('.aui-project-empty-state')),
        rowCount: rows.length,
        row: snapshot(row),
      };
      row.click();
      await waitFor(() => location.pathname === '/chat/' + expectedConversationId, 'seeded project chat route');
      const conversationsEvent = fetchEvents.find((event) => {
        return event.method === 'GET' &&
          event.status === 200 &&
          /\\/projects\\/[^/]+\\/conversations_v2\\?limit=30&offset=0$/.test(event.path) &&
          event.responseBody?.data?.some((conversation) => {
            return conversation?.uuid === expectedConversationId && conversation?.project_uuid === expectedProjectId;
          });
      });
      const conversationRow = conversationsEvent?.responseBody?.data?.find((conversation) => {
        return conversation?.uuid === expectedConversationId;
      });

      return {
        ...beforeClick,
        routedToSeededConversation: location.pathname === '/chat/' + expectedConversationId,
        locationAfterClick: location.pathname,
        conversationsStatus: conversationsEvent?.status ?? null,
        conversationsPath: conversationsEvent?.path ?? null,
        conversationsResponseKeys: Object.keys(conversationsEvent?.responseBody ?? {}).sort(),
        conversationsResponseShape: conversationsEvent?.responseBodyShape ?? null,
        conversationsPagination: conversationsEvent
          ? {
              limit: conversationsEvent.responseBody?.pagination?.limit,
              offset: conversationsEvent.responseBody?.pagination?.offset,
              total: conversationsEvent.responseBody?.pagination?.total,
              hasMore: conversationsEvent.responseBody?.pagination?.has_more,
            }
          : null,
        conversationRow: conversationRow
          ? {
              keys: Object.keys(conversationRow).sort(),
              id: conversationRow.uuid,
              projectId: conversationRow.project_uuid,
              title: conversationRow.name,
              preview: conversationRow.summary,
              model: conversationRow.model,
              isTemporary: conversationRow.is_temporary,
              currentLeafMessageUuid: conversationRow.current_leaf_message_uuid,
              starred: conversationRow.is_starred,
              updatedAt: conversationRow.updated_at,
            }
          : null,
        fetchEvents,
      };
    })()
  `);

  if (
    capture.rowCount < 1 ||
    capture.emptyStatePresent ||
    !capture.row?.text?.includes(seededConversation.title) ||
    !capture.routedToSeededConversation ||
    capture.conversationsStatus !== 200 ||
    capture.conversationRow?.id !== seededConversation.conversationId ||
    capture.conversationRow?.projectId !== seededConversation.projectId ||
    capture.conversationRow?.title !== seededConversation.title
  ) {
    throw new Error(`project conversation list did not render from seeded conversations_v2 data: ${JSON.stringify({ seededConversation, capture })}`);
  }

  return {
    seededConversation,
    ...capture,
  };
}

async function captureProjectDetailArchiveUnarchiveAction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const fetchEvents = [];
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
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
      };
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let responseBody = null;
        let responseBodyShape = null;
        try {
          responseBody = await response.clone().json();
          responseBodyShape = summarizeBodyShape(responseBody);
        } catch {
          try {
            const textBody = await response.clone().text();
            responseBody = textBody ? JSON.parse(textBody) : null;
            responseBodyShape = summarizeBodyShape(responseBody);
          } catch {}
        }
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          responseBody,
          responseBodyShape,
        });
        return response;
      };

      const moreButtonSelector = '.aui-project-detail-header button[aria-label^="More options for"]';
      const openTopMenu = async (label) => {
        const openMenu = document.querySelector('.aui-project-detail-menu');
        if (openMenu) document.querySelector(moreButtonSelector)?.click();
        await waitFor(() => !document.querySelector('.aui-project-detail-menu'), label + ' closed previous menu');
        const moreButton = await waitFor(() => document.querySelector(moreButtonSelector), label + ' more button');
        moreButton.click();
        return await waitFor(() => document.querySelector('.aui-project-detail-menu'), label + ' menu');
      };

      try {
        const initialTextarea = snapshot(await waitFor(() => document.querySelector('textarea[aria-label="Write your prompt to Claude"]'), 'initial project prompt'));
        const archiveMenu = await openTopMenu('archive project');
        const archiveMenuBefore = {
          menu: snapshot(archiveMenu),
          items: buttonsIn(archiveMenu).map(snapshot),
        };
        buttonByText(archiveMenu, 'Archive')?.click();
        const archiveDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'archive project dialog');
        const archiveConfirm = {
          dialog: snapshot(archiveDialog),
          title: text(archiveDialog.querySelector('h2')),
          message: text(archiveDialog.querySelector('p')),
          buttons: buttonsIn(archiveDialog).map(snapshot),
        };
        const preArchiveConfirmMutationCount = fetchEvents.filter(
          (event) => event.method === 'PUT' && event.requestBody?.is_archived === true,
        ).length;
        buttonByText(archiveDialog, 'Archive')?.click();
        await waitFor(
          () => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_archived === true && event.status === 202),
          'project detail archive PUT',
        );
        const archivedTextareaElement = await waitFor(
          () => {
            const textarea = document.querySelector('textarea[aria-label="Write your prompt to Claude"]');
            return textarea?.disabled ? textarea : null;
          },
          'archived project prompt disabled',
        );
        const archivedMenu = await openTopMenu('archived project');
        const archivedMenuState = {
          menu: snapshot(archivedMenu),
          items: buttonsIn(archivedMenu).map(snapshot),
          textarea: snapshot(archivedTextareaElement),
          addButton: snapshot(document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})),
          sendButton: snapshot(document.querySelector('.aui-project-composer-card button[aria-label="Send"]')),
        };
        buttonByText(archivedMenu, 'Unarchive')?.click();
        await waitFor(
          () => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_archived === false && event.status === 202),
          'project detail unarchive PUT',
        );
        const restoredTextareaElement = await waitFor(
          () => {
            const textarea = document.querySelector('textarea[aria-label="Write your prompt to Claude"]');
            return textarea && !textarea.disabled ? textarea : null;
          },
          'project prompt restored enabled',
        );
        const restoredMenu = await openTopMenu('restored project');
        const restoredMenuState = {
          menu: snapshot(restoredMenu),
          items: buttonsIn(restoredMenu).map(snapshot),
          textarea: snapshot(restoredTextareaElement),
        };
        document.querySelector(moreButtonSelector)?.click();
        await waitFor(() => !document.querySelector('.aui-project-detail-menu'), 'restored project menu closed');

        const archiveEvent = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_archived === true);
        const unarchiveEvent = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_archived === false);
        const unarchiveKeys = Object.keys(unarchiveEvent?.requestBody ?? {});
        const projectListRefreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path);
        });
        const starredProjectsV2Refreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path) && event.path.includes('starred=true');
        });
        const summarizePut = (event) => ({
          path: event?.path ?? null,
          status: event?.status ?? null,
          requestBodyKeys: event?.requestBodyKeys ?? [],
          requestIsArchived: event?.requestBody?.is_archived ?? null,
          requestIsStarred: event?.requestBody?.is_starred ?? null,
          responseKeys: event?.responseBodyShape?.keys ?? [],
          responseUuid: event?.responseBody?.uuid ?? null,
          responseIsStarred: event?.responseBody?.is_starred ?? null,
          responseArchivedAt: event?.responseBody?.archived_at ?? null,
          responseArchiver: event?.responseBody?.archiver ?? null,
        });

        return {
          initialTextarea,
          archiveMenuBefore,
          archiveConfirm,
          archivedMenuState,
          restoredMenuState,
          preArchiveConfirmMutationCount,
          archivePutObserved: Boolean(archiveEvent) && archiveEvent.status === 202,
          unarchivePutObserved: Boolean(unarchiveEvent) && unarchiveEvent.status === 202,
          archivePut: summarizePut(archiveEvent),
          unarchivePut: summarizePut(unarchiveEvent),
          archiveBodyIncludesStarred: typeof archiveEvent?.requestBody?.is_starred === 'boolean',
          unarchiveBodyOnlyArchivedFalse: unarchiveKeys.length === 1 && unarchiveKeys[0] === 'is_archived',
          projectListRefreshCount: projectListRefreshes.length,
          activeListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=false')).length,
          archivedListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=true')).length,
          starredProjectsV2RefreshCount: starredProjectsV2Refreshes.length,
          archivedComposerDisabled: archivedMenuState.textarea.disabled === true,
          restoredComposerEnabled: restoredMenuState.textarea.disabled === false,
          archivedMenuOnlyUnarchive:
            archivedMenuState.items.length === 1 && archivedMenuState.items[0]?.text === 'Unarchive',
          activeMenuRestored:
            restoredMenuState.items.some((item) => item.text === 'Edit details') &&
            restoredMenuState.items.some((item) => item.text === 'Archive') &&
            restoredMenuState.items.some((item) => item.text === 'Delete') &&
            !restoredMenuState.items.some((item) => item.text === 'Unarchive'),
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.archivePutObserved ||
    !capture.unarchivePutObserved ||
    capture.preArchiveConfirmMutationCount !== 0 ||
    !capture.archiveBodyIncludesStarred ||
    !capture.unarchiveBodyOnlyArchivedFalse ||
    capture.archivePut?.requestIsArchived !== true ||
    !capture.archivePut?.responseArchivedAt ||
    capture.unarchivePut?.requestIsArchived !== false ||
    capture.unarchivePut?.responseArchivedAt !== null ||
    capture.activeListRefreshCount < 2 ||
    capture.archivedListRefreshCount < 2 ||
    capture.starredProjectsV2RefreshCount < 2 ||
    !capture.archivedComposerDisabled ||
    !capture.restoredComposerEnabled ||
    !capture.archivedMenuOnlyUnarchive ||
    !capture.activeMenuRestored
  ) {
    throw new Error(`project detail archive/unarchive action did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectDetailInstructionsSaveAction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        placeholder: element?.getAttribute?.('placeholder') ?? null,
        value: 'value' in (element ?? {}) ? element.value : null,
        disabled: Boolean(element?.disabled),
      });
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item).includes(label));
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
        descriptor.set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const summarizeBodyShape = (value) => {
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
      };

      const originalFetch = window.fetch.bind(window);
      const fetchEvents = [];
      window.fetch = async (input, init = {}) => {
        const url = typeof input === 'string' ? input : input.url;
        const method = String(init.method ?? (typeof input === 'string' ? 'GET' : input.method ?? 'GET')).toUpperCase();
        let requestBody = null;
        if (typeof init.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let responseBody = null;
        try {
          responseBody = await response.clone().json();
        } catch {
          responseBody = null;
        }
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          responseBody,
          responseBodyShape: summarizeBodyShape(responseBody),
        });
        return response;
      };

      try {
        const instructionsSection = await waitFor(
          () => document.querySelector('.aui-project-side-section[aria-label="Instructions"]'),
          'instructions section',
        );
        const beforeSection = snapshot(instructionsSection);
        const editButton = await waitFor(
          () => instructionsSection.querySelector('button[aria-label="Edit instructions"]'),
          'edit instructions button',
        );
        editButton.click();
        const dialog = await waitFor(() => document.querySelector('.aui-project-instructions-modal[role="dialog"]'), 'instructions dialog');
        const beforeDialog = {
          dialog: snapshot(dialog),
          textarea: snapshot(dialog.querySelector('textarea[aria-label="Set project instructions"]')),
          buttons: Array.from(dialog.querySelectorAll('button')).map(snapshot),
        };
        const textarea = await waitFor(
          () => dialog.querySelector('textarea[aria-label="Set project instructions"]'),
          'instructions textarea',
        );
        const nextInstructions = 'Use browser-smoked project instructions for protocol parity.';
        setNativeValue(textarea, nextInstructions);
        buttonByText(dialog, 'Save instructions')?.click();
        await waitFor(
          () =>
            fetchEvents.some(
              (event) =>
                event.method === 'PUT' &&
                /\\/projects\\/[^/]+$/.test(event.path) &&
                event.requestBody?.custom_instructions === nextInstructions &&
                event.status === 202,
            ),
          'project instructions save PUT',
        );
        await waitFor(
          () =>
            fetchEvents.some(
              (event) =>
                event.method === 'GET' &&
                event.path.includes('/projects_v2?') &&
                event.status === 200 &&
                Array.isArray(event.responseBody?.data) &&
                event.responseBody.data.some((project) => project?.uuid === 'proj-evidence-review' && project?.prompt_template === nextInstructions),
            ),
          'project instructions save projects_v2 refresh',
        );
        await waitFor(() => !document.querySelector('.aui-project-instructions-modal'), 'instructions dialog close');
        const updatedSection = await waitFor(
          () => {
            const section = document.querySelector('.aui-project-side-section[aria-label="Instructions"]');
            return text(section).includes(nextInstructions) ? section : null;
          },
          'updated instructions section',
        );
        const putEvent = fetchEvents.find(
          (event) => event.method === 'PUT' && /\\/projects\\/[^/]+$/.test(event.path) && event.requestBody?.custom_instructions === nextInstructions,
        );
        const refreshedListEvent = fetchEvents.find(
          (event) =>
            event.method === 'GET' &&
            event.path.includes('/projects_v2?') &&
            Array.isArray(event.responseBody?.data) &&
            event.responseBody.data.some((project) => project?.uuid === 'proj-evidence-review' && project?.prompt_template === nextInstructions),
        );

        return {
          beforeSection,
          beforeDialog,
          afterSection: snapshot(updatedSection),
          nextInstructions,
          savePutObserved: Boolean(putEvent) && putEvent.status === 202,
          savePutStatus: putEvent?.status ?? null,
          requestBodyKeys: Object.keys(putEvent?.requestBody ?? {}),
          responseBodyKeys: Object.keys(putEvent?.responseBody ?? {}).sort(),
          responsePromptTemplate: putEvent?.responseBody?.prompt_template ?? null,
          refreshListObserved: Boolean(refreshedListEvent),
          refreshListStatus: refreshedListEvent?.status ?? null,
          refreshListPromptTemplateUpdated: Boolean(refreshedListEvent),
          dialogClosedAfterSave: !document.querySelector('.aui-project-instructions-modal'),
          visibleInstructionsUpdated: text(updatedSection).includes(nextInstructions),
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.savePutObserved ||
    !capture.dialogClosedAfterSave ||
    !capture.visibleInstructionsUpdated ||
    capture.requestBodyKeys.length !== 1 ||
    capture.requestBodyKeys[0] !== 'custom_instructions' ||
    capture.savePutStatus !== 202 ||
    capture.responsePromptTemplate !== capture.nextInstructions ||
    capture.refreshListStatus !== 200 ||
    !capture.refreshListPromptTemplateUpdated
  ) {
    throw new Error(`project detail instructions save action did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectDetailEditDetailsSaveAction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const parseJsonBody = (body) => {
        if (typeof body !== 'string') return null;
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      };
      const summarizeBodyShape = (value) => {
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
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        disabled: Boolean(element?.disabled),
        value: 'value' in (element ?? {}) ? element.value : null,
      });
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
        descriptor.set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const hitTarget = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="button"],[role="menuitem"],a,input,textarea,select') ?? rawHit;
        return {
          text: text(hit),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          disabled: Boolean(hit?.disabled),
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTarget(element);
        if (!hit) throw new Error('project detail edit details hit-test failed for ' + label + ': null');
        if (options.text && hit.text !== options.text) {
          throw new Error('project detail edit details text hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }
        if (options.ariaLabel && hit.ariaLabel !== options.ariaLabel) {
          throw new Error('project detail edit details aria hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }
        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="button"],[role="menuitem"],a,input,textarea,select') ?? element;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };

      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const path = parsed.pathname + parsed.search;
        const requestBody = parseJsonBody(init?.body);
        const response = await originalFetch(input, init);
        const capturesProjectUpdate =
          /^\\/api\\/organizations\\/[^/]+\\/projects\\/[^/?]+$/.test(parsed.pathname) ||
          (method === 'GET' && parsed.pathname.includes('/projects_v2'));
        if (capturesProjectUpdate) {
          let responseBody = null;
          try {
            responseBody = await response.clone().json();
          } catch {
            responseBody = null;
          }
          fetchEvents.push({
            method,
            path,
            status: response.status,
            requestBody,
            requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
            responseBody,
            responseBodyShape: summarizeBodyShape(responseBody),
          });
        }
        return response;
      };

      try {
        const header = await waitFor(() => document.querySelector('.aui-project-detail-header h1'), 'project detail title');
        const originalTitle = text(header);
        const nextTitle = 'Evidence review detail edited';
        const nextDescription = 'Synthetic project detail edit save protocol capture.';
        const moreButton = await waitFor(
          () => document.querySelector('.aui-project-detail-header button[aria-label^="More options for"]'),
          'project detail More options button',
        );
        const topMenuOpenClick = clickHitPoint(moreButton, 'More options', { ariaLabel: moreButton.getAttribute('aria-label') });
        const editButton = await waitFor(
          () => Array.from(document.querySelectorAll('.aui-project-detail-menu button')).find((item) => text(item) === 'Edit details'),
          'project detail Edit details menu item',
        );
        const editClick = clickHitPoint(editButton, 'Edit details', { text: 'Edit details' });
        const dialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Edit project details"]'),
          'project detail Edit details dialog',
        );
        const beforeDialog = {
          dialog: snapshot(dialog),
          nameInput: snapshot(dialog.querySelector('input[name="name"]')),
          descriptionTextarea: snapshot(dialog.querySelector('textarea[name="description"]')),
          buttons: Array.from(dialog.querySelectorAll('button')).map(snapshot),
        };
        const input = dialog.querySelector('input[name="name"]');
        const textarea = dialog.querySelector('textarea[name="description"]');
        setNativeValue(input, nextTitle);
        setNativeValue(textarea, nextDescription);
        const saveButton = Array.from(dialog.querySelectorAll('button')).find((button) => text(button) === 'Save');
        const saveClick = clickHitPoint(saveButton, 'Save', { text: 'Save' });

        await waitFor(
          () =>
            fetchEvents.some(
              (event) =>
                event.method === 'PUT' &&
                /\\/projects\\/[^/?]+$/.test(event.path.split('?')[0]) &&
                event.status === 202 &&
                event.requestBody?.name === nextTitle &&
                event.requestBody?.description === nextDescription,
            ),
          'project detail edit details PUT',
        );
        await waitFor(
          () =>
            fetchEvents.some(
              (event) =>
                event.method === 'GET' &&
                event.path.includes('/projects_v2?') &&
                event.status === 200 &&
                Array.isArray(event.responseBody?.data) &&
                event.responseBody.data.some(
                  (project) => project?.uuid === 'proj-evidence-review' && project?.name === nextTitle && project?.description === nextDescription,
                ),
            ),
          'project detail edit details projects_v2 refresh',
        );
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Edit project details"]'), 'project detail edit dialog close');
        await waitFor(() => text(document.querySelector('.aui-project-detail-header h1')) === nextTitle, 'project detail title update');

        const putEvent = fetchEvents.find(
          (event) => event.method === 'PUT' && /\\/projects\\/[^/?]+$/.test(event.path.split('?')[0]) && event.requestBody?.name === nextTitle,
        );
        const refreshedListEvent = fetchEvents.find(
          (event) =>
            event.method === 'GET' &&
            event.path.includes('/projects_v2?') &&
            Array.isArray(event.responseBody?.data) &&
            event.responseBody.data.some(
              (project) => project?.uuid === 'proj-evidence-review' && project?.name === nextTitle && project?.description === nextDescription,
            ),
        );
        const updatedHeader = document.querySelector('.aui-project-detail-header h1');
        const updatedMoreButton = document.querySelector('.aui-project-detail-header button[aria-label^="More options for"]');

        return {
          originalTitle,
          nextTitle,
          nextDescription,
          topMenuOpenClick,
          editClick,
          saveClick,
          beforeDialog,
          dialogClosedAfterSave: !document.querySelector('[role="dialog"][aria-label="Edit project details"]'),
          titleVisibleAfterSave: text(updatedHeader) === nextTitle,
          topMenuAriaUpdated: updatedMoreButton?.getAttribute('aria-label') === 'More options for ' + nextTitle,
          updateObserved: Boolean(putEvent),
          updateStatus: putEvent?.status ?? null,
          updateRequestKeys: Object.keys(putEvent?.requestBody ?? {}).sort(),
          updateResponseKeys: Object.keys(putEvent?.responseBody ?? {}).sort(),
          responseName: putEvent?.responseBody?.name ?? null,
          responseDescription: putEvent?.responseBody?.description ?? null,
          refreshListObserved: Boolean(refreshedListEvent),
          refreshListStatus: refreshedListEvent?.status ?? null,
          refreshListContainsEditedProject: Boolean(refreshedListEvent),
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.updateObserved ||
    capture.updateStatus !== 202 ||
    capture.updateRequestKeys.length !== 2 ||
    capture.updateRequestKeys[0] !== 'description' ||
    capture.updateRequestKeys[1] !== 'name' ||
    capture.responseName !== capture.nextTitle ||
    capture.responseDescription !== capture.nextDescription ||
    !capture.refreshListObserved ||
    capture.refreshListStatus !== 200 ||
    !capture.refreshListContainsEditedProject ||
    !capture.dialogClosedAfterSave ||
    !capture.titleVisibleAfterSave ||
    !capture.topMenuAriaUpdated
  ) {
    throw new Error(`project detail edit details save action did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectDetailAccessPanel(cdp, sessionId) {
  await setViewport(cdp, sessionId, visualViewport);
  await reloadAndWait(cdp, sessionId, '.aui-project-detail-surface');
  await ensureProjectsSidebarClosed(cdp, sessionId);
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaModal: element?.getAttribute?.('aria-modal') ?? null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: element
          ? (() => {
              const styles = getComputedStyle(element);
              return {
                backgroundColor: styles.backgroundColor,
                borderRadius: styles.borderRadius,
                display: styles.display,
                fontSize: styles.fontSize,
                fontWeight: styles.fontWeight,
                padding: styles.padding,
                gap: styles.gap,
              };
            })()
          : null,
      });
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="button"],[role="menuitem"],a,input,textarea,select') ?? rawHit;
        return {
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: text(hit),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          disabled: Boolean(hit?.disabled),
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTest(element);
        if (!hit) throw new Error('project access hit-test failed for ' + label + ': null');
        if (options.ariaLabel && hit.ariaLabel !== options.ariaLabel) {
          throw new Error('project access aria hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }
        if (options.text && hit.text !== options.text) {
          throw new Error('project access text hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }

        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="button"],[role="menuitem"],a,input,textarea,select') ?? element;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };
      const visibleButton = (selector) =>
        Array.from(document.querySelectorAll(selector)).find((button) => {
          const rect = button.getBoundingClientRect();
          const style = getComputedStyle(button);
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < window.innerWidth;
        });

      window.localStorage.setItem('maya:claude-sidebar-preference', 'closed');
      if (document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open')) {
        (
          visibleButton('.aui-side-actions button[aria-label="Close sidebar"]') ??
          visibleButton('.aui-sidebar-scrim[aria-label="Close sidebar"]') ??
          document.querySelector('.aui-side-actions button[aria-label="Close sidebar"]') ??
          document.querySelector('.aui-sidebar-scrim')
        )?.click();
      }
      await waitFor(
        () =>
          !document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open') &&
          !document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'),
        'project access collapsed sidebar',
      );
      await sleep(220);

      const surface = await waitFor(() => document.querySelector('.aui-project-detail-surface'), 'project detail surface');
      const accessSection = await waitFor(
        () => document.querySelector('.aui-project-side-section[aria-label="Access"]'),
        'project access section',
      );
      const manageButton = await waitFor(
        () => accessSection.querySelector('button[aria-label="Manage access"]'),
        'manage access button',
      );
      const memberRows = Array.from(accessSection.querySelectorAll('.aui-project-access-list article'));
      const initialWorkspaceOpen = Boolean(document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open'));
      const initialWorkspaceClassName = document.querySelector('.aui-workspace')?.className ?? null;
      const initialSectionSnapshot = snapshot(accessSection);
      const initialManageButtonSnapshot = snapshot(manageButton);
      const initialMemberRows = memberRows.map(snapshot);
      const manageOpenClick = clickHitPoint(manageButton, 'Manage access open', { ariaLabel: 'Manage access' });
      const dialog = await waitFor(
        () => document.querySelector('.aui-project-access-modal[role="dialog"][aria-label="Manage access"]'),
        'manage access dialog',
      );
      const accessMutationEvents = [];
      const originalFetch = window.fetch;
      window.fetch = async (input, init = {}) => {
        const request = typeof input === 'string' ? input : input?.url;
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = new URL(request, window.location.origin);
        const response = await originalFetch(input, init);
        if (
          ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) &&
          /\\/(accounts|roles|shares|invites)(\\?|$|\\/)/.test(url.pathname)
        ) {
          accessMutationEvents.push({ method, path: url.pathname + url.search, status: response.status });
        }
        return response;
      };
      const inviteInput = dialog.querySelector('input[aria-label="Invite people"]');
      const inviteButton = Array.from(dialog.querySelectorAll('button')).find((button) => text(button) === 'Invite');
      const heading = dialog.querySelector('.aui-project-access-heading');
      const inviteRow = dialog.querySelector('.aui-project-access-invite');
      const membersBlock = dialog.querySelector('.aui-project-access-block[aria-label="Members"]');
      const permissionsBlock = dialog.querySelector('.aui-project-access-block[aria-label="Permissions"]');
      const groupsBlock = dialog.querySelector('.aui-project-access-block[aria-label="Groups"]');
      const permissionChips = Array.from(dialog.querySelectorAll('.aui-project-access-permissions span')).map((chip) => ({
        ...snapshot(chip),
        text: text(chip),
        enabled: chip.getAttribute('data-enabled'),
      }));
      const dialogMemberRows = Array.from(dialog.querySelectorAll('.aui-project-access-dialog-list article:not(.is-group)')).map((row) => ({
        ...snapshot(row),
        text: text(row),
        name: text(row.querySelector('strong')),
        detail: text(row.querySelector('small')),
        roleLabel: text(row.querySelector('b')),
      }));
      const groupText = text(groupsBlock);
      const openDialogCapture = {
        dialog: snapshot(dialog),
        heading: snapshot(heading),
        inviteRow: snapshot(inviteRow),
        inviteInput: snapshot(inviteInput),
        inviteButton: snapshot(inviteButton),
        membersBlock: snapshot(membersBlock),
        permissionsBlock: snapshot(permissionsBlock),
        groupsBlock: snapshot(groupsBlock),
        permissionChips,
        dialogMemberRows,
        groupText,
      };
      let inviteAttempt;
      let escapeClosed = false;
      let closeButtonClosed = false;
      try {
        const inviteClick = clickHitPoint(inviteButton, 'disabled Invite button', { text: 'Invite' });
        await sleep(150);
        inviteAttempt = {
          click: inviteClick,
          inputDisabled: Boolean(inviteInput?.disabled),
          buttonDisabled: Boolean(inviteButton?.disabled),
          mutationEventsAfterDisabledClick: accessMutationEvents.slice(),
        };
        (document.activeElement instanceof HTMLElement ? document.activeElement : dialog).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await waitFor(() => !document.querySelector('.aui-project-access-modal'), 'manage access dialog Escape close');
        escapeClosed = !document.querySelector('.aui-project-access-modal');
      } finally {
        window.fetch = originalFetch;
      }

      const manageReopenClick = clickHitPoint(manageButton, 'Manage access reopen', { ariaLabel: 'Manage access' });
      const closeDialog = await waitFor(
        () => document.querySelector('.aui-project-access-modal[role="dialog"][aria-label="Manage access"]'),
        'manage access dialog reopen',
      );
      const closeButton = closeDialog.querySelector('button[aria-label="Close"]');
      const closeClick = clickHitPoint(closeButton, 'Manage access close', { ariaLabel: 'Close' });
      await waitFor(() => !document.querySelector('.aui-project-access-modal'), 'manage access dialog close button close');
      closeButtonClosed = !document.querySelector('.aui-project-access-modal');

      return {
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          documentClientWidth: document.documentElement.clientWidth,
          documentScrollWidth: document.documentElement.scrollWidth,
        },
        workspaceOpen: initialWorkspaceOpen,
        workspaceClassName: initialWorkspaceClassName,
        workspaceOpenAfterDialog: Boolean(document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open')),
        workspaceClassNameAfterDialog: document.querySelector('.aui-workspace')?.className ?? null,
        canManageMembers: surface.getAttribute('data-can-manage-members'),
        section: initialSectionSnapshot,
        manageButton: initialManageButtonSnapshot,
        manageOpenClick,
        manageReopenClick,
        closeClick,
        memberRows: initialMemberRows,
        ...openDialogCapture,
        inviteAttempt,
        escapeClosed,
        closeButtonClosed,
        dialogClosed: escapeClosed && closeButtonClosed && !document.querySelector('.aui-project-access-modal'),
      };
    })()
  `);

  if (
    capture.canManageMembers !== 'true' ||
    !capture.section?.text?.includes('Access') ||
    capture.memberRows.length < 1 ||
    capture.dialog?.role !== 'dialog' ||
    capture.dialog?.ariaModal !== 'true' ||
    capture.inviteInput?.disabled !== true ||
    capture.inviteButton?.disabled !== true ||
    capture.inviteAttempt?.inputDisabled !== true ||
    capture.inviteAttempt?.buttonDisabled !== true ||
    capture.inviteAttempt?.mutationEventsAfterDisabledClick?.length !== 0 ||
    capture.escapeClosed !== true ||
    capture.closeButtonClosed !== true ||
    !capture.permissionChips.some((chip) => chip.text === 'Manage members' && chip.enabled === 'true') ||
    !capture.permissionChips.some((chip) => chip.text === 'Edit project knowledge' && chip.enabled === 'true') ||
    !capture.permissionChips.some((chip) => chip.text === 'Manage project settings' && chip.enabled === 'true') ||
    capture.dialogMemberRows.length < 1 ||
    !capture.groupText.includes('No groups available') ||
    !capture.dialogClosed
  ) {
    throw new Error(`project detail access panel did not match official access-bundle state: ${JSON.stringify(capture)}`);
  }

  await ensureProjectsSidebarClosed(cdp, sessionId);
  capture.closeButtonState = await captureProjectAccessCloseButtonState(cdp, sessionId);
  await ensureProjectsSidebarClosed(cdp, sessionId);
  capture.manageButtonState = await captureProjectAccessManageButtonState(cdp, sessionId);

  return capture;
}

async function captureProjectAccessManageButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (() => {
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
          transform: style.transform,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const button = document.querySelector('.aui-project-side-section[aria-label="Access"] button[aria-label="Manage access"]');
      button?.setAttribute('data-smoke-access-manage-state', 'true');
      window.projectAccessManageButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-access-manage-state="true"]'));
      const rect = button?.getBoundingClientRect();
      return {
        before: snapshot(button),
        center: rect
          ? {
              x: Math.round((rect.left + rect.width / 2) * 100) / 100,
              y: Math.round((rect.top + rect.height / 2) * 100) / 100,
            }
          : null,
      };
    })()
  `);

  if (!initial.center) throw new Error(`project access Manage access button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectAccessManageButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-access-manage-state="true"]');
      button?.focus();
      return window.projectAccessManageButtonSnapshot();
    })()
  `);

  return {
    before: initial.before,
    hover,
    focus,
  };
}

async function captureProjectAccessCloseButtonState(cdp, sessionId) {
  const initial = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });

      const manageButton = await waitFor(
        () => document.querySelector('.aui-project-side-section[aria-label="Access"] button[aria-label="Manage access"]'),
        'manage access button for close state',
      );
      manageButton.click();
      const dialog = await waitFor(
        () => document.querySelector('.aui-project-access-modal[role="dialog"][aria-label="Manage access"]'),
        'manage access dialog for close state',
      );
      const closeButton = await waitFor(() => dialog.querySelector('button[aria-label="Close"]'), 'access close button');
      closeButton.setAttribute('data-smoke-access-close-state', 'true');
      window.projectAccessCloseButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-access-close-state="true"]'));
      const rect = closeButton.getBoundingClientRect();
      return {
        before: snapshot(closeButton),
        center: {
          x: Math.round((rect.left + rect.width / 2) * 100) / 100,
          y: Math.round((rect.top + rect.height / 2) * 100) / 100,
        },
      };
    })()
  `);

  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectAccessCloseButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-access-close-state="true"]');
      button?.focus();
      return window.projectAccessCloseButtonSnapshot();
    })()
  `);
  const closeClick = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-access-close-state="true"]');
      button?.click();
      return {
        dialogPresentAfterClick: Boolean(document.querySelector('.aui-project-access-modal')),
      };
    })()
  `);
  await waitFor(async () => {
    const dialogPresent = await evaluate(cdp, sessionId, `Boolean(document.querySelector('.aui-project-access-modal'))`);
    return dialogPresent === false;
  }, 'project access close state dialog close');

  return {
    before: initial.before,
    hover,
    focus,
    closeClick,
    closed: true,
  };
}

async function captureProjectAddSkillsNavigation(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaCurrent: element?.getAttribute?.('aria-current') ?? null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const actionableSelector = 'button,[role="menuitem"],a,input,textarea,select';
        const hit = rawHit?.closest?.(actionableSelector) ?? (element.matches?.(actionableSelector) ? element : rawHit);
        return {
          rawTag: rawHit?.tagName?.toLowerCase() ?? null,
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: text(hit),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          className: typeof hit?.className === 'string' ? hit.className : null,
        };
      };
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item).includes(label));

      const addButton = await waitFor(
        () => document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)}),
        'add context button',
      );
      addButton.click();
      const menu = await waitFor(() => document.querySelector('.aui-project-add-context-menu'), 'add context menu');
      const skillsTrigger = await waitFor(() => buttonByText(menu, 'Skills'), 'Skills submenu trigger');
      skillsTrigger.focus();
      skillsTrigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: null }));
      const submenu = await waitFor(() => document.querySelector('.aui-project-add-context-submenu.is-skills'), 'Skills submenu');
      const submenuButtons = Array.from(submenu.querySelectorAll('button'));
      const beforeClick = {
        menu: snapshot(menu),
        trigger: snapshot(skillsTrigger),
        submenu: snapshot(submenu),
        items: submenuButtons.map(snapshot),
        path: location.pathname,
      };
      const clicked = submenuButtons[0];
      clicked?.click();
      await waitFor(() => location.pathname === '/customize/skills', 'Customize Skills route');
      const skillsSurface = await waitFor(
        () => document.querySelector('section[aria-label="Skills"], .aui-connector-list-panel[aria-label="Skills"]'),
        'Skills surface',
      );
      const skillsHeading = await waitFor(
        () => Array.from(document.querySelectorAll('h1')).find((item) => text(item) === 'Skills'),
        'Skills heading',
      );
      await waitFor(
        () =>
          Array.from(document.querySelectorAll('.aui-connector-list[aria-label="Skill list"] button')).some((card) =>
            text(card).includes('skill-creator') && text(card).includes('Enabled'),
          ),
        'Customize Skills skill-creator enabled card',
      );
      const activeCustomizeLink = document.querySelector('a[href="/customize/skills"][aria-current="page"]');
      const skillCards = Array.from(document.querySelectorAll('.aui-connector-list[aria-label="Skill list"] button')).slice(0, 4);

      return {
        beforeClick,
        clickedItem: snapshot(clicked),
        routeAfterClick: location.pathname,
        skillsSurface: snapshot(skillsSurface),
        skillsHeading: snapshot(skillsHeading),
        activeCustomizeLink: snapshot(activeCustomizeLink),
        visibleSkillCards: skillCards.map(snapshot),
        menuClosedAfterNavigation: !document.querySelector('.aui-project-add-context-menu'),
        submenuClosedAfterNavigation: !document.querySelector('.aui-project-add-context-submenu.is-skills'),
      };
    })()
  `);

  if (
    capture.routeAfterClick !== '/customize/skills' ||
    capture.skillsHeading?.text !== 'Skills' ||
    capture.activeCustomizeLink?.ariaCurrent !== 'page' ||
    !capture.menuClosedAfterNavigation ||
    !capture.submenuClosedAfterNavigation
  ) {
    throw new Error(`project add-context Skills navigation did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function ensureDirectoryReadbackState(cdp, sessionId) {
  const readback = await evaluate(cdp, sessionId, `
    (async () => {
      const organizationId = ${JSON.stringify(organizationId)};
      const backendOrigin = ${JSON.stringify(`http://127.0.0.1:${backendPort}`)};
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const readJson = async (path, init) => {
        const response = await fetch(backendOrigin + path, init);
        let body = null;
        try {
          body = await response.clone().json();
        } catch {
          body = null;
        }
        return { response, body };
      };
      const events = [];
      await sleep(500);

      const skillsPath = '/api/organizations/' + organizationId + '/skills/list-skills';
      const initialSkills = await readJson(skillsPath);
      events.push({ method: 'GET', path: skillsPath, status: initialSkills.response.status });
      let skill = initialSkills.body?.skills?.find((item) => item?.name === 'skill-creator');
      if (!skill) {
        const createPath = '/api/organizations/' + organizationId + '/skills';
        const created = await readJson(createPath, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'skill-creator',
            description: 'Create reusable Claude skills with instructions, scripts, and assets for repeated workflows.',
            category: 'Development',
            prompt: 'Help create reusable Claude skills with clear instructions, scripts, and assets.',
            triggerExamples: ['Create a skill', 'Package this workflow as a skill'],
          }),
        });
        events.push({ method: 'POST', path: createPath, status: created.response.status });
        skill = created.body?.skill;
      }
      if (skill && skill.status !== 'enabled') {
        const updatePath = '/api/organizations/' + organizationId + '/skills/' + encodeURIComponent(skill.id);
        const updated = await readJson(updatePath, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'enabled' }),
        });
        events.push({ method: 'PATCH', path: updatePath, status: updated.response.status });
        skill = updated.body?.skill ?? skill;
      }

      return {
        source: 'local-controlled-directory-readback-repair',
        skillCreatorEnabled: skill?.name === 'skill-creator' && skill?.status === 'enabled',
        events,
      };
    })()
  `);

  if (!readback.skillCreatorEnabled) {
    throw new Error(`Directory readback repair did not reach enabled state: ${JSON.stringify(readback)}`);
  }

  return readback;
}

async function captureCustomizeOverviewInteraction(cdp, sessionId, customizeUrl) {
  await navigateAndWait(cdp, sessionId, customizeUrl, '.aui-customize-workspace');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        present: Boolean(element),
        text: text(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaCurrent: element?.getAttribute?.('aria-current') ?? null,
        ariaSelected: element?.getAttribute?.('aria-selected') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const overviewSnapshot = () => {
        const panel = document.querySelector('.aui-customize-panel');
        const overview = document.querySelector('.aui-customize-overview');
        const pluginPanel = document.querySelector('.aui-personal-plugins');
        return {
          location: location.pathname,
          shell: snapshot(document.querySelector('.aui-customize-workspace')),
          panelHeading: text(panel?.querySelector('header strong')),
          panelLinks: Array.from(panel?.querySelectorAll('nav a') ?? []).map((link) => ({
            text: text(link),
            href: link.getAttribute('href'),
            ariaCurrent: link.getAttribute('aria-current'),
          })),
          personalPlugins: {
            text: text(pluginPanel),
            addButton: snapshot(pluginPanel?.querySelector('button[aria-label="Add plugin"]')),
            browseButton: snapshot(buttonByText(pluginPanel, 'Browse plugins')),
          },
          actionRows: buttonsIn(overview).map(snapshot),
        };
      };
      const directorySnapshot = () => {
        const dialog = document.querySelector('[role="dialog"][aria-label="Directory"]');
        const grid = dialog?.querySelector('.aui-project-directory-grid');
        const activeSectionButton = dialog?.querySelector('aside button[aria-current="true"]');
        const activeCategoryTab = dialog?.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]');
        return {
          present: Boolean(dialog),
          title: text(dialog?.querySelector('h2')),
          selectedSection: text(activeSectionButton) || grid?.getAttribute('aria-label') || null,
          selectedCategoryTab: text(activeCategoryTab) || null,
          sections: Array.from(dialog?.querySelectorAll('aside button') ?? []).map(text),
          cards: Array.from(grid?.querySelectorAll('article') ?? [])
            .slice(0, 4)
            .map((card) => ({
              title: text(card.querySelector('strong')),
              provider: text(card.querySelector('small')),
              button: snapshot(card.querySelector('button')),
            })),
        };
      };
      const closeDirectory = async () => {
        const dialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Directory dialog');
        dialog.querySelector('button[aria-label="Close"]')?.click();
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Directory dialog close');
      };
      const openPluginDirectoryFrom = async (selector, label) => {
        const opener = await waitFor(() => {
          const root = selector ? document.querySelector(selector) : document;
          return buttonByText(root, label) || root?.querySelector?.('button[aria-label="Add plugin"]');
        }, label + ' opener');
        opener.click();
        await waitFor(
          () => {
            const dialog = document.querySelector('[role="dialog"][aria-label="Directory"]');
            const sections = Array.from(dialog?.querySelectorAll('aside button') ?? []).map(text);
            const cards = Array.from(dialog?.querySelectorAll('.aui-project-directory-grid article strong') ?? []).map(text);
            return (
              text(dialog?.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]')) === 'Plugins' ||
              dialog?.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label') === 'Plugins' ||
              (sections.includes('Plugins') && (cards.includes('Datadog') || cards.includes('Lusha')))
            );
          },
          label + ' Plugins Directory',
        );
        const opened = directorySnapshot();
        await closeDirectory();
        return {
          opener: snapshot(opener),
          opened,
          closed: !document.querySelector('[role="dialog"][aria-label="Directory"]'),
        };
      };
      const waitForCustomizeOverviewAction = async (label) => {
        return await waitFor(() => {
          const overview = document.querySelector('.aui-customize-overview');
          return buttonByText(overview, label);
        }, label + ' overview action');
      };
      const waitForCustomizeOverviewReady = async (label) => {
        await waitFor(
          () => {
            if (location.pathname !== '/customize') return false;
            const overview = document.querySelector('.aui-customize-overview');
            return (
              overview &&
              buttonByText(overview, 'Connect your apps') &&
              buttonByText(overview, 'Create new skills') &&
              buttonByText(overview, 'Browse plugins')
            );
          },
          label,
        );
      };
      const waitForCustomizeRouteReady = async ({ pathname, label, heading, surfaceSelector }) => {
        await waitFor(() => location.pathname === pathname, label + ' route');
        const surface = await waitFor(() => document.querySelector(surfaceSelector), label + ' surface');
        const headingElement = await waitFor(
          () => Array.from(document.querySelectorAll('.aui-connector-list-panel h1, h1')).find((item) => text(item) === heading),
          label + ' heading',
        );
        const activeCustomizeLink = await waitFor(
          () => document.querySelector('a[href="' + pathname + '"][aria-current="page"]'),
          label + ' active customize link',
        );
        return {
          location: location.pathname,
          heading: text(headingElement),
          surface: snapshot(surface),
          activeCustomizeLink: snapshot(activeCustomizeLink),
        };
      };
      const returnToCustomizeOverview = async (label) => {
        history.pushState(null, '', '/customize');
        window.dispatchEvent(new PopStateEvent('popstate'));
        await waitForCustomizeOverviewReady(label);
      };

      await waitForCustomizeOverviewReady('Customize overview initial surface');
      const initial = overviewSnapshot();
      const connectAppsButton = await waitForCustomizeOverviewAction('Connect your apps');
      connectAppsButton.click();
      const connectAppsNavigation = await waitForCustomizeRouteReady({
        pathname: '/customize/connectors',
        label: 'Connectors',
        heading: 'Connectors',
        surfaceSelector: '.aui-connectors-workspace, section[aria-label="Connectors"], .aui-connector-list-panel[aria-label="Connectors"]',
      });
      await returnToCustomizeOverview('Customize overview after connector nav');

      const createSkillsButton = await waitForCustomizeOverviewAction('Create new skills');
      createSkillsButton.click();
      const createSkillsNavigation = await waitForCustomizeRouteReady({
        pathname: '/customize/skills',
        label: 'Skills',
        heading: 'Skills',
        surfaceSelector: '.aui-skills-workspace, section[aria-label="Skills"], .aui-connector-list-panel[aria-label="Skills"]',
      });
      await returnToCustomizeOverview('Customize overview after skills nav');

      const mainBrowsePlugins = await openPluginDirectoryFrom('.aui-customize-overview', 'Browse plugins');
      const sideBrowsePlugins = await openPluginDirectoryFrom('.aui-personal-plugins', 'Browse plugins');
      const addPlugin = await openPluginDirectoryFrom('.aui-personal-plugins', 'Add plugin');

      return {
        location: location.pathname,
        initial,
        connectAppsNavigation,
        createSkillsNavigation,
        mainBrowsePlugins,
        sideBrowsePlugins,
        addPlugin,
      };
    })()
  `);

  const actionLabels = Array.isArray(capture.initial?.actionRows) ? capture.initial.actionRows.map((item) => item.text) : [];
  const pluginOpenings = [capture.mainBrowsePlugins, capture.sideBrowsePlugins, capture.addPlugin];
  const pluginOpeningCards = pluginOpenings.flatMap((entry) =>
    Array.isArray(entry?.opened?.cards) ? entry.opened.cards.map((card) => card?.title) : [],
  );
  if (
    capture.initial?.location !== '/customize' ||
    capture.initial?.panelHeading !== 'Customize' ||
    !actionLabels.some((label) => label.includes('Connect your apps')) ||
    !actionLabels.some((label) => label.includes('Create new skills')) ||
    !actionLabels.some((label) => label.includes('Browse plugins')) ||
    capture.connectAppsNavigation?.location !== '/customize/connectors' ||
    capture.createSkillsNavigation?.location !== '/customize/skills' ||
    pluginOpenings.some((entry) => !entry?.opened?.present || !entry.opened.sections?.includes('Plugins') || entry?.closed !== true) ||
    !pluginOpeningCards.includes('Datadog') ||
    !pluginOpeningCards.includes('Lusha')
  ) {
    throw new Error(`customize overview interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureCustomizePluginsLifecycleInteraction(cdp, sessionId, customizeUrl) {
  await navigateAndWait(cdp, sessionId, customizeUrl, '.aui-customize-workspace');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        present: Boolean(element),
        text: text(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaPressed: element?.getAttribute?.('aria-pressed') ?? null,
        ariaBusy: element?.getAttribute?.('aria-busy') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const parseJsonBody = (body) => {
        if (typeof body !== 'string') return null;
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      };
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
          };
        }
        if (value && typeof value === 'object') return { type: 'object', keys: Object.keys(value).sort() };
        return { type: value === null ? 'null' : typeof value };
      };
      const pathWithoutQuery = (path) => path.split('?')[0];
      const isOrganizationPath = (path) => path.startsWith('/api/organizations/');
      const isPluginCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/plugins');
      const isPluginItemPath = (path) => {
        const basePath = pathWithoutQuery(path);
        return isOrganizationPath(path) && basePath.includes('/plugins/') && !basePath.endsWith('/plugins/list-plugins');
      };
      const isPluginListPath = (path) => isOrganizationPath(path) && path.includes('/plugins/list-plugins');
      const isPluginPath = (path) => isPluginCollectionPath(path) || isPluginItemPath(path) || isPluginListPath(path);
      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const path = parsed.pathname + parsed.search;
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetch(input, init);
        if (isPluginPath(path)) {
          let responseBody = null;
          try {
            responseBody = await response.clone().json();
          } catch {
            responseBody = null;
          }
          fetchEvents.push({
            method,
            path,
            status: response.status,
            requestBody,
            requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
            responseBody,
            responseBodyShape: responseBody === null ? null : summarizeBodyShape(responseBody),
          });
        }
        return response;
      };

      try {
        const opener = await waitFor(
          () => buttonByText(document.querySelector('.aui-customize-overview'), 'Browse plugins'),
          'Customize Browse plugins opener',
        );
        const openerState = snapshot(opener);
        opener.click();
        const dialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Directory"] .aui-project-directory-grid[aria-label="Plugins"]')?.closest('[role="dialog"]'),
          'Customize Plugins Directory dialog',
        );
        const sections = Array.from(dialog.querySelectorAll('aside button')).map(text);
        const activeSection = text(dialog.querySelector('aside button[aria-current="true"]'));
        const selectedCategoryTab = text(dialog.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]'));
        const cardByTitle = (title) =>
          Array.from(dialog.querySelectorAll('.aui-project-directory-grid article')).find((card) => text(card.querySelector('strong')) === title);
        const targetTitle = 'Carta investors';
        const targetCard = await waitFor(
          () => cardByTitle(targetTitle)?.querySelector('button[aria-label^="Install"]')?.closest('article'),
          'Customize Carta investors installable plugin card',
        );
        const card = () => cardByTitle(targetTitle);
        const pluginEventsStart = fetchEvents.length;
        const installButton = targetCard.querySelector('button[aria-label^="Install"]');
        const beforeButton = snapshot(installButton);
        installButton.click();
        const createObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'POST' &&
              isPluginCollectionPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.name === targetTitle,
          );
        await waitFor(createObserved, 'Customize plugin create POST');
        const installedButton = await waitFor(
          () => card()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Customize plugin installed state',
        );
        const afterInstallButton = snapshot(installedButton);

        installedButton.click();
        const disableObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(disableObserved, 'Customize plugin disable PATCH');
        const afterRemoveButton = snapshot(
          await waitFor(
            () => card()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Customize plugin removed state',
          ),
        );

        card()?.querySelector('button[aria-label^="Install"]')?.click();
        const enableObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= pluginEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'enabled',
          );
        await waitFor(enableObserved, 'Customize plugin enable PATCH');
        const reinstalledButton = await waitFor(
          () => card()?.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
          'Customize plugin reinstalled state',
        );
        const afterReinstallButton = snapshot(reinstalledButton);

        const cleanupEventsStart = fetchEvents.length;
        reinstalledButton.click();
        const cleanupDisableObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= cleanupEventsStart &&
              event.method === 'PATCH' &&
              isPluginItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(cleanupDisableObserved, 'Customize plugin cleanup disable PATCH');
        const afterCleanupButton = snapshot(
          await waitFor(
            () => card()?.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Customize plugin cleanup removed state',
          ),
        );
        dialog.querySelector('button[aria-label="Close"]')?.click();
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Customize Plugins Directory close');

        const events = fetchEvents.slice(pluginEventsStart).filter((event) => isPluginPath(event.path));
        const createEvent = events.find((event) => event.method === 'POST' && isPluginCollectionPath(event.path));
        const disableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled');
        const enableEvent = events.find((event) => event.method === 'PATCH' && event.requestBody?.status === 'enabled');
        const cleanupEvent = events.findLast?.((event) => event.method === 'PATCH' && event.requestBody?.status === 'disabled') ?? disableEvent;

        return {
          location: location.pathname,
          sourceInteractionPath: 'projects-list-detail.interactions.customizePluginsLifecycle',
          opener: openerState,
          dialogTitle: text(dialog.querySelector('h2')),
          selectedSection: activeSection || dialog.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label') || null,
          selectedCategoryTab,
          sections,
          cardTitle: text(card()?.querySelector('strong')),
          provider: text(card()?.querySelector('small')),
          beforeButton,
          afterInstallButton,
          afterRemoveButton,
          afterReinstallButton,
          afterCleanupButton,
          closed: !document.querySelector('[role="dialog"][aria-label="Directory"]'),
          createObserved: createObserved(),
          disableObserved: disableObserved(),
          enableObserved: enableObserved(),
          cleanupDisableObserved: cleanupDisableObserved(),
          createRequestKeys: createEvent?.requestBodyShape?.keys ?? [],
          disableRequestKeys: disableEvent?.requestBodyShape?.keys ?? [],
          enableRequestKeys: enableEvent?.requestBodyShape?.keys ?? [],
          cleanupDisableRequestKeys: cleanupEvent?.requestBodyShape?.keys ?? [],
          fetchEvents: events,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    capture.location !== '/customize' ||
    capture.dialogTitle !== 'Directory' ||
    capture.selectedSection !== 'Plugins' ||
    !capture.sections?.includes('Plugins') ||
    capture.cardTitle !== 'Carta investors' ||
    capture.provider !== 'Carta' ||
    capture.beforeButton?.ariaLabel !== `Install ${capture.cardTitle}` ||
    capture.afterInstallButton?.ariaLabel !== `Remove ${capture.cardTitle}` ||
    capture.afterRemoveButton?.ariaLabel !== `Install ${capture.cardTitle}` ||
    capture.afterReinstallButton?.ariaLabel !== `Remove ${capture.cardTitle}` ||
    capture.afterCleanupButton?.ariaLabel !== `Install ${capture.cardTitle}` ||
    capture.createObserved !== true ||
    capture.disableObserved !== true ||
    capture.enableObserved !== true ||
    capture.cleanupDisableObserved !== true ||
    capture.closed !== true
  ) {
    throw new Error(`customize plugin lifecycle interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureCustomizeSidePanelPluginEntrypoints(cdp, sessionId, customizeConnectorsUrl, customizeSkillsUrl) {
  const connectors = await captureCustomizeSidePanelPluginEntrypointsAtRoute(
    cdp,
    sessionId,
    customizeConnectorsUrl,
    '.aui-connectors-workspace',
    'Connectors',
  );
  const skills = await captureCustomizeSidePanelPluginEntrypointsAtRoute(
    cdp,
    sessionId,
    customizeSkillsUrl,
    '.aui-skills-workspace',
    'Skills',
  );
  return { connectors, skills };
}

async function captureCustomizeSidePanelPluginEntrypointsAtRoute(cdp, sessionId, url, selector, expectedHeading) {
  await navigateAndWait(cdp, sessionId, url, selector);
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        present: Boolean(element),
        text: text(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaCurrent: element?.getAttribute?.('aria-current') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const directorySnapshot = () => {
        const dialog = document.querySelector('[role="dialog"][aria-label="Directory"]');
        const grid = dialog?.querySelector('.aui-project-directory-grid');
        const activeSectionButton = dialog?.querySelector('aside button[aria-current="true"]');
        const activeCategoryTab = dialog?.querySelector('.aui-project-directory-primary-filter[aria-pressed="true"]');
        return {
          present: Boolean(dialog),
          title: text(dialog?.querySelector('h2')),
          selectedSection: text(activeSectionButton) || grid?.getAttribute('aria-label') || null,
          selectedCategoryTab: text(activeCategoryTab) || null,
          sections: Array.from(dialog?.querySelectorAll('aside button') ?? []).map(text),
          cards: Array.from(grid?.querySelectorAll('article') ?? [])
            .slice(0, 4)
            .map((card) => ({
              title: text(card.querySelector('strong')),
              provider: text(card.querySelector('small')),
              button: snapshot(card.querySelector('button')),
            })),
        };
      };
      const closeDirectory = async () => {
        const dialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Directory dialog');
        dialog.querySelector('button[aria-label="Close"]')?.click();
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Directory dialog close');
      };
      const openSidePluginDirectory = async (label) => {
        const panel = await waitFor(() => document.querySelector('.aui-personal-plugins'), 'Personal plugins panel');
        const opener = await waitFor(
          () => (label === 'Add plugin' ? panel.querySelector('button[aria-label="Add plugin"]') : buttonByText(panel, label)),
          label + ' opener',
        );
        opener.click();
        await waitFor(
          () => {
            const dialog = document.querySelector('[role="dialog"][aria-label="Directory"]');
            const activeSection = text(dialog?.querySelector('aside button[aria-current="true"]'));
            const gridLabel = dialog?.querySelector('.aui-project-directory-grid')?.getAttribute('aria-label');
            return activeSection === 'Plugins' || gridLabel === 'Plugins';
          },
          label + ' Plugins Directory',
        );
        const opened = directorySnapshot();
        await closeDirectory();
        return {
          opener: snapshot(opener),
          opened,
          closed: !document.querySelector('[role="dialog"][aria-label="Directory"]'),
        };
      };

      const heading = text(document.querySelector('.aui-connector-list-panel h1'));
      const activeCustomizeLink = snapshot(document.querySelector('.aui-customize-panel a[aria-current="page"]'));
      const personalPlugins = snapshot(document.querySelector('.aui-personal-plugins'));
      const browsePlugins = await openSidePluginDirectory('Browse plugins');
      const addPlugin = await openSidePluginDirectory('Add plugin');

      return {
        location: location.pathname,
        heading,
        activeCustomizeLink,
        personalPlugins,
        browsePlugins,
        addPlugin,
      };
    })()
  `);

  const openings = [capture.browsePlugins, capture.addPlugin];
  if (
    capture.heading !== expectedHeading ||
    capture.activeCustomizeLink?.ariaCurrent !== 'page' ||
    openings.some((entry) => entry?.opened?.selectedSection !== 'Plugins' || entry?.closed !== true)
  ) {
    throw new Error(`customize side-panel plugin entrypoints failed at ${url}: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectListRowMenuActions(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaCurrent: element?.getAttribute?.('aria-current') ?? null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="menuitem"],a,input,textarea,select') ?? rawHit;
        return {
          rawTag: rawHit?.tagName?.toLowerCase() ?? null,
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: text(hit),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          className: typeof hit?.className === 'string' ? hit.className : null,
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTest(element);
        if (!hit) throw new Error('project row action hit-test failed for ' + label + ': null');
        if (options.text && hit.text !== options.text) {
          throw new Error('project row action text hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }
        if (options.ariaPrefix && !hit.ariaLabel?.startsWith(options.ariaPrefix)) {
          throw new Error('project row action aria hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }

        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const actionableSelector = 'button,[role="menuitem"],a,input,textarea,select';
        const target = rawTarget?.closest?.(actionableSelector) ?? element;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };
      const fetchEvents = [];
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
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
      };
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let responseBody = null;
        let responseBodyShape = null;
        try {
          responseBody = await response.clone().json();
          responseBodyShape = summarizeBodyShape(responseBody);
        } catch {
          try {
            const textBody = await response.clone().text();
            responseBody = textBody ? JSON.parse(textBody) : null;
            responseBodyShape = summarizeBodyShape(responseBody);
          } catch {}
        }
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          responseBody,
          responseBodyShape,
        });
        return response;
      };

      const openRowMenu = async () => {
        const row = await waitFor(
          () => {
            const rows = Array.from(document.querySelectorAll('.aui-project-row'));
            return (
              rows.find((item) => text(item).includes('Evidence review edited')) ??
              rows.find((item) => text(item).includes('Evidence review detail edited')) ??
              rows.find((item) => text(item).includes('Evidence review'))
            );
          },
          'Evidence review project row',
        );
        const moreButton = row.querySelector('button[aria-label^="More options for"]');
        const menuButtonHit = clickHitPoint(moreButton, 'row menu button', { ariaPrefix: 'More options for' });
        const menu = await waitFor(() => document.querySelector('.aui-project-row-menu'), 'project row menu');
        return { row, menu, menuButtonHit };
      };
      const closeConfirm = async () => {
        const dialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'project confirm dialog');
        const cancelButton = buttonByText(dialog, 'Cancel');
        const state = {
          dialog: snapshot(dialog),
          title: text(dialog.querySelector('h2')),
          message: text(dialog.querySelector('p')),
          buttons: buttonsIn(dialog).map(snapshot),
          buttonHitTests: buttonsIn(dialog).map(hitTest),
          cancelHit: hitTest(cancelButton),
        };
        state.cancelClick = clickHitPoint(cancelButton, 'Cancel', { text: 'Cancel' });
        await waitFor(() => !document.querySelector('.aui-project-confirm-modal'), 'project confirm dialog close');
        return state;
      };

      try {
        const sortButton = document.querySelector('button[aria-label="Sort projects"]');
        const sortOpenClick = clickHitPoint(sortButton, 'Sort projects', { ariaPrefix: 'Sort projects' });
        const sortMenu = await waitFor(() => document.querySelector('.aui-project-menu[role="menu"]'), 'project sort menu');
        const sortMenuItems = buttonsIn(sortMenu);
        const sortMenuInitial = {
          button: snapshot(sortButton),
          openClick: sortOpenClick,
          items: sortMenuItems.map(snapshot),
          hitTests: sortMenuItems.map(hitTest),
        };
        const sortDateCreatedClick = clickHitPoint(buttonByText(sortMenu, 'Date created'), 'Date created sort option', { text: 'Date created' });
        await waitFor(() => text(document.querySelector('button[aria-label="Sort projects"]')).includes('Date created'), 'project sort switched to Date created');
        const sortAfterDateCreated = snapshot(document.querySelector('button[aria-label="Sort projects"]'));
        const sortRestoreOpenClick = clickHitPoint(document.querySelector('button[aria-label="Sort projects"]'), 'Sort projects restore open', { ariaPrefix: 'Sort projects' });
        const sortMenuReset = await waitFor(() => document.querySelector('.aui-project-menu[role="menu"]'), 'project sort reset menu');
        const sortRestoreClick = clickHitPoint(buttonByText(sortMenuReset, 'Last updated'), 'Last updated sort option', { text: 'Last updated' });
        await waitFor(() => text(document.querySelector('button[aria-label="Sort projects"]')).includes('Last updated'), 'project sort restored');
        const sortAfterRestore = snapshot(document.querySelector('button[aria-label="Sort projects"]'));

        let opened = await openRowMenu();
        const rowMenuInitial = {
          button: snapshot(opened.row.querySelector('button[aria-label^="More options for"]')),
          buttonHit: opened.menuButtonHit,
          menu: snapshot(opened.menu),
          items: buttonsIn(opened.menu).map(snapshot),
          hitTests: buttonsIn(opened.menu).map(hitTest),
        };
        const starHit = clickHitPoint(buttonByText(opened.menu, 'Star'), 'Star', { text: 'Star' });
        await waitFor(() => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === true && event.status === 202), 'star project PUT');
        await sleep(200);

        opened = await openRowMenu();
        const rowMenuAfterStar = {
          buttonHit: opened.menuButtonHit,
          menu: snapshot(opened.menu),
          items: buttonsIn(opened.menu).map(snapshot),
          hitTests: buttonsIn(opened.menu).map(hitTest),
        };
        const unstarHit = clickHitPoint(buttonByText(opened.menu, 'Unstar'), 'Unstar', { text: 'Unstar' });
        await waitFor(() => fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === false && event.status === 202), 'unstar project PUT');
        await sleep(200);

        opened = await openRowMenu();
        const archiveMenuAction = {
          buttonHit: opened.menuButtonHit,
          menu: snapshot(opened.menu),
          items: buttonsIn(opened.menu).map(snapshot),
          hitTests: buttonsIn(opened.menu).map(hitTest),
        };
        const archiveHit = clickHitPoint(buttonByText(opened.menu, 'Archive'), 'Archive', { text: 'Archive' });
        const archiveConfirm = await closeConfirm();

        opened = await openRowMenu();
        const deleteMenuAction = {
          buttonHit: opened.menuButtonHit,
          menu: snapshot(opened.menu),
          items: buttonsIn(opened.menu).map(snapshot),
          hitTests: buttonsIn(opened.menu).map(hitTest),
        };
        const deleteHit = clickHitPoint(buttonByText(opened.menu, 'Delete'), 'Delete', { text: 'Delete' });
        const deleteConfirm = await closeConfirm();
        await sleep(150);
        const starPut = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === true && event.status === 202);
        const unstarPut = fetchEvents.find((event) => event.method === 'PUT' && event.requestBody?.is_starred === false && event.status === 202);
        const projectListRefreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path);
        });
        const starredProjectsV2Refreshes = fetchEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path) && event.path.includes('starred=true');
        });
        const summarizePut = (event) => ({
          path: event?.path ?? null,
          status: event?.status ?? null,
          requestBodyKeys: event?.requestBodyKeys ?? [],
          requestIsStarred: event?.requestBody?.is_starred ?? null,
          responseKeys: event?.responseBodyShape?.keys ?? [],
          responseUuid: event?.responseBody?.uuid ?? null,
          responseIsStarred: event?.responseBody?.is_starred ?? null,
          responseArchivedAt: event?.responseBody?.archived_at ?? null,
        });

        return {
          sortMenuInitial,
          sortAfterDateCreated,
          sortAfterRestore,
          sortClicks: {
            open: sortOpenClick,
            dateCreated: sortDateCreatedClick,
            restoreOpen: sortRestoreOpenClick,
            restore: sortRestoreClick,
          },
          rowMenuInitial,
          rowMenuAfterStar,
          archiveMenuAction,
          deleteMenuAction,
          actionHits: {
            star: starHit,
            unstar: unstarHit,
            archive: archiveHit,
            delete: deleteHit,
          },
          archiveConfirm,
          deleteConfirm,
          starPutObserved: fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === true && event.status === 202),
          unstarPutObserved: fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_starred === false && event.status === 202),
          starPut: summarizePut(starPut),
          unstarPut: summarizePut(unstarPut),
          projectListRefreshCount: projectListRefreshes.length,
          activeListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=false')).length,
          archivedListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=true')).length,
          starredProjectsV2RefreshCount: starredProjectsV2Refreshes.length,
          archiveMutationAvoided: !fetchEvents.some((event) => event.method === 'PUT' && event.requestBody?.is_archived === true),
          deleteMutationAvoided: !fetchEvents.some((event) => event.method === 'DELETE' && /\\/projects\\/[^/]+$/.test(event.path)),
          sortDateCreatedRequestObserved: fetchEvents.some((event) => event.method === 'GET' && /\\/projects_v2\\?/.test(event.path) && event.path.includes('order_by=created_at')),
          sortUpdatedAtRequestObserved: fetchEvents.some((event) => event.method === 'GET' && /\\/projects_v2\\?/.test(event.path) && event.path.includes('order_by=updated_at')),
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.starPutObserved ||
    !capture.unstarPutObserved ||
    capture.starPut?.requestIsStarred !== true ||
    capture.starPut?.responseIsStarred !== true ||
    capture.unstarPut?.requestIsStarred !== false ||
    capture.unstarPut?.responseIsStarred !== false ||
    capture.activeListRefreshCount < 2 ||
    capture.archivedListRefreshCount < 2 ||
    capture.starredProjectsV2RefreshCount < 2 ||
    !capture.archiveMutationAvoided ||
    !capture.deleteMutationAvoided ||
    !capture.sortDateCreatedRequestObserved ||
    !capture.sortUpdatedAtRequestObserved ||
    capture.sortClicks?.open?.method !== 'hit-point-mouse-events' ||
    capture.sortClicks?.dateCreated?.text !== 'Date created' ||
    capture.sortClicks?.restoreOpen?.method !== 'hit-point-mouse-events' ||
    capture.sortClicks?.restore?.text !== 'Last updated' ||
    !capture.sortMenuInitial?.hitTests?.every((hit) => hit?.role === 'menuitem') ||
    !capture.rowMenuInitial?.hitTests?.every((hit) => hit?.role === 'menuitem') ||
    capture.actionHits?.star?.text !== 'Star' ||
    capture.actionHits?.unstar?.text !== 'Unstar' ||
    capture.actionHits?.archive?.text !== 'Archive' ||
    capture.actionHits?.delete?.text !== 'Delete' ||
    capture.archiveConfirm?.cancelHit?.text !== 'Cancel' ||
    capture.deleteConfirm?.cancelHit?.text !== 'Cancel' ||
    !capture.sortAfterRestore?.text?.includes('Last updated') ||
    !capture.rowMenuAfterStar?.items?.some((item) => item.text.includes('Unstar')) ||
    !capture.archiveConfirm?.title?.includes('Archive project') ||
    !capture.deleteConfirm?.title?.includes('Delete project')
  ) {
    throw new Error(`project list row menu actions did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectScreenshotInteraction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item).includes(label));
      const summarizeBodyShape = (value) => {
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
      };
      const sha256 = async (value) => {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
        return 'sha256:' + Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
      };
      const redactEvidenceBody = (value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
        const copy = { ...value };
        if (typeof copy.contentBase64 === 'string') delete copy.contentBase64;
        return copy;
      };
      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody = null;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let responseBody = null;
        try {
          responseBody = await response.clone().json();
        } catch {
          responseBody = null;
        }
        const contentBase64 = typeof requestBody?.contentBase64 === 'string' ? requestBody.contentBase64 : null;
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody: redactEvidenceBody(requestBody),
          requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          requestBodyRedactedFields: contentBase64 ? ['contentBase64'] : [],
          requestBodyContentBase64Length: contentBase64 ? contentBase64.length : null,
          requestBodyContentBase64Sha256: contentBase64 ? await sha256(contentBase64) : null,
          responseBody: redactEvidenceBody(responseBody),
          responseBodyShape: summarizeBodyShape(responseBody),
        });
        return response;
      };

      const originalMediaDevices = navigator.mediaDevices;
      const mediaDevices = originalMediaDevices || {};
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          ...mediaDevices,
          getDisplayMedia: async (constraints) => {
            window.__projectScreenshotCaptureConstraints = constraints;
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 180;
            const context = canvas.getContext('2d');
            context.fillStyle = '#f7f5ef';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = '#2f2a24';
            context.font = '18px sans-serif';
            context.fillText('Project screenshot smoke', 24, 90);
            return canvas.captureStream(1);
          },
        },
      });

      document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})?.click();
      const menu = await waitFor(() => document.querySelector('.aui-project-add-context-menu'), 'add context menu');
      const screenshotButton = buttonByText(menu, 'Take a screenshot');
      screenshotButton?.click();

      const savedStatus = await waitFor(
        () => document.querySelector('.aui-project-screenshot-status.is-saved'),
        'saved screenshot status',
      );
      await waitFor(
        () => Array.from(document.querySelectorAll('.aui-project-knowledge-list article')).some((item) => text(item).includes('Claude screenshot')),
        'screenshot project knowledge row',
      );
      await sleep(150);
      window.fetch = originalFetch;
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: originalMediaDevices,
      });

      const postEvent = fetchEvents.find((event) => event.method === 'POST' && /\\/projects\\/[^/]+\\/knowledge$/.test(event.path) && event.status === 201);
      const knowledge = postEvent?.responseBody?.knowledge ?? null;

      return {
        statusText: text(savedStatus),
        constraints: window.__projectScreenshotCaptureConstraints,
        menuClosed: !document.querySelector('.aui-project-add-context-menu'),
        knowledgeRowText: text(Array.from(document.querySelectorAll('.aui-project-knowledge-list article')).find((item) => text(item).includes('Claude screenshot'))),
        postObserved: Boolean(postEvent),
        postStatus: postEvent?.status ?? null,
        requestBodyKeys: Object.keys(postEvent?.requestBody ?? {}).sort(),
        requestTitle: postEvent?.requestBody?.title ?? null,
        requestSourceType: postEvent?.requestBody?.sourceType ?? null,
        requestMimeType: postEvent?.requestBody?.mimeType ?? null,
        requestSize: postEvent?.requestBody?.size ?? null,
        requestHasContentBase64: Number.isFinite(postEvent?.requestBodyContentBase64Length) && postEvent.requestBodyContentBase64Length > 0,
        requestContentBase64Persisted: typeof postEvent?.requestBody?.contentBase64 === 'string',
        requestContentBase64Length: postEvent?.requestBodyContentBase64Length ?? null,
        requestContentBase64Sha256: postEvent?.requestBodyContentBase64Sha256 ?? null,
        responseBodyKeys: Object.keys(postEvent?.responseBody ?? {}).sort(),
        responseKnowledgeKeys: Object.keys(knowledge ?? {}).sort(),
        responseKnowledgeId: knowledge?.id ?? null,
        responseKnowledgeProjectId: knowledge?.projectId ?? null,
        responseKnowledgeTitle: knowledge?.title ?? null,
        responseKnowledgeSourceType: knowledge?.sourceType ?? null,
        responseKnowledgeMimeType: knowledge?.mimeType ?? null,
        responseKnowledgeSize: knowledge?.size ?? null,
        responseKnowledgePreview: knowledge?.preview ?? null,
        responseKnowledgeContentDigest: knowledge?.contentDigest ?? null,
        fetchEvents,
      };
    })()
  `);

  if (
    !capture.postObserved ||
    capture.postStatus !== 201 ||
    capture.requestBodyKeys.join(',') !== 'mimeType,size,sourceType,title' ||
    !String(capture.requestTitle).startsWith('Claude screenshot ') ||
    capture.requestSourceType !== 'file' ||
    capture.requestMimeType !== 'image/png' ||
    !Number.isFinite(capture.requestSize) ||
    !capture.requestHasContentBase64 ||
    capture.requestContentBase64Persisted ||
    capture.responseBodyKeys.join(',') !== 'knowledge' ||
    !capture.responseKnowledgeKeys.includes('id') ||
    !capture.responseKnowledgeKeys.includes('projectId') ||
    !capture.responseKnowledgeKeys.includes('title') ||
    !capture.responseKnowledgeKeys.includes('sourceType') ||
    capture.responseKnowledgeProjectId !== 'proj-evidence-review' ||
    capture.responseKnowledgeTitle !== capture.requestTitle ||
    capture.responseKnowledgeSourceType !== 'file' ||
    capture.responseKnowledgeMimeType !== 'image/png' ||
    !Number.isFinite(capture.responseKnowledgeSize) ||
    !String(capture.responseKnowledgePreview).includes('[base64 image/png content stored]') ||
    !capture.responseKnowledgeContentDigest ||
    !capture.menuClosed ||
    !String(capture.statusText).includes('added to project files')
  ) {
    throw new Error(`project screenshot capture did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureProjectFileKnowledgeInteraction(cdp, sessionId) {
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 15000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item).includes(label));
      const knowledgeRows = () => Array.from(document.querySelectorAll('.aui-project-knowledge-list article'));
      const knowledgeRowByName = (name) => knowledgeRows().find((item) => text(item).includes(name));
      const summarizeBodyShape = (value) => {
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
      };
      const fetchEvents = [];
      const backendBaseUrl = ${JSON.stringify(`http://127.0.0.1:${backendPort}`)};
      const projectKnowledgeListPath = ${JSON.stringify(`/api/organizations/${organizationId}/project_knowledge`)};
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody = null;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        let body = null;
        try {
          body = await response.clone().json();
        } catch {
          body = null;
        }
        fetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
          responseBody: body,
          responseBodyShape: summarizeBodyShape(body),
        });
        return response;
      };
      const readProjectKnowledgeList = async () => {
        await window.fetch(backendBaseUrl + projectKnowledgeListPath, {
          method: 'GET',
          credentials: 'omit',
        });
      };

      const uploadFileThroughInput = async (fileName, content) => {
        const input = await waitFor(() => document.querySelector('input[aria-label="Project knowledge file"]'), 'project knowledge file input');
        const file = new File([content], fileName, { type: 'text/plain' });
        const transfer = new DataTransfer();
        transfer.items.add(file);
        Object.defineProperty(input, 'files', {
          configurable: true,
          value: transfer.files,
        });
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        const row = await waitFor(() => knowledgeRowByName(fileName), fileName + ' knowledge row');
        return {
          fileName,
          rowText: text(row),
        };
      };

      try {
        document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})?.click();
        const menu = await waitFor(() => document.querySelector('.aui-project-add-context-menu'), 'add context menu');
        const addFilesButton = buttonByText(menu, 'Add files or photos');
        addFilesButton?.click();
        await waitFor(() => !document.querySelector('.aui-project-add-context-menu'), 'add context menu close after file action');
        const menuUpload = await uploadFileThroughInput('project-menu-upload-smoke.txt', 'Project menu upload smoke content');
        await readProjectKnowledgeList();

        document.querySelector('.aui-project-side-section[aria-label="Files"] button[aria-label="Add files"]')?.click();
        const sidePanelUpload = await uploadFileThroughInput('project-side-upload-smoke.txt', 'Project side-panel upload smoke content');
        await readProjectKnowledgeList();

        const menuRow = await waitFor(() => knowledgeRowByName(menuUpload.fileName), 'uploaded menu knowledge row before delete');
        menuRow.querySelector('button[aria-label^="Remove "]')?.click();
        await waitFor(() => !knowledgeRowByName(menuUpload.fileName), 'uploaded menu knowledge row removed');
        await readProjectKnowledgeList();
        let remainingSidePanelRowText = '';
        let remainingSidePanelRowTimedOut = false;
        try {
          remainingSidePanelRowText = await waitFor(
            () => {
              const rowText = text(knowledgeRowByName(sidePanelUpload.fileName));
              return rowText.includes(sidePanelUpload.fileName) ? rowText : null;
            },
            'remaining side-panel knowledge row after menu upload delete',
          );
        } catch {
          remainingSidePanelRowTimedOut = true;
        }

        const docsCreateEvents = fetchEvents.filter((event) => event.method === 'POST' && /\\/projects\\/[^/]+\\/docs$/.test(event.path) && event.status === 201);
        const menuCreateEvent = docsCreateEvents.find((event) => event.requestBody?.file_name === menuUpload.fileName);
        const sidePanelCreateEvent = docsCreateEvents.find((event) => event.requestBody?.file_name === sidePanelUpload.fileName);
        const deleteEvent = fetchEvents.find((event) => event.method === 'DELETE' && /\\/project_knowledge\\/[^/]+$/.test(event.path) && event.status === 200);
        const summarizeCreate = (event) => ({
          status: event?.status ?? null,
          requestBodyKeys: Object.keys(event?.requestBody ?? {}).sort(),
          requestFileName: event?.requestBody?.file_name ?? null,
          requestContent: event?.requestBody?.content ?? null,
          responseKeys: Object.keys(event?.responseBody ?? {}).sort(),
          responseUuid: event?.responseBody?.uuid ?? null,
          responseProjectUuid: event?.responseBody?.project_uuid ?? null,
          responseFileName: event?.responseBody?.file_name ?? null,
          responseContent: event?.responseBody?.content ?? null,
          responseSourceType: event?.responseBody?.source_type ?? null,
          responseFileSize: event?.responseBody?.file_size ?? null,
        });

        return {
          menuClosedAfterFileAction: !document.querySelector('.aui-project-add-context-menu'),
          hiddenInputPresent: Boolean(document.querySelector('input[aria-label="Project knowledge file"]')),
          menuUpload,
          sidePanelUpload,
          menuUploadRemoved: !knowledgeRowByName(menuUpload.fileName),
          remainingSidePanelRowText,
          remainingSidePanelRowTimedOut,
          remainingKnowledgeRowTexts: knowledgeRows().map(text),
          postObserved: docsCreateEvents.length,
          docsCreateCount: docsCreateEvents.length,
          menuCreate: summarizeCreate(menuCreateEvent),
          sidePanelCreate: summarizeCreate(sidePanelCreateEvent),
          deleteObserved: Boolean(deleteEvent),
          deleteStatus: deleteEvent?.status ?? null,
          deletePath: deleteEvent?.path ?? null,
          deleteResponseKeys: Object.keys(deleteEvent?.responseBody ?? {}).sort(),
          deleteOk: deleteEvent?.responseBody?.ok ?? null,
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    !capture.menuClosedAfterFileAction ||
    !capture.hiddenInputPresent ||
    capture.postObserved < 2 ||
    capture.docsCreateCount !== 2 ||
    capture.menuCreate?.status !== 201 ||
    capture.sidePanelCreate?.status !== 201 ||
    capture.menuCreate?.requestBodyKeys?.join(',') !== 'content,file_name' ||
    capture.sidePanelCreate?.requestBodyKeys?.join(',') !== 'content,file_name' ||
    capture.menuCreate?.requestFileName !== 'project-menu-upload-smoke.txt' ||
    capture.sidePanelCreate?.requestFileName !== 'project-side-upload-smoke.txt' ||
    capture.menuCreate?.requestContent !== 'Project menu upload smoke content' ||
    capture.sidePanelCreate?.requestContent !== 'Project side-panel upload smoke content' ||
    !['content', 'created_at', 'file_name', 'file_size', 'project_uuid', 'source_type', 'updated_at', 'uuid'].every((key) => capture.menuCreate?.responseKeys?.includes(key)) ||
    !['content', 'created_at', 'file_name', 'file_size', 'project_uuid', 'source_type', 'updated_at', 'uuid'].every((key) => capture.sidePanelCreate?.responseKeys?.includes(key)) ||
    capture.menuCreate?.responseFileName !== capture.menuCreate?.requestFileName ||
    capture.sidePanelCreate?.responseFileName !== capture.sidePanelCreate?.requestFileName ||
    capture.menuCreate?.responseContent !== capture.menuCreate?.requestContent ||
    capture.sidePanelCreate?.responseContent !== capture.sidePanelCreate?.requestContent ||
    capture.menuCreate?.responseSourceType !== 'text' ||
    capture.sidePanelCreate?.responseSourceType !== 'text' ||
    !Number.isFinite(capture.menuCreate?.responseFileSize) ||
    !Number.isFinite(capture.sidePanelCreate?.responseFileSize) ||
    !capture.deleteObserved ||
    capture.deleteStatus !== 200 ||
    capture.deleteResponseKeys?.join(',') !== 'ok' ||
    capture.deleteOk !== true ||
    !capture.menuUploadRemoved ||
    !String(capture.remainingSidePanelRowText).includes('project-side-upload-smoke.txt')
  ) {
    throw new Error(`project file knowledge interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureCustomizeConnectorsCustomConnectorInteraction(cdp, sessionId, customizeConnectorsUrl) {
  await navigateAndWait(cdp, sessionId, customizeConnectorsUrl, '.aui-connectors-workspace');
  const rawCapture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item).includes(label));
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(element.constructor.prototype, 'value');
        descriptor?.set?.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const elementVisible = (element) => {
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
      };
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaInvalid: element?.getAttribute?.('aria-invalid') ?? null,
        placeholder: element?.getAttribute?.('placeholder') ?? null,
        type: element?.getAttribute?.('type') ?? null,
        disabled: Boolean(element?.disabled),
        text: text(element),
      });
      const advancedState = (dialog) => {
        const fields = dialog.querySelector('.aui-project-custom-advanced-fields');
        const fieldStyle = fields ? window.getComputedStyle(fields) : null;
        const inputs = Array.from(fields?.querySelectorAll('input') ?? []);
        const fieldsVisible =
          Boolean(fields) &&
          !dialog.classList.contains('is-advanced-collapsed') &&
          fieldStyle?.opacity !== '0' &&
          fieldStyle?.maxHeight !== '0px' &&
          fieldStyle?.pointerEvents !== 'none';
        return {
          present: Boolean(fields),
          open: fieldsVisible,
          collapsed: dialog.classList.contains('is-advanced-collapsed'),
          opacity: fieldStyle?.opacity ?? null,
          maxHeight: fieldStyle?.maxHeight ?? null,
          pointerEvents: fieldStyle?.pointerEvents ?? null,
          inputPlaceholders: inputs.map((input) => input.placeholder).filter(Boolean),
          visibleInputCount: fieldsVisible ? inputs.filter(elementVisible).length : 0,
        };
      };
      const dialogSnapshot = (dialog) => {
        const inputs = Array.from(dialog.querySelectorAll('input'));
        const submitButton = buttonByText(dialog, 'Add');
        return {
          present: Boolean(dialog),
          title: text(dialog.querySelector('h2')),
          placeholders: inputs.map((item) => item.placeholder).filter(Boolean),
          submitDisabled: Boolean(submitButton?.disabled),
          urlInvalid: inputs.find((item) => item.placeholder === 'Remote MCP server URL')?.getAttribute('aria-invalid') ?? null,
          advancedButton: snapshot(buttonByText(dialog, 'Advanced settings')),
          cancelButton: snapshot(buttonByText(dialog, 'Cancel')),
          addButton: snapshot(submitButton),
          closeButton: snapshot(dialog.querySelector('button[aria-label="Close"]')),
          errorPresent: Boolean(dialog.querySelector('.aui-project-custom-url-error')),
          errorText: text(dialog.querySelector('.aui-project-custom-url-error span')),
          advanced: advancedState(dialog),
        };
      };
      const parseJsonBody = (raw) => {
        try {
          return JSON.parse(raw);
        } catch {
          return raw;
        }
      };
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: Object.keys(value[0] ?? {}).sort(),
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
      };
      const parseSseEvents = (bodyText) =>
        String(bodyText)
          .split(/\\r?\\n\\r?\\n/)
          .map((block) => {
            const lines = block.split(/\\r?\\n/);
            const event = lines.find((line) => line.startsWith('event: '))?.slice('event: '.length) ?? null;
            const dataText = lines
              .filter((line) => line.startsWith('data: '))
              .map((line) => line.slice('data: '.length))
              .join('\\n');
            if (!event) return null;
            return { event, data: dataText ? parseJsonBody(dataText) : null };
          })
          .filter(Boolean);
      const summarizeServer = (server) => ({
        uuid: server?.uuid ?? null,
        name: server?.name ?? null,
        url: server?.url ?? null,
        custom_oauth_client_id: server?.custom_oauth_client_id ?? null,
        hasCustomOauthMaskKey: Object.hasOwn(server ?? {}, 'custom_oauth_client_secret_mask'),
        keys: server && typeof server === 'object' ? Object.keys(server).sort() : [],
      });
      const summarizeSseEvents = (events) => {
        const serverListServers = (events.find((event) => event.event === 'server_list')?.data?.servers ?? []).map(summarizeServer);
        return {
          eventNames: events.map((event) => event.event),
          serverListCount: serverListServers.length,
          serverListNames: serverListServers.map((server) => server.name),
          serverListServers,
          serverBases: events.filter((event) => event.event === 'server_base').map((event) => summarizeServer(event.data)),
        };
      };
      const isRemoteServersPath = (path) => /\\/api\\/organizations\\/[^/]+\\/mcp\\/remote_servers(?:\\/[^/?]+)?(?:$|\\?)/.test(path);
      const isBootstrapPath = (path) => /\\/api\\/organizations\\/[^/]+\\/mcp\\/v2\\/bootstrap(?:$|\\?)/.test(path);
      const isConnectorsPath = (path) => /\\/api\\/organizations\\/[^/]+\\/mcp\\/v2\\/connectors(?:\\/[^/?]+)?(?:$|\\?)/.test(path);
      const mutationCount = () =>
        fetchEvents.filter(
          (event) =>
            ['POST', 'PATCH', 'DELETE'].includes(event.method) &&
            (isRemoteServersPath(event.path) || isConnectorsPath(event.path)),
        ).length;
      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const path = parsed.pathname + parsed.search;
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetch(input, init);
        if (isRemoteServersPath(path) || isBootstrapPath(path) || isConnectorsPath(path)) {
          const contentType = response.headers.get('content-type') || '';
          let responseBody = null;
          let responseText = '';
          let sseEvents = [];
          try {
            if (contentType.includes('text/event-stream')) {
              responseText = await response.clone().text();
              sseEvents = parseSseEvents(responseText);
            } else {
              responseBody = await response.clone().json();
            }
          } catch {
            responseBody = null;
          }
          fetchEvents.push({
            method,
            url: parsed.href,
            path,
            status: response.status,
            contentType,
            requestBody,
            requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
            responseBodyShape: responseBody === null ? null : summarizeBodyShape(responseBody),
            responseBody,
            eventNames: sseEvents.length ? sseEvents.map((event) => event.event) : undefined,
            sseSummary: sseEvents.length ? summarizeSseEvents(sseEvents) : undefined,
          });
        }
        return response;
      };

      try {
        const connectorName = 'Customize smoke connector';
        const connectorUrl = 'https://example.invalid/customize-mcp';
        const oauthConnectorName = 'Customize OAuth smoke connector';
        const oauthConnectorUrl = 'https://example.invalid/customize-oauth-mcp';
        const openCustomDialog = async () => {
          const addButton = await waitFor(() => document.querySelector('button[aria-label="Add connector"]'), 'Customize connector add button');
          addButton.click();
          const addMenu = await waitFor(() => document.querySelector('.aui-connector-add-menu'), 'Customize connector add menu');
          const addMenuItems = buttonsIn(addMenu).map(snapshot);
          buttonByText(addMenu, 'Add custom connector').click();
          const dialog = await waitFor(() => document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'Customize custom connector dialog');
          return { addButton, addMenu, addMenuItems, dialog };
        };
        const fillDialog = (dialog, input) => {
          const inputs = Array.from(dialog.querySelectorAll('input'));
          setNativeValue(inputs.find((item) => item.placeholder === 'Name'), input.name);
          setNativeValue(inputs.find((item) => item.placeholder === 'Remote MCP server URL'), input.url);
          if (input.oauthClientId !== undefined) setNativeValue(inputs.find((item) => item.placeholder === 'OAuth Client ID (optional)'), input.oauthClientId);
          if (input.oauthClientSecret !== undefined) setNativeValue(inputs.find((item) => item.placeholder === 'OAuth Client Secret (optional)'), input.oauthClientSecret);
        };
        const cleanupRemoteServer = async (postEvent) => {
          const remoteServerId = postEvent?.responseBody?.uuid;
          if (!remoteServerId || !postEvent?.path) return { status: null, observed: false, listStatus: null, listContainsCreatedConnector: null };
          const basePath = postEvent.path.split('?')[0];
          const cleanupUrl = new URL(basePath + '/' + encodeURIComponent(remoteServerId), postEvent.url || location.href).href;
          const listUrl = new URL(basePath, postEvent.url || location.href).href;
          const cleanupStartIndex = fetchEvents.length;
          const cleanupResponse = await window.fetch(cleanupUrl, { method: 'DELETE' });
          const listResponse = await window.fetch(listUrl);
          const cleanupEvents = fetchEvents.slice(cleanupStartIndex);
          const cleanupDelete = cleanupEvents.find((event) => event.method === 'DELETE' && event.path?.endsWith('/' + encodeURIComponent(remoteServerId)));
          const cleanupList = cleanupEvents.find((event) => event.method === 'GET' && isRemoteServersPath(event.path));
          return {
            status: cleanupResponse.status,
            observed: Boolean(cleanupDelete),
            listStatus: listResponse.status,
            listContainsCreatedConnector: Array.isArray(cleanupList?.responseBody)
              ? cleanupList.responseBody.some((server) => server?.uuid === remoteServerId)
              : null,
          };
        };
        const submitConnectorFlow = async ({ name, url, oauthClientId, oauthClientSecret, label }) => {
          const startIndex = fetchEvents.length;
          const { dialog } = await openCustomDialog();
          fillDialog(dialog, { name, url, oauthClientId, oauthClientSecret });
          const submitButton = buttonByText(dialog, 'Add');
          await waitFor(() => !submitButton.disabled, 'Customize ' + label + ' submit enabled');
          const dialogBeforeSubmit = dialogSnapshot(dialog);
          submitButton.click();
          await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'Customize ' + label + ' dialog close');
          await waitFor(
            () => {
              const events = fetchEvents.slice(startIndex);
              return (
                events.some(
                  (event) =>
                    event.method === 'POST' &&
                    isRemoteServersPath(event.path) &&
                    event.status === 201 &&
                    event.requestBody?.name === name,
                ) &&
                events.some(
                  (event) =>
                    event.method === 'GET' &&
                    isRemoteServersPath(event.path) &&
                    event.status === 200 &&
                    Array.isArray(event.responseBody) &&
                    event.responseBody.some((item) => item?.name === name),
                ) &&
                events.some((event) => event.method === 'GET' && isBootstrapPath(event.path) && event.status === 200) &&
                events.some((event) => event.method === 'GET' && isConnectorsPath(event.path) && event.status === 200)
              );
            },
            'Customize ' + label + ' remote-server protocol',
          );
          const protocolEvents = fetchEvents.slice(startIndex);
          const postEvent = protocolEvents.find((event) => event.method === 'POST' && isRemoteServersPath(event.path) && event.requestBody?.name === name);
          const listEvent = protocolEvents.find(
            (event) =>
              event.method === 'GET' &&
              isRemoteServersPath(event.path) &&
              Array.isArray(event.responseBody) &&
              event.responseBody.some((item) => item?.name === name),
          );
          const bootstrapEvent = protocolEvents.find((event) => event.method === 'GET' && isBootstrapPath(event.path) && event.status === 200);
          const connectorsListEvent = protocolEvents.find((event) => event.method === 'GET' && isConnectorsPath(event.path) && event.status === 200);
          const remoteServerId = postEvent?.responseBody?.uuid ?? null;
          const bootstrapServerListItem =
            (bootstrapEvent?.sseSummary?.serverListServers ?? []).find((server) => server.uuid === remoteServerId || server.name === name) ?? null;
          const bootstrapServerBase = (bootstrapEvent?.sseSummary?.serverBases ?? []).find((server) => server.uuid === remoteServerId) ?? null;
          const row = await waitFor(
            () => Array.from(document.querySelectorAll('.aui-connector-list button')).find((item) => text(item).includes(name)),
            'Customize ' + label + ' remote-server connector row',
          );
          row.click();
          const detailPanel = await waitFor(() => document.querySelector('.aui-connector-detail-panel'), 'Customize ' + label + ' detail panel');
          const detailActionButton = detailPanel.querySelector('header button');
          const cleanup = await cleanupRemoteServer(postEvent);
          const finalEvents = fetchEvents.slice(startIndex);
          return {
            name,
            url,
            oauth: Boolean(oauthClientId || oauthClientSecret),
            eventStartIndex: startIndex,
            eventCount: finalEvents.length,
            eventMethods: finalEvents.map((event) => event.method + ' ' + event.path),
            dialogBeforeSubmit,
            dialogClosed: !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
            rowVisible: Boolean(row),
            rowText: text(row),
            detailText: text(detailPanel),
            detailAction: snapshot(detailActionButton),
            postObserved: Boolean(postEvent),
            listObserved: Boolean(listEvent),
            bootstrapObserved: Boolean(bootstrapEvent),
            connectorsListObserved: Boolean(connectorsListEvent),
            postStatus: postEvent?.status ?? null,
            listStatus: listEvent?.status ?? null,
            bootstrapStatus: bootstrapEvent?.status ?? null,
            connectorsListStatus: connectorsListEvent?.status ?? null,
            remoteServerId,
            postRequestKeys: Object.keys(postEvent?.requestBody ?? {}).sort(),
            postResponseKeys: Object.keys(postEvent?.responseBody ?? {}).sort(),
            postRequestBody: postEvent?.requestBody ?? null,
            postResponseBody: postEvent?.responseBody ?? null,
            listResponseShape: listEvent?.responseBodyShape ?? null,
            listItem: Array.isArray(listEvent?.responseBody) ? listEvent.responseBody.find((item) => item?.uuid === remoteServerId) ?? null : null,
            bootstrapEventNames: bootstrapEvent?.eventNames ?? [],
            bootstrapServerListItem,
            bootstrapServerBase,
            cleanupStatus: cleanup.status,
            cleanupObserved: cleanup.observed,
            cleanupListStatus: cleanup.listStatus,
            cleanupListContainsCreatedConnector: cleanup.listContainsCreatedConnector,
          };
        };

        const firstOpen = await openCustomDialog();
        const addButtonSnapshot = snapshot(firstOpen.addButton);
        const addMenuItems = firstOpen.addMenuItems;
        const dialog = firstOpen.dialog;
        const initialDialog = dialogSnapshot(dialog);
        const advancedInitial = advancedState(dialog);
        buttonByText(dialog, 'Advanced settings')?.click();
        await waitFor(() => dialog.classList.contains('is-advanced-collapsed'), 'Customize advanced collapsed');
        await sleep(250);
        const advancedCollapsed = advancedState(dialog);
        const collapsedDialog = dialogSnapshot(dialog);
        buttonByText(dialog, 'Advanced settings')?.click();
        await waitFor(() => !dialog.classList.contains('is-advanced-collapsed'), 'Customize advanced reexpanded');
        await sleep(250);
        const advancedReexpanded = advancedState(dialog);
        const reexpandedDialog = dialogSnapshot(dialog);

        const inputs = Array.from(dialog.querySelectorAll('input'));
        const nameInput = inputs.find((item) => item.placeholder === 'Name');
        const urlInput = inputs.find((item) => item.placeholder === 'Remote MCP server URL');
        setNativeValue(nameInput, 'Smoke connector');
        setNativeValue(urlInput, 'http://example.invalid/mcp');
        await waitFor(() => dialog.querySelector('.aui-project-custom-url-error'), 'Customize custom connector URL validation');
        const invalidUrlState = dialogSnapshot(dialog);
        setNativeValue(urlInput, 'https://example.invalid/mcp');
        await waitFor(() => !dialog.querySelector('.aui-project-custom-url-error') && !buttonByText(dialog, 'Add').disabled, 'Customize custom connector URL validation clear');
        const validHttpsState = dialogSnapshot(dialog);
        const validationState = {
          text: invalidUrlState.errorText,
          invalidUrlSubmitDisabled: invalidUrlState.submitDisabled,
          invalidUrlAriaInvalid: invalidUrlState.urlInvalid,
          validHttpsSubmitDisabled: validHttpsState.submitDisabled,
          validHttpsAriaInvalid: validHttpsState.urlInvalid,
          validHttpsErrorPresent: validHttpsState.errorPresent,
        };

        const preCancelMutationCount = mutationCount();
        buttonByText(dialog, 'Cancel')?.click();
        await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'Customize custom connector Cancel close');
        const afterCancelMutationCount = mutationCount();
        const cancelState = {
          closed: !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          preMutationCount: preCancelMutationCount,
          afterMutationCount: afterCancelMutationCount,
          mutationDelta: afterCancelMutationCount - preCancelMutationCount,
        };

        const escapeOpen = await openCustomDialog();
        const escapeDialogState = dialogSnapshot(escapeOpen.dialog);
        const preEscapeMutationCount = mutationCount();
        (document.activeElement instanceof HTMLElement ? document.activeElement : escapeOpen.dialog).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await waitFor(() => !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'), 'Customize custom connector Escape close');
        const afterEscapeMutationCount = mutationCount();
        const escapeState = {
          before: escapeDialogState,
          closed: !document.querySelector('.aui-project-custom-connector-modal[role="dialog"]'),
          preMutationCount: preEscapeMutationCount,
          afterMutationCount: afterEscapeMutationCount,
          mutationDelta: afterEscapeMutationCount - preEscapeMutationCount,
        };

        const standardSubmit = await submitConnectorFlow({
          name: connectorName,
          url: connectorUrl,
          label: 'standard custom connector',
        });
        const oauthSubmit = await submitConnectorFlow({
          name: oauthConnectorName,
          url: oauthConnectorUrl,
          oauthClientId: ':testClientId',
          oauthClientSecret: ':testClientSecret',
          label: 'OAuth custom connector',
        });

        return {
          location: location.pathname,
          addButton: addButtonSnapshot,
          addMenuItems,
          initialDialog,
          collapsedDialog,
          reexpandedDialog,
          invalidUrlState,
          validHttpsState,
          validDialog: {
            submitDisabled: validHttpsState.submitDisabled,
            urlInvalid: validHttpsState.urlInvalid,
          },
          validationState,
          advancedStates: {
            initial: advancedInitial,
            collapsed: advancedCollapsed,
            reexpanded: advancedReexpanded,
          },
          cancelState,
          escapeState,
          connectorName,
          connectorUrl,
          rowVisible: standardSubmit.rowVisible,
          rowText: standardSubmit.rowText,
          detailText: standardSubmit.detailText,
          detailAction: standardSubmit.detailAction,
          postObserved: standardSubmit.postObserved,
          listObserved: standardSubmit.listObserved,
          bootstrapObserved: standardSubmit.bootstrapObserved,
          postRequestKeys: standardSubmit.postRequestKeys,
          postResponseKeys: standardSubmit.postResponseKeys,
          listResponseShape: standardSubmit.listResponseShape,
          bootstrapEventNames: standardSubmit.bootstrapEventNames,
          cleanupStatus: standardSubmit.cleanupStatus,
          standardSubmit,
          oauthSubmit,
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  const capture = sanitizeEvidencePayload(rawCapture);
  const expectedBootstrapEvents = [...officialMcpBootstrapStreamEventTypes];
  const bootstrapMatches = expectedBootstrapEvents.every((eventName, index) => capture.bootstrapEventNames?.[index] === eventName);
  const oauthBootstrapMatches = expectedBootstrapEvents.every((eventName, index) => capture.oauthSubmit?.bootstrapEventNames?.[index] === eventName);
  if (
    capture.location !== '/customize/connectors' ||
    capture.validationState?.text !== "URL must start with 'https'" ||
    capture.validationState?.invalidUrlAriaInvalid !== 'true' ||
    capture.validationState?.validHttpsErrorPresent !== false ||
    capture.advancedStates?.initial?.visibleInputCount !== 2 ||
    capture.advancedStates?.collapsed?.visibleInputCount !== 0 ||
    capture.advancedStates?.reexpanded?.visibleInputCount !== 2 ||
    capture.cancelState?.closed !== true ||
    capture.cancelState?.mutationDelta !== 0 ||
    capture.escapeState?.closed !== true ||
    capture.escapeState?.mutationDelta !== 0 ||
    !capture.postObserved ||
    !capture.listObserved ||
    !capture.bootstrapObserved ||
    !bootstrapMatches ||
    capture.cleanupStatus !== 204 ||
    !capture.rowVisible ||
    !String(capture.rowText).includes('Needs attention') ||
    !String(capture.detailText).includes(capture.connectorUrl) ||
    capture.detailAction?.disabled !== true ||
    capture.oauthSubmit?.postObserved !== true ||
    capture.oauthSubmit?.listObserved !== true ||
    capture.oauthSubmit?.bootstrapObserved !== true ||
    !oauthBootstrapMatches ||
    capture.oauthSubmit?.cleanupStatus !== 204 ||
    capture.oauthSubmit?.postRequestBody?.custom_oauth_client_id !== ':testClientId' ||
    capture.oauthSubmit?.postRequestBody?.custom_oauth_client_secret !== '[redacted-credential]' ||
    capture.oauthSubmit?.postResponseBody?.has_custom_oauth_credentials !== true ||
    capture.oauthSubmit?.postResponseBody?.custom_oauth_client_secret_mask !== '[redacted-credential]' ||
    capture.oauthSubmit?.listItem?.custom_oauth_client_id !== null ||
    capture.oauthSubmit?.listItem?.custom_oauth_client_secret_mask !== null ||
    capture.oauthSubmit?.bootstrapServerListItem?.custom_oauth_client_id !== null ||
    capture.oauthSubmit?.bootstrapServerListItem?.hasCustomOauthMaskKey !== false ||
    capture.oauthSubmit?.bootstrapServerBase?.custom_oauth_client_id !== null ||
    capture.oauthSubmit?.bootstrapServerBase?.hasCustomOauthMaskKey !== false
  ) {
    throw new Error(`customize connectors custom connector interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureCustomizeConnectorsDirectoryConnectorInteraction(cdp, sessionId, customizeConnectorsUrl) {
  await navigateAndWait(cdp, sessionId, customizeConnectorsUrl, '.aui-connectors-workspace');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        present: Boolean(element),
        text: text(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaPressed: element?.getAttribute?.('aria-pressed') ?? null,
        ariaBusy: element?.getAttribute?.('aria-busy') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const setNativeValue = (element, value) => {
        const setter = Object.getOwnPropertyDescriptor(element.constructor.prototype, 'value')?.set;
        setter?.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const parseJsonBody = (body) => {
        if (typeof body !== 'string') return null;
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      };
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
          };
        }
        if (value && typeof value === 'object') return { type: 'object', keys: Object.keys(value).sort() };
        return { type: value === null ? 'null' : typeof value };
      };
      const pathWithoutQuery = (path) => path.split('?')[0];
      const isOrganizationPath = (path) => path.startsWith('/api/organizations/');
      const isConnectorCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/mcp/v2/connectors');
      const isConnectorItemPath = (path) => isOrganizationPath(path) && /\\/mcp\\/v2\\/connectors\\/[^/?]+$/.test(pathWithoutQuery(path));
      const isConnectorPath = (path) => isConnectorCollectionPath(path) || isConnectorItemPath(path);
      const isDirectoryPrefetchPath = (path) =>
        isConnectorPath(path) ||
        (isOrganizationPath(path) && path.includes('/mcp/v2/bootstrap')) ||
        (isOrganizationPath(path) && path.includes('/marketplaces/list-default-marketplaces')) ||
        (isOrganizationPath(path) && path.includes('/marketplaces/list-account-marketplaces')) ||
        (isOrganizationPath(path) && path.includes('/plugins/list-plugins?enabled_only=true'));
      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const path = parsed.pathname + parsed.search;
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetch(input, init);
        if (isDirectoryPrefetchPath(path)) {
          let responseBody = null;
          try {
            responseBody = await response.clone().json();
          } catch {
            responseBody = null;
          }
          fetchEvents.push({
            method,
            path,
            status: response.status,
            requestBody,
            requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
            responseBody,
            responseBodyShape: responseBody === null ? null : summarizeBodyShape(responseBody),
          });
        }
        return response;
      };

      try {
        const addButton = await waitFor(() => document.querySelector('button[aria-label="Add connector"]'), 'Customize connector add button');
        addButton.click();
        const addMenu = await waitFor(() => document.querySelector('.aui-connector-add-menu'), 'Customize connector add menu');
        const browseButton = buttonByText(addMenu, 'Browse connectors');
        browseButton.click();
        const directoryDialog = await waitFor(
          () => document.querySelector('[role="dialog"][aria-label="Directory"]'),
          'Customize Directory dialog',
        );
        await waitFor(
          () => directoryDialog.querySelector('.aui-project-directory-grid[aria-label="Connectors"]'),
          'Customize Directory Connectors grid',
        );
        await waitFor(
          () =>
            fetchEvents.some((event) => event.method === 'GET' && isConnectorCollectionPath(event.path) && event.status === 200) &&
            fetchEvents.some((event) => event.method === 'GET' && event.path.includes('/mcp/v2/bootstrap') && event.status === 200),
          'Customize Directory prefetch fan-out',
        );

        const connectorCardByTitle = (title) =>
          Array.from(directoryDialog.querySelectorAll('.aui-project-directory-grid article')).find((card) => text(card.querySelector('strong')) === title);
        const slackCard = connectorCardByTitle('Slack') || directoryDialog.querySelector('.aui-project-directory-grid article');
        const cardTitle = text(slackCard.querySelector('strong'));
        const provider = text(slackCard.querySelector('small'));
        const beforeButton = snapshot(slackCard.querySelector('button[aria-label^="Install"]'));
        const connectorEventsStart = fetchEvents.length;
        slackCard.querySelector('button[aria-label^="Install"]').click();

        const connectorCreateObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'POST' &&
              isConnectorCollectionPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.name === cardTitle &&
              event.requestBody?.provider === provider,
          );
        const connectorConnectObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'PATCH' &&
              isConnectorItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'connected',
          );
        await waitFor(connectorCreateObserved, 'Customize Directory connector create POST');
        await waitFor(connectorConnectObserved, 'Customize Directory connector connect PATCH');
        const afterInstallButton = snapshot(
          await waitFor(
            () => slackCard.querySelector('button[aria-pressed="true"][aria-label^="Remove"]'),
            'Customize Directory connector installed state',
          ),
        );

        slackCard.querySelector('button[aria-label^="Remove"]').click();
        const connectorRemoveObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= connectorEventsStart &&
              event.method === 'PATCH' &&
              isConnectorItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'available',
          );
        await waitFor(connectorRemoveObserved, 'Customize Directory connector remove PATCH');
        const afterRemoveButton = snapshot(
          await waitFor(
            () => slackCard.querySelector('button[aria-pressed="false"][aria-label^="Install"]'),
            'Customize Directory connector removed state',
          ),
        );
        directoryDialog.querySelector('button[aria-label="Close"]').click();
        await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Directory"]'), 'Customize Directory dialog close');
        const connectorRow = await waitFor(
          () => Array.from(document.querySelectorAll('.aui-connector-list button')).find((item) => text(item).includes(cardTitle)),
          'Customize Directory connector row',
        );
        connectorRow.click();
        const detailPanel = await waitFor(() => document.querySelector('.aui-connector-detail-panel'), 'Customize Directory connector detail panel');
        const detailActionButton = detailPanel.querySelector('header button');
        const createEvent = fetchEvents.find(
          (event) => event.method === 'POST' && isConnectorCollectionPath(event.path) && event.requestBody?.name === cardTitle,
        );
        const connectEvent = fetchEvents.find(
          (event) => event.method === 'PATCH' && isConnectorItemPath(event.path) && event.requestBody?.status === 'connected',
        );
        const removeEvent = fetchEvents.find(
          (event) => event.method === 'PATCH' && isConnectorItemPath(event.path) && event.requestBody?.status === 'available',
        );
        const listEvent = fetchEvents.find((event) => event.method === 'GET' && isConnectorCollectionPath(event.path));
        const bootstrapEvent = fetchEvents.find((event) => event.method === 'GET' && event.path.includes('/mcp/v2/bootstrap'));

        return {
          location: location.pathname,
          addButton: snapshot(addButton),
          addMenuItems: buttonsIn(addMenu).map(snapshot),
          dialogTitle: text(directoryDialog.querySelector('h2')) || 'Directory',
          initialGridLabel: 'Connectors',
          sections: Array.from(directoryDialog.querySelectorAll('aside button')).map(text),
          cardTitle,
          provider,
          beforeButton,
          afterInstallButton,
          afterRemoveButton,
          rowVisible: Boolean(connectorRow),
          rowText: text(connectorRow),
          detailText: text(detailPanel),
          detailAction: snapshot(detailActionButton),
          createObserved: connectorCreateObserved(),
          connectObserved: connectorConnectObserved(),
          removeObserved: connectorRemoveObserved(),
          listObserved: Boolean(listEvent),
          bootstrapObserved: Boolean(bootstrapEvent),
          createRequestKeys: Object.keys(createEvent?.requestBody ?? {}).sort(),
          connectRequestKeys: Object.keys(connectEvent?.requestBody ?? {}).sort(),
          removeRequestKeys: Object.keys(removeEvent?.requestBody ?? {}).sort(),
          createResponseKeys: Object.keys(createEvent?.responseBody?.connector ?? {}).sort(),
          listResponseShape: listEvent?.responseBodyShape ?? null,
          bootstrapResponseShape: bootstrapEvent?.responseBodyShape ?? null,
          fetchEvents,
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    capture.location !== '/customize/connectors' ||
    capture.initialGridLabel !== 'Connectors' ||
    capture.beforeButton?.ariaLabel !== `Install ${capture.cardTitle}` ||
    capture.afterInstallButton?.ariaLabel !== `Remove ${capture.cardTitle}` ||
    capture.afterRemoveButton?.ariaLabel !== `Install ${capture.cardTitle}` ||
    !capture.createObserved ||
    !capture.connectObserved ||
    !capture.removeObserved ||
    !capture.listObserved ||
    !capture.bootstrapObserved ||
    !capture.rowVisible ||
    !String(capture.rowText).includes('Not connected') ||
    capture.detailAction?.text !== 'Connect' ||
    capture.detailAction?.disabled !== false
  ) {
    throw new Error(`customize connectors directory interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function captureCustomizeSkillsInteraction(cdp, sessionId, customizeSkillsUrl) {
  await navigateAndWait(cdp, sessionId, customizeSkillsUrl, '.aui-skills-workspace');
  const capture = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 10000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item) === label || text(item).includes(label));
      const snapshot = (element) => ({
        present: Boolean(element),
        text: text(element),
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaPressed: element?.getAttribute?.('aria-pressed') ?? null,
        disabled: Boolean(element?.disabled),
      });
      const setNativeValue = (element, value) => {
        const setter = Object.getOwnPropertyDescriptor(element.constructor.prototype, 'value')?.set;
        setter?.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const parseJsonBody = (body) => {
        if (typeof body !== 'string') return null;
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      };
      const summarizeBodyShape = (value) => {
        if (Array.isArray(value)) {
          return {
            type: 'array',
            length: value.length,
            itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]).sort() : [],
          };
        }
        if (value && typeof value === 'object') return { type: 'object', keys: Object.keys(value).sort() };
        return { type: value === null ? 'null' : typeof value };
      };
      const pathWithoutQuery = (path) => path.split('?')[0];
      const isOrganizationPath = (path) => path.startsWith('/api/organizations/');
      const isSkillCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/skills');
      const isSkillItemPath = (path) => {
        const basePath = pathWithoutQuery(path);
        return isOrganizationPath(path) && basePath.includes('/skills/') && !basePath.endsWith('/skills/list-skills');
      };
      const isPluginCollectionPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/plugins');
      const isPluginItemPath = (path) => {
        const basePath = pathWithoutQuery(path);
        return isOrganizationPath(path) && basePath.includes('/plugins/') && !basePath.endsWith('/plugins/list-plugins');
      };
      const isSkillListPath = (path) => isOrganizationPath(path) && pathWithoutQuery(path).endsWith('/skills/list-skills');
      const isPluginListPath = (path) => isOrganizationPath(path) && path.includes('/plugins/list-plugins?enabled_only=true');
      const isSkillPath = (path) => isSkillCollectionPath(path) || isSkillItemPath(path) || isSkillListPath(path) || isPluginListPath(path);
      const fetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const path = parsed.pathname + parsed.search;
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetch(input, init);
        if (isSkillPath(path)) {
          let responseBody = null;
          try {
            responseBody = await response.clone().json();
          } catch {
            responseBody = null;
          }
          fetchEvents.push({
            method,
            path,
            status: response.status,
            requestBody,
            requestBodyShape: requestBody === null ? null : summarizeBodyShape(requestBody),
            responseBody,
            responseBodyShape: responseBody === null ? null : summarizeBodyShape(responseBody),
          });
        }
        return response;
      };

      try {
        const heading = await waitFor(() => document.querySelector('.aui-connector-list-panel h1'), 'Customize Skills heading');
        const initialCategories = Array.from(document.querySelectorAll('.aui-connector-categories button')).map(snapshot);
        const searchButton = await waitFor(() => document.querySelector('button[aria-label="Search skills"]'), 'Customize Skills search button');
        searchButton.click();
        const searchInput = await waitFor(() => document.querySelector('.aui-connector-search input'), 'Customize Skills search input');
        setNativeValue(searchInput, 'Code review');
        const searchRow = await waitFor(
          () => Array.from(document.querySelectorAll('.aui-connector-list button')).find((item) => text(item).includes('Code review')),
          'Customize Skills searched row',
        );
        const searchState = {
          query: searchInput.value,
          rowText: text(searchRow),
          visibleRows: Array.from(document.querySelectorAll('.aui-connector-list button')).map(text),
        };
        document.querySelector('button[aria-label="Close search"]')?.click();
        await waitFor(() => !document.querySelector('.aui-connector-search input'), 'Customize Skills search close');

        const addButton = await waitFor(() => document.querySelector('button[aria-label="Add skill"]'), 'Customize Skills add skill button');
        addButton.click();
        const dialog = await waitFor(() => document.querySelector('.aui-skill-dialog[role="dialog"]'), 'Customize Create skill dialog');
        const controlByLabel = (labelText) => {
          const label = Array.from(dialog.querySelectorAll('label')).find((item) => text(item.querySelector('span')) === labelText);
          return label?.querySelector('input, textarea');
        };
        const skillName = 'Smoke research synthesis';
        const skillCategory = 'Research';
        const skillDescription = 'Condense project interviews into sourced findings and open questions.';
        const skillPrompt = 'Preserve source boundaries, call out uncertainty, and separate findings from recommendations.';
        const skillExamples = 'Synthesize interviews, Draft findings';
        setNativeValue(controlByLabel('Name'), skillName);
        setNativeValue(controlByLabel('Category'), skillCategory);
        setNativeValue(controlByLabel('Description'), skillDescription);
        setNativeValue(controlByLabel('Instructions'), skillPrompt);
        setNativeValue(controlByLabel('Example triggers'), skillExamples);
        const submitButton = buttonByText(dialog, 'Create skill');
        const dialogBeforeSubmit = {
          title: text(dialog.querySelector('h2')),
          submit: snapshot(submitButton),
          placeholders: Array.from(dialog.querySelectorAll('input, textarea')).map((item) => item.placeholder).filter(Boolean),
        };
        const eventsStart = fetchEvents.length;
        submitButton.click();
        const createObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= eventsStart &&
              event.method === 'POST' &&
              isSkillCollectionPath(event.path) &&
              event.status === 201 &&
              event.requestBody?.name === skillName,
          );
        await waitFor(createObserved, 'Customize Skills create POST');
        await waitFor(() => !document.querySelector('.aui-skill-dialog[role="dialog"]'), 'Customize Create skill dialog close');
        const createdRow = await waitFor(
          () => Array.from(document.querySelectorAll('.aui-connector-list button')).find((item) => text(item).includes(skillName)),
          'Customize created skill row',
        );
        createdRow.click();
        const detailPanel = await waitFor(() => document.querySelector('.aui-connector-detail-panel'), 'Customize created skill detail panel');
        const disableButton = await waitFor(() => buttonByText(detailPanel, 'Disable'), 'Customize created skill disable button');
        disableButton.click();
        const disableObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= eventsStart &&
              event.method === 'PATCH' &&
              isSkillItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'disabled',
          );
        await waitFor(disableObserved, 'Customize Skills disable PATCH');
        const afterDisableButton = snapshot(await waitFor(() => buttonByText(detailPanel, 'Enable'), 'Customize created skill enable button'));
        buttonByText(detailPanel, 'Enable').click();
        const enableObserved = () =>
          fetchEvents.some(
            (event, index) =>
              index >= eventsStart &&
              event.method === 'PATCH' &&
              isSkillItemPath(event.path) &&
              event.status === 200 &&
              event.requestBody?.status === 'enabled',
          );
        await waitFor(enableObserved, 'Customize Skills enable PATCH');
        const afterEnableButton = snapshot(await waitFor(() => buttonByText(detailPanel, 'Disable'), 'Customize created skill restored disable button'));
        const createEvent = fetchEvents.find((event) => event.method === 'POST' && isSkillCollectionPath(event.path) && event.requestBody?.name === skillName);
        const disableEvent = fetchEvents.find((event) => event.method === 'PATCH' && isSkillItemPath(event.path) && event.requestBody?.status === 'disabled');
        const enableEvent = fetchEvents.find((event) => event.method === 'PATCH' && isSkillItemPath(event.path) && event.requestBody?.status === 'enabled');

        return {
          location: location.pathname,
          heading: text(heading),
          activeCustomizeLink: document.querySelector('a[href="/customize/skills"]')?.getAttribute('aria-current') ?? null,
          initialCategories,
          searchState,
          dialogBeforeSubmit,
          skillName,
          skillCategory,
          rowVisible: Boolean(createdRow),
          rowText: text(createdRow),
          detailText: text(detailPanel),
          afterDisableButton,
          afterEnableButton,
          createObserved: createObserved(),
          disableObserved: disableObserved(),
          enableObserved: enableObserved(),
          createRequestKeys: Object.keys(createEvent?.requestBody ?? {}).sort(),
          disableRequestKeys: Object.keys(disableEvent?.requestBody ?? {}).sort(),
          enableRequestKeys: Object.keys(enableEvent?.requestBody ?? {}).sort(),
          createResponseKeys: Object.keys(createEvent?.responseBody?.skill ?? {}).sort(),
          fetchEvents: fetchEvents.slice(eventsStart),
        };
      } finally {
        window.fetch = originalFetch;
      }
    })()
  `);

  if (
    capture.location !== '/customize/skills' ||
    capture.heading !== 'Skills' ||
    capture.activeCustomizeLink !== 'page' ||
    !String(capture.searchState?.rowText).includes('Code review') ||
    !capture.createObserved ||
    !capture.disableObserved ||
    !capture.enableObserved ||
    !capture.rowVisible ||
    !String(capture.rowText).includes(capture.skillName) ||
    !String(capture.detailText).includes('Preserve source boundaries') ||
    capture.afterDisableButton?.text !== 'Enable' ||
    capture.afterEnableButton?.text !== 'Disable'
  ) {
    throw new Error(`customize skills interaction did not complete: ${JSON.stringify(capture)}`);
  }
  return capture;
}

async function setViewport(cdp, sessionId, targetViewport) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: targetViewport.width,
    height: targetViewport.height,
    deviceScaleFactor: 1,
    mobile: false,
  }, sessionId);
}

async function captureProjectViewportMatrix(cdp, sessionId, projectsUrl, detailUrl) {
  const matrix = {};
  for (const targetViewport of viewportMatrixViewports) {
    await setViewport(cdp, sessionId, targetViewport);
    await navigateAndWait(cdp, sessionId, projectsUrl, '.aui-projects-surface');
    if (targetViewport.width > workspaceMobileSidebarMaxWidth) await ensureProjectsSidebarOpen(cdp, sessionId);
    const list = await captureProjectViewportLayout(cdp, sessionId, 'list');
    if (targetViewport.width <= workspaceMobileSidebarMaxWidth) {
      list.mobileSidebarDrawer = await captureMobileSidebarDrawer(cdp, sessionId);
    }
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    if (workspaceShouldForceClosedSidebar('projects', targetViewport.width, { activeProjectId: projectId })) {
      await ensureProjectsSidebarClosed(cdp, sessionId);
    } else if (targetViewport.width > workspaceMobileSidebarMaxWidth) {
      await ensureProjectsSidebarOpen(cdp, sessionId);
    }
    await waitForProjectDetailAccessSection(cdp, sessionId, targetViewport.name);
    const detail = await captureProjectViewportLayout(cdp, sessionId, 'detail');
    matrix[targetViewport.name] = {
      viewport: targetViewport,
      list,
      detail,
    };
  }
  await setViewport(cdp, sessionId, visualViewport);
  return matrix;
}

async function waitForProjectDetailAccessSection(cdp, sessionId, viewportName) {
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `
      Boolean(
        document.querySelector('.aui-project-detail-surface[data-can-manage-members="true"]') &&
        document.querySelector('.aui-project-side-section[aria-label="Access"] button[aria-label="Manage access"]')
      )
    `);
    return result === true;
  }, `project detail access section for ${viewportName}`);
}

async function captureProjectDetailChromeViewportMetrics(cdp, sessionId, detailUrl) {
  try {
    await setViewport(cdp, sessionId, officialChromeDetailInteractionsViewport);
    await navigateAndWait(cdp, sessionId, detailUrl, '.aui-project-detail-surface');
    return await evaluate(cdp, sessionId, `
      (async () => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const waitFor = async (predicate, label) => {
          const deadline = Date.now() + 8000;
          while (Date.now() < deadline) {
            const value = predicate();
            if (value) return value;
            await sleep(50);
          }
          throw new Error('Timed out waiting for ' + label);
        };
        const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
        const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
        const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item).includes(label));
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
          const style = window.getComputedStyle(element);
          return {
            color: style.color,
            backgroundColor: style.backgroundColor,
            borderColor: style.borderColor,
            borderStyle: style.borderStyle,
            borderWidth: style.borderWidth,
            borderRadius: style.borderRadius,
            boxShadow: style.boxShadow,
            opacity: style.opacity,
            fontFamily: style.fontFamily,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            lineHeight: style.lineHeight,
            letterSpacing: style.letterSpacing,
            textAlign: style.textAlign,
            transform: style.transform,
            padding: style.padding,
            margin: style.margin,
            display: style.display,
          };
        };
        const snapshot = (element) => ({
          text: text(element),
          role: element?.getAttribute('role') ?? null,
          ariaLabel: element?.getAttribute('aria-label') ?? null,
          ariaExpanded: element?.getAttribute('aria-expanded') ?? null,
          ariaChecked: element?.getAttribute('aria-checked') ?? null,
          ariaSelected: element?.getAttribute('aria-selected') ?? null,
          placeholder: element?.getAttribute?.('placeholder') ?? null,
          value: 'value' in (element ?? {}) ? element.value : null,
          disabled: Boolean(element?.disabled),
          rect: rectOf(element),
          style: styleOf(element),
        });
        const controlSnapshot = (element) => ({
          tag: element?.tagName?.toLowerCase() ?? null,
          ...snapshot(element),
          valuePresent: 'value' in (element ?? {}),
        });
        const modalSnapshot = (element) => ({
          dialog: snapshot(element),
          controls: Array.from(element?.querySelectorAll('h2, p, label > span, input, textarea, button') ?? []).map(controlSnapshot),
        });
        const normalizedHitText = (value) => String(value ?? '').replace(/✓/g, '').trim();
        const hitTest = (element) => {
          if (!element) return null;
          element.scrollIntoView({ block: 'center', inline: 'center' });
          const rect = element.getBoundingClientRect();
          const clientX = rect.left + rect.width / 2;
          const clientY = rect.top + rect.height / 2;
          const rawTarget = document.elementFromPoint(clientX, clientY);
          const target = rawTarget?.closest?.('button,[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],a,input,textarea,select') ?? rawTarget;
          return {
            method: 'hit-point-test',
            x: Math.round(clientX * 100) / 100,
            y: Math.round(clientY * 100) / 100,
            tag: target?.tagName?.toLowerCase() ?? null,
            text: text(target),
            normalizedText: normalizedHitText(text(target)),
            role: target?.getAttribute?.('role') ?? null,
            ariaLabel: target?.getAttribute?.('aria-label') ?? null,
            disabled: Boolean(target?.disabled),
          };
        };
        const focusSnapshot = (element) => {
          element?.focus?.();
          return {
            ...snapshot(element),
            matchesFocus: element === document.activeElement,
            activeElementText: text(document.activeElement),
            activeElementAriaLabel: document.activeElement?.getAttribute?.('aria-label') ?? null,
          };
        };
        const confirmDialogState = (dialog, confirmLabel) => {
          const cancelButton = buttonByText(dialog, 'Cancel');
          const confirmButton = buttonByText(dialog, confirmLabel);
          return {
            ...modalSnapshot(dialog),
            buttonStates: {
              cancel: {
                button: snapshot(cancelButton),
                hit: hitTest(cancelButton),
                focus: focusSnapshot(cancelButton),
              },
              confirm: {
                button: snapshot(confirmButton),
                hit: hitTest(confirmButton),
                focus: focusSnapshot(confirmButton),
              },
            },
          };
        };
        const clickHitPoint = (element, label, options = {}) => {
          if (!element) throw new Error('Missing element for ' + label);
          element.scrollIntoView({ block: 'center', inline: 'center' });
          const rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height) throw new Error('Element has no hit area for ' + label);
          const clientX = rect.left + rect.width / 2;
          const clientY = rect.top + rect.height / 2;
          const rawTarget = document.elementFromPoint(clientX, clientY);
          const target = rawTarget?.closest?.('button,[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],a,input,textarea,select') ?? rawTarget;
          if (!target || (target !== element && !element.contains(target) && !target.contains(element))) {
            throw new Error('Hit target mismatch for ' + label);
          }
          const hit = {
            method: 'hit-point-mouse-events',
            x: Math.round(clientX * 100) / 100,
            y: Math.round(clientY * 100) / 100,
            text: text(target),
            normalizedText: normalizedHitText(text(target)),
            role: target.getAttribute?.('role') ?? null,
            ariaLabel: target.getAttribute?.('aria-label') ?? null,
            ariaExpanded: target.getAttribute?.('aria-expanded') ?? null,
            disabled: Boolean(target.disabled),
          };
          if (options.text && !hit.normalizedText.includes(options.text)) {
            throw new Error('Unexpected hit text for ' + label + ': ' + hit.normalizedText);
          }
          if (options.ariaPrefix && !String(hit.ariaLabel ?? '').startsWith(options.ariaPrefix)) {
            throw new Error('Unexpected hit aria-label for ' + label + ': ' + hit.ariaLabel);
          }
          const eventInit = { bubbles: true, cancelable: true, clientX, clientY, view: window };
          target.dispatchEvent(new MouseEvent('mousemove', eventInit));
          target.dispatchEvent(new MouseEvent('mousedown', eventInit));
          target.dispatchEvent(new MouseEvent('mouseup', eventInit));
          target.dispatchEvent(new MouseEvent('click', eventInit));
          return hit;
        };

        document.querySelector('[role="dialog"] button[aria-label="Close"]')?.click();
        document.querySelector(${JSON.stringify(projectComposerExpandedAddButtonSelector)})?.click();
        await waitFor(() => !document.querySelector('[role="dialog"]'), 'no dialog');

        const surface = document.querySelector('.aui-project-detail-surface');
        const addButton = document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)});
        const moreButton = document.querySelector('.aui-project-detail-header button[aria-label^="More options for"]');
        const starButton = document.querySelector('button[aria-label$="project"]');
        const composer = document.querySelector('.aui-project-composer-card');
        const textarea = document.querySelector('textarea[aria-label="Write your prompt to Claude"]');
        const sidePanel = document.querySelector('.aui-project-side-panel');
        const instructionsSection = document.querySelector('.aui-project-side-section[aria-label="Instructions"]');
        const filesSection = document.querySelector('.aui-project-side-section[aria-label="Files"]');
        const base = {
          surface: snapshot(surface),
          title: snapshot(document.querySelector('.aui-project-detail-header h1')),
          headerMoreButton: snapshot(moreButton),
          headerStarButton: snapshot(starButton),
          composerCard: snapshot(composer),
          composerTextarea: snapshot(textarea),
          addButton: snapshot(addButton),
          sidePanel: snapshot(sidePanel),
          addFilesButton: snapshot(filesSection?.querySelector('button[aria-label="Add files"]')),
        };

        const topMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open', { ariaPrefix: 'More options for' });
        const topMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu');
        await waitFor(() => {
          const rect = topMenu.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        }, 'project detail menu visible rect');
        const topMenuButtons = Array.from(topMenu.querySelectorAll('button'));
        const detailTopMenu = {
          menu: snapshot(topMenu),
          items: topMenuButtons.map(snapshot),
          openClick: topMenuOpenClick,
        };

        const editDetailsClick = clickHitPoint(buttonByText(topMenu, 'Edit details'), 'Edit details', { text: 'Edit details' });
        const editDialog = await waitFor(() => document.querySelector('.aui-project-edit-modal'), 'edit project details dialog');
        const detailEditDialog = modalSnapshot(editDialog);
        clickHitPoint(buttonByText(editDialog, 'Cancel'), 'Edit details Cancel', { text: 'Cancel' });
        await waitFor(() => !document.querySelector('.aui-project-edit-modal'), 'closed edit project details dialog');

        const editInstructionsClick = clickHitPoint(instructionsSection?.querySelector('button[aria-label="Edit instructions"]'), 'Edit instructions', {
          ariaPrefix: 'Edit instructions',
        });
        const instructionsDialog = await waitFor(() => document.querySelector('.aui-project-instructions-modal'), 'project instructions dialog');
        const detailInstructionsDialog = modalSnapshot(instructionsDialog);
        clickHitPoint(buttonByText(instructionsDialog, 'Cancel'), 'Project instructions Cancel', { text: 'Cancel' });
        await waitFor(() => !document.querySelector('.aui-project-instructions-modal'), 'closed project instructions dialog');

        const archiveMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open for archive', { ariaPrefix: 'More options for' });
        const archiveMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu for archive');
        const archiveClick = clickHitPoint(buttonByText(archiveMenu, 'Archive'), 'Archive', { text: 'Archive' });
        const archiveDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'archive project confirm dialog');
        const detailArchiveConfirmDialog = confirmDialogState(archiveDialog, 'Archive');
        clickHitPoint(buttonByText(archiveDialog, 'Cancel'), 'Archive project Cancel', { text: 'Cancel' });
        await waitFor(() => !document.querySelector('.aui-project-confirm-modal'), 'closed archive project confirm dialog');

        const deleteMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open for delete', { ariaPrefix: 'More options for' });
        const deleteMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu for delete');
        const deleteClick = clickHitPoint(buttonByText(deleteMenu, 'Delete'), 'Delete', { text: 'Delete' });
        const deleteDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'delete project confirm dialog');
        const detailDeleteConfirmDialog = confirmDialogState(deleteDialog, 'Delete');
        clickHitPoint(buttonByText(deleteDialog, 'Cancel'), 'Delete project Cancel', { text: 'Cancel' });
        await waitFor(() => !document.querySelector('.aui-project-confirm-modal'), 'closed delete project confirm dialog');

        return {
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio,
          },
          base,
          detailTopMenu,
          detailEditDialog,
          detailInstructionsDialog,
          detailArchiveConfirmDialog,
          detailDeleteConfirmDialog,
          detailActionClicks: {
            topMenuOpenClick,
            editDetailsClick,
            editInstructionsClick,
            archiveMenuOpenClick,
            archiveClick,
            deleteMenuOpenClick,
            deleteClick,
          },
        };
      })()
    `);
  } finally {
    await setViewport(cdp, sessionId, visualViewport);
  }
}

async function ensureProjectsSidebarOpen(cdp, sessionId) {
  await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const animationFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(40);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const visibleButton = (selector) =>
        Array.from(document.querySelectorAll(selector)).find((button) => {
          const rect = button.getBoundingClientRect();
          const style = getComputedStyle(button);
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < window.innerWidth;
        });
      if (!document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]')) {
        window.localStorage.setItem('maya:claude-sidebar-preference', 'open');
        (
          visibleButton('.aui-side-actions button[aria-label="Open sidebar"]') ??
          visibleButton('.aui-mobile-sidebar-opener[aria-label="Open sidebar"]') ??
          document.querySelector('button[aria-label="Open sidebar"]')
        )?.click();
      }
      await waitFor(() => document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'), 'expanded projects sidebar shortcuts');
      await animationFrame();
      await animationFrame();
    })()
  `);
}

async function ensureProjectsSidebarClosed(cdp, sessionId) {
  await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const animationFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(40);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const visibleButton = (selector) =>
        Array.from(document.querySelectorAll(selector)).find((button) => {
          const rect = button.getBoundingClientRect();
          const style = getComputedStyle(button);
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < window.innerWidth;
        });
      window.localStorage.setItem('maya:claude-sidebar-preference', 'closed');
      (
        visibleButton('.aui-side-actions button[aria-label="Close sidebar"]') ??
        visibleButton('.aui-sidebar-scrim[aria-label="Close sidebar"]') ??
        document.querySelector('.aui-side-actions button[aria-label="Close sidebar"]') ??
        document.querySelector('.aui-sidebar-scrim')
      )?.click();
      await waitFor(
        () =>
          !document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open') &&
          !document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'),
        'collapsed projects sidebar',
      );
      await animationFrame();
      await animationFrame();
    })()
  `);
}

async function captureProjectViewportLayout(cdp, sessionId, mode) {
  return evaluate(cdp, sessionId, `
    (() => {
      const mode = ${JSON.stringify(mode)};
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
          borderRadius: style.borderRadius,
          display: style.display,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          gridTemplateColumns: style.gridTemplateColumns,
          overflowX: style.overflowX,
          overflowY: style.overflowY,
          padding: style.padding,
          gap: style.gap,
        };
      };
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        ariaExpanded: element?.getAttribute('aria-expanded') ?? null,
        dataActive: element?.getAttribute('data-active') ?? null,
        dataProjectId: element?.getAttribute('data-project-id') ?? null,
        href: element?.getAttribute('href') ?? null,
        role: element?.getAttribute('role') ?? element?.role ?? null,
        tag: element?.tagName?.toLowerCase() ?? null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const sidebarProjectSection = document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]');
      const sidebarProjectLinks = Array.from(document.querySelectorAll('.aui-side-project-link'));
      const sidebarProjects = {
        section: snapshot(sidebarProjectSection),
        allProjects: snapshot(sidebarProjectLinks.find((link) => text(link) === 'All projects')),
        rows: sidebarProjectLinks.filter((link) => link.getAttribute('data-project-id')).slice(0, 5).map(snapshot),
      };
      const common = {
        mode,
        location: location.pathname + location.search + location.hash,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          documentClientWidth: document.documentElement.clientWidth,
          documentScrollWidth: document.documentElement.scrollWidth,
          documentScrollHeight: document.documentElement.scrollHeight,
        },
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        bodyStyle: styleOf(document.body),
        sidebarProjects,
      };

      if (mode === 'list') {
        const surface = document.querySelector('.aui-projects-surface');
        const row = document.querySelector('.aui-project-row');
        return {
          ...common,
          surface: snapshot(surface),
          header: snapshot(document.querySelector('.aui-projects-surface > .aui-list-page-header')),
          heading: snapshot(document.querySelector('.aui-projects-surface h1')),
          toolbar: snapshot(document.querySelector('.aui-projects-toolbar')),
          actions: snapshot(document.querySelector('.aui-projects-actions')),
          sortButton: snapshot(document.querySelector('button[aria-label="Sort projects"]')),
          newButton: snapshot(Array.from(document.querySelectorAll('button')).find((button) => text(button) === 'New project')),
          search: snapshot(document.querySelector('.aui-project-search')),
          searchInput: snapshot(document.querySelector('input[aria-label="Search projects"]')),
          list: snapshot(document.querySelector('.aui-project-list')),
          firstRow: snapshot(row),
          firstTitle: snapshot(row?.querySelector('.aui-project-title-row strong')),
          rowCount: document.querySelectorAll('.aui-project-row').length,
          visibleTextIncludes: {
            projects: document.body.textContent.includes('Projects'),
            evidenceReview: document.body.textContent.includes('Evidence review'),
            searchProjects: document.body.textContent.includes('Search projects'),
          },
        };
      }

      const shell = document.querySelector('.aui-project-detail-shell');
      const main = document.querySelector('.aui-project-detail-main');
      const sidePanel = document.querySelector('.aui-project-side-panel');
      return {
        ...common,
        surface: snapshot(document.querySelector('.aui-project-detail-surface')),
        shell: snapshot(shell),
        main: snapshot(main),
        header: snapshot(document.querySelector('.aui-project-detail-header')),
        title: snapshot(document.querySelector('.aui-project-detail-header h1')),
        actionNav: snapshot(document.querySelector('.aui-project-detail-header nav')),
        composer: snapshot(document.querySelector('.aui-project-composer-card')),
        composerTextarea: snapshot(document.querySelector('.aui-project-composer-editor textarea')),
        composerFooter: snapshot(document.querySelector('.aui-project-composer-footer')),
        addButton: snapshot(document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)})),
        modelButton: snapshot(document.querySelector('.aui-project-model-pill')),
        settingsButton: snapshot(document.querySelector('.aui-project-voice-anchor > button')),
        chatPanel: snapshot(document.querySelector('.aui-project-chat-panel')),
        sidePanel: snapshot(sidePanel),
        instructionsSection: snapshot(document.querySelector('.aui-project-side-section[aria-label="Instructions"]')),
        filesSection: snapshot(document.querySelector('.aui-project-side-section[aria-label="Files"]')),
        accessSection: snapshot(document.querySelector('.aui-project-side-section[aria-label="Access"]')),
        accessManageButton: snapshot(document.querySelector('.aui-project-side-section[aria-label="Access"] button[aria-label="Manage access"]')),
        visibleTextIncludes: {
          evidenceReview: document.body.textContent.includes('Evidence review'),
          prompt: document.body.textContent.includes('How can I help you today?'),
          projectContext: document.body.textContent.includes('Project context'),
          access: document.body.textContent.includes('Access'),
        },
      };
    })()
  `);
}

async function captureMobileSidebarDrawer(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(40);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow,
          color: style.color,
          display: style.display,
          opacity: style.opacity,
          pointerEvents: style.pointerEvents,
          position: style.position,
          transform: style.transform,
          transitionDuration: style.transitionDuration,
          width: style.width,
          zIndex: style.zIndex,
        };
      };
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaHidden: element?.getAttribute('aria-hidden') ?? null,
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        dataMobileDrawerCovered: element?.getAttribute('data-mobile-drawer-covered') ?? null,
        dataMobileHidden: element?.getAttribute('data-mobile-hidden') ?? null,
        inert: Boolean(element?.inert),
        role: element?.getAttribute('role') ?? element?.role ?? null,
        tag: element?.tagName?.toLowerCase() ?? null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const activeElementSnapshot = () => {
        const active = document.activeElement;
        const closestInteractive = active?.closest?.('button,a,input,textarea,select,[role="menuitem"],[role="button"]');
        return {
          tag: active?.tagName?.toLowerCase() ?? null,
          text: text(active),
          ariaLabel: active?.getAttribute?.('aria-label') ?? closestInteractive?.getAttribute?.('aria-label') ?? null,
          role: active?.getAttribute?.('role') ?? null,
          className: typeof active?.className === 'string' ? active.className : null,
          withinSidebar: Boolean(active?.closest?.('.aui-side-nav')),
          withinMain: Boolean(active?.closest?.('.aui-workspace-main')),
          withinOpener: Boolean(active?.closest?.('.aui-mobile-sidebar-opener')),
        };
      };
      const current = () => {
        const workspace = document.querySelector('.aui-workspace');
        const main = document.querySelector('.aui-workspace-main');
        const nav = document.querySelector('.aui-side-nav');
        const opener = document.querySelector('.aui-mobile-sidebar-opener');
        const scrim = document.querySelector('.aui-sidebar-scrim');
        const sidebarProjectSection = document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]');
        const sidebarProjectLinks = Array.from(document.querySelectorAll('.aui-side-project-link'));
        return {
          workspaceOpen: Boolean(workspace?.classList.contains('is-sidebar-open')),
          activeElement: activeElementSnapshot(),
          main: snapshot(main),
          opener: snapshot(opener),
          nav: snapshot(nav),
          scrim: snapshot(scrim),
          sidebarProjects: {
            section: snapshot(sidebarProjectSection),
            allProjects: snapshot(sidebarProjectLinks.find((link) => text(link) === 'All projects')),
            rows: sidebarProjectLinks.filter((link) => link.getAttribute('data-project-id')).slice(0, 5).map(snapshot),
          },
        };
      };
      const clickAtCenter = (element, label) => {
        const rect = element.getBoundingClientRect();
        const x = Math.round((rect.left + rect.width / 2) * 100) / 100;
        const y = Math.round((rect.top + rect.height / 2) * 100) / 100;
        const target = document.elementFromPoint(x, y);
        if (!target || (target !== element && !element.contains(target))) {
          throw new Error(label + ' hit test missed');
        }
        const ariaOwner = target.closest?.('[aria-label]');
        const targetAriaLabel = element.contains(ariaOwner) ? ariaOwner.getAttribute('aria-label') : null;
        for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              clientX: x,
              clientY: y,
              view: window,
            }),
          );
        }
        return {
          method: 'hit-point-mouse-events',
          label,
          x,
          y,
          targetTag: target.tagName?.toLowerCase() ?? null,
          targetAriaLabel: targetAriaLabel ?? element.getAttribute?.('aria-label') ?? null,
          targetText: text(target),
        };
      };

      const before = current();
      const opener = await waitFor(() => document.querySelector('.aui-mobile-sidebar-opener'), 'mobile sidebar opener');
      const openerClick = clickAtCenter(opener, 'Open sidebar');
      await waitFor(
        () =>
          document.querySelector('.aui-workspace.is-sidebar-open') &&
          document.querySelector('.aui-side-nav')?.getAttribute('aria-hidden') !== 'true' &&
          !document.querySelector('.aui-side-nav')?.inert &&
          document.querySelector('.aui-sidebar-scrim'),
        'mobile sidebar drawer open',
      );
      await waitFor(
        () => document.activeElement?.closest?.('.aui-side-nav') && !document.activeElement?.closest?.('.aui-workspace-main'),
        'mobile sidebar focus enters drawer',
      );
      await sleep(220);
      const open = current();
      const scrim = await waitFor(() => document.querySelector('.aui-sidebar-scrim'), 'mobile sidebar scrim');
      const scrimClick = clickAtCenter(scrim, 'Close sidebar');
      await waitFor(
        () =>
          !document.querySelector('.aui-workspace.is-sidebar-open') &&
          document.querySelector('.aui-side-nav')?.getAttribute('aria-hidden') === 'true' &&
          document.querySelector('.aui-side-nav')?.inert &&
          !document.querySelector('.aui-sidebar-scrim'),
        'mobile sidebar drawer closed',
      );
      await waitFor(
        () => document.activeElement?.closest?.('.aui-mobile-sidebar-opener') || document.activeElement?.getAttribute?.('aria-label') === 'Open sidebar',
        'mobile sidebar focus restored',
      );
      await sleep(220);
      const afterClose = current();

      return {
        before,
        openerClick,
        open,
        scrimClick,
        afterClose,
      };
    })()
  `);
}

async function captureProjectListVisualMetrics(cdp, sessionId) {
  return await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          color: style.color,
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderStyle: style.borderStyle,
          borderWidth: style.borderWidth,
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow,
          opacity: style.opacity,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
          textAlign: style.textAlign,
          padding: style.padding,
          margin: style.margin,
          display: style.display,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaHidden: element?.getAttribute?.('aria-hidden') ?? null,
        ariaChecked: element?.getAttribute?.('aria-checked') ?? null,
        ariaSelected: element?.getAttribute?.('aria-selected') ?? null,
        dataActive: element?.getAttribute?.('data-active') ?? null,
        dataLabel: element?.getAttribute?.('data-label') ?? null,
        dataProjectId: element?.getAttribute?.('data-project-id') ?? null,
        href: element?.getAttribute?.('href') ?? null,
        placeholder: element?.getAttribute?.('placeholder') ?? null,
        value: 'value' in (element ?? {}) ? element.value : null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const codepointsOf = (value) =>
        [...String(value ?? '')].map((char) => 'U+' + (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0'));
      const cssContentText = (element, pseudo = '::before') => {
        if (!element) return '';
        const rawContent = getComputedStyle(element, pseudo)?.content ?? '';
        if (!rawContent || rawContent === 'none' || rawContent === 'normal') return '';
        if (!/^["']/.test(rawContent)) return rawContent;
        try {
          return JSON.parse(rawContent);
        } catch {
          return rawContent.slice(1, -1);
        }
      };
      const iconSnapshot = (element) => {
        const icon = element?.querySelector?.('.aui-sidebar-route-icon') ?? null;
        const glyph = icon?.querySelector?.('.aui-anthropic-icon') ?? null;
        const intendedCodepoints = icon?.getAttribute?.('data-icon-codepoints') ?? '';
        const renderedText = text(glyph) || cssContentText(glyph);
        return {
          present: Boolean(icon),
          source: icon?.getAttribute?.('data-icon-source') ?? null,
          intendedGlyph: icon?.getAttribute?.('data-icon-glyph') ?? null,
          intendedCodepoints: intendedCodepoints ? intendedCodepoints.split(/\\s+/).filter(Boolean) : [],
          renderedText,
          renderedCodepoints: codepointsOf(renderedText),
          rect: rectOf(icon),
          style: styleOf(icon),
          glyphRect: rectOf(glyph),
          glyphStyle: styleOf(glyph),
        };
      };
      const sidebarRouteLinkSnapshot = (link) => ({
        ...snapshot(link),
        dataRoute: link.getAttribute('data-route'),
        dataTooltip: link.getAttribute('data-tooltip'),
        icon: iconSnapshot(link),
      });
      const sidebarTopSnapshot = () => {
        const controls = Array.from(document.querySelectorAll('.aui-side-actions .aui-side-icon'));
        const links = Array.from(document.querySelectorAll('.aui-side-list .aui-side-link'));
        const productLinks = Array.from(document.querySelectorAll('.aui-side-section .aui-side-link'));
        const groupButton = document.querySelector('.aui-side-recent-header button[aria-label="Group by"]');
        return {
          workspaceOpen: document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open') ?? false,
          nav: snapshot(document.querySelector('.aui-side-nav')),
          main: snapshot(document.querySelector('.aui-workspace-main')),
          brand: snapshot(document.querySelector('.aui-side-brand')),
          controls: controls.map((control) => ({ ...snapshot(control), icon: iconSnapshot(control) })),
          links: links.map(sidebarRouteLinkSnapshot),
          productLinks: productLinks.map(sidebarRouteLinkSnapshot),
          productToggle: snapshot(document.querySelector('.aui-side-section-toggle')),
          mobileOpener: snapshot(document.querySelector('.aui-mobile-sidebar-opener')),
          profileButton: snapshot(document.querySelector('.aui-profile-button')),
          groupButton: { ...snapshot(groupButton), icon: iconSnapshot(groupButton) },
        };
      };
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="menuitem"],a,input,textarea,select') ?? rawHit;
        return {
          rawTag: rawHit?.tagName?.toLowerCase() ?? null,
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: text(hit),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          dataAccountMenuItem: hit?.getAttribute?.('data-account-menu-item') ?? null,
          className: typeof hit?.className === 'string' ? hit.className : null,
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTest(element);
        if (!hit) throw new Error('projects visual hit-test failed for ' + label + ': null');
        const requestedElement = {
          tag: element.tagName?.toLowerCase?.() ?? null,
          text: text(element),
          role: element.getAttribute?.('role') ?? null,
          ariaLabel: element.getAttribute?.('aria-label') ?? null,
          dataAccountMenuItem: element.getAttribute?.('data-account-menu-item') ?? null,
        };
        if (options.text && hit.text !== options.text) {
          throw new Error('projects visual text hit-test failed for ' + label + ': ' + JSON.stringify({ hit, requestedElement }));
        }
        if (options.ariaLabel && hit.ariaLabel !== options.ariaLabel) {
          throw new Error('projects visual aria hit-test failed for ' + label + ': ' + JSON.stringify({ hit, requestedElement }));
        }
        if (options.dataAccountMenuItem && hit.dataAccountMenuItem !== options.dataAccountMenuItem) {
          throw new Error('projects visual account-menu hit-test failed for ' + label + ': ' + JSON.stringify({ hit, requestedElement }));
        }

        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="menuitem"],a,input,textarea,select') ?? rawTarget;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          requestedElement,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
        descriptor.set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const parseJsonBody = (body) => {
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      };
      const summarizeJsonBodyShape = (body) => {
        if (Array.isArray(body)) {
          return {
            type: 'array',
            length: body.length,
            itemKeys: body[0] && typeof body[0] === 'object' ? Object.keys(body[0]).sort() : [],
          };
        }
        if (body && typeof body === 'object') {
          return {
            type: 'object',
            keys: Object.keys(body).sort(),
          };
        }
        return {
          type: body === null ? 'null' : typeof body,
        };
      };
      const summarizeBodyShape = (body) => {
        if (!body || typeof body !== 'object') return typeof body;
        return {
          keys: Object.keys(body).sort(),
          receiptKeys: body.receipt && typeof body.receipt === 'object' ? Object.keys(body.receipt).sort() : null,
        };
      };
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item) === label);
      const projectListNewButton = () => document.querySelector('.aui-projects-actions .aui-project-new') ?? buttonByText(document, 'New project');
      const projectListSearchInput = () => document.querySelector('.aui-projects-toolbar input[aria-label="Search projects"]');

      const surface = await waitFor(() => document.querySelector('.aui-projects-surface'), 'projects surface');
      const sortButton = document.querySelector('button[aria-label="Sort projects"]');
      const newButton = projectListNewButton();
      const searchShell = document.querySelector('.aui-project-search');
      const searchInput = projectListSearchInput();
      const firstRow = document.querySelector('.aui-project-row');

      const base = {
        surface: snapshot(surface),
        header: snapshot(document.querySelector('.aui-projects-surface > .aui-list-page-header')),
        heading: snapshot(document.querySelector('.aui-projects-surface h1')),
        actions: snapshot(document.querySelector('.aui-projects-actions')),
        sortButton: snapshot(sortButton),
        newButton: snapshot(newButton),
        searchShell: snapshot(searchShell),
        searchIcon: snapshot(searchShell?.querySelector('svg')),
        searchInput: snapshot(projectListSearchInput()),
        list: snapshot(document.querySelector('.aui-project-list')),
        firstRow: snapshot(firstRow),
        firstTitle: snapshot(firstRow?.querySelector('.aui-project-title-row strong')),
        firstDescription: snapshot(firstRow?.querySelector('.aui-project-description')),
        firstMeta: snapshot(firstRow?.querySelector('.aui-project-meta')),
        firstMoreButton: snapshot(firstRow?.querySelector('button[aria-label^="More options for"]')),
      };

      if (!document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]')) {
        const openSidebarButton = document.querySelector('button[aria-label="Open sidebar"]');
        if (openSidebarButton) openSidebarButton.click();
        await waitFor(() => document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'), 'projects sidebar shortcuts');
      }
      await waitFor(() => {
        const actionIcons = Array.from(document.querySelectorAll('.aui-side-actions .aui-sidebar-route-icon'));
        const primaryIcons = Array.from(document.querySelectorAll('.aui-side-list .aui-sidebar-route-icon'));
        const groupIcon = document.querySelector('.aui-side-recent-header button[aria-label="Group by"] .aui-sidebar-route-icon');
        const requiredIcons = [...actionIcons, ...primaryIcons];
        return (
          actionIcons.length === 2 &&
          primaryIcons.length === 5 &&
          requiredIcons.every((icon) => icon.getAttribute('data-icon-source') === 'anthropicons') &&
          (!groupIcon || groupIcon.getAttribute('data-icon-source') === 'anthropicons')
        );
      }, 'sidebar top anthropicons');
      base.sidebarTop = sidebarTopSnapshot();
      const sidebarSearchButton = document.querySelector('.aui-side-actions button[aria-label="Search"]');
      const sidebarSearchOpenClick = clickHitPoint(sidebarSearchButton, 'desktop sidebar Search', { ariaLabel: 'Search' });
      const sidebarSearchDialog = await waitFor(
        () => document.querySelector('.aui-sidebar-search-dialog[role="dialog"]'),
        'sidebar search dialog',
      );
      const sidebarSearchInput = await waitFor(
        () => document.querySelector('.aui-sidebar-search-dialog textarea[aria-label="Search chats and projects"][role="combobox"]'),
        'sidebar search combobox',
      );
      await waitFor(() => document.activeElement === sidebarSearchInput, 'sidebar search focus');
      const sidebarSearchListbox = document.querySelector('.aui-sidebar-search-results[role="listbox"][aria-label="Search results"]');
      const sidebarSearchResults = Array.from(document.querySelectorAll('.aui-sidebar-search-result[role="option"]'));
      base.sidebarSearchDialog = {
        openClick: sidebarSearchOpenClick,
        dialog: snapshot(sidebarSearchDialog),
        input: snapshot(sidebarSearchInput),
        listbox: snapshot(sidebarSearchListbox),
        results: sidebarSearchResults.slice(0, 6).map(snapshot),
        resultKinds: sidebarSearchResults.slice(0, 6).map((result) => result.getAttribute('data-search-result-kind')),
        firstResultSelected: sidebarSearchResults[0]?.getAttribute('aria-selected') ?? null,
        activeElement: snapshot(document.activeElement),
        closeKey: { method: 'keyboard-event', key: 'Escape' },
      };
      if (
        base.sidebarSearchDialog.dialog.ariaLabel !== 'Search chats and projects' ||
        base.sidebarSearchDialog.input.placeholder !== 'Search chats and projects' ||
        base.sidebarSearchDialog.input.role !== 'combobox' ||
        base.sidebarSearchDialog.listbox.role !== 'listbox' ||
        base.sidebarSearchDialog.results.length < 1 ||
        base.sidebarSearchDialog.firstResultSelected !== 'true'
      ) {
        throw new Error('Sidebar search dialog did not match official shell: ' + JSON.stringify(base.sidebarSearchDialog));
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await waitFor(() => !document.querySelector('.aui-sidebar-search-dialog[role="dialog"]'), 'sidebar search dialog closed');
      const sidebarCloseButton = document.querySelector('.aui-side-actions button[aria-label="Close sidebar"]');
      const sidebarCloseClick = clickHitPoint(sidebarCloseButton, 'desktop Close sidebar', { ariaLabel: 'Close sidebar' });
      await waitFor(
        () =>
          !document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open') &&
          document.querySelector('.aui-side-actions button[aria-label="Open sidebar"]'),
        'desktop sidebar collapsed',
      );
      await waitFor(() => {
        const actionIcons = Array.from(document.querySelectorAll('.aui-side-actions .aui-sidebar-route-icon'));
        const primaryIcons = Array.from(document.querySelectorAll('.aui-side-list .aui-sidebar-route-icon'));
        const productIcons = Array.from(document.querySelectorAll('.aui-side-section .aui-sidebar-route-icon'));
        const requiredIcons = [...actionIcons, ...primaryIcons, ...productIcons];
        return (
          actionIcons.length === 1 &&
          primaryIcons.length === 5 &&
          productIcons.length === 2 &&
          requiredIcons.every((icon) => icon.getAttribute('data-icon-source') === 'anthropicons')
        );
      }, 'desktop collapsed sidebar anthropicons');
      const sidebarClosed = sidebarTopSnapshot();
      const sidebarOpenButton = document.querySelector('.aui-side-actions button[aria-label="Open sidebar"]');
      sidebarClosed.closeClick = sidebarCloseClick;
      sidebarClosed.openClick = clickHitPoint(sidebarOpenButton, 'desktop Open sidebar', { ariaLabel: 'Open sidebar' });
      await waitFor(
        () =>
          document.querySelector('.aui-workspace')?.classList.contains('is-sidebar-open') &&
          document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'),
        'desktop sidebar reopened after collapsed capture',
      );
      base.sidebarClosed = sidebarClosed;
      const sidebarProjectSection = document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]');
      const sidebarProjectLinks = Array.from(document.querySelectorAll('.aui-side-project-link'));
      const sidebarProjectRows = sidebarProjectLinks.filter((link) => link.getAttribute('data-project-id'));
      const sidebarProjectShortcuts = {
        section: snapshot(sidebarProjectSection),
        allProjects: snapshot(sidebarProjectLinks.find((link) => text(link) === 'All projects')),
        rows: sidebarProjectRows.slice(0, 5).map(snapshot),
        linkCount: sidebarProjectLinks.length,
        projectRowCount: sidebarProjectRows.length,
        visibleTextIncludes: {
          allProjects: document.body.textContent.includes('All projects'),
        },
      };

      if (!sidebarProjectSection || sidebarProjectShortcuts.allProjects.text !== 'All projects') {
        throw new Error('Projects sidebar shortcuts did not render All projects');
      }
      if (sidebarProjectRows.some((link) => !/^\\/project\\//.test(link.getAttribute('href') || ''))) {
        throw new Error('Projects sidebar shortcut hrefs must use /project/:id');
      }
      if (!sidebarProjectRows.length || sidebarProjectRows.some((link) => !link.getAttribute('data-project-id') || !text(link))) {
        throw new Error('Projects sidebar shortcuts must include at least one starred project row with a project id and title');
      }
      base.sidebarProjectShortcuts = sidebarProjectShortcuts;
      const profileButton = document.querySelector('.aui-profile-button');
      const accountMenuOpenClick = clickHitPoint(profileButton, 'profile account menu');
      const accountMenu = await waitFor(() => document.querySelector('.aui-account-menu[role="menu"]'), 'sidebar account menu');
      const accountMenuItems = Array.from(accountMenu.querySelectorAll('[data-account-menu-item]')).map((item) => ({
        ...snapshot(item),
        id: item.getAttribute('data-account-menu-item'),
        label: text(item.querySelector('span')),
        detail: text(item.querySelector('small')),
        tag: item.tagName.toLowerCase(),
        target: item.getAttribute('target'),
      }));
      const settingsItem = accountMenu.querySelector('[data-account-menu-item="settings"]');
      const settingsClick = clickHitPoint(settingsItem, 'account Settings', { dataAccountMenuItem: 'settings' });
      const settingsDialog = await waitFor(() => document.querySelector('.aui-settings-dialog[role="dialog"]'), 'settings dialog from sidebar account menu');
      const settingsFromAccountMenu = {
        dialog: snapshot(settingsDialog),
        activeSection: document.querySelector('.aui-settings-section')?.getAttribute('data-section') ?? null,
        searchInput: snapshot(settingsDialog.querySelector('input[aria-label="Search settings"]')),
        settingsClick,
      };
      const settingsCloseClick = clickHitPoint(settingsDialog.querySelector('button[aria-label="Close"]'), 'settings dialog close', { ariaLabel: 'Close' });
      settingsFromAccountMenu.closeClick = settingsCloseClick;
      await waitFor(() => !document.querySelector('.aui-settings-dialog[role="dialog"]'), 'settings dialog close after account menu');

      const accountMenuReopenClick = clickHitPoint(profileButton, 'profile account menu reopen');
      const accountMenuForAction = await waitFor(() => document.querySelector('.aui-account-menu[role="menu"]'), 'sidebar account menu for action');
      const accountMenuFetchEvents = [];
      const originalFetchForAccountMenu = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const rawUrl = String(input?.url || input);
        const parsed = new URL(rawUrl, location.href);
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetchForAccountMenu(input, init);
        if (parsed.pathname.includes('/settings/actions')) {
          let responseBody = null;
          try {
            responseBody = await response.clone().json();
          } catch {
            responseBody = null;
          }
          accountMenuFetchEvents.push({
            method,
            path: parsed.pathname + parsed.search,
            status: response.status,
            requestBody,
            responseBodyShape: summarizeBodyShape(responseBody),
            responseAction: responseBody?.receipt?.action ?? null,
            responseStatus: responseBody?.receipt?.status ?? null,
          });
        }
        return response;
      };
      let actionResult = null;
      let logoutClick = null;
      try {
        logoutClick = clickHitPoint(accountMenuForAction.querySelector('[data-account-menu-item="logout"]'), 'account Log out', { dataAccountMenuItem: 'logout' });
        actionResult = await waitFor(() => document.querySelector('.aui-account-menu-result[role="status"]'), 'sidebar account action result');
      } finally {
        window.fetch = originalFetchForAccountMenu;
      }
      base.sidebarAccountMenu = {
        profileButtonBeforeMenu: snapshot(profileButton),
        menu: snapshot(accountMenu),
        identity: snapshot(accountMenu.querySelector('.aui-account-menu-identity')),
        items: accountMenuItems,
        accountMenuOpenClick,
        accountMenuReopenClick,
        settingsFromAccountMenu,
        logoutClick,
        logoutActionResult: snapshot(actionResult),
        logoutActionFetchEvents: accountMenuFetchEvents,
      };
      const expectedAccountItemIds = ['settings', 'language', 'help', 'plans', 'apps', 'learn-more', 'logout'];
      const accountItemIds = accountMenuItems.map((item) => item.id);
      if (JSON.stringify(accountItemIds) !== JSON.stringify(expectedAccountItemIds)) {
        throw new Error('Sidebar account menu ids drifted: ' + JSON.stringify(accountItemIds));
      }
      if (settingsFromAccountMenu.activeSection !== 'general') {
        throw new Error('Sidebar account Settings item did not open General settings: ' + settingsFromAccountMenu.activeSection);
      }
      if (!accountMenuFetchEvents.some((event) => event.method === 'POST' && event.requestBody?.action === 'logout-all-devices' && event.responseAction === 'logout-all-devices')) {
        throw new Error('Sidebar account logout action did not POST official settings action: ' + JSON.stringify(accountMenuFetchEvents));
      }
      if (document.querySelector('.aui-account-menu[role="menu"]')) {
        profileButton.click();
        await waitFor(() => !document.querySelector('.aui-account-menu[role="menu"]'), 'sidebar account menu closed after shortcut capture');
      }
      await waitFor(() => document.querySelector('.aui-side-projects[aria-label="Projects shortcuts"]'), 'projects sidebar remains expanded after account menu capture');

      const createDialogOpenClick = clickHitPoint(projectListNewButton(), 'New project', { text: 'New project' });
      const dialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create project dialog');
      const labels = Array.from(dialog.querySelectorAll('.aui-project-create-field label'));
      const nameInput = dialog.querySelector('input[name="name"]');
      const descriptionTextarea = dialog.querySelector('textarea[name="description"]');
      const createButton = buttonByText(dialog, 'Create project');
      const createDialog = {
        dialog: snapshot(dialog),
        heading: snapshot(dialog.querySelector('h2')),
        closeButton: snapshot(dialog.querySelector('button[aria-label="Close"]')),
        nameLabel: snapshot(labels[0]),
        nameInput: snapshot(nameInput),
        descriptionLabel: snapshot(labels[1]),
        descriptionTextarea: snapshot(descriptionTextarea),
        cancelButton: snapshot(buttonByText(dialog, 'Cancel')),
        createButton: snapshot(createButton),
        initialFocusPlaceholder: document.activeElement?.getAttribute('placeholder') ?? null,
        submitInitiallyDisabled: Boolean(createButton?.disabled),
        openClick: createDialogOpenClick,
      };
      const emptySubmitClick = clickHitPoint(createButton, 'Create project empty submit', { text: 'Create project' });
      await waitFor(
        () => document.querySelector('[role="dialog"][aria-label="Create a project"]') && document.activeElement === nameInput,
        'empty create submit keeps dialog open and focuses name input',
      );
      const afterCreateDialogEmptySubmit = {
        dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
        nameInput: snapshot(nameInput),
        descriptionTextarea: snapshot(descriptionTextarea),
        createButton: snapshot(createButton),
        submitClick: emptySubmitClick,
        activeElementPlaceholder: document.activeElement?.getAttribute('placeholder') ?? null,
        list: snapshot(document.querySelector('.aui-project-list')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
      };
      const closeClick = clickHitPoint(dialog.querySelector('button[aria-label="Close"]'), 'Create project close', { ariaLabel: 'Close' });
      await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create dialog close');
      const afterCreateDialogClose = {
        dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
        closeClick,
        newButton: snapshot(projectListNewButton()),
        searchInput: snapshot(projectListSearchInput()),
        list: snapshot(document.querySelector('.aui-project-list')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
        activeElementText: text(document.activeElement),
        activeElementAriaLabel: document.activeElement?.getAttribute?.('aria-label') ?? null,
      };
      const cancelOpenClick = clickHitPoint(projectListNewButton(), 'New project before cancel', { text: 'New project' });
      const cancelDialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create project dialog before cancel');
      const cancelNameInput = cancelDialog.querySelector('input[name="name"]');
      const cancelDescriptionTextarea = cancelDialog.querySelector('textarea[name="description"]');
      const canceledDraftName = 'Do not create smoke project';
      const canceledDraftDescription = 'Cancelled draft should never create a project.';
      setNativeValue(cancelNameInput, canceledDraftName);
      setNativeValue(cancelDescriptionTextarea, canceledDraftDescription);
      await waitFor(
        () => cancelNameInput.value === canceledDraftName && cancelDescriptionTextarea.value === canceledDraftDescription,
        'create project cancel draft values',
      );
      const beforeCreateDialogCancel = {
        nameInput: snapshot(cancelNameInput),
        descriptionTextarea: snapshot(cancelDescriptionTextarea),
        cancelButton: snapshot(buttonByText(cancelDialog, 'Cancel')),
        createButton: snapshot(buttonByText(cancelDialog, 'Create project')),
        openClick: cancelOpenClick,
        visibleProjectRowsBeforeCancel: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
      };
      const cancelClick = clickHitPoint(buttonByText(cancelDialog, 'Cancel'), 'Create project Cancel', { text: 'Cancel' });
      await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create dialog cancel');
      const afterCreateDialogCancel = {
        dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
        cancelClick,
        newButton: snapshot(projectListNewButton()),
        searchInput: snapshot(projectListSearchInput()),
        list: snapshot(document.querySelector('.aui-project-list')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
        firstRow: snapshot(document.querySelector('.aui-project-row')),
        canceledDraftVisible: document.body.textContent.includes(canceledDraftName),
      };

      const escapeOpenClick = clickHitPoint(projectListNewButton(), 'New project before escape', { text: 'New project' });
      const escapeDialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create project dialog before escape');
      const escapeNameInput = escapeDialog.querySelector('input[name="name"]');
      const escapeDescriptionTextarea = escapeDialog.querySelector('textarea[name="description"]');
      const escapeDraftName = 'Do not create escape smoke project';
      const escapeDraftDescription = 'Escape draft should never create a project.';
      setNativeValue(escapeNameInput, escapeDraftName);
      setNativeValue(escapeDescriptionTextarea, escapeDraftDescription);
      await waitFor(
        () => escapeNameInput.value === escapeDraftName && escapeDescriptionTextarea.value === escapeDraftDescription,
        'create project escape draft values',
      );
      const beforeCreateDialogEscape = {
        nameInput: snapshot(escapeNameInput),
        descriptionTextarea: snapshot(escapeDescriptionTextarea),
        cancelButton: snapshot(buttonByText(escapeDialog, 'Cancel')),
        createButton: snapshot(buttonByText(escapeDialog, 'Create project')),
        openClick: escapeOpenClick,
        activeElementPlaceholder: document.activeElement?.getAttribute('placeholder') ?? null,
        visibleProjectRowsBeforeEscape: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
      };
      escapeNameInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      await waitFor(() => !document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create dialog escape');
      const afterCreateDialogEscape = {
        dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
        newButton: snapshot(projectListNewButton()),
        searchInput: snapshot(projectListSearchInput()),
        list: snapshot(document.querySelector('.aui-project-list')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
        firstRow: snapshot(document.querySelector('.aui-project-row')),
        escapeDraftVisible: document.body.textContent.includes(escapeDraftName),
      };

      const emptyQuery = 'zz-project-empty-local';
      setNativeValue(projectListSearchInput(), emptyQuery);
      await waitFor(() => projectListSearchInput()?.value === emptyQuery && document.querySelector('.aui-project-empty.is-search-empty'), 'search empty state');
      const searchEmpty = {
        query: emptyQuery,
        searchShell: snapshot(searchShell),
        searchInput: snapshot(projectListSearchInput()),
        clearButton: snapshot(document.querySelector('button[aria-label="Clear search"]')),
        srStatus: snapshot(document.querySelector('.aui-sr-only[role="status"]')),
        emptyText: snapshot(document.querySelector('.aui-project-empty.is-search-empty')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
      };
      document.querySelector('button[aria-label="Clear search"]')?.click();
      await waitFor(
        () =>
          projectListSearchInput()?.value === '' &&
          !document.querySelector('.aui-project-empty.is-search-empty') &&
          Array.from(document.querySelectorAll('.aui-project-row')).some((row) => row.getBoundingClientRect().height > 0),
        'search clear restores project list',
      );
      const afterSearchClear = {
        searchShell: snapshot(searchShell),
        searchInput: snapshot(projectListSearchInput()),
        clearButton: snapshot(document.querySelector('button[aria-label="Clear search"]')),
        srStatus: snapshot(document.querySelector('.aui-sr-only[role="status"]')),
        emptyTextPresent: Boolean(document.querySelector('.aui-project-empty.is-search-empty')),
        visibleProjectRows: Array.from(document.querySelectorAll('.aui-project-row')).filter((row) => row.getBoundingClientRect().height > 0).length,
        firstRow: snapshot(document.querySelector('.aui-project-row')),
      };
      const createFlowEvents = [];
      const originalFetchForCreate = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        const parsed = new URL(url, location.href);
        const requestBody = typeof init?.body === 'string' ? parseJsonBody(init.body) : null;
        const response = await originalFetchForCreate(input, init);
        let responseBody = null;
        let responseBodyShape = null;
        try {
          responseBody = await response.clone().json();
          responseBodyShape = summarizeJsonBodyShape(responseBody);
        } catch {
          try {
            const textBody = await response.clone().text();
            responseBody = textBody ? JSON.parse(textBody) : null;
            responseBodyShape = summarizeJsonBodyShape(responseBody);
          } catch {}
        }
        createFlowEvents.push({
          method,
          url: response.url,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
          requestBodyKeys: requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody) ? Object.keys(requestBody).sort() : [],
          responseBody,
          responseBodyShape,
        });
        return response;
      };
      let projectCreateAction = null;
      try {
        const createProjectName = 'Browser create protocol smoke ' + Date.now().toString(36);
        const createProjectDescription = 'Temporary project created by browser smoke to verify official create protocol.';
        const createOpenClick = clickHitPoint(projectListNewButton(), 'New project protocol submit open', { text: 'New project' });
        const createSubmitDialog = await waitFor(() => document.querySelector('[role="dialog"][aria-label="Create a project"]'), 'create project protocol dialog');
        const createSubmitNameInput = createSubmitDialog.querySelector('input[name="name"]');
        const createSubmitDescriptionTextarea = createSubmitDialog.querySelector('textarea[name="description"]');
        setNativeValue(createSubmitNameInput, createProjectName);
        setNativeValue(createSubmitDescriptionTextarea, createProjectDescription);
        await waitFor(
          () => createSubmitNameInput.value === createProjectName && createSubmitDescriptionTextarea.value === createProjectDescription,
          'create project protocol draft values',
        );
        const createSubmitClick = clickHitPoint(buttonByText(createSubmitDialog, 'Create project'), 'Create project protocol submit', { text: 'Create project' });
        const createPost = await waitFor(
          () => createFlowEvents.find((event) => event.method === 'POST' && event.status === 201 && /\\/projects$/.test(event.path) && event.requestBody?.name === createProjectName),
          'create project POST',
        );
        const createdProjectId = createPost.responseBody?.uuid;
        await waitFor(() => typeof createdProjectId === 'string' && location.pathname === '/project/' + createdProjectId, 'created project route');
        await waitFor(
          () => createFlowEvents.some((event) => event.method === 'GET' && event.status === 200 && /\\/projects\\/count$/.test(event.path)),
          'created project count refresh',
        );
        const projectListRefreshes = createFlowEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path);
        });
        const starredProjectsV2Refreshes = createFlowEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path) && event.path.includes('starred=true');
        });
        const countRefreshes = createFlowEvents.filter((event) => {
          return event.method === 'GET' && event.status === 200 && /\\/projects\\/count$/.test(event.path);
        });
        const deleteMenuOpenClick = clickHitPoint(
          await waitFor(
            () => document.querySelector('.aui-project-detail-surface button[aria-label^="More options for"]'),
            'created project detail More menu button',
          ),
          'created project detail More menu for delete',
        );
        const deleteMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'created project detail menu');
        const deleteMenuClick = clickHitPoint(buttonByText(deleteMenu, 'Delete'), 'created project detail Delete action', { text: 'Delete' });
        const deleteDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'created project delete confirm dialog');
        const deleteConfirmClick = clickHitPoint(buttonByText(deleteDialog, 'Delete'), 'created project Delete confirm', { text: 'Delete' });
        const cleanupDelete = await waitFor(
          () => createFlowEvents.find((event) => event.method === 'DELETE' && event.status === 204 && event.path.endsWith('/projects/' + createdProjectId)),
          'created project UI DELETE',
        );
        await waitFor(() => location.pathname === '/projects', 'created project delete routes back to projects');
        await waitFor(
          () => {
            const deleteIndex = createFlowEvents.indexOf(cleanupDelete);
            return createFlowEvents.some((event, index) => index > deleteIndex && event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path));
          },
          'created project delete project list refresh',
        );
        await waitFor(
          () => {
            const deleteIndex = createFlowEvents.indexOf(cleanupDelete);
            return createFlowEvents.some((event, index) => index > deleteIndex && event.method === 'GET' && event.status === 200 && /\\/projects\\/count$/.test(event.path));
          },
          'created project delete count refresh',
        );
        const postDeleteProjectListRefreshes = createFlowEvents.filter((event, index) => {
          const deleteIndex = createFlowEvents.indexOf(cleanupDelete);
          return index > deleteIndex && event.method === 'GET' && event.status === 200 && /\\/projects_v2\\?/.test(event.path);
        });
        const postDeleteCountRefreshes = createFlowEvents.filter((event, index) => {
          const deleteIndex = createFlowEvents.indexOf(cleanupDelete);
          return index > deleteIndex && event.method === 'GET' && event.status === 200 && /\\/projects\\/count$/.test(event.path);
        });
        projectCreateAction = {
          openClick: createOpenClick,
          submitClick: createSubmitClick,
          routeAfterCreate: '/project/' + createdProjectId,
          createdProjectId,
          createdProjectName: createProjectName,
          createPost: {
            path: createPost.path,
            status: createPost.status,
            requestBodyKeys: createPost.requestBodyKeys,
            requestName: createPost.requestBody?.name ?? null,
            requestDescription: createPost.requestBody?.description ?? null,
            requestIsPrivate: createPost.requestBody?.is_private ?? null,
            responseKeys: createPost.responseBodyShape?.keys ?? [],
            responseUuid: createPost.responseBody?.uuid ?? null,
            responseName: createPost.responseBody?.name ?? null,
            responseDescription: createPost.responseBody?.description ?? null,
            responseIsPrivate: createPost.responseBody?.is_private ?? null,
            responseIsStarred: createPost.responseBody?.is_starred ?? null,
            responseArchivedAt: createPost.responseBody?.archived_at ?? null,
          },
          projectListRefreshCount: projectListRefreshes.length,
          activeListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=false')).length,
          archivedListRefreshCount: projectListRefreshes.filter((event) => event.path.includes('is_archived=true')).length,
          starredProjectsV2RefreshCount: starredProjectsV2Refreshes.length,
          countRefreshCount: countRefreshes.length,
          cleanupDeleteStatus: cleanupDelete?.status ?? null,
          cleanupDeletePath: cleanupDelete?.path ?? null,
          cleanupDeleteViaUi: true,
          deleteMenuOpenClick,
          deleteMenuClick,
          deleteConfirmClick,
          routeAfterDelete: location.pathname,
          postDeleteProjectListRefreshCount: postDeleteProjectListRefreshes.length,
          postDeleteCountRefreshCount: postDeleteCountRefreshes.length,
          fetchEvents: createFlowEvents,
        };
      } finally {
        window.fetch = originalFetchForCreate;
      }

      return {
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
        },
        base,
        createDialog,
        afterCreateDialogEmptySubmit,
        afterCreateDialogClose,
        beforeCreateDialogCancel,
        afterCreateDialogCancel,
        beforeCreateDialogEscape,
        afterCreateDialogEscape,
        projectCreateAction,
        searchEmpty,
        afterSearchClear,
      };
    })()
  `);
}

async function captureProjectNewProjectButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (() => {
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const button = Array.from(document.querySelectorAll('button')).find((candidate) => text(candidate) === 'New project');
      button?.setAttribute('data-smoke-new-project-button-state', 'true');
      window.projectNewProjectButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-new-project-button-state="true"]'));
      const rect = button?.getBoundingClientRect();
      return {
        before: snapshot(button),
        center: rect
          ? {
              x: Math.round((rect.left + rect.width / 2) * 100) / 100,
              y: Math.round((rect.top + rect.height / 2) * 100) / 100,
            }
          : null,
      };
    })()
  `);

  if (!initial.center) throw new Error(`project list New project button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectNewProjectButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-new-project-button-state="true"]');
      button?.focus();
      return window.projectNewProjectButtonSnapshot();
    })()
  `);
  const afterFocus = await evaluate(cdp, sessionId, `
    (() => ({
      dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
      activeText: (document.activeElement?.textContent || '').replace(/\\s+/g, ' ').trim(),
    }))()
  `);

  return {
    before: initial.before,
    hover,
    focus,
    afterFocus,
    noDialogOpened: afterFocus.dialogPresent === false,
  };
}

async function captureProjectSortButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (() => {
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const button = document.querySelector('button[aria-label="Sort projects"]');
      button?.setAttribute('data-smoke-sort-button-state', 'true');
      window.projectSortButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-sort-button-state="true"]'));
      const rect = button?.getBoundingClientRect();
      return {
        before: snapshot(button),
        center: rect
          ? {
              x: Math.round((rect.left + rect.width / 2) * 100) / 100,
              y: Math.round((rect.top + rect.height / 2) * 100) / 100,
            }
          : null,
      };
    })()
  `);

  if (!initial.center) throw new Error(`project list Sort projects button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectSortButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-sort-button-state="true"]');
      button?.focus();
      return window.projectSortButtonSnapshot();
    })()
  `);
  const afterFocus = await evaluate(cdp, sessionId, `
    (() => ({
      menuPresent: Boolean(document.querySelector('[role="menu"]')),
      sortMenuPresent: Array.from(document.querySelectorAll('[role="menu"]')).some((menu) => {
        const menuText = (menu.textContent || '').replace(/\\s+/g, ' ').trim();
        return menuText.includes('Last updated') && menuText.includes('Date created');
      }),
      activeText: (document.activeElement?.textContent || '').replace(/\\s+/g, ' ').trim(),
      expanded: document.querySelector('[data-smoke-sort-button-state="true"]')?.getAttribute('aria-expanded') ?? null,
    }))()
  `);

  return {
    before: initial.before,
    hover,
    focus,
    afterFocus,
    noSortMenuOpened: afterFocus.sortMenuPresent === false && afterFocus.expanded === 'false',
  };
}

async function captureProjectCreateCloseButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const buttonByText = (root, label) =>
        Array.from(root.querySelectorAll('button')).find((button) => text(button) === label || text(button).includes(label));
      const newProjectButton = await waitFor(() => buttonByText(document, 'New project'), 'New project button for create close state');
      newProjectButton.click();
      const dialog = await waitFor(
        () => document.querySelector('[role="dialog"][aria-label="Create a project"]'),
        'create project dialog for close state',
      );
      const closeButton = await waitFor(() => dialog.querySelector('button[aria-label="Close"]'), 'create project close button');
      closeButton.setAttribute('data-smoke-create-close-state', 'true');
      window.projectCreateCloseButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-create-close-state="true"]'));
      const rect = closeButton.getBoundingClientRect();
      return {
        before: snapshot(closeButton),
        center: {
          x: Math.round((rect.left + rect.width / 2) * 100) / 100,
          y: Math.round((rect.top + rect.height / 2) * 100) / 100,
        },
      };
    })()
  `);

  if (!initial.center) throw new Error(`project create close button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectCreateCloseButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-create-close-state="true"]');
      button?.focus();
      return window.projectCreateCloseButtonSnapshot();
    })()
  `);
  const closeClick = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-create-close-state="true"]');
      button?.click();
      return {
        dialogPresentAfterClick: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
      };
    })()
  `);
  await waitFor(async () => {
    const dialogPresent = await evaluate(cdp, sessionId, `Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]'))`);
    return dialogPresent === false;
  }, 'project create close state dialog close');

  return {
    before: initial.before,
    hover,
    focus,
    closeClick,
    closed: true,
  };
}

async function captureProjectCreateCancelButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const buttonByText = (root, label) =>
        Array.from(root.querySelectorAll('button')).find((button) => text(button) === label || text(button).includes(label));
      const setNativeValue = (element, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');
        descriptor.set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const newProjectButton = await waitFor(() => buttonByText(document, 'New project'), 'New project button for create cancel state');
      newProjectButton.click();
      const dialog = await waitFor(
        () => document.querySelector('[role="dialog"][aria-label="Create a project"]'),
        'create project dialog for cancel state',
      );
      const nameInput = await waitFor(() => dialog.querySelector('input[name="name"]'), 'create project name input for cancel state');
      const descriptionTextarea = await waitFor(
        () => dialog.querySelector('textarea[name="description"]'),
        'create project description input for cancel state',
      );
      const draftName = 'Do not create cancel state smoke project';
      const draftDescription = 'Cancel button state capture should not create a project.';
      setNativeValue(nameInput, draftName);
      setNativeValue(descriptionTextarea, draftDescription);
      await waitFor(
        () => nameInput.value === draftName && descriptionTextarea.value === draftDescription,
        'create project cancel state draft values',
      );
      const cancelButton = await waitFor(() => buttonByText(dialog, 'Cancel'), 'create project cancel button');
      cancelButton.setAttribute('data-smoke-create-cancel-state', 'true');
      window.projectCreateCancelButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-create-cancel-state="true"]'));
      const rect = cancelButton.getBoundingClientRect();
      return {
        before: snapshot(cancelButton),
        draftName,
        draftDescription,
        center: {
          x: Math.round((rect.left + rect.width / 2) * 100) / 100,
          y: Math.round((rect.top + rect.height / 2) * 100) / 100,
        },
      };
    })()
  `);

  if (!initial.center) throw new Error(`project create cancel button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const createCancelButtonSnapshotExpression = `
    (() => {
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const button = document.querySelector('[data-smoke-create-cancel-state="true"]');
      return {
        text: text(button),
        tag: button?.tagName?.toLowerCase() ?? null,
        ariaLabel: button?.getAttribute?.('aria-label') ?? null,
        disabled: Boolean(button?.disabled),
        active: document.activeElement === button,
        matchesHover: Boolean(button?.matches?.(':hover')),
        matchesFocus: Boolean(button?.matches?.(':focus')),
        rect: rectOf(button),
        style: styleOf(button),
      };
    })()
  `;
  const hover = await evaluate(cdp, sessionId, createCancelButtonSnapshotExpression);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-create-cancel-state="true"]');
      button?.focus();
      return (${createCancelButtonSnapshotExpression});
    })()
  `);
  const cancelClick = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-create-cancel-state="true"]');
      button?.click();
      return {
        dialogPresentAfterClick: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
      };
    })()
  `);
  await waitFor(async () => {
    const dialogPresent = await evaluate(cdp, sessionId, `Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]'))`);
    return dialogPresent === false;
  }, 'project create cancel state dialog close');
  const afterCancel = await evaluate(cdp, sessionId, `
    (() => ({
      dialogPresent: Boolean(document.querySelector('[role="dialog"][aria-label="Create a project"]')),
      draftVisible: document.body.textContent.includes(${JSON.stringify(initial.draftName)}),
      newButtonVisible: Boolean(Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.replace(/\\s+/g, ' ').trim() === 'New project')),
    }))()
  `);

  return {
    before: initial.before,
    hover,
    focus,
    cancelClick,
    afterCancel,
    closed: afterCancel.dialogPresent === false,
    draftAbsent: afterCancel.draftVisible === false,
  };
}

async function captureProjectVisualMetrics(cdp, sessionId) {
  const baseMetrics = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
      const centerOf = (element) => {
        const rect = rectOf(element);
        return rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
      };
      const styleOf = (element) => {
        if (!element) return null;
        const style = window.getComputedStyle(element);
        return {
          color: style.color,
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderStyle: style.borderStyle,
          borderWidth: style.borderWidth,
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow,
          opacity: style.opacity,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
          textAlign: style.textAlign,
          padding: style.padding,
          margin: style.margin,
          display: style.display,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute('role') ?? null,
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        ariaExpanded: element?.getAttribute('aria-expanded') ?? null,
        ariaChecked: element?.getAttribute('aria-checked') ?? null,
        ariaSelected: element?.getAttribute('aria-selected') ?? null,
        placeholder: element?.getAttribute?.('placeholder') ?? null,
        value: 'value' in (element ?? {}) ? element.value : null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const buttonByText = (root, label) => Array.from(root.querySelectorAll('button')).find((item) => text(item).includes(label));
      const controlSnapshot = (element) => ({
        tag: element?.tagName?.toLowerCase() ?? null,
        ...snapshot(element),
        valuePresent: 'value' in (element ?? {}),
      });
      const modalSnapshot = (element) => ({
        dialog: snapshot(element),
        controls: Array.from(element?.querySelectorAll('h2, p, label > span, input, textarea, button') ?? []).map(controlSnapshot),
      });
      const normalizedHitText = (value) => String(value ?? '').replace(/✓/g, '').trim();
      const hitTest = (element) => {
        if (!element) return null;
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],a,input,textarea,select') ?? rawTarget;
        return {
          method: 'hit-point-test',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
          tag: target?.tagName?.toLowerCase() ?? null,
          text: text(target),
          normalizedText: normalizedHitText(text(target)),
          role: target?.getAttribute?.('role') ?? null,
          ariaLabel: target?.getAttribute?.('aria-label') ?? null,
          disabled: Boolean(target?.disabled),
        };
      };
      const focusSnapshot = (element) => {
        element?.focus?.();
        return {
          ...snapshot(element),
          matchesFocus: element === document.activeElement,
          activeElementText: text(document.activeElement),
          activeElementAriaLabel: document.activeElement?.getAttribute?.('aria-label') ?? null,
        };
      };
      const confirmDialogState = (dialog, confirmLabel) => {
        const cancelButton = buttonByText(dialog, 'Cancel');
        const confirmButton = buttonByText(dialog, confirmLabel);
        return {
          ...modalSnapshot(dialog),
          buttonStates: {
            cancel: {
              button: snapshot(cancelButton),
              hit: hitTest(cancelButton),
              focus: focusSnapshot(cancelButton),
            },
            confirm: {
              button: snapshot(confirmButton),
              hit: hitTest(confirmButton),
              focus: focusSnapshot(confirmButton),
            },
          },
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        if (!element) throw new Error('Missing element for ' + label);
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) throw new Error('Element has no hit area for ' + label);
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],a,input,textarea,select') ?? rawTarget;
        if (!target || (target !== element && !element.contains(target) && !target.contains(element))) {
          throw new Error('Hit target mismatch for ' + label);
        }
        const hit = {
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
          text: text(target),
          normalizedText: normalizedHitText(text(target)),
          role: target.getAttribute?.('role') ?? null,
          ariaLabel: target.getAttribute?.('aria-label') ?? null,
          ariaExpanded: target.getAttribute?.('aria-expanded') ?? null,
          disabled: Boolean(target.disabled),
        };
        if (options.text && !hit.normalizedText.includes(options.text)) {
          throw new Error('Unexpected hit text for ' + label + ': ' + hit.normalizedText);
        }
        if (options.ariaPrefix && !String(hit.ariaLabel ?? '').startsWith(options.ariaPrefix)) {
          throw new Error('Unexpected hit aria-label for ' + label + ': ' + hit.ariaLabel);
        }
        const eventInit = { bubbles: true, cancelable: true, clientX, clientY, view: window };
        target.dispatchEvent(new MouseEvent('mousemove', eventInit));
        target.dispatchEvent(new MouseEvent('mousedown', eventInit));
        target.dispatchEvent(new MouseEvent('mouseup', eventInit));
        target.dispatchEvent(new MouseEvent('click', eventInit));
        return hit;
      };

      document.querySelector('[role="dialog"] button[aria-label="Close"]')?.click();
      document.querySelector(${JSON.stringify(projectComposerExpandedAddButtonSelector)})?.click();
      await waitFor(() => !document.querySelector('[role="dialog"]'), 'no dialog');

      const surface = document.querySelector('.aui-project-detail-surface');
      const addButton = document.querySelector(${JSON.stringify(projectComposerAddButtonSelector)});
      const moreButton = document.querySelector('.aui-project-detail-header button[aria-label^="More options for"]');
      const starButton = document.querySelector('button[aria-label$="project"]');
      const composer = document.querySelector('.aui-project-composer-card');
      const textarea = document.querySelector('textarea[aria-label="Write your prompt to Claude"]');
      const sidePanel = document.querySelector('.aui-project-side-panel');
      const instructionsSection = document.querySelector('.aui-project-side-section[aria-label="Instructions"]');
      const filesSection = document.querySelector('.aui-project-side-section[aria-label="Files"]');
      const instructionsTitle = instructionsSection?.querySelector('h3');
      const editInstructionsButton = instructionsSection?.querySelector('button[aria-label="Edit instructions"]');
      const filesTitle = filesSection?.querySelector('h3');
      const addFilesButton = filesSection?.querySelector('button[aria-label="Add files"]');
      const filesEmptyState = filesSection?.querySelector('.aui-project-side-empty');
      const knowledgeCard = document.querySelector('.aui-project-knowledge-list article');
      const chatRow = document.querySelector('.aui-project-chat-list button');

      const base = {
          surface: snapshot(surface),
          title: snapshot(document.querySelector('.aui-project-detail-header h1')),
          headerMoreButton: snapshot(moreButton),
          headerStarButton: snapshot(starButton),
          composerCard: snapshot(composer),
          composerTextarea: snapshot(textarea),
          addButton: snapshot(addButton),
          modelButton: snapshot(document.querySelector('.aui-project-model-pill')),
          sendButton: snapshot(document.querySelector('button[aria-label="Send"]')),
          settingsButton: snapshot(document.querySelector('button[aria-label="Settings"]')),
          sidePanel: snapshot(sidePanel),
          instructionsSection: snapshot(instructionsSection),
          instructionsTitle: snapshot(instructionsTitle),
          editInstructionsButton: snapshot(editInstructionsButton),
          filesSection: snapshot(filesSection),
          filesTitle: snapshot(filesTitle),
          addFilesButton: snapshot(addFilesButton),
          filesEmptyState: snapshot(filesEmptyState),
          knowledgeCard: snapshot(knowledgeCard),
          chatRow: snapshot(chatRow),
        };

      const topMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open', { ariaPrefix: 'More options for' });
      const topMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu');
      const topMenuButtons = Array.from(topMenu.querySelectorAll('button'));
      const detailTopMenu = {
        menu: snapshot(topMenu),
        items: topMenuButtons.map(snapshot),
        openClick: topMenuOpenClick,
      };

      const editDetailsClick = clickHitPoint(buttonByText(topMenu, 'Edit details'), 'Edit details', { text: 'Edit details' });
      const editDialog = await waitFor(() => document.querySelector('.aui-project-edit-modal'), 'edit project details dialog');
      const detailEditDialog = modalSnapshot(editDialog);
      const editCancelClick = clickHitPoint(buttonByText(editDialog, 'Cancel'), 'Edit details Cancel', { text: 'Cancel' });
      await waitFor(() => !document.querySelector('.aui-project-edit-modal'), 'closed edit project details dialog');

      const editInstructionsClick = clickHitPoint(document.querySelector('button[aria-label="Edit instructions"]'), 'Edit instructions', { ariaPrefix: 'Edit instructions' });
      const instructionsDialog = await waitFor(() => document.querySelector('.aui-project-instructions-modal'), 'project instructions dialog');
      const detailInstructionsDialog = modalSnapshot(instructionsDialog);
      const instructionsCancelClick = clickHitPoint(buttonByText(instructionsDialog, 'Cancel'), 'Project instructions Cancel', { text: 'Cancel' });
      await waitFor(() => !document.querySelector('.aui-project-instructions-modal'), 'closed project instructions dialog');

      const destructiveFetchEvents = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init = {}) => {
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const url = String(input?.url || input);
        let requestBody;
        if (typeof init?.body === 'string') {
          try {
            requestBody = JSON.parse(init.body);
          } catch {
            requestBody = init.body;
          }
        }
        const response = await originalFetch(input, init);
        const parsed = new URL(url, location.href);
        destructiveFetchEvents.push({
          method,
          path: parsed.pathname + parsed.search,
          status: response.status,
          requestBody,
        });
        return response;
      };

      const archiveMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open for archive', { ariaPrefix: 'More options for' });
      const archiveMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu for archive');
      const archiveClick = clickHitPoint(buttonByText(archiveMenu, 'Archive'), 'Archive', { text: 'Archive' });
      const archiveDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'archive project confirm dialog');
      const detailArchiveConfirmDialog = confirmDialogState(archiveDialog, 'Archive');
      const archivePreCancelDestructiveCount = destructiveFetchEvents.filter((event) => event.method === 'PUT' || event.method === 'DELETE').length;
      await sleep(50);
      (document.activeElement instanceof HTMLElement ? document.activeElement : archiveDialog).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await waitFor(() => !document.querySelector('.aui-project-confirm-modal'), 'closed archive project confirm dialog with Escape');
      const archiveEscapeClosed = !document.querySelector('.aui-project-confirm-modal');
      const archiveAfterCancelDestructiveCount = destructiveFetchEvents.filter((event) => event.method === 'PUT' || event.method === 'DELETE').length;

      const deleteMenuOpenClick = clickHitPoint(moreButton, 'project detail menu open for delete', { ariaPrefix: 'More options for' });
      const deleteMenu = await waitFor(() => document.querySelector('.aui-project-detail-menu'), 'project detail menu for delete');
      const deleteClick = clickHitPoint(buttonByText(deleteMenu, 'Delete'), 'Delete', { text: 'Delete' });
      const deleteDialog = await waitFor(() => document.querySelector('.aui-project-confirm-modal[role="alertdialog"]'), 'delete project confirm dialog');
      const detailDeleteConfirmDialog = confirmDialogState(deleteDialog, 'Delete');
      const deletePreCancelDestructiveCount = destructiveFetchEvents.filter((event) => event.method === 'PUT' || event.method === 'DELETE').length;
      const deleteCancelClick = clickHitPoint(buttonByText(deleteDialog, 'Cancel'), 'Delete project Cancel', { text: 'Cancel' });
      await waitFor(() => !document.querySelector('.aui-project-confirm-modal'), 'closed delete project confirm dialog');
      const deleteCancelClosed = !document.querySelector('.aui-project-confirm-modal');
      const deleteAfterCancelDestructiveCount = destructiveFetchEvents.filter((event) => event.method === 'PUT' || event.method === 'DELETE').length;
      window.fetch = originalFetch;

      addButton.click();
      const menu = await waitFor(() => document.querySelector('.aui-project-add-context-menu'), 'add context menu');
      const menuButtons = Array.from(menu.querySelectorAll('button'));
      menuButtons.forEach((button, index) => {
        button.setAttribute('data-smoke-menu-index', String(index));
      });
      const addFromGitHub = buttonByText(menu, 'Add from GitHub');
      const addConnector = buttonByText(menu, 'Add connector');
      const webSearch = buttonByText(menu, 'Web search');
      addFromGitHub?.setAttribute('data-smoke-hover-target', 'add-github');
      addConnector?.setAttribute('data-smoke-hover-target', 'add-connector');
      webSearch?.setAttribute('data-smoke-focus-target', 'web-search');
      window.projectSmokeSnapshot = (selector) => {
        const element = document.querySelector(selector);
        return {
          ...snapshot(element),
          matchesHover: Boolean(element?.matches(':hover')),
          matchesFocus: Boolean(element?.matches(':focus')),
        };
      };

      return {
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
        },
        base,
        detailTopMenu,
        detailEditDialog,
        detailInstructionsDialog,
        detailArchiveConfirmDialog,
        detailDeleteConfirmDialog,
        detailActionClicks: {
          topMenuOpenClick,
          editDetailsClick,
          editCancelClick,
          editInstructionsClick,
          instructionsCancelClick,
          archiveMenuOpenClick,
          archiveClick,
          deleteMenuOpenClick,
          deleteClick,
          deleteCancelClick,
        },
        detailConfirmCancelNetwork: {
          archivePreCancelDestructiveCount,
          archiveAfterCancelDestructiveCount,
          archiveEscapeClosed,
          deletePreCancelDestructiveCount,
          deleteAfterCancelDestructiveCount,
          deleteCancelClosed,
          destructiveFetchEvents,
        },
        addContextMenu: {
          menu: snapshot(menu),
          rootItems: menuButtons.map(snapshot),
        },
        hoverTargets: {
          addFromGitHub: centerOf(addFromGitHub),
          addConnector: centerOf(addConnector),
        },
      };
    })()
  `);

  const hoverMetrics = {};
  if (baseMetrics.hoverTargets?.addFromGitHub) {
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: baseMetrics.hoverTargets.addFromGitHub.x,
      y: baseMetrics.hoverTargets.addFromGitHub.y,
    }, sessionId);
    await sleep(150);
    hoverMetrics.addFromGitHub = await evaluate(cdp, sessionId, `projectSmokeSnapshot('[data-smoke-hover-target="add-github"]')`);
  }
  if (baseMetrics.hoverTargets?.addConnector) {
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: baseMetrics.hoverTargets.addConnector.x,
      y: baseMetrics.hoverTargets.addConnector.y,
    }, sessionId);
    await sleep(150);
    hoverMetrics.addConnector = await evaluate(cdp, sessionId, `projectSmokeSnapshot('[data-smoke-hover-target="add-connector"]')`);
  }

  const focusMetrics = await evaluate(cdp, sessionId, `
    (() => {
      const target = document.querySelector('[data-smoke-focus-target="web-search"]');
      target?.focus();
      return projectSmokeSnapshot('[data-smoke-focus-target="web-search"]');
    })()
  `);

  const toggleMetrics = await evaluate(cdp, sessionId, `
    (async () => {
      const text = (element) => (element?.textContent ?? '').replace(/\\s+/g, ' ').trim();
      const buttonByText = (label) =>
        Array.from(document.querySelectorAll('.aui-project-add-context-menu > button')).find((item) => text(item).includes(label));
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="menuitemcheckbox"],[role="menuitem"],a,input,textarea,select') ?? rawHit;
        const rawText = text(hit);
        return {
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: rawText,
          normalizedText: rawText.replace(/✓/g, '').trim(),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          ariaChecked: hit?.getAttribute?.('aria-checked') ?? null,
          ariaExpanded: hit?.getAttribute?.('aria-expanded') ?? null,
          disabled: Boolean(hit?.disabled),
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTest(element);
        if (!hit) throw new Error('project add-context toggle hit-test failed for ' + label + ': null');
        if (options.text && hit.normalizedText !== options.text) {
          throw new Error('project add-context toggle text hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }

        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="menuitemcheckbox"],[role="menuitem"],a,input,textarea,select') ?? element;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };
      const snapshotToggle = (label) => {
        const button = buttonByText(label);
        return {
          ...projectSmokeSnapshot(button ? '[data-smoke-toggle-target="' + label.toLowerCase().replace(/\\s+/g, '-') + '"]' : '[data-smoke-missing]'),
          ariaChecked: button?.getAttribute('aria-checked') ?? null,
          text: text(button),
        };
      };

      buttonByText('Research')?.setAttribute('data-smoke-toggle-target', 'research');
      buttonByText('Web search')?.setAttribute('data-smoke-toggle-target', 'web-search');
      const before = {
        research: snapshotToggle('Research'),
        webSearch: snapshotToggle('Web search'),
      };

      const researchClick = clickHitPoint(buttonByText('Research'), 'Research', { text: 'Research' });
      await new Promise((resolve) => setTimeout(resolve, 50));
      buttonByText('Research')?.setAttribute('data-smoke-toggle-target', 'research');
      buttonByText('Web search')?.setAttribute('data-smoke-toggle-target', 'web-search');
      const afterResearchClick = {
        research: snapshotToggle('Research'),
        webSearch: snapshotToggle('Web search'),
      };

      const webSearchClick = clickHitPoint(buttonByText('Web search'), 'Web search', { text: 'Web search' });
      await new Promise((resolve) => setTimeout(resolve, 50));
      buttonByText('Research')?.setAttribute('data-smoke-toggle-target', 'research');
      buttonByText('Web search')?.setAttribute('data-smoke-toggle-target', 'web-search');
      const afterWebSearchClick = {
        research: snapshotToggle('Research'),
        webSearch: snapshotToggle('Web search'),
      };

      return { before, researchClick, afterResearchClick, webSearchClick, afterWebSearchClick };
    })()
  `);
  if (
    toggleMetrics.before?.research?.ariaChecked !== 'false' ||
    !['true', 'false'].includes(toggleMetrics.before?.webSearch?.ariaChecked) ||
    toggleMetrics.afterResearchClick?.research?.ariaChecked !== 'true' ||
    !['true', 'false'].includes(toggleMetrics.afterWebSearchClick?.webSearch?.ariaChecked)
  ) {
    throw new Error(`project add-context tool toggles did not update: ${JSON.stringify(toggleMetrics)}`);
  }

  const modelButtonState = await captureProjectModelButtonState(cdp, sessionId);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  const modelAndVoiceMetrics = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
      const text = (element) => (element?.textContent ?? '').replace(/\\s+/g, ' ').trim();
      const buttonsIn = (root) => Array.from(root?.querySelectorAll('button') ?? []);
      const buttonByText = (root, label) => buttonsIn(root).find((item) => text(item).includes(label));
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        role: element?.getAttribute?.('role') ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        ariaChecked: element?.getAttribute?.('aria-checked') ?? null,
        ariaDisabled: element?.getAttribute?.('aria-disabled') ?? null,
        disabled: Boolean(element?.disabled),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const normalizedHitText = (value) => String(value ?? '').replace(/✓/g, '').trim();
      const hitTest = (element) => {
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        const rawHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hit = rawHit?.closest?.('button,[role="menuitemradio"],[role="menuitemcheckbox"],[role="menuitem"],a,input,textarea,select') ?? rawHit;
        const rawText = text(hit);
        return {
          tag: hit?.tagName?.toLowerCase() ?? null,
          text: rawText,
          normalizedText: normalizedHitText(rawText),
          role: hit?.getAttribute?.('role') ?? null,
          ariaLabel: hit?.getAttribute?.('aria-label') ?? null,
          ariaChecked: hit?.getAttribute?.('aria-checked') ?? null,
          ariaExpanded: hit?.getAttribute?.('aria-expanded') ?? null,
          ariaDisabled: hit?.getAttribute?.('aria-disabled') ?? null,
          disabled: Boolean(hit?.disabled),
        };
      };
      const clickHitPoint = (element, label, options = {}) => {
        element.scrollIntoView({ block: 'center', inline: 'center' });
        const hit = hitTest(element);
        if (!hit) throw new Error('project model/voice hit-test failed for ' + label + ': null');
        if (options.text && !hit.normalizedText.includes(options.text)) {
          throw new Error('project model/voice text hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }
        if (options.ariaLabel && hit.ariaLabel !== options.ariaLabel) {
          throw new Error('project model/voice aria hit-test failed for ' + label + ': ' + JSON.stringify(hit));
        }

        const rect = element.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        const clientY = rect.top + rect.height / 2;
        const rawTarget = document.elementFromPoint(clientX, clientY);
        const target = rawTarget?.closest?.('button,[role="menuitemradio"],[role="menuitemcheckbox"],[role="menuitem"],a,input,textarea,select') ?? element;
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              composed: true,
              button: 0,
              buttons: type === 'mousedown' ? 1 : 0,
              clientX,
              clientY,
              view: window,
            }),
          );
        }
        return {
          ...hit,
          method: 'hit-point-mouse-events',
          x: Math.round(clientX * 100) / 100,
          y: Math.round(clientY * 100) / 100,
        };
      };

      document.querySelector(${JSON.stringify(projectComposerExpandedAddButtonSelector)})?.click();
      await waitFor(() => !document.querySelector('.aui-project-add-context-menu'), 'closed add context menu');

      const modelButton = document.querySelector('.aui-project-model-pill');
      const modelBefore = snapshot(modelButton);
      const modelButtonClick = clickHitPoint(modelButton, 'Model menu button');
      const modelMenu = await waitFor(() => document.querySelector('.aui-model-menu'), 'model menu');
      const modelMenuInitial = {
        menu: snapshot(modelMenu),
        items: buttonsIn(modelMenu).map(snapshot),
      };
      const moreModelsButton = buttonByText(modelMenu, 'More models');
      const moreModelsClick = clickHitPoint(moreModelsButton, 'More models', { text: 'More models' });
      const morePanel = await waitFor(() => document.querySelector('.aui-model-more-panel'), 'more models panel');
      const moreModelsOpen = {
        button: snapshot(moreModelsButton),
        click: moreModelsClick,
        panel: snapshot(morePanel),
        items: buttonsIn(morePanel).map(snapshot),
      };
      const sonnetButton = buttonsIn(morePanel).find((button) => text(button).includes('Sonnet'));
      const sonnetClick = clickHitPoint(sonnetButton, 'Sonnet model', { text: 'Sonnet' });
      await waitFor(() => text(document.querySelector('.aui-project-model-pill')).includes('Sonnet'), 'project model changed to Sonnet');
      const modelAfterSelection = {
        selectedClick: sonnetClick,
        button: snapshot(document.querySelector('.aui-project-model-pill')),
        selectedMoreModel: buttonsIn(document.querySelector('.aui-model-more-panel')).map(snapshot).find((item) => item.ariaChecked === 'true'),
        effortItem: buttonsIn(document.querySelector('.aui-model-menu')).map(snapshot).find((item) => item.text.includes('Effort')),
      };
      const opusButton = buttonsIn(document.querySelector('.aui-model-menu')).find((button) => text(button).includes('Opus'));
      if (!opusButton) throw new Error('project model/voice missing Opus restore button');
      opusButton.click();
      await waitFor(() => text(document.querySelector('.aui-project-model-pill')).includes('Opus'), 'project model restored to Opus');
      const modelRestored = {
        button: snapshot(document.querySelector('.aui-project-model-pill')),
        effortItem: buttonsIn(document.querySelector('.aui-model-menu')).map(snapshot).find((item) => item.text.includes('Effort')),
      };
      const modelCloseClick = document.querySelector('.aui-model-menu')
        ? clickHitPoint(document.querySelector('.aui-project-model-pill'), 'Model menu close')
        : null;
      if (modelCloseClick) await waitFor(() => !document.querySelector('.aui-model-menu'), 'closed model menu');

      const settingsButton = document.querySelector('button[aria-label="Settings"]');
      const settingsClick = clickHitPoint(settingsButton, 'Voice settings', { ariaLabel: 'Settings' });
      const voiceMenu = await waitFor(() => document.querySelector('.aui-project-voice-menu'), 'voice settings menu');
      const voiceBefore = {
        button: snapshot(settingsButton),
        click: settingsClick,
        menu: snapshot(voiceMenu),
        items: buttonsIn(voiceMenu).map(snapshot),
      };
      const deviceButtons = buttonsIn(voiceMenu).filter((button) => text(button).includes('Microphone Array'));
      const secondDevice = deviceButtons[1];
      const secondDeviceClick = clickHitPoint(secondDevice, 'Second microphone device', { text: 'Microphone Array' });
      await waitFor(() => secondDevice.getAttribute('aria-checked') === 'true', 'voice second device selected');
      const holdButton = buttonByText(voiceMenu, 'Hold to record');
      const holdButtonClick = clickHitPoint(holdButton, 'Hold to record', { text: 'Hold to record' });
      await waitFor(() => holdButton.getAttribute('aria-checked') === 'true', 'hold to record enabled');
      const voiceAfter = {
        selectedDeviceClick: secondDeviceClick,
        holdToRecordClick: holdButtonClick,
        selectedDevice: snapshot(secondDevice),
        holdToRecord: snapshot(holdButton),
        modelMenuClosedBeforeVoice: !document.querySelector('.aui-model-menu'),
      };

      return { modelBefore, modelButtonClick, modelMenuInitial, moreModelsOpen, modelAfterSelection, modelRestored, modelCloseClick, voiceBefore, voiceAfter };
    })()
  `);
  if (
    !modelAndVoiceMetrics.moreModelsOpen?.items?.length ||
    !modelAndVoiceMetrics.modelAfterSelection?.button?.text?.includes('Sonnet') ||
    !modelAndVoiceMetrics.modelAfterSelection?.effortItem?.text?.includes('Default') ||
    !modelAndVoiceMetrics.modelRestored?.button?.text?.includes('Opus') ||
    !modelAndVoiceMetrics.modelRestored?.effortItem?.text?.includes('Max') ||
    modelAndVoiceMetrics.voiceAfter?.selectedDevice?.ariaChecked !== 'true' ||
    modelAndVoiceMetrics.voiceAfter?.holdToRecord?.ariaChecked !== 'true' ||
    modelAndVoiceMetrics.voiceAfter?.modelMenuClosedBeforeVoice !== true
  ) {
    throw new Error(`project model/voice controls did not update: ${JSON.stringify(modelAndVoiceMetrics)}`);
  }

  return {
    ...baseMetrics,
    hover: hoverMetrics,
    focus: {
      webSearch: focusMetrics,
    },
    toolToggles: toggleMetrics,
    modelButtonState,
    modelAndVoice: modelAndVoiceMetrics,
  };
}

async function captureProjectModelButtonState(cdp, sessionId) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }, sessionId);
  await sleep(150);
  const initial = await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const waitFor = async (predicate, label) => {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          const value = predicate();
          if (value) return value;
          await sleep(50);
        }
        throw new Error('Timed out waiting for ' + label);
      };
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
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          padding: style.padding,
        };
      };
      const snapshot = (element) => ({
        text: text(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute?.('aria-label') ?? null,
        ariaExpanded: element?.getAttribute?.('aria-expanded') ?? null,
        disabled: Boolean(element?.disabled),
        active: document.activeElement === element,
        matchesHover: Boolean(element?.matches?.(':hover')),
        matchesFocus: Boolean(element?.matches?.(':focus')),
        rect: rectOf(element),
        style: styleOf(element),
      });

      document.querySelector(${JSON.stringify(projectComposerExpandedAddButtonSelector)})?.click();
      await waitFor(() => !document.querySelector('.aui-project-add-context-menu'), 'closed add context menu before model button state');
      const button = await waitFor(() => document.querySelector('.aui-project-model-pill'), 'project model button');
      button.setAttribute('data-smoke-project-model-button-state', 'true');
      window.projectModelButtonSnapshot = () => snapshot(document.querySelector('[data-smoke-project-model-button-state="true"]'));
      const rect = button.getBoundingClientRect();
      return {
        before: snapshot(button),
        center: {
          x: Math.round((rect.left + rect.width / 2) * 100) / 100,
          y: Math.round((rect.top + rect.height / 2) * 100) / 100,
        },
      };
    })()
  `);

  if (!initial.center) throw new Error(`project model button missing: ${JSON.stringify(initial)}`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initial.center.x, y: initial.center.y }, sessionId);
  await sleep(150);
  const hover = await evaluate(cdp, sessionId, `window.projectModelButtonSnapshot()`);
  const focus = await evaluate(cdp, sessionId, `
    (() => {
      const button = document.querySelector('[data-smoke-project-model-button-state="true"]');
      button?.focus();
      return window.projectModelButtonSnapshot();
    })()
  `);
  const afterFocus = await evaluate(cdp, sessionId, `
    (() => ({
      menuPresent: Boolean(document.querySelector('.aui-model-menu')),
      activeText: (document.activeElement?.textContent || '').replace(/\\s+/g, ' ').trim(),
      activeAriaLabel: document.activeElement?.getAttribute?.('aria-label') ?? null,
      expanded: document.querySelector('[data-smoke-project-model-button-state="true"]')?.getAttribute('aria-expanded') ?? null,
    }))()
  `);

  return {
    before: initial.before,
    hover,
    focus,
    afterFocus,
    noModelMenuOpened: afterFocus.menuPresent === false && afterFocus.expanded === 'false',
  };
}

function runChromeOnce(chromePath, args) {
  return new Promise((resolve, reject) => {
    const child = withSpawnError(spawn(chromePath, args, {
      cwd: workspace,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }));
    const screenshotArg = args.find((arg) => String(arg).startsWith('--screenshot='));
    const screenshotTarget = screenshotArg ? String(screenshotArg).slice('--screenshot='.length) : undefined;
    const stdout = [];
    const stderr = [];
    let timedOut = false;
    let settled = false;
    const settle = async (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      const stdoutText = stdout.join('');
      const stderrText = stderr.join('');
      const screenshotExists = screenshotTarget ? await exists(screenshotTarget) : false;
      if (code === 0 || stdoutText.includes('</html>') || screenshotExists) {
        resolve({ stdout: stdoutText, stderr: stderrText, timedOut });
      } else {
        const targetUrl = args[args.length - 1];
        reject(new Error(`Chrome exited with ${code}; target=${targetUrl}; screenshot=${screenshotTarget ?? 'none'}; output=${stderrText || stdoutText}`));
      }
    };
    const watchdog = setTimeout(() => {
      timedOut = true;
      void (async () => {
        await killProcessTree(child);
        void settle(null);
      })();
    }, chromeOnceTimeoutMs);
    child.stdout.on('data', (chunk) => stdout.push(String(chunk)));
    child.stderr.on('data', (chunk) => stderr.push(String(chunk)));
    child.on('close', (code) => {
      void settle(code);
    });
  });
}

function headlessStabilityFlags() {
  return [
    '--disable-background-networking',
    '--disable-backgrounding-occluded-windows',
    '--disable-background-timer-throttling',
    '--disable-breakpad',
    '--disable-client-side-phishing-detection',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-domain-reliability',
    '--disable-extensions',
    '--disable-features=MediaRouter,OptimizationHints,Translate,AutofillServerCommunication,PushMessaging,NotificationTriggers,InterestFeedContentSuggestions,SigninInterception',
    '--disable-ipc-flooding-protection',
    '--disable-notifications',
    '--disable-renderer-backgrounding',
    '--disable-sync',
    '--metrics-recording-only',
  ];
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function requestJson(method, url, body) {
  const { response, text } = await fetchTextWithTimeout(url, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  }, 30000, `${method} ${url}`);
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function fetchTextWithTimeout(url, options, timeoutMs, label) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error(`Timed out after ${timeoutMs}ms: ${label}`)), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const text = await response.text();
    return { response, text };
  } catch (error) {
    throw new Error(`Fetch failed for ${label}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWithTimeout(url, options, timeoutMs, label) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error(`Timed out after ${timeoutMs}ms: ${label}`)), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    throw new Error(`Fetch failed for ${label}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    clearTimeout(timeout);
  }
}

function projectsSmokeBackendRequests() {
  const projectPath = `/api/organizations/${organizationId}/projects/${projectId}`;
  return [
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false&starred=true`,
    },
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false`,
    },
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=zz-project-empty-local&is_archived=false`,
    },
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true`,
    },
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/projects/count`,
    },
    {
      category: 'projects-route',
      path: `/api/organizations/${organizationId}/starter_project`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/organizations/${organizationId}/sync/settings`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/organizations/${organizationId}/experiences/claude_web?locale=en-US`,
    },
    {
      category: 'global-projects-bootstrap',
      path: '/api/account_profile',
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/accounts/${organizationId}/invites`,
    },
    {
      category: 'global-projects-bootstrap',
      path: '/api/organizations/discoverable',
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/organizations/${organizationId}`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/billing/${organizationId}/gift/purchase_eligibility`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/organizations/${organizationId}/overage_spend_limit`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/bootstrap/${organizationId}/current_user_access`,
    },
    {
      category: 'global-projects-bootstrap',
      path: `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`,
    },
    {
      category: 'global-projects-bootstrap',
      method: 'POST',
      path: `/api/organizations/${organizationId}/notification/channels`,
      body: {},
    },
    {
      category: 'project-detail-fanout',
      path: '/api/account/raven_eligible',
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/notification/preferences`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_creator`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_not_creator`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/projects_v2?limit=1&offset=0`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/mcp/remote_servers`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/shares`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/sync/github/auth`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/oauth/organizations/${organizationId}/oauth_tokens?application_slug=xcode`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/memory/settings`,
    },
    {
      category: 'project-detail-fanout',
      path: `/api/organizations/${organizationId}/plugins/list-plugins?enabled_only=true`,
    },
    {
      category: 'project-detail-core',
      path: projectPath,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/accounts`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/permissions`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/roles`,
    },
    {
      category: 'project-detail-core',
      path: `/api/organizations/${organizationId}/grantable_share_groups`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/kb/stats`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/conversations_v2?limit=30&offset=0`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/docs`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/syncs?calculate_size=false`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/files`,
    },
    {
      category: 'project-detail-core',
      path: `${projectPath}/sync`,
    },
    {
      category: 'project-detail-core',
      method: 'POST',
      path: `${projectPath}/sync`,
      body: { projectUuid: projectId },
    },
    {
      category: 'project-connectors',
      path: `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`,
    },
    {
      category: 'project-connectors',
      path: `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`,
    },
    {
      category: 'project-connectors',
      path: `/api/organizations/${organizationId}/mcp/v2/connectors`,
    },
    {
      category: 'project-connectors',
      path: `/api/organizations/${organizationId}/mcp/v2/bootstrap`,
    },
    {
      category: 'project-connectors',
      path: `/api/organizations/${organizationId}/sync/github/repos`,
    },
  ];
}

function checkedBackendCategories(requests) {
  return requests.reduce((summary, request) => {
    summary[request.category] = (summary[request.category] ?? 0) + 1;
    return summary;
  }, {});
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

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function startChrome(chromePath) {
  trace('start chrome', { cdpPort, chromeProfileDir });
  return withSpawnError(spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${chromeProfileDir}`,
    `--window-size=${visualViewport.width},${visualViewport.height}`,
    '--lang=en-US',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ], {
    cwd: workspace,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  }));
}

function withSpawnError(child) {
  child.recentOutput = '';
  const rememberOutput = (chunk) => {
    child.recentOutput = `${child.recentOutput}${String(chunk)}`.slice(-4000);
  };
  child.stdout?.on('data', rememberOutput);
  child.stderr?.on('data', rememberOutput);
  child.on('error', (error) => {
    child.spawnError = error;
  });
  return child;
}

async function findChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1228', 'chrome-win64', 'headless_shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1194', 'chrome-win', 'headless_shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium-1228', 'chrome-win64', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium-1194', 'chrome-win', 'chrome.exe'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      await stat(candidate);
      return candidate;
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error(`Chrome was not found. Set CHROME_PATH to a Chrome or Chromium executable.`);
}

async function waitForChromeBrowserWebSocket(chrome) {
  const deadline = Date.now() + cdpCommandTimeoutMs;
  while (Date.now() < deadline) {
    if (chrome?.spawnError) {
      throw new Error(`Chrome failed to start: ${chrome.spawnError.message}`);
    }
    if (chrome?.exitCode !== null || chrome?.signalCode) {
      throw new Error(
        `Chrome exited before CDP became available on port ${cdpPort}; exitCode=${chrome.exitCode}; signal=${chrome.signalCode ?? 'none'}; output=${chrome.recentOutput || 'none'}`,
      );
    }
    try {
      const response = await fetchWithTimeout(
        `http://127.0.0.1:${cdpPort}/json/version`,
        {},
        3000,
        `CDP version ${cdpPort}`,
      );
      if (response.ok) {
        const body = await response.json();
        if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl;
      }
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`Chrome browser debugging target on port ${cdpPort} did not become available; output=${chrome?.recentOutput || 'none'}`);
}

async function connectCdp(wsUrl) {
  const socket = await connectWebSocket(wsUrl);
  const pending = new Map();
  const eventHandlers = new Set();
  let nextId = 1;
  let receivedMessages = 0;
  let lastMessageError = '';

  socket.onMessage((text) => {
    receivedMessages += 1;
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (error) {
      lastMessageError = error instanceof Error ? error.message : String(error);
      return;
    }
    if (payload.id && pending.has(payload.id)) {
      const { resolve, reject, timeout } = pending.get(payload.id);
      clearTimeout(timeout);
      pending.delete(payload.id);
      if (payload.error) reject(new Error(JSON.stringify(payload.error)));
      else resolve(payload.result ?? {});
      return;
    }

    for (const handler of eventHandlers) handler(payload);
  });

  socket.onClose(() => {
    for (const [id, request] of pending.entries()) {
      clearTimeout(request.timeout);
      pending.delete(id);
      const expressionSummary = typeof request.params?.expression === 'string'
        ? `; expression=${JSON.stringify(request.params.expression.slice(0, 240))}`
        : '';
      request.reject(new Error(`CDP connection closed before response: ${request.method}${expressionSummary}; receivedMessages=${receivedMessages}; closeReason=${socket.closeReason()}; lastMessageError=${lastMessageError || 'none'}`));
    }
  });

  return {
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
          reject(new Error(`CDP command timed out: ${method}${expressionSummary}; closed=${socket.closed()}; receivedMessages=${receivedMessages}; closeReason=${socket.closeReason()}; lastMessageError=${lastMessageError || 'none'}`));
        }, cdpCommandTimeoutMs);
        pending.set(id, { resolve, reject, timeout, method, params });
      });
    },
    onEvent(handler) {
      eventHandlers.add(handler);
    },
    close() {
      socket.close();
      return Promise.resolve();
    },
  };
}

function connectWebSocket(wsUrl) {
  const url = new URL(wsUrl);
  const host = url.hostname;
  const portNumber = Number(url.port || 80);
  const pathName = `${url.pathname}${url.search}`;
  const key = randomBytes(16).toString('base64');
  const socket = net.createConnection({ host, port: portNumber });
  let handshakeComplete = false;
  let buffer = Buffer.alloc(0);
  let closed = false;
  let closeReason = 'none';
  const messageHandlers = new Set();
  const closeHandlers = new Set();
  const fragmentParts = [];
  let closeNotified = false;

  const notifyClose = () => {
    if (closeNotified) return;
    closeNotified = true;
    for (const handler of closeHandlers) handler();
  };

  return new Promise((resolve, reject) => {
    let settled = false;
    const handshakeTimer = setTimeout(() => {
      fail(new Error(`WebSocket handshake timed out for ${wsUrl}`));
    }, Math.min(cdpCommandTimeoutMs, 30000));
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(handshakeTimer);
      socket.destroy();
      reject(error);
    };
    const succeed = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(handshakeTimer);
      resolve(value);
    };

    socket.once('error', fail);
    socket.once('connect', () => {
      socket.write([
        `GET ${pathName} HTTP/1.1`,
        `Host: ${host}:${portNumber}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`,
        'Sec-WebSocket-Version: 13',
        '',
        '',
      ].join('\r\n'));
    });

    socket.on('close', () => {
      closed = true;
      if (!handshakeComplete) {
        fail(new Error(`WebSocket closed before handshake completed for ${wsUrl}`));
        return;
      }
      notifyClose();
    });

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);

      if (!handshakeComplete) {
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;

        const headerText = buffer.slice(0, headerEnd).toString('utf8');
        if (!/^HTTP\/1\.1 101\b/i.test(headerText)) {
          fail(new Error(`WebSocket handshake failed: ${headerText.split('\r\n')[0]}`));
          return;
        }

        handshakeComplete = true;
        buffer = buffer.slice(headerEnd + 4);
        socket.off('error', fail);
        socket.on('error', () => {
          closed = true;
          notifyClose();
        });
        succeed({
          send(text) {
            socket.write(encodeWebSocketFrame(Buffer.from(text, 'utf8'), 0x1));
          },
          onMessage(handler) {
            messageHandlers.add(handler);
          },
          onClose(handler) {
            closeHandlers.add(handler);
          },
          close() {
            if (!socket.destroyed) {
              socket.write(encodeWebSocketFrame(Buffer.alloc(0), 0x8));
              socket.end();
            }
          },
          closed() {
            return closed || socket.destroyed;
          },
          closeReason() {
            return closeReason;
          },
        });
      }

      while (handshakeComplete) {
        const frame = decodeWebSocketFrame(buffer);
        if (!frame) return;
        buffer = buffer.slice(frame.frameBytes);

        if (frame.opcode === 0x8) {
          closed = true;
          closeReason = decodeWebSocketCloseReason(frame.payload);
          notifyClose();
          socket.end();
          return;
        }

        if (frame.opcode === 0x9) {
          socket.write(encodeWebSocketFrame(frame.payload, 0xA));
          continue;
        }

        if (frame.opcode === 0x1 || frame.opcode === 0x0) {
          fragmentParts.push(frame.payload);
          if (frame.fin) {
            const text = Buffer.concat(fragmentParts).toString('utf8');
            fragmentParts.length = 0;
            for (const handler of messageHandlers) handler(text);
          }
        }
      }
    });
  });
}

function encodeWebSocketFrame(payload, opcode) {
  const mask = randomBytes(4);
  const length = payload.length;
  const header = [];
  header.push(0x80 | opcode);

  if (length < 126) {
    header.push(0x80 | length);
  } else if (length <= 0xffff) {
    header.push(0x80 | 126, (length >> 8) & 0xff, length & 0xff);
  } else {
    header.push(0x80 | 127);
    const bigLength = BigInt(length);
    for (let shift = 56n; shift >= 0n; shift -= 8n) {
      header.push(Number((bigLength >> shift) & 0xffn));
    }
  }

  const masked = Buffer.alloc(payload.length);
  for (let index = 0; index < payload.length; index += 1) {
    masked[index] = payload[index] ^ mask[index % 4];
  }

  return Buffer.concat([Buffer.from(header), mask, masked]);
}

function decodeWebSocketFrame(buffer) {
  if (buffer.length < 2) return undefined;

  const first = buffer[0];
  const second = buffer[1];
  const fin = Boolean(first & 0x80);
  const opcode = first & 0x0f;
  const masked = Boolean(second & 0x80);
  let length = second & 0x7f;
  let offset = 2;

  if (length === 126) {
    if (buffer.length < offset + 2) return undefined;
    length = buffer.readUInt16BE(offset);
    offset += 2;
  } else if (length === 127) {
    if (buffer.length < offset + 8) return undefined;
    const bigLength = buffer.readBigUInt64BE(offset);
    if (bigLength > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('WebSocket frame is too large');
    length = Number(bigLength);
    offset += 8;
  }

  let mask;
  if (masked) {
    if (buffer.length < offset + 4) return undefined;
    mask = buffer.slice(offset, offset + 4);
    offset += 4;
  }

  if (buffer.length < offset + length) return undefined;
  const payload = Buffer.from(buffer.slice(offset, offset + length));
  if (mask) {
    for (let index = 0; index < payload.length; index += 1) {
      payload[index] ^= mask[index % 4];
    }
  }

  return {
    fin,
    opcode,
    payload,
    frameBytes: offset + length,
  };
}

function decodeWebSocketCloseReason(payload) {
  if (payload.length < 2) return 'close';
  const code = payload.readUInt16BE(0);
  const reason = payload.slice(2).toString('utf8');
  return reason ? `${code} ${reason}` : String(code);
}

async function navigateAndWait(cdp, sessionId, url, selector) {
  await cdp.send('Page.navigate', { url }, sessionId);
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`);
    return result === true;
  }, `selector ${selector} after navigating to ${url}`);
  await sleep(750);
}

async function reloadAndWait(cdp, sessionId, selector) {
  await cdp.send('Page.reload', { ignoreCache: true }, sessionId);
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`);
    return result === true;
  }, `selector ${selector} after reload`);
  await sleep(750);
}

async function evaluate(cdp, sessionId, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  }, sessionId);
  if (result.exceptionDetails) {
    const details = result.exceptionDetails.exception?.description ?? result.exceptionDetails.exception?.value ?? result.exceptionDetails.text;
    const lineNumber = result.exceptionDetails.lineNumber ?? 0;
    const columnNumber = result.exceptionDetails.columnNumber ?? 0;
    const lines = String(expression).split(/\r?\n/);
    const context = lines
      .slice(Math.max(0, lineNumber - 4), Math.min(lines.length, lineNumber + 5))
      .map((line, index) => `${Math.max(0, lineNumber - 4) + index + 1}: ${line}`)
      .join('\n');
    throw new Error(`${details ?? 'Runtime.evaluate failed'} at ${lineNumber + 1}:${columnNumber + 1}\n${context}`);
  }
  return result.result?.value;
}

async function waitForExpectedBackendPaths(responses, expectedPaths) {
  await waitFor(() => {
    const seen = new Set(responses.map((response) => response.path));
    return expectedPaths.every((expected) => seen.has(expected));
  }, `backend paths ${expectedPaths.join(', ')}`);
}

async function waitFor(predicate, label) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetchWithTimeout(url, {}, 3000, `health ${url}`);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function killProcessTree(child) {
  if (!child?.pid) return;
  trace('kill process tree', {
    pid: child.pid,
    spawnfile: child.spawnfile,
    spawnargs: child.spawnargs,
  });
  if (process.platform === 'win32') {
    await new Promise((resolve) => {
      if (child.exitCode !== null) {
        resolve();
        return;
      }
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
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
    await killCurrentChromeSmokeProcesses();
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

function killCurrentChromeSmokeProcesses() {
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

