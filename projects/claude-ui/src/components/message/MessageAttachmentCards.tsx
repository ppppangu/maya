import { Download, FileText } from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptAttachment } from '../../types/components/transcript';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';

export function MessageAttachmentCards({
  attachments,
  onAttachmentDownload,
}: {
  attachments: TranscriptAttachment[];
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
}) {
  const text = useAssistantUiText();

  return (
    <div className="aui-message-file-stack" aria-label={text.message.filesLabel}>
      {attachments.map((attachment) => (
        <article className="aui-message-file-card" key={attachment.id} aria-label={text.message.submittedFile(attachment.name)}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{attachment.name}</strong>
            <small>
              {text.message.attachmentEncoding(attachment.encoding)} · {text.formatBytes(attachment.size)}
            </small>
          </span>
          {onAttachmentDownload ? (
            <button type="button" aria-label={text.message.downloadItem(attachment.name)} onClick={() => runAsyncAction(() => onAttachmentDownload(attachment.id))}>
              <Download size={14} />
              {text.message.download}
            </button>
          ) : null}
        </article>
      ))}
    </div>
  );
}
