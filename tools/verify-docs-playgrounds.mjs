#!/usr/bin/env node

import fs from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { assistantUiDocsCatalog } from '../apps/docs/scripts/docs-playground-catalog.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const metadataPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'stories', 'storyMetadata.ts');
const playgroundPath = path.join(workspaceRoot, 'apps', 'docs', 'src', 'components', 'playground', 'AssistantUiPlaygrounds.tsx');
const registryPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'docs', 'public-surface-registry.json');
const prepareContentPath = path.join(workspaceRoot, 'apps', 'docs', 'scripts', 'prepare-content.mjs');
const sidebarsPath = path.join(workspaceRoot, 'apps', 'docs', 'sidebars.ts');
const docsPackagePath = path.join(workspaceRoot, 'apps', 'docs', 'package.json');
const rootPackagePath = path.join(workspaceRoot, 'package.json');
const gateCommandsPath = path.join(workspaceRoot, 'tools', 'gate-commands.mjs');

const metadata = await loadTypeScriptModule(metadataPath);
const activePublicSpecifiers = (metadata.publicStoryCoverage ?? [])
  .filter((entry) => entry.status !== 'removed')
  .map((entry) => entry.specifier);
const catalogSpecifiers = assistantUiDocsCatalog.map((entry) => entry.specifier);
const playgroundSource = readFile(playgroundPath);
const registrySource = readFile(registryPath);
const prepareContent = readFile(prepareContentPath);
const sidebars = readFile(sidebarsPath);
const docsPackage = JSON.parse(readFile(docsPackagePath));
const rootPackage = JSON.parse(readFile(rootPackagePath));
const gateCommands = readFile(gateCommandsPath);

check('docs-playgrounds.catalog.matches-story-metadata', sameMembers(catalogSpecifiers, activePublicSpecifiers), {
  expected: activePublicSpecifiers,
  actual: catalogSpecifiers,
});
check('docs-playgrounds.catalog.unique-specifiers', new Set(catalogSpecifiers).size === catalogSpecifiers.length);
check('docs-playgrounds.catalog.unique-slugs', new Set(assistantUiDocsCatalog.map((entry) => entry.slug)).size === assistantUiDocsCatalog.length);
check('docs-playgrounds.catalog.has-components', assistantUiDocsCatalog.some((entry) => entry.section === 'components'));
check('docs-playgrounds.catalog.has-helpers', assistantUiDocsCatalog.some((entry) => entry.section === 'helpers'));
check('docs-playgrounds.catalog.has-tokens', assistantUiDocsCatalog.some((entry) => entry.section === 'tokens'));
check('docs-playgrounds.catalog.has-assets', assistantUiDocsCatalog.filter((entry) => entry.section === 'assets').length >= 10);
check('docs-playgrounds.catalog.has-metadata', assistantUiDocsCatalog.some((entry) => entry.section === 'metadata'));

check('docs-playgrounds.package.prepare-deps', docsPackage.scripts?.['prepare-deps']?.includes('@maya/assistant-ui') && docsPackage.scripts?.['prepare-deps']?.includes('@maya/data-lab-module'), {
  prepareDeps: docsPackage.scripts?.['prepare-deps'],
});
for (const dependency of ['@maya/assistant-composition', '@maya/assistant-ui', '@maya/claude-workspace', '@maya/data-lab-module']) {
  check(`docs-playgrounds.package.dependency.${dependency}`, docsPackage.dependencies?.[dependency] === 'workspace:*', {
    dependency,
    value: docsPackage.dependencies?.[dependency],
  });
}
check('docs-playgrounds.root-script', rootPackage.scripts?.['verify:docs-playgrounds'] === 'node tools/verify-docs-playgrounds.mjs');
check('docs-playgrounds.gate-sequence', gateCommands.includes("'pnpm verify:docs-playgrounds'"));

check('docs-playgrounds.prepare-imports-catalog', prepareContent.includes("from './docs-playground-catalog.mjs'"));
check('docs-playgrounds.catalog.package-owned-registry', registrySource.includes('@maya/assistant-ui') && playgroundSource.includes('public-surface-registry.json'));
check('docs-playgrounds.prepare-generates-components-index', prepareContent.includes("writeGeneratedPage('components/index.md'"));
check('docs-playgrounds.prepare-generates-patterns', prepareContent.includes("writeGeneratedPage('patterns/index.md'"));
check('docs-playgrounds.prepare-generates-composition', prepareContent.includes("writeGeneratedPage('composition/index.md'"));
check('docs-playgrounds.prepare-generates-tokens', prepareContent.includes("writeGeneratedPage('tokens/index.md'"));
check('docs-playgrounds.prepare-generates-entry-pages', prepareContent.includes('for (const entry of assistantUiDocsCatalog)') && prepareContent.includes('ComponentReference specifier'));

check('docs-playgrounds.playground.imports-real-ui-css', playgroundSource.includes("import '@maya/assistant-ui/styles.css';"));
check('docs-playgrounds.playground.no-private-ui-src-imports', !/projects\/claude-ui\/src|projects\\claude-ui\\src|@maya\/assistant-ui\/src/.test(playgroundSource));
check('docs-playgrounds.playground.uses-real-components', [
  'AuthEntry',
  'Composer',
  'Transcript',
  'Dialog',
  'Menu',
  'RouteList',
  'SettingsDialog',
  'AssistantSharedChatPage',
  'AssistantWorkspace',
  'createReactRenderRuntime',
  'createClaudeBuiltinRouteRenderPack',
  'createDataLabRenderPack',
].every((needle) => playgroundSource.includes(needle)));

for (const entry of assistantUiDocsCatalog) {
  const docId = `components/${entry.slug}`;
  check(`docs-playgrounds.sidebar.${docId}`, sidebars.includes(`id: '${docId}'`), { docId });
  check(`docs-playgrounds.playground.specifier.${slug(entry.specifier)}`, playgroundSource.includes(entry.specifier) || registrySource.includes(entry.specifier), {
    specifier: entry.specifier,
  });
}

for (const requiredDoc of ['components/index', 'patterns/index', 'composition/index', 'tokens/index']) {
  check(`docs-playgrounds.sidebar.${requiredDoc}`, sidebars.includes(`id: '${requiredDoc}'`), { requiredDoc });
}

const failures = checks.filter((entry) => !entry.ok);
const report = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures,
};
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exit(1);

async function loadTypeScriptModule(filePath) {
  const outDir = path.join(workspaceRoot, '.tmp', 'reports', 'tool-modules');
  await mkdir(outDir, { recursive: true });
  const tempPath = path.join(outDir, `docs-playground-metadata-${process.pid}-${Date.now()}.mjs`);
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filePath,
  });

  await writeFile(tempPath, transpiled.outputText);
  try {
    return await import(`${pathToFileURL(tempPath).href}?loaded=${Date.now()}`);
  } finally {
    await rm(tempPath, { force: true });
  }
}

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function sameMembers(actual, expected) {
  return sameArray([...actual].sort(), [...expected].sort());
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}
