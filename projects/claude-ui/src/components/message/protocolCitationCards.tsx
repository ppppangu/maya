import { Link2 } from 'lucide-react';
import type { TranscriptMessage, TranscriptStreamCitation } from '../../types/components/transcript';

type NormalizedTranscriptCitation = TranscriptStreamCitation;

export function messageCitationsFor(message: TranscriptMessage): NormalizedTranscriptCitation[] {
  const candidates = [...(message.streamCitations ?? []), ...(message.citations ?? [])];
  const citations = candidates
    .map(normalizeTranscriptCitation)
    .filter((citation): citation is NormalizedTranscriptCitation => Boolean(citation));
  const seen = new Set<string>();

  return citations.filter((citation, index) => {
    const key = citationStableKey(citation, index);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function renderCitationCard(citation: NormalizedTranscriptCitation, index: number) {
  return (
    <article className="aui-message-protocol-card" key={citationCardKey(citation, index)}>
      <span className="aui-message-file-icon">
        <Link2 size={16} />
      </span>
      <span>
        <strong>
          {citation.url ? (
            <a href={citation.url} target="_blank" rel="noreferrer">
              {citationTitle(citation)}
            </a>
          ) : (
            citationTitle(citation)
          )}
        </strong>
        <small>{citationMeta(citation)}</small>
      </span>
    </article>
  );
}

function normalizeTranscriptCitation(candidate: TranscriptStreamCitation): NormalizedTranscriptCitation | null {
  if (!isPlainRecord(candidate)) return null;

  const wrapper = candidate as Record<string, unknown>;
  const id = firstString(wrapper.id);
  const title = firstString(wrapper.title);
  const url = firstString(wrapper.url);
  const sourceName = firstString(wrapper.sourceName);
  const sources = Array.isArray(wrapper.sources) ? wrapper.sources : undefined;
  const metadata = wrapper.metadata;

  if (!id && !title && !url && !sourceName && !sources?.length && metadata === undefined) return null;

  const normalized: NormalizedTranscriptCitation = {
    id: id ?? citationFallbackId(title, url, sourceName),
    ...(title ? { title } : {}),
    ...(url ? { url } : {}),
    ...(metadata !== undefined ? { metadata } : {}),
    ...(sourceName ? { sourceName } : {}),
    ...(sources ? { sources } : {}),
  };
  const ended = citationEnded(wrapper);
  const blockIndex = firstNumber(wrapper.blockIndex);
  const startIndex = firstNumber(wrapper.startIndex);
  const endIndex = firstNumber(wrapper.endIndex);

  return {
    ...normalized,
    ...(ended !== undefined ? { ended } : {}),
    ...(firstString(wrapper.status) ? { status: firstString(wrapper.status) } : {}),
    ...(blockIndex !== undefined ? { blockIndex } : {}),
    ...(startIndex !== undefined ? { startIndex } : {}),
    ...(endIndex !== undefined ? { endIndex } : {}),
  };
}

function citationCardKey(citation: NormalizedTranscriptCitation, index: number) {
  return `${citationStableKey(citation, index)}-${index}`;
}

function citationStableKey(citation: NormalizedTranscriptCitation, index: number) {
  return citation.id || citation.url || citation.title || `${citation.sourceName ?? 'citation'}-${index}`;
}

function citationTitle(citation: NormalizedTranscriptCitation) {
  if (citation.title?.trim()) return citation.title.trim();
  if (citation.url) return citationHost(citation.url);
  if (citation.sourceName) return `${formatCitationToolName(citation.sourceName)} citation`;
  return 'Citation metadata';
}

function citationMeta(citation: NormalizedTranscriptCitation) {
  const parts = [
    citation.sourceName ? formatCitationToolName(citation.sourceName) : undefined,
    citation.url ? citationHost(citation.url) : undefined,
    citation.ended || citation.status === 'complete' || citation.status === 'ended' ? 'Citation complete' : 'Citation preserved',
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

function citationEnded(record: Record<string, unknown>) {
  const ended = firstBoolean(record.ended);
  if (ended !== undefined) return ended;

  const status = firstString(record.status)?.toLowerCase();
  if (status === 'complete' || status === 'completed' || status === 'ended') return true;
  if (status === 'open' || status === 'started') return false;
  if (firstNumber(record.endIndex) !== undefined) return true;
  return undefined;
}

function citationFallbackId(title?: string, url?: string, sourceName?: string) {
  return [url, title, sourceName].filter(Boolean).join('|') || 'citation';
}

function firstString(...values: unknown[]) {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0)?.trim();
}

function firstNumber(...values: unknown[]) {
  return values.find((value): value is number => typeof value === 'number' && Number.isFinite(value));
}

function firstBoolean(...values: unknown[]) {
  return values.find((value): value is boolean => typeof value === 'boolean');
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}
