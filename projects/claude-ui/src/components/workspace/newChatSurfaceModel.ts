import type { WorkspaceAttachmentUpload, WorkspaceMessage } from '../../types/workspace/domain/index';

export function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function uploadStatusText(upload: WorkspaceAttachmentUpload) {
  if (upload.status === 'uploading') return `Uploading ${Math.max(0, Math.min(100, upload.progress))}%`;
  if (upload.status === 'cancelled') return 'Cancelled';
  return upload.error ?? 'Upload failed';
}

export function firstUserMessageTitle(messages: WorkspaceMessage[], fallback = 'New chat') {
  const content = messages.find((message) => message.role === 'user')?.content.trim();
  if (!content) return fallback;
  return content.length > 48 ? `${content.slice(0, 45)}...` : content;
}

export function projectKnowledgeStatus(knowledgeCount: number) {
  if (!knowledgeCount) return 'Project instructions available';
  return `${knowledgeCount} project knowledge source${knowledgeCount === 1 ? '' : 's'} available`;
}
