#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

const runtimeRoots = [
  'projects/assistant-composition/src',
  'projects/claude-protocol/src',
  'projects/claude-ui/src',
  'projects/data-lab-module/src',
  'projects/claude-workspace/src',
  'projects/web/src',
  'projects/claude-webbackend/src',
  'tools',
];
const packageSourceRoots = [
  'projects/assistant-composition/src',
  'projects/claude-protocol/src',
  'projects/claude-ui/src',
  'projects/data-lab-module/src',
  'projects/claude-workspace/src',
  'projects/web/src',
  'projects/claude-webbackend/src',
].map((root) => path.join(workspaceRoot, root));
const compositionPackageRoot = path.join(workspaceRoot, 'projects/assistant-composition');
const claudeWorkspacePackageRoot = path.join(workspaceRoot, 'projects/claude-workspace');
const directSourceImportFragments = [
  'projects/assistant-composition/src',
  'projects/claude-protocol/src',
  'projects/claude-ui/src',
  'projects/data-lab-module/src',
  'projects/claude-workspace/src',
  'projects/web/src',
  'projects/claude-webbackend/src',
];
const packageImportRules = [
  {
    root: 'projects/assistant-composition/src',
    forbiddenPackages: [
      '@maya/assistant-protocol',
      '@maya/assistant-ui',
      '@maya/claude-workspace',
      '@maya/assistant-web',
      '@maya/assistant-backend',
      '@types/react',
      'react',
      'react-dom',
      'react/jsx-runtime',
    ],
  },
  {
    root: 'projects/claude-protocol/src',
    forbiddenPackages: ['@maya/assistant-ui', '@maya/assistant-web', '@maya/assistant-backend'],
  },
  {
    root: 'projects/claude-ui/src',
    forbiddenPackages: ['@maya/assistant-protocol', '@maya/claude-workspace', '@maya/assistant-web', '@maya/assistant-backend'],
  },
  {
    root: 'projects/data-lab-module/src',
    forbiddenPackages: ['@maya/assistant-protocol', '@maya/claude-workspace', '@maya/assistant-web', '@maya/assistant-backend'],
  },
  {
    root: 'projects/claude-workspace/src',
    forbiddenPackages: ['@maya/assistant-protocol', '@maya/assistant-ui', '@maya/assistant-web', '@maya/assistant-backend'],
  },
  {
    root: 'projects/claude-webbackend/src',
    forbiddenPackages: ['@maya/assistant-ui', '@maya/assistant-web'],
  },
  {
    root: 'projects/web/src',
    forbiddenPackages: ['@maya/assistant-backend'],
  },
].map((rule) => ({ ...rule, root: path.join(workspaceRoot, rule.root) }));
const sourceImportAllowlist = [
  'tools/verify-chat-surface-parity.mjs',
  'tools/verify-customize-surface-parity.mjs',
  'tools/verify-settings-surface-parity.mjs',
  'tools/verify-sidebar-surface-parity.mjs',
  'tools/verify-projects-protocol-parity.mjs',
  'tools/verify-protocol-request-keys.mjs',
  'tools/verify-api-contracts.mjs',
  'tools/verify-source-boundaries.mjs',
  'tools/capture-attachment-evidence.mjs',
  'tools/capture-sharing-evidence.mjs',
  'tools/capture-mock-scenario-evidence.mjs',
  'tools/capture-project-chat-evidence.mjs',
  'tools/capture-message-actions-evidence.mjs',
  'tools/protocol-request-helpers.mjs',
  'tools/smoke-chat-browser.mjs',
  'tools/smoke-customize-browser.mjs',
  'tools/smoke-projects-browser.mjs',
  'tools/smoke-settings-browser.mjs',
  'tools/verify-coverage-matrix.mjs',
  'tools/verify-evidence-structure.mjs',
].map(normalizePath);

await assertDirectoryMissing('projects/claude-ui/src/components/public', 'components/public is not part of the UI architecture');
await assertDirectoryMissing('projects/claude-ui/src/adapters', 'UI package must not own protocol/backend adapters');
await assertFileMissing('projects/web/src/adapters/chatBackend.ts', 'workspace chat adapter lives in projects/web/src/workspace/adapters');
await assertFileMissing('projects/web/src/adapters/workspaceBackend.ts', 'workspace backend adapter lives in projects/web/src/workspace/adapters');
await assertFileMissing('projects/web/src/adapters/officialClientHeaders.ts', 'workspace HTTP headers live in projects/web/src/workspace/adapters');
await assertFileMissing('projects/web/src/adapters/workspaceUiMapper.ts', 'workspace UI mapper lives in projects/web/src/workspace/mappers');
await assertUiHasNoProtocolImports();
await assertSingleProjectDirectoryCatalog();
await assertCompositionHeadlessPackage();
await assertClaudeWorkspaceProductKitPackage();
await assertNoForbiddenSourceImports();

if (failures.length) {
  console.error('Source boundary verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, checkedAt: new Date().toISOString() }, null, 2));

async function assertDirectoryMissing(relativeDirectory, reason) {
  try {
    await readdir(path.join(workspaceRoot, relativeDirectory));
    failures.push(`${relativeDirectory}: ${reason}`);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}

async function assertFileMissing(relativeFile, reason) {
  try {
    await readFile(path.join(workspaceRoot, relativeFile), 'utf8');
    failures.push(`${relativeFile}: ${reason}`);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}

async function assertUiHasNoProtocolImports() {
  const uiFiles = await listFiles(path.join(workspaceRoot, 'projects/claude-ui/src'), (filePath) => /\.(?:ts|tsx)$/.test(filePath));

  for (const filePath of uiFiles) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    const source = await readFile(filePath, 'utf8');
    if (!source.includes('@maya/assistant-protocol')) continue;
    failures.push(`${relativeFile}: UI components/controllers must not import @maya/assistant-protocol`);
  }
}

async function assertSingleProjectDirectoryCatalog() {
  const viewMetadataPath = path.join(workspaceRoot, 'projects/claude-ui/src/components/workspace/viewMetadata.ts');
  const workspaceMapperPath = path.join(workspaceRoot, 'projects/web/src/workspace/mappers/workspaceUiMapper.ts');
  const viewMetadata = await readFile(viewMetadataPath, 'utf8');
  const workspaceMapper = await readFile(workspaceMapperPath, 'utf8');

  if (viewMetadata.includes('projectDirectoryCardsBySection') || viewMetadata.includes("title: 'Google Drive'")) {
    failures.push('projects/claude-ui/src/components/workspace/viewMetadata.ts: UI must not own the project directory catalog');
  }

  if (
    !workspaceMapper.includes('officialProjectDirectoryCardsBySection') ||
    !workspaceMapper.includes('workspaceProjectDirectoryCardsBySection = toWorkspaceProjectDirectoryCardsBySection(officialProjectDirectoryCardsBySection)')
  ) {
    failures.push('projects/web/src/workspace/mappers/workspaceUiMapper.ts: project directory catalog must be mapped from protocol to UI view-models');
  }
}

async function assertCompositionHeadlessPackage() {
  const packageJsonPath = path.join(compositionPackageRoot, 'package.json');
  const tsconfigPath = path.join(compositionPackageRoot, 'tsconfig.build.json');
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
  const tsconfig = JSON.parse(await readFile(tsconfigPath, 'utf8'));

  if (packageJson.name !== '@maya/assistant-composition') {
    failures.push('projects/assistant-composition/package.json: package name must be @maya/assistant-composition');
  }
  if (packageJson.private === true) {
    failures.push('projects/assistant-composition/package.json: composition package is now the public headless contract and must not be private');
  }
  if (packageJson.license !== 'MIT') {
    failures.push('projects/assistant-composition/package.json: publishable composition package must use MIT license');
  }
  if (JSON.stringify(packageJson.files ?? []) !== JSON.stringify(['dist', 'LICENSE'])) {
    failures.push('projects/assistant-composition/package.json: publishable composition package files must be dist, LICENSE');
  }
  if (packageJson.publishConfig?.access !== 'public') {
    failures.push('projects/assistant-composition/package.json: publishable composition package must set publishConfig.access public');
  }

  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    const dependencies = packageJson[field] ?? {};
    const names = Object.keys(dependencies);
    if (names.length) {
      failures.push(`projects/assistant-composition/package.json: ${field} must stay empty in the headless composition package (${names.join(', ')})`);
    }
  }

  if (packageJson.scripts?.prepack !== 'pnpm build') {
    failures.push('projects/assistant-composition/package.json: publishable composition package must run pnpm build in prepack');
  }
  if (packageJson.scripts?.['pack:check'] !== 'node ../../tools/smoke-consumer.mjs --pack-only --package @maya/assistant-composition') {
    failures.push('projects/assistant-composition/package.json: publishable composition package must have a composition-only pack:check');
  }

  const compilerOptions = tsconfig.compilerOptions ?? {};
  const libs = compilerOptions.lib ?? [];
  const domLibs = libs.filter((lib) => /^dom(?:\.|$)/i.test(String(lib)));
  if (domLibs.length) {
    failures.push(`projects/assistant-composition/tsconfig.build.json: composition package must not include DOM libs (${domLibs.join(', ')})`);
  }
  if (Object.hasOwn(compilerOptions, 'jsx')) {
    failures.push('projects/assistant-composition/tsconfig.build.json: composition package must not enable JSX');
  }

  const packageFiles = await listFiles(compositionPackageRoot, () => true, { skipDist: false });
  for (const filePath of packageFiles) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    if (/^projects\/assistant-composition\/(?:README|CHANGELOG)\.md$/i.test(relativeFile)) {
      failures.push(`${relativeFile}: composition package docs must stay canonical in .docs/packages`);
    }
    if (/^projects\/assistant-composition\/(?:docs|dist\/docs)\//.test(relativeFile)) {
      failures.push(`${relativeFile}: composition package must not carry copied package docs`);
    }
    if (/\.tsx$/i.test(filePath)) {
      failures.push(`${relativeFile}: composition package must not contain TSX files`);
    }
    if (/\.css$/i.test(filePath)) {
      failures.push(`${relativeFile}: composition package must not contain CSS files`);
    }
  }

  const sourceFiles = await listFiles(path.join(compositionPackageRoot, 'src'), isSourceLikeFile);
  const forbiddenBrowserPatterns = [
    { name: 'window', pattern: /\bwindow\./ },
    { name: 'document', pattern: /\bdocument\./ },
    { name: 'navigator', pattern: /\bnavigator\./ },
    { name: 'fetch', pattern: /\bfetch\s*\(/ },
    { name: 'localStorage', pattern: /\blocalStorage\b/ },
    { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
    { name: 'indexedDB', pattern: /\bindexedDB\b/ },
    { name: 'Headers', pattern: /\bHeaders\b/ },
    { name: 'RequestInit', pattern: /\bRequestInit\b/ },
    { name: 'FormData', pattern: /\bFormData\b/ },
    { name: 'Blob', pattern: /\bBlob\b/ },
    { name: 'File', pattern: /\bFile\b/ },
    { name: 'AbortSignal', pattern: /\bAbortSignal\b/ },
    { name: 'ReadableStream', pattern: /\bReadableStream\b/ },
    { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
    { name: 'WebSocket', pattern: /\bWebSocket\b/ },
    { name: 'navigator.storage', pattern: /\bnavigator\.storage\b/ },
    { name: 'browser cookie API', pattern: /\bdocument\.cookie\b/ },
    { name: 'dynamic import', pattern: /\bimport\s*\(/ },
    { name: 'eval', pattern: /\beval\s*\(/ },
    { name: 'Function constructor', pattern: /\bnew\s+Function\b/ },
    { name: 'script element', pattern: /\bdocument\.createElement\s*\(\s*['"]script['"]/ },
    { name: 'component field', pattern: /\bcomponent\??:/ },
    { name: 'render field', pattern: /\brender\??:/ },
    { name: 'renderer field', pattern: /\brenderer\??:/ },
    { name: 'loader field', pattern: /\bloader\??:/ },
    { name: 'load field', pattern: /\bload\??:/ },
    { name: 'lazy field', pattern: /\blazy\??:/ },
  ];

  for (const filePath of sourceFiles) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    const source = await readFile(filePath, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (specifier.endsWith('.css')) {
        failures.push(`${relativeFile}: composition package must not import CSS (${specifier})`);
      }
    }
    for (const { name, pattern } of forbiddenBrowserPatterns) {
      if (pattern.test(source)) {
        failures.push(`${relativeFile}: composition package must not use browser/runtime global ${name}`);
      }
    }
  }
}

async function assertClaudeWorkspaceProductKitPackage() {
  const packageJsonPath = path.join(claudeWorkspacePackageRoot, 'package.json');
  const tsconfigPath = path.join(claudeWorkspacePackageRoot, 'tsconfig.build.json');
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
  const tsconfig = JSON.parse(await readFile(tsconfigPath, 'utf8'));

  if (packageJson.name !== '@maya/claude-workspace') {
    failures.push('projects/claude-workspace/package.json: package name must be @maya/claude-workspace');
  }
  if (packageJson.private !== true) {
    failures.push('projects/claude-workspace/package.json: package must remain private until publishability is explicitly opened');
  }

  const dependencies = Object.keys(packageJson.dependencies ?? {}).sort();
  const expectedDependencies = ['@maya/assistant-composition'];
  if (JSON.stringify(dependencies) !== JSON.stringify(expectedDependencies)) {
    failures.push(`projects/claude-workspace/package.json: dependencies must be ${expectedDependencies.join(', ')} (${dependencies.join(', ')})`);
  }

  for (const field of ['devDependencies', 'optionalDependencies']) {
    const names = Object.keys(packageJson[field] ?? {});
    if (names.length) failures.push(`projects/claude-workspace/package.json: ${field} must stay empty (${names.join(', ')})`);
  }

  for (const scriptName of ['build', 'typecheck', 'test']) {
    if (!Object.hasOwn(packageJson.scripts ?? {}, scriptName)) {
      failures.push(`projects/claude-workspace/package.json: missing ${scriptName} script`);
    }
  }

  const compilerOptions = tsconfig.compilerOptions ?? {};
  if (Object.hasOwn(compilerOptions, 'jsx')) {
    failures.push('projects/claude-workspace/tsconfig.build.json: WCP-019 runtime builder must not enable JSX');
  }

  const packageFiles = await listFiles(claudeWorkspacePackageRoot, () => true, { skipDist: false });
  for (const filePath of packageFiles) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    if (/^projects\/claude-workspace\/(?:README|CHANGELOG)\.md$/i.test(relativeFile)) {
      failures.push(`${relativeFile}: Claude workspace package docs must stay canonical in .docs/packages`);
    }
    if (/^projects\/claude-workspace\/(?:docs|dist\/docs)\//.test(relativeFile)) {
      failures.push(`${relativeFile}: Claude workspace package must not carry copied package docs`);
    }
    if (/\.tsx$/i.test(filePath)) {
      failures.push(`${relativeFile}: WCP-019 must not introduce React facade TSX yet`);
    }
  }

  const sourceFiles = await listFiles(path.join(claudeWorkspacePackageRoot, 'src'), isSourceLikeFile);
  const forbiddenRuntimePatterns = [
    { name: 'globalThis', pattern: /\bglobalThis\b/ },
    { name: 'window', pattern: /\bwindow\./ },
    { name: 'document', pattern: /\bdocument\./ },
    { name: 'navigator', pattern: /\bnavigator\./ },
    { name: 'node:fs', pattern: /['"]node:fs(?:\/promises)?['"]/ },
    { name: 'fetch', pattern: /\bfetch\s*\(/ },
    { name: 'localStorage', pattern: /\blocalStorage\b/ },
    { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
    { name: 'indexedDB', pattern: /\bindexedDB\b/ },
    { name: 'dynamic import', pattern: /\bimport\s*\(/ },
    { name: 'import.meta.glob', pattern: /\bimport\.meta\.glob\b/ },
    { name: 'eval', pattern: /\beval\s*\(/ },
    { name: 'Function constructor', pattern: /\bnew\s+Function\b/ },
    { name: 'render pack registration', pattern: /\b(?:registerRenderPack|discoverRenderPacks|registerModule|moduleFederation)\b/ },
  ];

  for (const filePath of sourceFiles) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    const source = await readFile(filePath, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (specifier.endsWith('.css')) {
        failures.push(`${relativeFile}: WCP-019 must not introduce a CSS entry before product facade work`);
      }
    }
    for (const { name, pattern } of forbiddenRuntimePatterns) {
      if (pattern.test(source)) {
        failures.push(`${relativeFile}: Claude workspace runtime builder must not use browser/runtime global ${name}`);
      }
    }
  }
}

async function assertNoForbiddenSourceImports() {
  const files = (await Promise.all(runtimeRoots.map((root) => listFiles(path.join(workspaceRoot, root), isSourceLikeFile)))).flat();

  for (const filePath of files) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    if (sourceImportAllowlist.includes(relativeFile)) continue;

    const source = await readFile(filePath, 'utf8');
    const sourceRoot = sourceRootForPath(filePath);
    const rule = packageImportRules.find((entry) => isWithin(entry.root, filePath));
    if (sourceRoot && /\brequire\s*\(/.test(source)) {
      failures.push(`${relativeFile}: package source must not use CommonJS require() to bypass import boundary checks`);
    }
    if (sourceRoot && /\bcreateRequire\b/.test(source)) {
      failures.push(`${relativeFile}: package source must not use createRequire to bypass import boundary checks`);
    }
    if (
      isWithin(path.join(workspaceRoot, 'projects/claude-ui/src'), filePath) &&
      hasCompositionValueImport(source)
    ) {
      failures.push(`${relativeFile}: UI may import @maya/assistant-composition types only; value imports belong to host/composer code`);
    }
    for (const specifier of importSpecifiers(source)) {
      if (rule?.forbiddenPackages.some((packageName) => specifier === packageName || specifier.startsWith(`${packageName}/`))) {
        failures.push(`${relativeFile}: imports forbidden package ${specifier}`);
        continue;
      }

      if (directSourceImportFragments.some((fragment) => specifier.includes(fragment))) {
        failures.push(`${relativeFile}: imports ${specifier} instead of package exports`);
        continue;
      }

      if (!specifier.startsWith('.')) continue;

      const targetPath = path.resolve(path.dirname(filePath), specifier);
      const targetRoot = sourceRootForPath(targetPath);
      if (sourceRoot && targetRoot && sourceRoot !== targetRoot) {
        failures.push(`${relativeFile}: imports cross-package source ${normalizePath(path.relative(workspaceRoot, targetPath))}`);
      }
    }
  }
}

function hasCompositionValueImport(source) {
  return /\bimport\s+(?!type\b)(?:[^'"()]*?\s+from\s*)?['"]@maya\/assistant-composition(?:\/[^'"]*)?['"]/.test(source) ||
    /\bexport\s+(?!type\b)(?:[^'"()]*?\s+from\s*)['"]@maya\/assistant-composition(?:\/[^'"]*)?['"]/.test(source) ||
    /\bimport\s*\(\s*['"]@maya\/assistant-composition(?:\/[^'"]*)?['"]\s*\)/.test(source);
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

  return specifiers.map(normalizePath);
}

function isSourceLikeFile(filePath) {
  return /\.(?:mjs|js|ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts');
}

async function listFiles(directory, predicate, options = {}) {
  const files = [];
  const skipDist = options.skipDist ?? true;

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if ((skipDist && entry.name === 'dist') || entry.name === 'node_modules') continue;
      files.push(...(await listFiles(entryPath, predicate, options)));
    } else if (entry.isFile() && predicate(entryPath)) {
      files.push(entryPath);
    }
  }

  return files;
}

function normalizePath(value) {
  return value.replaceAll('\\', '/');
}

function sourceRootForPath(filePath) {
  return packageSourceRoots.find((root) => isWithin(root, filePath));
}

function isWithin(root, filePath) {
  const relative = path.relative(root, filePath);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}
