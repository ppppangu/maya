#!/usr/bin/env node

import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import dts from 'rollup-plugin-dts';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = path.join(packageRoot, 'dist');
const tempRoot = path.join(distRoot, '.public-dts');
const publicDeclarationFiles = [
  'auth.d.ts',
  'composer.d.ts',
  'dialog.d.ts',
  'index.d.ts',
  'menu.d.ts',
  'route-list.d.ts',
  'render-runtime.d.ts',
  'routes.d.ts',
  'settings-dialog.d.ts',
  'share.d.ts',
  'tokens.d.ts',
  'transcript.d.ts',
  'workspace.d.ts',
];

await rm(tempRoot, { recursive: true, force: true });
await mkdir(tempRoot, { recursive: true });

for (const fileName of publicDeclarationFiles) {
  const bundle = await rollup({
    input: path.join(distRoot, fileName),
    external: [/^@maya\/assistant-composition(?:\/.*)?$/, /^react(\/.*)?$/, /^react-dom(\/.*)?$/, /^lucide-react$/, /^mermaid$/],
    plugins: [dts({ respectExternal: true })],
  });

  await bundle.write({ file: path.join(tempRoot, fileName), format: 'es' });
  await bundle.close();
}

await removePrivateDeclarationFiles(distRoot);

for (const fileName of publicDeclarationFiles) {
  await rm(path.join(distRoot, fileName), { force: true });
  await rename(path.join(tempRoot, fileName), path.join(distRoot, fileName));
}

await rm(tempRoot, { recursive: true, force: true });
await removeEmptyDirectories(distRoot);

async function removePrivateDeclarationFiles(directory) {
  if (directory === tempRoot) return;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await removePrivateDeclarationFiles(entryPath);
      continue;
    }

    if (!entry.name.endsWith('.d.ts')) continue;
    const relativePath = path.relative(distRoot, entryPath).replaceAll(path.sep, '/');
    if (!publicDeclarationFiles.includes(relativePath)) await rm(entryPath, { force: true });
  }
}

async function removeEmptyDirectories(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const entryPath = path.join(directory, entry.name);
    await removeEmptyDirectories(entryPath);
    if (!(await readdir(entryPath)).length) await rm(entryPath, { recursive: true, force: true });
  }
}
