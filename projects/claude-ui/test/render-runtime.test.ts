import { act, createElement, type ReactElement } from 'react';
import { Window } from 'happy-dom';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createReactRenderRuntime } from '../src/render-runtime';
import type {
  ContributionOwner,
  RequiredRenderHandle,
  RenderHandle,
  WorkspaceComposition,
  WorkspaceDiagnostic,
} from '@maya/assistant-composition';
import type {
  ReactRenderFallbackProps,
  ReactRenderPack,
  ReactRenderProps,
  ReactRenderTarget,
} from '../src/render-runtime';

const routeHandle = { renderHandleVersion: '0.1', kind: 'route', id: 'data-lab.home' } satisfies RenderHandle;
const summaryHandle = { renderHandleVersion: '0.1', kind: 'integration-surface', id: 'data-lab.summary' } satisfies RenderHandle;
const handlesFixture = loadFixture('wcp-011/fixture-required-render-handles-dedupe-and-policy.json') as {
  readonly id: 'fixture-required-render-handles-dedupe-and-policy';
  readonly expect: { readonly composition: WorkspaceComposition };
};
const claudeBuiltinsFixture = loadFixture('wcp-013/fixture-claude-builtins-default-composition.json') as {
  readonly id: 'fixture-claude-builtins-default-composition';
  readonly input: {
    readonly builtins: readonly [{
      readonly owner: ContributionOwner;
      readonly contributions: FixtureBuiltinContributions;
    }];
  };
  readonly expect: {
    readonly snapshot: { readonly requiredHandleIds: readonly string[] };
  };
};

type FixtureRenderableContribution = {
  readonly id: string;
  readonly renderHandle?: RenderHandle;
};

type FixtureBuiltinContributionKey =
  | 'routes'
  | 'configurationSurfaces'
  | 'integrationSurfaces'
  | 'messageRenderers'
  | 'messageAppenders'
  | 'toolRenderers'
  | 'activityRenderers'
  | 'fallbackSurfaces';

type FixtureBuiltinContributions = Partial<Record<FixtureBuiltinContributionKey, readonly FixtureRenderableContribution[]>>;

describe('ReactRenderRuntime foundation', () => {
  it('fixture-render-runtime-happy-eager-core resolves explicit eager providers only', () => {
    const owner = moduleOwner('data-lab-prod');
    const component = vi.fn(({ controller }: ReactRenderProps<{ label: string }>) => createElement('span', null, controller.label));
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller: { label: 'Production' },
          providers: [{
            handle: routeHandle,
            load: {
              kind: 'eager',
              component,
            },
          }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);
    const resolution = runtime.resolve(target);
    const rendered = runtime.render(target);

    expect(runtime.schemaVersion).toBe('0.1');
    expect(runtime.mode).toBe('test');
    expect(resolution.status).toBe('resolved');
    expect(component).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(rendered as ReactElement)).toContain('Production');
    expect(component).toHaveBeenCalledTimes(1);
    expect(runtime.diagnostics()).toEqual([]);
  });

  it('fixture-render-runtime-multi-workspace-isolation keeps same package instances separate', () => {
    const prodOwner = moduleOwner('data-lab-prod');
    const stagingOwner = moduleOwner('data-lab-staging');
    const prodRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({
        owner: prodOwner,
        controller: { label: 'prod-controller' },
        providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }],
      })],
    });
    const stagingRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [renderPack({
        owner: stagingOwner,
        controller: { label: 'staging-controller' },
        providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }],
      })],
    });

    expect(renderToStaticMarkup(createElement(() => prodRuntime.render(routeTarget(prodOwner, routeHandle))))).toContain('prod-controller');
    expect(renderToStaticMarkup(createElement(() => stagingRuntime.render(routeTarget(stagingOwner, routeHandle))))).toContain('staging-controller');

    const crossInstance = prodRuntime.resolve(routeTarget(stagingOwner, routeHandle));
    expect(crossInstance.status).toBe('fallback');
    expect(crossInstance.status === 'fallback' ? crossInstance.diagnostic.code : '').toBe('WCP-HANDLE-001');
    expect(stagingRuntime.diagnostics()).toEqual([]);
  });

  it('fixture-render-runtime-missing-provider-fallback reports structured missing provider diagnostics', () => {
    const owner = moduleOwner('data-lab-prod');
    const diagnostics = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [],
      fallback: ({ diagnostic }) => createElement('span', null, diagnostic.code),
      onDiagnostic: diagnostics,
    });
    const target = routeTarget(owner, routeHandle);
    const resolution = runtime.resolve(target);

    expect(resolution.status).toBe('fallback');
    expect(resolution.status === 'fallback' ? resolution.reason : '').toBe('missing-handle');
    expect(runtime.diagnostics()).toHaveLength(1);
    expect(runtime.diagnostics()[0]).toMatchObject({
      code: 'WCP-HANDLE-001',
      origin: 'render-runtime',
      category: 'handle',
      decisionIds: ['WCP-ADR-003', 'WCP-ADR-004', 'WCP-ADR-015'],
    });
    expect(diagnostics).toHaveBeenCalledWith(runtime.diagnostics()[0]);
    expect(renderToStaticMarkup(createElement(() => runtime.render(target)))).toContain('WCP-HANDLE-001');
  });

  it('fixture-render-runtime-duplicate-and-blocked-fallback rejects duplicate and external providers without array-order wins', () => {
    const owner = moduleOwner('data-lab-prod');
    const duplicateRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({ owner, providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }] }),
        renderPack({ owner, providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }] }),
      ],
    });
    const duplicate = duplicateRuntime.resolve(routeTarget(owner, routeHandle));

    expect(duplicate.status).toBe('fallback');
    expect(duplicate.status === 'fallback' ? duplicate.reason : '').toBe('duplicate-provider');
    expect(duplicateRuntime.diagnostics()[0]?.code).toBe('WCP-HANDLE-002');

    const blockedRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          trustTier: 'external',
          providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }],
        }),
      ],
    });
    const blocked = blockedRuntime.resolve(routeTarget(owner, routeHandle));

    expect(blocked.status).toBe('fallback');
    expect(blocked.status === 'fallback' ? blocked.reason : '').toBe('blocked-by-admission-policy');
    expect(blockedRuntime.diagnostics()[0]?.code).toBe('WCP-HANDLE-003');
  });

  it('fixture-render-runtime-unsupported-version reports unsupported providers before render', () => {
    const owner = moduleOwner('data-lab-prod');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({
          owner,
          providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }],
        }),
        renderRuntimeSchemaVersion: '9.9',
      } as unknown as ReactRenderPack<{ label: string }>],
    });
    const resolution = runtime.resolve(routeTarget(owner, routeHandle));

    expect(resolution.status).toBe('fallback');
    expect(resolution.status === 'fallback' ? resolution.reason : '').toBe('unsupported-version');
    expect(runtime.diagnostics()[0]?.code).toBe('WCP-HANDLE-004');
  });

  it('fixture-render-runtime-load-failed reports lazy load diagnostics from resolve and preload', async () => {
    const owner = moduleOwner('data-lab-prod');
    const load = vi.fn(async () => {
      throw new Error('load exploded');
    });
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: { kind: 'lazy', moduleId: 'broken-route', load },
          }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);
    const resolution = runtime.resolve(target);

    expect(resolution.status).toBe('lazy');
    await expect(resolution.status === 'lazy' ? resolution.load : Promise.resolve()).rejects.toThrow('load exploded');
    expect(runtime.diagnostics()[0]?.code).toBe('WCP-HANDLE-005');
    expect(runtime.diagnostics()[0]?.details).toMatchObject({ failurePhase: 'lazy-load' });

    const preload = await runtime.preload({ trigger: 'route', target });
    expect(preload.status).toBe('failed');
    expect(preload.diagnostics[0]?.code).toBe('WCP-HANDLE-005');
    expect(preload.diagnostics[0]?.details).toMatchObject({ failurePhase: 'lazy-load' });
  });

  it('fixture-render-runtime-sync-load-throw reports lazy load diagnostics without throwing from resolve', async () => {
    const owner = moduleOwner('data-lab-prod');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: {
              kind: 'lazy',
              moduleId: 'sync-broken-route',
              load: () => {
                throw new Error('sync load exploded');
              },
            },
          }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);
    const resolution = runtime.resolve(target);

    expect(resolution.status).toBe('lazy');
    await expect(resolution.status === 'lazy' ? resolution.load : Promise.resolve()).rejects.toThrow('sync load exploded');
    expect(runtime.diagnostics()[0]?.code).toBe('WCP-HANDLE-005');
    expect(runtime.diagnostics()[0]?.details).toMatchObject({ failurePhase: 'lazy-load' });
  });


  it('fixture-render-runtime-render-failed wires client boundary diagnostics and host callback', () => {
    const owner = moduleOwner('data-lab-prod');
    const onRenderError = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: {
              kind: 'eager',
              component: () => {
                throw new Error('render exploded');
              },
            },
          }],
        }),
      ],
      fallback: ({ diagnostic }) => createElement('span', null, diagnostic.code),
      onRenderError,
    });
    const target = routeTarget(owner, routeHandle);
    const element = runtime.render(target) as ReactElement<{
      onError: (error: unknown, componentStack?: string) => unknown;
    }>;
    const diagnostic = element.props.onError(new Error('render exploded'), 'component stack');
    const renderErrorEvent = onRenderError.mock.calls[0]?.[0];

    expect(diagnostic).toMatchObject({ code: 'WCP-HANDLE-006' });
    expect(renderErrorEvent).toMatchObject({
      target: expect.objectContaining({
        renderHandle: expect.objectContaining({ id: routeHandle.id }),
      }),
      renderHandle: expect.objectContaining({ id: routeHandle.id }),
      error: { redacted: true, thrown: true },
      componentStack: { redacted: true, present: true },
    });
    expect(JSON.stringify(renderErrorEvent)).not.toContain('render exploded');
    expect(JSON.stringify(renderErrorEvent)).not.toContain('component stack');
    expect(runtime.events().map((event) => event.type)).toContain('render:failed');
  });

  it('fixture-render-runtime-error-boundary-isolation keeps sibling render targets independent', () => {
    const owner = moduleOwner('data-lab-prod');
    const brokenHandle = {
      renderHandleVersion: '0.1',
      kind: 'route',
      id: 'data-lab.broken',
      data: { secret: 'render-target-secret' },
    } satisfies RenderHandle;
    const siblingHandle = { renderHandleVersion: '0.1', kind: 'route', id: 'data-lab.sibling' } satisfies RenderHandle;
    const fallback = vi.fn(({ diagnostic }: ReactRenderFallbackProps) => createElement('span', null, diagnostic.code));
    const onRenderError = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller: { label: 'sibling-ok' },
          providers: [
            {
              handle: brokenHandle,
              load: {
                kind: 'eager',
                component: () => {
                  throw new Error('surface exploded with secret payload');
                },
              },
            },
            { handle: siblingHandle, load: { kind: 'eager', component: LabelRoute } },
          ],
        }),
      ],
      fallback,
      onRenderError,
    });
    const brokenTarget = renderTarget(owner, brokenHandle, 'routes', 'broken');
    const siblingTarget = renderTarget(owner, siblingHandle, 'routes', 'sibling');
    const brokenElement = runtime.render(brokenTarget) as ReactElement<{
      fallback?: (props: ReactRenderFallbackProps) => ReactElement;
      onError: (error: unknown, componentStack?: string) => WorkspaceDiagnostic;
    }>;

    const diagnostic = brokenElement.props.onError(new Error('surface exploded with secret payload'), 'component stack');
    const fallbackMarkup = renderToStaticMarkup(createElement(brokenElement.props.fallback!, {
      reason: 'render-failed',
      target: brokenTarget,
      diagnostic,
    }));
    const siblingMarkup = renderToStaticMarkup(runtime.render(siblingTarget) as ReactElement);
    const serializedDiagnostic = JSON.stringify(diagnostic);

    expect(diagnostic).toMatchObject({ code: 'WCP-HANDLE-006' });
    expect(fallbackMarkup).toContain('WCP-HANDLE-006');
    expect(siblingMarkup).toContain('sibling-ok');
    expect(serializedDiagnostic).not.toContain('surface exploded');
    expect(serializedDiagnostic).not.toContain('component stack');
    const renderErrorEvent = onRenderError.mock.calls[0]?.[0];
    expect(renderErrorEvent).toMatchObject({
      target: expect.objectContaining({
        renderHandle: expect.objectContaining({
          id: brokenHandle.id,
          data: { redacted: true, keyCount: 1 },
        }),
      }),
      renderHandle: expect.objectContaining({
        id: brokenHandle.id,
        data: { redacted: true, keyCount: 1 },
      }),
      error: { redacted: true, thrown: true },
      componentStack: { redacted: true, present: true },
    });
    expect(JSON.stringify(renderErrorEvent)).not.toContain('surface exploded');
    expect(JSON.stringify(renderErrorEvent)).not.toContain('component stack');
    expect(JSON.stringify(renderErrorEvent)).not.toContain('render-target-secret');
    expect(runtime.events().map((event) => event.type)).toContain('render:failed');
  });

  it('fixture-render-runtime-error-boundary-lifecycle-mount renders fallback through React componentDidCatch', async () => {
    const owner = moduleOwner('data-lab-prod');
    const brokenHandle = { renderHandleVersion: '0.1', kind: 'route', id: 'data-lab.lifecycle-broken' } satisfies RenderHandle;
    const onRenderError = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: brokenHandle,
            load: {
              kind: 'eager',
              component: () => {
                throw new Error('lifecycle secret payload');
              },
            },
          }],
        }),
      ],
      fallback: ({ diagnostic }) => createElement('span', { 'data-testid': 'render-fallback' }, diagnostic.code),
      onRenderError,
    });
    const target = renderTarget(owner, brokenHandle, 'routes', 'lifecycle-broken');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    try {
      await withHappyDom(async (container) => {
        const root = createRoot(container);
        try {
          await act(async () => {
            root.render(runtime.render(target) as ReactElement);
          });
          expect(container.textContent).toContain('WCP-HANDLE-006');
        } finally {
          await act(async () => {
            root.unmount();
          });
        }
      });
    } finally {
      consoleError.mockRestore();
    }
    const renderErrorEvent = onRenderError.mock.calls[0]?.[0];

    expect(runtime.diagnostics()[0]).toMatchObject({ code: 'WCP-HANDLE-006' });
    expect(runtime.events().map((event) => event.type)).toContain('render:failed');
    expect(renderErrorEvent).toMatchObject({
      error: { redacted: true, thrown: true },
      componentStack: { redacted: true, present: true },
      target: expect.objectContaining({
        renderHandle: expect.objectContaining({ id: brokenHandle.id }),
      }),
    });
    expect(JSON.stringify(renderErrorEvent)).not.toContain('lifecycle secret payload');
  });

  it('fixture-render-runtime-renderer-appender-isolation keeps transcript surroundings independent', () => {
    const owner = moduleOwner('data-lab-prod');
    const brokenAppenderHandle = { renderHandleVersion: '0.1', kind: 'message-appender', id: 'data-lab.after-message' } satisfies RenderHandle;
    const baseRendererHandle = { renderHandleVersion: '0.1', kind: 'message-renderer', id: 'claude.default-transcript' } satisfies RenderHandle;
    const fallback = vi.fn(({ diagnostic }: ReactRenderFallbackProps) => createElement('span', null, diagnostic.code));
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller: { label: 'base-message-ok' },
          providers: [
            {
              handle: brokenAppenderHandle,
              load: {
                kind: 'eager',
                component: () => {
                  throw new Error('appender exploded');
                },
              },
            },
            { handle: baseRendererHandle, load: { kind: 'eager', component: LabelRoute } },
          ],
        }),
      ],
      fallback,
    });
    const appenderTarget = renderTarget(owner, brokenAppenderHandle, 'message-appenders', 'after-message');
    const rendererTarget = renderTarget(owner, baseRendererHandle, 'message-renderers', 'default-transcript');
    const appenderElement = runtime.render(appenderTarget) as ReactElement<{
      fallback?: (props: ReactRenderFallbackProps) => ReactElement;
      onError: (error: unknown, componentStack?: string) => WorkspaceDiagnostic;
    }>;

    const diagnostic = appenderElement.props.onError(new Error('appender exploded'), 'appender stack');
    const appenderFallback = renderToStaticMarkup(createElement(appenderElement.props.fallback!, {
      reason: 'render-failed',
      target: appenderTarget,
      diagnostic,
    }));
    const baseRenderer = renderToStaticMarkup(runtime.render(rendererTarget) as ReactElement);

    expect(diagnostic).toMatchObject({ code: 'WCP-HANDLE-006' });
    expect(appenderFallback).toContain('WCP-HANDLE-006');
    expect(baseRenderer).toContain('base-message-ok');
    expect(runtime.events().map((event) => event.type)).toContain('render:failed');
  });

  it('fixture-render-runtime-unknown-target-fallback reports malformed targets without throwing', () => {
    const owner = moduleOwner('data-lab-prod');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [],
      fallback: ({ diagnostic }) => createElement('span', null, diagnostic.code),
    });
    const target = {
      contribution: {
        key: `${owner.ownerId}:routes/malformed`,
        kind: 'routes',
        owner,
        localId: 'malformed',
        label: 'Malformed',
        policyIds: [],
        declaredPath: '/malformed',
        effectivePath: '/malformed',
      },
    } as unknown as ReactRenderTarget;

    const resolution = runtime.resolve(target);
    const diagnostic = runtime.diagnostics()[0];

    expect(resolution.status).toBe('fallback');
    expect(resolution.status === 'fallback' ? resolution.reason : '').toBe('unknown-target');
    expectRenderDiagnosticContract(diagnostic, 'WCP-HANDLE-007');
    expect(diagnostic.details).toMatchObject({
      reason: 'unknown-target',
      owner: ownerDiagnosticSummary(owner),
      renderHandle: { renderHandleVersion: 'unknown', kind: 'unknown', id: 'unknown' },
      kind: 'unknown',
    });
    expect(renderToStaticMarkup(createElement(() => runtime.render(target)))).toContain('WCP-HANDLE-007');
  });

  it('fixture-render-runtime-malformed-owner-fallback reports malformed owners without throwing', () => {
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [],
      fallback: ({ diagnostic }) => createElement('span', null, diagnostic.code),
    });
    const target = {
      contribution: {
        key: 'malformed:routes/home',
        kind: 'routes',
        owner: undefined,
        localId: 'home',
        label: 'Malformed owner',
        policyIds: [],
        declaredPath: '/malformed',
        effectivePath: '/malformed',
        renderHandle: routeHandle,
      },
    } as unknown as ReactRenderTarget;
    const resolution = runtime.resolve(target);

    expect(resolution.status).toBe('fallback');
    expect(resolution.status === 'fallback' ? resolution.reason : '').toBe('unknown-target');
    expect(runtime.diagnostics()[0]?.code).toBe('WCP-HANDLE-007');
    expect(renderToStaticMarkup(createElement(() => runtime.render(target)))).toContain('WCP-HANDLE-007');
  });


  it('fixture-render-runtime-happy-lazy-module-route caches lazy loader promises across resolve and preload', async () => {
    const owner = moduleOwner('data-lab-prod');
    const load = vi.fn(async () => ({ default: LabelRoute }));
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: { kind: 'lazy', moduleId: 'data-lab-route', load },
          }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);
    const resolution = runtime.resolve(target);

    expect(resolution.status).toBe('lazy');
    expect(load).toHaveBeenCalledTimes(1);
    await (resolution.status === 'lazy' ? resolution.load : Promise.resolve());
    await runtime.preload({ trigger: 'route', target });
    await runtime.preload({ trigger: 'manual', target });

    expect(load).toHaveBeenCalledTimes(1);
    expect(runtime.events().map((event) => event.type)).toContain('preload:resolved');
  });

  it('fixture-render-runtime-preload-eager-core is explicit and idempotent without rendering', async () => {
    const owner = builtinOwner('builtin-claude-workspace');
    const component = vi.fn(LabelRoute);
    const preload = vi.fn();
    const controller = { label: 'core-shell' };
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller,
          providers: [{ handle: routeHandle, load: { kind: 'eager', component }, preload }],
        }),
      ],
      preloadPolicy: { overrides: [{ target: `${owner.ownerId}:routes/shell`, mode: 'eager' }] },
    });
    const target = renderTarget(owner, routeHandle, 'routes', 'shell');

    const first = await runtime.preload({ trigger: 'eager', target });
    const second = await runtime.preload({ trigger: 'eager', target });

    expect(first.status).toBe('already-loaded');
    expect(second.status).toBe('already-loaded');
    expect(component).not.toHaveBeenCalled();
    expect(preload).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledWith({ target, controller, trigger: 'eager' });
    expect(preloadEventTypes(runtime)).toEqual([
      'preload:scheduled:eager',
      'preload:started:eager',
      'preload:resolved:eager',
      'preload:scheduled:eager',
      'preload:resolved:eager',
    ]);
    expect(renderToStaticMarkup(runtime.render(target) as ReactElement)).toContain('core-shell');
  });

  it('fixture-render-runtime-preload-default-transcript-eager-policy supports eager transcript first paint', async () => {
    const owner = builtinOwner('claude');
    const transcriptHandle = {
      renderHandleVersion: '0.1',
      kind: 'message-renderer',
      id: 'claude.default-transcript',
    } satisfies RenderHandle;
    const component = vi.fn(LabelRoute);
    const preload = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller: { label: 'default-transcript' },
          providers: [{ handle: transcriptHandle, load: { kind: 'eager', component }, preload }],
        }),
      ],
      preloadPolicy: { defaultByKind: { 'message-renderers': 'eager' } },
    });
    const target = renderTarget(owner, transcriptHandle, 'message-renderers', 'default-transcript');

    const skippedVisible = await runtime.preload({ trigger: 'visible', target });
    const eager = await runtime.preload({ trigger: 'eager', target });

    expect(skippedVisible.status).toBe('skipped');
    expect(eager.status).toBe('already-loaded');
    expect(component).not.toHaveBeenCalled();
    expect(preload).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledWith({ target, controller: { label: 'default-transcript' }, trigger: 'eager' });
    expect(renderToStaticMarkup(runtime.render(target) as ReactElement)).toContain('default-transcript');
  });

  it('fixture-render-runtime-preload-route-lazy-module-page loads route modules without prior resolve', async () => {
    const owner = moduleOwner('data-lab-prod');
    const load = vi.fn(async () => ({ default: LabelRoute }));
    const preload = vi.fn();
    const controller = { label: 'lazy-page' };
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          controller,
          providers: [{ handle: routeHandle, load: { kind: 'lazy', moduleId: 'data-lab-route', load }, preload }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);

    const result = await runtime.preload({ trigger: 'route', target });
    const resolution = runtime.resolve(target);

    expect(result.status).toBe('loaded');
    expect(load).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledWith({ target, controller, trigger: 'route' });
    expect(resolution.status).toBe('lazy');
    await (resolution.status === 'lazy' ? resolution.load : Promise.resolve());
    expect(load).toHaveBeenCalledTimes(1);
    expect(preloadEventTypes(runtime)).toEqual([
      'preload:scheduled:route',
      'preload:started:route',
      'preload:resolved:route',
    ]);
  });

  it('fixture-render-runtime-preload-visible-and-intent follow defaults, hints, and policy overrides', async () => {
    const owner = moduleOwner('data-lab-prod');
    const visibleLoad = vi.fn(async () => ({ default: LabelRoute }));
    const intentLoad = vi.fn(async () => ({ default: LabelRoute }));
    const visiblePreload = vi.fn();
    const intentPreload = vi.fn();
    const visibleHandle = {
      renderHandleVersion: '0.1',
      kind: 'integration-surface',
      id: 'data-lab.visible-card',
    } satisfies RenderHandle;
    const intentHandle = {
      renderHandleVersion: '0.1',
      kind: 'tool-renderer',
      id: 'data-lab.intent-tool',
    } satisfies RenderHandle;
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [
            {
              handle: visibleHandle,
              load: { kind: 'lazy', moduleId: 'visible-card', load: visibleLoad },
              preload: visiblePreload,
            },
            {
              handle: intentHandle,
              load: { kind: 'lazy', moduleId: 'intent-tool', load: intentLoad },
              preloadHint: 'intent',
              preload: intentPreload,
            },
          ],
        }),
      ],
      preloadPolicy: {
        defaultByKind: { 'integration-surfaces': 'visible' },
      },
    });
    const visibleTarget = renderTarget(owner, visibleHandle, 'integration-surfaces', 'visible-card');
    const intentTarget = renderTarget(owner, intentHandle, 'tool-renderers', 'intent-tool');

    const visibleRoute = await runtime.preload({ trigger: 'route', target: visibleTarget });
    const visible = await runtime.preload({ trigger: 'visible', target: visibleTarget });
    const intentVisible = await runtime.preload({ trigger: 'visible', target: intentTarget });
    const intent = await runtime.preload({ trigger: 'intent', target: intentTarget });

    expect(visibleRoute.status).toBe('skipped');
    expect(visible.status).toBe('loaded');
    expect(intentVisible.status).toBe('skipped');
    expect(intent.status).toBe('loaded');
    expect(visibleLoad).toHaveBeenCalledTimes(1);
    expect(intentLoad).toHaveBeenCalledTimes(1);
    expect(visiblePreload).toHaveBeenCalledWith(expect.objectContaining({ target: visibleTarget, trigger: 'visible' }));
    expect(intentPreload).toHaveBeenCalledWith(expect.objectContaining({ target: intentTarget, trigger: 'intent' }));
    expect(preloadEventTypes(runtime)).toEqual([
      'preload:scheduled:route',
      'preload:skipped:route',
      'preload:scheduled:visible',
      'preload:started:visible',
      'preload:resolved:visible',
      'preload:scheduled:visible',
      'preload:skipped:visible',
      'preload:scheduled:intent',
      'preload:started:intent',
      'preload:resolved:intent',
    ]);
  });

  it('fixture-render-runtime-preload-never-and-manual skips proactive work but allows host-directed preload', async () => {
    const owner = moduleOwner('data-lab-prod');
    const load = vi.fn(async () => ({ default: LabelRoute }));
    const preload = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: { kind: 'lazy', moduleId: 'manual-route', load },
            preloadHint: 'never',
            preload,
          }],
        }),
      ],
    });
    const target = routeTarget(owner, routeHandle);

    const proactive = await runtime.preload({ trigger: 'route', target });
    const manual = await runtime.preload({ trigger: 'manual', target });

    expect(proactive.status).toBe('skipped');
    expect(manual.status).toBe('loaded');
    expect(load).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledTimes(1);
    expect(preload).toHaveBeenCalledWith(expect.objectContaining({ trigger: 'manual' }));
    expect(preloadEventTypes(runtime)).toEqual([
      'preload:scheduled:route',
      'preload:skipped:route',
      'preload:scheduled:manual',
      'preload:started:manual',
      'preload:resolved:manual',
    ]);
  });

  it('fixture-render-runtime-preload-terminal-states are explicit and ordered', async () => {
    const owner = moduleOwner('data-lab-prod');
    const target = routeTarget(owner, routeHandle);
    const missingRuntime = createReactRenderRuntime({ mode: 'test', packs: [] });
    const missing = await missingRuntime.preload({ trigger: 'route', target });
    expect(missing.status).toBe('missing');
    expect(missing.diagnostics[0].code).toBe('WCP-HANDLE-001');
    expect(preloadEventTypes(missingRuntime)).toEqual(['preload:scheduled:route', 'preload:missing:route']);

    const blockedLoad = vi.fn(async () => ({ default: LabelRoute }));
    const blockedRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          trustTier: 'external',
          providers: [{ handle: routeHandle, load: { kind: 'lazy', moduleId: 'blocked-route', load: blockedLoad } }],
        }),
      ],
    });
    const blocked = await blockedRuntime.preload({ trigger: 'route', target });
    expect(blocked.status).toBe('blocked');
    expect(blocked.diagnostics[0].code).toBe('WCP-HANDLE-003');
    expect(blockedLoad).not.toHaveBeenCalled();
    expect(preloadEventTypes(blockedRuntime)).toEqual(['preload:scheduled:route', 'preload:blocked:route']);

    const duplicateRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({ owner, providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }] }),
        renderPack({ owner, providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }] }),
      ],
    });
    const duplicate = await duplicateRuntime.preload({ trigger: 'route', target });
    expect(duplicate.status).toBe('skipped');
    expect(duplicate.diagnostics[0].code).toBe('WCP-HANDLE-002');
    expect(preloadEventTypes(duplicateRuntime)).toEqual(['preload:scheduled:route', 'preload:skipped:route']);

    const unsupportedRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({ owner, providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }] }),
        renderRuntimeSchemaVersion: '9.9',
      } as unknown as ReactRenderPack<{ label: string }>],
    });
    const unsupported = await unsupportedRuntime.preload({ trigger: 'route', target });
    expect(unsupported.status).toBe('skipped');
    expect(unsupported.diagnostics[0].code).toBe('WCP-HANDLE-004');
    expect(preloadEventTypes(unsupportedRuntime)).toEqual(['preload:scheduled:route', 'preload:skipped:route']);
  });

  it('fixture-render-runtime-provider-shape-fail-closed never executes malformed providers', async () => {
    const owner = moduleOwner('data-lab-prod');
    const dangerousLoad = vi.fn();
    const dangerousPreload = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({ owner, providers: [] }),
        providers: [{
          handle: routeHandle,
          load: { kind: 'remote', moduleId: 'malformed-provider', load: dangerousLoad },
          preload: dangerousPreload,
        }],
      } as unknown as ReactRenderPack<{ label: string }>],
    });

    const result = await runtime.preload({ trigger: 'route', target: routeTarget(owner, routeHandle) });
    const coverage = runtime.validateCoverage(compositionFor(owner, [routeHandle]));

    expect(result.status).toBe('skipped');
    expect(result.diagnostics[0].code).toBe('WCP-HANDLE-004');
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-004');
    expect(result.diagnostics[0].details).toMatchObject({
      unsupportedReason: 'provider-shape',
      provider: expect.objectContaining({
        packageId: owner.packageId,
        loadKind: 'unsupported',
        redacted: true,
        unsupportedReason: 'provider-shape',
        handle: handleDiagnosticSummary(routeHandle),
      }),
    });
    expectProviderSummarySafe(result.diagnostics[0].details.provider, routeHandle);
    expect(coverage.unsupported[0]).toMatchObject({ reason: 'provider-shape' });
    expectRenderDiagnosticContract(coverage.diagnostics[0], 'WCP-HANDLE-004');
    expect(coverage.diagnostics[0].details).toMatchObject({
      unsupportedReason: 'provider-shape',
      provider: expect.objectContaining({
        packageId: owner.packageId,
        loadKind: 'unsupported',
        redacted: true,
        unsupportedReason: 'provider-shape',
        handle: handleDiagnosticSummary(routeHandle),
      }),
    });
    expectProviderSummarySafe(coverage.diagnostics[0].details.provider, routeHandle);
    expect(dangerousLoad).not.toHaveBeenCalled();
    expect(dangerousPreload).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-future-schema-provider-shape-fail-closed avoids summary-time throws', async () => {
    const owner = moduleOwner('data-lab-prod');
    const dangerousLoad = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({ owner, providers: [] }),
        renderRuntimeSchemaVersion: '9.9',
        providers: [{
          handle: routeHandle,
          load: { kind: 'remote', moduleId: 'future-provider', load: dangerousLoad },
        }],
      } as unknown as ReactRenderPack<{ label: string }>],
    });

    const result = await runtime.preload({ trigger: 'route', target: routeTarget(owner, routeHandle) });

    expect(result.status).toBe('skipped');
    expect(result.diagnostics[0].code).toBe('WCP-HANDLE-004');
    expect(result.diagnostics[0].details).toMatchObject({ unsupportedReason: 'runtime-schema-version' });
    expect(dangerousLoad).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-preload-failure-phase distinguishes provider preload from lazy load failure', async () => {
    const owner = moduleOwner('data-lab-prod');
    const providerPreloadRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: { kind: 'lazy', moduleId: 'provider-preload-fail', load: vi.fn(async () => ({ default: LabelRoute })) },
            preload: () => {
              throw new Error('provider preload failed');
            },
          }],
        }),
      ],
    });
    const providerPreload = await providerPreloadRuntime.preload({ trigger: 'route', target: routeTarget(owner, routeHandle) });
    expect(providerPreload.status).toBe('failed');
    expect(providerPreload.diagnostics[0].details).toMatchObject({ failurePhase: 'provider-preload' });
    expect(preloadEventTypes(providerPreloadRuntime)).toEqual([
      'preload:scheduled:route',
      'preload:started:route',
      'preload:failed:route',
    ]);

    const lazyLoadRuntime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: {
              kind: 'lazy',
              moduleId: 'lazy-load-fail',
              load: async () => {
                throw new Error('lazy load failed');
              },
            },
          }],
        }),
      ],
    });
    const lazyLoad = await lazyLoadRuntime.preload({ trigger: 'route', target: routeTarget(owner, routeHandle) });
    expect(lazyLoad.status).toBe('failed');
    expect(lazyLoad.diagnostics[0].details).toMatchObject({ failurePhase: 'lazy-load' });
    expect(preloadEventTypes(lazyLoadRuntime)).toEqual([
      'preload:scheduled:route',
      'preload:started:route',
      'preload:failed:route',
    ]);
  });

  it('fixture-render-runtime-test-mode-event-log validates coverage without loading providers', () => {
    const owner = moduleOwner('data-lab-prod');
    const load = vi.fn(async () => ({ default: LabelRoute }));
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [{
            handle: routeHandle,
            load: { kind: 'lazy', moduleId: 'data-lab-route', load },
          }],
        }),
      ],
    });
    const seen = vi.fn();
    const unsubscribe = runtime.subscribe(seen);
    const result = runtime.validateCoverage(compositionFor(owner, [routeHandle, summaryHandle]));
    unsubscribe();

    expect(load).not.toHaveBeenCalled();
    expect(result.missing.map((entry) => entry.handle.id)).toEqual(['data-lab.summary']);
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['WCP-HANDLE-001']);
    expect(runtime.events().map((event) => event.type)).toEqual(['coverage:validated']);
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ type: 'coverage:validated' }));
  });

  it('fixture-render-runtime-handle-coverage-complete validates WCP-011 required handles without rendering', () => {
    expect(handlesFixture.id).toBe('fixture-required-render-handles-dedupe-and-policy');
    const composition = handlesFixture.expect.composition;
    const owner = composition.requiredRenderHandles[0].owner;
    const eagerComponent = vi.fn(LabelRoute);
    const lazyLoad = vi.fn(async () => ({ default: LabelRoute }));
    const preloads = [vi.fn(), vi.fn(), vi.fn()];
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: [
            {
              handle: composition.requiredRenderHandles[0].handle,
              load: { kind: 'eager', component: eagerComponent },
              preload: preloads[0],
            },
            {
              handle: composition.requiredRenderHandles[1].handle,
              load: { kind: 'lazy', moduleId: 'handles-summary', load: lazyLoad },
              preload: preloads[1],
            },
            {
              handle: { renderHandleVersion: '0.1', kind: 'route', id: 'not-required.extra' },
              load: { kind: 'eager', component: eagerComponent },
              preload: preloads[2],
            },
          ],
        }),
      ],
    });

    const result = runtime.validateCoverage(composition);

    expect(result.ok).toBe(true);
    expect(result.checked).toEqual(composition.requiredRenderHandles);
    expect(result.missing).toEqual([]);
    expect(result.duplicates).toEqual([]);
    expect(result.blocked).toEqual([]);
    expect(result.unsupported).toEqual([]);
    expect(result.diagnostics).toEqual([]);
    expect(result.provided).toHaveLength(3);
    expect(eagerComponent).not.toHaveBeenCalled();
    expect(lazyLoad).not.toHaveBeenCalled();
    for (const preload of preloads) expect(preload).not.toHaveBeenCalled();
    expect(runtime.events().map((event) => event.type)).toEqual(['coverage:validated']);
  });

  it('fixture-render-runtime-missing-handle validates WCP-HANDLE-001 detail contract', () => {
    const composition = handlesFixture.expect.composition;
    const [covered, missing] = composition.requiredRenderHandles;
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner: covered.owner,
          providers: [{ handle: covered.handle, load: { kind: 'eager', component: LabelRoute } }],
        }),
      ],
    });

    const result = runtime.validateCoverage(composition);

    expect(result.ok).toBe(false);
    expect(result.checked).toEqual(composition.requiredRenderHandles);
    expect(result.missing).toEqual([missing]);
    expect(result.duplicates).toEqual([]);
    expect(result.blocked).toEqual([]);
    expect(result.unsupported).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-001');
    expectCoverageDiagnosticTarget(result.diagnostics[0], missing);
    expect(result.diagnostics[0].details).toMatchObject({
      reason: 'missing-handle',
      renderHandle: handleDiagnosticSummary(missing.handle),
      owner: ownerDiagnosticSummary(missing.owner),
      kind: missing.handle.kind,
      contributionKey: missing.usedBy[0],
    });
    expect(result.diagnostics[0].details).not.toHaveProperty('provider');
    expect(result.diagnostics[0].details).not.toHaveProperty('providers');
  });

  it('fixture-render-runtime-duplicate-provider reports every provider in coverage diagnostics', () => {
    const owner = moduleOwner('data-lab-prod');
    const providerSecretHandle = {
      renderHandleVersion: '0.1',
      kind: 'route',
      id: 'data-lab.secret-provider',
      data: { secret: 'provider-secret-token' },
    } satisfies RenderHandle;
    const composition = compositionFor(owner, [providerSecretHandle]);
    const eagerComponent = vi.fn(LabelRoute);
    const lazyLoad = vi.fn(async () => ({ default: LabelRoute }));
    const preload = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        {
          ...renderPack({
            owner,
            providers: [{ handle: providerSecretHandle, load: { kind: 'eager', component: eagerComponent }, preload }],
          }),
          packageVersion: '0.1.0',
        },
        {
          ...renderPack({
            owner,
            providers: [{ handle: providerSecretHandle, load: { kind: 'lazy', moduleId: 'duplicate-route', load: lazyLoad }, preload }],
          }),
          packageVersion: '0.2.0',
        },
      ],
    });

    const result = runtime.validateCoverage(composition);
    const diagnosticProviders = result.diagnostics[0].details.providers as readonly unknown[];

    expect(result.ok).toBe(false);
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0].providers).toHaveLength(2);
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-002');
    expectCoverageDiagnosticTarget(result.diagnostics[0], composition.requiredRenderHandles[0]);
    expect(diagnosticProviders).toHaveLength(2);
    expect(diagnosticProviders).toEqual(expect.arrayContaining([
      expect.objectContaining({ packageVersion: '0.1.0', loadKind: 'eager' }),
      expect.objectContaining({ packageVersion: '0.2.0', loadKind: 'lazy', moduleId: 'duplicate-route' }),
    ]));
    expect(result.diagnostics[0].details).toMatchObject({
      reason: 'duplicate-provider',
      renderHandle: handleDiagnosticSummary(providerSecretHandle),
      owner: ownerDiagnosticSummary(owner),
      kind: providerSecretHandle.kind,
    });
    for (const provider of diagnosticProviders) expectProviderSummarySafe(provider, providerSecretHandle);
    expect(JSON.stringify(result.diagnostics[0])).not.toContain('provider-secret-token');
    expect(eagerComponent).not.toHaveBeenCalled();
    expect(lazyLoad).not.toHaveBeenCalled();
    expect(preload).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-blocked-handle reports disallowed providers before execution', () => {
    const owner = moduleOwner('data-lab-prod');
    const lazyLoad = vi.fn(async () => ({ default: LabelRoute }));
    const preload = vi.fn();
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          trustTier: 'external',
          providers: [{ handle: routeHandle, load: { kind: 'lazy', moduleId: 'external-route', load: lazyLoad }, preload }],
        }),
      ],
    });

    const result = runtime.validateCoverage(compositionFor(owner, [routeHandle]));

    expect(result.ok).toBe(false);
    expect(result.blocked).toEqual([{
      owner,
      handle: routeHandle,
      reason: 'external-trust-tier-not-renderable-in-v0',
      provider: result.blocked[0].provider,
    }]);
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-003');
    expectCoverageDiagnosticTarget(result.diagnostics[0], compositionFor(owner, [routeHandle]).requiredRenderHandles[0]);
    expect(result.diagnostics[0].details).toMatchObject({
      reason: 'blocked-by-admission-policy',
      admissionReason: 'external-trust-tier-not-renderable-in-v0',
      provider: expect.objectContaining({ trustTier: 'external', moduleId: 'external-route', loadKind: 'lazy' }),
    });
    expectProviderSummarySafe(result.diagnostics[0].details.provider, routeHandle);
    expect(lazyLoad).not.toHaveBeenCalled();
    expect(preload).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-unknown-trust-tier fails closed before execution', () => {
    const owner = moduleOwner('data-lab-prod');
    const component = vi.fn(LabelRoute);
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({
          owner,
          providers: [{ handle: routeHandle, load: { kind: 'eager', component } }],
        }),
        trustTier: 'side-loaded',
      } as unknown as ReactRenderPack<{ label: string }>],
    });

    const result = runtime.validateCoverage(compositionFor(owner, [routeHandle]));

    expect(result.ok).toBe(false);
    expect(result.unsupported).toHaveLength(1);
    expect(result.unsupported[0]).toMatchObject({ owner, handle: routeHandle, reason: 'provider-shape' });
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-004');
    expectCoverageDiagnosticTarget(result.diagnostics[0], compositionFor(owner, [routeHandle]).requiredRenderHandles[0]);
    expect(component).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-unsupported-provider reports coverage diagnostics without loading', () => {
    const owner = moduleOwner('data-lab-prod');
    const component = vi.fn(LabelRoute);
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [{
        ...renderPack({
          owner,
          providers: [{ handle: routeHandle, load: { kind: 'eager', component } }],
        }),
        renderRuntimeSchemaVersion: '9.9',
      } as unknown as ReactRenderPack<{ label: string }>],
    });

    const result = runtime.validateCoverage(compositionFor(owner, [routeHandle]));

    expect(result.ok).toBe(false);
    expect(result.unsupported).toHaveLength(1);
    expect(result.unsupported[0]).toMatchObject({ owner, handle: routeHandle, reason: 'runtime-schema-version' });
    expectRenderDiagnosticContract(result.diagnostics[0], 'WCP-HANDLE-004');
    expectCoverageDiagnosticTarget(result.diagnostics[0], compositionFor(owner, [routeHandle]).requiredRenderHandles[0]);
    expect(result.diagnostics[0].details).toMatchObject({
      reason: 'unsupported-version',
      unsupportedReason: 'runtime-schema-version',
      provider: expect.objectContaining({ loadKind: 'eager' }),
    });
    expectProviderSummarySafe(result.diagnostics[0].details.provider, routeHandle);
    expect(component).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-owner-isolation-coverage does not satisfy another module instance', () => {
    const prodOwner = moduleOwner('data-lab-prod');
    const stagingOwner = moduleOwner('data-lab-staging');
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner: prodOwner,
          providers: [{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }],
        }),
      ],
    });

    const result = runtime.validateCoverage(compositionFor(stagingOwner, [routeHandle]));

    expect(result.ok).toBe(false);
    expect(result.missing).toHaveLength(1);
    expect(result.missing[0].owner.ownerId).toBe('data-lab-staging');
    expect(result.provided[0].owner.ownerId).toBe('data-lab-prod');
    expect(result.diagnostics[0].details.owner).toMatchObject({ ownerId: 'data-lab-staging' });
  });

  it('fixture-render-runtime-claude-builtins-coverage-smoke covers real built-in required handle inventory', () => {
    expect(claudeBuiltinsFixture.id).toBe('fixture-claude-builtins-default-composition');
    const composition = compositionFromClaudeBuiltinsFixture();
    const owner = composition.requiredRenderHandles[0].owner;
    const lazyLoads = composition.requiredRenderHandles.map(() => vi.fn(async () => ({ default: LabelRoute })));
    const preloads = composition.requiredRenderHandles.map(() => vi.fn());
    const runtime = createReactRenderRuntime({
      mode: 'test',
      packs: [
        renderPack({
          owner,
          providers: composition.requiredRenderHandles.map((required, index) => ({
            handle: required.handle,
            load: { kind: 'lazy' as const, moduleId: `claude-handle-${index}`, load: lazyLoads[index] },
            preload: preloads[index],
          })),
        }),
      ],
    });

    const result = runtime.validateCoverage(composition);

    expect(requiredHandleIdsFor(composition)).toEqual([...claudeBuiltinsFixture.expect.snapshot.requiredHandleIds].sort());
    expect(result.ok).toBe(true);
    expect(result.checked).toHaveLength(claudeBuiltinsFixture.expect.snapshot.requiredHandleIds.length);
    expect(result.diagnostics).toEqual([]);
    expect(new Set(result.checked.map((required) => required.handle.kind))).toEqual(new Set([
      'activity-renderer',
      'configuration-surface',
      'fallback-surface',
      'integration-surface',
      'message-appender',
      'message-renderer',
      'route',
      'tool-renderer',
    ]));
    for (const lazyLoad of lazyLoads) expect(lazyLoad).not.toHaveBeenCalled();
    for (const preload of preloads) expect(preload).not.toHaveBeenCalled();
  });

  it('fixture-render-runtime-production-fallback-after-coverage-failure remains available', () => {
    const owner = moduleOwner('data-lab-prod');
    const fallback = vi.fn(({ diagnostic }) => createElement('span', null, diagnostic.code));
    const runtime = createReactRenderRuntime({ packs: [], fallback });
    const target = routeTarget(owner, routeHandle);
    const coverage = runtime.validateCoverage(compositionFor(owner, [routeHandle]));
    const rendered = runtime.render(target);

    expect(coverage.ok).toBe(false);
    expect(coverage.diagnostics[0].code).toBe('WCP-HANDLE-001');
    expect(() => renderToStaticMarkup(rendered as ReactElement)).not.toThrow();
    expect(renderToStaticMarkup(rendered as ReactElement)).toContain('WCP-HANDLE-001');
    expect(fallback).toHaveBeenCalled();
    expect(fallback.mock.calls[0][0]).toMatchObject({
      reason: 'missing-handle',
      diagnostic: expect.objectContaining({ code: 'WCP-HANDLE-001' }),
    });
  });

  it('fixture-render-runtime-client-events-are-subscription-only', () => {
    const owner = moduleOwner('data-lab-prod');
    const runtime = createReactRenderRuntime({ packs: [] });
    const seen = vi.fn();
    const unsubscribe = runtime.subscribe(seen);

    runtime.resolve(routeTarget(owner, routeHandle));
    unsubscribe();

    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ type: 'resolve:missing' }));
    expect(runtime.events()).toEqual([]);
  });

  it('fixture-render-runtime-events-redact-target-handle-data-values', () => {
    const owner = moduleOwner('data-lab-prod');
    const secretHandle = {
      renderHandleVersion: '0.1',
      kind: 'route',
      id: 'data-lab.secret-event',
      data: { secret: 'event-secret-token' },
    } satisfies RenderHandle;
    const runtime = createReactRenderRuntime({ mode: 'test', packs: [] });

    runtime.resolve(routeTarget(owner, secretHandle));
    runtime.validateCoverage(compositionFor(owner, [secretHandle]));

    const serializedEvents = JSON.stringify(runtime.events());
    expect(serializedEvents).toContain('"redacted":true');
    expect(serializedEvents).toContain('"checkedCount":1');
    expect(serializedEvents).not.toContain('event-secret-token');
    expect(serializedEvents).not.toContain('"checked":[{');
  });

  it('fixture-render-runtime-diagnostics-redact-handle-data-values', () => {
    const owner = moduleOwner('data-lab-prod');
    const secretHandle = {
      renderHandleVersion: '0.1',
      kind: 'route',
      id: 'data-lab.secret',
      data: { secret: 'super-secret-token' },
    } satisfies RenderHandle;
    const runtime = createReactRenderRuntime({ mode: 'test', packs: [] });

    runtime.resolve(routeTarget(owner, secretHandle));

    const serializedDiagnostics = JSON.stringify(runtime.diagnostics());
    expect(serializedDiagnostics).toContain('"redacted":true');
    expect(serializedDiagnostics).not.toContain('super-secret-token');
  });
});

function LabelRoute({ controller }: ReactRenderProps<{ label: string }>) {
  return createElement('span', null, controller.label);
}

function moduleOwner(ownerId: string): ContributionOwner {
  return {
    ownerKind: 'module',
    ownerId,
    packageId: '@maya/data-lab-module',
    packageVersion: '0.1.0',
  };
}

function builtinOwner(ownerId: string): ContributionOwner {
  return {
    ownerKind: 'builtin',
    ownerId,
    packageId: '@maya/claude-workspace',
  };
}

function renderPack<TController = { label: string }>({
  controller,
  owner,
  providers,
  trustTier,
}: {
  controller?: TController;
  owner: ContributionOwner;
  providers: ReactRenderPack<TController>['providers'];
  trustTier?: ReactRenderPack<TController>['trustTier'];
}): ReactRenderPack<TController> {
  return {
    renderRuntimeSchemaVersion: '0.1',
    owner,
    packageId: owner.packageId ?? '@maya/data-lab-module',
    packageVersion: owner.packageVersion,
    controller: controller ?? ({ label: owner.ownerId } as TController),
    trustTier,
    providers,
  };
}

function routeTarget(owner: ContributionOwner, handle: RenderHandle): ReactRenderTarget {
  return renderTarget(owner, handle, 'routes', 'home');
}

function renderTarget(
  owner: ContributionOwner,
  handle: RenderHandle,
  kind: ReactRenderTarget['contribution']['kind'],
  localId: string,
): ReactRenderTarget {
  return {
    contribution: {
      key: `${owner.ownerId}:${kind}/${localId}`,
      kind,
      owner,
      localId,
      label: localId,
      policyIds: [],
      declaredPath: `/${owner.ownerId}`,
      effectivePath: `/${owner.ownerId}`,
      renderHandle: handle,
    } as ReactRenderTarget['contribution'],
  };
}

function preloadEventTypes(runtime: ReturnType<typeof createReactRenderRuntime>): string[] {
  return runtime
    .events()
    .filter((event) => event.type.startsWith('preload:'))
    .map((event) => `${event.type}:${'trigger' in event ? event.trigger : 'none'}`);
}

function compositionFor(owner: ContributionOwner, handles: readonly RenderHandle[]): WorkspaceComposition {
  return {
    compositionSchemaVersion: '0.1',
    policySchemaVersion: '0.1',
    owners: [owner],
    modules: [],
    routes: [],
    sidebarItems: [],
    configurationSurfaces: [],
    integrationSurfaces: [],
    messageRenderers: [],
    messageAppenders: [],
    toolRenderers: [],
    activityRenderers: [],
    fallbackSurfaces: [],
    rendererClaims: [],
    requiredRenderHandles: handles.map((handle) => ({
      owner,
      handle,
      usedBy: [`${owner.ownerId}:routes/home`],
    })),
    appliedPolicy: [],
    diagnostics: [],
  };
}

function loadFixture(relativePath: string): unknown {
  return JSON.parse(readFileSync(new URL(`../../assistant-composition/test/fixtures/${relativePath}`, import.meta.url), 'utf8')) as unknown;
}

function expectRenderDiagnosticContract(diagnostic: WorkspaceDiagnostic, code: WorkspaceDiagnostic['code']): void {
  expect(diagnostic).toMatchObject({
    diagnosticSchemaVersion: '0.1',
    code,
    severity: 'error',
    origin: 'render-runtime',
    category: 'handle',
    decisionIds: ['WCP-ADR-003', 'WCP-ADR-004', 'WCP-ADR-015'],
    docsAnchor: 'diagnostic-code-registry',
  });
}

function expectCoverageDiagnosticTarget(diagnostic: WorkspaceDiagnostic, required: RequiredRenderHandle): void {
  const [, contributionPath = 'fallback-surfaces/required-render-handle'] = required.usedBy[0]?.split(':') ?? [];
  const [contributionKind = 'fallback-surfaces', localId = 'required-render-handle'] = contributionPath.split('/');
  expect(diagnostic.subjects[0]).toMatchObject({
    ownerKind: required.owner.ownerKind,
    ownerId: required.owner.ownerId,
    packageId: required.owner.packageId,
    contributionKind,
    localId,
    canonicalKey: required.usedBy[0],
  });
}

function handleDiagnosticSummary(handle: RenderHandle): Record<string, unknown> {
  return {
    renderHandleVersion: handle.renderHandleVersion,
    kind: handle.kind,
    id: handle.id,
    ...(handle.data ? { data: { redacted: true, keyCount: Object.keys(handle.data).length } } : {}),
  };
}

function ownerDiagnosticSummary(owner: ContributionOwner): Record<string, unknown> {
  return {
    ownerKind: owner.ownerKind,
    ownerId: owner.ownerId,
    ...(owner.packageId ? { packageId: owner.packageId } : {}),
    ...(owner.packageVersion ? { packageVersion: owner.packageVersion } : {}),
  };
}

function expectProviderSummarySafe(provider: unknown, expectedHandle: RenderHandle): void {
  expect(provider).toMatchObject({
    handle: handleDiagnosticSummary(expectedHandle),
  });
  expect(provider).not.toHaveProperty('component');
  expect(provider).not.toHaveProperty('controller');
  expect(provider).not.toHaveProperty('load');
  expect(provider).not.toHaveProperty('preload');
}

async function withHappyDom(callback: (container: HTMLElement) => Promise<void> | void): Promise<void> {
  const window = new Window();
  vi.stubGlobal('window', window);
  vi.stubGlobal('document', window.document);
  vi.stubGlobal('Node', window.Node);
  vi.stubGlobal('Text', window.Text);
  vi.stubGlobal('HTMLElement', window.HTMLElement);
  vi.stubGlobal('SVGElement', window.SVGElement);
  vi.stubGlobal('navigator', window.navigator);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  try {
    const container = window.document.createElement('div');
    window.document.body.appendChild(container);
    await callback(container);
  } finally {
    window.close();
    vi.unstubAllGlobals();
  }
}

function compositionFromClaudeBuiltinsFixture(): WorkspaceComposition {
  const builtin = claudeBuiltinsFixture.input.builtins[0];
  const requiredRenderHandles: RequiredRenderHandle[] = [];
  const contributionCollections = [
    ['routes', 'routes'],
    ['configurationSurfaces', 'configuration-surfaces'],
    ['integrationSurfaces', 'integration-surfaces'],
    ['messageRenderers', 'message-renderers'],
    ['messageAppenders', 'message-appenders'],
    ['toolRenderers', 'tool-renderers'],
    ['activityRenderers', 'activity-renderers'],
    ['fallbackSurfaces', 'fallback-surfaces'],
  ] as const;

  for (const [fixtureKey, contributionKind] of contributionCollections) {
    for (const contribution of builtin.contributions[fixtureKey] ?? []) {
      if (!contribution.renderHandle) continue;
      requiredRenderHandles.push({
        owner: builtin.owner,
        handle: contribution.renderHandle,
        usedBy: [`${builtin.owner.ownerId}:${contributionKind}/${contribution.id}`],
      });
    }
  }

  return {
    compositionSchemaVersion: '0.1',
    policySchemaVersion: '0.1',
    owners: [builtin.owner],
    modules: [],
    routes: [],
    sidebarItems: [],
    configurationSurfaces: [],
    integrationSurfaces: [],
    messageRenderers: [],
    messageAppenders: [],
    toolRenderers: [],
    activityRenderers: [],
    fallbackSurfaces: [],
    rendererClaims: [],
    requiredRenderHandles,
    appliedPolicy: [],
    diagnostics: [],
  };
}

function requiredHandleIdsFor(composition: WorkspaceComposition): string[] {
  return composition.requiredRenderHandles
    .map(({ owner, handle }) => `${owner.ownerId}|${handle.kind}|${handle.id}`)
    .sort();
}
