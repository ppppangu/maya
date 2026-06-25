import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
const evidenceRoots = args.root?.length
  ? args.root.map((item) => path.resolve(workspace, item))
    : [
        path.resolve(workspace, 'projects/claude-protocol/protocol-captures'),
        path.resolve(workspace, '.sessions/2026-06-18-assistant-web-replication/evidence'),
        path.resolve(workspace, '.sessions/2026-06-22-claude-projects-iab-login-drop'),
        path.resolve(workspace, '.sessions/2026-06-23-claude-projects-chrome-official'),
        path.resolve(workspace, '.sessions/2026-06-23-claude-projects-detail-chrome-official'),
        path.resolve(workspace, '.sessions/2026-06-23-claude-projects-detail-interactions-chrome-official'),
        path.resolve(workspace, '.sessions/2026-06-24-claude-projects-chrome-restricted-boundary'),
      ];
const sourceRoots = args.source === '0'
  ? []
  : [
      path.resolve(workspace, 'projects/web/src'),
      path.resolve(workspace, 'projects/claude-ui/src'),
      path.resolve(workspace, 'projects/claude-protocol/src'),
      path.resolve(workspace, 'projects/claude-webbackend/src'),
      path.resolve(workspace, 'tools'),
    ];
const sourceFiles = args.source === '0'
  ? []
  : [
      path.resolve(workspace, 'package.json'),
    ];
const browserSmokeScripts = [
  path.resolve(workspace, 'tools/smoke-chat-browser.mjs'),
  path.resolve(workspace, 'tools/smoke-projects-browser.mjs'),
  path.resolve(workspace, 'tools/smoke-settings-browser.mjs'),
];

const findings = [];
const scannedFiles = {
  evidence: new Set(),
  source: new Set(),
};

async function main() {
  for (const root of evidenceRoots) {
    await scanRoot(root, 'evidence');
  }

  for (const root of sourceRoots) {
    await scanRoot(root, 'source');
  }
  for (const filePath of sourceFiles) {
    await scanFile(filePath, 'source');
  }
  if (sourceRoots.length) await verifyBrowserSmokeProfileGuards();

  const summary = {
    ok: findings.length === 0,
    scannedEvidenceRoots: evidenceRoots.map(relativePath),
    scannedSourceRoots: sourceRoots.map(relativePath),
    scannedSourceFileCount: scannedFiles.source.size,
    scannedSourceFiles: [...scannedFiles.source].sort(),
    findings,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (findings.length) process.exitCode = 1;
}

async function scanRoot(root, kind) {
  if (!await exists(root)) return;
  for await (const filePath of walk(root)) {
    await scanFile(filePath, kind);
  }
}

async function scanFile(filePath, kind) {
  if (!await exists(filePath)) return;
  const relative = relativePath(filePath);
  const pathFinding = unsafePathFinding(relative, kind);
  if (pathFinding) findings.push(pathFinding);
  if (kind === 'evidence' && isEvidencePolicyDocument(relative)) return;
  if (!isTextLike(filePath)) return;
  scannedFiles[kind]?.add(relative);

  const content = await readFile(filePath, 'utf8');
  for (const finding of unsafeContentFindings(relative, content, kind)) {
    findings.push(finding);
  }
}

async function verifyBrowserSmokeProfileGuards() {
  for (const filePath of browserSmokeScripts) {
    const relative = relativePath(filePath);
    if (!await exists(filePath)) {
      findings.push({ kind: 'source', file: relative, reason: 'missing browser smoke capture script' });
      continue;
    }

    const content = await readFile(filePath, 'utf8');
    requireSourceInvariant(relative, content, "const chromeProfileDir = path.join(workspace, '.tmp'", 'Chrome profile dir is not rooted in workspace .tmp');
    requireSourceInvariant(relative, content, '`--user-data-dir=${chromeProfileDir}`', 'Chrome user-data-dir does not use the temporary profile dir');
    requireSourceInvariant(relative, content, 'await rmWithRetry(chromeProfileDir, { recursive: true, force: true });', 'temporary Chrome profile dir is not removed with retry');
    requireSourceInvariant(relative, content, '} finally {', 'capture script does not use a finally cleanup block');
    if (relative.endsWith('tools/smoke-settings-browser.mjs')) {
      requireSourceInvariant(relative, content, 'const backendOrigin = `http://127.0.0.1:${backendPort}`;', 'Settings smoke recorder does not pin capture origin to localhost backend');
      requireSourceInvariant(relative, content, 'if (!url?.startsWith(backendOrigin)) return false;', 'Settings smoke recorder does not reject non-localhost backend URLs before capture');
      requireSourceInvariant(relative, content, "pathname.startsWith('/api/') || pathname.startsWith('/edge-api/')", 'Settings smoke recorder does not restrict capture to /api and /edge-api paths');
    }
  }
}

function requireSourceInvariant(file, content, needle, reason) {
  if (!content.includes(needle)) {
    findings.push({ kind: 'source', file, reason });
  }
}

async function* walk(root) {
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      yield* walk(entryPath);
    } else if (entry.isFile()) {
      yield entryPath;
    }
  }
}

function unsafePathFinding(relative, kind) {
  const normalized = relative.replace(/\\/g, '/').toLowerCase();
  const forbidden = [
    'chrome-profile-',
    '/cookies',
    '/default/cache',
    '/default/code cache',
    '/default/databases',
    '/default/extension rules',
    '/default/extension scripts',
    '/default/extension state',
    '/default/gcm store',
    '/default/indexeddb',
    '/local storage',
    '/session storage',
    '/login data',
    '/network persistent state',
    '/default/preferences',
    '/default/secure preferences',
    '/default/sessions',
    '/default/service worker',
    '/default/shared_proto_db',
    '/default/sync data',
  ];
  const hit = forbidden.find((item) => normalized.includes(item));
  if (!hit) return undefined;
  return { kind, file: relative, reason: `browser profile/session artifact path: ${hit}` };
}

function isEvidencePolicyDocument(relative) {
  return /protocol-captures\/(ACTION_EVIDENCE_SCHEMA|COVERAGE_MATRIX)\.md$/i.test(relative);
}

function unsafeContentFindings(relative, content, kind) {
  const checks = kind === 'evidence' ? evidenceChecks : sourceChecks;
  const results = [];
  for (const check of checks) {
    if (check.pattern.test(content)) {
      results.push({ kind, file: relative, reason: check.reason });
    }
    check.pattern.lastIndex = 0;
  }
  if (kind === 'evidence') {
    results.push(...officialEvidenceContentFindings(relative, content));
  }
  return results;
}

function officialEvidenceContentFindings(relative, content) {
  if (!isOfficialAuthenticatedEvidence(relative)) return [];

  const findings = [];
  const normalized = relative.replace(/\\/g, '/').toLowerCase();
  const checks = [
    { reason: 'raw official visible CJK text', pattern: /[\u4e00-\u9fff]/ },
    { reason: 'raw email address in official evidence', pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
    { reason: 'raw stable UUID in official evidence', pattern: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i },
    { reason: 'raw Firebase registration token path in official evidence', pattern: /\/registrations\/(?!\[redacted-fcm-registration-token\])[^"\\\s]+/i },
    { reason: 'raw request/response body field in official evidence', pattern: /"(?:requestBody|responseBody)"\s*:/i },
    { reason: 'raw postData field in official evidence', pattern: /"postData"\s*:/i },
  ];

  for (const check of checks) {
    if (check.pattern.test(content)) findings.push({ kind: 'evidence', file: relative, reason: check.reason });
    check.pattern.lastIndex = 0;
  }

  if (/\.(?:json|ndjson)$/i.test(relative)) {
    findings.push(...officialEvidenceJsonFindings(relative, normalized, content));
  }

  return findings;
}

function officialEvidenceJsonFindings(relative, normalized, content) {
  const findings = [];
  const records = parseEvidenceJsonRecords(relative, content);
  const chatSse = normalized.includes('/official-live-chat-') && normalized.endsWith('/sse.ndjson');

  for (const record of records) {
    if (!record.ok) {
      findings.push({ kind: 'evidence', file: relative, reason: `invalid JSON evidence line ${record.index}: ${record.error}` });
      continue;
    }
    findings.push(...collectOfficialRawShapeFindings(record.value, { chatSse }).map((reason) => ({ kind: 'evidence', file: relative, reason })));
  }

  return findings;
}

function parseEvidenceJsonRecords(relative, content) {
  if (/\.ndjson$/i.test(relative)) {
    return content
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line, index) => {
        try {
          return { ok: true, index, value: JSON.parse(line) };
        } catch (error) {
          return { ok: false, index, error: error.message };
        }
      });
  }

  try {
    return [{ ok: true, index: 0, value: JSON.parse(content) }];
  } catch {
    return [];
  }
}

function collectOfficialRawShapeFindings(value, options, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectOfficialRawShapeFindings(item, options, `${prefix}[${index}]`));
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    const normalizedKey = key.toLowerCase();
    const hits = [];

    if (['requestbody', 'responsebody', 'postdata'].includes(normalizedKey)) {
      hits.push(`raw official body field ${currentPath}`);
    }
    if (normalizedKey === 'partial_json' && child !== 'OMITTED_OFFICIAL_TOOL_INPUT_JSON') {
      hits.push(`raw official tool input JSON at ${currentPath}`);
    }
    if (options.chatSse && normalizedKey === 'text' && typeof child === 'string' && !isSafeOfficialChatTextPlaceholder(child)) {
      hits.push(`raw official chat text at ${currentPath}`);
    }
    if (options.chatSse && isCitationPayloadPath(currentPath) && !isShapeOnlyValue(child) && !isSafeOfficialChatTextPlaceholder(child)) {
      hits.push(`raw official citation payload at ${currentPath}`);
    }
    if (options.chatSse && isToolPayloadPath(currentPath) && !isShapeOnlyValue(child) && !isSafeOfficialChatTextPlaceholder(child)) {
      hits.push(`raw official tool payload at ${currentPath}`);
    }

    return hits.concat(collectOfficialRawShapeFindings(child, options, currentPath));
  });
}

function isCitationPayloadPath(pathname) {
  return /\.citation(?:\.|$)/i.test(pathname) && /\.(?:title|url|sources|metadata|uuid)$/i.test(pathname);
}

function isToolPayloadPath(pathname) {
  return /\.(?:tool_result|tool_use|content_block)\.(?:content|structured_content|display_content|input)$/i.test(pathname);
}

function isShapeOnlyValue(value) {
  if (value === null) return true;
  if (typeof value === 'string') return ['<redacted-id>', '<datetime>'].includes(value) || /^OMITTED_OFFICIAL_/.test(value) || value === 'CONTROLLED_TEXT_REDACTED';
  if (typeof value !== 'object') return ['boolean', 'number'].includes(typeof value);
  if (Array.isArray(value)) return false;
  if (typeof value.type === 'string' && Object.keys(value).length === 1) return true;
  if (typeof value.type === 'string' && Array.isArray(value.keys)) return true;
  if (typeof value.type === 'string' && typeof value.length === 'number' && Array.isArray(value.itemKeys)) return true;
  return false;
}

function isSafeOfficialChatTextPlaceholder(value) {
  return (
    value === 'OMITTED_OFFICIAL_CONTENT' ||
    value === 'OMITTED_OFFICIAL_TOOL_INPUT_JSON' ||
    value === 'CONTROLLED_TEXT_REDACTED' ||
    value === '<redacted-id>' ||
    value === '<datetime>'
  );
}

function isOfficialAuthenticatedEvidence(relative) {
  const normalized = relative.replace(/\\/g, '/').toLowerCase();
  return (
    normalized.includes('/official-live-') ||
    normalized.includes('/startup-reload-official-') ||
    normalized.includes('.sessions/2026-06-23-claude-projects-chrome-official/') ||
    normalized.includes('.sessions/2026-06-23-claude-projects-detail-chrome-official/') ||
    normalized.includes('.sessions/2026-06-23-claude-projects-detail-interactions-chrome-official/') ||
    normalized.includes('.sessions/2026-06-24-claude-projects-chrome-restricted-boundary/')
  );
}

const evidenceChecks = [
  {
    reason: 'raw Anthropic anonymous id header value',
    pattern: /"anthropic-anonymous-id"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted-id>|:uuid)/i,
  },
  {
    reason: 'raw Anthropic device id header value',
    pattern: /"anthropic-device-id"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted-id>|:uuid)/i,
  },
  {
    reason: 'raw activity session id header value',
    pattern: /"x-activity-session-id"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted>|:uuid)/i,
  },
  {
    reason: 'raw traceparent header value',
    pattern: /"traceparent"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted>|:traceparent)/i,
  },
  {
    reason: 'raw tracestate header value',
    pattern: /"tracestate"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted>|:tracestate)/i,
  },
  {
    reason: 'raw Datadog trace header value',
    pattern: /"x-datadog-(?:parent-id|trace-id)"\s*:\s*"(?!\[redacted(?:-credential)?\]|<redacted>|:trace-id)/i,
  },
  {
    reason: 'credential Authorization header value',
    pattern: /authorization\s*:\s*(?!\[redacted(?:-credential)?\]|Bearer \[redacted(?:-credential)?\])/i,
  },
  {
    reason: 'Set-Cookie header value',
    pattern: /set-cookie\s*:\s*(?!\[redacted(?:-credential)?\])/i,
  },
  {
    reason: 'Cookie header value',
    pattern: /cookie\s*:\s*(?!\[redacted(?:-credential)?\])/i,
  },
  {
    reason: 'credential-bearing JSON property',
    pattern: /"(authorization|cookie|set-cookie|access_token|refresh_token|id_token|session_token|csrf_token|xsrf_token|password|registration_token|[^"]*secret[^"]*)"\s*:\s*"(?!\[redacted(?:-credential)?\]|<(?:string|boolean|redacted|redacted-id)>)/i,
  },
  {
    reason: 'browser storage values in evidence',
    pattern: /"(localStorage|sessionStorage|indexedDB|browserStorage)"\s*:\s*(?!false|null|\[\]|\{\}|"\[redacted(?:-credential)?\]")/i,
  },
  {
    reason: 'raw long contentBase64 payload in evidence',
    pattern: /"contentBase64"\s*:\s*"[A-Za-z0-9+/=]{101,}"/i,
  },
  {
    reason: 'non-empty credential token array in evidence',
    pattern: /"tokens"\s*:\s*\[\s*(?!\])/i,
  },
  {
    reason: 'private key material',
    pattern: /BEGIN (RSA |EC |OPENSSH |PRIVATE )?KEY/i,
  },
];

const sourceChecks = [
  {
    reason: 'capture source writes reusable local device id placeholder',
    pattern: /local-controlled-evidence[-]device/i,
  },
  {
    reason: 'capture source writes fixed Anthropic client/session id placeholder',
    pattern: /['"](anthropic-anonymous-id|anthropic-device-id|x-activity-session-id)['"]\s*:\s*['"]00000000-0000-4000-8000-00000000000[0-9]['"]/i,
  },
  {
    reason: 'manual browser cookie access',
    pattern: /document\.cookie/i,
  },
  {
    reason: 'credential-like localStorage/sessionStorage key',
    pattern: /(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\([^)]*(auth|cookie|session|token|password|csrf|xsrf)/i,
  },
  {
    reason: 'manual Set-Cookie header',
    pattern: /['"]Set-Cookie['"]\s*:/i,
  },
  {
    reason: 'retired root chat endpoint literal',
    pattern: /['"`]\/api\/chat(?!_conversations)/i,
  },
  {
    reason: 'private key material',
    pattern: /BEGIN (RSA |EC |OPENSSH |PRIVATE )?KEY/i,
  },
];

function isTextLike(filePath) {
  return /\.(cjs|css|html|js|json|jsx|md|mjs|ndjson|ts|tsx|txt|yaml|yml)$/i.test(filePath);
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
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
    if (parsed[key]) {
      parsed[key] = Array.isArray(parsed[key]) ? [...parsed[key], value] : [parsed[key], value];
    } else {
      parsed[key] = key === 'root' ? [value] : value;
    }
  }
  return parsed;
}

await main();
