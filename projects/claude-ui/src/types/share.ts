import type { WorkspaceMessage, WorkspaceSharedChat } from './workspace/domain/index';

export interface AssistantSharedChatPageProps {
  loading: boolean;
  error?: string;
  sharedChat?: WorkspaceSharedChat;
  messages: WorkspaceMessage[];
  onNewChat: () => void;
  onOpenOriginal?: () => void;
}
