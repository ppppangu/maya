import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
const actionId = requiredArg(args, 'id');
const surface = args.surface ?? 'unknown';
const outRoot = path.resolve(workspace, args.out ?? 'projects/claude-protocol/protocol-captures/actions');
const outDir = path.join(outRoot, safeSegment(actionId));
const input = await readStdinJson();
const source = args.source ?? 'local-controlled';
const screenshot = input.screenshot ?? (await existingScreenshotMetadata(outDir, args.route ?? null, source));

assertSafeEvidencePath(outDir);

const action = sanitizeJson({
  id: actionId,
  surface,
  route: args.route ?? null,
  action: args.action ?? actionId,
  createdAt: new Date().toISOString(),
  source,
  viewportMatrix: [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 900, height: 1100 },
    { width: 390, height: 844 },
  ],
  safety: {
    credentialValuesPersisted: false,
    browserProfileDataPersisted: false,
    controlledPromptOrResponseMayBePersisted: true,
    omittedCredentialHeaderNames: credentialHeaderNames(input.network ?? []),
  },
  ...(screenshot ? { screenshot } : {}),
  ...(typeof input.browserSmokeRunId === 'string' ? { browserSmokeRunId: input.browserSmokeRunId } : {}),
  notes: input.actionNotes ?? '',
});

const networkEvents = Array.isArray(input.network) ? input.network.map(sanitizeNetworkEvent) : [];
const sseEvents = Array.isArray(input.sse) ? input.sse.map(sanitizeJson) : [];
const dom = sanitizeJson(input.dom ?? {});
const layout = sanitizeJson(input.layout ?? {});
const notes = String(input.notes ?? defaultNotes(actionId));

await mkdir(outDir, { recursive: true });
await writeSafeFile(path.join(outDir, 'action.json'), `${JSON.stringify(action, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'network.ndjson'), toNdjson(networkEvents));
await writeSafeFile(path.join(outDir, 'sse.ndjson'), toNdjson(sseEvents));
await writeSafeFile(path.join(outDir, 'dom.json'), `${JSON.stringify(dom, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'layout.json'), `${JSON.stringify(layout, null, 2)}\n`);
await writeSafeFile(path.join(outDir, 'notes.md'), `${notes.trim()}\n`);

console.log(JSON.stringify({ ok: true, outDir: path.relative(workspace, outDir).replace(/\\/g, '/') }, null, 2));

function sanitizeNetworkEvent(event) {
  const next = sanitizeJson(event);
  if (!next || typeof next !== 'object' || Array.isArray(next)) return next;

  const omittedHeaderNames = new Set(Array.isArray(next.omittedCredentialHeaderNames) ? next.omittedCredentialHeaderNames : []);
  for (const key of ['requestHeaders', 'responseHeaders', 'headers']) {
    if (!next[key] || typeof next[key] !== 'object' || Array.isArray(next[key])) continue;
    const sanitizedHeaders = {};
    for (const [headerName, headerValue] of Object.entries(next[key])) {
      if (isCredentialHeader(headerName)) {
        if (isRedactedCredentialValue(headerValue)) {
          sanitizedHeaders[headerName] = headerValue;
        } else {
          omittedHeaderNames.add(headerName);
        }
        continue;
      }
      sanitizedHeaders[headerName] = headerValue;
    }
    next[key] = sanitizedHeaders;
  }
  next.omittedCredentialHeaderNames = [...omittedHeaderNames].sort();
  return next;
}

function sanitizeJson(value) {
  if (Array.isArray(value)) return value.map(sanitizeJson);
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string') return sanitizeText(value);
    return value;
  }

  const output = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isCredentialHeader(key) || isCredentialProperty(key)) {
      output[key] = '[redacted]';
      continue;
    }
    output[key] = sanitizeJson(entry);
  }
  return output;
}

function sanitizeText(value) {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/(session|token|csrf|cookie|secret)([_-]?(id|key|secret|value)?)=([^;\s]+)/gi, '$1$2=[redacted]')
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
    /authorization\s*:\s*(?!\[redacted\])/i,
    /set-cookie\s*:/i,
    /cookie\s*:\s*(?!\[redacted\])/i,
    /"authorization"\s*:\s*"(?!\[redacted\])/i,
    /"cookie"\s*:\s*"(?!\[redacted\])/i,
    /"set-cookie"\s*:/i,
    /localStorage|sessionStorage/i,
    /BEGIN (RSA |EC |OPENSSH |PRIVATE )?KEY/i,
  ];

  const hit = forbidden.find((pattern) => pattern.test(content));
  if (hit) throw new Error(`Refusing to write unsafe evidence content matching ${hit}`);
}

function credentialHeaderNames(events) {
  const names = new Set();
  for (const event of events) {
    for (const key of ['requestHeaders', 'responseHeaders', 'headers']) {
      if (!event?.[key] || typeof event[key] !== 'object') continue;
      for (const [headerName, headerValue] of Object.entries(event[key])) {
        if (isCredentialHeader(headerName) && !isTraceContextHeader(headerName) && !isRedactedCredentialValue(headerValue)) names.add(headerName);
      }
    }
  }
  return [...names].sort();
}

function isCredentialHeader(name) {
  return /^(authorization|cookie|set-cookie|x-csrf-token|x-session-token|x-xsrf-token|anthropic-anonymous-id|anthropic-device-id|x-activity-session-id|traceparent|tracestate|x-datadog-parent-id|x-datadog-trace-id)$/i.test(name);
}

function isTraceContextHeader(name) {
  return /^(traceparent|tracestate|x-datadog-parent-id|x-datadog-trace-id)$/i.test(name);
}

function isCredentialProperty(name) {
  return /(cookie|authorization|session|csrf|xsrf|password|credential|secret|refresh[_-]?token|access[_-]?token|id[_-]?token|registration[_-]?token)$/i.test(name);
}

function isRedactedCredentialValue(value) {
  return typeof value === 'string' && /^\[(redacted|redacted-credential|redacted-client-id|redacted-session-id)\]$/i.test(value);
}

function toNdjson(items) {
  return items.map((item) => JSON.stringify(item)).join('\n') + (items.length ? '\n' : '');
}

async function readStdinJson() {
  if (process.stdin.isTTY) return {};
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function requiredArg(map, name) {
  const value = map[name];
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}

function safeSegment(value) {
  const segment = String(value).trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!segment) throw new Error('Action id cannot produce an empty path segment.');
  return segment;
}

function defaultNotes(id) {
  return [
    `# ${id}`,
    '',
    '- Capture status: template created.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not persisted.',
  ].join('\n');
}

async function existingScreenshotMetadata(outDir, route, source) {
  const screenshotPath = path.join(outDir, 'screenshot.png');
  let image;
  try {
    const screenshotStats = await stat(screenshotPath);
    if (!screenshotStats.isFile() || screenshotStats.size < 1) return null;
    image = await imageMetadata(screenshotPath);
  } catch {
    return null;
  }

  const isOfficial = String(source).startsWith('official-');
  return {
    path: path.relative(workspace, screenshotPath).replace(/\\/g, '/'),
    route,
    source,
    origin: isOfficial ? 'official-claude-ai' : 'local-localhost-controlled',
    officialClaudeAi: isOfficial,
    ...(image ? { imageFormat: image.format, viewport: { width: image.width, height: image.height } } : {}),
  };
}

async function imageMetadata(filePath) {
  const buffer = await readFile(filePath);
  if (buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return {
      format: 'png',
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) break;
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return {
          format: 'jpeg',
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
        };
      }
      offset += 2 + length;
    }
  }

  return null;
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
