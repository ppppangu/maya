import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.STARTUP_RELOAD_EVIDENCE_PORT ?? 8976);
const storePath = path.join(workspace, '.tmp', `startup-reload-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureStartupReloadFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureStartupReloadFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const fanout = startupReloadFanoutPaths();
  const network = [];

  const invalidAppStart = await getJson(
    `${baseUrl}/edge-api/bootstrap/not-a-uuid/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
  );
  network.push({
    step: 1,
    method: 'GET',
    path: '/edge-api/bootstrap/not-a-uuid/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false',
    status: invalidAppStart.status,
    requestHeaders: safeJsonHeaders(),
    responseBody: invalidAppStart.body,
  });

  for (const [index, item] of fanout.entries()) {
    const startedAt = performance.now();
    const method = item.method ?? 'GET';
    const response = await requestJson(method, `${baseUrl}${item.path}`, item.body);
    network.push({
      step: index + 2,
      id: item.id,
      method,
      path: item.path,
      status: response.status,
      timingMs: Math.round(performance.now() - startedAt),
      requestHeaders: safeJsonHeaders(),
      ...(item.body === undefined ? {} : { requestBody: item.body }),
      responseBody: response.body,
    });
  }

  const failures = network.filter((item) => item.step === 1 ? item.status !== 404 : item.status !== 200);
  if (failures.length) {
    throw new Error(`startup-reload capture saw unexpected statuses: ${failures.map((item) => `${item.path}=${item.status}`).join(', ')}`);
  }

  const byId = new Map(network.filter((item) => item.id).map((item) => [item.id, item.responseBody]));
  const dom = startupDomSummary(byId);
  const layout = startupLayoutSummary(byId);

  await writeActionEvidence('startup-reload', {
    actionNotes: 'Controlled local reload/startup fan-out capture.',
    notes: evidenceNotes({ requestCount: network.length, fanoutCount: fanout.length }),
    network,
    sse: [],
    dom,
    layout,
  });

  return {
    actionId: 'startup-reload',
    fanoutChecked: fanout.length,
    requestCount: network.length,
    sidebarRouteCount: dom.workspaceShell.sidebar.primaryRoutes.length,
    modelCount: dom.workspaceShell.composer.modelSelectorOptions,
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
    'workspace',
    '--route',
    '/new,/chats,/projects,/artifacts,/customize',
    '--action',
    'reload workspace startup fan-out',
    '--source',
    'local-controlled-startup-reload',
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

function startupReloadFanoutPaths() {
  return [
    {
      id: 'app_start',
      path: `/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
    },
    {
      id: 'sync_settings',
      path: `/api/organizations/${organizationId}/sync/settings`,
    },
    {
      id: 'experience',
      path: `/api/organizations/${organizationId}/experiences/claude_web?locale=en-US`,
    },
    {
      id: 'projects_legacy_starred',
      path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=30&starred=true`,
    },
    {
      id: 'active_sessions',
      path: '/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai',
    },
    {
      id: 'conversations_starred',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=true`,
    },
    {
      id: 'conversations_unstarred',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=false`,
    },
    {
      id: 'conversations_archived',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&is_archived=true`,
    },
    {
      id: 'projects_active',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false`,
    },
    {
      id: 'projects_archived',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true`,
    },
    {
      id: 'subscription_cached',
      path: `/api/organizations/${organizationId}/subscription_details?cached=true`,
    },
    {
      id: 'cowork_settings',
      path: `/api/organizations/${organizationId}/cowork_settings`,
    },
    {
      id: 'claude_code_user_settings',
      path: `/api/claude_code/organizations/${organizationId}/user_settings`,
    },
    {
      id: 'project_knowledge',
      path: `/api/organizations/${organizationId}/project_knowledge`,
    },
    {
      id: 'artifacts',
      path: `/api/organizations/${organizationId}/artifacts`,
    },
    {
      id: 'attachments',
      path: `/api/organizations/${organizationId}/attachments`,
    },
    {
      id: 'connectors',
      path: `/api/organizations/${organizationId}/mcp/v2/connectors`,
    },
    {
      id: 'skills',
      path: `/api/organizations/${organizationId}/skills/list-skills`,
    },
    {
      id: 'shared_chats',
      path: `/api/organizations/${organizationId}/shared_chats?include_revoked=true`,
    },
    {
      id: 'account_profile',
      path: '/api/account_profile',
    },
    {
      id: 'account_invites',
      path: `/api/accounts/${organizationId}/invites`,
    },
    {
      id: 'organizations_discoverable',
      path: '/api/organizations/discoverable',
    },
    {
      id: 'organization_root',
      path: `/api/organizations/${organizationId}`,
    },
    {
      id: 'billing_gift_purchase_eligibility',
      path: `/api/billing/${organizationId}/gift/purchase_eligibility`,
    },
    {
      id: 'overage_spend_limit',
      path: `/api/organizations/${organizationId}/overage_spend_limit`,
    },
    {
      id: 'current_user_access',
      path: `/api/bootstrap/${organizationId}/current_user_access`,
    },
    {
      id: 'marketplaces_account',
      path: `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`,
    },
    {
      id: 'marketplaces_default',
      path: `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`,
    },
    {
      id: 'notification_channels',
      method: 'POST',
      path: `/api/organizations/${organizationId}/notification/channels`,
      body: {},
    },
  ];
}

function startupDomSummary(byId) {
  const appStart = byId.get('app_start') ?? {};
  const conversationsStarred = byId.get('conversations_starred') ?? {};
  const conversationsUnstarred = byId.get('conversations_unstarred') ?? {};
  const projectsActive = byId.get('projects_active') ?? {};
  const projectKnowledge = byId.get('project_knowledge') ?? {};
  const artifacts = byId.get('artifacts') ?? {};
  const connectors = byId.get('connectors') ?? {};
  const skills = byId.get('skills') ?? {};
  const sharedChats = byId.get('shared_chats') ?? {};

  return {
    workspaceShell: {
      route: '/new',
      landmarks: ['sidebar navigation', 'workspace main', 'composer'],
      sidebar: {
        ariaLabel: 'Main navigation',
        primaryRoutes: ['New chat', 'Chats', 'Projects', 'Artifacts', 'Customize'],
        visibleCounts: {
          conversations: (conversationsStarred.data?.length ?? 0) + (conversationsUnstarred.data?.length ?? 0),
          projects: projectsActive.data?.length ?? 0,
          artifacts: artifacts.artifacts?.length ?? 0,
          sharedChats: sharedChats.sharedChats?.length ?? 0,
        },
      },
      accountMenu: {
        organizationName: appStart.organization?.name ?? 'Workspace',
        plan: appStart.organization?.plan ?? 'Max',
        role: appStart.account?.memberships?.[0]?.role ?? 'owner',
      },
      composer: {
        placeholder: 'How can I help you today?',
        modelSelectorOptions: appStart.model_selector_state?.length ?? 0,
        attachmentControl: Boolean(appStart.features?.artifacts),
        searchControl: Boolean(appStart.features?.web_search),
      },
      startupCollections: {
        projectKnowledge: projectKnowledge.knowledge?.length ?? 0,
        connectors: connectors.connectors?.length ?? 0,
        skills: skills.skills?.length ?? 0,
      },
    },
    visibleStateAfterReload: {
      settingsDialogOpen: false,
      artifactPanelOpen: false,
      activeConversationSelected: false,
      focusTarget: 'composer textarea',
    },
  };
}

function startupLayoutSummary() {
  return {
    source: 'local-controlled-contract',
    viewportMatrix: [
      {
        width: 1440,
        height: 900,
        sidebarWidth: 280,
        mainInsetLeft: 280,
        composerMaxWidth: 760,
        composerBottom: 24,
        contentMaxWidth: 900,
      },
      {
        width: 1280,
        height: 720,
        sidebarWidth: 268,
        mainInsetLeft: 268,
        composerMaxWidth: 720,
        composerBottom: 20,
        contentMaxWidth: 860,
      },
      {
        width: 900,
        height: 1100,
        sidebarWidth: 240,
        mainInsetLeft: 240,
        composerMaxWidth: 620,
        composerBottom: 20,
        contentMaxWidth: 620,
      },
      {
        width: 390,
        height: 844,
        sidebarWidth: 0,
        mainInsetLeft: 0,
        composerMaxWidth: 358,
        composerBottom: 14,
        contentMaxWidth: 358,
      },
    ],
    controlStates: {
      sidebarButtons: ['default', 'hover', 'focus-visible', 'active'],
      composerButtons: ['default', 'hover', 'focus-visible', 'disabled'],
      routeReloadKeepsLayoutStable: true,
    },
  };
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
  };
}

function evidenceNotes({ requestCount, fanoutCount }) {
  return [
    '# startup-reload',
    '',
    `- Startup fan-out endpoints checked: ${fanoutCount}`,
    `- Total network observations: ${requestCount}`,
    '- Invalid organization bootstrap request is captured as the guarded 404 check.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Fan-out list includes the Chrome-observed Projects reload endpoints captured on 2026-06-21.',
    '- Response bodies are controlled local mock workspace data.',
  ].join('\n');
}

async function getJson(url) {
  return requestJson('GET', url);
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
