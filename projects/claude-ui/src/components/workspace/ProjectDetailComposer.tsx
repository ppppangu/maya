import { ChevronDown, CircleAlert, Plus, Send, SlidersHorizontal, Square } from 'lucide-react';
import { useRef } from 'react';
import { workspaceHrefForCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceModel, WorkspaceProjectDirectorySection, WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { SharedClaudeComposer } from '../chat/SharedClaudeComposer';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import { ModelMenu, modelLabel } from './ModelMenu';
import { ProjectAddContextMenu } from './ProjectAddContextMenu';
import type { ProjectDetailScreenshotState } from './ProjectKnowledgeCaptureController';
import { ProjectVoiceSettingsMenu } from './ProjectVoiceSettingsMenu';

export type ProjectDetailComposerProps = {
  activeMenu: AssistantWorkspaceViewModel['activeMenu'];
  addMenuOpen: boolean;
  canEditProjectKnowledge: boolean;
  canSend: boolean;
  composerValue: string;
  models: WorkspaceModel[];
  projectArchived: boolean;
  screenshotState: ProjectDetailScreenshotState;
  settings: WorkspaceSettingsSummary;
  voiceSettingsOpen: boolean;
  onAddMenuToggle: () => void;
  onComposerChange: (value: string) => void;
  onDirectoryDialogOpen: (section: WorkspaceProjectDirectorySection) => void;
  onProjectCustomConnectorOpen: () => void;
  onProjectGitHubBrowse: () => void;
  onAddFiles: () => void;
  onProjectScreenshotTake: () => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onAddMenuClose: () => void;
  onModelMenuToggle: () => void;
  onSendMessage: () => MaybePromise<void>;
  onSettingsPatch: (patch: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
  onVoiceSettingsToggle: () => void;
};

export function ProjectDetailComposer({
  activeMenu,
  addMenuOpen,
  canEditProjectKnowledge,
  canSend,
  composerValue,
  models,
  projectArchived,
  screenshotState,
  settings,
  voiceSettingsOpen,
  onAddMenuToggle,
  onComposerChange,
  onDirectoryDialogOpen,
  onProjectCustomConnectorOpen,
  onAddFiles,
  onProjectGitHubBrowse,
  onProjectScreenshotTake,
  onRouteChange,
  onAddMenuClose,
  onModelMenuToggle,
  onSendMessage,
  onSettingsPatch,
  onVoiceSettingsToggle,
}: ProjectDetailComposerProps) {
  const text = useAssistantUiText();
  const addMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const modelMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const voiceSettingsTriggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <SharedClaudeComposer
      ariaLabel={text.workspace.projectPromptLabel}
      disabled={projectArchived}
      footer={
        <>
          <button ref={addMenuTriggerRef} type="button" aria-label={text.workspace.addFiles} aria-controls="aui-project-add-context-menu" aria-expanded={addMenuOpen} aria-haspopup="menu" disabled={!canEditProjectKnowledge} onClick={onAddMenuToggle}>
            <Plus size={20} />
          </button>
          {addMenuOpen ? (
            <ProjectAddContextMenu
              researchEnabled={settings.researchEnabled}
              webSearchEnabled={settings.webSearchEnabled}
              onAddConnector={() => onDirectoryDialogOpen('Connectors')}
              onAddCustomConnector={onProjectCustomConnectorOpen}
              onAddFiles={onAddFiles}
              onTakeScreenshot={onProjectScreenshotTake}
              onAddGitHub={onProjectGitHubBrowse}
              onAddPlugins={() => {
                onDirectoryDialogOpen('Plugins');
              }}
              onAddSkills={() => {
                onRouteChange('customize', workspaceHrefForCustomizeView('skills'));
              }}
              onClose={onAddMenuClose}
              onSettingsPatch={onSettingsPatch}
              restoreFocusRef={addMenuTriggerRef}
            />
          ) : null}
          <span />
          <div className="aui-menu-anchor">
            <button
              ref={modelMenuTriggerRef}
              className="aui-project-model-pill"
              type="button"
              aria-label={text.workspace.modelSelector(modelLabel(settings.selectedModel, models), settings.effort === 'max' ? text.workspace.effortMax : text.workspace.effortDefault)}
              aria-controls="aui-model-menu"
              aria-expanded={activeMenu === 'model'}
              aria-haspopup="menu"
              onClick={onModelMenuToggle}
            >
              {modelLabel(settings.selectedModel, models)} {settings.effort === 'max' ? text.workspace.effortMax : text.workspace.effortDefault}
              <ChevronDown size={14} />
            </button>
            {activeMenu === 'model' ? (
              <ModelMenu
                models={models}
                settings={settings}
                onClose={onModelMenuToggle}
                onSettingsPatch={onSettingsPatch}
                restoreFocusRef={modelMenuTriggerRef}
              />
            ) : null}
          </div>
          <div className="aui-project-voice-anchor">
            <button ref={voiceSettingsTriggerRef} type="button" aria-label={text.workspace.settings} aria-controls="aui-project-voice-menu" aria-expanded={voiceSettingsOpen} aria-haspopup="menu" onClick={onVoiceSettingsToggle}>
              <SlidersHorizontal size={18} />
            </button>
            {voiceSettingsOpen ? <ProjectVoiceSettingsMenu onClose={onVoiceSettingsToggle} restoreFocusRef={voiceSettingsTriggerRef} /> : null}
          </div>
          <button className="aui-send-button" type="button" aria-label={text.workspace.sendMessage} disabled={!canSend} onClick={() => runAsyncAction(onSendMessage)}>
            <Send size={18} />
          </button>
        </>
      }
      placeholder={text.workspace.projectComposerPlaceholder}
      statusSlot={
        screenshotState.status !== 'idle' ? (
          <div
            className={`aui-project-screenshot-status is-${screenshotState.status}`}
            role={screenshotState.status === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {screenshotState.status === 'error' ? <CircleAlert size={14} /> : <Square size={14} />}
            <span>{screenshotState.message}</span>
          </div>
        ) : null
      }
      submitMode="enter"
      textareaLabel={text.composer.textareaLabel}
      value={composerValue}
      variant="project"
      onChange={onComposerChange}
      onSubmit={() => {
        if (!canSend) return;
        return onSendMessage();
      }}
    />
  );
}
