import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { composeWorkspace } from '../dist/index.js';

const fixturesUrl = new URL('./fixtures/wcp-011/', import.meta.url);
const requiredFixtureIds = [
  'fixture-happy-single-module',
  'fixture-malformed-structure-no-throw',
  'fixture-policy-all-operations-composition',
  'fixture-renderer-conflict',
  'fixture-required-render-handles-dedupe-and-policy',
  'fixture-route-conflict',
  'fixture-runtime-status-and-fallbacks',
];
const requiredRuntimeStatuses = ['disabled', 'error', 'needsConfiguration', 'readOnly', 'ready', 'unauthorized'];
const requiredPolicyEffectKinds = ['hide', 'pathAlias', 'rendererOverride', 'reorder', 'replace'];
const requiredDiagnosticCodes = ['WCP-RENDERER-001', 'WCP-RENDERER-004', 'WCP-ROUTE-001', 'WCP-ROUTE-003', 'WCP-STRUCT-001'];

const fixtures = await loadFixtures();

test('WCP-011 required fixture inventory is locked', () => {
  assert.deepEqual(
    fixtures.map((fixture) => fixture.id).sort(),
    [...requiredFixtureIds].sort(),
  );
});

test('WCP-011 runtime status coverage is locked', () => {
  const actualStatuses = new Set();
  for (const fixture of fixtures) {
    for (const module of fixture.input.modules ?? []) actualStatuses.add(module.runtime?.status);
  }
  assert.deepEqual([...actualStatuses].filter(Boolean).sort(), requiredRuntimeStatuses);
});

test('WCP-011 policy effect coverage is locked', () => {
  const actualKinds = new Set();
  for (const fixture of fixtures) {
    for (const effect of fixture.expect.policyEffects ?? []) actualKinds.add(effect.kind);
  }
  assert.deepEqual([...actualKinds].sort(), requiredPolicyEffectKinds);
});

test('WCP-011 diagnostic code coverage is locked', () => {
  const actualCodes = new Set();
  for (const fixture of fixtures) {
    for (const diagnostic of fixture.expect.diagnostics ?? []) actualCodes.add(diagnostic.code);
  }
  assert.deepEqual([...actualCodes].sort(), requiredDiagnosticCodes);
});

test('WCP-011 required render handle manifest coverage is locked', () => {
  const manifestFixture = fixtures.find((fixture) => fixture.id === 'fixture-required-render-handles-dedupe-and-policy');
  assert.ok(manifestFixture);
  assert.deepEqual(manifestFixture.expect.composition.requiredRenderHandles, [
    {
      owner: { ownerKind: 'module', ownerId: 'handles-lab', packageId: '@maya/handles-lab' },
      handle: {
        renderHandleVersion: '0.1',
        kind: 'route',
        id: 'shared.route',
        data: { a: 1, b: true },
      },
      usedBy: ['handles-lab:routes/primary', 'handles-lab:routes/secondary'],
    },
    {
      owner: { ownerKind: 'module', ownerId: 'handles-lab', packageId: '@maya/handles-lab' },
      handle: { renderHandleVersion: '0.1', kind: 'integration-surface', id: 'handles.summary' },
      usedBy: ['handles-lab:integration-surfaces/summary'],
    },
  ]);
});

for (const fixture of fixtures) {
  test(`${fixture.id} composes workspace`, () => {
    const actual = composeWorkspace(fixture.input);
    assert.equal(actual.ok, fixture.expect.ok);
    assert.deepEqual(actual.policyEffects, fixture.expect.policyEffects ?? []);
    assert.deepEqual(
      actual.composition ? stripCompositionDiagnosticMessages(actual.composition) : null,
      fixture.expect.composition ? stripCompositionDiagnosticMessages(fixture.expect.composition) : null,
    );
    assert.deepEqual(actual.diagnostics.map(stripMessage), (fixture.expect.diagnostics ?? []).map(stripMessage));
    if (actual.ok) {
      assert.deepEqual(actual.composition.appliedPolicy, actual.policyEffects);
      assert.deepEqual(actual.composition.diagnostics.map(stripMessage), actual.diagnostics.map(stripMessage));
    }
    for (const diagnostic of actual.diagnostics) {
      assert.equal(typeof diagnostic.message, 'string');
      assert.equal(diagnostic.message.length > 0, true);
    }
  });
}

test('WCP-011 malformed JavaScript payloads return diagnostics instead of throwing', () => {
  const actual = composeWorkspace({
    builtins: [],
    modules: [
      {
        packageId: '@maya/malformed-js-module',
        moduleApiVersion: '0.1',
        instanceId: 'malformed-js',
        runtime: {
          instanceId: 'malformed-js',
          status: 'ready',
          grants: [],
          missing: [],
          actions: [{ id: 'bad-action', label: 'Bad action', kind: 'custom', data: { nope: Number.NaN } }],
          data: { nope: Number.POSITIVE_INFINITY },
        },
        contributions: {
          routes: [
            {
              id: 'home',
              path: '/malformed-js',
              metadata: { nope: Number.NEGATIVE_INFINITY },
              renderHandle: {
                renderHandleVersion: '0.1',
                kind: 'route',
                id: 'malformed-js.home',
                data: { nope: undefined },
              },
            },
          ],
        },
      },
      {
        packageId: '@maya/missing-status-module',
        moduleApiVersion: '0.1',
        instanceId: 'missing-status',
        runtime: {
          instanceId: 'missing-status',
          grants: [],
          missing: [],
          actions: [],
        },
        contributions: {},
      },
    ],
  });

  assert.equal(actual.ok, false);
  assert.equal(actual.composition, null);
  assert.deepEqual([...new Set(actual.diagnostics.map((diagnostic) => diagnostic.code))], ['WCP-STRUCT-001']);
  assert.deepEqual(
    actual.diagnostics.map((diagnostic) => diagnostic.details.field).sort(),
    ['metadata', 'renderHandle.data', 'runtime.actions[0].data', 'runtime.data', 'runtime.status'],
  );
});

test('WCP-011 module runtime instanceId must match module instanceId', () => {
  const actual = composeWorkspace({
    builtins: [],
    modules: [
      {
        packageId: '@maya/mismatched-runtime-module',
        moduleApiVersion: '0.1',
        instanceId: 'module-prod',
        runtime: {
          instanceId: 'module-staging',
          status: 'ready',
          grants: [],
          missing: [],
          actions: [],
        },
        contributions: {
          routes: [
            {
              id: 'home',
              path: '/module-prod',
              renderHandle: {
                renderHandleVersion: '0.1',
                kind: 'route',
                id: 'mismatched.home',
              },
            },
          ],
        },
      },
    ],
  });

  assert.equal(actual.ok, false);
  assert.equal(actual.composition, null);
  assert.deepEqual(actual.diagnostics.map((diagnostic) => diagnostic.details.reason), ['runtime-instance-mismatch']);
  assert.deepEqual(actual.diagnostics.map((diagnostic) => diagnostic.details.field), ['runtime.instanceId']);
});

async function loadFixtures() {
  const entries = await readdir(fixturesUrl);
  const fixtures = [];
  for (const entry of entries.filter((name) => name.endsWith('.json')).sort()) {
    const content = await readFile(new URL(entry, fixturesUrl), 'utf8');
    fixtures.push(JSON.parse(content));
  }
  return fixtures;
}

function stripCompositionDiagnosticMessages(composition) {
  return {
    ...composition,
    diagnostics: composition.diagnostics.map(stripMessage),
  };
}

function stripMessage({ message, ...diagnostic }) {
  return diagnostic;
}
