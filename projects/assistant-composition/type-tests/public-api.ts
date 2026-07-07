import type {
  AppliedCompositionPolicyGraph,
  CanonicalContributionKeyParts,
  ComposeWorkspaceInput,
  ComposeWorkspaceResult,
  CompositionPolicy,
  CompositionPolicyApplicationResult,
  CompositionPolicyGraph,
  CompositionPolicyValidationResult,
  ModuleContract,
  ModuleRuntimeStatus,
  RenderHandle,
  RendererClaimKind,
  RendererClaimParts,
  ResolvedModuleInstance,
  SupportedCompositionVersions,
  WorkspaceComposition,
  WorkspaceNamespaceValidationInput,
  WorkspaceNamespaceValidationResult,
} from '@maya/assistant-composition';
import {
  applyCompositionPolicy,
  composeWorkspace,
  formatCanonicalContributionKey,
  isValidBuiltinOwnerId,
  isValidInstanceId,
  isValidLocalId,
  isValidRendererClaim,
  isValidRoutePath,
  parseCanonicalContributionKey,
  parseRendererClaim,
  validateCompositionPolicy,
  validateWorkspaceNamespace,
} from '@maya/assistant-composition';

const runtimeStatuses = [
  'ready',
  'readOnly',
  'needsConfiguration',
  'unauthorized',
  'disabled',
  'error',
] satisfies readonly ModuleRuntimeStatus[];

const customPageHandle = {
  renderHandleVersion: '0.1',
  kind: 'route',
  id: 'data-lab.home',
  data: {
    title: 'Data Lab',
    flags: ['query', 'artifacts'],
    layout: {
      density: 'compact',
      readonly: false,
    },
  },
} satisfies RenderHandle;

const configurationHandle = {
  renderHandleVersion: '0.1',
  kind: 'configuration-surface',
  id: 'data-lab.connection',
} satisfies RenderHandle;

const integrationHandle = {
  renderHandleVersion: '0.1',
  kind: 'integration-surface',
  id: 'data-lab.summary',
} satisfies RenderHandle;

const messageRendererHandle = {
  renderHandleVersion: '0.1',
  kind: 'message-renderer',
  id: 'data-lab.message',
} satisfies RenderHandle;

const messageAppenderHandle = {
  renderHandleVersion: '0.1',
  kind: 'message-appender',
  id: 'data-lab.append',
} satisfies RenderHandle;

const toolRendererHandle = {
  renderHandleVersion: '0.1',
  kind: 'tool-renderer',
  id: 'data-lab.query-card',
} satisfies RenderHandle;

const activityRendererHandle = {
  renderHandleVersion: '0.1',
  kind: 'activity-renderer',
  id: 'data-lab.query-started',
} satisfies RenderHandle;

const fallbackHandle = {
  renderHandleVersion: '0.1',
  kind: 'fallback-surface',
  id: 'data-lab.needs-configuration',
} satisfies RenderHandle;

const dataLabContract = {
  capabilities: {
    required: [{ id: 'data-lab.query', label: 'Data Lab query', description: 'Query host-owned datasets.' }],
    optional: [{ id: 'workspace.artifacts' }],
  },
  grants: {
    required: [{ id: 'data-lab.read' }],
    optional: [{ id: 'workspace.artifacts' }],
  },
  permissions: [{ id: 'data-lab.read', scope: 'data-lab:read' }],
  configuration: [{ id: 'base-url', kind: 'base-url', secret: false }],
  hostStorage: [{ id: 'cache', owner: 'host', durability: 'persistent' }],
  runtime: { supports: runtimeStatuses },
  fallback: {
    needsConfiguration: 'Configure Data Lab before use.',
    unauthorized: 'Data Lab is unavailable for this user.',
    readOnly: 'Data Lab is available in read-only mode.',
    disabled: 'Data Lab is disabled by host policy.',
    error: 'Data Lab is temporarily unavailable.',
  },
} satisfies ModuleContract;

const resolvedDataLabModule = {
  packageId: '@maya/data-lab-module',
  packageVersion: '0.1.0',
  moduleApiVersion: '0.1',
  instanceId: 'data-lab-prod',
  runtime: {
    instanceId: 'data-lab-prod',
    status: 'ready',
    grants: ['data-lab.query', 'workspace.artifacts'],
    missing: [],
    actions: [],
  },
  contributions: {
    routes: [{ id: 'home', path: '/data-lab', renderHandle: customPageHandle }],
    sidebarItems: [{ id: 'nav', label: 'Data Lab', routeKey: 'data-lab-prod:routes/home' }],
    configurationSurfaces: [{ id: 'connection', purpose: 'connection', renderHandle: configurationHandle }],
    integrationSurfaces: [{ id: 'summary', purpose: 'customize-card', renderHandle: integrationHandle }],
    messageRenderers: [{ id: 'message', claim: 'message:data-lab.result', renderHandle: messageRendererHandle }],
    messageAppenders: [{ id: 'append', targetMessageType: 'assistant', position: 'after', renderHandle: messageAppenderHandle }],
    toolRenderers: [{ id: 'query-tool', claim: 'tool:data_lab.query', renderHandle: toolRendererHandle }],
    activityRenderers: [{ id: 'activity', claim: 'activity:data-lab.query.started', renderHandle: activityRendererHandle }],
    fallbackSurfaces: [{ id: 'fallback', status: 'needsConfiguration', renderHandle: fallbackHandle }],
  },
} satisfies ResolvedModuleInstance;

const explicitPolicy = {
  policySchemaVersion: '0.1',
  operations: [
    { id: 'hide-default-lab', kind: 'hide', target: 'builtin-claude-lab:routes/lab' },
    { id: 'move-chat-last', kind: 'reorder', target: 'builtin-claude-chat:routes/chat', position: 'last' },
    {
      id: 'move-data-lab-after-chat',
      kind: 'reorder',
      target: 'data-lab-prod:routes/home',
      position: 'after',
      anchor: 'builtin-claude-chat:routes/chat',
    },
    { id: 'alias-data-lab', kind: 'pathAlias', target: 'data-lab-prod:routes/home', path: '/lab' },
    {
      id: 'claim-data-lab-message',
      kind: 'rendererOverride',
      claim: 'message:data-lab.result',
      use: 'data-lab-prod:message-renderers/message',
    },
    {
      id: 'replace-lab-route',
      kind: 'replace',
      target: 'builtin-claude-lab:routes/lab',
      replacement: 'data-lab-prod:routes/home',
    },
  ],
} satisfies CompositionPolicy;

const policyGraph = {
  contributions: [
    {
      key: 'data-lab-prod:routes/home',
      kind: 'routes',
      owner: { ownerKind: 'module', ownerId: 'data-lab-prod', packageId: '@maya/data-lab-module' },
      localId: 'home',
      active: true,
      declaredPath: '/data-lab',
      renderHandle: customPageHandle,
    },
    {
      key: 'data-lab-prod:tool-renderers/query-tool',
      kind: 'tool-renderers',
      owner: { ownerKind: 'module', ownerId: 'data-lab-prod', packageId: '@maya/data-lab-module' },
      localId: 'query-tool',
      active: true,
      rendererClaim: 'tool:data_lab.query',
      renderHandle: toolRendererHandle,
    },
  ],
  references: [],
} satisfies CompositionPolicyGraph;

const policyValidationResult = validateCompositionPolicy({
  graph: policyGraph,
  policy: explicitPolicy,
}) satisfies CompositionPolicyValidationResult;

const policyApplicationResult = applyCompositionPolicy({
  graph: policyGraph,
  policy: {
    policySchemaVersion: '0.1',
    operations: [{ id: 'alias-data-lab', kind: 'pathAlias', target: 'data-lab-prod:routes/home', path: '/lab' }],
  },
}) satisfies CompositionPolicyApplicationResult;

const appliedPolicyGraph = policyApplicationResult.graph satisfies AppliedCompositionPolicyGraph | null;

const supportedCompositionVersions = {
  compositionSchemaVersions: ['0.1'],
  moduleApiVersions: ['0.1'],
  renderHandleVersions: ['0.1'],
  policySchemaVersions: ['0.1'],
} satisfies SupportedCompositionVersions;

const composeWorkspaceInput = {
  builtins: [],
  modules: [resolvedDataLabModule],
  policy: {
    policySchemaVersion: '0.1',
    operations: [],
  },
  supportedVersions: supportedCompositionVersions,
} satisfies ComposeWorkspaceInput;

const composeWorkspaceResult = composeWorkspace(composeWorkspaceInput) satisfies ComposeWorkspaceResult;

const emptyComposition = {
  compositionSchemaVersion: '0.1',
  policySchemaVersion: '0.1',
  owners: [],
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
  requiredRenderHandles: [],
  appliedPolicy: [],
  diagnostics: [],
} satisfies WorkspaceComposition;

const canonicalKeyParts = {
  ownerId: 'data-lab-prod',
  contributionKind: 'routes',
  localId: 'home',
} satisfies CanonicalContributionKeyParts;

const rendererClaimParts = {
  kind: 'tool',
  value: 'data_lab.query',
} satisfies RendererClaimParts;

const rendererClaimKinds = ['message', 'tool', 'activity'] satisfies readonly RendererClaimKind[];

const namespaceValidationInput = {
  builtins: [],
  modules: [resolvedDataLabModule],
} satisfies WorkspaceNamespaceValidationInput;

const namespaceValidationResult = validateWorkspaceNamespace(namespaceValidationInput) satisfies WorkspaceNamespaceValidationResult;

const formattedCanonicalKey = formatCanonicalContributionKey(canonicalKeyParts);
const parsedCanonicalKey = parseCanonicalContributionKey(formattedCanonicalKey);
const parsedRendererClaim = parseRendererClaim('tool:data_lab.query');
const namespaceChecks = [
  isValidInstanceId('data-lab-prod'),
  isValidBuiltinOwnerId('builtin-claude-chat'),
  isValidLocalId('tool.query-result'),
  isValidRoutePath('/data-lab/runs'),
  isValidRendererClaim('tool:data_lab.query'),
] satisfies readonly boolean[];

void runtimeStatuses;
void dataLabContract;
void resolvedDataLabModule;
void explicitPolicy;
void policyGraph;
void policyValidationResult;
void policyApplicationResult;
void appliedPolicyGraph;
void supportedCompositionVersions;
void composeWorkspaceInput;
void composeWorkspaceResult;
void emptyComposition;
void rendererClaimParts;
void rendererClaimKinds;
void namespaceValidationResult;
void parsedCanonicalKey;
void parsedRendererClaim;
void namespaceChecks;

// @ts-expect-error Runtime status uses the v0 camelCase literal.
const invalidStatus: ModuleRuntimeStatus = 'read-only';

const executableHandleData: RenderHandle = {
  renderHandleVersion: '0.1',
  kind: 'module.page',
  id: 'bad',
  // @ts-expect-error Render handle payloads are JSON data, not executable callbacks.
  data: { create: () => 'component' },
};

const executableHandleTopLevel: RenderHandle = {
  renderHandleVersion: '0.1',
  kind: 'module.page',
  id: 'bad',
  // @ts-expect-error Render handles are opaque data and cannot carry UI components.
  component: 'DataLabPage',
};

// @ts-expect-error Only v0 renderer claim kinds are valid.
const invalidRendererClaimKind: RendererClaimKind = 'default';
