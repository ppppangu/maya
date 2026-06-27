#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'projects', 'web', 'dist');
const manifestPath = path.join(distDir, '.vite', 'manifest.json');
const reportPath = path.join(rootDir, '.tmp', 'reports', 'web-bundle-budget.json');
const kib = 1024;

const budgets = {
  initialJsGzip: 90 * kib,
  initialCssGzip: 32 * kib,
  mermaidCoreFirstLoadGzip: 150 * kib,
  mermaidFlowchartFirstRenderGzip: 170 * kib,
  mermaidLargestDiagramRenderGzip: 480 * kib,
  routeGzip: {
    login: 12 * kib,
    share: 80 * kib,
    workspace: 90 * kib,
  },
};

const routeBudgetSpecs = [
  { key: 'login', label: 'Login route gzip', pattern: /(^|\/)LoginEntryPage\.tsx$/ },
  { key: 'share', label: 'Share route gzip', pattern: /(^|\/)SharedChatPage\.tsx$/ },
  { key: 'workspace', label: 'Workspace route gzip', pattern: /(^|\/)WorkspacePage\.tsx$/ },
];

function fail(message) {
  writeReport({
    schemaVersion: 1,
    ok: false,
    manifest: relativeToRoot(manifestPath),
    reportPath: relativeToRoot(reportPath),
    failures: [message],
  });
  console.error(`\nBundle budget verification failed: ${message}`);
  console.log(`Report: ${relativeToRoot(reportPath)}`);
  process.exit(1);
}

if (!fs.existsSync(manifestPath)) {
  fail(`missing Vite manifest at ${relativeToRoot(manifestPath)}. Run pnpm build:web before this verifier.`);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const entries = Object.entries(manifest)
  .filter(([, chunk]) => chunk.isEntry)
  .map(([id]) => id);

if (entries.length === 0) {
  fail('Vite manifest does not contain an entry chunk.');
}

const gzipCache = new Map();
const failures = [];
const budgetChecks = [];
const initialIds = collectStaticGraph(entries);
const initialFiles = collectGraphFiles(initialIds);
const initialJsGzip = sumGzip(initialFiles.js);
const initialCssGzip = sumGzip(initialFiles.css);
const mermaidInitialIds = [...initialIds].filter((id) => isMermaidChunk(id, manifest[id]));

const routeReports = routeBudgetSpecs.map((spec) => collectRouteReport(spec, initialIds));
const mermaidCoreRootIds = collectMermaidCoreRoots(initialIds);
const mermaidCoreGraphIds = collectExternalGraph(mermaidCoreRootIds, initialIds);
const mermaidCoreFiles = collectGraphFiles(mermaidCoreGraphIds);
const mermaidCoreFirstLoadGzip = sumGzip([...mermaidCoreFiles.js, ...mermaidCoreFiles.css]);
const mermaidFlowchartReport = collectMermaidDiagramReport('flowchart', /flowDiagram/i, mermaidCoreRootIds, initialIds);
const mermaidLargestDiagramReport = collectLargestMermaidDiagramReport(mermaidCoreRootIds, initialIds);

if (mermaidInitialIds.length > 0) {
  failures.push(`Mermaid is present in the initial graph: ${mermaidInitialIds.map((id) => describeChunk(id)).join(', ')}`);
}

checkBudget('initial JS gzip', initialJsGzip, budgets.initialJsGzip);
checkBudget('initial CSS gzip', initialCssGzip, budgets.initialCssGzip);
checkBudget('Mermaid core first-load gzip', mermaidCoreFirstLoadGzip, budgets.mermaidCoreFirstLoadGzip);
checkBudget(
  'Mermaid flowchart first-render gzip',
  mermaidFlowchartReport.gzip,
  budgets.mermaidFlowchartFirstRenderGzip,
);
checkBudget(
  'Mermaid largest diagram render gzip',
  mermaidLargestDiagramReport.gzip,
  budgets.mermaidLargestDiagramRenderGzip,
);
for (const report of routeReports) {
  checkBudget(report.label, report.gzip, budgets.routeGzip[report.key]);
}

const jsonReport = buildReport();
writeReport(jsonReport);

console.log('Web bundle budget report');
console.log(`Manifest: ${relativeToRoot(manifestPath)}`);
console.log(`Initial entries: ${entries.map((id) => describeChunk(id)).join(', ')}`);
console.log(`Initial JS gzip: ${formatBytes(initialJsGzip)} / ${formatBytes(budgets.initialJsGzip)}`);
console.log(`Initial CSS gzip: ${formatBytes(initialCssGzip)} / ${formatBytes(budgets.initialCssGzip)}`);
console.log(`Mermaid in initial graph: ${mermaidInitialIds.length === 0 ? 'no' : 'yes'}`);
console.log(`Mermaid core first-load gzip: ${formatBytes(mermaidCoreFirstLoadGzip)} / ${formatBytes(budgets.mermaidCoreFirstLoadGzip)}`);
console.log(
  `Mermaid flowchart first-render gzip: ${formatBytes(mermaidFlowchartReport.gzip)} / ${formatBytes(budgets.mermaidFlowchartFirstRenderGzip)}`,
);
console.log(
  `Mermaid largest diagram render gzip: ${formatBytes(mermaidLargestDiagramReport.gzip)} / ${formatBytes(budgets.mermaidLargestDiagramRenderGzip)} (${mermaidLargestDiagramReport.label})`,
);
for (const report of routeReports) {
  console.log(`${report.label}: ${formatBytes(report.gzip)} / ${formatBytes(budgets.routeGzip[report.key])}`);
}
console.log(`Initial JS files: ${formatFiles(initialFiles.js)}`);
console.log(`Initial CSS files: ${formatFiles(initialFiles.css)}`);
console.log(`Mermaid core first-load files: ${formatFiles([...mermaidCoreFiles.js, ...mermaidCoreFiles.css])}`);
console.log(`Mermaid flowchart first-render files: ${formatFiles(mermaidFlowchartReport.files)}`);
console.log(`Mermaid largest diagram render files: ${formatFiles(mermaidLargestDiagramReport.files)}`);
for (const report of routeReports) {
  console.log(`${report.label} files: ${formatFiles(report.files)}`);
}
console.log(`Report: ${relativeToRoot(reportPath)}`);

if (failures.length > 0) {
  console.error('\nFailures:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Bundle budget verification passed.');

function collectStaticGraph(rootIds) {
  const graph = new Set();
  const stack = [...rootIds];

  while (stack.length > 0) {
    const id = stack.pop();
    if (graph.has(id)) continue;

    const chunk = manifest[id];
    if (!chunk) fail(`manifest references missing chunk "${id}"`);

    graph.add(id);
    for (const importedId of chunk.imports ?? []) stack.push(importedId);
  }

  return graph;
}

function collectRouteReport(spec, initialGraphIds) {
  const rootId = Object.keys(manifest).find((id) => spec.pattern.test(normalizeManifestId(id)));
  if (!rootId) fail(`could not find route chunk for ${spec.label}`);

  const graphIds = collectExternalGraph([rootId], initialGraphIds);
  const files = collectGraphFiles(graphIds);
  const allFiles = [...files.js, ...files.css];

  return {
    key: spec.key,
    label: spec.label,
    rootId,
    files: allFiles,
    gzip: sumGzip(allFiles),
  };
}

function collectMermaidCoreRoots(initialGraphIds) {
  const dynamicRoots = new Set();
  const reachableBeforeMermaid = collectReachableBeforeMermaid(initialGraphIds);

  for (const id of reachableBeforeMermaid) {
    const chunk = manifest[id];
    if (isMermaidChunk(id, chunk)) continue;

    for (const dynamicId of chunk.dynamicImports ?? []) {
      if (isMermaidChunk(dynamicId, manifest[dynamicId])) dynamicRoots.add(dynamicId);
    }
  }

  for (const id of initialGraphIds) {
    const chunk = manifest[id];
    for (const dynamicId of chunk.dynamicImports ?? []) {
      if (isMermaidChunk(dynamicId, manifest[dynamicId])) dynamicRoots.add(dynamicId);
    }
  }

  if (dynamicRoots.size === 0) {
    fail('could not find a Mermaid dynamic import reachable from the initial graph.');
  }

  return [...dynamicRoots].sort();
}

function collectExternalGraph(rootIds, initialGraphIds) {
  const graphIds = collectStaticGraph(rootIds);
  for (const initialId of initialGraphIds) graphIds.delete(initialId);
  return graphIds;
}

function collectMermaidDiagramReport(label, diagramPattern, mermaidCoreRootIds, initialGraphIds) {
  const rootId = mermaidCoreRootIds.find((id) => isMermaidCoreChunk(id, manifest[id]));
  if (!rootId) fail('could not find the Mermaid core chunk for diagram first-render reporting.');

  const dynamicRoot = (manifest[rootId].dynamicImports ?? []).find((id) => diagramPattern.test(id));
  if (!dynamicRoot) fail(`could not find Mermaid ${label} dynamic import from ${describeChunk(rootId)}`);

  return collectMermaidRenderReport(label, [...mermaidCoreRootIds, dynamicRoot], initialGraphIds);
}

function collectLargestMermaidDiagramReport(mermaidCoreRootIds, initialGraphIds) {
  const rootId = mermaidCoreRootIds.find((id) => isMermaidCoreChunk(id, manifest[id]));
  if (!rootId) fail('could not find the Mermaid core chunk for largest diagram reporting.');

  const reports = (manifest[rootId].dynamicImports ?? [])
    .filter((id) => isMermaidChunk(id, manifest[id]))
    .map((id) => collectMermaidRenderReport(path.basename(id), [...mermaidCoreRootIds, id], initialGraphIds));

  if (!reports.length) fail(`could not find Mermaid diagram dynamic imports from ${describeChunk(rootId)}`);
  return reports.reduce((largest, report) => (report.gzip > largest.gzip ? report : largest), reports[0]);
}

function collectMermaidRenderReport(label, rootIds, initialGraphIds) {
  const graphIds = collectExternalGraph(rootIds, initialGraphIds);
  const files = collectGraphFiles(graphIds);
  const allFiles = [...files.js, ...files.css];

  return {
    label,
    files: allFiles,
    gzip: sumGzip(allFiles),
  };
}

function collectReachableBeforeMermaid(initialGraphIds) {
  const reachable = new Set(initialGraphIds);
  const stack = [...initialGraphIds];

  while (stack.length > 0) {
    const id = stack.pop();
    const chunk = manifest[id];

    for (const nextId of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) {
      if (reachable.has(nextId) || isMermaidChunk(nextId, manifest[nextId])) continue;
      reachable.add(nextId);
      stack.push(nextId);
    }
  }

  return reachable;
}

function collectGraphFiles(ids) {
  const js = new Set();
  const css = new Set();

  for (const id of ids) {
    const chunk = manifest[id];
    if (chunk.file?.endsWith('.js')) js.add(chunk.file);
    for (const cssFile of chunk.css ?? []) css.add(cssFile);
  }

  return {
    js: [...js].sort(),
    css: [...css].sort(),
  };
}

function sumGzip(files) {
  return files.reduce((total, file) => total + gzipFile(file), 0);
}

function gzipFile(file) {
  if (gzipCache.has(file)) return gzipCache.get(file);

  const filePath = path.join(distDir, file);
  if (!fs.existsSync(filePath)) fail(`manifest file is missing from dist: ${file}`);

  const size = gzipSync(fs.readFileSync(filePath)).byteLength;
  gzipCache.set(file, size);
  return size;
}

function checkBudget(label, actual, limit) {
  budgetChecks.push({
    label,
    actualBytes: actual,
    budgetBytes: limit,
    ok: actual <= limit,
  });
  if (actual > limit) {
    failures.push(`${label} is ${formatBytes(actual)}, above ${formatBytes(limit)}`);
  }
}

function buildReport() {
  return {
    schemaVersion: 1,
    ok: failures.length === 0,
    manifest: relativeToRoot(manifestPath),
    reportPath: relativeToRoot(reportPath),
    entries: chunkReports(entries),
    budgets,
    checks: [
      {
        label: 'Mermaid absent from initial graph',
        ok: mermaidInitialIds.length === 0,
        chunks: chunkReports(mermaidInitialIds),
      },
      ...budgetChecks,
    ],
    initial: {
      graphChunks: chunkReports([...initialIds]),
      jsGzipBytes: initialJsGzip,
      cssGzipBytes: initialCssGzip,
      files: {
        js: fileReports(initialFiles.js),
        css: fileReports(initialFiles.css),
      },
    },
    mermaid: {
      initialGraphChunks: chunkReports(mermaidInitialIds),
      coreRootChunks: chunkReports(mermaidCoreRootIds),
      coreFirstLoad: {
        gzipBytes: mermaidCoreFirstLoadGzip,
        budgetBytes: budgets.mermaidCoreFirstLoadGzip,
        files: fileReports([...mermaidCoreFiles.js, ...mermaidCoreFiles.css]),
      },
      flowchartFirstRender: {
        label: mermaidFlowchartReport.label,
        gzipBytes: mermaidFlowchartReport.gzip,
        budgetBytes: budgets.mermaidFlowchartFirstRenderGzip,
        files: fileReports(mermaidFlowchartReport.files),
      },
      largestDiagramRender: {
        label: mermaidLargestDiagramReport.label,
        gzipBytes: mermaidLargestDiagramReport.gzip,
        budgetBytes: budgets.mermaidLargestDiagramRenderGzip,
        files: fileReports(mermaidLargestDiagramReport.files),
      },
    },
    routes: routeReports.map((report) => ({
      key: report.key,
      label: report.label,
      rootChunk: chunkReport(report.rootId),
      gzipBytes: report.gzip,
      budgetBytes: budgets.routeGzip[report.key],
      files: fileReports(report.files),
    })),
    failures,
  };
}

function writeReport(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}

function fileReports(files) {
  return files.map((file) => ({
    path: file,
    gzipBytes: gzipFile(file),
  }));
}

function chunkReports(ids) {
  return [...ids].sort().map((id) => chunkReport(id));
}

function chunkReport(id) {
  return {
    id: normalizeManifestId(id),
    file: manifest[id]?.file ?? null,
  };
}

function isMermaidChunk(id, chunk) {
  const value = `${id}\n${chunk?.file ?? ''}`;
  return /(^|[/\\])@mermaid-js([/\\]|$)/i.test(value)
    || /(^|[/\\])mermaid([/\\]|$)/i.test(value)
    || /(^|[/\\])mermaid-parser[./\\-]/i.test(value)
    || /(^|[/\\])mermaid\.core[./\\-]/i.test(value)
    || /(^|[/\\])mermaid\.[^/\\]*\.mjs$/i.test(value);
}

function isMermaidCoreChunk(id, chunk) {
  const value = `${id}\n${chunk?.file ?? ''}`;
  return /(^|[/\\])mermaid\/dist\/mermaid\.core\.mjs$/i.test(value)
    || /(^|[/\\])mermaid\.core-[^/\\]+\.js$/i.test(value);
}

function normalizeManifestId(id) {
  return id.replaceAll('\\', '/');
}

function describeChunk(id) {
  const file = manifest[id]?.file;
  return file ? `${id} -> ${file}` : id;
}

function formatFiles(files) {
  if (files.length === 0) return '(none)';
  return files.map((file) => `${file} (${formatBytes(gzipFile(file))})`).join(', ');
}

function formatBytes(bytes) {
  return `${(bytes / kib).toFixed(1)} KiB`;
}

function relativeToRoot(filePath) {
  return path.relative(rootDir, filePath).replaceAll(path.sep, '/');
}
