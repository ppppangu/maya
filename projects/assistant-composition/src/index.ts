export {
  assistantCompositionApiVersion,
  assistantCompositionPackageInfo,
  getAssistantCompositionPackageInfo,
} from './versions.ts';

export type {
  AssistantCompositionApiVersion,
  AssistantCompositionPackageInfo,
  AssistantCompositionPackageLayer,
  AssistantCompositionPackageStatus,
  CompositionSchemaVersion,
  DiagnosticSchemaVersion,
  ModuleApiVersion,
  PolicySchemaVersion,
  RenderHandleVersion,
} from './versions.ts';

export type { CompositionJsonArray, CompositionJsonObject, CompositionJsonPrimitive, CompositionJsonValue } from './json.ts';

export type { RenderHandle, RenderHandleData } from './render-handle.ts';

export type {
  ModuleRuntimeStatus,
  ResolvedModuleInstance,
  ResolvedModuleRuntime,
  RuntimeAction,
  RuntimeActionKind,
} from './runtime.ts';

export type {
  ModuleCapabilityRequirement,
  ModuleConfigurationKind,
  ModuleConfigurationRequirement,
  ModuleContract,
  ModuleFallbackSemantics,
  ModuleHostStorageDurability,
  ModuleHostStorageRequirement,
  ModulePermissionRequirement,
  ModuleRequirement,
  ModuleRequirementCollection,
  ModuleRequirementId,
} from './module-contract.ts';

export type {
  BaseContribution,
  BuiltinContributionSet,
  CanonicalContributionKey,
  ContributionKind,
  ContributionOwner,
  FallbackSurfaceContribution,
  MessageAppenderContribution,
  MessageAppenderPosition,
  RendererClaim,
  RendererContribution,
  RouteContribution,
  RoutePath,
  SidebarItemContribution,
  SurfaceContribution,
  WorkspaceContributions,
} from './contributions.ts';

export { applyCompositionPolicy, validateCompositionPolicy } from './policy.ts';

export { composeWorkspace } from './compose-workspace.ts';

export type {
  AppliedCompositionPolicyCandidate,
  AppliedCompositionPolicyGraph,
  AppliedCompositionPolicyOrderEntry,
  AppliedCompositionPolicyRendererClaimBinding,
  CompositionPolicy,
  CompositionPolicyApplicationInput,
  CompositionPolicyApplicationResult,
  CompositionPolicyCandidate,
  CompositionPolicyEffect,
  CompositionPolicyGraph,
  CompositionPolicyOperation,
  CompositionPolicyReference,
  CompositionPolicyValidationInput,
  CompositionPolicyValidationResult,
} from './policy.ts';

export type {
  DiagnosticSubject,
  WorkspaceDiagnostic,
  WorkspaceDiagnosticCategory,
  WorkspaceDiagnosticCode,
  WorkspaceDiagnosticOrigin,
  WorkspaceDiagnosticSeverity,
} from './diagnostics.ts';

export {
  formatCanonicalContributionKey,
  isValidBuiltinOwnerId,
  isValidInstanceId,
  isValidLocalId,
  isValidRendererClaim,
  isValidRoutePath,
  parseCanonicalContributionKey,
  parseRendererClaim,
  validateWorkspaceNamespace,
} from './namespace.ts';

export type {
  CanonicalContributionKeyParts,
  RendererClaimKind,
  RendererClaimParts,
  WorkspaceNamespaceValidationInput,
  WorkspaceNamespaceValidationResult,
} from './namespace.ts';

export type {
  BaseComposedContribution,
  ComposedFallbackSurface,
  ComposedMessageAppender,
  ComposedRenderer,
  ComposedRendererClaimBinding,
  ComposedRoute,
  ComposedRuntimeSummary,
  ComposedSidebarItem,
  ComposedSurface,
  ComposeWorkspaceInput,
  ComposeWorkspaceResult,
  RequiredRenderHandle,
  SupportedCompositionVersions,
  WorkspaceComposition,
  WorkspaceCompositionModule,
} from './composition.ts';
