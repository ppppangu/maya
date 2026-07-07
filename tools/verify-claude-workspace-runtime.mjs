#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const files = {
  rootPackageJson: await readText('package.json'),
  packageJson: await readText('projects/claude-workspace/package.json'),
  index: await readText('projects/claude-workspace/src/index.ts'),
  builtins: await readText('projects/claude-workspace/src/builtins.ts'),
  runtime: await readText('projects/claude-workspace/src/runtime.ts'),
  runtimeTest: await readText('projects/claude-workspace/test/runtime.test.mjs'),
  packageDocs: await readText('.docs/packages/claude-workspace.md'),
  docsIndex: await readText('.docs/README.md'),
  rootReadme: await readText('README.md'),
  verificationGuide: await readText('.docs/verification.md'),
  codeowners: await readText('.github/CODEOWNERS'),
};

const rootPackageJson = JSON.parse(files.rootPackageJson);
const packageJson = JSON.parse(files.packageJson);

await main();

async function main() {
  checkPackageShape();
  await checkSourceBoundary();
  checkRuntimeBuilder();
  checkTests();
  checkDocs();
  checkGates();
  checkCodeowners();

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

function checkPackageShape() {
  compareEquals('package.name', '@maya/claude-workspace', packageJson.name);
  compareEquals('package.private', true, packageJson.private);
  compareEquals('package.sideEffects', false, packageJson.sideEffects);
  compareEquals('package.exports', ['.', './package.json'], Object.keys(packageJson.exports ?? {}).sort());
  compareEquals('package.dependencies', ['@maya/assistant-composition'], Object.keys(packageJson.dependencies ?? {}).sort());
  compareEquals('package.noDevDependencies', [], Object.keys(packageJson.devDependencies ?? {}).sort());
  compareEquals('package.noPeerDependencies', [], Object.keys(packageJson.peerDependencies ?? {}).sort());
  compareEquals('package.noOptionalDependencies', [], Object.keys(packageJson.optionalDependencies ?? {}).sort());
  compareEquals('package.noCssExport', false, JSON.stringify(packageJson.exports ?? {}).includes('styles.css'));
  compareEquals('package.noRenderPackExport', false, JSON.stringify(packageJson.exports ?? {}).includes('render-pack'));
  compareEquals('package.noFilesField', false, Object.hasOwn(packageJson, 'files'));
}

async function checkSourceBoundary() {
  const sourceFiles = await listFiles(path.join(workspace, 'projects/claude-workspace/src'), (filePath) =>
    /\.(?:ts|tsx|js|mjs)$/.test(filePath),
  );
  const forbiddenSourceMatches = [];
  const forbiddenImports = [];
  const tsxFiles = [];
  const cssFiles = [];

  for (const filePath of sourceFiles) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);
    if (/\.tsx$/i.test(filePath)) tsxFiles.push(relativeFile);

    for (const specifier of importSpecifiers(source)) {
      if (specifier.endsWith('.css')) cssFiles.push({ file: relativeFile, specifier });
      if (
        specifier === '@maya/assistant-protocol' ||
        specifier.startsWith('@maya/assistant-protocol/') ||
        specifier === 'react' ||
        specifier.startsWith('react/') ||
        specifier === 'react-dom' ||
        specifier.startsWith('react-dom/') ||
        specifier === '@maya/assistant-ui' ||
        specifier.startsWith('@maya/assistant-ui/') ||
        specifier === '@maya/assistant-web' ||
        specifier.startsWith('@maya/assistant-web/') ||
        specifier === '@maya/assistant-backend' ||
        specifier.startsWith('@maya/assistant-backend/')
      ) {
        forbiddenImports.push({ file: relativeFile, specifier });
      }
    }

    for (const { name, pattern } of forbiddenRuntimePatterns()) {
      const match = source.match(pattern);
      if (match) forbiddenSourceMatches.push({ file: relativeFile, pattern: name, match: match[0] });
    }
  }

  compareEquals('source.noTsx', [], tsxFiles);
  compareEquals('source.noCssImports', [], cssFiles);
  compareEquals('source.noForbiddenImports', [], forbiddenImports);
  compareEquals('source.noForbiddenRuntimePatterns', [], forbiddenSourceMatches);
}

function checkRuntimeBuilder() {
  const runtime = files.runtime;
  const index = files.index;
  const builtins = files.builtins;

  compareIncludes('runtime.importsComposeWorkspace', runtime, 'composeWorkspace');
  compareIncludes('runtime.importsCompositionPackage', runtime, "from '@maya/assistant-composition'");
  compareExcludes('runtime.noAssistantUiImport', runtime, '@maya/assistant-ui');
  compareExcludes('runtime.noReactRuntimeFactoryImport', runtime, 'createReactRenderRuntime');
  compareIncludes('runtime.acceptsHostRuntimeFactory', runtime, 'readonly createRenderRuntime: ClaudeWorkspaceRenderRuntimeFactory');
  compareIncludes('runtime.createsHostRuntime', runtime, 'options.createRenderRuntime({');
  compareIncludes('runtime.acceptsExplicitRenderPacks', runtime, 'renderPacks: readonly TRenderPack[]');
  compareIncludes('runtime.rejectsMissingRenderPacks', runtime, 'requires explicit createRenderRuntime and renderPacks');
  compareIncludes('runtime.usesClaudeBuiltinsOnce', runtime, 'builtins: [claudeWorkspaceBuiltins]');
  compareIncludes('runtime.usesHostResolvedModules', runtime, 'modules: options.modules ?? []');
  compareIncludes('runtime.usesDefaultPolicy', runtime, 'policy: options.policy ?? claudeWorkspaceDefaultPolicy');
  compareIncludes('runtime.validatesCoverage', runtime, 'renderRuntime.validateCoverage(compositionResult.composition)');
  compareIncludes('runtime.returnsComposerDiagnostics', runtime, 'diagnostics: compositionResult.diagnostics');
  compareIncludes('runtime.mergesCoverageDiagnostics', runtime, '[...compositionResult.diagnostics, ...requiredHandleCoverage.diagnostics]');
  compareExcludes('runtime.noRenderCall', runtime, '.render(');
  compareExcludes('runtime.noPreloadCall', runtime, '.preload(');
  compareExcludes('runtime.noResolveCall', runtime, 'resolveClaudeWorkspaceModules');
  compareExcludes('runtime.noFacadeSymbol', runtime, 'ClaudeWorkspaceRenderer');

  compareIncludes('index.exportsBuilder', index, 'createClaudeWorkspaceRuntime');
  compareIncludes('index.exportsBuiltins', index, 'claudeWorkspaceBuiltins');
  compareIncludes('builtins.owner', builtins, "ownerId: 'builtin-claude-workspace'");
  compareIncludes('builtins.package', builtins, "packageId: '@maya/claude-workspace'");
  compareIncludes('builtins.defaultPolicy', builtins, "policySchemaVersion: '0.1'");
  compareExcludes('builtins.noReactImport', builtins, 'react');
}

function checkTests() {
  for (const expected of [
    'WCP-019 builder matches low-level composeWorkspace output',
    'WCP-019 builder requires explicit render packs',
    'WCP-019 builder returns handle coverage diagnostics without rendering',
    'WCP-019 builder does not read global render packs',
    'WCP-019 builder validates coverage without render, lazy load, or preload side effects',
    'WCP-019 builder accepts host-resolved modules and explicit render packs',
    'WCP-019 builder forwards custom policy through the low-level composer',
    'WCP-019 builder forwards supportedVersions diagnostics without fallback guessing',
    'WCP-019 builder does not auto-install module render packs',
    'WCP-019 builder does not hide composer diagnostics or use a global runtime',
    'fixture-builtin-module-route-conflict-diagnostic',
    'fixture-builtin-module-renderer-conflict-diagnostic',
  ]) {
    compareIncludes(`tests.includes.${slug(expected)}`, files.runtimeTest, expected);
  }
}

function checkDocs() {
  for (const expected of [
    'WCP-019 implements a private package root',
    'Implemented In WCP-019',
    'Deferred Beyond WCP-019',
    '`createClaudeWorkspaceRuntime({ createRenderRuntime, modules, policy, renderPacks, renderRuntimeOptions })`',
    'requires explicit render packs',
    'does not discover packages',
    'does not mutate a global render registry',
    'does not resolve grants',
    'does not render React',
    'React facades, non-route built-in render packs, CSS asset exports, and npm publishability remain deferred',
    'WCP-025 proves the current builder boundary from a workspace-private consumer using documented workspace package exports only',
  ]) {
    compareIncludes(`docs.package.includes.${slug(expected)}`, files.packageDocs, expected);
  }

  for (const stale of [
    'no package root is created',
    'remains not implemented or published through WCP-013',
    'Once an executable package root exists',
    'not a package implementation or tarball promise yet',
  ]) {
    compareExcludes(`docs.package.noStale.${slug(stale)}`, files.packageDocs, stale);
  }

  compareIncludes('docs.index.currentPackageStatus', files.docsIndex, '@maya/claude-workspace` is a private product-kit package with WCP-019 descriptors, runtime builder, and WCP-025 workspace-private consumer smoke');
  compareIncludes('readme.currentPackageStatus', files.rootReadme, 'private `@maya/claude-workspace` product-kit package');
  compareIncludes('verificationGuide.wcp019', files.verificationGuide, 'WCP-019 Claude workspace runtime builder');
  compareIncludes('verificationGuide.runtimeVerifier', files.verificationGuide, 'pnpm verify:claude-workspace-runtime');
}

function checkGates() {
  compareEquals(
    'root.script.verifyClaudeWorkspaceRuntime',
    'node tools/verify-claude-workspace-runtime.mjs',
    rootPackageJson.scripts?.['verify:claude-workspace-runtime'],
  );
  compareIncludes('gate.buildPackages.claudeWorkspace', gateSequences['build-packages'] ?? [], 'pnpm build:claude-workspace');
  compareIncludes(
    'gate.typecheckAll.claudeWorkspace',
    gateSequences['typecheck-all'] ?? [],
    'pnpm --filter @maya/claude-workspace typecheck',
  );
  compareIncludes(
    'gate.packageBoundaryBuilt.claudeWorkspaceTest',
    gateSequences['package-boundary-built'] ?? [],
    'pnpm --filter @maya/claude-workspace test',
  );
  compareIncludes(
    'gate.packageBoundaryBuilt.claudeWorkspaceRuntime',
    gateSequences['package-boundary-built'] ?? [],
    'pnpm verify:claude-workspace-runtime',
  );
}

function checkCodeowners() {
  compareIncludes('codeowners.package', files.codeowners, '/projects/claude-workspace/ @ppppangu');
  compareIncludes('codeowners.runtimeVerifier', files.codeowners, '/tools/verify-claude-workspace-runtime.mjs @ppppangu');
}

function forbiddenRuntimePatterns() {
  return [
    { name: 'globalThis', pattern: /\bglobalThis\b/ },
    { name: 'window', pattern: /\bwindow\./ },
    { name: 'document', pattern: /\bdocument\./ },
    { name: 'navigator', pattern: /\bnavigator\./ },
    { name: 'fetch', pattern: /\bfetch\s*\(/ },
    { name: 'storage', pattern: /\b(?:localStorage|sessionStorage|indexedDB)\b/ },
    { name: 'dynamic-import', pattern: /\bimport\s*\(/ },
    { name: 'import-meta-glob', pattern: /\bimport\.meta\.glob\b/ },
    { name: 'eval', pattern: /\beval\s*\(/ },
    { name: 'function-constructor', pattern: /\bnew\s+Function\b/ },
    { name: 'global-registration', pattern: /\b(?:registerRenderPack|discoverRenderPacks|registerModule|moduleFederation)\b/ },
    { name: 'react-facade', pattern: /\b(?:ClaudeWorkspaceRenderer|ClaudeWorkspaceProps|ClaudeWorkspace\b|createElement|JSX)\b|\bReact\./ },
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

function importSpecifiers(source) {
  const specifiers = [];
  const patterns = [
    /\bimport\s+(?:[^'"()]*?\s+from\s*)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:[^'"()]*?\s+from\s*)['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.push(match[1]);
  }

  return specifiers.map((specifier) => specifier.replaceAll('\\', '/'));
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareIncludes(name, actual, expected) {
  const ok = Array.isArray(actual) ? actual.includes(expected) : String(actual).includes(expected);
  checks.push({ name, ok, expected, actual: ok });
}

function compareExcludes(name, actual, forbidden) {
  const ok = !String(actual).includes(forbidden);
  checks.push({ name, ok, forbidden, actual: !ok });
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
