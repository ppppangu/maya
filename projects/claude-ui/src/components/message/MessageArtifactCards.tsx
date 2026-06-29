import { Download, Eye, FileText } from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type { TranscriptArtifact } from '../../types/components/transcript';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';

export function MessageArtifactCards({
  artifacts,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
}: {
  artifacts: TranscriptArtifact[];
  onArtifactSelect?: (artifactId: string | null) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
}) {
  const text = useAssistantUiText();

  return (
    <div className="aui-message-artifact-stack" aria-label={text.message.filesLabel}>
      {artifacts.map((artifact) => (
        <article className="aui-message-artifact-card" key={artifact.id} aria-label={text.message.artifact(artifact.title)}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{artifact.title}</strong>
            <small>{artifact.meta ?? artifact.subtitle}</small>
          </span>
          {onArtifactSelect || onArtifactDownload ? (
            <div>
              {onArtifactSelect ? (
                <button type="button" aria-label={text.message.viewItem(artifact.title)} onClick={() => onArtifactSelect(artifact.id)}>
                  <Eye size={14} />
                  {text.message.view}
                </button>
              ) : null}
              {onArtifactDownload ? (
                <button type="button" aria-label={text.message.downloadItem(artifact.title)} onClick={() => runAsyncAction(() => onArtifactDownload(artifact.id))}>
                  <Download size={14} />
                  {text.message.download}
                </button>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
      {artifacts.length > 1 && onArtifactsDownload ? (
        <button className="aui-message-download-all" type="button" onClick={() => runAsyncAction(() => onArtifactsDownload(artifacts.map((artifact) => artifact.id)))}>
          {text.message.downloadAll}
        </button>
      ) : null}
    </div>
  );
}
