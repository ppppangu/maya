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

const docs = await readFile(docsPath, 'utf8');
const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
const protocolDocs = await readFile(protocolDocsPath, 'utf8');
const protocolPackageJson = JSON.parse(await readFile(protocolPackageJsonPath, 'utf8'));
const checks = [];

check('docs.single-source-path', docs.includes('`.docs/packages/assistant-ui.md`'), {
  expected: 'Documentation source section points at .docs/packages/assistant-ui.md',
});

for (const heading of [
  '# Assistant UI Package',
  '## Install',
  '## Peer Dependencies',
  '## CSS And Global Opt-In',
  '## Subentry Import Matrix',
  '## Grouped Controllers',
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
for (const [exportKey, exportTarget] of Object.entries(exportMap)) {
  const specifier = packageSpecifier(packageJson.name, exportKey);
  check(`docs.export-entry.${specifier}`, hasCodeSpan(specifier), { specifier });
  documentedEntries.push(specifier);

  if (exportKey.endsWith('.css') || exportKey === './package.json') continue;

  const sourcePath = sourcePathForExportKey(exportKey);
  const exportedNames = await collectEntryExportNames(sourcePath);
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

const summary = {
  ok: checks.every((result) => result.ok),
  docs: [relativePath(docsPath), relativePath(protocolDocsPath)],
  packages: [packageJson.name, protocolPackageJson.name],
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

function packageSpecifier(packageName, exportKey) {
  if (exportKey === '.') return packageName;
  return `${packageName}/${exportKey.slice(2)}`;
}

function forbiddenDocPatterns() {
  return [
    { name: 'legacy-term', pattern: /\blegacy\b/i },
    { name: 'facade-term', pattern: /\bfacade\b/i },
    { name: 'compat-term', pattern: /\bcompat(?:ibility)?\b/i },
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

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
