import { MessageCircle } from 'lucide-react';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';

export type ProjectChatPanelProps = {
  conversations: WorkspaceListItem[];
  onConversationSelect: (conversationId: string) => void;
};

export function ProjectChatPanel({ conversations, onConversationSelect }: ProjectChatPanelProps) {
  const text = useAssistantUiText();

  return (
    <section className="aui-project-chat-panel" aria-label={text.translate('workspace.projects.chats.label', 'Project chats')}>
      {conversations.length ? (
        <div className="aui-project-chat-list">
          {conversations.map((conversation) => (
            <button key={conversation.id} type="button" onClick={() => onConversationSelect(conversation.id)}>
              <span className="aui-project-chat-icon">
                <MessageCircle size={15} />
              </span>
              <span>
                <strong>{conversation.title}</strong>
                <small>{conversation.meta}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="aui-project-empty-state">
          <h3>{text.translate('workspace.projects.chats.empty', 'Start a chat to keep conversations organized and re-use project knowledge.')}</h3>
        </div>
      )}
    </section>
  );
}
