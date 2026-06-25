import { Component, lazy, Suspense, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { NotFoundPage } from './pages/NotFoundPage';
import { workspaceHrefForRoute, workspaceRouteFromPath, workspaceSettingsRouteFromLocation, type WorkspaceRoute } from '@maya/assistant-ui/routes';

const LoginEntryPage = lazy(() => import('./pages/LoginEntryPage').then((module) => ({ default: module.LoginEntryPage })));
const SharedChatPage = lazy(() => import('./pages/SharedChatPage').then((module) => ({ default: module.SharedChatPage })));
const WorkspacePage = lazy(() => import('./pages/WorkspacePage').then((module) => ({ default: module.WorkspacePage })));

export type WorkspaceRouteChangeOptions = {
  replace?: boolean;
};

export function App() {
  const [route, setRoute] = useState<WorkspaceRoute>(() => workspaceRouteFromPath(currentWorkspacePathname()));
  const [locationPath, setLocationPath] = useState(() => currentLocationPath());

  const changeRoute = (nextRoute: WorkspaceRoute, pathOverride?: string, options: WorkspaceRouteChangeOptions = {}) => {
    const path = pathOverride ?? workspaceHrefForRoute(nextRoute);
    if (options.replace) {
      window.history.replaceState(null, '', path);
    } else {
      window.history.pushState(null, '', path);
    }
    setRoute(workspaceRouteFromPath(path));
    setLocationPath(currentLocationPath());
  };

  useEffect(() => {
    const syncFromLocation = () => {
      const canonicalPath = canonicalWorkspaceLocationPath();
      if (canonicalPath) {
        window.history.replaceState(null, '', canonicalPath);
      }

      setRoute(workspaceRouteFromPath(currentWorkspacePathname()));
      setLocationPath(currentLocationPath());
    };

    syncFromLocation();

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  if (window.location.pathname === '/login') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <RouteErrorBoundary resetKey={locationPath}>
          <LoginEntryPage />
        </RouteErrorBoundary>
      </Suspense>
    );
  }

  if (window.location.pathname === '/ask') {
    return <NotFoundPage />;
  }

  if (window.location.pathname.startsWith('/share/')) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <RouteErrorBoundary resetKey={locationPath}>
          <SharedChatPage locationPath={locationPath} onRouteChange={changeRoute} />
        </RouteErrorBoundary>
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <RouteErrorBoundary resetKey={locationPath}>
        <WorkspacePage route={route} locationPath={locationPath} onRouteChange={changeRoute} />
      </RouteErrorBoundary>
    </Suspense>
  );
}

class RouteErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, _errorInfo: ErrorInfo) {
    console.error('Route failed to render.', error);
  }

  componentDidUpdate(previousProps: { resetKey: string }) {
    if (this.state.failed && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="maya-route-loading" role="alert">
        <p>Page failed to load. Refresh to try again.</p>
      </main>
    );
  }
}

function RouteLoadingFallback() {
  return (
    <main className="maya-route-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="maya-route-loading-mark" aria-hidden="true" />
      <p>Loading page</p>
    </main>
  );
}

function currentWorkspacePathname() {
  return window.location.pathname === '/' ? '/new' : window.location.pathname;
}

function currentLocationPath() {
  return `${currentWorkspacePathname()}${window.location.search}${window.location.hash}`;
}

function canonicalWorkspaceLocationPath() {
  const settingsRoute = workspaceSettingsRouteFromLocation(window.location.pathname, window.location.hash);
  if (!settingsRoute) return window.location.pathname === '/' ? '/new' : undefined;

  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  return currentPath === settingsRoute ? undefined : settingsRoute;
}
