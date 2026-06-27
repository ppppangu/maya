#!/usr/bin/env node

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = path.join(packageRoot, 'dist');
const checkOnly = process.argv.includes('--check');
const jsFiles = await listJsFiles(distRoot);
const markerPattern = /^[\t ]*\/\/#(?:end)?region(?:[\t ].*)?$/gm;
const failures = [];
let changed = 0;

for (const filePath of jsFiles) {
  const source = await readFile(filePath, 'utf8');
  if (!markerPattern.test(source)) continue;

  if (checkOnly) {
    failures.push(relativeToPackage(filePath));
    continue;
  }

  markerPattern.lastIndex = 0;
  const stripped = source.replace(markerPattern, '').replace(/\n{3,}/g, '\n\n');
  await writeFile(filePath, stripped);
  changed += 1;
}

const report = {
  ok: failures.length === 0,
  checkOnly,
  changed,
  checkedFiles: jsFiles.length,
  failures,
};
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exitCode = 1;

async function listJsFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listJsFiles(entryPath));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith('.js')) files.push(entryPath);
  }

  return files;
}

function relativeToPackage(filePath) {
  return path.relative(packageRoot, filePath).replaceAll(path.sep, '/');
}
