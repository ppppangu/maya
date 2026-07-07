import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { composeWorkspace } from '../dist/index.js';

const fixturesUrl = new URL('./fixtures/wcp-013/', import.meta.url);
const requiredFixtureIds = [
  'fixture-builtin-any-non-ready-fallback-omitted',
  'fixture-builtin-module-renderer-conflict-diagnostic',
  'fixture-builtin-module-route-conflict-diagnostic',
  'fixture-builtin-owner-shape-diagnostics',
  'fixture-claude-builtins-default-composition',
  'fixture-kernel-builtins-and-modules-same-pipeline',
];
const requiredClaudeSurfaceCounts = {
  routes: 7,
  sidebarItems: 7,
  configurationSurfaces: 11,
  integrationSurfaces: 9,
  messageRenderers: 1,
  messageAppenders: 6,
  toolRenderers: 2,
  activityRenderers: 3,
  fallbackSurfaces: 5,
};

const fixtures = await loadFixtures();

test('WCP-013 required fixture inventory is locked', () => {
  assert.deepEqual(
    fixtures.map((fixture) => fixture.id).sort(),
    [...requiredFixtureIds].sort(),
  );
});

test('WCP-013 Claude product descriptor surface counts are locked', () => {
  const fixture = fixtureById('fixture-claude-builtins-default-composition');
  const contributions = fixture.input.builtins[0].contributions;
  assert.deepEqual(
    Object.fromEntries(Object.entries(requiredClaudeSurfaceCounts).map(([key]) => [key, contributions[key]?.length ?? 0])),
    requiredClaudeSurfaceCounts,
  );
});

test('WCP-013 Claude built-ins use one product owner', () => {
  for (const fixture of fixtures) {
    for (const builtin of fixture.input.builtins ?? []) {
      assert.equal(builtin.owner.ownerId, 'builtin-claude-workspace');
      assert.equal(builtin.owner.packageId, '@maya/claude-workspace');
    }
  }
});

test('WCP-013 route and renderer diagnostics expose built-in ownership', () => {
  for (const fixtureId of [
    'fixture-builtin-module-route-conflict-diagnostic',
    'fixture-builtin-module-renderer-conflict-diagnostic',
  ]) {
    const actual = composeWorkspace(fixtureById(fixtureId).input);
    assert.equal(actual.ok, false);
    assert.equal(actual.composition, null);
    assert.equal(actual.diagnostics.length, 1);
    const diagnostic = stripMessage(actual.diagnostics[0]);
    assert.ok(diagnostic.subjects.some((subject) => subject.ownerKind === 'builtin' && subject.ownerId === 'builtin-claude-workspace'));
    assert.ok(diagnostic.subjects.some((subject) => subject.ownerKind === 'module'));
    assert.deepEqual(diagnostic, stripMessage(fixtureById(fixtureId).expect.diagnostics[0]));
  }
});

test('WCP-013 Claude required render handle usages are locked', () => {
  const actual = composeWorkspace(fixtureById('fixture-claude-builtins-default-composition').input);
  assert.equal(actual.ok, true);
  assert.deepEqual(
    requiredHandleUsedBy(actual.composition, 'builtin-claude-workspace', 'route', 'claude.route.new-chat'),
    ['builtin-claude-workspace:routes/new'],
  );
  assert.deepEqual(
    requiredHandleUsedBy(actual.composition, 'builtin-claude-workspace', 'message-renderer', 'claude.message.assistant-error'),
    ['builtin-claude-workspace:message-renderers/assistant-error'],
  );
  assert.deepEqual(
    requiredHandleUsedBy(actual.composition, 'builtin-claude-workspace', 'integration-surface', 'claude.customize.overview'),
    ['builtin-claude-workspace:integration-surfaces/customize.overview'],
  );
  assert.deepEqual(
    requiredHandleUsedBy(actual.composition, 'builtin-claude-workspace', 'fallback-surface', 'claude.fallback.unauthorized'),
    ['builtin-claude-workspace:fallback-surfaces/unauthorized'],
  );
});

test('WCP-013 duplicate built-in descriptor sets keep one composed owner', () => {
  const owner = { ownerKind: 'builtin', ownerId: 'builtin-claude-workspace', packageId: '@maya/claude-workspace' };
  const actual = composeWorkspace({
    builtins: [
      {
        owner,
        contributions: {
          routes: [
            { id: 'new', path: '/new', renderHandle: { renderHandleVersion: '0.1', kind: 'route', id: 'claude.route.new-chat' } },
          ],
        },
      },
      {
        owner,
        contributions: {
          routes: [
            { id: 'projects', path: '/projects', renderHandle: { renderHandleVersion: '0.1', kind: 'route', id: 'claude.route.projects' } },
          ],
        },
      },
    ],
    modules: [],
  });

  assert.equal(actual.ok, true);
  assert.deepEqual(actual.composition.owners.map(ownerSnapshot), ['builtin:builtin-claude-workspace:@maya/claude-workspace']);
  assert.deepEqual(
    actual.composition.routes.map((route) => route.key).sort(),
    ['builtin-claude-workspace:routes/new', 'builtin-claude-workspace:routes/projects'],
  );
});

for (const fixture of fixtures) {
  test(`${fixture.id} composes Claude built-in descriptors`, () => {
    const actual = composeWorkspace(fixture.input);
    assert.equal(actual.ok, fixture.expect.ok);

    if (fixture.expect.snapshot) {
      assert.equal(actual.ok, true);
      assert.deepEqual(toCompositionSnapshot(actual.composition), fixture.expect.snapshot);
    }

    if (fixture.expect.diagnostics) {
      assert.deepEqual(actual.diagnostics.map(stripMessage), fixture.expect.diagnostics.map(stripMessage));
    }

    if (fixture.expect.diagnosticCodes) {
      assert.deepEqual([...new Set(actual.diagnostics.map((diagnostic) => diagnostic.code))].sort(), fixture.expect.diagnosticCodes);
    }

    for (const diagnostic of actual.diagnostics) {
      assert.equal(typeof diagnostic.message, 'string');
      assert.equal(diagnostic.message.length > 0, true);
    }
  });
}

async function loadFixtures() {
  const entries = await readdir(fixturesUrl);
  const fixtures = [];
  for (const entry of entries.filter((name) => name.endsWith('.json')).sort()) {
    const content = await readFile(new URL(entry, fixturesUrl), 'utf8');
    fixtures.push(JSON.parse(content));
  }
  return fixtures;
}

function fixtureById(id) {
  const fixture = fixtures.find((candidate) => candidate.id === id);
  assert.ok(fixture, `Missing fixture ${id}`);
  return fixture;
}

function toCompositionSnapshot(composition) {
  return {
    ownerIds: composition.owners.map(ownerSnapshot),
    moduleIds: composition.modules.map((module) => module.instanceId).sort(),
    routePaths: composition.routes.map((route) => `${route.key}=${route.effectivePath}`),
    sidebarItems: composition.sidebarItems.map((item) => `${item.key}|${item.section ?? ''}|${item.routeKey ?? ''}`),
    configurationSurfaceKeys: composition.configurationSurfaces.map((surface) => surface.key),
    integrationSurfaceKeys: composition.integrationSurfaces.map((surface) => surface.key),
    rendererClaims: composition.rendererClaims.map((binding) => `${binding.claim}->${binding.rendererKey}`),
    messageAppenderKeys: composition.messageAppenders
      .map((appender) => `${appender.key}|${appender.targetMessageType}|${appender.position}`)
      .sort(),
    fallbackSurfaces: composition.fallbackSurfaces.map(
      (surface) => `${surface.key}|${surface.status}|${surface.matchedStatus}`,
    ),
    requiredHandleIds: composition.requiredRenderHandles
      .map((entry) => `${entry.owner.ownerId}|${entry.handle.kind}|${entry.handle.id}`)
      .sort(),
    appliedPolicy: composition.appliedPolicy,
  };
}

function ownerSnapshot(owner) {
  return `${owner.ownerKind}:${owner.ownerId}:${owner.packageId ?? ''}`;
}

function requiredHandleUsedBy(composition, ownerId, kind, id) {
  const entry = composition.requiredRenderHandles.find(
    (candidate) => candidate.owner.ownerId === ownerId && candidate.handle.kind === kind && candidate.handle.id === id,
  );
  assert.ok(entry, `Missing required render handle ${ownerId}|${kind}|${id}`);
  return entry.usedBy;
}

function stripMessage({ message, ...diagnostic }) {
  return diagnostic;
}
