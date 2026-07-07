import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  formatCanonicalContributionKey,
  isValidBuiltinOwnerId,
  isValidInstanceId,
  isValidLocalId,
  isValidRendererClaim,
  isValidRoutePath,
  parseCanonicalContributionKey,
  parseRendererClaim,
  validateWorkspaceNamespace,
} from '../dist/index.js';

const fixturesUrl = new URL('./fixtures/wcp-009/', import.meta.url);
const requiredFixtureIds = [
  'fixture-conflict-order-stability',
  'fixture-duplicate-canonical-key',
  'fixture-duplicate-activity-renderer-claim',
  'fixture-duplicate-instance-id',
  'fixture-duplicate-message-renderer-claim',
  'fixture-duplicate-route-path',
  'fixture-duplicate-tool-renderer-claim',
  'fixture-default-text-renderer-rejected',
  'fixture-invalid-instance-id',
  'fixture-invalid-local-id',
  'fixture-invalid-renderer-claim',
  'fixture-invalid-route-path',
  'fixture-message-appenders-do-not-conflict',
  'fixture-module-root-route-reserved',
  'fixture-same-local-id-across-instances',
];

test('namespace helpers implement WCP-003 grammar', () => {
  const key = formatCanonicalContributionKey({
    ownerId: 'data-lab-prod',
    contributionKind: 'routes',
    localId: 'home',
  });

  assert.equal(key, 'data-lab-prod:routes/home');
  assert.deepEqual(parseCanonicalContributionKey(key), {
    ownerId: 'data-lab-prod',
    contributionKind: 'routes',
    localId: 'home',
  });
  assert.deepEqual(parseRendererClaim('tool:data_lab.query'), {
    kind: 'tool',
    value: 'data_lab.query',
  });

  assert.equal(isValidInstanceId('data-lab-prod'), true);
  assert.equal(isValidInstanceId('builtin-claude-chat'), false);
  assert.equal(isValidBuiltinOwnerId('builtin-claude-chat'), true);
  assert.equal(isValidLocalId('tool.query-result'), true);
  assert.equal(isValidRoutePath('/data-lab/runs'), true);
  assert.equal(isValidRendererClaim('activity:data-lab.query.started'), true);

  assert.equal(parseCanonicalContributionKey('data-lab-prod:routes/Home'), null);
  assert.equal(parseRendererClaim('message:assistant text'), null);
  assert.equal(isValidRoutePath('/data-lab/'), false);
});

const fixtures = await loadFixtures();

test('WCP-009 required fixture inventory is locked', () => {
  assert.deepEqual(
    fixtures.map((fixture) => fixture.id).sort(),
    [...requiredFixtureIds].sort(),
  );
});

for (const fixture of fixtures) {
  test(`${fixture.id} validates namespace diagnostics`, () => {
    const actual = validateWorkspaceNamespace(fixture.input);
    assert.equal(actual.ok, fixture.expect.ok);
    assert.deepEqual(stripDiagnosticMessages(actual.diagnostics), fixture.expect.diagnostics);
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

function stripDiagnosticMessages(diagnostics) {
  return diagnostics.map(({ message, ...diagnostic }) => diagnostic);
}
