#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webWorkspaceRoot = path.join(workspace, 'projects', 'web', 'src', 'workspace');
const runtimeRoot = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'runtime');
const controllersRoot = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'controllers');
const adaptersRoot = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters');
const mappersRoot = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'mappers');
const webPagesRoot = path.join(workspace, 'projects', 'web', 'src', 'pages');
const uiRoot = path.join(workspace, 'projects', 'claude-ui', 'src');
const checks = [];

await checkRuntimeLayer();
await checkWorkspaceControllerLayer();
await checkWorkspaceAdapterLayer();
await checkWorkspaceMapperLayer();
await checkWorkspaceAdapterConstruction();
await checkWebPageRuntimeBoundary();
await checkUiPackageBoundary();

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function checkRuntimeLayer() {
  const files = await listFiles(runtimeRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);

    for (const specifier of importSpecifiers(source)) {
      check(`${relativeFile}.runtime.noAdapterImports:${specifier}`, !specifier.includes('/adapters') && !specifier.includes('../adapters'), { specifier });
      check(`${relativeFile}.runtime.noMapperImports:${specifier}`, !specifier.includes('/mappers') && !specifier.includes('../mappers'), { specifier });
      check(`${relativeFile}.runtime.noUiPackageImports:${specifier}`, !specifier.startsWith('@maya/assistant-ui'), { specifier });
      check(`${relativeFile}.runtime.noProtocolImports:${specifier}`, !specifier.startsWith('@maya/assistant-protocol'), { specifier });
      check(`${relativeFile}.runtime.noReactImports:${specifier}`, specifier !== 'react' && !specifier.startsWith('react/'), { specifier });
    }

    for (const forbidden of ['window.', 'document.', 'navigator.', 'localStorage', 'sessionStorage', 'fetch(', 'FileReader']) {
      check(`${relativeFile}.runtime.noBrowserSideEffect:${forbidden}`, !source.includes(forbidden), { forbidden });
    }
  }
}

async function checkWebPageRuntimeBoundary() {
  const files = await listFiles(webPagesRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);

    for (const specifier of importSpecifiers(source)) {
      check(`${relativeFile}.page.noWorkspaceAdapterImports:${specifier}`, !specifier.includes('/workspace/adapters') && !specifier.includes('../workspace/adapters'), { specifier });
      check(`${relativeFile}.page.noWorkspaceMapperImports:${specifier}`, !specifier.includes('/workspace/mappers') && !specifier.includes('../workspace/mappers'), { specifier });
      check(`${relativeFile}.page.noProtocolImports:${specifier}`, !specifier.startsWith('@maya/assistant-protocol'), { specifier });
    }

    for (const forbidden of ['new HttpChatBackendAdapter', 'new HttpWorkspaceBackendAdapter']) {
      check(`${relativeFile}.page.noAdapterConstruction:${forbidden}`, !source.includes(forbidden), { forbidden });
    }
  }
}

async function checkWorkspaceControllerLayer() {
  const files = await listFiles(controllersRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);

    for (const statement of exportFromStatements(source)) {
      check(`${relativeFile}.controller.noMapperBarrel:${statement.specifier}`, !statement.specifier.includes('../mappers') && !statement.specifier.includes('/mappers'), {
        specifier: statement.specifier,
      });
    }
  }
}

async function checkWorkspaceAdapterLayer() {
  const files = await listFiles(adaptersRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);

    for (const specifier of importSpecifiers(source)) {
      check(`${relativeFile}.adapter.noUiImports:${specifier}`, !specifier.startsWith('@maya/assistant-ui'), { specifier });
      check(`${relativeFile}.adapter.noMapperImports:${specifier}`, !specifier.includes('/mappers') && !specifier.includes('../mappers'), { specifier });
      check(`${relativeFile}.adapter.noReactImports:${specifier}`, specifier !== 'react' && !specifier.startsWith('react/'), { specifier });
    }
  }
}

async function checkWorkspaceMapperLayer() {
  const files = await listFiles(mappersRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);

    for (const specifier of importSpecifiers(source)) {
      check(`${relativeFile}.mapper.noAdapterImports:${specifier}`, !specifier.includes('/adapters') && !specifier.includes('../adapters'), { specifier });
      check(`${relativeFile}.mapper.noReactImports:${specifier}`, specifier !== 'react' && !specifier.startsWith('react/'), { specifier });
    }

    for (const forbidden of ['window.', 'document.', 'navigator.', 'localStorage', 'sessionStorage', 'fetch(', 'FileReader']) {
      check(`${relativeFile}.mapper.noBrowserSideEffect:${forbidden}`, !source.includes(forbidden), { forbidden });
    }
  }
}

async function checkWorkspaceAdapterConstruction() {
  const files = await listFiles(webWorkspaceRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);
    const isController = normalizePath(filePath).includes('/workspace/controllers/');

    for (const forbidden of ['new HttpChatBackendAdapter', 'new HttpWorkspaceBackendAdapter']) {
      check(`${relativeFile}.workspace.adapterConstructionOnlyInController:${forbidden}`, isController || !source.includes(forbidden), { forbidden });
    }
  }
}

async function checkUiPackageBoundary() {
  const files = await listFiles(uiRoot, (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'));

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const relativeFile = relativePath(filePath);
    for (const specifier of importSpecifiers(source)) {
      check(`${relativeFile}.ui.noProtocolImports:${specifier}`, !specifier.startsWith('@maya/assistant-protocol'), { specifier });
      check(`${relativeFile}.ui.noWebRuntimeImports:${specifier}`, !specifier.includes('/projects/web/src') && !specifier.includes('workspace/adapters'), { specifier });
    }
  }
}

async function listFiles(directory, predicate) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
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
    /\bimport\s+(?:type\s+)?(?:[^'"()]*?\s+from\s*)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:type\s+)?(?:[^'"()]*?\s+from\s*)['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.push(match[1].replaceAll('\\', '/'));
  }
  return specifiers;
}

function exportFromStatements(source) {
  const statements = [];
  const pattern = /\bexport\s+(?:type\s+)?(?:[^'"()]*?\s+from\s*)['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(pattern)) statements.push({ specifier: match[1].replaceAll('\\', '/') });
  return statements;
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function relativePath(filePath) {
  return normalizePath(path.relative(workspace, filePath));
}

function normalizePath(filePath) {
  return filePath.replaceAll('\\', '/');
}
