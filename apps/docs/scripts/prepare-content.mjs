#!/usr/bin/env node

import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  assistantUiDocsCatalog,
} from './docs-playground-catalog.mjs';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspaceRoot = path.resolve(appRoot, '..', '..');
const sourceRoot = path.join(workspaceRoot, '.docs');
const generatedRoot = path.join(appRoot, '.generated');
const docsRoot = path.join(generatedRoot, 'docs');

const publishedDocs = new Map([
  ['verification.md', 'operations/verification.md'],
  ['release-governance.md', 'operations/release-governance.md'],
  ['agent-native/capability-map.md', 'agent-native/capability-map.md'],
  ['architecture/docs-web-decisions.md', 'architecture/docs-web-decisions.md'],
  ['architecture/docs-web-ia.md', 'architecture/docs-web-ia.md'],
  ['architecture/docs-web-source-policy.md', 'architecture/docs-web-source-policy.md'],
  ['architecture/docs-web-api-reference-runway.md', 'architecture/docs-web-api-reference-runway.md'],
  ['architecture/workspace-composition.md', 'architecture/workspace-composition.md'],
  ['architecture/workspace-composition-decisions.md', 'architecture/workspace-composition-decisions.md'],
  ['architecture/workspace-composition-kernel.md', 'architecture/workspace-composition-kernel.md'],
  ['architecture/workspace-composition-module-authoring.md', 'architecture/workspace-composition-module-authoring.md'],
  [
    'architecture/workspace-composition-namespace-diagnostics-versioning.md',
    'architecture/workspace-composition-namespace-diagnostics-versioning.md',
  ],
  ['architecture/workspace-composition-react-render-runtime.md', 'architecture/workspace-composition-react-render-runtime.md'],
  ['architecture/workspace-composition-security-trust.md', 'architecture/workspace-composition-security-trust.md'],
  ['architecture/workspace-composition-surface-migration-map.md', 'architecture/workspace-composition-surface-migration-map.md'],
  ['architecture/workspace-composition-v0-roadmap.md', 'architecture/workspace-composition-v0-roadmap.md'],
  ['guides/workspace-composition-10-minute-developer-happy-path.md', 'guides/workspace-composition-10-minute-developer-happy-path.md'],
  ['ops/cloudflare-pages-docs.md', 'ops/cloudflare-pages-docs.md'],
  ['ops/cloudflare-pages-storybook.md', 'ops/cloudflare-pages-storybook.md'],
  ['ops/release-deploy-runbook.md', 'ops/release-deploy-runbook.md'],
  ['ops/secrets-and-environments.md', 'ops/secrets-and-environments.md'],
  ['ops/smoke-checks.md', 'ops/smoke-checks.md'],
  ['packages/assistant-composition.md', 'packages/assistant-composition.md'],
  ['packages/assistant-protocol.md', 'packages/assistant-protocol.md'],
  ['packages/assistant-ui.md', 'packages/assistant-ui.md'],
  ['packages/claude-workspace.md', 'packages/claude-workspace.md'],
  ['packages/data-lab-module.md', 'packages/data-lab-module.md'],
  ['security/supply-chain.md', 'security/supply-chain.md'],
]);

await removeGeneratedRoot();
await mkdir(docsRoot, { recursive: true });

await writeGeneratedPage('index.md', `---
id: index
slug: /
title: Maya Workspace Composition
---

import MayaMentalModel from '@site/src/components/MayaMentalModel';
import PackageBoundaryMap from '@site/src/components/PackageBoundaryMap';
import StorybookPreviewGrid from '@site/src/components/StorybookPreviewGrid';

# Maya Workspace Composition

Add trusted assistant modules with explicit composition, host-owned runtime, and scoped React rendering. Maya keeps registries visible at build time and keeps runtime installs out of the product path.

<div className="maya-hero-actions">
  <a className="button button--primary button--lg" href="/guides/workspace-composition-10-minute-developer-happy-path">Run the 10-minute path</a>
  <a className="button button--secondary button--lg" href="/components">Open interactive components</a>
  <a className="button button--secondary button--lg" href="/composition">Inspect composition</a>
</div>

<section className="maya-visual" aria-labelledby="maya-paths-title">
  <div className="maya-section-heading">
    <p className="maya-eyebrow">Choose your path</p>
    <h2 id="maya-paths-title">Start from the job you have today</h2>
  </div>
  <div className="maya-card-grid maya-card-grid--four">
    <a className="maya-action-card" href="/guides/workspace-composition-10-minute-developer-happy-path">
      <h3>Module author</h3>
      <p>Add a trusted React module, bind host runtime, provide a render pack, and validate coverage.</p>
    </a>
    <a className="maya-action-card" href="/packages/claude-workspace">
      <h3>Host app</h3>
      <p>Wire Claude workspace product defaults through explicit composition and route-first rendering.</p>
    </a>
    <a className="maya-action-card" href="/packages/assistant-ui">
      <h3>UI consumer</h3>
      <p>Use Assistant UI components, scoped tokens, route rendering, Storybook states, and a11y guidance.</p>
    </a>
    <a className="maya-action-card" href="/operations/verification">
      <h3>Maintainer</h3>
      <p>Run the docs, package, surface, and release gates that prove the integration stayed coherent.</p>
    </a>
  </div>
</section>

<MayaMentalModel />

<PackageBoundaryMap />

<StorybookPreviewGrid />
`);

const sourceFiles = await listMarkdownFiles(sourceRoot);
for (const sourcePath of sourceFiles) {
  const sourceRelative = path.relative(sourceRoot, sourcePath).replaceAll('\\', '/');
  const targetRelative = publishedDocs.get(sourceRelative);
  if (!targetRelative) continue;
  const targetPath = path.join(docsRoot, targetRelative);
  const source = enhancePublishedDoc(targetRelative, await readFile(sourcePath, 'utf8'));
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, withGeneratedHeader(sourceRelative, targetRelative, source), 'utf8');
}

await writeGeneratedPage('packages/index.md', `---
title: Packages
---

import PackageBoundaryMap from '@site/src/components/PackageBoundaryMap';

# Choose A Package

Maya packages split public consumption contracts from workspace-private validation packages. Start with the package that matches your integration surface, then follow the linked guide for exact imports and verification commands.

<PackageBoundaryMap />
`);

await writeGeneratedPage('architecture/index.md', `---
title: Architecture
---

import MayaMentalModel from '@site/src/components/MayaMentalModel';

# Architecture

Start with the workspace composition mental model, then drill into focused specs only when you need implementation or maintainer detail.

<MayaMentalModel />

<div className="maya-card-grid maya-card-grid--three">
  <a className="maya-action-card" href="/architecture/workspace-composition">
    <h3>Workspace composition overview</h3>
    <p>The responsibility split, current product-kit path, and migration direction.</p>
  </a>
  <a className="maya-action-card" href="/architecture/workspace-composition-module-authoring">
    <h3>Module authoring</h3>
    <p>Package, contract, render pack, CSS, state, and conformance rules.</p>
  </a>
  <a className="maya-action-card" href="/architecture/workspace-composition-kernel">
    <h3>Composition kernel</h3>
    <p>Policy, diagnostics, ordering, runtime status, and required render handles.</p>
  </a>
</div>
`);

await writeGeneratedPage('operations/index.md', `---
title: Operations
---

# Operations And Governance

Use this section when you need to prove a docs, package, UI, or release change is safe.

<div className="maya-card-grid maya-card-grid--three">
  <a className="maya-action-card" href="/operations/verification">
    <h3>Verification</h3>
    <p>Docs, package, Storybook, protocol, and release gates.</p>
  </a>
  <a className="maya-action-card" href="/operations/release-governance">
    <h3>Release governance</h3>
    <p>Readiness, versioning, package artifacts, changelog, and release policy.</p>
  </a>
  <a className="maya-action-card" href="/ops/cloudflare-pages-docs">
    <h3>Docs deployment</h3>
    <p>Cloudflare Pages settings, build command, headers, smoke checks, and rollback.</p>
  </a>
</div>
`);

await writeGeneratedPage('components/index.md', `---
title: Components
---

import { ComponentsIndex } from '@site/src/components/playground/AssistantUiPlaygrounds';

# Components

Every public \`@maya/assistant-ui\` entry gets a registry-backed docs page with install, import, usage, live preview, accessibility, state, and host-boundary guidance.

<ComponentsIndex />
`);

for (const entry of assistantUiDocsCatalog) {
  await writeGeneratedPage(`components/${entry.slug}.md`, `---
title: ${entry.title}
---

import ComponentReference from '@site/src/components/playground/AssistantUiPlaygrounds';

# ${entry.title}

${entry.summary}

<ComponentReference specifier="${entry.specifier}" />
`);
}

await writeGeneratedPage('patterns/index.md', `---
title: Patterns
---

import { PatternsIndex } from '@site/src/components/playground/AssistantUiPlaygrounds';

# Patterns

Patterns show how lower-level components become higher-level assistant product states.

<PatternsIndex />
`);

await writeGeneratedPage('composition/index.md', `---
title: Composition
---

import { CompositionGuide } from '@site/src/components/playground/AssistantUiPlaygrounds';

# Composition

Trace the full path from a module contract through Claude workspace runtime, Assistant UI render runtime, render packs, and host-owned route rendering.

<CompositionGuide />
`);

await writeGeneratedPage('tokens/index.md', `---
title: Tokens
---

import { TokensGuide } from '@site/src/components/playground/AssistantUiPlaygrounds';

# Tokens

Use the token manifest and CSS asset matrix to pick public theme inputs without depending on private implementation values.

<TokensGuide />
`);

await writeGeneratedPage('reference/component-states.md', `---
title: Component States
---

import StorybookPreviewGrid from '@site/src/components/StorybookPreviewGrid';
import ComponentPlayground from '@site/src/components/ComponentPlayground';

# Component States

Use the embedded playground for quick component-state exploration, then open Storybook for the full executable matrix.

<ComponentPlayground />

## Storybook State Matrix

Storybook remains the source for exhaustive component previews, interaction coverage, themes, and edge cases.

<StorybookPreviewGrid />

## Direct State Links

- [Component State Matrix](https://storybook.mayadev.cloud/?path=/story/assistant-ui-product-docs--component-state-matrix)
- [Chat Composer](https://storybook.mayadev.cloud/?path=/story/assistant-ui-public-components--chat-composer)
- [Settings General](https://storybook.mayadev.cloud/?path=/story/assistant-ui-public-components--settings-general)
- [Streaming With Tool Activity](https://storybook.mayadev.cloud/?path=/story/assistant-ui-message-states--streaming-with-tool-activity)
- [Workspace Playground](https://storybook.mayadev.cloud/?path=/story/assistant-ui-workspace-compositions--workspace-playground)

Storybook remains the source for executable component previews. Long-form package guidance remains in [Assistant UI](/packages/assistant-ui).
`);

const apiReferencePath = path.join(docsRoot, 'reference', 'api.md');
await mkdir(path.dirname(apiReferencePath), { recursive: true });
await writeFile(
  apiReferencePath,
  `---
title: API Reference
---

<!-- Generated by apps/docs/scripts/prepare-content.mjs. -->

# API Reference

This v0 reference is generated from package export maps. It intentionally stops at entry-level coverage until the planned declaration generator can publish symbol tables from package declarations.

${await buildApiReferenceMarkdown()}

Generator inputs, output routes, and reopen criteria remain governed by DOCS-ADR-004. Do not hand-write symbol tables here until that generator exists.
`,
  'utf8',
);

await writeSearchIndex();

await cp(path.join(appRoot, 'static'), path.join(generatedRoot, 'static-snapshot'), {
  recursive: true,
  force: true,
});

function withGeneratedHeader(sourceRelative, targetRelative, source) {
  const frontMatter = targetRelative === 'index.md'
    ? `---
id: index
slug: /
title: Maya Documentation
---

`
    : '';

  return `${frontMatter}<!-- Generated from .docs/${sourceRelative}. Edit the source file, not apps/docs/.generated. -->

${source.trim()}
`;
}

function enhancePublishedDoc(targetRelative, source) {
  if (targetRelative === 'guides/workspace-composition-10-minute-developer-happy-path.md') {
    return [
      "import HappyPathStepper from '@site/src/components/HappyPathStepper';",
      "import TroubleshootingMatrix from '@site/src/components/TroubleshootingMatrix';",
      '',
      injectAfterFirstHeading(source, [
        '<HappyPathStepper />',
        '',
        '<TroubleshootingMatrix />',
      ].join('\n')),
    ].join('\n');
  }

  if (targetRelative === 'packages/data-lab-module.md') {
    return [
      "import TroubleshootingMatrix from '@site/src/components/TroubleshootingMatrix';",
      '',
      injectAfterFirstHeading(source, '<TroubleshootingMatrix />'),
    ].join('\n');
  }

  return source;
}

async function buildApiReferenceMarkdown() {
  const packageReferences = [
    {
      label: 'Assistant Composition',
      packageJsonPath: path.join(workspaceRoot, 'projects', 'assistant-composition', 'package.json'),
      packageGuide: '/packages/assistant-composition',
      publicStatus: 'Public package',
    },
    {
      label: 'Assistant UI',
      packageJsonPath: path.join(workspaceRoot, 'projects', 'claude-ui', 'package.json'),
      packageGuide: '/packages/assistant-ui',
      publicStatus: 'Public package',
    },
    {
      label: 'Assistant Protocol',
      packageJsonPath: path.join(workspaceRoot, 'projects', 'claude-protocol', 'package.json'),
      packageGuide: '/packages/assistant-protocol',
      publicStatus: 'Public package',
    },
    {
      label: 'Claude Workspace',
      packageJsonPath: path.join(workspaceRoot, 'projects', 'claude-workspace', 'package.json'),
      packageGuide: '/packages/claude-workspace',
      publicStatus: 'Workspace-private product kit',
    },
    {
      label: 'Data Lab Module',
      packageJsonPath: path.join(workspaceRoot, 'projects', 'data-lab-module', 'package.json'),
      packageGuide: '/packages/data-lab-module',
      publicStatus: 'Workspace-private sample module',
    },
  ];

  const sections = [];
  for (const reference of packageReferences) {
    const packageJson = JSON.parse(await readFile(reference.packageJsonPath, 'utf8'));
    const exportRows = Object.keys(packageJson.exports ?? {}).map((exportKey) => {
      const specifier = packageSpecifier(packageJson.name, exportKey);
      const target = packageJson.exports[exportKey];
      const targetKind = typeof target === 'string' && target.endsWith('.css')
        ? 'CSS asset'
        : exportKey === './package.json'
          ? 'Metadata'
          : 'TypeScript entry';

      return `| \`${specifier}\` | ${targetKind} | ${reference.publicStatus} |`;
    });

    sections.push([
      `## ${reference.label}`,
      '',
      `Package guide: [${packageJson.name}](${reference.packageGuide})`,
      '',
      '| Export specifier | Kind | Status |',
      '| --- | --- | --- |',
      ...exportRows,
    ].join('\n'));
  }

  return sections.join('\n\n');
}

function packageSpecifier(packageName, exportKey) {
  if (exportKey === '.') return packageName;
  return `${packageName}/${exportKey.slice(2)}`;
}

async function writeSearchIndex() {
  const docsFiles = await listMarkdownFiles(docsRoot);
  const entries = [];

  for (const filePath of docsFiles) {
    const relativePath = path.relative(docsRoot, filePath).replaceAll('\\', '/');
    const source = await readFile(filePath, 'utf8');
    const { body, frontMatter } = parseFrontMatter(source);
    const title = frontMatter.title ?? body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? titleFromPath(relativePath);
    const routePath = routePathForDoc(relativePath, frontMatter);
    const content = stripSearchText(body);

    entries.push({
      id: relativePath.replace(/\.mdx?$/, ''),
      path: routePath,
      section: relativePath === 'index.md' ? 'start' : relativePath.split('/')[0] ?? 'docs',
      title,
      content,
    });
  }

  entries.sort((left, right) => left.path.localeCompare(right.path));
  await writeFile(
    path.join(generatedRoot, 'search-index.json'),
    `${JSON.stringify({ generatedAt: new Date().toISOString(), entries }, null, 2)}\n`,
    'utf8',
  );
}

function parseFrontMatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { body: source, frontMatter: {} };

  const frontMatter = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!field) continue;
    frontMatter[field[1]] = field[2].replace(/^['"]|['"]$/g, '').trim();
  }

  return {
    body: source.slice(match[0].length),
    frontMatter,
  };
}

function routePathForDoc(relativePath, frontMatter) {
  if (frontMatter.slug) return frontMatter.slug;

  const withoutExtension = relativePath.replace(/\.mdx?$/, '');
  if (withoutExtension === 'index') return '/';
  if (withoutExtension.endsWith('/index')) return `/${withoutExtension.slice(0, -'/index'.length)}`;
  return `/${withoutExtension}`;
}

function titleFromPath(relativePath) {
  return relativePath
    .replace(/\.mdx?$/, '')
    .split('/')
    .at(-1)
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function stripSearchText(source) {
  return source
    .replace(/^import\s+.+$/gm, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[`*_#>{}|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 5000);
}

function injectAfterFirstHeading(source, insertion) {
  return source.replace(/^(# .+?\r?\n)/, `$1\n${insertion}\n`);
}

async function listMarkdownFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMarkdownFiles(entryPath)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(entryPath);
    }
  }
  return files.sort((left, right) => left.localeCompare(right));
}

async function writeGeneratedPage(targetRelative, source) {
  const targetPath = path.join(docsRoot, targetRelative);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(
    targetPath,
    withGeneratedPageMarker(source),
    'utf8',
  );
}

function withGeneratedPageMarker(source) {
  const trimmed = source.trim();
  const frontMatterMatch = trimmed.match(/^(---\r?\n[\s\S]*?\r?\n---)(?:\r?\n)?/);
  if (!frontMatterMatch) {
    return `<!-- Generated by apps/docs/scripts/prepare-content.mjs. Edit the generator, not apps/docs/.generated. -->

${trimmed}
`;
  }

  const frontMatter = frontMatterMatch[1];
  const body = trimmed.slice(frontMatterMatch[0].length).trim();
  return `${frontMatter}

<!-- Generated by apps/docs/scripts/prepare-content.mjs. Edit the generator, not apps/docs/.generated. -->

${body}
`;
}

async function removeGeneratedRoot() {
  const retryableCodes = new Set(['EBUSY', 'ENOTEMPTY', 'EPERM']);
  for (let attempt = 1; attempt <= 8; attempt += 1) {
    try {
      await rm(generatedRoot, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!retryableCodes.has(error?.code) || attempt === 8) throw error;
      await delay(100 * attempt);
    }
  }
}
