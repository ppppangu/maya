import { FileText, RotateCcw, X } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { WorkspaceAttachmentUpload } from '../../types/workspace/domain/index';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { optionDomId, runAsyncAction } from '../primitives/interaction';
import { useAssistantUiText } from '../localizationContext';
import { attachmentEncodingLabel } from './formatters';
import { clampPercent } from './newChatSurfaceModel';

export function ChatComposerAttachments({
  attachments,
  attachmentUploads,
  onAttachmentCancel,
  onAttachmentRemove,
  onAttachmentRetry,
}: Pick<AssistantWorkspaceViewModel, 'attachments' | 'attachmentUploads' | 'onAttachmentCancel' | 'onAttachmentRemove' | 'onAttachmentRetry'>) {
  const text = useAssistantUiText();
  if (!attachments.length && !attachmentUploads.length) return null;

  return (
    <div className="aui-attachment-chips" aria-label={text.workspace.attachedFiles}>
      {attachments.map((attachment) => (
        <span className="aui-attachment-chip" key={attachment.id}>
          <FileText size={15} />
          <strong>{attachment.name}</strong>
          <small title={attachment.contentDigest ?? attachment.contentPreview}>
            {text.formatBytes(attachment.size)} · {localizedAttachmentEncodingLabel(attachment.encoding, text)}
          </small>
          <button type="button" aria-label={text.workspace.removeAttachment(attachment.name)} onClick={() => onAttachmentRemove(attachment.id)}>
            <X size={14} />
          </button>
        </span>
      ))}
      {attachmentUploads.map((upload) => {
        const uploadProgress = clampPercent(upload.progress);
        const uploadStatusId = optionDomId('attachment-upload-status', upload.id, 0);
        const statusRole = upload.status === 'error' ? 'alert' : upload.status === 'uploading' ? undefined : 'status';
        const statusText = localizedUploadStatusText(upload, text);

        return (
          <span className={`aui-attachment-chip aui-attachment-upload is-${upload.status}`} key={upload.id}>
            <FileText size={15} />
            <strong>{upload.name}</strong>
            <small id={uploadStatusId} role={statusRole} aria-live={upload.status === 'error' ? 'assertive' : upload.status === 'uploading' ? undefined : 'polite'} title={upload.error}>
              {statusText}
            </small>
            {upload.status === 'uploading' ? (
              <span
                className="aui-upload-progress"
                role="progressbar"
                aria-label={text.workspace.uploadProgressFor(upload.name)}
                aria-describedby={uploadStatusId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadProgress}
              >
                <span style={{ width: `${uploadProgress}%` }} />
              </span>
            ) : null}
            {upload.status !== 'uploading' ? (
              <button className="aui-attachment-retry" type="button" aria-label={text.workspace.retryAttachment(upload.name)} onClick={() => runAsyncAction(() => onAttachmentRetry(upload.id))}>
                <RotateCcw size={13} />
                {text.workspace.retryUpload}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={upload.status === 'uploading' ? text.workspace.cancelAttachment(upload.name) : text.workspace.dismissAttachment(upload.name)}
              onClick={() => onAttachmentCancel(upload.id)}
            >
              <X size={14} />
            </button>
          </span>
        );
      })}
    </div>
  );
}

function localizedUploadStatusText(upload: WorkspaceAttachmentUpload, text: AssistantUiText) {
  if (upload.status === 'uploading') return text.workspace.uploadingAttachment(Math.max(0, Math.min(100, upload.progress)));
  if (upload.status === 'cancelled') return text.workspace.attachmentUploadCancelled;
  return upload.error ?? text.workspace.attachmentUploadFailed;
}

function localizedAttachmentEncodingLabel(encoding: Parameters<typeof attachmentEncodingLabel>[0], text: AssistantUiText) {
  return text.translate(`workspace.attachments.encoding.${encoding ?? 'metadata'}`, attachmentEncodingLabel(encoding));
}
