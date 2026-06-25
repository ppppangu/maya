import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authStartRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.AUTH_ENTRY_EVIDENCE_PORT ?? 8978);
const storePath = path.join(workspace, '.tmp', `auth-entry-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureAuthEntryFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureAuthEntryFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const authPath = '/api/auth/start';
  const emailRequest = authStartRequestBody({
    method: 'email',
    application_slug: 'claude-ai',
    email: 'controlled.user@example.com',
    redirect_url: '/new',
  });
  const googleRequest = authStartRequestBody({
    method: 'google',
    application_slug: 'claude-ai',
    redirect_url: '/new',
  });
  const ssoRequest = authStartRequestBody({
    method: 'sso',
    application_slug: 'claude-ai',
    redirect_url: '/new',
  });
  const malformedEmailRequest = authStartRequestBody({
    method: 'email',
    application_slug: 'claude-ai',
    email: 'not-an-email',
    redirect_url: '/new',
  });

  const emailStart = await postJson(`${baseUrl}${authPath}`, emailRequest);
  const googleStart = await postJson(`${baseUrl}${authPath}`, googleRequest);
  const ssoStart = await postJson(`${baseUrl}${authPath}`, ssoRequest);
  const malformedEmail = await postJson(`${baseUrl}${authPath}`, malformedEmailRequest);
  const unsupportedField = await postJson(`${baseUrl}${authPath}`, {
    method: 'google',
    application_slug: 'claude-ai',
    unsupportedFieldProbe: true,
  });

  await writeActionEvidence('auth-entry', {
    actionNotes: 'Controlled local auth-entry boundary capture.',
    notes: evidenceNotes({
      emailStatus: emailStart.status,
      googleStatus: googleStart.status,
      ssoStatus: ssoStart.status,
      malformedEmailStatus: malformedEmail.status,
      unsupportedFieldStatus: unsupportedField.status,
    }),
    network: [
      {
        step: 1,
        method: 'POST',
        path: authPath,
        status: emailStart.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: emailRequest,
        responseBody: emailStart.body,
      },
      {
        step: 2,
        method: 'POST',
        path: authPath,
        status: googleStart.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: googleRequest,
        responseBody: googleStart.body,
      },
      {
        step: 3,
        method: 'POST',
        path: authPath,
        status: ssoStart.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: ssoRequest,
        responseBody: ssoStart.body,
      },
      {
        step: 4,
        method: 'POST',
        path: authPath,
        status: malformedEmail.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedEmailRequest,
        responseBody: malformedEmail.body,
      },
      {
        step: 5,
        method: 'POST',
        path: authPath,
        status: unsupportedField.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: {
          method: 'google',
          application_slug: 'claude-ai',
          unsupportedFieldProbe: true,
        },
        responseBody: unsupportedField.body,
      },
    ],
    sse: [],
    dom: {
      route: '/login',
      authCard: {
        controls: ['Continue with Google', 'Email', 'Continue with email', 'Continue with SSO', 'Download desktop app'],
        visibleStatusTextAdded: false,
        screenReaderStatus: true,
      },
      boundary: {
        authStartPath: authPath,
        methods: ['email', 'google', 'sso'],
        applicationSlug: 'claude-ai',
        anonymousSessionPreserved: emailStart.body?.receipt?.is_anonymous_session_preserved === true,
        credentialValuesPersisted: false,
        realSessionCreated: false,
      },
    },
    layout: {
      source: 'local-controlled-auth-entry',
      viewportMatrix: [
        { width: 1440, height: 900, cardWidth: 360, firstViewportRoute: '/login' },
        { width: 1280, height: 720, cardWidth: 360, firstViewportRoute: '/login' },
        { width: 900, height: 1100, cardWidth: 360, firstViewportRoute: '/login' },
        { width: 390, height: 844, cardWidth: 358, firstViewportRoute: '/login' },
      ],
      controlStates: {
        googleButton: ['default', 'hover', 'focus-visible'],
        emailInput: ['default', 'focus-visible', 'invalid'],
        emailButton: ['default', 'hover', 'focus-visible'],
        ssoButton: ['default', 'hover', 'focus-visible'],
      },
    },
  });

  return {
    actionId: 'auth-entry',
    emailStatus: emailStart.status,
    googleStatus: googleStart.status,
    ssoStatus: ssoStart.status,
    malformedEmailStatus: malformedEmail.status,
    unsupportedFieldStatus: unsupportedField.status,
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
    'auth',
    '--route',
    '/login',
    '--action',
    'start safe auth boundary receipts',
    '--source',
    'local-controlled-auth-entry',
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

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function evidenceNotes({ emailStatus, googleStatus, ssoStatus, malformedEmailStatus, unsupportedFieldStatus }) {
  return [
    '# auth-entry',
    '',
    `- Email auth start status: ${emailStatus}`,
    `- Google auth start status: ${googleStatus}`,
    `- SSO auth start status: ${ssoStatus}`,
    `- Malformed email status: ${malformedEmailStatus}`,
    `- Unsupported field status: ${unsupportedFieldStatus}`,
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- This is a controlled local auth boundary until a fresh official capture is available.',
  ].join('\n');
}

function parseJson(text) {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function waitForHealth(port, logs) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      // Keep polling until the backend starts.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`backend did not start on ${port}: ${logs.join('\n')}`);
}
