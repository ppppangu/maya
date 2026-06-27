import type { MessageMarkdownBlock } from './messageMarkdownParser';

export function MessageMarkdownTable({ block }: { block: Extract<MessageMarkdownBlock, { type: 'table' }> }) {
  return (
    <div className="aui-markdown-table-wrap">
      <table className="aui-markdown-table">
        <thead>
          <tr>
            {block.headers.map((header, index) => (
              <th key={`${header}-${index}`} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={`row-${rowIndex}`}>
              {block.headers.map((_, cellIndex) => (
                <td key={`cell-${rowIndex}-${cellIndex}`}>{row[cellIndex] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
