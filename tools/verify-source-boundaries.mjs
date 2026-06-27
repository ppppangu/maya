#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

const runtimeRoots = [
  'projects/claude-protocol/src',
  'projects/claude-ui/src',
  'projects/web/src',
  'projects/claude-webbackend/src',
  'tools',
];
const packageSourceRoots = [
  'projects/claude-protocol/src',
  'projects/claude-ui/src',
  'projects/web/src',
  'projects/claude-webbackend/src',
].map((root) => path.join(workspaceRoot, root));
const packageImportRules = [
  {
    root: 'projects/claude-protocol/src',
    forbiddenPackages: ['@maya/assistant-ui', '@maya/assistant-web', '@maya/assistant-backend'],
  },
  {
    root: 'projects/claude-ui/src',
    forbiddenPackages: ['@maya/assistant-protocol', '@maya/assistant-web', '@maya/assistant-backend'],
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

async function assertNoForbiddenSourceImports() {
  const files = (await Promise.all(runtimeRoots.map((root) => listFiles(path.join(workspaceRoot, root), isSourceLikeFile)))).flat();

  for (const filePath of files) {
    const relativeFile = normalizePath(path.relative(workspaceRoot, filePath));
    if (sourceImportAllowlist.includes(relativeFile)) continue;

    const source = await readFile(filePath, 'utf8');
    const sourceRoot = sourceRootForPath(filePath);
    const rule = packageImportRules.find((entry) => isWithin(entry.root, filePath));
    for (const specifier of importSpecifiers(source)) {
      if (rule?.forbiddenPackages.some((packageName) => specifier === packageName || specifier.startsWith(`${packageName}/`))) {
        failures.push(`${relativeFile}: imports forbidden package ${specifier}`);
        continue;
      }

      if (specifier.includes('projects/claude-ui/src') || specifier.includes('projects/claude-protocol/src') || specifier.includes('projects/web/src') || specifier.includes('projects/claude-webbackend/src')) {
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
