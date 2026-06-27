#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import {
  readStorybookIndex,
  startStaticServer,
  storybookStoryUrl,
} from './storybook-playwright-helpers.mjs';
import { loadAssistantUiStoryMetadata as loadMetadata, storyIdsForEntry, storyIdsForNames } from './storybook-metadata-helpers.mjs';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const storybookRoot = path.join(workspaceRoot, '.tmp', 'storybook', 'assistant-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-visual.json');
const screenshotRoot = path.join(workspaceRoot, '.tmp', 'reports', 'ui-visual');
const specialScenarios = [
  {
    name: 'desktop-light-composer',
    storyId: 'assistant-ui-public-components--chat-composer',
    viewport: { width: 1440, height: 960 },
    globals: { theme: 'light' },
  },
  {
    name: 'desktop-dark-settings',
    storyId: 'assistant-ui-public-components--settings-general',
    viewport: { width: 1440, height: 960 },
    globals: { theme: 'dark' },
    media: { colorScheme: 'dark' },
  },
  {
    name: 'mobile-long-list-reduced-motion',
    storyId: 'assistant-ui-workspace-compositions--long-conversation-list',
    viewport: { width: 390, height: 844 },
    globals: { reducedMotion: true, theme: 'system' },
    media: { reducedMotion: 'reduce' },
  },
  {
    name: 'desktop-high-contrast-workspace',
    storyId: 'assistant-ui-workspace-compositions--dark-high-contrast-workspace',
    viewport: { width: 1440, height: 960 },
    globals: { highContrastDark: true, theme: 'dark' },
    media: { colorScheme: 'dark', forcedColors: 'active' },
  },
  {
    name: 'desktop-zoom-200-code',
    storyId: 'assistant-ui-workspace-compositions--reduced-motion-code-workspace',
    viewport: { width: 720, height: 960 },
    globals: { reducedMotion: true, theme: 'light' },
    pageScaleFactor: 2,
  },
];
const checks = [];
let scenarios = [];
let server;
let browser;

try {
  const metadata = await loadMetadata(workspaceRoot);
  const index = await readStorybookIndex(storybookRoot);
  const metadataScenarios = visualScenariosFromMetadata(index, metadata.publicStoryCoverage ?? []);
  const scenarioGroupScenarios = visualScenariosFromGroups(index, metadata.scenarioGroups ?? []);
  scenarios = uniqueScenarios([...metadataScenarios, ...scenarioGroupScenarios, ...specialScenarios]);
  const requiredStories = [...new Set(scenarios.map((scenario) => scenario.storyId))];

  for (const storyId of requiredStories) {
    check(`storybook.story-present.${storyId}`, Boolean(index.entries?.[storyId]));
  }

  await mkdir(screenshotRoot, { recursive: true });
  server = await startStaticServer(storybookRoot);
  browser = await chromium.launch({ headless: true });

  for (const scenario of scenarios) {
    await runVisualScenario(scenario);
  }

  await writeAndExit();
} catch (error) {
  check('visual.unhandled-error', false, { message: error instanceof Error ? error.message : String(error) });
  await writeAndExit(1);
} finally {
  await browser?.close();
  await server?.stop();
}

async function runVisualScenario(scenario) {
  const context = await browser.newContext({
    deviceScaleFactor: 1,
    viewport: scenario.viewport,
  });
  const page = await context.newPage();

  try {
    if (scenario.media) await page.emulateMedia(scenario.media);
    if (scenario.pageScaleFactor) await setPageScaleFactor(page, scenario.pageScaleFactor);

    await page.goto(storybookStoryUrl(server.baseUrl, scenario.storyId, scenario.globals), { waitUntil: 'domcontentloaded' });
    await page.locator('.aui-root').first().waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);

    const diagnostics = await page.evaluate(() => {
      const root = document.querySelector('.aui-root');
      const rootBox = root?.getBoundingClientRect();
      const documentElement = document.documentElement;
      const body = document.body;
      const visibleText = root?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      const storybookError = Array.from(document.querySelectorAll('.sb-errordisplay, [data-testid="error-message"]')).some((element) => {
        const style = window.getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0;
      });

      return {
        bodyHeight: body?.scrollHeight ?? 0,
        clientWidth: documentElement.clientWidth,
        rootHeight: rootBox?.height ?? 0,
        rootWidth: rootBox?.width ?? 0,
        scrollWidth: Math.max(documentElement.scrollWidth, body?.scrollWidth ?? 0),
        storybookError,
        visibleTextLength: visibleText.length,
      };
    });
    const screenshotPath = path.join(screenshotRoot, `${scenario.name}.png`);
    const screenshot = await page.screenshot({ fullPage: false, path: screenshotPath });

    check(`visual.${scenario.name}.storybook-error-free`, !diagnostics.storybookError, diagnostics);
    check(`visual.${scenario.name}.root-visible`, diagnostics.rootWidth > 120 && diagnostics.rootHeight > 120, diagnostics);
    check(`visual.${scenario.name}.text-present`, diagnostics.visibleTextLength > 20, diagnostics);
    check(`visual.${scenario.name}.screenshot-nonempty`, screenshot.byteLength > 2_000, {
      bytes: screenshot.byteLength,
      screenshot: relativePath(screenshotPath),
    });
    check(`visual.${scenario.name}.no-horizontal-overflow`, diagnostics.scrollWidth <= diagnostics.clientWidth + 2, diagnostics);
  } finally {
    await context.close();
  }
}

async function setPageScaleFactor(page, pageScaleFactor) {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor });
  await client.detach();
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function visualScenariosFromMetadata(index, coverage) {
  return coverage
    .filter((entry) => entry.gates?.includes('visual'))
    .flatMap((entry) =>
      storyIdsForEntry(index, entry).map((storyId) => ({
        globals: globalsForEntry(entry),
        name: `metadata-${slug(entry.specifier)}-${slug(storyId)}`,
        storyId,
        viewport: viewportForEntry(entry),
      })),
    );
}

function visualScenariosFromGroups(index, groups) {
  return groups
    .filter((group) => group.gates?.includes('visual'))
    .flatMap((group) =>
      storyIdsForNames(index, group.stories ?? []).map((storyId) => ({
        globals: globalsForGroup(group),
        name: `group-${slug(group.id)}-${slug(storyId)}`,
        storyId,
        viewport: viewportForGroup(group),
      })),
    );
}

function globalsForEntry(entry) {
  if (entry.specifier === '@maya/assistant-ui/tokens') return { highContrastDark: true, reducedMotion: true, theme: 'dark' };
  return { theme: 'light' };
}

function globalsForGroup(group) {
  if (group.id === 'theming-contract') return { highContrastDark: true, reducedMotion: true, theme: 'dark' };
  if (group.id === 'workspace-durability') return { reducedMotion: true, theme: 'system' };
  return { theme: 'light' };
}

function viewportForEntry(entry) {
  if (entry.specifier === '@maya/assistant-ui/auth' || entry.specifier === '@maya/assistant-ui/share') return { width: 390, height: 844 };
  return { width: 1280, height: 900 };
}

function viewportForGroup(group) {
  if (group.id === 'workspace-durability') return { width: 1440, height: 960 };
  if (group.id === 'auth-share-boundary') return { width: 390, height: 844 };
  return { width: 1280, height: 900 };
}

function uniqueScenarios(scenarios) {
  const seen = new Set();
  return scenarios.filter((scenario) => {
    const key = [
      scenario.storyId,
      JSON.stringify(scenario.viewport ?? {}),
      JSON.stringify(scenario.globals ?? {}),
    ].join(':');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function slug(value) {
  return value
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

async function writeAndExit(exitCode = checks.every((item) => item.ok) ? 0 : 1) {
  const report = {
    schemaVersion: 1,
    ok: checks.every((item) => item.ok),
    storybookRoot: relativePath(storybookRoot),
    screenshotRoot: relativePath(screenshotRoot),
    scenarios: scenarios.map(({ name, storyId, viewport, globals }) => ({ name, storyId, viewport, globals })),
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
