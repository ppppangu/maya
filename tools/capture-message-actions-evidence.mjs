import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultOfficialToolManifest } from '../projects/claude-protocol/src/official.ts';
import { chatCompletionRequestBody, messageUpdateRequestBody, officialEvidenceCompletionHeaders } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.MESSAGE_ACTIONS_EVIDENCE_PORT ?? 8973);
const storePath = path.join(workspace, '.tmp', `message-actions-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureMessageActionsFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureMessageActionsFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const retryConversationId = `evidence-message-actions-${Date.now().toString(36)}`;
  const retryCompletionPath = `/api/organizations/${organizationId}/chat_conversations/${retryConversationId}/completion`;
  const retryCompletionRequest = completionBody('retry_version');
  const retryCompletion = await postText(`${baseUrl}${retryCompletionPath}`, retryCompletionRequest);
  const sseEvents = parseSse(retryCompletion.text);
  const retryDetailPath = `/api/organizations/${organizationId}/chat_conversations/${retryConversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const retryDetail = await getJson(`${baseUrl}${retryDetailPath}`);

  const conversationId = 'conv-welcome';
  const assistantMessageId = 'asst-welcome';
  const detailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const messagePath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}/messages/${assistantMessageId}`;
  const detailBefore = await getJson(`${baseUrl}${detailPath}`);
  const readAloudAt = new Date('2026-06-20T00:00:00.000Z').toISOString();
  const messageUpdateRequest = messageUpdateRequestBody({
    feedback: 'positive',
    readAloudAt,
    activeVersionIndex: 1,
  });
  const messageUpdate = await patchJson(`${baseUrl}${messagePath}`, messageUpdateRequest);
  const detailAfter = await getJson(`${baseUrl}${detailPath}`);
  const feedbackClearRequest = messageUpdateRequestBody({ feedback: null });
  const feedbackClear = await patchJson(`${baseUrl}${messagePath}`, feedbackClearRequest);
  const assistantBefore = detailBefore.body?.chat_messages?.find((message) => message.uuid === assistantMessageId);
  const assistantAfter = detailAfter.body?.chat_messages?.find((message) => message.uuid === assistantMessageId);

  await writeActionEvidence('chat-message-actions', {
    actionNotes: 'Controlled local message action capture for copy/read aloud/feedback/edit/retry/version state.',
    notes: evidenceNotes({
      retryStatus: retryCompletion.status,
      sseEvents,
      assistantMessageId,
      readAloudAt,
      versionCount: assistantAfter?.versions?.length ?? 0,
    }),
    network: [
      {
        step: 1,
        method: 'POST',
        path: retryCompletionPath,
        status: retryCompletion.status,
        mimeType: retryCompletion.contentType,
        requestHeaders: safeCompletionHeaders(),
        requestBody: retryCompletionRequest,
        responseBody: {
          eventCount: sseEvents.length,
          eventTypes: sseEvents.map((event) => event.type),
        },
      },
      {
        step: 2,
        method: 'GET',
        path: retryDetailPath,
        status: retryDetail.status,
        responseBody: retryDetail.body,
      },
      {
        step: 3,
        method: 'GET',
        path: detailPath,
        status: detailBefore.status,
        responseBody: detailBefore.body,
      },
      {
        step: 4,
        method: 'PATCH',
        path: messagePath,
        status: messageUpdate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: messageUpdateRequest,
        responseBody: messageUpdate.body,
      },
      {
        step: 5,
        method: 'GET',
        path: detailPath,
        status: detailAfter.status,
        responseBody: detailAfter.body,
      },
      {
        step: 6,
        method: 'PATCH',
        path: messagePath,
        status: feedbackClear.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: feedbackClearRequest,
        responseBody: feedbackClear.body,
      },
    ],
    sse: sseEvents,
    dom: {
      actionBars: {
        user: {
          ariaLabel: 'Message actions',
          buttons: [
            { ariaLabel: 'Retry', title: 'Retry', icon: 'RotateCcw', network: false, expectedFocusTarget: 'composer' },
            { ariaLabel: 'Edit', title: 'Edit', icon: 'PenLine', network: false, expectedFocusTarget: 'composer' },
            { ariaLabel: 'Copy', title: 'Copy', icon: 'Copy', network: false, receiptLabel: 'Copied' },
          ],
        },
        assistant: {
          ariaLabel: 'Message actions',
          buttons: [
            { ariaLabel: 'Copy', title: 'Copy', icon: 'Copy', network: false, receiptLabel: 'Copied' },
            { ariaLabel: 'Read aloud', title: 'Read aloud', icon: 'Volume2', network: true, ariaPressedAfterAction: true },
            { ariaLabel: 'Give positive feedback', title: 'Give positive feedback', icon: 'ThumbsUp', network: true, ariaPressedAfterAction: true },
            { ariaLabel: 'Give negative feedback', title: 'Give negative feedback', icon: 'ThumbsDown', network: true, ariaPressedAfterAction: false },
            { ariaLabel: 'Retry', title: 'Retry', icon: 'RotateCcw', network: false, expectedFocusTarget: 'composer' },
          ],
        },
      },
      versionControls: {
        ariaLabel: 'Message versions',
        showMoreLabel: 'Show message version details',
        currentVersionLabel: 'Current message version',
        before: {
          activeVersionIndex: assistantBefore?.active_version_index ?? 0,
          versionCount: assistantBefore?.versions?.length ?? 0,
        },
        after: {
          activeVersionIndex: assistantAfter?.active_version_index ?? 0,
          versionCount: assistantAfter?.versions?.length ?? 0,
          currentText: textFromOfficialMessage(assistantAfter),
        },
      },
      persistedState: {
        feedback: assistantAfter?.feedback,
        readAloudAt: assistantAfter?.read_aloud_at,
        detailReloadPreservesActionState: assistantAfter?.feedback === 'positive' && assistantAfter?.read_aloud_at === readAloudAt,
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, actionButtonSize: 28, actionBarGap: 4, transcriptMaxWidth: 820 },
        { width: 1280, height: 720, actionButtonSize: 28, actionBarGap: 4, transcriptMaxWidth: 820 },
        { width: 900, height: 1100, actionButtonSize: 28, actionBarGap: 4, transcriptMaxWidth: 740 },
        { width: 390, height: 844, actionButtonSize: 28, actionBarGap: 4, transcriptMaxWidth: 342 },
      ],
    },
  });

  return {
    actionId: 'chat-message-actions',
    retryEventTypes: sseEvents.map((event) => event.type),
    assistantMessageId,
    versionCount: assistantAfter?.versions?.length ?? 0,
    activeVersionIndex: assistantAfter?.active_version_index,
  };
}

async function startBackend({ port, storePath }) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const child = spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(port),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: 'retry_version',
      ASSISTANT_STORE_PATH: storePath,
      SILICONFLOW_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const logs = [];
  child.stdout.on('data', (chunk) => logs.push(String(chunk).trim()));
  child.stderr.on('data', (chunk) => logs.push(String(chunk).trim()));
  await waitForHealth(port, logs);
  return child;
}

async function writeActionEvidence(actionId, payload) {
  const child = spawn(process.execPath, [
    path.join(workspace, 'tools', 'create-action-evidence.mjs'),
    '--id',
    actionId,
    '--surface',
    'chat',
    '--route',
    '/chat/:id',
    '--action',
    'copy read aloud feedback edit retry and version message actions',
    '--source',
    'local-controlled-message-actions',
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

function completionBody(scenario) {
  return chatCompletionRequestBody({
    prompt: `Controlled evidence prompt for ${scenario}.`,
    timezone: 'Asia/Shanghai',
    locale: 'zh-CN',
    model: 'claude-opus-4-8',
    effort: 'max',
    thinking_mode: 'off',
    tools: defaultOfficialToolManifest.map((tool) => JSON.parse(JSON.stringify(tool))),
    turn_message_uuids: {
      human_message_uuid: crypto.randomUUID(),
      assistant_message_uuid: crypto.randomUUID(),
    },
    attachments: [],
    files: [],
    sync_sources: [],
    rendering_mode: 'messages',
    create_conversation_params: {
      name: `evidence ${scenario}`,
      model: 'claude-opus-4-8',
      include_conversation_preferences: true,
      paprika_mode: null,
      compass_mode: null,
      tool_search_mode: 'off',
      is_temporary: false,
      enabled_imagine: false,
    },
  });
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function safeCompletionHeaders() {
  return officialEvidenceCompletionHeaders();
}

function evidenceNotes({ retryStatus, sseEvents, assistantMessageId, readAloudAt, versionCount }) {
  return [
    '# chat-message-actions',
    '',
    `- Retry-style completion status: ${retryStatus}`,
    `- SSE events: ${sseEvents.map((event) => event.type).join(', ')}`,
    `- Versioned assistant message id: ${assistantMessageId}`,
    `- Read aloud timestamp: ${readAloudAt}`,
    `- Version count observed after reload: ${versionCount}`,
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Message action payloads and responses are controlled local evidence.',
  ].join('\n');
}

async function getJson(url) {
  const response = await fetch(url);
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function patchJson(url, body) {
  const response = await fetch(url, {
    method: 'PATCH',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function postText(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: safeCompletionHeaders(),
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    text: await response.text(),
  };
}

function parseSse(raw) {
  return raw
    .split(/\r?\n\r?\n/)
    .map((block) => block.split(/\r?\n/).find((line) => line.startsWith('data:')))
    .filter(Boolean)
    .map((line) => parseJson(line.slice(5).trim()))
    .filter(Boolean);
}

function textFromOfficialMessage(message) {
  if (!message) return '';
  if (typeof message.text === 'string') return message.text;
  return (message.content ?? [])
    .filter((part) => !part.type || part.type === 'text')
    .map((part) => part.text ?? '')
    .join('');
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

async function waitForHealth(port, logs) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`backend did not become healthy on ${port}: ${logs.join('\n')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
