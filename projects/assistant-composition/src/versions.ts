export type AssistantCompositionApiVersion = '0.1';
export type CompositionSchemaVersion = '0.1';
export type DiagnosticSchemaVersion = '0.1';
export type ModuleApiVersion = '0.1';
export type PolicySchemaVersion = '0.1';
export type RenderHandleVersion = '0.1';

export type AssistantCompositionPackageLayer = 'headless-composition';
export type AssistantCompositionPackageStatus = 'composition-kernel';

export interface AssistantCompositionPackageInfo {
  readonly apiVersion: AssistantCompositionApiVersion;
  readonly layer: AssistantCompositionPackageLayer;
  readonly packageName: '@maya/assistant-composition';
  readonly status: AssistantCompositionPackageStatus;
}

export const assistantCompositionApiVersion = '0.1' satisfies AssistantCompositionApiVersion;

export const assistantCompositionPackageInfo = {
  apiVersion: assistantCompositionApiVersion,
  layer: 'headless-composition',
  packageName: '@maya/assistant-composition',
  status: 'composition-kernel',
} as const satisfies AssistantCompositionPackageInfo;

export function getAssistantCompositionPackageInfo(): AssistantCompositionPackageInfo {
  return assistantCompositionPackageInfo;
}
