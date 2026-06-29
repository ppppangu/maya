import { Sparkles } from 'lucide-react';
import { memo, useMemo } from 'react';
import { useAssistantUiText } from '../localizationContext';

export const MessageMermaidFallbackPreview = memo(function MessageMermaidFallbackPreview({ code }: { code: string }) {
  const text = useAssistantUiText();
  const diagram = useMemo(() => parseMermaidFallbackDiagram(code), [code]);
  const height = useMemo(() => Math.max(118, 40 + diagram.nodes.length * 54), [diagram.nodes.length]);

  return (
    <svg className="aui-mermaid-svg" role="img" aria-label={text.message.diagramFallbackPreviewLabel} viewBox={`0 0 560 ${height}`} preserveAspectRatio="xMinYMin meet">
      <defs>
        <marker id="aui-mermaid-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>
      <rect className="aui-mermaid-canvas" x="0.5" y="0.5" width="559" height={height - 1} rx="12" />
      {diagram.edges.map((edge, index) => {
        const fromIndex = diagram.nodes.findIndex((node) => node.id === edge.from);
        const toIndex = diagram.nodes.findIndex((node) => node.id === edge.to);
        if (fromIndex === -1 || toIndex === -1) return null;
        const fromY = 46 + fromIndex * 54;
        const toY = 46 + toIndex * 54;
        const midY = (fromY + toY) / 2;
        return (
          <path
            key={`${edge.from}-${edge.to}-${index}`}
            className="aui-mermaid-edge"
            d={`M 378 ${fromY} C 430 ${fromY}, 430 ${midY}, 430 ${toY} L 382 ${toY}`}
            markerEnd="url(#aui-mermaid-arrow)"
          />
        );
      })}
      {diagram.nodes.map((node, index) => {
        const y = 24 + index * 54;
        return (
          <g key={node.id} className="aui-mermaid-node">
            <rect x="46" y={y} width="316" height="44" rx="10" />
            <text x="66" y={y + 27}>
              {node.label}
            </text>
          </g>
        );
      })}
      {!diagram.edges.length ? (
        <g className="aui-mermaid-empty">
          <Sparkles size={15} />
          <text x="66" y={height - 22}>{text.message.diagramPreviewEmptyLabel}</text>
        </g>
      ) : null}
    </svg>
  );
});

function parseMermaidFallbackDiagram(code: string) {
  const nodes = new Map<string, string>();
  const edges: Array<{ from: string; to: string }> = [];
  const lines = code
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('%%') && !/^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram)/i.test(line));

  for (const line of lines) {
    const match = line.match(/^(.+?)\s*(?:-->|---|==>|-.->)\s*(.+?)(?:\s*[:;].*)?$/);
    if (!match) continue;
    const from = parseMermaidNodeToken(match[1]);
    const to = parseMermaidNodeToken(match[2]);
    nodes.set(from.id, from.label);
    nodes.set(to.id, to.label);
    edges.push({ from: from.id, to: to.id });
  }

  if (!nodes.size) {
    const fallbackLabel = lines[0]?.replace(/[:;]+$/, '') || 'Diagram';
    nodes.set('diagram', fallbackLabel.slice(0, 48));
  }

  return {
    nodes: Array.from(nodes, ([id, label]) => ({ id, label })),
    edges,
  };
}

function parseMermaidNodeToken(token: string) {
  const trimmed = token.trim().replace(/[:;]+$/, '');
  const labelMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*(?:\["([^"]+)"\]|\(([^)]+)\)|\{([^}]+)\})/);
  if (labelMatch) {
    return {
      id: labelMatch[1],
      label: (labelMatch[2] || labelMatch[3] || labelMatch[4] || labelMatch[5] || labelMatch[1]).slice(0, 44),
    };
  }

  const bare = trimmed.match(/[A-Za-z0-9_-]+/)?.[0] ?? 'node';
  return { id: bare, label: bare.slice(0, 44) };
}
