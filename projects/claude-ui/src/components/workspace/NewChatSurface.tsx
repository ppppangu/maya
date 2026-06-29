import { useState } from 'react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { Transcript } from '../chat/Transcript';
import { ChatDetailTopbar } from './ChatDetailTopbar';
import { MoveChatDialog } from './MoveChatDialog';
import { NewChatComposerPanel } from './NewChatComposerPanel';
import { NewChatSuggestions } from './NewChatSuggestions';
import { firstUserMessageTitle } from './newChatSurfaceModel';
import { useAssistantUiText } from '../localizationContext';

export function NewChatSurface({
  activeMenu,
  activeConversationId,
  activeProjectId,
  artifacts,
  attachmentUploads,
  attachments,
  composerValue,
  conversations,
  isSending,
  isIncognito,
  messages,
  models,
  projectKnowledge,
  projects,
  settings,
  onAttachmentCreate,
  onAttachmentDownload,
  onAttachmentRemove,
  onComposerChange,
  onMenuChange,
  onConnectorBrowse,
  onSkillsBrowse,
  onPluginsBrowse,
  onConversationDelete,
  onConversationMoveToProject,
  onConversationRename,
  onConversationShare,
  onConversationStar,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
  onSendMessage,
  onSettingsModalChange,
  onSettingsPatch,
  onSuggestionSelect,
  onAttachmentCancel,
  onAttachmentRetry,
  onActivityAction,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
}: Pick<
  AssistantWorkspaceViewModel,
  | 'activeConversationId'
  | 'activeMenu'
  | 'activeProjectId'
  | 'artifacts'
  | 'attachmentUploads'
  | 'attachments'
  | 'composerValue'
  | 'conversations'
  | 'isSending'
  | 'isIncognito'
  | 'messages'
  | 'models'
  | 'projectKnowledge'
  | 'projects'
  | 'settings'
  | 'onAttachmentCancel'
  | 'onAttachmentCreate'
  | 'onAttachmentDownload'
  | 'onAttachmentRemove'
  | 'onAttachmentRetry'
  | 'onActivityAction'
  | 'onArtifactSelect'
  | 'onArtifactDownload'
  | 'onArtifactsDownload'
  | 'onComposerChange'
  | 'onConversationArchive'
  | 'onConversationDelete'
  | 'onConversationMoveToProject'
  | 'onConversationRename'
  | 'onConversationShare'
  | 'onConversationStar'
  | 'onMessageEdit'
  | 'onMessageFeedback'
  | 'onMessageReadAloud'
  | 'onMessageRetry'
  | 'onMessageVersionChange'
  | 'onMenuChange'
  | 'onSendMessage'
  | 'onSettingsModalChange'
  | 'onSettingsPatch'
  | 'onSuggestionSelect'
> & {
  onConnectorBrowse: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
}) {
  const text = useAssistantUiText();
  const hasMessages = messages.length > 0;
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const conversationArtifacts = activeConversationId ? artifacts.filter((artifact) => artifact.conversationId === activeConversationId) : [];
  const activeConversation = activeConversationId ? conversations.find((conversation) => conversation.id === activeConversationId) : undefined;
  const conversationTitle = activeConversation?.title ?? (hasMessages ? firstUserMessageTitle(messages, text.workspace.routeNewChat) : text.workspace.routeNewChat);
  const conversationStarred = Boolean(activeConversation?.starred);
  const activeProject = activeProjectId ? projects.find((project) => project.id === activeProjectId) : undefined;
  const projectKnowledgeCount = activeProjectId ? projectKnowledge.filter((item) => item.projectId === activeProjectId).length : 0;

  return (
    <section className={`aui-new-chat ${hasMessages ? 'has-messages' : ''} ${isIncognito ? 'is-incognito' : ''}`} aria-label={text.workspace.routeNewChat}>
      {hasMessages && activeConversationId && !isIncognito ? (
        <ChatDetailTopbar
          activeConversationId={activeConversationId}
          conversationStarred={conversationStarred}
          conversationTitle={conversationTitle}
          onConversationDelete={onConversationDelete}
          onConversationRename={onConversationRename}
          onConversationShare={onConversationShare}
          onConversationStar={onConversationStar}
          onMoveOpen={() => setMoveDialogOpen(true)}
        />
      ) : null}

      {!hasMessages ? (
        <h1>{isIncognito ? text.workspace.incognitoGreeting : text.workspace.welcome(settings.displayName)}</h1>
      ) : (
        <Transcript
          artifacts={conversationArtifacts}
          userRetryVisible={!isIncognito}
          messages={messages}
          onArtifactSelect={onArtifactSelect}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onActivityAction={onActivityAction}
          onAttachmentDownload={onAttachmentDownload}
          onMessageEdit={onMessageEdit}
          onMessageFeedback={onMessageFeedback}
          onMessageReadAloud={onMessageReadAloud}
          onMessageRetry={onMessageRetry}
          onMessageVersionChange={onMessageVersionChange}
        />
      )}

      <NewChatComposerPanel
        activeMenu={activeMenu}
        activeProjectTitle={activeProject?.title}
        attachmentUploads={attachmentUploads}
        attachments={attachments}
        composerValue={composerValue}
        isIncognito={isIncognito}
        isSending={isSending}
        models={models}
        projectKnowledgeCount={projectKnowledgeCount}
        settings={settings}
        onAttachmentCancel={onAttachmentCancel}
        onAttachmentCreate={onAttachmentCreate}
        onAttachmentRemove={onAttachmentRemove}
        onAttachmentRetry={onAttachmentRetry}
        onComposerChange={onComposerChange}
        onConnectorBrowse={onConnectorBrowse}
        onMenuChange={onMenuChange}
        onPluginsBrowse={onPluginsBrowse}
        onSendMessage={onSendMessage}
        onSettingsModalChange={onSettingsModalChange}
        onSettingsPatch={onSettingsPatch}
        onSkillsBrowse={onSkillsBrowse}
      />

      {!hasMessages && !isIncognito ? <NewChatSuggestions onSuggestionSelect={onSuggestionSelect} /> : null}
      {moveDialogOpen && activeConversationId ? (
        <MoveChatDialog
          projects={projects}
          onClose={() => setMoveDialogOpen(false)}
          onMove={(projectId) =>
            Promise.resolve()
              .then(() => onConversationMoveToProject(activeConversationId, projectId))
              .then(() => setMoveDialogOpen(false))
          }
        />
      ) : null}
    </section>
  );
}
