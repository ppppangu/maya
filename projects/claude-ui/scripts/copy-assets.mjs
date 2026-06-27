import { access, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const packageRoot = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const distRoot = join(packageRoot, 'dist');
const checkMode = process.argv.includes('--check');
const assetsRoot = join(packageRoot, 'src/assets');
const distAssetsRoot = join(distRoot, 'assets');
let tokenModulePromise;

await verifyStyleManifest();
const generatedAssets = await generateAssets();

if (checkMode) {
  await checkAssets(generatedAssets);
} else {
  await writeAssets(generatedAssets);
}

async function generateAssets() {
  const tokenCss = await generateTokenCss();
  const tokenManifestJson = await generateTokenManifestJson();
  const [stylesCss, globalCss] = await Promise.all([
    readCssWithImports(join(packageRoot, 'src/styles.css')),
    readFile(join(packageRoot, 'src/global.css'), 'utf8'),
  ]);

  return [
    {
      label: 'styles.css',
      filePath: join(distRoot, 'styles.css'),
      contents: `${tokenCss}\n${scopeCssToRoot(stylesCss)}`,
    },
    {
      label: 'tokens.css',
      filePath: join(distRoot, 'tokens.css'),
      contents: tokenCss,
    },
    {
      label: 'token-manifest.json',
      filePath: join(distRoot, 'token-manifest.json'),
      contents: tokenManifestJson,
    },
    {
      label: 'global.css',
      filePath: join(distRoot, 'global.css'),
      contents: globalCss,
    },
  ];
}

async function writeAssets(assets) {
  await mkdir(distRoot, { recursive: true });
  await Promise.all(assets.map((asset) => writeFile(asset.filePath, asset.contents)));
  await cp(assetsRoot, distAssetsRoot, { recursive: true });
}

async function checkAssets(assets) {
  const failures = [];

  for (const asset of assets) {
    const actual = await readOptionalFile(asset.filePath);
    if (actual === null) {
      failures.push(`${asset.label} is missing from ${relativeToPackage(asset.filePath)}`);
      continue;
    }

    if (actual !== asset.contents) {
      failures.push(`${asset.label} does not match generated output`);
    }
  }

  const sourceAssetFiles = await listFiles(assetsRoot);
  const distAssetFiles = await listFilesOptional(distAssetsRoot);
  const sourceAssetRelativePaths = new Set(sourceAssetFiles.map((filePath) => normalizeRelativePath(relative(assetsRoot, filePath))));
  const distAssetRelativePaths = new Set(distAssetFiles.map((filePath) => normalizeRelativePath(relative(distAssetsRoot, filePath))));

  for (const sourceAssetFile of sourceAssetFiles) {
    const relativeAssetPath = normalizeRelativePath(relative(assetsRoot, sourceAssetFile));
    const distAssetPath = join(distAssetsRoot, relativeAssetPath);
    const [sourceBytes, distBytes] = await Promise.all([readFile(sourceAssetFile), readOptionalBuffer(distAssetPath)]);

    if (distBytes === null) {
      failures.push(`asset is missing from dist: ${relativeToPackage(distAssetPath)}`);
      continue;
    }

    if (!sourceBytes.equals(distBytes)) {
      failures.push(`asset bytes do not match source: ${relativeToPackage(distAssetPath)}`);
    }
  }

  for (const distAssetPath of distAssetRelativePaths) {
    if (!sourceAssetRelativePaths.has(distAssetPath)) {
      failures.push(`asset is stale in dist: ${relativeToPackage(join(distAssetsRoot, distAssetPath))}`);
    }
  }

  if (failures.length) {
    console.error('copy-assets --check failed:');
    for (const failure of failures) console.error(`- ${failure}`);
    console.error('Run pnpm --filter @maya/assistant-ui build to refresh dist assets.');
    process.exit(1);
  }

  console.log(`copy-assets --check passed (${assets.length} CSS files, ${sourceAssetFiles.length} asset files).`);
}

async function readOptionalFile(filePath) {
  try {
    return await readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function readCssWithImports(filePath, seen = new Set()) {
  const resolvedPath = resolve(filePath);
  if (seen.has(resolvedPath)) {
    throw new Error(`CSS import cycle detected at ${relativeToPackage(resolvedPath)}`);
  }

  seen.add(resolvedPath);
  const css = rebaseCssUrls(await readFile(resolvedPath, 'utf8'), resolvedPath);
  const chunks = [];
  let cursor = 0;
  const importPattern = /@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?\s*;/g;

  for (const match of css.matchAll(importPattern)) {
    const importStart = match.index ?? 0;
    const importPath = match[1];
    chunks.push(css.slice(cursor, importStart));

    if (!importPath.startsWith('./') && !importPath.startsWith('../')) {
      throw new Error(`Only relative CSS imports are supported in ${relativeToPackage(resolvedPath)}: ${importPath}`);
    }

    const childPath = resolve(dirname(resolvedPath), importPath);
    if (extname(childPath) !== '.css') {
      throw new Error(`CSS import must point to a .css file in ${relativeToPackage(resolvedPath)}: ${importPath}`);
    }

    chunks.push(await readCssWithImports(childPath, seen));
    cursor = importStart + match[0].length;
  }

  chunks.push(css.slice(cursor));
  seen.delete(resolvedPath);
  return chunks.join('');
}

async function verifyStyleManifest() {
  const manifestPath = join(packageRoot, 'src/styles.css');
  const stylesRoot = join(packageRoot, 'src/styles');
  const sourceStyleFiles = (await listFiles(stylesRoot)).filter((filePath) => extname(filePath) === '.css');
  const reachableFiles = await collectCssImports(manifestPath, {
    rootOnly: true,
    seen: new Set(),
    reachable: new Set(),
  });
  const orphanFiles = sourceStyleFiles.filter((filePath) => !reachableFiles.has(resolve(filePath)));

  if (orphanFiles.length) {
    throw new Error(orphanFiles.map((filePath) => `Orphan style partial: ${relativeToPackage(filePath)}`).join('\n'));
  }

  for (const styleFile of sourceStyleFiles) {
    const css = await readFile(styleFile, 'utf8');
    await verifyCssUrls(css, styleFile);
  }
}

async function collectCssImports(filePath, { rootOnly, seen, reachable }) {
  const resolvedPath = resolve(filePath);
  if (seen.has(resolvedPath)) throw new Error(`CSS import cycle detected at ${relativeToPackage(resolvedPath)}`);

  seen.add(resolvedPath);
  const css = await readFile(resolvedPath, 'utf8');
  for (const match of css.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?\s*;/g)) {
    const importPath = match[1];
    if (!importPath.startsWith('./') && !importPath.startsWith('../')) {
      throw new Error(`Only relative CSS imports are supported in ${relativeToPackage(resolvedPath)}: ${importPath}`);
    }

    if (rootOnly && !importPath.startsWith('./styles/')) {
      throw new Error(`Invalid styles.css import: ${importPath}`);
    }

    const childPath = resolve(dirname(resolvedPath), importPath);
    if (extname(childPath) !== '.css') {
      throw new Error(`CSS import must point to a .css file in ${relativeToPackage(resolvedPath)}: ${importPath}`);
    }

    if (childPath.startsWith(resolve(packageRoot, 'src/styles'))) reachable.add(childPath);
    await collectCssImports(childPath, { rootOnly: false, seen, reachable });
  }
  seen.delete(resolvedPath);
  return reachable;
}

async function verifyCssUrls(css, sourceFilePath) {
  for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const url = match[2].trim();
    if (!url || /^(?:data:|https?:|#)/i.test(url)) continue;
    const sourceAssetPath = resolve(dirname(sourceFilePath), url);
    try {
      await access(sourceAssetPath);
    } catch {
      throw new Error(`CSS URL does not resolve from ${relativeToPackage(sourceFilePath)}: ${url}`);
    }
  }
}

function rebaseCssUrls(css, sourceFilePath) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (fullMatch, quote, url) => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || /^(?:data:|https?:|#)/i.test(trimmedUrl)) return fullMatch;
    const sourceAssetPath = resolve(dirname(sourceFilePath), trimmedUrl);
    const sourceAssetRelativePath = normalizeRelativePath(relative(assetsRoot, sourceAssetPath));
    const distAssetPath = sourceAssetRelativePath.startsWith('..') ? sourceAssetPath : join(distAssetsRoot, sourceAssetRelativePath);
    const distRelativeUrl = normalizeRelativePath(relative(distRoot, distAssetPath));
    const normalizedUrl = distRelativeUrl.startsWith('.') ? distRelativeUrl : `./${distRelativeUrl}`;
    const outputQuote = quote || '"';
    return `url(${outputQuote}${normalizedUrl}${outputQuote})`;
  });
}

async function readOptionalBuffer(filePath) {
  try {
    return await readFile(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function listFiles(directory) {
  const files = [];

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFiles(entryPath));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }

  return files;
}

async function listFilesOptional(directory) {
  try {
    return await listFiles(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

function relativeToPackage(filePath) {
  return normalizeRelativePath(relative(packageRoot, filePath));
}

function normalizeRelativePath(filePath) {
  return filePath.replaceAll('\\', '/');
}

async function generateTokenCss() {
  const { tokens } = await loadTokenModule();
  const light = tokens.theme?.light ?? tokens;
  const dark = tokens.theme?.dark;
  const colorThemes = tokens.colorTheme ?? {};
  const rootTokens = {
    color: light.color ?? tokens.color,
    font: tokens.font,
    radius: tokens.radius,
    shadow: tokens.shadow,
    sidebar: light.sidebar,
  };
  const lightVars = flattenTokens(rootTokens);
  const darkVars = dark
    ? flattenTokens({
        color: dark.color,
        font: tokens.font,
        radius: tokens.radius,
        shadow: dark.shadow,
        sidebar: dark.sidebar,
      })
    : [];
  const blocks = [cssBlock('.aui-root', lightVars)];

  if (darkVars.length) {
    blocks.push(cssBlock('.aui-root[data-theme="dark"],\n.aui-root[data-theme="system"][data-resolved-theme="dark"]', darkVars));
  }

  for (const [themeName, themeTokens] of Object.entries(colorThemes)) {
    blocks.push(cssBlock(`.aui-root[data-color-theme="${themeName}"]`, flattenTokens({ color: themeTokens })));
  }

  if (tokens.highContrastDark) {
    blocks.push(cssBlock('.aui-root[data-high-contrast-dark="true"][data-resolved-theme="dark"]', flattenTokens(tokens.highContrastDark)));
  }

  return `${blocks.join('\n\n')}\n`;
}

async function generateTokenManifestJson() {
  const { tokenManifest } = await loadTokenModule();
  return `${JSON.stringify(tokenManifest, null, 2)}\n`;
}

function loadTokenModule() {
  tokenModulePromise ??= loadTokenModuleFromSource();
  return tokenModulePromise;
}

async function loadTokenModuleFromSource() {
  await mkdir(distRoot, { recursive: true });
  const sourcePath = join(packageRoot, 'src', 'tokens', 'theme.ts');
  const tempModulePath = join(distRoot, `.token-theme-${process.pid}-${Date.now()}.mjs`);
  const source = await readFile(sourcePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  });

  await writeFile(tempModulePath, transpiled.outputText);
  try {
    return await import(`${pathToFileURL(tempModulePath).href}?tokenSource=${Date.now()}`);
  } finally {
    await rm(tempModulePath, { force: true });
  }
}

function flattenTokens(value, path = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [[`--aui-${path.map(kebabCase).join('-')}`, String(value)]];
  }

  return Object.entries(value).flatMap(([key, child]) => flattenTokens(child, [...path, key]));
}

function kebabCase(value) {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^-/, '');
}

function cssBlock(selector, vars) {
  return `${selector} {\n${vars.map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`;
}

function scopeCssToRoot(css) {
  return scopeBlockContent(css, 0, css.length, false);
}

function scopeBlockContent(css, start, end, inKeyframes) {
  let output = '';
  let cursor = start;

  while (cursor < end) {
    const openBrace = findNextBrace(css, cursor, end, '{');
    if (openBrace === -1) {
      output += css.slice(cursor, end);
      break;
    }

    const closeBrace = findMatchingCloseBrace(css, openBrace, end);
    const prelude = css.slice(cursor, openBrace);
    const trimmedPrelude = prelude.trim();
    const isAtRule = trimmedPrelude.startsWith('@');
    const isKeyframes = /^@(?:-[\w]+-)?keyframes\b/.test(trimmedPrelude);
    const shouldRecurse = isAtRule && !isKeyframes && !/^@(?:font-face|page|property)\b/.test(trimmedPrelude);

    output += `${isAtRule || inKeyframes ? prelude : scopeSelectorPrelude(prelude)}{`;
    output += shouldRecurse ? scopeBlockContent(css, openBrace + 1, closeBrace, false) : css.slice(openBrace + 1, closeBrace);
    output += '}';
    cursor = closeBrace + 1;
  }

  return output;
}

function scopeSelectorPrelude(prelude) {
  const leading = prelude.match(/^\s*/)?.[0] ?? '';
  const trailing = prelude.match(/\s*$/)?.[0] ?? '';
  const selectors = splitSelectorList(prelude.trim()).map(scopeSelector);
  return `${leading}${selectors.join(',\n')}${trailing}`;
}

function scopeSelector(selector) {
  if (!selector || selector.startsWith('.aui-root') || selector.startsWith(':where(.aui-root')) return selector;
  if (/^\.aui-(?:auth-page|workspace|shared-page)(?=$|[^a-zA-Z0-9_-])/.test(selector)) {
    return `.aui-root${selector}`;
  }
  return `.aui-root ${selector}`;
}

function splitSelectorList(selectorList) {
  const selectors = [];
  let depth = 0;
  let quote = null;
  let start = 0;

  for (let index = 0; index < selectorList.length; index += 1) {
    const char = selectorList[index];
    const previous = selectorList[index - 1];

    if (quote) {
      if (char === quote && previous !== '\\') quote = null;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === '(' || char === '[') depth += 1;
    if (char === ')' || char === ']') depth = Math.max(0, depth - 1);

    if (char === ',' && depth === 0) {
      selectors.push(selectorList.slice(start, index).trim());
      start = index + 1;
    }
  }

  selectors.push(selectorList.slice(start).trim());
  return selectors;
}

function findNextBrace(css, start, end, brace) {
  let quote = null;

  for (let index = start; index < end; index += 1) {
    const char = css[index];
    const next = css[index + 1];
    const previous = css[index - 1];

    if (quote) {
      if (char === quote && previous !== '\\') quote = null;
      continue;
    }

    if (char === '/' && next === '*') {
      index = css.indexOf('*/', index + 2);
      if (index === -1) return -1;
      index += 1;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === brace) return index;
  }

  return -1;
}

function findMatchingCloseBrace(css, openBrace, end) {
  let depth = 1;
  let quote = null;

  for (let index = openBrace + 1; index < end; index += 1) {
    const char = css[index];
    const next = css[index + 1];
    const previous = css[index - 1];

    if (quote) {
      if (char === quote && previous !== '\\') quote = null;
      continue;
    }

    if (char === '/' && next === '*') {
      index = css.indexOf('*/', index + 2);
      if (index === -1) break;
      index += 1;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    if (depth === 0) return index;
  }

  throw new Error('Could not find matching closing brace while scoping styles.css.');
}
