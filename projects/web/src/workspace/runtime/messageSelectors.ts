type MessageLeafCandidate = {
  id: string;
  role: string;
  status?: string;
};

export function latestAssistantLeafMessageId(messages: readonly MessageLeafCandidate[]) {
  return [...messages]
    .reverse()
    .find((message) => message.role === 'assistant' && message.status !== 'streaming' && !isLocalPlaceholderMessageId(message.id))?.id;
}

export function latestAssistantLeafMessageIdFromStored(messages: readonly MessageLeafCandidate[]) {
  return [...messages]
    .reverse()
    .find((message) => message.role === 'assistant' && !isLocalPlaceholderMessageId(message.id))?.id;
}

function isLocalPlaceholderMessageId(messageId: string) {
  return messageId.startsWith('assistant-') || messageId.startsWith('user-');
}
