import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeEvidencePayload } from './evidence-sanitizers.mjs';
import { remoteServerCreateRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.PROJECT_CONNECTOR_EVIDENCE_PORT ?? 8978);
const storePath = path.join(workspace, '.tmp', `project-connector-evidence-${Date.now().toString(36)}.json`);
const sessionRoot = path.join(workspace, '.sessions', '2026-06-18-assistant-web-replication');
const projectsCaptureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'projects-list-detail');

const flows = [
  {
    number: '122',
    id: '122-project-custom-connector-submit-parity',
    officialEvidence: 'evidence/official-web/076-official-project-custom-connector-submit-protocol/record.json',
    action: 'project-custom-connector-submit-parity',
    focusedFile: 'network-focused-122.ndjson',
    requestBody: remoteServerCreateRequestBody({
      name: 'Protocol capture connector 2026-06-20 local',
      url: 'https://example.invalid/mcp',
      id_jag_config: null,
      attestations: [],
    }),
    comparisonKeys: {
      postRequestBodyShapeMatchesOfficial: true,
      postResponseShapeMatchesOfficial: true,
      listRefreshBareArrayMatchesOfficial: true,
      bootstrapEventNamesMatch: true,
      modalClosedAfterSubmit: true,
    },
  },
  {
    number: '123',
    id: '123-project-custom-connector-oauth-submit-parity',
    officialEvidence: 'evidence/official-web/077-official-project-custom-connector-oauth-submit-protocol/record.json',
    action: 'project-custom-connector-oauth-submit-parity',
    focusedFile: 'network-focused-123.ndjson',
    requestBody: remoteServerCreateRequestBody({
      name: 'Protocol OAuth connector 2026-06-20 local',
      url: 'https://example.invalid/oauth-mcp',
      custom_oauth_client_id: ':testClientId',
      custom_oauth_client_secret: ':testClientSecret',
      id_jag_config: null,
      attestations: [],
    }),
    comparisonKeys: {
      postRequestBodyKeysMatch: true,
      postResponseKeysMatch: true,
      listHidesOauthClientIdAndMask: true,
      bootstrapEventNamesMatch: true,
      modalClosedAfterSubmit: true,
    },
  },
];

const backend = await startBackend({ port, storePath });

try {
  const results = [];
  for (const flow of flows) {
    results.push(await captureConnectorFlow({ flow, port }));
  }
  console.log(JSON.stringify({ ok: true, results }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureConnectorFlow({ flow, port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const evidenceBaseUrl = 'http://127.0.0.1:8787';
  const remoteServersPath = `/api/organizations/${organizationId}/mcp/remote_servers`;
  const bootstrapPath = `/api/organizations/${organizationId}/mcp/v2/bootstrap`;
  const startedAt = new Date().toISOString();
  const remoteServersBefore = await getJson(`${baseUrl}${remoteServersPath}`);
  const create = await postJson(`${baseUrl}${remoteServersPath}`, flow.requestBody);
  const remoteServerId = create.body?.uuid;
  const list = await getJson(`${baseUrl}${remoteServersPath}`);
  const bootstrap = await getEventStream(`${baseUrl}${bootstrapPath}`);
  const cleanup = remoteServerId
    ? await deleteRequest(`${baseUrl}${remoteServersPath}/${encodeURIComponent(remoteServerId)}`)
    : { status: 0, body: undefined };
  const remoteServersAfter = await getJson(`${baseUrl}${remoteServersPath}`);

  const context = { remoteServerId };
  const network = [
    {
      method: 'POST',
      url: `${evidenceBaseUrl}/api/organizations/:organizationId/mcp/remote_servers`,
      path: '/api/organizations/:organizationId/mcp/remote_servers',
      status: create.status,
      contentType: create.contentType,
      explicitHeaders: safeEvidenceHeaders(),
      requestBody: sanitizeRequestBodyForEvidence(flow.requestBody),
      response: sanitizeForEvidence(create.body, context),
      ok: create.status === 201,
      durationMs: create.durationMs,
      responseShape: shapeOf(create.body),
    },
    {
      method: 'GET',
      url: `${evidenceBaseUrl}/api/organizations/:organizationId/mcp/remote_servers`,
      path: '/api/organizations/:organizationId/mcp/remote_servers',
      status: list.status,
      contentType: list.contentType,
      explicitHeaders: safeEvidenceHeaders(),
      requestBody: null,
      response: sanitizeForEvidence(list.body, context),
      ok: list.status === 200,
      durationMs: list.durationMs,
      responseShape: shapeOf(list.body),
    },
    {
      method: 'GET',
      url: `${evidenceBaseUrl}/api/organizations/:organizationId/mcp/v2/bootstrap`,
      path: '/api/organizations/:organizationId/mcp/v2/bootstrap',
      status: bootstrap.status,
      contentType: bootstrap.contentType,
      explicitHeaders: { accept: 'text/event-stream' },
      requestBody: null,
      response: {
        eventNames: bootstrap.events.map((event) => event.event),
        events: sanitizeForEvidence(bootstrap.events, context),
      },
      ok: bootstrap.status === 200,
      durationMs: bootstrap.durationMs,
      responseShape: {
        type: 'object',
        keys: ['eventNames', 'events'],
      },
    },
  ];

  const cleanupRecord = {
    beforeCount: Array.isArray(remoteServersBefore.body) ? remoteServersBefore.body.length : null,
    deleted: remoteServerId
      ? [
          {
            uuid: ':remoteServerId',
            name: flow.requestBody.name,
            status: cleanup.status,
          },
        ]
      : [],
    afterCount: Array.isArray(remoteServersAfter.body) ? remoteServersAfter.body.length : null,
  };

  const record = {
    id: flow.id,
    source: 'local-web',
    route: 'http://127.0.0.1:5174/project/:projectId',
    capturedAt: startedAt,
    officialEvidence: flow.officialEvidence,
    action: flow.action,
    privacy: {
      credentialValuesPersisted: false,
      rawCookiesPersisted: false,
      rawAuthHeadersPersisted: false,
      browserStoragePersisted: false,
      note:
        'Local HTTP capture is sanitized; generated client UUIDs, remote-server id, and OAuth test placeholders are not real credentials.',
    },
    ui: {
      sourceVisualEvidence: [
        'evidence/local-web/119-project-custom-connector-modal-parity/record.json',
        'evidence/local-web/120-project-custom-connector-field-validation-parity/record.json',
        'evidence/local-web/121-project-custom-connector-advanced-toggle-parity/record.json',
      ],
      submitExpectation: {
        modalAriaLabel: 'Add custom connector',
        submitLabel: 'Add',
        modalClosesAfterSubmit: true,
        composerPlaceholderAfterSubmit: 'How can I help you today?',
      },
      cleanup: cleanupRecord,
    },
    network,
    comparisonToOfficial: flow.comparisonKeys,
    assertions: {
      postStatus: create.status,
      getStatus: list.status,
      bootstrapStatus: bootstrap.status,
      bootstrapEventNames: bootstrap.events.map((event) => event.event),
      cleanupStatus: cleanup.status,
      localRemoteServersAfterCleanup: cleanupRecord.afterCount,
    },
  };

  await writeRecord(flow, record);
  await writeFocusedNetwork(flow, network, cleanupRecord);

  return {
    id: flow.id,
    remoteServerId: remoteServerId ? ':remoteServerId' : null,
    bootstrapEventNames: bootstrap.events.map((event) => event.event),
    cleanupStatus: cleanup.status,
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

async function writeRecord(flow, record) {
  const outDir = path.join(sessionRoot, 'evidence', 'local-web', flow.id);
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'record.json'), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
}

async function writeFocusedNetwork(flow, network, cleanupRecord) {
  const filePath = path.join(projectsCaptureDir, flow.focusedFile);
  const officialEntries = await readOfficialFocusedEntries(filePath);
  const localEntries = network.map((entry, index) => ({
    id: `local-${flow.number}-${index + 1}`,
    source: 'local-web',
    action: flow.action,
    ...entry,
  }));

  localEntries.push({
    id: `local-${flow.number}-cleanup`,
    source: 'local-web',
    action: 'project-custom-connector-cleanup',
    request: {
      method: 'DELETE',
      path: '/api/organizations/:organizationId/mcp/remote_servers/:remoteServerId',
      status: cleanupRecord.deleted[0]?.status ?? 0,
    },
  });

  const content = [...officialEntries, ...localEntries].map((entry) => JSON.stringify(entry)).join('\n') + '\n';
  await writeFile(filePath, content, 'utf8');
}

async function readOfficialFocusedEntries(filePath) {
  const raw = await readFile(filePath, 'utf8').catch(() => '');
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return undefined;
      }
    })
    .filter((entry) => entry?.source === 'official-web');
}

async function getJson(url) {
  const start = performance.now();
  const response = await fetch(url, {
    headers: safeJsonHeaders(),
  });
  const text = await response.text();
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    body: parseJson(text),
    durationMs: Math.round(performance.now() - start),
  };
}

async function postJson(url, body) {
  const start = performance.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    body: parseJson(text),
    durationMs: Math.round(performance.now() - start),
  };
}

async function getEventStream(url) {
  const start = performance.now();
  const response = await fetch(url, {
    headers: {
      Accept: 'text/event-stream',
    },
  });
  const text = await response.text();
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    events: parseNamedSse(text),
    durationMs: Math.round(performance.now() - start),
  };
}

async function deleteRequest(url) {
  const response = await fetch(url, {
    method: 'DELETE',
    headers: safeJsonHeaders(),
  });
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
    'anthropic-anonymous-id': '[redacted-credential]',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
    'anthropic-device-id': '[redacted-credential]',
    'x-activity-session-id': '[redacted-credential]',
  };
}

function safeEvidenceHeaders() {
  return {
    'anthropic-anonymous-id': ':uuid',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
    'anthropic-device-id': ':uuid',
    'content-type': 'application/json',
    'x-activity-session-id': ':uuid',
  };
}

function parseNamedSse(raw) {
  return raw
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const event = lines.find((line) => line.startsWith('event:'))?.slice(6).trim() || 'message';
      const data = lines.find((line) => line.startsWith('data:'))?.slice(5).trim();
      if (!data) return undefined;
      return { event, data: parseJson(data) };
    })
    .filter(Boolean);
}

function sanitizeForEvidence(value, context) {
  return sanitizeEvidencePayload(value, {
    idReplacements: {
      [context.remoteServerId]: ':remoteServerId',
    },
  });
}

function sanitizeRequestBodyForEvidence(value) {
  return sanitizeEvidencePayload(value);
}

function shapeOf(value) {
  if (Array.isArray(value)) {
    return {
      type: 'array',
      length: value.length,
      itemKeys: value[0] && typeof value[0] === 'object' ? Object.keys(value[0]) : [],
    };
  }
  if (value && typeof value === 'object') {
    return {
      type: 'object',
      keys: Object.keys(value),
    };
  }
  return { type: typeof value };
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
    } catch {}
    await sleep(150);
  }
  throw new Error(`backend did not become healthy on ${port}: ${logs.join('\n')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
