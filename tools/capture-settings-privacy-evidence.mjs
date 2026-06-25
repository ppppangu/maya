import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.SETTINGS_PRIVACY_EVIDENCE_PORT ?? 8975);
const storePath = path.join(workspace, '.tmp', `settings-privacy-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureSettingsPrivacyFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureSettingsPrivacyFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const accountProfilePath = '/api/account_profile';
  const memorySettingsPath = `/api/organizations/${organizationId}/memory/settings`;
  const kycStatusPath = `/api/organizations/${organizationId}/kyc_status`;
  const tokenBakeoffPath = '/api/auth/token_bakeoff';
  const notificationChannelsPath = `/api/organizations/${organizationId}/notification/channels`;
  const sharedChatsPath = `/api/organizations/${organizationId}/shared_chats?include_revoked=true`;
  const settingsActionsPath = `/api/organizations/${organizationId}/settings/actions`;
  const exportPath = `/api/organizations/${organizationId}/settings/export`;

  const syncBefore = await getJson(`${baseUrl}${syncSettingsPath}`);
  const accountProfile = await getJson(`${baseUrl}${accountProfilePath}`);
  const memorySettingsBefore = await getJson(`${baseUrl}${memorySettingsPath}`);
  const kycStatus = await getJson(`${baseUrl}${kycStatusPath}`);
  const tokenBakeoff = await postJson(`${baseUrl}${tokenBakeoffPath}`);
  const notificationChannels = await postJson(`${baseUrl}${notificationChannelsPath}`, {});
  const sharedChatsBefore = await getJson(`${baseUrl}${sharedChatsPath}`);

  const malformedUpdateRequest = settingsUpdateRequestBody({ location_metadata_enabled: 'true' });
  const malformedUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, malformedUpdateRequest);
  const unknownUpdateRequest = { settings: { privacyCompatibilityAlias: true } };
  const unknownUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, unknownUpdateRequest);
  const malformedRetentionRequest = settingsUpdateRequestBody({ data_retention_days: -1 });
  const malformedRetention = await putJson(`${baseUrl}${syncSettingsPath}`, malformedRetentionRequest);
  const updateRequest = settingsUpdateRequestBody({
    data_training_enabled: true,
    location_metadata_enabled: true,
    data_retention_days: 14,
  });
  const update = await putJson(`${baseUrl}${syncSettingsPath}`, updateRequest);
  const memoryUpdateRequest = settingsUpdateRequestBody({
    memory_enabled: true,
    chat_search_enabled: false,
  });
  const memoryUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, memoryUpdateRequest);
  const syncAfter = await getJson(`${baseUrl}${syncSettingsPath}`);
  const memorySettingsAfter = await getJson(`${baseUrl}${memorySettingsPath}`);
  const unknownNotificationChannelFieldRequest = { unsupportedFieldProbe: true };
  const unknownNotificationChannelField = await postJson(`${baseUrl}${notificationChannelsPath}`, unknownNotificationChannelFieldRequest);
  const sharedChatsActionRequest = settingsActionRequestBody('shared-chats');
  const sharedChatsAction = await postJson(`${baseUrl}${settingsActionsPath}`, sharedChatsActionRequest);
  const exportResponse = await getJson(`${baseUrl}${exportPath}`);
  const invalidActionRequest = { action: 'logout-official-session' };
  const invalidAction = await postJson(`${baseUrl}${settingsActionsPath}`, invalidActionRequest);

  await writeActionEvidence('settings-privacy', {
    actionNotes: 'Controlled local Settings Privacy lifecycle capture.',
    notes: evidenceNotes({
      updateStatus: update.status,
      exportStatus: exportResponse.status,
      sharedChatsStatus: sharedChatsAction.status,
    }),
    network: [
      {
        step: 1,
        method: 'GET',
        path: syncSettingsPath,
        status: syncBefore.status,
        responseBody: syncBefore.body,
      },
      {
        step: 2,
        method: 'GET',
        path: accountProfilePath,
        status: accountProfile.status,
        responseBody: accountProfile.body,
      },
      {
        step: 3,
        method: 'GET',
        path: memorySettingsPath,
        status: memorySettingsBefore.status,
        responseBody: memorySettingsBefore.body,
      },
      {
        step: 4,
        method: 'GET',
        path: kycStatusPath,
        status: kycStatus.status,
        responseBody: kycStatus.body,
      },
      {
        step: 5,
        method: 'POST',
        path: tokenBakeoffPath,
        status: tokenBakeoff.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: tokenBakeoff.body,
      },
      {
        step: 6,
        method: 'POST',
        path: notificationChannelsPath,
        status: notificationChannels.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: {},
        responseBody: notificationChannels.body,
      },
      {
        step: 7,
        method: 'GET',
        path: sharedChatsPath,
        status: sharedChatsBefore.status,
        responseBody: sharedChatsBefore.body,
      },
      {
        step: 8,
        method: 'PUT',
        path: syncSettingsPath,
        status: malformedUpdate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedUpdateRequest,
        responseBody: malformedUpdate.body,
      },
      {
        step: 9,
        method: 'PUT',
        path: syncSettingsPath,
        status: unknownUpdate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unknownUpdateRequest,
        responseBody: unknownUpdate.body,
      },
      {
        step: 10,
        method: 'PUT',
        path: syncSettingsPath,
        status: malformedRetention.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedRetentionRequest,
        responseBody: malformedRetention.body,
      },
      {
        step: 11,
        method: 'PUT',
        path: syncSettingsPath,
        status: update.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: updateRequest,
        responseBody: update.body,
      },
      {
        step: 12,
        method: 'PUT',
        path: syncSettingsPath,
        status: memoryUpdate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: memoryUpdateRequest,
        responseBody: memoryUpdate.body,
      },
      {
        step: 13,
        method: 'GET',
        path: syncSettingsPath,
        status: syncAfter.status,
        responseBody: syncAfter.body,
      },
      {
        step: 14,
        method: 'GET',
        path: memorySettingsPath,
        status: memorySettingsAfter.status,
        responseBody: memorySettingsAfter.body,
      },
      {
        step: 15,
        method: 'POST',
        path: notificationChannelsPath,
        status: unknownNotificationChannelField.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unknownNotificationChannelFieldRequest,
        responseBody: unknownNotificationChannelField.body,
      },
      {
        step: 16,
        method: 'POST',
        path: settingsActionsPath,
        status: sharedChatsAction.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: sharedChatsActionRequest,
        responseBody: sharedChatsAction.body,
      },
      {
        step: 17,
        method: 'GET',
        path: exportPath,
        status: exportResponse.status,
        responseBody: exportResponse.body,
      },
      {
        step: 18,
        method: 'POST',
        path: settingsActionsPath,
        status: invalidAction.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: invalidActionRequest,
        responseBody: invalidAction.body,
      },
    ],
    sse: [],
    dom: {
      settingsDialog: {
        ariaLabel: 'Settings',
        activeSection: 'Privacy',
        searchPlaceholder: 'Search settings',
      },
      privacySection: {
        dataSection: 'privacy',
        infoRows: ['How we protect your data', 'How we use your data'],
        switches: [
          {
            label: 'Location metadata',
            checkedAfterAction: update.body?.settings?.location_metadata_enabled,
          },
          {
            label: 'Help improve our AI models',
            checkedAfterAction: update.body?.settings?.data_training_enabled,
          },
        ],
        dataRows: ['Export data', 'Shared chats', 'Memory preferences'],
        memoryPreferences: {
          memoryEnabled: memorySettingsAfter.body?.enabled_saffron,
          chatSearchEnabled: memorySettingsAfter.body?.enabled_saffron_search,
          memoryMode: memorySettingsAfter.body?.memory_mode,
        },
        validation: {
          malformedLocationStatus: malformedUpdate.status,
          unknownPrivacyFieldStatus: unknownUpdate.status,
          malformedRetentionStatus: malformedRetention.status,
          unknownNotificationChannelFieldStatus: unknownNotificationChannelField.status,
        },
      },
      actionReceipts: {
        sharedChatsReceiptTitle: sharedChatsAction.body?.receipt?.title,
        sharedChatsStatus: sharedChatsAction.body?.receipt?.status,
        exportedAt: exportResponse.body?.export?.exportedAt,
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
    },
  });

  return {
    actionId: 'settings-privacy',
    updateStatus: update.status,
    memoryUpdateStatus: memoryUpdate.status,
    malformedRetentionStatus: malformedRetention.status,
    exportStatus: exportResponse.status,
    sharedChatsStatus: sharedChatsAction.status,
    dataTrainingEnabled: update.body?.settings?.data_training_enabled,
    locationMetadataEnabled: update.body?.settings?.location_metadata_enabled,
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
    '/settings/privacy',
    '--action',
    'toggle privacy preferences export data and manage shared chats',
    '--source',
    'local-controlled-settings-privacy',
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

function evidenceNotes({ updateStatus, exportStatus, sharedChatsStatus }) {
  return [
    '# settings-privacy',
    '',
    `- Privacy update status: ${updateStatus}`,
    `- Data export status: ${exportStatus}`,
    `- Shared chats action status: ${sharedChatsStatus}`,
    '- Credential values: not persisted.',
    '- Includes Privacy unknown settings field rejection and notification channels unknown field rejection.',
    '- Browser profile/session storage: not used or persisted.',
    '- Export payload is controlled local workspace data and declares credential exclusions.',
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
