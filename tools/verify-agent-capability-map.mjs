#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const controllersTypesPath = path.join(workspace, 'projects', 'claude-ui', 'src', 'types', 'workspace', 'controllers.ts');
const capabilityMapPath = path.join(workspace, '.docs', 'agent-native', 'capability-map.md');
const actionsRoot = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions');
const allowedStatuses = new Set(['implemented', 'local-ui', 'manual-boundary', 'deferred']);
const verifierEvidenceIds = new Set(['sidebar-surface', 'ui-a11y', 'ui-stories']);
const checks = [];

await main();

async function main() {
  const [controllersTypes, markdown, actionEntries] = await Promise.all([
    readFile(controllersTypesPath, 'utf8'),
    readFile(capabilityMapPath, 'utf8'),
    readdir(actionsRoot, { withFileTypes: true }),
  ]);
  const actionIds = new Set(actionEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
  const callbacks = extractControllerCallbacks(controllersTypes);
  const rows = parseCapabilityRows(markdown);
  const callbackNames = callbacks.map((callback) => callback.callback);
  const rowNames = rows.map((row) => row.callback);

  compareEquals('source.callbacks.unique', [], duplicateValues(callbackNames));
  compareEquals('map.callbacks.unique', [], duplicateValues(rowNames));
  compareEquals('map.callbacks.missing', [], callbackNames.filter((callback) => !rowNames.includes(callback)));
  compareEquals('map.callbacks.extra', [], rowNames.filter((callback) => !callbackNames.includes(callback)));
  compareEquals('map.rowCount', callbackNames.length, rows.length);

  const callbackByName = new Map(callbacks.map((callback) => [callback.callback, callback]));
  for (const row of rows) {
    const expected = callbackByName.get(row.callback);
    compareEquals(`${row.callback}.controller`, expected?.controller, row.controller);
    compareEquals(`${row.callback}.protocol.present`, true, nonEmptyString(row.protocol));
    compareEquals(`${row.callback}.backend.present`, true, nonEmptyString(row.backend));
    compareEquals(`${row.callback}.evidence.present`, true, nonEmptyString(row.evidence));
    compareEquals(`${row.callback}.status.allowed`, true, allowedStatuses.has(row.status));

    if (row.status === 'implemented') {
      compareEquals(`${row.callback}.implemented.backend`, false, row.backend.startsWith('none:'));
    }

    if (row.status === 'local-ui') {
      compareEquals(`${row.callback}.localUi.backend`, true, row.backend.startsWith('none:') || row.backend.includes('browser'));
    }

    for (const evidenceId of evidenceIds(row.evidence)) {
      compareEquals(`${row.callback}.evidence.${evidenceId}.known`, true, actionIds.has(evidenceId) || verifierEvidenceIds.has(evidenceId));
    }
  }

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    controllersTypesPath: relativePath(controllersTypesPath),
    capabilityMapPath: relativePath(capabilityMapPath),
    callbacks: callbackNames,
    rows: rowNames,
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

function extractControllerCallbacks(source) {
  const callbacks = [];
  const interfacePattern = /export interface (AssistantWorkspace[A-Za-z]+Controller) \{([\s\S]*?)\n\}/g;
  for (const match of source.matchAll(interfacePattern)) {
    const controller = match[1];
    const body = match[2];
    for (const callbackMatch of body.matchAll(/\n\s+(on[A-Z][A-Za-z0-9]+)\??:/g)) {
      callbacks.push({ controller, callback: callbackMatch[1] });
    }
  }
  return callbacks;
}

function parseCapabilityRows(markdown) {
  const lines = markdown.split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim() === '| Controller | Callback | Protocol | Backend | Evidence | Status |');
  compareAtLeast('map.header.exists', headerIndex, 0);
  if (headerIndex === -1) return [];

  const separator = lines[headerIndex + 1]?.trim();
  compareEquals('map.header.separator', '| --- | --- | --- | --- | --- | --- |', separator);

  const rows = [];
  for (const line of lines.slice(headerIndex + 2)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) break;
    if (trimmed.includes('---')) continue;

    const cells = trimmed.slice(1, -1).split('|').map((cell) => cell.trim());
    compareEquals(`map.row.${rows.length}.cellCount`, 6, cells.length);
    if (cells.length !== 6) continue;

    rows.push({
      controller: cells[0],
      callback: cells[1],
      protocol: cells[2],
      backend: cells[3],
      evidence: cells[4],
      status: cells[5],
    });
  }
  return rows;
}

function evidenceIds(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function duplicateValues(items) {
  const seen = new Set();
  const duplicates = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicates.add(item);
    seen.add(item);
  }
  return [...duplicates].sort();
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, minimum, actual });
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
