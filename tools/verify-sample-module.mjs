#!/usr/bin/env node

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gateSequences } from './gate-commands.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspace, 'projects', 'data-lab-module');
const checks = [];

const files = {
  rootPackageJson: await readText('package.json'),
  packageJson: await readText('projects/data-lab-module/package.json'),
  index: await readText('projects/data-lab-module/src/index.ts'),
  contributions: await readText('projects/data-lab-module/src/contributions.ts'),
  contract: await readText('projects/data-lab-module/src/contract.ts'),
  fixtures: await readText('projects/data-lab-module/src/fixtures.ts'),
  renderPack: await readText('projects/data-lab-module/src/render-pack.tsx'),
  surfaces: await readText('projects/data-lab-module/src/surfaces.tsx'),
  styles: await readText('projects/data-lab-module/src/styles.css'),
  moduleTest: await readText('projects/data-lab-module/test/module.test.mjs'),
  runtimeTest: await readText('projects/data-lab-module/test/runtime.test.mjs'),
  packageDocs: await readText('.docs/packages/data-lab-module.md').catch(() => ''),
  moduleAuthoringDocs: await readText('.docs/architecture/workspace-composition-module-authoring.md').catch(() => ''),
  verificationGuide: await readText('.docs/verification.md'),
  docsIndex: await readText('.docs/README.md'),
  rootReadme: await readText('README.md'),
  codeowners: await readText('.github/CODEOWNERS'),
};

const rootPackageJson = JSON.parse(files.rootPackageJson);
const packageJson = JSON.parse(files.packageJson);

await main();

async function main() {
  checkPackageShape();
  await checkBuiltArtifactsFresh();
  await checkSourceShape();
  checkCssScope();
  await checkRuntimeProof();
  checkTestsAndFixtures();
  checkDocsAndGates();

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function checkBuiltArtifactsFresh() {
  const compiledSourceFiles = [
    ...(await listFiles(path.join(packageRoot, 'src'), (filePath) => /\.(?:ts|tsx)$/.test(filePath))),
    path.join(packageRoot, 'package.json'),
    path.join(packageRoot, 'tsconfig.build.json'),
  ];
  const compiledDistFiles = [
    path.join(packageRoot, 'dist/index.js'),
    path.join(packageRoot, 'dist/index.d.ts'),
    path.join(packageRoot, 'dist/render-pack.js'),
    path.join(packageRoot, 'dist/render-pack.d.ts'),
    path.join(packageRoot, 'dist/fixtures.js'),
    path.join(packageRoot, 'dist/fixtures.d.ts'),
  ];
  const cssSourceFile = path.join(packageRoot, 'src/styles.css');
  const cssDistFile = path.join(packageRoot, 'dist/styles.css');
  const distFiles = [...compiledDistFiles, cssDistFile];

  const sourceStats = await Promise.all(compiledSourceFiles.map((filePath) => stat(filePath)));
  const distStats = await Promise.all(distFiles.map((filePath) => stat(filePath).catch(() => undefined)));
  const newestSource = Math.max(...sourceStats.map((entry) => entry.mtimeMs));
  const missingDistFiles = distFiles.filter((_, index) => !distStats[index]).map(relativePath);
  const compiledDistStats = await Promise.all(compiledDistFiles.map((filePath) => stat(filePath).catch(() => undefined)));
  const oldestCompiledDist = Math.min(...compiledDistStats.filter(Boolean).map((entry) => entry.mtimeMs));
  const cssSourceStat = await stat(cssSourceFile);
  const cssDistStat = await stat(cssDistFile).catch(() => undefined);

  compareEquals('dist.required-files-present', [], missingDistFiles);
  compareEquals('dist.not-older-than-source', true, !missingDistFiles.length && oldestCompiledDist + 1000 >= newestSource);
  compareEquals('dist.styles-not-older-than-source', true, Boolean(cssDistStat && cssDistStat.mtimeMs + 1000 >= cssSourceStat.mtimeMs));
}

function checkPackageShape() {
  compareEquals('package.name', '@maya/data-lab-module', packageJson.name);
  compareEquals('package.private', true, packageJson.private);
  compareEquals('package.exports', ['.', './fixtures', './package.json', './render-pack', './styles.css'], Object.keys(packageJson.exports ?? {}).sort());
  compareEquals('package.sideEffects', ['**/*.css'], packageJson.sideEffects);
  compareEquals('package.mayaModule.packageId', '@maya/data-lab-module', packageJson.mayaModule?.packageId);
  compareEquals('package.peerDependencies.includesComposition', true, Boolean(packageJson.peerDependencies?.['@maya/assistant-composition']));
  compareEquals('package.peerDependencies.includesUi', true, Boolean(packageJson.peerDependencies?.['@maya/assistant-ui']));
  compareEquals('package.peerDependencies.includesReact', true, Boolean(packageJson.peerDependencies?.react));
  compareEquals('package.noClaudeWorkspaceDependency', false, JSON.stringify(packageJson).includes('@maya/claude-workspace'));
}

async function checkSourceShape() {
  const headlessFiles = [
    'src/index.ts',
    'src/contributions.ts',
    'src/contract.ts',
    'src/fixtures.ts',
    'src/handles.ts',
    'src/metadata.ts',
    'src/runtime-adapter.ts',
  ];
  const headlessMatches = [];
  for (const relativeFile of headlessFiles) {
    const source = await readFile(path.join(packageRoot, relativeFile), 'utf8');
    for (const { name, pattern } of headlessForbiddenPatterns()) {
      const match = source.match(pattern);
      if (match) headlessMatches.push({ file: relativeFile, pattern: name, match: match[0] });
    }
  }
  compareEquals('source.headless-root-and-fixtures', [], headlessMatches);

  const sourceFiles = await listFiles(path.join(packageRoot, 'src'), (filePath) => /\.(?:ts|tsx)$/.test(filePath));
  const driftMatches = [];
  for (const filePath of sourceFiles) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);
    for (const { name, pattern } of packageForbiddenPatterns()) {
      const match = source.match(pattern);
      if (match) driftMatches.push({ file: relativeFile, pattern: name, match: match[0] });
    }
  }
  compareEquals('source.no-forbidden-platform-drift', [], driftMatches);
  compareEquals('source.render-pack-explicit-factory', true, files.renderPack.includes('createDataLabRenderPack') && files.renderPack.includes('ReactRenderPack'));
  compareEquals('source.render-pack-no-global-registration', false, /\b(?:registerRenderPack|discoverRenderPacks|globalRegistry|autoDiscover)\b/.test(files.renderPack));
  compareEquals('source.contract-no-host-storage', false, /\bhostStorage\b/.test(files.contract));
  compareEquals('source.root-no-render-pack-import', false, files.index.includes('./render-pack') || files.index.includes('./surfaces'));
}

function checkCssScope() {
  const forbidden = [
    { name: 'remote-import', pattern: /@import|url\(\s*['"]?https?:/i },
    { name: 'root-selector', pattern: /(^|[,{]\s*):root\b/ },
    { name: 'html-selector', pattern: /(^|[,{]\s*)html\b/ },
    { name: 'body-selector', pattern: /(^|[,{]\s*)body\b/ },
    { name: 'universal-selector', pattern: /(^|[,{]\s*)\*/ },
    { name: 'global-button', pattern: /(^|[,{]\s*)button\b/ },
    { name: 'global-input', pattern: /(^|[,{]\s*)input\b/ },
  ];
  const forbiddenMatches = [];
  for (const { name, pattern } of forbidden) {
    const match = files.styles.match(pattern);
    if (match) forbiddenMatches.push({ pattern: name, match: match[0] });
  }

  const unscopedSelectors = [];
  const selectorPattern = /([^{}]+)\{/g;
  for (const match of files.styles.matchAll(selectorPattern)) {
    const prelude = match[1].trim();
    if (!prelude || prelude.startsWith('@')) continue;
    for (const selector of prelude.split(',')) {
      const trimmed = selector.trim();
      if (trimmed && !trimmed.startsWith('.aui-root')) unscopedSelectors.push(trimmed);
    }
  }

  compareEquals('styles.no-forbidden-global-css', [], forbiddenMatches);
  compareEquals('styles.all-selectors-scoped', [], unscopedSelectors);
  compareEquals('styles.uses-aui-tokens', true, files.styles.includes('var(--aui-'));
}

async function checkRuntimeProof() {
  const composition = await import(pathToFileURL(path.join(workspace, 'projects/assistant-composition/dist/index.js')).href);
  const renderRuntime = await import(pathToFileURL(path.join(workspace, 'projects/claude-ui/dist/render-runtime.js')).href);
  const dataLab = await import(pathToFileURL(path.join(packageRoot, 'dist/index.js')).href);
  const dataLabRender = await import(pathToFileURL(path.join(packageRoot, 'dist/render-pack.js')).href);

  const prod = resolvedDataLab(dataLab, 'data-lab-prod', '/data-lab', 'tool:data_lab.query', 'ready');
  const staging = resolvedDataLab(dataLab, 'data-lab-staging', '/data-lab-staging', 'tool:data_lab.query.staging', 'ready');
  const result = composition.composeWorkspace({ builtins: [], modules: [prod.module, staging.module] });
  compareEquals('runtime.multi-instance-composes', true, result.ok);
  if (!result.ok) return;

  const runtime = renderRuntime.createReactRenderRuntime({
    mode: 'test',
    packs: [
      dataLabRender.createDataLabRenderPack({ instanceId: prod.runtime.instanceId, controller: prod.controller }),
      dataLabRender.createDataLabRenderPack({ instanceId: staging.runtime.instanceId, controller: staging.controller }),
    ],
  });
  const coverage = runtime.validateCoverage(result.composition);
  compareEquals('runtime.explicit-render-packs-cover-handles', true, coverage.ok);
  compareEquals('runtime.coverage-no-missing', 0, coverage.missing.length);

  const onePackRuntime = renderRuntime.createReactRenderRuntime({
    mode: 'test',
    packs: [dataLabRender.createDataLabRenderPack({ instanceId: prod.runtime.instanceId, controller: prod.controller })],
  });
  const onePackCoverage = onePackRuntime.validateCoverage(result.composition);
  compareEquals('runtime.one-pack-does-not-cover-other-instance', true, onePackCoverage.missing.some((entry) => entry.owner.ownerId === 'data-lab-staging'));
  compareEquals('runtime.missing-pack-diagnostic', true, onePackCoverage.diagnostics.some((diagnostic) => diagnostic.code === 'WCP-HANDLE-001'));
}

function checkTestsAndFixtures() {
  for (const fixtureId of [
    'fixture-module-authoring-package-exports',
    'fixture-module-authoring-root-headless',
    'fixture-module-authoring-compatibility-metadata',
    'fixture-module-authoring-render-pack-coverage',
    'fixture-module-authoring-css-scope',
    'fixture-module-authoring-multi-instance',
  ]) {
    compareEquals(`fixtures.includes.${fixtureId}`, true, files.fixtures.includes(fixtureId));
  }

  for (const expected of [
    'WCP-021 sample module package exports are explicit',
    'WCP-021 sample module factory requires explicit valid instance identity',
    'WCP-021 sample module supports same package enabled twice with distinct instance IDs',
    'WCP-021 sample module render pack is scoped by module instance owner',
    'WCP-021 sample module missing render pack produces handle diagnostics without rendering',
  ]) {
    compareEquals(`tests.includes.${slug(expected)}`, true, `${files.moduleTest}\n${files.runtimeTest}`.includes(expected));
  }
}

function checkDocsAndGates() {
  compareEquals('root.script.buildSampleModule', 'pnpm --filter @maya/data-lab-module build', rootPackageJson.scripts?.['build:sample-module']);
  compareEquals('root.script.verifySampleModule', 'node tools/verify-sample-module.mjs', rootPackageJson.scripts?.['verify:sample-module']);
  compareEquals('gate.buildPackages.sample', true, (gateSequences['build-packages'] ?? []).includes('pnpm build:sample-module'));
  compareEquals('gate.typecheckAll.sample', true, (gateSequences['typecheck-all'] ?? []).includes('pnpm --filter @maya/data-lab-module typecheck'));
  compareEquals('gate.packageBoundaryBuilt.sampleTest', true, (gateSequences['package-boundary-built'] ?? []).includes('pnpm --filter @maya/data-lab-module test'));
  compareEquals('gate.packageBoundaryBuilt.sampleVerifier', true, (gateSequences['package-boundary-built'] ?? []).includes('pnpm verify:sample-module'));
  compareEquals('docs.package.exists', true, files.packageDocs.includes('# Data Lab Module Package'));
  compareEquals('docs.package.multiInstance', true, files.packageDocs.includes('multi-instance'));
  compareEquals('docs.package.noPersistentState', true, files.packageDocs.includes('does not own persistent state'));
  checkControllerDocsContract();
  compareEquals('docs.index.samplePackage', true, files.docsIndex.includes('packages/data-lab-module.md'));
  compareEquals('readme.samplePackage', true, files.rootReadme.includes('.docs/packages/data-lab-module.md'));
  compareEquals('verification.sampleGate', true, files.verificationGuide.includes('WCP-021 first-party Data Lab sample module'));
  compareEquals('codeowners.samplePackage', true, files.codeowners.includes('/projects/data-lab-module/ @ppppangu'));
  compareEquals('codeowners.sampleVerifier', true, files.codeowners.includes('/tools/verify-sample-module.mjs @ppppangu'));
}

function checkControllerDocsContract() {
  const docs = `${files.packageDocs}\n${files.moduleAuthoringDocs}`;
  const authoringRenderPackBlock = typeBlock(files.moduleAuthoringDocs, 'ReactRenderPack');
  const authoringControllerBlock = typeBlock(files.moduleAuthoringDocs, 'DataLabController');
  compareEquals('docs.controller.uses-public-type', true, docs.includes('satisfies DataLabController'));
  compareEquals('docs.controller.includes-connection', true, docs.includes('connection: {'));
  compareEquals('docs.controller.includes-metrics', true, docs.includes('metrics: {'));
  compareEquals('docs.controller.includes-actions', true, docs.includes('actions: {'));
  compareEquals('docs.controller.includes-runQuery', true, docs.includes('runQuery: async'));
  compareEquals('docs.controller.no-legacy-query-field', false, /query:\s*async/.test(docs));
  compareEquals('docs.controller.no-runtime-field', false, /\bruntime:\s*(?:dataLabRuntime|stagingRuntime|productionRuntime)/.test(docs));
  compareEquals('docs.controller.no-type-runtime-field', false, /\bruntime\s*:/.test(authoringControllerBlock));
  compareEquals('docs.controller.no-controller-runtime-fallback', false, /\bcontroller\.runtime\b/.test(docs));
  compareEquals('docs.render-pack.current-schema', true, authoringRenderPackBlock.includes('renderRuntimeSchemaVersion'));
  compareEquals('docs.render-pack.current-owner', true, authoringRenderPackBlock.includes('owner: ContributionOwner'));
  compareEquals('docs.render-pack.no-instance-owner', false, /\binstanceId\s*:/.test(authoringRenderPackBlock));
}

function typeBlock(source, typeName) {
  const match = source.match(new RegExp(`type\\s+${typeName}(?:<[^>]+>)?\\s*=\\s*\\{[\\s\\S]*?\\n\\};`));
  return match?.[0] ?? '';
}

function resolvedDataLab(dataLab, instanceId, routeBasePath, toolClaim, status) {
  const declaration = dataLab.createDataLabModule({ instanceId, routeBasePath, toolClaim });
  const runtime = dataLab.defineDataLabRuntime({
    instanceId,
    status,
    grants: ['data-lab.query'],
    missing: [],
    actions: [],
  });
  const controller = {
    instanceId,
    connection: {
      apiKeyConfigured: true,
      baseUrlLabel: `${instanceId}.host.local`,
      health: 'ready',
    },
    metrics: {
      datasetCount: 2,
      lastRefreshLabel: 'verification fixture',
    },
    actions: {},
  };
  return {
    declaration,
    runtime,
    controller,
    module: dataLab.bindDataLabModuleRuntime(declaration, runtime),
  };
}

function headlessForbiddenPatterns() {
  return [
    { name: 'assistant-ui-import', pattern: /@maya\/assistant-ui/ },
    { name: 'react-import', pattern: /from\s+['"]react(?:\/|['"])/ },
    { name: 'css-import', pattern: /\.css['"]/ },
    { name: 'jsx-runtime', pattern: /react\/jsx-runtime/ },
    { name: 'render-pack-import', pattern: /from\s+['"]\.\/(?:render-pack|surfaces)(?:\.tsx?|['"])/ },
  ];
}

function packageForbiddenPatterns() {
  return [
    { name: 'claude-workspace-import', pattern: /@maya\/claude-workspace/ },
    { name: 'protocol-import', pattern: /@maya\/assistant-protocol/ },
    { name: 'web-import', pattern: /@maya\/assistant-web/ },
    { name: 'backend-import', pattern: /@maya\/assistant-backend/ },
    { name: 'storage', pattern: /\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/ },
    { name: 'fetch', pattern: /\bfetch\s*\(/ },
    { name: 'websocket', pattern: /\b(?:WebSocket|XMLHttpRequest)\b/ },
    { name: 'dynamic-import', pattern: /\bimport\s*\(/ },
    { name: 'iframe', pattern: /\biframe\b/i },
    { name: 'remote-esm', pattern: /\bremoteEsm\b|remote ESM/i },
    { name: 'global-registry', pattern: /\b(?:globalRegistry|registerModule|registerRenderPack|discoverRenderPacks|autoDiscover)\b/ },
    { name: 'module-federation', pattern: /\bmoduleFederation\b|module federation/i },
  ];
}

async function readText(relativeFile) {
  return readFile(path.join(workspace, relativeFile), 'utf8');
}

async function listFiles(directory, predicate) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'dist' || entry.name === 'node_modules') continue;
      files.push(...(await listFiles(entryPath, predicate)));
    } else if (entry.isFile() && predicate(entryPath)) {
      files.push(entryPath);
    }
  }
  return files;
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
