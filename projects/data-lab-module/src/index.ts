import type {
  CompositionJsonObject,
  ModuleContract,
  ModuleApiVersion,
  RendererClaim,
  RoutePath,
  WorkspaceContributions,
} from '@maya/assistant-composition';
import { isValidInstanceId, isValidRendererClaim, isValidRoutePath } from '@maya/assistant-composition';
import { createDataLabContributions, dataLabDefaultRouteBasePath, dataLabDefaultToolClaim } from './contributions.ts';
import { dataLabModuleContract } from './contract.ts';
import { dataLabModuleApiVersion, dataLabPackageId, dataLabPackageVersion } from './metadata.ts';

export {
  dataLabDefaultRouteBasePath,
  dataLabDefaultToolClaim,
  createDataLabContributions,
} from './contributions.ts';
export type { DataLabContributionOptions } from './contributions.ts';
export { dataLabModuleContract } from './contract.ts';
export { dataLabRenderHandles } from './handles.ts';
export {
  dataLabModuleApiVersion,
  dataLabModuleCompatibility,
  dataLabModuleOwner,
  dataLabModulePackageMetadata,
  dataLabPackageId,
  dataLabPackageVersion,
} from './metadata.ts';
export type { DataLabModuleCompatibility, DataLabModulePackageMetadata } from './metadata.ts';
export { bindDataLabModuleRuntime, defineDataLabRuntime } from './runtime-adapter.ts';
export type { DataLabRuntimeDefinition } from './runtime-adapter.ts';

export interface CreateDataLabModuleOptions {
  readonly instanceId: string;
  readonly label?: string;
  readonly routeBasePath?: RoutePath;
  readonly toolClaim?: RendererClaim;
}

export interface DataLabModuleInstance {
  readonly packageId: typeof dataLabPackageId;
  readonly packageVersion: typeof dataLabPackageVersion;
  readonly moduleApiVersion: ModuleApiVersion;
  readonly instanceId: string;
  readonly label?: string;
  readonly contract: ModuleContract;
  readonly contributions: WorkspaceContributions;
  readonly metadata: CompositionJsonObject;
}

export function createDataLabModule(options: CreateDataLabModuleOptions): DataLabModuleInstance {
  const instanceId = options.instanceId;
  if (!isValidInstanceId(instanceId)) {
    throw new TypeError(`Data Lab module requires a valid explicit instanceId; received '${instanceId}'.`);
  }

  const routeBasePath = options.routeBasePath ?? dataLabDefaultRouteBasePath;
  if (!isValidRoutePath(routeBasePath)) {
    throw new TypeError(`Data Lab routeBasePath must be a valid composition route path; received '${routeBasePath}'.`);
  }

  const toolClaim = options.toolClaim ?? dataLabDefaultToolClaim;
  if (!isValidRendererClaim(toolClaim)) {
    throw new TypeError(`Data Lab toolClaim must be a valid renderer claim; received '${toolClaim}'.`);
  }

  const label = options.label ?? 'Data Lab';
  return {
    packageId: dataLabPackageId,
    packageVersion: dataLabPackageVersion,
    moduleApiVersion: dataLabModuleApiVersion,
    instanceId,
    label,
    contract: dataLabModuleContract,
    contributions: createDataLabContributions({
      instanceId,
      label,
      routeBasePath,
      toolClaim,
    }),
    metadata: {
      packageId: dataLabPackageId,
      sampleModule: true,
    },
  };
}
