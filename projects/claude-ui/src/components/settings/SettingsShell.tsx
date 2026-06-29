import { X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import type { WorkspaceSettingsSection } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { SettingsActionResult } from './SettingsActionResult';
import { SettingsSearchNav } from './SettingsSearchNav';
import type { SettingsSearchItem } from './metadata';
import type { SettingsActionState, SettingsSaveState } from './types';

export function SettingsShell({
  actionState,
  activeSection,
  activeSearchIndex,
  activeSearchResult,
  activeSearchResultId,
  children,
  dialogRef,
  saveState,
  searchInputRef,
  searchQuery,
  searchResults,
  onActionResultClose,
  onChooseSearchResult,
  onClose,
  onMoveActiveSearchResult,
  onSaveErrorClose,
  onSearchIndexChange,
  onSearchQueryChange,
  onSectionChange,
}: {
  actionState: SettingsActionState;
  activeSection: WorkspaceSettingsSection;
  activeSearchIndex: number;
  activeSearchResult: SettingsSearchItem | undefined;
  activeSearchResultId: string | undefined;
  children: ReactNode;
  dialogRef: RefObject<HTMLElement | null>;
  saveState: SettingsSaveState;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  searchResults: SettingsSearchItem[];
  onActionResultClose: () => void;
  onChooseSearchResult: (section: WorkspaceSettingsSection) => void;
  onClose: () => void;
  onMoveActiveSearchResult: (nextIndex: number) => void;
  onSaveErrorClose: () => void;
  onSearchIndexChange: (index: number) => void;
  onSearchQueryChange: (query: string) => void;
  onSectionChange: (section: WorkspaceSettingsSection) => void;
}) {
  const text = useAssistantUiText();

  return (
    <div className="aui-dialog-backdrop" role="presentation" dir={text.dir} lang={text.locale}>
      <section ref={dialogRef} className="aui-settings-dialog" role="dialog" aria-modal="true" aria-label={text.settings.dialogLabel} tabIndex={-1}>
        <SettingsSearchNav
          activeSection={activeSection}
          activeSearchIndex={activeSearchIndex}
          activeSearchResult={activeSearchResult}
          activeSearchResultId={activeSearchResultId}
          inputRef={searchInputRef}
          query={searchQuery}
          results={searchResults}
          onChooseResult={onChooseSearchResult}
          onMoveActiveResult={onMoveActiveSearchResult}
          onQueryChange={onSearchQueryChange}
          onSearchIndexChange={onSearchIndexChange}
          onSectionChange={onSectionChange}
        />

        <main className="aui-settings-main">
          <button className="aui-settings-close" type="button" aria-label={text.settings.close} disabled={saveState.status === 'saving'} onClick={onClose}>
            <X size={18} />
          </button>
          {saveState.status === 'error' ? (
            <div className="aui-settings-action-result" role="alert">
              <div>
                <strong>{text.settings.saveFailed}</strong>
                <span>{saveState.message}</span>
              </div>
              <button type="button" onClick={onSaveErrorClose}>
                {text.settings.close}
              </button>
            </div>
          ) : null}

          {children}

          {actionState.status === 'complete' ? (
            <SettingsActionResult receipt={actionState.receipt} onClose={onActionResultClose} />
          ) : actionState.status === 'error' ? (
            <div className="aui-settings-action-result" role="alert">
              <div>
                <strong>{text.settings.actionFailed}</strong>
                <span>{actionState.message}</span>
              </div>
              <button type="button" onClick={onActionResultClose}>
                {text.settings.close}
              </button>
            </div>
          ) : null}
        </main>
      </section>
    </div>
  );
}
