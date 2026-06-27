export function boundedVisibleMessageCount(messageCount: number, requestedCount: number) {
  if (messageCount <= 0) return 0;
  return Math.min(messageCount, Math.max(1, Math.floor(requestedCount)));
}

export function transcriptVisibleMessages<T>(messages: T[], visibleMessageCount: number, windowingEnabled: boolean) {
  if (!windowingEnabled) return messages;
  const boundedCount = boundedVisibleMessageCount(messages.length, visibleMessageCount);
  return messages.slice(Math.max(0, messages.length - boundedCount));
}
