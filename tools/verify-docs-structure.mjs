#!/usr/bin/env node

import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const requiredDocs = [
  {
    path: 'README.md',
    h1: '# maya',
    includes: [
      '.docs/verification.md',
      '.docs/packages/assistant-ui.md',
      '.docs/packages/assistant-protocol.md',
      '.docs/agent-native/capability-map.md',
      '.docs/security/supply-chain.md',
    ],
    forbidden: [
      '## Verification',
      '`pnpm verify` runs protocol contract checks',
      '`pnpm release:gate` runs a frozen install',
    ],
  },
  {
    path: '.docs/README.md',
    h1: '# Maya Documentation Scaffold',
    includes: [
      'packages/assistant-ui.md',
      'packages/assistant-protocol.md',
      'verification.md',
      'agent-native/capability-map.md',
      'security/supply-chain.md',
      'node tools/verify-docs-structure.mjs',
      'node tools/verify-agent-capability-map.mjs',
      'node tools/verify-supply-chain.mjs',
      'Summaries can include `checkedAt` timestamps for audit logs',
      'The `.docs` tree is the only package documentation source',
    ],
  },
  {
    path: '.docs/verification.md',
    h1: '# Maya Verification Guide',
    includes: [
      '`pnpm build` builds the protocol, UI, web, and backend packages',
      '`pnpm verify:full` runs `pnpm build`, `pnpm verify:web-bundle-budget`, UI bundle budgets, UI render budgets, and then `pnpm verify:built`',
      '`pnpm release:gate` runs a frozen install, early clean/source-boundary gates, package build and boundary checks',
      'docs/DX checks, supply-chain checks, and the final git diff plus untracked-file clean check',
      '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence',
      '`pnpm verify:chat-surface` compares controlled local Chat create/follow-up browser smoke evidence',
      'Coverage details and evidence ids are intentionally not duplicated here',
    ],
    forbidden: [
      'now also includes',
      'the current suite checks',
      'currently checks',
      'also guards',
      '2026-06-',
    ],
  },
  {
    path: '.docs/packages/assistant-ui.md',
    h1: '# Assistant UI Package',
    includes: [
      '@maya/assistant-ui',
      '@maya/assistant-ui/workspace',
      '@maya/assistant-ui/routes',
      'AssistantWorkspace',
      'tools/verify-agent-capability-map.mjs',
      'no duplicate docs',
    ],
  },
  {
    path: '.docs/packages/assistant-protocol.md',
    h1: '# Assistant Protocol Package',
    includes: [
      '@maya/assistant-protocol',
      '@maya/assistant-protocol/official',
      'officialChatCompletionRequestBody',
      'officialChatStreamPayloadBody',
      'second documentation truth',
    ],
  },
  {
    path: '.docs/agent-native/capability-map.md',
    h1: '# Agent-Native Capability Map',
    includes: [
      '| Controller | Callback | Protocol | Backend | Evidence | Status |',
      'AssistantWorkspaceShellController',
      'AssistantWorkspaceChatController',
      'AssistantWorkspaceProjectsController',
      'AssistantWorkspaceSettingsController',
      'AssistantWorkspaceArtifactsController',
      'AssistantWorkspaceDirectoryController',
      '`implemented`',
      '`local-ui`',
      '`manual-boundary`',
    ],
  },
  {
    path: '.docs/security/supply-chain.md',
    h1: '# Supply Chain Rules',
    includes: [
      'static and offline',
      'description',
      'license',
      'repository.directory',
      'workspace:*',
      'postinstall',
      'duplicate truth',
      '.tmp/reports/supply-chain.json',
      'node tools/verify-supply-chain.mjs',
    ],
  },
];

await main();

async function main() {
  for (const doc of requiredDocs) {
    await checkDoc(doc);
  }

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    docs: requiredDocs.map((doc) => doc.path),
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function checkDoc(doc) {
  const absolutePath = path.join(workspace, doc.path);
  const exists = await fileExists(absolutePath);
  compareEquals(`${doc.path}.exists`, true, exists);
  if (!exists) return;

  const content = await readFile(absolutePath, 'utf8');
  const lines = content.split(/\r?\n/);
  compareEquals(`${doc.path}.h1`, doc.h1, lines[0]);
  compareEquals(`${doc.path}.nonEmpty`, true, content.trim().length > 0);
  compareEquals(`${doc.path}.noTabs`, false, /\t/.test(content));
  compareEquals(`${doc.path}.noTodoMarkers`, false, /\b(?:TODO|TBD|FIXME)\b/i.test(content));

  for (const expected of doc.includes) {
    compareEquals(`${doc.path}.includes:${expected}`, true, content.includes(expected));
  }
  for (const forbidden of doc.forbidden ?? []) {
    compareEquals(`${doc.path}.excludes:${forbidden}`, false, content.includes(forbidden));
  }
}

async function fileExists(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile();
  } catch {
    return false;
  }
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
