#!/usr/bin/env node

import fs from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'docs', 'public-surface-registry.json');
const metadataPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'stories', 'storyMetadata.ts');
const packageJsonPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'package.json');
const prepareContentPath = path.join(workspaceRoot, 'apps', 'docs', 'scripts', 'prepare-content.mjs');
const playgroundPath = path.join(workspaceRoot, 'apps', 'docs', 'src', 'components', 'playground', 'AssistantUiPlaygrounds.tsx');
const searchBarPath = path.join(workspaceRoot, 'apps', 'docs', 'src', 'theme', 'SearchBar', 'index.tsx');
const docsPackagePath = path.join(workspaceRoot, 'apps', 'docs', 'package.json');
const sidebarsPath = path.join(workspaceRoot, 'apps', 'docs', 'sidebars.ts');
const checks = [];

const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const metadata = await loadTypeScriptModule(metadataPath);
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const prepareContent = fs.readFileSync(prepareContentPath, 'utf8');
const playground = fs.readFileSync(playgroundPath, 'utf8');
const searchBar = fs.readFileSync(searchBarPath, 'utf8');
const docsPackage = JSON.parse(fs.readFileSync(docsPackagePath, 'utf8'));
const sidebars = fs.readFileSync(sidebarsPath, 'utf8');

const activeCoverage = (metadata.publicStoryCoverage ?? []).filter((entry) => entry.status !== 'removed');
const registrySpecifiers = registry.map((entry) => entry.specifier);
const activeSpecifiers = activeCoverage.map((entry) => entry.specifier);
const exportSpecifiers = Object.keys(packageJson.exports ?? {}).map((exportKey) => packageSpecifier(packageJson.name, exportKey));

check('registry.exists', fs.existsSync(registryPath));
check('registry.array', Array.isArray(registry));
check('registry.matchesStoryMetadata', sameMembers(registrySpecifiers, activeSpecifiers), {
  expected: activeSpecifiers,
  actual: registrySpecifiers,
});
check('registry.matchesExportMap', sameMembers(registrySpecifiers, exportSpecifiers), {
  expected: exportSpecifiers,
  actual: registrySpecifiers,
});
check('registry.uniqueSpecifiers', new Set(registrySpecifiers).size === registrySpecifiers.length);
check('registry.uniqueSlugs', new Set(registry.map((entry) => entry.slug)).size === registry.length);

const requiredFields = [
  'specifier',
  'slug',
  'title',
  'summary',
  'kind',
  'section',
  'status',
  'install',
  'importCode',
  'cssEntries',
  'usageSnippet',
  'stories',
  'states',
  'anatomy',
  'accessibility',
  'keyboard',
  'controlledBoundary',
  'hostResponsibilities',
  'whenNotToUse',
  'implementationBasis',
];

for (const entry of registry) {
  const prefix = `registry.${slug(entry.specifier)}`;
  for (const field of requiredFields) {
    check(`${prefix}.${field}`, Object.hasOwn(entry, field), { entry });
  }

  check(`${prefix}.slug`, /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug), { slug: entry.slug });
  check(`${prefix}.title`, typeof entry.title === 'string' && entry.title.length > 2, { title: entry.title });
  check(`${prefix}.summary`, typeof entry.summary === 'string' && entry.summary.length > 20, { summary: entry.summary });
  check(`${prefix}.install`, typeof entry.install === 'string' && entry.install.includes('@maya/assistant-ui'), { install: entry.install });
  check(`${prefix}.importCode`, typeof entry.importCode === 'string' && entry.importCode.includes(entry.specifier), {
    importCode: entry.importCode,
  });
  check(`${prefix}.stories`, Array.isArray(entry.stories) && entry.stories.length > 0, { stories: entry.stories });
  check(`${prefix}.states`, Array.isArray(entry.states) && entry.states.length > 0, { states: entry.states });
  check(`${prefix}.anatomy`, Array.isArray(entry.anatomy) && entry.anatomy.length > 0, { anatomy: entry.anatomy });
  check(`${prefix}.accessibility`, Array.isArray(entry.accessibility) && entry.accessibility.length > 0, { accessibility: entry.accessibility });
  check(`${prefix}.keyboard`, Array.isArray(entry.keyboard) && entry.keyboard.length > 0, { keyboard: entry.keyboard });
  check(`${prefix}.hostResponsibilities`, Array.isArray(entry.hostResponsibilities) && entry.hostResponsibilities.length > 0, {
    hostResponsibilities: entry.hostResponsibilities,
  });
  check(`${prefix}.whenNotToUse`, Array.isArray(entry.whenNotToUse) && entry.whenNotToUse.length > 0, {
    whenNotToUse: entry.whenNotToUse,
  });
  check(`${prefix}.sidebar`, sidebars.includes(`id: 'components/${entry.slug}'`), { slug: entry.slug });
}

check('registry.hasComponents', registry.some((entry) => entry.section === 'components'));
check('registry.hasHelpers', registry.some((entry) => entry.section === 'helpers'));
check('registry.hasTokens', registry.some((entry) => entry.section === 'tokens'));
check('registry.hasAssets', registry.filter((entry) => entry.section === 'assets').length >= 10);
check('registry.hasMetadata', registry.some((entry) => entry.section === 'metadata'));
check('registry.packageOwnedSource', prepareContent.includes('docs-playground-catalog.mjs') && playground.includes('public-surface-registry.json'));
check('registry.noInlinePlaygroundCatalog', !playground.includes('function entry(') && !playground.includes('Root package barrel for full assistant products.'));
check('search.prepareContentWritesIndex', prepareContent.includes('writeSearchIndex();') && prepareContent.includes('search-index.json'));
check('search.swizzledSearchBar', fs.existsSync(searchBarPath) && searchBar.includes('../../../.generated/search-index.json'));
check('search.typecheckPreparesGeneratedContent', docsPackage.scripts?.typecheck?.includes('pnpm prepare-content'), {
  typecheck: docsPackage.scripts?.typecheck,
});

const failures = checks.filter((entry) => !entry.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  registry: path.relative(workspaceRoot, registryPath).replaceAll('\\', '/'),
  entries: registry.length,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function loadTypeScriptModule(filePath) {
  const outDir = path.join(workspaceRoot, '.tmp', 'reports', 'tool-modules');
  await mkdir(outDir, { recursive: true });
  const tempPath = path.join(outDir, `docs-registry-metadata-${process.pid}-${Date.now()}.mjs`);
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

function packageSpecifier(packageName, exportKey) {
  if (exportKey === '.') return packageName;
  return `${packageName}/${exportKey.slice(2)}`;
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
