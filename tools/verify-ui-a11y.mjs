#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import {
  readStorybookIndex,
  startStaticServer,
  storybookStoryUrl,
} from './storybook-playwright-helpers.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const storybookRoot = path.join(workspaceRoot, '.tmp', 'storybook', 'assistant-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-a11y.json');
const axeScenarios = [
  {
    name: 'dialog',
    storyId: 'assistant-ui-public-components--modal-dialog',
    include: '.aui-root',
    viewport: { width: 900, height: 700 },
  },
  {
    name: 'menu',
    storyId: 'assistant-ui-public-components--action-menu',
    include: '.aui-root',
    viewport: { width: 900, height: 700 },
  },
  {
    name: 'settings',
    storyId: 'assistant-ui-public-components--settings-general',
    include: '.aui-root',
    viewport: { width: 1280, height: 900 },
  },
  {
    name: 'long-chat-list',
    storyId: 'assistant-ui-workspace-compositions--long-conversation-list',
    include: '.aui-root',
    viewport: { width: 1440, height: 960 },
  },
  {
    name: 'mobile-reduced-motion',
    storyId: 'assistant-ui-workspace-compositions--reduced-motion-code-workspace',
    include: '.aui-root',
    viewport: { width: 390, height: 844 },
    globals: { reducedMotion: true },
    media: { reducedMotion: 'reduce' },
  },
];
const checks = [];
let server;
let browser;

try {
  await runStaticA11yGuards();
  const index = await readStorybookIndex(storybookRoot);
  for (const scenario of axeScenarios) {
    check(`storybook.story-present.${scenario.storyId}`, Boolean(index.entries?.[scenario.storyId]));
  }

  server = await startStaticServer(storybookRoot);
  browser = await chromium.launch({ headless: true });

  for (const scenario of axeScenarios) {
    await runAxeScenario(scenario);
  }
  await runKeyboardScenario();

  await writeAndExit();
} catch (error) {
  check('a11y.unhandled-error', false, { message: error instanceof Error ? error.message : String(error) });
  await writeAndExit(1);
} finally {
  await browser?.close();
  await server?.stop();
}

async function runStaticA11yGuards() {
  const sources = {
    dialog: await readSource('src/components/primitives/Dialog.tsx'),
    interaction: await readSource('src/components/primitives/interaction.ts'),
    keyboardMenu: await readSource('src/components/primitives/KeyboardMenu.tsx'),
    styles: await readSource('dist/styles.css'),
    tokens: await readSource('dist/tokens.css'),
  };

  check('dialog.has-name-and-modal-role', sources.dialog.includes('aria-modal="true"') && /aria-label=\{computedAriaLabel\}/.test(sources.dialog));
  check('dialog.uses-shared-focus-trap', sources.dialog.includes('useModalDialog') && sources.interaction.includes('trapModalFocus') && sources.interaction.includes('restoreModalFocus'));
  check('menu.keyboard-pattern', sources.keyboardMenu.includes('useMenuKeyboard') && ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape'].every((key) => sources.interaction.includes(`'${key}'`)));
  check('menu.items-owned-by-current-composite', sources.interaction.includes('owningComposite === menu'));
  check('keyboard-menu.call-sites-own-escape', await allKeyboardMenusOwnEscape());
  check('focus-visible-styles-present', sources.styles.includes(':focus-visible'));
  check('forced-colors-or-high-contrast-present', sources.styles.includes('forced-colors') || sources.tokens.includes('high-contrast-dark'));
  check('reduced-motion-present', sources.styles.includes('prefers-reduced-motion') || sources.styles.includes('[data-motion="reduced"]'));
}

async function runAxeScenario(scenario) {
  const context = await browser.newContext({ viewport: scenario.viewport });
  const page = await context.newPage();

  try {
    if (scenario.media) await page.emulateMedia(scenario.media);
    await page.goto(storybookStoryUrl(server.baseUrl, scenario.storyId, scenario.globals ?? {}), { waitUntil: 'domcontentloaded' });
    await page.locator('.aui-root').first().waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);

    const results = await new AxeBuilder({ page })
      .include(scenario.include)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => ({
        target: node.target,
        failureSummary: node.failureSummary,
      })),
    }));

    check(`axe.${scenario.name}.no-violations`, violations.length === 0, { violations });
  } finally {
    await context.close();
  }
}

async function runKeyboardScenario() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-workspace-compositions--long-conversation-list'), { waitUntil: 'domcontentloaded' });
    await page.locator('.aui-chat-history-surface').waitFor({ state: 'visible', timeout: 15_000 });
    const menuButton = page.locator('.aui-chat-row-action-cell button').first();
    await menuButton.focus();
    await page.keyboard.press('Enter');
    await page.locator('.aui-chat-row-menu[role="menu"]').waitFor({ state: 'visible', timeout: 10_000 });
    await page.keyboard.press('Escape');
    await page.locator('.aui-chat-row-menu[role="menu"]').waitFor({ state: 'hidden', timeout: 10_000 });
    const focusRestored = await menuButton.evaluate((element) => document.activeElement === element);
    check('keyboard.menu-escape-closes-and-restores-focus', focusRestored);
  } finally {
    await context.close();
  }
}

async function allKeyboardMenusOwnEscape() {
  const files = await listSourceFiles(path.join(packageRoot, 'src', 'components'));
  const offenders = [];

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    for (const match of source.matchAll(/<KeyboardMenu\b[\s\S]*?>/g)) {
      if (!match[0].includes('onEscape=')) offenders.push(`${relativePath(filePath)}:${lineForOffset(source, match.index ?? 0)}`);
    }
  }

  check('keyboard-menu.escape-offenders-detail', offenders.length === 0, { offenders });
  return offenders.length === 0;
}

async function listSourceFiles(directory) {
  const { readdir } = await import('node:fs/promises');
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listSourceFiles(entryPath));
      continue;
    }
    if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) files.push(entryPath);
  }

  return files;
}

async function readSource(relativePath) {
  return readFile(path.join(packageRoot, relativePath), 'utf8').catch(() => '');
}

function lineForOffset(source, offset) {
  return source.slice(0, offset).split(/\r?\n/).length;
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

async function writeAndExit(exitCode = checks.every((item) => item.ok) ? 0 : 1) {
  const report = {
    schemaVersion: 1,
    ok: checks.every((item) => item.ok),
    storybookRoot: relativePath(storybookRoot),
    scenarios: axeScenarios.map(({ name, storyId, viewport, include }) => ({ name, storyId, viewport, include })),
    checks,
  };
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (exitCode) process.exitCode = exitCode;
}

function relativePath(filePath) {
  return path.relative(workspaceRoot, filePath).replaceAll(path.sep, '/');
}
