import {
  Beaker,
  ChevronRight,
  Github,
  Grid2X2,
  Paperclip,
  Search,
  Sparkles,
  Square,
} from 'lucide-react';
import { useState } from 'react';
import type { RefObject } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { runAsyncAction } from '../primitives/interaction';

export type ProjectAddContextMenuProps = {
  researchEnabled: boolean;
  webSearchEnabled: boolean;
  onAddConnector: () => void;
  onAddCustomConnector: () => void;
  onAddFiles: () => void;
  onAddGitHub: () => void;
  onAddPlugins: () => void;
  onAddSkills: () => void;
  onTakeScreenshot: () => void;
  onClose: () => void;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
  restoreFocusRef?: RefObject<HTMLElement | null>;
};

export function ProjectAddContextMenu({
  researchEnabled,
  webSearchEnabled,
  onAddConnector,
  onAddCustomConnector,
  onAddFiles,
  onAddGitHub,
  onAddPlugins,
  onAddSkills,
  onTakeScreenshot,
  onClose,
  onSettingsPatch,
  restoreFocusRef,
}: ProjectAddContextMenuProps) {
  const [activeSubmenu, setActiveSubmenu] = useState<'skills' | 'connectors' | null>(null);
  const items = [
    { label: 'Add files or photos', shortcut: 'Ctrl+U', icon: Paperclip, role: 'menuitem', onClick: onAddFiles, submenu: null },
    { label: 'Take a screenshot', icon: Square, role: 'menuitem', onClick: onTakeScreenshot },
    { label: 'Add from GitHub', icon: Github, role: 'menuitem', onClick: onAddGitHub },
    { label: 'Skills', icon: Beaker, role: 'menuitem', submenu: 'skills' },
    { label: 'Add connector', icon: Grid2X2, role: 'menuitem', submenu: 'connectors' },
    { label: 'Add plugins...', icon: Sparkles, role: 'menuitem', onClick: onAddPlugins, submenu: null },
    {
      label: 'Research',
      icon: Search,
      role: 'menuitemcheckbox',
      checked: researchEnabled,
      onClick: () => runAsyncAction(() => onSettingsPatch({ researchEnabled: !researchEnabled })),
    },
    {
      label: 'Web search',
      icon: Grid2X2,
      role: 'menuitemcheckbox',
      checked: webSearchEnabled,
      onClick: () => runAsyncAction(() => onSettingsPatch({ webSearchEnabled: !webSearchEnabled })),
    },
  ] as const;

  return (
    <KeyboardMenu id="aui-project-add-context-menu" className="aui-project-add-context-menu" restoreFocusRef={restoreFocusRef} onEscape={onClose} onMouseLeave={() => setActiveSubmenu(null)}>
      {items.map((item, index) => (
        <button
          key={item.label}
          type="button"
          role={item.role}
          aria-checked={item.role === 'menuitemcheckbox' ? item.checked : undefined}
          aria-controls={'submenu' in item && item.submenu ? `aui-project-add-${item.submenu}-submenu` : undefined}
          aria-expanded={'submenu' in item && item.submenu ? activeSubmenu === item.submenu : undefined}
          aria-haspopup={'submenu' in item && item.submenu ? 'menu' : undefined}
          data-separated={index === 3 || index === 6 ? 'true' : undefined}
          onFocus={() => {
            if ('submenu' in item && item.submenu) setActiveSubmenu(item.submenu);
          }}
          onMouseEnter={() => {
            setActiveSubmenu('submenu' in item && item.submenu ? item.submenu : null);
          }}
          onClick={'onClick' in item ? item.onClick : undefined}
        >
          <item.icon size={17} />
          <span>{item.label}</span>
          {'shortcut' in item && item.shortcut ? <small>{item.shortcut}</small> : null}
          {'submenu' in item && item.submenu ? <ChevronRight size={14} /> : null}
          {'checked' in item && item.checked ? <span className="aui-project-menu-check">&#10003;</span> : null}
        </button>
      ))}
      {activeSubmenu === 'skills' ? (
        <KeyboardMenu
          className="aui-project-add-context-submenu is-skills"
          id="aui-project-add-skills-submenu"
          onEscape={() => setActiveSubmenu(null)}
          onMouseEnter={() => setActiveSubmenu('skills')}
        >
          <button type="button" role="menuitem" onClick={onAddSkills}>
            skill-creator
          </button>
          <button type="button" role="menuitem" onClick={onAddSkills}>
            Manage skills
          </button>
          <button type="button" role="menuitem" onClick={onAddSkills}>
            Add skill
          </button>
        </KeyboardMenu>
      ) : null}
      {activeSubmenu === 'connectors' ? (
        <KeyboardMenu
          className="aui-project-add-context-submenu is-connectors"
          id="aui-project-add-connectors-submenu"
          onEscape={() => setActiveSubmenu(null)}
          onMouseEnter={() => setActiveSubmenu('connectors')}
        >
          <button type="button" role="menuitem" onClick={onAddConnector}>
            Browse connectors
          </button>
          <button type="button" role="menuitem" onClick={onAddCustomConnector}>
            Add custom connector
          </button>
        </KeyboardMenu>
      ) : null}
    </KeyboardMenu>
  );
}
