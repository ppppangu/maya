import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mock, test } from 'node:test';

import { composeWorkspace } from '@maya/assistant-composition';
import {
  bindDataLabModuleRuntime,
  createDataLabModule,
  defineDataLabRuntime,
} from '@maya/data-lab-module';
import {
  claudeWorkspaceBuiltinOwner,
  claudeWorkspaceBuiltins,
  claudeWorkspaceDefaultPolicy,
  createClaudeBuiltinRouteRenderPack,
  createClaudeWorkspaceRuntime,
  createClaudeWorkspaceRouteOnlyPolicy,
} from '../dist/index.js';

const builtinFixture = await loadBuiltinFixture();

function createTestClaudeWorkspaceRuntime(options) {
  return createClaudeWorkspaceRuntime({
    createRenderRuntime: createTestRenderRuntime,
    ...options,
  });
}

test('WCP-019 exports Claude built-ins from the package boundary', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(claudeWorkspaceBuiltins)), builtinFixture.input.builtins[0]);
});

test('WCP-019 builder matches low-level composeWorkspace output', () => {
  const lowLevel = composeWorkspace({
    builtins: [claudeWorkspaceBuiltins],
    modules: [],
    policy: claudeWorkspaceDefaultPolicy,
  });
  assert.equal(lowLevel.ok, true);

  const runtime = createTestClaudeWorkspaceRuntime({
    renderPacks: renderPacksForComposition(lowLevel.composition),
  });

  assert.equal(runtime.ok, true);
  assert.equal(runtime.compositionOk, true);
  assert.deepEqual(runtime.composition, lowLevel.composition);
  assert.deepEqual(runtime.policyEffects, lowLevel.policyEffects);
  assert.deepEqual(runtime.requiredRenderHandles, lowLevel.composition.requiredRenderHandles);
  assert.deepEqual(runtime.requiredHandleCoverage.checked, lowLevel.composition.requiredRenderHandles);
  assert.equal(runtime.requiredRenderHandles.length, 44);
  assert.equal(runtime.requiredHandleCoverage.ok, true);
  assert.deepEqual(runtime.diagnostics, []);
});

test('WCP-019 builder requires explicit render packs', () => {
  assert.throws(() => createTestClaudeWorkspaceRuntime({}), /renderPacks/i);
});

test('WCP-019 builder returns handle coverage diagnostics without rendering', () => {
  const runtime = createTestClaudeWorkspaceRuntime({ renderPacks: [], renderRuntimeOptions: { mode: 'test' } });

  assert.equal(runtime.ok, false);
  assert.equal(runtime.compositionOk, true);
  assert.ok(runtime.composition);
  assert.equal(runtime.requiredHandleCoverage.ok, false);
  assert.equal(runtime.requiredHandleCoverage.missing.length, runtime.requiredRenderHandles.length);
  assert.ok(runtime.diagnostics.some((diagnostic) => diagnostic.origin === 'render-runtime' && diagnostic.category === 'handle'));
  assert.deepEqual(runtime.renderRuntime.events().map((event) => event.type), ['coverage:validated']);
});

test('WCP-027 route-only policy and built-in route render pack cover web adoption handles', () => {
  const runtime = createTestClaudeWorkspaceRuntime({
    policy: createClaudeWorkspaceRouteOnlyPolicy(),
    renderPacks: [createClaudeBuiltinRouteRenderPack({ routeSurface: NullComponent })],
    renderRuntimeOptions: { mode: 'test' },
  });

  assert.equal(runtime.ok, true);
  assert.equal(runtime.compositionOk, true);
  assert.equal(runtime.requiredHandleCoverage.ok, true);
  assert.equal(runtime.requiredRenderHandles.length, claudeWorkspaceBuiltins.contributions.routes.length);
  assert.deepEqual(
    runtime.requiredRenderHandles.map((entry) => entry.handle.id).sort(),
    claudeWorkspaceBuiltins.contributions.routes.map((route) => route.renderHandle.id).sort(),
  );
  assert.deepEqual(runtime.requiredHandleCoverage.missing, []);
  assert.ok(runtime.policyEffects.every((effect) => effect.kind === 'hide'));
});

test('WCP-019 builder does not read global render packs', () => {
  const lowLevel = composeWorkspace({ builtins: [claudeWorkspaceBuiltins], modules: [], policy: claudeWorkspaceDefaultPolicy });
  assert.equal(lowLevel.ok, true);
  globalThis.__MAYA_RENDER_PACKS__ = renderPacksForComposition(lowLevel.composition, { globalPack: true });

  try {
    const runtime = createTestClaudeWorkspaceRuntime({ renderPacks: [] });
    assert.equal(runtime.requiredHandleCoverage.ok, false);
    assert.equal(runtime.requiredHandleCoverage.provided.some((provider) => provider.packageId === '@maya/global-pack'), false);
  } finally {
    delete globalThis.__MAYA_RENDER_PACKS__;
  }
});

test('WCP-019 builder validates coverage without render, lazy load, or preload side effects', () => {
  const lowLevel = composeWorkspace({ builtins: [claudeWorkspaceBuiltins], modules: [], policy: claudeWorkspaceDefaultPolicy });
  assert.equal(lowLevel.ok, true);
  const eagerComponent = mock.fn(NullComponent);
  const lazyLoad = mock.fn(async () => ({ default: NullComponent }));
  const preload = mock.fn();
  const runtime = createTestClaudeWorkspaceRuntime({
    renderPacks: renderPacksForComposition(lowLevel.composition, { eagerComponent, lazyLoad, preload }),
    renderRuntimeOptions: { mode: 'test' },
  });

  assert.equal(runtime.ok, true);
  assert.equal(eagerComponent.mock.callCount(), 0);
  assert.equal(lazyLoad.mock.callCount(), 0);
  assert.equal(preload.mock.callCount(), 0);
  assert.deepEqual(runtime.renderRuntime.events().map((event) => event.type), ['coverage:validated']);
});

test('WCP-019 builder accepts host-resolved modules and explicit render packs', () => {
  const module = dataLabModule('data-lab-prod', '/data-lab');
  const lowLevel = composeWorkspace({
    builtins: [claudeWorkspaceBuiltins],
    modules: [module],
    policy: claudeWorkspaceDefaultPolicy,
  });
  assert.equal(lowLevel.ok, true);

  const runtime = createTestClaudeWorkspaceRuntime({
    modules: [module],
    renderPacks: renderPacksForComposition(lowLevel.composition),
  });

  assert.equal(runtime.ok, true);
  assert.deepEqual(runtime.composition.routes.map((route) => route.key).sort(), lowLevel.composition.routes.map((route) => route.key).sort());
  assert.ok(runtime.composition.routes.some((route) => route.key === 'data-lab-prod:routes/home'));
  assert.equal(runtime.requiredHandleCoverage.missing.length, 0);
});

test('WCP-019 builder forwards custom policy through the low-level composer', () => {
  const module = dataLabModule('data-lab-prod', '/data-lab');
  const policy = {
    policySchemaVersion: '0.1',
    operations: [
      {
        id: 'alias-data-lab',
        kind: 'pathAlias',
        target: 'data-lab-prod:routes/home',
        path: '/labs/data',
      },
    ],
  };
  const lowLevel = composeWorkspace({
    builtins: [claudeWorkspaceBuiltins],
    modules: [module],
    policy,
  });
  assert.equal(lowLevel.ok, true);

  const runtime = createTestClaudeWorkspaceRuntime({
    modules: [module],
    policy,
    renderPacks: renderPacksForComposition(lowLevel.composition),
  });

  assert.equal(runtime.ok, true);
  assert.deepEqual(runtime.composition, lowLevel.composition);
  assert.deepEqual(runtime.policyEffects, lowLevel.policyEffects);
  assert.ok(runtime.composition.routes.some((route) => route.key === 'data-lab-prod:routes/home' && route.effectivePath === '/labs/data'));
  assert.ok(runtime.policyEffects.some((effect) => effect.kind === 'pathAlias' && effect.policyId === 'alias-data-lab'));
});

test('WCP-019 builder forwards supportedVersions diagnostics without fallback guessing', () => {
  const supportedVersions = {
    compositionSchemaVersions: ['0.1'],
    moduleApiVersions: ['0.1'],
    renderHandleVersions: ['0.1'],
    policySchemaVersions: [],
  };
  const lowLevel = composeWorkspace({
    builtins: [claudeWorkspaceBuiltins],
    modules: [],
    policy: claudeWorkspaceDefaultPolicy,
    supportedVersions,
  });
  const runtime = createTestClaudeWorkspaceRuntime({
    supportedVersions,
    renderPacks: [],
  });

  assert.equal(lowLevel.ok, false);
  assert.equal(runtime.compositionOk, false);
  assert.equal(runtime.requiredHandleCoverage, null);
  assert.deepEqual(runtime.diagnostics.map(stripMessage), lowLevel.diagnostics.map(stripMessage));
});

test('WCP-019 builder does not auto-install module render packs', () => {
  const module = dataLabModule('fake-auto', '/fake');
  const runtime = createTestClaudeWorkspaceRuntime({ modules: [module], renderPacks: [] });

  assert.equal(runtime.compositionOk, true);
  assert.equal(runtime.requiredHandleCoverage.ok, false);
  assert.ok(runtime.requiredHandleCoverage.missing.some((entry) => entry.owner.ownerId === 'fake-auto'));
  assert.ok(runtime.diagnostics.some((diagnostic) => diagnostic.code === 'WCP-HANDLE-001'));
});

test('WCP-019 builder does not hide composer diagnostics or use a global runtime', () => {
  const conflict = dataLabModule('new-shadow', '/new');
  const conflictRuntime = createTestClaudeWorkspaceRuntime({
    modules: [conflict],
    renderPacks: [],
  });

  assert.equal(conflictRuntime.ok, false);
  assert.equal(conflictRuntime.compositionOk, false);
  assert.equal(conflictRuntime.composition, null);
  assert.equal(conflictRuntime.requiredHandleCoverage, null);
  assert.ok(conflictRuntime.diagnostics.some((diagnostic) => diagnostic.origin === 'composer' && diagnostic.category === 'route'));

  const cleanLowLevel = composeWorkspace({ builtins: [claudeWorkspaceBuiltins], modules: [], policy: claudeWorkspaceDefaultPolicy });
  const cleanRuntime = createTestClaudeWorkspaceRuntime({
    renderPacks: renderPacksForComposition(cleanLowLevel.composition),
  });
  const missingRuntime = createTestClaudeWorkspaceRuntime({ renderPacks: [] });

  assert.notEqual(cleanRuntime.renderRuntime, missingRuntime.renderRuntime);
  assert.equal(cleanRuntime.renderRuntime.diagnostics().length, 0);
  assert.ok(missingRuntime.renderRuntime.diagnostics().length > 0);
});

for (const fixtureId of [
  'fixture-builtin-module-route-conflict-diagnostic',
  'fixture-builtin-module-renderer-conflict-diagnostic',
]) {
  test(`WCP-019 builder preserves low-level diagnostics for ${fixtureId}`, async () => {
    const fixture = await loadFixture(fixtureId);
    const lowLevel = composeWorkspace(fixture.input);
    const runtime = createTestClaudeWorkspaceRuntime({
      modules: fixture.input.modules,
      policy: fixture.input.policy,
      renderPacks: [],
    });

    assert.equal(runtime.compositionOk, lowLevel.ok);
    assert.equal(runtime.requiredHandleCoverage, null);
    assert.deepEqual(runtime.diagnostics.map(stripMessage), lowLevel.diagnostics.map(stripMessage));
  });
}

async function loadBuiltinFixture() {
  return loadFixture('fixture-claude-builtins-default-composition');
}

async function loadFixture(id) {
  const fixtureUrl = new URL(`../../assistant-composition/test/fixtures/wcp-013/${id}.json`, import.meta.url);
  return JSON.parse(await readFile(fixtureUrl, 'utf8'));
}

function dataLabModule(instanceId, path) {
  const declaration = createDataLabModule({
    instanceId,
    routeBasePath: path,
  });
  const runtime = defineDataLabRuntime({
    instanceId,
    status: 'ready',
    grants: ['data-lab.query'],
    missing: [],
    actions: [],
  });
  return bindDataLabModuleRuntime(declaration, runtime);
}

function renderPacksForComposition(composition, testOverrides = {}) {
  const handlesByOwner = new Map();
  for (const entry of composition.requiredRenderHandles) {
    const key = `${entry.owner.ownerKind}:${entry.owner.ownerId}:${entry.owner.packageId ?? ''}`;
    const current = handlesByOwner.get(key) ?? { owner: entry.owner, handles: [] };
    current.handles.push(entry.handle);
    handlesByOwner.set(key, current);
  }

  return [...handlesByOwner.values()].map(({ owner, handles }) => ({
    renderRuntimeSchemaVersion: '0.1',
    owner,
    packageId: testOverrides.globalPack ? '@maya/global-pack' : owner.packageId ?? `@maya/${owner.ownerId}`,
    packageVersion: owner.packageVersion,
    controller: { ownerId: owner.ownerId },
    providers: handles.map((handle, index) => providerForHandle(handle, index, testOverrides)),
  }));
}

function providerForHandle(handle, index, testOverrides) {
  if (index === 0 && testOverrides.lazyLoad) {
    return {
      handle,
      load: { kind: 'lazy', load: testOverrides.lazyLoad, moduleId: `${handle.kind}:${handle.id}` },
      preload: testOverrides.preload,
    };
  }

  return {
    handle,
    load: { kind: 'eager', component: testOverrides.eagerComponent ?? NullComponent },
    preload: testOverrides.preload,
  };
}

function NullComponent() {
  return null;
}

function createTestRenderRuntime({ packs }) {
  const diagnostics = [];
  const events = [];

  return {
    validateCoverage(composition) {
      const provided = packs.flatMap((pack) =>
        pack.providers.map((provider) => ({
          owner: pack.owner,
          packageId: pack.packageId,
          packageVersion: pack.packageVersion,
          handle: provider.handle,
          loadKind: provider.load.kind,
          trustTier: pack.trustTier,
        })),
      );
      const missing = composition.requiredRenderHandles.filter((entry) =>
        !provided.some((provider) => sameOwner(provider.owner, entry.owner) && sameHandle(provider.handle, entry.handle)),
      );
      const coverageDiagnostics = missing.map((entry) => ({
        diagnosticSchemaVersion: '0.1',
        severity: 'error',
        category: 'handle',
        code: 'WCP-HANDLE-001',
        message: `Missing render provider for ${entry.owner.ownerId}:${entry.handle.kind}/${entry.handle.id}.`,
        origin: 'render-runtime',
        subject: {
          type: 'render-handle',
          key: `${entry.owner.ownerId}:${entry.handle.kind}/${entry.handle.id}`,
        },
      }));
      diagnostics.push(...coverageDiagnostics);
      const result = {
        ok: missing.length === 0,
        checked: composition.requiredRenderHandles,
        provided,
        missing,
        duplicates: [],
        blocked: [],
        unsupported: [],
        diagnostics: coverageDiagnostics,
      };

      events.push({
        type: 'coverage:validated',
        result: {
          ok: result.ok,
          checkedCount: result.checked.length,
          providedCount: result.provided.length,
          missingCount: result.missing.length,
          duplicateCount: 0,
          blockedCount: 0,
          unsupportedCount: 0,
          diagnostics: coverageDiagnostics,
        },
      });

      return result;
    },
    diagnostics() {
      return diagnostics;
    },
    events() {
      return events;
    },
  };
}

function sameOwner(left, right) {
  return (
    left.ownerKind === right.ownerKind &&
    left.ownerId === right.ownerId &&
    (left.packageId ?? null) === (right.packageId ?? null)
  );
}

function sameHandle(left, right) {
  return left.renderHandleVersion === right.renderHandleVersion && left.kind === right.kind && left.id === right.id;
}

function stripMessage({ message, ...diagnostic }) {
  return diagnostic;
}
