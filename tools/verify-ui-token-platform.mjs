#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultPublicTokenContractPath, verifyPublicTokenContract } from './verify-ui-token-contract.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const distRoot = path.join(packageRoot, 'dist');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-token-platform.json');
const checks = [];

const manifestText = await readRequiredFile(path.join(distRoot, 'token-manifest.json'), 'dist/token-manifest.json');
const manifestParseResult = parseJson(manifestText);
const manifest = Array.isArray(manifestParseResult.value) ? manifestParseResult.value : [];
const tokenSource = await readRequiredFile(path.join(packageRoot, 'src', 'tokens', 'theme.ts'), 'src/tokens/theme.ts');
const tokenContractText = await readRequiredFile(defaultPublicTokenContractPath, 'token-contract/public-token-contract.json');
const tokenContractParseResult = parseJson(tokenContractText);
const tokensCss = await readRequiredFile(path.join(distRoot, 'tokens.css'), 'dist/tokens.css');
const stylesCss = await readRequiredFile(path.join(distRoot, 'styles.css'), 'dist/styles.css');
const globalCss = await readRequiredFile(path.join(packageRoot, 'src', 'global.css'), 'src/global.css');
const docs = await readRequiredFile(path.join(workspaceRoot, '.docs', 'packages', 'assistant-ui.md'), '.docs/packages/assistant-ui.md');
const tokenStory = await readRequiredFile(path.join(packageRoot, 'stories', 'TokenPlatform.stories.tsx'), 'stories/TokenPlatform.stories.tsx');
const storyMetadata = await readRequiredFile(path.join(packageRoot, 'stories', 'storyMetadata.ts'), 'stories/storyMetadata.ts');
const settingsDialogTypes = await readRequiredFile(path.join(packageRoot, 'src', 'types', 'components', 'settings-dialog.ts'), 'src/types/components/settings-dialog.ts');
const mermaidPreviewSource = await readRequiredFile(
  path.join(packageRoot, 'src', 'components', 'message', 'MessageMermaidPreview.tsx'),
  'src/components/message/MessageMermaidPreview.tsx',
);
const protocolOfficialTypes = await readRequiredFile(path.join(workspaceRoot, 'projects', 'claude-protocol', 'src', 'official.ts'), 'projects/claude-protocol/src/official.ts');
const workspaceBackend = await readRequiredFile(path.join(workspaceRoot, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts'), 'projects/web/src/workspace/adapters/workspaceBackend.ts');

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
check('contract.parse', !tokenContractParseResult.error, { error: tokenContractParseResult.error });

if (!tokenContractParseResult.error) {
  const tokenContractReport = verifyPublicTokenContract({ contract: tokenContractParseResult.value, manifest });
  for (const contractCheck of tokenContractReport.checks) {
    check(`contract.${contractCheck.name}`, contractCheck.ok, contractCheck);
  }
}

const lightPublicTokens = new Map();
const darkPublicTokens = new Map();
const tokenBlocks = collectCssBlocks(tokensCss);
const manifestKeys = new Set();
const manifestDefinitionKeys = new Set();

for (const [index, entry] of manifest.entries()) {
  const prefix = `manifest[${index}]`;
  check(`${prefix}.shape`, isRecord(entry), { entry });
  if (!isRecord(entry)) continue;

  const key = `${entry.selector}:${entry.theme}:${entry.name}`;
  check(`${prefix}.unique`, !manifestKeys.has(key), { key });
  manifestKeys.add(key);
  for (const selector of tokenSelectorAliases(entry.selector)) {
    manifestDefinitionKeys.add(definitionKey(selector, entry.name, entry.value));
  }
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
  const selectorValues = tokenSelectorValues(tokenBlocks, entry.selector, entry.name);
  check(`${prefix}.css-defined`, selectorValues.every((value) => value === entry.value), {
    actual: selectorValues,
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
check('coverage.public-token-explicit-allowlist', tokenSource.includes('publicTokenPathAllowlist') && tokenSource.includes("publicTokenPathAllowlist.has(path.join('.'))"));
const manifestColorThemes = [...new Set(manifest
  .filter((entry) => isRecord(entry) && typeof entry.theme === 'string' && entry.theme.startsWith('color:'))
  .map((entry) => entry.theme.slice('color:'.length)))]
  .sort();
checkReadableColorPairs(manifest);
check('coverage.color-theme-source-exported', settingsDialogTypes.includes('AssistantUiColorTheme'), {
  requiredType: 'AssistantUiColorTheme',
});
check('coverage.color-theme-protocol-domain', sameMembers(manifestColorThemes, extractTypeUnion(protocolOfficialTypes, 'colorTheme')), {
  manifestColorThemes,
  protocolColorThemes: extractTypeUnion(protocolOfficialTypes, 'colorTheme'),
});
check('coverage.color-theme-web-adapter-domain', sameMembers(manifestColorThemes, extractEnumValueOptions(workspaceBackend, 'colorTheme')), {
  manifestColorThemes,
  webAdapterColorThemes: extractEnumValueOptions(workspaceBackend, 'colorTheme'),
});
check('css.tokens-scoped', !/(^|[\s,{]):root\b/.test(tokensCss) && tokensCss.includes('.aui-root'));
check('css.styles-contains-token-css', stylesCss.includes('--aui-color-canvas') && stylesCss.includes('--aui-font-sans'));
check(
  'font.unshipped-brand-families-not-hardcoded',
  ![tokenSource, tokensCss, stylesCss, globalCss, mermaidPreviewSource].some((source) => /Anthropic Sans|Anthropic Serif/.test(source)),
);
check(
  'font.packaged-anthropicons-only',
  stylesCss.includes('@font-face') &&
    stylesCss.includes('Anthropicons-Variable') &&
    /url\(["']?\.\/assets\/fonts\/[^"')]+\.woff2["']?\)\s+format\(["']woff2["']\)/.test(stylesCss) &&
    !/url\(["']?\/fonts\//.test(stylesCss),
);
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

function checkReadableColorPairs(entries) {
  const groups = new Map();
  for (const entry of entries) {
    if (!isRecord(entry) || typeof entry.name !== 'string') continue;
    const key = `${entry.selector}:${entry.theme}`;
    if (!groups.has(key)) groups.set(key, new Map());
    groups.get(key).set(entry.name, entry.value);
  }

  for (const [groupKey, tokens] of groups) {
    for (const [foregroundName, backgroundName] of [
      ['--aui-color-accent-text', '--aui-color-accent'],
      ['--aui-color-primary-text', '--aui-color-primary'],
      ['--aui-color-code-text', '--aui-color-code-bg'],
    ]) {
      if (!tokens.has(foregroundName) || !tokens.has(backgroundName)) continue;

      const foreground = tokens.get(foregroundName);
      const background = tokens.get(backgroundName);
      const contrast = contrastRatio(foreground, background);
      check(`contrast.${slug(groupKey)}.${foregroundName}-on-${backgroundName}`, typeof contrast === 'number' && contrast >= 4.5, {
        foreground,
        background,
        contrast,
        required: 4.5,
      });
    }
  }
}

function contrastRatio(foreground, background) {
  const foregroundRgb = parseHexColor(foreground);
  const backgroundRgb = parseHexColor(background);
  if (!foregroundRgb || !backgroundRgb) return null;

  const foregroundLuminance = relativeLuminance(foregroundRgb);
  const backgroundLuminance = relativeLuminance(backgroundRgb);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

function parseHexColor(value) {
  const normalized = String(value ?? '').trim();
  const match = normalized.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;

  const hex = match[1].length === 3
    ? match[1].split('').map((character) => `${character}${character}`).join('')
    : match[1];
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function relativeLuminance(rgb) {
  const [red, green, blue] = rgb.map((component) => {
    const channel = component / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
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
    const declarations = new Map();
    for (const declaration of match[2].matchAll(/(--aui-[\w-]+)\s*:\s*([^;]+);/g)) {
      declarations.set(declaration[1], declaration[2].trim());
    }
    for (const selector of splitSelectorList(match[1])) {
      const selectorKey = normalizeSelector(selector);
      const existing = blocks.get(selectorKey) ?? new Map();
      for (const [name, value] of declarations) existing.set(name, value);
      blocks.set(selectorKey, existing);
    }
  }

  return blocks;
}

function collectPublicCustomPropertyDefinitions(css) {
  const definitions = [];

  for (const match of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    for (const selector of splitSelectorList(match[1])) {
      const selectorKey = normalizeSelector(selector);
      for (const declaration of match[2].matchAll(/(--aui-[\w-]+)\s*:\s*([^;]+);/g)) {
        definitions.push({ name: declaration[1], selector: selectorKey, value: declaration[2].trim() });
      }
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

function tokenSelectorAliases(selectorList) {
  return splitSelectorList(selectorList)
    .flatMap((selector) => {
      const normalized = normalizeSelector(selector);
      return normalized === '.aui-root' ? [normalized] : [normalized, `${normalized} .aui-root`];
    });
}

function tokenSelectorValues(blocks, selectorList, name) {
  return splitSelectorList(selectorList).map((selector) => blocks.get(normalizeSelector(selector))?.get(name));
}

function splitSelectorList(selectorList) {
  const selectors = [];
  let depth = 0;
  let quote = null;
  let start = 0;

  for (let index = 0; index < selectorList.length; index += 1) {
    const character = selectorList[index];
    const previous = selectorList[index - 1];

    if (quote) {
      if (character === quote && previous !== '\\') quote = null;
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }

    if (character === '(' || character === '[') depth += 1;
    if (character === ')' || character === ']') depth = Math.max(0, depth - 1);

    if (character === ',' && depth === 0) {
      selectors.push(selectorList.slice(start, index).trim());
      start = index + 1;
    }
  }

  selectors.push(selectorList.slice(start).trim());
  return selectors.filter(Boolean);
}

function parseJson(source) {
  try {
    return { value: JSON.parse(source) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), value: undefined };
  }
}

function extractTypeUnion(source, propertyName) {
  const match = source.match(new RegExp(`${propertyName}\\s*:\\s*([^;]+);`));
  return extractQuotedStrings(match?.[1] ?? '');
}

function extractEnumValueOptions(source, propertyName) {
  const match = source.match(new RegExp(`${propertyName}\\s*:\\s*enumValue\\([^\\n]+?\\[([^\\]]+)\\]\\s*as\\s+const`, 's'));
  return extractQuotedStrings(match?.[1] ?? '');
}

function extractQuotedStrings(source) {
  return [...source.matchAll(/'([^']+)'|"([^"]+)"/g)]
    .map((match) => match[1] ?? match[2])
    .sort();
}

function sameMembers(left, right) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
