#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = path.join(workspaceRoot, 'projects', 'claude-ui', 'dist');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-bundle-budget.json');
const kib = 1024;
const budgets = {
  auth: 18 * kib,
  composer: 24 * kib,
  dialog: 18 * kib,
  index: 260 * kib,
  menu: 18 * kib,
  'route-list': 12 * kib,
  routes: 18 * kib,
  share: 90 * kib,
  tokens: 12 * kib,
  transcript: 70 * kib,
  'settings-dialog': 150 * kib,
  workspace: 240 * kib,
};
const cssBudgets = {
  'auth.css': 18 * kib,
  'composer.css': 32 * kib,
  'dialog.css': 18 * kib,
  'menu.css': 16 * kib,
  'route-list.css': 26 * kib,
  'settings-dialog.css': 36 * kib,
  'share.css': 36 * kib,
  'styles.css': 36 * kib,
  'global.css': 12 * kib,
  'tokens.css': 12 * kib,
  'transcript.css': 30 * kib,
};
const mermaidLazyBudgetBytes = 80 * kib;
const lightEntries = ['auth', 'composer', 'dialog', 'menu', 'route-list', 'routes', 'tokens'];
const forbiddenLightPatterns = [
  /mermaid/i,
  /workspace(?:\.js|-)/i,
  /Project(?:List|Detail|Directory|GitHub|Access)/,
  /SettingsDialog/,
  /Artifact/,
  /ConnectorsSurface/,
  /SkillsSurface/,
  /ShareDialog/,
];
const forbiddenRootHeavyPatterns = [
  /ChatHistorySurface/,
  /CodeWorkspaceSurface/,
  /ConnectorsSurface/,
  /CustomizeOverviewSurface/,
  /DesignWorkspaceSurface/,
  /GenericRouteSurface/,
  /Project(?:List|Detail|Directory|Dialogs|GitHub|Access)/,
  /SettingsDialog/,
  /ShareDialog/,
  /SkillsSurface/,
  /WorkspaceRouteSurface/,
];
const checks = [];
const entryReports = {};
const cssReports = {};

for (const entryName of Object.keys(budgets)) {
  const entryFile = path.join(distRoot, `${entryName}.js`);
  const graph = collectStaticGraph(entryFile);
  const gzipBytes = sumGzip(graph);
  const forbiddenMatches = lightEntries.includes(entryName) ? findForbiddenMatches(graph) : [];
  const forbiddenRootHeavyMatches = entryName === 'index' ? findForbiddenMatches(graph, forbiddenRootHeavyPatterns) : [];
  const budgetBytes = budgets[entryName];

  entryReports[entryName] = {
    entry: relativeToRoot(entryFile),
    files: graph.map(relativeToRoot),
    gzipBytes,
    budgetBytes,
    forbiddenMatches,
    forbiddenRootHeavyMatches,
  };
  check(`bundle.${entryName}.under-budget`, gzipBytes <= budgetBytes, { gzipBytes, budgetBytes });
  if (lightEntries.includes(entryName)) {
    check(`bundle.${entryName}.no-heavy-eager-imports`, forbiddenMatches.length === 0, { forbiddenMatches });
  }
  if (entryName === 'index') {
    check('bundle.index.no-route-product-dialog-eager-imports', forbiddenRootHeavyMatches.length === 0, { forbiddenRootHeavyMatches });
  }
}

for (const [cssFileName, budgetBytes] of Object.entries(cssBudgets)) {
  const cssFile = path.join(distRoot, cssFileName);
  if (!fs.existsSync(cssFile)) fail(`Missing ${relativeToRoot(cssFile)}. Run pnpm --filter @maya/assistant-ui build first.`);
  const css = fs.readFileSync(cssFile);
  const gzipBytes = gzipSync(css).byteLength;
  cssReports[cssFileName] = {
    entry: relativeToRoot(cssFile),
    gzipBytes,
    budgetBytes,
  };
  check(`bundle.css.${cssFileName}.under-budget`, gzipBytes <= budgetBytes, { gzipBytes, budgetBytes });
}

const mermaidLightGraphFiles = new Set();
for (const entryName of lightEntries) {
  for (const file of entryReports[entryName].files) {
    if (/mermaid/i.test(file)) mermaidLightGraphFiles.add(file);
  }
}
check('bundle.mermaid.not-eager-in-light-graphs', mermaidLightGraphFiles.size === 0, { mermaidLightGraphFiles: [...mermaidLightGraphFiles].sort() });
const mermaidLazyChunks = listFiles(distRoot, (filePath) => /mermaid/i.test(path.basename(filePath)) && filePath.endsWith('.js'));
const mermaidLazyGzipBytes = sumGzip(mermaidLazyChunks);
check('bundle.mermaid.lazy-chunk-under-budget', mermaidLazyChunks.length <= 1 && mermaidLazyGzipBytes <= mermaidLazyBudgetBytes, {
  mermaidLazyChunks: mermaidLazyChunks.map(relativeToRoot),
  mermaidLazyGzipBytes,
  budgetBytes: mermaidLazyBudgetBytes,
});

writeAndExit({
  schemaVersion: 1,
  ok: checks.every((item) => item.ok),
  budgets,
  cssBudgets,
  mermaidLazyBudgetBytes,
  lightEntries,
  entries: entryReports,
  css: cssReports,
  checks,
});

function collectStaticGraph(entryFile) {
  if (!fs.existsSync(entryFile)) {
    fail(`Missing ${relativeToRoot(entryFile)}. Run pnpm --filter @maya/assistant-ui build first.`);
  }

  const graph = [];
  const seen = new Set();
  const stack = [entryFile];
  while (stack.length > 0) {
    const filePath = stack.pop();
    if (!filePath || seen.has(filePath)) continue;
    seen.add(filePath);
    graph.push(filePath);
    const source = fs.readFileSync(filePath, 'utf8');
    for (const importedPath of collectRelativeStaticImports(source)) {
      const resolved = path.resolve(path.dirname(filePath), importedPath);
      if (resolved.startsWith(distRoot) && fs.existsSync(resolved)) stack.push(resolved);
    }
  }
  return graph.sort();
}

function collectRelativeStaticImports(source) {
  const imports = [];
  const importPattern = /(?:^|\n)\s*import\s+(?:[^'"()]+?\s+from\s+)?["'](\.[^"']+\.js)["']/g;
  for (const match of source.matchAll(importPattern)) imports.push(match[1]);
  return imports;
}

function findForbiddenMatches(files, patterns = forbiddenLightPatterns) {
  const matches = [];
  for (const filePath of files) {
    const source = fs.readFileSync(filePath, 'utf8');
    const haystack = [relativeToRoot(filePath), ...collectRelativeStaticImports(source)].join('\n');
    for (const pattern of patterns) {
      if (pattern.test(haystack)) {
        matches.push({ file: relativeToRoot(filePath), pattern: pattern.source });
      }
    }
  }
  return matches;
}

function sumGzip(files) {
  return files.reduce((sum, filePath) => sum + gzipSync(fs.readFileSync(filePath)).byteLength, 0);
}

function listFiles(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(entryPath, predicate);
    return entry.isFile() && predicate(entryPath) ? [entryPath] : [];
  });
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function fail(message) {
  writeAndExit({ schemaVersion: 1, ok: false, checks: [{ name: 'bundle.precondition', ok: false, message }] });
}

function writeAndExit(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}

function relativeToRoot(filePath) {
  return path.relative(workspaceRoot, filePath).replaceAll(path.sep, '/');
}
