import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { startLocalA11yApp, type LocalA11yApp } from './a11y-keyboard/local-app';

let app: LocalA11yApp;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  app = await startLocalA11yApp();
});

test.afterAll(async () => {
  await app?.stop();
});

test('settings dialog search is keyboard reachable and structurally axe clean', async ({ page }) => {
  await goto(page, '/new', '[data-testid="chat-input"]');

  await activateByKeyboard(page, page.locator('.aui-composer-right button[aria-label="Settings"]'));
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();

  const search = page.getByRole('combobox', { name: 'Search settings' });
  await search.focus();
  await page.keyboard.type('shared chats');
  await expect(page.getByRole('listbox', { name: 'Settings search results' })).toBeVisible();
  await expect(search).toHaveAttribute('aria-activedescendant', /settings-search-option/);

  await page.keyboard.press('Enter');
  await expect(page.locator('.aui-settings-section[data-section="privacy"]')).toBeVisible();
  await expect(search).toHaveValue('');

  await expectNoStructuralAxeViolations(page, 'settings-dialog', '.aui-settings-dialog');

  await activateByKeyboard(page, page.locator('.aui-settings-close'));
  await expect(dialog).toBeHidden();
});

test('projects search supports keyboard filtering and structural axe checks', async ({ page }) => {
  await goto(page, '/projects', '.aui-projects-surface');

  const search = page.getByRole('searchbox', { name: 'Search projects' });
  const projectList = page.locator('.aui-project-list');
  await search.focus();
  await page.keyboard.type('draft');
  await expect(search).toHaveValue('draft');
  await expect(projectList.getByRole('link', { name: /Draft workspace/i })).toBeVisible();
  await expect(projectList.getByRole('link', { name: /Evidence review/i })).toBeHidden();

  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
  await page.keyboard.press('Backspace');
  await expect(projectList.getByRole('link', { name: /Evidence review/i })).toBeVisible();

  await expectNoStructuralAxeViolations(page, 'projects-search', '.aui-projects-surface');
});

test('project create dialog traps focus, inert background, and restores focus', async ({ page }) => {
  await goto(page, '/projects', '.aui-projects-surface');

  const newProjectButton = page.locator('.aui-projects-actions .aui-project-new');
  await activateByKeyboard(page, newProjectButton);
  const dialog = page.getByRole('dialog', { name: 'Create a project' });
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel('What are you working on?')).toBeFocused();
  await expect.poll(() => hasInertBackground(page)).toBe(true);

  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab');
    await expect.poll(() => activeElementInside(dialog)).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect.poll(() => hasInertBackground(page)).toBe(false);
  await expect(newProjectButton).toBeFocused();
});

test('share dialog opens and closes from the keyboard with structural axe checks', async ({ page }) => {
  await goto(page, '/chat/conv-welcome', '[data-testid="wiggle-controls-actions-share"]');

  await activateByKeyboard(page, page.getByTestId('wiggle-controls-actions-share'));
  const shareDialog = page.getByRole('dialog', { name: 'Shared chat link' });
  await expect(shareDialog).toBeVisible();
  await expect(page.getByText(/Anyone with this link can view/i)).toBeVisible();

  await expectNoStructuralAxeViolations(page, 'share-dialog', '.aui-share-dialog');

  await activateByKeyboard(page, shareDialog.getByRole('button', { name: 'Done' }));
  await expect(shareDialog).toBeHidden();
});

test('composer add menu navigates active entries from the keyboard', async ({ page }) => {
  await goto(page, '/new', '[data-testid="chat-input"]');

  await activateByKeyboard(page, page.getByRole('button', { name: 'Add files, connectors, and more' }));
  const addMenu = page.locator('.aui-add-menu[role="menu"]');
  await expect(addMenu).toBeVisible();

  const skills = addMenu.getByRole('menuitem', { name: 'Skills' });
  await expect(skills).not.toHaveAttribute('aria-haspopup', /.+/);
  await activateByKeyboard(page, skills);
  await expect(page).toHaveURL(/\/customize\/skills$/);
  await expect(page.getByRole('region', { name: 'Customize skills' })).toBeVisible();

  await goto(page, '/new', '[data-testid="chat-input"]');
  await activateByKeyboard(page, page.getByRole('button', { name: 'Add files, connectors, and more' }));
  await activateByKeyboard(page, page.locator('.aui-add-menu[role="menu"]').getByRole('menuitem', { name: 'Add plugins...' }));
  await expect(page).toHaveURL(/\/customize$/);
  await expect(page.getByRole('region', { name: 'Customize' })).toBeVisible();
});

test('move-to-project dialog is keyboard operable and structurally axe clean', async ({ page }) => {
  await goto(page, '/chat/conv-welcome', '.aui-chat-detail-topbar');

  const topbar = page.locator('.aui-chat-detail-topbar');
  const topbarMenuButton = topbar.getByRole('button', { name: /More options for Workspace overview/i });
  await activateByKeyboard(page, topbarMenuButton);
  await expect(topbar.getByRole('menu', { name: /More options for Workspace overview/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(topbar.getByRole('menu', { name: /More options for Workspace overview/i })).toBeHidden();
  await expect(topbarMenuButton).toBeFocused();

  await activateByKeyboard(page, topbarMenuButton);
  await expect(topbar.getByRole('menu', { name: /More options for Workspace overview/i })).toBeVisible();
  await activateByKeyboard(page, page.getByTestId('move-to-project-trigger'));
  const moveDialog = page.getByRole('dialog', { name: 'Move chat' });
  await expect(moveDialog).toBeVisible();

  const search = page.getByRole('combobox', { name: 'Search or create a project' });
  await expect(search).toBeFocused();
  await page.keyboard.type('draft');
  await expect(page.getByRole('option', { name: /Draft workspace/i })).toBeVisible();
  await expect(page.getByRole('option', { name: /Evidence review/i })).toBeHidden();

  await expectNoStructuralAxeViolations(page, 'move-dialog', '.aui-move-chat-dialog');

  await activateByKeyboard(page, page.getByRole('option', { name: /Draft workspace/i }));
  await expect(moveDialog).toBeHidden();
});

test('model menu and nested model choices are keyboard reachable and structurally axe clean', async ({ page }) => {
  await goto(page, '/new', '[data-testid="model-selector-dropdown"]');

  const modelButton = page.getByTestId('model-selector-dropdown');
  await activateByKeyboard(page, modelButton);
  const modelMenu = page.locator('.aui-model-menu[role="menu"]');
  await expect(modelMenu).toBeVisible();
  await expect(modelMenu.getByRole('menuitemcheckbox', { name: /Effort/i })).toBeVisible();
  await expect(modelMenu.getByRole('menuitemradio').first()).toBeVisible();

  await expectNoStructuralAxeViolations(page, 'model-menu', '.aui-model-menu');

  await activateByKeyboard(page, modelMenu.getByRole('menuitem', { name: /More models/i }));
  const moreModels = page.getByRole('menu', { name: 'More models' });
  await expect(moreModels).toBeVisible();
  await expect(moreModels.getByRole('menuitemradio').first()).toBeVisible();

  await expectNoStructuralAxeViolations(page, 'model-more-menu', '.aui-model-menu');
});

test('responsive and user preference matrix stays axe clean', async ({ page }) => {
  await runA11yMatrixScenario(page, {
    name: 'settings-mobile-200-percent',
    route: '/new',
    readySelector: '[data-testid="chat-input"]',
    viewport: { width: 390, height: 844 },
    pageScaleFactor: 2,
    open: async () => {
      await activateByKeyboard(page, page.locator('.aui-composer-right button[aria-label="Settings"]'));
      await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    },
    include: '.aui-settings-dialog',
  });

  await runA11yMatrixScenario(page, {
    name: 'add-menu-forced-colors',
    route: '/new',
    readySelector: '[data-testid="chat-input"]',
    viewport: { width: 1440, height: 900 },
    media: { forcedColors: 'active' },
    open: async () => {
      await activateByKeyboard(page, page.getByRole('button', { name: 'Add files, connectors, and more' }));
      await expect(page.locator('.aui-add-menu[role="menu"]')).toBeVisible();
    },
    include: '.aui-add-menu',
  });

  await runA11yMatrixScenario(page, {
    name: 'share-dialog-reduced-motion',
    route: '/chat/conv-welcome',
    readySelector: '[data-testid="wiggle-controls-actions-share"]',
    viewport: { width: 900, height: 700 },
    media: { reducedMotion: 'reduce' },
    open: async () => {
      await activateByKeyboard(page, page.getByTestId('wiggle-controls-actions-share'));
      await expect(page.getByRole('dialog', { name: 'Shared chat link' })).toBeVisible();
    },
    include: '.aui-share-dialog',
  });
});

async function goto(page: Page, route: string, readySelector: string) {
  await page.goto(`${app.baseUrl}${route}`);
  await expect(page.locator(readySelector)).toBeVisible();
}

async function activateByKeyboard(page: Page, locator: Locator) {
  await locator.focus();
  await expect(locator).toBeFocused();
  await page.keyboard.press('Enter');
}

async function activeElementInside(locator: Locator) {
  return locator.evaluate((element) => element.contains(document.activeElement));
}

async function hasInertBackground(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[inert][aria-hidden="true"]')).some((element) => !element.closest('.aui-project-modal-backdrop')),
  );
}

async function runA11yMatrixScenario(
  page: Page,
  scenario: {
    name: string;
    route: string;
    readySelector: string;
    viewport: { width: number; height: number };
    pageScaleFactor?: number;
    media?: Parameters<Page['emulateMedia']>[0];
    open: () => Promise<void>;
    include: string;
  },
) {
  await setPageScaleFactor(page, 1);
  await page.emulateMedia({ colorScheme: 'light', forcedColors: 'none', reducedMotion: 'no-preference' });
  await page.setViewportSize(scenario.viewport);
  if (scenario.media) await page.emulateMedia(scenario.media);
  await goto(page, scenario.route, scenario.readySelector);
  if (scenario.pageScaleFactor) await setPageScaleFactor(page, scenario.pageScaleFactor);
  await scenario.open();
  await expectNoHorizontalOverflow(page, scenario.name);
  await expectNoStructuralAxeViolations(page, scenario.name, scenario.include);
  await setPageScaleFactor(page, 1);
}

async function setPageScaleFactor(page: Page, pageScaleFactor: number) {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor });
  await client.detach();
}

async function expectNoHorizontalOverflow(page: Page, scenario: string) {
  const overflow = await page.evaluate(() => {
    const documentElement = document.documentElement;
    const body = document.body;

    return {
      clientWidth: documentElement.clientWidth,
      scrollWidth: Math.max(documentElement.scrollWidth, body?.scrollWidth ?? 0),
    };
  });

  expect(
    overflow.scrollWidth,
    `${scenario} should not create document-level horizontal overflow: ${JSON.stringify(overflow)}`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 2);
}

async function expectNoStructuralAxeViolations(page: Page, scenario: string, include: string) {
  const disabledRules: string[] = [];
  const results = await new AxeBuilder({ page })
    .include(include)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    description: violation.description,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      failureSummary: node.failureSummary,
    })),
  }));

  await test.info().attach(`axe-${scenario}.json`, {
    body: JSON.stringify({ scenario, disabledRules, violations }, null, 2),
    contentType: 'application/json',
  });

  expect(violations, `${scenario} axe violations:\n${JSON.stringify(violations, null, 2)}`).toEqual([]);
}
