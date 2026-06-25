import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webSrcDir = path.join(workspace, 'projects', 'web', 'src');
const webTsconfigPath = path.join(workspace, 'projects', 'web', 'tsconfig.json');
const webMainPath = path.join(workspace, 'projects', 'web', 'src', 'main.tsx');
const uiPackageDir = path.join(workspace, 'projects', 'claude-ui');
const protocolPackageDir = path.join(workspace, 'projects', 'claude-protocol');
const webPackagePath = path.join(workspace, 'projects', 'web', 'package.json');
const rootPackagePath = path.join(workspace, 'package.json');
const pnpmCliPath = path.join(path.dirname(process.execPath), 'node_modules', 'pnpm', 'bin', 'pnpm.cjs');
const tarCommand = process.platform === 'win32' ? 'tar.exe' : 'tar';
const keepTemp = process.argv.includes('--keep-temp') || process.env.MAYA_CONSUMER_SMOKE_KEEP_TEMP === '1';
const skipInstall = process.argv.includes('--skip-install') || process.env.MAYA_CONSUMER_SMOKE_SKIP_INSTALL === '1';
const packOnly = process.argv.includes('--pack-only');
const packageFilter = valueAfterArg('--package');
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'maya-consumer-smoke-'));

try {
  const packDir = path.join(tempRoot, 'packs');
  const packs = {};

  if (!packageFilter || packageFilter === '@maya/assistant-protocol') {
    packs.protocol = await packWorkspacePackage(protocolPackageDir, packDir);
    const protocolManifest = await readPackedManifest(packs.protocol.filename);
    checkPackedProtocol(packs.protocol, protocolManifest);
  }

  if (!packageFilter || packageFilter === '@maya/assistant-ui') {
    packs.ui = await packWorkspacePackage(uiPackageDir, packDir);
    const uiManifest = await readPackedManifest(packs.ui.filename);
    await checkPackedUi(packs.ui, uiManifest);
  }

  if (packageFilter && !packs.protocol && !packs.ui) {
    throw new Error(`Unsupported --package value: ${packageFilter}`);
  }

  let consumer = null;
  let protocolConsumer = null;
  if (!packOnly) {
    assert(packs.protocol && packs.ui, 'Full consumer smoke requires both protocol and UI tarballs.');
    const [rootPackage, webPackage] = await Promise.all([readJsonFile(rootPackagePath), readJsonFile(webPackagePath)]);
    await checkWebConsumerSource();

    if (!skipInstall) {
      consumer = await smokeUiConsumer({
        uiTarball: packs.ui.filename,
        protocolTarball: packs.protocol.filename,
        rootPackage,
        webPackage,
      });
      protocolConsumer = await smokeProtocolConsumer({
        protocolTarball: packs.protocol.filename,
        rootPackage,
      });
    }
  }

  const checks = {};
  if (!packOnly) {
    Object.assign(checks, {
      webTsconfigNoClaudeUiSourcePaths: true,
      webSourceNoClaudeUiSourceImports: true,
      webSourceUsesUiSubentries: true,
      webImportsPackageGlobalCss: true,
      webImportsPackageStylesCss: true,
    });
  }
  if (packs.protocol) {
    Object.assign(checks, {
      packedProtocolExports: ['.', './auth', './package.json'],
      packedProtocolNoSourceFiles: true,
      packedProtocolNoWorkspaceSpecs: true,
    });
  }
  if (packs.ui) {
    Object.assign(checks, {
      packedUiExports: ['.', './auth', './workspace', './routes', './global.css', './styles.css', './tokens.css', './tokens', './package.json'],
      packedUiSubentriesIsolated: true,
      packedUiNoSourceFiles: true,
      packedUiNoSourceMaps: true,
      packedUiNoWorkspaceSpecs: true,
      packedUiCssScoped: true,
      packedUiFontAsset: true,
      packedUiThemeableCssTokens: true,
    });
  }
  if (!packOnly) {
    Object.assign(checks, {
      tempUiConsumerInstallBuild: skipInstall ? 'skipped' : consumer,
      tempProtocolConsumerInstallTypecheck: skipInstall ? 'skipped' : protocolConsumer,
    });
  }

  console.log(JSON.stringify({
    ok: true,
    tempRoot: keepTemp ? tempRoot : undefined,
    checks,
    tarballs: Object.fromEntries(
      Object.entries(packs).map(([name, pack]) => [name, path.basename(pack.filename)]),
    ),
  }, null, 2));
} finally {
  if (!keepTemp) {
    await rm(tempRoot, { recursive: true, force: true });
  }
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
    assert(!hasPackageImport(source, '@maya/assistant-ui'), `${relativePath} must import @maya/assistant-ui through public subentries`);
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

function checkPackedProtocol(packSummary, manifest) {
  checkNoWorkspaceSpecs(manifest, '@maya/assistant-protocol');
  checkPackedExports(packSummary, manifest, '@maya/assistant-protocol', ['.', './auth', './package.json']);
  checkPackedFiles(packSummary, '@maya/assistant-protocol', [
    'dist/auth.d.ts',
    'dist/auth.js',
    'dist/index.d.ts',
    'dist/index.js',
    'dist/requestBody.d.ts',
    'dist/requestBody.js',
    'package.json',
  ]);
  checkNoSourcePayload(packSummary, '@maya/assistant-protocol');
}

async function checkPackedUi(packSummary, manifest) {
  checkNoWorkspaceSpecs(manifest, '@maya/assistant-ui');
  assert(manifest.dependencies?.['@maya/assistant-protocol'] && manifest.dependencies['@maya/assistant-protocol'] !== 'workspace:*', '@maya/assistant-ui tarball must publish an installable @maya/assistant-protocol dependency');
  checkPackedExports(packSummary, manifest, '@maya/assistant-ui', ['.', './auth', './workspace', './routes', './global.css', './styles.css', './tokens.css', './tokens', './package.json']);
  checkPackedFiles(packSummary, '@maya/assistant-ui', [
    'dist/styles.css',
    'dist/global.css',
    'dist/tokens.css',
    'dist/assets/fonts/c0f671921-BBxv-EyX.woff2',
    'dist/auth.d.ts',
    'dist/auth.js',
    'dist/index.d.ts',
    'dist/index.js',
    'dist/routes.d.ts',
    'dist/routes.js',
    'dist/workspace.d.ts',
    'dist/workspace.js',
    'package.json',
  ]);
  checkNoSourcePayload(packSummary, '@maya/assistant-ui');
  await checkPackedUiCss(packSummary);
  await checkPackedUiSubentries(packSummary);
}

function checkPackedFiles(packSummary, packageName, requiredFiles) {
  const packedFiles = new Set(packSummary.files.map((file) => normalizePackedPath(file.path)));
  for (const requiredFile of requiredFiles) {
    assert(packedFiles.has(requiredFile), `${packageName} tarball is missing ${requiredFile}`);
  }
}

function checkNoSourcePayload(packSummary, packageName) {
  const packedFiles = packSummary.files.map((file) => normalizePackedPath(file.path));
  assert(!packedFiles.some((file) => file.startsWith('src/')), `${packageName} tarball must not include src/*`);
  assert(!packedFiles.some((file) => file.endsWith('.map')), `${packageName} tarball must not include source maps`);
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
  const stylesCss = await readPackedFile(packSummary.filename, 'dist/styles.css');
  const globalCss = await readPackedFile(packSummary.filename, 'dist/global.css');
  const tokensCss = await readPackedFile(packSummary.filename, 'dist/tokens.css');
  const tokenThemeJs = await readPackedFile(packSummary.filename, 'dist/tokens/theme.js');
  const { tokens } = await import(`data:text/javascript;base64,${Buffer.from(tokenThemeJs).toString('base64')}`);
  assert(!/url\((["']?)\/fonts\//.test(stylesCss), 'dist/styles.css must not use absolute /fonts/ URLs');
  assert(!/(^|\n)\s*body\s*[{,]/.test(stylesCss), 'dist/styles.css must not include a global body selector');
  assert(!/(^|\n)\s*button\s*[{,]/.test(stylesCss), 'dist/styles.css must not include a global button selector');
  assert(!/(^|\n)\s*:root\s*{/.test(stylesCss), 'dist/styles.css must not publish global :root token selectors');
  assert(!/(^|\n)\s*\.aui-(?!root\b)/.test(stylesCss), 'dist/styles.css selectors must be scoped under .aui-root');
  assert(stylesCss.includes('.aui-root {'), 'dist/styles.css must include generated .aui-root token variables');
  assert(stylesCss.includes('.aui-root[data-theme="dark"]'), 'dist/styles.css must include generated dark theme variables');
  assert(stylesCss.includes('.aui-root[data-color-theme="buttery"]'), 'dist/styles.css must include generated color theme variables');
  assert(stylesCss.includes('.aui-root[data-high-contrast-dark="true"][data-resolved-theme="dark"]'), 'dist/styles.css must include generated high-contrast dark variables');
  assert(
    /(?:color|background):\s*var\(--aui-color-accent(?:-text)?\)/.test(stylesCss),
    'dist/styles.css must consume generated accent variables, not only declare them',
  );
  assertThemeableCssUsesTokens(stylesCss);
  assert(stylesCss.includes('.aui-root.aui-auth-page'), 'dist/styles.css must style the AuthEntry root element');
  assert(stylesCss.includes('.aui-root.aui-workspace'), 'dist/styles.css must style the AssistantWorkspace root element');
  assert(stylesCss.includes('.aui-root.aui-shared-page'), 'dist/styles.css must style the shared chat root element');
  assert(tokensCss.includes('.aui-root {'), 'dist/tokens.css must expose .aui-root variables');
  assert(tokensCss.includes('.aui-root[data-theme="dark"]'), 'dist/tokens.css must expose dark theme variables');
  assert(tokensCss.includes('.aui-root[data-color-theme="buttery"]'), 'dist/tokens.css must expose color theme variables');
  assert(tokensCss.includes('.aui-root[data-high-contrast-dark="true"][data-resolved-theme="dark"]'), 'dist/tokens.css must expose high-contrast dark variables');
  assert(!/(^|\n)\s*:root\s*{/.test(tokensCss), 'dist/tokens.css must not publish global :root token selectors');
  for (const [name, value] of generatedTokenAssertions(tokens)) {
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
  const routesGraph = await collectPackedJsGraph(packSummary, 'dist/routes.js');
  const tokensGraph = await collectPackedJsGraph(packSummary, 'dist/tokens/theme.js');
  const workspaceGraph = await collectPackedJsGraph(packSummary, 'dist/workspace.js');

  assertGraphClean(authGraph, '@maya/assistant-ui/auth', [
    /AssistantWorkspace/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);
  assertGraphClean(routesGraph, '@maya/assistant-ui/routes', [
    /AssistantWorkspace/,
    /AuthEntry/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);
  assertGraphClean(tokensGraph, '@maya/assistant-ui/tokens', [
    /AssistantWorkspace/,
    /AuthEntry/,
    /workspaceRoutes/,
    /@maya\/assistant-protocol/,
    /mermaid/,
  ]);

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
      if (nextPath.endsWith('.js') && packedFiles.has(nextPath)) stack.push(nextPath);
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

function generatedTokenAssertions(tokens) {
  const light = tokens.theme?.light ?? tokens;
  const dark = tokens.theme?.dark;
  const assertions = flattenTokens({
    color: tokens.color,
    font: tokens.font,
    radius: tokens.radius,
    shadow: tokens.shadow,
    sidebar: light.sidebar,
  });

  if (dark) {
    assertions.push(
      ...flattenTokens({
        color: dark.color,
        font: tokens.font,
        radius: tokens.radius,
        shadow: dark.shadow,
        sidebar: dark.sidebar,
      }),
    );
  }

  if (tokens.colorTheme) {
    for (const themeTokens of Object.values(tokens.colorTheme)) {
      assertions.push(...flattenTokens({ color: themeTokens }));
    }
  }

  if (tokens.highContrastDark) {
    assertions.push(...flattenTokens(tokens.highContrastDark));
  }

  return assertions;
}

function flattenTokens(value, pathParts = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [[`--aui-${pathParts.map(kebabCase).join('-')}`, String(value)]];
  }

  return Object.entries(value).flatMap(([key, child]) => flattenTokens(child, [...pathParts, key]));
}

function kebabCase(value) {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^-/, '');
}

async function smokeUiConsumer({ uiTarball, protocolTarball, rootPackage, webPackage }) {
  const consumerDir = path.join(tempRoot, 'ui-consumer');
  const srcDir = path.join(consumerDir, 'src');
  await mkdir(srcDir, { recursive: true });

  const devDependencies = rootPackage.devDependencies ?? {};
  const webDependencies = webPackage.dependencies ?? {};
  const webDevDependencies = webPackage.devDependencies ?? {};
  const protocolDependency = `file:${pathToPackageSpecifier(protocolTarball, consumerDir)}`;
  const uiDependency = `file:${pathToPackageSpecifier(uiTarball, consumerDir)}`;
  await writeJsonFile(path.join(consumerDir, 'package.json'), {
    name: 'maya-ui-consumer-smoke',
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      build: 'tsc --noEmit -p tsconfig.json && vite build',
    },
    dependencies: {
      '@maya/assistant-ui': uiDependency,
      react: webDependencies.react,
      'react-dom': webDependencies['react-dom'],
    },
    devDependencies: {
      '@types/react': webDevDependencies['@types/react'] ?? devDependencies['@types/react'],
      '@types/react-dom': webDevDependencies['@types/react-dom'] ?? devDependencies['@types/react-dom'],
      '@vitejs/plugin-react': webDevDependencies['@vitejs/plugin-react'] ?? devDependencies['@vitejs/plugin-react'],
      typescript: webDevDependencies.typescript ?? devDependencies.typescript,
      vite: webDevDependencies.vite ?? devDependencies.vite,
    },
    pnpm: {
      overrides: {
        '@maya/assistant-protocol': protocolDependency,
      },
    },
  });
  await writeTsConsumerFiles(consumerDir, srcDir, [
    "import '@maya/assistant-ui/global.css';",
    "import '@maya/assistant-ui/tokens.css';",
    "import '@maya/assistant-ui/styles.css';",
    'import type {',
    '  AssistantWorkspaceArtifactsController,',
    '  AssistantWorkspaceChatController,',
    '  AssistantWorkspaceComponentProps,',
    '  AssistantWorkspaceDirectoryController,',
    '  AssistantWorkspaceGroupedProps,',
    '  AssistantWorkspaceProps,',
    '  AssistantWorkspaceProjectsController,',
    '  AssistantWorkspaceSettingsController,',
    '  AssistantWorkspaceShellController,',
    '  ComposerProps,',
    '  DialogProps,',
    '  MaybePromise,',
    '  MenuProps,',
    '  Nullable,',
    '  RouteListProps,',
    '  SettingsDialogProps,',
    '  TranscriptProps,',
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
    '  WorkspaceSkill,',
    '  WorkspaceSkillCreateInput,',
    "} from '@maya/assistant-ui';",
    "import { AssistantSharedChatPage, AssistantWorkspace, AuthEntry, Composer, Dialog, Menu, RouteList, SettingsDialog, Transcript, workspaceHrefForRoute } from '@maya/assistant-ui';",
    "import { AuthEntry as AuthEntrySubentry, type AuthEntryProps } from '@maya/assistant-ui/auth';",
    "import { AssistantWorkspace as AssistantWorkspaceSubentry, type AssistantWorkspaceProps as AssistantWorkspacePropsSubentry } from '@maya/assistant-ui/workspace';",
    "import { workspaceHrefForRoute as workspaceHrefForRouteSubentry, type WorkspaceRoute as WorkspaceRouteSubentry } from '@maya/assistant-ui/routes';",
    "import { tokens } from '@maya/assistant-ui/tokens';",
    '',
    "const tokenCanvas: string = tokens.color.canvas;",
    'const maybe: MaybePromise<void> = undefined;',
    'const nullable: Nullable<string> = null;',
    "const attachmentEncoding: WorkspaceAttachmentEncoding = 'text';",
    "const authProps: AuthEntryProps = { email: '', onEmailChange: () => {}, onContinueEmail: () => {} };",
    'const subentryProps = null as unknown as AssistantWorkspacePropsSubentry;',
    "const subentryRoute: WorkspaceRouteSubentry = 'new';",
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
    '  sidebarOpen: true,',
    '  capabilities: { streaming: true, attachments: true, artifacts: true, webSearch: true, connectors: true, skills: true, sharedChats: true, code: true, design: true },',
    '  isWorkspaceLoading: false,',
    "  searchQuery: '',",
    '  selectedRouteItemIds: [],',
    '  onRouteChange: () => {},',
    '  onSidebarOpenChange: () => {},',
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
    'const componentProps: AssistantWorkspaceComponentProps = groupedProps;',
    'const flatProps = { ...shell, ...chat, ...projects, ...settings, ...artifacts, ...directory } satisfies AssistantWorkspaceProps;',
    '',
    "const composerProps: ComposerProps = { value: '', onChange: () => {}, onSubmit: () => {} };",
    'const transcriptProps: TranscriptProps = { messages: [] };',
    "const dialogProps: DialogProps = { ariaLabel: 'Dialog', children: 'Content' };",
    "const menuProps: MenuProps = { ariaLabel: 'Menu', children: 'Content' };",
    "const routeListProps: RouteListProps = { items: [listItem], onItemSelect: () => {} };",
    'const settingsDialogProps: SettingsDialogProps = {',
    '  accountSessions: [],',
    "  activeSection: 'general',",
    '  connectors: [connector],',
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
    'void flatProps;',
    'void groupedProps;',
    'void componentProps;',
    'void composerProps;',
    'void transcriptProps;',
    'void dialogProps;',
    'void menuProps;',
    'void routeListProps;',
    'void settingsDialogProps;',
    'void authProps;',
    'void subentryProps;',
    'void subentryRoute;',
    'void maybe;',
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
    "document.querySelector('#root')!.textContent = `${typeof AuthEntry}:${typeof AuthEntrySubentry}:${workspaceHrefForRoute('new')}:${workspaceHrefForRouteSubentry('new')}`;",
    '',
  ]);
  await writeFile(path.join(srcDir, 'nodenext.ts'), [
    "import { tokens } from '@maya/assistant-ui/tokens';",
    "import type { AssistantWorkspaceProps, WorkspaceSettingsSummary } from '@maya/assistant-ui';",
    "import type { AuthEntryProps } from '@maya/assistant-ui/auth';",
    "import type { AssistantWorkspaceProps as AssistantWorkspacePropsSubentry } from '@maya/assistant-ui/workspace';",
    "import { workspaceHrefForRoute, type WorkspaceRoute } from '@maya/assistant-ui/routes';",
    '',
    "const theme: WorkspaceSettingsSummary['theme'] = 'system';",
    'const props = null as unknown as AssistantWorkspaceProps;',
    'const subentryProps = null as unknown as AssistantWorkspacePropsSubentry;',
    "const authProps: AuthEntryProps = { email: '', onEmailChange: () => {}, onContinueEmail: () => {} };",
    "const route: WorkspaceRoute = 'new';",
    'const canvas: string = tokens.color.canvas;',
    'const href: string = workspaceHrefForRoute(route);',
    'void theme;',
    'void props;',
    'void subentryProps;',
    'void authProps;',
    'void href;',
    'void canvas;',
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
  await runPnpm(['exec', 'tsc', '--noEmit', '-p', 'tsconfig.json'], { cwd: consumerDir });
  await runPnpm(['exec', 'tsc', '--noEmit', '-p', 'tsconfig.nodenext.json'], { cwd: consumerDir });
  await runPnpm(['exec', 'vite', 'build'], { cwd: consumerDir });

  return {
    packageInstalled: true,
    nodeNextTypecheck: true,
    protocolResolvedTransitively: true,
    typecheck: true,
    viteBuild: true,
  };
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
    "import { officialChatCompletionKeys, officialChatCompletionFollowupRequestBody } from '@maya/assistant-protocol';",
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
    "if (!officialChatCompletionKeys.includes('prompt')) throw new Error('protocol runtime keys did not load');",
    "if (followup.prompt !== 'hello') throw new Error('protocol runtime helper did not preserve prompt');",
    "const authStart = officialAuthStartRequestBody({ method: 'email', application_slug: 'claude-ai', email: 'test@example.com' });",
    "if (authStart.application_slug !== 'claude-ai') throw new Error('protocol auth subentry did not load');",
    'void request;',
    '',
  ].join('\n'));

  await runPnpm(['install', '--ignore-scripts', '--no-frozen-lockfile'], { cwd: consumerDir });
  await runPnpm(['exec', 'tsc', '--noEmit', '-p', 'tsconfig.json'], { cwd: consumerDir });
  await runPnpm(['exec', 'tsc', '-p', 'tsconfig.runtime.json'], { cwd: consumerDir });
  await runPnpm(['exec', 'node', 'dist/main.js'], { cwd: consumerDir });

  return {
    packageInstalled: true,
    runtimeImport: true,
    typecheck: true,
  };
}

async function writeTsConsumerFiles(consumerDir, srcDir, mainSourceLines) {
  await writeTsConfig(consumerDir, { dom: true });
  await writeFile(path.join(consumerDir, 'index.html'), '<div id="root"></div><script type="module" src="/src/main.tsx"></script>\n');
  await writeFile(path.join(consumerDir, 'vite.config.ts'), [
    "import { defineConfig } from 'vite';",
    "import react from '@vitejs/plugin-react';",
    '',
    'export default defineConfig({',
    '  plugins: [react()],',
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
      skipLibCheck: true,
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
