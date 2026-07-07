import type { ResolvedModuleInstance, ResolvedModuleRuntime } from '@maya/assistant-composition';
import type { DataLabModuleInstance } from './index.ts';

export type DataLabRuntimeDefinition = ResolvedModuleRuntime;

export function defineDataLabRuntime(runtime: DataLabRuntimeDefinition): ResolvedModuleRuntime {
  return {
    instanceId: runtime.instanceId,
    status: runtime.status,
    grants: [...runtime.grants],
    missing: [...runtime.missing],
    actions: [...runtime.actions],
    ...(runtime.message !== undefined ? { message: runtime.message } : {}),
    ...(runtime.data ? { data: runtime.data } : {}),
  };
}

export function bindDataLabModuleRuntime(
  module: DataLabModuleInstance,
  runtime: ResolvedModuleRuntime,
): ResolvedModuleInstance {
  if (module.instanceId !== runtime.instanceId) {
    throw new TypeError(`Data Lab runtime instanceId '${runtime.instanceId}' does not match module instance '${module.instanceId}'.`);
  }

  return {
    packageId: module.packageId,
    packageVersion: module.packageVersion,
    moduleApiVersion: module.moduleApiVersion,
    instanceId: module.instanceId,
    runtime,
    contributions: module.contributions,
  };
}
