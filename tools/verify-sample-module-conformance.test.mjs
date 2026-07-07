#!/usr/bin/env node

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmpRoot = path.join(workspace, '.tmp');

const fixturePaths = [
  'package.json',
  'README.md',
  '.github/CODEOWNERS',
  '.docs/README.md',
  '.docs/verification.md',
  '.docs/packages/data-lab-module.md',
  '.docs/architecture/workspace-composition-module-authoring.md',
  'tools/verify-sample-module.mjs',
  'tools/gate-commands.mjs',
  'tools/workspace-package-registry.mjs',
  'projects/data-lab-module/package.json',
  'projects/data-lab-module/tsconfig.build.json',
  'projects/data-lab-module/src',
  'projects/data-lab-module/dist',
  'projects/data-lab-module/test',
  'projects/assistant-composition/package.json',
  'projects/assistant-composition/dist',
  'projects/claude-ui/dist/render-runtime.js',
];

const cases = [
  {
    id: 'sample-module-fail-missing-fixtures-export',
    expectedFailures: ['package.exports'],
    mutate: async (root) => {
      const file = at(root, 'projects/data-lab-module/package.json');
      const manifest = JSON.parse(await readFile(file, 'utf8'));
      delete manifest.exports['./fixtures'];
      await writeJson(file, manifest);
    },
  },
  {
    id: 'sample-module-fail-headless-react-import',
    expectedFailures: ['source.headless-root-and-fixtures'],
    mutate: async (root) => {
      await append(at(root, 'projects/data-lab-module/src/index.ts'), "\nimport React from 'react';\nvoid React;\n");
    },
  },
  {
    id: 'sample-module-fail-forbidden-platform-api',
    expectedFailures: ['source.no-forbidden-platform-drift'],
    mutate: async (root) => {
      await append(
        at(root, 'projects/data-lab-module/src/contributions.ts'),
        '\nconst conformanceForbiddenStorage = localStorage;\nvoid conformanceForbiddenStorage;\n',
      );
    },
  },
  {
    id: 'sample-module-fail-unscoped-css',
    expectedFailures: ['styles.all-selectors-scoped'],
    mutate: async (root) => {
      await append(at(root, 'projects/data-lab-module/src/styles.css'), '\n.maya-data-lab-unscoped { color: red; }\n');
    },
  },
  {
    id: 'sample-module-fail-stale-css-dist',
    expectedFailures: ['dist.styles-not-older-than-source'],
    keepStaleArtifacts: true,
    mutate: async (root) => {
      const sourceFile = at(root, 'projects/data-lab-module/src/styles.css');
      const distFile = at(root, 'projects/data-lab-module/dist/styles.css');
      const distStat = await stat(distFile);
      const future = new Date(distStat.mtimeMs + 10_000);
      await utimes(sourceFile, future, future);
    },
  },
  {
    id: 'sample-module-fail-missing-render-provider',
    expectedFailures: ['runtime.explicit-render-packs-cover-handles', 'runtime.coverage-no-missing'],
    mutate: async (root) => {
      const file = at(root, 'projects/data-lab-module/dist/render-pack.js');
      const source = await readFile(file, 'utf8');
      const next = source.replace(
        "            provider(dataLabRenderHandles.routeHome, DataLabHomeRoute, 'route'),\n",
        '',
      );
      assert.notEqual(next, source, 'fixture mutation must remove the route render provider');
      await writeFile(file, next);
    },
  },
  {
    id: 'sample-module-fail-fixture-id-drift',
    expectedFailures: ['fixtures.includes.fixture-module-authoring-css-scope'],
    mutate: async (root) => {
      const file = at(root, 'projects/data-lab-module/src/fixtures.ts');
      const source = await readFile(file, 'utf8');
      const next = source.replace('fixture-module-authoring-css-scope', 'fixture-module-authoring-style-drifted');
      assert.notEqual(next, source, 'fixture mutation must drift the CSS fixture id');
      await writeFile(file, next);
    },
  },
  {
    id: 'sample-module-fail-doc-controller-runtime',
    expectedFailures: ['docs.controller.no-controller-runtime-fallback'],
    mutate: async (root) => {
      await append(
        at(root, '.docs/packages/data-lab-module.md'),
        '\nLegacy controller.runtime fallback is forbidden by conformance.\n',
      );
    },
  },
  {
    id: 'sample-module-fail-gate-unwired',
    expectedFailures: ['gate.packageBoundaryBuilt.sampleVerifier'],
    mutate: async (root) => {
      const file = at(root, 'tools/workspace-package-registry.mjs');
      const source = await readFile(file, 'utf8');
      const next = source.replace("      'pnpm verify:sample-module',\n", '');
      assert.notEqual(next, source, 'fixture mutation must remove the sample module gate');
      await writeFile(file, next);
    },
  },
];

test('WCP-022 sample module conformance failure fixtures exercise the real verifier', async (t) => {
  await mkdir(tmpRoot, { recursive: true });
  const suiteRoot = await mkdtemp(path.join(tmpRoot, 'sample-module-conformance-'));

  try {
    await t.test('sample-module-baseline-passes', async () => {
      const root = await createWorkspaceFixture(suiteRoot, 'sample-module-baseline-passes');
      try {
        const result = runSampleVerifier(root);
        assert.equal(result.status, 0, `baseline fixture must pass verify-sample-module\n${result.stdout}\n${result.stderr}`);
        assert.ok(result.summary, `baseline fixture must produce verifier JSON\n${result.stdout}\n${result.stderr}`);
        assert.equal(result.summary.ok, true, 'baseline fixture must report ok: true');
        assert.deepEqual(result.summary.failures, [], 'baseline fixture must not report failures');
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    });

    for (const fixture of cases) {
      await t.test(fixture.id, async () => {
        const root = await createWorkspaceFixture(suiteRoot, fixture.id);
        try {
          await fixture.mutate(root);
          if (!fixture.keepStaleArtifacts) await markDataLabDistFresh(root);

          const result = runSampleVerifier(root);
          assert.notEqual(result.status, 0, `${fixture.id} must fail verify-sample-module`);
          assert.ok(result.summary, `${fixture.id} must produce verifier JSON\n${result.stdout}\n${result.stderr}`);
          assert.equal(result.summary.ok, false, `${fixture.id} must report ok: false`);

          const actualFailures = sorted(result.summary.failures?.map((failure) => failure.name) ?? []);
          const expectedFailures = sorted(fixture.expectedFailures);
          assert.deepEqual(
            actualFailures,
            expectedFailures,
            `${fixture.id} expected exact failures ${expectedFailures.join(', ')}; got ${actualFailures.join(', ')}\n${result.stdout}\n${result.stderr}`,
          );
        } finally {
          await rm(root, { recursive: true, force: true });
        }
      });
    }
  } finally {
    await rm(suiteRoot, { recursive: true, force: true });
  }
});

async function createWorkspaceFixture(suiteRoot, id) {
  const root = await mkdtemp(path.join(suiteRoot, `${id}-`));
  for (const relativePath of fixturePaths) {
    const source = at(workspace, relativePath);
    const target = at(root, relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await cp(source, target, { recursive: true });
  }
  await copyWorkspacePackage(root, '@maya/assistant-composition', 'projects/assistant-composition');
  await copyFixtureDependency(root, 'react');
  await copyFixtureDependency(root, 'react-dom');
  await markDataLabDistFresh(root);
  return root;
}

async function copyWorkspacePackage(root, packageName, projectPath) {
  const target = at(root, `node_modules/${packageName}`);
  await mkdir(target, { recursive: true });
  await cp(at(root, `${projectPath}/package.json`), at(target, 'package.json'));
  await cp(at(root, `${projectPath}/dist`), at(target, 'dist'), { recursive: true });
}

async function copyFixtureDependency(root, packageName) {
  const source = await realpath(at(workspace, `projects/claude-ui/node_modules/${packageName}`));
  const target = at(root, `node_modules/${packageName}`);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target, { recursive: true, dereference: true });
}

async function markDataLabDistFresh(root) {
  const future = new Date(Date.now() + 30_000);
  for (const file of await listFiles(at(root, 'projects/data-lab-module/dist'))) {
    await utimes(file, future, future);
  }
}

async function listFiles(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await listFiles(entryPath)));
    } else if (entry.isFile()) {
      result.push(entryPath);
    }
  }
  return result;
}

function runSampleVerifier(root) {
  const result = spawnSync(process.execPath, ['tools/verify-sample-module.mjs'], {
    cwd: root,
    encoding: 'utf8',
    env: process.env,
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    summary: parseJsonObject(result.stdout),
  };
}

function parseJsonObject(text) {
  const start = text.indexOf('{');
  if (start === -1) return undefined;
  return JSON.parse(text.slice(start));
}

async function append(file, text) {
  const source = await readFile(file, 'utf8');
  await writeFile(file, source + text);
}

async function writeJson(file, value) {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

function at(root, relativePath) {
  return path.join(root, relativePath);
}

function sorted(values) {
  return [...values].sort();
}
