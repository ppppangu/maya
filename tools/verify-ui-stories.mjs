#!/usr/bin/env node

import fs from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-stories.json');
const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const metadataPath = path.join(packageRoot, 'stories', 'storyMetadata.ts');
const requiredFixtureExports = [
  'authEntryProps',
  'composerProps',
  'dialogProps',
  'errorSharedChatPageProps',
  'loadingSharedChatPageProps',
  'menuProps',
  'models',
  'revokedSharedChatPageProps',
  'routeListProps',
  'settingsDialogProps',
  'settingsSummary',
  'sharedChatPageProps',
  'transcriptProps',
  'createWorkspaceProps',
];
const checks = [];
const storyFiles = listFiles(path.join(packageRoot, 'stories'), (filePath) => /\.stories\.(?:ts|tsx)$/.test(filePath));
const storyDataPath = firstExistingPath(
  path.join(packageRoot, 'stories', 'storyData.tsx'),
  path.join(packageRoot, 'stories', 'storyData.ts'),
);
const mainPath = path.join(packageRoot, '.storybook', 'main.ts');
const previewPath = path.join(packageRoot, '.storybook', 'preview.tsx');
const mainSource = readOptional(mainPath);
const previewSource = readOptional(previewPath);
const storyDataSource = readOptional(storyDataPath);
const storySources = storyFiles.map((filePath) => ({ filePath, source: fs.readFileSync(filePath, 'utf8') }));
const storyFixtureSources = [
  ...storySources,
  ...(storyDataSource ? [{ filePath: storyDataPath, source: storyDataSource }] : []),
];
const combinedStoryText = storySources.map((story) => story.source).join('\n');
const metadata = await loadTypeScriptModule(metadataPath);
const publicStoryCoverage = metadata.publicStoryCoverage ?? [];
const storyExports = collectStoryExports(storySources);
const storyIds = collectStoryIds(storySources);
const packageSpecifiers = Object.keys(packageJson.exports ?? {}).map((exportKey) => packageSpecifier(packageJson.name, exportKey));
const jsPackageSpecifiers = Object.entries(packageJson.exports ?? {})
  .filter(([, exportTarget]) => hasJavaScriptExportTarget(exportTarget))
  .map(([exportKey]) => packageSpecifier(packageJson.name, exportKey));
const activePublicStoryCoverage = publicStoryCoverage.filter((entry) => entry.status !== 'removed');
const metadataSpecifiers = publicStoryCoverage.map((entry) => entry.specifier);
const activeMetadataSpecifiers = activePublicStoryCoverage.map((entry) => entry.specifier);
const importedStoryFixtureSpecifiers = collectImportSpecifiers(storyFixtureSources).filter((specifier) =>
  specifier === packageJson.name || specifier.startsWith(`${packageJson.name}/`),
);
const privateStoryFixtureSpecifiers = collectImportSpecifiers(storyFixtureSources).filter(isPrivateSourceImport);

check('storybook.react-vite-configured', mainSource.includes("@storybook/react-vite") && mainSource.includes("stories"));
check('storybook.autodocs-configured', previewSource.includes("tags: ['autodocs']") && previewSource.includes('toc: true'));
check('storybook.stable-story-sort', previewSource.includes('storySort') && previewSource.includes('Product Docs') && previewSource.includes('Token Platform'));
check('storybook.dist-css-imports', previewSource.includes('../dist/styles.css') && !previewSource.includes('../dist/global.css'));
check('storybook.no-duplicate-token-css-import', !previewSource.includes('../dist/tokens.css'));
check('storybook.theme-globals', ['light', 'dark', 'system', 'highContrastDark', 'reducedMotion'].every((needle) => previewSource.includes(needle)));
check('storybook.aui-root-decorator', previewSource.includes('className="aui-root"') && previewSource.includes('data-theme') && previewSource.includes('data-resolved-theme'));
check('storybook.product-doc-files', ['ProductDocs.stories.tsx', 'TokenPlatform.stories.tsx', 'storyMetadata.ts'].every((fileName) => fileExists(path.join(packageRoot, 'stories', fileName))));
check('storybook.public-specifier-coverage', sameMembers(packageSpecifiers, activeMetadataSpecifiers), {
  actual: activeMetadataSpecifiers,
  expected: packageSpecifiers,
});
check('storybook.story-export-names-unique', duplicateStoryExportNames(storyExports).length === 0, {
  duplicates: duplicateStoryExportNames(storyExports),
});

for (const specifier of jsPackageSpecifiers) {
  check(`storybook.public-js-specifier-imported.${slug(specifier)}`, importedStoryFixtureSpecifiers.includes(specifier), {
    specifier,
    importedStoryFixtureSpecifiers,
  });
}

for (const exportName of requiredFixtureExports) {
  check(`story-data.exports.${exportName}`, new RegExp(`export\\s+(?:const|function)\\s+${exportName}\\b`).test(storyDataSource));
}

for (const entry of publicStoryCoverage) {
  const entryPrefix = `story-metadata.${slug(entry.specifier)}`;
  const isRemoved = entry.status === 'removed';

  check(`${entryPrefix}.owner`, typeof entry.owner === 'string' && entry.owner.length > 0);
  check(`${entryPrefix}.lifecycle.status`, ['preview', 'stable', 'deprecated', 'removed', 'internal-contract'].includes(entry.status), {
    status: entry.status,
  });
  check(`${entryPrefix}.lifecycle.public-status`, entry.kind === 'helper' || entry.status === 'stable' || entry.status === 'deprecated' || entry.status === 'removed', {
    kind: entry.kind,
    status: entry.status,
  });
  check(`${entryPrefix}.lifecycle.introduced-in`, semverLike(entry.introducedIn), { introducedIn: entry.introducedIn });
  check(`${entryPrefix}.lifecycle.release-impact`, ['patch', 'minor', 'major', 'none'].includes(entry.releaseImpact), {
    releaseImpact: entry.releaseImpact,
  });
  check(`${entryPrefix}.lifecycle.replacement-shape`, entry.replacement === null || nonEmptyString(entry.replacement), {
    replacement: entry.replacement,
  });
  check(`${entryPrefix}.lifecycle.deprecated-since-shape`, entry.deprecatedSince === null || semverLike(entry.deprecatedSince), {
    deprecatedSince: entry.deprecatedSince,
  });
  check(`${entryPrefix}.lifecycle.removal-target-shape`, entry.removalTarget === null || semverLike(entry.removalTarget), {
    removalTarget: entry.removalTarget,
  });
  check(
    `${entryPrefix}.lifecycle.deprecated-has-migration`,
    entry.status !== 'deprecated' || (nonEmptyString(entry.replacement) && semverLike(entry.deprecatedSince) && semverLike(entry.removalTarget)),
    {
      deprecatedSince: entry.deprecatedSince,
      removalTarget: entry.removalTarget,
      replacement: entry.replacement,
      status: entry.status,
    },
  );
  check(
    `${entryPrefix}.lifecycle.removed-has-history`,
    entry.status !== 'removed' || (nonEmptyString(entry.replacement) && semverLike(entry.deprecatedSince) && semverLike(entry.removalTarget)),
    {
      deprecatedSince: entry.deprecatedSince,
      removalTarget: entry.removalTarget,
      replacement: entry.replacement,
      status: entry.status,
    },
  );
  if (isRemoved) continue;

  const storyFilePath = path.join(packageRoot, 'stories', entry.storyFile);
  const source = readOptional(storyFilePath);
  check(`${entryPrefix}.story-file-exists`, Boolean(source), { storyFile: entry.storyFile });
  check(`${entryPrefix}.usage`, typeof entry.usage === 'string' && entry.usage.length > 16);
  check(`${entryPrefix}.host-responsibilities`, Array.isArray(entry.hostResponsibilities) && entry.hostResponsibilities.length > 0);
  check(`${entryPrefix}.anatomy`, nonEmptyStringList(entry.anatomy), { anatomy: entry.anatomy });
  check(`${entryPrefix}.accessibility-contract`, nonEmptyStringList(entry.accessibilityContract), {
    accessibilityContract: entry.accessibilityContract,
  });
  check(`${entryPrefix}.keyboard-focus-contract`, nonEmptyStringList(entry.keyboardFocusContract), {
    keyboardFocusContract: entry.keyboardFocusContract,
  });
  check(`${entryPrefix}.controlled-boundary`, nonEmptyStringList(entry.controlledBoundary), {
    controlledBoundary: entry.controlledBoundary,
  });
  check(`${entryPrefix}.when-not-to-use`, nonEmptyStringList(entry.whenNotToUse), {
    whenNotToUse: entry.whenNotToUse,
  });
  check(`${entryPrefix}.states`, Array.isArray(entry.states) && entry.states.length >= minimumStateCount(entry.kind), {
    states: entry.states,
  });
  check(`${entryPrefix}.gates`, Array.isArray(entry.gates) && entry.gates.includes('docs'), { gates: entry.gates });
  check(`${entryPrefix}.docs-story-id-present`, storyIds.has(entry.docsStory), { docsStory: entry.docsStory });

  for (const storyName of entry.stories ?? []) {
    check(`${entryPrefix}.story.${storyName}`, storyExports.get(entry.storyFile)?.has(storyName), {
      storyFile: entry.storyFile,
      storyName,
    });
  }
  if (entry.kind === 'component') {
    check(`${entryPrefix}.controls`, (entry.stories ?? []).some((storyName) => storyHasControls(source, storyName)), {
      storyFile: entry.storyFile,
      stories: entry.stories,
    });
  }
  if (entry.kind === 'helper' || entry.kind === 'token') {
    check(`${entryPrefix}.playground-controls`, (entry.stories ?? []).some((storyName) => storyHasControls(source, storyName)), {
      storyFile: entry.storyFile,
      stories: entry.stories,
    });
  }
  if (entry.gates?.includes('playground')) {
    check(`${entryPrefix}.composition-playground-controls`, (entry.stories ?? []).some((storyName) => storyHasControls(source, storyName)), {
      storyFile: entry.storyFile,
      stories: entry.stories,
    });
  }
  if (entry.gates?.includes('interaction')) {
    const storiesWithPlay = (entry.stories ?? []).filter((storyName) => storyHasExecutablePlay(source, storyName));
    check(`${entryPrefix}.interaction-play`, storiesWithPlay.length > 0, {
      storyFile: entry.storyFile,
      storiesWithPlay,
    });
  }

  for (const state of entry.states ?? []) {
    check(`${entryPrefix}.state.${slug(state.label)}.shape`, typeof state.label === 'string' && typeof state.story === 'string', { state });
    check(`${entryPrefix}.state.${slug(state.label)}.story`, storyExports.get(entry.storyFile)?.has(state.story), {
      storyFile: entry.storyFile,
      state,
    });
    if (/(?:escape close|focus restore|keyboard roving)/i.test(state.label)) {
      check(`${entryPrefix}.state.${slug(state.label)}.has-play`, storyHasExecutablePlay(source, state.story), {
        storyFile: entry.storyFile,
        state,
      });
    }
  }
}

for (const group of metadata.scenarioGroups ?? []) {
  const groupPrefix = `scenario-group.${slug(group.id)}`;
  check(`${groupPrefix}.purpose`, typeof group.purpose === 'string' && group.purpose.length > 24);
  check(`${groupPrefix}.gates`, Array.isArray(group.gates) && group.gates.includes('docs'), { gates: group.gates });
  for (const storyName of group.stories ?? []) {
    check(`${groupPrefix}.story.${storyName}`, [...storyExports.values()].some((exportsForFile) => exportsForFile.has(storyName)), {
      storyName,
    });
  }
  if (group.gates?.includes('interaction')) {
    const storiesWithoutPlay = (group.stories ?? []).filter(
      (storyName) => ![...storySources].some((story) => storyHasExecutablePlay(story.source, storyName)),
    );
    check(`${groupPrefix}.interaction-stories-have-play`, storiesWithoutPlay.length === 0, { storiesWithoutPlay });
  }
}

const workspaceCompositionParityGroup = (metadata.scenarioGroups ?? []).find((group) => group.id === 'workspace-composition-parity');
const workspaceCompositionStory = storySources.find((story) => path.basename(story.filePath) === 'WorkspaceCompositions.stories.tsx');
check('storybook.workspace-composition-parity.group', Boolean(workspaceCompositionParityGroup), {
  groups: (metadata.scenarioGroups ?? []).map((group) => group.id),
});
check(
  'storybook.workspace-composition-parity.story-listed',
  ['CompositionParityWorkspace', 'DefaultClaudeRoutesComposition', 'CompositionRouteMiss'].every((story) =>
    Boolean(workspaceCompositionParityGroup?.stories?.includes(story)),
  ),
  { stories: workspaceCompositionParityGroup?.stories ?? [] },
);
check(
  'storybook.workspace-composition-parity.runtime',
  Boolean(
    workspaceCompositionStory?.source.includes('CompositionParityWorkspace') &&
      workspaceCompositionStory.source.includes('DefaultClaudeRoutesComposition') &&
      workspaceCompositionStory.source.includes('CompositionRouteMiss') &&
      workspaceCompositionStory.source.includes('createReactRenderRuntime') &&
      workspaceCompositionStory.source.includes('renderRuntime={compositionParityRuntime}') &&
      workspaceCompositionStory.source.includes('renderRuntime={compositionDefaultRoutesRuntime}'),
  ),
  { storyFile: workspaceCompositionStory ? relativeToRoot(workspaceCompositionStory.filePath) : null },
);
check(
  'storybook.workspace-composition-parity.play',
  Boolean(workspaceCompositionStory && storyHasExecutablePlay(workspaceCompositionStory.source, 'CompositionParityWorkspace')),
  { storyFile: workspaceCompositionStory ? relativeToRoot(workspaceCompositionStory.filePath) : null },
);
check(
  'storybook.workspace-composition-parity.default-routes-play',
  Boolean(workspaceCompositionStory && storyHasExecutablePlay(workspaceCompositionStory.source, 'DefaultClaudeRoutesComposition')),
  { storyFile: workspaceCompositionStory ? relativeToRoot(workspaceCompositionStory.filePath) : null },
);
check(
  'storybook.workspace-composition-parity.route-miss-play',
  Boolean(workspaceCompositionStory && storyHasExecutablePlay(workspaceCompositionStory.source, 'CompositionRouteMiss')),
  { storyFile: workspaceCompositionStory ? relativeToRoot(workspaceCompositionStory.filePath) : null },
);

const scenarioGroupStories = new Set((metadata.scenarioGroups ?? []).flatMap((group) => group.stories ?? []));
for (const entry of activePublicStoryCoverage) {
  const coveredStories = (entry.stories ?? []).filter((storyName) => scenarioGroupStories.has(storyName));
  check(`story-metadata.${slug(entry.specifier)}.scenario-group-coverage`, coveredStories.length > 0, {
    coveredStories,
    stories: entry.stories,
  });
}

const classifiedStoryNames = new Set([
  ...activePublicStoryCoverage.flatMap((entry) => [
    ...(entry.stories ?? []),
    ...(entry.states ?? []).map((state) => state.story),
  ]),
  ...scenarioGroupStories,
]);
for (const [storyFile, exportsForFile] of storyExports) {
  for (const storyName of exportsForFile) {
    check(`storybook.export.${storyFile}.${storyName}.classified`, classifiedStoryNames.has(storyName), {
      storyFile,
      storyName,
    });
  }
}

check(
  'storybook.product-docs.describe-single-source',
  combinedStoryText.includes('Long-form') &&
    combinedStoryText.includes('canonicalAssistantUiDocsPath') &&
    metadata.canonicalAssistantUiDocsPath === '.docs/packages/assistant-ui.md',
);
check('storybook.token-platform.uses-manifest', readOptional(path.join(packageRoot, 'stories', 'TokenPlatform.stories.tsx')).includes('tokenManifest'));
check('storybook.no-forbidden-legacy-docs', !/\b(public-types|components\/public|AssistantWorkspaceProps|flat[-\s]?prop|facade|compat(?:ibility)?)\b/i.test(combinedStoryText));
check('storybook.public-stories-dogfood-package-exports', privateStoryFixtureSpecifiers.length === 0, {
  privateStoryFixtureSpecifiers,
});

writeAndExit({
  schemaVersion: 2,
  ok: checks.every((item) => item.ok),
  storyFiles: storyFiles.map(relativeToRoot),
  publicSpecifiers: packageSpecifiers,
  jsPublicSpecifiers: jsPackageSpecifiers,
  metadataSpecifiers,
  activeMetadataSpecifiers,
  importedStoryFixtureSpecifiers,
  requiredFixtureExports,
  checks,
});

async function loadTypeScriptModule(filePath) {
  const outDir = path.join(workspaceRoot, '.tmp', 'reports', 'tool-modules');
  await mkdir(outDir, { recursive: true });
  const tempPath = path.join(outDir, `story-metadata-${process.pid}-${Date.now()}.mjs`);
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filePath,
  });

  await writeFile(tempPath, transpiled.outputText);
  try {
    return await import(`${pathToFileURL(tempPath).href}?loaded=${Date.now()}`);
  } finally {
    await rm(tempPath, { force: true });
  }
}

function collectStoryExports(stories) {
  const result = new Map();
  for (const story of stories) {
    const names = new Set();
    for (const match of story.source.matchAll(/export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::|=)/g)) {
      names.add(match[1]);
    }
    result.set(path.basename(story.filePath), names);
  }
  return result;
}

function collectStoryIds(stories) {
  const result = new Set();
  for (const story of stories) {
    const title = story.source.match(/title:\s*['"]([^'"]+)['"]/)?.[1];
    if (!title) continue;
    for (const match of story.source.matchAll(/export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::|=)/g)) {
      result.add(`${toStorybookIdPart(title)}--${toStorybookIdPart(match[1])}`);
    }
  }
  return result;
}

function duplicateStoryExportNames(storyExportsByFile) {
  const owners = new Map();
  for (const [storyFile, exportsForFile] of storyExportsByFile) {
    for (const storyName of exportsForFile) {
      owners.set(storyName, [...(owners.get(storyName) ?? []), storyFile]);
    }
  }

  return [...owners.entries()]
    .filter(([, files]) => files.length > 1)
    .map(([storyName, files]) => ({ storyName, files }));
}

function collectImportSpecifiers(sources) {
  const result = new Set();
  for (const story of sources) {
    const sourceFile = ts.createSourceFile(story.filePath, story.source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const statement of sourceFile.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
        result.add(statement.moduleSpecifier.text);
      }
    }
  }
  return [...result].sort();
}

function storyHasControls(source, storyName) {
  const block = storyExportBlock(source, storyName);
  return /\bargTypes\s*:/.test(block) && /\bargs\s*:/.test(block);
}

function storyHasPlay(source, storyName) {
  return /\bplay\s*:/.test(storyExportBlock(source, storyName));
}

function storyHasExecutablePlay(source, storyName) {
  const block = storyExportBlock(source, storyName);
  return /\bplay\s*:/.test(block) && /\b(?:await|expect\s*\(|userEvent\s*\.)/.test(block);
}

function storyExportBlock(source, storyName) {
  const startMatch = new RegExp(`export\\s+const\\s+${storyName}\\s*(?::|=)`).exec(source);
  const start = startMatch?.index ?? -1;
  if (start < 0) return '';
  const next = source.indexOf('\nexport const ', start + 1);
  return source.slice(start, next < 0 ? source.length : next);
}

function isPrivateSourceImport(specifier) {
  return (
    specifier === '../src' ||
    specifier.startsWith('../src/') ||
    specifier.startsWith('../../src/') ||
    specifier.includes('/projects/claude-ui/src/') ||
    specifier.includes('/claude-ui/src/')
  );
}

function minimumStateCount(kind) {
  if (kind === 'component') return 4;
  if (kind === 'composition') return 3;
  if (kind === 'token') return 3;
  return 1;
}

function readOptional(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function firstExistingPath(...filePaths) {
  return filePaths.find((filePath) => fs.existsSync(filePath)) ?? filePaths[0];
}

function listFiles(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(entryPath, predicate);
    return entry.isFile() && predicate(entryPath) ? [entryPath] : [];
  });
}

function fileExists(filePath) {
  return fs.existsSync(filePath);
}

function packageSpecifier(packageName, exportKey) {
  if (exportKey === '.') return packageName;
  return `${packageName}/${exportKey.slice(2)}`;
}

function sameMembers(actual, expected) {
  return sameArray([...actual].sort(), [...expected].sort());
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function hasJavaScriptExportTarget(exportTarget) {
  return typeof exportTarget === 'object' && exportTarget !== null && typeof exportTarget.import === 'string';
}

function nonEmptyStringList(value) {
  return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string' && item.trim().length > 0);
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function semverLike(value) {
  return typeof value === 'string' && /^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(value);
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function writeAndExit(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}

function relativeToRoot(filePath) {
  return path.relative(workspaceRoot, filePath).replaceAll(path.sep, '/');
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function toStorybookIdPart(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}
