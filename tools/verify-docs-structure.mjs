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
      '.docs/release-governance.md',
      '.docs/architecture/workspace-composition.md',
      '.docs/architecture/workspace-composition-decisions.md',
      '.docs/architecture/workspace-composition-v0-roadmap.md',
      '.docs/architecture/workspace-composition-linear-backlog.md',
      'SECURITY.md',
      'CHANGELOG.md',
      '.github/CODEOWNERS',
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
      'architecture/workspace-composition.md',
      'architecture/workspace-composition-decisions.md',
      'architecture/workspace-composition-v0-roadmap.md',
      'architecture/workspace-composition-linear-backlog.md',
      'verification.md',
      'release-governance.md',
      'agent-native/capability-map.md',
      'security/supply-chain.md',
      '../SECURITY.md',
      '../CHANGELOG.md',
      '../.github/CODEOWNERS',
      'node tools/verify-docs-structure.mjs',
      'node tools/verify-agent-capability-map.mjs',
      'pnpm security:supply-chain',
      'Summaries can include `checkedAt` timestamps for audit logs',
      'The `.docs` tree is the only package documentation source',
      'Root release governance, security policy, changelog, and ownership files document repository operations only',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition.md',
    h1: '# Workspace Composition Architecture',
    includes: [
      'Modules declare. Host resolves. Composer composes. Workspace renders.',
      'Module declares contract.',
      'Host resolves runtime.',
      '@maya/assistant-composition',
      '@maya/assistant-ui',
      '@maya/claude-workspace',
      'The system is modeled around module instances, not packages.',
      'Modules are UI adapters for host capabilities. They are not state containers.',
      'Modules declare contracts. Hosts resolve runtime.',
      'Phase one supports high-cohesion extension points',
      'Modules should not hard-code where their settings appear in the UI.',
      'WorkspaceComposition',
      'typed opaque render handles',
      'No global render registry or import-time auto-registration is allowed in phase one.',
      'B-Lite Runtime Helper',
      'Migration Stages',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-decisions.md',
    h1: '# Workspace Composition Decision Register',
    includes: [
      'Host resolves runtime.',
      'Composer composes structure.',
      'Render runtime executes UI.',
      'ClaudeWorkspace packages product defaults.',
      'Modules are trusted React UI adapters, not state/runtime owners.',
      'WCP-ADR-001: Responsibility Split',
      'WCP-ADR-002: Headless Composition Package',
      'WCP-ADR-003: Opaque Render Handles',
      'WCP-ADR-004: Scoped React Render Runtime',
      'WCP-ADR-005: Module Instance Is The Unit',
      'WCP-ADR-006: Module Contributions Are Namespaced',
      'WCP-ADR-007: Modules Do Not Own Persistent State',
      'WCP-ADR-008: Grants Are UI Activation Contracts',
      'WCP-ADR-009: Build-Time Trusted React Modules',
      'WCP-ADR-010: Explicit v0 Composition Policy',
      'descriptor-level ownership replacement through explicit composition policy',
      'WCP-ADR-011: No Local Built-In Page Patching',
      'WCP-ADR-012: No Default Text Message Override In v0',
      'WCP-ADR-013: Semantic Configuration And Integration Surfaces',
      'WCP-ADR-014: One Pipeline, Two Facades',
      'WCP-ADR-015: Diagnostics Are Product Inputs',
      'WCP-ADR-016: CSS Is Scoped To Assistant UI',
      'Reopen Process',
      'Owner approval follows `.github/CODEOWNERS` for `.docs/architecture` unless superseded by an explicit Linear project owner',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-v0-roadmap.md',
    h1: '# Workspace Composition Platform v0 Roadmap',
    includes: [
      'Phase 0: Decision Freeze And Specs',
      'Phase 1: Headless Composition Kernel',
      'Phase 2: Claude Built-Ins As Contributions',
      'Phase 3: Scoped React Render Runtime',
      'Phase 4: Composition-Based Workspace Rendering',
      'Phase 5: Developer Module Happy Path',
      'Phase 6: Release Gates And Documentation',
      'Host resolves runtime.',
      'Composer composes structure.',
      'Render runtime executes UI.',
      'ClaudeWorkspace packages product defaults.',
      'Modules are trusted React UI adapters, not state/runtime owners.',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-linear-backlog.md',
    h1: '# Workspace Composition Platform v0 Linear Backlog',
    includes: [
      'Project name: Maya Workspace Composition Platform v0',
      'WCP-001: Publish canonical decision register',
      'WCP-002: Write module authoring spec v0',
      'WCP-003: Write namespace, diagnostics, and versioning spec',
      'WCP-004: Write security and trust model v0',
      'WCP-005: Write composition kernel spec v0',
      'WCP-006: Write React render runtime spec v0',
      'WCP-007: Scaffold `@maya/assistant-composition`',
      'WCP-015: Implement `ReactRenderRuntime` foundation',
      'WCP-021: Build first-party sample module',
      'Top Five Start Issues',
      'Remaining Open Decisions',
    ],
  },
  {
    path: '.docs/release-governance.md',
    h1: '# Release Governance',
    includes: [
      '.docs/verification.md',
      '.docs/security/supply-chain.md',
      '.docs/packages',
      '.github/CODEOWNERS',
      'pnpm verify:docs-dx',
      'node tools/verify-docs-structure.mjs',
      'node tools/verify-docs-api-parity.mjs',
      'pnpm security:supply-chain',
      'pnpm release:gate',
      'CHANGELOG.md',
      'SECURITY.md',
      'When npm publish runs from a semver tag',
      'When npm publish runs from `main`',
      'Package API classifiers use the highest reported level',
      'must not choose a lower level for a published package',
      'Package-root changelogs are intentionally not used',
      'package-root `README.md`',
      'Release artifacts must not carry duplicate documentation truth',
      'routes review for publishable packages',
    ],
  },
  {
    path: 'SECURITY.md',
    h1: '# Security Policy',
    includes: [
      '@maya/assistant-ui',
      '@maya/assistant-protocol',
      '.docs/security/supply-chain.md',
      'https://github.com/ppppangu/maya/security/advisories/new',
      'CHANGELOG.md',
      '.docs/release-governance.md',
      'static docs and supply-chain checks',
    ],
  },
  {
    path: 'CHANGELOG.md',
    h1: '# Changelog',
    includes: [
      'workspace-level release, security, governance, and user-facing changes',
      '.docs/packages/assistant-ui.md',
      '.docs/packages/assistant-protocol.md',
      'package-root changelogs are intentionally not used',
      '## Unreleased',
      'Use `Unreleased` for merged changes that have not been tagged',
    ],
  },
  {
    path: '.github/CODEOWNERS',
    h1: '# Repository Owners',
    includes: [
      '* @ppppangu',
      '/projects/claude-ui/ @ppppangu',
      '/projects/claude-protocol/ @ppppangu',
      '/.docs/security/ @ppppangu',
      '/tools/verify-public-api-surface.mjs @ppppangu',
      '/tools/verify-supply-chain.mjs @ppppangu',
    ],
  },
  {
    path: '.docs/verification.md',
    h1: '# Maya Verification Guide',
    includes: [
      '`pnpm build` builds the protocol, UI, web, and backend packages',
        '`pnpm verify:full` runs `pnpm build`, web/UI bundle budgets, UI render budgets, and then `pnpm verify:built`',
      '`pnpm release:gate` runs a frozen install, early clean/source-boundary gates, package build and boundary checks',
      'public `.d.ts` release-impact classification',
      'highest required level',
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
      'API Change Scope',
      'The public package API includes export specifiers',
      'Private source paths, Storybook fixtures, host adapters, generated reports, and `.tmp` artifacts are outside the package API',
      'snapshots bundled `.d.ts` files and classifies declaration changes',
      'Byte-only declaration changes',
      'Adding optional view-model fields',
      'adding required fields',
      'highest reported level',
      'Production Readiness / Adoption Playbook',
      'Full assistant workspace',
      'Focused assistant surface',
      'Shared or signed-out surface',
      'Token or route integration',
      'Storybook product states',
      'consumer smoke',
      'Host-specific notes link back to this guide',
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
      '.docs/release-governance.md',
      'SECURITY.md',
      'CHANGELOG.md',
      '.github/CODEOWNERS',
      '.tmp/reports/supply-chain.json',
      'pnpm security:supply-chain',
      'must not replace or duplicate the package consumption guides',
    ],
  },
];

await main();

async function main() {
  for (const doc of requiredDocs) {
    await checkDoc(doc);
  }
  await checkCodeowners();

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
  checkNoDuplicatePackageDocs(doc.path, content);
}

function checkNoDuplicatePackageDocs(docPath, content) {
  if (docPath.startsWith('.docs/packages/')) return;

  for (const forbidden of [
    'pnpm add @maya/assistant-ui react react-dom',
    '| Package path | Use when | Exported symbols |',
    '| Peer | Range | Required | Notes |',
    '## Subentry Import Matrix',
    '## Peer Dependencies',
  ]) {
    compareEquals(`${docPath}.noPackageGuideCopy:${forbidden}`, false, content.includes(forbidden));
  }
}

async function checkCodeowners() {
  const codeownersPath = path.join(workspace, '.github', 'CODEOWNERS');
  const content = await readFile(codeownersPath, 'utf8');
  const activeRules = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/));
  const activeRuleMap = new Map(activeRules.map(([pattern, ...owners]) => [pattern, owners.join(' ')]));

  for (const [pattern, owners] of [
    ['*', '@ppppangu'],
    ['/projects/claude-ui/', '@ppppangu'],
    ['/projects/claude-protocol/', '@ppppangu'],
    ['/.github/', '@ppppangu'],
    ['/.docs/security/', '@ppppangu'],
    ['/tools/verify-docs-structure.mjs', '@ppppangu'],
    ['/tools/verify-docs-api-parity.mjs', '@ppppangu'],
    ['/tools/verify-agent-capability-map.mjs', '@ppppangu'],
    ['/tools/verify-public-api-surface.mjs', '@ppppangu'],
    ['/tools/verify-supply-chain.mjs', '@ppppangu'],
  ]) {
    compareEquals(`.github/CODEOWNERS.activeRule:${pattern}`, owners, activeRuleMap.get(pattern));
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
