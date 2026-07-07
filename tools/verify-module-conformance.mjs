#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  moduleConformanceChecks,
  moduleConformanceRequiredDecisionIds,
  moduleConformanceRequiredFixtureIds,
} from './module-conformance-checklist.mjs';
import { gateSequences } from './gate-commands.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const files = {
  rootPackageJson: await readText('package.json'),
  moduleAuthoringDocs: await readText('.docs/architecture/workspace-composition-module-authoring.md'),
  dataLabDocs: await readText('.docs/packages/data-lab-module.md'),
  verificationGuide: await readText('.docs/verification.md'),
  docsIndex: await readText('.docs/README.md'),
  rootReadme: await readText('README.md'),
  codeowners: await readText('.github/CODEOWNERS'),
  moduleConformanceVerifier: await readText('tools/verify-module-conformance.mjs'),
  sampleVerifier: await readText('tools/verify-sample-module.mjs'),
  sampleConformanceTest: await readText('tools/verify-sample-module-conformance.test.mjs'),
  sampleRuntimeTest: await readText('projects/data-lab-module/test/runtime.test.mjs'),
  sampleModuleTest: await readText('projects/data-lab-module/test/module.test.mjs'),
  sampleFixtures: await readText('projects/data-lab-module/src/fixtures.ts'),
};

const rootPackageJson = JSON.parse(files.rootPackageJson);

await main();

async function main() {
  checkChecklistShape();
  checkChecklistDocs();
  checkScriptsAndGates();
  checkSampleVerifierCoverage();
  checkConformanceFailureFixtures();
  checkMissingRenderPackDiagnostics();
  runSampleModuleVerifier();
  runSampleModuleConformanceTests();

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

function checkChecklistShape() {
  compareEquals('checklist.ids.unique', [], duplicates(moduleConformanceChecks.map((entry) => entry.id)));
  compareEquals('checklist.required-decisions.covered', [], moduleConformanceRequiredDecisionIds.filter((id) => {
    return !moduleConformanceChecks.some((entry) => entry.decisionIds.includes(id));
  }));

  for (const entry of moduleConformanceChecks) {
    compareEquals(`checklist.${entry.id}.id-shape`, true, /^[a-z]+(?:[.-][a-z]+)+$/.test(entry.id));
    compareEquals(`checklist.${entry.id}.title`, true, typeof entry.title === 'string' && entry.title.length > 20);
    compareEquals(`checklist.${entry.id}.decisionIds`, true, Array.isArray(entry.decisionIds) && entry.decisionIds.length > 0);
    compareEquals(`checklist.${entry.id}.verifierCommands`, true, Array.isArray(entry.verifierCommands) && entry.verifierCommands.length > 0);
    compareEquals(`checklist.${entry.id}.failureNames`, true, Array.isArray(entry.failureNames) && entry.failureNames.length > 0);
    compareEquals(`checklist.${entry.id}.failureFixtures`, true, Array.isArray(entry.failureFixtures));
    compareEquals(`checklist.${entry.id}.provingFixtures`, true, Array.isArray(entry.provingFixtures) && entry.provingFixtures.length > 0);
  }
}

function checkChecklistDocs() {
  const docs = `${files.moduleAuthoringDocs}\n${files.dataLabDocs}`;
  for (const entry of moduleConformanceChecks) {
    compareEquals(`docs.checklist.includes.${entry.id}`, true, files.moduleAuthoringDocs.includes(`\`${entry.id}\``));
    for (const decisionId of entry.decisionIds) {
      compareEquals(`docs.checklist.${entry.id}.decision.${decisionId}`, true, files.moduleAuthoringDocs.includes(decisionId));
    }
    for (const command of entry.verifierCommands) {
      compareEquals(`docs.checklist.${entry.id}.command.${slug(command)}`, true, files.moduleAuthoringDocs.includes(command));
    }
    for (const failureName of entry.failureNames) {
      compareEquals(`docs.checklist.${entry.id}.failure.${slug(failureName)}`, true, docs.includes(failureName));
    }
  }

  compareEquals('docs.module-authoring.wcp022-heading', true, files.moduleAuthoringDocs.includes('WCP-022 Module Conformance Checklist'));
  compareEquals('docs.data-lab.css-failure-names', true, files.dataLabDocs.includes('styles.no-forbidden-global-css') && files.dataLabDocs.includes('styles.all-selectors-scoped'));
  compareEquals('docs.data-lab.missing-render-pack-diagnostic', true, files.dataLabDocs.includes('WCP-HANDLE-001') && files.dataLabDocs.includes('runtime.missing-pack-diagnostic'));
  compareEquals('docs.verification.module-conformance', true, files.verificationGuide.includes('pnpm verify:module-conformance'));
  compareEquals('docs.verification.sample-conformance', true, files.verificationGuide.includes('pnpm verify:sample-module:conformance'));
  compareEquals('docs.index.module-conformance', true, files.docsIndex.includes('module conformance'));
  compareEquals('readme.module-conformance', true, files.rootReadme.includes('module conformance'));
}

function checkScriptsAndGates() {
  compareEquals('package.verifyModuleConformance.command', 'node tools/verify-module-conformance.mjs', rootPackageJson.scripts?.['verify:module-conformance']);
  compareEquals('package.verifySampleModuleConformance.command', 'node --test tools/verify-sample-module-conformance.test.mjs', rootPackageJson.scripts?.['verify:sample-module:conformance']);
  compareEquals('gate.packageBoundaryBuilt.moduleConformance', true, (gateSequences['package-boundary-built'] ?? []).includes('pnpm verify:module-conformance'));
  compareEquals('gate.packageBoundaryBuilt.sampleConformance', true, (gateSequences['package-boundary-built'] ?? []).includes('pnpm verify:sample-module:conformance'));
  compareEquals('codeowners.moduleConformanceChecklist', true, files.codeowners.includes('/tools/module-conformance-checklist.mjs @ppppangu'));
  compareEquals('codeowners.moduleConformanceVerifier', true, files.codeowners.includes('/tools/verify-module-conformance.mjs @ppppangu'));
  compareEquals('codeowners.sampleConformanceTest', true, files.codeowners.includes('/tools/verify-sample-module-conformance.test.mjs @ppppangu'));
}

function checkSampleVerifierCoverage() {
  const sampleEvidence = `${files.moduleConformanceVerifier}\n${files.sampleVerifier}\n${files.sampleConformanceTest}\n${files.sampleRuntimeTest}\n${files.sampleModuleTest}\n${files.sampleFixtures}`;
  for (const fixtureId of moduleConformanceRequiredFixtureIds) {
    compareEquals(`sample.fixtures.required.${fixtureId}`, true, files.sampleFixtures.includes(fixtureId));
  }

  for (const entry of moduleConformanceChecks) {
    const missing = entry.failureNames.filter((failureName) => !isFailureNameCovered(failureName, sampleEvidence));
    compareEquals(`sample.coverage.${entry.id}`, [], missing);
  }
}

function isFailureNameCovered(failureName, sampleEvidence) {
  if (sampleEvidence.includes(failureName)) return true;
  if (failureName.startsWith('fixtures.includes.')) {
    return files.sampleFixtures.includes(failureName.slice('fixtures.includes.'.length));
  }
  return false;
}

function checkConformanceFailureFixtures() {
  const fixtureIds = new Set(moduleConformanceChecks.flatMap((entry) => entry.failureFixtures));
  for (const fixtureId of fixtureIds) {
    compareEquals(`sample-conformance.fixture.${fixtureId}`, true, files.sampleConformanceTest.includes(fixtureId));
  }

  for (const entry of moduleConformanceChecks) {
    for (const fixtureId of entry.failureFixtures) {
      compareEquals(`docs.checklist.${entry.id}.failure-fixture.${fixtureId}`, true, files.moduleAuthoringDocs.includes(fixtureId));
    }
  }
}

function checkMissingRenderPackDiagnostics() {
  for (const expected of [
    'WCP-HANDLE-001',
    "diagnostic.severity, 'error'",
    "diagnostic.origin, 'render-runtime'",
    "diagnostic.category, 'handle'",
    "diagnostic.details.reason, 'missing-handle'",
    "diagnostic.details.owner.ownerId, 'data-lab-prod'",
    "diagnostic.details.renderHandle.kind",
    'runQuery.mock.callCount(), 0',
  ]) {
    compareEquals(`missing-render-pack.test.${slug(expected)}`, true, files.sampleRuntimeTest.includes(expected));
  }
}

function runSampleModuleVerifier() {
  const result = spawnSync(process.execPath, ['tools/verify-sample-module.mjs'], {
    cwd: workspace,
    encoding: 'utf8',
  });
  const parsed = parseJsonObject(result.stdout);
  compareEquals('sample-verifier.exit-code', 0, result.status);
  compareEquals('sample-verifier.ok', true, parsed?.ok);
  compareEquals('sample-verifier.failures', [], parsed?.failures ?? []);
}

function runSampleModuleConformanceTests() {
  const result = spawnSync(process.execPath, ['--test', 'tools/verify-sample-module-conformance.test.mjs'], {
    cwd: workspace,
    encoding: 'utf8',
  });
  compareEquals('sample-conformance.exit-code', 0, result.status);
}

async function readText(relativeFile) {
  return readFile(path.join(workspace, relativeFile), 'utf8');
}

function parseJsonObject(text) {
  const start = text.indexOf('{');
  if (start === -1) return undefined;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return undefined;
  }
}

function duplicates(values) {
  const seen = new Set();
  const duplicated = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicated.add(value);
    seen.add(value);
  }
  return [...duplicated].sort();
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
