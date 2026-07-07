import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docsPath = path.join(workspace, '.docs', 'packages', 'assistant-ui.md');
const packageRoot = path.join(workspace, 'projects', 'claude-ui');
const packageJsonPath = path.join(packageRoot, 'package.json');
const protocolDocsPath = path.join(workspace, '.docs', 'packages', 'assistant-protocol.md');
const protocolPackageRoot = path.join(workspace, 'projects', 'claude-protocol');
const protocolPackageJsonPath = path.join(protocolPackageRoot, 'package.json');
const compositionDocsPath = path.join(workspace, '.docs', 'packages', 'assistant-composition.md');
const compositionPackageRoot = path.join(workspace, 'projects', 'assistant-composition');
const compositionPackageJsonPath = path.join(compositionPackageRoot, 'package.json');
const claudeWorkspaceDocsPath = path.join(workspace, '.docs', 'packages', 'claude-workspace.md');
const claudeWorkspacePackageRoot = path.join(workspace, 'projects', 'claude-workspace');
const claudeWorkspacePackageJsonPath = path.join(claudeWorkspacePackageRoot, 'package.json');
const dataLabDocsPath = path.join(workspace, '.docs', 'packages', 'data-lab-module.md');
const dataLabPackageRoot = path.join(workspace, 'projects', 'data-lab-module');
const dataLabPackageJsonPath = path.join(dataLabPackageRoot, 'package.json');

const docs = await readFile(docsPath, 'utf8');
const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
const protocolDocs = await readFile(protocolDocsPath, 'utf8');
const protocolPackageJson = JSON.parse(await readFile(protocolPackageJsonPath, 'utf8'));
const compositionDocs = await readFile(compositionDocsPath, 'utf8');
const compositionPackageJson = JSON.parse(await readFile(compositionPackageJsonPath, 'utf8'));
const claudeWorkspaceDocs = await readFile(claudeWorkspaceDocsPath, 'utf8');
const claudeWorkspacePackageJson = JSON.parse(await readFile(claudeWorkspacePackageJsonPath, 'utf8'));
const dataLabDocs = await readFile(dataLabDocsPath, 'utf8');
const dataLabPackageJson = JSON.parse(await readFile(dataLabPackageJsonPath, 'utf8'));
const checks = [];

check('docs.single-source-path', docs.includes('`.docs/packages/assistant-ui.md`'), {
  expected: 'Documentation source section points at .docs/packages/assistant-ui.md',
});

const apiChangeScope = sectionForHeading(docs, '## API Change Scope');
for (const expected of [
  'The public package API includes export specifiers',
  'exported symbols and types',
  'CSS asset entries',
  'public `--aui-*` variables',
  'documented component states',
  'grouped workspace controllers',
  'public data attributes',
  'token manifest entries',
  'Private source paths',
  'Storybook fixtures',
  'host adapters',
  'generated reports',
  '`.tmp` artifacts',
  'snapshots bundled `.d.ts` files and classifies declaration changes',
  'Byte-only declaration changes',
  'Adding optional view-model fields',
  'exported symbols, subentries, or union literals is `minor`',
  'adding required fields, removing exports, narrowing unions, or changing existing member signatures is `major`',
  'highest reported level',
]) {
  check(`docs.api-change-scope.${slug(expected)}`, apiChangeScope.includes(expected), { expected });
}

const groupedControllers = sectionForHeading(docs, '## Grouped Controllers');
for (const expected of [
  'Shell status semantics are explicit',
  '`workspaceStatus` accepts `WorkspaceShellStatus`',
  '`WorkspaceShellStatusLevel` values `loading`, `refreshing`, `degraded`, and `unavailable`',
  '`workspaceError` maps to `degraded` when no status is supplied',
  '`isWorkspaceLoading` maps to `loading` only when neither status nor error is supplied',
  'uses `role="alert"` and assertive live-region behavior only for `unavailable`',
  'the other levels use polite status announcements',
  '`onWorkspaceRetry` receives the current `WorkspaceShellStatus`',
]) {
  check(`docs.grouped-controllers.status-semantics.${slug(expected)}`, groupedControllers.includes(expected), { expected });
}

const compositionRendering = sectionForHeading(docs, '## Composition Rendering Happy Path');
for (const expected of [
  'the main route outlet is all-or-nothing',
  'renders the selected composed route through `renderRuntime.render(...)`',
  'renders an explicit composition route-miss fallback',
  'must not silently fall back to the grouped-controller route switch',
  'Built-in product parent routes may use their descriptor `pathMatchers`',
  'module routes are still selected by explicit key or static path only',
  'invalid half-mode fallback',
  'does not accept raw modules',
  'does not use a global registry',
  'does not create iframe plugin surfaces',
  'does not provide a plugin marketplace',
  'does not load remote ESM',
  'does not support local patching built-in pages',
  'Hosts wire `WorkspaceComposition` and scoped render runtimes explicitly',
]) {
  check(`docs.composition-rendering.${slug(expected)}`, compositionRendering.includes(expected), { expected });
}

for (const heading of [
  '# Assistant UI Package',
  '## Install',
  '## Peer Dependencies',
  '## CSS And Global Opt-In',
  '## Subentry Import Matrix',
  '## API Change Scope',
  '## Production Readiness / Adoption Playbook',
  '## Storybook Product Documentation',
  '## Component Lifecycle',
  '## Grouped Controllers',
  '## Localization And Direction',
  '## Tokens And Theme',
  '## SSR, Vite, And Next',
  '## A11y Contract',
  '## Performance Guidance',
  '## Migration',
  '## Documentation Source',
]) {
  check(`docs.heading.${slug(heading)}`, docs.includes(heading), { heading });
}

for (const [peerName, peerRange] of Object.entries(packageJson.peerDependencies ?? {})) {
  check(`docs.peer.${peerName}.name`, hasCodeSpan(peerName), { peerName });
  check(`docs.peer.${peerName}.range`, hasCodeSpan(peerRange), { peerName, peerRange });
}

const optionalPeers = Object.keys(packageJson.peerDependenciesMeta ?? {}).filter(
  (peerName) => packageJson.peerDependenciesMeta[peerName]?.optional,
);
for (const peerName of optionalPeers) {
  check(`docs.peer.${peerName}.optional`, /optional/i.test(snippetAround(peerName)), { peerName });
}

for (const cssToken of ['.aui-root', '--aui-*', 'data-theme', 'data-resolved-theme', 'data-color-theme', 'data-high-contrast-dark', 'data-motion']) {
  check(`docs.theme.${slug(cssToken)}`, hasCodeSpan(cssToken), { cssToken });
}

for (const importToken of [
  '@maya/assistant-ui/styles.css',
  '@maya/assistant-ui/global.css',
  '@maya/assistant-ui/tokens.css',
]) {
  check(`docs.css-entry.${slug(importToken)}`, hasCodeSpan(importToken), { importToken });
}

const exportMap = packageJson.exports ?? {};
const documentedEntries = [];
const documentedSymbols = [];
const documentedSubentryRows = parseMarkdownTable(docs, '## Subentry Import Matrix');
const exportedSymbolsBySpecifier = new Map();
for (const [exportKey, exportTarget] of Object.entries(exportMap)) {
  const specifier = packageSpecifier(packageJson.name, exportKey);
  check(`docs.export-entry.${specifier}`, hasCodeSpan(specifier), { specifier });
  documentedEntries.push(specifier);

  if (exportKey.endsWith('.css') || exportKey === './package.json') {
    exportedSymbolsBySpecifier.set(specifier, assetExportLabel(exportKey));
    continue;
  }

  const sourcePath = sourcePathForExportKey(exportKey);
  const exportedNames = await collectEntryExportNames(sourcePath);
  exportedSymbolsBySpecifier.set(specifier, exportedNames.map(codeSpan).join(', '));
  check(`docs.export-entry.${specifier}.has-symbols`, exportedNames.length > 0, {
    specifier,
    sourcePath: relativePath(sourcePath),
  });

  for (const exportedName of exportedNames) {
    check(`docs.export-symbol.${exportedName}`, hasCodeSpan(exportedName), {
      specifier,
      exportedName,
      sourcePath: relativePath(sourcePath),
    });
    documentedSymbols.push(exportedName);
  }
}

const expectedSubentryRows = Object.keys(exportMap).map((exportKey) => {
  const specifier = packageSpecifier(packageJson.name, exportKey);
  return {
    specifier,
    specifierCell: codeSpan(specifier),
    symbolsCell: exportedSymbolsBySpecifier.get(specifier),
  };
});
check('docs.subentry-matrix.row-count', documentedSubentryRows.length === expectedSubentryRows.length, {
  actualRows: documentedSubentryRows.length,
  expectedRows: expectedSubentryRows.length,
});
const documentedRowsBySpecifier = new Map();
for (const [index, row] of documentedSubentryRows.entries()) {
  const specifier = uncodeSpan(row[0] ?? '');
  check(`docs.subentry-matrix.row.${index + 1}.shape`, row.length === 3, { row });
  check(`docs.subentry-matrix.row.${index + 1}.specifier-code`, Boolean(specifier), { row });
  if (specifier) {
    check(`docs.subentry-matrix.row.${index + 1}.unique-specifier`, !documentedRowsBySpecifier.has(specifier), { specifier });
    documentedRowsBySpecifier.set(specifier, row);
  }
}
for (const [index, expectedRow] of expectedSubentryRows.entries()) {
  const actualRow = documentedRowsBySpecifier.get(expectedRow.specifier) ?? [];
  check(`docs.subentry-matrix.row.${index + 1}.${slug(expectedRow.specifier)}.specifier`, actualRow[0] === expectedRow.specifierCell, {
    actualRow,
    expectedCell: expectedRow.specifierCell,
  });
  check(`docs.subentry-matrix.row.${index + 1}.${slug(expectedRow.specifier)}.use`, typeof actualRow[1] === 'string' && actualRow[1].length > 12, {
    actualRow,
  });
  check(`docs.subentry-matrix.row.${index + 1}.${slug(expectedRow.specifier)}.symbols`, actualRow[2] === expectedRow.symbolsCell, {
    actualRow,
    expectedCell: expectedRow.symbolsCell,
  });
}

for (const { name, pattern } of forbiddenDocPatterns()) {
  const match = docs.match(pattern);
  check(`docs.no-forbidden.${name}`, !match, {
    match: match?.[0],
  });
}

check('protocol.docs.single-source-path', protocolDocs.includes('`.docs/packages/assistant-protocol.md`'), {
  expected: 'Protocol documentation source points at .docs/packages/assistant-protocol.md',
});
check('protocol.docs.entry-level-parity-declared', /entry-level docs parity/i.test(protocolDocs), {
  expected: 'Protocol docs declare entry-level docs parity for broad official wire inventories.',
});
for (const exportKey of Object.keys(protocolPackageJson.exports ?? {})) {
  const specifier = packageSpecifier(protocolPackageJson.name, exportKey);
  check(`protocol.docs.export-entry.${specifier}`, hasCodeSpanIn(protocolDocs, specifier), { specifier });
}

check('composition.docs.single-source-path', compositionDocs.includes('`.docs/packages/assistant-composition.md`'), {
  expected: 'Composition documentation source points at .docs/packages/assistant-composition.md',
});
for (const expected of [
  'public headless composition contract package',
  'publishable as the shared headless contract',
  'Claude Workspace and Data Lab remain workspace-private in v0',
  '@maya/assistant-composition',
  '@maya/assistant-composition/package.json',
  'Headless Boundary',
  'Public Core Type Exports',
  'ModuleContract',
  'ResolvedModuleRuntime',
  'ResolvedModuleInstance',
  'WorkspaceComposition',
  'RenderHandle',
  'ready',
  'readOnly',
  'needsConfiguration',
  'unauthorized',
  'disabled',
  'error',
  'render handles cannot carry executable UI',
  'hide',
  'reorder',
  'replace',
  'pathAlias',
  'rendererOverride',
  'Policy Validation And Application',
  'validateCompositionPolicy',
  'applyCompositionPolicy',
  'CompositionPolicyGraph',
  'AppliedCompositionPolicyGraph',
  'Invalid policy is atomic',
  'Composition Kernel',
  'composeWorkspace',
  'requiredRenderHandles',
  'WCP-011 fixtures',
  'WCP-013 fixtures',
  'fixture-claude-builtins-default-composition',
  'fixture-kernel-builtins-and-modules-same-pipeline',
  'fixture-builtin-any-non-ready-fallback-omitted',
  'builtin-claude-workspace',
  'WCP-011 policy fixtures continue to cover built-in `hide` and `replace` behavior',
  'Namespace Validation',
  'validateWorkspaceNamespace',
  'pnpm --filter @maya/assistant-composition pack:check',
  'pnpm verify:package-registry',
]) {
  check(`composition.docs.includes.${slug(expected)}`, compositionDocs.includes(expected), { expected });
}
for (const exportKey of Object.keys(compositionPackageJson.exports ?? {})) {
  const specifier = packageSpecifier(compositionPackageJson.name, exportKey);
  check(`composition.docs.export-entry.${specifier}`, hasCodeSpanIn(compositionDocs, specifier), { specifier });
}
const compositionExportedNames = await collectEntryExportNames(path.join(compositionPackageRoot, 'src', 'index.ts'));
for (const exportedName of compositionExportedNames) {
  check(`composition.docs.export-symbol.${exportedName}`, hasCodeSpanIn(compositionDocs, exportedName), {
    exportedName,
    sourcePath: 'projects/assistant-composition/src/index.ts',
  });
}

check('claude-workspace.docs.single-source-path', claudeWorkspaceDocs.includes('`.docs/packages/claude-workspace.md`'), {
  expected: 'Claude workspace documentation source points at .docs/packages/claude-workspace.md',
});
for (const expected of [
  '@maya/claude-workspace',
  'WCP-019 implements a private package root',
  'Implemented In WCP-019',
  'Implemented In WCP-027',
  'Implemented In WCP-025',
  'Deferred Beyond WCP-019',
  'Host applications resolve runtime',
  '@maya/assistant-composition` composes workspace structure',
  '@maya/assistant-ui` executes React rendering through a scoped render runtime',
  '@maya/claude-workspace` packages Claude Web product defaults',
  'Dependency Boundary',
  '@maya/claude-workspace -> @maya/assistant-composition',
  'Host apps that render React import `@maya/assistant-ui/render-runtime` themselves',
  'must not depend on',
  '@maya/assistant-protocol',
  '@maya/assistant-ui',
  'projects/web',
  'projects/claude-webbackend',
  'Owned Product Defaults',
  'builtin-claude-workspace',
  'Descriptor Fixture Boundary',
  'fixture-claude-builtins-default-composition',
  'fixture-kernel-builtins-and-modules-same-pipeline',
  'fixture-builtin-any-non-ready-fallback-omitted',
  'fixture-builtin-module-route-conflict-diagnostic',
  'fixture-builtin-module-renderer-conflict-diagnostic',
  'fixture-builtin-owner-shape-diagnostics',
  'five status-specific fallback surfaces',
  'pnpm verify:claude-builtins-fixture-parity',
  'Export Status',
  'createClaudeWorkspaceRuntime',
  'workspace-private product-kit consumer smoke',
  'claudeWorkspaceBuiltins',
  'claudeWorkspaceBuiltinOwner',
  'claudeWorkspaceDefaultPolicy',
  '@maya/claude-workspace/package.json',
  'Runtime Builder',
  '`createClaudeWorkspaceRuntime({ createRenderRuntime, modules, policy, renderPacks, renderRuntimeOptions })`',
  'requires explicit render packs',
  'does not discover packages',
  'does not mutate a global render registry',
  'does not resolve grants',
  'does not render React',
  'ClaudeWorkspace',
  'ClaudeWorkspaceRenderer',
  '@maya/claude-workspace/styles.css',
  'must not bypass `composeWorkspace`',
  'create a package-level runtime singleton',
  'hidden global state',
  'package auto-discovery',
  'Render Pack Ownership',
  'Host-Owned Runtime',
  'Frontend grants remain UI activation contracts',
  'Current Surface Migration Map',
  '.docs/architecture/workspace-composition-surface-migration-map.md',
  'Descriptor-To-Render Shell Parity',
  'first safe visual parity milestone',
  'host-owned message controls',
  'generic tool fallback',
  'runtime-untrusted-plugin-loading',
  'suspense-loading-as-runtime-fallback',
  'pnpm verify:claude-workspace-runtime',
  'no second documentation truth',
]) {
  check(`claude-workspace.docs.includes.${slug(expected)}`, claudeWorkspaceDocs.includes(expected), { expected });
}
for (const exportKey of Object.keys(claudeWorkspacePackageJson.exports ?? {})) {
  const specifier = packageSpecifier(claudeWorkspacePackageJson.name, exportKey);
  check(`claude-workspace.docs.export-entry.${specifier}`, hasCodeSpanIn(claudeWorkspaceDocs, specifier), { specifier });
}
const claudeWorkspaceExportedNames = await collectEntryExportNames(path.join(claudeWorkspacePackageRoot, 'src', 'index.ts'));
for (const exportedName of claudeWorkspaceExportedNames) {
  check(`claude-workspace.docs.export-symbol.${exportedName}`, hasCodeSpanIn(claudeWorkspaceDocs, exportedName), {
    exportedName,
    sourcePath: 'projects/claude-workspace/src/index.ts',
  });
}
for (const stale of [
  'claudeWorkspaceRenderPack',
  'resolveClaudeWorkspaceModules',
  'no package root is created',
  'not implemented or published through WCP-013',
  'Once an executable package root exists',
]) {
  check(`claude-workspace.docs.no-stale.${slug(stale)}`, !claudeWorkspaceDocs.includes(stale), { stale });
}
for (const forbidden of [
  'pnpm add @maya/claude-workspace',
  'npm install @maya/claude-workspace',
  'yarn add @maya/claude-workspace',
  'bun add @maya/claude-workspace',
]) {
  check(`claude-workspace.docs.no-install.${slug(forbidden)}`, !claudeWorkspaceDocs.includes(forbidden), { forbidden });
}

check('data-lab.docs.single-source-path', dataLabDocs.includes('`.docs/packages/data-lab-module.md`'), {
  expected: 'Data Lab module documentation source points at .docs/packages/data-lab-module.md',
});
for (const expected of [
  '@maya/data-lab-module',
  'first-party trusted sample module',
  'WCP-021',
  'Module root declares',
  'Host resolves runtime',
  'Composer composes structure',
  'React render runtime executes UI',
  'root export is headless and inert',
  'does not import React, CSS, storage, network clients, render packs, or Claude product-kit code',
  'createDataLabModule',
  'bindDataLabModuleRuntime',
  'createDataLabRenderPack',
  'createClaudeWorkspaceRuntime',
  'multi-instance',
  'distinct `instanceId`, route path, host-resolved runtime, controller, and render pack',
  'one instance\'s render pack cannot satisfy another instance\'s handles',
  'does not own persistent state',
  'Frontend grants remain UI activation contracts',
  'pnpm verify:sample-module',
  'no second spec',
]) {
  check(`data-lab.docs.includes.${slug(expected)}`, dataLabDocs.includes(expected), { expected });
}
for (const exportKey of Object.keys(dataLabPackageJson.exports ?? {})) {
  const specifier = packageSpecifier(dataLabPackageJson.name, exportKey);
  check(`data-lab.docs.export-entry.${specifier}`, hasCodeSpanIn(dataLabDocs, specifier), { specifier });

  if (exportKey.endsWith('.css') || exportKey === './package.json') continue;
  const exportedNames = await collectEntryExportNames(dataLabSourcePathForExportKey(exportKey));
  for (const exportedName of exportedNames) {
    check(`data-lab.docs.export-symbol.${exportedName}`, hasCodeSpanIn(dataLabDocs, exportedName), {
      exportedName,
      exportKey,
    });
  }
}
for (const forbidden of [
  'plugin marketplace',
  'remote ESM',
  'iframe sandbox',
  'global registry',
  'module-owned persistent storage',
]) {
  check(`data-lab.docs.no-forbidden.${slug(forbidden)}`, !dataLabDocs.includes(forbidden), { forbidden });
}

const summary = {
  ok: checks.every((result) => result.ok),
  docs: [
    relativePath(docsPath),
    relativePath(protocolDocsPath),
    relativePath(compositionDocsPath),
    relativePath(claudeWorkspaceDocsPath),
    relativePath(dataLabDocsPath),
  ],
  packages: [
    packageJson.name,
    protocolPackageJson.name,
    compositionPackageJson.name,
    claudeWorkspacePackageJson.name,
    dataLabPackageJson.name,
  ],
  documentedEntries,
  documentedSymbolCount: new Set(documentedSymbols).size,
  failures: checks.filter((result) => !result.ok),
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) process.exitCode = 1;

async function collectEntryExportNames(filePath) {
  const source = await readFile(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names = new Set();
  const wildcardExports = [];

  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (!statement.exportClause) {
        wildcardExports.push({
          file: relativePath(filePath),
          line: sourceFile.getLineAndCharacterOfPosition(statement.getStart(sourceFile)).line + 1,
        });
        continue;
      }

      if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) names.add(element.name.text);
        continue;
      }

      if (ts.isNamespaceExport(statement.exportClause)) names.add(statement.exportClause.name.text);
      continue;
    }

    if (!hasExportModifier(statement)) continue;

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) collectBindingNames(declaration.name, names);
      continue;
    }

    if ('name' in statement && statement.name && ts.isIdentifier(statement.name)) {
      names.add(statement.name.text);
    }
  }

  check(`docs.export-entry.${relativePath(filePath)}.no-wildcard-source-exports`, wildcardExports.length === 0, {
    wildcardExports,
  });

  return [...names].sort();
}

function sourcePathForExportKey(exportKey) {
  if (exportKey === '.') return path.join(packageRoot, 'src', 'index.ts');
  return path.join(packageRoot, 'src', `${exportKey.slice(2)}.ts`);
}

function dataLabSourcePathForExportKey(exportKey) {
  if (exportKey === '.') return path.join(dataLabPackageRoot, 'src', 'index.ts');
  if (exportKey === './render-pack') return path.join(dataLabPackageRoot, 'src', 'render-pack.tsx');
  if (exportKey === './fixtures') return path.join(dataLabPackageRoot, 'src', 'fixtures.ts');
  throw new Error(`No Data Lab source path for export key ${exportKey}`);
}

function packageSpecifier(packageName, exportKey) {
  if (exportKey === '.') return packageName;
  return `${packageName}/${exportKey.slice(2)}`;
}

function assetExportLabel(exportKey) {
  if (exportKey.endsWith('.css')) return 'CSS asset';
  if (exportKey === './package.json') return 'Metadata asset';
  throw new Error(`No asset label for ${exportKey}`);
}

function forbiddenDocPatterns() {
  return [
    { name: 'legacy-term', pattern: /\blegacy\b/i },
    { name: 'facade-term', pattern: /\bfacade\b/i },
    { name: 'compat-term', pattern: /\bcompat(?:ibility)?\b/i },
    { name: 'flat-prop-term', pattern: /\bflat[-\s]?prop\b/i },
    { name: 'old-flat-props-name', pattern: /\bAssistantWorkspaceProps\b/ },
    { name: 'old-component-props-name', pattern: /\bAssistantWorkspaceComponentProps\b/ },
    { name: 'old-controller-alias-name', pattern: /\bAssistantWorkspaceControllerProps\b/ },
    { name: 'public-types-source', pattern: /\bpublic-types(?:\.ts)?\b/i },
    { name: 'components-public-source', pattern: /\bcomponents\/public\b/i },
    { name: 'wildcard-export-instruction', pattern: /\bexport\s+\*/ },
  ];
}

function hasCodeSpan(value) {
  return hasCodeSpanIn(docs, value);
}

function hasCodeSpanIn(content, value) {
  return new RegExp(`\`${escapeRegExp(value)}\``).test(content);
}

function codeSpan(value) {
  return `\`${value}\``;
}

function uncodeSpan(value) {
  return value.match(/^`([^`]+)`$/)?.[1] ?? '';
}

function parseMarkdownTable(content, heading) {
  const section = sectionForHeading(content, heading);
  const tableLines = section
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|') && line.endsWith('|'));
  if (tableLines.length < 2) return [];
  return tableLines
    .slice(2)
    .filter((line) => !/^\|\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|$/.test(line))
    .map((line) => line.slice(1, -1).split('|').map(normalizeMarkdownCell));
}

function sectionForHeading(content, heading) {
  const headingIndex = content.indexOf(heading);
  if (headingIndex === -1) return '';
  const rest = content.slice(headingIndex + heading.length);
  const nextHeadingIndex = rest.search(/\n##\s+/);
  return nextHeadingIndex === -1 ? rest : rest.slice(0, nextHeadingIndex);
}

function normalizeMarkdownCell(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function snippetAround(value) {
  const index = docs.indexOf(value);
  if (index === -1) return '';
  return docs.slice(Math.max(0, index - 120), Math.min(docs.length, index + value.length + 120));
}

function hasExportModifier(node) {
  return Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
}

function collectBindingNames(name, names) {
  if (ts.isIdentifier(name)) {
    names.add(name.text);
    return;
  }
  if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
    for (const element of name.elements) {
      if (ts.isBindingElement(element)) collectBindingNames(element.name, names);
    }
  }
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
