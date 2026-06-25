import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const packageRoot = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const distRoot = join(packageRoot, 'dist');
const tokenCss = await generateTokenCss();

await mkdir(distRoot, { recursive: true });
await writeFile(join(distRoot, 'styles.css'), `${tokenCss}\n${scopeCssToRoot(await readFile(join(packageRoot, 'src/styles.css'), 'utf8'))}`);
await copyFile(join(packageRoot, 'src/global.css'), join(distRoot, 'global.css'));
await writeFile(join(distRoot, 'tokens.css'), tokenCss);
await cp(join(packageRoot, 'src/assets'), join(distRoot, 'assets'), { recursive: true });

async function generateTokenCss() {
  const tokenModuleUrl = pathToFileURL(join(distRoot, 'tokens', 'theme.js')).href;
  const { tokens } = await import(`${tokenModuleUrl}?generated=${Date.now()}`);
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
