import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultOfficialToolManifest } from '../projects/claude-protocol/src/official.ts';
import { attachmentCreateRequestBody, chatCompletionRequestBody, officialEvidenceCompletionHeaders } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.ATTACHMENT_EVIDENCE_PORT ?? 8970);
const storePath = path.join(workspace, '.tmp', `attachment-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureAttachmentFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureAttachmentFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const conversationId = `evidence-attachment-${Date.now().toString(36)}`;
  const sourceText = 'Controlled attachment evidence body.\nLine two is preserved.';
  const createPath = `/api/organizations/${organizationId}/attachments`;
  const createRequest = attachmentCreateRequestBody({
    name: 'controlled-attachment.txt',
    mimeType: 'text/plain',
    size: Buffer.byteLength(sourceText, 'utf8'),
    contentText: sourceText,
  });
  const createResponse = await postJson(`${baseUrl}${createPath}`, createRequest);
  const attachment = createResponse.body?.attachment;
  if (!attachment?.id) throw new Error(`Attachment create failed: ${JSON.stringify(createResponse)}`);
  const unsupportedCreateRequest = { ...createRequest, unsupportedFieldProbe: true };
  const unsupportedCreate = await postJson(`${baseUrl}${createPath}`, unsupportedCreateRequest);
  const missingNameRequest = {
    mimeType: 'text/plain',
    size: Buffer.byteLength(sourceText, 'utf8'),
    contentText: sourceText,
  };
  const missingName = await postJson(`${baseUrl}${createPath}`, missingNameRequest);
  const malformedContentRequest = {
    name: 'controlled-attachment.txt',
    mimeType: 'text/plain',
    size: Buffer.byteLength(sourceText, 'utf8'),
    contentText: { text: sourceText },
  };
  const malformedContent = await postJson(`${baseUrl}${createPath}`, malformedContentRequest);

  const completionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}/completion`;
  const completionRequest = completionBody([toCompletionAttachment(attachment)]);
  const completion = await postText(`${baseUrl}${completionPath}`, completionRequest);
  const sseEvents = parseSse(completion.text);
  const detailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const detail = await getJson(`${baseUrl}${detailPath}`);
  const downloadPath = `/api/organizations/${organizationId}/attachments/${encodeURIComponent(attachment.id)}/download`;
  const download = await getJson(`${baseUrl}${downloadPath}`);
  const listPath = `/api/organizations/${organizationId}/attachments`;
  const list = await getJson(`${baseUrl}${listPath}`);

  await writeActionEvidence('chat-attachment', {
    actionNotes: 'Controlled local attachment lifecycle capture.',
    notes: evidenceNotes(completion.status, sseEvents, attachment, [
      unsupportedCreate.status,
      missingName.status,
      malformedContent.status,
    ]),
    network: [
      {
        step: 1,
        method: 'POST',
        path: createPath,
        status: createResponse.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: createRequest,
        responseBody: createResponse.body,
      },
      {
        step: 2,
        method: 'POST',
        path: createPath,
        status: unsupportedCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unsupportedCreateRequest,
        responseBody: unsupportedCreate.body,
      },
      {
        step: 3,
        method: 'POST',
        path: createPath,
        status: missingName.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: missingNameRequest,
        responseBody: missingName.body,
      },
      {
        step: 4,
        method: 'POST',
        path: createPath,
        status: malformedContent.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedContentRequest,
        responseBody: malformedContent.body,
      },
      {
        step: 5,
        method: 'POST',
        path: completionPath,
        status: completion.status,
        mimeType: completion.contentType,
        requestHeaders: safeCompletionHeaders(),
        requestBody: completionRequest,
        responseBody: {
          eventCount: sseEvents.length,
          eventTypes: sseEvents.map((event) => event.type),
        },
      },
      {
        step: 6,
        method: 'GET',
        path: detailPath,
        status: detail.status,
        responseBody: detail.body,
      },
      {
        step: 7,
        method: 'GET',
        path: downloadPath,
        status: download.status,
        responseBody: download.body,
      },
      {
        step: 8,
        method: 'GET',
        path: listPath,
        status: list.status,
        responseBody: list.body,
      },
    ],
    sse: sseEvents,
    dom: {
      expectedComposerChip: {
        name: attachment.name,
        label: `${formatBytes(attachment.size)} · ${attachment.encoding}`,
        removeAction: true,
      },
      expectedTranscriptFileCard: {
        name: attachment.name,
        downloadAction: true,
      },
      detailAttachmentIds: detail.body?.chat_messages?.flatMap((message) => message.attachments?.map((item) => item.id) ?? []) ?? [],
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, composerChipMaxWidth: 414, transcriptCardMaxWidth: 414 },
        { width: 1280, height: 720, composerChipMaxWidth: 414, transcriptCardMaxWidth: 414 },
        { width: 900, height: 1100, composerChipMaxWidth: 414, transcriptCardMaxWidth: 414 },
        { width: 390, height: 844, composerChipMaxWidth: 342, transcriptCardMaxWidth: 342 },
      ],
    },
  });

  return {
    actionId: 'chat-attachment',
    attachmentId: attachment.id,
    eventTypes: sseEvents.map((event) => event.type),
    detailStatus: detail.status,
    downloadStatus: download.status,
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
    'chat',
    '--route',
    '/new',
    '--action',
    'upload controlled file and send chat',
    '--source',
    'local-controlled-attachment',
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

function completionBody(attachments) {
  return chatCompletionRequestBody({
    prompt: 'Controlled attachment chat prompt.',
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
    attachments,
    files: [],
    sync_sources: [],
    rendering_mode: 'messages',
    create_conversation_params: {
      name: 'attachment evidence',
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

function toCompletionAttachment(attachment) {
  return {
    id: attachment.id,
    name: attachment.name,
    mimeType: attachment.mimeType,
    size: attachment.size,
    encoding: attachment.encoding,
    contentPreview: attachment.contentPreview,
    contentDigest: attachment.contentDigest,
  };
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

function evidenceNotes(status, sseEvents, attachment, validationStatuses) {
  return [
    '# chat-attachment',
    '',
    `- Completion status: ${status}`,
    `- Attachment id: ${attachment.id}`,
    `- SSE events: ${sseEvents.map((event) => event.type).join(', ')}`,
    `- Validation statuses: ${validationStatuses.join(', ')} for unsupported create field, missing name, and malformed contentText.`,
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Attachment content is controlled local text evidence.',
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

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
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

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
