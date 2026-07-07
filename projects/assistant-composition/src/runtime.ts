import type { CompositionJsonObject } from './json.ts';
import type { ModuleApiVersion } from './versions.ts';
import type { WorkspaceContributions } from './contributions.ts';

export type ModuleRuntimeStatus = 'ready' | 'readOnly' | 'needsConfiguration' | 'unauthorized' | 'disabled' | 'error';

export type RuntimeActionKind = 'configure' | 'authorize' | 'retry' | 'open' | 'custom';

export interface RuntimeAction {
  readonly id: string;
  readonly label: string;
  readonly kind: RuntimeActionKind;
  readonly data?: CompositionJsonObject;
}

export interface ResolvedModuleRuntime {
  readonly instanceId: string;
  readonly status: ModuleRuntimeStatus;
  readonly grants: readonly string[];
  readonly missing: readonly string[];
  readonly actions: readonly RuntimeAction[];
  readonly message?: string;
  readonly data?: CompositionJsonObject;
}

export interface ResolvedModuleInstance {
  readonly packageId: string;
  readonly packageVersion?: string;
  readonly moduleApiVersion: ModuleApiVersion;
  readonly instanceId: string;
  readonly runtime: ResolvedModuleRuntime;
  readonly contributions: WorkspaceContributions;
}
