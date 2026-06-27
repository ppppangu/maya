import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const distRoot = path.resolve(process.cwd(), process.argv[2] ?? 'dist');

await assertDirectory(distRoot);
await rewriteDeclarationImports(distRoot);

async function assertDirectory(directory) {
  try {
    const entry = await stat(directory);
    if (entry.isDirectory()) return;
  } catch {
    // Fall through to the shared error below.
  }

  throw new Error(`Declaration output directory does not exist: ${directory}`);
}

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
  if (hasSourceExtension(specifier)) {
    return `${prefix}${specifier.replace(/\.[cm]?tsx?$/, '.js')}${suffix}`;
  }

  if (hasExplicitExtension(specifier) || specifier.endsWith('/')) {
    return `${prefix}${specifier}${suffix}`;
  }

  return `${prefix}${specifier}.js${suffix}`;
}

function hasSourceExtension(specifier) {
  const lastSegment = specifier.split('/').at(-1) ?? '';
  return /\.[cm]?tsx?$/.test(lastSegment) && !/\.d\.[cm]?ts$/.test(lastSegment);
}

function hasExplicitExtension(specifier) {
  const lastSegment = specifier.split('/').at(-1) ?? '';
  return /\.[a-zA-Z0-9]+$/.test(lastSegment);
}
