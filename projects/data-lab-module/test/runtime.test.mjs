import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import { composeWorkspace } from '@maya/assistant-composition';
import { createReactRenderRuntime } from '@maya/assistant-ui/render-runtime';
import {
  bindDataLabModuleRuntime,
  createDataLabModule,
  defineDataLabRuntime,
} from '../dist/index.js';
import { createDataLabRenderPack } from '../dist/render-pack.js';

test('WCP-021 sample module supports same package enabled twice with distinct instance IDs', () => {
  const prod = resolvedDataLabModule({
    instanceId: 'data-lab-prod',
    routeBasePath: '/data-lab',
    toolClaim: 'tool:data_lab.query',
    status: 'ready',
  });
  const staging = resolvedDataLabModule({
    instanceId: 'data-lab-staging',
    routeBasePath: '/data-lab-staging',
    toolClaim: 'tool:data_lab.query.staging',
    status: 'ready',
  });

  const result = composeWorkspace({ builtins: [], modules: [prod.module, staging.module] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.composition.modules.map((module) => module.instanceId), ['data-lab-prod', 'data-lab-staging']);
  assert.deepEqual(result.composition.routes.map((route) => route.effectivePath), ['/data-lab', '/data-lab-staging']);
  assert.deepEqual(
    result.composition.rendererClaims.map((binding) => binding.claim).sort(),
    ['tool:data_lab.query', 'tool:data_lab.query.staging'],
  );

  const runtime = createReactRenderRuntime({
    mode: 'test',
    packs: [
      createDataLabRenderPack({ instanceId: 'data-lab-prod', controller: prod.controller }),
      createDataLabRenderPack({ instanceId: 'data-lab-staging', controller: staging.controller }),
    ],
  });
  const coverage = runtime.validateCoverage(result.composition);
  assert.equal(coverage.ok, true);
  assert.equal(coverage.missing.length, 0);
});

test('WCP-021 sample module render pack is scoped by module instance owner', () => {
  const prod = resolvedDataLabModule({
    instanceId: 'data-lab-prod',
    routeBasePath: '/data-lab',
    toolClaim: 'tool:data_lab.query',
    status: 'ready',
  });
  const staging = resolvedDataLabModule({
    instanceId: 'data-lab-staging',
    routeBasePath: '/data-lab-staging',
    toolClaim: 'tool:data_lab.query.staging',
    status: 'ready',
  });

  const result = composeWorkspace({ builtins: [], modules: [prod.module, staging.module] });
  assert.equal(result.ok, true);

  const runtime = createReactRenderRuntime({
    mode: 'test',
    packs: [createDataLabRenderPack({ instanceId: 'data-lab-prod', controller: prod.controller })],
  });
  const coverage = runtime.validateCoverage(result.composition);
  assert.equal(coverage.ok, false);
  assert.ok(coverage.missing.some((entry) => entry.owner.ownerId === 'data-lab-staging'));
  assert.equal(coverage.missing.some((entry) => entry.owner.ownerId === 'data-lab-prod'), false);
  assert.ok(coverage.diagnostics.some((diagnostic) => diagnostic.code === 'WCP-HANDLE-001'));
});

test('WCP-021 sample module missing render pack produces handle diagnostics without rendering', () => {
  const runQuery = mock.fn();
  const sample = resolvedDataLabModule({
    instanceId: 'data-lab-prod',
    routeBasePath: '/data-lab',
    toolClaim: 'tool:data_lab.query',
    status: 'ready',
    runQuery,
  });
  const result = composeWorkspace({ builtins: [], modules: [sample.module] });
  assert.equal(result.ok, true);

  const runtime = createReactRenderRuntime({ mode: 'test', packs: [] });
  const coverage = runtime.validateCoverage(result.composition);
  assert.equal(coverage.ok, false);
  assert.equal(coverage.missing.length, result.composition.requiredRenderHandles.length);
  assert.equal(coverage.diagnostics.every((diagnostic) => diagnostic.code === 'WCP-HANDLE-001'), true);
  const [diagnostic] = coverage.diagnostics;
  assert.equal(diagnostic.severity, 'error');
  assert.equal(diagnostic.origin, 'render-runtime');
  assert.equal(diagnostic.category, 'handle');
  assert.equal(diagnostic.details.reason, 'missing-handle');
  assert.equal(diagnostic.details.owner.ownerId, 'data-lab-prod');
  assert.equal(diagnostic.details.owner.packageId, '@maya/data-lab-module');
  assert.equal(diagnostic.details.renderHandle.kind, 'configuration-surface');
  assert.equal(diagnostic.subjects[0].ownerKind, 'module');
  assert.equal(diagnostic.subjects[0].ownerId, 'data-lab-prod');
  assert.equal(diagnostic.subjects[0].packageId, '@maya/data-lab-module');
  assert.deepEqual(runtime.events().map((event) => event.type), ['coverage:validated']);
  assert.equal(runQuery.mock.callCount(), 0);
});

test('WCP-021 sample module non-ready runtime uses fallback and configuration surfaces', () => {
  const sample = resolvedDataLabModule({
    instanceId: 'data-lab-needs-configuration',
    routeBasePath: '/data-lab-setup',
    toolClaim: 'tool:data_lab.query.setup',
    status: 'needsConfiguration',
    grants: [],
    missing: ['data-lab.api-key', 'data-lab.base-url'],
    actions: [{ id: 'configure:data-lab.api-key', label: 'Configure Data Lab', kind: 'configure' }],
  });
  const result = composeWorkspace({ builtins: [], modules: [sample.module] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.composition.routes, []);
  assert.deepEqual(result.composition.configurationSurfaces.map((surface) => surface.key), [
    'data-lab-needs-configuration:configuration-surfaces/connection',
  ]);
  assert.deepEqual(result.composition.fallbackSurfaces.map((surface) => surface.key), [
    'data-lab-needs-configuration:fallback-surfaces/needs-configuration',
  ]);

  const runtime = createReactRenderRuntime({
    mode: 'test',
    packs: [createDataLabRenderPack({ instanceId: 'data-lab-needs-configuration', controller: sample.controller })],
  });
  assert.equal(runtime.validateCoverage(result.composition).ok, true);
});

test('WCP-021 sample module coverage validation does not execute component or preload code', () => {
  const runQuery = mock.fn();
  const sample = resolvedDataLabModule({
    instanceId: 'data-lab-prod',
    routeBasePath: '/data-lab',
    toolClaim: 'tool:data_lab.query',
    status: 'ready',
    runQuery,
  });
  const result = composeWorkspace({ builtins: [], modules: [sample.module] });
  assert.equal(result.ok, true);

  const runtime = createReactRenderRuntime({
    mode: 'test',
    packs: [createDataLabRenderPack({ instanceId: 'data-lab-prod', controller: sample.controller })],
  });
  assert.equal(runtime.validateCoverage(result.composition).ok, true);
  assert.equal(runQuery.mock.callCount(), 0);
});

function resolvedDataLabModule({
  instanceId,
  routeBasePath,
  toolClaim,
  status,
  grants = ['data-lab.query'],
  missing = [],
  actions = [],
  runQuery = () => ({ title: 'Sample result', summary: 'Result came from the host controller.' }),
}) {
  const declaration = createDataLabModule({
    instanceId,
    label: instanceId === 'data-lab-staging' ? 'Data Lab Staging' : 'Data Lab',
    routeBasePath,
    toolClaim,
  });
  const runtime = defineDataLabRuntime({
    instanceId,
    status,
    grants,
    missing,
    actions,
    message: `${instanceId} is ${status}.`,
  });
  const controller = {
    instanceId,
    label: declaration.label,
    connection: {
      apiKeyConfigured: status !== 'needsConfiguration',
      baseUrlLabel: `${instanceId}.host.local`,
      health: status === 'error' ? 'offline' : 'ready',
    },
    metrics: {
      datasetCount: status === 'needsConfiguration' ? 0 : 3,
      lastRefreshLabel: 'controlled fixture',
    },
    actions: {
      runQuery,
      openConfiguration: () => {},
      retryHealthCheck: () => {},
      openIntegration: () => {},
      onRuntimeAction: () => {},
    },
  };

  return {
    declaration,
    runtime,
    controller,
    module: bindDataLabModuleRuntime(declaration, runtime),
  };
}
