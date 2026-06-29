import { Link2 } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { TranscriptCitation, TranscriptMessage } from '../../types/components/transcript';

export function messageCitationsFor(message: TranscriptMessage): TranscriptCitation[] {
  const citations = message.citations ?? [];
  const seen = new Set<string>();

  return citations.filter((citation, index) => {
    const key = citationStableKey(citation, index);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function renderCitationCard(citation: TranscriptCitation, index: number, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card" key={citationCardKey(citation, index)}>
      <span className="aui-message-file-icon">
        <Link2 size={16} />
      </span>
      <span>
        <strong>
          {citation.url ? (
            <a href={citation.url} target="_blank" rel="noreferrer">
              {citationTitle(citation, text)}
            </a>
          ) : (
            citationTitle(citation, text)
          )}
        </strong>
        <small>{citationMeta(citation, text)}</small>
      </span>
    </article>
  );
}

function citationCardKey(citation: TranscriptCitation, index: number) {
  return `${citationStableKey(citation, index)}-${index}`;
}

function citationStableKey(citation: TranscriptCitation, index: number) {
  return citation.id || citation.url || citation.title || `${citation.sourceName ?? 'citation'}-${index}`;
}

function citationTitle(citation: TranscriptCitation, text: AssistantUiText) {
  if (citation.title?.trim()) return citation.title.trim();
  if (citation.url) return citationHost(citation.url);
  if (citation.sourceName) return `${formatCitationToolName(citation.sourceName)} ${text.translate('message.protocol.citation.citation', 'citation')}`;
  return text.translate('message.protocol.citation.metadata', 'Citation metadata');
}

function citationMeta(citation: TranscriptCitation, text: AssistantUiText) {
  const parts = [
    citation.sourceName ? formatCitationToolName(citation.sourceName) : undefined,
    citation.url ? citationHost(citation.url) : undefined,
    citation.completed
      ? text.translate('message.protocol.citation.complete', 'Citation complete')
      : text.translate('message.protocol.citation.preserved', 'Citation preserved'),
  ].filter((part): part is string => Boolean(part));

  return parts.join(' · ');
}

function citationHost(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function formatCitationToolName(toolName: string) {
  const label = toolName.replace(/[_-]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
