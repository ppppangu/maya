import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chatMockCreateConversationOptionsForScenario,
  chatMockExpectedCardsForScenario,
  chatMockScenarioEvidenceMap,
  defaultOfficialToolManifest,
} from '../projects/claude-protocol/src/official.ts';
import { chatCompletionRequestBody, officialEvidenceCompletionHeaders } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const scenarioMap = chatMockScenarioEvidenceMap;

const requestedScenarios = process.argv.slice(2).filter((item) => !item.startsWith('--'));
const scenarios = requestedScenarios.length ? requestedScenarios : Object.keys(scenarioMap);
const results = [];

for (let index = 0; index < scenarios.length; index += 1) {
  const scenario = scenarios[index];
  const actionId = scenarioMap[scenario];
  if (!actionId) throw new Error(`Unsupported mock evidence scenario: ${scenario}`);

  const port = 8960 + index;
  const storePath = path.join(workspace, '.tmp', `mock-evidence-${scenario}-${Date.now().toString(36)}.json`);
  const backend = await startBackend({ port, scenario, storePath });

  try {
    results.push(await captureScenario({ port, scenario, actionId }));
  } finally {
    backend.kill();
    await rm(storePath, { force: true });
  }
}

console.log(JSON.stringify({ ok: true, results }, null, 2));

async function captureScenario({ port, scenario, actionId }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const conversationId = `evidence-${scenario}-${Date.now().toString(36)}`;
  const completionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}/completion`;
  const completionRequest = completionBody(scenario);
  const completion = await postText(`${baseUrl}${completionPath}`, completionRequest);
  const sseEvents = parseSse(completion.text);
  const detailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const detail = await getJson(`${baseUrl}${detailPath}`);
  const artifactsPath = `/api/organizations/${organizationId}/artifacts`;
  const expectedCards = chatMockExpectedCardsForScenario(scenario);
  const artifacts = expectedCards.artifact ? await getJson(`${baseUrl}${artifactsPath}`) : undefined;

  await writeActionEvidence(actionId, {
    actionNotes: `Controlled local mock capture for ${scenario}.`,
    notes: evidenceNotes(scenario, completion.status, sseEvents),
    network: [
      {
        step: 1,
        method: 'POST',
        path: completionPath,
        status: completion.status,
        mimeType: completion.contentType,
        requestHeaders: safeOfficialHeaders(),
        requestBody: completionRequest,
        responseHeaders: completion.responseHeaders,
        responseBody: {
          eventCount: sseEvents.length,
          eventTypes: sseEvents.map((event) => event.type),
        },
      },
      {
        step: 2,
        method: 'GET',
        path: detailPath,
        status: detail.status,
        responseBody: detail.body,
      },
      ...(artifacts
        ? [
            {
              step: 3,
              method: 'GET',
              path: artifactsPath,
              status: artifacts.status,
              responseBody: artifacts.body,
            },
          ]
        : []),
    ],
    sse: sseEvents,
    dom: {
      expectedTranscript: transcriptDomSummary(scenario, detail.body),
      officialBlocksObserved: detail.body?.chat_messages?.flatMap((message) => message.content?.map((part) => part.type) ?? []) ?? [],
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, transcriptMaxWidth: 820, messageMaxWidth: 720 },
        { width: 1280, height: 720, transcriptMaxWidth: 820, messageMaxWidth: 720 },
        { width: 900, height: 1100, transcriptMaxWidth: 740, messageMaxWidth: 720 },
        { width: 390, height: 844, transcriptMaxWidth: 342, messageMaxWidth: 342 },
      ],
      expectedCards,
    },
  });

  return {
    scenario,
    actionId,
    eventTypes: sseEvents.map((event) => event.type),
    detailStatus: detail.status,
  };
}

async function startBackend({ port, scenario, storePath }) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const child = spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(port),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: scenario,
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
    actionId,
    '--source',
    'local-controlled-mock',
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
  const mockOptions = chatMockCreateConversationOptionsForScenario(scenario);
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
      tool_search_mode: mockOptions.tool_search_mode,
      is_temporary: false,
      enabled_imagine: mockOptions.enabled_imagine,
    },
  });
}

function safeOfficialHeaders() {
  return officialEvidenceCompletionHeaders();
}

function transcriptDomSummary(scenario, detail) {
  const assistantMessage = detail?.chat_messages?.find((message) => message.sender === 'assistant');
  return {
    scenario,
    messageStatus: assistantMessage?.status ?? 'complete',
    contentText: assistantMessage?.text ?? '',
    toolCards: officialMessageTools(assistantMessage).length,
    artifactCards: officialMessageArtifacts(assistantMessage).length,
    choiceCard: Boolean(officialMessageInteraction(assistantMessage)),
    markdownBlocks: markdownBlockSummary(assistantMessage?.text ?? ''),
    messageLimit: Boolean(assistantMessage?.message_limit),
    stopReason: assistantMessage?.stop_reason ?? null,
  };
}

function markdownBlockSummary(content) {
  return {
    mermaidFence: content.includes('```mermaid'),
    codeFence: /```[A-Za-z0-9_-]+/.test(content),
    table: /\|[^\n]+\|\n\|\s*:?-{3,}/.test(content),
  };
}

function evidenceNotes(scenario, status, sseEvents) {
  return [
    `# ${scenario}`,
    '',
    `- Completion status: ${status}`,
    `- SSE events: ${sseEvents.map((event) => event.type).join(', ')}`,
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Prompt and responses are controlled local mock data.',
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

async function postText(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: safeOfficialHeaders(),
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    responseHeaders: safeResponseHeaders(response.headers),
    text: await response.text(),
  };
}

function safeResponseHeaders(headers) {
  return Object.fromEntries(
    [...headers.entries()]
      .filter(([name]) => !['authorization', 'cookie', 'proxy-authorization', 'set-cookie', 'x-csrf-token', 'x-session-token', 'x-xsrf-token'].includes(name.toLowerCase()))
      .sort(([left], [right]) => left.localeCompare(right)),
  );
}

function parseSse(raw) {
  return raw
    .split(/\r?\n\r?\n/)
    .map((block) => block.split(/\r?\n/).find((line) => line.startsWith('data:')))
    .filter(Boolean)
    .map((line) => parseJson(line.slice(5).trim()))
    .filter(Boolean);
}

function officialMessageTools(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_tools) && message.stream_tools.length) return message.stream_tools;
  return (message.content ?? []).map((part) => part.tool_use).filter(Boolean);
}

function officialMessageArtifacts(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_artifacts) && message.stream_artifacts.length) return message.stream_artifacts;
  return (message.content ?? []).map((part) => part.artifact).filter(Boolean);
}

function officialMessageInteraction(message) {
  if (!message) return undefined;
  return message.stream_interaction ?? (message.content ?? []).map((part) => part.interaction).find(Boolean);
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
