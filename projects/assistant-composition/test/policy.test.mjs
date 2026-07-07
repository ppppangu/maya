import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  applyCompositionPolicy,
  validateCompositionPolicy,
} from '../dist/index.js';

const fixturesUrl = new URL('./fixtures/wcp-010/', import.meta.url);
const requiredFixtureIds = [
  'fixture-invalid-policy-target',
  'fixture-malformed-policy-operation',
  'fixture-missing-policy-render-handle',
  'fixture-policy-all-operations',
  'fixture-policy-conflict',
  'fixture-policy-dangling-reference',
  'fixture-policy-empty-default',
  'fixture-policy-reorder-cycle',
  'fixture-unsupported-policy-schema-version',
];
const requiredEffectKinds = ['hide', 'pathAlias', 'rendererOverride', 'reorder', 'replace'];
const requiredPolicyDiagnosticReasons = [
  'default-renderer-protected',
  'duplicate-hide-target',
  'duplicate-operation-id',
  'duplicate-path-alias-target',
  'duplicate-renderer-override-claim',
  'duplicate-reorder-target',
  'duplicate-replace-target',
  'hide-replace-same-target',
  'inactive-target',
  'inactive-use',
  'invalid-kind',
  'invalid-use-kind',
  'missing-render-handle',
  'missing-target',
  'missing-use',
  'policy-created-dangling-reference',
  'reorder-cycle',
  'replace-cycle',
];

const fixtures = await loadFixtures();

test('WCP-010 required fixture inventory is locked', () => {
  assert.deepEqual(
    fixtures.map((fixture) => fixture.id).sort(),
    [...requiredFixtureIds].sort(),
  );
});

test('WCP-010 policy effect kind coverage is locked', () => {
  const actualKinds = new Set();
  for (const fixture of fixtures) {
    for (const effect of fixture.expect.apply.policyEffects ?? []) actualKinds.add(effect.kind);
  }
  assert.deepEqual([...actualKinds].sort(), requiredEffectKinds);
});

test('WCP-010 policy diagnostic reason coverage is locked', () => {
  const actualReasons = new Set();
  for (const fixture of fixtures) {
    for (const diagnostic of fixture.expect.apply.diagnostics ?? []) {
      if (diagnostic.code === 'WCP-POLICY-001') actualReasons.add(diagnostic.details.reason);
    }
    for (const reason of fixture.expect.apply.diagnosticReasons ?? []) actualReasons.add(reason);
  }
  assert.deepEqual([...actualReasons].sort(), requiredPolicyDiagnosticReasons);
});

for (const fixture of fixtures) {
  test(`${fixture.id} validates explicit policy`, () => {
    const actual = validateCompositionPolicy(fixture.input);
    assert.equal(actual.ok, fixture.expect.validate.ok);
    assertDiagnostics(actual.diagnostics, fixture.expect.validate);
  });

  test(`${fixture.id} applies explicit policy`, () => {
    const actual = applyCompositionPolicy(fixture.input);
    assert.equal(actual.ok, fixture.expect.apply.ok);
    assertDiagnostics(actual.diagnostics, fixture.expect.apply);
    assert.deepEqual(actual.policyEffects, fixture.expect.apply.policyEffects ?? []);
    assert.deepEqual(actual.graph, fixture.expect.apply.graph ?? null);

    if (allPolicyOperationsHaveStableIds(fixture.input.policy?.operations) && fixture.input.policy?.operations?.length > 1) {
      const reversed = applyCompositionPolicy({
        ...fixture.input,
        policy: {
          ...fixture.input.policy,
          operations: [...fixture.input.policy.operations].reverse(),
        },
      });
      assert.deepEqual(reversed.graph, actual.graph);
      assert.deepEqual(reversed.diagnostics.map(stripMessage), actual.diagnostics.map(stripMessage));
      assert.deepEqual(reversed.policyEffects, actual.policyEffects);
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

function assertDiagnostics(actualDiagnostics, expected) {
  const stripped = actualDiagnostics.map(stripMessage);
  if (expected.diagnostics) {
    assert.deepEqual(stripped, expected.diagnostics);
  }
  if (expected.diagnosticReasons) {
    assert.deepEqual(
      stripped.map((diagnostic) => diagnostic.details.reason).sort(),
      [...expected.diagnosticReasons].sort(),
    );
  }
  if (expected.diagnosticCodes) {
    assert.deepEqual(
      stripped.map((diagnostic) => diagnostic.code).sort(),
      [...expected.diagnosticCodes].sort(),
    );
  }
  if (expected.diagnosticSummaries) {
    assert.deepEqual(
      stripped.map(diagnosticSummary).sort(compareJson),
      expected.diagnosticSummaries.map((summary) => sortObject(summary)).sort(compareJson),
    );
  }
  for (const diagnostic of actualDiagnostics) {
    assert.equal(typeof diagnostic.message, 'string');
    assert.equal(diagnostic.message.length > 0, true);
  }
}

function stripMessage({ message, ...diagnostic }) {
  return diagnostic;
}

function diagnosticSummary(diagnostic) {
  return sortObject({
    code: diagnostic.code,
    policyId: diagnostic.details.policyId,
    target: diagnostic.details.target,
    reason: diagnostic.details.reason,
    ...(diagnostic.details.use ? { use: diagnostic.details.use } : {}),
    ...(diagnostic.details.field ? { field: diagnostic.details.field } : {}),
  });
}

function sortObject(value) {
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)));
}

function compareJson(left, right) {
  return JSON.stringify(left).localeCompare(JSON.stringify(right));
}

function allPolicyOperationsHaveStableIds(operations) {
  return Array.isArray(operations) && operations.every((operation) => operation && typeof operation.id === 'string' && operation.id.length > 0);
}
