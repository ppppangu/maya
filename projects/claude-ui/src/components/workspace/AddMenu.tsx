import { Beaker, ChevronDown, Grid2X2, Paperclip, Search, Sparkles } from 'lucide-react';
import { useRef, type RefObject } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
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
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef, { onEscape: onClose, restoreFocusRef });

  const items = [
    { label: 'Add files', icon: Paperclip, detail: null },
    { label: 'Skills', icon: Beaker, detail: 'navigate' },
    { label: 'Add connector', icon: Grid2X2, detail: 'navigate' },
    { label: 'Add plugins...', icon: Sparkles, detail: null },
    { label: 'Research', icon: Search, detail: researchEnabled ? 'checked' : null },
    { label: 'Web search', icon: Grid2X2, detail: webSearchEnabled ? 'checked' : null },
  ];

  return (
    <div ref={menuRef} id="aui-add-menu" className="aui-popover aui-add-menu" role="menu">
      {items.map((item) => {
        const checked = item.label === 'Research' ? researchEnabled : item.label === 'Web search' ? webSearchEnabled : undefined;
        const role = checked === undefined ? 'menuitem' : 'menuitemcheckbox';

        return (
          <button
            key={item.label}
            type="button"
            role={role}
            aria-checked={checked}
            onClick={
              item.label === 'Add files'
                ? onChooseFiles
                : item.label === 'Skills'
                  ? onSkillsBrowse
                : item.label === 'Add connector'
                  ? onConnectorBrowse
                : item.label === 'Add plugins...'
                  ? onPluginsBrowse
                : item.label === 'Research'
                  ? () => runAsyncAction(() => onSettingsPatch({ researchEnabled: !researchEnabled }))
                  : item.label === 'Web search'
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
