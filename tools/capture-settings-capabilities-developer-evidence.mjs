import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.SETTINGS_CAPABILITIES_DEVELOPER_EVIDENCE_PORT ?? 8980);
const storePath = path.join(workspace, '.tmp', `settings-capabilities-developer-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureSettingsCapabilitiesDeveloperFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureSettingsCapabilitiesDeveloperFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const memorySettingsPath = `/api/organizations/${organizationId}/memory/settings`;
  const memoryPath = `/api/organizations/${organizationId}/memory`;
  const mcpBootstrapPath = `/api/organizations/${organizationId}/mcp/v2/bootstrap`;
  const oauthTokensPath = `/api/oauth/organizations/${organizationId}/oauth_tokens?application_slug=claude-code`;
  const referralEligibilityPath = `/api/organizations/${organizationId}/referral/eligibility?campaign=claude_code_guest_pass&source=claude_code`;
  const experiencePath = `/api/organizations/${organizationId}/experiences/claude_web?locale=en-US`;
  const claudeCodeUserSettingsPath = `/api/claude_code/organizations/${organizationId}/user_settings`;
  const appStartPath = `/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`;
  const ravenEligiblePath = '/api/account/raven_eligible';
  const settingsActionsPath = `/api/organizations/${organizationId}/settings/actions`;

  const memorySettingsBefore = await getJson(`${baseUrl}${memorySettingsPath}`);
  const memoryBefore = await getJson(`${baseUrl}${memoryPath}`);
  const capabilityUpdateRequest = settingsUpdateRequestBody({
    memory_enabled: true,
    chat_search_enabled: true,
    tools_load_when_needed: true,
    connector_search_enabled: true,
    flagged_message_model_switching: true,
    artifacts_enabled: true,
    ai_powered_artifacts_enabled: true,
    inline_visualizations_enabled: true,
    package_managers_only: true,
    code_execution_allowed_domains: ['docs.example.com', 'registry.npmjs.org'],
    skill_customization_enabled: true,
    classify_session_states_enabled: true,
    claude_code_appearance: 'dark',
    code_font_family: 'JetBrains Mono',
    high_contrast_dark_theme_enabled: true,
    create_pull_requests_automatically: true,
    autofix_pull_requests_enabled: false,
    browser_extension_default_policy: 'ask',
  });
  const capabilityUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, capabilityUpdateRequest);
  const memorySettingsAfter = await getJson(`${baseUrl}${memorySettingsPath}`);
  const memoryAfter = await getJson(`${baseUrl}${memoryPath}`);
  const claudeCodeUserSettingsAfter = await getJson(`${baseUrl}${claudeCodeUserSettingsPath}`);
  const appStartAfter = await getJson(`${baseUrl}${appStartPath}`);
  const memoryImportRequest = settingsActionRequestBody('memory-start-import');
  const memoryImport = await postJson(`${baseUrl}${settingsActionsPath}`, memoryImportRequest);
  const mcpBootstrap = await getJson(`${baseUrl}${mcpBootstrapPath}`);
  const mcpBootstrapSearchPath = `${mcpBootstrapPath}?searchQuery=Code`;
  const mcpBootstrapSearch = await getJson(`${baseUrl}${mcpBootstrapSearchPath}`);
  const oauthTokens = await getJson(`${baseUrl}${oauthTokensPath}`);
  const referralEligibility = await getJson(`${baseUrl}${referralEligibilityPath}`);
  const tokenDeleteRequest = settingsActionRequestBody('claude-code-token-delete');
  const tokenDelete = await postJson(`${baseUrl}${settingsActionsPath}`, tokenDeleteRequest);
  const codeManageRequest = settingsActionRequestBody('claude-code-manage');
  const codeManage = await postJson(`${baseUrl}${settingsActionsPath}`, codeManageRequest);
  const experience = await getJson(`${baseUrl}${experiencePath}`);
  const ravenEligible = await getJson(`${baseUrl}${ravenEligiblePath}`);
  const malformedDomainsRequest = settingsUpdateRequestBody({
    code_execution_allowed_domains: ['docs.example.com', 123],
  });
  const malformedDomains = await putJson(`${baseUrl}${syncSettingsPath}`, malformedDomainsRequest);
  const malformedPolicyRequest = settingsUpdateRequestBody({
    browser_extension_default_policy: 'always',
  });
  const malformedPolicy = await putJson(`${baseUrl}${syncSettingsPath}`, malformedPolicyRequest);
  const malformedAppearanceRequest = settingsUpdateRequestBody({
    claude_code_appearance: 'neon',
  });
  const malformedAppearance = await putJson(`${baseUrl}${syncSettingsPath}`, malformedAppearanceRequest);

  await writeActionEvidence('settings-capabilities-developer', {
    actionNotes: 'Controlled local Settings Capabilities, Connectors, Claude Code, and Claude in Chrome lifecycle capture.',
    notes: evidenceNotes({
      updateStatus: capabilityUpdate.status,
      mcpBootstrapStatus: mcpBootstrap.status,
      oauthTokensStatus: oauthTokens.status,
      experienceStatus: experience.status,
    }),
    network: [
      networkEvent(1, 'GET', memorySettingsPath, memorySettingsBefore),
      networkEvent(2, 'GET', memoryPath, memoryBefore),
      networkEvent(3, 'PUT', syncSettingsPath, capabilityUpdate, capabilityUpdateRequest),
      networkEvent(4, 'GET', memorySettingsPath, memorySettingsAfter),
      networkEvent(5, 'GET', memoryPath, memoryAfter),
      networkEvent(6, 'GET', claudeCodeUserSettingsPath, claudeCodeUserSettingsAfter),
      networkEvent(7, 'GET', appStartPath, appStartAfter),
      networkEvent(8, 'POST', settingsActionsPath, memoryImport, memoryImportRequest),
      networkEvent(9, 'GET', mcpBootstrapPath, mcpBootstrap),
      networkEvent(10, 'GET', mcpBootstrapSearchPath, mcpBootstrapSearch),
      networkEvent(11, 'GET', oauthTokensPath, oauthTokens),
      networkEvent(12, 'GET', referralEligibilityPath, referralEligibility),
      networkEvent(13, 'POST', settingsActionsPath, tokenDelete, tokenDeleteRequest),
      networkEvent(14, 'POST', settingsActionsPath, codeManage, codeManageRequest),
      networkEvent(15, 'GET', experiencePath, experience),
      networkEvent(16, 'GET', ravenEligiblePath, ravenEligible),
      networkEvent(17, 'PUT', syncSettingsPath, malformedDomains, malformedDomainsRequest),
      networkEvent(18, 'PUT', syncSettingsPath, malformedPolicy, malformedPolicyRequest),
      networkEvent(19, 'PUT', syncSettingsPath, malformedAppearance, malformedAppearanceRequest),
    ],
    sse: [],
    dom: {
      settingsDialog: {
        ariaLabel: 'Settings',
        searchPlaceholder: 'Search settings',
        sections: ['Capabilities', 'Connectors', 'Claude Code', 'Claude in Chrome'],
      },
      capabilitiesSection: {
        dataSection: 'capabilities',
        toggleGroups: ['Memory', 'General', 'Visuals', 'Code execution', 'Skills'],
        memoryEnabled: memorySettingsAfter.body?.enabled_saffron_search,
        memoryTextPresent: Boolean(memoryAfter.body?.memory),
        memoryUpdatedAt: memoryAfter.body?.updated_at,
        appStartMemoryFeature: appStartAfter.body?.features?.memory,
        appStartAiPoweredArtifactsFeature: appStartAfter.body?.features?.ai_powered_artifacts,
        appStartArtifactsAccountSetting: appStartAfter.body?.account?.settings?.enabled_artifacts_attachments,
        actionReceipts: [memoryImport.body?.receipt?.action].filter(Boolean),
        skillsMovedLink: {
          text: 'Skills have moved to Customize.',
          href: '/customize/skills',
        },
      },
      connectorsSection: {
        dataSection: 'connectors',
        bootstrapConnectorCount: mcpBootstrap.body?.connectors?.length ?? 0,
        bootstrapSkillCount: mcpBootstrap.body?.skills?.length ?? 0,
        bootstrapSearchQuery: 'Code',
        bootstrapSearchSkillCount: mcpBootstrapSearch.body?.skills?.length ?? 0,
        bootstrapSearchSkillNames: mcpBootstrapSearch.body?.skills?.map((skill) => skill.name) ?? [],
      },
      claudeCodeSection: {
        dataSection: 'developer',
        oauthTokenCount: oauthTokens.body?.tokens?.length ?? 0,
        referralEligible: referralEligibility.body?.eligible,
        userSettingsChecksum: claudeCodeUserSettingsAfter.body?.checksum,
        dispatchNotificationEntry: claudeCodeUserSettingsAfter.body?.content?.entries?.['ccd/dframe-starred-cowork-remote'],
        actionReceipts: [tokenDelete.body?.receipt?.action, codeManage.body?.receipt?.action].filter(Boolean),
      },
      chromeSection: {
        dataSection: 'experience',
        policy: capabilityUpdate.body?.settings?.browser_extension_default_policy,
        experienceEnabled: enabledExperience(experience.body, 'claude_web')?.enabled,
        experienceCount: Array.isArray(experience.body?.experiences) ? experience.body.experiences.length : 0,
        rulesPlacements: Object.keys(experience.body?.rules?.placements ?? {}),
        ravenEligible: ravenEligible.body?.eligible,
      },
      validation: {
        malformedDomainsStatus: malformedDomains.status,
        malformedPolicyStatus: malformedPolicy.status,
        malformedAppearanceStatus: malformedAppearance.status,
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, dialogWidth: 860, sidebarWidth: 260, contentMaxWidth: 560 },
        { width: 1280, height: 720, dialogWidth: 840, sidebarWidth: 250, contentMaxWidth: 540 },
        { width: 900, height: 1100, dialogWidth: 820, sidebarWidth: 240, contentMaxWidth: 520 },
        { width: 390, height: 844, dialogWidth: 390, sidebarWidth: 390, contentMaxWidth: 342 },
      ],
      controlStates: {
        capabilityToggles: ['off', 'hover', 'focus-visible', 'on'],
        connectorRows: ['default', 'hover', 'external-link'],
        claudeCodeRows: ['default', 'hover', 'running', 'complete'],
        chromePolicySegment: ['ask', 'allow', 'deny', 'focus-visible'],
      },
    },
  });

  return {
    actionId: 'settings-capabilities-developer',
    updateStatus: capabilityUpdate.status,
    mcpBootstrapStatus: mcpBootstrap.status,
    mcpBootstrapSearchStatus: mcpBootstrapSearch.status,
    oauthTokensStatus: oauthTokens.status,
    experienceStatus: experience.status,
    validationStatuses: [malformedDomains.status, malformedPolicy.status, malformedAppearance.status],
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
    'settings',
    '--route',
    '/settings/capabilities,/settings/customize-connectors,/settings/developer,/settings/experience',
    '--action',
    'load and update capability connector claude code and chrome settings',
    '--source',
    'local-controlled-settings-capabilities-developer',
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

function networkEvent(step, method, requestPath, response, requestBody) {
  return {
    step,
    method,
    path: requestPath,
    status: response.status,
    requestHeaders: safeJsonHeaders(),
    ...(requestBody === undefined ? {} : { requestBody }),
    responseBody: response.body,
  };
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
  };
}

function evidenceNotes({ updateStatus, mcpBootstrapStatus, oauthTokensStatus, experienceStatus }) {
  return [
    '# settings-capabilities-developer',
    '',
    `- Capability update status: ${updateStatus}`,
    `- MCP bootstrap status: ${mcpBootstrapStatus}`,
    `- Claude Code OAuth token list status: ${oauthTokensStatus}`,
    `- Claude in Chrome experience status: ${experienceStatus}`,
    '- Includes MCP bootstrap searchQuery evidence for connector/skill filtering.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- No OAuth authorization, extension install, browser permission mutation, or credential deletion is executed beyond local mock receipts.',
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

async function putJson(url, body) {
  const response = await fetch(url, {
    method: 'PUT',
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

function enabledExperience(payload, key) {
  return Array.isArray(payload?.experiences)
    ? payload.experiences.find((experience) => experience?.key === key && experience.enabled === true)
    : payload?.experiences?.[key];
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
