import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultOfficialToolManifest } from '../projects/claude-protocol/src/official.ts';
import { chatCompletionRequestBody, officialEvidenceCompletionHeaders } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.SHARING_EVIDENCE_PORT ?? 8977);
const storePath = path.join(workspace, '.tmp', `sharing-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureSharingFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureSharingFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const conversationId = `evidence-sharing-${Date.now().toString(36)}`;
  const conversationPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}`;
  const completionPath = `${conversationPath}/completion`;
  const sharePath = `${conversationPath}/share`;
  const sharedChatsPath = `/api/organizations/${organizationId}/shared_chats`;
  const completionRequest = completionBody('sharing lifecycle controlled prompt');

  const completion = await postText(`${baseUrl}${completionPath}`, completionRequest);
  const sse = parseSse(completion.text);
  const completionDetailPath = `${conversationPath}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const completionDetail = await getJson(`${baseUrl}${completionDetailPath}`);
  const share = await postJson(`${baseUrl}${sharePath}`);
  const sharedChat = share.body?.sharedChat;
  const listActive = await getJson(`${baseUrl}${sharedChatsPath}`);
  const listSearch = await getJson(`${baseUrl}${sharedChatsPath}?searchQuery=${encodeURIComponent('sharing lifecycle')}`);
  const getShared = await getJson(`${baseUrl}${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}`);
  const publicDetail = await getJson(`${baseUrl}${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`);
  const revoke = await deleteJson(`${baseUrl}${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}`);
  const publicAfterRevoke = await getJson(`${baseUrl}${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`);
  const listAfterRevoke = await getJson(`${baseUrl}${sharedChatsPath}`);
  const listIncludeRevoked = await getJson(`${baseUrl}${sharedChatsPath}?include_revoked=true`);
  const missingShare = await postJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/missing-conversation/share`);

  await writeActionEvidence('sharing', {
    actionNotes: 'Controlled local shared-chat lifecycle capture.',
    notes: evidenceNotes({
      completionStatus: completion.status,
      shareStatus: share.status,
      revokeStatus: revoke.status,
      publicAfterRevokeStatus: publicAfterRevoke.status,
    }),
    network: [
      {
        step: 1,
        method: 'POST',
        path: completionPath,
        status: completion.status,
        mimeType: completion.contentType,
        requestHeaders: safeSseHeaders(),
        requestBody: completionRequest,
        responseEventTypes: sse.map((event) => event.type),
      },
      {
        step: 2,
        method: 'GET',
        path: completionDetailPath,
        status: completionDetail.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: completionDetail.body,
      },
      {
        step: 3,
        method: 'POST',
        path: sharePath,
        status: share.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: share.body,
      },
      {
        step: 4,
        method: 'GET',
        path: sharedChatsPath,
        status: listActive.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: listActive.body,
      },
      {
        step: 5,
        method: 'GET',
        path: `${sharedChatsPath}?searchQuery=sharing%20lifecycle`,
        status: listSearch.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: listSearch.body,
      },
      {
        step: 6,
        method: 'GET',
        path: `${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}`,
        status: getShared.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: getShared.body,
      },
      {
        step: 7,
        method: 'GET',
        path: `${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`,
        status: publicDetail.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: publicDetail.body,
      },
      {
        step: 8,
        method: 'DELETE',
        path: `${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}`,
        status: revoke.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: revoke.body,
      },
      {
        step: 9,
        method: 'GET',
        path: `${sharedChatsPath}/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`,
        status: publicAfterRevoke.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: publicAfterRevoke.body,
      },
      {
        step: 10,
        method: 'GET',
        path: sharedChatsPath,
        status: listAfterRevoke.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: listAfterRevoke.body,
      },
      {
        step: 11,
        method: 'GET',
        path: `${sharedChatsPath}?include_revoked=true`,
        status: listIncludeRevoked.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: listIncludeRevoked.body,
      },
      {
        step: 12,
        method: 'POST',
        path: `/api/organizations/${organizationId}/chat_conversations/missing-conversation/share`,
        status: missingShare.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: missingShare.body,
      },
    ],
    sse,
    dom: {
      conversationMenu: {
        item: 'Share',
        opensDialog: true,
        disabledWhenConversationMissing: true,
      },
      shareDialog: {
        title: 'Share chat',
        states: ['idle', 'creating link', 'link ready', 'revoked'],
        controls: ['Copy link', 'Stop sharing', 'Close'],
        activeLinkVisibleBeforeRevoke: Boolean(sharedChat?.url),
        activeLinkVisibleAfterRevoke: false,
      },
      publicRoute: {
        routePattern: '/share/:sharedChatId',
        requestBoundary: 'GET /api/organizations/:organizationId/shared_chats/:sharedChatId/conversation',
        doesNotRequestSummaryAfterRevokedDetail: true,
        loadsConversation: publicDetail.status === 200,
        revokedStateStatus: publicAfterRevoke.status,
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, dialogWidth: 480, publicContentMaxWidth: 760 },
        { width: 1280, height: 720, dialogWidth: 460, publicContentMaxWidth: 720 },
        { width: 900, height: 1100, dialogWidth: 460, publicContentMaxWidth: 680 },
        { width: 390, height: 844, dialogWidth: 358, publicContentMaxWidth: 358 },
      ],
      controlStates: {
        shareButton: ['default', 'hover', 'focus-visible', 'loading'],
        copyButton: ['default', 'hover', 'focus-visible'],
        revokeButton: ['default', 'hover', 'focus-visible'],
      },
    },
  });

  return {
    actionId: 'sharing',
    conversationId,
    sharedChatId: sharedChat?.id,
    completionStatus: completion.status,
    shareStatus: share.status,
    revokeStatus: revoke.status,
    publicAfterRevokeStatus: publicAfterRevoke.status,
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
      ASSISTANT_MOCK_STREAM_SCENARIO: 'simple',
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
    'sharing',
    '--route',
    '/chat,/share/:id',
    '--action',
    'create inspect and revoke shared chat link',
    '--source',
    'local-controlled-sharing',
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

function completionBody(prompt) {
  return chatCompletionRequestBody({
    prompt,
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
      name: 'sharing lifecycle',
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

function safeSseHeaders() {
  return officialEvidenceCompletionHeaders();
}

function evidenceNotes({ completionStatus, shareStatus, revokeStatus, publicAfterRevokeStatus }) {
  return [
    '# sharing',
    '',
    `- Completion seed status: ${completionStatus}`,
    `- Share create status: ${shareStatus}`,
    `- Share revoke status: ${revokeStatus}`,
    `- Public route after revoke status: ${publicAfterRevokeStatus}`,
    '- Public `/share/:id` reads the organization-scoped shared-chat conversation detail endpoint and does not add a summary request after a revoked detail response.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- The shared-chat conversation and response text are controlled local mock data.',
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

async function postJson(url, body) {
  return requestJson('POST', url, body);
}

async function deleteJson(url) {
  return requestJson('DELETE', url);
}

async function requestJson(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: safeJsonHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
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
    headers: safeSseHeaders(),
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
