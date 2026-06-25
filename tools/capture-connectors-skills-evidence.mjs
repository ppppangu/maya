import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  connectorCreateRequestBody,
  connectorUpdateRequestBody,
  pluginCreateRequestBody,
  pluginUpdateRequestBody,
  skillCreateRequestBody,
  skillUpdateRequestBody,
} from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.CONNECTORS_SKILLS_EVIDENCE_PORT ?? 8972);
const storePath = path.join(workspace, '.tmp', `connectors-skills-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureConnectorsSkillsFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureConnectorsSkillsFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const bootstrapPath = `/api/organizations/${organizationId}/mcp/v2/bootstrap`;
  const defaultMarketplacesPath = `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`;
  const accountMarketplacesPath = `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`;
  const connectorsPath = `/api/organizations/${organizationId}/mcp/v2/connectors`;
  const skillsPath = `/api/organizations/${organizationId}/skills`;
  const skillsListPath = `/api/organizations/${organizationId}/skills/list-skills`;
  const pluginsPath = `/api/organizations/${organizationId}/plugins`;
  const pluginsListPath = `/api/organizations/${organizationId}/plugins/list-plugins`;

  const defaultMarketplaces = await getJson(`${baseUrl}${defaultMarketplacesPath}`);
  const marketplaceId = defaultMarketplaces.body?.marketplaces?.[0]?.id ?? 'default';
  const marketplaceDetailPath = `/api/organizations/${organizationId}/marketplaces/${encodeURIComponent(marketplaceId)}`;
  const marketplaceDetail = await getJson(`${baseUrl}${marketplaceDetailPath}`);
  const accountMarketplaces = await getJson(`${baseUrl}${accountMarketplacesPath}`);
  const bootstrapBefore = await getJson(`${baseUrl}${bootstrapPath}`);
  const connectorListBefore = await getJson(`${baseUrl}${connectorsPath}`);
  const skillListBefore = await getJson(`${baseUrl}${skillsListPath}`);
  const pluginListBefore = await getJson(`${baseUrl}${pluginsListPath}`);

  const connectorCreateRequest = connectorCreateRequestBody({
    name: 'Controlled connector',
    provider: 'Controlled Provider',
    category: 'Research',
    description: 'Controlled connector lifecycle body.',
    scopes: ['Read repository', 'Search docs'],
  });
  const connectorCreate = await postJson(`${baseUrl}${connectorsPath}`, connectorCreateRequest);
  const connector = connectorCreate.body?.connector;
  if (!connector?.id) throw new Error(`Connector create failed: ${JSON.stringify(connectorCreate)}`);

  const connectorDetailPath = `${connectorsPath}/${encodeURIComponent(connector.id)}`;
  const connectorConnectedRequest = connectorUpdateRequestBody({ status: 'connected' });
  const connectorConnected = await patchJson(`${baseUrl}${connectorDetailPath}`, connectorConnectedRequest);
  const connectorAttentionRequest = connectorUpdateRequestBody({ status: 'attention' });
  const connectorAttention = await patchJson(`${baseUrl}${connectorDetailPath}`, connectorAttentionRequest);
  const connectorListAfter = await getJson(`${baseUrl}${connectorsPath}?searchQuery=Controlled`);

  const skillCreateRequest = skillCreateRequestBody({
    name: 'Controlled skill',
    description: 'Controlled skill lifecycle body.',
    category: 'Research',
    prompt: 'Use this controlled skill when validating connector and skill surfaces.',
    triggerExamples: ['controlled connector audit', 'controlled skill audit'],
  });
  const skillCreate = await postJson(`${baseUrl}${skillsPath}`, skillCreateRequest);
  const skill = skillCreate.body?.skill;
  if (!skill?.id) throw new Error(`Skill create failed: ${JSON.stringify(skillCreate)}`);

  const skillDetailPath = `${skillsPath}/${encodeURIComponent(skill.id)}`;
  const skillDisabledRequest = skillUpdateRequestBody({ status: 'disabled' });
  const skillDisabled = await patchJson(`${baseUrl}${skillDetailPath}`, skillDisabledRequest);
  const skillEnabledRequest = skillUpdateRequestBody({ status: 'enabled' });
  const skillEnabled = await patchJson(`${baseUrl}${skillDetailPath}`, skillEnabledRequest);
  const skillListAfter = await getJson(`${baseUrl}${skillsListPath}?searchQuery=Controlled`);

  const pluginCreateRequest = pluginCreateRequestBody({
    name: 'Controlled plugin',
    description: 'Controlled plugin lifecycle body.',
    category: 'Research',
    provider: 'Controlled Provider',
    prompt: 'Use this controlled plugin when validating marketplace plugin surfaces.',
    triggerExamples: ['controlled plugin audit', 'controlled directory plugin audit'],
    directoryUrl: 'https://claude.ai/directory/controlled-plugin',
  });
  const pluginCreate = await postJson(`${baseUrl}${pluginsPath}`, pluginCreateRequest);
  const plugin = pluginCreate.body?.plugin;
  if (!plugin?.id) throw new Error(`Plugin create failed: ${JSON.stringify(pluginCreate)}`);

  const pluginDetailPath = `${pluginsPath}/${encodeURIComponent(plugin.id)}`;
  const pluginDisabledRequest = pluginUpdateRequestBody({ status: 'disabled' });
  const pluginDisabled = await patchJson(`${baseUrl}${pluginDetailPath}`, pluginDisabledRequest);
  const pluginEnabledRequest = pluginUpdateRequestBody({ status: 'enabled' });
  const pluginEnabled = await patchJson(`${baseUrl}${pluginDetailPath}`, pluginEnabledRequest);
  const pluginListAfter = await getJson(`${baseUrl}${pluginsListPath}?searchQuery=Controlled`);
  const bootstrapAfterPath = `${bootstrapPath}?searchQuery=Controlled`;
  const bootstrapAfter = await getJson(`${baseUrl}${bootstrapAfterPath}`);

  await writeActionEvidence('connectors-skills', {
    actionNotes: 'Controlled local connectors and skills lifecycle capture.',
    notes: evidenceNotes({
      connectorId: connector.id,
      skillId: skill.id,
      pluginId: plugin.id,
      connectorStatus: connectorAttention.body?.connector?.status,
      skillStatus: skillEnabled.body?.skill?.status,
      pluginStatus: pluginEnabled.body?.plugin?.status,
    }),
    network: [
      {
        step: 1,
        method: 'GET',
        path: defaultMarketplacesPath,
        status: defaultMarketplaces.status,
        responseBody: defaultMarketplaces.body,
      },
      {
        step: 2,
        method: 'GET',
        path: marketplaceDetailPath,
        status: marketplaceDetail.status,
        responseBody: marketplaceDetail.body,
      },
      {
        step: 3,
        method: 'GET',
        path: accountMarketplacesPath,
        status: accountMarketplaces.status,
        responseBody: accountMarketplaces.body,
      },
      {
        step: 4,
        method: 'GET',
        path: bootstrapPath,
        status: bootstrapBefore.status,
        responseBody: bootstrapBefore.body,
      },
      {
        step: 5,
        method: 'GET',
        path: connectorsPath,
        status: connectorListBefore.status,
        responseBody: connectorListBefore.body,
      },
      {
        step: 6,
        method: 'GET',
        path: skillsListPath,
        status: skillListBefore.status,
        responseBody: skillListBefore.body,
      },
      {
        step: 7,
        method: 'GET',
        path: pluginsListPath,
        status: pluginListBefore.status,
        responseBody: pluginListBefore.body,
      },
      {
        step: 8,
        method: 'POST',
        path: connectorsPath,
        status: connectorCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: connectorCreateRequest,
        responseBody: connectorCreate.body,
      },
      {
        step: 9,
        method: 'PATCH',
        path: connectorDetailPath,
        status: connectorConnected.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: connectorConnectedRequest,
        responseBody: connectorConnected.body,
      },
      {
        step: 10,
        method: 'PATCH',
        path: connectorDetailPath,
        status: connectorAttention.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: connectorAttentionRequest,
        responseBody: connectorAttention.body,
      },
      {
        step: 11,
        method: 'GET',
        path: `${connectorsPath}?searchQuery=Controlled`,
        status: connectorListAfter.status,
        responseBody: connectorListAfter.body,
      },
      {
        step: 12,
        method: 'POST',
        path: skillsPath,
        status: skillCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: skillCreateRequest,
        responseBody: skillCreate.body,
      },
      {
        step: 13,
        method: 'PATCH',
        path: skillDetailPath,
        status: skillDisabled.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: skillDisabledRequest,
        responseBody: skillDisabled.body,
      },
      {
        step: 14,
        method: 'PATCH',
        path: skillDetailPath,
        status: skillEnabled.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: skillEnabledRequest,
        responseBody: skillEnabled.body,
      },
      {
        step: 15,
        method: 'GET',
        path: `${skillsListPath}?searchQuery=Controlled`,
        status: skillListAfter.status,
        responseBody: skillListAfter.body,
      },
      {
        step: 16,
        method: 'POST',
        path: pluginsPath,
        status: pluginCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: pluginCreateRequest,
        responseBody: pluginCreate.body,
      },
      {
        step: 17,
        method: 'PATCH',
        path: pluginDetailPath,
        status: pluginDisabled.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: pluginDisabledRequest,
        responseBody: pluginDisabled.body,
      },
      {
        step: 18,
        method: 'PATCH',
        path: pluginDetailPath,
        status: pluginEnabled.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: pluginEnabledRequest,
        responseBody: pluginEnabled.body,
      },
      {
        step: 19,
        method: 'GET',
        path: `${pluginsListPath}?searchQuery=Controlled`,
        status: pluginListAfter.status,
        responseBody: pluginListAfter.body,
      },
      {
        step: 20,
        method: 'GET',
        path: bootstrapAfterPath,
        status: bootstrapAfter.status,
        responseBody: bootstrapAfter.body,
      },
    ],
    sse: [],
    dom: {
      customizeShell: {
        route: '/customize/connectors and /customize/skills',
        navigationTabs: ['Skills', 'Connectors'],
      },
      connectorsPane: {
        ariaLabel: 'Customize connectors',
        listLabel: 'Connector list',
        searchPlaceholder: 'Search connectors',
        addMenuItems: ['Browse connectors', 'Add custom connector'],
        createdConnector: {
          name: connectorAttention.body?.connector?.name,
          provider: connectorAttention.body?.connector?.provider,
          category: connectorAttention.body?.connector?.category,
          status: connectorAttention.body?.connector?.status,
          actionLabel: 'Reconnect',
        },
      },
      skillsPane: {
        ariaLabel: 'Customize skills',
        searchPlaceholder: 'Search skills',
        createDialog: 'Create skill',
        createdSkill: {
          name: skillEnabled.body?.skill?.name,
          category: skillEnabled.body?.skill?.category,
          status: skillEnabled.body?.skill?.status,
          actionLabel: 'Disable',
        },
      },
      pluginsPane: {
        ariaLabel: 'Directory',
        createdPlugin: {
          name: pluginEnabled.body?.plugin?.name,
          provider: pluginEnabled.body?.plugin?.provider,
          category: pluginEnabled.body?.plugin?.category,
          status: pluginEnabled.body?.plugin?.status,
          actionLabel: 'Remove',
        },
      },
      lifecycleState: {
        bootstrapContainsConnector: Boolean(bootstrapAfter.body?.connectors?.some((item) => item.id === connector.id)),
        bootstrapContainsSkill: Boolean(bootstrapAfter.body?.skills?.some((item) => item.id === skill.id)),
        pluginListContainsSkill: Boolean(pluginListAfter.body?.plugins?.some((item) => item.id === skill.id)),
        pluginListContainsPlugin: Boolean(pluginListAfter.body?.plugins?.some((item) => item.id === plugin.id)),
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, listPanelWidth: 360, detailPanelMinWidth: 520 },
        { width: 1280, height: 720, listPanelWidth: 340, detailPanelMinWidth: 460 },
        { width: 900, height: 1100, listPanelWidth: 320, detailPanelMinWidth: 420 },
        { width: 390, height: 844, listPanelWidth: 390, detailPanelMinWidth: 390 },
      ],
    },
  });

  return {
    actionId: 'connectors-skills',
    connectorId: connector.id,
    connectorStatus: connectorAttention.body?.connector?.status,
    skillId: skill.id,
    skillStatus: skillEnabled.body?.skill?.status,
    pluginId: plugin.id,
    pluginStatus: pluginEnabled.body?.plugin?.status,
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
    'customize',
    '--route',
    '/customize/connectors,/customize/skills',
    '--action',
    'create and update controlled connector, skill, and plugin',
    '--source',
    'local-controlled-connectors-skills',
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
    'anthropic-device-id': '[redacted-credential]',
  };
}

function evidenceNotes({ connectorId, skillId, pluginId, connectorStatus, skillStatus, pluginStatus }) {
  return [
    '# connectors-skills',
    '',
    `- Connector id: ${connectorId}`,
    `- Connector final status: ${connectorStatus}`,
    `- Skill id: ${skillId}`,
    `- Skill final status: ${skillStatus}`,
    `- Plugin id: ${pluginId}`,
    `- Plugin final status: ${pluginStatus}`,
    '- Credential values: not persisted.',
    '- Browser profile/session-store material: not used or persisted.',
    '- Connector, skill, and plugin payloads are controlled local evidence.',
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
  return requestJson('POST', url, body);
}

async function patchJson(url, body) {
  return requestJson('PATCH', url, body);
}

async function requestJson(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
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
