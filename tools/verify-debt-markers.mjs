#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scanRoots = ['projects', 'tools'];
const excludedDirectoryNames = new Set(['node_modules', 'dist', '.tmp']);
const sourceExtensions = new Set(['.cjs', '.css', '.cts', '.js', '.jsx', '.mjs', '.mts', '.scss', '.ts', '.tsx']);
const markerWords = ['TO' + 'DO', 'TB' + 'D', 'FIX' + 'ME'];
const markerPattern = new RegExp(`\\b(?:${markerWords.join('|')})\\b`, 'gi');
const allowedMarkerKeys = new Set([]);

const findings = [];
const scannedFiles = [];

for (const root of scanRoots) {
  scannedFiles.push(...(await listSourceFiles(path.join(workspace, root))));
}

for (const filePath of scannedFiles) {
  await checkFile(filePath);
}

const unapprovedFindings = findings.filter((finding) => !allowedMarkerKeys.has(finding.key));
const summary = {
  ok: unapprovedFindings.length === 0,
  checkedAt: new Date().toISOString(),
  scannedRoots: scanRoots,
  scannedFileCount: scannedFiles.length,
  markerCount: findings.length,
  allowlistCount: allowedMarkerKeys.size,
  failures: unapprovedFindings.map(({ key, ...finding }) => finding),
};

console.log(JSON.stringify(summary, null, 2));
if (unapprovedFindings.length) process.exitCode = 1;

async function listSourceFiles(directory) {
  const files = [];

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    const relativePath = normalizePath(path.relative(workspace, entryPath));

    if (entry.isDirectory()) {
      if (excludedDirectoryNames.has(entry.name) || isGeneratedPath(relativePath)) continue;
      files.push(...(await listSourceFiles(entryPath)));
      continue;
    }

    if (entry.isFile() && sourceExtensions.has(path.extname(entry.name)) && !isGeneratedPath(relativePath)) {
      files.push(entryPath);
    }
  }

  return files;
}

async function checkFile(filePath) {
  const source = await readFile(filePath, 'utf8');
  const relativeFile = normalizePath(path.relative(workspace, filePath));
  const lineStarts = getLineStarts(source);

  for (const comment of extractComments(source)) {
    markerPattern.lastIndex = 0;
    for (const match of comment.text.matchAll(markerPattern)) {
      const absoluteIndex = comment.start + match.index;
      const line = lineForIndex(lineStarts, absoluteIndex);
      const marker = match[0].toUpperCase();
      const key = `${relativeFile}:${line}:${marker}`;
      findings.push({
        key,
        file: relativeFile,
        line,
        marker,
        text: source.split(/\r?\n/)[line - 1]?.trim() ?? '',
      });
    }
  }
}

function extractComments(source) {
  const comments = [];
  let index = 0;
  let state = 'code';

  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];

    if (state === 'code') {
      if (char === "'") {
        state = 'single';
        index += 1;
      } else if (char === '"') {
        state = 'double';
        index += 1;
      } else if (char === '`') {
        state = 'template';
        index += 1;
      } else if (char === '/' && next === '/') {
        const start = index;
        index += 2;
        while (index < source.length && source[index] !== '\n' && source[index] !== '\r') index += 1;
        comments.push({ start, text: source.slice(start, index) });
      } else if (char === '/' && next === '*') {
        const start = index;
        index += 2;
        while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) index += 1;
        index = Math.min(index + 2, source.length);
        comments.push({ start, text: source.slice(start, index) });
      } else {
        index += 1;
      }
      continue;
    }

    if (char === '\\') {
      index += 2;
      continue;
    }

    if (
      (state === 'single' && char === "'") ||
      (state === 'double' && char === '"') ||
      (state === 'template' && char === '`')
    ) {
      state = 'code';
    }

    index += 1;
  }

  return comments;
}

function getLineStarts(source) {
  const starts = [0];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === '\n') starts.push(index + 1);
  }
  return starts;
}

function lineForIndex(lineStarts, index) {
  let low = 0;
  let high = lineStarts.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (lineStarts[mid] <= index && (mid === lineStarts.length - 1 || lineStarts[mid + 1] > index)) return mid + 1;
    if (lineStarts[mid] > index) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return lineStarts.length;
}

function isGeneratedPath(relativePath) {
  return /(^|\/)(?:__generated__|generated)(?:\/|$)|(?:^|[/.])generated[.-]|\.gen\./i.test(relativePath);
}

function normalizePath(value) {
  return value.replaceAll('\\', '/');
}
