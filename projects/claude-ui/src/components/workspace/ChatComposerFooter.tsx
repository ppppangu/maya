import { ChevronDown, Gauge, Mic, Plus, Send, SlidersHorizontal } from 'lucide-react';
import type { RefObject } from 'react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { runAsyncAction } from '../primitives/interaction';
import { AddMenu } from './AddMenu';
import { ModelMenu, modelLabel, modelShortLabel } from './ModelMenu';

export function ChatComposerFooter({
  activeMenu,
  composerValue,
  fileInputRef,
  hasUploadingAttachments,
  isSending,
  models,
  settings,
  onAttachmentCreate,
  onChooseFiles,
  onConnectorBrowse,
  onMenuChange,
  onPluginsBrowse,
  onSendMessage,
  onSettingsModalChange,
  onSettingsPatch,
  onSkillsBrowse,
}: Pick<
  AssistantWorkspaceViewModel,
  'activeMenu' | 'composerValue' | 'isSending' | 'models' | 'settings' | 'onAttachmentCreate' | 'onMenuChange' | 'onSendMessage' | 'onSettingsModalChange' | 'onSettingsPatch'
> & {
  fileInputRef: RefObject<HTMLInputElement | null>;
  hasUploadingAttachments: boolean;
  onChooseFiles: () => void;
  onConnectorBrowse: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
}) {
  return (
    <>
      <input
        ref={fileInputRef}
        className="aui-file-input"
        type="file"
        multiple
        aria-label="Choose files"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          if (files.length) runAsyncAction(() => onAttachmentCreate(files));
          event.currentTarget.value = '';
        }}
      />
      <div className="aui-menu-anchor">
        <button
          className="aui-round-action"
          type="button"
          aria-label="Add files, connectors, and more"
          aria-controls="aui-add-menu"
          aria-expanded={activeMenu === 'add'}
          aria-haspopup="menu"
          onClick={() => onMenuChange(activeMenu === 'add' ? null : 'add')}
        >
          <Plus size={20} />
        </button>
        {activeMenu === 'add' ? (
          <AddMenu
            researchEnabled={settings.researchEnabled}
            webSearchEnabled={settings.webSearchEnabled}
            onChooseFiles={onChooseFiles}
            onConnectorBrowse={onConnectorBrowse}
            onSkillsBrowse={onSkillsBrowse}
            onPluginsBrowse={onPluginsBrowse}
            onSettingsPatch={onSettingsPatch}
          />
        ) : null}
      </div>
      <div className="aui-composer-right">
        <div className="aui-menu-anchor">
          <button
            className="aui-model-button"
            type="button"
            data-testid="model-selector-dropdown"
            aria-label={`Model: ${modelLabel(settings.selectedModel, models)} ${settings.effort === 'max' ? 'Max' : 'Default'}`}
            aria-controls="aui-model-menu"
            aria-expanded={activeMenu === 'model'}
            aria-haspopup="menu"
            onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
          >
            {modelShortLabel(settings.selectedModel, models)} <span>{settings.effort === 'max' ? 'Max' : 'Default'}</span> <ChevronDown size={14} />
          </button>
          {activeMenu === 'model' ? <ModelMenu models={models} settings={settings} onSettingsPatch={onSettingsPatch} /> : null}
        </div>
        <button className="aui-icon-action" type="button" aria-label="Settings" onClick={() => onSettingsModalChange(true, 'general')}>
          <SlidersHorizontal size={18} />
        </button>
        <button className="aui-icon-action" type="button" aria-label="Press and hold to record">
          <Mic size={18} />
        </button>
        <button className="aui-icon-action" type="button" aria-label="Use voice mode">
          <Gauge size={18} />
        </button>
        <button
          className="aui-send-button"
          type="button"
          aria-label="Send message"
          disabled={!composerValue.trim() || isSending || hasUploadingAttachments}
          onClick={() => runAsyncAction(onSendMessage)}
        >
          <Send size={16} />
        </button>
      </div>
    </>
  );
}
