import { Code2, Download, FileText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';
import type { WorkspaceArtifactUpdateInput } from '../../types/workspace/inputs';
import { runAsyncAction } from '../primitives/interaction';
import { useAssistantUiText } from '../localizationContext';
import { ArtifactRenderedPreview } from './ArtifactRenderedPreview';
import { ArtifactVersionStrip } from './ArtifactVersionStrip';
import { artifactLabelForItem, artifactVersionsForItem, currentArtifactVersionIndex } from './artifactPreviewModel';
import { iconForItem } from './itemIcons';

export function ArtifactPreviewPanel({
  item,
  onClose,
  onDownload,
  onSave,
}: {
  item: WorkspaceListItem;
  onClose: () => void;
  onDownload: (artifactId: string) => MaybePromise<void>;
  onSave: (artifactId: string, update: WorkspaceArtifactUpdateInput) => MaybePromise<void>;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`workspace.artifacts.preview.${key}`, fallback, values);
  const Icon = iconForItem(item);
  const versions = artifactVersionsForItem(item);
  const currentVersionIndex = currentArtifactVersionIndex(item, versions);
  const [draftTitle, setDraftTitle] = useState(item.title);
  const [draftContent, setDraftContent] = useState(item.content ?? item.subtitle);
  const [selectedVersionIndex, setSelectedVersionIndex] = useState(currentVersionIndex);
  const [viewMode, setViewMode] = useState<'preview' | 'source'>('preview');

  useEffect(() => {
    setDraftTitle(item.title);
    setDraftContent(item.content ?? item.subtitle);
    setSelectedVersionIndex(currentVersionIndex);
    setViewMode('preview');
  }, [currentVersionIndex, item]);

  const originalContent = item.content ?? item.subtitle;
  const lineCount = draftContent.split('\n').length;
  const artifactLabel = localizedArtifactLabelForItem(item, text);
  const selectedVersion = versions[selectedVersionIndex];
  const isViewingCurrentVersion = selectedVersionIndex === currentVersionIndex;
  const baselineTitle = isViewingCurrentVersion ? item.title : selectedVersion?.title ?? item.title;
  const baselineContent = isViewingCurrentVersion ? originalContent : selectedVersion?.content ?? selectedVersion?.preview ?? originalContent;
  const isDirty = draftTitle !== baselineTitle || draftContent !== baselineContent;

  const selectArtifactVersion = (versionIndex: number) => {
    const version = versions[versionIndex];
    if (!version) return;
    setSelectedVersionIndex(versionIndex);
    setDraftTitle(version.title);
    setDraftContent(version.content ?? version.preview ?? originalContent);
    setViewMode('preview');
  };

  return (
    <aside className="aui-artifact-panel" aria-label={t('workspace', 'Artifact workspace')}>
      <div className="aui-artifact-panel-header">
        <div className="aui-artifact-heading">
          <span>
            <Icon size={18} />
          </span>
          <div>
            <p>{text.translate(`workspace.artifacts.preview.artifactKind.${item.kind ?? 'document'}`, `${artifactLabel} artifact`, { kind: artifactLabel })}</p>
            <h2>{item.title}</h2>
          </div>
        </div>
        <button type="button" aria-label={t('close', 'Close artifact preview')} onClick={onClose}>
          <X size={17} />
        </button>
      </div>
      <div className="aui-artifact-meta-row">
        <span>{item.meta}</span>
        <span>{t('versionMeta', `Version ${selectedVersionIndex + 1}/${versions.length}`, { current: selectedVersionIndex + 1, total: versions.length })}</span>
        <span>{t('lineCount', `${lineCount} lines`, { count: lineCount })}</span>
          <span>{artifactSaveStateLabel({ isDirty, isViewingCurrentVersion }, text)}</span>
        </div>
      <ArtifactVersionStrip
        currentVersionIndex={currentVersionIndex}
        selectedVersionIndex={selectedVersionIndex}
        versions={versions}
        onSelectVersion={selectArtifactVersion}
      />
      <label className="aui-artifact-title-field">
        <span>{t('title', 'Title')}</span>
        <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} />
      </label>
      <div className="aui-artifact-tabs" role="tablist" aria-label={t('viewTabs', 'Artifact view')}>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'preview'}
          className={viewMode === 'preview' ? 'is-active' : ''}
          onClick={() => setViewMode('preview')}
        >
          <FileText size={15} />
          {t('preview', 'Preview')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'source'}
          className={viewMode === 'source' ? 'is-active' : ''}
          onClick={() => setViewMode('source')}
        >
          <Code2 size={15} />
          {t('source', 'Source')}
        </button>
      </div>
      {viewMode === 'source' ? (
        <label className="aui-artifact-editor">
          <span>{t('content', 'Content')}</span>
          <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} />
        </label>
      ) : (
        <ArtifactRenderedPreview item={item} title={draftTitle} content={draftContent} />
      )}
      <footer className="aui-artifact-footer">
        <span aria-live="polite">
          {artifactFooterStateLabel({ isDirty, isViewingCurrentVersion, selectedVersionLabel: selectedVersion?.label ?? String(selectedVersionIndex + 1) }, text)}
        </span>
        <button type="button" onClick={() => runAsyncAction(() => onDownload(item.id))}>
          <Download size={15} />
          {t('download', 'Download')}
        </button>
        <button
          className="aui-artifact-save"
          type="button"
          disabled={!draftTitle.trim()}
          onClick={() => runAsyncAction(() => onSave(item.id, { title: draftTitle, content: draftContent }))}
        >
          {t('save', 'Save')}
        </button>
      </footer>
    </aside>
  );
}

function localizedArtifactLabelForItem(item: WorkspaceListItem, text: ReturnType<typeof useAssistantUiText>) {
  return text.translate(`workspace.artifacts.kind.${item.kind ?? 'document'}`, artifactLabelForItem(item));
}

function artifactSaveStateLabel({ isDirty, isViewingCurrentVersion }: { isDirty: boolean; isViewingCurrentVersion: boolean }, text: ReturnType<typeof useAssistantUiText>) {
  if (isDirty) return text.translate('workspace.artifacts.preview.unsavedChanges', 'Unsaved changes');
  if (isViewingCurrentVersion) return text.translate('workspace.artifacts.preview.saved', 'Saved');
  return text.translate('workspace.artifacts.preview.viewingHistory', 'Viewing history');
}

function artifactFooterStateLabel(
  {
    isDirty,
    isViewingCurrentVersion,
    selectedVersionLabel,
  }: {
    isDirty: boolean;
    isViewingCurrentVersion: boolean;
    selectedVersionLabel: string;
  },
  text: ReturnType<typeof useAssistantUiText>,
) {
  if (isDirty) return text.translate('workspace.artifacts.preview.draftHasChanges', 'Draft has changes');
  if (isViewingCurrentVersion) return text.translate('workspace.artifacts.preview.upToDate', 'Up to date');
  return text.translate('workspace.artifacts.preview.viewingVersion', `Viewing v${selectedVersionLabel}`, { version: selectedVersionLabel });
}
