#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const manifestPath = path.join(packageRoot, 'dist', 'token-manifest.json');
export const defaultPublicTokenContractPath = path.join(packageRoot, 'token-contract', 'public-token-contract.json');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-token-contract.json');
const validContractMetadata = {
  categories: new Set(['color', 'font', 'radius', 'shadow', 'sidebar']),
  changeLevels: new Set(['patch', 'minor', 'major']),
  cssProperties: new Set(['background-color', 'border-color', 'border-radius', 'box-shadow', 'color', 'fill', 'font-family', 'outline-color', 'stroke']),
  layers: new Set(['semantic', 'component']),
  themeAxes: new Set(['none', 'appearance', 'colorTheme', 'contrast']),
};
const majorTokenContractFields = new Set([
  'category',
  'cssProperties',
  'cssProperty',
  'cssVar',
  'layer',
  'name',
  'path',
  'public',
  'role',
  'selector',
  'status',
  'theme',
  'themeAxis',
  'visibility',
]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main();
}

export function verifyPublicTokenContract({ contract, manifest }) {
  const checks = [];
  const nextContract = publicTokenContractFromManifest(manifest);
  const snapshotTokens = Array.isArray(contract?.tokens) ? contract.tokens : [];
  const snapshotHash = publicTokenContractHash(snapshotTokens);
  const nextHash = publicTokenContractHash(nextContract);

  check(checks, 'snapshot.schemaVersion', contract?.schemaVersion === 1, { schemaVersion: contract?.schemaVersion });
  check(checks, 'snapshot.generatedFrom', contract?.generatedFrom === 'projects/claude-ui/dist/token-manifest.json', {
    generatedFrom: contract?.generatedFrom,
  });
  check(checks, 'snapshot.sha256', contract?.sha256 === snapshotHash, {
    actual: contract?.sha256,
    expected: snapshotHash,
  });
  check(checks, 'snapshot.hash-alias', contract?.hash === contract?.sha256, {
    actual: contract?.hash,
    expected: contract?.sha256,
  });
  check(checks, 'snapshot.public-token-count', contract?.publicTokenCount === snapshotTokens.length, {
    actual: contract?.publicTokenCount,
    expected: snapshotTokens.length,
  });
  check(checks, 'contract.public-token-count', snapshotTokens.length === nextContract.length, {
    expected: snapshotTokens.length,
    actual: nextContract.length,
  });
  check(checks, 'contract.sha256', contract?.sha256 === nextHash, {
    expected: contract?.sha256,
    actual: nextHash,
  });
  check(checks, 'contract.entries-exact', JSON.stringify(snapshotTokens) === JSON.stringify(nextContract), {
    expectedHash: contract?.sha256,
    actualHash: nextHash,
    expectedCount: snapshotTokens.length,
    actualCount: nextContract.length,
    removed: diffKeys(snapshotTokens, nextContract),
    added: diffKeys(nextContract, snapshotTokens),
    changed: changedKeys(snapshotTokens, nextContract),
  });
  const releaseChanges = classifyContractReleaseChanges(snapshotTokens, nextContract);
  check(checks, 'contract.release-impact-classified', true, {
    changes: releaseChanges,
    highestRequiredLevel: highestReleaseLevel(releaseChanges.map((change) => change.requiredLevel)),
  });
  for (const change of releaseChanges) {
    if (!change.next) continue;
    check(checks, `contract.release-impact.${change.key}`, change.next.changeLevel === change.requiredLevel, {
      actual: change.next.changeLevel,
      expected: change.requiredLevel,
      fields: change.fields,
      reason: change.reason,
    });
  }

  for (const token of nextContract) {
    const prefix = `token.${token.key}`;
    check(checks, `${prefix}.name`, /^--aui-[a-z0-9-]+$/.test(token.name), { name: token.name });
    check(checks, `${prefix}.css-var`, token.cssVar === token.name, { cssVar: token.cssVar, name: token.name });
    check(checks, `${prefix}.path`, token.path.length > 0, { path: token.path });
    check(checks, `${prefix}.selector`, token.selector.includes('.aui-root') && !token.selector.includes(':root'), {
      selector: token.selector,
    });
    check(checks, `${prefix}.public`, token.public === true && token.visibility === 'public', {
      public: token.public,
      visibility: token.visibility,
    });
    check(checks, `${prefix}.description`, typeof token.description === 'string' && token.description.length > 20, {
      description: token.description,
    });
    check(checks, `${prefix}.usage`, typeof token.usage === 'string' && token.usage.length > 16, { usage: token.usage });
    check(checks, `${prefix}.do-not-use-for`, typeof token.doNotUseFor === 'string' && token.doNotUseFor.length > 16, {
      doNotUseFor: token.doNotUseFor,
    });
    check(checks, `${prefix}.fallback`, typeof token.fallback === 'string' && token.fallback.length > 0, {
      fallback: token.fallback,
    });
    check(checks, `${prefix}.css-properties`, Array.isArray(token.cssProperties) && token.cssProperties.includes(token.cssProperty), {
      cssProperty: token.cssProperty,
      cssProperties: token.cssProperties,
    });
    check(checks, `${prefix}.category-domain`, validContractMetadata.categories.has(token.category), { category: token.category });
    check(checks, `${prefix}.change-level-domain`, validContractMetadata.changeLevels.has(token.changeLevel), {
      changeLevel: token.changeLevel,
    });
    check(checks, `${prefix}.css-property-domain`, validContractMetadata.cssProperties.has(token.cssProperty), {
      cssProperty: token.cssProperty,
    });
    check(checks, `${prefix}.layer-domain`, validContractMetadata.layers.has(token.layer), { layer: token.layer });
    check(checks, `${prefix}.theme-axis-domain`, validContractMetadata.themeAxes.has(token.themeAxis), {
      themeAxis: token.themeAxis,
    });
    check(checks, `${prefix}.owner`, token.owner === 'assistant-ui', { owner: token.owner });
    check(checks, `${prefix}.introduced-in`, /^\d+\.\d+\.\d+/.test(token.introducedIn ?? ''), {
      introducedIn: token.introducedIn,
    });
    check(checks, `${prefix}.guidance-source`, token.guidanceSource === 'explicit', {
      guidanceSource: token.guidanceSource,
    });
    check(checks, `${prefix}.status`, token.status === 'stable' || token.status === 'deprecated', { status: token.status });
    check(
      checks,
      `${prefix}.deprecated-has-migration`,
      token.status !== 'deprecated' || hasMigrationGuidance(token),
      { replacement: token.replacement, deprecatedReason: token.deprecatedReason },
    );
  }

  return {
    ok: checks.every((item) => item.ok),
    checks,
    contract: nextContract,
    hash: nextHash,
    publicTokenCount: nextContract.length,
  };
}

async function main() {
  const update = process.argv.includes('--update');
  const manifest = await readJson(manifestPath, 'dist/token-manifest.json');
  const contract = publicTokenContractFromManifest(manifest);
  const nextSnapshot = {
    schemaVersion: 1,
    generatedFrom: 'projects/claude-ui/dist/token-manifest.json',
    policy: [
      'tokens/theme.ts is the source of truth.',
      'This snapshot locks the published public token ABI.',
      'Update this file only with an intentional token contract change.',
    ],
    publicTokenCount: contract.length,
    hash: publicTokenContractHash(contract),
    sha256: publicTokenContractHash(contract),
    tokens: contract,
  };

  if (update) {
    await mkdir(path.dirname(defaultPublicTokenContractPath), { recursive: true });
    await writeFile(defaultPublicTokenContractPath, `${JSON.stringify(nextSnapshot, null, 2)}\n`);
  }

  const snapshot = await readJson(defaultPublicTokenContractPath, 'public token contract snapshot');
  const verification = verifyPublicTokenContract({ contract: snapshot, manifest });
  const report = {
    schemaVersion: 1,
    ok: verification.ok,
    update,
    snapshot: relativePath(defaultPublicTokenContractPath),
    publicTokens: verification.publicTokenCount,
    sha256: verification.hash,
    failures: verification.checks.filter((item) => !item.ok),
    checks: verification.checks,
  };

  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

export function publicTokenContractFromManifest(manifest) {
  if (!Array.isArray(manifest)) throw new Error('token-manifest.json must contain an array.');

  return manifest
    .filter((entry) => entry && entry.visibility === 'public' && entry.public === true)
    .map((entry) => ({
      key: publicTokenContractKey(entry),
      name: entry.name,
      cssVar: entry.cssVar,
      path: Array.isArray(entry.path) ? entry.path.join('.') : '',
      selector: normalizeSelector(entry.selector),
      theme: entry.theme,
      value: entry.value,
      role: entry.role,
      description: entry.description,
      usage: entry.usage,
      doNotUseFor: entry.doNotUseFor,
      fallback: entry.fallback,
      layer: entry.layer,
      category: entry.category,
      cssProperty: entry.cssProperty,
      cssProperties: Array.isArray(entry.cssProperties) ? [...entry.cssProperties].sort() : [],
      themeAxis: entry.themeAxis,
      changeLevel: entry.changeLevel,
      visibility: entry.visibility,
      public: entry.public,
      owner: entry.owner,
      introducedIn: entry.introducedIn,
      guidanceSource: entry.guidanceSource,
      status: entry.status,
      replacement: entry.replacement ?? null,
      deprecatedReason: entry.deprecatedReason ?? null,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function publicTokenContractHash(tokens) {
  return hash(tokens);
}

export function publicTokenContractKey(entry) {
  return `${normalizeSelector(entry?.selector)}:${entry?.theme}:${entry?.name}`;
}

function diffKeys(left, right) {
  const rightKeys = new Set(right.map((entry) => entry.key));
  return left.map((entry) => entry.key).filter((key) => !rightKeys.has(key));
}

function changedKeys(left, right) {
  const rightByKey = new Map(right.map((entry) => [entry.key, entry]));
  return left
    .filter((entry) => {
      const rightEntry = rightByKey.get(entry.key);
      return rightEntry && JSON.stringify(entry) !== JSON.stringify(rightEntry);
    })
    .map((entry) => entry.key);
}

function classifyContractReleaseChanges(previousTokens, nextTokens) {
  const previousByKey = new Map(previousTokens.map((entry) => [entry.key, entry]));
  const nextByKey = new Map(nextTokens.map((entry) => [entry.key, entry]));
  const changes = [];

  for (const key of nextByKey.keys()) {
    if (!previousByKey.has(key)) {
      changes.push({
        key,
        next: nextByKey.get(key),
        reason: 'new-public-token',
        requiredLevel: 'minor',
        fields: ['key'],
      });
    }
  }

  for (const key of previousByKey.keys()) {
    if (!nextByKey.has(key)) {
      changes.push({
        key,
        previous: previousByKey.get(key),
        reason: 'removed-public-token',
        requiredLevel: 'major',
        fields: ['key'],
      });
      continue;
    }

    const previous = previousByKey.get(key);
    const next = nextByKey.get(key);
    const changedFields = Object.keys({ ...previous, ...next }).filter((field) => JSON.stringify(previous[field]) !== JSON.stringify(next[field]));
    if (!changedFields.length) continue;

    const majorFields = changedFields.filter((field) => majorTokenContractFields.has(field));
    const onlyStatusMajorChange = majorFields.length === 1 && majorFields[0] === 'status';
    const statusChangedToDeprecated = previous.status !== 'deprecated' && next.status === 'deprecated' && changedFields.includes('status');
    const deprecationWithMigration =
      statusChangedToDeprecated && hasMigrationGuidance(next) && onlyStatusMajorChange;
    const requiredLevel = deprecationWithMigration ? 'minor' : majorFields.length > 0 ? 'major' : 'patch';
    changes.push({
      key,
      previous,
      next,
      reason: deprecationWithMigration
        ? 'documented-deprecation'
        : requiredLevel === 'major'
          ? 'semantic-contract-change'
          : 'value-or-guidance-tuning',
      requiredLevel,
      fields: changedFields,
    });
  }

  return changes.sort((a, b) => a.key.localeCompare(b.key));
}

function hasMigrationGuidance(token) {
  return [token?.replacement, token?.deprecatedReason].some((value) => typeof value === 'string' && value.trim().length > 0);
}

function highestReleaseLevel(levels) {
  const rank = { none: 0, patch: 1, minor: 2, major: 3 };
  return levels.reduce((highest, level) => (rank[level] > rank[highest] ? level : highest), 'none');
}

async function readJson(filePath, label) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`Missing ${label}. Run pnpm --filter @maya/assistant-ui build first.`);
    }
    throw error;
  }
}

function hash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function normalizeSelector(selector) {
  return String(selector ?? '').trim().replace(/\s+/g, ' ');
}

function check(checks, name, ok, details = {}) {
  checks.push({ ...details, name, ok: Boolean(ok) });
}

function relativePath(filePath) {
  return path.relative(workspaceRoot, filePath).replaceAll(path.sep, '/');
}
