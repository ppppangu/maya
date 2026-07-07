import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';
import { AuthEntry } from '@maya/assistant-ui/auth';
import { Composer, type ComposerProps } from '@maya/assistant-ui/composer';
import { Dialog } from '@maya/assistant-ui/dialog';
import { Menu } from '@maya/assistant-ui/menu';
import { RouteList } from '@maya/assistant-ui/route-list';
import { createReactRenderRuntime, type ReactRenderProps } from '@maya/assistant-ui/render-runtime';
import {
  workspaceHrefForRoute,
  workspaceLabelForRoute,
  workspacePrimaryRoutes,
  workspaceProductRoutes,
  workspaceRouteEnabledByCapabilities,
  type WorkspaceRoute,
} from '@maya/assistant-ui/routes';
import { AssistantSharedChatPage } from '@maya/assistant-ui/share';
import { SettingsDialog, type SettingsSection } from '@maya/assistant-ui/settings-dialog';
import { tokenManifest, assistantUiColorThemes } from '@maya/assistant-ui/tokens';
import { Transcript } from '@maya/assistant-ui/transcript';
import { AssistantWorkspace } from '@maya/assistant-ui/workspace';
import { createClaudeBuiltinRouteRenderPack } from '@maya/claude-workspace';
import { dataLabModuleFixtures } from '@maya/data-lab-module/fixtures';
import { createDataLabRenderPack } from '@maya/data-lab-module/render-pack';
import '@maya/assistant-ui/styles.css';
import {
  authEntryProps,
  baseMessages,
  composerProps,
  createSettingsDialogProps,
  createWorkspaceProps,
  dialogProps,
  longRouteItems,
  menuProps,
  messageStateMessages,
  revokedSharedChatPageProps,
  routeListProps,
  sharedChatPageProps,
  transcriptProps,
} from '../../../../../projects/claude-ui/stories/storyData';
import assistantUiSurfaceRegistry from '../../../../../projects/claude-ui/docs/public-surface-registry.json';

type DocsEntrySection = 'components' | 'helpers' | 'tokens' | 'assets' | 'metadata';
type DocsEntryKind = 'component' | 'composition' | 'helper' | 'token' | 'asset' | 'metadata';

interface DocsEntry {
  specifier: string;
  slug: string;
  kind: DocsEntryKind;
  section: DocsEntrySection;
  status: string;
  label: string;
  title: string;
  summary: string;
  install: string;
  importCode: string;
  cssEntries: readonly string[];
  usageSnippet: string;
  stories: readonly string[];
  states: readonly { label: string; story: string }[];
  anatomy: readonly string[];
  accessibility: readonly string[];
  keyboard: readonly string[];
  controlledBoundary: readonly string[];
  hostResponsibilities: readonly string[];
  whenNotToUse: readonly string[];
  implementationBasis: readonly string[];
  responsibilities: readonly string[];
}

const docsEntries: DocsEntry[] = (assistantUiSurfaceRegistry as readonly Omit<DocsEntry, 'label' | 'responsibilities'>[]).map((item) => ({
  ...item,
  label: item.title,
  responsibilities: item.hostResponsibilities,
}));

const docsEntryBySpecifier = new Map(docsEntries.map((item) => [item.specifier, item]));
const componentSpecifiers = docsEntries.filter((item) => item.section === 'components').map((item) => item.specifier);
const helperSpecifiers = docsEntries.filter((item) => item.section === 'helpers').map((item) => item.specifier);
const assetSpecifiers = docsEntries.filter((item) => item.section === 'assets').map((item) => item.specifier);

const settingsSections: SettingsSection[] = [
  'general',
  'account',
  'privacy',
  'developer',
  'billing',
  'capabilities',
  'usage',
  'skills',
  'connectors',
  'plugins',
  'experience',
];

const routeOptions: WorkspaceRoute[] = ['new', 'chats', 'projects', 'artifacts', 'customize', 'code', 'design'];

export default function ComponentReference({ specifier }: { specifier: string }) {
  const entryDetails = docsEntryBySpecifier.get(specifier);

  if (!entryDetails) {
    return (
      <section className="maya-docs-callout maya-docs-callout--danger">
        <strong>Missing docs playground entry</strong>
        <span>{specifier}</span>
      </section>
    );
  }

  return (
    <article className="maya-component-reference" data-specifier={specifier}>
      <ReferenceHeader entry={entryDetails} />
      <ReferenceQuickstart entry={entryDetails} />
      <section className="maya-reference-section" aria-labelledby={`${entryDetails.slug}-preview`}>
        <div className="maya-section-heading">
          <p className="maya-eyebrow">Preview</p>
          <h2 id={`${entryDetails.slug}-preview`}>Preview</h2>
        </div>
        <PlaygroundFrame entry={entryDetails}>
          <PreviewForSpecifier specifier={specifier} />
        </PlaygroundFrame>
      </section>
      <ReferenceDetails entry={entryDetails} />
    </article>
  );
}

export function ComponentsIndex() {
  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Assistant UI</p>
        <h2>Every public entry has an executable docs surface</h2>
      </div>
      <div className="maya-docs-entry-grid">
        {componentSpecifiers.map((specifier) => {
          const item = docsEntryBySpecifier.get(specifier)!;
          return <EntryCard key={specifier} entry={item} />;
        })}
      </div>
      <CoverageMatrix />
    </section>
  );
}

export function PatternsIndex() {
  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Patterns</p>
        <h2>Compose primitives into durable product states</h2>
      </div>
      <div className="maya-pattern-grid">
        <PatternCard title="Assistant interaction" specifiers={['@maya/assistant-ui/composer', '@maya/assistant-ui/transcript']} summary="Draft, stream, tool activity, citation, retry, and read-only transcript states." />
        <PatternCard title="Workspace durability" specifiers={['@maya/assistant-ui/workspace', '@maya/assistant-ui/route-list', '@maya/assistant-ui/settings-dialog']} summary="Empty, loading, degraded, error, long-list, settings, contrast, and mobile states." />
        <PatternCard title="Composition rendering" specifiers={['@maya/assistant-ui/render-runtime', '@maya/assistant-ui/routes', '@maya/assistant-ui/workspace']} summary="Route handles, scoped render packs, fallback diagnostics, and host-owned recovery UI." />
        <PatternCard title="Theming contract" specifiers={['@maya/assistant-ui/tokens', '@maya/assistant-ui/styles.css', '@maya/assistant-ui/tokens.css']} summary="Semantic tokens, CSS variable scope, public asset choice, and host overrides." />
      </div>
    </section>
  );
}

export function CompositionGuide() {
  const [mode, setMode] = useState<'ready' | 'needsConfiguration'>('ready');
  const fixture = mode === 'ready' ? dataLabModuleFixtures.readySingle : dataLabModuleFixtures.needsConfiguration;
  const runtimeState = useMemo(() => {
    const controller = {
      instanceId: fixture.module.instanceId,
      label: fixture.module.label,
      connection: {
        apiKeyConfigured: mode === 'ready',
        baseUrlLabel: mode === 'ready' ? 'Production warehouse' : 'Host configuration required',
        health: mode === 'ready' ? 'ready' : 'offline',
      },
      metrics: {
        datasetCount: mode === 'ready' ? 14 : 0,
        lastRefreshLabel: mode === 'ready' ? '2 minutes ago' : 'Not connected',
      },
      actions: {},
    } as const;
    const renderPacks = [
      createClaudeBuiltinRouteRenderPack({ routeSurface: ClaudeRoutePreview }),
      createDataLabRenderPack({
        instanceId: fixture.module.instanceId,
        controller,
      }),
    ];
    const renderRuntime = createReactRenderRuntime({ packs: renderPacks });
    const moduleRoutes = fixture.module.contributions.routes ?? [];
    const diagnostics = renderRuntime.diagnostics();
    const requiredHandles = moduleRoutes.map((route) => route.renderHandle);

    return {
      ok: diagnostics.length === 0,
      compositionRoutes: renderPacks.reduce((count, pack) => count + pack.providers.length, 0),
      moduleRoutes,
      requiredHandles,
    };
  }, [fixture, mode]);

  const moduleRoutes = runtimeState.moduleRoutes;

  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Composition chain</p>
        <h2>From module contract to rendered route</h2>
      </div>
      <PlaygroundFrame
        entry={{
          ...docsEntryBySpecifier.get('@maya/assistant-ui/render-runtime')!,
          label: 'Workspace composition runtime',
          summary: 'Toggle module runtime state and inspect the real composition and render coverage objects.',
        }}
      >
        <div className="maya-composition-playground">
          <div className="maya-docs-controls" aria-label="Composition runtime controls">
            <SegmentedControl
              label="Runtime state"
              options={[
                ['ready', 'Ready'],
                ['needsConfiguration', 'Needs config'],
              ]}
              value={mode}
              onChange={(value) => setMode(value as typeof mode)}
            />
          </div>
          <div className="maya-composition-chain" aria-label="Workspace composition chain" tabIndex={0}>
            {['assistant-composition', 'claude-workspace', 'assistant-ui/render-runtime', 'data-lab-module', 'host route outlet'].map((label, index) => (
              <div className="maya-composition-node" key={label}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{label}</strong>
              </div>
            ))}
          </div>
          <div className="maya-runtime-summary">
            <SummaryStat label="runtime ok" value={runtimeState.ok ? 'yes' : 'diagnostic'} />
            <SummaryStat label="render providers" value={String(runtimeState.compositionRoutes)} />
            <SummaryStat label="module routes" value={String(moduleRoutes.length)} />
            <SummaryStat label="required handles" value={String(runtimeState.requiredHandles.length)} />
          </div>
          <div className="maya-docs-matrix">
            {moduleRoutes.map((route) => ({
              key: `${fixture.module.instanceId}:routes/${route.id}`,
              label: route.label,
              effectivePath: route.path,
              renderHandle: route.renderHandle,
            })).map((route) => (
              <div className="maya-docs-matrix-row" key={route.key}>
                <span>{route.label}</span>
                <span>{route.effectivePath}</span>
                <span>{route.renderHandle.id}</span>
              </div>
            ))}
          </div>
        </div>
      </PlaygroundFrame>
    </section>
  );
}

export function TokensGuide() {
  const [category, setCategory] = useState<'color' | 'radius' | 'shadow' | 'font' | 'sidebar'>('color');
  const tokensForCategory = tokenManifest.filter((token) => token.category === category).slice(0, 18);

  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Tokens and assets</p>
        <h2>Inspect the public theme protocol</h2>
      </div>
      <PlaygroundFrame entry={docsEntryBySpecifier.get('@maya/assistant-ui/tokens')!}>
        <div className="maya-token-playground">
          <div className="maya-docs-controls" aria-label="Token category controls">
            <SegmentedControl
              label="Category"
              options={[
                ['color', 'Color'],
                ['radius', 'Radius'],
                ['shadow', 'Shadow'],
                ['font', 'Font'],
                ['sidebar', 'Sidebar'],
              ]}
              value={category}
              onChange={(value) => setCategory(value as typeof category)}
            />
          </div>
          <div className="maya-theme-list" aria-label="Color theme axes">
            {assistantUiColorThemes.map((theme) => (
              <span key={theme}>{theme}</span>
            ))}
          </div>
          <div className="maya-token-grid">
            {tokensForCategory.map((token) => (
              <div className="maya-token-row" key={token.cssVar}>
                <span>{token.cssVar}</span>
                <strong>{token.cssProperty}</strong>
                <em>{token.changeLevel}</em>
              </div>
            ))}
          </div>
        </div>
      </PlaygroundFrame>
      <AssetMatrix />
    </section>
  );
}

function ReferenceHeader({ entry }: { entry: DocsEntry }) {
  return (
    <header className="maya-reference-header">
      <p className="maya-eyebrow">{entry.section}</p>
      <h2>Overview</h2>
      <p>{entry.summary}</p>
      <div className="maya-reference-badges" aria-label="Surface metadata">
        <code>{entry.specifier}</code>
        <span>{entry.kind}</span>
        <span>{entry.status}</span>
      </div>
    </header>
  );
}

function ReferenceQuickstart({ entry }: { entry: DocsEntry }) {
  const cssImports = entry.cssEntries.length
    ? entry.cssEntries.map((specifier) => `import '${specifier}';`).join('\n')
    : 'No CSS import is required for this helper entry.';

  return (
    <section className="maya-reference-grid" aria-label={`${entry.title} setup`}>
      <ReferencePanel title="Install">
        <CodePanel label="Package manager">{entry.install}</CodePanel>
      </ReferencePanel>
      <ReferencePanel title="Import">
        <CodePanel label="TypeScript">{entry.importCode}</CodePanel>
      </ReferencePanel>
      <ReferencePanel title="Usage">
        <CodePanel label="Example">{entry.usageSnippet}</CodePanel>
      </ReferencePanel>
      <ReferencePanel title="Styles">
        <CodePanel label="CSS">{cssImports}</CodePanel>
      </ReferencePanel>
    </section>
  );
}

function PlaygroundFrame({ children, entry }: { children: ReactNode; entry: DocsEntry }) {
  return (
    <section className="maya-real-playground" aria-label={`${entry.label} playground`}>
      <div className="maya-real-playground-preview aui-root">{children}</div>
      <aside className="maya-real-playground-aside">
        <div>
          <span className="maya-docs-kicker">API status</span>
          <p>{entry.status} {entry.kind} surface backed by the public export map and Storybook coverage.</p>
        </div>
        <div>
          <span className="maya-docs-kicker">Host owns</span>
          <ul>
            {entry.hostResponsibilities.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </aside>
    </section>
  );
}

function ReferenceDetails({ entry }: { entry: DocsEntry }) {
  return (
    <section className="maya-reference-details" aria-label={`${entry.title} contract details`}>
      <ReferencePanel title="Anatomy">
        <ReferenceList items={entry.anatomy} />
      </ReferencePanel>
      <ReferencePanel title="API Status">
        <p>
          {entry.title} is a {entry.status} {entry.kind} entry. API details are generated from package exports in a later
          reference pass; this page is the supported docs surface until that generator lands.
        </p>
        <ReferenceList items={entry.implementationBasis} />
      </ReferencePanel>
      <ReferencePanel title="States">
        <div className="maya-state-list">
          {entry.states.map((state) => (
            <span key={`${state.story}:${state.label}`}>{state.label}</span>
          ))}
        </div>
      </ReferencePanel>
      <ReferencePanel title="Accessibility / Keyboard">
        <ReferenceList items={[...entry.accessibility, ...entry.keyboard]} />
      </ReferencePanel>
      <ReferencePanel title="Host Owns">
        <ReferenceList items={[...entry.hostResponsibilities, ...entry.controlledBoundary]} />
      </ReferencePanel>
      <ReferencePanel title="When Not To Use">
        <ReferenceList items={entry.whenNotToUse} />
      </ReferencePanel>
    </section>
  );
}

function ReferencePanel({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="maya-reference-panel">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function ReferenceList({ items }: { items: readonly string[] }) {
  return (
    <ul className="maya-reference-list">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

function CodePanel({ children, label }: { children: string; label: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="maya-playground-code">
      <div className="maya-playground-code-header">
        <span>{label}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(children);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre tabIndex={0}><code>{children}</code></pre>
    </div>
  );
}

function PreviewForSpecifier({ specifier }: { specifier: string }) {
  if (specifier === '@maya/assistant-ui') return <RootPreview />;
  if (specifier === '@maya/assistant-ui/auth') return <AuthPreview />;
  if (specifier === '@maya/assistant-ui/composer') return <ComposerPreview />;
  if (specifier === '@maya/assistant-ui/transcript') return <TranscriptPreview />;
  if (specifier === '@maya/assistant-ui/dialog') return <DialogPreview />;
  if (specifier === '@maya/assistant-ui/menu') return <MenuPreview />;
  if (specifier === '@maya/assistant-ui/route-list') return <RouteListPreview />;
  if (specifier === '@maya/assistant-ui/settings-dialog') return <SettingsDialogPreview />;
  if (specifier === '@maya/assistant-ui/share') return <SharePreview />;
  if (specifier === '@maya/assistant-ui/workspace') return <WorkspacePreview />;
  if (specifier === '@maya/assistant-ui/routes') return <RoutesPreview />;
  if (specifier === '@maya/assistant-ui/render-runtime') return <RenderRuntimePreview />;
  if (specifier === '@maya/assistant-ui/tokens') return <TokenManifestPreview />;
  if (assetSpecifiers.includes(specifier)) return <AssetPreview specifier={specifier} />;
  if (specifier === '@maya/assistant-ui/package.json') return <PackageMetadataPreview />;
  return null;
}

function RootPreview() {
  return (
    <div className="maya-root-preview">
      <div className="maya-docs-matrix">
        {[...componentSpecifiers, ...helperSpecifiers].map((specifier) => {
          const item = docsEntryBySpecifier.get(specifier)!;
          return (
            <a className="maya-docs-matrix-row" href={`/components/${item.slug}`} key={specifier}>
              <span>{item.label}</span>
              <span>{item.section}</span>
              <span>{specifier}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function AuthPreview() {
  const [email, setEmail] = useState(authEntryProps.email);

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--auth">
      <AuthEntry {...authEntryProps} email={email} onEmailChange={setEmail} />
    </div>
  );
}

function ComposerPreview() {
  const [value, setValue] = useState(composerProps.value);
  const [disabled, setDisabled] = useState(false);
  const [variant, setVariant] = useState<ComposerProps['variant']>('chat');

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-docs-controls" aria-label="Composer controls">
        <SegmentedControl
          label="Variant"
          options={[
            ['chat', 'Chat'],
            ['project', 'Project'],
          ]}
          value={variant ?? 'chat'}
          onChange={(next) => setVariant(next as ComposerProps['variant'])}
        />
        <label className="maya-docs-toggle">
          <input type="checkbox" checked={disabled} onChange={(event) => setDisabled(event.target.checked)} />
          Disabled
        </label>
      </div>
      <Composer
        {...composerProps}
        disabled={disabled}
        placeholder={variant === 'project' ? 'Ask about this project' : composerProps.placeholder}
        value={value}
        variant={variant}
        onChange={setValue}
      />
    </div>
  );
}

function TranscriptPreview() {
  const [mode, setMode] = useState<'complete' | 'streaming' | 'empty' | 'readOnly'>('complete');
  const messages = mode === 'empty' ? [] : mode === 'streaming' ? messageStateMessages : baseMessages;

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--tall">
      <div className="maya-docs-controls" aria-label="Transcript controls">
        <SegmentedControl
          label="Transcript state"
          options={[
            ['complete', 'Complete'],
            ['streaming', 'Streaming'],
            ['empty', 'Empty'],
            ['readOnly', 'Read only'],
          ]}
          value={mode}
          onChange={(next) => setMode(next as typeof mode)}
        />
      </div>
      <Transcript {...transcriptProps} messages={messages} readOnly={mode === 'readOnly'} />
    </div>
  );
}

function DialogPreview() {
  const [open, setOpen] = useState(true);
  const [role, setRole] = useState<'dialog' | 'alertdialog'>('dialog');

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--dialog">
      <div className="maya-docs-controls" aria-label="Dialog controls">
        <SegmentedControl
          label="Role"
          options={[
            ['dialog', 'Dialog'],
            ['alertdialog', 'Alert'],
          ]}
          value={role}
          onChange={(next) => setRole(next as typeof role)}
        />
        <button type="button" onClick={() => setOpen(true)}>Open dialog</button>
      </div>
      {open ? (
        <Dialog
          {...dialogProps}
          role={role}
          title={role === 'alertdialog' ? 'Revoke shared chat?' : dialogProps.title}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button type="button" onClick={() => setOpen(false)}>Cancel</button>
              <button type="button">Confirm</button>
            </>
          }
        />
      ) : (
        <div className="maya-empty-preview">Dialog closed. Use the button above to reopen the real component.</div>
      )}
    </div>
  );
}

function MenuPreview() {
  const [dense, setDense] = useState(false);

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--narrow">
      <div className="maya-docs-controls" aria-label="Menu controls">
        <label className="maya-docs-toggle">
          <input type="checkbox" checked={dense} onChange={(event) => setDense(event.target.checked)} />
          Dense item set
        </label>
      </div>
      <Menu {...menuProps} initialFocus={false}>
        {(dense ? ['Open', 'Pin', 'Rename', 'Move', 'Share', 'Archive', 'Delete'] : ['Rename', 'Share', 'Archive']).map((label) => (
          <button key={label} role="menuitem" type="button">
            {label}
          </button>
        ))}
      </Menu>
    </div>
  );
}

function RouteListPreview() {
  const [long, setLong] = useState(false);
  const items = long ? longRouteItems : routeListProps.items;

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-docs-controls" aria-label="RouteList controls">
        <label className="maya-docs-toggle">
          <input type="checkbox" checked={long} onChange={(event) => setLong(event.target.checked)} />
          Long list
        </label>
      </div>
      <RouteList {...routeListProps} items={items} initialVisibleItemCount={long ? 12 : undefined} visibleItemIncrement={18} />
    </div>
  );
}

function SettingsDialogPreview() {
  const [section, setSection] = useState<SettingsSection>('general');

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--dialog">
      <div className="maya-docs-controls" aria-label="Settings controls">
        <label className="maya-docs-field">
          <span>Section</span>
          <select value={section} onChange={(event) => setSection(event.target.value as SettingsSection)}>
            {settingsSections.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <SettingsDialog {...createSettingsDialogProps(section)} activeSection={section} onSectionChange={setSection} />
    </div>
  );
}

function SharePreview() {
  const [state, setState] = useState<'default' | 'loading' | 'revoked'>('default');
  const props = state === 'revoked' ? revokedSharedChatPageProps : sharedChatPageProps;

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--tall">
      <div className="maya-docs-controls" aria-label="Shared chat controls">
        <SegmentedControl
          label="Share state"
          options={[
            ['default', 'Default'],
            ['loading', 'Loading'],
            ['revoked', 'Revoked'],
          ]}
          value={state}
          onChange={(next) => setState(next as typeof state)}
        />
      </div>
      <AssistantSharedChatPage {...props} loading={state === 'loading'} />
    </div>
  );
}

function WorkspacePreview() {
  const [route, setRoute] = useState<WorkspaceRoute>('chats');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messageMode, setMessageMode] = useState<'short' | 'heavy' | 'empty'>('short');
  const messages = messageMode === 'empty' ? [] : messageMode === 'heavy' ? messageStateMessages : baseMessages;

  return (
    <div className="maya-docs-component-stage maya-docs-component-stage--workspace">
      <div className="maya-docs-controls" aria-label="Workspace controls">
        <SegmentedControl
          label="Route"
          options={routeOptions.map((item) => [item, workspaceLabelForRoute(item)] as const)}
          value={route}
          onChange={(next) => setRoute(next as WorkspaceRoute)}
        />
        <SegmentedControl
          label="Messages"
          options={[
            ['short', 'Short'],
            ['heavy', 'Heavy'],
            ['empty', 'Empty'],
          ]}
          value={messageMode}
          onChange={(next) => setMessageMode(next as typeof messageMode)}
        />
        <label className="maya-docs-toggle">
          <input type="checkbox" checked={sidebarOpen} onChange={(event) => setSidebarOpen(event.target.checked)} />
          Sidebar open
        </label>
      </div>
      <BrowserOnly fallback={<div className="maya-empty-preview">Workspace preview loads in the browser.</div>}>
        {() => (
          <AssistantWorkspace
            {...createWorkspaceProps({
              chat: {
                activeConversationId: messages.length ? 'conversation-1' : undefined,
                messages,
              },
              shell: {
                route,
                sidebarOpen,
              },
            })}
          />
        )}
      </BrowserOnly>
    </div>
  );
}

function RoutesPreview() {
  const capabilities = { artifacts: true, code: true, design: false };
  const routes = [...workspacePrimaryRoutes, ...workspaceProductRoutes];

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-docs-matrix">
        {routes.map((route) => (
          <div className="maya-docs-matrix-row" key={route}>
            <span>{workspaceLabelForRoute(route)}</span>
            <span>{workspaceHrefForRoute(route)}</span>
            <span>{workspaceRouteEnabledByCapabilities(route, capabilities) ? 'enabled' : 'capability gated'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RenderRuntimePreview() {
  const [blocked, setBlocked] = useState(false);
  const runtime = useMemo(() => {
    return createReactRenderRuntime({
      admissionPolicy: blocked
        ? {
            admit: () => ({
              status: 'block',
              reason: 'Docs toggle blocked this handle.',
            }),
          }
        : undefined,
      packs: [
        {
          renderRuntimeSchemaVersion: '0.1',
          owner: docsRuntimeOwner,
          packageId: '@maya/docs-runtime',
          controller: { label: 'Docs route renderer' },
          trustTier: 'trusted',
          providers: [
            {
              handle: docsRuntimeHandle,
              load: { kind: 'eager', component: DocsRuntimeRoute },
            },
          ],
        },
      ],
    });
  }, [blocked]);

  const composition = docsRuntimeComposition();
  const target = { contribution: composition.routes[0], context: { reason: 'route', routePath: '/docs-runtime' } } as const;
  const coverage = runtime.validateCoverage(composition as any);
  const rendered = runtime.render(target as any);

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-docs-controls" aria-label="Render runtime controls">
        <label className="maya-docs-toggle">
          <input type="checkbox" checked={blocked} onChange={(event) => setBlocked(event.target.checked)} />
          Block admission policy
        </label>
      </div>
      <div className="maya-runtime-summary">
        <SummaryStat label="coverage" value={coverage.ok ? 'covered' : 'fallback'} />
        <SummaryStat label="diagnostics" value={String(runtime.diagnostics().length)} />
        <SummaryStat label="events" value={String(runtime.events().length)} />
      </div>
      <div className="maya-rendered-route">{rendered}</div>
    </div>
  );
}

function TokenManifestPreview() {
  const colorTokens = tokenManifest.filter((token) => token.category === 'color').slice(0, 12);

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-token-grid">
        {colorTokens.map((token) => (
          <div className="maya-token-row" key={token.cssVar}>
            <span>{token.cssVar}</span>
            <strong>{token.cssProperty}</strong>
            <em>{token.changeLevel}</em>
          </div>
        ))}
      </div>
    </div>
  );
}

function AssetPreview({ specifier }: { specifier: string }) {
  const entryDetails = docsEntryBySpecifier.get(specifier)!;

  return (
    <div className="maya-docs-component-stage">
      <div className="maya-asset-preview">
        <strong>{entryDetails.label}</strong>
        <p>{entryDetails.summary}</p>
        <code>{entryDetails.importCode}</code>
      </div>
    </div>
  );
}

function PackageMetadataPreview() {
  return (
    <div className="maya-docs-component-stage">
      <div className="maya-asset-preview">
        <strong>@maya/assistant-ui/package.json</strong>
        <p>Tooling can inspect the package export map without importing private build artifacts.</p>
        <code>specifier: @maya/assistant-ui/package.json</code>
      </div>
    </div>
  );
}

function ContractGrid({ entry }: { entry: DocsEntry }) {
  return (
    <section className="maya-contract-grid" aria-label={`${entry.label} contract`}>
      <div>
        <span className="maya-docs-kicker">Use when</span>
        <p>{entry.summary}</p>
      </div>
      <div>
        <span className="maya-docs-kicker">Boundary</span>
        <p>Package renders UI and keyboard semantics; host owns state, IO, persistence, and admission policy.</p>
      </div>
      <div>
        <span className="maya-docs-kicker">Verification</span>
        <p>Covered by Storybook metadata, generated docs pages, and the docs playground coverage verifier.</p>
      </div>
    </section>
  );
}

function CoverageMatrix() {
  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Coverage</p>
        <h2>Public helper, token, asset, and metadata entries</h2>
      </div>
      <div className="maya-docs-entry-grid maya-docs-entry-grid--dense">
        {[...helperSpecifiers, '@maya/assistant-ui/tokens', ...assetSpecifiers, '@maya/assistant-ui/package.json'].map((specifier) => {
          const item = docsEntryBySpecifier.get(specifier)!;
          return <EntryCard key={specifier} entry={item} />;
        })}
      </div>
    </section>
  );
}

function AssetMatrix() {
  return (
    <section className="maya-docs-stack">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">CSS assets</p>
        <h2>Choose the smallest public stylesheet that matches the surface</h2>
      </div>
      <div className="maya-docs-matrix">
        {assetSpecifiers.map((specifier) => {
          const item = docsEntryBySpecifier.get(specifier)!;
          return (
            <a className="maya-docs-matrix-row" href={`/components/${item.slug}`} key={specifier}>
              <span>{item.label}</span>
              <span>{item.summary}</span>
              <span>{item.importCode}</span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function EntryCard({ entry }: { entry: DocsEntry }) {
  return (
    <a className="maya-docs-entry-card" href={`/components/${entry.slug}`}>
      <span>{entry.section}</span>
      <strong>{entry.label}</strong>
      <p>{entry.summary}</p>
      <code>{entry.specifier}</code>
    </a>
  );
}

function PatternCard({ specifiers, summary, title }: { title: string; summary: string; specifiers: readonly string[] }) {
  return (
    <div className="maya-pattern-card">
      <strong>{title}</strong>
      <p>{summary}</p>
      <div>
        {specifiers.map((specifier) => (
          <a href={`/components/${docsEntryBySpecifier.get(specifier)?.slug ?? ''}`} key={specifier}>
            {docsEntryBySpecifier.get(specifier)?.label ?? specifier}
          </a>
        ))}
      </div>
    </div>
  );
}

function SegmentedControl({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  options: readonly (readonly [string, string])[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="maya-docs-segments">
      <legend>{label}</legend>
      <div>
        {options.map(([optionValue, optionLabel]) => (
          <label data-active={value === optionValue} key={optionValue}>
            <input type="radio" value={optionValue} checked={value === optionValue} onChange={() => onChange(optionValue)} />
            <span>{optionLabel}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="maya-summary-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const docsRuntimeOwner = {
  ownerKind: 'builtin',
  ownerId: 'docs-runtime',
  packageId: '@maya/docs-runtime',
} as const;

const docsRuntimeHandle = {
  renderHandleVersion: '0.1',
  kind: 'route',
  id: 'docs.runtime.route',
} as const;

function docsRuntimeComposition() {
  const route = {
    key: 'docs-runtime:routes/home',
    kind: 'routes',
    owner: docsRuntimeOwner,
    localId: 'home',
    label: 'Docs runtime route',
    policyIds: [],
    declaredPath: '/docs-runtime',
    effectivePath: '/docs-runtime',
    renderHandle: docsRuntimeHandle,
  };

  return {
    compositionSchemaVersion: '0.1',
    policySchemaVersion: '0.1',
    owners: [docsRuntimeOwner],
    modules: [],
    routes: [route],
    sidebarItems: [],
    configurationSurfaces: [],
    integrationSurfaces: [],
    messageRenderers: [],
    messageAppenders: [],
    toolRenderers: [],
    activityRenderers: [],
    fallbackSurfaces: [],
    rendererClaims: [],
    requiredRenderHandles: [{
      owner: docsRuntimeOwner,
      handle: docsRuntimeHandle,
      usedBy: [route.key],
    }],
    appliedPolicy: [],
    diagnostics: [],
  };
}

function DocsRuntimeRoute({ controller, contributionKey }: ReactRenderProps<{ label: string }>) {
  return (
    <section className="maya-runtime-route">
      <span>resolved route</span>
      <h3>{controller.label}</h3>
      <p>{contributionKey}</p>
    </section>
  );
}

function ClaudeRoutePreview({ controller, contribution }: ReactRenderProps<{ surface: string }>) {
  return (
    <section className="maya-runtime-route">
      <span>{controller.surface}</span>
      <h3>{contribution.label}</h3>
      <p>Rendered by the Claude built-in route render pack.</p>
    </section>
  );
}
