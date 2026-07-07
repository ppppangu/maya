import {
  composeWorkspace,
  type CompositionPolicy,
  type CompositionPolicyEffect,
  type ResolvedModuleInstance,
  type RequiredRenderHandle,
  type SupportedCompositionVersions,
  type WorkspaceComposition,
  type WorkspaceDiagnostic,
} from '@maya/assistant-composition';
import { claudeWorkspaceBuiltins, claudeWorkspaceDefaultPolicy } from './builtins.ts';

export interface ClaudeWorkspaceRenderCoverageResult {
  readonly ok: boolean;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
}

export interface ClaudeWorkspaceRenderableRuntime<TCoverage extends ClaudeWorkspaceRenderCoverageResult = ClaudeWorkspaceRenderCoverageResult> {
  validateCoverage(composition: WorkspaceComposition): TCoverage;
}

export type ClaudeWorkspaceRuntimeCoverage<TRenderRuntime extends ClaudeWorkspaceRenderableRuntime> = ReturnType<
  TRenderRuntime['validateCoverage']
>;

export type ClaudeWorkspaceRenderRuntimeOptions<TRenderPack> = {
  readonly packs: readonly TRenderPack[];
};

export type ClaudeWorkspaceRenderRuntimeFactory<
  TRenderRuntime extends ClaudeWorkspaceRenderableRuntime,
  TRenderPack,
  TCreateOptions extends ClaudeWorkspaceRenderRuntimeOptions<TRenderPack> = ClaudeWorkspaceRenderRuntimeOptions<TRenderPack>,
> = (options: TCreateOptions) => TRenderRuntime;

export interface CreateClaudeWorkspaceRuntimeOptions<
  TRenderRuntime extends ClaudeWorkspaceRenderableRuntime = ClaudeWorkspaceRenderableRuntime,
  TRenderPack = unknown,
  TCreateOptions extends ClaudeWorkspaceRenderRuntimeOptions<TRenderPack> = ClaudeWorkspaceRenderRuntimeOptions<TRenderPack>,
> {
  readonly modules?: readonly ResolvedModuleInstance[];
  readonly policy?: CompositionPolicy;
  readonly createRenderRuntime: ClaudeWorkspaceRenderRuntimeFactory<TRenderRuntime, TRenderPack, TCreateOptions>;
  readonly renderPacks: readonly TRenderPack[];
  readonly renderRuntimeOptions?: Omit<TCreateOptions, 'packs'>;
  readonly supportedVersions?: SupportedCompositionVersions;
}

export interface ClaudeWorkspaceRuntime<
  TRenderRuntime extends ClaudeWorkspaceRenderableRuntime = ClaudeWorkspaceRenderableRuntime,
> {
  readonly ok: boolean;
  readonly compositionOk: boolean;
  readonly composition: WorkspaceComposition | null;
  readonly renderRuntime: TRenderRuntime;
  readonly diagnostics: readonly WorkspaceDiagnostic[];
  readonly policyEffects: readonly CompositionPolicyEffect[];
  readonly requiredRenderHandles: readonly RequiredRenderHandle[];
  readonly requiredHandleCoverage: ClaudeWorkspaceRuntimeCoverage<TRenderRuntime> | null;
}

export function createClaudeWorkspaceRuntime<
  TRenderRuntime extends ClaudeWorkspaceRenderableRuntime,
  TRenderPack,
  TCreateOptions extends ClaudeWorkspaceRenderRuntimeOptions<TRenderPack>,
>(
  options: CreateClaudeWorkspaceRuntimeOptions<TRenderRuntime, TRenderPack, TCreateOptions>,
): ClaudeWorkspaceRuntime<TRenderRuntime> {
  if (!options || typeof options.createRenderRuntime !== 'function' || !Array.isArray(options.renderPacks)) {
    throw new TypeError('createClaudeWorkspaceRuntime requires explicit createRenderRuntime and renderPacks.');
  }

  const compositionResult = composeWorkspace({
    builtins: [claudeWorkspaceBuiltins],
    modules: options.modules ?? [],
    policy: options.policy ?? claudeWorkspaceDefaultPolicy,
    supportedVersions: options.supportedVersions,
  });
  const renderRuntime = options.createRenderRuntime({
    ...(options.renderRuntimeOptions ?? {}),
    packs: options.renderPacks,
  } as unknown as TCreateOptions);

  if (!compositionResult.ok) {
    return {
      ok: false,
      compositionOk: false,
      composition: null,
      renderRuntime,
      diagnostics: compositionResult.diagnostics,
      policyEffects: compositionResult.policyEffects,
      requiredRenderHandles: [],
      requiredHandleCoverage: null,
    };
  }

  const requiredHandleCoverage = renderRuntime.validateCoverage(compositionResult.composition) as ClaudeWorkspaceRuntimeCoverage<TRenderRuntime>;

  return {
    ok: requiredHandleCoverage.ok,
    compositionOk: true,
    composition: compositionResult.composition,
    renderRuntime,
    diagnostics: [...compositionResult.diagnostics, ...requiredHandleCoverage.diagnostics],
    policyEffects: compositionResult.policyEffects,
    requiredRenderHandles: compositionResult.composition.requiredRenderHandles,
    requiredHandleCoverage,
  };
}
