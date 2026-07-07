import type { ResolvedModuleRuntime } from '@maya/assistant-composition';
import { bindDataLabModuleRuntime, createDataLabModule, defineDataLabRuntime } from './index.ts';

export const dataLabFixtureIds = [
  'fixture-module-authoring-package-exports',
  'fixture-module-authoring-root-headless',
  'fixture-module-authoring-compatibility-metadata',
  'fixture-module-authoring-render-pack-coverage',
  'fixture-module-authoring-css-scope',
  'fixture-module-authoring-multi-instance',
] as const;

const prodRuntime = defineDataLabRuntime({
  instanceId: 'data-lab-prod',
  status: 'ready',
  grants: ['data-lab.query', 'data-lab.write'],
  missing: [],
  actions: [],
  message: 'Production Data Lab is ready.',
});

const stagingRuntime = defineDataLabRuntime({
  instanceId: 'data-lab-staging',
  status: 'readOnly',
  grants: ['data-lab.query'],
  missing: ['data-lab.write'],
  actions: [],
  message: 'Staging Data Lab is read-only for this session.',
});

const needsConfigurationRuntime = defineDataLabRuntime({
  instanceId: 'data-lab-needs-configuration',
  status: 'needsConfiguration',
  grants: [],
  missing: ['data-lab.api-key', 'data-lab.base-url'],
  actions: [{ id: 'configure:data-lab.api-key', label: 'Configure Data Lab', kind: 'configure' }],
  message: 'Data Lab needs a host-owned API key and base URL.',
});

const prod = createDataLabModule({
  instanceId: 'data-lab-prod',
  label: 'Data Lab',
  routeBasePath: '/data-lab',
  toolClaim: 'tool:data_lab.query',
});

const staging = createDataLabModule({
  instanceId: 'data-lab-staging',
  label: 'Data Lab Staging',
  routeBasePath: '/data-lab-staging',
  toolClaim: 'tool:data_lab.query.staging',
});

const needsConfiguration = createDataLabModule({
  instanceId: 'data-lab-needs-configuration',
  label: 'Data Lab Setup',
  routeBasePath: '/data-lab-setup',
  toolClaim: 'tool:data_lab.query.setup',
});

export const dataLabModuleFixtures = {
  readySingle: {
    id: 'fixture-module-authoring-render-pack-coverage',
    module: prod,
    runtime: prodRuntime,
    resolvedModule: bindDataLabModuleRuntime(prod, prodRuntime),
  },
  needsConfiguration: {
    id: 'fixture-module-authoring-root-headless',
    module: needsConfiguration,
    runtime: needsConfigurationRuntime,
    resolvedModule: bindDataLabModuleRuntime(needsConfiguration, needsConfigurationRuntime),
  },
  multiInstance: {
    id: 'fixture-module-authoring-multi-instance',
    modules: [prod, staging],
    runtimes: [prodRuntime, stagingRuntime] satisfies readonly ResolvedModuleRuntime[],
    resolvedModules: [
      bindDataLabModuleRuntime(prod, prodRuntime),
      bindDataLabModuleRuntime(staging, stagingRuntime),
    ],
  },
} as const;
