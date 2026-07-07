import { useMemo, useState, type ReactElement } from 'react';

type PlaygroundExample = 'composer' | 'routes' | 'status';
type PlaygroundState = 'ready' | 'loading' | 'degraded' | 'unavailable';
type PlaygroundDensity = 'comfortable' | 'compact';
type PlaygroundTone = 'teal' | 'amber' | 'gray';

const examples: Array<{ id: PlaygroundExample; label: string; description: string }> = [
  {
    id: 'composer',
    label: 'Composer',
    description: 'Message input with attachments, submit affordance, and busy or blocked states.',
  },
  {
    id: 'routes',
    label: 'Route list',
    description: 'Navigation preview with active route, counts, disabled surfaces, and compact density.',
  },
  {
    id: 'status',
    label: 'Status banner',
    description: 'Workspace health states with clear severity, retry action, and live-region copy.',
  },
];

const stateLabels: Record<PlaygroundState, string> = {
  ready: 'Ready',
  loading: 'Loading',
  degraded: 'Degraded',
  unavailable: 'Unavailable',
};

const densityLabels: Record<PlaygroundDensity, string> = {
  comfortable: 'Comfortable',
  compact: 'Compact',
};

const toneLabels: Record<PlaygroundTone, string> = {
  teal: 'Teal',
  amber: 'Amber',
  gray: 'Gray',
};

export default function ComponentPlayground(): ReactElement {
  const [example, setExample] = useState<PlaygroundExample>('composer');
  const [state, setState] = useState<PlaygroundState>('ready');
  const [density, setDensity] = useState<PlaygroundDensity>('comfortable');
  const [tone, setTone] = useState<PlaygroundTone>('teal');
  const [attachments, setAttachments] = useState(true);
  const [activeRoute, setActiveRoute] = useState('chat');
  const [copied, setCopied] = useState(false);

  const selectedExample = examples.find((item) => item.id === example) ?? examples[0];
  const snippet = useMemo(
    () => getSnippet({ example, state, density, tone, attachments, activeRoute }),
    [activeRoute, attachments, density, example, state, tone],
  );

  function copySnippet() {
    setCopied(false);
    void navigator.clipboard?.writeText(snippet).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  }

  return (
    <section className="maya-visual maya-playground" aria-labelledby="maya-playground-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Interactive examples</p>
        <h2 id="maya-playground-title">Preview component states without leaving the docs</h2>
      </div>

      <div className="maya-playground-shell" data-density={density} data-tone={tone}>
        <div className="maya-playground-main">
          <div className="maya-playground-toolbar" aria-label="Component examples">
            {examples.map((item) => (
              <button
                className="maya-playground-tab"
                type="button"
                aria-pressed={example === item.id}
                onClick={() => setExample(item.id)}
                key={item.id}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="maya-playground-preview" aria-live="polite">
            <div className="maya-playground-preview-header">
              <div>
                <p className="maya-playground-kicker">Preview</p>
                <h3>{selectedExample.label}</h3>
              </div>
              <span className={`maya-playground-state maya-playground-state--${state}`}>{stateLabels[state]}</span>
            </div>
            <p className="maya-playground-description">{selectedExample.description}</p>
            {example === 'composer' ? (
              <ComposerPreview state={state} attachments={attachments} />
            ) : example === 'routes' ? (
              <RouteListPreview state={state} activeRoute={activeRoute} />
            ) : (
              <StatusPreview state={state} />
            )}
          </div>
        </div>

        <aside className="maya-playground-controls" aria-label="Playground controls">
          <ControlGroup title="State">
            <SegmentedControl
              name="maya-state"
              options={Object.entries(stateLabels).map(([value, label]) => ({ value, label }))}
              value={state}
              onChange={(next) => setState(next as PlaygroundState)}
            />
          </ControlGroup>

          <ControlGroup title="Density">
            <SegmentedControl
              name="maya-density"
              options={Object.entries(densityLabels).map(([value, label]) => ({ value, label }))}
              value={density}
              onChange={(next) => setDensity(next as PlaygroundDensity)}
            />
          </ControlGroup>

          <ControlGroup title="Accent">
            <SegmentedControl
              name="maya-tone"
              options={Object.entries(toneLabels).map(([value, label]) => ({ value, label }))}
              value={tone}
              onChange={(next) => setTone(next as PlaygroundTone)}
            />
          </ControlGroup>

          {example === 'composer' ? (
            <label className="maya-playground-toggle">
              <input type="checkbox" checked={attachments} onChange={(event) => setAttachments(event.target.checked)} />
              <span>Show attachments</span>
            </label>
          ) : null}

          {example === 'routes' ? (
            <label className="maya-playground-field">
              <span>Active route</span>
              <select value={activeRoute} onChange={(event) => setActiveRoute(event.target.value)}>
                <option value="chat">Chat</option>
                <option value="projects">Projects</option>
                <option value="data-lab">Data Lab</option>
              </select>
            </label>
          ) : null}

          <div className="maya-playground-code">
            <div className="maya-playground-code-header">
              <span>Usage</span>
              <button type="button" onClick={copySnippet}>
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre tabIndex={0}>
              <code>{snippet}</code>
            </pre>
          </div>
        </aside>
      </div>
    </section>
  );
}

function ControlGroup({
  title,
  children,
}: {
  title: string;
  children: ReactElement;
}): ReactElement {
  return (
    <fieldset className="maya-playground-control-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

function SegmentedControl({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (next: string) => void;
}): ReactElement {
  return (
    <div className="maya-playground-segments">
      {options.map((option) => (
        <label className="maya-playground-segment" data-active={value === option.value} key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function ComposerPreview({
  state,
  attachments,
}: {
  state: PlaygroundState;
  attachments: boolean;
}): ReactElement {
  const isBusy = state === 'loading';
  const isBlocked = state === 'unavailable';

  return (
    <div className="maya-preview-composer" data-busy={isBusy} data-blocked={isBlocked}>
      {attachments ? (
        <div className="maya-preview-attachments" aria-label="Attached files">
          <span>runtime-plan.ts</span>
          <span>surface-map.json</span>
        </div>
      ) : null}
      <label className="maya-preview-input">
        <span>Message</span>
        <textarea
          value={
            isBlocked
              ? 'Workspace is unavailable. Retry before sending.'
              : 'Summarize the render-runtime diagnostics and suggest the next check.'
          }
          readOnly
          rows={4}
        />
      </label>
      <div className="maya-preview-actions">
        <button type="button" disabled={isBusy || isBlocked}>
          {isBusy ? 'Sending...' : 'Send'}
        </button>
        <span>{isBusy ? 'Streaming response' : isBlocked ? 'Retry required' : 'Ready for input'}</span>
      </div>
    </div>
  );
}

function RouteListPreview({
  state,
  activeRoute,
}: {
  state: PlaygroundState;
  activeRoute: string;
}): ReactElement {
  const routes = [
    { id: 'chat', label: 'Chat', meta: '3 active threads' },
    { id: 'projects', label: 'Projects', meta: '8 workspaces' },
    { id: 'data-lab', label: 'Data Lab', meta: state === 'unavailable' ? 'Unavailable' : 'Module route' },
  ];

  return (
    <nav className="maya-preview-routes" aria-label="Workspace routes">
      {routes.map((route) => {
        const disabled = state === 'unavailable' && route.id === 'data-lab';
        return (
          <button type="button" aria-current={activeRoute === route.id ? 'page' : undefined} disabled={disabled} key={route.id}>
            <span>
              <strong>{route.label}</strong>
              <small>{route.meta}</small>
            </span>
            {activeRoute === route.id ? <em>Active</em> : null}
          </button>
        );
      })}
    </nav>
  );
}

function StatusPreview({ state }: { state: PlaygroundState }): ReactElement {
  const copy: Record<PlaygroundState, { title: string; body: string; action: string }> = {
    ready: {
      title: 'Workspace ready',
      body: 'Composition, render handles, controllers, and package styles are aligned.',
      action: 'Open workspace',
    },
    loading: {
      title: 'Resolving runtime',
      body: 'The host is checking grants, backend authority, and required render-pack coverage.',
      action: 'Checking',
    },
    degraded: {
      title: 'Partial coverage',
      body: 'One optional route is hidden while diagnostics remain available to the host.',
      action: 'Review diagnostics',
    },
    unavailable: {
      title: 'Workspace unavailable',
      body: 'Required render handles are missing. Retry after binding the module render pack.',
      action: 'Retry',
    },
  };
  const current = copy[state];

  return (
    <div className={`maya-preview-status maya-preview-status--${state}`} role={state === 'unavailable' ? 'alert' : 'status'}>
      <div>
        <p>{current.title}</p>
        <span>{current.body}</span>
      </div>
      <button type="button" disabled={state === 'loading'}>
        {current.action}
      </button>
    </div>
  );
}

function getSnippet({
  example,
  state,
  density,
  tone,
  attachments,
  activeRoute,
}: {
  example: PlaygroundExample;
  state: PlaygroundState;
  density: PlaygroundDensity;
  tone: PlaygroundTone;
  attachments: boolean;
  activeRoute: string;
}): string {
  if (example === 'composer') {
    return [
      '<Composer',
      `  density="${density}"`,
      `  status="${state}"`,
      `  accent="${tone}"`,
      `  attachments={${attachments}}`,
      '  onSubmit={hostActions.sendMessage}',
      '/>',
    ].join('\n');
  }

  if (example === 'routes') {
    return [
      '<RouteList',
      `  density="${density}"`,
      `  activeRoute="${activeRoute}"`,
      `  workspaceStatus="${state}"`,
      '  routes={workspaceRoutes}',
      '/>',
    ].join('\n');
  }

  return [
    '<WorkspaceStatus',
    `  level="${state}"`,
    `  density="${density}"`,
    `  accent="${tone}"`,
    '  onRetry={hostActions.retryWorkspace}',
    '/>',
  ].join('\n');
}
