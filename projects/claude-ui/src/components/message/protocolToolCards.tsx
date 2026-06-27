import { FileText, Search } from 'lucide-react';
import type { TranscriptStreamToolResult, TranscriptStreamToolUse } from '../../types/components/transcript';

export function renderToolUseCard(tool: TranscriptStreamToolUse) {
  return (
    <article className="aui-message-protocol-card" key={tool.id}>
      <span className="aui-message-file-icon">
        <Search size={16} />
      </span>
      <span>
        <strong>{toolLabel(tool)}</strong>
        <small>{toolStatusText(tool)}</small>
      </span>
    </article>
  );
}

export function renderToolResultCard(result: TranscriptStreamToolResult, index: number) {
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

function toolLabel(tool: TranscriptStreamToolUse) {
  if (tool.name === 'project_knowledge_search') return 'Project knowledge search';
  return tool.name === 'web_search' ? 'Web search' : tool.name.replace(/[_-]+/g, ' ');
}

function toolResultCardKey(result: TranscriptStreamToolResult, index: number) {
  return `${result.toolUseId ?? result.name}-${index}`;
}

function toolResultTitle(result: TranscriptStreamToolResult) {
  if (result.name === 'project_knowledge_search') return 'Project knowledge result';
  if (result.name === 'web_search') return 'Web search result';
  return `${result.name.replace(/[_-]+/g, ' ')} result`;
}

function toolResultMeta(result: TranscriptStreamToolResult) {
  const state = result.isError ? 'Error result' : 'Result preserved';
  const count = Array.isArray(result.content) ? ` · ${result.content.length} items` : '';
  return `${state}${count}`;
}

function toolStatusText(tool: TranscriptStreamToolUse) {
  const status = tool.status ?? 'complete';
  if (status === 'running') return `${tool.type ?? 'tool'} · Running`;
  if (status === 'pending') return `${tool.type ?? 'tool'} · Waiting`;
  if (status === 'error') return `${tool.type ?? 'tool'} · Error`;
  return `${tool.type ?? 'tool'} · Complete`;
}
