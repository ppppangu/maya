import { Beaker, ChevronDown, Grid2X2, Paperclip, Search, Sparkles } from 'lucide-react';
import { useRef, type RefObject } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction, useMenuKeyboard } from '../primitives/interaction';

export function AddMenu({
  researchEnabled,
  webSearchEnabled,
  onChooseFiles,
  onConnectorBrowse,
  onSkillsBrowse,
  onPluginsBrowse,
  onClose,
  onSettingsPatch,
  restoreFocusRef,
}: {
  researchEnabled: boolean;
  webSearchEnabled: boolean;
  onChooseFiles: () => void;
  onConnectorBrowse: () => void;
  onClose: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
  restoreFocusRef?: RefObject<HTMLElement | null>;
}) {
  const text = useAssistantUiText();
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef, { onEscape: onClose, restoreFocusRef });

  const items = [
    { id: 'files', label: text.workspace.addFiles, icon: Paperclip, detail: null },
    { id: 'skills', label: text.workspace.skills, icon: Beaker, detail: 'navigate' },
    { id: 'connector', label: text.workspace.addConnector, icon: Grid2X2, detail: 'navigate' },
    { id: 'plugins', label: text.workspace.addPlugins, icon: Sparkles, detail: null },
    { id: 'research', label: text.workspace.research, icon: Search, detail: researchEnabled ? 'checked' : null },
    { id: 'web-search', label: text.workspace.webSearch, icon: Grid2X2, detail: webSearchEnabled ? 'checked' : null },
  ];

  return (
    <div ref={menuRef} id="aui-add-menu" className="aui-popover aui-add-menu" role="menu">
      {items.map((item) => {
        const checked = item.id === 'research' ? researchEnabled : item.id === 'web-search' ? webSearchEnabled : undefined;
        const role = checked === undefined ? 'menuitem' : 'menuitemcheckbox';

        return (
          <button
            key={item.id}
            type="button"
            role={role}
            aria-checked={checked}
            onClick={
              item.id === 'files'
                ? onChooseFiles
                : item.id === 'skills'
                  ? onSkillsBrowse
                : item.id === 'connector'
                  ? onConnectorBrowse
                : item.id === 'plugins'
                  ? onPluginsBrowse
                : item.id === 'research'
                  ? () => runAsyncAction(() => onSettingsPatch({ researchEnabled: !researchEnabled }))
                  : item.id === 'web-search'
                    ? () => runAsyncAction(() => onSettingsPatch({ webSearchEnabled: !webSearchEnabled }))
                    : undefined
            }
          >
            <item.icon size={17} />
            <span>{item.label}</span>
            {item.detail === 'navigate' ? <ChevronDown size={14} className="aui-rotate-left" /> : null}
            {item.detail === 'checked' ? (
              <span className="aui-check" aria-hidden="true">
                {'\u2713'}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
