import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SettingsDialogProps } from '../../types/components/settings-dialog';
import type {
  WorkspaceSettingsActionId,
  WorkspaceSettingsSection,
} from '../../types/workspace/domain/index';
import { optionDomId, useModalDialog } from '../primitives/interaction';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from '../localizationContext';
import { AccountSettingsSection } from './AccountSettingsSection';
import { BillingSettingsSection } from './BillingSettingsSection';
import { CapabilitiesSettingsSection } from './CapabilitiesSettingsSection';
import {
  ConnectorsSettingsSection,
  PluginsSettingsSection,
  SkillsSettingsSection,
} from './CustomizeSettingsSections';
import { DeveloperSettingsSection } from './DeveloperSettingsSection';
import { settingsSummaryEqual } from './draft';
import { ExperienceSettingsSection } from './ExperienceSettingsSection';
import { GeneralSettingsSection } from './GeneralSettingsSection';
import { settingsSearchMatches } from './helpers';
import { settingsSearchItems } from './metadata';
import { PrivacySettingsSection } from './PrivacySettingsSection';
import { SettingsShell } from './SettingsShell';
import type { SettingsActionState, SettingsDataExportState, SettingsSaveState } from './types';
import { UsageSettingsSection } from './UsageSettingsSection';

export const SettingsDialog = memo(function SettingsDialog({
  accountSessions,
  activeSection,
  connectors,
  localization,
  plugins,
  settings,
  skills,
  onClose,
  onCustomizeBrowse,
  onDataExport,
  onSettingsAction,
  onSave,
  onSectionChange,
}: SettingsDialogProps) {
  const text = useResolvedAssistantUiText(localization);
  const [draft, setDraft] = useState(settings);
  const [dataExportState, setDataExportState] = useState<SettingsDataExportState>({ status: 'idle' });
  const [actionState, setActionState] = useState<SettingsActionState>({ status: 'idle' });
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [activeSettingsSearchIndex, setActiveSettingsSearchIndex] = useState(0);
  const [allowedDomainInput, setAllowedDomainInput] = useState('');
  const [saveState, setSaveState] = useState<SettingsSaveState>({ status: 'idle' });
  const dialogRef = useRef<HTMLElement | null>(null);
  const settingsSearchInputRef = useRef<HTMLInputElement | null>(null);
  const previousSettingsRef = useRef(settings);
  const settingsSearchResults = useMemo(
    () =>
      settingsSearchQuery.trim()
        ? settingsSearchItems.filter((item) => settingsSearchMatches(item, settingsSearchQuery, text)).slice(0, 8)
        : [],
    [settingsSearchQuery, text],
  );
  const activeSettingsSearchResult = settingsSearchResults[activeSettingsSearchIndex];
  const activeSettingsSearchResultId = activeSettingsSearchResult
    ? optionDomId('settings-search-option', `${activeSettingsSearchResult.section}-${activeSettingsSearchResult.title}`, activeSettingsSearchIndex)
    : undefined;

  useEffect(() => {
    const previousSettings = previousSettingsRef.current;
    if (settingsSummaryEqual(previousSettings, settings)) return;

    previousSettingsRef.current = settings;
    setDraft((currentDraft) => {
      if (saveState.status === 'saving' || saveState.status === 'error') return currentDraft;
      if (!settingsSummaryEqual(currentDraft, previousSettings)) return currentDraft;
      setAllowedDomainInput('');
      return settings;
    });
  }, [settings, saveState.status]);

  const exportData = useCallback(async () => {
    setDataExportState({ status: 'exporting' });

    try {
      const receipt = await onDataExport();
      setDataExportState({ status: 'complete', receipt });
    } catch (error) {
      setDataExportState({ status: 'error', message: error instanceof Error ? error.message : text.settings.dataExportFailed });
    }
  }, [onDataExport, text.settings.dataExportFailed]);

  const closeAndSave = useCallback(async () => {
    if (saveState.status === 'saving') return;
    setSaveState({ status: 'saving' });

    try {
      await onSave(draft);
      setSaveState({ status: 'idle' });
      onClose();
    } catch (error) {
      setSaveState({ status: 'error', message: error instanceof Error ? error.message : text.settings.saveFailed });
    }
  }, [draft, onClose, onSave, saveState.status, text.settings.saveFailed]);

  useModalDialog(dialogRef, {
    initialFocusRef: settingsSearchInputRef,
    onEscape: () => {
      if (saveState.status !== 'saving') void closeAndSave();
    },
  });

  useEffect(() => {
    setActiveSettingsSearchIndex(0);
  }, [settingsSearchResults]);

  const runSettingsAction = useCallback(
    async (action: WorkspaceSettingsActionId) => {
      setActionState({ status: 'running', action });

      try {
        setActionState({ status: 'complete', receipt: await onSettingsAction(action) });
      } catch (error) {
        setActionState({ status: 'error', message: error instanceof Error ? error.message : text.settings.actionFailed });
      }
    },
    [onSettingsAction, text.settings.actionFailed],
  );

  const chooseSearchResult = useCallback(
    (section: WorkspaceSettingsSection) => {
      onSectionChange(section);
      setSettingsSearchQuery('');
      setActiveSettingsSearchIndex(0);
    },
    [onSectionChange],
  );

  const moveActiveSettingsSearchResult = useCallback(
    (nextIndex: number) => {
      if (!settingsSearchResults.length) {
        setActiveSettingsSearchIndex(0);
        return;
      }

      setActiveSettingsSearchIndex(Math.max(0, Math.min(settingsSearchResults.length - 1, nextIndex)));
    },
    [settingsSearchResults.length],
  );

  const addAllowedDomain = useCallback(() => {
    const normalizedDomain = allowedDomainInput.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
    if (!normalizedDomain) return;

    setDraft((current) => ({
      ...current,
      codeExecutionAllowedDomains: Array.from(new Set([...(current.codeExecutionAllowedDomains ?? []), normalizedDomain])),
    }));
    setAllowedDomainInput('');
  }, [allowedDomainInput]);

  const section = (() => {
    switch (activeSection) {
      case 'general':
        return <GeneralSettingsSection draft={draft} setDraft={setDraft} />;
      case 'account':
        return <AccountSettingsSection accountSessions={accountSessions} actionState={actionState} onAction={(action) => void runSettingsAction(action)} />;
      case 'privacy':
        return (
          <PrivacySettingsSection
            actionState={actionState}
            dataExportState={dataExportState}
            draft={draft}
            setDraft={setDraft}
            onAction={(action) => void runSettingsAction(action)}
            onDataExport={() => void exportData()}
            onSectionChange={onSectionChange}
          />
        );
      case 'capabilities':
        return (
          <CapabilitiesSettingsSection
            actionState={actionState}
            allowedDomainInput={allowedDomainInput}
            draft={draft}
            setDraft={setDraft}
            onAction={(action) => void runSettingsAction(action)}
            onAddAllowedDomain={addAllowedDomain}
            onAllowedDomainInputChange={setAllowedDomainInput}
            onCustomizeBrowse={onCustomizeBrowse}
          />
        );
      case 'billing':
        return <BillingSettingsSection draft={draft} />;
      case 'usage':
        return <UsageSettingsSection />;
      case 'skills':
        return <SkillsSettingsSection skills={skills} onCustomizeBrowse={onCustomizeBrowse} />;
      case 'connectors':
        return <ConnectorsSettingsSection connectors={connectors} onCustomizeBrowse={onCustomizeBrowse} />;
      case 'plugins':
        return <PluginsSettingsSection plugins={plugins} onCustomizeBrowse={onCustomizeBrowse} />;
      case 'developer':
        return <DeveloperSettingsSection actionState={actionState} draft={draft} setDraft={setDraft} onAction={(action) => void runSettingsAction(action)} />;
      case 'experience':
        return <ExperienceSettingsSection draft={draft} setDraft={setDraft} />;
      default:
        return null;
    }
  })();

  return (
    <AssistantUiTextProvider text={text}>
    <SettingsShell
      actionState={actionState}
      activeSection={activeSection}
      activeSearchIndex={activeSettingsSearchIndex}
      activeSearchResult={activeSettingsSearchResult}
      activeSearchResultId={activeSettingsSearchResultId}
      dialogRef={dialogRef}
      saveState={saveState}
      searchInputRef={settingsSearchInputRef}
      searchQuery={settingsSearchQuery}
      searchResults={settingsSearchResults}
      onActionResultClose={() => setActionState({ status: 'idle' })}
      onChooseSearchResult={chooseSearchResult}
      onClose={() => void closeAndSave()}
      onMoveActiveSearchResult={moveActiveSettingsSearchResult}
      onSaveErrorClose={() => setSaveState({ status: 'idle' })}
      onSearchIndexChange={setActiveSettingsSearchIndex}
      onSearchQueryChange={setSettingsSearchQuery}
      onSectionChange={onSectionChange}
    >
      {section}
    </SettingsShell>
    </AssistantUiTextProvider>
  );
});
