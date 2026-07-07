#!/usr/bin/env node

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assistantUiDocsCatalog } from '../apps/docs/scripts/docs-playground-catalog.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const docsAppRoot = path.join(workspaceRoot, 'apps', 'docs');
const expectedSidebarDocIds = [
  'index',
  'guides/workspace-composition-10-minute-developer-happy-path',
  'packages/index',
  'components/index',
  ...assistantUiDocsCatalog.filter((entry) => entry.section === 'components').map((entry) => `components/${entry.slug}`),
  'patterns/index',
  ...assistantUiDocsCatalog.filter((entry) => entry.section === 'helpers').map((entry) => `components/${entry.slug}`),
  'composition/index',
  'tokens/index',
  ...assistantUiDocsCatalog.filter((entry) => entry.section === 'tokens').map((entry) => `components/${entry.slug}`),
  'components/styles-css',
  'components/tokens-css',
  'components/global-css',
  ...assistantUiDocsCatalog
    .filter((entry) => entry.section === 'assets' && !['styles-css', 'tokens-css', 'global-css'].includes(entry.slug))
    .map((entry) => `components/${entry.slug}`),
  ...assistantUiDocsCatalog.filter((entry) => entry.section === 'metadata').map((entry) => `components/${entry.slug}`),
  'packages/assistant-composition',
  'packages/assistant-ui',
  'packages/assistant-protocol',
  'packages/claude-workspace',
  'packages/data-lab-module',
  'architecture/index',
  'architecture/workspace-composition',
  'architecture/workspace-composition-module-authoring',
  'architecture/workspace-composition-kernel',
  'architecture/workspace-composition-namespace-diagnostics-versioning',
  'architecture/workspace-composition-react-render-runtime',
  'architecture/workspace-composition-security-trust',
  'architecture/workspace-composition-decisions',
  'architecture/workspace-composition-v0-roadmap',
  'architecture/workspace-composition-surface-migration-map',
  'operations/index',
  'operations/verification',
  'operations/release-governance',
  'security/supply-chain',
  'architecture/docs-web-ia',
  'architecture/docs-web-decisions',
  'architecture/docs-web-source-policy',
  'architecture/docs-web-api-reference-runway',
  'ops/cloudflare-pages-docs',
  'ops/cloudflare-pages-storybook',
  'ops/release-deploy-runbook',
  'ops/secrets-and-environments',
  'ops/smoke-checks',
  'reference/api',
  'reference/component-states',
  'agent-native/capability-map',
];
const expectedPublishedSources = [
  'verification.md',
  'release-governance.md',
  'agent-native/capability-map.md',
  'architecture/docs-web-decisions.md',
  'architecture/docs-web-ia.md',
  'architecture/docs-web-source-policy.md',
  'architecture/docs-web-api-reference-runway.md',
  'architecture/workspace-composition.md',
  'architecture/workspace-composition-decisions.md',
  'architecture/workspace-composition-kernel.md',
  'architecture/workspace-composition-module-authoring.md',
  'architecture/workspace-composition-namespace-diagnostics-versioning.md',
  'architecture/workspace-composition-react-render-runtime.md',
  'architecture/workspace-composition-security-trust.md',
  'architecture/workspace-composition-surface-migration-map.md',
  'architecture/workspace-composition-v0-roadmap.md',
  'guides/workspace-composition-10-minute-developer-happy-path.md',
  'ops/cloudflare-pages-docs.md',
  'ops/cloudflare-pages-storybook.md',
  'ops/release-deploy-runbook.md',
  'ops/secrets-and-environments.md',
  'ops/smoke-checks.md',
  'packages/assistant-composition.md',
  'packages/assistant-protocol.md',
  'packages/assistant-ui.md',
  'packages/claude-workspace.md',
  'packages/data-lab-module.md',
  'security/supply-chain.md',
];
const requiredFiles = [
  'apps/docs/package.json',
  'apps/docs/docusaurus.config.ts',
  'apps/docs/sidebars.ts',
  'apps/docs/scripts/prepare-content.mjs',
  'apps/docs/src/css/custom.css',
  'apps/docs/src/components/MayaMentalModel.tsx',
  'apps/docs/src/components/PackageBoundaryMap.tsx',
  'apps/docs/src/components/HappyPathStepper.tsx',
  'apps/docs/src/components/StorybookPreviewGrid.tsx',
  'apps/docs/src/components/TroubleshootingMatrix.tsx',
  'apps/docs/src/components/playground/AssistantUiPlaygrounds.tsx',
  'apps/docs/src/theme/SearchBar/index.tsx',
  'apps/docs/scripts/docs-playground-catalog.mjs',
  'tools/verify-docs-playgrounds.mjs',
  'tools/verify-docs-content-registry.mjs',
  'tools/verify-docs-visual.mjs',
  'projects/claude-ui/docs/public-surface-registry.json',
  'apps/docs/static/_headers',
  'apps/docs/static/img/favicon.svg',
  '.docs/architecture/docs-web-decisions.md',
  '.docs/architecture/docs-web-ia.md',
  '.docs/architecture/docs-web-source-policy.md',
  '.docs/architecture/docs-web-api-reference-runway.md',
  '.docs/ops/cloudflare-pages-docs.md',
  '.docs/ops/cloudflare-pages-storybook.md',
  '.docs/ops/release-deploy-runbook.md',
  '.docs/ops/secrets-and-environments.md',
  '.docs/ops/smoke-checks.md',
];

await main();

async function main() {
  const rootPackage = await readJson(path.join(workspaceRoot, 'package.json'));
  const docsPackage = await readJson(path.join(docsAppRoot, 'package.json'));
  const nodeVersion = (await readFile(path.join(workspaceRoot, '.node-version'), 'utf8')).trim();
  const pnpmVersion = rootPackage.packageManager?.match(/^pnpm@(.+)$/)?.[1] ?? null;
  const workspaceConfig = await readFile(path.join(workspaceRoot, 'pnpm-workspace.yaml'), 'utf8');
  const docsGitignore = await readFile(path.join(docsAppRoot, '.gitignore'), 'utf8');
  const docusaurusConfig = await readFile(path.join(docsAppRoot, 'docusaurus.config.ts'), 'utf8');
  const sidebars = await readFile(path.join(docsAppRoot, 'sidebars.ts'), 'utf8');
  const prepareContent = await readFile(path.join(docsAppRoot, 'scripts', 'prepare-content.mjs'), 'utf8');
  const sourcePolicy = await readFile(path.join(workspaceRoot, '.docs', 'architecture', 'docs-web-source-policy.md'), 'utf8');
  const cloudflarePagesDocs = await readFile(path.join(workspaceRoot, '.docs', 'ops', 'cloudflare-pages-docs.md'), 'utf8');
  const cloudflarePagesStorybook = await readFile(path.join(workspaceRoot, '.docs', 'ops', 'cloudflare-pages-storybook.md'), 'utf8');
  const docsOwnership = sliceBetween(
    sourcePolicy,
    '`.docs` is the canonical authored source for:',
    '`apps/docs` is the canonical source for:',
  );
  const appsDocsOwnership = sliceBetween(
    sourcePolicy,
    '`apps/docs` is the canonical source for:',
    'Root files such as',
  );

  for (const requiredFile of requiredFiles) {
    check(`${requiredFile}.exists`, await fileExists(path.join(workspaceRoot, requiredFile)));
  }

  check('workspace.includesApps', workspaceConfig.includes('- "apps/*"'));
  check('docsPackage.private', docsPackage.private === true, { private: docsPackage.private });
  check('docsPackage.name', docsPackage.name === '@maya/docs', { name: docsPackage.name });
  check('docsPackage.noPublishConfig', !Object.hasOwn(docsPackage, 'publishConfig'));
  check('root.packageManager.pnpmPinned', Boolean(pnpmVersion), { packageManager: rootPackage.packageManager });
  check('root.scripts.docsDev', rootPackage.scripts?.['docs:dev'] === 'pnpm --filter @maya/docs start');
  check('root.scripts.docsBuild', rootPackage.scripts?.['docs:build'] === 'pnpm --filter @maya/docs build');
  check('root.scripts.docsServe', rootPackage.scripts?.['docs:serve'] === 'pnpm --filter @maya/docs serve');
  check('root.scripts.docsTypecheck', rootPackage.scripts?.['docs:typecheck'] === 'pnpm --filter @maya/docs typecheck');
  check('root.scripts.verifyDocsSite', rootPackage.scripts?.['verify:docs-site'] === 'node tools/run-gate.mjs docs-site');
  check('root.scripts.verifyDocsPlaygrounds', rootPackage.scripts?.['verify:docs-playgrounds'] === 'node tools/verify-docs-playgrounds.mjs');
  check('root.scripts.verifyDocsContentRegistry', rootPackage.scripts?.['verify:docs-content-registry'] === 'node tools/verify-docs-content-registry.mjs');
  check('root.scripts.verifyDocsVisual', rootPackage.scripts?.['verify:docs-visual'] === 'node tools/verify-docs-visual.mjs');

  check('gitignore.generated', docsGitignore.includes('.generated/'));
  check('gitignore.build', docsGitignore.includes('build/'));
  check('docusaurus.url', docusaurusConfig.includes("url: 'https://docs.mayadev.cloud'"));
  check('docusaurus.baseUrl', docusaurusConfig.includes("baseUrl: '/'"));
  check('docusaurus.throwBrokenAnchors', docusaurusConfig.includes("onBrokenAnchors: 'throw'"));
  check('docusaurus.generatedPath', docusaurusConfig.includes("path: '.generated/docs'"));
  check('docusaurus.routeBasePathRoot', docusaurusConfig.includes("routeBasePath: '/'"));
  check('docusaurus.noBlog', docusaurusConfig.includes('blog: false'));
  check('docusaurus.throwBrokenLinks', docusaurusConfig.includes("onBrokenLinks: 'throw'"));
  check('docusaurus.throwBrokenMarkdownLinks', docusaurusConfig.includes("onBrokenMarkdownLinks: 'throw'"));
  check('docusaurus.mdxFormat', docusaurusConfig.includes("format: 'mdx'"));
  check('docusaurus.startNavbarIndex', docusaurusConfig.includes("{ to: '/', label: 'Start'"));
  check('docusaurus.packagesNavbarIndex', docusaurusConfig.includes("{ to: '/packages', label: 'Packages'"));
  check('docusaurus.componentsNavbarInternal', docusaurusConfig.includes("{ to: '/components', label: 'Components'"));
  check('docusaurus.patternsNavbarInternal', docusaurusConfig.includes("{ to: '/patterns', label: 'Patterns'"));
  check('docusaurus.tokensNavbarInternal', docusaurusConfig.includes("{ to: '/tokens', label: 'Tokens'"));
  check('docusaurus.referenceNavbarInternal', docusaurusConfig.includes("{ to: '/reference/api', label: 'Reference'"));
  check('docusaurus.searchNavbar', docusaurusConfig.includes("type: 'search'"));
  check('docusaurus.storybookExternal', docusaurusConfig.includes('https://storybook.mayadev.cloud') && docusaurusConfig.includes("label: 'Storybook'"));

  for (const id of expectedSidebarDocIds) {
    check(`sidebars.includes.${id}`, sidebars.includes(`id: '${id}'`));
  }
  const sidebarDocIds = Array.from(sidebars.matchAll(/id:\s*'([^']+)'/g), (match) => match[1]);
  check('sidebars.docIds.exact', sameArray(sidebarDocIds, expectedSidebarDocIds), {
    expected: expectedSidebarDocIds,
    actual: sidebarDocIds,
  });
  check('sidebars.storybookLink', sidebars.includes("href: 'https://storybook.mayadev.cloud'"));
  check('sidebars.start', sidebars.includes("label: 'Start'"));
  check('sidebars.components', sidebars.includes("label: 'Components'") && sidebars.includes("id: 'components/index'"));
  check('sidebars.patterns', sidebars.includes("label: 'Patterns'") && sidebars.includes("id: 'patterns/index'"));
  check('sidebars.composition', sidebars.includes("label: 'Composition'") && sidebars.includes("id: 'composition/index'"));
  check('sidebars.tokens', sidebars.includes("label: 'Tokens'") && sidebars.includes("id: 'tokens/index'"));
  check('sidebars.packages', sidebars.includes("label: 'Packages'"));
  check('sidebars.operationsGovernance', sidebars.includes("label: 'Operations & Governance'"));
  check('sidebars.apiReference', sidebars.includes("label: 'API reference'"));
  check('sidebars.componentStates', sidebars.includes("id: 'reference/component-states'"));

  check('prepareContent.sourceRootDocs', prepareContent.includes("'.docs'"));
  check('prepareContent.generatedRoot', prepareContent.includes("'.generated'"));
  check('prepareContent.explicitPublishedDocs', prepareContent.includes('const publishedDocs = new Map'));
  check('prepareContent.noReadmeHomepageMirror', !prepareContent.includes("['README.md', 'index.md']"));
  check('prepareContent.generatesPublicHomepage', prepareContent.includes("writeGeneratedPage('index.md'") && prepareContent.includes('Maya Workspace Composition'));
  check('prepareContent.omitsLinearBacklog', !prepareContent.includes("'architecture/workspace-composition-linear-backlog.md'"));
  check('prepareContent.generatesPackageLanding', prepareContent.includes("writeGeneratedPage('packages/index.md'"));
  check('prepareContent.generatesArchitectureLanding', prepareContent.includes("writeGeneratedPage('architecture/index.md'"));
  check('prepareContent.generatesOperationsLanding', prepareContent.includes("writeGeneratedPage('operations/index.md'"));
  check('prepareContent.generatesComponentsLanding', prepareContent.includes("writeGeneratedPage('components/index.md'") && prepareContent.includes('ComponentsIndex'));
  check('prepareContent.generatesComponentReferencePages', prepareContent.includes('for (const entry of assistantUiDocsCatalog)') && prepareContent.includes('<ComponentReference specifier="'));
  check('prepareContent.generatesPatternsLanding', prepareContent.includes("writeGeneratedPage('patterns/index.md'") && prepareContent.includes('PatternsIndex'));
  check('prepareContent.generatesCompositionLanding', prepareContent.includes("writeGeneratedPage('composition/index.md'") && prepareContent.includes('CompositionGuide'));
  check('prepareContent.generatesTokensLanding', prepareContent.includes("writeGeneratedPage('tokens/index.md'") && prepareContent.includes('TokensGuide'));
  check('prepareContent.generatesComponentStates', prepareContent.includes("writeGeneratedPage('reference/component-states.md'") && prepareContent.includes('StorybookPreviewGrid'));
  check('prepareContent.generatesSearchIndex', prepareContent.includes('writeSearchIndex();') && prepareContent.includes('search-index.json'));
  check('prepareContent.visualComponents', ['MayaMentalModel', 'PackageBoundaryMap', 'HappyPathStepper', 'StorybookPreviewGrid', 'TroubleshootingMatrix'].every((componentName) => prepareContent.includes(componentName)));
  check('prepareContent.apiExportMapReference', prepareContent.includes('buildApiReferenceMarkdown') && prepareContent.includes('packageSpecifier(packageJson.name'));
  check('docsPackage.typecheckPreparesContent', docsPackage.scripts?.typecheck?.includes('pnpm prepare-content'), { typecheck: docsPackage.scripts?.typecheck });
  check('searchBar.importsGeneratedIndex', (await readFile(path.join(docsAppRoot, 'src', 'theme', 'SearchBar', 'index.tsx'), 'utf8')).includes('../../../.generated/search-index.json'));
  check('sourcePolicy.generatedView', sourcePolicy.includes('apps/docs/.generated/docs'));
  check('sourcePolicy.noSecondTruth', sourcePolicy.includes('must not be hand-edited'));
  check('sourcePolicy.linearBacklogOmitted', sourcePolicy.includes('workspace-composition-linear-backlog.md') && sourcePolicy.includes('`omit`'));
  check('sourcePolicy.opsPublished', sourcePolicy.includes('`.docs/ops/*.md`') && sourcePolicy.includes('Operations section'));
  check('sourcePolicy.docsOwnsDeploymentRunbooks', docsOwnership.includes('Cloudflare Pages and Storybook deployment runbooks'));
  check('sourcePolicy.appsDocsOwnsPresentationOnly', appsDocsOwnership.includes('Docusaurus configuration') && appsDocsOwnership.includes('static headers and assets'));
  check('sourcePolicy.appsDocsDoesNotOwnDeploymentRunbooks', !appsDocsOwnership.includes('deployment runbooks'), {
    appsDocsOwnership,
  });
  check('sourcePolicy.indexRouteRoot', sourcePolicy.includes('| generated public homepage | `publish` | Developer onboarding page at `/` |'));
  check('sourcePolicy.readmeNotHomepage', sourcePolicy.includes('| `.docs/README.md` | `link` | Authored repository docs inventory; not mirrored as the public homepage |'));
  check('sidebars.omitsLinearBacklog', !sidebars.includes('workspace-composition-linear-backlog'));
  for (const [label, runbook] of [
    ['cloudflarePagesDocs', cloudflarePagesDocs],
    ['cloudflarePagesStorybook', cloudflarePagesStorybook],
  ]) {
    check(`${label}.buildSystemV3`, runbook.includes('| Build system version | v3 |'));
    check(`${label}.nodeVersionPinned`, runbook.includes(`| \`NODE_VERSION\` | \`${nodeVersion}\` |`), { nodeVersion });
    check(`${label}.pnpmVersionPinned`, runbook.includes(`| \`PNPM_VERSION\` | \`${pnpmVersion}\` |`), { pnpmVersion });
    check(`${label}.noPackageManagerFallback`, !runbook.includes('`pnpm` from root `packageManager`'));
    check(`${label}.versionAlignmentRule`, runbook.includes('Keep `NODE_VERSION` aligned with `.node-version` and `PNPM_VERSION` aligned with the root `packageManager`.'));
  }
  const publishedSources = Array.from(
    prepareContent.matchAll(/\[\s*'([^']+\.md)'\s*,\s*'[^']+\.md'\s*,?\s*\]/g),
    (match) => match[1],
  ).sort((left, right) => left.localeCompare(right));
  const sortedExpectedPublishedSources = [...expectedPublishedSources].sort((left, right) => left.localeCompare(right));
  check('prepareContent.publishedSources.exact', sameArray(publishedSources, sortedExpectedPublishedSources), {
    expected: sortedExpectedPublishedSources,
    actual: publishedSources,
  });

  const docsHeaders = await readFile(path.join(docsAppRoot, 'static', '_headers'), 'utf8');
  const storybookHeaders = await readFile(path.join(workspaceRoot, 'projects', 'claude-ui', 'storybook-static-headers'), 'utf8');
  for (const [label, headers] of [['docsHeaders', docsHeaders], ['storybookHeaders', storybookHeaders]]) {
    for (const header of ['Content-Security-Policy', 'Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
      check(`${label}.${header}`, headers.includes(header));
    }
  }

  check('noCommittedDocsTree', !(await directoryExists(path.join(docsAppRoot, 'docs'))));
  check('noGeneratedCommittedPath', docsGitignore.includes('.generated/'));
  const handAuthoredMarkdown = await listAppMarkdownFiles(docsAppRoot);
  check('appsDocs.noHandAuthoredMarkdown', handAuthoredMarkdown.length === 0, { handAuthoredMarkdown });

  const failures = checks.filter((entry) => !entry.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    failures,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function fileExists(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile();
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

async function directoryExists(filePath) {
  try {
    const info = await stat(filePath);
    if (!info.isDirectory()) return false;
    await readdir(filePath);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

async function listAppMarkdownFiles(directory) {
  const ignoredDirectories = new Set(['.docusaurus', '.generated', 'build', 'node_modules']);
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listAppMarkdownFiles(entryPath)));
      continue;
    }
    if (entry.isFile() && /\.(md|mdx)$/.test(entry.name)) {
      files.push(path.relative(workspaceRoot, entryPath).replaceAll('\\', '/'));
    }
  }
  return files.sort((left, right) => left.localeCompare(right));
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function sliceBetween(content, startMarker, endMarker) {
  const start = content.indexOf(startMarker);
  if (start < 0) return '';
  const afterStart = content.slice(start + startMarker.length);
  const end = afterStart.indexOf(endMarker);
  return end < 0 ? afterStart : afterStart.slice(0, end);
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}
