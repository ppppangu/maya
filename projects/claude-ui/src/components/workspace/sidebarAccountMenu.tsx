import { ChevronDown, Download } from 'lucide-react';
import { useState } from 'react';

import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
  WorkspaceSettingsSection,
  WorkspaceSettingsSummary,
} from '../../types/workspace/domain/index';
import { workspaceHrefForCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import { avatarColorStyle } from '../settings/avatarStyle';
import { initialsForName, settingsPlanHeading } from '../settings/labels';
import { KeyboardMenu } from '../primitives/KeyboardMenu';
import { defaultAccountEmail } from './viewMetadata';

type SidebarAccountMenuItem =
  | {
      id: string;
      kind: 'settings';
      label: string;
      section: WorkspaceSettingsSection;
      shortcut?: string;
    }
  | {
      id: string;
      kind: 'route';
      label: string;
      route: WorkspaceRoute;
      pathOverride?: string;
    }
  | {
      id: string;
      kind: 'external';
      label: string;
      href: string;
    }
  | {
      id: string;
      kind: 'action';
      label: string;
      action: WorkspaceSettingsActionId;
      runningLabel?: string;
    };

type SidebarAccountActionState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
  | { status: 'error'; message: string };

const sidebarAccountMenuItems: SidebarAccountMenuItem[] = [
  { id: 'settings', kind: 'settings', label: 'Settings', section: 'general', shortcut: 'Ctrl \u21E7 ,' },
  { id: 'language', kind: 'settings', label: 'Language', section: 'general' },
  { id: 'help', kind: 'external', label: 'Get help', href: 'https://support.anthropic.com/' },
  { id: 'plans', kind: 'settings', label: 'View all plans', section: 'billing' },
  { id: 'apps', kind: 'route', label: 'Get apps and extensions', route: 'customize', pathOverride: workspaceHrefForCustomizeView('connectors') },
  { id: 'learn-more', kind: 'external', label: 'Learn more', href: 'https://www.anthropic.com/claude' },
  { id: 'logout', kind: 'action', label: 'Log out', action: 'logout-all-devices', runningLabel: 'Working...' },
];

export function SidebarAccountMenu({
  open,
  settings,
  sidebarOpen,
  onOpenChange,
  onRouteChange,
  onSettingsAction,
  onSettingsModalChange,
}: {
  open: boolean;
  settings: WorkspaceSettingsSummary;
  sidebarOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSettingsAction: (action: WorkspaceSettingsActionId) => MaybePromise<WorkspaceSettingsActionReceipt>;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
}) {
  const [accountActionState, setAccountActionState] = useState<SidebarAccountActionState>({ status: 'idle' });
  const accountName = settings.displayName || settings.fullName || 'Claude user';
  const accountEmail = settings.email || defaultAccountEmail;
  const accountPlanLabel = settingsPlanHeading(settings.plan);
  const avatarStyle = avatarColorStyle(settings.avatarColor, {
    useThemeColor: settings.highContrastDarkThemeEnabled && settings.theme !== 'light',
  });
  const runAccountAction = async (action: WorkspaceSettingsActionId) => {
    setAccountActionState({ status: 'running' });

    try {
      setAccountActionState({ status: 'complete', receipt: await onSettingsAction(action) });
    } catch (error) {
      setAccountActionState({ status: 'error', message: error instanceof Error ? error.message : 'Account action failed.' });
    }
  };

  return (
    <>
      <button
        className="aui-profile-button"
        type="button"
        aria-label={`${accountName}, Settings`}
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        <span style={avatarStyle}>{initialsForName(accountName)}</span>
        {sidebarOpen ? (
          <>
            <strong>
              {accountName}
              <small>{accountPlanLabel}</small>
            </strong>
            <span className="aui-profile-apps-affordance" aria-hidden="true">
              <Download size={15} />
            </span>
            <ChevronDown size={14} />
          </>
        ) : null}
      </button>
      {open ? (
        <KeyboardMenu className="aui-account-menu" onEscape={() => onOpenChange(false)}>
          <div className="aui-account-menu-identity" role="none">
            <strong>
              {accountName}
              <small>{accountEmail}</small>
            </strong>
          </div>
          {sidebarAccountMenuItems.map((item) =>
            renderSidebarAccountMenuItem({
              item,
              actionState: accountActionState,
              onAction: runAccountAction,
              onClose: () => onOpenChange(false),
              onRouteChange,
              onSettingsModalChange,
            }),
          )}
          {accountActionState.status === 'complete' ? (
            <div className="aui-account-menu-result" role="status">
              <strong>{accountActionState.receipt.title}</strong>
              <span>{accountActionState.receipt.summary}</span>
            </div>
          ) : accountActionState.status === 'error' ? (
            <div className="aui-account-menu-result is-error" role="alert">
              <strong>Action failed</strong>
              <span>{accountActionState.message}</span>
            </div>
          ) : null}
        </KeyboardMenu>
      ) : null}
    </>
  );
}

function renderSidebarAccountMenuItem({
  item,
  actionState,
  onAction,
  onClose,
  onRouteChange,
  onSettingsModalChange,
}: {
  item: SidebarAccountMenuItem;
  actionState: SidebarAccountActionState;
  onAction: (action: WorkspaceSettingsActionId) => MaybePromise<void>;
  onClose: () => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
}) {
  if (item.kind === 'external') {
    return (
      <a key={item.id} data-account-menu-item={item.id} href={item.href} role="menuitem" target="_blank" rel="noreferrer">
        <span>{item.label}</span>
      </a>
    );
  }

  if (item.kind === 'route') {
    return (
      <button
        key={item.id}
        type="button"
        role="menuitem"
        data-account-menu-item={item.id}
        onClick={() => {
          onClose();
          onRouteChange(item.route, item.pathOverride);
        }}
      >
        <span>{item.label}</span>
      </button>
    );
  }

  if (item.kind === 'action') {
    const running = actionState.status === 'running';
    return (
      <button
        key={item.id}
        type="button"
        role="menuitem"
        data-account-menu-item={item.id}
        disabled={running}
        onClick={() => void onAction(item.action)}
      >
        <span>{item.label}</span>
        {running && item.runningLabel ? <small>{item.runningLabel}</small> : null}
      </button>
    );
  }

  return (
    <button
      key={item.id}
      type="button"
      role="menuitem"
      data-account-menu-item={item.id}
      onClick={() => {
        onClose();
        onSettingsModalChange(true, item.section);
      }}
    >
      <span>{item.label}</span>
      {item.shortcut ? <small>{item.shortcut}</small> : null}
    </button>
  );
}
