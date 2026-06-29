import type { WorkspaceArtifactVersion } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { formatShortDate } from './formatters';

export function ArtifactVersionStrip({
  currentVersionIndex,
  selectedVersionIndex,
  versions,
  onSelectVersion,
}: {
  currentVersionIndex: number;
  selectedVersionIndex: number;
  versions: WorkspaceArtifactVersion[];
  onSelectVersion: (versionIndex: number) => void;
}) {
  const text = useAssistantUiText();
  if (versions.length <= 1) return null;

  return (
    <div className="aui-artifact-version-strip" aria-label={text.translate('workspace.artifacts.versions.label', 'Artifact versions')}>
      {versions.map((version, index) => (
        <button
          type="button"
          key={version.id}
          className={index === selectedVersionIndex ? 'is-active' : ''}
          aria-pressed={index === selectedVersionIndex}
          onClick={() => onSelectVersion(index)}
        >
          <span>v{version.label}</span>
          <small>{index === currentVersionIndex ? text.translate('workspace.artifacts.versions.current', 'Current') : formatShortDate(version.updatedAt)}</small>
        </button>
      ))}
    </div>
  );
}
