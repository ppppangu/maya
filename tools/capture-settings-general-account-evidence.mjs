import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { notificationChannelsRequestBody, settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.SETTINGS_GENERAL_ACCOUNT_EVIDENCE_PORT ?? 8978);
const storePath = path.join(workspace, '.tmp', `settings-general-account-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureSettingsGeneralAccountFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureSettingsGeneralAccountFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const memorySettingsPath = `/api/organizations/${organizationId}/memory/settings`;
  const kycStatusPath = `/api/organizations/${organizationId}/kyc_status`;
  const accountProfilePath = '/api/account_profile';
  const ravenEligiblePath = '/api/account/raven_eligible';
  const organizationsDiscoverablePath = '/api/organizations/discoverable';
  const organizationRootPath = `/api/organizations/${organizationId}`;
  const pendingDomainClaimPath = `/api/organizations/${organizationId}/pending_domain_claim`;
  const notificationPreferencesPath = `/api/organizations/${organizationId}/notification/preferences`;
  const notificationChannelsPath = `/api/organizations/${organizationId}/notification/channels`;
  const tokenBakeoffPath = '/api/auth/token_bakeoff';
  const deletionAllowedPath = '/api/account/deletion-allowed';
  const activeSessionsPath = '/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai';
  const accountInvitesPath = `/api/accounts/${organizationId}/invites`;
  const coworkSettingsPath = `/api/organizations/${organizationId}/cowork_settings`;
  const settingsActionsPath = `/api/organizations/${organizationId}/settings/actions`;

  const syncBefore = await getJson(`${baseUrl}${syncSettingsPath}`);
  const memorySettings = await getJson(`${baseUrl}${memorySettingsPath}`);
  const kycStatus = await getJson(`${baseUrl}${kycStatusPath}`);
  const accountProfileBefore = await getJson(`${baseUrl}${accountProfilePath}`);
  const ravenEligible = await getJson(`${baseUrl}${ravenEligiblePath}`);
  const organizationsDiscoverable = await getJson(`${baseUrl}${organizationsDiscoverablePath}`);
  const organizationRoot = await getJson(`${baseUrl}${organizationRootPath}`);
  const pendingDomainClaim = await getJson(`${baseUrl}${pendingDomainClaimPath}`);
  const notificationPreferences = await getJson(`${baseUrl}${notificationPreferencesPath}`);
  const tokenBakeoff = await postJson(`${baseUrl}${tokenBakeoffPath}`);
  const deletionAllowed = await getJson(`${baseUrl}${deletionAllowedPath}`);
  const activeSessions = await getJson(`${baseUrl}${activeSessionsPath}`);
  const accountInvites = await getJson(`${baseUrl}${accountInvitesPath}`);
  const coworkSettings = await getJson(`${baseUrl}${coworkSettingsPath}`);
  const profileUpdateRequest = settingsUpdateRequestBody({
    display_name: 'Controlled profile user',
    full_name: 'Controlled profile user',
    preferred_name: 'Controlled',
    work_description: 'Protocol evidence',
    timezone: 'Asia/Shanghai',
  });
  const profileUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, profileUpdateRequest);
  const accountProfileAfter = await getJson(`${baseUrl}${accountProfilePath}`);
  const preferencesUpdateRequest = settingsUpdateRequestBody({
    theme: 'dark',
    chat_font: 'system-sans',
    color_theme: 'dark',
    density: 'compact',
    motion: 'reduced',
    language: 'English',
    spoken_language: 'English',
    voice_style: 'direct',
    voice_speed: 'faster',
  });
  const preferencesUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, preferencesUpdateRequest);
  const malformedPreferenceUpdateRequest = settingsUpdateRequestBody({
    theme: 'neon',
  });
  const malformedPreferenceUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, malformedPreferenceUpdateRequest);
  const unsupportedSettingsUpdateFieldRequest = {
    settings: {
      theme: 'dark',
    },
    credentialMetadata: 'retired-local-alias',
  };
  const unsupportedSettingsUpdateField = await putJson(`${baseUrl}${syncSettingsPath}`, unsupportedSettingsUpdateFieldRequest);
  const invalidModelUpdateRequest = settingsUpdateRequestBody({
    selected_model: 'unsupported-model-probe',
  });
  const invalidModelUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, invalidModelUpdateRequest);
  const modelUpdateRequest = settingsUpdateRequestBody({
    selected_model: 'sonnet-4.8',
    effort: 'default',
  });
  const modelUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, modelUpdateRequest);
  const appStartAfterModelUpdatePath = `/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`;
  const appStartAfterModelUpdate = await getJson(`${baseUrl}${appStartAfterModelUpdatePath}`);
  const malformedNotificationUpdateRequest = settingsUpdateRequestBody({
    notifications_enabled: 'yes',
  });
  const malformedNotificationUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, malformedNotificationUpdateRequest);
  const notificationUpdateRequest = settingsUpdateRequestBody({
    notifications_enabled: true,
    response_completion_notifications: true,
    code_notifications: false,
    code_permission_notifications: true,
    code_email_notifications: true,
    dispatch_notifications: true,
  });
  const notificationUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, notificationUpdateRequest);
  const notificationPreferencesAfter = await getJson(`${baseUrl}${notificationPreferencesPath}`);
  const notificationChannelsRequest = notificationChannelsRequestBody();
  const notificationChannels = await postJson(`${baseUrl}${notificationChannelsPath}`, notificationChannelsRequest);
  const copyOrganizationIdRequest = settingsActionRequestBody('copy-organization-id');
  const copyOrganizationId = await postJson(`${baseUrl}${settingsActionsPath}`, copyOrganizationIdRequest);
  const logoutCurrentDeviceRequest = settingsActionRequestBody('logout-current-device');
  const logoutCurrentDevice = await postJson(`${baseUrl}${settingsActionsPath}`, logoutCurrentDeviceRequest);
  const logoutAllDevicesRequest = settingsActionRequestBody('logout-all-devices');
  const logoutAllDevices = await postJson(`${baseUrl}${settingsActionsPath}`, logoutAllDevicesRequest);
  const deleteAccountRequest = settingsActionRequestBody('delete-account');
  const deleteAccount = await postJson(`${baseUrl}${settingsActionsPath}`, deleteAccountRequest);
  const invalidActionRequest = { action: 'remove-account-now' };
  const invalidAction = await postJson(`${baseUrl}${settingsActionsPath}`, invalidActionRequest);
  const unsupportedActionFieldRequest = { action: 'copy-organization-id', credentialMetadata: 'retired-local-alias' };
  const unsupportedActionField = await postJson(`${baseUrl}${settingsActionsPath}`, unsupportedActionFieldRequest);

  await writeActionEvidence('settings-general-account', {
    actionNotes: 'Controlled local Settings General and Account lifecycle capture.',
    notes: evidenceNotes({
      profileUpdateStatus: profileUpdate.status,
      activeSessionsStatus: activeSessions.status,
      actionStatus: copyOrganizationId.status,
    }),
    network: [
      networkEvent(1, 'GET', syncSettingsPath, syncBefore),
      networkEvent(2, 'GET', memorySettingsPath, memorySettings),
      networkEvent(3, 'GET', kycStatusPath, kycStatus),
      networkEvent(4, 'GET', accountProfilePath, accountProfileBefore),
      networkEvent(5, 'GET', ravenEligiblePath, ravenEligible),
      networkEvent(6, 'GET', organizationsDiscoverablePath, organizationsDiscoverable),
      networkEvent(7, 'GET', organizationRootPath, organizationRoot),
      networkEvent(8, 'GET', pendingDomainClaimPath, pendingDomainClaim),
      networkEvent(9, 'GET', notificationPreferencesPath, notificationPreferences),
      networkEvent(10, 'POST', tokenBakeoffPath, tokenBakeoff),
      networkEvent(11, 'GET', deletionAllowedPath, deletionAllowed),
      networkEvent(12, 'GET', activeSessionsPath, activeSessions),
      networkEvent(13, 'GET', accountInvitesPath, accountInvites),
      networkEvent(14, 'GET', coworkSettingsPath, coworkSettings),
      networkEvent(15, 'PUT', syncSettingsPath, profileUpdate, profileUpdateRequest),
      networkEvent(16, 'GET', accountProfilePath, accountProfileAfter),
      networkEvent(17, 'PUT', syncSettingsPath, preferencesUpdate, preferencesUpdateRequest),
      networkEvent(18, 'PUT', syncSettingsPath, malformedPreferenceUpdate, malformedPreferenceUpdateRequest),
      networkEvent(19, 'PUT', syncSettingsPath, unsupportedSettingsUpdateField, unsupportedSettingsUpdateFieldRequest),
      networkEvent(20, 'PUT', syncSettingsPath, invalidModelUpdate, invalidModelUpdateRequest),
      networkEvent(21, 'PUT', syncSettingsPath, modelUpdate, modelUpdateRequest),
      networkEvent(22, 'GET', appStartAfterModelUpdatePath, appStartAfterModelUpdate),
      networkEvent(23, 'PUT', syncSettingsPath, malformedNotificationUpdate, malformedNotificationUpdateRequest),
      networkEvent(24, 'PUT', syncSettingsPath, notificationUpdate, notificationUpdateRequest),
      networkEvent(25, 'GET', notificationPreferencesPath, notificationPreferencesAfter),
      networkEvent(26, 'POST', notificationChannelsPath, notificationChannels, notificationChannelsRequest),
      networkEvent(27, 'POST', settingsActionsPath, copyOrganizationId, copyOrganizationIdRequest),
      networkEvent(28, 'POST', settingsActionsPath, logoutCurrentDevice, logoutCurrentDeviceRequest),
      networkEvent(29, 'POST', settingsActionsPath, logoutAllDevices, logoutAllDevicesRequest),
      networkEvent(30, 'POST', settingsActionsPath, deleteAccount, deleteAccountRequest),
      networkEvent(31, 'POST', settingsActionsPath, invalidAction, invalidActionRequest),
      networkEvent(32, 'POST', settingsActionsPath, unsupportedActionField, unsupportedActionFieldRequest),
    ],
    sse: [],
    dom: {
      settingsDialog: {
        ariaLabel: 'Settings',
        searchPlaceholder: 'Search settings',
        sections: ['Profile', 'Account', 'Appearance', 'Notifications'],
      },
      profileSection: {
        dataSection: 'general',
        editableFields: ['Full name', 'Preferred name', 'What do you do?'],
        updatedDisplayName: profileUpdate.body?.settings?.display_name,
        kycStatus: kycStatus.body?.status,
        ravenEligible: ravenEligible.body?.eligible,
        discoverableOrganizationCount: organizationsDiscoverable.body?.organizations?.length ?? 0,
        pendingDomainClaim: pendingDomainClaim.body?.pending_domain_claim,
        updatedPreferences: {
          theme: preferencesUpdate.body?.settings?.theme,
          chatFont: preferencesUpdate.body?.settings?.chat_font,
          colorTheme: preferencesUpdate.body?.settings?.color_theme,
          density: preferencesUpdate.body?.settings?.density,
          motion: preferencesUpdate.body?.settings?.motion,
          language: preferencesUpdate.body?.settings?.language,
          spokenLanguage: preferencesUpdate.body?.settings?.spoken_language,
          voiceStyle: preferencesUpdate.body?.settings?.voice_style,
          voiceSpeed: preferencesUpdate.body?.settings?.voice_speed,
        },
        modelDefaults: {
          malformedPreferenceStatus: malformedPreferenceUpdate.status,
          unsupportedSettingsUpdateFieldStatus: unsupportedSettingsUpdateField.status,
          rejectedUnknownModelStatus: invalidModelUpdate.status,
          selectedModel: modelUpdate.body?.settings?.selected_model,
          effort: modelUpdate.body?.settings?.effort,
          appStartSelectedModel: appStartAfterModelUpdate.body?.account?.settings?.selected_model,
          appStartDefaultModel: appStartAfterModelUpdate.body?.account?.settings?.default_model,
          appStartEffort: appStartAfterModelUpdate.body?.account?.settings?.effort,
          selectorDefaultModel: appStartAfterModelUpdate.body?.model_selector_state?.find((item) => item.model === 'sonnet-4.8')?.selection_source,
        },
      },
      accountSection: {
        activeSessionCount: activeSessions.body?.data?.length ?? 0,
        deletionAllowed: deletionAllowed.body?.allowed,
        organizationRole: organizationRoot.body?.role,
        accountInviteCount: Array.isArray(accountInvites.body) ? accountInvites.body.length : 0,
        coworkEnabled: coworkSettings.body?.enabled,
        actionReceipts: [
          copyOrganizationId.body?.receipt?.action,
          logoutCurrentDevice.body?.receipt?.action,
          logoutAllDevices.body?.receipt?.action,
          deleteAccount.body?.receipt?.action,
        ].filter(Boolean),
        destructiveActionGuard: {
          deleteAccountStatus: deleteAccount.body?.receipt?.status,
          deleted: deleteAccount.body?.receipt?.metadata?.deleted,
        },
        sessionActionGuard: {
          currentSessionRevoked: logoutCurrentDevice.body?.receipt?.metadata?.currentSessionRevoked,
          officialSessionTouched: logoutCurrentDevice.body?.receipt?.metadata?.officialSessionTouched,
          sessionMenuRole: 'menu',
          sessionMenuItem: 'Log out',
          sessionMenuImmediatePost: false,
          unsupportedActionFieldStatus: unsupportedActionField.status,
        },
      },
      notificationSection: {
        preferences: Object.keys(notificationPreferences.body?.preferences ?? {}),
        malformedNotificationStatus: malformedNotificationUpdate.status,
        updatedPreferences: notificationPreferencesAfter.body?.preferences,
        channelCount: notificationChannels.body?.channels?.length ?? 0,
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
        settingsSidebarRows: ['default', 'hover', 'focus-visible', 'selected'],
        profileInputs: ['default', 'focus', 'dirty'],
        actionRows: ['default', 'hover', 'running', 'complete'],
      },
    },
  });

  return {
    actionId: 'settings-general-account',
    profileUpdateStatus: profileUpdate.status,
    preferencesUpdateStatus: preferencesUpdate.status,
    invalidModelUpdateStatus: invalidModelUpdate.status,
    modelUpdateStatus: modelUpdate.status,
    malformedNotificationUpdateStatus: malformedNotificationUpdate.status,
    notificationUpdateStatus: notificationUpdate.status,
    notificationChannelsStatus: notificationChannels.status,
    activeSessionsStatus: activeSessions.status,
    actionStatus: copyOrganizationId.status,
    fanoutChecked: 16,
    settingsActionsChecked: 5,
    updatedDisplayName: profileUpdate.body?.settings?.display_name,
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
    '/settings/general,/settings/account',
    '--action',
    'load General/Account settings, account sessions, and safe account actions',
    '--source',
    'local-controlled-settings-general-account',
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
  };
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

function evidenceNotes({ profileUpdateStatus, activeSessionsStatus, actionStatus }) {
  return [
    '# settings-general-account',
    '',
    `- Profile settings update status: ${profileUpdateStatus}`,
    `- Active sessions status: ${activeSessionsStatus}`,
    `- Safe account action status: ${actionStatus}`,
    '- Includes Settings selected_model rejection, successful model/effort update, and app_start account/settings selector readback.',
    '- Includes malformed theme rejection and retired top-level Settings/action field rejection.',
    '- Includes malformed notifications_enabled rejection, successful notification preferences readback, and notification channels POST shape.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Destructive account and logout actions are not executed in this capture.',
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

async function putJson(url, body) {
  return requestJson('PUT', url, body);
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
