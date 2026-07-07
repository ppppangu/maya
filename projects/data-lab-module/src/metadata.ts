import type {
  CompositionSchemaVersion,
  ContributionOwner,
  DiagnosticSchemaVersion,
  ModuleApiVersion,
  RenderHandleVersion,
} from '@maya/assistant-composition';

export const dataLabPackageId = '@maya/data-lab-module';
export const dataLabPackageVersion = '0.1.0';
export const dataLabModuleApiVersion = '0.1' satisfies ModuleApiVersion;

export interface DataLabModulePackageMetadata {
  readonly packageId: typeof dataLabPackageId;
  readonly packageVersion: typeof dataLabPackageVersion;
  readonly moduleApiVersion: typeof dataLabModuleApiVersion;
}

export interface DataLabModuleCompatibility {
  readonly packageId: typeof dataLabPackageId;
  readonly packageVersion: typeof dataLabPackageVersion;
  readonly moduleApiVersions: readonly ModuleApiVersion[];
  readonly renderHandleVersions: readonly RenderHandleVersion[];
  readonly compositionSchemaVersions: readonly CompositionSchemaVersion[];
  readonly diagnosticSchemaVersions: readonly DiagnosticSchemaVersion[];
}

export const dataLabModulePackageMetadata = {
  packageId: dataLabPackageId,
  packageVersion: dataLabPackageVersion,
  moduleApiVersion: dataLabModuleApiVersion,
} as const satisfies DataLabModulePackageMetadata;

export const dataLabModuleCompatibility = {
  packageId: dataLabPackageId,
  packageVersion: dataLabPackageVersion,
  moduleApiVersions: ['0.1'],
  renderHandleVersions: ['0.1'],
  compositionSchemaVersions: ['0.1'],
  diagnosticSchemaVersions: ['0.1'],
} as const satisfies DataLabModuleCompatibility;

export function dataLabModuleOwner(instanceId: string): ContributionOwner & { readonly ownerKind: 'module' } {
  return {
    ownerKind: 'module',
    ownerId: instanceId,
    packageId: dataLabPackageId,
    packageVersion: dataLabPackageVersion,
  };
}
