import { BookOpen, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { SharedClaudeComposer } from '../chat/SharedClaudeComposer';
import { ChatComposerAttachments } from './ChatComposerAttachments';
import { ChatComposerFooter } from './ChatComposerFooter';
import { projectKnowledgeStatus } from './newChatSurfaceModel';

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
          <strong>Claude Fable 5 is currently unavailable.</strong>
          <a href="#learn">Learn more</a>
          <button type="button" aria-label="Dismiss" onClick={() => setAvailabilityDismissed(true)}>
            <X size={18} />
          </button>
        </div>
      ) : null}
      {!isIncognito && activeProjectTitle ? (
        <div className="aui-project-context-pill" aria-label="Project context">
          <BookOpen size={16} />
          <span>
            <strong>{activeProjectTitle}</strong>
            <small>{projectKnowledgeStatus(projectKnowledgeCount)}</small>
          </span>
        </div>
      ) : null}
      <SharedClaudeComposer
        ariaLabel="Chat prompt"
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
        placeholder={isIncognito ? 'How can I help you today?' : 'Write your prompt to Claude'}
        submitMode="mod-enter"
        textareaTestId="chat-input"
        value={composerValue}
        variant="chat"
        onChange={onComposerChange}
        onSubmit={onSendMessage}
      />
      {isIncognito ? (
        <div className="aui-incognito-notice">
          <p>
            Incognito chats aren’t saved to history or used to train models.
            <br />
            <a href="https://support.anthropic.com/" target="_blank" rel="noreferrer">
              Learn more about how your data is used.
            </a>
          </p>
          <span>Incognito chat</span>
        </div>
      ) : (
        <p className="aui-composer-disclaimer">Claude is AI and can make mistakes. Please double-check responses.</p>
      )}
    </div>
  );
}
