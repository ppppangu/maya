#!/usr/bin/env node

import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from '@playwright/test';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(workspaceRoot, 'apps', 'docs', 'build');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'docs-visual.json');
const screenshotDir = path.join(workspaceRoot, 'output', 'playwright');
const pages = [
  '/',
  '/guides/workspace-composition-10-minute-developer-happy-path',
  '/reference/component-states',
  '/components/auth',
  '/components/composer',
  '/components/dialog',
  '/components/settings-dialog',
  '/components/workspace',
  '/components',
  '/composition',
  '/tokens',
  '/packages/assistant-ui',
  '/reference/api',
];
const viewports = [
  { name: 'desktop', width: 1365, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];
const themes = ['light', 'dark'];
const checks = [];

await ensureBuildExists();
await mkdir(path.dirname(reportPath), { recursive: true });
await mkdir(screenshotDir, { recursive: true });

const server = await serveStaticBuild();
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

try {
  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await context.addInitScript((selectedTheme) => {
        localStorage.setItem('theme', selectedTheme);
        document.documentElement.setAttribute('data-theme', selectedTheme);
      }, theme);

      for (const route of pages) {
        await visitAndCheck(page, route, viewport.name, theme);
      }

      await context.close();
    }
  }

  await runInteractionChecks(baseUrl);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

const failures = checks.filter((entry) => !entry.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  pages,
  viewports: viewports.map((viewport) => viewport.name),
  themes,
  failures,
};

await writeFile(reportPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function visitAndCheck(page, route, viewportName, theme) {
  const label = `${route}:${viewportName}:${theme}`;
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
  await page.evaluate((selectedTheme) => {
    document.documentElement.setAttribute('data-theme', selectedTheme);
  }, theme);

  const h1 = page.locator('h1').first();
  await h1.waitFor({ state: 'visible', timeout: 15000 });
  const bodyTextLength = (await page.locator('body').innerText()).trim().length;
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const mainBox = await page.locator('main').first().boundingBox();
  const axe = await new AxeBuilder({ page }).analyze();
  const seriousViolations = axe.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? ''));

  check(`${label}.content`, bodyTextLength > 250, { bodyTextLength });
  check(`${label}.mainVisible`, Boolean(mainBox && mainBox.width > 200 && mainBox.height > 200), { mainBox });
  check(`${label}.noHorizontalOverflow`, overflow <= 2, { overflow });
  check(`${label}.axeSeriousCritical`, seriousViolations.length === 0, {
    violations: seriousViolations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length })),
  });

  if (route === '/components/dialog' || route === '/components/settings-dialog') {
    await checkEmbeddedDialog(page, label);
  }

  if (route === '/components/workspace') {
    await checkEmbeddedWorkspace(page, label, viewportName);
  }

  if (route === '/' && viewportName === 'desktop') {
    await page.screenshot({
      path: path.join(screenshotDir, `maya-docs-visual-home-${theme}.png`),
      fullPage: false,
    });
  }
}

async function checkEmbeddedDialog(page, label) {
  const embedded = await page.evaluate(() => {
    const toRect = (domRect) => ({
      x: Math.round(domRect.x * 10) / 10,
      y: Math.round(domRect.y * 10) / 10,
      width: Math.round(domRect.width * 10) / 10,
      height: Math.round(domRect.height * 10) / 10,
      right: Math.round(domRect.right * 10) / 10,
      bottom: Math.round(domRect.bottom * 10) / 10,
    });
    const stage = document.querySelector('.maya-docs-component-stage--dialog');
    const backdrop = document.querySelector('.maya-docs-component-stage--dialog > .aui-dialog-backdrop');
    const dialog = document.querySelector('.maya-docs-component-stage--dialog .aui-dialog, .maya-docs-component-stage--dialog .aui-settings-dialog');
    if (!stage || !backdrop || !dialog) return { ok: false, reason: 'missing dialog stage/backdrop/dialog' };

    const stageRect = stage.getBoundingClientRect();
    const backdropRect = backdrop.getBoundingClientRect();
    const dialogRect = dialog.getBoundingClientRect();
    const position = getComputedStyle(backdrop).position;
    const tolerance = 2;

    return {
      ok:
        position !== 'fixed' &&
        backdropRect.left >= stageRect.left - tolerance &&
        backdropRect.top >= stageRect.top - tolerance &&
        backdropRect.right <= stageRect.right + tolerance &&
        backdropRect.bottom <= stageRect.bottom + tolerance &&
        dialogRect.width <= backdropRect.width + tolerance &&
        dialogRect.height <= backdropRect.height + tolerance,
      position,
      stageRect: toRect(stageRect),
      backdropRect: toRect(backdropRect),
      dialogRect: toRect(dialogRect),
    };
  });

  check(`${label}.embeddedDialog`, embedded.ok, embedded);
}

async function checkEmbeddedWorkspace(page, label, viewportName) {
  const embedded = await page.evaluate(() => {
    const toRect = (domRect) => ({
      x: Math.round(domRect.x * 10) / 10,
      y: Math.round(domRect.y * 10) / 10,
      width: Math.round(domRect.width * 10) / 10,
      height: Math.round(domRect.height * 10) / 10,
      right: Math.round(domRect.right * 10) / 10,
      bottom: Math.round(domRect.bottom * 10) / 10,
    });
    const stage = document.querySelector('.maya-docs-component-stage--workspace');
    const workspace = document.querySelector('.maya-docs-component-stage--workspace > .aui-root.aui-workspace');
    if (!stage || !workspace) return { ok: false, reason: 'missing workspace stage/root' };

    const stageRect = stage.getBoundingClientRect();
    const workspaceRect = workspace.getBoundingClientRect();
    const position = getComputedStyle(workspace).position;
    const tolerance = 2;

    return {
      ok:
        position !== 'fixed' &&
        workspaceRect.left >= stageRect.left - tolerance &&
        workspaceRect.top >= stageRect.top - tolerance &&
        workspaceRect.right <= stageRect.right + tolerance &&
        workspaceRect.bottom <= stageRect.bottom + tolerance,
      position,
      stageRect: toRect(stageRect),
      workspaceRect: toRect(workspaceRect),
    };
  });

  check(`${label}.embeddedWorkspace`, embedded.ok, embedded);
  if (viewportName === 'desktop') {
    check(`${label}.workspaceCanvasWidth`, embedded.workspaceRect?.width >= 680, {
      workspaceRect: embedded.workspaceRect,
    });
  }
}

async function runInteractionChecks(baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();

  try {
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K');
    const search = page.getByRole('combobox', { name: /search docs/i });
    await search.fill('composer');
    await page.getByRole('option', { name: /Composer/i }).first().waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/components\/composer$/, { timeout: 8000 });
    check('interaction.search.navigate', page.url().endsWith('/components/composer'), { url: page.url() });

    const copyButton = page.getByRole('button', { name: /^Copy$/ }).first();
    await copyButton.click();
    await page.getByRole('button', { name: /^Copied$/ }).first().waitFor({ state: 'visible', timeout: 3000 });
    check('interaction.copy.feedback', true);

    const projectRadio = page.locator('input[type="radio"][value="project"]').first();
    if (await projectRadio.count()) {
      await projectRadio.check({ force: true });
      check('interaction.segmentedControl.radio', await projectRadio.isChecked());
    } else {
      check('interaction.segmentedControl.radio', false, { reason: 'project variant radio not found' });
    }

    await page.goto(`${baseUrl}/components/dialog`, { waitUntil: 'networkidle' });
    await page.keyboard.press('Escape');
    await page.getByText('Dialog closed.').waitFor({ state: 'visible', timeout: 5000 });
    check('interaction.dialog.escape', true);
  } catch (error) {
    check('interaction.flow', false, { message: error instanceof Error ? error.message : String(error) });
  } finally {
    await context.close();
  }
}

async function ensureBuildExists() {
  try {
    const info = await stat(path.join(buildDir, 'index.html'));
    if (!info.isFile()) throw new Error('index.html is not a file');
  } catch {
    throw new Error('Docs build output is missing. Run `pnpm docs:build` before `node tools/verify-docs-visual.mjs`.');
  }
}

async function serveStaticBuild() {
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    const requestPath = decodeURIComponent(url.pathname);
    const filePath = await resolveStaticPath(requestPath);

    if (!filePath) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    response.writeHead(200, { 'Content-Type': contentType(filePath) });
    createReadStream(filePath).pipe(response);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

async function resolveStaticPath(requestPath) {
  const cleanPath = requestPath
    .replace(/^\/+/, '')
    .split('/')
    .filter((part) => part && part !== '..')
    .join(path.sep);
  const candidates = [];
  const directPath = path.join(buildDir, cleanPath || 'index.html');

  if (path.extname(cleanPath)) {
    candidates.push(directPath);
  } else {
    candidates.push(
      cleanPath ? path.join(buildDir, `${cleanPath}.html`) : path.join(buildDir, 'index.html'),
      path.join(buildDir, cleanPath, 'index.html'),
      directPath,
    );
  }

  for (const candidate of candidates) {
    if (!candidate.startsWith(buildDir)) continue;
    try {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
    } catch {
      // Try the next static route candidate.
    }
  }

  return null;
}

function contentType(filePath) {
  const extension = path.extname(filePath);
  if (extension === '.html') return 'text/html; charset=utf-8';
  if (extension === '.js') return 'text/javascript; charset=utf-8';
  if (extension === '.css') return 'text/css; charset=utf-8';
  if (extension === '.json') return 'application/json; charset=utf-8';
  if (extension === '.svg') return 'image/svg+xml';
  if (extension === '.png') return 'image/png';
  if (extension === '.woff2') return 'font/woff2';
  return 'application/octet-stream';
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}
