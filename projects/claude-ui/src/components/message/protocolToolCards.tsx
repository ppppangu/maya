import { FileText, Search } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { TranscriptToolCall, TranscriptToolResult } from '../../types/components/transcript';

export function renderToolUseCard(tool: TranscriptToolCall, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card" key={tool.id}>
      <span className="aui-message-file-icon">
        <Search size={16} />
      </span>
      <span>
        <strong>{toolLabel(tool, text)}</strong>
        <small role={tool.status === 'running' || tool.status === 'pending' || tool.status === 'error' ? 'status' : undefined} aria-live={tool.status === 'error' ? 'assertive' : 'polite'}>
          {toolStatusText(tool, text)}
        </small>
      </span>
    </article>
  );
}

export function renderToolResultCard(result: TranscriptToolResult, index: number, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card" key={toolResultCardKey(result, index)}>
      <span className="aui-message-file-icon">
        <FileText size={16} />
      </span>
      <span>
        <strong>{toolResultTitle(result, text)}</strong>
        <small>{toolResultMeta(result, text)}</small>
      </span>
    </article>
  );
}

function toolLabel(tool: TranscriptToolCall, text: AssistantUiText) {
  if (tool.label) return tool.label;
  if (tool.name === 'project_knowledge_search') return text.translate('message.protocol.tool.projectKnowledgeSearch', 'Project knowledge search');
  return tool.name === 'web_search' ? text.translate('message.protocol.tool.webSearch', 'Web search') : tool.name.replace(/[_-]+/g, ' ');
}

function toolResultCardKey(result: TranscriptToolResult, index: number) {
  return `${result.toolCallId ?? result.id ?? result.name}-${index}`;
}

function toolResultTitle(result: TranscriptToolResult, text: AssistantUiText) {
  if (result.label) return result.label;
  if (result.name === 'project_knowledge_search') return text.translate('message.protocol.tool.projectKnowledgeResult', 'Project knowledge result');
  if (result.name === 'web_search') return text.translate('message.protocol.tool.webSearchResult', 'Web search result');
  const name = result.name.replace(/[_-]+/g, ' ');
  return text.translate('message.protocol.tool.genericResult', `${name} result`, { name });
}

function toolResultMeta(result: TranscriptToolResult, text: AssistantUiText) {
  if (result.summary) return result.summary;
  const state = result.status === 'error' ? text.translate('message.protocol.tool.errorResult', 'Error result') : text.translate('message.protocol.tool.resultPreserved', 'Result preserved');
  const itemLabel = result.itemCount === 1 ? text.translate('message.protocol.tool.item', 'item') : text.translate('message.protocol.tool.items', 'items');
  return text.message.toolResultMeta(state, result.itemCount, itemLabel);
}

function toolStatusText(tool: TranscriptToolCall, text: AssistantUiText) {
  if (tool.summary) return tool.summary;
  const status = tool.status ?? 'complete';
  const category = tool.category ?? text.translate('message.protocol.tool.categoryFallback', 'tool');
  if (status === 'running') return text.message.toolStatusMeta(category, text.translate('message.protocol.tool.status.running', 'Running'));
  if (status === 'pending') return text.message.toolStatusMeta(category, text.translate('message.protocol.tool.status.pending', 'Waiting'));
  if (status === 'error') return text.message.toolStatusMeta(category, text.translate('message.protocol.tool.status.error', 'Error'));
  return text.message.toolStatusMeta(category, text.translate('message.protocol.tool.status.complete', 'Complete'));
}
