import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { composeWorkspace, validateWorkspaceNamespace } from '@maya/assistant-composition';
import * as fixtures from '../dist/fixtures.js';
import * as root from '../dist/index.js';

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

test('WCP-021 sample module package exports are explicit', () => {
  assert.deepEqual(Object.keys(packageJson.exports).sort(), ['.', './fixtures', './package.json', './render-pack', './styles.css']);
  assert.deepEqual(Object.keys(root).sort(), [
    'bindDataLabModuleRuntime',
    'createDataLabContributions',
    'createDataLabModule',
    'dataLabDefaultRouteBasePath',
    'dataLabDefaultToolClaim',
    'dataLabModuleApiVersion',
    'dataLabModuleCompatibility',
    'dataLabModuleContract',
    'dataLabModuleOwner',
    'dataLabModulePackageMetadata',
    'dataLabPackageId',
    'dataLabPackageVersion',
    'dataLabRenderHandles',
    'defineDataLabRuntime',
  ]);
  assert.equal('default' in root, false);
});

test('WCP-021 sample module metadata mirrors package metadata', () => {
  assert.equal(root.dataLabPackageId, '@maya/data-lab-module');
  assert.equal(root.dataLabPackageVersion, packageJson.version);
  assert.deepEqual(packageJson.mayaModule, {
    packageId: root.dataLabModuleCompatibility.packageId,
    moduleApiVersions: [...root.dataLabModuleCompatibility.moduleApiVersions],
    renderHandleVersions: [...root.dataLabModuleCompatibility.renderHandleVersions],
    compositionSchemaVersions: [...root.dataLabModuleCompatibility.compositionSchemaVersions],
    diagnosticSchemaVersions: [...root.dataLabModuleCompatibility.diagnosticSchemaVersions],
  });
});

test('WCP-021 sample module factory requires explicit valid instance identity', () => {
  assert.throws(() => root.createDataLabModule({ instanceId: '' }), /instanceId/i);
  assert.throws(() => root.createDataLabModule({ instanceId: 'DataLab' }), /instanceId/i);
  assert.throws(() => root.createDataLabModule({ instanceId: 'data-lab-prod', routeBasePath: '/DataLab' }), /routeBasePath/i);
  assert.throws(() => root.createDataLabModule({ instanceId: 'data-lab-prod', toolClaim: 'tool:DataLab' }), /toolClaim/i);
});

test('WCP-021 sample module declares all required contribution categories without owning persistence', () => {
  const module = root.createDataLabModule({ instanceId: 'data-lab-prod' });
  assert.equal(module.packageId, '@maya/data-lab-module');
  assert.equal(module.moduleApiVersion, '0.1');
  assert.equal(module.contract.hostStorage, undefined);
  assert.equal(JSON.stringify(module).includes('localStorage'), false);
  assert.equal(JSON.stringify(module).includes('sessionStorage'), false);

  for (const key of ['routes', 'sidebarItems', 'configurationSurfaces', 'integrationSurfaces', 'toolRenderers', 'fallbackSurfaces']) {
    assert.ok(module.contributions[key]?.length > 0, `${key} should be declared`);
  }
  assert.equal(module.contributions.messageRenderers, undefined);
  assert.equal(module.contributions.messageAppenders, undefined);
  assert.equal(module.contributions.activityRenderers, undefined);

  const serialized = JSON.stringify(module.contributions);
  assert.equal(/\b(component|loader|load|lazy)\b/.test(serialized), false);
});

test('WCP-021 sample module composes as host-resolved input', () => {
  const module = root.createDataLabModule({ instanceId: 'data-lab-prod' });
  const runtime = root.defineDataLabRuntime({
    instanceId: 'data-lab-prod',
    status: 'ready',
    grants: ['data-lab.query'],
    missing: [],
    actions: [],
  });
  const resolvedModule = root.bindDataLabModuleRuntime(module, runtime);

  const namespace = validateWorkspaceNamespace({ builtins: [], modules: [resolvedModule] });
  assert.equal(namespace.ok, true);

  const result = composeWorkspace({ builtins: [], modules: [resolvedModule] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.composition.routes.map((route) => route.key), ['data-lab-prod:routes/home']);
  assert.deepEqual(result.composition.sidebarItems.map((item) => item.routeKey), ['data-lab-prod:routes/home']);
  assert.ok(result.composition.requiredRenderHandles.length >= 4);
});

test('WCP-021 sample module fixtures are generated from public factories', () => {
  assert.deepEqual(fixtures.dataLabFixtureIds, [
    'fixture-module-authoring-package-exports',
    'fixture-module-authoring-root-headless',
    'fixture-module-authoring-compatibility-metadata',
    'fixture-module-authoring-render-pack-coverage',
    'fixture-module-authoring-css-scope',
    'fixture-module-authoring-multi-instance',
  ]);
  assert.equal(fixtures.dataLabModuleFixtures.readySingle.module.packageId, root.dataLabPackageId);
  assert.equal(fixtures.dataLabModuleFixtures.readySingle.resolvedModule.instanceId, 'data-lab-prod');
  assert.deepEqual(
    fixtures.dataLabModuleFixtures.multiInstance.resolvedModules.map((module) => module.instanceId),
    ['data-lab-prod', 'data-lab-staging'],
  );
});
