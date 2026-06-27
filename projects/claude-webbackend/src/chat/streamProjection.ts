import type {
  ChatResponseChunk,
  ChatStreamArtifact,
  ChatStreamCitation,
  ChatStreamInteraction,
  ChatStreamMessageLimit,
  ChatStreamStopReason,
  ChatStreamToolResult,
  ChatStreamToolUse,
  StoredMessage,
  StoredMessageContentBlock,
} from '../protocol.js';
import {
  chatStreamContentBlockDelta,
  chatStreamContentBlockDeltaText,
  chatStreamMessageStopReason,
} from '../protocol.js';

export function collectStreamMetadata(chunk: ChatResponseChunk, streamContentBlocks: StoredMessageContentBlock[]) {
  recordStreamContentBlock(chunk, streamContentBlocks);
}

function recordStreamContentBlock(chunk: ChatResponseChunk, streamContentBlocks: StoredMessageContentBlock[]) {
  if (chunk.type === 'content_block_start') {
    const contentBlock = chunk.content_block;
    const storedBlock: StoredMessageContentBlock = {
      index: chunk.index ?? chunk.contentBlockIndex,
      type: contentBlock?.type ?? 'content_block',
      content_block: contentBlock,
    };

    if (contentBlock?.type === 'text') storedBlock.text = contentBlock.text ?? '';
    if (contentBlock?.type === 'tool_use') {
      storedBlock.tool_use =
        chunk.tool_use ??
        {
          id: contentBlock.id,
          name: contentBlock.name,
          type: contentBlock.name,
          input: contentBlock.input,
          status: 'running',
        };
    }
    if (contentBlock?.type === 'tool_result') {
      storedBlock.tool_result =
        chunk.tool_result ??
        {
          name: contentBlock.name ?? 'tool_result',
          tool_use_id: contentBlock.tool_use_id,
          content: contentBlock.content,
          structured_content: contentBlock.structured_content,
          meta: contentBlock.meta,
          is_error: contentBlock.is_error,
        };
    }
    if (chunk.artifact) storedBlock.artifact = chunk.artifact;
    if (chunk.interaction) storedBlock.interaction = chunk.interaction;

    upsertContentBlock(streamContentBlocks, storedBlock);
    if (chunk.tool_use && contentBlock?.type === 'tool_result') {
      upsertToolUseBlock(streamContentBlocks, chunk.tool_use);
    }
  }

  if (chunk.type === 'content_block_delta') {
    const block = ensureContentBlock(streamContentBlocks, chunk.index ?? chunk.contentBlockIndex);
    const delta = chatStreamContentBlockDelta(chunk.delta);
    const deltaText = chatStreamContentBlockDeltaText(chunk);
    if (deltaText) {
      block.type = block.type === 'content_block' ? 'text' : block.type;
      block.text = `${block.text ?? ''}${deltaText}`;
    }
    if (delta?.type === 'input_json_delta') {
      block.partial_json = `${block.partial_json ?? ''}${delta.partial_json ?? ''}`;
      if (block.tool_result) {
        const hydratedToolResult = toolResultWithPartialJson(block.tool_result, block.partial_json);
        if (hydratedToolResult) {
          block.tool_result = hydratedToolResult;
        }
      }
    }
    if (delta?.type === 'citation_start_delta' && delta.citation) {
      const citation = streamCitationFromStartDelta(chunk);
      block.citations = upsertCitation(block.citations ?? [], citation);
    }
    if (delta?.type === 'citation_end_delta') {
      const citation = streamCitationFromEndDelta(chunk);
      if (citation) {
        block.citations = upsertCitation(block.citations ?? [], citation);
      }
    }
  }

  if (chunk.message_limit) {
    upsertContentBlock(streamContentBlocks, {
      type: 'message_limit',
      message_limit: chunk.message_limit,
    });
  }

  const stopReason = chatStreamMessageStopReason(chunk);
  if (stopReason) {
    upsertContentBlock(streamContentBlocks, {
      type: 'message_delta',
      stop_reason: stopReason,
    });
  }

  if (chunk.artifact && chunk.type !== 'content_block_start') {
    upsertContentBlock(streamContentBlocks, {
      type: 'artifact',
      artifact: chunk.artifact,
    });
  }

  if (chunk.interaction && chunk.type !== 'content_block_start') {
    upsertContentBlock(streamContentBlocks, {
      type: 'interaction',
      interaction: chunk.interaction,
    });
  }
}

function ensureContentBlock(blocks: StoredMessageContentBlock[], index: number | undefined) {
  const existing = blocks.find((block) => block.index === index);
  if (existing) return existing;

  const created: StoredMessageContentBlock = { index, type: 'content_block' };
  blocks.push(created);
  return created;
}

function upsertContentBlock(blocks: StoredMessageContentBlock[], nextBlock: StoredMessageContentBlock) {
  const existingIndex =
    typeof nextBlock.index === 'number'
      ? blocks.findIndex((block) => block.index === nextBlock.index)
      : blocks.findIndex((block) => block.index === undefined && unindexedContentBlockKey(block) === unindexedContentBlockKey(nextBlock));
  if (existingIndex === -1) {
    blocks.push(nextBlock);
    return;
  }

  blocks[existingIndex] = {
    ...blocks[existingIndex],
    ...nextBlock,
    text: nextBlock.text ?? blocks[existingIndex].text,
    partial_json: nextBlock.partial_json ?? blocks[existingIndex].partial_json,
    citations: nextBlock.citations ?? blocks[existingIndex].citations,
  };
}

function unindexedContentBlockKey(block: StoredMessageContentBlock) {
  if (block.artifact?.id) return `artifact:${block.artifact.id}`;
  if (block.interaction?.id) return `interaction:${block.interaction.id}`;
  return block.type;
}

function upsertToolUseBlock(blocks: StoredMessageContentBlock[], nextToolUse: ChatStreamToolUse) {
  const existing = blocks.find((block) => block.tool_use?.id === nextToolUse.id);
  if (!existing) return;

  existing.tool_use = {
    ...existing.tool_use,
    ...nextToolUse,
  };
}

function upsertToolResult(results: ChatStreamToolResult[], result: ChatStreamToolResult) {
  const existingIndex = result.tool_use_id === undefined ? -1 : results.findIndex((item) => item.tool_use_id === result.tool_use_id);
  if (existingIndex === -1) {
    results.push(result);
    return;
  }

  results[existingIndex] = {
    ...results[existingIndex],
    ...result,
  };
}

function streamCitationFromStartDelta(chunk: ChatResponseChunk): ChatStreamCitation {
  const delta = chatStreamContentBlockDelta(chunk.delta);
  const citation = delta?.type === 'citation_start_delta' ? delta.citation : undefined;
  return {
    ...citation,
    uuid: citation?.uuid ?? `citation-${chunk.index ?? chunk.contentBlockIndex ?? 0}`,
    status: 'started',
    contentBlockIndex: chunk.index ?? chunk.contentBlockIndex,
    startIndex: chunk.index ?? chunk.contentBlockIndex,
  };
}

function streamCitationFromEndDelta(chunk: ChatResponseChunk): ChatStreamCitation | undefined {
  const delta = chatStreamContentBlockDelta(chunk.delta);
  if (delta?.type !== 'citation_end_delta') return undefined;
  const citationUuid = delta.citation_uuid ?? delta.citation?.uuid;
  if (!citationUuid) return undefined;
  return {
    ...(delta.citation ?? {}),
    uuid: citationUuid,
    ended: true,
    isEnded: true,
    is_ended: true,
    status: 'complete',
    contentBlockIndex: chunk.index ?? chunk.contentBlockIndex,
    endIndex: chunk.index ?? chunk.contentBlockIndex,
  };
}

function upsertCitation(citations: ChatStreamCitation[], citation: ChatStreamCitation) {
  const existingIndex = citations.findIndex((item) => item.uuid === citation.uuid);
  if (existingIndex === -1) {
    citations.push(citation);
    return citations;
  }

  citations[existingIndex] = {
    ...citations[existingIndex],
    ...citation,
  };
  return citations;
}

export interface StreamContentBlockProjection {
  text: string;
  streamTools: ChatStreamToolUse[];
  streamToolResults: ChatStreamToolResult[];
  streamArtifacts: ChatStreamArtifact[];
  streamInteraction?: ChatStreamInteraction;
  streamCitations: ChatStreamCitation[];
  messageLimit?: ChatStreamMessageLimit;
  stopReason?: ChatStreamStopReason;
}

type LegacyStreamMessageFields = {
  streamTools?: ChatStreamToolUse[];
  streamToolResults?: ChatStreamToolResult[];
  streamArtifacts?: ChatStreamArtifact[];
  streamInteraction?: ChatStreamInteraction;
  streamCitations?: ChatStreamCitation[];
  messageLimit?: ChatStreamMessageLimit;
  stopReason?: ChatStreamStopReason;
};

export function streamProjectionFromContentBlocks(blocks: StoredMessageContentBlock[]): StreamContentBlockProjection {
  const projection: StreamContentBlockProjection = {
    text: '',
    streamTools: [],
    streamToolResults: [],
    streamArtifacts: [],
    streamCitations: [],
  };

  for (const block of blocks) {
    const blockText = block.text ?? textFromContentBlock(block.content_block);
    if (block.type === 'text' || blockText) {
      projection.text += blockText;
    }

    const toolUse = block.tool_use ?? toolUseFromContentBlock(block.content_block);
    if (toolUse) {
      upsertById(projection.streamTools, { ...toolUse });
    }

    const toolResult = toolResultWithPartialJson(block.tool_result ?? toolResultFromContentBlock(block.content_block), block.partial_json);
    if (toolResult) {
      upsertToolResult(projection.streamToolResults, { ...toolResult });
      applyToolResultStatus(projection.streamTools, toolResult);
    }

    if (block.artifact) {
      upsertById(projection.streamArtifacts, { ...block.artifact });
    }

    if (block.interaction) {
      projection.streamInteraction = {
        ...block.interaction,
        choices: block.interaction.choices.map((choice) => ({ ...choice })),
      };
    }

    for (const citation of block.citations ?? []) {
      upsertCitation(projection.streamCitations, { ...citation });
    }

    if (block.message_limit) {
      projection.messageLimit = block.message_limit;
    }

    if (block.stop_reason) {
      projection.stopReason = block.stop_reason;
    }
  }

  return projection;
}

export function streamProjectionFromMessage(message: StoredMessage): StreamContentBlockProjection {
  return streamProjectionFromContentBlocks(streamContentBlocksFromMessage(message));
}

export function streamContentBlocksFromMessage(message: StoredMessage): StoredMessageContentBlock[] {
  if (message.streamContentBlocks?.length) {
    return message.streamContentBlocks.map(cloneStoredMessageContentBlock);
  }

  const legacy = message as StoredMessage & LegacyStreamMessageFields;
  const blocks: StoredMessageContentBlock[] = [];

  for (const tool of legacy.streamTools ?? []) {
    blocks.push({ type: 'tool_use', tool_use: { ...tool } });
  }

  for (const result of legacy.streamToolResults ?? []) {
    blocks.push({ type: 'tool_result', tool_result: { ...result } });
  }

  blocks.push({
    type: 'text',
    text: message.content,
    ...(legacy.streamCitations?.length ? { citations: legacy.streamCitations.map((citation) => ({ ...citation })) } : {}),
  });

  for (const artifact of legacy.streamArtifacts ?? []) {
    blocks.push({ type: 'artifact', artifact: { ...artifact } });
  }

  if (legacy.streamInteraction) {
    blocks.push({
      type: 'interaction',
      interaction: {
        ...legacy.streamInteraction,
        choices: legacy.streamInteraction.choices.map((choice) => ({ ...choice })),
      },
    });
  }

  if (legacy.messageLimit) {
    blocks.push({ type: 'message_limit', message_limit: legacy.messageLimit });
  }

  if (legacy.stopReason) {
    blocks.push({ type: 'message_delta', stop_reason: legacy.stopReason });
  }

  return blocks;
}

function cloneStoredMessageContentBlock(block: StoredMessageContentBlock): StoredMessageContentBlock {
  return {
    ...block,
    ...(block.tool_use ? { tool_use: { ...block.tool_use } } : {}),
    ...(block.tool_result ? { tool_result: { ...block.tool_result } } : {}),
    ...(block.artifact ? { artifact: { ...block.artifact } } : {}),
    ...(block.interaction
      ? {
          interaction: {
            ...block.interaction,
            choices: block.interaction.choices.map((choice) => ({ ...choice })),
          },
        }
      : {}),
    ...(block.citations ? { citations: block.citations.map((citation) => ({ ...citation })) } : {}),
  };
}

function applyToolResultStatus(tools: ChatStreamToolUse[], result: ChatStreamToolResult) {
  if (!result.tool_use_id) return;
  const toolUse = tools.find((tool) => tool.id === result.tool_use_id);
  if (!toolUse || (toolUse.status && toolUse.status !== 'running' && toolUse.status !== 'pending')) return;

  toolUse.status = result.is_error ? 'error' : 'complete';
}

function upsertById<T extends { id: string }>(items: T[], nextItem: T) {
  const existingIndex = items.findIndex((item) => item.id === nextItem.id);
  if (existingIndex === -1) {
    items.push(nextItem);
    return;
  }

  items[existingIndex] = {
    ...items[existingIndex],
    ...nextItem,
  };
}

export function officialMessageContentBlocks(message: StoredMessage) {
  return streamContentBlocksFromMessage(message).map(toOfficialMessageContentBlock);
}

function toOfficialMessageContentBlock(block: StoredMessageContentBlock) {
  const base = {
    type: block.type,
  };

  if (block.type === 'text') {
    return {
      ...base,
      text: block.text ?? textFromContentBlock(block.content_block),
      ...(block.artifact ? { artifact: block.artifact } : {}),
      ...(block.interaction ? { interaction: block.interaction } : {}),
      ...(block.citations?.length ? { citations: block.citations } : {}),
    };
  }

  if (block.type === 'tool_use') {
    return {
      ...base,
      tool_use: block.tool_use ?? toolUseFromContentBlock(block.content_block),
    };
  }

  if (block.type === 'tool_result') {
    return {
      ...base,
      tool_result: toolResultWithPartialJson(block.tool_result ?? toolResultFromContentBlock(block.content_block), block.partial_json),
    };
  }

  if (block.type === 'message_limit') {
    return {
      ...base,
      message_limit: block.message_limit,
    };
  }

  if (block.type === 'message_delta') {
    return {
      ...base,
      stop_reason: block.stop_reason,
    };
  }

  return {
    ...base,
    ...(block.artifact ? { artifact: block.artifact } : {}),
    ...(block.interaction ? { interaction: block.interaction } : {}),
    ...(block.text ? { text: block.text } : {}),
    ...(block.citations?.length ? { citations: block.citations } : {}),
  };
}

function toolUseFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  if (contentBlock?.type !== 'tool_use') return undefined;
  return {
    id: contentBlock.id,
    name: contentBlock.name,
    type: contentBlock.name,
    input: contentBlock.input,
  };
}

function textFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  return contentBlock?.type === 'text' ? contentBlock.text : '';
}

function toolResultFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  if (contentBlock?.type !== 'tool_result') return undefined;
  return {
    name: contentBlock.name ?? 'tool_result',
    tool_use_id: contentBlock.tool_use_id,
    content: contentBlock.content,
    structured_content: contentBlock.structured_content,
    meta: contentBlock.meta,
    is_error: contentBlock.is_error,
  };
}

function toolResultWithPartialJson(result: ChatStreamToolResult | undefined, partialJson: string | undefined): ChatStreamToolResult | undefined {
  if (!result || !partialJson) return result;
  const parsed = parsePossiblyPartialJson(partialJson);
  if (parsed === undefined) return result;
  return {
    ...result,
    content: Array.isArray(result.content) && result.content.length === 0 ? parsed : (result.content ?? parsed),
    structured_content: result.structured_content ?? parsed,
  };
}

function parsePossiblyPartialJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
