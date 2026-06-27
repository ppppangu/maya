import { spawn } from 'node:child_process';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { officialResponsiveViewportMatrix } from '../projects/claude-protocol/src/official.ts';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runId = Date.now().toString(36);
const source = 'local-controlled-chat-browser-smoke';
const organizationId = process.env.CHAT_BROWSER_ORGANIZATION_ID ?? process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const backendPort = Number(process.env.CHAT_BROWSER_BACKEND_PORT ?? (await findAvailablePort(8995)));
const webPort = Number(process.env.CHAT_BROWSER_WEB_PORT ?? (await findAvailablePort(5195)));
const cdpPort = Number(process.env.CHAT_BROWSER_CDP_PORT ?? (await findAvailablePort(9345)));
const cdpCommandTimeoutMs = Number(process.env.CHAT_BROWSER_CDP_TIMEOUT_MS ?? 180000);
const viewport = {
  width: Number(process.env.CHAT_BROWSER_VIEWPORT_WIDTH ?? 1440),
  height: Number(process.env.CHAT_BROWSER_VIEWPORT_HEIGHT ?? 900),
};
const viewportMatrixViewports = officialResponsiveViewportMatrix;
const mockStreamScenario = process.env.CHAT_BROWSER_MOCK_STREAM_SCENARIO ?? 'mermaid_code_table';
const expectMermaidRender = mockStreamScenario === 'mermaid_code_table';
const firstPrompt = process.env.CHAT_BROWSER_FIRST_PROMPT ?? 'Render a Mermaid code table for the chat browser smoke.';
const followupPrompt = process.env.CHAT_BROWSER_FOLLOWUP_PROMPT ?? 'Render a follow-up Mermaid code table for the chat browser smoke.';
const tempStorePath = path.join(workspace, '.tmp', `chat-browser-smoke-${runId}.json`);
const chromeProfileDir = path.join(workspace, '.tmp', `chrome-chat-smoke-${runId}`);
const captureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'chat-browser-smoke');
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
  await waitForHttp(`http://127.0.0.1:${backendPort}/health`, 15000, backend);

  const web = startWeb();
  children.push(web);
  await waitForHttp(`http://127.0.0.1:${webPort}/new`, 20000, web);

  const chromePath = await findChromePath();
  const chrome = startChrome(chromePath);
  children.push(chrome);

  const wsUrl = await waitForChromeBrowserWebSocket(chrome);
  const cdp = await connectCdp(wsUrl);
  let networkRecorder;
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    networkRecorder = await createNetworkRecorder(cdp, sessionId);

    await setViewport(cdp, sessionId, viewport);
    networkRecorder.setContext({ phase: 'chat-new-route', route: '/new' });
    await navigateAndWait(cdp, sessionId, chatUrl('/new'), '[data-testid="chat-input"]');
    await waitForChatReady(cdp, sessionId);
    const before = await captureChatDom(cdp, sessionId, 'before-first-message');

    networkRecorder.setContext({ phase: 'create-conversation', route: '/new' });
    await submitPrompt(cdp, sessionId, {
      prompt: firstPrompt,
      expectedUserMessages: 1,
      expectedAssistantMessages: 1,
      label: 'first chat message',
      requireChatRoute: true,
    });
    if (expectMermaidRender) {
      await waitForMermaidRendered(cdp, sessionId, 1);
    }
    const afterFirst = await captureChatDom(cdp, sessionId, 'after-first-message');
    const conversationId = conversationIdFromRoute(afterFirst.route);
    if (!conversationId) throw new Error(`Chat route did not include a conversation id after first message: ${afterFirst.route}`);

    networkRecorder.setContext({ phase: 'follow-up', route: `/chat/${conversationId}` });
    await submitPrompt(cdp, sessionId, {
      prompt: followupPrompt,
      expectedUserMessages: 2,
      expectedAssistantMessages: 2,
      label: 'follow-up chat message',
      requireChatRoute: true,
    });
    if (expectMermaidRender) {
      await waitForMermaidRendered(cdp, sessionId, 2);
    }
    await waitFor(async () => {
      const records = await networkRecorder.flush();
      const completions = records.filter(isCompletionRecord);
      return completions.length >= 2 && completions.slice(0, 2).every((record) => record.status === 200 && record.responseBody?.type === 'text/event-stream');
    }, 'two completed chat completion streams', 30000);

    const afterFollowup = await captureChatDom(cdp, sessionId, 'after-follow-up');
    const detailPath = detailApiPath(conversationId);
    const detailProbe = await getJson(`http://127.0.0.1:${backendPort}${detailPath}`);
    const detailReadback = summarizeConversationDetail(detailProbe.body, detailProbe.status, detailPath);
    const privacyReadback = summarizePrivacyReadback(detailReadback, afterFollowup);

    const viewportMatrix = await captureChatViewportMatrix(cdp, sessionId, conversationId, networkRecorder);
    await setViewport(cdp, sessionId, viewport);
    networkRecorder.setContext({ phase: 'screenshot', route: `/chat/${conversationId}` });
    await navigateAndWait(cdp, sessionId, chatUrl(`/chat/${encodeURIComponent(conversationId)}`), '[data-testid="chat-input"]');
    await waitForChatDetailReady(cdp, sessionId, conversationId, 2, 2);
    await captureCdpScreenshot(cdp, sessionId, screenshotPath);

    const browserNetworkRecords = await networkRecorder.flush();
    const directDetailRecord = {
      step: browserNetworkRecords.length + 1,
      client: 'direct-verification',
      source,
      runId,
      method: 'GET',
      path: detailPath,
      status: detailProbe.status,
      context: { phase: 'detail-readback', route: `/chat/${conversationId}` },
      requestHeaders: safeJsonHeaders(),
      responseHeaders: { 'Content-Type': 'application/json' },
      responseBody: detailProbe.body,
      responseBodyShape: summarizeBodyShape(detailProbe.body),
      credentialValuesPersisted: false,
      browserProfileDataPersisted: false,
    };
    const network = [
      ...browserNetworkRecords.map((record, index) => ({
        step: index + 1,
        client: 'browser',
        source,
        runId,
        credentialValuesPersisted: false,
        browserProfileDataPersisted: false,
        ...record,
      })),
      directDetailRecord,
    ];
    const completionRequests = network.filter(isCompletionRecord).map(summarizeCompletionRecord);
    const sseEvents = completionRequests.flatMap((record) =>
      record.sse.events.map((event, index) => ({
        step: index + 1,
        completionIndex: record.index,
        phase: record.phase,
        type: event.type ?? null,
        event,
      })),
    );

    const summary = {
      ok: true,
      runId,
      source,
      renderedRoutes: ['/new', `/chat/${conversationId}`],
      viewport,
      viewportMatrixSource: 'officialResponsiveViewportMatrix',
      viewportMatrix,
      prompts: {
        first: firstPrompt,
        followup: followupPrompt,
        controlledLocalPrompt: true,
      },
      mockStreamScenario,
      conversationId,
      domSnapshots: {
        before,
        afterFirst,
        afterFollowup,
      },
      domSummary: summarizeDom(afterFollowup),
      layoutSummary: summarizeLayout(afterFollowup, viewportMatrix),
      detailReadback,
      privacyReadback,
      completionRequests,
      sseSummary: summarizeAllSse(completionRequests),
      network,
      screenshot: {
        path: relativePath(screenshotPath),
        route: `/chat/${conversationId}`,
        viewport,
        source,
        origin: 'local-localhost-controlled',
        officialClaudeAi: false,
      },
      evidenceSafety: {
        credentialValuesPersisted: false,
        requestCredentialHeaderValuesPersisted: false,
        responseCredentialHeaderValuesPersisted: false,
        browserProfileDataPersisted: false,
        browserStorageRead: false,
        chromeProfileDirPersisted: false,
        officialClaudeAi: false,
        origin: 'local-localhost-controlled',
      },
    };

    await writeChatEvidence(summary, sseEvents);
    console.log(JSON.stringify({
      ok: true,
      summaryPath: relativePath(summaryPath),
      conversationId,
      completionCount: completionRequests.length,
      sseEventTypes: completionRequests.map((record) => record.sse.eventTypes),
      viewportMatrix: viewportMatrix.map(({ name, width, height }) => ({ name, width, height })),
    }, null, 2));
  } finally {
    networkRecorder?.dispose();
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

async function captureChatViewportMatrix(cdp, sessionId, conversationId, networkRecorder) {
  const matrix = [];
  for (const targetViewport of viewportMatrixViewports) {
    await setViewport(cdp, sessionId, targetViewport);
    networkRecorder.setContext({
      phase: 'viewport-matrix',
      route: `/chat/${conversationId}`,
      viewport: targetViewport.name,
    });
    await navigateAndWait(cdp, sessionId, chatUrl(`/chat/${encodeURIComponent(conversationId)}`), '[data-testid="chat-input"]');
    await waitForChatDetailReady(cdp, sessionId, conversationId, 2, 2);
    await waitForMermaidRendered(cdp, sessionId, 2);
    const dom = await captureChatDom(cdp, sessionId, `viewport-${targetViewport.name}`);
    matrix.push({
      name: targetViewport.name,
      width: targetViewport.width,
      height: targetViewport.height,
      viewport: targetViewport,
      route: dom.route,
      conversationId: dom.conversationId,
      transcript: {
        userMessageCount: dom.transcript.userMessageCount,
        assistantMessageCount: dom.transcript.assistantMessageCount,
        actionButtonCount: dom.transcript.actionButtonCount,
        assistantActionButtons: dom.transcript.assistantActionButtons,
        userActionButtons: dom.transcript.userActionButtons,
        mermaidPreviewCount: dom.transcript.mermaidPreviewCount,
        mermaidRenderedSvgCount: dom.transcript.mermaidRenderedSvgCount,
        mermaidFallbackSvgCount: dom.transcript.mermaidFallbackSvgCount,
        privacyDateCount: dom.transcript.privacyDateCount,
      },
      controls: {
        composerPresent: dom.controls.composer.present,
        chatInputPresent: dom.controls.chatInput.present,
        addButtonPresent: dom.controls.addButton.present,
        modelButtonPresent: dom.controls.modelButton.present,
        sendButtonPresent: dom.controls.sendButton.present,
      },
      layout: {
        main: dom.layout.main,
        transcript: dom.layout.transcript,
        composer: dom.layout.composer,
        chatInput: dom.layout.chatInput,
        addButton: dom.layout.addButton,
        modelButton: dom.layout.modelButton,
        sendButton: dom.layout.sendButton,
        actionButtons: dom.layout.actionButtons,
        mermaidPreviews: dom.layout.mermaidPreviews,
        horizontalOverflow: dom.layout.horizontalOverflow,
        viewport: dom.layout.viewport,
      },
    });
  }
  await setViewport(cdp, sessionId, viewport);
  return matrix;
}

async function submitPrompt(cdp, sessionId, options) {
  await evaluate(cdp, sessionId, `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const textarea = document.querySelector('[data-testid="chat-input"]');
      if (!textarea) throw new Error('chat input missing before ${escapeForTemplate(options.label)}');
      textarea.focus();
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(textarea, ${JSON.stringify(options.prompt)});
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
      const buttonEnabledDeadline = Date.now() + 7000;
      while (Date.now() < buttonEnabledDeadline) {
        const button = document.querySelector('button[aria-label="Send message"]');
        if (button && !button.disabled) break;
        await sleep(50);
      }
      const sendButton = document.querySelector('button[aria-label="Send message"]');
      if (!sendButton || sendButton.disabled) throw new Error('send button stayed disabled for ${escapeForTemplate(options.label)}');
      sendButton.click();

      const deadline = Date.now() + 30000;
      let lastState = null;
      while (Date.now() < deadline) {
        const userMessages = Array.from(document.querySelectorAll('.aui-message[data-role="user"]'));
        const assistantMessages = Array.from(document.querySelectorAll('.aui-message[data-role="assistant"]'));
        const lastAssistant = assistantMessages.at(-1);
        const onChatRoute = ${options.requireChatRoute ? "location.pathname.startsWith('/chat/')" : 'true'};
        const assistantComplete = lastAssistant?.getAttribute('data-status') === 'complete';
        const assistantHasText = text(lastAssistant).length > 0;
        const noStreaming = !document.querySelector('.aui-message[data-status="streaming"]');
        const sendButtonAfterSubmit = document.querySelector('button[aria-label="Send message"]');
        const inputIdle = !sendButtonAfterSubmit?.disabled || String(textarea.value || '').trim().length === 0;
        lastState = {
          route: location.pathname,
          userMessageCount: userMessages.length,
          assistantMessageCount: assistantMessages.length,
          lastAssistantStatus: lastAssistant?.getAttribute('data-status') ?? null,
          lastAssistantTextLength: text(lastAssistant).length,
          sendButtonDisabled: Boolean(sendButtonAfterSubmit?.disabled),
          chatInputValueLength: String(textarea.value || '').trim().length,
          onChatRoute,
          assistantComplete,
          assistantHasText,
          noStreaming,
          inputIdle,
        };
        if (
          onChatRoute &&
          userMessages.length >= ${Number(options.expectedUserMessages)} &&
          assistantMessages.length >= ${Number(options.expectedAssistantMessages)} &&
          assistantComplete &&
          assistantHasText &&
          noStreaming &&
          inputIdle
        ) {
          await sleep(800);
          return true;
        }
        await sleep(120);
      }
      throw new Error('assistant response did not complete for ${escapeForTemplate(options.label)}: ' + JSON.stringify(lastState));
    })()
  `);
}

async function captureChatDom(cdp, sessionId, label) {
  return evaluate(cdp, sessionId, `(${chatDomSnapshotScript()})(${JSON.stringify(label)})`);
}

function chatDomSnapshotScript() {
  return `
    (label) => {
      const text = (element) => (element?.textContent || '').replace(/\\s+/g, ' ').trim();
      const rectOf = ${rectOfScript()};
      const styleOf = ${styleOfScript()};
      const snapshot = (element) => ({
        present: Boolean(element),
        tag: element?.tagName?.toLowerCase() ?? null,
        ariaLabel: element?.getAttribute('aria-label') ?? null,
        ariaPressed: element?.getAttribute('aria-pressed') ?? null,
        disabled: 'disabled' in (element ?? {}) ? Boolean(element.disabled) : null,
        placeholder: element?.getAttribute('placeholder') ?? null,
        testid: element?.getAttribute('data-testid') ?? null,
        role: element?.getAttribute('role') ?? element?.role ?? null,
        text: text(element),
        rect: rectOf(element),
        style: styleOf(element),
      });
      const actionButtonSnapshot = (button) => ({
        testid: button.getAttribute('data-testid'),
        ariaLabel: button.getAttribute('aria-label'),
        title: button.getAttribute('title'),
        disabled: Boolean(button.disabled),
        ariaPressed: button.getAttribute('aria-pressed'),
        rect: rectOf(button),
        style: styleOf(button),
      });
      const chatInput = document.querySelector('[data-testid="chat-input"]');
      const composer = document.querySelector('.aui-composer');
      const addButton = document.querySelector('button[aria-label="Add files, connectors, and more"], button[aria-label="Add files"]');
      const modelButton = document.querySelector('[data-testid="model-selector-dropdown"]');
      const sendButton = document.querySelector('button[aria-label="Send message"]');
      const transcript = document.querySelector('.aui-message-transcript');
      const messages = Array.from(document.querySelectorAll('.aui-message')).map((message, index) => {
        const buttons = Array.from(message.querySelectorAll('.aui-message-actions button')).map(actionButtonSnapshot);
        return {
          index,
          role: message.getAttribute('data-role'),
          status: message.getAttribute('data-status'),
          text: text(message),
          privacyDate: text(message.querySelector('.aui-message-action-date')),
          actionButtons: buttons,
          rect: rectOf(message),
          body: snapshot(message.querySelector('.aui-message-body')),
          rawTextPersisted: true,
        };
      });
      const allActionButtons = Array.from(document.querySelectorAll('.aui-message-actions button')).map(actionButtonSnapshot);
      const userMessages = messages.filter((message) => message.role === 'user');
      const assistantMessages = messages.filter((message) => message.role === 'assistant');
      const userActionButtons = userMessages.flatMap((message) => message.actionButtons.map((button) => button.testid || button.ariaLabel)).filter(Boolean);
      const assistantActionButtons = assistantMessages.flatMap((message) => message.actionButtons.map((button) => button.testid || button.ariaLabel)).filter(Boolean);
      const actionButtonTestids = allActionButtons.map((button) => button.testid).filter(Boolean);
      const actionButtonLabels = allActionButtons.map((button) => button.ariaLabel).filter(Boolean);
      const mermaidPreviews = Array.from(document.querySelectorAll('.aui-mermaid-preview')).map((preview, index) => ({
        index,
        renderStatus: preview.querySelector('.aui-mermaid-rendered')?.getAttribute('data-render-status') ??
          preview.querySelector('.aui-mermaid-fallback')?.getAttribute('data-render-status') ??
          null,
        renderedSvgPresent: Boolean(preview.querySelector('.aui-mermaid-rendered svg')),
        fallbackSvgPresent: Boolean(preview.querySelector('.aui-mermaid-fallback .aui-mermaid-svg')),
        rect: rectOf(preview),
        style: styleOf(preview),
      }));
      const route = location.pathname + location.search + location.hash;
      const conversationId = location.pathname.match(/^\\/chat\\/([^/?#]+)/)?.[1] ? decodeURIComponent(location.pathname.match(/^\\/chat\\/([^/?#]+)/)[1]) : null;
      return {
        label,
        url: location.href,
        route,
        conversationId,
        title: document.title,
        controls: {
          composer: snapshot(composer),
          chatInput: snapshot(chatInput),
          addButton: snapshot(addButton),
          modelButton: snapshot(modelButton),
          sendButton: snapshot(sendButton),
        },
        transcript: {
          present: Boolean(transcript),
          userMessageCount: userMessages.length,
          assistantMessageCount: assistantMessages.length,
          completedAssistantMessageCount: assistantMessages.filter((message) => message.status === 'complete').length,
          streamingAssistantMessageCount: assistantMessages.filter((message) => message.status === 'streaming').length,
          userMessageVisible: userMessages.length > 0,
          assistantMessageVisible: assistantMessages.length > 0,
          messages,
          actionButtonCount: allActionButtons.length,
          actionButtonTestids,
          actionButtonLabels,
          userActionButtons: Array.from(new Set(userActionButtons)).sort(),
          assistantActionButtons: Array.from(new Set(assistantActionButtons)).sort(),
          mermaidPreviewCount: mermaidPreviews.length,
          mermaidRenderedSvgCount: mermaidPreviews.filter((preview) => preview.renderedSvgPresent).length,
          mermaidFallbackSvgCount: mermaidPreviews.filter((preview) => preview.fallbackSvgPresent).length,
          mermaidRenderStatuses: mermaidPreviews.map((preview) => preview.renderStatus),
          privacyDates: messages.map((message) => message.privacyDate).filter(Boolean),
          privacyDateCount: messages.filter((message) => Boolean(message.privacyDate)).length,
          lastAssistantStatus: assistantMessages.at(-1)?.status ?? null,
          lastAssistantText: assistantMessages.at(-1)?.text ?? null,
        },
        workspaceSignals: {
          workspacePresent: Boolean(document.querySelector('.aui-workspace')),
          chatRoute: location.pathname.startsWith('/chat/'),
          newRoute: location.pathname === '/new',
          sidebarPresent: Boolean(document.querySelector('.aui-side-nav,.aui-mobile-sidebar-opener')),
        },
        layout: {
          workspace: snapshot(document.querySelector('.aui-workspace')),
          main: snapshot(document.querySelector('.aui-workspace-main')),
          transcript: snapshot(transcript),
          composer: snapshot(composer),
          chatInput: snapshot(chatInput),
          addButton: snapshot(addButton),
          modelButton: snapshot(modelButton),
          sendButton: snapshot(sendButton),
          mermaidPreviews,
          messages: messages.map((message) => ({
            role: message.role,
            status: message.status,
            rect: message.rect,
            actionButtons: message.actionButtons,
          })),
          actionButtons: allActionButtons,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          document: {
            width: document.documentElement.scrollWidth,
            height: document.documentElement.scrollHeight,
          },
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        },
      };
    }
  `;
}

async function waitForChatReady(cdp, sessionId) {
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `
      document.readyState === 'complete' &&
      Boolean(document.querySelector('[data-testid="chat-input"]')) &&
      Boolean(document.querySelector('.aui-workspace'))
    `);
    return result === true;
  }, 'chat workspace ready');
}

async function waitForChatDetailReady(cdp, sessionId, conversationId, expectedUserMessages, expectedAssistantMessages) {
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `
      location.pathname === ${JSON.stringify(`/chat/${conversationId}`)} &&
      Boolean(document.querySelector('[data-testid="chat-input"]')) &&
      document.querySelectorAll('.aui-message[data-role="user"]').length >= ${Number(expectedUserMessages)} &&
      document.querySelectorAll('.aui-message[data-role="assistant"]').length >= ${Number(expectedAssistantMessages)}
    `);
    return result === true;
  }, `chat detail ${conversationId} ready`);
  await sleep(500);
}

async function waitForMermaidRendered(cdp, sessionId, expectedRenderedCount) {
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `
      (() => {
        const expected = ${Number(expectedRenderedCount)};
        const renderedCount = document.querySelectorAll('.aui-mermaid-rendered svg').length;
        if (renderedCount >= expected) return true;
        const previews = Array.from(document.querySelectorAll('.aui-mermaid-preview'));
        const target = previews[Math.min(expected - 1, previews.length - 1)] ?? previews[previews.length - 1];
        target?.scrollIntoView({ block: 'center', inline: 'nearest' });
        return false;
      })()
    `);
    return result === true;
  }, `${expectedRenderedCount} rendered Mermaid diagrams`, 30000);
  await sleep(300);
}

async function writeChatEvidence(summary, sseEvents) {
  const action = {
    id: 'chat-browser-smoke',
    surface: 'chat',
    route: summary.renderedRoutes.join(','),
    action: 'run browser Chat create and follow-up smoke with SSE, DOM, detail readback, privacy readback, and responsive layout evidence, plus Mermaid rendering',
    createdAt: new Date().toISOString(),
    source: summary.source,
    runId: summary.runId,
    conversationId: summary.conversationId,
    mockStreamScenario: summary.mockStreamScenario,
    viewport: summary.viewport,
    completionRequestCount: summary.completionRequests.length,
    sseEventCount: sseEvents.length,
    domSummary: summary.domSummary,
    detailReadback: summary.detailReadback,
    privacyReadback: summary.privacyReadback,
    viewportMatrix: summary.viewportMatrix.map(({ name, width, height }) => ({ name, width, height })),
    screenshot: summary.screenshot,
    safety: {
      credentialValuesPersisted: false,
      browserProfileDataPersisted: false,
      controlledPromptOrResponseMayBePersisted: true,
      requestCredentialHeaderValuesPersisted: false,
      responseCredentialHeaderValuesPersisted: false,
      officialClaudeAi: false,
    },
    notes: 'Controlled local Chat browser smoke capture. Raw official credentials are not read or persisted.',
  };
  const dom = {
    source: summary.source,
    runId: summary.runId,
    renderedRoutes: summary.renderedRoutes,
    before: summary.domSnapshots.before,
    afterFirst: summary.domSnapshots.afterFirst,
    afterFollowup: summary.domSnapshots.afterFollowup,
    domSummary: summary.domSummary,
    detailReadback: summary.detailReadback,
    privacyReadback: summary.privacyReadback,
  };
  const layout = {
    source: summary.source,
    runId: summary.runId,
    viewport: summary.viewport,
    afterFollowup: summary.domSnapshots.afterFollowup.layout,
    layoutSummary: summary.layoutSummary,
    viewportMatrix: summary.viewportMatrix,
  };
  const notes = [
    '# chat-browser-smoke',
    '',
    '- Controlled local browser smoke for Chat `/new` to `/chat/:id` create and follow-up flows.',
    '- Starts the local mock backend, local Vite web app, and a temporary headless Chrome profile.',
    `- Uses local mock stream scenario \`${summary.mockStreamScenario}\` so Mermaid/code/table content is controlled and not official claude.ai content.`,
    '- Captures completion request body shapes, SSE event order, DOM transcript/action-bar controls, Mermaid SVG rendering, conversation detail readback, user-message privacy readback, screenshot, and the official responsive viewport matrix imported from `officialResponsiveViewportMatrix`.',
    '- The first completion must carry `create_conversation_params`; the follow-up must carry `parent_message_uuid` and omit `create_conversation_params`.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: temporary profile removed after capture and not persisted.',
    '',
  ].join('\n');
  const networkLines = summary.network.map((record) => JSON.stringify(record)).join('\n');
  const sseLines = sseEvents.map((event) => JSON.stringify(event)).join('\n');
  await Promise.all([
    writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`),
    writeFile(actionPath, `${JSON.stringify(action, null, 2)}\n`),
    writeFile(domPath, `${JSON.stringify(dom, null, 2)}\n`),
    writeFile(layoutPath, `${JSON.stringify(layout, null, 2)}\n`),
    writeFile(networkPath, networkLines ? `${networkLines}\n` : ''),
    writeFile(ssePath, sseLines ? `${sseLines}\n` : ''),
    writeFile(notesPath, notes),
  ]);
}

async function createNetworkRecorder(cdp, sessionId) {
  const requests = new Map();
  const records = [];
  const pendingBodies = new Set();
  const backendOrigin = `http://127.0.0.1:${backendPort}`;
  let context = {};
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
    requests.set(event.params.requestId, {
      requestId: event.params.requestId,
      method: request.method,
      path: `${url.pathname}${url.search}`,
      context: { ...context },
      requestHeaders: safeHeaders(request.headers ?? {}, request.method),
      requestHeaderNames: Object.keys(request.headers ?? {}).sort(),
      omittedCredentialHeaderNames: credentialHeaderNames(request.headers ?? {}),
      requestBody: parseBody(request.postData),
      requestBodyShape: summarizeBodyShape(parseBody(request.postData)),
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
    record.responseHeaderNames = Object.keys(event.params.response?.headers ?? {}).sort();
    record.omittedCredentialResponseHeaderNames = credentialHeaderNames(event.params.response?.headers ?? {});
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
    setContext(nextContext) {
      context = { ...nextContext };
    },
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

function summarizeCompletionRecord(record, index) {
  const requestBody = record.requestBody ?? {};
  const events = Array.isArray(record.responseBody?.events) ? record.responseBody.events : [];
  return {
    index: index + 1,
    phase: record.context?.phase ?? null,
    method: record.method,
    path: record.path,
    status: record.status,
    mimeType: record.mimeType,
    requestBody,
    requestBodyShape: summarizeBodyShape(requestBody),
    requestKeys: Object.keys(requestBody).sort(),
    requestKeyPresence: {
      create_conversation_params: Object.hasOwn(requestBody, 'create_conversation_params'),
      parent_message_uuid: Object.hasOwn(requestBody, 'parent_message_uuid'),
    },
    createConversationParamKeys: Object.keys(requestBody.create_conversation_params ?? {}).sort(),
    parentMessageUuid: requestBody.parent_message_uuid ?? null,
    turnMessageUuids: requestBody.turn_message_uuids ?? null,
    prompt: requestBody.prompt ?? null,
    conversationId: completionConversationId(record.path),
    sse: {
      eventTypes: events.map((event) => event.type).filter(Boolean),
      summary: summarizeSseEvents(events),
      events,
    },
  };
}

function summarizeSseEvents(events) {
  const eventTypes = events.map((event) => event.type).filter(Boolean);
  const messageStartIndex = eventTypes.indexOf('message_start');
  const firstContentIndex = eventTypes.findIndex((type) => String(type).startsWith('content_block'));
  const messageStopIndex = eventTypes.lastIndexOf('message_stop');
  return {
    count: events.length,
    eventTypes,
    messageStartIndex,
    firstContentIndex,
    messageStopIndex,
    hasMessageStart: messageStartIndex >= 0,
    hasContent: firstContentIndex >= 0,
    hasMessageStop: messageStopIndex >= 0,
    messageContentStopOrder:
      messageStartIndex >= 0 &&
      firstContentIndex > messageStartIndex &&
      messageStopIndex > firstContentIndex,
    contentDeltaCount: eventTypes.filter((type) => type === 'content_block_delta').length,
    textDeltaLength: events
      .map((event) => event.delta?.text ?? event.text ?? '')
      .filter(Boolean)
      .join('').length,
  };
}

function summarizeAllSse(completionRequests) {
  return {
    completionCount: completionRequests.length,
    totalEventCount: completionRequests.reduce((sum, record) => sum + record.sse.events.length, 0),
    perCompletion: completionRequests.map((record) => ({
      index: record.index,
      phase: record.phase,
      eventTypes: record.sse.eventTypes,
      ...record.sse.summary,
    })),
  };
}

function summarizeConversationDetail(body, status, requestPath) {
  const messages = Array.isArray(body?.chat_messages) ? body.chat_messages : [];
  const userMessages = messages.filter((message) => message?.sender === 'human' || message?.role === 'user');
  const assistantMessages = messages.filter((message) => message?.sender === 'assistant' || message?.role === 'assistant');
  const privacyMessages = messages.filter((message) => Boolean(message?.privacy));
  return {
    status,
    requestPath,
    conversationId: body?.uuid ?? body?.id ?? null,
    title: body?.name ?? body?.title ?? null,
    currentLeafMessageUuid: body?.current_leaf_message_uuid ?? null,
    messageCount: messages.length,
    userMessageCount: userMessages.length,
    assistantMessageCount: assistantMessages.length,
    lastAssistantStatus: assistantMessages.at(-1)?.status ?? null,
    userMessageUuids: userMessages.map((message) => message.uuid ?? message.id).filter(Boolean),
    assistantMessageUuids: assistantMessages.map((message) => message.uuid ?? message.id).filter(Boolean),
    parentMessageUuids: messages.map((message) => message.parent_message_uuid ?? null),
    privacyMessageCount: privacyMessages.length,
    userMessageCountWithPrivacy: userMessages.filter((message) => Boolean(message.privacy)).length,
    privacyFields: Array.from(new Set(privacyMessages.flatMap((message) => Object.keys(message.privacy ?? {})))).sort(),
    rawBodyPersisted: true,
  };
}

function summarizePrivacyReadback(detailReadback, dom) {
  return {
    detailPrivacyPresent: detailReadback.userMessageCountWithPrivacy >= 1,
    detailUserMessageCountWithPrivacy: detailReadback.userMessageCountWithPrivacy,
    detailPrivacyFields: detailReadback.privacyFields,
    domPrivacyDateCount: dom.transcript.privacyDateCount,
    domPrivacyDates: dom.transcript.privacyDates,
    present:
      detailReadback.userMessageCountWithPrivacy >= 1 &&
      dom.transcript.privacyDateCount >= 1,
  };
}

function summarizeDom(dom) {
  return {
    route: dom.route,
    conversationId: dom.conversationId,
    composerPresent: dom.controls.composer.present,
    chatInputPresent: dom.controls.chatInput.present,
    sendButtonPresent: dom.controls.sendButton.present,
    userMessageCount: dom.transcript.userMessageCount,
    assistantMessageCount: dom.transcript.assistantMessageCount,
    completedAssistantMessageCount: dom.transcript.completedAssistantMessageCount,
    actionButtonCount: dom.transcript.actionButtonCount,
    actionButtonTestids: dom.transcript.actionButtonTestids,
    actionButtonLabels: dom.transcript.actionButtonLabels,
    userActionButtons: dom.transcript.userActionButtons,
    assistantActionButtons: dom.transcript.assistantActionButtons,
    mermaidPreviewCount: dom.transcript.mermaidPreviewCount,
    mermaidRenderedSvgCount: dom.transcript.mermaidRenderedSvgCount,
    mermaidFallbackSvgCount: dom.transcript.mermaidFallbackSvgCount,
    mermaidRenderStatuses: dom.transcript.mermaidRenderStatuses,
    privacyDateCount: dom.transcript.privacyDateCount,
    lastAssistantStatus: dom.transcript.lastAssistantStatus,
    horizontalOverflow: dom.layout.horizontalOverflow,
  };
}

function summarizeLayout(dom, viewportMatrix) {
  return {
    viewport: dom.layout.viewport,
    horizontalOverflow: dom.layout.horizontalOverflow,
    workspace: dom.layout.workspace,
    main: dom.layout.main,
    transcript: dom.layout.transcript,
    composer: dom.layout.composer,
    chatInput: dom.layout.chatInput,
    actionButtonCount: dom.layout.actionButtons.length,
    viewportMatrix: viewportMatrix.map((entry) => ({
      name: entry.name,
      width: entry.width,
      height: entry.height,
      route: entry.route,
      horizontalOverflow: entry.layout.horizontalOverflow,
      userMessageCount: entry.transcript.userMessageCount,
      assistantMessageCount: entry.transcript.assistantMessageCount,
      actionButtonCount: entry.transcript.actionButtonCount,
      composerPresent: entry.controls.composerPresent,
      chatInputPresent: entry.controls.chatInputPresent,
    })),
  };
}

async function getJson(url) {
  const response = await fetch(url, { headers: safeJsonHeaders() });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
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
  const origin = findValue('origin');
  const referer = findValue('referer');
  const allowOrigin = findValue('access-control-allow-origin');
  const deviceId = findValue('anthropic-device-id');
  const anonymousId = findValue('anthropic-anonymous-id');

  if (accept !== undefined) output.Accept = accept;
  if (contentType !== undefined || method === 'POST') output['Content-Type'] = contentType ?? 'application/json';
  if (platform !== undefined) output['anthropic-client-platform'] = platform;
  if (clientSha !== undefined) output['anthropic-client-sha'] = clientSha;
  if (clientVersion !== undefined) output['anthropic-client-version'] = clientVersion;
  if (origin !== undefined && isLocalhostOrigin(origin)) output.Origin = origin;
  if (referer !== undefined && isLocalhostOrigin(referer)) output.Referer = referer;
  if (allowOrigin !== undefined && isLocalhostOrigin(allowOrigin)) output['Access-Control-Allow-Origin'] = allowOrigin;
  if (deviceId !== undefined) output['anthropic-device-id'] = '[redacted-credential]';
  if (anonymousId !== undefined) output['anthropic-anonymous-id'] = '[redacted-credential]';
  return output;
}

function isLocalhostOrigin(value) {
  return /^http:\/\/127\.0\.0\.1:\d+(?:\/|$)/.test(String(value));
}

function credentialHeaderNames(headers) {
  const credentialNames = new Set([
    'authorization',
    'cookie',
    'proxy-authorization',
    'set-cookie',
    'x-csrf-token',
    'x-xsrf-token',
    'anthropic-device-id',
    'anthropic-anonymous-id',
    'x-activity-session-id',
  ]);
  return Object.keys(headers ?? {})
    .filter((key) => credentialNames.has(key.toLowerCase()))
    .sort();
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

function completionConversationId(pathname) {
  const match = String(pathname ?? '').match(/\/chat_conversations\/([^/]+)\/completion$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function conversationIdFromRoute(route) {
  const match = String(route ?? '').match(/^\/chat\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function detailApiPath(conversationId) {
  return `/api/organizations/${encodeURIComponent(organizationId)}/chat_conversations/${encodeURIComponent(conversationId)}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
}

async function captureCdpScreenshot(cdp, sessionId, targetPath) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true }, sessionId);
  await writeFile(targetPath, Buffer.from(data, 'base64'));
}

async function setViewport(cdp, sessionId, targetViewport) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: targetViewport.width,
    height: targetViewport.height,
    deviceScaleFactor: 1,
    mobile: targetViewport.width <= 520,
  }, sessionId);
}

async function navigateAndWait(cdp, sessionId, url, selector) {
  await cdp.send('Page.navigate', { url }, sessionId);
  await waitFor(async () => {
    const result = await evaluate(cdp, sessionId, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`);
    return result === true;
  }, `selector ${selector} after navigating to ${url}`);
  await sleep(500);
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
    if (message.includes('Runtime.evaluate')) {
      throw new Error(`${message}: ${compactExpressionForLog(expression)}`);
    }
    throw error;
  }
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
      display: style.display,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
      opacity: style.opacity,
      padding: style.padding,
    };
  }`;
}

function compactExpressionForLog(expression) {
  return expression.replace(/\s+/g, ' ').trim().slice(0, 360);
}

function escapeForTemplate(value) {
  return String(value).replace(/[`\\]/g, '\\$&').replace(/\$\{/g, '$\\{');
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

async function waitForChromeBrowserWebSocket(chrome) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (chrome?.spawnError) {
      throw new Error(`Chrome failed to start: ${chrome.spawnError.message}`);
    }
    if (chrome?.exitCode !== null || chrome?.signalCode) {
      throw new Error(`Chrome exited before CDP became available on port ${cdpPort}; output=${chrome?.recentOutput || 'none'}`);
    }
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
  throw new Error(`Chrome browser debugging target on port ${cdpPort} did not become available; output=${chrome?.recentOutput || 'none'}`);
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

function startBackend() {
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  return withSpawnError(spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(backendPort),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: mockStreamScenario,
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
    '--disable-dev-shm-usage',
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

async function waitForHttp(url, timeoutMs, child) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child?.spawnError) throw child.spawnError;
    if (child && (child.exitCode !== null || child.signalCode)) {
      throw new Error(`Process exited while waiting for ${url}; exitCode=${child.exitCode}; signal=${child.signalCode ?? 'none'}; output=${child.recentOutput || 'none'}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`Timed out waiting for ${url}; output=${child?.recentOutput || 'none'}`);
}

async function waitFor(predicate, label, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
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

async function killProcessTree(child) {
  if (!child?.pid) return;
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
    await killCurrentChromeChatSmokeProcesses();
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

function killCurrentChromeChatSmokeProcesses() {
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

function chatUrl(route) {
  return `http://127.0.0.1:${webPort}${route}`;
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replaceAll(path.sep, '/');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
