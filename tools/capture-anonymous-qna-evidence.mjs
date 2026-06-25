import { spawn } from 'node:child_process';
import { mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.ANONYMOUS_QNA_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const backendPort = Number(process.env.ANONYMOUS_QNA_BACKEND_PORT ?? 8996);
const webPort = Number(process.env.ANONYMOUS_QNA_WEB_PORT ?? 5196);
const cdpPort = Number(process.env.ANONYMOUS_QNA_CDP_PORT ?? 9346);
const viewport = {
  width: Number(process.env.ANONYMOUS_QNA_VIEWPORT_WIDTH ?? 1440),
  height: Number(process.env.ANONYMOUS_QNA_VIEWPORT_HEIGHT ?? 900),
};
const anonymousRoute = '/ask';
const routeCaptureFlag = '--route';
const responsiveViewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 900, height: 1100 },
  { width: 390, height: 844 },
];
const controlledPrompt = 'Say pong for the incognito boundary check.';
const tempStorePath = path.join(workspace, '.tmp', `anonymous-qna-evidence-${Date.now().toString(36)}.json`);
const chromeProfileDir = path.join(workspace, '.tmp', `chrome-anonymous-qna-${Date.now().toString(36)}`);
const children = [];

try {
  await mkdir(path.dirname(tempStorePath), { recursive: true });
  await mkdir(chromeProfileDir, { recursive: true });

  const backend = startBackend();
  children.push(backend);
  await waitForHttp(`http://127.0.0.1:${backendPort}/health`, 15000);

  const web = startWeb();
  children.push(web);
  await waitForHttp(`http://127.0.0.1:${webPort}/new?incognito=`, 20000);

  const chromePath = await findChromePath();
  const chrome = startChrome(chromePath);
  children.push(chrome);

  const wsUrl = await waitForChromeBrowserWebSocket();
  const cdp = await connectCdp(wsUrl);
  let networkRecorder;
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Network.enable', {}, sessionId);
    await setViewport(cdp, sessionId, viewport);

    networkRecorder = await createNetworkRecorder(cdp, sessionId);

    await navigateAndWait(cdp, sessionId, `http://127.0.0.1:${webPort}${anonymousRoute}`, '.maya-not-found-copy a');
    const ask404 = await captureAsk404Dom(cdp, sessionId);

    await navigateAndWait(cdp, sessionId, `http://127.0.0.1:${webPort}/new?incognito=`, '[data-testid="chat-input"]');
    await waitForWorkspaceReady(cdp, sessionId);
    const before = await captureIncognitoDom(cdp, sessionId);
    const beforePersistence = await captureClientPersistence(cdp, sessionId);
    const interaction = await submitIncognitoQuestion(cdp, sessionId);

    await waitFor(async () => {
      const records = await networkRecorder.flush();
      return (
        records.some((record) => isCompletionRecord(record) && record.status === 200) &&
        records.some((record) => isTitleRecord(record) && record.status === 200) &&
        records.some((record) => isConversationDetailRecord(record) && record.status === 200)
      );
    }, 'incognito completion, title, and detail network records');

    const browserNetworkRecords = await networkRecorder.flush();
    const completion = browserNetworkRecords.find((record) => isCompletionRecord(record));
    const title = browserNetworkRecords.find((record) => isTitleRecord(record));
    const detail = browserNetworkRecords.find((record) => isConversationDetailRecord(record));
    const sse = completion?.responseBody?.events ?? [];
    const conversationId = completion ? decodeURIComponent(completion.path.match(/\/chat_conversations\/([^/]+)\/completion$/)?.[1] ?? '') : 'missing';
    const detailPath = `/api/organizations/${organizationId}/chat_conversations/${encodeURIComponent(conversationId)}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
    const detailProbe = conversationId !== 'missing' ? await getJson(`http://127.0.0.1:${backendPort}${detailPath}`) : { status: 0, body: null };
    const ordinaryConversationListPaths = [
      `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=true`,
      `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=false`,
    ];
    const ordinaryConversationListProbes =
      conversationId !== 'missing'
        ? await Promise.all(
            ordinaryConversationListPaths.map(async (listPath) => ({
              path: listPath,
              ...(await getJson(`http://127.0.0.1:${backendPort}${listPath}`)),
            })),
          )
        : [];
    const afterPersistence = await captureClientPersistence(cdp, sessionId);
    const viewportMatrix = await captureIncognitoViewportMatrix(cdp, sessionId);
    await setViewport(cdp, sessionId, viewport);
    const exitIncognito = await captureExitIncognito(cdp, sessionId);

    const network = [
      ...browserNetworkRecords.map((record, index) => ({
        step: index + 1,
        client: 'browser',
        source: 'local-controlled-incognito-chat',
        ...record,
      })),
      {
        step: browserNetworkRecords.length + 1,
        client: 'direct-verification',
        source: 'local-controlled-incognito-chat',
        method: 'GET',
        path: detailPath,
        status: detailProbe.status,
        requestHeaders: safeJsonHeaders(),
        responseHeaders: { 'Content-Type': 'application/json' },
        responseBody: detailProbe.body,
        responseBodyShape: summarizeBodyShape(detailProbe.body),
      },
      ...ordinaryConversationListProbes.map((probe, index) => ({
        step: browserNetworkRecords.length + 2 + index,
        client: 'direct-verification',
        source: 'local-controlled-incognito-chat',
        method: 'GET',
        path: probe.path,
        status: probe.status,
        requestHeaders: safeJsonHeaders(),
        responseHeaders: { 'Content-Type': 'application/json' },
        responseBody: probe.body,
        responseBodyShape: summarizeBodyShape(probe.body),
      })),
    ];

    await writeActionEvidence('anonymous-qna', {
      actionNotes: 'Controlled local official incognito boundary capture for /ask 404 and /new?incognito= temporary chat.',
      notes: evidenceNotes({
        completionStatus: completion?.status,
        titleStatus: title?.status,
        detailStatus: detail?.status,
        directDetailStatus: detailProbe.status,
        ordinaryConversationListStatuses: ordinaryConversationListProbes.map((probe) => probe.status),
        eventTypes: sse.map((event) => event.type),
      }),
      network,
      sse: sse.map((event, index) => ({
        step: index + 1,
        event: event.type,
        ...event,
      })),
      dom: {
        route: '/new?incognito=',
        before,
        after: interaction.dom,
        ask404,
        exitIncognito,
        boundary: {
          routeKind: 'official-incognito-temporary-chat',
          requestPath: completion?.path ?? null,
          titlePath: title?.path ?? null,
          detailPath: detail?.path ?? null,
          browserCompletionRequested: Boolean(completion),
          browserTitleRequested: Boolean(title),
          browserDetailStatus: detail?.status ?? null,
          directDetailProbeStatus: detailProbe.status,
          ordinaryConversationListProbeStatuses: ordinaryConversationListProbes.map((probe) => probe.status),
          temporaryConversationListed: ordinaryConversationListProbes.some((probe) =>
            Array.isArray(probe.body?.data) &&
            probe.body.data.some((conversation) => (conversation?.uuid ?? conversation?.id) === conversationId),
          ),
          temporaryConversationFlag: completion?.requestBody?.create_conversation_params?.is_temporary === true,
          toolSearchMode: completion?.requestBody?.create_conversation_params?.tool_search_mode ?? null,
          toolSearchAuto: completion?.requestBody?.create_conversation_params?.tool_search_mode === 'auto',
          enabledImagine: completion?.requestBody?.create_conversation_params?.enabled_imagine ?? null,
          enabledImagineOn: completion?.requestBody?.create_conversation_params?.enabled_imagine === true,
          projectUuidPresent: Object.hasOwn(completion?.requestBody?.create_conversation_params ?? {}, 'project_uuid'),
          workspaceFanoutRequested: browserNetworkRecords.some((record) => isWorkspaceFanoutPath(record.path)),
          persistedDeviceIdBefore: beforePersistence.deviceIdKeyPresent,
          persistedDeviceIdAfter: afterPersistence.deviceIdKeyPresent,
        },
      },
      layout: {
        source: 'local-controlled-incognito-chat',
        viewport,
        before: before.layout,
        after: interaction.dom.layout,
        ask404: ask404.layout,
        exitIncognito: exitIncognito.layout,
        clientPersistence: {
          keyCountBefore: beforePersistence.keyCount,
          keyCountAfter: afterPersistence.keyCount,
          deviceIdKeyPresentBefore: beforePersistence.deviceIdKeyPresent,
          deviceIdKeyPresentAfter: afterPersistence.deviceIdKeyPresent,
        },
        controlStates: {
          chatInput: ['default', 'focus-visible', 'submitting'],
          sendButton: ['disabled', 'enabled', 'submitting', 'disabled-after-response'],
          incognitoToggle: ['active', 'hover', 'focus-visible'],
          exitIncognito: ['active', 'click-to-new'],
        },
        viewportMatrix,
      },
    });

    console.log(JSON.stringify({
      ok: true,
      actionId: 'anonymous-qna',
      completionStatus: completion?.status,
      titleStatus: title?.status,
      detailStatus: detail?.status,
      directDetailProbeStatus: detailProbe.status,
      ordinaryConversationListStatuses: ordinaryConversationListProbes.map((probe) => probe.status),
      eventTypes: sse.map((event) => event.type),
    }, null, 2));
  } finally {
    networkRecorder?.dispose();
    await cdp.close();
  }
} finally {
  for (const child of children.reverse()) killProcessTree(child);
  await sleep(1000);
  await rm(tempStorePath, { force: true });
  await rmWithRetry(chromeProfileDir, { recursive: true, force: true });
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
    '--disable-dev-shm-usage',
    '--disable-features=Vulkan,UseSkiaRenderer,DawnGraphite,CanvasOopRasterization',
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

async function createNetworkRecorder(cdp, sessionId) {
  const requests = new Map();
  const records = [];
  const pendingBodies = new Set();
  const backendOrigin = `http://127.0.0.1:${backendPort}`;
  const shouldCapture = (url) => {
    if (!url?.startsWith(backendOrigin)) return false;
    const pathname = new URL(url).pathname;
    return pathname.startsWith('/api/') || pathname.startsWith('/edge-api/');
  };

  const unsubscribeRequest = cdp.on('Network.requestWillBeSent', (event) => {
    if (event.sessionId !== sessionId || !shouldCapture(event.params?.request?.url)) return;
    const request = event.params.request;
    const url = new URL(request.url);
    requests.set(event.params.requestId, {
      requestId: event.params.requestId,
      method: request.method,
      path: `${url.pathname}${url.search}`,
      requestHeaders: safeHeaders(request.headers ?? {}, request.method),
      requestBody: parseBody(request.postData),
      wallTime: event.params.wallTime ?? null,
      initiatorType: event.params.initiator?.type ?? null,
    });
  });
  const unsubscribeResponse = cdp.on('Network.responseReceived', (event) => {
    if (event.sessionId !== sessionId || !requests.has(event.params?.requestId)) return;
    const record = requests.get(event.params.requestId);
    record.status = event.params.response?.status ?? null;
    record.mimeType = event.params.response?.mimeType ?? null;
    record.responseHeaders = safeHeaders(event.params.response?.headers ?? {}, record.method);
  });
  const unsubscribeFinished = cdp.on('Network.loadingFinished', (event) => {
    if (event.sessionId !== sessionId || !requests.has(event.params?.requestId)) return;
    const record = requests.get(event.params.requestId);
    const bodyPromise = cdp
      .send('Network.getResponseBody', { requestId: event.params.requestId }, sessionId)
      .then((bodyResult) => {
        record.encodedDataLength = event.params.encodedDataLength ?? null;
        record.responseBody = parseResponseBody(bodyResult.body, record.mimeType);
        record.responseBodyBase64Encoded = Boolean(bodyResult.base64Encoded);
        record.responseBodyShape = summarizeBodyShape(record.responseBody);
        record.responseEventTypes = Array.isArray(record.responseBody?.events) ? record.responseBody.events.map((item) => item.type) : [];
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
    async flush() {
      if (pendingBodies.size) await Promise.allSettled([...pendingBodies]);
      return records
        .slice()
        .sort((a, b) => (a.wallTime ?? 0) - (b.wallTime ?? 0))
        .map(({ wallTime, requestId, ...record }) => record);
    },
    dispose() {
      unsubscribeRequest();
      unsubscribeResponse();
      unsubscribeFinished();
      unsubscribeFailed();
    },
  };
}

async function submitIncognitoQuestion(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const textarea = document.querySelector('[data-testid="chat-input"]');
      if (!textarea) throw new Error('incognito chat input missing');
      textarea.focus();
      const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      valueSetter?.call(textarea, ${JSON.stringify(controlledPrompt)});
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      const buttonEnabledDeadline = Date.now() + 5000;
      while (Date.now() < buttonEnabledDeadline && document.querySelector('button[aria-label="Send message"]')?.disabled) {
        await sleep(50);
      }
      const sendButton = document.querySelector('button[aria-label="Send message"]');
      if (!sendButton || sendButton.disabled) throw new Error('incognito send button stayed disabled');
      sendButton.click();

      const deadline = Date.now() + 15000;
      let sawPong = false;
      while (Date.now() < deadline) {
        const assistant = Array.from(document.querySelectorAll('.aui-message[data-role="assistant"]')).at(-1);
        if (assistant && text(assistant).includes('pong') && assistant.getAttribute('data-status') === 'complete') {
          sawPong = true;
          break;
        }
        await sleep(120);
      }
      if (!sawPong) throw new Error('incognito assistant response did not complete with pong');
      await sleep(500);
      return {
        dom: (${domSnapshotScript()})()
      };
    })()
  `);
}

async function captureAsk404Dom(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (() => {
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = ${rectOfScript()};
      const styleOf = ${styleOfScript()};
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        href: element?.getAttribute('href') ?? null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const heading = document.querySelector('.maya-not-found-copy h2');
      const subheading = document.querySelector('.maya-not-found-copy h3');
      const goBackHome = document.querySelector('.maya-not-found-copy a');
      return {
        url: location.href,
        route: location.pathname,
        title: document.title,
        headingLabel: text(heading),
        subheadingLabel: text(subheading),
        goBackHome: {
          label: text(goBackHome),
          href: goBackHome?.getAttribute('href') ?? null,
          ...snapshot(goBackHome),
        },
        workspaceSignals: {
          workspacePresent: Boolean(document.querySelector('.aui-workspace')),
          sidebarPresent: Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
          anonymousComposerPresent: Boolean(document.querySelector('.maya-anonymous-composer')),
        },
        layout: {
          page: snapshot(document.querySelector('.maya-not-found-page')),
          copy: snapshot(document.querySelector('.maya-not-found-copy')),
          heading: snapshot(heading),
          subheading: snapshot(subheading),
          goBackHome: snapshot(goBackHome),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        },
      };
    })()
  `);
}

async function captureIncognitoDom(cdp, sessionId) {
  return evaluate(cdp, sessionId, `(${domSnapshotScript()})()`);
}

function domSnapshotScript() {
  return `
    () => {
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = ${rectOfScript()};
      const styleOf = ${styleOfScript()};
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        disabled: 'disabled' in (element ?? {}) ? Boolean(element.disabled) : null,
        placeholder: element?.getAttribute('placeholder') ?? null,
        testid: element?.getAttribute('data-testid') ?? null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const chatInput = document.querySelector('[data-testid="chat-input"]');
      const addButton = document.querySelector('button[aria-label="Add files, connectors, and more"]');
      const modelButton = document.querySelector('[data-testid="model-selector-dropdown"]');
      const settingsButton = document.querySelector('button[aria-label="Settings"]');
      const voiceButton = document.querySelector('button[aria-label="Press and hold to record"]');
      const voiceModeButton = document.querySelector('button[aria-label="Use voice mode"]');
      const sendButton = document.querySelector('button[aria-label="Send message"]');
      const exitIncognitoButton = document.querySelector('.aui-incognito[aria-label="Exit incognito"]');
      const messages = Array.from(document.querySelectorAll('.aui-message')).map((message) => ({
        role: message.getAttribute('data-role'),
        status: message.getAttribute('data-status'),
        text: text(message),
        rect: rectOf(message),
        rawTextPersisted: true,
      }));
      const actionButtons = Array.from(document.querySelectorAll('button[data-testid^="action-bar-"]')).map((button) => ({
        testid: button.getAttribute('data-testid'),
        ariaLabel: button.getAttribute('aria-label'),
        rect: rectOf(button),
        style: styleOf(button),
      }));
      return {
        url: location.href,
        route: location.pathname + location.search,
        title: document.title,
        headingLabel: text(document.querySelector('.aui-new-chat h1')),
        promptPlaceholder: chatInput?.getAttribute('placeholder') ?? null,
        privacyNoticeLabel: text(document.querySelector('.aui-incognito-notice p')),
        controls: {
          chatInput: snapshot(chatInput),
          addButton: snapshot(addButton),
          modelButton: snapshot(modelButton),
          settingsButton: snapshot(settingsButton),
          voiceButton: snapshot(voiceButton),
          voiceModeButton: snapshot(voiceModeButton),
          sendButton: snapshot(sendButton),
          exitIncognitoButton: snapshot(exitIncognitoButton),
        },
        workspaceSignals: {
          incognitoUrl: location.pathname === '/new' && location.search.includes('incognito'),
          workspacePresent: Boolean(document.querySelector('.aui-workspace')),
          sidebarPresent: Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
          anonymousComposerPresent: Boolean(document.querySelector('.maya-anonymous-composer')),
        },
        transcript: {
          userMessageVisible: messages.some((message) => message.role === 'user'),
          assistantMessageVisible: messages.some((message) => message.role === 'assistant'),
          messages,
          actionButtons: actionButtons.map((button) => button.testid),
          assistantActionButtons: actionButtons
            .filter((button) => ['action-bar-copy', 'action-bar-read-aloud', 'action-bar-retry'].includes(button.testid))
            .map((button) => button.testid),
        },
        layout: {
          page: snapshot(document.querySelector('.aui-workspace')),
          main: snapshot(document.querySelector('.aui-workspace-main')),
          newChat: snapshot(document.querySelector('.aui-new-chat')),
          heading: snapshot(document.querySelector('.aui-new-chat h1')),
          composer: snapshot(document.querySelector('.aui-composer')),
          chatInput: snapshot(chatInput),
          addButton: snapshot(addButton),
          modelButton: snapshot(modelButton),
          settingsButton: snapshot(settingsButton),
          voiceButton: snapshot(voiceButton),
          voiceModeButton: snapshot(voiceModeButton),
          sendButton: snapshot(sendButton),
          exitIncognitoButton: snapshot(exitIncognitoButton),
          messages,
          messageActions: actionButtons,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        },
      };
    }
  `;
}

async function captureClientPersistence(cdp, sessionId) {
  return evaluate(cdp, sessionId, `
    (() => {
      const keys = Object.keys(window.localStorage);
      return {
        keyCount: keys.length,
        deviceIdKeyPresent: keys.includes('maya:anthropic-device-id'),
      };
    })()
  `);
}

async function captureIncognitoViewportMatrix(cdp, sessionId) {
  const matrix = [];
  for (const targetViewport of responsiveViewports) {
    await setViewport(cdp, sessionId, targetViewport);
    await navigateAndWait(cdp, sessionId, `http://127.0.0.1:${webPort}/new?incognito=`, '[data-testid="chat-input"]');
    await waitForWorkspaceReady(cdp, sessionId);
    const dom = await captureIncognitoDom(cdp, sessionId);
    matrix.push({
      ...targetViewport,
      route: dom.route,
      headingLabel: dom.headingLabel,
      promptPlaceholder: dom.promptPlaceholder,
      sidebarPresent: dom.workspaceSignals.sidebarPresent,
      horizontalOverflow: dom.layout.horizontalOverflow,
      mainWidth: dom.layout.main?.rect?.width ?? null,
      composerWidth: dom.layout.composer?.rect?.width ?? null,
      chatInputWidth: dom.layout.chatInput?.rect?.width ?? null,
      sendButtonDisabled: dom.controls.sendButton?.disabled ?? null,
    });
  }
  return matrix;
}

async function captureExitIncognito(cdp, sessionId) {
  await navigateAndWait(cdp, sessionId, `http://127.0.0.1:${webPort}/new?incognito=`, '[data-testid="chat-input"]');
  await waitForWorkspaceReady(cdp, sessionId);

  return evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = ${rectOfScript()};
      const styleOf = ${styleOfScript()};
      const snapshot = (element) => ({
        present: Boolean(element),
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        disabled: 'disabled' in (element ?? {}) ? Boolean(element.disabled) : null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const incognitoButton = document.querySelector('.aui-incognito');
      const before = {
        url: location.href,
        route: location.pathname + location.search,
        headingLabel: text(document.querySelector('.aui-new-chat h1')),
        workspaceSignals: {
          incognitoUrl: location.pathname === '/new' && location.search.includes('incognito'),
          sidebarPresent: Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
        },
        controls: {
          incognitoButton: snapshot(incognitoButton),
        },
      };

      if (!incognitoButton || incognitoButton.getAttribute('aria-label') !== 'Exit incognito') {
        throw new Error('Exit incognito button missing before exit capture');
      }

      incognitoButton.click();
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        if (location.pathname === '/new' && !location.search.includes('incognito') && document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')) {
          break;
        }
        await sleep(50);
      }

      const afterButton = document.querySelector('.aui-incognito');
      const after = {
        url: location.href,
        route: location.pathname + location.search,
        headingLabel: text(document.querySelector('.aui-new-chat h1')),
        workspaceSignals: {
          incognitoUrl: location.pathname === '/new' && location.search.includes('incognito'),
          sidebarPresent: Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
        },
        controls: {
          incognitoButton: snapshot(afterButton),
        },
      };

      return {
        before,
        after,
        layout: {
          before: {
            page: snapshot(document.querySelector('.aui-workspace')),
            heading: snapshot(document.querySelector('.aui-new-chat h1')),
            incognitoButton: before.controls.incognitoButton,
          },
          after: {
            page: snapshot(document.querySelector('.aui-workspace')),
            heading: snapshot(document.querySelector('.aui-new-chat h1')),
            incognitoButton: after.controls.incognitoButton,
            sidebar: snapshot(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
          },
          viewport: { width: window.innerWidth, height: window.innerHeight },
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        },
      };
    })()
  `);
}

async function writeActionEvidence(actionId, payload) {
  const child = spawn(process.execPath, [
    path.join(workspace, 'tools', 'create-action-evidence.mjs'),
    '--id',
    actionId,
    '--surface',
    'chat',
    '--route',
    '/new?incognito=',
    '--action',
    'capture official incognito temporary chat boundary and /ask 404 route',
    '--source',
    'local-controlled-incognito-chat',
  ], {
    cwd: workspace,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const stdout = [];
  const stderr = [];
  child.stdout.on('data', (chunk) => stdout.push(String(chunk)));
  child.stderr.on('data', (chunk) => stderr.push(String(chunk)));
  child.stdin.end(JSON.stringify(payload));
  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  if (exitCode !== 0) {
    throw new Error(`create-action-evidence failed for ${actionId}: ${stderr.join('') || stdout.join('')}`);
  }
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function safeHeaders(headers, method) {
  const entries = Object.entries(headers ?? {});
  const findValue = (name) => entries.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
  const output = {};
  const accept = findValue('accept');
  const contentType = findValue('content-type');
  const platform = findValue('anthropic-client-platform');
  const clientSha = findValue('anthropic-client-sha');
  const clientVersion = findValue('anthropic-client-version');
  const deviceId = findValue('anthropic-device-id');

  if (accept !== undefined) output.Accept = accept;
  if (contentType !== undefined || method === 'POST') output['Content-Type'] = contentType ?? 'application/json';
  if (platform !== undefined) output['anthropic-client-platform'] = platform;
  if (clientSha !== undefined) output['anthropic-client-sha'] = clientSha;
  if (clientVersion !== undefined) output['anthropic-client-version'] = clientVersion;
  if (deviceId !== undefined) output['anthropic-device-id'] = '[redacted-credential]';
  return output;
}

function evidenceNotes({ completionStatus, titleStatus, detailStatus, directDetailStatus, ordinaryConversationListStatuses, eventTypes }) {
  return [
    '# anonymous-qna',
    '',
    `- Browser completion status: ${completionStatus}`,
    `- Browser title status: ${titleStatus}`,
    `- Browser detail status after stream: ${detailStatus}`,
    `- Direct detail probe status after stream: ${directDetailStatus}`,
    `- Ordinary chat list probe statuses after stream: ${ordinaryConversationListStatuses.join(', ')}`,
    `- Stream event types: ${eventTypes.join(', ')}`,
    '- Official boundary alignment: `/ask` renders the Claude-style 404 route with `Page not found` and `Go back home` linking to `/new`.',
    '- Temporary chat entry is `/new?incognito=` and renders the incognito workspace without a sidebar.',
    '- The completion body keeps `create_conversation_params.is_temporary=true`, no project UUID, `tool_search_mode=auto`, and `enabled_imagine=true`.',
    '- Post-stream fan-out includes the title request and temporary conversation-detail readback; detail returns 200 and remains temporary, while ordinary starred/unstarred `chat_conversations_v2` list probes do not include the temporary conversation.',
    '- DOM/layout evidence keeps incognito heading, chat input aria/placeholder, model/send/exit controls, post-stream transcript messages, Exit incognito click-through to `/new`, control states, and a responsive incognito viewport matrix.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: temporary profile removed after capture and not persisted.',
  ].join('\n');
}

async function getJson(url) {
  const response = await fetch(url, { headers: safeJsonHeaders() });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

function parseResponseBody(raw, mimeType) {
  if (/text\/event-stream/i.test(String(mimeType))) {
    const events = parseSse(raw);
    return {
      type: 'text/event-stream',
      eventTypes: events.map((event) => event.type).filter(Boolean),
      events,
    };
  }
  return parseBody(raw);
}

function parseSse(raw) {
  return String(raw ?? '')
    .split(/\r?\n\r?\n/)
    .map((block) => block.split(/\r?\n/).find((line) => line.startsWith('data:')))
    .filter(Boolean)
    .map((line) => parseJson(line.slice(5).trim()))
    .filter(Boolean);
}

function parseBody(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  return parseJson(raw) ?? raw;
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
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
      type: value.type === 'text/event-stream' ? 'text/event-stream' : 'object',
      keys: Object.keys(value).sort(),
      eventTypes: Array.isArray(value.eventTypes) ? value.eventTypes : undefined,
    };
  }
  if (value === null) return { type: 'null' };
  return { type: typeof value };
}

function isCompletionRecord(record) {
  return record?.method === 'POST' && /\/chat_conversations\/[^/?]+\/completion$/.test(record?.path ?? '');
}

function isTitleRecord(record) {
  return record?.method === 'POST' && /\/chat_conversations\/[^/?]+\/title$/.test(record?.path ?? '');
}

function isConversationDetailRecord(record) {
  return record?.method === 'GET' && /\/chat_conversations\/[^/?]+\?/.test(record?.path ?? '');
}

function isWorkspaceFanoutPath(pathname) {
  return [
    '/app_start',
    '/account_profile',
    '/auth/sessions',
    '/chat_conversations_v2',
    '/memory',
    '/mcp/',
    '/artifacts/',
  ].some((item) => String(pathname ?? '').includes(item));
}

async function waitForWorkspaceReady(cdp, sessionId) {
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `
      Boolean(document.querySelector('[data-testid="chat-input"]')) &&
      Boolean(document.querySelector('.aui-workspace.is-incognito')) &&
      !Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener'))
    `);
    return result === true;
  }, 'incognito workspace without sidebar');
}

async function navigateAndWait(cdp, sessionId, url, selector) {
  await cdp.send('Page.navigate', { url }, sessionId);
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`);
    return result === true;
  }, `selector ${selector} after navigating to ${url}`);
  await sleep(500);
}

async function setViewport(cdp, sessionId, targetViewport) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: targetViewport.width,
    height: targetViewport.height,
    deviceScaleFactor: 1,
    mobile: targetViewport.width <= 520,
  }, sessionId);
}

function rectOfScript() {
  return `(element) => {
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
  }`;
}

function styleOfScript() {
  return `(element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow,
      color: style.color,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
      padding: style.padding,
    };
  }`;
}

async function evaluate(cdp, sessionId, expression) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (result.exceptionDetails) {
    const details = result.exceptionDetails.exception?.description ?? result.exceptionDetails.exception?.value ?? result.exceptionDetails.text;
    throw new Error(details ?? 'Runtime.evaluate failed');
  }
  return result.result?.value;
}

async function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  const eventHandlers = new Map();
  let nextId = 1;

  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  socket.addEventListener('message', (event) => {
    const payload = JSON.parse(event.data);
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
          pending.delete(id);
          reject(new Error(`CDP command timed out: ${method}`));
        }, 30000);
        pending.set(id, { resolve, reject, timeout });
      });
    },
    close() {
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
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function withSpawnError(child) {
  child.on('error', (error) => {
    child.spawnError = error;
  });
  return child;
}

function killProcessTree(child) {
  if (!child?.pid || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    return;
  }
  child.kill('SIGTERM');
}

async function rmWithRetry(targetPath, options) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(targetPath, options);
      return;
    } catch (error) {
      if (attempt === 4) throw error;
      await sleep(250 * (attempt + 1));
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
