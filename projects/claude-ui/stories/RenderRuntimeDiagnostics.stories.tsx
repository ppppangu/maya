import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import {
  createReactRenderRuntime,
  type ReactRenderFallbackProps,
  type ReactRenderPack,
  type ReactRenderProps,
  type ReactRenderTarget,
} from '@maya/assistant-ui/render-runtime';

const meta = {
  title: 'Assistant UI/Render Runtime Diagnostics',
  tags: ['autodocs', 'docs', 'render-critical'],
  parameters: {
    docs: {
      description: {
        component:
          'Render runtime diagnostics stories pin the WCP-HANDLE fallback states produced by scoped React render runtimes.',
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type DiagnosticsStory = StoryObj<DiagnosticsStoryArgs>;
type DiagnosticsStoryArgs = {
  density: 'comfortable' | 'compact';
};
type Diagnostic = ReactRenderFallbackProps['diagnostic'];

const owner = {
  ownerKind: 'module',
  ownerId: 'diagnostics-lab',
  packageId: '@maya/diagnostics-lab',
  packageVersion: '0.1.0',
} as const;

const routeHandle = { renderHandleVersion: '0.1', kind: 'route', id: 'diagnostics.route' } as const;
const expectedDiagnosticCodes = [
  'WCP-HANDLE-001',
  'WCP-HANDLE-002',
  'WCP-HANDLE-003',
  'WCP-HANDLE-004',
  'WCP-HANDLE-005',
  'WCP-HANDLE-006',
  'WCP-HANDLE-007',
] as const;
const diagnosticRows = await createDiagnosticRows();

export const RenderRuntimeDiagnosticsMatrix: DiagnosticsStory = {
  args: {
    density: 'comfortable',
  },
  argTypes: {
    density: { control: 'radio', options: ['comfortable', 'compact'] },
  },
  render: ({ density }) => <DiagnosticsMatrix density={density} rows={diagnosticRows} />,
};

function DiagnosticsMatrix({ density, rows }: { density: DiagnosticsStoryArgs['density']; rows: readonly Diagnostic[] }) {
  return (
    <main
      style={{
        background: 'var(--aui-color-surface)',
        color: 'var(--aui-color-text)',
        minHeight: '100vh',
        padding: 32,
      }}
    >
      <section style={{ margin: '0 auto', maxWidth: 1120 }}>
        <header style={{ marginBottom: 24 }}>
          <p style={{ color: 'var(--aui-color-text-muted)', margin: '0 0 8px' }}>WCP-017</p>
          <h1 style={{ fontSize: 28, fontWeight: 650, margin: 0 }}>Render Runtime Diagnostics</h1>
        </header>
        <div
          style={{
            display: 'grid',
            gap: 12,
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          }}
        >
          {rows.map((diagnostic) => (
            <article
              aria-label={diagnostic.code}
              data-diagnostic-code={diagnostic.code}
              key={diagnostic.code}
              style={{
                background: 'var(--aui-color-surface-elevated)',
                border: '1px solid var(--aui-color-border)',
                borderRadius: 8,
                padding: density === 'compact' ? 12 : 16,
              }}
            >
              <p style={{ color: 'var(--aui-color-danger)', fontSize: 13, fontWeight: 700, margin: '0 0 8px' }}>
                {diagnostic.code}
              </p>
              <h2 style={{ fontSize: 16, fontWeight: 650, margin: '0 0 8px' }}>{diagnostic.details.reason as string}</h2>
              <p style={{ color: 'var(--aui-color-text-muted)', fontSize: 14, lineHeight: 1.45, margin: 0 }}>
                {diagnostic.message}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

async function createDiagnosticRows(): Promise<readonly Diagnostic[]> {
  const missingRuntime = createReactRenderRuntime({ mode: 'test', packs: [] });
  missingRuntime.resolve(renderTarget(routeHandle, 'missing'));

  const duplicateRuntime = createReactRenderRuntime({
    mode: 'test',
    packs: [
      renderPack([{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }]),
      renderPack([{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }]),
    ],
  });
  duplicateRuntime.resolve(renderTarget(routeHandle, 'duplicate'));

  const blockedRuntime = createReactRenderRuntime({
    mode: 'test',
    packs: [renderPack([{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }], 'external')],
  });
  blockedRuntime.resolve(renderTarget(routeHandle, 'blocked'));

  const unsupportedRuntime = createReactRenderRuntime({
    mode: 'test',
    packs: [{
      ...renderPack([{ handle: routeHandle, load: { kind: 'eager', component: LabelRoute } }]),
      renderRuntimeSchemaVersion: '9.9',
    } as unknown as ReactRenderPack<{ label: string }>],
  });
  unsupportedRuntime.resolve(renderTarget(routeHandle, 'unsupported'));

  const loadFailedRuntime = createReactRenderRuntime({
    mode: 'test',
    packs: [
      renderPack([{
        handle: routeHandle,
        load: {
          kind: 'lazy',
          moduleId: 'diagnostics-load-failed',
          load: async () => {
            throw new Error('load failed');
          },
        },
      }]),
    ],
  });
  const loadResolution = loadFailedRuntime.resolve(renderTarget(routeHandle, 'load-failed'));
  if (loadResolution.status === 'lazy') await loadResolution.load.catch(() => undefined);

  const renderFailedRuntime = createReactRenderRuntime({
    mode: 'test',
    packs: [
      renderPack([{
        handle: routeHandle,
        load: {
          kind: 'eager',
          component: () => {
            throw new Error('render failed');
          },
        },
      }]),
    ],
  });
  const boundary = renderFailedRuntime.render(renderTarget(routeHandle, 'render-failed')) as ReactElement<{
    onError: (error: unknown, componentStack?: string) => Diagnostic;
  }>;
  boundary.props.onError(new Error('render failed'), 'diagnostics story stack');

  const unknownRuntime = createReactRenderRuntime({ mode: 'test', packs: [] });
  unknownRuntime.render({ contribution: {} } as ReactRenderTarget);

  const rows = [
    missingRuntime.diagnostics()[0],
    duplicateRuntime.diagnostics()[0],
    blockedRuntime.diagnostics()[0],
    unsupportedRuntime.diagnostics()[0],
    loadFailedRuntime.diagnostics()[0],
    renderFailedRuntime.diagnostics()[0],
    unknownRuntime.diagnostics()[0],
  ];
  return expectedDiagnosticCodes.map((code) => rows.find((diagnostic) => diagnostic.code === code)!);
}

function renderPack(
  providers: ReactRenderPack<{ label: string }>['providers'],
  trustTier?: ReactRenderPack['trustTier'],
): ReactRenderPack<{ label: string }> {
  return {
    renderRuntimeSchemaVersion: '0.1',
    owner,
    packageId: owner.packageId,
    packageVersion: owner.packageVersion,
    controller: { label: 'diagnostic provider' },
    ...(trustTier ? { trustTier } : {}),
    providers,
  };
}

function renderTarget(handle: typeof routeHandle, localId: string): ReactRenderTarget {
  return {
    contribution: {
      key: `${owner.ownerId}:routes/${localId}`,
      kind: 'routes',
      owner,
      localId,
      label: localId,
      policyIds: [],
      declaredPath: `/${localId}`,
      effectivePath: `/${localId}`,
      renderHandle: handle,
    },
  };
}

function LabelRoute({ controller }: ReactRenderProps<{ label: string }>) {
  return createElement('span', null, controller.label);
}
