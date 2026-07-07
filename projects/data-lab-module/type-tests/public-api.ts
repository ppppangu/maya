import type { ResolvedModuleInstance, ResolvedModuleRuntime } from '@maya/assistant-composition';
import {
  bindDataLabModuleRuntime,
  createDataLabModule,
  dataLabModuleCompatibility,
  dataLabModuleContract,
  dataLabRenderHandles,
  defineDataLabRuntime,
  type DataLabModuleInstance,
} from '@maya/data-lab-module';
import { dataLabModuleFixtures } from '@maya/data-lab-module/fixtures';
import {
  createDataLabRenderPack,
  type DataLabController,
} from '@maya/data-lab-module/render-pack';

const moduleInstance = createDataLabModule({
  instanceId: 'data-lab-prod',
  routeBasePath: '/data-lab',
  toolClaim: 'tool:data_lab.query',
}) satisfies DataLabModuleInstance;

const runtime = defineDataLabRuntime({
  instanceId: 'data-lab-prod',
  status: 'ready',
  grants: ['data-lab.query'],
  missing: [],
  actions: [],
}) satisfies ResolvedModuleRuntime;

const resolvedModule = bindDataLabModuleRuntime(moduleInstance, runtime) satisfies ResolvedModuleInstance;

const controller: DataLabController = {
  instanceId: 'data-lab-prod',
  connection: {
    apiKeyConfigured: true,
    baseUrlLabel: 'prod host endpoint',
    health: 'ready',
  },
  metrics: {
    datasetCount: 4,
    lastRefreshLabel: 'just now',
  },
  actions: {
    runQuery: () => ({ title: 'Result', summary: 'Done' }),
  },
};

const renderPack = createDataLabRenderPack({ instanceId: 'data-lab-prod', controller });

void moduleInstance;
void runtime;
void resolvedModule;
void controller;
void renderPack;
void dataLabModuleCompatibility;
void dataLabModuleContract;
void dataLabRenderHandles;
void dataLabModuleFixtures;
