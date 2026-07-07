#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixturePath = path.join(
  workspace,
  'projects',
  'assistant-composition',
  'test',
  'fixtures',
  'wcp-013',
  'fixture-claude-builtins-default-composition.json',
);
const routesModulePath = path.join(workspace, 'projects', 'claude-ui', 'dist', 'routes.js');
const checks = [];

const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const routesModule = await importBuiltRoutes();
const builtin = fixture.input?.builtins?.[0];
const contributions = builtin?.contributions ?? {};

check('fixture.id', fixture.id === 'fixture-claude-builtins-default-composition', {
  expected: 'fixture-claude-builtins-default-composition',
  actual: fixture.id,
});
check('fixture.single-builtin', fixture.input?.builtins?.length === 1, {
  actual: fixture.input?.builtins?.length,
});
check('fixture.owner.id', builtin?.owner?.ownerId === 'builtin-claude-workspace', {
  actual: builtin?.owner?.ownerId,
});
check('fixture.owner.package', builtin?.owner?.packageId === '@maya/claude-workspace', {
  actual: builtin?.owner?.packageId,
});

verifyRoutes();
verifySidebar();
verifySettingsSurfaces();
verifyCustomizeSurfaces();

const failures = checks.filter((entry) => !entry.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  fixture: relativePath(fixturePath),
  uiRoutesModule: relativePath(routesModulePath),
  checked: checks.length,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function importBuiltRoutes() {
  try {
    return await import(pathToFileURL(routesModulePath).href);
  } catch (error) {
    throw new Error(
      `Unable to import built assistant-ui routes from ${relativePath(routesModulePath)}. Run pnpm build:ui before this verifier. ${error?.message ?? error}`,
    );
  }
}

function verifyRoutes() {
  const fixtureRoutes = mapById(contributions.routes ?? []);
  const routeMeta = routesModule.workspaceRouteMeta ?? {};
  const routeIds = Object.keys(routeMeta).sort();

  check('routes.ids', sameArray([...fixtureRoutes.keys()].sort(), routeIds), {
    actual: [...fixtureRoutes.keys()].sort(),
    expected: routeIds,
  });

  for (const routeId of routeIds) {
    const descriptor = fixtureRoutes.get(routeId);
    const meta = routeMeta[routeId];
    check(`routes.${routeId}.present`, Boolean(descriptor), { routeId });
    if (!descriptor) continue;

    check(`routes.${routeId}.path`, descriptor.path === meta.href, {
      actual: descriptor.path,
      expected: meta.href,
    });
    check(`routes.${routeId}.label`, descriptor.label === meta.label, {
      actual: descriptor.label,
      expected: meta.label,
    });
    check(`routes.${routeId}.metadata.pathMatchers`, sameArray(descriptor.metadata?.pathMatchers ?? [], meta.pathMatchers), {
      actual: descriptor.metadata?.pathMatchers,
      expected: meta.pathMatchers,
    });
    check(`routes.${routeId}.metadata.sidebarSection`, descriptor.metadata?.sidebarSection === meta.sidebarSection, {
      actual: descriptor.metadata?.sidebarSection,
      expected: meta.sidebarSection,
    });
    check(`routes.${routeId}.metadata.iconGlyph`, descriptor.metadata?.iconGlyph === glyphCode(meta.sidebarIconGlyph), {
      actual: descriptor.metadata?.iconGlyph,
      expected: glyphCode(meta.sidebarIconGlyph),
    });
    check(`routes.${routeId}.metadata.requiredCapability`, descriptor.metadata?.requiredCapability === meta.requiredCapability, {
      actual: descriptor.metadata?.requiredCapability,
      expected: meta.requiredCapability,
    });
  }
}

function verifySidebar() {
  const sidebarItems = mapById(contributions.sidebarItems ?? []);
  const routeMeta = routesModule.workspaceRouteMeta ?? {};
  const routeIds = Object.keys(routeMeta).sort();
  const sidebarRouteIds = [...(routesModule.workspacePrimaryRoutes ?? []), ...(routesModule.workspaceProductRoutes ?? [])].sort();

  check('sidebar.route-ids', sameArray(sidebarRouteIds, routeIds), {
    actual: sidebarRouteIds,
    expected: routeIds,
  });
  check('sidebar.ids', sameArray([...sidebarItems.keys()].sort(), routeIds), {
    actual: [...sidebarItems.keys()].sort(),
    expected: routeIds,
  });

  for (const routeId of routeIds) {
    const item = sidebarItems.get(routeId);
    const meta = routeMeta[routeId];
    check(`sidebar.${routeId}.present`, Boolean(item), { routeId });
    if (!item) continue;
    check(`sidebar.${routeId}.label`, item.label === meta.label, {
      actual: item.label,
      expected: meta.label,
    });
    check(`sidebar.${routeId}.section`, item.section === meta.sidebarSection, {
      actual: item.section,
      expected: meta.sidebarSection,
    });
    check(`sidebar.${routeId}.routeKey`, item.routeKey === `builtin-claude-workspace:routes/${routeId}`, {
      actual: item.routeKey,
      expected: `builtin-claude-workspace:routes/${routeId}`,
    });
    check(`sidebar.${routeId}.metadata.requiredCapability`, item.metadata?.requiredCapability === meta.requiredCapability, {
      actual: item.metadata?.requiredCapability,
      expected: meta.requiredCapability,
    });
  }
}

function verifySettingsSurfaces() {
  const surfaces = mapById(contributions.configurationSurfaces ?? []);
  const hashes = routesModule.workspaceSettingsSectionHashes ?? {};
  const sectionIds = Object.keys(hashes).sort();
  const surfaceIds = [...surfaces.keys()].sort();
  const expectedSurfaceIds = sectionIds.map((section) => `settings.${section}`).sort();

  check('settings.surface-ids', sameArray(surfaceIds, expectedSurfaceIds), {
    actual: surfaceIds,
    expected: expectedSurfaceIds,
  });

  for (const section of sectionIds) {
    const surface = surfaces.get(`settings.${section}`);
    check(`settings.${section}.present`, Boolean(surface), { section });
    if (!surface) continue;
    check(`settings.${section}.purpose`, surface.purpose === `settings.${section}`, {
      actual: surface.purpose,
      expected: `settings.${section}`,
    });
    check(`settings.${section}.metadata.settingsHash`, surface.metadata?.settingsHash === hashes[section], {
      actual: surface.metadata?.settingsHash,
      expected: hashes[section],
    });
  }
}

function verifyCustomizeSurfaces() {
  const surfaces = mapById(contributions.integrationSurfaces ?? []);
  const customizeViews = [...(routesModule.workspaceCustomizeViews ?? [])].sort();
  const expectedCustomizeIds = customizeViews.map((view) => `customize.${view}`);

  for (const surfaceId of expectedCustomizeIds) {
    check(`customize.surface-id.${surfaceId}`, surfaces.has(surfaceId), { surfaceId });
  }

  for (const view of customizeViews) {
    const surface = surfaces.get(`customize.${view}`);
    check(`customize.${view}.present`, Boolean(surface), { view });
    if (!surface) continue;
    check(`customize.${view}.label`, surface.label === routesModule.workspaceLabelForCustomizeView(view), {
      actual: surface.label,
      expected: routesModule.workspaceLabelForCustomizeView(view),
    });
    check(`customize.${view}.metadata.href`, surface.metadata?.href === routesModule.workspaceHrefForCustomizeView(view), {
      actual: surface.metadata?.href,
      expected: routesModule.workspaceHrefForCustomizeView(view),
    });
  }
}

function mapById(values) {
  return new Map(values.map((value) => [value.id, value]));
}

function glyphCode(value) {
  const codePoint = String(value ?? '').codePointAt(0);
  return codePoint ? codePoint.toString(16).toUpperCase().padStart(4, '0') : undefined;
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
