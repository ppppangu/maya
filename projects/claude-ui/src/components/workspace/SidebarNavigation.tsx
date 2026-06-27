import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { workspaceHrefForRoute, type WorkspaceRoute } from '../../workspaceRoutes';
import { handleRouteClick } from './navigation';
import { SidebarGlyphIcon, type SidebarIconSpec } from './sidebarIcons';

export function SidebarNavButton({
  active,
  icon,
  iconFontReady,
  label,
  route,
  shortcut,
  sidebarOpen,
  onRouteChange,
}: {
  active: boolean;
  icon: SidebarIconSpec;
  iconFontReady: boolean;
  label: string;
  route: WorkspaceRoute;
  shortcut?: string;
  sidebarOpen: boolean;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
}) {
  return (
    <a
      className="aui-side-link"
      data-active={active}
      data-route={route}
      data-tooltip={label}
      href={workspaceHrefForRoute(route)}
      aria-label={label}
      onClick={(event) => handleRouteClick(event, route, onRouteChange)}
    >
      <SidebarGlyphIcon fontReady={iconFontReady} spec={icon} />
      {sidebarOpen ? <span>{label}</span> : null}
      {sidebarOpen && shortcut ? <kbd>{shortcut}</kbd> : null}
    </a>
  );
}

export function SidebarSectionToggle({
  expanded,
  label,
  sidebarOpen,
  onToggle,
}: {
  expanded: boolean;
  label: string;
  sidebarOpen: boolean;
  onToggle: () => void;
}) {
  if (!sidebarOpen) {
    return <div className="aui-side-section-toggle is-collapsed" aria-hidden="true" data-label={label} />;
  }

  return (
    <h2 className="aui-side-section-heading">
      <button type="button" aria-expanded={expanded} onClick={onToggle}>
        <span>{label}</span>
        <ChevronDown size={13} />
      </button>
    </h2>
  );
}

export function SidebarNavProduct({
  active,
  icon,
  iconFontReady,
  label,
  route,
  sidebarOpen,
  onRouteChange,
  trailing,
}: {
  active: boolean;
  icon: SidebarIconSpec;
  iconFontReady: boolean;
  label: string;
  route: WorkspaceRoute;
  sidebarOpen: boolean;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  trailing?: ReactNode;
}) {
  return (
    <a
      className="aui-side-link"
      data-active={active}
      data-route={route}
      data-tooltip={label}
      href={workspaceHrefForRoute(route)}
      aria-label={label}
      onClick={(event) => handleRouteClick(event, route, onRouteChange)}
    >
      <SidebarGlyphIcon fontReady={iconFontReady} spec={icon} />
      {sidebarOpen ? <span>{label}</span> : null}
      {sidebarOpen && trailing ? <span className="aui-side-trailing">{trailing}</span> : null}
    </a>
  );
}
