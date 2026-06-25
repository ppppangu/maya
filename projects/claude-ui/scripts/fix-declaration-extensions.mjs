import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const distRoot = path.join(packageRoot, 'dist');

await rewriteDeclarationImports(distRoot);

async function rewriteDeclarationImports(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await rewriteDeclarationImports(entryPath);
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.d.ts')) continue;

    const source = await readFile(entryPath, 'utf8');
    const rewritten = source
      .replace(/(import\s+['"])(\.{1,2}\/[^'"]+)(['"];?)/g, rewriteSpecifier)
      .replace(/(from\s+['"])(\.{1,2}\/[^'"]+)(['"])/g, rewriteSpecifier)
      .replace(/(import\s*\(\s*['"])(\.{1,2}\/[^'"]+)(['"]\s*\))/g, rewriteSpecifier);

    if (rewritten !== source) {
      await writeFile(entryPath, rewritten);
    }
  }
}

function rewriteSpecifier(_match, prefix, specifier, suffix) {
  if (hasExplicitExtension(specifier) || specifier.endsWith('/')) return `${prefix}${specifier}${suffix}`;
  return `${prefix}${specifier}.js${suffix}`;
}

function hasExplicitExtension(specifier) {
  const lastSegment = specifier.split('/').at(-1) ?? '';
  return /\.[a-zA-Z0-9]+$/.test(lastSegment);
}
