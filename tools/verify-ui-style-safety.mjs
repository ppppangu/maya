#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const distRoot = path.join(packageRoot, 'dist');
const sourceStylesRoot = path.join(packageRoot, 'src', 'styles');

const limits = {
  important: 16,
  selectorComplexity: 16,
  selectorList: 12,
  sourceCssLines: 1500,
};

const sourceCssLineBudgetOverrides = new Map([
  ['09-projects.css', 1000],
  ['12-settings.css', 1800],
]);

const rawColorAllowlist = new Map([
  ['#4285f4', 'Google brand mark'],
]);

const globalFallbackColorAllowlist = new Map([
  ['#121212', 'global.css var fallback for --aui-color-ink'],
  ['#f8f8f6', 'global.css var fallback for --aui-color-canvas'],
]);

const cssFileSpecs = [
  { label: 'dist/styles.css', filePath: path.join(distRoot, 'styles.css'), scoped: true },
  { label: 'dist/tokens.css', filePath: path.join(distRoot, 'tokens.css'), scoped: true },
  { label: 'dist/global.css', filePath: path.join(distRoot, 'global.css'), scoped: false },
  { label: 'dist/auth.css', filePath: path.join(distRoot, 'auth.css'), scoped: true },
  { label: 'dist/composer.css', filePath: path.join(distRoot, 'composer.css'), scoped: true },
  { label: 'dist/dialog.css', filePath: path.join(distRoot, 'dialog.css'), scoped: true },
  { label: 'dist/menu.css', filePath: path.join(distRoot, 'menu.css'), scoped: true },
  { label: 'dist/route-list.css', filePath: path.join(distRoot, 'route-list.css'), scoped: true },
  { label: 'dist/settings-dialog.css', filePath: path.join(distRoot, 'settings-dialog.css'), scoped: true },
  { label: 'dist/share.css', filePath: path.join(distRoot, 'share.css'), scoped: true },
  { label: 'dist/transcript.css', filePath: path.join(distRoot, 'transcript.css'), scoped: true },
];
const tokenManifestPath = path.join(distRoot, 'token-manifest.json');

const failures = [];
const files = await Promise.all(cssFileSpecs.map(readCssFile));
const definedCustomProperties = new Map();
const customPropertyReferences = [];
const selectorReports = [];
const importantLocations = [];

for (const file of files) {
  collectCustomProperties(file);
  collectRawColors(file);
  collectImportantUsage(file);
  collectSelectorReports(file);
}

checkScopedSelectors();
checkUndefinedCustomProperties();
checkImportantBudget();
checkSelectorBudgets();
await checkSourceCssLineBudgets();
await checkTokenManifest();

if (failures.length) {
  console.error('UI style safety verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

const maxSelector = selectorReports.reduce(
  (max, report) => (report.complexity > max.complexity ? report : max),
  { complexity: 0, selector: '(none)' },
);

console.log(JSON.stringify({
  ok: true,
  files: cssFileSpecs.map((spec) => spec.label),
  customProperties: definedCustomProperties.size,
  important: {
    actual: importantLocations.length,
    limit: limits.important,
  },
  selectorComplexity: {
    max: maxSelector.complexity,
    limit: limits.selectorComplexity,
    selector: maxSelector.selector,
  },
  sourceCssLines: {
    defaultLimit: limits.sourceCssLines,
    overrides: Object.fromEntries(sourceCssLineBudgetOverrides),
  },
  tokenManifest: {
    file: 'dist/token-manifest.json',
  },
}, null, 2));

async function readCssFile(spec) {
  try {
    const css = await readFile(spec.filePath, 'utf8');
    return {
      ...spec,
      css,
      cleanCss: stripCommentsPreserveLines(css),
      lineStarts: getLineStarts(css),
    };
  } catch (error) {
    if (error?.code === 'ENOENT') {
      console.error(`Missing ${spec.label}. Run pnpm --filter @maya/assistant-ui build first.`);
      process.exit(1);
    }

    throw error;
  }
}

function collectCustomProperties(file) {
  const declarationPattern = /(^|[;{\s])(--[\w-]+)\s*:/gm;
  for (const match of file.cleanCss.matchAll(declarationPattern)) {
    const propertyName = match[2];
    const index = match.index + match[1].length;

    if (!isAssistantUiCustomProperty(propertyName)) {
      failures.push(`${formatLocation(file, index)} declares non-assistant-ui custom property ${propertyName}`);
      continue;
    }

    if (!definedCustomProperties.has(propertyName)) {
      definedCustomProperties.set(propertyName, { file, index });
    }
  }

  const varPattern = /var\(\s*(--[\w-]+)/g;
  for (const match of file.cleanCss.matchAll(varPattern)) {
    const propertyName = match[1];
    const index = match.index + match[0].indexOf(propertyName);

    if (!isAssistantUiCustomProperty(propertyName)) {
      failures.push(`${formatLocation(file, index)} references non-assistant-ui custom property ${propertyName}`);
      continue;
    }

    customPropertyReferences.push({ propertyName, file, index });
  }
}

function collectRawColors(file) {
  const rawColorPattern = /#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)|\b(?:oklch|oklab|lab|lch|color)\([^)]*\)/gi;

  for (const match of file.cleanCss.matchAll(rawColorPattern)) {
    const color = normalizeColor(match[0]);
    const declarationName = findDeclarationName(file.cleanCss, match.index);
    if (declarationName?.startsWith('--aui-')) continue;
    if (rawColorAllowlist.has(color)) continue;
    if (file.label === 'dist/global.css' && globalFallbackColorAllowlist.has(color)) continue;

    failures.push(`${formatLocation(file, match.index)} uses raw color ${match[0]} outside the allowlist`);
  }
}

function collectImportantUsage(file) {
  for (const match of file.cleanCss.matchAll(/!important\b/g)) {
    importantLocations.push({ file, index: match.index });
  }
}

function collectSelectorReports(file) {
  for (const rule of collectRules(file.cleanCss, file, 0, file.cleanCss.length)) {
    if (rule.selectors.length > limits.selectorList) {
      failures.push(
        `${formatLocation(file, rule.index)} selector list has ${rule.selectors.length} selectors, above ${limits.selectorList}`,
      );
    }

    for (const selector of rule.selectors) {
      selectorReports.push({
        file,
        index: rule.index,
        selector,
        scoped: file.scoped,
        complexity: selectorComplexity(selector),
      });
    }
  }
}

function checkScopedSelectors() {
  for (const report of selectorReports) {
    if (!report.scoped) continue;

    const leak = globalLeakName(report.selector);
    if (leak) {
      failures.push(`${formatLocation(report.file, report.index)} leaks global ${leak} selector: ${report.selector}`);
      continue;
    }

    if (!isAuiRootScopedSelector(report.selector)) {
      failures.push(`${formatLocation(report.file, report.index)} is not scoped to .aui-root: ${report.selector}`);
    }
  }
}

function checkUndefinedCustomProperties() {
  for (const reference of customPropertyReferences) {
    if (!definedCustomProperties.has(reference.propertyName)) {
      failures.push(`${formatLocation(reference.file, reference.index)} references undefined token ${reference.propertyName}`);
    }
  }
}

function checkImportantBudget() {
  const locationsByFile = new Map();
  for (const location of importantLocations) {
    const locations = locationsByFile.get(location.file.label) ?? [];
    locations.push(location);
    locationsByFile.set(location.file.label, locations);
  }

  for (const [label, locations] of locationsByFile) {
    if (locations.length <= limits.important) continue;

    failures.push(`${label} !important usage is ${locations.length}, above per-file budget ${limits.important}`);
    for (const location of locations.slice(limits.important, limits.important + 5)) {
      failures.push(`${formatLocation(location.file, location.index)} exceeds !important budget`);
    }
  }
}

function checkSelectorBudgets() {
  const overBudget = selectorReports.filter((report) => report.complexity > limits.selectorComplexity);
  for (const report of overBudget.slice(0, 10)) {
    failures.push(
      `${formatLocation(report.file, report.index)} selector complexity ${report.complexity} exceeds ${limits.selectorComplexity}: ${report.selector}`,
    );
  }

  if (overBudget.length > 10) {
    failures.push(`${overBudget.length - 10} additional selectors exceed complexity budget ${limits.selectorComplexity}`);
  }
}

async function checkSourceCssLineBudgets() {
  let entries;
  try {
    entries = await readdir(sourceStylesRoot, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.css')) continue;
    const filePath = path.join(sourceStylesRoot, entry.name);
    const css = await readFile(filePath, 'utf8');
    const lineCount = css.split(/\r?\n/).length;
    const maxLines = sourceCssLineBudgetOverrides.get(entry.name) ?? limits.sourceCssLines;
    if (lineCount > maxLines) {
      failures.push(`src/styles/${entry.name} has ${lineCount} lines, above budget ${maxLines}`);
    }
  }
}

async function checkTokenManifest() {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(tokenManifestPath, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') {
      failures.push('dist/token-manifest.json is missing');
      return;
    }
    throw error;
  }

  if (!Array.isArray(manifest) || manifest.length === 0) {
    failures.push('dist/token-manifest.json must contain a non-empty array');
    return;
  }

  const validCategories = new Set(['color', 'font', 'radius', 'shadow', 'sidebar']);
  const validVisibility = new Set(['public', 'internal']);

  for (const [index, entry] of manifest.entries()) {
    const prefix = `dist/token-manifest.json[${index}]`;
    if (!entry || typeof entry !== 'object') {
      failures.push(`${prefix} must be an object`);
      continue;
    }

    if (typeof entry.name !== 'string' || !entry.name.startsWith('--aui-')) failures.push(`${prefix}.name must be a --aui-* token`);
    if (!Array.isArray(entry.path) || entry.path.length === 0) failures.push(`${prefix}.path must be a non-empty array`);
    if (!validCategories.has(entry.category)) failures.push(`${prefix}.category is invalid`);
    if (typeof entry.description !== 'string' || !entry.description) failures.push(`${prefix}.description is required`);
    if (typeof entry.fallback !== 'string' || !entry.fallback) failures.push(`${prefix}.fallback is required`);
    if (typeof entry.public !== 'boolean') failures.push(`${prefix}.public must be boolean`);
    if (!validVisibility.has(entry.visibility)) failures.push(`${prefix}.visibility is invalid`);
    if (typeof entry.selector !== 'string' || !entry.selector.includes('.aui-root')) failures.push(`${prefix}.selector must target .aui-root`);
    if (typeof entry.theme !== 'string' || !entry.theme) failures.push(`${prefix}.theme is required`);
    if (typeof entry.value !== 'string' || !entry.value) failures.push(`${prefix}.value is required`);
  }
}

function collectRules(css, file, start, end) {
  const rules = [];
  let cursor = start;

  while (cursor < end) {
    const openBrace = findNextBrace(css, cursor, end, '{');
    if (openBrace === -1) break;

    const closeBrace = findMatchingCloseBrace(css, openBrace, end);
    const prelude = css.slice(cursor, openBrace);
    const trimmedPrelude = prelude.trim();
    const preludeIndex = cursor + (prelude.search(/\S/) === -1 ? 0 : prelude.search(/\S/));

    if (trimmedPrelude.startsWith('@')) {
      const atRuleName = trimmedPrelude.match(/^@([-\w]+)/)?.[1] ?? '';
      const shouldRecurse = !/^(?:-[\w]+-)?keyframes$/.test(atRuleName)
        && !/^(?:font-face|page|property)$/.test(atRuleName);

      if (shouldRecurse) {
        rules.push(...collectRules(css, file, openBrace + 1, closeBrace));
      }
    } else if (trimmedPrelude) {
      rules.push({
        index: preludeIndex,
        selectors: splitSelectorList(trimmedPrelude),
      });
    }

    cursor = closeBrace + 1;
  }

  return rules;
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
  return selectors.filter(Boolean);
}

function findNextBrace(css, start, end, brace) {
  let quote = null;

  for (let index = start; index < end; index += 1) {
    const char = css[index];
    const previous = css[index - 1];

    if (quote) {
      if (char === quote && previous !== '\\') quote = null;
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
    const previous = css[index - 1];

    if (quote) {
      if (char === quote && previous !== '\\') quote = null;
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

  throw new Error('Could not find matching closing brace while parsing CSS.');
}

function isAuiRootScopedSelector(selector) {
  const trimmed = selector.trim();
  const functionalBranches = scopedFunctionalPseudoBranches(trimmed);
  return /^\.aui-root(?=$|[.#:[\s>+~])/.test(trimmed)
    || (functionalBranches.length > 0 && functionalBranches.every((branch) => /^\.aui-root(?=$|[.#:[\s>+~])/.test(branch)));
}

function scopedFunctionalPseudoBranches(selector) {
  const match = selector.match(/^:(?:where|is)\(/);
  if (!match) return [];

  let depth = 1;
  let quote = null;
  for (let index = match[0].length; index < selector.length; index += 1) {
    const char = selector[index];
    const previous = selector[index - 1];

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
    if (depth === 0) {
      const branches = splitSelectorList(selector.slice(match[0].length, index));
      return branches.length > 0 ? branches : [''];
    }
  }

  return [''];
}

function globalLeakName(selector) {
  const trimmed = selector.trim();
  if (/(^|[\s>+~,])\:root(?=$|[.#:[\s>+~,)])/.test(trimmed)) return ':root';
  if (isAuiRootScopedSelector(trimmed)) return null;
  if (/(^|[\s>+~,])body(?=$|[.#:[\s>+~,)])/.test(trimmed)) return 'body';
  if (/(^|[\s>+~,])button(?=$|[.#:[\s>+~,)])/.test(trimmed)) return 'button';
  return null;
}

function selectorComplexity(selector) {
  const withoutStrings = selector.replace(/"[^"]*"|'[^']*'/g, '');
  const withCollapsedAttributes = withoutStrings.replace(/\[[^\]]*\]/g, '[attr]');
  const withoutFunctionBodies = withCollapsedAttributes.replace(/:[\w-]+\([^)]*\)/g, ':fn()');
  const simpleSelectors = withCollapsedAttributes.match(/#[\w-]+|\.[\w-]+|\[attr\]|::?[\w-]+|\b[a-zA-Z][\w-]*\b/g) ?? [];
  const combinators = withoutFunctionBodies.match(/[>+~]|\s+(?=[^,]*$)/g) ?? [];

  return simpleSelectors.length + combinators.length;
}

function findDeclarationName(css, index) {
  const start = Math.max(css.lastIndexOf('{', index), css.lastIndexOf(';', index)) + 1;
  const declarationPrefix = css.slice(start, index);
  const match = declarationPrefix.match(/([-\w]+)\s*:[^:]*$/);
  return match?.[1] ?? null;
}

function normalizeColor(value) {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isAssistantUiCustomProperty(propertyName) {
  return propertyName.startsWith('--aui-') || propertyName.startsWith('--_aui-');
}

function stripCommentsPreserveLines(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

function getLineStarts(text) {
  const starts = [0];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '\n') starts.push(index + 1);
  }

  return starts;
}

function formatLocation(file, index) {
  const lineIndex = findLineIndex(file.lineStarts, index);
  const line = lineIndex + 1;
  const column = index - file.lineStarts[lineIndex] + 1;
  return `${file.label}:${line}:${column}`;
}

function findLineIndex(lineStarts, index) {
  let low = 0;
  let high = lineStarts.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (lineStarts[mid] <= index && (mid === lineStarts.length - 1 || lineStarts[mid + 1] > index)) {
      return mid;
    }

    if (lineStarts[mid] > index) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return 0;
}
