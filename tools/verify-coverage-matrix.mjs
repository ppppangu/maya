import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chatCoverageEvidenceByRowId } from '../projects/claude-protocol/src/official.ts';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capturesRoot = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures');
const actionsRoot = path.join(capturesRoot, 'actions');
const matrixPath = path.join(capturesRoot, 'COVERAGE_MATRIX.md');
const allowedStatuses = new Set(['pending', 'captured', 'implemented', 'deferred']);
const allowedOmittedCredentialHeaderNames = new Set(['authorization', 'cookie', 'proxy-authorization', 'set-cookie', 'x-csrf-token', 'x-session-token', 'x-xsrf-token']);

const rowEvidenceMap = {
  'startup-reload': ['startup-reload', 'startup-reload-official-2026-06-21'],
  'sidebar-surface': [
    'official-live-chat-sidebar-chrome-2026-06-23',
    'official-live-projects-chrome-authenticated-2026-06-23',
    'official-live-settings-global-customize-chrome-2026-06-24',
    'projects-list-detail',
  ],
  ...chatCoverageEvidenceByRowId,
  'project-chat': ['project-chat'],
  'projects-list-detail': [
    'projects-list-detail',
    'official-live-projects-cloudflare-blocked',
    'official-live-projects-login-boundary-2026-06-23',
    'official-live-projects-chrome-authenticated-2026-06-23',
    'official-live-projects-chrome-interactions-2026-06-23',
    'official-live-projects-detail-chrome-2026-06-23',
    'official-live-projects-detail-interactions-chrome-2026-06-23',
    'official-live-projects-detail-model-menu-chrome-2026-06-24',
    'official-live-projects-detail-effort-menu-chrome-2026-06-24',
  ],
  'project-add-context-skills-navigation': ['projects-list-detail'],
  'customize-surface': ['customize-surface', 'projects-list-detail'],
  'customize-skills-lifecycle': ['customize-surface', 'projects-list-detail'],
  'customize-plugins-lifecycle': ['customize-surface', 'projects-list-detail'],
  'customize-overview-actions': ['customize-surface', 'projects-list-detail'],
  'auth-entry': ['auth-entry'],
  'anonymous-qna': [
    'anonymous-qna',
    'official-live-incognito-chat-chrome-2026-06-23',
    'official-live-incognito-followup-chrome-2026-06-24',
  ],
  'settings-general-account': ['settings-general-account', 'official-live-settings-account-sessions-chrome-2026-06-23'],
  'settings-privacy': ['settings-privacy', 'official-live-settings-privacy-chrome-2026-06-24'],
  'settings-billing-usage': ['settings-billing-usage', 'official-settings-billing-usage-sanitized-2026-06-24'],
  'settings-capabilities-developer': [
    'settings-capabilities-developer',
    'settings-visual',
    'official-live-settings-cloudflare-blocked',
    'official-live-settings-chrome-authenticated-2026-06-23',
    'official-live-settings-privacy-chrome-2026-06-24',
    'official-live-settings-customize-nav-chrome-2026-06-23',
    'official-live-settings-capabilities-moved-link-chrome-2026-06-23',
    'official-live-settings-global-customize-chrome-2026-06-24',
  ],
  'connectors-skills': ['connectors-skills'],
  'artifacts-route': ['artifacts-route'],
  'evidence-safety': [],
  'code-route': ['official-live-code-chrome-authenticated-2026-06-23'],
  'design-route': [],
};

const verifierOnlyRows = new Set(['evidence-safety']);
const deferredRows = new Set(['design-route']);
const checks = [];

await main();

async function main() {
  const rows = parseMatrixRows(await readFile(matrixPath, 'utf8'));
  const actionDirectories = await listActionDirs(actionsRoot);
  const rowIds = rows.map((row) => row.id);
  const actionNames = actionDirectories.map((dir) => path.basename(dir));

  compareAtLeast('matrix.rows.count', rows.length, 1);
  compareEquals('matrix.rows.uniqueIds', [], duplicateValues(rowIds));
  compareEquals('matrix.rows.allMapped', [], rowIds.filter((id) => !(id in rowEvidenceMap)));
  compareEquals('matrix.map.noUnknownRows', [], Object.keys(rowEvidenceMap).filter((id) => !rowIds.includes(id)));

  for (const row of rows) {
    await checkRow(row, actionNames);
  }

  const mappedActions = new Set(Object.values(rowEvidenceMap).flat());
  compareEquals('actions.noOrphans', [], actionNames.filter((name) => !mappedActions.has(name)));
  compareEquals('actions.mappedExist', [], [...mappedActions].filter((name) => !actionNames.includes(name)));

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    matrixPath: relativePath(matrixPath),
    actionsRoot: relativePath(actionsRoot),
    matrixRows: rowIds,
    actionDirectories: actionNames,
    rowEvidenceMap,
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function checkRow(row, actionNames) {
  const mapped = rowEvidenceMap[row.id] ?? [];
  compareEquals(`${row.id}.status.allowed`, true, allowedStatuses.has(row.status));
  compareEquals(`${row.id}.id.format`, true, /^[a-z0-9][a-z0-9._-]*$/.test(row.id));
  compareEquals(`${row.id}.surface.present`, true, row.surface.length > 0);
  compareEquals(`${row.id}.requiredEvidence.present`, true, row.requiredEvidence.length > 0);

  for (const actionId of mapped) {
    compareEquals(`${row.id}.action.${actionId}.exists`, true, actionNames.includes(actionId));
    if (actionNames.includes(actionId)) {
      await checkMappedAction(row, actionId);
    }
  }

  if (row.status === 'implemented' && !verifierOnlyRows.has(row.id)) {
    compareAtLeast(`${row.id}.implemented.actionCount`, mapped.length, 1);
  }
  if (row.status === 'deferred' || deferredRows.has(row.id)) {
    compareEquals(`${row.id}.deferred.noActionDirs`, [], mapped);
  }
  if (verifierOnlyRows.has(row.id)) {
    compareEquals(`${row.id}.verifierOnly.noActionDirs`, [], mapped);
  }
}

async function checkMappedAction(row, actionId) {
  const actionPath = path.join(actionsRoot, actionId, 'action.json');
  const action = JSON.parse(await readFile(actionPath, 'utf8'));
  const checkPrefix = `${row.id}.action.${actionId}.metadata`;

  compareEquals(`${checkPrefix}.id`, actionId, action.id);
  compareEquals(`${checkPrefix}.surfacePresent`, true, typeof action.surface === 'string' && action.surface.length > 0);
  compareEquals(`${checkPrefix}.routePresent`, true, typeof action.route === 'string' && action.route.length > 0);
  compareEquals(`${checkPrefix}.sourcePresent`, true, typeof action.source === 'string' && action.source.length > 0);
  compareEquals(`${checkPrefix}.sourceSafeKind`, true, /^(local-controlled|official-)/.test(action.source ?? ''));
  compareEquals(`${checkPrefix}.createdAtPresent`, true, typeof action.createdAt === 'string' && action.createdAt.length > 0);
  compareEquals(`${checkPrefix}.safety.credentialValuesPersisted`, false, action.safety?.credentialValuesPersisted);
  compareEquals(`${checkPrefix}.safety.browserProfileDataPersisted`, false, action.safety?.browserProfileDataPersisted);
  compareEquals(
    `${checkPrefix}.safety.omittedCredentialHeaderNames.safeNamesOnly`,
    true,
    safeOmittedCredentialHeaderNames(action.safety?.omittedCredentialHeaderNames),
  );

  if (row.status === 'implemented') {
    compareEquals(`${checkPrefix}.implementedHasRouteOrEvidence`, true, action.route.includes('/') || row.requiredEvidence.includes(actionId));
  }
}

function parseMatrixRows(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|') && !line.includes('---') && !line.startsWith('| ID |'))
    .map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 4)
    .map(([id, surface, requiredEvidence, status]) => ({
      id,
      surface,
      requiredEvidence,
      status,
    }));
}

async function listActionDirs(root) {
  const entries = await readdir(root, { withFileTypes: true });
  const directories = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const directory = path.join(root, entry.name);
    const childEntries = await readdir(directory, { withFileTypes: true });
    if (!childEntries.some((child) => child.isFile() && child.name === 'action.json')) continue;
    directories.push(directory);
  }
  return directories.sort((a, b) => a.localeCompare(b));
}

function safeOmittedCredentialHeaderNames(value) {
  const names = value ?? [];
  if (!Array.isArray(names)) return false;
  return names.every((name) => allowedOmittedCredentialHeaderNames.has(String(name).toLowerCase()));
}

function duplicateValues(items) {
  const seen = new Set();
  const duplicates = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicates.add(item);
    seen.add(item);
  }
  return [...duplicates].sort();
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, minimum, actual });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
