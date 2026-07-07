import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import ts from 'typescript';

const releaseRank = { none: 0, patch: 1, minor: 2, major: 3 };
const referencedDeclarationHashMemo = new Map();
const expandedTypeHashMemo = new Map();
const sourceFileHashMemo = new WeakMap();

export async function buildPublicDeclarationContract({
  packageRoot,
  files,
  entryFiles = files,
  generatedFrom = 'projects/claude-ui/dist public entry declaration files',
  policy = [
    'Package exports and public .d.ts files are the UI ABI.',
    'Update this snapshot only for an intentional public type contract change.',
    'The public API verifier classifies declaration changes by required release impact.',
  ],
}) {
  const uniqueFiles = [...new Set(files.map((file) => path.normalize(file)))].sort((a, b) => a.localeCompare(b));
  const uniqueEntryFiles = [...new Set(entryFiles.map((file) => path.normalize(file)))].sort((a, b) => a.localeCompare(b));
  const sourceContexts = new Map();
  const contractFiles = [];
  const entries = [];
  const symbols = [];

  for (const filePath of uniqueFiles) {
    const text = (await readFile(filePath, 'utf8')).replace(/\r\n/g, '\n');
    const relativeFile = path.relative(packageRoot, filePath).replaceAll(path.sep, '/');
    const sourceFile = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    sourceContexts.set(path.normalize(filePath), {
      filePath,
      relativeFile,
      text,
      sourceFile,
      declarations: collectTopLevelDeclarations(sourceFile),
    });
    contractFiles.push({
      file: relativeFile,
      bytes: Buffer.byteLength(text, 'utf8'),
      sha256: hashString(text),
    });
  }

  for (const filePath of uniqueEntryFiles) {
    const fileModel = buildDeclarationEntryModel({ filePath, packageRoot, sourceContexts });
    entries.push(fileModel.entry);
    symbols.push(...fileModel.symbols);
  }

  symbols.sort((a, b) => a.key.localeCompare(b.key));
  entries.sort((a, b) => a.specifier.localeCompare(b.specifier));

  return {
    schemaVersion: 2,
    generatedFrom,
    policy,
    fileCount: contractFiles.length,
    sha256: hashString(JSON.stringify(contractFiles)),
    modelSha256: publicDeclarationModelHash({ entries, symbols }),
    files: contractFiles,
    entries,
    symbols,
    releaseImpact: {
      levels: ['none', 'patch', 'minor', 'major'],
      classifier: 'tools/public-api-contract.mjs',
    },
  };
}

export function classifyPublicApiReleaseImpact(previousContract, nextContract) {
  const previousEntries = byKey(previousContract?.entries ?? [], 'specifier');
  const nextEntries = byKey(nextContract?.entries ?? [], 'specifier');
  const previousSymbols = byKey(previousContract?.symbols ?? [], 'key');
  const nextSymbols = byKey(nextContract?.symbols ?? [], 'key');
  const symbolContext = { previousSymbols, nextSymbols, memo: new Map(), visiting: new Set() };
  const changes = [];

  for (const [specifier, next] of nextEntries) {
    const previous = previousEntries.get(specifier);
    if (!previous) {
      changes.push(change('minor', 'public-entry-added', specifier, { next }));
      continue;
    }

    if (previous.file !== next.file) {
      changes.push(change('major', 'public-entry-target-changed', specifier, { previous, next }));
    }

    changes.push(...classifyNameSetChange(`${specifier}:exports`, previous.exportedNames ?? [], next.exportedNames ?? [], {
      addedLevel: 'minor',
      addedReason: 'exported-symbol-added',
      removedReason: 'exported-symbol-removed',
    }));
    changes.push(...classifyNameSetChange(`${specifier}:value-exports`, previous.valueExportedNames ?? [], next.valueExportedNames ?? [], {
      addedLevel: 'minor',
      addedReason: 'value-export-added',
      removedReason: 'value-export-removed',
    }));
    changes.push(...classifyNameSetChange(`${specifier}:type-exports`, previous.typeExportedNames ?? [], next.typeExportedNames ?? [], {
      addedLevel: 'minor',
      addedReason: 'type-export-added',
      removedReason: 'type-export-removed',
    }));
  }

  for (const [specifier, previous] of previousEntries) {
    if (!nextEntries.has(specifier)) {
      changes.push(change('major', 'public-entry-removed', specifier, { previous }));
    }
  }

  for (const [key, next] of nextSymbols) {
    const previous = previousSymbols.get(key);
    if (!previous) {
      changes.push(change('minor', 'public-symbol-added', key, { next }));
      continue;
    }

    changes.push(...classifySymbolChange(previous, next, symbolContext));
  }

  for (const [key, previous] of previousSymbols) {
    if (!nextSymbols.has(key)) changes.push(change('major', 'public-symbol-removed', key, { previous }));
  }

  const changedFiles = changedContractFiles(previousContract?.files ?? [], nextContract?.files ?? []);
  if (!changes.length && changedFiles.length > 0) {
    changes.push(change('patch', 'declaration-bytes-changed', 'public-dts-files', {
      changedFiles,
    }));
  }

  return changes.sort((a, b) => `${a.requiredLevel}:${a.reason}:${a.key}`.localeCompare(`${b.requiredLevel}:${b.reason}:${b.key}`));
}

export function publicDeclarationModelHash(contract) {
  return hashString(JSON.stringify(semanticDeclarationModel(contract)));
}

function semanticDeclarationModel(contract) {
  return {
    entries: contract?.entries ?? [],
    symbols: (contract?.symbols ?? []).map(semanticSymbolModel),
  };
}

function semanticSymbolModel(symbol) {
  return {
    ...symbol,
    members: semanticMemberModels(symbol.members ?? []),
  };
}

export function highestReleaseLevel(levelsOrChanges) {
  return levelsOrChanges.reduce((highest, item) => {
    const level = typeof item === 'string' ? item : item.requiredLevel;
    return releaseRank[level] > releaseRank[highest] ? level : highest;
  }, 'none');
}

export function changedContractFiles(left, right) {
  const leftByFile = new Map(left.map((entry) => [entry.file, entry]));
  const rightByFile = new Map(right.map((entry) => [entry.file, entry]));
  const fileNames = new Set([...leftByFile.keys(), ...rightByFile.keys()]);
  const changedFiles = [];

  for (const file of fileNames) {
    const previous = leftByFile.get(file);
    const next = rightByFile.get(file);
    if (!previous || !next || previous.sha256 !== next.sha256 || previous.bytes !== next.bytes) changedFiles.push(file);
  }

  return changedFiles.sort();
}

function buildDeclarationEntryModel({ filePath, packageRoot, sourceContexts }) {
  const context = sourceContexts.get(path.normalize(filePath));
  if (!context) throw new Error(`Public declaration entry file was not included in contract files: ${filePath}`);
  const { relativeFile, sourceFile, declarations } = context;
  const specifier = specifierForDeclarationFile(relativeFile);
  const exported = collectExportRecords(sourceFile);
  const byExportedName = new Map();

  for (const record of exported) {
    const current = byExportedName.get(record.exportedName) ?? {
      exportedName: record.exportedName,
      localName: record.localName,
      sourceSpecifier: record.sourceSpecifier,
      exportKinds: new Set(),
    };
    current.exportKinds.add(record.exportKind);
    if (!current.sourceSpecifier && record.sourceSpecifier) current.sourceSpecifier = record.sourceSpecifier;
    byExportedName.set(record.exportedName, current);
  }

  const symbols = [...byExportedName.values()].map((record) => {
    const declarationContext = record.sourceSpecifier
      ? resolveReexportContext(filePath, record.sourceSpecifier, sourceContexts) ?? context
      : context;
    const declaration = declarationContext.declarations.get(record.localName);
    return symbolModel({
      declaration,
      declarations: declarationContext.declarations,
      exportKinds: [...record.exportKinds].sort(),
      exportedName: record.exportedName,
      sourceFile: declarationContext.sourceFile,
      specifier,
      declaredIn: declarationContext.relativeFile === relativeFile ? undefined : declarationContext.relativeFile,
    });
  });
  const exportedNames = symbols.map((symbol) => symbol.name).sort();

  return {
    entry: {
      specifier,
      file: relativeFile,
      exportedNames,
      typeExportedNames: symbols.filter((symbol) => symbol.exportKinds.includes('type')).map((symbol) => symbol.name).sort(),
      valueExportedNames: symbols.filter((symbol) => symbol.exportKinds.includes('value')).map((symbol) => symbol.name).sort(),
    },
    symbols,
  };
}

function resolveReexportContext(fromFilePath, sourceSpecifier, sourceContexts) {
  if (!sourceSpecifier.startsWith('.')) return undefined;
  const candidates = [
    sourceSpecifier,
    sourceSpecifier.replace(/\.js$/, '.d.ts'),
    sourceSpecifier.replace(/\.mjs$/, '.d.ts'),
    `${sourceSpecifier}.d.ts`,
  ];
  for (const candidate of candidates) {
    const absolute = path.normalize(path.resolve(path.dirname(fromFilePath), candidate));
    const context = sourceContexts.get(absolute);
    if (context) return context;
  }
  return undefined;
}

function specifierForDeclarationFile(relativeFile) {
  const fileName = relativeFile.replace(/^dist\//, '').replace(/\.d\.ts$/, '');
  return fileName === 'index' ? '.' : `./${fileName}`;
}

function collectTopLevelDeclarations(sourceFile) {
  const declarations = new Map();

  for (const statement of sourceFile.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) addTopLevelDeclaration(declarations, declaration.name.text, { node: statement, declaration });
      }
      continue;
    }

    if ('name' in statement && statement.name && ts.isIdentifier(statement.name)) {
      addTopLevelDeclaration(declarations, statement.name.text, { node: statement });
    }
  }

  return declarations;
}

function addTopLevelDeclaration(declarations, name, entry) {
  const current = declarations.get(name) ?? { name, declarations: [] };
  current.declarations.push(entry);
  declarations.set(name, current);
}

function collectExportRecords(sourceFile) {
  const records = [];

  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement) && statement.exportClause) {
      if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          const exportedName = element.name.text;
          const localName = element.propertyName?.text ?? exportedName;
          records.push({
            exportedName,
            localName,
            exportKind: statement.isTypeOnly || element.isTypeOnly ? 'type' : 'value',
            sourceSpecifier: statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)
              ? statement.moduleSpecifier.text
              : undefined,
          });
        }
      }
      continue;
    }

    if (!hasExportModifier(statement)) continue;

    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) {
      records.push({ exportedName: statement.name.text, localName: statement.name.text, exportKind: 'type' });
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) {
          records.push({ exportedName: declaration.name.text, localName: declaration.name.text, exportKind: 'value' });
        }
      }
      continue;
    }

    if ('name' in statement && statement.name && ts.isIdentifier(statement.name)) {
      records.push({ exportedName: statement.name.text, localName: statement.name.text, exportKind: 'value' });
    }
  }

  return records;
}

function symbolModel({ declaration, declarations, exportKinds, exportedName, sourceFile, specifier, declaredIn }) {
  const entries = declarationEntries(declaration);
  const nodes = entries.map((entry) => entry.node).filter(Boolean);
  const normalized = normalizedDeclarationText(entries, sourceFile);
  const referencedDeclarations = nodes.length
    ? referencedDeclarationHashesForNodes(nodes, declarations, sourceFile, new Set(declarationLocalNames(declaration)))
    : [];
  const base = {
    key: `${specifier}:${exportedName}`,
    specifier,
    name: exportedName,
    exportKinds,
    declaredIn,
    declarationHeaderHash: declarationHeaderHash(declaration, sourceFile),
    referencedDeclarations,
    kind: declarationKind(declaration),
  };

  if (!nodes.length) return { ...base, missingDeclaration: true, signatureHash: hashString(normalized), members: [], unionLiterals: [] };

  const interfaceEntries = entries.filter((entry) => ts.isInterfaceDeclaration(entry.node));
  if (interfaceEntries.length === entries.length) {
    const localNames = new Set(declarationLocalNames(declaration));
    const members = interfaceEntries.flatMap((entry) => memberModels(entry.node.members, sourceFile, declarations, localNames));
    return {
      ...base,
      signatureHash: hashString(JSON.stringify({ direct: normalized, members: semanticMemberModels(members), referencedDeclarations })),
      members,
      unionLiterals: [],
    };
  }

  const typeAliasEntry = entries.find((entry) => ts.isTypeAliasDeclaration(entry.node));
  if (typeAliasEntry) {
    const node = typeAliasEntry.node;
    const localNames = new Set(declarationLocalNames(declaration));
    const members = ts.isTypeLiteralNode(node.type) ? memberModels(node.type.members, sourceFile, declarations, localNames) : [];
    const typeHash = expandedTypeHash(node.type, declarations, sourceFile, localNames);
    const unionLiterals = unionLiteralTexts(node.type, sourceFile);
    return {
      ...base,
      signatureHash: hashString(JSON.stringify({ direct: normalized, members: semanticMemberModels(members), referencedDeclarations, typeHash, unionLiterals })),
      members,
      typeHash,
      unionLiterals,
    };
  }

  const typedEntry = entries.find((entry) => entry.declaration?.type);
  if (typedEntry?.declaration?.type) {
    const typeHash = expandedTypeHash(typedEntry.declaration.type, declarations, sourceFile, new Set(declarationLocalNames(declaration)));
    return {
      ...base,
      signatureHash: hashString(JSON.stringify({ direct: normalized, referencedDeclarations, typeHash })),
      members: [],
      typeHash,
      unionLiterals: [],
    };
  }

  return { ...base, signatureHash: hashString(JSON.stringify({ direct: normalized, referencedDeclarations })), members: [], unionLiterals: [] };
}

function declarationKind(declaration) {
  const kinds = new Set(declarationEntries(declaration).map((entry) => declarationEntryKind(entry)));
  if (!kinds.size) return 'unknown';
  if (kinds.size === 1) return [...kinds][0];
  if (kinds.has('value')) return 'value';
  return 'merged-declaration';
}

function declarationEntryKind(entry) {
  const node = entry?.node;
  if (!node) return 'unknown';
  if (ts.isInterfaceDeclaration(node)) return 'interface';
  if (ts.isTypeAliasDeclaration(node)) return 'type-alias';
  if (ts.isVariableStatement(node)) return 'value';
  if (ts.isFunctionDeclaration(node)) return 'function';
  if (ts.isClassDeclaration(node)) return 'class';
  if (ts.isEnumDeclaration(node)) return 'enum';
  return 'declaration';
}

function declarationHeaderHash(declaration, sourceFile) {
  const headers = declarationEntries(declaration).map((entry) => declarationEntryHeaderText(entry, sourceFile));
  return headers.length ? hashString(JSON.stringify(headers)) : undefined;
}

function declarationEntryHeaderText(entry, sourceFile) {
  const node = entry?.node;
  if (ts.isInterfaceDeclaration(node)) {
    return normalizeText([
      'interface',
      node.name.getText(sourceFile),
      node.typeParameters?.map((typeParameter) => typeParameter.getText(sourceFile)).join(',') ?? '',
      node.heritageClauses?.map((clause) => clause.getText(sourceFile)).join(' ') ?? '',
    ].join(' '));
  }

  if (ts.isTypeAliasDeclaration(node)) {
    return normalizeText([
      'type',
      node.name.getText(sourceFile),
      node.typeParameters?.map((typeParameter) => typeParameter.getText(sourceFile)).join(',') ?? '',
    ].join(' '));
  }

  if (node) return normalizeText(node.getText(sourceFile));
  return '';
}

function declarationLocalNames(declaration) {
  const names = [];
  for (const entry of declarationEntries(declaration)) {
    const node = entry.node;
    if ('name' in (node ?? {}) && node.name && ts.isIdentifier(node.name)) names.push(node.name.text);
    if (entry.declaration?.name && ts.isIdentifier(entry.declaration.name)) names.push(entry.declaration.name.text);
  }
  return names;
}

function declarationEntries(declaration) {
  if (!declaration) return [];
  return declaration.declarations ?? [declaration];
}

function normalizedDeclarationText(entries, sourceFile) {
  return entries.map((entry) => normalizeText(entry.node.getText(sourceFile))).join('\n');
}

function memberModels(members, sourceFile, declarations, seen = new Set()) {
  return [...members].map((member) => {
    const name = memberNameText(member.name, sourceFile) ?? member.kind.toString();
    const typeNode = member.type ?? member;
    const referencedDeclarations = referencedDeclarationHashes(typeNode, declarations, sourceFile, seen);
    return {
      name,
      kind: memberKind(member),
      optional: Boolean(member.questionToken),
      readonly: Boolean(ts.getModifiers(member)?.some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword)),
      referencedDeclarations,
      typeHash: expandedTypeHash(typeNode, declarations, sourceFile, seen),
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function semanticMemberModels(members = []) {
  return members.map(({ referencedDeclarations: _referencedDeclarations, ...member }) => member);
}

function expandedTypeHash(typeNode, declarations, sourceFile, seen = new Set()) {
  const cacheKey = declarationNodeCacheKey('type', typeNode, sourceFile, seen);
  if (expandedTypeHashMemo.has(cacheKey)) return expandedTypeHashMemo.get(cacheKey);

  const direct = normalizeText(typeNode.getText(sourceFile));
  const references = referencedDeclarationHashes(typeNode, declarations, sourceFile, seen);
  const hash = hashString(JSON.stringify({ direct, references }));
  expandedTypeHashMemo.set(cacheKey, hash);
  return hash;
}

function referencedDeclarationHashes(typeNode, declarations, sourceFile, seen) {
  const names = new Set();
  const visit = (node) => {
    if (ts.isIdentifier(node)) names.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(typeNode);

  return [...names]
    .filter((name) => declarations.has(name) && !seen.has(name))
    .sort()
    .map((name) => {
      const nextSeen = new Set(seen);
      nextSeen.add(name);
      return {
        name,
        hash: referencedDeclarationHash(name, declarations, sourceFile, nextSeen),
      };
    });
}

function referencedDeclarationHashesForNodes(nodes, declarations, sourceFile, seen) {
  const references = nodes.flatMap((node) => referencedDeclarationHashes(node, declarations, sourceFile, seen));
  const byName = new Map();
  for (const reference of references) byName.set(reference.name, reference);
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function referencedDeclarationHash(name, declarations, sourceFile, seen) {
  const cacheKey = declarationNameCacheKey(name, sourceFile, seen);
  if (referencedDeclarationHashMemo.has(cacheKey)) return referencedDeclarationHashMemo.get(cacheKey);

  const declaration = declarations.get(name);
  const entries = declarationEntries(declaration);
  const nodes = entries.map((entry) => entry.node).filter(Boolean);
  if (!nodes.length) {
    const emptyHash = hashString('');
    referencedDeclarationHashMemo.set(cacheKey, emptyHash);
    return emptyHash;
  }

  const normalized = normalizedDeclarationText(entries, sourceFile);
  const referencedDeclarations = referencedDeclarationHashesForNodes(nodes, declarations, sourceFile, seen);
  const interfaceEntries = entries.filter((entry) => ts.isInterfaceDeclaration(entry.node));
  if (interfaceEntries.length === entries.length) {
    const hash = hashString(JSON.stringify({
      direct: normalized,
      kind: 'interface',
      members: semanticMemberModels(interfaceEntries.flatMap((entry) => memberModels(entry.node.members, sourceFile, declarations, seen))),
      referencedDeclarations,
    }));
    referencedDeclarationHashMemo.set(cacheKey, hash);
    return hash;
  }
  const typeAliasEntry = entries.find((entry) => ts.isTypeAliasDeclaration(entry.node));
  if (typeAliasEntry) {
    const node = typeAliasEntry.node;
    const members = ts.isTypeLiteralNode(node.type) ? memberModels(node.type.members, sourceFile, declarations, seen) : [];
    const hash = hashString(JSON.stringify({
      direct: normalized,
      kind: 'type-alias',
      members: semanticMemberModels(members),
      referencedDeclarations,
      typeHash: expandedTypeHash(node.type, declarations, sourceFile, seen),
      unionLiterals: unionLiteralTexts(node.type, sourceFile),
    }));
    referencedDeclarationHashMemo.set(cacheKey, hash);
    return hash;
  }
  const typedEntry = entries.find((entry) => entry.declaration?.type);
  if (typedEntry?.declaration?.type) {
    const hash = hashString(JSON.stringify({
      direct: normalized,
      kind: declarationKind(declaration),
      referencedDeclarations,
      typeHash: expandedTypeHash(typedEntry.declaration.type, declarations, sourceFile, seen),
    }));
    referencedDeclarationHashMemo.set(cacheKey, hash);
    return hash;
  }
  const hash = hashString(JSON.stringify({ direct: normalized, kind: declarationKind(declaration), referencedDeclarations }));
  referencedDeclarationHashMemo.set(cacheKey, hash);
  return hash;
}

function declarationNameCacheKey(name, sourceFile, seen) {
  return `${sourceFile.fileName}:${sourceFileContentHash(sourceFile)}:${name}:${seenSetCacheKey(seen)}`;
}

function declarationNodeCacheKey(kind, node, sourceFile, seen) {
  return `${sourceFile.fileName}:${sourceFileContentHash(sourceFile)}:${kind}:${node.pos}:${node.end}:${seenSetCacheKey(seen)}`;
}

function seenSetCacheKey(seen) {
  return [...(seen ?? [])].sort().join(',');
}

function sourceFileContentHash(sourceFile) {
  const cached = sourceFileHashMemo.get(sourceFile);
  if (cached) return cached;
  const hash = hashString(sourceFile.text);
  sourceFileHashMemo.set(sourceFile, hash);
  return hash;
}

function memberKind(member) {
  if (ts.isPropertySignature(member)) return 'property';
  if (ts.isMethodSignature(member)) return 'method';
  if (ts.isCallSignatureDeclaration(member)) return 'call';
  if (ts.isIndexSignatureDeclaration(member)) return 'index';
  return 'member';
}

function memberNameText(name, sourceFile) {
  if (!name) return undefined;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  return normalizeText(name.getText(sourceFile));
}

function unionLiteralTexts(typeNode, sourceFile) {
  if (!ts.isUnionTypeNode(typeNode)) return [];
  const literals = [];
  for (const item of typeNode.types) {
    const literal = literalText(item, sourceFile);
    if (literal === undefined) return [];
    literals.push(literal);
  }
  return literals.sort();
}

function literalText(node, sourceFile) {
  if (ts.isLiteralTypeNode(node)) return normalizeText(node.literal.getText(sourceFile));
  if (node.kind === ts.SyntaxKind.TrueKeyword) return 'true';
  if (node.kind === ts.SyntaxKind.FalseKeyword) return 'false';
  return undefined;
}

function classifySymbolChange(previous, next, context) {
  const memoKey = next.key;
  if (context?.memo?.has(memoKey)) return context.memo.get(memoKey);
  if (context?.visiting?.has(memoKey)) return [];
  context?.visiting?.add(memoKey);

  const changes = [];
  const key = next.key;

  if (JSON.stringify(previous.exportKinds ?? []) !== JSON.stringify(next.exportKinds ?? [])) {
    changes.push(change('major', 'symbol-export-kind-changed', key, { previous, next }));
  }
  if (previous.kind !== next.kind) {
    changes.push(change('major', 'symbol-kind-changed', key, { previous, next }));
  }
  if (previous.signatureHash === next.signatureHash) return memoizeSymbolChanges(context, memoKey, changes);

  const memberChanges = classifyMemberChanges(previous, next, context);
  if (memberChanges.length > 0) {
    changes.push(...memberChanges);
    if (!memberChangesExplainSignatureChange(previous, next, memberChanges, context)) {
      changes.push(change('major', 'public-declaration-signature-changed', key, { previous, next }));
    }
    return memoizeSymbolChanges(context, memoKey, changes);
  }

  const unionChanges = classifyUnionChanges(previous, next);
  if (unionChanges.length > 0) {
    changes.push(...unionChanges);
    if (!unionChangesExplainSignatureChange(previous, next, unionChanges)) {
      changes.push(change('major', 'public-declaration-signature-changed', key, { previous, next }));
    }
    return memoizeSymbolChanges(context, memoKey, changes);
  }

  const referencedChanges = classifyReferencedDeclarationChanges(previous, next, context);
  if (referencedChanges.length > 0) {
    changes.push(...referencedChanges);
    return memoizeSymbolChanges(context, memoKey, changes);
  }

  changes.push(change('major', 'public-declaration-signature-changed', key, { previous, next }));
  return memoizeSymbolChanges(context, memoKey, changes);
}

function memoizeSymbolChanges(context, key, changes) {
  context?.visiting?.delete(key);
  context?.memo?.set(key, changes);
  return changes;
}

function memberChangesExplainSignatureChange(previous, next, memberChanges, context) {
  const addedOptionalOnly = memberChanges.every((changeItem) => changeItem.reason === 'optional-member-added');
  if (!addedOptionalOnly) return true;
  if (previous.declarationHeaderHash !== next.declarationHeaderHash) return false;
  if (!referencedDeclarationsAreCompatible(previous, next, context)) return false;
  if (JSON.stringify(previous.unionLiterals ?? []) !== JSON.stringify(next.unionLiterals ?? [])) return false;

  const previousWithAddedOptionalMembers = [
    ...(previous.members ?? []),
    ...memberChanges.map((changeItem) => changeItem.next),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const nextMembers = [...(next.members ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  return JSON.stringify(semanticMemberModels(previousWithAddedOptionalMembers)) === JSON.stringify(semanticMemberModels(nextMembers));
}

function classifyReferencedDeclarationChanges(previous, next, context) {
  return classifyReferencedDeclarationReferenceChanges(previous, next, previous.referencedDeclarations, next.referencedDeclarations, context);
}

function classifyReferencedDeclarationReferenceChanges(previous, next, previousReferencedDeclarations, nextReferencedDeclarations, context) {
  if (!Array.isArray(previousReferencedDeclarations) || !Array.isArray(nextReferencedDeclarations)) return [];

  const previousReferences = byKey(previousReferencedDeclarations, 'name');
  const nextReferences = byKey(nextReferencedDeclarations, 'name');
  const changes = [];

  for (const [name, previousReference] of previousReferences) {
    const nextReference = nextReferences.get(name);
    if (!nextReference) {
      changes.push(change('major', 'referenced-declaration-removed', `${next.key}.${name}`, { previous: previousReference }));
      continue;
    }
    if (previousReference.hash === nextReference.hash) continue;

    const referencedChanges = classifyReferencedSymbolChange(previous, next, name, context);
    if (!referencedChanges.length || highestReleaseLevel(referencedChanges) === 'major') {
      changes.push(change('major', 'referenced-declaration-changed', `${next.key}.${name}`, {
        previous: previousReference,
        next: nextReference,
        changes: referencedChanges,
      }));
      continue;
    }

    changes.push(change('minor', 'referenced-declaration-widened', `${next.key}.${name}`, {
      name,
      changes: summarizeNestedChanges(referencedChanges),
    }));
  }

  for (const [name, nextReference] of nextReferences) {
    if (previousReferences.has(name)) continue;
    changes.push(change('minor', 'referenced-declaration-added', `${next.key}.${name}`, { next: nextReference }));
  }

  return changes;
}

function referencedDeclarationsAreCompatible(previous, next, context) {
  return highestReleaseLevel(classifyReferencedDeclarationChanges(previous, next, context)) !== 'major';
}

function classifyMemberReferencedDeclarationChanges(previous, next, previousMember, nextMember, context) {
  return classifyReferencedDeclarationReferenceChanges(
    previous,
    next,
    previousMember.referencedDeclarations,
    nextMember.referencedDeclarations,
    context,
  );
}

function classifyReferencedSymbolChange(previous, next, name, context) {
  const candidateKeys = referencedSymbolCandidateKeys(name, next.specifier, context);

  for (const key of candidateKeys) {
    const previousSymbol = context?.previousSymbols?.get(key);
    const nextSymbol = context?.nextSymbols?.get(key);
    if (previousSymbol && nextSymbol) return classifySymbolChange(previousSymbol, nextSymbol, context);
    if (!previousSymbol && nextSymbol) return [change('minor', 'public-symbol-added', key, { next: nextSymbol })];
  }

  return [];
}

function referencedSymbolCandidateKeys(name, preferredSpecifier, context) {
  const candidates = new Set([`${preferredSpecifier}:${name}`, `.:${name}`]);
  for (const symbols of [context?.nextSymbols, context?.previousSymbols]) {
    for (const key of symbols?.keys?.() ?? []) {
      if (key.endsWith(`:${name}`)) candidates.add(key);
    }
  }

  return [...candidates].sort((left, right) => {
    const leftPreferred = left.startsWith(`${preferredSpecifier}:`) ? 0 : 1;
    const rightPreferred = right.startsWith(`${preferredSpecifier}:`) ? 0 : 1;
    if (leftPreferred !== rightPreferred) return leftPreferred - rightPreferred;
    const leftRoot = left.startsWith('.:') ? 0 : 1;
    const rightRoot = right.startsWith('.:') ? 0 : 1;
    if (leftRoot !== rightRoot) return leftRoot - rightRoot;
    return left.localeCompare(right);
  });
}

function summarizeNestedChanges(changes) {
  return changes.map(({ key, reason, requiredLevel }) => ({ key, reason, requiredLevel }));
}

function unionChangesExplainSignatureChange(previous, next, unionChanges) {
  const additiveOnly = unionChanges.every((changeItem) => changeItem.reason === 'union-literals-added');
  if (!additiveOnly) return true;
  if (previous.declarationHeaderHash !== next.declarationHeaderHash) return false;
  if (JSON.stringify(previous.referencedDeclarations ?? []) !== JSON.stringify(next.referencedDeclarations ?? [])) return false;
  if (JSON.stringify(semanticMemberModels(previous.members ?? [])) !== JSON.stringify(semanticMemberModels(next.members ?? []))) return false;

  const previousWithAddedLiterals = [
    ...(previous.unionLiterals ?? []),
    ...unionChanges.flatMap((changeItem) => changeItem.added ?? []),
  ].sort();
  const nextLiterals = [...(next.unionLiterals ?? [])].sort();
  return JSON.stringify(previousWithAddedLiterals) === JSON.stringify(nextLiterals);
}

function classifyMemberChanges(previous, next, context) {
  if (!Array.isArray(previous.members) || !Array.isArray(next.members)) return [];
  if (!previous.members.length && !next.members.length) return [];

  const changes = [];
  const previousMembers = byKey(previous.members, 'name');
  const nextMembers = byKey(next.members, 'name');

  for (const [name, nextMember] of nextMembers) {
    const previousMember = previousMembers.get(name);
    if (!previousMember) {
      changes.push(change(nextMember.optional ? 'minor' : 'major', nextMember.optional ? 'optional-member-added' : 'required-member-added', `${next.key}.${name}`, {
        next: nextMember,
      }));
      continue;
    }

    if (previousMember.optional !== nextMember.optional || previousMember.readonly !== nextMember.readonly || previousMember.kind !== nextMember.kind) {
      changes.push(change('major', 'member-signature-changed', `${next.key}.${name}`, { previous: previousMember, next: nextMember }));
      continue;
    }

    if (previousMember.typeHash !== nextMember.typeHash) {
      const referencedChanges = classifyMemberReferencedDeclarationChanges(previous, next, previousMember, nextMember, context);
      if (referencedChanges.length > 0 && highestReleaseLevel(referencedChanges) !== 'major') {
        changes.push(change('minor', 'member-type-widened-by-referenced-declaration', `${next.key}.${name}`, {
          previous: previousMember,
          next: nextMember,
          changes: summarizeNestedChanges(referencedChanges),
        }));
      } else {
        changes.push(change('major', 'member-signature-changed', `${next.key}.${name}`, { previous: previousMember, next: nextMember }));
      }
    }
  }

  for (const [name, previousMember] of previousMembers) {
    if (!nextMembers.has(name)) {
      changes.push(change('major', 'member-removed', `${previous.key}.${name}`, { previous: previousMember }));
    }
  }

  return changes;
}

function classifyUnionChanges(previous, next) {
  if (!Array.isArray(previous.unionLiterals) || !Array.isArray(next.unionLiterals)) return [];
  if (!previous.unionLiterals.length && !next.unionLiterals.length) return [];

  const previousLiterals = new Set(previous.unionLiterals);
  const nextLiterals = new Set(next.unionLiterals);
  const added = [...nextLiterals].filter((literal) => !previousLiterals.has(literal)).sort();
  const removed = [...previousLiterals].filter((literal) => !nextLiterals.has(literal)).sort();
  const changes = [];

  if (added.length) changes.push(change('minor', 'union-literals-added', next.key, { added }));
  if (removed.length) changes.push(change('major', 'union-literals-removed', next.key, { removed }));
  return changes;
}

function classifyNameSetChange(key, previousNames, nextNames, { addedLevel, addedReason, removedReason }) {
  const previous = new Set(previousNames);
  const next = new Set(nextNames);
  const changes = [];

  for (const name of [...next].filter((candidate) => !previous.has(candidate)).sort()) {
    changes.push(change(addedLevel, addedReason, `${key}.${name}`, { name }));
  }
  for (const name of [...previous].filter((candidate) => !next.has(candidate)).sort()) {
    changes.push(change('major', removedReason, `${key}.${name}`, { name }));
  }

  return changes;
}

function change(requiredLevel, reason, key, details = {}) {
  return { key, reason, requiredLevel, ...details };
}

function byKey(items, key) {
  return new Map(items.map((item) => [item[key], item]));
}

function hasExportModifier(node) {
  return Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
}

function normalizeText(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function hashString(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}
