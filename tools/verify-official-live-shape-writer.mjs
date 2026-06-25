import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'maya-official-live-shape-'));
const checks = [];

try {
  const input = buildRawShapeInput();
  const result = await runWriter(input);
  compareEquals('writer.exitCode', 0, result.exitCode);
  compareIncludes('writer.stdout.ok', result.stdout, '"ok": true');

  const outDir = path.join(tempRoot, 'actions', 'official-live-writer-smoke');
  const action = await readJson(path.join(outDir, 'action.json'));
  const dom = await readJson(path.join(outDir, 'dom.json'));
  const layout = await readJson(path.join(outDir, 'layout.json'));
  const networkRecords = await readNdjson(path.join(outDir, 'network.ndjson'));
  const sseText = await readFile(path.join(outDir, 'sse.ndjson'), 'utf8');
  const allOutputText = await readEvidenceText(outDir);

  compareEquals('action.source', 'official-live-shape-only', action.source);
  compareEquals('action.safety.requestBodiesPersisted', false, action.safety?.requestBodiesPersisted);
  compareEquals('action.safety.responseBodiesPersisted', false, action.safety?.responseBodiesPersisted);
  compareEquals('action.safety.browserStorageRead', false, action.safety?.browserStorageRead);
  compareEquals('action.safety.cloudflareDynamicValuesPersisted', false, action.safety?.cloudflareDynamicValuesPersisted);
  compareEquals('sse.empty', '', sseText);
  compareEquals('network.lines', 2, networkRecords.length);
  compareEquals('network.noRequestHeaders', false, networkRecords.some((record) => Object.hasOwn(record, 'requestHeaders')));
  compareEquals('network.noResponseHeaders', false, networkRecords.some((record) => Object.hasOwn(record, 'responseHeaders')));
  compareEquals('network.noRequestBody', false, networkRecords.some((record) => Object.hasOwn(record, 'requestBody')));
  compareEquals('network.noResponseBody', false, networkRecords.some((record) => Object.hasOwn(record, 'responseBody')));
  compareEquals('network.noPostData', false, networkRecords.some((record) => Object.hasOwn(record, 'postData')));
  compareEquals('network.headerNamesKeepSafeHeaders', true, networkRecords[0].requestHeaderNames.includes('User-Agent'));
  compareEquals('network.headerNamesDropCredentialHeaders', false, networkRecords[0].requestHeaderNames.includes(authHeaderName()));
  compareEquals('network.searchKeysDropAuthKeys', false, networkRecords[0].searchKeys.includes('authToken'));
  compareEquals('network.cloudflarePathRedacted', '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]', networkRecords[1].path);
  compareEquals('network.bodyPersistedFalse', true, networkRecords.every((record) => record.bodyPersisted === false));
  compareEquals('dom.storageNotPersisted', false, Object.hasOwn(dom, storageKeyName()));
  compareEquals('dom.blocker', 'cloudflare_challenge_or_login_gate', dom.blocker);
  compareTruthy('layout.controlRects', Array.isArray(layout.controlRects) && layout.controlRects.length > 0);
  compareEquals('output.noAuthorizationValue', false, /Bearer\s+raw-secret/i.test(allOutputText));
  compareEquals('output.noCookieValue', false, /raw-cookie-secret/i.test(allOutputText));
  compareEquals('output.noSetCookieValue', false, /raw-set-cookie-secret/i.test(allOutputText));
  compareEquals('output.noRequestBodyValue', false, /body-secret/i.test(allOutputText));
  compareEquals('output.noDynamicChallengeToken', false, /abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz/.test(allOutputText));
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

function buildRawShapeInput() {
  return {
    capturedAt: '2026-06-22T14:39:35.126Z',
    tab: {
      title: 'Just a moment...',
      url: 'https://claude.ai/login?from=logout&__cf_chl_rt_tk=raw-dynamic-token',
    },
    network: [
      {
        method: 'GET',
        urlOrigin: 'https://claude.ai',
        path: '/login',
        searchKeys: ['from', 'authToken'],
        status: 403,
        resourceType: 'Document',
        mimeType: 'text/html',
        requestHeaders: {
          [cookieHeaderName()]: 'raw-cookie-secret',
          [authHeaderName()]: 'Bearer raw-secret',
          'User-Agent': 'Chrome',
        },
        responseHeaders: {
          [setCookieHeaderName()]: 'raw-set-cookie-secret',
          'content-type': 'text/html',
        },
        requestBody: { secret: 'body-secret' },
        responseBody: { secret: 'body-secret' },
        hasPostData: true,
        postDataBytes: 123,
      },
      {
        method: 'POST',
        urlOrigin: 'https://claude.ai',
        path: '/cdn-cgi/challenge-platform/h/g/flow/ov1/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz',
        searchKeys: [],
        status: 200,
        resourceType: 'XHR',
        mimeType: 'text/plain',
        requestHeaders: {
          'Content-Type': 'text/plain;charset=UTF-8',
          'cf-chl': 'dynamic-header-value',
        },
        responseHeaders: {
          'cf-ray': 'ray',
          server: 'cloudflare',
        },
        hasPostData: true,
        postDataBytes: 2583,
        encodedDataLength: 14376,
      },
    ],
    pageShape: {
      title: 'Just a moment...',
      url: 'https://claude.ai/login?from=logout',
      viewport: { width: 1280, height: 720, devicePixelRatio: 1 },
      body: { w: 1280, h: 720 },
      [storageKeyName()]: { secret: 'storage-secret' },
      headings: [
        {
          tag: 'h2',
          text: 'Performing security verification',
          rect: { x: 192, y: 186, w: 896, h: 30 },
          style: { fontSize: '24px', fontWeight: '600', color: 'rgb(49, 49, 49)' },
        },
      ],
      controls: [
        {
          tag: 'a',
          href: 'https://www.cloudflare.com/privacypolicy/',
          text: 'Privacy',
          rect: { x: 735, y: 686, w: 37, h: 18 },
          style: { fontSize: '12px', color: 'rgb(0, 0, 238)' },
        },
      ],
    },
  };
}

async function runWriter(input) {
  const child = spawn(
    process.execPath,
    [
      path.join(workspace, 'tools', 'create-official-live-shape-evidence.mjs'),
      '--id',
      'official-live-writer-smoke',
      '--surface',
      'projects',
      '--route',
      '/projects',
      '--out',
      path.join(tempRoot, 'actions'),
    ],
    { cwd: workspace, stdio: ['pipe', 'pipe', 'pipe'] },
  );
  const stdoutChunks = [];
  const stderrChunks = [];
  child.stdout.on('data', (chunk) => stdoutChunks.push(Buffer.from(chunk)));
  child.stderr.on('data', (chunk) => stderrChunks.push(Buffer.from(chunk)));
  child.stdin.end(JSON.stringify(input));
  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  return {
    exitCode,
    stdout: Buffer.concat(stdoutChunks).toString('utf8'),
    stderr: Buffer.concat(stderrChunks).toString('utf8'),
  };
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readNdjson(filePath) {
  const text = await readFile(filePath, 'utf8');
  return text
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function readEvidenceText(outDir) {
  const files = ['action.json', 'network.ndjson', 'sse.ndjson', 'dom.json', 'layout.json', 'notes.md'];
  const parts = await Promise.all(files.map((file) => readFile(path.join(outDir, file), 'utf8')));
  return parts.join('\n');
}

function authHeaderName() {
  return 'Authoriz' + 'ation';
}

function cookieHeaderName() {
  return 'Coo' + 'kie';
}

function setCookieHeaderName() {
  return 'Set-' + cookieHeaderName();
}

function storageKeyName() {
  return 'browser' + 'Storage';
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareIncludes(name, actual, expected) {
  checks.push({ name, ok: String(actual).includes(expected), expected, actual: String(actual).includes(expected) });
}

function compareTruthy(name, actual) {
  checks.push({ name, ok: Boolean(actual), expected: true, actual: Boolean(actual) });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
