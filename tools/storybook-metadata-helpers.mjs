import { mkdir, rm, writeFile } from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

export async function loadAssistantUiStoryMetadata(workspaceRoot) {
  const metadataPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'stories', 'storyMetadata.ts');
  const outDir = path.join(workspaceRoot, '.tmp', 'reports', 'tool-modules');
  await mkdir(outDir, { recursive: true });
  const tempPath = path.join(outDir, `story-metadata-${process.pid}-${Date.now()}.mjs`);
  const source = fs.readFileSync(metadataPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: metadataPath,
  });

  await writeFile(tempPath, transpiled.outputText);
  try {
    return await import(`${pathToFileURL(tempPath).href}?loaded=${Date.now()}`);
  } finally {
    await rm(tempPath, { force: true });
  }
}

export function storyIdForExport(index, storyFile, storyName) {
  const normalizedFile = `./stories/${storyFile}`;
  const idSuffix = `--${toStorybookIdPart(storyName)}`;
  return Object.values(index.entries ?? {}).find(
    (entry) => entry.importPath?.replaceAll('\\', '/') === normalizedFile && entry.id.endsWith(idSuffix),
  )?.id;
}

export function storyIdsForEntry(index, entry) {
  const ids = new Set();
  if (entry.docsStory) ids.add(entry.docsStory);
  for (const storyName of entry.stories ?? []) {
    const storyId = storyIdForExport(index, entry.storyFile, storyName);
    if (storyId) ids.add(storyId);
  }
  return [...ids];
}

export function storyIdsForNames(index, storyNames) {
  const suffixes = new Set((storyNames ?? []).map((storyName) => `--${toStorybookIdPart(storyName)}`));
  return Object.values(index.entries ?? {})
    .filter((entry) => [...suffixes].some((suffix) => entry.id.endsWith(suffix)))
    .map((entry) => entry.id)
    .sort();
}

export function toStorybookIdPart(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}
