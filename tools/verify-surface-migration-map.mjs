#!/usr/bin/env node

import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { workspaceSurfaceMigrationMap } from './workspace-surface-migration-map.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docPath = path.join(workspace, '.docs', 'architecture', 'workspace-composition-surface-migration-map.md');
const fixturePath = path.join(
  workspace,
  'projects',
  'assistant-composition',
  'test',
  'fixtures',
  'wcp-013',
  'fixture-claude-builtins-default-composition.json',
);
const checks = [];

const doc = await readFile(docPath, 'utf8');
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const contributions = fixture.input?.builtins?.[0]?.contributions ?? {};

await checkMapShape();
await checkSourceRefs();
await checkCurrentSourceFacts();
checkDocCoverage();
checkFixtureCounts();

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  doc: relativePath(docPath),
  manifest: 'tools/workspace-surface-migration-map.mjs',
  fixture: relativePath(fixturePath),
  checked: checks.length,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function checkMapShape() {
  check('schemaVersion', workspaceSurfaceMigrationMap.schemaVersion === 'wcp-014.surface-migration-map.v0', {
    actual: workspaceSurfaceMigrationMap.schemaVersion,
  });
  check('issueId', workspaceSurfaceMigrationMap.issueId === 'WCP-014', {
    actual: workspaceSurfaceMigrationMap.issueId,
  });
  check('owner.kind', workspaceSurfaceMigrationMap.owner?.ownerKind === 'builtin', {
    actual: workspaceSurfaceMigrationMap.owner?.ownerKind,
  });
  check('owner.id', workspaceSurfaceMigrationMap.owner?.ownerId === 'builtin-claude-workspace', {
    actual: workspaceSurfaceMigrationMap.owner?.ownerId,
  });
  check('owner.package', workspaceSurfaceMigrationMap.owner?.packageId === '@maya/claude-workspace', {
    actual: workspaceSurfaceMigrationMap.owner?.packageId,
  });
  for (const decision of ['WCP-ADR-011', 'WCP-ADR-012', 'WCP-ADR-013', 'WCP-ADR-014']) {
    check(`decisions.includes.${decision}`, workspaceSurfaceMigrationMap.decisions.includes(decision), {
      actual: workspaceSurfaceMigrationMap.decisions,
    });
  }
  for (const invariant of [
    'Host resolves runtime.',
    'Composer composes structure.',
    'Render runtime executes UI.',
    'ClaudeWorkspace packages product defaults.',
    'Modules are trusted React UI adapters, not state/runtime owners.',
  ]) {
    check(`invariants.includes.${invariant}`, workspaceSurfaceMigrationMap.invariants.includes(invariant), {
      actual: workspaceSurfaceMigrationMap.invariants,
    });
  }

  check('surfaces.count', workspaceSurfaceMigrationMap.surfaces.length === 19, {
    actual: workspaceSurfaceMigrationMap.surfaces.length,
    expected: 19,
  });
  check('unsupported.count', workspaceSurfaceMigrationMap.unsupportedSurfaces.length === 11, {
    actual: workspaceSurfaceMigrationMap.unsupportedSurfaces.length,
    expected: 11,
  });
  checkUniqueIds('surfaces.ids', workspaceSurfaceMigrationMap.surfaces);
  checkUniqueIds('unsupported.ids', workspaceSurfaceMigrationMap.unsupportedSurfaces);

  const allowedCategories = new Set(workspaceSurfaceMigrationMap.targetCategories);
  for (const surface of workspaceSurfaceMigrationMap.surfaces) {
    check(`surface.${surface.id}.currentSurface`, nonEmpty(surface.currentSurface), { value: surface.currentSurface });
    check(`surface.${surface.id}.risk`, ['low', 'medium', 'high'].includes(surface.risk), { value: surface.risk });
    check(`surface.${surface.id}.riskReason`, nonEmpty(surface.riskReason), { value: surface.riskReason });
    check(`surface.${surface.id}.migrationKind`, nonEmpty(surface.migrationKind), { value: surface.migrationKind });
    check(`surface.${surface.id}.firstOwner`, nonEmpty(surface.firstOwner), { value: surface.firstOwner });
    check(`surface.${surface.id}.targetCategories.present`, surface.targetDescriptorCategories.length > 0, {
      actual: surface.targetDescriptorCategories,
    });
    for (const category of surface.targetDescriptorCategories) {
      check(`surface.${surface.id}.targetCategory.${category}`, allowedCategories.has(category), {
        allowed: [...allowedCategories],
      });
    }
    check(`surface.${surface.id}.sourceRefs.present`, surface.sourceRefs.length > 0, {
      actual: surface.sourceRefs,
    });
    check(`surface.${surface.id}.verification.present`, surface.verification.length > 0, {
      actual: surface.verification,
    });
  }

  for (const unsupported of workspaceSurfaceMigrationMap.unsupportedSurfaces) {
    check(`unsupported.${unsupported.id}.currentSurface`, nonEmpty(unsupported.currentSurface), {
      value: unsupported.currentSurface,
    });
    check(`unsupported.${unsupported.id}.reason`, nonEmpty(unsupported.reason), {
      value: unsupported.reason,
    });
    check(`unsupported.${unsupported.id}.reopenWhen`, nonEmpty(unsupported.reopenWhen), {
      value: unsupported.reopenWhen,
    });
  }

  const milestone = workspaceSurfaceMigrationMap.firstSafeVisualParityMilestone;
  check('milestone.id', milestone.id === 'descriptor-to-render-shell-parity', { actual: milestone.id });
  check('milestone.scope', milestone.scope.includes('WorkspaceComposition'), { actual: milestone.scope });
  check('milestone.noSecondRouteTable', milestone.acceptance.some((item) => item.includes('No second route table')), {
    actual: milestone.acceptance,
  });
  for (const command of [
    'pnpm verify:claude-builtins-fixture-parity',
    'pnpm verify:surface-migration-map',
    'pnpm verify:chat-surface',
    'pnpm verify:projects-visual',
    'pnpm verify:customize-surface',
    'pnpm verify:settings-surface',
    'pnpm verify:sidebar-surface',
    'pnpm verify:package-boundary:built',
    'pnpm verify:docs-dx',
  ]) {
    check(`milestone.verification.${command}`, milestone.verification.includes(command), {
      actual: milestone.verification,
    });
  }
}

async function checkSourceRefs() {
  const cache = new Map();
  const syntaxCache = new Map();
  for (const surface of workspaceSurfaceMigrationMap.surfaces) {
    for (const sourceRef of surface.sourceRefs) {
      const absolutePath = path.join(workspace, sourceRef.path);
      await checkFileExists(`surface.${surface.id}.source.${sourceRef.path}.exists`, absolutePath);
      let source = cache.get(sourceRef.path);
      if (!source) {
        source = await readFile(absolutePath, 'utf8');
        cache.set(sourceRef.path, source);
      }
      let parsedJson;
      let sourceFile;
      if (sourceRef.path.endsWith('.json')) {
        parsedJson = JSON.parse(source);
      } else if (/\.[cm]?[tj]sx?$/.test(sourceRef.path)) {
        sourceFile = syntaxCache.get(sourceRef.path);
        if (!sourceFile) {
          sourceFile = ts.createSourceFile(sourceRef.path, source, ts.ScriptTarget.Latest, true, sourceRef.path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
          syntaxCache.set(sourceRef.path, sourceFile);
        }
      }
      for (const symbol of sourceRef.symbols) {
        const ok = parsedJson
          ? jsonHasKeyIdOrString(parsedJson, symbol)
          : sourceFile
            ? astHasIdentifierOrStringLiteral(sourceFile, symbol)
            : source.includes(symbol);
        check(`surface.${surface.id}.source.${sourceRef.path}.symbol.${symbol}`, ok, {
          symbol,
          path: sourceRef.path,
        });
      }
    }
  }
}

async function checkCurrentSourceFacts() {
  const metadata = await readWorkspaceFile('projects/claude-ui/src/components/settings/metadata.ts');
  const workspaceRoutes = await readWorkspaceFile('projects/claude-ui/src/workspaceRoutes.ts');
  const messageRow = await readWorkspaceFile('projects/claude-ui/src/components/message/MessageRow.tsx');
  const messageProtocolCards = await readWorkspaceFile('projects/claude-ui/src/components/message/MessageProtocolCards.tsx');
  const protocolToolCards = await readWorkspaceFile('projects/claude-ui/src/components/message/protocolToolCards.tsx');
  const transcript = await readWorkspaceFile('projects/claude-ui/src/components/chat/Transcript.tsx');
  const transcriptTypes = await readWorkspaceFile('projects/claude-ui/src/types/components/transcript.ts');

  check('settings.navigationSections.count', countArrayObjectEntries(metadata, 'settingsNavigationSections', 'id') === 8, {
    actual: countArrayObjectEntries(metadata, 'settingsNavigationSections', 'id'),
    expected: 8,
  });
  check('settings.customizeLinks.count', countArrayObjectEntries(metadata, 'settingsCustomizeLinks', 'href') === 3, {
    actual: countArrayObjectEntries(metadata, 'settingsCustomizeLinks', 'href'),
    expected: 3,
  });
  check('settings.searchItems.count', countArrayObjectEntries(metadata, 'settingsSearchItems', 'title') === 49, {
    actual: countArrayObjectEntries(metadata, 'settingsSearchItems', 'title'),
    expected: 49,
  });

  const settingsHashes = objectInitializer(workspaceRoutes, 'workspaceSettingsSectionHashes');
  check('routes.settingsSectionHashes.count', countObjectEntries(settingsHashes) === 11, {
    actual: countObjectEntries(settingsHashes),
    expected: 11,
  });
  const customizeViews = objectInitializer(workspaceRoutes, 'workspaceCustomizeViewMeta');
  for (const view of ['overview', 'skills', 'connectors']) {
    check(`routes.customizeViews.${view}`, customizeViews.includes(`${view}:`), {
      actual: customizeViews,
    });
  }
  check('routes.customizeViews.count', countObjectEntries(customizeViews) === 3, {
    actual: countObjectEntries(customizeViews),
    expected: 3,
  });

  checkOrder('messageRow.default-before-attachments', messageRow, '<MessageMarkdown', '<MessageAttachmentCards');
  checkOrder('messageRow.attachments-before-protocol', messageRow, '<MessageAttachmentCards', '<MessageProtocolCards');
  checkOrder('messageRow.protocol-before-artifacts', messageRow, '<MessageProtocolCards', '<MessageArtifactCards');
  checkOrder('messageRow.artifacts-before-version-controls', messageRow, '<MessageArtifactCards', '<MessageVersionControls');
  checkOrder('messageRow.version-controls-before-actions', messageRow, '<MessageVersionControls', '<MessageActions');
  check('messageRow.readOnly.actionsHidden', messageRow.includes('{!readOnly ? (') && messageRow.includes('<MessageActions'), {
    expected: 'MessageActions guarded by !readOnly',
  });
  check(
    'messageRow.readOnly.versionControlsHidden',
    messageRow.includes("message.status !== 'streaming' && !readOnly && onMessageVersionChange"),
    { expected: 'MessageVersionControls guarded by !readOnly' },
  );

  checkOrder('protocolCards.activity-before-toolUse', messageProtocolCards, 'activity.map', 'tools.map');
  checkOrder('protocolCards.toolUse-before-toolResults', messageProtocolCards, 'tools.map', 'toolResults.map');
  checkOrder('protocolCards.toolResults-before-citations', messageProtocolCards, 'toolResults.map', 'citations.map');
  checkOrder('protocolCards.citations-before-interaction', messageProtocolCards, 'citations.map', 'interaction ?');
  checkOrder('protocolCards.interaction-before-limit', messageProtocolCards, 'interaction ? renderInteractionCard', 'message.usageNotice ? renderMessageLimitCard');
  checkOrder('protocolCards.limit-before-stop', messageProtocolCards, 'message.usageNotice ? renderMessageLimitCard', 'showStop ? renderStopReasonCard');

  check('transcript.readOnly.scrollBottomHidden', transcript.includes('{!readOnly ? <TranscriptScrollBottomButton'), {
    expected: 'TranscriptScrollBottomButton guarded by !readOnly',
  });
  check('transcript.readOnly.activityActionDisabled', transcript.includes('const activeActivityAction = readOnly ? undefined : onActivityAction'), {
    expected: 'activity action handler disabled in readOnly mode',
  });
  for (const callback of [
    'onArtifactSelect',
    'onArtifactDownload',
    'onArtifactsDownload',
    'onAttachmentDownload',
    'onMessageEdit',
    'onMessageFeedback',
    'onMessageReadAloud',
    'onMessageRetry',
    'onMessageVersionChange',
    'onActivityAction',
  ]) {
    check(`transcript.hostOwnedCallback.${callback}`, astHasIdentifierOrStringLiteral(
      ts.createSourceFile('transcript.ts', transcriptTypes, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS),
      callback,
    ), { callback });
  }
  check('tool.genericFallback.label', protocolToolCards.includes("tool.name.replace(/[_-]+/g, ' ')"), {
    expected: 'generic tool labels remain in built-in protocol stack fallback',
  });
  check('tool.genericFallback.result', protocolToolCards.includes("'message.protocol.tool.genericResult'"), {
    expected: 'generic tool result labels remain in built-in protocol stack fallback',
  });
}

function checkDocCoverage() {
  check('doc.h1', doc.split(/\r?\n/)[0] === '# Workspace Composition Surface Migration Map', {
    actual: doc.split(/\r?\n/)[0],
  });
  for (const value of [
    'WCP-014',
    'Descriptor-To-Render Shell Parity',
    'Host resolves runtime.',
    'Composer composes structure.',
    'Render runtime executes UI.',
    'ClaudeWorkspace packages product defaults.',
    'Modules are trusted React UI adapters, not state/runtime owners.',
    'tools/workspace-surface-migration-map.mjs',
    'pnpm verify:surface-migration-map',
    'public-built-in-page-replacement-api',
    'default-user-assistant-text-override',
    'dynamic-and-hash-route-contributions',
    'message-host-owned-controls',
    'generic-tool-fallback-in-protocol-stack',
    'generic-tool-renderer-claim',
    'suspense-loading-as-runtime-fallback',
    'runtime-untrusted-plugin-loading',
  ]) {
    check(`doc.includes.${value}`, doc.includes(value), { value });
  }

  for (const surface of workspaceSurfaceMigrationMap.surfaces) {
    check(`doc.surface.${surface.id}`, doc.includes(`\`${surface.id}\``), { id: surface.id });
  }
  for (const unsupported of workspaceSurfaceMigrationMap.unsupportedSurfaces) {
    check(`doc.unsupported.${unsupported.id}`, doc.includes(`\`${unsupported.id}\``), { id: unsupported.id });
  }
  for (const sourcePath of uniqueSourcePaths()) {
    check(`doc.sourceRef.${sourcePath}`, doc.includes(`\`${sourcePath}\``), { sourcePath });
  }
  checkSurfaceTableMatchesManifest();
}

function checkFixtureCounts() {
  const expectedCounts = {
    routes: 7,
    sidebarItems: 7,
    configurationSurfaces: 11,
    integrationSurfaces: 9,
    messageRenderers: 1,
    messageAppenders: 6,
    toolRenderers: 2,
    activityRenderers: 3,
    fallbackSurfaces: 5,
  };
  for (const [key, expected] of Object.entries(expectedCounts)) {
    check(`fixture.${key}.count`, (contributions[key] ?? []).length === expected, {
      actual: (contributions[key] ?? []).length,
      expected,
    });
  }
  check('fixture.owner.id', fixture.input?.builtins?.[0]?.owner?.ownerId === workspaceSurfaceMigrationMap.owner.ownerId, {
    actual: fixture.input?.builtins?.[0]?.owner?.ownerId,
    expected: workspaceSurfaceMigrationMap.owner.ownerId,
  });
  check('fixture.requiredHandleIds.count', (fixture.expect?.snapshot?.requiredHandleIds ?? []).length === 44, {
    actual: (fixture.expect?.snapshot?.requiredHandleIds ?? []).length,
    expected: 44,
  });
  checkFixtureIds('fixture.messageRenderers.ids', 'messageRenderers', ['assistant-error']);
  checkFixtureIds('fixture.messageAppenders.ids', 'messageAppenders', [
    'user-attachments',
    'user-actions',
    'assistant-protocol-stack',
    'assistant-artifacts',
    'assistant-version-controls',
    'assistant-actions',
  ]);
  checkFixtureIds('fixture.toolRenderers.ids', 'toolRenderers', ['web-search', 'project-knowledge-search']);
  checkFixtureIds('fixture.activityRenderers.ids', 'activityRenderers', ['tool', 'agent', 'workspace-status']);
  checkFixtureIds('fixture.fallbackSurfaces.ids', 'fallbackSurfaces', [
    'read-only',
    'needs-configuration',
    'unauthorized',
    'disabled',
    'error',
  ]);
}

async function checkFileExists(name, filePath) {
  try {
    await access(filePath);
    check(name, true, { path: relativePath(filePath) });
  } catch {
    check(name, false, { path: relativePath(filePath) });
  }
}

function checkUniqueIds(name, values) {
  const ids = values.map((value) => value.id);
  check(name, ids.length === new Set(ids).size, { ids });
}

function checkSurfaceTableMatchesManifest() {
  const rows = markdownTableRows('## Surface Map', '## Explicit Gaps');
  const surfaces = workspaceSurfaceMigrationMap.surfaces;
  check('doc.surfaceTable.count', rows.length === surfaces.length, {
    actual: rows.length,
    expected: surfaces.length,
  });
  for (const [index, surface] of surfaces.entries()) {
    const row = rows[index];
    check(`doc.surfaceTable.${surface.id}.id`, row?.id === surface.id, {
      actual: row?.id,
      expected: surface.id,
    });
    check(`doc.surfaceTable.${surface.id}.categories`, sameArray(row?.categories ?? [], surface.targetDescriptorCategories), {
      actual: row?.categories,
      expected: surface.targetDescriptorCategories,
    });
    check(`doc.surfaceTable.${surface.id}.risk`, row?.risk?.toLowerCase() === surface.risk, {
      actual: row?.risk,
      expected: surface.risk,
    });
    check(`doc.surfaceTable.${surface.id}.migrationKind`, row?.migrationKind === surface.migrationKind, {
      actual: row?.migrationKind,
      expected: surface.migrationKind,
    });
  }
}

function markdownTableRows(startHeading, endHeading) {
  const start = doc.indexOf(startHeading);
  const end = doc.indexOf(endHeading, start);
  const section = doc.slice(start, end < 0 ? undefined : end);
  return section
    .split(/\r?\n/)
    .filter((line) => line.startsWith('| `'))
    .map((line) => {
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      return {
        id: backtickValues(cells[0])[0],
        categories: backtickValues(cells[2]),
        risk: cells[3],
        migrationKind: backtickValues(cells[4])[0],
      };
    });
}

function backtickValues(value = '') {
  return [...value.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
}

function uniqueSourcePaths() {
  return Array.from(new Set(workspaceSurfaceMigrationMap.surfaces.flatMap((surface) => surface.sourceRefs.map((sourceRef) => sourceRef.path)))).sort();
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

async function readWorkspaceFile(relativePath) {
  return readFile(path.join(workspace, relativePath), 'utf8');
}

function countArrayObjectEntries(source, constName, fieldName) {
  const sourceArray = arrayInitializer(source, constName);
  return countMatches(sourceArray, new RegExp(`\\{\\s*${fieldName}:`, 'g'));
}

function arrayInitializer(source, constName) {
  const start = source.indexOf(`export const ${constName}`);
  if (start < 0) return '';
  const arrayStart = source.indexOf('[', start);
  const arrayEnd = source.indexOf('];', arrayStart);
  if (arrayStart < 0 || arrayEnd < 0) return '';
  return source.slice(arrayStart, arrayEnd);
}

function objectInitializer(source, constName) {
  const start = source.indexOf(`export const ${constName}`);
  if (start < 0) return '';
  const assignment = source.indexOf('=', start);
  const objectStart = source.indexOf('{', assignment);
  if (objectStart < 0) return '';
  let depth = 0;
  for (let index = objectStart; index < source.length; index += 1) {
    const char = source[index];
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(objectStart, index + 1);
    }
  }
  return '';
}

function countObjectEntries(source) {
  return countMatches(source, /^\s+[A-Za-z0-9_-]+:\s/gm);
}

function countMatches(source, pattern) {
  return source.match(pattern)?.length ?? 0;
}

function astHasIdentifierOrStringLiteral(sourceFile, value) {
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (ts.isIdentifier(node) && node.text === value) {
      found = true;
      return;
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === value) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function jsonHasKeyIdOrString(value, needle) {
  if (typeof value === 'string') return value === needle;
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => jsonHasKeyIdOrString(item, needle));
  return Object.entries(value).some(([key, child]) => key === needle || child === needle || jsonHasKeyIdOrString(child, needle));
}

function checkFixtureIds(name, contributionKey, expectedIds) {
  const ids = (contributions[contributionKey] ?? []).map((entry) => entry.id);
  check(name, sameArray(ids, expectedIds), { actual: ids, expected: expectedIds });
}

function sameArray(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function checkOrder(name, source, before, after) {
  const beforeIndex = source.indexOf(before);
  const afterIndex = source.indexOf(after);
  check(name, beforeIndex >= 0 && afterIndex >= 0 && beforeIndex < afterIndex, {
    before,
    after,
    beforeIndex,
    afterIndex,
  });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
