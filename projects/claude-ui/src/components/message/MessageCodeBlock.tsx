import { Copy } from 'lucide-react';
import { createElement, lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useAssistantUiText } from '../localizationContext';
import type { MessageMarkdownBlock } from './messageMarkdownParser';

const mermaidPreviewComponent = lazy(() => import('./MessageMermaidPreview').then((module) => ({ default: module.MessageMermaidPreview })));

export const MessageCodeBlock = memo(function MessageCodeBlock({ block }: { block: Extract<MessageMarkdownBlock, { type: 'code' }> }) {
  const text = useAssistantUiText();
  const [copied, setCopied] = useState(false);
  const copyResetTimeoutRef = useRef<number | undefined>(undefined);
  const language = block.language || 'text';
  const isMermaid = language.toLowerCase() === 'mermaid';

  useEffect(() => {
    return () => {
      if (copyResetTimeoutRef.current !== undefined) window.clearTimeout(copyResetTimeoutRef.current);
    };
  }, []);

  const copyCode = useCallback(async () => {
    if (copyResetTimeoutRef.current !== undefined) window.clearTimeout(copyResetTimeoutRef.current);
    setCopied(true);
    copyResetTimeoutRef.current = window.setTimeout(() => setCopied(false), 1400);
    try {
      await navigator.clipboard?.writeText(block.code);
    } catch {
      // Clipboard can be unavailable in embedded browsers; the visible receipt still mirrors the attempted action.
    }
  }, [block.code]);

  return (
    <section className={`aui-markdown-code ${isMermaid ? 'is-mermaid' : ''}`} aria-label={isMermaid ? text.message.diagramCodeLabel : text.message.codeLabel(language)}>
      <header>
        <span>{isMermaid ? 'Mermaid' : language}</span>
        <span className="aui-visually-hidden" role="status" aria-live="polite">
          {copied ? text.message.codeCopiedReceipt : ''}
        </span>
        <button type="button" aria-label={copied ? text.message.copiedCode : text.message.copyCode} onClick={copyCode}>
          <Copy size={13} />
          {copied ? text.message.copied : text.message.copy}
        </button>
      </header>
      {isMermaid ? (
        <div className="aui-mermaid-preview" aria-label={text.message.diagramPreviewLabel}>
          <Suspense fallback={null}>
            {createElement(mermaidPreviewComponent, { code: block.code })}
          </Suspense>
        </div>
      ) : null}
      <pre>
        <code>{block.code}</code>
      </pre>
    </section>
  );
});
