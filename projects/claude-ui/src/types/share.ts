import type { AssistantUiLocalization } from './localization';
import type { WorkspaceMessage, WorkspaceSharedChat } from './workspace/domain/index';

export interface AssistantSharedChatPageProps {
  loading: boolean;
  error?: string;
  localization?: AssistantUiLocalization;
  sharedChat?: WorkspaceSharedChat;
  messages: WorkspaceMessage[];
  onNewChat: () => void;
  onOpenOriginal?: () => void;
}
