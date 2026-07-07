import type { ModuleRuntimeStatus } from './runtime.ts';

export type ModuleRequirementId = string;

export interface ModuleRequirement {
  readonly id: ModuleRequirementId;
  readonly label?: string;
  readonly description?: string;
}

export interface ModuleCapabilityRequirement extends ModuleRequirement {}

export interface ModulePermissionRequirement extends ModuleRequirement {
  readonly scope: string;
}

export interface ModuleRequirementCollection {
  readonly required?: readonly ModuleRequirement[];
  readonly optional?: readonly ModuleRequirement[];
}

export type ModuleConfigurationKind = 'api-key' | 'base-url' | 'model' | 'tenant-policy' | 'custom';

export interface ModuleConfigurationRequirement extends ModuleRequirement {
  readonly kind: ModuleConfigurationKind;
  readonly secret?: boolean;
}

export type ModuleHostStorageDurability = 'session' | 'persistent';

export interface ModuleHostStorageRequirement extends ModuleRequirement {
  readonly owner: 'host';
  readonly durability: ModuleHostStorageDurability;
}

export interface ModuleFallbackSemantics {
  readonly needsConfiguration?: string;
  readonly unauthorized?: string;
  readonly readOnly?: string;
  readonly disabled?: string;
  readonly error?: string;
}

export interface ModuleContract {
  readonly capabilities?: ModuleRequirementCollection;
  readonly grants?: ModuleRequirementCollection;
  readonly permissions?: readonly ModulePermissionRequirement[];
  readonly configuration?: readonly ModuleConfigurationRequirement[];
  readonly hostStorage?: readonly ModuleHostStorageRequirement[];
  readonly runtime?: {
    readonly supports: readonly ModuleRuntimeStatus[];
  };
  readonly fallback?: ModuleFallbackSemantics;
}
