import { Download, FileText } from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptAttachment } from '../../types/components/transcript';
import { runAsyncAction } from '../primitives/interaction';
import { attachmentEncodingLabel, formatBytes } from './messageFormatters';

export function MessageAttachmentCards({
  attachments,
  onAttachmentDownload,
}: {
  attachments: TranscriptAttachment[];
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
}) {
  return (
    <div className="aui-message-file-stack" aria-label="Files">
      {attachments.map((attachment) => (
        <article className="aui-message-file-card" key={attachment.id} aria-label={`Submitted file ${attachment.name}`}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{attachment.name}</strong>
            <small>
              {attachmentEncodingLabel(attachment.encoding)} · {formatBytes(attachment.size)}
            </small>
          </span>
          {onAttachmentDownload ? (
            <button type="button" aria-label={`Download ${attachment.name}`} onClick={() => runAsyncAction(() => onAttachmentDownload(attachment.id))}>
              <Download size={14} />
              Download
            </button>
          ) : null}
        </article>
      ))}
    </div>
  );
}
