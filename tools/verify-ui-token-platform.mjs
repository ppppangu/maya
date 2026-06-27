#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const distRoot = path.join(packageRoot, 'dist');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-token-platform.json');
const checks = [];

const manifestText = await readRequiredFile(path.join(distRoot, 'token-manifest.json'), 'dist/token-manifest.json');
const manifestParseResult = parseJson(manifestText);
const manifest = Array.isArray(manifestParseResult.value) ? manifestParseResult.value : [];
const tokensCss = await readRequiredFile(path.join(distRoot, 'tokens.css'), 'dist/tokens.css');
const stylesCss = await readRequiredFile(path.join(distRoot, 'styles.css'), 'dist/styles.css');
const docs = await readRequiredFile(path.join(workspaceRoot, '.docs', 'packages', 'assistant-ui.md'), '.docs/packages/assistant-ui.md');
const tokenStory = await readRequiredFile(path.join(packageRoot, 'stories', 'TokenPlatform.stories.tsx'), 'stories/TokenPlatform.stories.tsx');
const storyMetadata = await readRequiredFile(path.join(packageRoot, 'stories', 'storyMetadata.ts'), 'stories/storyMetadata.ts');

const valid = {
  categories: new Set(['color', 'font', 'radius', 'shadow', 'sidebar']),
  changeLevels: new Set(['patch', 'minor', 'major']),
  cssProperties: new Set(['background-color', 'border-color', 'border-radius', 'box-shadow', 'color', 'font-family', 'outline-color']),
  layers: new Set(['semantic', 'component']),
  statuses: new Set(['stable', 'internal', 'deprecated']),
  themeAxes: new Set(['none', 'appearance', 'colorTheme', 'contrast']),
  visibility: new Set(['public', 'internal']),
};

check('manifest.parse', !manifestParseResult.error, { error: manifestParseResult.error });
check('manifest.array', Array.isArray(manifestParseResult.value), { type: Array.isArray(manifestParseResult.value) ? 'array' : typeof manifestParseResult.value });
check('manifest.non-empty', Array.isArray(manifestParseResult.value) && manifest.length > 0, { count: manifest.length });

const lightPublicTokens = new Map();
const darkPublicTokens = new Map();
const tokenBlocks = collectCssBlocks(tokensCss);
const manifestKeys = new Set();
const manifestDefinitionKeys = new Set();

for (const [index, entry] of manifest.entries()) {
  const prefix = `manifest[${index}]`;
  check(`${prefix}.shape`, isRecord(entry), { entry });
  if (!isRecord(entry)) continue;

  const selectorKey = normalizeSelector(entry.selector);
  const key = `${entry.selector}:${entry.theme}:${entry.name}`;
  check(`${prefix}.unique`, !manifestKeys.has(key), { key });
  manifestKeys.add(key);
  manifestDefinitionKeys.add(definitionKey(selectorKey, entry.name, entry.value));
  check(`${prefix}.name`, typeof entry.name === 'string' && /^--aui-[a-z0-9-]+$/.test(entry.name), { name: entry.name });
  check(`${prefix}.css-var-matches-name`, entry.cssVar === entry.name, { cssVar: entry.cssVar, name: entry.name });
  check(`${prefix}.category`, valid.categories.has(entry.category), { category: entry.category });
  check(`${prefix}.change-level`, valid.changeLevels.has(entry.changeLevel), { changeLevel: entry.changeLevel });
  check(`${prefix}.css-property`, valid.cssProperties.has(entry.cssProperty), { cssProperty: entry.cssProperty });
  check(`${prefix}.css-properties`, Array.isArray(entry.cssProperties) && entry.cssProperties.includes(entry.cssProperty), {
    cssProperty: entry.cssProperty,
    cssProperties: entry.cssProperties,
  });
  check(`${prefix}.description`, typeof entry.description === 'string' && entry.description.length > 20 && !/^[\w.]+ \w+ token$/.test(entry.description), {
    description: entry.description,
  });
  check(`${prefix}.do-not-use-for`, typeof entry.doNotUseFor === 'string' && entry.doNotUseFor.length > 16);
  check(`${prefix}.fallback`, typeof entry.fallback === 'string' && entry.fallback.length > 0);
  check(`${prefix}.introduced-in`, typeof entry.introducedIn === 'string' && /^\d+\.\d+\.\d+/.test(entry.introducedIn), {
    introducedIn: entry.introducedIn,
  });
  check(`${prefix}.layer`, valid.layers.has(entry.layer), { layer: entry.layer });
  check(`${prefix}.owner`, entry.owner === 'assistant-ui', { owner: entry.owner });
  check(`${prefix}.path`, Array.isArray(entry.path) && entry.path.length > 0, { path: entry.path });
  check(`${prefix}.public-visibility`, entry.public === true && entry.visibility === 'public', { public: entry.public, visibility: entry.visibility });
  check(`${prefix}.role`, typeof entry.role === 'string' && entry.role.length > 8, { role: entry.role });
  check(`${prefix}.selector`, typeof entry.selector === 'string' && entry.selector.includes('.aui-root') && !entry.selector.includes(':root'), {
    selector: entry.selector,
  });
  check(`${prefix}.status`, entry.status === 'stable' || (entry.status === 'deprecated' && (entry.replacement || entry.deprecatedReason)), {
    deprecatedReason: entry.deprecatedReason,
    replacement: entry.replacement,
    status: entry.status,
  });
  check(`${prefix}.theme-axis`, valid.themeAxes.has(entry.themeAxis), { themeAxis: entry.themeAxis });
  check(`${prefix}.usage`, typeof entry.usage === 'string' && entry.usage.length > 16, { usage: entry.usage });
  check(`${prefix}.value`, typeof entry.value === 'string' && entry.value.length > 0, { value: entry.value });
  check(`${prefix}.guidance-source`, entry.visibility !== 'public' || entry.guidanceSource === 'explicit', {
    guidanceSource: entry.guidanceSource,
    name: entry.name,
  });
  check(`${prefix}.css-defined`, tokenBlocks.get(selectorKey)?.get(entry.name) === entry.value, {
    actual: tokenBlocks.get(selectorKey)?.get(entry.name),
    expected: entry.value,
    name: entry.name,
    selector: entry.selector,
  });

  if (entry.theme === 'light') lightPublicTokens.set(entry.name, entry);
  if (entry.theme === 'dark') darkPublicTokens.set(entry.name, entry);
}

for (const [name, entry] of lightPublicTokens) {
  const shouldHaveDark = ['color', 'shadow', 'sidebar'].includes(entry.category);
  if (shouldHaveDark) check(`coverage.dark.${name}`, darkPublicTokens.has(name), { name });
}

check('coverage.contrast-axis', manifest.some((entry) => isRecord(entry) && entry.theme === 'high-contrast-dark' && entry.themeAxis === 'contrast'));
check('coverage.color-theme-axis', manifest.some((entry) => isRecord(entry) && typeof entry.theme === 'string' && entry.theme.startsWith('color:') && entry.themeAxis === 'colorTheme'));
check('coverage.appearance-axis', manifest.some((entry) => isRecord(entry) && entry.theme === 'dark' && entry.themeAxis === 'appearance'));
check('css.tokens-scoped', !/(^|[\s,{]):root\b/.test(tokensCss) && tokensCss.includes('.aui-root'));
check('css.styles-contains-token-css', stylesCss.includes('--aui-color-canvas') && stylesCss.includes('--aui-font-sans'));
const unmanifestedPublicDefinitions = collectPublicCustomPropertyDefinitions(`${tokensCss}\n${stylesCss}`).filter(
  (definition) => !manifestDefinitionKeys.has(definitionKey(definition.selector, definition.name, definition.value)),
);
check('css.public-custom-properties-manifested', unmanifestedPublicDefinitions.length === 0, {
  unmanifestedPublicDefinitions,
});
check(
  'storybook.token-catalog-from-manifest',
  tokenStory.includes('tokenManifest') &&
    tokenStory.includes('data-motion') &&
    tokenStory.includes('forced-colors') &&
    !tokenStory.includes("from './storyMetadata'"),
);
check('css.forced-colors-contract', stylesCss.includes('@media (forced-colors: active)') && stylesCss.includes('.aui-share-dialog'));
check('storybook.metadata-token-entry', storyMetadata.includes('@maya/assistant-ui/tokens') && storyMetadata.includes('TokenCatalog'));

for (const requiredDocText of [
  '## Storybook Product Documentation',
  '## Token Layers',
  '## Token Change Policy',
  '`token-manifest.json`',
  '`changeLevel`',
  '`themeAxis`',
  '`doNotUseFor`',
  'published `tokenManifest` contains public `semantic` and `component` entries only',
]) {
  check(`docs.token-platform.${slug(requiredDocText)}`, docs.includes(requiredDocText), { requiredDocText });
}

const report = {
  schemaVersion: 1,
  ok: checks.every((item) => item.ok),
  manifestEntries: manifest.length,
  publicLightTokens: lightPublicTokens.size,
  tokenDefinitions: [...tokenBlocks.values()].reduce((count, block) => count + block.size, 0),
  manifestPolicy: 'public-token-selectors-only',
  failures: checks.filter((item) => !item.ok),
  checks,
};

await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exitCode = 1;

function check(name, ok, details = {}) {
  checks.push({ ...details, name, ok: Boolean(ok) });
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function readRequiredFile(filePath, label) {
  try {
    return await readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') {
      console.error(`Missing ${label}. Run pnpm --filter @maya/assistant-ui build before verify:ui-token-platform.`);
      process.exit(1);
    }

    throw error;
  }
}

function collectCssBlocks(css) {
  const blocks = new Map();

  for (const match of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    const selector = normalizeSelector(match[1]);
    const declarations = new Map();
    for (const declaration of match[2].matchAll(/(--aui-[\w-]+)\s*:\s*([^;]+);/g)) {
      declarations.set(declaration[1], declaration[2].trim());
    }
    blocks.set(selector, declarations);
  }

  return blocks;
}

function collectPublicCustomPropertyDefinitions(css) {
  const definitions = [];

  for (const match of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    const selector = normalizeSelector(match[1]);
    for (const declaration of match[2].matchAll(/(--aui-[\w-]+)\s*:\s*([^;]+);/g)) {
      definitions.push({ name: declaration[1], selector, value: declaration[2].trim() });
    }
  }

  return definitions;
}

function definitionKey(selector, name, value) {
  return `${normalizeSelector(selector)}:${name}:${String(value).trim()}`;
}

function normalizeSelector(selector) {
  return selector.trim().replace(/\s+/g, ' ');
}

function parseJson(source) {
  try {
    return { value: JSON.parse(source) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), value: undefined };
  }
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
