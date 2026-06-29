import { BookOpen, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { SharedClaudeComposer } from '../chat/SharedClaudeComposer';
import { useAssistantUiText } from '../localizationContext';
import { ChatComposerAttachments } from './ChatComposerAttachments';
import { ChatComposerFooter } from './ChatComposerFooter';

export function NewChatComposerPanel({
  activeMenu,
  activeProjectTitle,
  attachmentUploads,
  attachments,
  composerValue,
  isIncognito,
  isSending,
  models,
  projectKnowledgeCount,
  settings,
  onAttachmentCancel,
  onAttachmentCreate,
  onAttachmentRemove,
  onAttachmentRetry,
  onComposerChange,
  onConnectorBrowse,
  onMenuChange,
  onPluginsBrowse,
  onSendMessage,
  onSettingsModalChange,
  onSettingsPatch,
  onSkillsBrowse,
}: Pick<
  AssistantWorkspaceViewModel,
  | 'activeMenu'
  | 'attachmentUploads'
  | 'attachments'
  | 'composerValue'
  | 'isIncognito'
  | 'isSending'
  | 'models'
  | 'settings'
  | 'onAttachmentCancel'
  | 'onAttachmentCreate'
  | 'onAttachmentRemove'
  | 'onAttachmentRetry'
  | 'onComposerChange'
  | 'onMenuChange'
  | 'onSendMessage'
  | 'onSettingsModalChange'
  | 'onSettingsPatch'
> & {
  activeProjectTitle?: string;
  projectKnowledgeCount: number;
  onConnectorBrowse: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
}) {
  const text = useAssistantUiText();
  const [availabilityDismissed, setAvailabilityDismissed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasUploadingAttachments = attachmentUploads.some((attachment) => attachment.status === 'uploading');
  const canSubmit = Boolean(composerValue.trim()) && !isSending && !hasUploadingAttachments;
  const chooseFiles = () => {
    onMenuChange(null);
    fileInputRef.current?.click();
  };

  return (
    <div className="aui-composer-shell">
      {!isIncognito && !availabilityDismissed ? (
        <div className="aui-availability">
          <strong>{text.workspace.availabilityUnavailable}</strong>
          <a href="#learn">{text.workspace.learnMore}</a>
          <button type="button" aria-label={text.workspace.dismiss} onClick={() => setAvailabilityDismissed(true)}>
            <X size={18} />
          </button>
        </div>
      ) : null}
      {!isIncognito && activeProjectTitle ? (
        <div className="aui-project-context-pill" aria-label={text.workspace.projectContext}>
          <BookOpen size={16} />
          <span>
            <strong>{activeProjectTitle}</strong>
            <small>{localizedProjectKnowledgeStatus(projectKnowledgeCount, text)}</small>
          </span>
        </div>
      ) : null}
      <SharedClaudeComposer
        ariaLabel={text.workspace.chatPromptLabel}
        canSubmit={canSubmit}
        attachmentsSlot={
          <ChatComposerAttachments
            attachments={attachments}
            attachmentUploads={attachmentUploads}
            onAttachmentCancel={onAttachmentCancel}
            onAttachmentRemove={onAttachmentRemove}
            onAttachmentRetry={onAttachmentRetry}
          />
        }
        footer={
          <ChatComposerFooter
            activeMenu={activeMenu}
            composerValue={composerValue}
            fileInputRef={fileInputRef}
            hasUploadingAttachments={hasUploadingAttachments}
            isSending={isSending}
            models={models}
            settings={settings}
            onAttachmentCreate={onAttachmentCreate}
            onChooseFiles={chooseFiles}
            onConnectorBrowse={onConnectorBrowse}
            onMenuChange={onMenuChange}
            onPluginsBrowse={onPluginsBrowse}
            onSendMessage={onSendMessage}
            onSettingsModalChange={onSettingsModalChange}
            onSettingsPatch={onSettingsPatch}
            onSkillsBrowse={onSkillsBrowse}
          />
        }
        placeholder={isIncognito ? text.workspace.incognitoComposerPlaceholder : text.composer.placeholder}
        submitMode="mod-enter"
        textareaLabel={text.composer.textareaLabel}
        textareaTestId="chat-input"
        value={composerValue}
        variant="chat"
        onChange={onComposerChange}
        onSubmit={onSendMessage}
      />
      {isIncognito ? (
        <div className="aui-incognito-notice">
          <p>
            {text.workspace.incognitoNotice}
            <br />
            <a href="https://support.anthropic.com/" target="_blank" rel="noreferrer">
              {text.workspace.incognitoLearnMore}
            </a>
          </p>
          <span>{text.workspace.incognitoChat}</span>
        </div>
      ) : (
        <p className="aui-composer-disclaimer">{text.workspace.composerDisclaimer}</p>
      )}
    </div>
  );
}

function localizedProjectKnowledgeStatus(knowledgeCount: number, text: ReturnType<typeof useAssistantUiText>) {
  if (knowledgeCount <= 0) {
    return text.translate('workspace.projectContext.instructionsAvailable', 'Project instructions available');
  }
  return text.translate('workspace.projectContext.knowledgeSourcesAvailable', `${knowledgeCount} project knowledge sources available`, { count: knowledgeCount });
}
