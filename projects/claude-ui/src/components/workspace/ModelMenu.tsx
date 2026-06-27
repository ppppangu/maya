import { ChevronDown } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceModel, WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction, useMenuKeyboard } from '../primitives/interaction';
import { defaultEffortForModel } from './viewMetadata';

export function ModelMenu({
  models,
  settings,
  onSettingsPatch,
}: {
  models: WorkspaceModel[];
  settings: WorkspaceSettingsSummary;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
}) {
  const [moreModelsOpen, setMoreModelsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef);

  const selectModel = (modelId: string) => {
    const model = models.find((item) => item.id === modelId);
    if (model?.available === false) return;

    runAsyncAction(() =>
      onSettingsPatch({
        selectedModel: modelId,
        effort: defaultEffortForModel(modelId),
      }),
    );
  };

  return (
    <div ref={menuRef} id="aui-model-menu" className="aui-popover aui-model-menu" role="menu">
      {models.map((model) => {
        const modelUnavailable = model.available === false;
        return (
          <button
            key={model.id}
            type="button"
            role="menuitemradio"
            aria-checked={settings.selectedModel === model.id}
            aria-disabled={modelUnavailable ? 'true' : undefined}
            onClick={() => selectModel(model.id)}
          >
            <span>
              <strong>{model.shortLabel}</strong>
              {model.disabledReason ? <small className="aui-model-disabled-reason">{model.disabledReason}</small> : null}
              <small>{model.description}</small>
            </span>
            {settings.selectedModel === model.id ? (
              <span className="aui-check" aria-hidden="true">
                ✓
              </span>
            ) : null}
          </button>
        );
      })}
      <div className="aui-popover-divider" />
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={settings.effort === 'max'}
        onClick={() => runAsyncAction(() => onSettingsPatch({ effort: settings.effort === 'max' ? 'default' : 'max' }))}
      >
        <span>
          <strong>Effort</strong>
        </span>
        <span>{settings.effort === 'max' ? 'Max' : 'Default'}</span>
        <ChevronDown size={14} className="aui-rotate-left" />
      </button>
      <div className="aui-popover-divider" />
      <button type="button" role="menuitem" aria-expanded={moreModelsOpen} aria-haspopup="menu" onClick={() => setMoreModelsOpen((open) => !open)}>
        <span>
          <strong>More models</strong>
        </span>
        <ChevronDown size={14} className="aui-rotate-left" />
      </button>
      {moreModelsOpen ? (
        <KeyboardMenu className="aui-model-more-panel" aria-label="More models" onEscape={() => setMoreModelsOpen(false)}>
          {models.map((model) => {
            const modelUnavailable = model.available === false;
            return (
              <button
                key={`more-${model.id}`}
                type="button"
                role="menuitemradio"
                aria-checked={settings.selectedModel === model.id}
                aria-disabled={modelUnavailable ? 'true' : undefined}
                onClick={() => selectModel(model.id)}
              >
                <span>
                  <strong>{model.label}</strong>
                  {model.disabledReason ? <small className="aui-model-disabled-reason">{model.disabledReason}</small> : null}
                  <small>{model.description}</small>
                </span>
                {settings.selectedModel === model.id ? (
                  <span className="aui-check" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </KeyboardMenu>
      ) : null}
    </div>
  );
}

export function modelLabel(modelId: string, models: WorkspaceModel[]) {
  return models.find((model) => model.id === modelId)?.label ?? modelId;
}

export function modelShortLabel(modelId: string, models: WorkspaceModel[]) {
  return models.find((model) => model.id === modelId)?.shortLabel ?? modelLabel(modelId, models);
}
