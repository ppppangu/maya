import { memo, useMemo } from 'react';
import { MessageCodeBlock } from './MessageCodeBlock';
import { MessageMarkdownTable } from './MessageMarkdownTable';
import { parseMessageMarkdown } from './messageMarkdownParser';

export const MessageMarkdown = memo(function MessageMarkdown({ content }: { content: string }) {
  const blocks = useMemo(() => parseMessageMarkdown(content), [content]);
  if (!blocks.length) return null;

  return (
    <div className="aui-message-markdown">
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return <MessageCodeBlock key={`${block.type}-${index}`} block={block} />;
        }

        if (block.type === 'table') {
          return <MessageMarkdownTable key={`${block.type}-${index}`} block={block} />;
        }

        return <p key={`${block.type}-${index}`}>{block.text}</p>;
      })}
    </div>
  );
});
