import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
const actionId = requiredArg(args, 'id');
const surface = requiredArg(args, 'surface');
const route = requiredArg(args, 'route');
const actionLabel = args.action ?? `capture official ${surface} live shape`;
const outRoot = path.resolve(workspace, args.out ?? 'projects/claude-protocol/protocol-captures/actions');
const outDir = path.join(outRoot, safeSegment(actionId));
const input = await readStdinJson();

assertSafeEvidencePath(outDir);

const pageShape = input.pageShape ?? {};
const action = {
  id: safeSegment(actionId),
  surface,
  route,
  action: actionLabel,
  createdAt: safeDate(input.capturedAt),
  source: 'official-live-shape-only',
  viewportMatrix: viewportMatrixFrom(pageShape.viewport),
  safety: {
    credentialValuesPersisted: false,
    browserProfileDataPersisted: false,
    controlledPromptOrResponseMayBePersisted: false,
    omittedCredentialHeaderNames: [],
    requestBodiesPersisted: false,
    responseBodiesPersisted: false,
    browserStorageRead: false,
    cloudflareDynamicValuesPersisted: false,
  },
};

const network = Array.isArray(input.network) ? input.network.map(sanitizeNetworkRecord).filter(Boolean) : [];
const dom = sanitizeDom(input, pageShape);
const layout = sanitizeLayout(pageShape, dom);
const notes = sanitizeNotes(input.notes ?? defaultNotes({ surface, route, blocked: Boolean(dom.blocker) }));

await mkdir(outDir, { recursive: true });
await writeSafeFile(path.join(outDir, 'action.json'), `${JSON.stringify(action, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'network.ndjson'), toNdjson(network));
await writeSafeFile(path.join(outDir, 'sse.ndjson'), '');
await writeSafeFile(path.join(outDir, 'dom.json'), `${JSON.stringify(dom, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'layout.json'), `${JSON.stringify(layout, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'notes.md'), `${notes.trim()}\n`);

console.log(
  JSON.stringify(
    {
      ok: true,
      outDir: relativePath(outDir),
      source: action.source,
      networkLines: network.length,
      blocked: dom.blocker ?? null,
    },
    null,
    2,
  ),
);

function sanitizeNetworkRecord(record, index) {
  if (!record || typeof record !== 'object') return undefined;
  const method = stringOrNull(record.method);
  const pathValue = sanitizePathValue(record.path ?? record.url ?? record.request?.url);
  if (!method || !pathValue) return undefined;

  const requestHeaderNames = headerNames(record.requestHeaders ?? record.request?.headers);
  const responseHeaderNames = headerNames(record.responseHeaders ?? record.response?.headers);
  const status = integerOrNull(record.status ?? record.response?.status);
  const origin = sanitizeOrigin(record.origin ?? record.urlOrigin ?? record.request?.origin ?? record.request?.url ?? record.url);
  const blockedBy = isCloudflareRecord(record, pathValue, origin) ? 'cloudflare_challenge' : undefined;

  return {
    step: integerOrNull(record.step) ?? index + 1,
    source: 'official-live-shape-only',
    ...(blockedBy ? { blockedBy } : {}),
    method,
    origin,
    path: pathValue,
    searchKeys: sanitizeSearchKeys(record.searchKeys),
    status,
    resourceType: stringOrNull(record.resourceType) ?? stringOrNull(record.type),
    mimeType: stringOrNull(record.mimeType),
    requestHeaderNames,
    responseHeaderNames,
    bodyPersisted: false,
    credentialValuesPersisted: false,
    browserProfileDataPersisted: false,
    hasPostData: Boolean(record.hasPostData),
    postDataBytes: Boolean(record.hasPostData) ? integerOrNull(record.postDataBytes) ?? 0 : 0,
    encodedDataLength: integerOrNull(record.encodedDataLength),
    omittedCredentialHeaderNames: [],
  };
}

function sanitizeDom(input, pageShape) {
  const tab = input.tab ?? {};
  const title = sanitizeText(pageShape.title ?? tab.title ?? '');
  const urlPath = sanitizePathValue(pageShape.url ?? tab.url ?? input.url ?? '');
  const blocker = /just a moment|security verification|cloudflare|login/i.test(title)
    ? 'cloudflare_challenge_or_login_gate'
    : undefined;

  return {
    source: 'official-live-shape-only',
    ...(blocker ? { blocker } : {}),
    title,
    urlPath,
    headings: safeArray(pageShape.headings).map((heading) => ({
      tag: sanitizeTag(heading.tag),
      text: sanitizeText(heading.text),
      rect: sanitizeRect(heading.rect),
      style: sanitizeStyle(heading.style),
    })),
    controls: safeArray(pageShape.controls).map((control) => ({
      tag: sanitizeTag(control.tag),
      role: nullableSanitizedText(control.role),
      aria: nullableSanitizedText(control.aria),
      href: sanitizeHref(control.href),
      type: nullableSanitizedText(control.type),
      placeholder: nullableSanitizedText(control.placeholder),
      text: sanitizeText(control.text),
      rect: sanitizeRect(control.rect),
      style: sanitizeStyle(control.style),
    })),
  };
}

function sanitizeLayout(pageShape, dom) {
  return {
    source: 'official-live-shape-only',
    viewport: sanitizeViewport(pageShape.viewport),
    body: sanitizeBody(pageShape.body),
    headingRects: dom.headings.map((heading) => ({ text: heading.text, rect: heading.rect })),
    controlRects: dom.controls.map((control) => ({
      tag: control.tag,
      text: control.text,
      aria: control.aria,
      rect: control.rect,
      style: control.style,
    })),
  };
}

function sanitizeHref(value) {
  if (!value) return null;
  const text = String(value);
  try {
    const parsed = new URL(text);
    return `${parsed.origin}${sanitizePathValue(parsed.pathname)}`;
  } catch {
    return sanitizePathValue(text);
  }
}

function sanitizePathValue(value) {
  if (!value) return null;
  let text = String(value);
  try {
    text = new URL(text).pathname;
  } catch {
    // Keep relative paths as-is.
  }
  if (text.includes('/cdn-cgi/challenge-platform/')) return '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]';
  return text
    .split('/')
    .map(sanitizePathSegment)
    .join('/')
    .replace(/__cf_chl_rt_tk=[^&\s]+/g, '__cf_chl_rt_tk=[redacted]');
}

function sanitizePathSegment(segment) {
  if (!segment) return segment;
  if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(segment)) return ':uuid';
  if (segment.length > 48 || /[A-Za-z0-9_-]{32,}/.test(segment)) return '[redacted-dynamic-segment]';
  return sanitizeText(segment);
}

function sanitizeOrigin(value) {
  if (!value) return null;
  try {
    const parsed = new URL(String(value));
    return safeOrigin(parsed.origin);
  } catch {
    return safeOrigin(String(value));
  }
}

function safeOrigin(value) {
  if (value === 'https://claude.ai' || value === 'https://challenges.cloudflare.com') return value;
  if (/^https?:\/\/(?:[^./]+\.)?claude\.ai$/i.test(value)) return value.toLowerCase();
  return '[redacted-origin]';
}

function headerNames(headers) {
  if (!headers || typeof headers !== 'object' || Array.isArray(headers)) return [];
  return Object.keys(headers)
    .filter((name) => !isCredentialHeader(name) && !/token|secret|credential|session/i.test(name))
    .sort();
}

function sanitizeSearchKeys(keys) {
  return safeArray(keys)
    .map((key) => String(key))
    .filter((key) => key.length > 0 && !/token|secret|session|credential|auth/i.test(key))
    .sort();
}

function isCloudflareRecord(record, pathValue, origin) {
  return (
    String(origin).includes('cloudflare') ||
    String(pathValue).includes('/cdn-cgi/challenge-platform') ||
    Object.keys(record.responseHeaders ?? {}).some((name) => name.toLowerCase().startsWith('cf-'))
  );
}

function sanitizeStyle(style) {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return {};
  const allowed = ['color', 'backgroundColor', 'borderColor', 'fontFamily', 'fontSize', 'fontWeight', 'borderRadius'];
  return Object.fromEntries(allowed.flatMap((key) => (style[key] === undefined ? [] : [[key, sanitizeText(style[key])]])));
}

function sanitizeRect(rect) {
  return {
    x: numberOrZero(rect?.x),
    y: numberOrZero(rect?.y),
    w: numberOrZero(rect?.w ?? rect?.width),
    h: numberOrZero(rect?.h ?? rect?.height),
  };
}

function sanitizeViewport(viewport) {
  return {
    width: numberOrZero(viewport?.width),
    height: numberOrZero(viewport?.height),
    devicePixelRatio: Number.isFinite(Number(viewport?.devicePixelRatio)) ? Number(viewport.devicePixelRatio) : 1,
  };
}

function sanitizeBody(body) {
  if (!body || typeof body !== 'object') return null;
  return {
    w: numberOrZero(body.w ?? body.width),
    h: numberOrZero(body.h ?? body.height),
  };
}

function sanitizeTag(value) {
  const tag = String(value ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  return tag || 'unknown';
}

function sanitizeText(value) {
  return String(value ?? '')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/[A-Za-z0-9_-]{48,}/g, '[redacted-dynamic-value]')
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ':uuid')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]')
    .trim()
    .slice(0, 180);
}

function nullableSanitizedText(value) {
  if (value === null || value === undefined || value === '') return null;
  return sanitizeText(value);
}

function sanitizeNotes(value) {
  return sanitizeTextBlock(value);
}

function sanitizeTextBlock(value) {
  return String(value ?? '')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/[A-Za-z0-9_-]{80,}/g, '[redacted-dynamic-value]')
    .replace(/__cf_chl_rt_tk=[^&\s]+/g, '__cf_chl_rt_tk=[redacted]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]');
}

async function writeSafeFile(filePath, content) {
  assertSafeEvidencePath(filePath);
  assertSafeEvidenceText(content);
  await writeFile(filePath, content, 'utf8');
}

function assertSafeEvidencePath(filePath) {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const forbiddenSegments = [
    'chrome-profile-',
    '/cookies',
    '/local storage',
    '/session storage',
    '/login data',
    '/network persistent state',
    '/default/preferences',
    '/default/secure preferences',
    '/default/sessions',
  ];
  const hit = forbiddenSegments.find((segment) => normalized.includes(segment));
  if (hit) throw new Error(`Refusing to write browser profile/session evidence path: ${hit}`);
}

function assertSafeEvidenceText(content) {
  const forbidden = [
    /authorization\s*:/i,
    /set-cookie\s*:/i,
    /cookie\s*:/i,
    /"requestHeaders"\s*:/i,
    /"responseHeaders"\s*:/i,
    /"requestBody"\s*:/i,
    /"responseBody"\s*:/i,
    /"postData"\s*:/i,
    /"(localStorage|sessionStorage|indexedDB|browserStorage)"\s*:\s*(?!false|null|\[\]|\{\})/i,
    /__cf_chl_rt_tk=[A-Za-z0-9_.-]+/i,
    /[A-Za-z0-9_-]{80,}/,
    /BEGIN (RSA |EC |OPENSSH |PRIVATE )?KEY/i,
  ];
  const hit = forbidden.find((pattern) => pattern.test(content));
  if (hit) throw new Error(`Refusing to write unsafe official live shape evidence matching ${hit}`);
}

function isCredentialHeader(name) {
  return /^(authorization|cookie|proxy-authorization|set-cookie|x-csrf-token|x-session-token|x-xsrf-token|anthropic-anonymous-id|anthropic-device-id|x-activity-session-id)$/i.test(
    name,
  );
}

function viewportMatrixFrom(viewport) {
  const current = sanitizeViewport(viewport);
  if (current.width > 0 && current.height > 0) return [{ width: current.width, height: current.height }];
  return [{ width: 1280, height: 720 }];
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function stringOrNull(value) {
  if (value === null || value === undefined) return null;
  const text = sanitizeText(value);
  return text.length ? text : null;
}

function integerOrNull(value) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

function numberOrZero(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
}

function safeDate(value) {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? new Date().toISOString() : new Date(timestamp).toISOString();
}

function safeSegment(value) {
  const segment = String(value).trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!segment) throw new Error('Action id cannot produce an empty path segment.');
  return segment;
}

function defaultNotes({ surface, route, blocked }) {
  return [
    `# Official live ${surface} shape`,
    '',
    `- Route: ${route}`,
    `- Capture status: ${blocked ? 'blocked by security/login gate before authenticated API data was available.' : 'shape-only official browser metadata.'}`,
    '- Credential values, browser storage, request bodies, response bodies, header values, and dynamic challenge tokens are not persisted.',
  ].join('\n');
}

function toNdjson(items) {
  return items.map((item) => JSON.stringify(item)).join('\n') + (items.length ? '\n' : '');
}

async function readStdinJson() {
  if (process.stdin.isTTY) throw new Error('Expected official live shape JSON on stdin.');
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) throw new Error('Expected official live shape JSON on stdin.');
  return JSON.parse(raw);
}

function requiredArg(map, name) {
  const value = map[name];
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith('--')) continue;
    const key = item.slice(2);
    const value = argv[index + 1]?.startsWith('--') || argv[index + 1] === undefined ? '1' : argv[++index];
    parsed[key] = value;
  }
  return parsed;
}
