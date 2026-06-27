import { officialChatStreamTerminalEventTypes, type ChatResponseChunk } from '../protocol.js';

const officialChatTerminalTypeSet = new Set<string>(officialChatStreamTerminalEventTypes);

export function isChatTerminalChunk(chunk: Pick<ChatResponseChunk, 'type'>) {
  return officialChatTerminalTypeSet.has(chunk.type);
}
