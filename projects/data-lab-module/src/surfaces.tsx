import { useState } from 'react';
import type { ReactRenderProps } from '@maya/assistant-ui/render-runtime';
import type { RuntimeAction } from '@maya/assistant-composition';
import type { DataLabController } from './controller.ts';

type DataLabRenderProps = ReactRenderProps<DataLabController>;

export function DataLabHomeRoute(props: DataLabRenderProps) {
  const controller = props.controller;
  const runtime = runtimeForProps(props, controller);
  const [draft, setDraft] = useState('select * from events limit 10');
  const [lastRunLabel, setLastRunLabel] = useState('No query run in this session');
  const readOnly = isRuntimeReadOnly(runtime);
  const label = controller.label ?? props.contribution.label ?? 'Data Lab';

  return (
    <section className="maya-data-lab maya-data-lab-route" data-maya-data-lab-instance={controller.instanceId}>
      <header className="maya-data-lab-header">
        <div>
          <p className="maya-data-lab-kicker">Trusted sample module</p>
          <h2>{label}</h2>
        </div>
        <span className="maya-data-lab-status" data-status={runtime.status}>
          {runtime.status}
        </span>
      </header>

      <div className="maya-data-lab-grid">
        <section className="maya-data-lab-panel">
          <h3>Query workspace</h3>
          <textarea
            aria-label={`${label} query`}
            className="maya-data-lab-query"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <div className="maya-data-lab-actions">
            <button
              className="maya-data-lab-button"
              type="button"
              disabled={readOnly || !controller.actions.runQuery}
              onClick={() => {
                const result = controller.actions.runQuery?.({ query: draft });
                if (result && typeof result === 'object' && 'then' in result) {
                  void result.then((value) => {
                    if (value) setLastRunLabel(value.title);
                  });
                } else if (result) {
                  setLastRunLabel(result.title);
                } else {
                  setLastRunLabel('Query submitted to host controller');
                }
              }}
            >
              Run query
            </button>
            <span>{lastRunLabel}</span>
          </div>
        </section>

        <section className="maya-data-lab-panel">
          <h3>Host-owned runtime</h3>
          <dl className="maya-data-lab-facts">
            <div>
              <dt>Instance</dt>
              <dd>{controller.instanceId}</dd>
            </div>
            <div>
              <dt>Grants</dt>
              <dd>{runtime.grants.length ? runtime.grants.join(', ') : 'none'}</dd>
            </div>
            <div>
              <dt>Datasets</dt>
              <dd>{controller.metrics.datasetCount}</dd>
            </div>
            <div>
              <dt>Refresh</dt>
              <dd>{controller.metrics.lastRefreshLabel}</dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  );
}

export function DataLabConfigurationSurface(props: DataLabRenderProps) {
  const controller = props.controller;
  const runtime = runtimeForProps(props, controller);

  return (
    <section className="maya-data-lab maya-data-lab-surface">
      <header className="maya-data-lab-compact-header">
        <h3>{props.contribution.label ?? 'Data Lab connection'}</h3>
        <span className="maya-data-lab-status" data-status={runtime.status}>
          {controller.connection.health}
        </span>
      </header>
      <dl className="maya-data-lab-facts">
        <div>
          <dt>Endpoint</dt>
          <dd>{controller.connection.baseUrlLabel}</dd>
        </div>
        <div>
          <dt>API key</dt>
          <dd>{controller.connection.apiKeyConfigured ? 'configured by host' : 'missing'}</dd>
        </div>
      </dl>
      <button className="maya-data-lab-button" type="button" onClick={controller.actions.openConfiguration}>
        Configure
      </button>
    </section>
  );
}

export function DataLabIntegrationCard(props: DataLabRenderProps) {
  const controller = props.controller;
  const runtime = runtimeForProps(props, controller);

  return (
    <article className="maya-data-lab maya-data-lab-card">
      <div>
        <p className="maya-data-lab-kicker">Integration</p>
        <h3>{props.contribution.label ?? controller.label ?? 'Data Lab status'}</h3>
        <p>{runtime.message ?? `Connected to ${controller.connection.baseUrlLabel}`}</p>
      </div>
      <button className="maya-data-lab-icon-button" type="button" aria-label="Open Data Lab" onClick={controller.actions.openIntegration}>
        Open
      </button>
    </article>
  );
}

export function DataLabToolRenderer(props: DataLabRenderProps) {
  const controller = props.controller;
  const runtime = runtimeForProps(props, controller);

  return (
    <section className="maya-data-lab maya-data-lab-tool">
      <header className="maya-data-lab-compact-header">
        <h3>{props.contribution.label ?? 'Data Lab query'}</h3>
        <span className="maya-data-lab-status" data-status={runtime.status}>
          {isRuntimeReadOnly(runtime) ? 'read only' : 'ready'}
        </span>
      </header>
      <p>Query rendering is provided by {controller.instanceId}; execution and audit remain host-owned.</p>
    </section>
  );
}

export function DataLabFallbackSurface(props: DataLabRenderProps) {
  const controller = props.controller;
  const runtime = runtimeForProps(props, controller);
  const actions = runtime.actions;

  return (
    <section className="maya-data-lab maya-data-lab-fallback" role="status">
      <header className="maya-data-lab-compact-header">
        <h3>{props.contribution.label ?? 'Data Lab unavailable'}</h3>
        <span className="maya-data-lab-status" data-status={runtime.status}>
          {runtime.status}
        </span>
      </header>
      <p>{runtime.message ?? 'The host runtime did not grant a ready Data Lab session.'}</p>
      {runtime.missing.length ? <p>Missing: {runtime.missing.join(', ')}</p> : null}
      <div className="maya-data-lab-actions">
        {actions.map((action) => (
          <button
            className="maya-data-lab-button"
            type="button"
            key={action.id}
            onClick={() => handleRuntimeAction(controller, action)}
          >
            {action.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function handleRuntimeAction(controller: DataLabController, action: RuntimeAction): void {
  controller.actions.onRuntimeAction?.(action);
  if (action.kind === 'configure') controller.actions.openConfiguration?.();
  if (action.kind === 'retry') controller.actions.retryHealthCheck?.();
}

function runtimeForProps(props: DataLabRenderProps, controller: DataLabController): NonNullable<DataLabRenderProps['runtime']> {
  return props.runtime ?? {
    status: 'disabled',
    grants: [],
    missing: [],
    actions: [],
    message: `Data Lab instance ${controller.instanceId} did not receive a composed runtime.`,
    readOnly: true,
  };
}

function isRuntimeReadOnly(runtime: DataLabRenderProps['runtime']): boolean {
  if (!runtime) return false;
  return runtime.status === 'readOnly' || ('readOnly' in runtime && Boolean(runtime.readOnly));
}
