import type { ClaudeModel, ProviderModelMapping } from './protocol.js';
import { defaultClaudeModels, selectableClaudeModels } from './protocol.js';

const defaultProviderModel = process.env.SILICONFLOW_MODEL ?? 'Qwen/Qwen3-8B';

export const claudeModels: ClaudeModel[] = defaultClaudeModels.map((model) => ({ ...model }));

export const selectableProviderClaudeModels: ClaudeModel[] = selectableClaudeModels.map((model) => ({ ...model }));

export const providerModelMappings: ProviderModelMapping[] = selectableProviderClaudeModels.map((model) => ({
  claudeModelId: model.id,
  providerModel: providerModelFor(model.id),
}));

export function resolveProviderModel(claudeModelId: string) {
  return providerModelMappings.find((mapping) => mapping.claudeModelId === claudeModelId)?.providerModel ?? defaultProviderModel;
}

export function isKnownClaudeModel(claudeModelId: string) {
  return selectableProviderClaudeModels.some((model) => model.id === claudeModelId);
}

function providerModelFor(claudeModelId: string) {
  if (claudeModelId.includes('opus')) return process.env.SILICONFLOW_MODEL_OPUS ?? defaultProviderModel;
  if (claudeModelId.includes('sonnet')) return process.env.SILICONFLOW_MODEL_SONNET ?? defaultProviderModel;
  if (claudeModelId.includes('haiku')) return process.env.SILICONFLOW_MODEL_HAIKU ?? defaultProviderModel;
  return defaultProviderModel;
}
