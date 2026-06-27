import { useEffect, useState } from 'react';

import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { workspaceMobileSidebarMediaQuery } from '../../workspaceRoutes';

export function useResolvedTheme(theme: WorkspaceSettingsSummary['theme']) {
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => preferredColorScheme());

  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const syncTheme = () => setSystemTheme(query.matches ? 'dark' : 'light');

    syncTheme();
    query.addEventListener('change', syncTheme);

    return () => query.removeEventListener('change', syncTheme);
  }, [theme]);

  return theme === 'system' ? systemTheme : theme;
}

function preferredColorScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useMobileSidebarMode() {
  const [isMobileSidebarMode, setIsMobileSidebarMode] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(workspaceMobileSidebarMediaQuery).matches,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const query = window.matchMedia(workspaceMobileSidebarMediaQuery);
    const syncSidebarMode = () => setIsMobileSidebarMode(query.matches);

    syncSidebarMode();
    query.addEventListener('change', syncSidebarMode);

    return () => query.removeEventListener('change', syncSidebarMode);
  }, []);

  return isMobileSidebarMode;
}
