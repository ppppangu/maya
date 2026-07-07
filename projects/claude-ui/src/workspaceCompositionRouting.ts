import type { ComposedRoute, RoutePath } from '@maya/assistant-composition';
import { workspaceHrefForRoute, workspacePathMatchesRouteMatcher } from './workspaceRoutes';
import type { AssistantWorkspaceCompositionInput } from './types/workspace/controllers';
import type { AssistantWorkspaceViewModel } from './components/workspace/workspaceViewModel';

export function selectWorkspaceCompositionRoute({
  activeRouteKey,
  activeRoutePath,
  routes,
  viewModel,
}: {
  activeRouteKey?: string;
  activeRoutePath?: RoutePath;
  routes: readonly ComposedRoute[];
  viewModel: AssistantWorkspaceViewModel;
}): ComposedRoute | undefined {
  if (activeRouteKey) {
    const keyedRoute = routes.find((route) => route.key === activeRouteKey);
    if (keyedRoute) return keyedRoute;
    if (!activeRoutePath) return undefined;
  }

  if (activeRoutePath) return routeForPath(routes, activeRoutePath);
  const path = workspaceHrefForRoute(viewModel.route);
  return path ? routeForPath(routes, path) : undefined;
}

export function selectWorkspaceCompositionRouteForInput(
  compositionInput: AssistantWorkspaceCompositionInput,
  viewModel: AssistantWorkspaceViewModel,
): ComposedRoute | undefined {
  return selectWorkspaceCompositionRoute({
    activeRouteKey: compositionInput.activeRouteKey,
    activeRoutePath: compositionInput.activeRoutePath,
    routes: compositionInput.composition.routes,
    viewModel,
  });
}

export function isNewChatChromeCompositionRoute(route: ComposedRoute | undefined): boolean {
  return isBuiltinRoute(route) && route?.metadata?.workspaceChromeRole === 'new-chat';
}

function routeForPath(routes: readonly ComposedRoute[], path: RoutePath): ComposedRoute | undefined {
  return routes.find((route) => route.effectivePath === path || route.declaredPath === path) ?? routes.find((route) => builtinRouteMatchesPath(route, path));
}

function builtinRouteMatchesPath(route: ComposedRoute, path: RoutePath): boolean {
  const matchers = route.metadata?.pathMatchers;
  return (
    isBuiltinRoute(route) &&
    Array.isArray(matchers) &&
    matchers.every((matcher): matcher is string => typeof matcher === 'string') &&
    matchers.some((matcher) => workspacePathMatchesRouteMatcher(path, matcher))
  );
}

function isBuiltinRoute(route: ComposedRoute | undefined): boolean {
  return route?.owner.ownerKind === 'builtin';
}
