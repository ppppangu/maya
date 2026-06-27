import { FileText, RotateCcw, X } from 'lucide-react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { optionDomId, runAsyncAction } from '../primitives/interaction';
import { attachmentEncodingLabel, formatBytes } from './formatters';
import { clampPercent, uploadStatusText } from './newChatSurfaceModel';

export function ChatComposerAttachments({
  attachments,
  attachmentUploads,
  onAttachmentCancel,
  onAttachmentRemove,
  onAttachmentRetry,
}: Pick<AssistantWorkspaceViewModel, 'attachments' | 'attachmentUploads' | 'onAttachmentCancel' | 'onAttachmentRemove' | 'onAttachmentRetry'>) {
  if (!attachments.length && !attachmentUploads.length) return null;

  return (
    <div className="aui-attachment-chips" aria-label="Attached files">
      {attachments.map((attachment) => (
        <span className="aui-attachment-chip" key={attachment.id}>
          <FileText size={15} />
          <strong>{attachment.name}</strong>
          <small title={attachment.contentDigest ?? attachment.contentPreview}>
            {formatBytes(attachment.size)} · {attachmentEncodingLabel(attachment.encoding)}
          </small>
          <button type="button" aria-label={`Remove ${attachment.name}`} onClick={() => onAttachmentRemove(attachment.id)}>
            <X size={14} />
          </button>
        </span>
      ))}
      {attachmentUploads.map((upload) => {
        const uploadProgress = clampPercent(upload.progress);
        const uploadStatusId = optionDomId('attachment-upload-status', upload.id, 0);
        const statusRole = upload.status === 'error' ? 'alert' : upload.status === 'uploading' ? undefined : 'status';

        return (
          <span className={`aui-attachment-chip aui-attachment-upload is-${upload.status}`} key={upload.id}>
            <FileText size={15} />
            <strong>{upload.name}</strong>
            <small id={uploadStatusId} role={statusRole} aria-live={upload.status === 'error' ? 'assertive' : upload.status === 'uploading' ? undefined : 'polite'} title={upload.error}>
              {uploadStatusText(upload)}
            </small>
            {upload.status === 'uploading' ? (
              <span
                className="aui-upload-progress"
                role="progressbar"
                aria-label={`Upload progress for ${upload.name}`}
                aria-describedby={uploadStatusId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadProgress}
              >
                <span style={{ width: `${uploadProgress}%` }} />
              </span>
            ) : null}
            {upload.status !== 'uploading' ? (
              <button className="aui-attachment-retry" type="button" aria-label={`Retry ${upload.name}`} onClick={() => runAsyncAction(() => onAttachmentRetry(upload.id))}>
                <RotateCcw size={13} />
                Retry
              </button>
            ) : null}
            <button type="button" aria-label={`${upload.status === 'uploading' ? 'Cancel' : 'Dismiss'} ${upload.name}`} onClick={() => onAttachmentCancel(upload.id)}>
              <X size={14} />
            </button>
          </span>
        );
      })}
    </div>
  );
}
