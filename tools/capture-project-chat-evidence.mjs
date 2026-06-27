import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultOfficialProjectToolManifest } from '../projects/claude-protocol/src/official.ts';
import { chatCompletionRequestBody, officialEvidenceCompletionHeaders, projectDocumentCreateRequestBody, projectSyncTriggerRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.PROJECT_CHAT_EVIDENCE_PORT ?? 8974);
const storePath = path.join(workspace, '.tmp', `project-chat-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureProjectChatFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureProjectChatFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const projectId = 'proj-evidence-review';
  const conversationId = `evidence-project-chat-${Date.now().toString(36)}`;
  const projectPath = `/api/organizations/${organizationId}/projects/${projectId}`;
  const projectDocumentCreatePath = `${projectPath}/docs`;
  const projectDocumentCreateRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled project chat knowledge',
    content: 'Controlled local project context for project chat lifecycle evidence.',
  });
  const projectDocumentCreate = await postJson(`${baseUrl}${projectDocumentCreatePath}`, projectDocumentCreateRequest);
  const projectFanoutPaths = [
    projectPath,
    `${projectPath}/accounts`,
    `${projectPath}/permissions`,
    `${projectPath}/roles`,
    `/api/organizations/${organizationId}/grantable_share_groups`,
    `${projectPath}/kb/stats`,
    `${projectPath}/conversations_v2?limit=30&offset=0`,
    `${projectPath}/docs`,
    `${projectPath}/syncs?calculate_size=false`,
    `${projectPath}/files`,
    `${projectPath}/sync`,
    `${projectPath}/knowledge`,
  ];
  const projectFanout = await Promise.all(projectFanoutPaths.map((pathName) => getJson(`${baseUrl}${pathName}`)));
  const projectSyncPath = `${projectPath}/sync`;
  const projectSyncRequest = projectSyncTriggerRequestBody({ projectUuid: projectId });
  const projectSync = await postJson(`${baseUrl}${projectSyncPath}`, projectSyncRequest);

  const malformedCompletionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}-malformed/completion`;
  const malformedRequest = completionBodyForProject(123);
  const malformedCompletion = await postText(`${baseUrl}${malformedCompletionPath}`, malformedRequest);
  const missingCompletionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}-missing/completion`;
  const missingRequest = completionBodyForProject('missing-project');
  const missingCompletion = await postText(`${baseUrl}${missingCompletionPath}`, missingRequest);

  const completionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}/completion`;
  const completionRequest = completionBodyForProject(projectId);
  const completion = await postText(`${baseUrl}${completionPath}`, completionRequest);
  const sseEvents = parseSse(completion.text);

  const conversationDetailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const conversationDetail = await getJson(`${baseUrl}${conversationDetailPath}`);
  const projectDetailAfter = await getJson(`${baseUrl}${projectPath}`);
  const projectConversationsPath = `${projectPath}/conversations_v2?limit=30&offset=0`;
  const projectConversationsAfter = await getJson(`${baseUrl}${projectConversationsPath}`);

  await writeActionEvidence('project-chat', {
    actionNotes: 'Controlled local project chat lifecycle capture.',
    notes: evidenceNotes({
      projectId,
      conversationId,
      knowledgeId: projectDocumentCreate.body?.uuid ?? null,
      completionStatus: completion.status,
      sseEvents,
    }),
    network: [
      {
        step: 1,
        method: 'POST',
        path: projectDocumentCreatePath,
        status: projectDocumentCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: projectDocumentCreateRequest,
        responseBody: projectDocumentCreate.body,
      },
      ...projectFanoutPaths.map((pathName, index) => ({
        step: index + 2,
        method: 'GET',
        path: pathName,
        status: projectFanout[index].status,
        responseBody: projectFanout[index].body,
      })),
      {
        step: projectFanoutPaths.length + 2,
        method: 'POST',
        path: projectSyncPath,
        status: projectSync.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: projectSyncRequest,
        responseBody: projectSync.body,
      },
      {
        step: projectFanoutPaths.length + 3,
        method: 'POST',
        path: malformedCompletionPath,
        status: malformedCompletion.status,
        mimeType: malformedCompletion.contentType,
        requestHeaders: safeCompletionHeaders(),
        requestBody: malformedRequest,
        responseBody: malformedCompletion.text,
      },
      {
        step: projectFanoutPaths.length + 4,
        method: 'POST',
        path: missingCompletionPath,
        status: missingCompletion.status,
        mimeType: missingCompletion.contentType,
        requestHeaders: safeCompletionHeaders(),
        requestBody: missingRequest,
        responseBody: missingCompletion.text,
      },
      {
        step: projectFanoutPaths.length + 5,
        method: 'POST',
        path: completionPath,
        status: completion.status,
        mimeType: completion.contentType,
        requestHeaders: safeCompletionHeaders(),
        requestBody: completionRequest,
        responseBody: {
          eventCount: sseEvents.length,
          eventTypes: sseEvents.map((event) => event.type),
          toolUseNames: sseEvents.map((event) => event.content_block?.name).filter(Boolean),
          deltaTypes: sseEvents.map((event) => event.delta?.type).filter(Boolean),
        },
      },
      {
        step: projectFanoutPaths.length + 6,
        method: 'GET',
        path: conversationDetailPath,
        status: conversationDetail.status,
        responseBody: conversationDetail.body,
      },
      {
        step: projectFanoutPaths.length + 7,
        method: 'GET',
        path: projectPath,
        status: projectDetailAfter.status,
        responseBody: projectDetailAfter.body,
      },
      {
        step: projectFanoutPaths.length + 8,
        method: 'GET',
        path: projectConversationsPath,
        status: projectConversationsAfter.status,
        responseBody: projectConversationsAfter.body,
      },
    ],
    sse: sseEvents,
    dom: {
      projectDetailSurface: {
        route: `/project/${projectId}`,
        ariaLabel: 'Evidence review',
        projectPromptLabel: 'Project prompt',
        composerAriaLabel: 'Write your prompt to Claude',
        composerPlaceholder: 'How can I help you today?',
        actionLabels: ['More options for Evidence review', 'Star project', 'Add files or project context', 'Project chat settings'],
      },
      projectContextPanel: {
        ariaLabel: 'Project context',
        sections: ['Instructions', 'Files'],
        knowledgeTitles: Array.isArray(projectFanout[7].body) ? projectFanout[7].body.map((item) => item.file_name) : [],
      },
      projectDetailSubmit: {
        sourceRoute: `/project/${projectId}`,
        destinationRoute: `/chat/${conversationId}`,
        completionRequestProjectUuid: completionRequest.create_conversation_params.project_uuid,
        clientRoute: 'project',
        toolSearchMode: completionRequest.create_conversation_params.tool_search_mode,
        includesProjectKnowledgeSearch: completionRequest.tools.some((tool) => tool.type === 'project_knowledge_search'),
      },
      persistedConversation: {
        conversationId,
        detailProjectUuid: conversationDetail.body?.project_uuid,
        projectDetailHasRetiredConversationsField: Object.prototype.hasOwnProperty.call(projectDetailAfter.body ?? {}, 'conversations'),
        projectConversationsContainsConversation: Boolean(projectConversationsAfter.body?.data?.some((item) => item.uuid === conversationId)),
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, mainColumnMinWidth: 620, sidePanelWidth: 336, composerCardMinHeight: 132 },
        { width: 1280, height: 720, mainColumnMinWidth: 560, sidePanelWidth: 320, composerCardMinHeight: 132 },
        { width: 900, height: 1100, mainColumnMinWidth: 520, sidePanelWidth: 300, composerCardMinHeight: 132 },
        { width: 390, height: 844, mainColumnMinWidth: 342, sidePanelWidth: 342, composerCardMinHeight: 132 },
      ],
    },
  });

  return {
    actionId: 'project-chat',
    projectId,
    knowledgeId: projectDocumentCreate.body?.uuid ?? null,
    conversationId,
    eventTypes: sseEvents.map((event) => event.type),
    toolUseNames: sseEvents.map((event) => event.content_block?.name).filter(Boolean),
    conversationDetailStatus: conversationDetail.status,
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
    'projects',
    '--route',
    '/project/:id,/chat/:id',
    '--action',
    'send controlled project chat',
    '--source',
    'local-controlled-project-chat',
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

function completionBodyForProject(projectId) {
  return chatCompletionRequestBody({
    prompt: '请用三点总结在线级联学习在流式推理里的核心优劣，并举一个适用场景。',
    timezone: 'Asia/Shanghai',
    locale: 'en-US',
    model: 'claude-opus-4-8',
    effort: 'max',
    thinking_mode: 'off',
    tools: defaultOfficialProjectToolManifest.map((tool) => JSON.parse(JSON.stringify(tool))),
    turn_message_uuids: {
      human_message_uuid: crypto.randomUUID(),
      assistant_message_uuid: crypto.randomUUID(),
    },
    attachments: [],
    files: [],
    sync_sources: [],
    rendering_mode: 'messages',
    create_conversation_params: {
      name: '',
      model: 'claude-opus-4-8',
      include_conversation_preferences: true,
      paprika_mode: null,
      compass_mode: null,
      tool_search_mode: 'auto',
      is_temporary: false,
      enabled_imagine: true,
      project_uuid: projectId,
    },
  }, { requireProjectUuid: true });
}

function safeCompletionHeaders() {
  return officialEvidenceCompletionHeaders();
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function evidenceNotes({ projectId, conversationId, knowledgeId, completionStatus, sseEvents }) {
  return [
    '# project-chat',
    '',
    `- Project id: ${projectId}`,
    `- Runtime project document id: ${knowledgeId ?? 'not created'}`,
    `- Conversation id: ${conversationId}`,
    `- Completion status: ${completionStatus}`,
    `- SSE events: ${sseEvents.map((event) => event.type).join(', ')}`,
    `- Tool use blocks: ${sseEvents.map((event) => event.content_block?.name).filter(Boolean).join(', ') || 'none'}`,
    `- Delta types: ${sseEvents.map((event) => event.delta?.type).filter(Boolean).join(', ') || 'none'}`,
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Prompt, project context, and responses are controlled local evidence.',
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
    headers: safeCompletionHeaders(),
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    text: await response.text(),
  };
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body ?? {}),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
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
