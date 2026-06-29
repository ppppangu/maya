import { MoreHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  WorkspaceAccountSession,
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
} from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { KeyboardMenu } from '../primitives/KeyboardMenu';

export function SettingsActiveSessionsTable({
  actionState,
  onAction,
  sessions,
}: {
  actionState:
    | { status: 'idle' }
    | { status: 'running'; action: WorkspaceSettingsActionId }
    | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
    | { status: 'error'; message: string };
  onAction: (action: WorkspaceSettingsActionId) => void;
  sessions: WorkspaceAccountSession[];
}) {
  const text = useAssistantUiText();
  const [openSessionMenu, setOpenSessionMenu] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openSessionMenu) return undefined;

    const closeOnOutsidePointer = (event: globalThis.MouseEvent) => {
      if (!tableRef.current?.contains(event.target as Node)) {
        setOpenSessionMenu(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenSessionMenu(null);
    };

    document.addEventListener('mousedown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openSessionMenu]);

  return (
    <div ref={tableRef} className="aui-settings-session-table" role="table" aria-label={text.settings.activeSessions}>
      {sessions.map((session) => {
        const menuOpen = openSessionMenu === session.id;
        const menuItemLabel = session.current ? text.settings.sessionLogout : text.settings.sessionTerminate;

        return (
          <div key={session.id} className="aui-settings-session-row" role="row">
            <span className="aui-settings-session-client" role="cell">
              <strong>{session.title}</strong>
              {session.current ? <em>{text.settings.currentSession}</em> : null}
            </span>
            <span role="cell">{session.location || session.detail || text.settings.unknownLocation}</span>
            <time dateTime={session.createdAt} role="cell">
              {settingsSessionDate(session.createdAt, text)}
            </time>
            <time dateTime={session.lastActiveAt} role="cell">
              {settingsSessionDate(session.lastActiveAt, text)}
            </time>
            <span className="aui-settings-session-action-cell" role="cell">
              <button
                type="button"
                aria-label={settingsSessionActionLabel(session, text)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setOpenSessionMenu((current) => (current === session.id ? null : session.id))}
              >
                <MoreHorizontal size={17} />
              </button>
              {menuOpen ? (
                <KeyboardMenu className="aui-settings-session-menu" onEscape={() => setOpenSessionMenu(null)}>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={actionState.status === 'running'}
                    onClick={() => {
                      setOpenSessionMenu(null);
                      if (session.current && session.action) onAction(session.action);
                    }}
                  >
                    {menuItemLabel}
                  </button>
                </KeyboardMenu>
              ) : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function settingsSessionActionLabel(session: WorkspaceAccountSession, text: ReturnType<typeof useAssistantUiText>) {
  if (session.current) return text.settings.sessionActionsCurrent(session.title);
  return text.settings.sessionActionsFor(session.title, settingsSessionDate(session.createdAt, text));
}

function settingsSessionDate(value: string, text: ReturnType<typeof useAssistantUiText>) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return text.settings.unknownLocation;
  return text.formatDate(value);
}
