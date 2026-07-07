import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createReactRenderRuntime } from '../src/render-runtime';
import { AssistantWorkspace } from '../src/components/AssistantWorkspace';
import { createWorkspaceProps } from '../stories/storyData';
import type {
  ContributionOwner,
  RenderHandle,
  WorkspaceComposition,
  WorkspaceCompositionModule,
} from '@maya/assistant-composition';
import type { ReactRenderPack, ReactRenderProps } from '../src/render-runtime';
import type { AssistantWorkspaceGroupedProps } from '../src/types/workspace/controllers';

describe('AssistantWorkspace composition rendering', () => {
  it('fixture-workspace-composition-default-claude-routes-render-through-composed-route-inventory', () => {
    const owner = claudeBuiltinOwner();
    const routes = routesFromClaudeBuiltinsFixture();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: routes.map((route) =>
        renderPack({
          owner,
          controller: { label: `rendered ${route.localId}` },
          handle: route.renderHandle,
        }),
      ),
    });
    const renderSpy = vi.spyOn(runtime, 'render');

    expect(routes.map((route) => route.key).sort()).toEqual([
      'builtin-claude-workspace:routes/artifacts',
      'builtin-claude-workspace:routes/chats',
      'builtin-claude-workspace:routes/code',
      'builtin-claude-workspace:routes/customize',
      'builtin-claude-workspace:routes/design',
      'builtin-claude-workspace:routes/new',
      'builtin-claude-workspace:routes/projects',
    ]);

    for (const route of routes) {
      const markup = renderToStaticMarkup(
        createElement(AssistantWorkspace, {
          ...createWorkspaceProps({ shell: { route: workspaceRouteForBuiltinLocalId(route.localId) } }),
          activeRouteKey: route.key,
          composition: compositionForRoutes([owner], routes),
          renderRuntime: runtime,
        }),
      );

      expect(markup).toContain(`rendered ${route.localId}`);
      expect(markup).toContain(route.key);
      expect(markup).not.toContain('data-route-card-title');
      expect(renderSpy).toHaveBeenLastCalledWith(expect.objectContaining({
        contribution: expect.objectContaining({ key: route.key }),
        context: { reason: 'route', routePath: route.effectivePath },
      }));
    }

    expect(renderSpy).toHaveBeenCalledTimes(routes.length);
  });

  it('fixture-workspace-composition-renders-composed-route through explicit render runtime', () => {
    const owner = moduleOwner('data-lab-prod');
    const handle = routeHandle('data-lab.home');
    const route = composedRoute(owner, handle, 'lab', '/data-lab');
    const composition = compositionForRoute(owner, route);
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller: { label: 'host-owned controller' },
          handle,
        }),
      ],
    });
    const renderSpy = vi.spyOn(runtime, 'render');

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'projects' } }),
        activeRouteKey: route.key,
        composition,
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('data-composition-route');
    expect(markup).toContain('host-owned controller');
    expect(markup).toContain(route.key);
    expect(markup).not.toContain('data-route-card-title');
    expect(renderSpy).toHaveBeenCalledWith(expect.objectContaining({
      contribution: expect.objectContaining({ key: route.key }),
      context: { reason: 'route', routePath: route.effectivePath },
    }));
  });

  it('fixture-workspace-composition-route-path-selects-composed-route without extending WorkspaceRoute', () => {
    const owner = moduleOwner('insights-prod');
    const handle = routeHandle('insights.dashboard');
    const route = composedRoute(owner, handle, 'dashboard', '/insights');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner, controller: { label: 'insights controller' }, handle })],
    });

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'new' } }),
        activeRoutePath: '/insights',
        composition: compositionForRoute(owner, route),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('insights controller');
    expect(markup).toContain('insights-prod:routes/dashboard');
    expect(markup).not.toContain('aui-incognito');
  });

  it('fixture-workspace-composition-new-route-chrome-belongs-to-builtin-route-metadata', () => {
    const moduleRouteOwner = moduleOwner('module-new-prod');
    const moduleRouteHandle = routeHandle('module.new');
    const moduleRoute = { ...composedRoute(moduleRouteOwner, moduleRouteHandle, 'new-shadow', '/module-new'), effectivePath: '/new' };
    const moduleRouteRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner: moduleRouteOwner, controller: { label: 'module new controller' }, handle: moduleRouteHandle })],
    });

    const moduleRouteMarkup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'new' } }),
        composition: compositionForRoute(moduleRouteOwner, moduleRoute),
        renderRuntime: moduleRouteRuntime,
      }),
    );

    expect(moduleRouteMarkup).toContain('module new controller');
    expect(moduleRouteMarkup).not.toContain('aui-incognito');

    const builtinOwner = claudeBuiltinOwner();
    const builtinHandle = routeHandle('claude.new');
    const builtinRoute = composedRoute(builtinOwner, builtinHandle, 'new', '/new', { workspaceChromeRole: 'new-chat' });
    const builtinRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner: builtinOwner, controller: { label: 'builtin new controller' }, handle: builtinHandle })],
    });

    const builtinMarkup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'new' } }),
        composition: compositionForRoute(builtinOwner, builtinRoute),
        renderRuntime: builtinRuntime,
      }),
    );

    expect(builtinMarkup).toContain('builtin new controller');
    expect(builtinMarkup).toContain('aui-incognito');
  });

  it('fixture-workspace-composition-explicit-selector-miss-fails-closed', () => {
    const owner = moduleOwner('projects-shadow');
    const handle = routeHandle('projects.shadow');
    const route = composedRoute(owner, handle, 'projects-shadow', '/projects');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner, controller: { label: 'should not render' }, handle })],
    });
    const renderSpy = vi.spyOn(runtime, 'render');

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'projects' } }),
        activeRouteKey: 'projects-shadow:routes/missing',
        composition: compositionForRoute(owner, route),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('data-composition-route-miss');
    expect(markup).toContain('Route unavailable');
    expect(markup).not.toContain('data-route-card-title');
    expect(markup).not.toContain('data-composition-route="');
    expect(markup).not.toContain('should not render');
    expect(renderSpy).not.toHaveBeenCalled();
  });

  it('fixture-workspace-composition-explicit-path-miss-fails-closed', () => {
    const owner = moduleOwner('projects-shadow');
    const handle = routeHandle('projects.shadow');
    const route = composedRoute(owner, handle, 'projects-shadow', '/projects');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner, controller: { label: 'should not render' }, handle })],
    });
    const renderSpy = vi.spyOn(runtime, 'render');

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'projects' } }),
        activeRoutePath: '/missing',
        composition: compositionForRoute(owner, route),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('data-composition-route-miss');
    expect(markup).toContain('Route unavailable');
    expect(markup).not.toContain('data-route-card-title');
    expect(markup).not.toContain('data-composition-route="');
    expect(markup).not.toContain('should not render');
    expect(renderSpy).not.toHaveBeenCalled();
  });

  it('fixture-workspace-composition-key-miss-can-still-select-explicit-path', () => {
    const owner = moduleOwner('insights-prod');
    const handle = routeHandle('insights.dashboard');
    const route = composedRoute(owner, handle, 'dashboard', '/insights');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner, controller: { label: 'insights controller' }, handle })],
    });

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'new' } }),
        activeRouteKey: 'insights-prod:routes/missing',
        activeRoutePath: '/insights',
        composition: compositionForRoute(owner, route),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('insights controller');
    expect(markup).toContain('insights-prod:routes/dashboard');
  });

  it('fixture-workspace-composition-built-in-detail-state-selects-parent-route', () => {
    const cases = [
      {
        path: '/recents',
        expectedKey: 'builtin-claude-workspace:routes/chats',
        label: 'parent chats route rendered',
        localId: 'chats',
        pathMatchers: ['/recents', '/chats', '/chat/'],
        props: createWorkspaceProps({ chat: { activeConversationId: 'conversation-1' }, shell: { route: 'chats' } }),
      },
      {
        path: '/projects',
        expectedKey: 'builtin-claude-workspace:routes/projects',
        label: 'parent projects route rendered',
        localId: 'projects',
        pathMatchers: ['/projects', '/project/'],
        props: createWorkspaceProps({ projects: { activeProjectId: 'project-release' }, shell: { route: 'projects' } }),
      },
      {
        path: '/customize',
        expectedKey: 'builtin-claude-workspace:routes/customize',
        label: 'parent customize route rendered',
        localId: 'customize',
        pathMatchers: ['/customize'],
        props: createWorkspaceProps({ directory: { customizeView: 'connectors' }, shell: { route: 'customize' } }),
      },
    ];

    for (const testCase of cases) {
      const owner = claudeBuiltinOwner();
      const handle = routeHandle(`claude.route.${testCase.localId}`);
      const route = composedRoute(owner, handle, testCase.localId, testCase.path, { pathMatchers: testCase.pathMatchers });
      const runtime = createReactRenderRuntime({
        mode: 'test',
        packs: [renderPack({ owner, controller: { label: testCase.label }, handle })],
      });
      const renderSpy = vi.spyOn(runtime, 'render');

      const markup = renderToStaticMarkup(
        createElement(AssistantWorkspace, {
          ...testCase.props,
          composition: compositionForRoute(owner, route),
          renderRuntime: runtime,
        }),
      );

      expect(markup).toContain('aui-workspace');
      expect(markup).toContain('data-composition-route');
      expect(markup).toContain(testCase.label);
      expect(markup).toContain(testCase.expectedKey);
      expect(renderSpy).toHaveBeenCalledWith(expect.objectContaining({
        contribution: expect.objectContaining({ key: testCase.expectedKey }),
        context: { reason: 'route', routePath: testCase.path },
      }));
    }
  });

  it('fixture-workspace-composition-active-path-matches-built-in-route-parent-only', () => {
    const owner = claudeBuiltinOwner();
    const chatsHandle = routeHandle('claude.route.chats');
    const chatsRoute = composedRoute(owner, chatsHandle, 'chats', '/recents', { pathMatchers: ['/recents', '/chats', '/chat/'] });
    const moduleOwnerForRoute = moduleOwner('module-with-metadata');
    const moduleHandle = routeHandle('module.route.dynamic-looking');
    const moduleRoute = composedRoute(moduleOwnerForRoute, moduleHandle, 'dynamic-looking', '/module', { pathMatchers: ['/chat/'] });
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({ owner: moduleOwnerForRoute, controller: { label: 'module metadata should not match' }, handle: moduleHandle }),
        renderPack({ owner, controller: { label: 'builtin chat parent' }, handle: chatsHandle }),
      ],
    });
    const renderSpy = vi.spyOn(runtime, 'render');

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ chat: { activeConversationId: 'conversation-1' }, shell: { route: 'chats' } }),
        activeRoutePath: '/chat/conv-welcome',
        composition: compositionForRoutes([moduleOwnerForRoute, owner], [moduleRoute, chatsRoute]),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('builtin chat parent');
    expect(markup).toContain('builtin-claude-workspace:routes/chats');
    expect(markup).not.toContain('module metadata should not match');
    expect(renderSpy).toHaveBeenCalledWith(expect.objectContaining({
      contribution: expect.objectContaining({ key: 'builtin-claude-workspace:routes/chats' }),
    }));

    const moduleOnlyRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner: moduleOwnerForRoute, controller: { label: 'module-only metadata should not match' }, handle: moduleHandle })],
    });
    const moduleOnlyRenderSpy = vi.spyOn(moduleOnlyRuntime, 'render');

    const moduleOnlyMarkup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ chat: { activeConversationId: 'conversation-1' }, shell: { route: 'chats' } }),
        activeRoutePath: '/chat/conv-welcome',
        composition: compositionForRoute(moduleOwnerForRoute, moduleRoute),
        renderRuntime: moduleOnlyRuntime,
      }),
    );

    expect(moduleOnlyMarkup).toContain('data-composition-route-miss="true"');
    expect(moduleOnlyMarkup).toContain('Route unavailable');
    expect(moduleOnlyMarkup).not.toContain('module-only metadata should not match');
    expect(moduleOnlyRenderSpy).not.toHaveBeenCalled();
  });

  it('fixture-workspace-composition-runtime-required fails closed when JS callers omit runtime', () => {
    const owner = moduleOwner('data-lab-prod');
    const handle = routeHandle('data-lab.home');
    const route = composedRoute(owner, handle, 'lab', '/data-lab');

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps({ shell: { route: 'projects' } }),
        activeRouteKey: route.key,
        composition: compositionForRoute(owner, route),
      } as Parameters<typeof AssistantWorkspace>[0]),
    );

    expect(markup).toContain('data-composition-runtime-miss="true"');
    expect(markup).toContain('Workspace composition unavailable');
    expect(markup).not.toContain('data-route-card-title');
  });

  it('fixture-workspace-composition-does-not-read-module-runtime-state', () => {
    const owner = moduleOwner('data-lab-prod');
    const handle = routeHandle('data-lab.runtime-poison');
    const route = composedRoute(owner, handle, 'runtime-poison', '/runtime-poison');
    const composition = compositionForRoute(owner, route);
    Object.defineProperty(composition, 'modules', {
      get() {
        throw new Error('AssistantWorkspace must not resolve module runtime state');
      },
    });
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({ owner, controller: { label: 'runtime untouched' }, handle })],
    });

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps(),
        activeRouteKey: route.key,
        composition,
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('runtime untouched');
  });

  it('fixture-workspace-composition-missing-provider-keeps-shell-mounted', () => {
    const owner = moduleOwner('data-lab-prod');
    const handle = routeHandle('data-lab.missing-provider');
    const route = composedRoute(owner, handle, 'missing-provider', '/missing-provider');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [],
      fallback: ({ diagnostic }) => createElement('section', { 'data-composition-fallback': diagnostic.code }, diagnostic.code),
    });

    const markup = renderToStaticMarkup(
      createElement(AssistantWorkspace, {
        ...createWorkspaceProps(),
        activeRouteKey: route.key,
        composition: compositionForRoute(owner, route),
        renderRuntime: runtime,
      }),
    );

    expect(markup).toContain('aui-workspace');
    expect(markup).toContain('WCP-HANDLE-001');
    expect(runtime.diagnostics()[0]).toMatchObject({ code: 'WCP-HANDLE-001' });
  });
});

function CompositionRoute({ contributionKey, controller }: ReactRenderProps<{ label: string }>) {
  return createElement('section', { 'data-composition-route': contributionKey }, `${controller.label} ${contributionKey}`);
}

function moduleOwner(ownerId: string): ContributionOwner {
  return {
    ownerKind: 'module',
    ownerId,
    packageId: '@maya/data-lab-module',
    packageVersion: '0.1.0',
  };
}

function claudeBuiltinOwner(): ContributionOwner {
  return {
    ownerKind: 'builtin',
    ownerId: 'builtin-claude-workspace',
    packageId: '@maya/claude-workspace',
  };
}

function routeHandle(id: string): RenderHandle {
  return { renderHandleVersion: '0.1', kind: 'route', id };
}

function routesFromClaudeBuiltinsFixture(): WorkspaceComposition['routes'] {
  const fixture = loadFixture('wcp-013/fixture-claude-builtins-default-composition.json') as {
    readonly input: {
      readonly builtins: readonly [{
        readonly contributions: {
          readonly routes: readonly {
            readonly id: string;
            readonly path: string;
            readonly label: string;
            readonly metadata?: WorkspaceComposition['routes'][number]['metadata'];
            readonly renderHandle: RenderHandle;
          }[];
        };
      }];
    };
  };
  const owner = claudeBuiltinOwner();

  return fixture.input.builtins[0].contributions.routes.map((route) => ({
    key: `${owner.ownerId}:routes/${route.id}`,
    kind: 'routes' as const,
    owner,
    localId: route.id,
    label: route.label,
    ...(route.metadata ? { metadata: route.metadata } : {}),
    policyIds: [],
    declaredPath: route.path,
    effectivePath: route.path,
    renderHandle: route.renderHandle,
  }));
}

function workspaceRouteForBuiltinLocalId(localId: string): AssistantWorkspaceGroupedProps['shell']['route'] {
  if (
    localId === 'new' ||
    localId === 'chats' ||
    localId === 'projects' ||
    localId === 'artifacts' ||
    localId === 'customize' ||
    localId === 'code' ||
    localId === 'design'
  ) {
    return localId;
  }

  return 'new';
}

function renderPack({
  controller,
  handle,
  owner,
}: {
  controller: { label: string };
  handle: RenderHandle;
  owner: ContributionOwner;
}): ReactRenderPack<{ label: string }> {
  return {
    renderRuntimeSchemaVersion: '0.1',
    owner,
    packageId: owner.packageId ?? '@maya/data-lab-module',
    packageVersion: owner.packageVersion,
    controller,
    providers: [{ handle, load: { kind: 'eager', component: CompositionRoute } }],
  };
}

function composedRoute(
  owner: ContributionOwner,
  handle: RenderHandle,
  localId: string,
  path: string,
  metadata?: WorkspaceComposition['routes'][number]['metadata'],
): WorkspaceComposition['routes'][number] {
  return {
    key: `${owner.ownerId}:routes/${localId}`,
    kind: 'routes',
    owner,
    localId,
    label: localId,
    ...(metadata ? { metadata } : {}),
    policyIds: [],
    declaredPath: path,
    effectivePath: path,
    renderHandle: handle,
  };
}

function compositionForRoute(owner: ContributionOwner, route: WorkspaceComposition['routes'][number]): WorkspaceComposition {
  return compositionForRoutes([owner], [route]);
}

function compositionForRoutes(owners: readonly ContributionOwner[], routes: readonly WorkspaceComposition['routes'][number][]): WorkspaceComposition {
  return {
    compositionSchemaVersion: '0.1',
    policySchemaVersion: '0.1',
    owners,
    modules: owners.filter((owner) => owner.ownerKind === 'module').map((owner) => compositionModule(owner)),
    routes,
    sidebarItems: [],
    configurationSurfaces: [],
    integrationSurfaces: [],
    messageRenderers: [],
    messageAppenders: [],
    toolRenderers: [],
    activityRenderers: [],
    fallbackSurfaces: [],
    rendererClaims: [],
    requiredRenderHandles: routes.map((route) => ({ owner: route.owner, handle: route.renderHandle, usedBy: [route.key] })),
    appliedPolicy: [],
    diagnostics: [],
  };
}

function compositionModule(owner: ContributionOwner): WorkspaceCompositionModule {
  return {
    owner: owner as WorkspaceCompositionModule['owner'],
    instanceId: owner.ownerId,
    packageId: owner.packageId ?? '@maya/data-lab-module',
    packageVersion: owner.packageVersion,
    moduleApiVersion: '0.1',
    runtime: {
      status: 'unauthorized',
      grants: [],
      missing: ['poison-if-read'],
      actions: [],
      readOnly: true,
    },
  };
}

function loadFixture(relativePath: string): unknown {
  return JSON.parse(readFileSync(new URL(`../../assistant-composition/test/fixtures/${relativePath}`, import.meta.url), 'utf8')) as unknown;
}
