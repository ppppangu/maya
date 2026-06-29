import { useEffect, useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceSettingsSection, WorkspaceSharedChat } from '../../types/workspace/domain/index';

export type WorkspaceShareDialogState =
  | { status: 'idle' }
  | { status: 'sharing' }
  | { status: 'complete'; sharedChat: WorkspaceSharedChat }
  | { status: 'error'; message: string };

export function useWorkspaceShareDialog({
  onConversationShare,
  onSharedChatRevoke,
  revokeRequestFailed,
  shareRequestFailed,
}: {
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onSharedChatRevoke: (sharedChatId: string) => MaybePromise<WorkspaceSharedChat>;
  revokeRequestFailed: string;
  shareRequestFailed: string;
}) {
  const [shareDialogState, setShareDialogState] = useState<WorkspaceShareDialogState>({ status: 'idle' });

  const shareConversation = async (nextConversationId: string): Promise<WorkspaceSharedChat> => {
    setShareDialogState({ status: 'sharing' });

    try {
      const sharedChat = await onConversationShare(nextConversationId);
      setShareDialogState({ status: 'complete', sharedChat });
      return sharedChat;
    } catch (error) {
      const message = error instanceof Error ? error.message : shareRequestFailed;
      setShareDialogState({ status: 'error', message });
      throw new Error(message);
    }
  };

  const revokeSharedChat = async (sharedChatId: string) => {
    try {
      setShareDialogState({ status: 'complete', sharedChat: await onSharedChatRevoke(sharedChatId) });
    } catch (error) {
      setShareDialogState({ status: 'error', message: error instanceof Error ? error.message : revokeRequestFailed });
    }
  };

  return {
    closeShareDialog: () => setShareDialogState({ status: 'idle' }),
    revokeSharedChat,
    shareConversation,
    shareDialogState,
  };
}

export function useWorkspaceKeyboardShortcuts({
  activeArtifactId,
  activeMenu,
  onArtifactSelect,
  onMenuChange,
  onRouteChange,
  onSettingsModalChange,
  onSidebarOpenChange,
  setSidebarSearchOpen,
  sidebarOpen,
  sidebarSearchOpen,
}: {
  activeArtifactId?: string | null;
  activeMenu?: string | null;
  onArtifactSelect: (artifactId: string | null) => void;
  onMenuChange: (menu: null) => void;
  onRouteChange: (route: 'new') => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
  onSidebarOpenChange: (open: boolean) => void;
  setSidebarSearchOpen: (open: boolean) => void;
  sidebarOpen: boolean;
  sidebarSearchOpen: boolean;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      const shortcutModifier = event.metaKey || event.ctrlKey;

      if (event.key === 'Escape') {
        if (sidebarSearchOpen) {
          event.preventDefault();
          setSidebarSearchOpen(false);
          return;
        }

        if (activeMenu) {
          event.preventDefault();
          onMenuChange(null);
          return;
        }

        if (activeArtifactId) {
          event.preventDefault();
          onArtifactSelect(null);
          return;
        }

        if (sidebarOpen) {
          event.preventDefault();
          onSidebarOpenChange(false);
        }
      }

      if (!shortcutModifier) return;

      if (event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        onRouteChange('new');
        return;
      }

      if (event.shiftKey && (event.key === ',' || event.code === 'Comma')) {
        event.preventDefault();
        onSettingsModalChange(true, 'general');
        return;
      }

      if (!isTyping && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSidebarSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeArtifactId,
    activeMenu,
    onArtifactSelect,
    onMenuChange,
    onRouteChange,
    onSettingsModalChange,
    onSidebarOpenChange,
    setSidebarSearchOpen,
    sidebarOpen,
    sidebarSearchOpen,
  ]);
}

export function useWorkspaceMobileSidebarFocus({
  effectiveSidebarOpen,
  isIncognito,
  isMobileSidebarMode,
}: {
  effectiveSidebarOpen: boolean;
  isIncognito: boolean;
  isMobileSidebarMode: boolean;
}) {
  const mobileSidebarPriorFocusRef = useRef<HTMLElement | null>(null);
  const mobileSidebarWasOpenRef = useRef(false);

  useEffect(() => {
    if (!isMobileSidebarMode) {
      mobileSidebarWasOpenRef.current = false;
      mobileSidebarPriorFocusRef.current = null;
      return;
    }

    if (isIncognito) {
      mobileSidebarWasOpenRef.current = false;
      mobileSidebarPriorFocusRef.current = null;
      return;
    }

    if (effectiveSidebarOpen && !mobileSidebarWasOpenRef.current) {
      const activeElement = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      mobileSidebarPriorFocusRef.current = activeElement && !activeElement.closest('.aui-side-nav') ? activeElement : null;
      requestAnimationFrame(() => {
        const focusTarget =
          document.querySelector<HTMLElement>('.aui-side-actions [data-sidebar-action="search"]') ??
          document.querySelector<HTMLElement>(
            '.aui-side-nav button:not([disabled]), .aui-side-nav a[href], .aui-side-nav input:not([disabled]), .aui-side-nav [tabindex]:not([tabindex="-1"])',
          );
        focusTarget?.focus();
      });
    }

    if (!effectiveSidebarOpen && mobileSidebarWasOpenRef.current) {
      const restoreTarget = mobileSidebarPriorFocusRef.current;
      requestAnimationFrame(() => {
        if (restoreTarget?.isConnected && restoreTarget !== document.body) {
          restoreTarget.focus();
          return;
        }
        document.querySelector<HTMLElement>('.aui-mobile-sidebar-opener')?.focus();
      });
      mobileSidebarPriorFocusRef.current = null;
    }

    mobileSidebarWasOpenRef.current = effectiveSidebarOpen;
  }, [effectiveSidebarOpen, isIncognito, isMobileSidebarMode]);

  return isMobileSidebarMode && effectiveSidebarOpen;
}
