import { spawn } from 'node:child_process';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  packageByName,
  registryPackageNames,
  tarballSmokePackages,
  workspacePrivateConsumerPackages,
} from './workspace-package-registry.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webSrcDir = path.join(workspace, 'projects', 'web', 'src');
const webTsconfigPath = path.join(workspace, 'projects', 'web', 'tsconfig.json');
const webMainPath = path.join(workspace, 'projects', 'web', 'src', 'main.tsx');
const compositionPackageDir = path.join(workspace, 'projects', 'assistant-composition');
const uiPackageDir = path.join(workspace, 'projects', 'claude-ui');
const protocolPackageDir = path.join(workspace, 'projects', 'claude-protocol');
const webPackagePath = path.join(workspace, 'projects', 'web', 'package.json');
const rootPackagePath = path.join(workspace, 'package.json');
const happyPathGuidePath = path.join(workspace, '.docs', 'guides', 'workspace-composition-10-minute-developer-happy-path.md');
const pnpmCliPath = path.join(path.dirname(process.execPath), 'node_modules', 'pnpm', 'bin', 'pnpm.cjs');
const tarCommand = process.platform === 'win32' ? 'tar.exe' : 'tar';
const keepTemp = process.argv.includes('--keep-temp') || process.env.MAYA_CONSUMER_SMOKE_KEEP_TEMP === '1';
const skipInstall = process.argv.includes('--skip-install') || process.env.MAYA_CONSUMER_SMOKE_SKIP_INSTALL === '1';
const allowSkipInstall = process.env.MAYA_CONSUMER_SMOKE_ALLOW_SKIP_INSTALL === '1';
const packOnly = process.argv.includes('--pack-only');
const packageFilter = valueAfterArg('--package');
const mode = packOnly ? 'pack-only' : 'full';
const reportPath = path.resolve(workspace, valueAfterArg('--report') ?? '.tmp/reports/consumer-smoke.json');
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'maya-consumer-smoke-'));
const tarballSmokeDefinitions = {
  '@maya/assistant-composition': {
    key: 'composition',
    packageDir: compositionPackageDir,
    check: checkPackedComposition,
  },
  '@maya/assistant-protocol': {
    key: 'protocol',
    packageDir: protocolPackageDir,
    check: checkPackedProtocol,
  },
  '@maya/assistant-ui': {
    key: 'ui',
    packageDir: uiPackageDir,
    check: checkPackedUi,
  },
};
const tarballSmokePackageNames = registryPackageNames(tarballSmokePackages);
const workspacePrivateConsumerPackageNames = registryPackageNames(workspacePrivateConsumerPackages).sort();
const fullConsumerPackageNames = [
  '@maya/assistant-composition',
  '@maya/assistant-protocol',
  '@maya/assistant-ui',
];
const packs = {};
const packedManifests = {};
let checks = {};

try {
  const packDir = path.join(tempRoot, 'packs');

  assertTarballSmokeDefinitionsCoverRegistry();
  if (packageFilter && !tarballSmokePackageNames.includes(packageFilter)) {
    throw new Error(`Unsupported --package value: ${packageFilter}`);
  }

  for (const pkg of tarballSmokePackages) {
    if (packageFilter && packageFilter !== pkg.name) continue;
    const definition = tarballSmokeDefinitions[pkg.name];
    const pack = await packWorkspacePackage(definition.packageDir, packDir);
    packs[definition.key] = pack;
    packedManifests[definition.key] = await readPackedManifest(pack.filename);
    await definition.check(pack, packedManifests[definition.key], packedManifests);
  }

  let consumer = null;
  let protocolConsumer = null;
  let compositionConsumer = null;
  let guideConsumer = null;
  let productKitConsumer = null;
  if (!packOnly) {
    assert(
      fullConsumerPackageNames.every((name) => tarballSmokePackageNames.includes(name)) && packs.composition && packs.protocol && packs.ui,
      'Full consumer smoke requires composition, protocol, and UI tarballs.',
    );
    assert(!skipInstall || allowSkipInstall, 'Full consumer smoke must install tarballs; use --pack-only for packaging-only checks.');
    const [rootPackage, webPackage] = await Promise.all([readJsonFile(rootPackagePath), readJsonFile(webPackagePath)]);
    await checkWebConsumerSource();

    if (!skipInstall) {
      consumer = await smokeUiConsumer({
        compositionTarball: packs.composition.filename,
        uiTarball: packs.ui.filename,
        protocolTarball: packs.protocol.filename,
        rootPackage,
        webPackage,
      });
      compositionConsumer = await smokeCompositionConsumer({
        compositionTarball: packs.composition.filename,
        rootPackage,
      });
      protocolConsumer = await smokeProtocolConsumer({
        protocolTarball: packs.protocol.filename,
        rootPackage,
      });
      guideConsumer = await smokeGuideConsumer({
        rootPackage,
        webPackage,
      });
      productKitConsumer = await smokeProductKitConsumer({
        rootPackage,
        webPackage,
      });
    }
  }

  checks = {};
  if (!packOnly) {
    Object.assign(checks, {
      webTsconfigNoClaudeUiSourcePaths: true,
      webSourceNoClaudeUiSourceImports: true,
      webSourceUsesOnlyExportedUiEntries: true,
      webImportsPackageGlobalCss: true,
      webImportsPackageStylesCss: true,
    });
  }
  if (packs.composition) {
    Object.assign(checks, {
      packedCompositionExports: ['.', './package.json'],
      packedCompositionNoSourceFiles: true,
      packedCompositionNoWorkspaceSpecs: true,
      packedCompositionNoDuplicateDocs: true,
      packedCompositionHeadless: true,
    });
  }
  if (packs.protocol) {
    Object.assign(checks, {
      packedProtocolExports: ['.', './auth', './official', './package.json'],
      packedProtocolNoSourceFiles: true,
      packedProtocolNoWorkspaceSpecs: true,
      packedProtocolNoDuplicateDocs: true,
    });
  }
  if (packs.ui) {
    Object.assign(checks, {
      packedUiExports: [
        '.',
        './auth',
        './workspace',
        './routes',
        './share',
        './tokens',
        './composer',
        './transcript',
        './dialog',
        './menu',
        './route-list',
        './render-runtime',
        './settings-dialog',
        './auth.css',
        './composer.css',
        './dialog.css',
        './menu.css',
        './route-list.css',
        './settings-dialog.css',
        './share.css',
        './transcript.css',
        './global.css',
        './styles.css',
        './tokens.css',
        './package.json',
      ],
      packedUiSubentriesIsolated: true,
      packedUiNoSourceFiles: true,
      packedUiNoSourceMaps: true,
      packedUiNoSourceBreadcrumbs: true,
      packedUiNoWorkspaceSpecs: true,
      packedUiProtocolDependencyFree: true,
      packedUiNoDuplicateDocs: true,
      packedUiCssScoped: true,
      packedUiFontAsset: true,
      packedUiThemeableCssTokens: true,
    });
  }
  if (!packOnly) {
    Object.assign(checks, {
      tempUiConsumerInstallBuild: skipInstall ? 'skipped' : consumer,
      tempCompositionConsumerInstallTypecheck: skipInstall ? 'skipped' : compositionConsumer,
      tempProtocolConsumerInstallTypecheck: skipInstall ? 'skipped' : protocolConsumer,
      tempGuideConsumerTypecheckRuntime: skipInstall ? 'skipped' : guideConsumer,
      tempProductKitConsumerTypecheckRuntime: skipInstall ? 'skipped' : productKitConsumer,
    });
  }

  const report = createReport({ ok: true });
  await writeReport(report);
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  const report = createReport({
    ok: false,
    error: {
      message: error instanceof Error ? error.message : String(error),
    },
  });
  await writeReport(report);
  console.log(JSON.stringify(report, null, 2));
  console.error(`Consumer smoke failed: ${report.error.message}`);
  process.exitCode = 1;
} finally {
  if (!keepTemp) {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

function createReport({ ok, error }) {
  return {
    schemaVersion: 1,
    ok,
    mode,
    package: packageFilter ?? 'all',
    skipInstall,
    keepTemp,
    reportPath: relativeToWorkspace(reportPath),
    tempRoot: keepTemp ? tempRoot : undefined,
    checks,
    packedPackages: Object.keys(packs).map((key) => packedManifests[key]?.name).filter(Boolean).sort(),
    workspacePrivateGuidePackages: workspacePrivateConsumerPackageNames,
    workspacePrivateProductKitPackages: workspacePrivateConsumerPackageNames,
    tarballs: Object.fromEntries(
      Object.entries(packs).map(([name, pack]) => [name, path.basename(pack.filename)]),
    ),
    ...(error ? { error } : {}),
  };
}

function assertTarballSmokeDefinitionsCoverRegistry() {
  const definedNames = Object.keys(tarballSmokeDefinitions).sort();
  const registryNames = [...tarballSmokePackageNames].sort();
  assert(
    JSON.stringify(definedNames) === JSON.stringify(registryNames),
    `Tarball smoke package definitions must match registry tarballSmoke packages. registry=${registryNames.join(', ')} definitions=${definedNames.join(', ')}`,
  );
}

async function checkPackedComposition(packSummary, manifest) {
  checkNoWorkspaceSpecs(manifest, '@maya/assistant-composition');
  assert(!manifest.private, '@maya/assistant-composition tarball must be publishable, not private');
  assert(manifest.license === 'MIT', '@maya/assistant-composition tarball must use MIT license');
  assert(manifest.publishConfig?.access === 'public', '@maya/assistant-composition tarball must publish publicly');
  assert(!manifest.dependencies, '@maya/assistant-composition tarball must not ship runtime dependencies');
  assert(!manifest.peerDependencies, '@maya/assistant-composition tarball must not ship peer dependencies');
  checkPackedExports(packSummary, manifest, '@maya/assistant-composition', ['.', './package.json']);
  checkPackedFiles(packSummary, '@maya/assistant-composition', [
    'dist/compose-workspace.d.ts',
    'dist/compose-workspace.js',
    'dist/composition.d.ts',
    'dist/composition.js',
    'dist/contributions.d.ts',
    'dist/contributions.js',
    'dist/diagnostics.d.ts',
    'dist/diagnostics.js',
    'dist/index.d.ts',
    'dist/index.js',
    'dist/json.d.ts',
    'dist/json.js',
    'dist/module-contract.d.ts',
    'dist/module-contract.js',
    'dist/namespace.d.ts',
    'dist/namespace.js',
    'dist/policy.d.ts',
    'dist/policy.js',
    'dist/render-handle.d.ts',
    'dist/render-handle.js',
    'dist/runtime.d.ts',
    'dist/runtime.js',
    'dist/versions.d.ts',
    'dist/versions.js',
    'LICENSE',
    'package.json',
  ]);
  checkNoSourcePayload(packSummary, '@maya/assistant-composition');
  checkNoPackagedDocs(packSummary, '@maya/assistant-composition');
  const packedFiles = packSummary.files.map((file) => normalizePackedPath(file.path));
  assert(!packedFiles.some((file) => file.endsWith('.css')), '@maya/assistant-composition tarball must not include CSS');
  assert(!packedFiles.some((file) => file.endsWith('.tsx')), '@maya/assistant-composition tarball must not include TSX');
}

async function writeReport(report) {
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeJsonFile(reportPath, report);
}

function relativeToWorkspace(filePath) {
  return normalizePackedPath(path.relative(workspace, filePath));
}

function valueAfterArg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function checkWebConsumerSource() {
  const [tsconfigText, mainSource] = await Promise.all([
    readFile(webTsconfigPath, 'utf8'),
    readFile(webMainPath, 'utf8'),
  ]);
  const uiManifest = await readJsonFile(path.join(uiPackageDir, 'package.json'));
  const allowedUiSpecifiers = new Set(
    Object.keys(uiManifest.exports ?? {}).map((exportKey) => (exportKey === '.' ? '@maya/assistant-ui' : `@maya/assistant-ui/${exportKey.replace(/^\.\//, '')}`)),
  );
  const tsconfig = JSON.parse(tsconfigText);
  const pathsText = JSON.stringify(tsconfig.compilerOptions?.paths ?? {});
  const includeText = JSON.stringify(tsconfig.include ?? []);

  assert(!pathsText.includes('../claude-ui/src'), 'projects/web/tsconfig.json must not map @maya/assistant-ui to ../claude-ui/src');
  assert(!includeText.includes('../claude-ui/src'), 'projects/web/tsconfig.json include must not include ../claude-ui/src');
  assert(hasCssImport(mainSource, '@maya/assistant-ui/global.css'), 'projects/web/src/main.tsx must import @maya/assistant-ui/global.css');
  assert(hasCssImport(mainSource, '@maya/assistant-ui/styles.css'), 'projects/web/src/main.tsx must import @maya/assistant-ui/styles.css');

  const webSourceFiles = await listSourceFiles(webSrcDir);
  for (const filePath of webSourceFiles) {
    const source = await readFile(filePath, 'utf8');
    const relativePath = normalizePackedPath(path.relative(workspace, filePath));
    assert(!source.includes('../claude-ui/src'), `${relativePath} must not import UI source via ../claude-ui/src`);
    assert(!source.includes('/claude-ui/src'), `${relativePath} must not import UI source directly`);
    for (const specifier of packageSpecifiersInSource(source, '@maya/assistant-ui')) {
      assert(allowedUiSpecifiers.has(specifier), `${relativePath} imports ${specifier}, but it is not exported by @maya/assistant-ui`);
    }
  }
}

async function listSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listSourceFiles(entryPath));
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry.name)) files.push(entryPath);
  }

  return files;
}

async function packWorkspacePackage(packageDir, packDir) {
  await mkdir(packDir, { recursive: true });
  const result = await runPnpm(['--dir', packageDir, 'pack', '--pack-destination', packDir, '--json'], { cwd: workspace });
  const packSummary = parsePnpmPackJson(result.stdout, packageDir);
  assert(typeof packSummary.filename === 'string' && packSummary.filename.endsWith('.tgz'), `pnpm pack did not report a tarball for ${packageDir}`);
  assert(Array.isArray(packSummary.files), `pnpm pack did not report file contents for ${packageDir}`);
  return packSummary;
}

async function readPackedManifest(tarballPath) {
  const result = await run(tarCommand, ['-xOf', tarballPath, 'package/package.json'], { cwd: workspace });
  return JSON.parse(result.stdout);
}

async function readPackedFile(tarballPath, packedPath) {
  const result = await run(tarCommand, ['-xOf', tarballPath, `package/${packedPath}`], { cwd: workspace });
  return result.stdout;
}

async function checkPackedProtocol(packSummary, manifest) {
  checkNoWorkspaceSpecs(manifest, '@maya/assistant-protocol');
  checkPackedExports(packSummary, manifest, '@maya/assistant-protocol', ['.', './auth', './official', './package.json']);
  checkPackedFiles(packSummary, '@maya/assistant-protocol', [
    'dist/auth.d.ts',
    'dist/auth.js',
    'dist/index.d.ts',
    'dist/index.js',
    'dist/official.d.ts',
    'dist/official.js',
    'dist/requestBody.d.ts',
    'dist/requestBody.js',
    'dist/rootRuntime.d.ts',
    'dist/rootRuntime.js',
    'LICENSE',
    'package.json',
  ]);
  checkNoSourcePayload(packSummary, '@maya/assistant-protocol');
  checkNoPackagedDocs(packSummary, '@maya/assistant-protocol');
}

async function checkPackedUi(packSummary, manifest, packedManifestSet) {
  checkNoWorkspaceSpecs(manifest, '@maya/assistant-ui');
  void packedManifestSet;
  assert(!manifest.dependencies?.['@maya/assistant-protocol'], '@maya/assistant-ui tarball must not install @maya/assistant-protocol when public types are protocol-free');
  assert(!manifest.dependencies?.['@maya/assistant-composition'], '@maya/assistant-ui tarball must not hide the composition contract as a runtime dependency');
  assert(manifest.peerDependencies?.['@maya/assistant-composition'] === '>=0.1.0 <0.2.0', '@maya/assistant-ui tarball must declare @maya/assistant-composition as a required peer');
  assert(!manifest.dependencies?.mermaid, '@maya/assistant-ui tarball must not force Mermaid into every install');
  assert(manifest.peerDependencies?.mermaid, '@maya/assistant-ui tarball must declare Mermaid as an optional peer for Transcript diagrams');
  assert(manifest.peerDependenciesMeta?.mermaid?.optional === true, '@maya/assistant-ui tarball Mermaid peer must be optional');
  checkPackedExports(packSummary, manifest, '@maya/assistant-ui', [
    '.',
    './auth',
    './workspace',
    './routes',
    './share',
    './tokens',
    './composer',
    './transcript',
    './dialog',
    './menu',
    './route-list',
    './render-runtime',
    './settings-dialog',
    './auth.css',
    './composer.css',
    './dialog.css',
    './menu.css',
    './route-list.css',
    './settings-dialog.css',
    './share.css',
    './transcript.css',
    './global.css',
    './styles.css',
    './tokens.css',
    './package.json',
  ]);
  checkPackedFiles(packSummary, '@maya/assistant-ui', [
    'dist/styles.css',
    'dist/global.css',
    'dist/tokens.css',
    'dist/auth.css',
    'dist/composer.css',
    'dist/dialog.css',
    'dist/menu.css',
    'dist/route-list.css',
    'dist/settings-dialog.css',
    'dist/share.css',
    'dist/transcript.css',
    'dist/token-manifest.json',
    'dist/assets/fonts/c0f671921-BBxv-EyX.woff2',
    'dist/auth.d.ts',
    'dist/auth.js',
    'dist/composer.d.ts',
    'dist/composer.js',
    'dist/dialog.d.ts',
    'dist/dialog.js',
    'dist/index.d.ts',
    'dist/index.js',
    'dist/menu.d.ts',
    'dist/menu.js',
    'dist/route-list.d.ts',
    'dist/route-list.js',
    'dist/render-runtime.d.ts',
    'dist/render-runtime.js',
    'dist/routes.d.ts',
    'dist/routes.js',
    'dist/share.d.ts',
    'dist/share.js',
    'dist/settings-dialog.d.ts',
    'dist/settings-dialog.js',
    'dist/tokens.d.ts',
    'dist/tokens.js',
    'dist/transcript.d.ts',
    'dist/transcript.js',
    'dist/workspace.d.ts',
    'dist/workspace.js',
    'LICENSE',
    'package.json',
  ]);
  checkNoSourcePayload(packSummary, '@maya/assistant-ui');
  await checkNoPackedJavascriptSourceBreadcrumbs(packSummary, '@maya/assistant-ui');
  checkNoPrivateUiDeclarations(packSummary);
  checkNoPackagedDocs(packSummary, '@maya/assistant-ui');
  await checkPackedUiCss(packSummary);
  await checkPackedUiSubentries(packSummary);
}

function checkPackedFiles(packSummary, packageName, requiredFiles) {
  const packedFiles = new Set(packSummary.files.map((file) => normalizePackedPath(file.path)));
  for (const requiredFile of requiredFiles) {
    assert(packedFiles.has(requiredFile), `${packageName} tarball is missing ${requiredFile}`);
  }
}

function checkNoPackagedDocs(packSummary, packageName) {
  const packedFiles = packSummary.files.map((file) => normalizePackedPath(file.path));
  const duplicateDocs = packedFiles.filter((file) => file === 'README.md' || file.startsWith('dist/docs/') || file.startsWith('docs/'));
  assert(duplicateDocs.length === 0, `${packageName} tarball must not include duplicate package docs: ${duplicateDocs.join(', ')}`);
}

function checkNoSourcePayload(packSummary, packageName) {
  const packedFiles = packSummary.files.map((file) => normalizePackedPath(file.path));
  assert(!packedFiles.some((file) => file.startsWith('src/')), `${packageName} tarball must not include src/*`);
  assert(!packedFiles.some((file) => file.endsWith('.map')), `${packageName} tarball must not include source maps`);
}

async function checkNoPackedJavascriptSourceBreadcrumbs(packSummary, packageName) {
  const jsFiles = packSummary.files
    .map((file) => normalizePackedPath(file.path))
    .filter((file) => file.startsWith('dist/') && file.endsWith('.js'));
  const offenders = [];

  for (const file of jsFiles) {
    const source = await readPackedFile(packSummary.filename, file);
    if (/\/\/#(?:end)?region\b/.test(source)) offenders.push(file);
  }

  assert(offenders.length === 0, `${packageName} tarball JS must not include source breadcrumb markers: ${offenders.join(', ')}`);
}

function checkNoPrivateUiDeclarations(packSummary) {
  const packedFiles = packSummary.files.map((file) => normalizePackedPath(file.path));
  const privateDeclarations = packedFiles.filter((file) =>
    file.endsWith('.d.ts') &&
    (
      file.startsWith('dist/components/') ||
      file.startsWith('dist/types/') ||
      file === 'dist/workspaceRoutes.d.ts' ||
      file === 'dist/tokens/theme.d.ts'
    ),
  );
  assert(privateDeclarations.length === 0, `@maya/assistant-ui tarball must not publish private declarations: ${privateDeclarations.join(', ')}`);
}

function checkNoWorkspaceSpecs(manifest, packageName) {
  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [dependency, specifier] of Object.entries(manifest[field] ?? {})) {
      assert(typeof specifier !== 'string' || !specifier.startsWith('workspace:'), `${packageName} tarball must not publish workspace: specifier for ${dependency}`);
    }
  }
}

function checkPackedExports(packSummary, manifest, packageName, requiredExportKeys) {
  const packedFiles = new Set(packSummary.files.map((file) => normalizePackedPath(file.path)));
  const actualExportKeys = Object.keys(manifest.exports ?? {}).sort();
  const expectedExportKeys = [...requiredExportKeys].sort();
  assert(
    JSON.stringify(actualExportKeys) === JSON.stringify(expectedExportKeys),
    `${packageName} package exports must exactly match ${expectedExportKeys.join(', ')}; saw ${actualExportKeys.join(', ')}`,
  );
  for (const exportKey of requiredExportKeys) {
    const exportValue = manifest.exports?.[exportKey];
    assert(exportValue, `${packageName} package export is missing ${exportKey}`);
    const exportTargets = collectExportTargets(exportValue);
    assert(exportTargets.length > 0, `${packageName} package export ${exportKey} does not point at a file`);
    for (const target of exportTargets) {
      const packedPath = normalizePackedPath(target.replace(/^\.\//, ''));
      assert(packedFiles.has(packedPath), `${packageName} export ${exportKey} points to ${target}, but ${packedPath} is not packed`);
    }
  }
}

async function checkPackedUiCss(packSummary) {
  const componentCssContracts = {
    'auth.css': {
      requiredSelectors: ['.aui-root.aui-auth-page', '.aui-root .aui-brand-mark'],
      forbiddenSelectors: [/\.aui-root \.aui-workspace\b/, /\.aui-root \.aui-settings-/, /\.aui-root \.aui-projects-/],
    },
    'composer.css': {
      requiredSelectors: ['.aui-root .aui-composer', '.aui-root .aui-project-composer-card'],
      forbiddenSelectors: [/\.aui-root \.aui-workspace\b/, /\.aui-root \.aui-settings-/, /\.aui-root \.aui-projects-/, /\.aui-root \.aui-project-list\b/, /\.aui-root \.aui-project-detail-/],
    },
    'dialog.css': {
      requiredSelectors: ['.aui-root .aui-dialog-backdrop', '.aui-root .aui-dialog'],
      forbiddenSelectors: [
        /\.aui-root \.aui-workspace\b/,
        /\.aui-root\.aui-workspace\b/,
        /\.aui-root \.aui-settings-/,
        /\.aui-root \.aui-project/,
        /\.aui-root \.aui-share-dialog/,
        /\.aui-root \.aui-move-chat-dialog/,
      ],
    },
    'menu.css': {
      requiredSelectors: ['.aui-root .aui-popover'],
      forbiddenSelectors: [
        /\.aui-root \.aui-workspace\b/,
        /\.aui-root\.aui-workspace\b/,
        /\.aui-root \.aui-settings-/,
        /\.aui-root \.aui-project/,
        /\.aui-root \.aui-suggestions\b/,
        /\.aui-root \.aui-model-menu\b/,
        /\.aui-root \.aui-model-more-panel\b/,
      ],
    },
    'route-list.css': {
      requiredSelectors: ['.aui-root .aui-route-list', '.aui-root .aui-route-list-card', '.aui-root .aui-route-list-select', '.aui-root .aui-route-list-more', '.aui-root .aui-route-list-empty'],
      forbiddenSelectors: [
        /\.aui-root \.aui-workspace\b/,
        /\.aui-root\.aui-workspace\b/,
        /\.aui-root \.aui-settings-/,
        /\.aui-root \.aui-project/,
        /\.aui-root \.aui-artifact/,
        /\.aui-root \.aui-customize/,
        /\.aui-root \.aui-card-actions\b/,
      ],
    },
    'settings-dialog.css': {
      requiredSelectors: ['.aui-root .aui-settings-dialog', '.aui-root .aui-settings-main'],
      forbiddenSelectors: [/\.aui-root \.aui-workspace\b/, /\.aui-root \.aui-projects-/],
    },
    'share.css': {
      requiredSelectors: ['.aui-root.aui-shared-page', '.aui-root .aui-brand-mark', '.aui-root .aui-side-brand-mark'],
      forbiddenSelectors: [/\.aui-root \.aui-workspace\b/, /\.aui-root\.aui-workspace\b/, /\.aui-root \.aui-settings-/, /\.aui-root \.aui-project/],
    },
    'transcript.css': {
      requiredSelectors: ['.aui-root .aui-message-transcript', '.aui-root .aui-message-log'],
      forbiddenSelectors: [/\.aui-root \.aui-workspace\b/, /\.aui-root\.aui-workspace\b/, /\.aui-root \.aui-settings-/, /\.aui-root \.aui-project/],
    },
  };
  const componentCssEntries = Object.keys(componentCssContracts);
  const stylesCss = await readPackedFile(packSummary.filename, 'dist/styles.css');
  const globalCss = await readPackedFile(packSummary.filename, 'dist/global.css');
  const tokensCss = await readPackedFile(packSummary.filename, 'dist/tokens.css');
  const tokenManifest = JSON.parse(await readPackedFile(packSummary.filename, 'dist/token-manifest.json'));
  assert(!/url\((["']?)\/fonts\//.test(stylesCss), 'dist/styles.css must not use absolute /fonts/ URLs');
  assert(!/(^|\n)\s*body\s*[{,]/.test(stylesCss), 'dist/styles.css must not include a global body selector');
  assert(!/(^|\n)\s*button\s*[{,]/.test(stylesCss), 'dist/styles.css must not include a global button selector');
  assert(!/(^|\n)\s*:root\s*{/.test(stylesCss), 'dist/styles.css must not publish global :root token selectors');
  assert(!/(^|\n)\s*\.aui-(?!root\b)/.test(stylesCss), 'dist/styles.css selectors must be scoped under .aui-root');
  assert(stylesCss.includes('.aui-root {'), 'dist/styles.css must include generated .aui-root token variables');
  assert(stylesCss.includes('.aui-root[data-theme="dark"]'), 'dist/styles.css must include generated dark theme variables');
  assert(stylesCss.includes('.aui-root[data-color-theme="buttery"]'), 'dist/styles.css must include generated color theme variables');
  assert(
    stylesCss.includes('.aui-root[data-high-contrast-dark="true"][data-theme="system"][data-resolved-theme="dark"]'),
    'dist/styles.css must include generated high-contrast dark variables',
  );
  assert(
    /(?:color|background):\s*var\(--aui-color-accent(?:-text)?\)/.test(stylesCss),
    'dist/styles.css must consume generated accent variables, not only declare them',
  );
  assertThemeableCssUsesTokens(stylesCss);
  assert(stylesCss.includes('.aui-root.aui-auth-page'), 'dist/styles.css must style the AuthEntry root element');
  assert(stylesCss.includes('.aui-root.aui-workspace'), 'dist/styles.css must style the AssistantWorkspace root element');
  assert(stylesCss.includes('.aui-root.aui-shared-page'), 'dist/styles.css must style the shared chat root element');
  for (const cssEntry of componentCssEntries) {
    const componentCss = await readPackedFile(packSummary.filename, `dist/${cssEntry}`);
    const contract = componentCssContracts[cssEntry];
    assert(!/url\((["']?)\/fonts\//.test(componentCss), `dist/${cssEntry} must not use absolute /fonts/ URLs`);
    assert(!/(^|\n)\s*body\s*[{,]/.test(componentCss), `dist/${cssEntry} must not include a global body selector`);
    assert(!/(^|\n)\s*button\s*[{,]/.test(componentCss), `dist/${cssEntry} must not include a global button selector`);
    assert(!/(^|\n)\s*:root\s*{/.test(componentCss), `dist/${cssEntry} must not publish global :root token selectors`);
    assert(!/(^|\n)\s*\.aui-(?!root\b)/.test(componentCss), `dist/${cssEntry} selectors must be scoped under .aui-root`);
    assert(componentCss.includes('.aui-root {'), `dist/${cssEntry} must include generated .aui-root token variables`);
    assertThemeableCssUsesTokens(componentCss);
    for (const selector of contract.requiredSelectors) {
      assert(componentCss.includes(selector), `dist/${cssEntry} must include standalone selector ${selector}`);
    }
    for (const pattern of contract.forbiddenSelectors) {
      assert(!pattern.test(componentCss), `dist/${cssEntry} must not include unrelated selector ${pattern}`);
    }
  }
  assert(tokensCss.includes('.aui-root {'), 'dist/tokens.css must expose .aui-root variables');
  assert(tokensCss.includes('.aui-root[data-theme="dark"]'), 'dist/tokens.css must expose dark theme variables');
  assert(tokensCss.includes('.aui-root[data-color-theme="buttery"]'), 'dist/tokens.css must expose color theme variables');
  assert(
    tokensCss.includes('.aui-root[data-high-contrast-dark="true"][data-theme="system"][data-resolved-theme="dark"]'),
    'dist/tokens.css must expose high-contrast dark variables',
  );
  assert(!/(^|\n)\s*:root\s*{/.test(tokensCss), 'dist/tokens.css must not publish global :root token selectors');
  for (const { name, value } of generatedTokenAssertions(tokenManifest)) {
    const declaration = `${name}: ${value};`;
    assert(tokensCss.includes(declaration), `dist/tokens.css is missing generated token declaration ${declaration}`);
    assert(stylesCss.includes(declaration), `dist/styles.css is missing generated token declaration ${declaration}`);
  }
  assert(/(^|\n)\s*body\s*{/.test(globalCss), 'dist/global.css should keep the opt-in body reset');
}

function assertThemeableCssUsesTokens(stylesCss) {
  const rawColorAllowlistSelectors = [/\.aui-google-mark\b/];
  const colorPropertyPattern = /^(?:color|background(?:-color)?|border(?:-(?:color|top|right|bottom|left))?|box-shadow|outline|text-decoration-color|accent-color)\s*:/i;
  const rawColorPattern = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\bcolor\(|\b(?:black|white)\b/i;
  const failures = [];

  for (const blockMatch of stylesCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = blockMatch[1].trim();
    if (rawColorAllowlistSelectors.some((pattern) => pattern.test(selector))) continue;

    const declarations = blockMatch[2].split(';');
    for (const declaration of declarations) {
      const trimmed = declaration.trim();
      if (!trimmed || trimmed.startsWith('--') || !colorPropertyPattern.test(trimmed)) continue;
      if (rawColorPattern.test(trimmed)) {
        failures.push(`${selector} { ${trimmed}; }`);
      }
    }
  }

  assert(
    failures.length === 0,
    `dist/styles.css must use --aui-* tokens for color-like declarations except approved brand marks:\n${failures.slice(0, 20).join('\n')}`,
  );
}

async function checkPackedUiSubentries(packSummary) {
  const authGraph = await collectPackedJsGraph(packSummary, 'dist/auth.js');
  const composerGraph = await collectPackedJsGraph(packSummary, 'dist/composer.js');
  const dialogGraph = await collectPackedJsGraph(packSummary, 'dist/dialog.js');
  const menuGraph = await collectPackedJsGraph(packSummary, 'dist/menu.js');
  const routeListGraph = await collectPackedJsGraph(packSummary, 'dist/route-list.js');
  const renderRuntimeGraph = await collectPackedJsGraph(packSummary, 'dist/render-runtime.js');
  const routesGraph = await collectPackedJsGraph(packSummary, 'dist/routes.js');
  const shareGraph = await collectPackedJsGraph(packSummary, 'dist/share.js');
  const settingsDialogGraph = await collectPackedJsGraph(packSummary, 'dist/settings-dialog.js');
  const tokensGraph = await collectPackedJsGraph(packSummary, 'dist/tokens.js');
  const transcriptGraph = await collectPackedJsGraph(packSummary, 'dist/transcript.js');
  const workspaceGraph = await collectPackedJsGraph(packSummary, 'dist/workspace.js');
  const lightRuntimeBans = [
    /AssistantWorkspace/,
    /SettingsDialog/,
    /Settings[A-Za-z]/,
    /settings-dialog/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ];

  assertGraphClean(authGraph, '@maya/assistant-ui/auth', lightRuntimeBans);
  assertGraphClean(composerGraph, '@maya/assistant-ui/composer', lightRuntimeBans);
  assertGraphClean(dialogGraph, '@maya/assistant-ui/dialog', lightRuntimeBans);
  assertGraphClean(menuGraph, '@maya/assistant-ui/menu', lightRuntimeBans);
  assertGraphClean(routeListGraph, '@maya/assistant-ui/route-list', lightRuntimeBans);
  assertGraphClean(renderRuntimeGraph, '@maya/assistant-ui/render-runtime', [
    /AssistantWorkspace/,
    /SettingsDialog/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /@maya\/assistant-web/,
    /@maya\/assistant-backend/,
    /mermaid/,
  ]);
  assertGraphClean(routesGraph, '@maya/assistant-ui/routes', [
    /AssistantWorkspace/,
    /AuthEntry/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);
  assertGraphClean(shareGraph, '@maya/assistant-ui/share', [
    /AssistantWorkspace/,
    /SettingsDialog/,
    /ProjectDirectoryDialog/,
    /@maya\/assistant-protocol/,
  ]);
  assertGraphClean(tokensGraph, '@maya/assistant-ui/tokens', [
    /AssistantWorkspace/,
    /AuthEntry/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);
  assertGraphClean(settingsDialogGraph, '@maya/assistant-ui/settings-dialog', [
    /AssistantWorkspace/,
    /MessageMarkdown/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);
  assertGraphClean(transcriptGraph, '@maya/assistant-ui/transcript', [
    /AssistantWorkspace/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
  ]);
  assertNoStaticMermaidImport(transcriptGraph);
  checks.packedUiLightGzipBudgets = assertLightSubentryGzipBudgets({
    '@maya/assistant-ui/auth': [authGraph, 18 * 1024],
    '@maya/assistant-ui/composer': [composerGraph, 18 * 1024],
    '@maya/assistant-ui/dialog': [dialogGraph, 8 * 1024],
    '@maya/assistant-ui/menu': [menuGraph, 10 * 1024],
    '@maya/assistant-ui/route-list': [routeListGraph, 14 * 1024],
    '@maya/assistant-ui/render-runtime': [renderRuntimeGraph, 8 * 1024],
    '@maya/assistant-ui/routes': [routesGraph, 10 * 1024],
    '@maya/assistant-ui/settings-dialog': [settingsDialogGraph, 80 * 1024],
    '@maya/assistant-ui/share': [shareGraph, 80 * 1024],
    '@maya/assistant-ui/tokens': [tokensGraph, 8 * 1024],
    '@maya/assistant-ui/transcript': [transcriptGraph, 80 * 1024],
  });

  const workspaceGraphText = [...workspaceGraph.values()].map((entry) => entry.text).join('\n');
  assert(workspaceGraphText.includes('AssistantWorkspace'), '@maya/assistant-ui/workspace must include the workspace implementation');
}

async function collectPackedJsGraph(packSummary, entryPath) {
  const packedFiles = new Set(packSummary.files.map((file) => normalizePackedPath(file.path)));
  const graph = new Map();
  const stack = [entryPath];

  while (stack.length > 0) {
    const currentPath = normalizePackedPath(stack.pop());
    if (graph.has(currentPath)) continue;
    assert(packedFiles.has(currentPath), `packed UI JS graph references missing file ${currentPath}`);

    const text = await readPackedFile(packSummary.filename, currentPath);
    graph.set(currentPath, { path: currentPath, text });

    for (const specifier of collectRelativeJsSpecifiers(text)) {
      const nextPath = normalizePackedPath(path.posix.join(path.posix.dirname(currentPath), specifier));
      if (nextPath.endsWith('.js')) {
        assert(packedFiles.has(nextPath), `packed UI JS graph references missing file ${nextPath} from ${currentPath}`);
        stack.push(nextPath);
      }
    }
  }

  return graph;
}

function collectRelativeJsSpecifiers(source) {
  const specifiers = [];
  const importExportPattern = /\b(?:import|export)\s+(?:[^'"()]*?\s+from\s*)?["'](\.[^"']+\.js)["']/g;
  const dynamicImportPattern = /\bimport\s*\(\s*["'](\.[^"']+\.js)["']\s*\)/g;

  for (const pattern of [importExportPattern, dynamicImportPattern]) {
    for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
      specifiers.push(match[1]);
    }
  }

  return specifiers;
}

function assertGraphClean(graph, packageName, forbiddenPatterns) {
  for (const [filePath, entry] of graph) {
    for (const pattern of forbiddenPatterns) {
      assert(!pattern.test(entry.text), `${packageName} graph must not include ${pattern} in ${filePath}`);
    }
  }
}

function assertNoStaticMermaidImport(graph) {
  const staticMermaidImport = /\b(?:import|export)\s+(?:[^'"()]*?\s+from\s*)?["']mermaid["']/;

  for (const [filePath, entry] of graph) {
    assert(!staticMermaidImport.test(entry.text), `@maya/assistant-ui/transcript must not statically import mermaid in ${filePath}`);
  }
}

function assertLightSubentryGzipBudgets(entries) {
  const report = {};

  for (const [packageName, [graph, maxGzipBytes]] of Object.entries(entries)) {
    const gzipBytes = gzipSync(Buffer.from([...graph.values()].map((entry) => entry.text).join('\n'), 'utf8')).byteLength;
    report[packageName] = { gzipBytes, maxGzipBytes };
    assert(gzipBytes <= maxGzipBytes, `${packageName} packed graph gzip ${gzipBytes} exceeds budget ${maxGzipBytes}`);
  }

  return report;
}

function generatedTokenAssertions(tokenManifest) {
  assert(Array.isArray(tokenManifest), 'dist/token-manifest.json must be an array');
  const rootTokens = tokenManifest.filter((entry) =>
    entry &&
    entry.selector === '.aui-root' &&
    typeof entry.name === 'string' &&
    typeof entry.value === 'string' &&
    entry.name.startsWith('--aui-')
  );
  assert(rootTokens.length > 40, 'dist/token-manifest.json must include root semantic token declarations');
  return rootTokens.map((entry) => ({ name: entry.name, value: entry.value }));
}

async function smokeUiConsumer(args) {
  const webDependencies = args.webPackage.dependencies ?? {};
  const webDevDependencies = args.webPackage.devDependencies ?? {};
  const rootDevDependencies = args.rootPackage.devDependencies ?? {};
  const react19Variant = {
    name: 'react19',
    react: webDependencies.react ?? '^19.0.0',
    reactDom: webDependencies['react-dom'] ?? '^19.0.0',
    reactTypes: webDevDependencies['@types/react'] ?? rootDevDependencies['@types/react'] ?? '^19.0.0',
    reactDomTypes: webDevDependencies['@types/react-dom'] ?? rootDevDependencies['@types/react-dom'] ?? '^19.0.0',
  };
  const matrix = [
    {
      name: 'react18',
      react: '^18.2.0',
      reactDom: '^18.2.0',
      reactTypes: '^18.2.0',
      reactDomTypes: '^18.2.0',
    },
    {
      ...react19Variant,
    },
    {
      ...react19Variant,
      name: 'react19-no-mermaid',
      includeMermaid: false,
    },
  ];
  const results = {};

  for (const variant of matrix) {
    results[variant.name] = await smokeUiConsumerVariant({ ...args, variant });
  }

  return {
    matrix: results,
    react18: results.react18,
    react19: results.react19,
  };
}

async function smokeUiConsumerVariant({ compositionTarball, uiTarball, protocolTarball, rootPackage, webPackage, variant }) {
  void protocolTarball;
  const consumerDir = path.join(tempRoot, `ui-consumer-${variant.name}`);
  const srcDir = path.join(consumerDir, 'src');
  await mkdir(srcDir, { recursive: true });

  const devDependencies = rootPackage.devDependencies ?? {};
  const webDevDependencies = webPackage.devDependencies ?? {};
  const compositionDependency = `file:${pathToPackageSpecifier(compositionTarball, consumerDir)}`;
  const uiDependency = `file:${pathToPackageSpecifier(uiTarball, consumerDir)}`;
  await writeJsonFile(path.join(consumerDir, 'package.json'), {
    name: `maya-ui-consumer-smoke-${variant.name}`,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      build: 'tsc --noEmit -p tsconfig.json && vite build',
    },
    dependencies: {
      '@maya/assistant-composition': compositionDependency,
      '@maya/assistant-ui': uiDependency,
      react: variant.react,
      'react-dom': variant.reactDom,
      ...(variant.includeMermaid === false ? {} : { mermaid: rootPackage.devDependencies?.mermaid ?? '^11.15.0' }),
    },
    devDependencies: {
      '@types/react': variant.reactTypes,
      '@types/react-dom': variant.reactDomTypes,
      '@vitejs/plugin-react': webDevDependencies['@vitejs/plugin-react'] ?? devDependencies['@vitejs/plugin-react'],
      typescript: webDevDependencies.typescript ?? devDependencies.typescript,
      vite: webDevDependencies.vite ?? devDependencies.vite,
    },
  });
  await writeTsConsumerFiles(consumerDir, srcDir, [
    "import '@maya/assistant-ui/global.css';",
    "import '@maya/assistant-ui/styles.css';",
    "import '@maya/assistant-ui/auth.css';",
    "import '@maya/assistant-ui/composer.css';",
    "import '@maya/assistant-ui/dialog.css';",
    "import '@maya/assistant-ui/menu.css';",
    "import '@maya/assistant-ui/route-list.css';",
    "import '@maya/assistant-ui/settings-dialog.css';",
    "import '@maya/assistant-ui/share.css';",
    "import '@maya/assistant-ui/transcript.css';",
    "import type { WorkspaceComposition } from '@maya/assistant-composition';",
    "import { AssistantSharedChatPage, AssistantWorkspace, AuthEntry, type AssistantUiLocalization, type AssistantUiLocalizationLabels, type AssistantUiTranslateValues as RootTranslateValues, type AssistantWorkspaceCompositionInput as RootAssistantWorkspaceCompositionInput, type AssistantWorkspaceGroupedProps as RootAssistantWorkspaceGroupedProps, type AssistantWorkspaceInput as RootAssistantWorkspaceInput, type AssistantWorkspaceGroupedInput as RootAssistantWorkspaceGroupedInput, type WorkspaceShellStatus as RootWorkspaceShellStatus, type WorkspaceShellStatusLevel as RootWorkspaceShellStatusLevel } from '@maya/assistant-ui';",
    "import { AuthEntry as AuthEntrySubentry, type AssistantUiAuthLabels, type AssistantUiLocalization as AuthLocalization, type AssistantUiLocalizationLabels as AuthLocalizationLabels, type AssistantUiTextDirection as AuthTextDirection, type AssistantUiTranslateValues as AuthTranslateValues, type AuthEntryProps } from '@maya/assistant-ui/auth';",
    "import { Composer, type AssistantUiComposerLabels, type AssistantUiLocalization as ComposerLocalization, type AssistantUiLocalizationLabels as ComposerLocalizationLabels, type AssistantUiTextDirection as ComposerTextDirection, type AssistantUiTranslateValues as ComposerTranslateValues, type ComposerProps } from '@maya/assistant-ui/composer';",
    "import { Dialog, type DialogProps } from '@maya/assistant-ui/dialog';",
    "import { Menu, type MenuProps } from '@maya/assistant-ui/menu';",
    "import { RouteList, type AssistantUiLocalization as RouteListLocalization, type AssistantUiLocalizationLabels as RouteListLocalizationLabels, type AssistantUiRouteListLabels, type AssistantUiTextDirection as RouteListTextDirection, type AssistantUiTranslateValues as RouteListTranslateValues, type RouteListItem, type RouteListProps } from '@maya/assistant-ui/route-list';",
    "import { createReactRenderRuntime, type ReactRenderPack, type ReactRenderRuntime } from '@maya/assistant-ui/render-runtime';",
    "import { workspaceHrefForRoute, type WorkspaceRoute as WorkspaceRouteSubentry } from '@maya/assistant-ui/routes';",
    "import { AssistantSharedChatPage as AssistantSharedChatPageSubentry, type AssistantSharedChatPageProps as AssistantSharedChatPagePropsSubentry, type AssistantUiLocalization as ShareLocalization, type AssistantUiLocalizationLabels as ShareLocalizationLabels, type AssistantUiMessageLabels as ShareMessageLabels, type AssistantUiSharedChatLabels, type AssistantUiTextDirection as ShareTextDirection, type AssistantUiTranslateValues as ShareTranslateValues } from '@maya/assistant-ui/share';",
    "import { SettingsDialog, type AssistantUiLocalization as SettingsLocalization, type AssistantUiLocalizationLabels as SettingsLocalizationLabels, type AssistantUiSettingsLabels, type AssistantUiTextDirection as SettingsTextDirection, type AssistantUiTranslateValues as SettingsTranslateValues, type SettingsDialogProps } from '@maya/assistant-ui/settings-dialog';",
    "import { tokenManifest, tokens, type AssistantUiTokenManifestEntry } from '@maya/assistant-ui/tokens';",
    "import { Transcript, type AssistantUiLocalization as TranscriptLocalization, type AssistantUiLocalizationLabels as TranscriptLocalizationLabels, type AssistantUiMessageLabels as TranscriptMessageLabels, type AssistantUiTextDirection as TranscriptTextDirection, type AssistantUiTranslateValues as TranscriptTranslateValues, type AssistantUiTranscriptLabels, type TranscriptProps } from '@maya/assistant-ui/transcript';",
    "import { AssistantWorkspace as AssistantWorkspaceSubentry, type AssistantUiLocalization as WorkspaceLocalization, type AssistantUiLocalizationLabels as WorkspaceLocalizationLabels, type AssistantUiTextDirection as WorkspaceTextDirection, type AssistantUiTranslateValues as WorkspaceTranslateValues, type AssistantUiWorkspaceLabels } from '@maya/assistant-ui/workspace';",
    'import type {',
    '  AssistantWorkspaceArtifactsController,',
    '  AssistantWorkspaceChatController,',
    '  AssistantWorkspaceCompositionInput,',
    '  AssistantWorkspaceDirectoryController,',
    '  AssistantWorkspaceGroupedProps,',
    '  AssistantWorkspaceInput,',
    '  AssistantWorkspaceGroupedInput,',
    '  AssistantWorkspaceProjectsController,',
    '  AssistantWorkspaceSettingsController,',
    '  AssistantWorkspaceShellController,',
    '  MaybePromise,',
    '  Nullable,',
    '  WorkspaceArtifactUpdateInput,',
    '  WorkspaceAttachmentEncoding,',
    '  WorkspaceConnector,',
    '  WorkspaceConnectorCreateInput,',
    '  WorkspaceListItem,',
    '  WorkspaceModel,',
    '  WorkspacePlugin,',
    '  WorkspacePluginCreateInput,',
    '  WorkspaceProjectCreateInput,',
    '  WorkspaceProjectCustomConnectorCreateInput,',
    '  WorkspaceProjectDirectoryConnectorCreateInput,',
    '  WorkspaceProjectKnowledgeCreateInput,',
    '  WorkspaceProjectUpdateInput,',
    '  WorkspaceSettingsActionReceipt,',
    '  WorkspaceSettingsSummary,',
    '  WorkspaceSettingsUpdateInput,',
    '  WorkspaceSharedChat,',
    '  WorkspaceShellStatus,',
    '  WorkspaceShellStatusLevel,',
    '  WorkspaceSkill,',
    '  WorkspaceSkillCreateInput,',
    "} from '@maya/assistant-ui/workspace';",
    '',
    "const tokenCanvas: string = tokens.color.canvas;",
    'const manifestEntry: AssistantUiTokenManifestEntry | undefined = tokenManifest[0];',
    'const maybe: MaybePromise<void> = undefined;',
    'const nullable: Nullable<string> = null;',
    "const rootStatus: RootWorkspaceShellStatus = { level: 'loading' };",
    'const rootStatusLevel: RootWorkspaceShellStatusLevel = rootStatus.level;',
    "const rootTranslateValues: RootTranslateValues = { title: 'Maya', count: 2 };",
    'const authTranslateValues: AuthTranslateValues = rootTranslateValues;',
    'const composerTranslateValues: ComposerTranslateValues = rootTranslateValues;',
    'const routeListTranslateValues: RouteListTranslateValues = rootTranslateValues;',
    'const shareTranslateValues: ShareTranslateValues = rootTranslateValues;',
    'const settingsTranslateValues: SettingsTranslateValues = rootTranslateValues;',
    'const transcriptTranslateValues: TranscriptTranslateValues = rootTranslateValues;',
    'const workspaceTranslateValues: WorkspaceTranslateValues = rootTranslateValues;',
    "const attachmentEncoding: WorkspaceAttachmentEncoding = 'text';",
    "const authLabels: AssistantUiAuthLabels = { mainLabel: 'Sign in to Maya' };",
    "const composerLabels: AssistantUiComposerLabels = { placeholder: 'Ask Maya' };",
    "const routeListLabels: AssistantUiRouteListLabels = { ariaLabel: 'Maya routes' };",
    "const sharedChatLabels: AssistantUiSharedChatLabels = { titleFallback: 'Maya shared chat' };",
    "const shareMessageLabels: ShareMessageLabels = { actionsLabel: 'Shared message actions' };",
    "const settingsLabels: AssistantUiSettingsLabels = { dialogLabel: 'Maya settings' };",
    "const transcriptLabels: AssistantUiTranscriptLabels = { logLabel: 'Maya transcript' };",
    "const transcriptMessageLabels: TranscriptMessageLabels = { actionsLabel: 'Transcript message actions' };",
    "const workspaceLabels: AssistantUiWorkspaceLabels = { statusLoading: 'Loading Maya workspace' };",
    "const localizationLabels: AssistantUiLocalizationLabels = { auth: authLabels, composer: composerLabels, routeList: routeListLabels, settings: settingsLabels, sharedChat: sharedChatLabels, transcript: transcriptLabels, workspace: workspaceLabels };",
    "const localization: AssistantUiLocalization = { locale: 'en-US', dir: 'ltr', labels: localizationLabels, translate: (_key, fallback, values) => values?.title ? `${fallback} ${values.title}` : fallback };",
    "const authLocalization: AuthLocalization = localization;",
    "const authLocalizationLabels: AuthLocalizationLabels = { auth: authLabels };",
    "const authDirection: AuthTextDirection = 'ltr';",
    "const composerLocalization: ComposerLocalization = localization;",
    "const composerLocalizationLabels: ComposerLocalizationLabels = { composer: composerLabels };",
    "const composerDirection: ComposerTextDirection = 'ltr';",
    "const routeListLocalization: RouteListLocalization = localization;",
    "const routeListLocalizationLabels: RouteListLocalizationLabels = { routeList: routeListLabels };",
    "const routeListDirection: RouteListTextDirection = 'ltr';",
    "const shareLocalization: ShareLocalization = localization;",
    "const shareLocalizationLabels: ShareLocalizationLabels = { sharedChat: sharedChatLabels, message: shareMessageLabels };",
    "const shareDirection: ShareTextDirection = 'ltr';",
    "const settingsLocalization: SettingsLocalization = localization;",
    "const settingsLocalizationLabels: SettingsLocalizationLabels = { settings: settingsLabels };",
    "const settingsDirection: SettingsTextDirection = 'ltr';",
    "const transcriptLocalization: TranscriptLocalization = localization;",
    "const transcriptLocalizationLabels: TranscriptLocalizationLabels = { transcript: transcriptLabels, message: transcriptMessageLabels };",
    "const transcriptDirection: TranscriptTextDirection = 'ltr';",
    "const workspaceLocalization: WorkspaceLocalization = localization;",
    "const workspaceLocalizationLabels: WorkspaceLocalizationLabels = { workspace: workspaceLabels };",
    "const workspaceDirection: WorkspaceTextDirection = 'ltr';",
    "const authProps: AuthEntryProps = { email: '', localization, onEmailChange: () => {}, onContinueEmail: () => {} };",
    'const rootEntryProps = null as unknown as RootAssistantWorkspaceGroupedProps;',
    "const subentryRoute: WorkspaceRouteSubentry = 'new';",
    'const sharedChatProps: AssistantSharedChatPagePropsSubentry = { localization, loading: false, messages: [], onNewChat: () => undefined };',
    '',
    "const renderRuntimeOwner = { ownerKind: 'module' as const, ownerId: 'smoke-module', packageId: '@maya/smoke-module' };",
    'const renderRuntimePack: ReactRenderPack<{ label: string }> = {',
    "  renderRuntimeSchemaVersion: '0.1',",
    '  owner: renderRuntimeOwner,',
    "  packageId: '@maya/smoke-module',",
    "  controller: { label: 'Smoke' },",
    '  providers: [{',
    "    handle: { renderHandleVersion: '0.1', kind: 'route', id: 'smoke.route' },",
    "    load: { kind: 'eager', component: ({ controller }) => <span>{controller.label}</span> },",
    '  }],',
    '};',
    'const renderRuntime: ReactRenderRuntime = createReactRenderRuntime({ packs: [renderRuntimePack] });',
    '',
    'const settingsSummary: WorkspaceSettingsSummary = {',
    "  displayName: 'Maya',",
    "  fullName: 'Maya Example',",
    "  email: 'maya@example.com',",
    "  plan: 'Team',",
    "  selectedModel: 'claude-test',",
    "  effort: 'default',",
    '  dataTrainingEnabled: false,',
    '  dataRetentionDays: 30,',
    '  artifactsEnabled: true,',
    '  webSearchEnabled: true,',
    '  researchEnabled: false,',
    '  chatSearchEnabled: true,',
    '  connectorSearchEnabled: true,',
    "  timezone: 'UTC',",
    "  language: 'en',",
    "  style: 'default',",
    "  theme: 'system',",
    "  colorTheme: 'buttery',",
    "  density: 'normal',",
    "  motion: 'system',",
    "  avatarColor: '#111111',",
    '  locationMetadataEnabled: false,',
    "  browserExtensionDefaultPolicy: 'ask',",
    '  classifySessionStatesEnabled: false,',
    "  claudeCodeAppearance: 'dark',",
    "  codeFontFamily: 'monospace',",
    '  toolsLoadWhenNeeded: true,',
    "  preferredName: 'Maya',",
    "  workDescription: 'Testing packaged UI types',",
    "  spokenLanguage: 'en',",
    "  voiceStyle: 'calm',",
    "  voiceSpeed: 'normal',",
    "  chatFont: 'anthropic-serif',",
    '  memoryEnabled: true,',
    '  aiPoweredArtifactsEnabled: true,',
    '  inlineVisualizationsEnabled: true,',
    '  flaggedMessageModelSwitching: false,',
    '  skillCustomizationEnabled: true,',
    '  notificationsEnabled: true,',
    '  codeNotifications: false,',
    '  codePermissionNotifications: false,',
    '  codeEmailNotifications: false,',
    '  dispatchNotifications: false,',
    '  responseCompletionNotifications: false,',
    '  createPullRequestsAutomatically: false,',
    '  autofixPullRequestsEnabled: false,',
    '  packageManagersOnly: false,',
    '  highContrastDarkThemeEnabled: false,',
    '  codeExecutionAllowedDomains: [],',
    '};',
    '',
    "const settingsUpdate: WorkspaceSettingsUpdateInput = { theme: 'dark' };",
    "const artifactUpdate: WorkspaceArtifactUpdateInput = { title: 'Notes', content: 'Body' };",
    "const projectCreate: WorkspaceProjectCreateInput = { name: 'Research' };",
    "const projectUpdate: WorkspaceProjectUpdateInput = { instructions: 'Be concise.' };",
    "const knowledgeCreate: WorkspaceProjectKnowledgeCreateInput = { title: 'Brief', sourceType: 'text', contentText: 'Hello' };",
    "const directoryConnectorCreate: WorkspaceProjectDirectoryConnectorCreateInput = { title: 'Drive', provider: 'gdrive', detail: 'Documents' };",
    "const customConnectorCreate: WorkspaceProjectCustomConnectorCreateInput = { name: 'Internal MCP', url: 'https://example.test/mcp' };",
    "const connectorCreate: WorkspaceConnectorCreateInput = { name: 'Drive', provider: 'gdrive', category: 'Files', description: 'File search', scopes: ['read'] };",
    "const skillCreate: WorkspaceSkillCreateInput = { name: 'Summarize', description: 'Summarize notes', category: 'Writing', prompt: 'Summarize', triggerExamples: ['Summarize this'] };",
    "const pluginCreate: WorkspacePluginCreateInput = { name: 'Docs', description: 'Docs helper', category: 'Writing', provider: 'Maya', prompt: 'Help with docs', triggerExamples: ['Draft docs'] };",
    "const workspaceStatusLevel: WorkspaceShellStatusLevel = 'degraded';",
    "const workspaceStatus: WorkspaceShellStatus = { level: workspaceStatusLevel, title: 'Workspace is reconnecting', description: 'Host data is still available.' };",
    '',
    'const sharedChat: WorkspaceSharedChat = {',
    "  id: 'share-1',",
    "  conversationId: 'conversation-1',",
    "  title: 'Shared chat',",
    "  url: 'https://example.test/share/share-1',",
    "  createdAt: '2026-06-24T00:00:00.000Z',",
    "  updatedAt: '2026-06-24T00:00:00.000Z',",
    '};',
    '',
    'const listItem: WorkspaceListItem = {',
    "  id: 'item-1',",
    "  title: 'Item',",
    "  subtitle: 'Subtitle',",
    "  kind: 'conversation',",
    '};',
    '',
    "const models: WorkspaceModel[] = [{ id: 'claude-test', label: 'Claude Test', shortLabel: 'Test', description: 'Smoke model' }];",
    '',
    'const connector: WorkspaceConnector = {',
    "  id: 'connector-1',",
    "  name: 'Drive',",
    "  provider: 'gdrive',",
    "  category: 'Files',",
    "  description: 'File search',",
    "  status: 'available',",
    '  scopes: [],',
    '  detailBullets: [],',
    '};',
    '',
    'const skill: WorkspaceSkill = {',
    "  id: 'skill-1',",
    "  name: 'Summarize',",
    "  description: 'Summarize notes',",
    "  category: 'Writing',",
    "  status: 'enabled',",
    "  prompt: 'Summarize',",
    "  triggerExamples: ['Summarize this'],",
    "  updatedAt: '2026-06-24T00:00:00.000Z',",
    '};',
    '',
    'const plugin: WorkspacePlugin = {',
    "  id: 'plugin-1',",
    "  name: 'Docs',",
    "  description: 'Docs helper',",
    "  category: 'Writing',",
    "  provider: 'Maya',",
    "  status: 'enabled',",
    '};',
    '',
    'const settingsActionReceipt: WorkspaceSettingsActionReceipt = {',
    "  id: 'receipt-1',",
    "  action: 'copy-organization-id',",
    "  title: 'Copied',",
    "  status: 'complete',",
    "  generatedAt: '2026-06-24T00:00:00.000Z',",
    "  summary: 'Copied organization id',",
    '  details: [],',
    '};',
    '',
    'const shell = {',
    "  route: 'new',",
    '  localization,',
    '  sidebarOpen: true,',
    '  capabilities: { streaming: true, attachments: true, artifacts: true, webSearch: true, connectors: true, skills: true, sharedChats: true, code: true, design: true },',
    '  isWorkspaceLoading: false,',
    '  workspaceStatus,',
    "  searchQuery: '',",
    '  selectedRouteItemIds: [],',
    '  onRouteChange: () => {},',
    '  onSidebarOpenChange: () => {},',
    '  onWorkspaceRetry: (status) => { void status.level; },',
    '  onSearchChange: () => {},',
    '  onRouteItemSelectionChange: () => {},',
    '  onRouteSelectionSelectAll: () => {},',
    '  onRouteSelectionClear: () => {},',
    '  onRouteSelectionArchive: () => {},',
    '  onRouteSelectionRestore: () => {},',
    '  onRouteSelectionDelete: () => {},',
    '} satisfies AssistantWorkspaceShellController;',
    '',
    'const chat = {',
    '  activeMenu: null,',
    "  composerValue: '',",
    '  messages: [],',
    '  conversations: [listItem],',
    '  archivedConversations: [],',
    '  attachments: [],',
    '  attachmentUploads: [],',
    '  sharedChats: [sharedChat],',
    '  models,',
    '  isSending: false,',
    '  isIncognito: false,',
    '  onComposerChange: () => {},',
    '  onMenuChange: () => {},',
    '  onSendMessage: () => {},',
    '  onIncognitoChange: () => {},',
    '  onSuggestionSelect: () => {},',
    '  onAttachmentCreate: () => {},',
    '  onAttachmentCancel: () => {},',
    '  onAttachmentDownload: () => {},',
    '  onAttachmentRemove: () => {},',
    '  onAttachmentRetry: () => {},',
    '  onConversationSelect: () => {},',
    '  onConversationRename: () => {},',
    '  onConversationMoveToProject: () => {},',
    '  onConversationStar: () => {},',
    '  onConversationArchive: () => {},',
    '  onConversationRestore: () => {},',
    '  onConversationDelete: () => {},',
    '  onConversationShare: () => sharedChat,',
    '  onSharedChatRevoke: () => sharedChat,',
    '  onMessageEdit: () => {},',
    '  onMessageFeedback: () => {},',
    '  onMessageReadAloud: () => {},',
    '  onMessageRetry: () => {},',
    '  onMessageVersionChange: () => {},',
    '} satisfies AssistantWorkspaceChatController;',
    '',
    'const projects = {',
    "  activeProjectId: 'project-1',",
    '  projects: [listItem],',
    '  sidebarProjects: [listItem],',
    '  projectConversations: [listItem],',
    '  projectKnowledge: [],',
    '  projectKnowledgeStats: [],',
    '  projectSyncSources: [],',
    '  projectAccess: [],',
    "  projectSortMode: 'Last updated',",
    '  codeRepositories: [],',
    '  codeBranches: [],',
    '  onProjectCreate: () => {},',
    '  onProjectCreateOpen: () => {},',
    '  onProjectUpdate: () => {},',
    '  onProjectKnowledgeCreate: () => {},',
    '  onProjectKnowledgeDelete: () => {},',
    '  onProjectGitHubBrowse: () => {},',
    '  onProjectGitHubImport: () => {},',
    '  onProjectDirectoryBrowse: () => {},',
    '  onProjectDirectoryConnectorSyncCreate: () => {},',
    '  onProjectCustomConnectorOpen: () => {},',
    '  onProjectCustomConnectorSubmit: () => {},',
    '  onProjectSelect: () => {},',
    '  onProjectStar: () => {},',
    '  onProjectArchive: () => {},',
    '  onProjectDelete: () => {},',
    '  onProjectSortChange: () => {},',
    '} satisfies AssistantWorkspaceProjectsController;',
    '',
    'const settings = {',
    '  accountSessions: [],',
    '  settings: settingsSummary,',
    '  settingsModalOpen: false,',
    "  settingsModalSection: 'general',",
    '  onSettingsModalChange: () => {},',
    '  onSettingsSectionChange: () => {},',
    '  onSettingsSave: () => {},',
    '  onSettingsPatch: () => {},',
    "  onSettingsDataExport: () => ({ filename: 'settings.json', exportedAt: '2026-06-24T00:00:00.000Z', summary: 'Exported' }),",
    '  onSettingsAction: () => settingsActionReceipt,',
    '} satisfies AssistantWorkspaceSettingsController;',
    '',
    'const artifacts = {',
    "  activeArtifactId: 'artifact-1',",
    '  artifacts: [listItem],',
    '  onArtifactSelect: () => {},',
    '  onArtifactSave: () => {},',
    '  onArtifactDownload: () => {},',
    '  onArtifactsDownload: () => {},',
    '  onArtifactArchive: () => {},',
    '  onArtifactDelete: () => {},',
    '  onArtifactCreate: () => {},',
    '} satisfies AssistantWorkspaceArtifactsController;',
    '',
    'const directory = {',
    '  connectors: [connector],',
    '  skills: [skill],',
    '  plugins: [plugin],',
    "  customizeView: 'connectors',",
    '  onConnectorDirectoryBrowse: () => {},',
    '  onCustomConnectorOpen: () => {},',
    '  onCustomConnectorSubmit: () => {},',
    '  onConnectorCreate: () => connector,',
    '  onConnectorStatusChange: () => {},',
    '  onSkillCreate: () => skill,',
    '  onSkillStatusChange: () => {},',
    '  onPluginCreate: () => plugin,',
    '  onPluginStatusChange: () => {},',
    '} satisfies AssistantWorkspaceDirectoryController;',
    '',
    'const groupedProps = { shell, chat, projects, settings, artifacts, directory } satisfies AssistantWorkspaceGroupedProps;',
    'const composition = null as unknown as WorkspaceComposition;',
    'const compositionInput = { ...groupedProps, composition, renderRuntime } satisfies AssistantWorkspaceCompositionInput;',
    'const workspaceInput: AssistantWorkspaceInput = compositionInput;',
    'const groupedWorkspaceInput = groupedProps satisfies AssistantWorkspaceGroupedInput;',
    'const rootCompositionInput = compositionInput satisfies RootAssistantWorkspaceCompositionInput;',
    'const rootWorkspaceInput: RootAssistantWorkspaceInput = rootCompositionInput;',
    'const rootGroupedWorkspaceInput = groupedProps satisfies RootAssistantWorkspaceGroupedInput;',
    "const compositionWithoutRuntime = { ...groupedProps, composition: null as unknown as AssistantWorkspaceCompositionInput['composition'] };",
    '// @ts-expect-error composition input requires an explicit scoped renderRuntime.',
    'const rejectedCompositionWithoutRuntime: AssistantWorkspaceInput = compositionWithoutRuntime;',
    'const flatPropsCandidate = { ...shell, ...chat, ...projects, ...settings, ...artifacts, ...directory };',
    '',
    "const composerProps: ComposerProps = { value: '', localization, onChange: () => {}, onSubmit: () => {} };",
    'const transcriptProps: TranscriptProps = { localization, messages: [] };',
    "const dialogProps: DialogProps = { ariaLabel: 'Dialog', children: 'Content' };",
    "const menuProps: MenuProps = { ariaLabel: 'Menu', children: 'Content' };",
    "const routeListItem: RouteListItem = { id: 'route-1', title: 'Route', subtitle: 'Standalone item' };",
    "const routeListProps: RouteListProps = { localization, items: [routeListItem], onItemSelect: () => {} };",
    'const settingsDialogProps: SettingsDialogProps = {',
    '  accountSessions: [],',
    "  activeSection: 'general',",
    '  connectors: [connector],',
    '  localization,',
    '  plugins: [plugin],',
    '  settings: settingsSummary,',
    '  skills: [skill],',
    '  models,',
    '  onClose: () => {},',
    '  onCustomizeBrowse: () => {},',
    "  onDataExport: () => ({ filename: 'settings.json', exportedAt: '2026-06-24T00:00:00.000Z', summary: 'Exported' }),",
    '  onSettingsAction: () => settingsActionReceipt,',
    '  onSave: () => {},',
    '  onSectionChange: () => {},',
    '};',
    '',
    'const rootWorkspaceElement = <AssistantWorkspace {...groupedProps} />;',
    'const subentryWorkspaceElement = <AssistantWorkspaceSubentry {...groupedProps} />;',
    '// @ts-expect-error flat workspace props are not a supported public API.',
    'const rejectedFlatWorkspaceElement = <AssistantWorkspace {...flatPropsCandidate} />;',
    '',
    'void groupedProps;',
    'void composition;',
    'void compositionInput;',
    'void workspaceInput;',
    'void groupedWorkspaceInput;',
    'void rootCompositionInput;',
    'void rootWorkspaceInput;',
    'void rootGroupedWorkspaceInput;',
    'void rejectedCompositionWithoutRuntime;',
    'void composerProps;',
    'void transcriptProps;',
    'void dialogProps;',
    'void menuProps;',
    'void routeListProps;',
    'void routeListItem;',
    'void settingsDialogProps;',
    'void rootWorkspaceElement;',
    'void subentryWorkspaceElement;',
    'void rejectedFlatWorkspaceElement;',
    'void sharedChatProps;',
    'void renderRuntime;',
    'void renderRuntimePack;',
    'void authProps;',
    'void authLabels;',
    'void authLocalization;',
    'void authLocalizationLabels;',
    'void authDirection;',
    'void composerLabels;',
    'void composerLocalization;',
    'void composerLocalizationLabels;',
    'void composerDirection;',
    'void localization;',
    'void localizationLabels;',
    'void rootEntryProps;',
    'void rootStatus;',
    'void rootStatusLevel;',
    'void rootTranslateValues;',
    'void authTranslateValues;',
    'void composerTranslateValues;',
    'void routeListTranslateValues;',
    'void shareTranslateValues;',
    'void settingsTranslateValues;',
    'void transcriptTranslateValues;',
    'void workspaceTranslateValues;',
    'void routeListLabels;',
    'void routeListLocalization;',
    'void routeListLocalizationLabels;',
    'void routeListDirection;',
    'void sharedChatLabels;',
    'void shareMessageLabels;',
    'void shareLocalization;',
    'void shareLocalizationLabels;',
    'void shareDirection;',
    'void settingsLabels;',
    'void settingsLocalization;',
    'void settingsLocalizationLabels;',
    'void settingsDirection;',
    'void transcriptLabels;',
    'void transcriptMessageLabels;',
    'void transcriptLocalization;',
    'void transcriptLocalizationLabels;',
    'void transcriptDirection;',
    'void AssistantSharedChatPageSubentry;',
    'void subentryRoute;',
    'void maybe;',
    'void workspaceLabels;',
    'void workspaceLocalization;',
    'void workspaceLocalizationLabels;',
    'void workspaceDirection;',
    'void nullable;',
    'void attachmentEncoding;',
    'void settingsUpdate;',
    'void artifactUpdate;',
    'void projectCreate;',
    'void projectUpdate;',
    'void knowledgeCreate;',
    'void directoryConnectorCreate;',
    'void customConnectorCreate;',
    'void connectorCreate;',
    'void skillCreate;',
    'void pluginCreate;',
    'void workspaceStatusLevel;',
    'void workspaceStatus;',
    'void AssistantSharedChatPage;',
    'void AssistantWorkspace;',
    'void Composer;',
    'void Dialog;',
    'void Menu;',
    'void RouteList;',
    'void SettingsDialog;',
    'void Transcript;',
    'void AuthEntrySubentry;',
    'void AssistantWorkspaceSubentry;',
    "document.querySelector('#root')!.textContent = `${typeof AuthEntry}:${typeof AuthEntrySubentry}:${workspaceHrefForRoute('new')}`;",
    '',
  ], { externalMermaid: variant.includeMermaid === false });
  await writeFile(path.join(srcDir, 'nodenext.ts'), [
    "import { tokenManifest, tokens, type AssistantUiTokenManifestEntry } from '@maya/assistant-ui/tokens';",
    "import type { WorkspaceComposition } from '@maya/assistant-composition';",
    "import type { AssistantWorkspaceCompositionInput, AssistantWorkspaceGroupedProps, AssistantWorkspaceInput, AssistantWorkspaceGroupedInput } from '@maya/assistant-ui';",
    "import type { AuthEntryProps } from '@maya/assistant-ui/auth';",
    "import type { WorkspaceSettingsSummary } from '@maya/assistant-ui/workspace';",
    "import { workspaceHrefForRoute, type WorkspaceRoute } from '@maya/assistant-ui/routes';",
    "import { createReactRenderRuntime, type ReactRenderPack } from '@maya/assistant-ui/render-runtime';",
    '',
    "const theme: WorkspaceSettingsSummary['theme'] = 'system';",
    'const props = null as unknown as AssistantWorkspaceGroupedProps;',
    'const groupedInput = props satisfies AssistantWorkspaceGroupedInput;',
    'const composition = null as unknown as WorkspaceComposition;',
    'const compositionOnlyProps = { ...groupedInput, composition };',
    '// @ts-expect-error composition input requires renderRuntime in NodeNext consumers too.',
    'const rejectedCompositionOnlyInput: AssistantWorkspaceInput = compositionOnlyProps;',
    "const authProps: AuthEntryProps = { email: '', onEmailChange: () => {}, onContinueEmail: () => {} };",
    "const route: WorkspaceRoute = 'new';",
    'const canvas: string = tokens.color.canvas;',
    'const manifestEntry: AssistantUiTokenManifestEntry | undefined = tokenManifest[0];',
    'const href: string = workspaceHrefForRoute(route);',
    'const renderPack: ReactRenderPack<{ label: string }> = { renderRuntimeSchemaVersion: \'0.1\', owner: { ownerKind: \'module\', ownerId: \'smoke-nodenext\', packageId: \'@maya/smoke-module\' }, packageId: \'@maya/smoke-module\', controller: { label: \'Smoke\' }, providers: [] };',
    'const renderRuntime = createReactRenderRuntime({ packs: [renderPack] });',
    "// @ts-expect-error flat workspace props are not assignable to grouped controller props.",
    "const rejectedFlatProps: AssistantWorkspaceGroupedProps = { route: 'new' };",
    'void theme;',
    'void props;',
    'void groupedInput;',
    'void composition;',
    'void rejectedCompositionOnlyInput;',
    'void rejectedFlatProps;',
    'void authProps;',
    'void href;',
    'void canvas;',
    'void manifestEntry;',
    'void renderRuntime;',
    '',
  ].join('\n'));
  await writeJsonFile(path.join(consumerDir, 'tsconfig.nodenext.json'), {
    compilerOptions: {
      target: 'ES2022',
      lib: ['DOM', 'DOM.Iterable', 'ES2022'],
      allowJs: false,
      skipLibCheck: false,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      strict: true,
      forceConsistentCasingInFileNames: true,
      module: 'NodeNext',
      moduleResolution: 'NodeNext',
      isolatedModules: true,
      noEmit: true,
      jsx: 'react-jsx',
    },
    include: ['src/nodenext.ts'],
  });

  await runPnpm(['install', '--ignore-scripts', '--no-frozen-lockfile'], { cwd: consumerDir });
  await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.json']);
  await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.nodenext.json']);
  await runConsumerVite(consumerDir, ['build']);
  await assertUiPrivateSubpathsBlocked(consumerDir, srcDir);

  return {
    packageInstalled: true,
    react: variant.react,
    reactDom: variant.reactDom,
    nodeNextTypecheck: true,
    privateSubpathsBlocked: true,
    protocolResolvedTransitively: true,
    typecheck: true,
    viteBuild: true,
  };
}

async function assertUiPrivateSubpathsBlocked(consumerDir, srcDir) {
  const forbiddenSubpaths = [
    '@maya/assistant-ui/components/AssistantWorkspace',
    '@maya/assistant-ui/dist/workspace.js',
    '@maya/assistant-ui/types/workspace/props',
    '@maya/assistant-ui/public-types',
    '@maya/assistant-ui/types/public',
  ];

  for (const [index, specifier] of forbiddenSubpaths.entries()) {
    const fileName = `forbidden-ui-private-subpath-${index}.ts`;
    await writeFile(path.join(srcDir, fileName), `import '${specifier}';\n`);

    try {
      await runConsumerTsc(
        consumerDir,
        [
          '--ignoreConfig',
          '--noEmit',
          '--module',
          'NodeNext',
          '--moduleResolution',
          'NodeNext',
          '--target',
          'ES2022',
          '--jsx',
          'react-jsx',
          `src/${fileName}`,
        ],
      );
    } catch (error) {
      const message = String(error?.message ?? error);
      assert(message.includes(specifier), `UI private subpath smoke failed unexpectedly for ${specifier}:\n${message}`);
      continue;
    }

    throw new Error(`${specifier} must not be externally importable`);
  }
}

async function smokeCompositionConsumer({ compositionTarball, rootPackage }) {
  const consumerDir = path.join(tempRoot, 'composition-consumer');
  const srcDir = path.join(consumerDir, 'src');
  await mkdir(srcDir, { recursive: true });

  const devDependencies = rootPackage.devDependencies ?? {};
  const compositionDependency = `file:${pathToPackageSpecifier(compositionTarball, consumerDir)}`;
  await writeJsonFile(path.join(consumerDir, 'package.json'), {
    name: 'maya-composition-consumer-smoke',
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      smoke: 'tsc -p tsconfig.runtime.json && node dist/main.js',
      typecheck: 'tsc --noEmit -p tsconfig.json',
    },
    dependencies: {
      '@maya/assistant-composition': compositionDependency,
    },
    devDependencies: {
      typescript: devDependencies.typescript,
    },
  });
  await writeTsConfig(consumerDir, { dom: false });
  await writeJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'), {
    extends: './tsconfig.json',
    compilerOptions: {
      noEmit: false,
      outDir: 'dist',
      rootDir: 'src',
    },
  });
  await writeFile(path.join(srcDir, 'main.ts'), [
    'import {',
    '  composeWorkspace,',
    '  validateWorkspaceNamespace,',
    '  type ComposeWorkspaceInput,',
    '  type RenderHandle,',
    '  type ResolvedModuleInstance,',
    '  type WorkspaceComposition,',
    '  type WorkspaceDiagnostic,',
    "} from '@maya/assistant-composition';",
    '',
    "const handle: RenderHandle = { renderHandleVersion: '0.1', kind: 'route', id: 'smoke.route' };",
    'const modules: ResolvedModuleInstance[] = [];',
    'const input: ComposeWorkspaceInput = { builtins: [], modules };',
    'const result = composeWorkspace(input);',
    "if (!result.composition) throw new Error('composition smoke expected a composition result');",
    'const composition: WorkspaceComposition = result.composition;',
    'const diagnostics: readonly WorkspaceDiagnostic[] = result.diagnostics;',
    'const namespace = validateWorkspaceNamespace({ modules, builtins: [] });',
    '',
    'void handle;',
    'void composition;',
    'void diagnostics;',
    'void namespace;',
    '',
  ].join('\n'));

  await runPnpm(['install', '--ignore-scripts', '--no-frozen-lockfile'], { cwd: consumerDir });
  await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.json']);
  await runConsumerTsc(consumerDir, ['-p', 'tsconfig.runtime.json']);
  await run(process.execPath, ['dist/main.js'], { cwd: consumerDir });
  await assertPackagePrivateSubpathsBlocked(consumerDir, srcDir, [
    '@maya/assistant-composition/src/index',
    '@maya/assistant-composition/dist/index.js',
    '@maya/assistant-composition/dist/composition.js',
  ]);

  return {
    packageInstalled: true,
    publicTypesResolveFromPackage: true,
    runtimeImport: true,
    privateSubpathsBlocked: true,
    typecheck: true,
  };
}

async function assertPackagePrivateSubpathsBlocked(consumerDir, srcDir, forbiddenSubpaths) {
  for (const [index, specifier] of forbiddenSubpaths.entries()) {
    const fileName = `forbidden-package-private-subpath-${index}.ts`;
    await writeFile(path.join(srcDir, fileName), `import '${specifier}';\n`);

    try {
      await runConsumerTsc(
        consumerDir,
        [
          '--ignoreConfig',
          '--noEmit',
          '--module',
          'NodeNext',
          '--moduleResolution',
          'NodeNext',
          '--target',
          'ES2022',
          `src/${fileName}`,
        ],
      );
    } catch (error) {
      const message = String(error?.message ?? error);
      assert(message.includes(specifier), `package private subpath smoke failed unexpectedly for ${specifier}:\n${message}`);
      continue;
    }

    throw new Error(`${specifier} must not be externally importable`);
  }
}

async function smokeProtocolConsumer({ protocolTarball, rootPackage }) {
  const consumerDir = path.join(tempRoot, 'protocol-consumer');
  const srcDir = path.join(consumerDir, 'src');
  await mkdir(srcDir, { recursive: true });

  const devDependencies = rootPackage.devDependencies ?? {};
  const protocolDependency = `file:${pathToPackageSpecifier(protocolTarball, consumerDir)}`;
  await writeJsonFile(path.join(consumerDir, 'package.json'), {
    name: 'maya-protocol-consumer-smoke',
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      smoke: 'tsc -p tsconfig.json && node dist/main.js',
      typecheck: 'tsc --noEmit -p tsconfig.json',
    },
    dependencies: {
      '@maya/assistant-protocol': protocolDependency,
    },
    devDependencies: {
      typescript: devDependencies.typescript,
    },
  });
  await writeTsConfig(consumerDir, { dom: false });
  await writeJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'), {
    extends: './tsconfig.json',
    compilerOptions: {
      noEmit: false,
      outDir: 'dist',
      rootDir: 'src',
    },
  });
  await writeFile(path.join(srcDir, 'main.ts'), [
    "import { defaultClaudeModels } from '@maya/assistant-protocol';",
    "import { officialChatCompletionKeys, officialChatCompletionFollowupRequestBody } from '@maya/assistant-protocol/official';",
    "import { officialAuthStartRequestBody } from '@maya/assistant-protocol/auth';",
    "import type { ChatRequest } from '@maya/assistant-protocol';",
    '',
    'const request = {',
    "  model: 'claude-test',",
    "  prompt: 'hello',",
    '} satisfies ChatRequest;',
    '',
    'const followup = officialChatCompletionFollowupRequestBody({',
    "  prompt: 'hello',",
    "  parent_message_uuid: '00000000-0000-4000-8000-000000000001',",
    "  timezone: 'UTC',",
    "  locale: 'en-US',",
    "  model: 'claude-test',",
    "  effort: 'default',",
    "  thinking_mode: 'off',",
    '  tools: [],',
    '  turn_message_uuids: {',
    "    human_message_uuid: '00000000-0000-4000-8000-000000000002',",
    "    assistant_message_uuid: '00000000-0000-4000-8000-000000000003',",
    '  },',
    '  attachments: [],',
    '  files: [],',
    '  sync_sources: [],',
    "  rendering_mode: 'messages',",
    '});',
    "if (defaultClaudeModels.length === 0) throw new Error('protocol root facade did not load');",
    "if (!officialChatCompletionKeys.includes('prompt')) throw new Error('protocol runtime keys did not load');",
    "if (followup.prompt !== 'hello') throw new Error('protocol runtime helper did not preserve prompt');",
    "const authStart = officialAuthStartRequestBody({ method: 'email', application_slug: 'claude-ai', email: 'test@example.com' });",
    "if (authStart.application_slug !== 'claude-ai') throw new Error('protocol auth helper did not load');",
    'void request;',
    '',
  ].join('\n'));

  await runPnpm(['install', '--ignore-scripts', '--no-frozen-lockfile'], { cwd: consumerDir });
  await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.json']);
  await runConsumerTsc(consumerDir, ['-p', 'tsconfig.runtime.json']);
  await run(process.execPath, ['dist/main.js'], { cwd: consumerDir });
  await assertProtocolPrivateSubpathsBlocked(consumerDir, srcDir);

  return {
    packageInstalled: true,
    runtimeImport: true,
    privateSubpathsBlocked: true,
    typecheck: true,
  };
}

async function assertProtocolPrivateSubpathsBlocked(consumerDir, srcDir) {
  await writeFile(path.join(srcDir, 'forbidden-protocol-subpaths.ts'), [
    "import { officialExactRequestBody } from '@maya/assistant-protocol/requestBody';",
    'void officialExactRequestBody;',
    '',
  ].join('\n'));

  try {
    await runConsumerTsc(
      consumerDir,
      ['--ignoreConfig', '--noEmit', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--target', 'ES2022', 'src/forbidden-protocol-subpaths.ts'],
    );
  } catch (error) {
    const message = String(error?.message ?? error);
    assert(
      message.includes('@maya/assistant-protocol/requestBody'),
      `protocol private subpath smoke failed for an unexpected reason:\n${message}`,
    );
    return;
  }

  throw new Error('@maya/assistant-protocol/requestBody must not be externally importable');
}

async function smokeGuideConsumer({ rootPackage, webPackage }) {
  const consumerRoot = path.join(workspace, '.tmp');
  await mkdir(consumerRoot, { recursive: true });
  const consumerDir = await mkdtemp(path.join(consumerRoot, 'guide-consumer-smoke-'));
  const srcDir = path.join(consumerDir, 'src');

  try {
    await mkdir(srcDir, { recursive: true });

    const devDependencies = rootPackage.devDependencies ?? {};
    const webDependencies = webPackage.dependencies ?? {};
    const webDevDependencies = webPackage.devDependencies ?? {};
    await writeJsonFile(path.join(consumerDir, 'package.json'), {
      name: 'maya-guide-consumer-smoke',
      private: true,
      version: '0.0.0',
      type: 'module',
      scripts: {
        typecheck: 'tsc --noEmit -p tsconfig.json',
        smoke: 'tsc -p tsconfig.runtime.json && node dist/runtime.js',
      },
      dependencies: {
        '@maya/assistant-composition': 'workspace:*',
        '@maya/assistant-ui': 'workspace:*',
        '@maya/claude-workspace': 'workspace:*',
        '@maya/data-lab-module': 'workspace:*',
        react: webDependencies.react ?? '^19.0.0',
        'react-dom': webDependencies['react-dom'] ?? '^19.0.0',
      },
      devDependencies: {
        '@types/react': webDevDependencies['@types/react'] ?? devDependencies['@types/react'],
        '@types/react-dom': webDevDependencies['@types/react-dom'] ?? devDependencies['@types/react-dom'],
        typescript: webDevDependencies.typescript ?? devDependencies.typescript,
      },
    });
    await writeTsConfig(consumerDir, { dom: true });
    await writeJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'), {
      extends: './tsconfig.json',
      compilerOptions: {
        noEmit: false,
        outDir: 'dist',
        rootDir: 'src',
      },
      include: ['src/runtime.tsx'],
    });
    await writeFile(path.join(srcDir, 'vite-env.d.ts'), '/// <reference types="vite/client" />\n');
    const guide = await readFile(happyPathGuidePath, 'utf8');
    await writeFile(path.join(srcDir, 'main.tsx'), extractMarkedGuideCode(guide, 'wcp-023-smoke:main.tsx'));
    await writeFile(path.join(srcDir, 'runtime.tsx'), extractMarkedGuideCode(guide, 'wcp-023-smoke:runtime.tsx'));

    await assertGuideConsumerUsesPublicImports(consumerDir);
    await installWorkspacePrivateConsumer(consumerDir);
    await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.json']);
    await runConsumerTsc(consumerDir, ['-p', 'tsconfig.runtime.json']);
    await run(process.execPath, [path.join(consumerDir, 'dist', 'runtime.js')], { cwd: consumerDir });
    await assertPrivateSubpathsBlocked(consumerDir, srcDir, [
      '@maya/assistant-composition/src/index',
      '@maya/assistant-ui/src/render-runtime',
      '@maya/assistant-ui/dist/render-runtime.js',
      '@maya/data-lab-module/src/index',
      '@maya/data-lab-module/dist/render-pack.js',
      '@maya/claude-workspace/src/runtime',
      '@maya/claude-workspace/dist/runtime.js',
      '@maya/claude-workspace/styles.css',
    ]);

    return {
      compiledMarkedGuideBlocks: true,
      workspacePrivatePackageConsumer: true,
      noSourcePathImports: true,
      noTsconfigPathAliases: true,
      lowLevelCompositionCoverage: true,
      claudeProductKitCoverage: true,
      privateSubpathsBlocked: true,
      typecheck: true,
      runtime: true,
    };
  } finally {
    if (!keepTemp) {
      await rm(consumerDir, { recursive: true, force: true });
    }
  }
}

async function smokeProductKitConsumer({ rootPackage, webPackage }) {
  const consumerRoot = path.join(workspace, '.tmp');
  await mkdir(consumerRoot, { recursive: true });
  const consumerDir = await mkdtemp(path.join(consumerRoot, 'product-kit-consumer-smoke-'));
  const srcDir = path.join(consumerDir, 'src');

  try {
    await mkdir(srcDir, { recursive: true });

    const devDependencies = rootPackage.devDependencies ?? {};
    const webDependencies = webPackage.dependencies ?? {};
    const webDevDependencies = webPackage.devDependencies ?? {};
    await writeJsonFile(path.join(consumerDir, 'package.json'), {
      name: 'maya-product-kit-consumer-smoke',
      private: true,
      version: '0.0.0',
      type: 'module',
      scripts: {
        typecheck: 'tsc --noEmit -p tsconfig.json',
        smoke: 'tsc -p tsconfig.runtime.json && node dist/runtime.js',
      },
      dependencies: {
        '@maya/assistant-composition': 'workspace:*',
        '@maya/assistant-ui': 'workspace:*',
        '@maya/claude-workspace': 'workspace:*',
        '@maya/data-lab-module': 'workspace:*',
        react: webDependencies.react ?? '^19.0.0',
        'react-dom': webDependencies['react-dom'] ?? '^19.0.0',
      },
      devDependencies: {
        '@types/react': webDevDependencies['@types/react'] ?? devDependencies['@types/react'],
        '@types/react-dom': webDevDependencies['@types/react-dom'] ?? devDependencies['@types/react-dom'],
        typescript: webDevDependencies.typescript ?? devDependencies.typescript,
      },
    });
    await writeTsConfig(consumerDir, { dom: true });
    await writeJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'), {
      extends: './tsconfig.json',
      compilerOptions: {
        noEmit: false,
        outDir: 'dist',
        rootDir: 'src',
      },
      include: ['src/runtime.tsx'],
    });
    await writeFile(path.join(srcDir, 'vite-env.d.ts'), '/// <reference types="vite/client" />\n');
    await writeFile(path.join(srcDir, 'main.tsx'), productKitConsumerMainSource());
    await writeFile(path.join(srcDir, 'runtime.tsx'), productKitConsumerRuntimeSource());
    await writeFile(path.join(srcDir, 'nodenext.tsx'), productKitConsumerNodeNextSource());

    await assertProductKitConsumerUsesPublicImports(consumerDir);
    await installWorkspacePrivateConsumer(consumerDir);
    await runConsumerTsc(consumerDir, ['--noEmit', '-p', 'tsconfig.json']);
    await runConsumerTsc(consumerDir, [
      '--ignoreConfig',
      '--noEmit',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--target',
      'ES2022',
      '--jsx',
      'react-jsx',
      'src/nodenext.tsx',
    ]);
    await runConsumerTsc(consumerDir, ['-p', 'tsconfig.runtime.json']);
    await run(process.execPath, [path.join(consumerDir, 'dist', 'runtime.js')], { cwd: consumerDir });
    await assertPrivateSubpathsBlocked(consumerDir, srcDir, [
      '@maya/claude-workspace/src/runtime',
      '@maya/claude-workspace/dist/runtime.js',
      '@maya/claude-workspace/render-pack',
      '@maya/claude-workspace/styles.css',
      '@maya/data-lab-module/src/index',
      '@maya/data-lab-module/src/controller',
      '@maya/data-lab-module/src/surfaces',
      '@maya/data-lab-module/dist/render-pack.js',
    ]);

    return {
      workspacePrivateProductKitConsumer: true,
      packageEntrypointsOnly: true,
      lowLevelRendererCoverage: true,
      productKitBuilderCoverage: true,
      missingRenderPackScenario: true,
      privateSubpathsBlocked: true,
      nodeNextTypecheck: true,
      typecheck: true,
      runtime: true,
    };
  } finally {
    if (!keepTemp) {
      await rm(consumerDir, { recursive: true, force: true });
    }
  }
}

function productKitConsumerMainSource() {
  return [
    "import { AssistantWorkspace, AssistantWorkspaceRouteRenderSurface, type AssistantWorkspaceGroupedProps } from '@maya/assistant-ui/workspace';",
    "import { createReactRenderRuntime } from '@maya/assistant-ui/render-runtime';",
    "import { createClaudeBuiltinRouteRenderPack, createClaudeWorkspaceRouteOnlyPolicy, createClaudeWorkspaceRuntime } from '@maya/claude-workspace';",
    "import { bindDataLabModuleRuntime, createDataLabModule, defineDataLabRuntime } from '@maya/data-lab-module';",
    "import { createDataLabRenderPack, type DataLabController } from '@maya/data-lab-module/render-pack';",
    "import '@maya/assistant-ui/styles.css';",
    "import '@maya/data-lab-module/styles.css';",
    '',
    'export interface ProductKitAppProps {',
    '  readonly workspaceControllers: AssistantWorkspaceGroupedProps;',
    '}',
    '',
    "const instanceId = 'data-lab-prod';",
    "const moduleDeclaration = createDataLabModule({ instanceId, routeBasePath: '/data-lab' });",
    'const moduleRuntime = defineDataLabRuntime({',
    '  instanceId,',
    "  status: 'ready',",
    "  grants: ['data-lab.query'],",
    '  missing: [],',
    '  actions: [],',
    '});',
    'const resolvedModule = bindDataLabModuleRuntime(moduleDeclaration, moduleRuntime);',
    'const dataLabController: DataLabController = {',
    '  instanceId,',
    "  label: 'Data Lab',",
    "  connection: { baseUrlLabel: 'prod', apiKeyConfigured: true, health: 'ready' },",
    "  metrics: { datasetCount: 2, lastRefreshLabel: 'just now' },",
    '  actions: {',
    "    runQuery: ({ query }) => ({ title: 'Smoke query', summary: query, rows: [{ query }] }),",
    '  },',
    '};',
    'const dataLabRenderPack = createDataLabRenderPack({ instanceId, controller: dataLabController });',
    '',
    'export function ProductKitApp({ workspaceControllers }: ProductKitAppProps) {',
    '  const runtime = createClaudeWorkspaceRuntime({',
    '    createRenderRuntime: createReactRenderRuntime,',
    '    modules: [resolvedModule],',
    '    policy: createClaudeWorkspaceRouteOnlyPolicy(),',
    '    renderPacks: [',
    '      createClaudeBuiltinRouteRenderPack({ routeSurface: AssistantWorkspaceRouteRenderSurface }),',
    '      dataLabRenderPack,',
    '    ],',
    "    renderRuntimeOptions: { mode: 'test' },",
    '  });',
    "  if (!runtime.ok || !runtime.composition) throw new Error('Product kit smoke runtime did not compose.');",
    '  return (',
    '    <AssistantWorkspace',
    '      {...workspaceControllers}',
    "      activeRoutePath=\"/data-lab\"",
    '      composition={runtime.composition}',
    '      renderRuntime={runtime.renderRuntime}',
    '    />',
    '  );',
    '}',
    '',
    'void ProductKitApp;',
    '',
  ].join('\n');
}

function productKitConsumerRuntimeSource() {
  return [
    "import { composeWorkspace } from '@maya/assistant-composition';",
    "import { createReactRenderRuntime } from '@maya/assistant-ui/render-runtime';",
    "import { AssistantWorkspaceRouteRenderSurface } from '@maya/assistant-ui/workspace';",
    'import {',
    '  createClaudeBuiltinRouteRenderPack,',
    '  createClaudeWorkspaceRuntime,',
    '  createClaudeWorkspaceRouteOnlyPolicy,',
    "} from '@maya/claude-workspace';",
    "import { bindDataLabModuleRuntime, createDataLabModule, defineDataLabRuntime } from '@maya/data-lab-module';",
    "import { createDataLabRenderPack, type DataLabController } from '@maya/data-lab-module/render-pack';",
    '',
    "const instanceId = 'data-lab-prod';",
    '',
    'const dataLabController: DataLabController = {',
    '  instanceId,',
    "  label: 'Data Lab',",
    "  connection: { baseUrlLabel: 'prod', apiKeyConfigured: true, health: 'ready' },",
    "  metrics: { datasetCount: 2, lastRefreshLabel: 'just now' },",
    '  actions: {',
    "    runQuery: ({ query }) => ({ title: 'Smoke query', summary: query, rows: [{ query }] }),",
    '    openConfiguration: () => undefined,',
    '    retryHealthCheck: () => undefined,',
    '    openIntegration: () => undefined,',
    '  },',
    '};',
    '',
    'const resolvedModule = bindDataLabModuleRuntime(',
    "  createDataLabModule({ instanceId, routeBasePath: '/data-lab' }),",
    '  defineDataLabRuntime({',
    '    instanceId,',
    "    status: 'ready',",
    "    grants: ['data-lab.query'],",
    '    missing: [],',
    '    actions: [],',
    '  }),',
    ');',
    'const dataLabRenderPack = createDataLabRenderPack({ instanceId, controller: dataLabController });',
    'const claudeRouteRenderPack = createClaudeBuiltinRouteRenderPack({ routeSurface: AssistantWorkspaceRouteRenderSurface });',
    'const routeOnlyPolicy = createClaudeWorkspaceRouteOnlyPolicy();',
    '',
    'const lowLevel = composeWorkspace({',
    '  builtins: [],',
    '  modules: [resolvedModule],',
    '});',
    "if (!lowLevel.ok) throw new Error('Low-level composeWorkspace path failed.');",
    'const lowLevelRenderRuntime = createReactRenderRuntime({',
    "  mode: 'test',",
    '  packs: [dataLabRenderPack],',
    '});',
    'const lowLevelCoverage = lowLevelRenderRuntime.validateCoverage(lowLevel.composition);',
    "if (!lowLevelCoverage.ok) throw new Error('Low-level render runtime coverage failed.');",
    '',
    'const workspaceRuntime = createClaudeWorkspaceRuntime({',
    '  createRenderRuntime: createReactRenderRuntime,',
    '  modules: [resolvedModule],',
    '  policy: routeOnlyPolicy,',
    '  renderPacks: [claudeRouteRenderPack, dataLabRenderPack],',
    "  renderRuntimeOptions: { mode: 'test' },",
    '});',
    "if (!workspaceRuntime.ok) throw new Error('Product kit builder did not report ok.');",
    "if (!workspaceRuntime.composition) throw new Error('Product kit builder returned no composition.');",
    "if (!workspaceRuntime.composition.routes.some((route) => route.key === 'data-lab-prod:routes/home' && route.effectivePath === '/data-lab')) {",
    "  throw new Error('Product kit builder composition is missing Data Lab route.');",
    '}',
    "if (!workspaceRuntime.requiredRenderHandles.some((entry) => entry.owner.ownerKind === 'builtin' && entry.owner.ownerId === 'builtin-claude-workspace')) {",
    "  throw new Error('Product kit builder did not require Claude built-in route render handles.');",
    '}',
    "if (!workspaceRuntime.requiredRenderHandles.some((entry) => entry.owner.ownerId === 'data-lab-prod')) {",
    "  throw new Error('Product kit builder did not require Data Lab render handles.');",
    '}',
    '',
    'const missingDataLabPack = createClaudeWorkspaceRuntime({',
    '  createRenderRuntime: createReactRenderRuntime,',
    '  modules: [resolvedModule],',
    '  policy: routeOnlyPolicy,',
    '  renderPacks: [claudeRouteRenderPack],',
    "  renderRuntimeOptions: { mode: 'test' },",
    '});',
    "if (missingDataLabPack.ok) throw new Error('Product kit builder must fail coverage when a module render pack is missing.');",
    "if (!missingDataLabPack.compositionOk || !missingDataLabPack.requiredHandleCoverage) throw new Error('Missing pack scenario must keep composition ok.');",
    "if (missingDataLabPack.requiredHandleCoverage.ok) throw new Error('Missing pack coverage must not be ok.');",
    "if (!missingDataLabPack.requiredHandleCoverage.missing.some((entry) => entry.owner.ownerId === 'data-lab-prod')) {",
    "  throw new Error('Missing pack coverage did not report Data Lab handles.');",
    '}',
    "if (!missingDataLabPack.diagnostics.some((diagnostic) => diagnostic.code === 'WCP-HANDLE-001')) {",
    "  throw new Error('Missing pack scenario did not emit WCP-HANDLE-001.');",
    '}',
    '',
    'console.log(JSON.stringify({',
    '  ok: true,',
    '  lowLevelHandles: lowLevelCoverage.checked.length,',
    '  productKitHandles: workspaceRuntime.requiredRenderHandles.length,',
    '  missingHandles: missingDataLabPack.requiredHandleCoverage.missing.length,',
    '}));',
    '',
  ].join('\n');
}

function productKitConsumerNodeNextSource() {
  return [
    "import { composeWorkspace } from '@maya/assistant-composition';",
    "import { createReactRenderRuntime } from '@maya/assistant-ui/render-runtime';",
    "import { AssistantWorkspace } from '@maya/assistant-ui/workspace';",
    "import { claudeWorkspaceBuiltins, createClaudeWorkspaceRuntime } from '@maya/claude-workspace';",
    "import { createDataLabModule } from '@maya/data-lab-module';",
    "import { createDataLabRenderPack } from '@maya/data-lab-module/render-pack';",
    '',
    'void composeWorkspace;',
    'void createReactRenderRuntime;',
    'void AssistantWorkspace;',
    'void claudeWorkspaceBuiltins;',
    'void createClaudeWorkspaceRuntime;',
    'void createDataLabModule;',
    'void createDataLabRenderPack;',
    '',
  ].join('\n');
}

async function assertProductKitConsumerUsesPublicImports(consumerDir) {
  const tsconfig = await readJsonFile(path.join(consumerDir, 'tsconfig.json'));
  const runtimeTsconfig = await readJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'));
  for (const [name, config] of [['tsconfig.json', tsconfig], ['tsconfig.runtime.json', runtimeTsconfig]]) {
    const compilerOptions = config.compilerOptions ?? {};
    assert(!('paths' in compilerOptions), `${name} must not define paths for the product-kit consumer`);
    assert(!('rootDirs' in compilerOptions), `${name} must not define rootDirs for the product-kit consumer`);
    assert(JSON.stringify(config.include ?? []) === JSON.stringify(name === 'tsconfig.json' ? ['src'] : ['src/runtime.tsx']), `${name} must include only product-kit consumer source files`);
  }

  await assertConsumerUsesOnlyExportedPackageEntries(consumerDir, [
    '@maya/assistant-composition',
    '@maya/assistant-ui',
    '@maya/claude-workspace',
    '@maya/data-lab-module',
  ]);
}

async function installWorkspacePrivateConsumer(consumerDir) {
  await prepareWorkspacePrivateConsumerPackages(consumerDir);
  await writeFile(path.join(consumerDir, 'pnpm-workspace.yaml'), [
    'packages:',
    '  - "."',
    '  - "workspace-packages/*"',
    '',
  ].join('\n'));
  await runPnpm(['install', '--ignore-scripts', '--no-frozen-lockfile', '--lockfile-dir', consumerDir], { cwd: consumerDir });
}

async function prepareWorkspacePrivateConsumerPackages(consumerDir) {
  const packageRoot = path.join(consumerDir, 'workspace-packages');
  await mkdir(packageRoot, { recursive: true });
  for (const packageName of [
    '@maya/assistant-composition',
    '@maya/assistant-ui',
    '@maya/claude-workspace',
    '@maya/data-lab-module',
  ]) {
    const registryPackage = packageByName(packageName);
    assert(registryPackage, `${packageName} must be listed in the workspace package registry`);
    const sourceDir = path.join(workspace, registryPackage.root);
    const targetDir = path.join(packageRoot, packageName.replace(/^@/, '').replaceAll('/', '-'));
    await mkdir(targetDir, { recursive: true });
    await cp(path.join(sourceDir, 'package.json'), path.join(targetDir, 'package.json'));
    await cp(path.join(sourceDir, 'dist'), path.join(targetDir, 'dist'), { recursive: true });
    await cp(path.join(sourceDir, 'LICENSE'), path.join(targetDir, 'LICENSE')).catch(() => undefined);
  }
}

async function assertGuideConsumerUsesPublicImports(consumerDir) {
  const tsconfig = await readJsonFile(path.join(consumerDir, 'tsconfig.json'));
  const runtimeTsconfig = await readJsonFile(path.join(consumerDir, 'tsconfig.runtime.json'));
  for (const [name, config] of [['tsconfig.json', tsconfig], ['tsconfig.runtime.json', runtimeTsconfig]]) {
    const compilerOptions = config.compilerOptions ?? {};
    assert(!('paths' in compilerOptions), `${name} must not define paths for the guide consumer`);
    assert(!('rootDirs' in compilerOptions), `${name} must not define rootDirs for the guide consumer`);
    assert(JSON.stringify(config.include ?? []) === JSON.stringify(name === 'tsconfig.json' ? ['src'] : ['src/runtime.tsx']), `${name} must include only guide consumer source files`);
  }

  const sourceFiles = await listSourceFiles(path.join(consumerDir, 'src'));
  const forbiddenImportPatterns = [
    /\.\.\/projects\//,
    /\/projects\//,
    /\\projects\\/,
    /@maya\/assistant-composition\/(?:src|dist)\//,
    /@maya\/assistant-ui\/(?:src|dist)\//,
    /@maya\/claude-workspace\/(?:src|dist)\//,
    /@maya\/data-lab-module\/(?:src|dist)\//,
    /claude-ui\/src/,
    /assistant-composition\/src/,
    /claude-workspace\/src/,
    /data-lab-module\/src/,
  ];

  for (const filePath of sourceFiles) {
    const source = await readFile(filePath, 'utf8');
    const relativePath = relativeToWorkspace(filePath);
    for (const pattern of forbiddenImportPatterns) {
      assert(!pattern.test(source), `${relativePath} must not import workspace source or dist paths (${pattern})`);
    }
    for (const packageName of ['@maya/assistant-composition', '@maya/assistant-ui', '@maya/claude-workspace', '@maya/data-lab-module']) {
      assert(
        packageSpecifiersInSource(source, packageName).every((specifier) => !specifier.includes('/src') && !specifier.includes('/dist')),
        `${relativePath} must import only public package entries for ${packageName}`,
      );
    }
  }

  await assertConsumerUsesOnlyExportedPackageEntries(consumerDir, [
    '@maya/assistant-composition',
    '@maya/assistant-ui',
    '@maya/claude-workspace',
    '@maya/data-lab-module',
  ]);
}

async function assertConsumerUsesOnlyExportedPackageEntries(consumerDir, packageNames) {
  const sourceFiles = await listSourceFiles(path.join(consumerDir, 'src'));
  const manifest = await readJsonFile(path.join(consumerDir, 'package.json'));
  const declaredDependencies = new Set(Object.keys(manifest.dependencies ?? {}));
  for (const packageName of packageNames) {
    assert(declaredDependencies.has(packageName), `${manifest.name} must declare ${packageName} in dependencies`);
  }
  const allowedByPackage = new Map();
  for (const packageName of packageNames) {
    allowedByPackage.set(packageName, await exportedPackageSpecifiers(packageName));
  }
  const forbiddenImportPatterns = [
    /\.\.\/projects\//,
    /\/projects\//,
    /\\projects\\/,
    /@maya\/(?:assistant-composition|assistant-ui|claude-workspace|data-lab-module)\/(?:src|dist)\//,
    /claude-ui\/src/,
    /assistant-composition\/src/,
    /claude-workspace\/src/,
    /data-lab-module\/src/,
  ];

  for (const filePath of sourceFiles) {
    const source = await readFile(filePath, 'utf8');
    const relativePath = relativeToWorkspace(filePath);
    assert(!/\bimport\s*\(/.test(source), `${relativePath} must not use dynamic import in consumer smoke`);
    assert(!/\bfrom\s+['"]https?:\/\//.test(source), `${relativePath} must not import remote code`);
    assert(!/\bimport\s+['"]https?:\/\//.test(source), `${relativePath} must not import remote code`);
    assert(!/globalThis\.__MAYA_RENDER_PACKS__/.test(source), `${relativePath} must not use a global render-pack registry`);
    assert(!/\bregister(?:Module|RenderPack)\s*\(/.test(source), `${relativePath} must not rely on import-time registration`);
    for (const pattern of forbiddenImportPatterns) {
      assert(!pattern.test(source), `${relativePath} must not import workspace source or dist paths (${pattern})`);
    }
    for (const specifier of importSpecifiersInSource(source).filter((value) => value.startsWith('@maya/'))) {
      const packageName = packageNameFromSpecifier(specifier);
      assert(
        packageNames.includes(packageName),
        `${relativePath} imports ${specifier}, but this consumer only allows ${packageNames.join(', ')}`,
      );
      assert(
        declaredDependencies.has(packageName),
        `${relativePath} imports ${specifier}, but ${manifest.name} does not declare ${packageName} in dependencies`,
      );
    }
    for (const packageName of packageNames) {
      const allowed = allowedByPackage.get(packageName);
      for (const specifier of packageSpecifiersInSource(source, packageName)) {
        assert(
          allowed.has(specifier),
          `${relativePath} imports ${specifier}, but ${packageName} exports only ${[...allowed].sort().join(', ')}`,
        );
      }
    }
  }
}

async function exportedPackageSpecifiers(packageName) {
  const registryPackage = packageByName(packageName);
  assert(registryPackage, `${packageName} must be listed in the workspace package registry`);
  const manifest = await readJsonFile(path.join(workspace, registryPackage.root, 'package.json'));
  assert(manifest.name === packageName, `${registryPackage.root}/package.json must declare ${packageName}`);
  return new Set(Object.keys(manifest.exports ?? {}).map((exportKey) => (
    exportKey === '.' ? packageName : `${packageName}/${exportKey.replace(/^\.\//, '')}`
  )));
}

function importSpecifiersInSource(source) {
  const specifiers = [];
  const pattern = /\b(?:import|export)\s+(?:[^'"()]*?\s+from\s*)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let match;
  while ((match = pattern.exec(source))) specifiers.push(match[1] ?? match[2]);
  return specifiers;
}

function packageNameFromSpecifier(specifier) {
  const parts = specifier.split('/');
  if (specifier.startsWith('@')) return `${parts[0]}/${parts[1]}`;
  return parts[0];
}

function extractMarkedGuideCode(markdown, marker) {
  const markerText = `<!-- ${marker} -->`;
  const markerIndex = markdown.indexOf(markerText);
  assert(markerIndex >= 0, `Guide is missing marker ${markerText}`);
  assert(
    markdown.indexOf(markerText, markerIndex + markerText.length) === -1,
    `Guide marker ${markerText} must be unique`,
  );

  const afterMarker = markdown.slice(markerIndex + markerText.length);
  const match = afterMarker.match(/```(?:ts|tsx)\r?\n([\s\S]*?)\r?\n```/);
  assert(match, `Guide marker ${markerText} must be followed by a ts/tsx fenced code block`);
  return `${match[1].trimEnd()}\n`;
}

async function assertPrivateSubpathsBlocked(consumerDir, srcDir, forbiddenSubpaths) {
  await assertPackageSubpathsAreNotExported(forbiddenSubpaths);
  for (const [index, specifier] of forbiddenSubpaths.entries()) {
    const fileName = `forbidden-private-subpath-${index}.ts`;
    await writeFile(path.join(srcDir, fileName), `import '${specifier}';\n`);

    try {
      await runConsumerTsc(
        consumerDir,
        [
          '--ignoreConfig',
          '--noEmit',
          '--module',
          'NodeNext',
          '--moduleResolution',
          'NodeNext',
          '--target',
          'ES2022',
          '--jsx',
          'react-jsx',
          `src/${fileName}`,
        ],
      );
    } catch (error) {
      const message = String(error?.message ?? error);
      assert(
        message.includes(specifier),
        `private subpath smoke failed unexpectedly for ${specifier}:\n${message}`,
      );
      continue;
    }

    throw new Error(`${specifier} must not be externally importable`);
  }
}

async function assertPackageSubpathsAreNotExported(specifiers) {
  for (const specifier of specifiers) {
    const { packageName, exportKey } = packageSubpathFromSpecifier(specifier);
    const registryPackage = packageByName(packageName);
    assert(registryPackage, `${specifier} refers to a package outside the workspace package registry`);
    const manifest = await readJsonFile(path.join(workspace, registryPackage.root, 'package.json'));
    const exportedKeys = new Set(Object.keys(manifest.exports ?? {}));
    assert(!exportedKeys.has(exportKey), `${specifier} must not be exported by ${packageName}`);
  }
}

function packageSubpathFromSpecifier(specifier) {
  const parts = specifier.split('/');
  const packageName = specifier.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
  const rest = parts.slice(specifier.startsWith('@') ? 2 : 1);
  return {
    packageName,
    exportKey: rest.length === 0 ? '.' : `./${rest.join('/')}`,
  };
}

async function writeTsConsumerFiles(consumerDir, srcDir, mainSourceLines, options = {}) {
  await writeTsConfig(consumerDir, { dom: true });
  await writeFile(path.join(consumerDir, 'index.html'), '<div id="root"></div><script type="module" src="/src/main.tsx"></script>\n');
  await writeFile(path.join(consumerDir, 'vite.config.ts'), [
    "import { defineConfig } from 'vite';",
    "import react from '@vitejs/plugin-react';",
    '',
    'export default defineConfig({',
    '  plugins: [react()],',
    ...(options.externalMermaid ? [
      "  build: {",
      "    rollupOptions: {",
      "      external: ['mermaid'],",
      "    },",
      "  },",
    ] : []),
    '});',
    '',
  ].join('\n'));
  await writeFile(path.join(srcDir, 'vite-env.d.ts'), '/// <reference types="vite/client" />\n');
  await writeFile(path.join(srcDir, 'main.tsx'), mainSourceLines.join('\n'));
}

async function writeTsConfig(consumerDir, { dom }) {
  await writeJsonFile(path.join(consumerDir, 'tsconfig.json'), {
    compilerOptions: {
      target: 'ES2022',
      useDefineForClassFields: true,
      lib: dom ? ['DOM', 'DOM.Iterable', 'ES2022'] : ['ES2022'],
      allowJs: false,
      skipLibCheck: false,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      strict: true,
      forceConsistentCasingInFileNames: true,
      module: 'ESNext',
      moduleResolution: 'Bundler',
      isolatedModules: true,
      noEmit: true,
      jsx: dom ? 'react-jsx' : undefined,
    },
    include: ['src'],
  });
}
function collectExportTargets(exportValue) {
  if (typeof exportValue === 'string') return [exportValue];
  if (!exportValue || typeof exportValue !== 'object') return [];
  return Object.values(exportValue).flatMap(collectExportTargets);
}

async function readJsonFile(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function parsePnpmPackJson(stdout, packageDir) {
  const trimmed = stdout.trim();
  for (let index = trimmed.indexOf('{'); index >= 0; index = trimmed.indexOf('{', index + 1)) {
    try {
      const parsed = JSON.parse(trimmed.slice(index));
      if (Array.isArray(parsed)) {
        const firstPack = parsed.find((item) => item && typeof item.filename === 'string');
        if (firstPack) return firstPack;
      }
      if (parsed && typeof parsed.filename === 'string') return parsed;
    } catch {
      continue;
    }
  }
  throw new Error(`Could not parse pnpm pack --json output for ${packageDir}:\n${trimmed}`);
}

async function writeJsonFile(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function hasCssImport(source, specifier) {
  return new RegExp(`import\\s+['"]${escapeRegExp(specifier)}['"];`).test(source);
}

function hasPackageImport(source, specifier) {
  const escaped = escapeRegExp(specifier);
  return new RegExp(`\\b(?:import|export)\\s+(?:[^'"()]*?\\s+from\\s*)?['"]${escaped}['"]`).test(source)
    || new RegExp(`\\bimport\\s*\\(\\s*['"]${escaped}['"]\\s*\\)`).test(source);
}

function packageSpecifiersInSource(source, packageName) {
  const specifiers = [];
  const escaped = escapeRegExp(packageName);
  const pattern = new RegExp(`\\b(?:import|export)\\s+(?:[^'"()]*?\\s+from\\s*)?['"](${escaped}(?:/[^'"]+)?)['"]|\\bimport\\s*\\(\\s*['"](${escaped}(?:/[^'"]+)?)['"]\\s*\\)`, 'g');
  let match;
  while ((match = pattern.exec(source))) specifiers.push(match[1] ?? match[2]);
  return specifiers;
}

function normalizePackedPath(filePath) {
  return filePath.replaceAll('\\', '/');
}

function pathToPackageSpecifier(filePath, fromDir) {
  return normalizePackedPath(path.relative(fromDir, filePath));
}

function runPnpm(args, options) {
  if (process.platform === 'win32') return run(process.execPath, [pnpmCliPath, ...args], options);
  return run('pnpm', args, options);
}

function runConsumerTsc(consumerDir, args) {
  return runNodePackageBin(consumerDir, 'typescript', ['bin', 'tsc'], args);
}

function runConsumerVite(consumerDir, args) {
  return runNodePackageBin(consumerDir, 'vite', ['bin', 'vite.js'], args);
}

function runWorkspaceTsc(args) {
  return run(process.execPath, [path.join(workspace, 'node_modules', 'typescript', 'bin', 'tsc'), ...args], { cwd: workspace });
}

function runNodePackageBin(consumerDir, packageName, binPathParts, args) {
  return run(process.execPath, [path.join(consumerDir, 'node_modules', packageName, ...binPathParts), ...args], { cwd: consumerDir });
}

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      ...options,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      reject(new Error([
        `${command} ${args.join(' ')} failed with exit code ${code}`,
        stdout.trim(),
        stderr.trim(),
      ].filter(Boolean).join('\n')));
    });
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
