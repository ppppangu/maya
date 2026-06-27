import type { MouseEvent } from 'react';

import {
  workspaceHrefForCustomizeView,
  type WorkspaceCustomizeView,
  type WorkspaceRoute,
} from '../../workspaceRoutes';

export function handleRouteClick(
  event: MouseEvent<HTMLAnchorElement>,
  route: WorkspaceRoute,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
  pathOverride?: string,
) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onRouteChange(route, pathOverride);
}

export function handleCustomizeLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  view: WorkspaceCustomizeView,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onRouteChange('customize', workspaceHrefForCustomizeView(view));
}

export function shouldHandleClientRouteClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
}
