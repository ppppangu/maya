import { MessageCircle } from 'lucide-react';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';

export type ProjectChatPanelProps = {
  conversations: WorkspaceListItem[];
  onConversationSelect: (conversationId: string) => void;
};

export function ProjectChatPanel({ conversations, onConversationSelect }: ProjectChatPanelProps) {
  return (
    <section className="aui-project-chat-panel" aria-label="Project chats">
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
          <h3>Start a chat to keep conversations organized and re-use project knowledge.</h3>
        </div>
      )}
    </section>
  );
}
