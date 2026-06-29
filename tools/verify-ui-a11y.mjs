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
import {
  loadAssistantUiStoryMetadata,
  storyIdForExport,
  storyIdsForEntry,
  storyIdsForNames,
} from './storybook-metadata-helpers.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const storybookRoot = path.join(workspaceRoot, '.tmp', 'storybook', 'assistant-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-a11y.json');
const baseAxeScenarios = [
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
let axeScenarios = [];
let playScenarios = [];
let server;
let browser;

try {
  await runStaticA11yGuards();
  const metadata = await loadAssistantUiStoryMetadata(workspaceRoot);
  const index = await readStorybookIndex(storybookRoot);
  axeScenarios = uniqueAxeScenarios([
    ...a11yScenariosFromMetadata(index, metadata.publicStoryCoverage ?? []),
    ...a11yScenariosFromGroups(index, metadata.scenarioGroups ?? []),
    ...baseAxeScenarios,
  ]);
  playScenarios = await collectStoryPlayScenarios(index);

  for (const scenario of axeScenarios) {
    check(`storybook.story-present.${scenario.storyId}`, Boolean(index.entries?.[scenario.storyId]));
  }
  for (const scenario of playScenarios) {
    check(`storybook.play-story-present.${scenario.storyId}`, Boolean(index.entries?.[scenario.storyId]));
  }

  server = await startStaticServer(storybookRoot);
  browser = await chromium.launch({ headless: true });

  for (const scenario of axeScenarios) {
    await runAxeScenario(scenario);
  }
  for (const scenario of playScenarios) {
    await runStoryPlayScenario(scenario);
  }
  await runKeyboardScenario();
  await runDialogInteractionScenario();
  await runMenuInteractionScenario();
  await runComposerInteractionScenario();
  await runSettingsSearchKeyboardScenario();
  await runTranscriptInteractionScenario();

  await writeAndExit();
} catch (error) {
  check('a11y.unhandled-error', false, { message: error instanceof Error ? error.message : String(error) });
  await writeAndExit(1);
} finally {
  await browser?.close();
  await server?.stop();
}

async function runStoryPlayScenario(scenario) {
  const context = await browser.newContext({ viewport: scenario.viewport });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, scenario.storyId, scenario.globals ?? {}), { waitUntil: 'domcontentloaded' });
    await page.locator('.aui-root').first().waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
    const diagnostics = await page.evaluate(() => {
      const storybookError = Array.from(document.querySelectorAll('.sb-errordisplay, [data-testid="error-message"]')).some((element) => {
        const style = window.getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0;
      });
      const visibleTextLength = document.querySelector('.aui-root')?.textContent?.replace(/\s+/g, ' ').trim().length ?? 0;
      return { storybookError, visibleTextLength };
    });

    check(`play.${scenario.name}.storybook-error-free`, !diagnostics.storybookError, diagnostics);
    check(`play.${scenario.name}.root-text-present`, diagnostics.visibleTextLength > 20, diagnostics);
  } finally {
    await context.close();
  }
}

async function runStaticA11yGuards() {
  const sources = {
    dialog: await readSource('src/components/primitives/Dialog.tsx'),
    interaction: await readSource('src/components/primitives/interaction.ts'),
    keyboardMenu: await readSource('src/components/primitives/KeyboardMenu.tsx'),
    styles: await readSource('dist/styles.css'),
    tokens: await readSource('dist/tokens.css'),
    transcript: await readSource('src/components/chat/Transcript.tsx'),
    transcriptScrollBottomButton: await readSource('src/components/chat/TranscriptScrollBottomButton.tsx'),
    projectCustomConnectorDialog: await readSource('src/components/directory/ProjectCustomConnectorDialog.tsx'),
    projectDirectoryDialog: await readSource('src/components/directory/ProjectDirectoryDialog.tsx'),
    projectDirectoryStatus: await readSource('src/components/directory/ProjectDirectoryStatus.tsx'),
    protocolActivityCards: await readSource('src/components/message/protocolActivityCards.tsx'),
  };

  check('dialog.has-name-and-modal-role', sources.dialog.includes('aria-modal="true"') && /aria-label=\{computedAriaLabel\}/.test(sources.dialog));
  check('dialog.uses-shared-focus-trap', sources.dialog.includes('useModalDialog') && sources.interaction.includes('trapModalFocus') && sources.interaction.includes('restoreModalFocus'));
  check('menu.keyboard-pattern', sources.keyboardMenu.includes('useMenuKeyboard') && ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape'].every((key) => sources.interaction.includes(`'${key}'`)));
  check('menu.items-owned-by-current-composite', sources.interaction.includes('owningComposite === menu'));
  check('keyboard-menu.call-sites-own-escape', await allKeyboardMenusOwnEscape());
  check('focus-visible-styles-present', sources.styles.includes(':focus-visible'));
  check('forced-colors-present', sources.styles.includes('@media (forced-colors: active)') && sources.styles.includes('.aui-share-dialog'));
  check('reduced-motion-present', sources.styles.includes('prefers-reduced-motion') || sources.styles.includes('[data-motion="reduced"]'));
  check(
    'transcript.scroll-respects-reduced-motion',
    sources.transcriptScrollBottomButton.includes('shouldReduceMotion') &&
      sources.transcriptScrollBottomButton.includes("behavior: shouldReduceMotion(transcript) ? 'auto' : 'smooth'"),
  );
  check(
    'transcript.activity-approval-live-region',
    sources.protocolActivityCards.includes('role="status"') &&
      sources.protocolActivityCards.includes('aria-live') &&
      sources.protocolActivityCards.includes("activity.lifecycle === 'approvalRequested'"),
  );
  check(
    'project-custom-connector.inputs-named',
    [
      ['nameLabel', 'Connector name'],
      ['remoteUrlLabel', 'Remote MCP server URL'],
      ['oauthClientIdLabel', 'OAuth Client ID'],
      ['oauthClientSecretLabel', 'OAuth Client Secret'],
    ].every(([key, fallback]) => sources.projectCustomConnectorDialog.includes(`aria-label={t('${key}', '${fallback}')}`)),
  );
  check(
    'project-custom-connector.errors-associated-and-live',
    sources.projectCustomConnectorDialog.includes('aria-errormessage=') &&
      sources.projectCustomConnectorDialog.includes('role="alert"') &&
      sources.projectCustomConnectorDialog.includes('aria-live="assertive"'),
  );
  check(
    'project-custom-connector.collapsed-fields-hidden',
    sources.projectCustomConnectorDialog.includes('hidden={!advancedOpen}') &&
      sources.projectCustomConnectorDialog.includes('aria-controls={ids.advancedFields}') &&
      sources.projectCustomConnectorDialog.includes('aria-expanded={advancedOpen}'),
  );
  check(
    'project-directory.async-status-live-region',
    sources.projectDirectoryDialog.includes('DirectoryActionState') &&
      sources.projectDirectoryStatus.includes('role={actionState.status === \'error\' ? \'alert\' : \'status\'}') &&
      sources.projectDirectoryStatus.includes('aria-live={actionState.status === \'error\' ? \'assertive\' : \'polite\'}'),
  );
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

async function runDialogInteractionScenario() {
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-public-components--dialog-keyboard-interactions'), { waitUntil: 'domcontentloaded' });
    const trigger = page.getByRole('button', { name: 'Open review dialog example' });
    await trigger.click();
    await expectLocator(page.getByRole('dialog', { name: 'Keyboard dialog' }), 'interaction.dialog.visible');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: 'Keyboard dialog' }).waitFor({ state: 'hidden', timeout: 10_000 });
    check('interaction.dialog.escape-restores-focus', await trigger.evaluate((element) => document.activeElement === element));
  } finally {
    await context.close();
  }
}

async function runMenuInteractionScenario() {
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-public-components--menu-keyboard-interactions'), { waitUntil: 'domcontentloaded' });
    const trigger = page.getByRole('button', { name: 'Open action menu example' });
    await trigger.click();
    const rename = page.getByRole('menuitem', { name: 'Rename' });
    const share = page.getByRole('menuitem', { name: 'Share' });
    await rename.waitFor({ state: 'visible', timeout: 10_000 });
    check('interaction.menu.initial-focus', await rename.evaluate((element) => document.activeElement === element));
    await page.keyboard.press('ArrowDown');
    check('interaction.menu.arrowdown-focuses-next', await share.evaluate((element) => document.activeElement === element));
    await page.keyboard.press('Escape');
    await page.getByRole('menu', { name: 'Keyboard action menu' }).waitFor({ state: 'hidden', timeout: 10_000 });
    check('interaction.menu.escape-restores-focus', await trigger.evaluate((element) => document.activeElement === element));
  } finally {
    await context.close();
  }
}

async function runComposerInteractionScenario() {
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-public-components--chat-composer'), { waitUntil: 'domcontentloaded' });
    const textarea = page.getByLabel('Write your prompt to Claude');
    const expectedValue = 'Ship the public component docs';
    await textarea.fill(expectedValue);
    await page
      .waitForFunction(
        (value) => {
          const element = document.querySelector('textarea[aria-label="Write your prompt to Claude"]');
          return element instanceof HTMLTextAreaElement && element.value === value;
        },
        expectedValue,
        { timeout: 5_000 },
      )
      .catch(() => undefined);
    const valueAfterFill = await textarea.inputValue();
    check('interaction.composer.fill-complete', valueAfterFill === expectedValue, { valueAfterFill });
    await textarea.press('Control+Enter');
    const valueAfterShortcut = await textarea.inputValue();
    check('interaction.composer.controlled-value', valueAfterShortcut.includes(expectedValue), { valueAfterShortcut });
  } finally {
    await context.close();
  }
}

async function runSettingsSearchKeyboardScenario() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-public-components--settings-general'), { waitUntil: 'domcontentloaded' });
    const search = page.getByRole('combobox', { name: 'Search settings' });
    await search.fill('privacy');
    await page.getByRole('listbox', { name: 'Settings search results' }).waitFor({ state: 'visible', timeout: 10_000 });
    await page.keyboard.press('ArrowDown');
    const firstActiveId = await search.getAttribute('aria-activedescendant');
    await page.keyboard.press('End');
    const endActiveId = await search.getAttribute('aria-activedescendant');
    check('interaction.settings-search.active-descendant', Boolean(firstActiveId) && Boolean(endActiveId));
    check('interaction.settings-search.end-changes-active-descendant', firstActiveId !== endActiveId);
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    const currentPrivacy = page.getByRole('button', { name: 'Privacy' });
    await currentPrivacy.waitFor({ state: 'visible', timeout: 10_000 });
    check('interaction.settings-search.enter-selects-section', (await currentPrivacy.getAttribute('aria-current')) === 'page');
  } finally {
    await context.close();
  }
}

async function runTranscriptInteractionScenario() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();

  try {
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-message-states--streaming-with-tool-activity'), { waitUntil: 'domcontentloaded' });
    await expectLocator(page.getByText(/storybook build/i), 'interaction.transcript.streaming-tool-visible');
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-message-states--activity-approval-requested'), { waitUntil: 'domcontentloaded' });
    const approveButton = page.getByRole('button', { name: 'Approve' });
    await expectLocator(approveButton, 'interaction.transcript.activity-approve-visible');
    await approveButton.click();
    check('interaction.transcript.activity-approve-clickable', true);
    await page.goto(storybookStoryUrl(server.baseUrl, 'assistant-ui-message-states--error-and-retry'), { waitUntil: 'domcontentloaded' });
    const retryButtons = page.getByTestId('action-bar-retry');
    await expectLocator(retryButtons.first(), 'interaction.transcript.retry-visible');
    check('interaction.transcript.retry-action-count', (await retryButtons.count()) >= 1);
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

function a11yScenariosFromMetadata(index, coverage) {
  return coverage
    .filter((entry) => entry.gates?.includes('a11y'))
    .flatMap((entry) =>
      storyIdsForEntry(index, entry).map((storyId) => ({
        include: '.aui-root',
        name: `metadata-${slug(entry.specifier)}-${slug(storyId)}`,
        storyId,
        viewport: entry.specifier === '@maya/assistant-ui/workspace' ? { width: 1440, height: 960 } : { width: 1280, height: 900 },
      })),
    );
}

function a11yScenariosFromGroups(index, groups) {
  return groups
    .filter((group) => group.gates?.includes('a11y'))
    .flatMap((group) =>
      storyIdsForNames(index, group.stories ?? []).map((storyId) => ({
        include: '.aui-root',
        name: `group-${slug(group.id)}-${slug(storyId)}`,
        storyId,
        viewport: group.id === 'workspace-durability' ? { width: 1440, height: 960 } : { width: 1280, height: 900 },
      })),
    );
}

function uniqueAxeScenarios(scenarios) {
  const seen = new Set();
  return scenarios.filter((scenario) => {
    const key = [
      scenario.storyId,
      JSON.stringify(scenario.viewport ?? {}),
      JSON.stringify(scenario.globals ?? {}),
      JSON.stringify(scenario.media ?? {}),
    ].join(':');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function collectStoryPlayScenarios(index) {
  const storyFiles = (await listSourceFiles(path.join(packageRoot, 'stories'))).filter((filePath) => /\.stories\.(?:ts|tsx)$/.test(filePath));
  const scenarios = [];

  for (const filePath of storyFiles) {
    const source = await readFile(filePath, 'utf8');
    const storyFile = path.basename(filePath);
    for (const storyName of storyNamesWithExecutablePlay(source)) {
      const storyId = storyIdForExport(index, storyFile, storyName);
      if (!storyId) continue;
      scenarios.push({
        name: `${slug(storyFile)}-${slug(storyName)}`,
        storyId,
        viewport: { width: 1280, height: 900 },
      });
    }
  }

  return scenarios;
}

function storyNamesWithExecutablePlay(source) {
  const names = [];
  for (const match of source.matchAll(/export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::|=)/g)) {
    const block = storyExportBlock(source, match.index ?? 0);
    if (/\bplay\s*:/.test(block) && /\b(?:await|expect\s*\(|userEvent\s*\.)/.test(block)) names.push(match[1]);
  }
  return names;
}

function storyExportBlock(source, start) {
  const next = source.indexOf('\nexport const ', start + 1);
  return source.slice(start, next < 0 ? source.length : next);
}

async function expectLocator(locator, checkName) {
  try {
    await locator.waitFor({ state: 'visible', timeout: 10_000 });
    check(checkName, true);
  } catch (error) {
    check(checkName, false, { message: error instanceof Error ? error.message : String(error) });
  }
}

function slug(value) {
  return value
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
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
    playScenarios: playScenarios.map(({ name, storyId, viewport }) => ({ name, storyId, viewport })),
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
