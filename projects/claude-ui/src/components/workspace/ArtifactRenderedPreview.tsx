import type { ReactNode } from 'react';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';

export function ArtifactRenderedPreview({ item, title, content }: { item: WorkspaceListItem; title: string; content: string }) {
  const text = useAssistantUiText();

  if (item.kind === 'code') {
    return (
      <div className="aui-artifact-render aui-artifact-render-code" role="tabpanel">
        <div className="aui-code-window-bar">
          <span />
          <span />
          <span />
        </div>
        <pre>{content}</pre>
      </div>
    );
  }

  if (item.kind === 'canvas') {
    return (
      <div className="aui-artifact-render aui-artifact-render-canvas" role="tabpanel">
        <div className="aui-canvas-board">
          <strong>{title}</strong>
          {content
            .split('\n')
            .filter(Boolean)
            .slice(0, 4)
            .map((line) => (
              <span key={line}>{line}</span>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="aui-artifact-render aui-artifact-render-document" role="tabpanel">
      {renderDocumentBlocks(content, text.translate('workspace.artifacts.preview.empty', 'Empty artifact'))}
    </div>
  );
}

function renderDocumentBlocks(content: string, emptyLabel: string) {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (!listItems.length) return;
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {listItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      return;
    }

    if (line.startsWith('# ')) {
      flushList();
      blocks.push(<h3 key={`h-${index}`}>{line.slice(2)}</h3>);
      return;
    }

    if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
      return;
    }

    flushList();
    blocks.push(<p key={`p-${index}`}>{line}</p>);
  });

  flushList();
  return blocks.length ? blocks : <p>{emptyLabel}</p>;
}
