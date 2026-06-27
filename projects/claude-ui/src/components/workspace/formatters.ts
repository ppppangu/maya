import type { WorkspaceAttachment } from '../../types/workspace/domain/index';

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'now';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

export function attachmentEncodingLabel(encoding: WorkspaceAttachment['encoding']) {
  if (encoding === 'base64') return 'Binary';
  if (encoding === 'text') return 'Text';
  return 'Metadata';
}
