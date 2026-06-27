export type WorkspaceSendCommand = {
  type: 'send-message';
  requestId: string;
  prompt: string;
  conversationId?: string;
  parentMessageId?: string;
  currentLeafMessageId?: string;
  projectId?: string;
  isTemporary: boolean;
  route: string;
  createdAt: string;
};

export function createWorkspaceSendCommand(input: Omit<WorkspaceSendCommand, 'type'>): WorkspaceSendCommand {
  return { type: 'send-message', ...input };
}
