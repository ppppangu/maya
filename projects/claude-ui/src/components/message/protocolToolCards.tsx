import { FileText, Search } from 'lucide-react';
import type { TranscriptToolCall, TranscriptToolResult } from '../../types/components/transcript';

export function renderToolUseCard(tool: TranscriptToolCall) {
  return (
    <article className="aui-message-protocol-card" key={tool.id}>
      <span className="aui-message-file-icon">
        <Search size={16} />
      </span>
      <span>
        <strong>{toolLabel(tool)}</strong>
        <small role={tool.status === 'running' || tool.status === 'pending' || tool.status === 'error' ? 'status' : undefined} aria-live={tool.status === 'error' ? 'assertive' : 'polite'}>
          {toolStatusText(tool)}
        </small>
      </span>
    </article>
  );
}

export function renderToolResultCard(result: TranscriptToolResult, index: number) {
  return (
    <article className="aui-message-protocol-card" key={toolResultCardKey(result, index)}>
      <span className="aui-message-file-icon">
        <FileText size={16} />
      </span>
      <span>
        <strong>{toolResultTitle(result)}</strong>
        <small>{toolResultMeta(result)}</small>
      </span>
    </article>
  );
}

function toolLabel(tool: TranscriptToolCall) {
  if (tool.label) return tool.label;
  if (tool.name === 'project_knowledge_search') return 'Project knowledge search';
  return tool.name === 'web_search' ? 'Web search' : tool.name.replace(/[_-]+/g, ' ');
}

function toolResultCardKey(result: TranscriptToolResult, index: number) {
  return `${result.toolCallId ?? result.id ?? result.name}-${index}`;
}

function toolResultTitle(result: TranscriptToolResult) {
  if (result.label) return result.label;
  if (result.name === 'project_knowledge_search') return 'Project knowledge result';
  if (result.name === 'web_search') return 'Web search result';
  return `${result.name.replace(/[_-]+/g, ' ')} result`;
}

function toolResultMeta(result: TranscriptToolResult) {
  if (result.summary) return result.summary;
  const state = result.status === 'error' ? 'Error result' : 'Result preserved';
  const count = typeof result.itemCount === 'number' ? ` · ${result.itemCount} items` : '';
  return `${state}${count}`;
}

function toolStatusText(tool: TranscriptToolCall) {
  if (tool.summary) return tool.summary;
  const status = tool.status ?? 'complete';
  if (status === 'running') return `${tool.category ?? 'tool'} · Running`;
  if (status === 'pending') return `${tool.category ?? 'tool'} · Waiting`;
  if (status === 'error') return `${tool.category ?? 'tool'} · Error`;
  return `${tool.category ?? 'tool'} · Complete`;
}
