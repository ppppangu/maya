export type AssistantUiStoryKind = 'component' | 'composition' | 'helper' | 'token' | 'asset' | 'metadata';
export type AssistantUiStoryGate = 'docs' | 'visual' | 'a11y' | 'interaction' | 'bundle' | 'render' | 'playground';

export interface AssistantUiStoryState {
  label: string;
  story: string;
}

export interface AssistantUiStoryCoverage {
  specifier: string;
  kind: AssistantUiStoryKind;
  owner: string;
  status: 'preview' | 'stable' | 'deprecated' | 'removed' | 'internal-contract';
  introducedIn: string;
  releaseImpact: 'patch' | 'minor' | 'major' | 'none';
  replacement: string | null;
  deprecatedSince: string | null;
  removalTarget: string | null;
  docsStory: string;
  storyFile: string;
  stories: string[];
  states: AssistantUiStoryState[];
  gates: AssistantUiStoryGate[];
  usage: string;
  hostResponsibilities: string[];
  anatomy: string[];
  accessibilityContract: string[];
  keyboardFocusContract: string[];
  controlledBoundary: string[];
  whenNotToUse: string[];
}

export interface AssistantUiScenarioGroup {
  id: string;
  title: string;
  purpose: string;
  stories: string[];
  gates: AssistantUiStoryGate[];
}

export const canonicalAssistantUiDocsPath = '.docs/packages/assistant-ui.md';

const stableLifecycle = {
  deprecatedSince: null,
  introducedIn: '0.1.0',
  releaseImpact: 'minor',
  removalTarget: null,
  replacement: null,
  status: 'stable',
} satisfies Pick<
  AssistantUiStoryCoverage,
  'deprecatedSince' | 'introducedIn' | 'releaseImpact' | 'removalTarget' | 'replacement' | 'status'
>;

const state = (label: string, story: string): AssistantUiStoryState => ({ label, story });

const entryContracts = {
  root: {
    anatomy: ['Root export barrel', 'AssistantWorkspace', 'AuthEntry', 'AssistantSharedChatPage', 'Grouped controller types'],
    accessibilityContract: ['Delegates accessible semantics to the exported workspace, auth, and shared-chat surfaces.'],
    keyboardFocusContract: ['Composed root exports preserve each subentry focus contract without adding wrapper focus stops.'],
    controlledBoundary: ['Host owns controller state, protocol mapping, backend IO, persistence, and CSS import placement.'],
    whenNotToUse: ['Do not import the root entry for lightweight primitive-only bundles; use the exact subentry instead.'],
  },
  auth: {
    anatomy: ['AuthEntry root', 'Email field', 'Primary submit action', 'Provider actions', 'Legal/help copy slots'],
    accessibilityContract: ['Labels the email input and exposes provider actions as named buttons.'],
    keyboardFocusContract: ['Tab order follows email input, submit action, provider actions, then secondary links.'],
    controlledBoundary: ['Host owns email value, submit lifecycle, provider redirect callbacks, and validation messages.'],
    whenNotToUse: ['Do not use for embedded account switching or workspace settings sign-out flows.'],
  },
  composer: {
    anatomy: ['Composer root', 'Draft editor', 'Attachment rail', 'Model/project context', 'Submit and stop actions'],
    accessibilityContract: ['Communicates disabled, sending, upload, and error states through named controls and live text.'],
    keyboardFocusContract: ['Text entry remains stable while attachments, send, and stop controls are keyboard reachable.'],
    controlledBoundary: ['Host owns draft persistence, attachment upload state, send callbacks, and stream cancellation.'],
    whenNotToUse: ['Do not use when the full workspace already owns chat composition through grouped controllers.'],
  },
  transcript: {
    anatomy: ['Transcript root', 'Message list', 'Message item', 'Tool/citation rows', 'Artifact/code blocks'],
    accessibilityContract: ['Preserves message semantics, action labels, read-only shared state, and safe rendered content boundaries.'],
    keyboardFocusContract: ['Interactive message actions and code controls are reachable without moving focus during streaming updates.'],
    controlledBoundary: ['Host owns message ids, content safety, streaming cadence, retry callbacks, and optional Mermaid installation.'],
    whenNotToUse: ['Do not use for editable conversation history or host-private message schemas that are not mapped first.'],
  },
  dialog: {
    anatomy: ['Dialog root', 'Overlay', 'Content', 'Title', 'Description', 'Close/action controls'],
    accessibilityContract: ['Provides modal semantics, title wiring, inert background behavior, and close affordances.'],
    keyboardFocusContract: ['Traps focus, chooses initial focus, closes on Escape, and restores focus to the trigger.'],
    controlledBoundary: ['Host owns open state, title content, action callbacks, and destructive confirmation semantics.'],
    whenNotToUse: ['Do not use for non-modal popovers, menus, or inline disclosure panels.'],
  },
  menu: {
    anatomy: ['Menu root', 'Trigger', 'Content', 'Menu item', 'Disabled item', 'Danger item'],
    accessibilityContract: ['Provides menu roles, named items, disabled item state, and visible focus styling.'],
    keyboardFocusContract: ['Supports roving focus, arrow-key movement, activation, Escape close, and focus restore.'],
    controlledBoundary: ['Host owns item identity, item labels, disabled truth, action handlers, and placement policy.'],
    whenNotToUse: ['Do not use for persistent navigation, command palettes, or complex forms.'],
  },
  routeList: {
    anatomy: ['RouteList root', 'Route item', 'Selected marker', 'Empty state', 'Long-label truncation'],
    accessibilityContract: ['Exposes navigable items with current route indication and truthful labels.'],
    keyboardFocusContract: ['Keeps each route item keyboard reachable while preserving host navigation callbacks.'],
    controlledBoundary: ['Host owns hrefs, selected route id, route availability, and navigation side effects.'],
    whenNotToUse: ['Do not use for project directories or route trees that require grouped workspace shell state.'],
  },
  settingsDialog: {
    anatomy: ['SettingsDialog root', 'Section navigation', 'Section panel', 'Form rows', 'Action receipts'],
    accessibilityContract: ['Provides dialog semantics, section labels, reachable controls, and receipt announcements.'],
    keyboardFocusContract: ['Supports keyboard section navigation, form traversal, Escape close, and stable focus after saves.'],
    controlledBoundary: ['Host owns settings data, persistence callbacks, save failures, and account/provider side effects.'],
    whenNotToUse: ['Do not use for lightweight single-setting controls or host-specific admin consoles.'],
  },
  workspace: {
    anatomy: ['Workspace root', 'Sidebar', 'Route outlet', 'Composer', 'Transcript', 'Settings/artifact panels'],
    accessibilityContract: ['Composes route, chat, settings, project, artifact, and directory semantics into one shell.'],
    keyboardFocusContract: ['Preserves sidebar, route, dialog, composer, and transcript focus behavior across route changes.'],
    controlledBoundary: ['Host owns all grouped controllers, protocol mapping, stream batching, persistence, and runtime adapters.'],
    whenNotToUse: ['Do not use for standalone primitives or pages that only need auth, shared chat, or one component.'],
  },
  routes: {
    anatomy: ['Route helpers', 'Route metadata', 'Settings section helpers', 'Sidebar policy helpers'],
    accessibilityContract: ['Returns labels and route groupings that visible navigation components can expose accessibly.'],
    keyboardFocusContract: ['Pure helpers do not manage focus; consumers must keep generated links keyboard reachable.'],
    controlledBoundary: ['Host owns current location, capability flags, persisted sidebar preference, and navigation effects.'],
    whenNotToUse: ['Do not import private route tables or use helpers as an authorization boundary.'],
  },
  share: {
    anatomy: ['SharedChat page root', 'Read-only header', 'Transcript', 'Loading/error/revoked states'],
    accessibilityContract: ['Communicates read-only, loading, unavailable, and empty states with page-level semantics.'],
    keyboardFocusContract: ['Keeps transcript actions reachable while preventing edit or composer focus paths.'],
    controlledBoundary: ['Host owns shared-chat loading, revoked state, public data mapping, and link availability.'],
    whenNotToUse: ['Do not use for editable workspace conversations or authenticated full workspace sessions.'],
  },
  tokens: {
    anatomy: ['Token manifest', 'Token metadata', 'CSS variable names', 'Theme axes', 'Change levels'],
    accessibilityContract: ['Documents contrast, focus, status, and motion token roles without exposing private theme internals.'],
    keyboardFocusContract: ['Token data does not manage focus; consumers must apply focus tokens to reachable controls.'],
    controlledBoundary: ['Host may override public semantic variables under its own .aui-root boundary only.'],
    whenNotToUse: ['Do not depend on raw internal theme object paths or private component implementation values.'],
  },
  stylesCss: {
    anatomy: ['Generated token variables', 'Component CSS', 'Font-face declarations', '.aui-root scoped selectors'],
    accessibilityContract: ['Provides focus, contrast, reduced-motion, and forced-color styling for visible components.'],
    keyboardFocusContract: ['Maintains focus-visible styling for package controls without resetting host controls.'],
    controlledBoundary: ['Host imports the stylesheet where package components render and controls the .aui-root boundary.'],
    whenNotToUse: ['Do not import when only token data is needed; use tokens.css or the tokens subentry instead.'],
  },
  globalCss: {
    anatomy: ['Document reset layer', 'Global opt-in selectors', 'Host edge import'],
    accessibilityContract: ['Keeps global reset opt-in so host semantics and non-package controls remain deliberate.'],
    keyboardFocusContract: ['Does not replace component focus styling from styles.css.'],
    controlledBoundary: ['Host imports it once at the application edge when the reset is desired.'],
    whenNotToUse: ['Do not import inside reusable widgets, stories for isolated components, or package subentries.'],
  },
  tokensCss: {
    anatomy: ['Generated CSS variables', 'Theme selectors', 'Token-only output'],
    accessibilityContract: ['Publishes semantic variables for contrast, focus, status, motion, and surface roles.'],
    keyboardFocusContract: ['Does not provide component selectors; focus behavior comes from consuming components.'],
    controlledBoundary: ['Host imports it when CSS variables are needed without JavaScript token data or component CSS.'],
    whenNotToUse: ['Do not use as a substitute for styles.css when rendering package components.'],
  },
  packageJson: {
    anatomy: ['Package metadata export', 'Name/version fields', 'Export map', 'Peer dependency metadata'],
    accessibilityContract: ['Metadata is tooling-only and does not create rendered accessibility behavior.'],
    keyboardFocusContract: ['Metadata is non-visual and does not manage focus.'],
    controlledBoundary: ['Tooling may inspect package metadata but must not treat it as component API.'],
    whenNotToUse: ['Do not import package metadata from application runtime UI code.'],
  },
} satisfies Record<string, Pick<AssistantUiStoryCoverage, 'anatomy' | 'accessibilityContract' | 'keyboardFocusContract' | 'controlledBoundary' | 'whenNotToUse'>>;

export const publicStoryCoverage: AssistantUiStoryCoverage[] = [
  {
    ...entryContracts.root,
    docsStory: 'assistant-ui-product-docs--package-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import CSS at the host edge', 'Map protocol/backend payloads before passing UI view models'],
    kind: 'composition',
    owner: 'root public entry',
    specifier: '@maya/assistant-ui',
    states: [
      state('subentry matrix', 'PackageContract'),
      state('CSS entries', 'PackageContract'),
      state('host boundary', 'PackageContract'),
      state('root entry dogfood', 'RootEntryDogfood'),
    ],
    ...stableLifecycle,
    stories: ['PackageContract', 'ComponentStateMatrix', 'RootEntryDogfood'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Application shells that render the full assistant experience.',
  },
  {
    ...entryContracts.auth,
    docsStory: 'assistant-ui-product-docs--auth-entry-contract',
    gates: ['docs', 'visual', 'a11y'],
    hostResponsibilities: ['Own auth submission and provider redirects', 'Keep email state controlled'],
    kind: 'component',
    owner: 'auth entry',
    specifier: '@maya/assistant-ui/auth',
    states: [
      state('contract', 'AuthEntryContract'),
      state('default', 'AuthEntryDefault'),
      state('empty email', 'AuthEntryEmptyEmail'),
      state('long email', 'AuthEntryLongEmail'),
      state('mobile', 'AuthEntryMobile'),
    ],
    ...stableLifecycle,
    stories: ['AuthEntryContract', 'AuthEntryDefault', 'AuthEntryEmptyEmail', 'AuthEntryLongEmail', 'AuthEntryMobile'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Render the packaged sign-in surface without importing workspace code.',
  },
  {
    ...entryContracts.composer,
    docsStory: 'assistant-ui-public-components--chat-composer',
    gates: ['docs', 'visual', 'a11y', 'interaction', 'bundle'],
    hostResponsibilities: ['Own draft persistence', 'Cancel or retry attachment uploads', 'Batch send lifecycle updates'],
    kind: 'component',
    owner: 'composer',
    specifier: '@maya/assistant-ui/composer',
    states: [
      state('default', 'ChatComposer'),
      state('project context', 'ProjectComposer'),
      state('disabled', 'DisabledComposer'),
      state('sending', 'SendingComposer'),
      state('uploading', 'UploadingComposer'),
      state('upload error', 'UploadErrorComposer'),
      state('long draft', 'LongDraftComposer'),
    ],
    ...stableLifecycle,
    stories: [
      'ChatComposer',
      'ProjectComposer',
      'DisabledComposer',
      'SendingComposer',
      'UploadingComposer',
      'UploadErrorComposer',
      'LongDraftComposer',
    ],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Use for standalone assistant input where the host owns send behavior.',
  },
  {
    ...entryContracts.transcript,
    docsStory: 'assistant-ui-message-states--complete-with-artifacts',
    gates: ['docs', 'visual', 'a11y', 'render', 'playground'],
    hostResponsibilities: ['Provide safe message content', 'Preserve stable message ids', 'Install mermaid only when diagram rendering is needed'],
    kind: 'component',
    owner: 'transcript',
    specifier: '@maya/assistant-ui/transcript',
    states: [
      state('empty', 'EmptyTranscript'),
      state('complete', 'CompleteWithArtifacts'),
      state('streaming', 'StreamingWithToolActivity'),
      state('tools', 'ProtocolRichResponse'),
      state('citations', 'ProtocolRichResponse'),
      state('artifacts', 'CompleteWithArtifacts'),
      state('error', 'ErrorAndRetry'),
      state('approval requested', 'ActivityApprovalRequested'),
      state('approval denied', 'ActivityApprovalDenied'),
      state('resumable activity', 'ActivityResumable'),
      state('blocked activity', 'ActivityBlocked'),
      state('read-only', 'ReadOnlySharedTranscript'),
      state('long', 'LongTranscript'),
    ],
    ...stableLifecycle,
    stories: [
      'EmptyTranscript',
      'CompleteWithArtifacts',
      'StreamingWithToolActivity',
      'ProtocolRichResponse',
      'ErrorAndRetry',
      'ActivityApprovalRequested',
      'ActivityApprovalDenied',
      'ActivityResumable',
      'ActivityBlocked',
      'ReadOnlySharedTranscript',
      'LongTranscript',
    ],
    storyFile: 'MessageStates.stories.tsx',
    usage: 'Render assistant/user message history without pulling the workspace shell.',
  },
  {
    ...entryContracts.dialog,
    docsStory: 'assistant-ui-public-components--modal-dialog',
    gates: ['docs', 'a11y', 'interaction', 'bundle'],
    hostResponsibilities: ['Provide a meaningful title or aria label', 'Own the open state'],
    kind: 'component',
    owner: 'dialog primitive',
    specifier: '@maya/assistant-ui/dialog',
    states: [
      state('default', 'ModalDialog'),
      state('destructive action', 'DestructiveDialog'),
      state('long content', 'LongContentDialog'),
      state('focus restore', 'DialogKeyboardInteractions'),
      state('Escape close', 'DialogKeyboardInteractions'),
    ],
    ...stableLifecycle,
    stories: ['ModalDialog', 'DestructiveDialog', 'LongContentDialog', 'DialogKeyboardInteractions'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Use for modal surfaces with package-managed focus behavior.',
  },
  {
    ...entryContracts.menu,
    docsStory: 'assistant-ui-public-components--action-menu',
    gates: ['docs', 'a11y', 'interaction', 'bundle'],
    hostResponsibilities: ['Supply stable item ids and disabled states', 'Own menu placement if embedded in custom shells'],
    kind: 'component',
    owner: 'menu primitive',
    specifier: '@maya/assistant-ui/menu',
    states: [
      state('default', 'ActionMenu'),
      state('disabled item', 'DisabledActionMenu'),
      state('danger item', 'DenseActionMenu'),
      state('keyboard roving', 'MenuKeyboardInteractions'),
      state('Escape close', 'MenuKeyboardInteractions'),
    ],
    ...stableLifecycle,
    stories: ['ActionMenu', 'DisabledActionMenu', 'DenseActionMenu', 'MenuKeyboardInteractions'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Use for lightweight action menus with keyboard navigation.',
  },
  {
    ...entryContracts.routeList,
    docsStory: 'assistant-ui-public-components--conversation-route-list',
    gates: ['docs', 'visual', 'a11y', 'bundle'],
    hostResponsibilities: ['Keep hrefs and route ids stable', 'Own navigation callbacks'],
    kind: 'component',
    owner: 'route list',
    specifier: '@maya/assistant-ui/route-list',
    states: [
      state('default', 'ConversationRouteList'),
      state('empty', 'EmptyRouteList'),
      state('long list', 'LongRouteList'),
      state('selected item', 'ConversationRouteList'),
      state('long labels', 'LongRouteList'),
    ],
    ...stableLifecycle,
    stories: ['ConversationRouteList', 'EmptyRouteList', 'LongRouteList'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Render navigation lists without the full workspace shell.',
  },
  {
    ...entryContracts.settingsDialog,
    docsStory: 'assistant-ui-public-components--settings-general',
    gates: ['docs', 'visual', 'a11y'],
    hostResponsibilities: ['Persist setting updates', 'Announce host-side save failures through action receipts'],
    kind: 'component',
    owner: 'settings dialog',
    specifier: '@maya/assistant-ui/settings-dialog',
    states: [
      state('general', 'SettingsGeneral'),
      state('account', 'SettingsAccount'),
      state('privacy', 'SettingsPrivacy'),
      state('developer', 'SettingsDeveloper'),
      state('billing', 'SettingsBilling'),
      state('capabilities', 'SettingsCapabilities'),
      state('usage', 'SettingsUsage'),
      state('skills', 'SettingsSkills'),
      state('connectors', 'SettingsConnectors'),
      state('plugins', 'SettingsPlugins'),
      state('experience', 'SettingsExperience'),
      state('action receipts', 'SettingsActionReceipt'),
    ],
    ...stableLifecycle,
    stories: [
      'SettingsGeneral',
      'SettingsAccount',
      'SettingsPrivacy',
      'SettingsDeveloper',
      'SettingsBilling',
      'SettingsCapabilities',
      'SettingsUsage',
      'SettingsSkills',
      'SettingsConnectors',
      'SettingsPlugins',
      'SettingsExperience',
      'SettingsActionReceipt',
    ],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Render package-owned settings UI while the host owns persistence.',
  },
  {
    ...entryContracts.workspace,
    docsStory: 'assistant-ui-workspace-compositions--new-chat',
    gates: ['docs', 'visual', 'a11y', 'render'],
    hostResponsibilities: ['Own grouped controllers', 'Own protocol mapping', 'Cancel and batch stream updates in the host runtime'],
    kind: 'composition',
    owner: 'workspace shell',
    specifier: '@maya/assistant-ui/workspace',
    states: [
      state('new chat', 'NewChat'),
      state('empty', 'EmptyWorkspace'),
      state('loading', 'LoadingWorkspace'),
      state('error', 'ErrorWorkspace'),
      state('long list', 'LongConversationList'),
      state('message-heavy conversation', 'MessageHeavyConversation'),
      state('project detail', 'ProjectDetail'),
      state('connectors customization', 'CustomizeConnectors'),
      state('settings open', 'SettingsDialogOpen'),
      state('dark high contrast', 'DarkHighContrastWorkspace'),
      state('reduced motion', 'ReducedMotionCodeWorkspace'),
      state('playground controls', 'WorkspacePlayground'),
    ],
    ...stableLifecycle,
    stories: [
      'NewChat',
      'EmptyWorkspace',
      'LoadingWorkspace',
      'ErrorWorkspace',
      'LongConversationList',
      'MessageHeavyConversation',
      'ProjectDetail',
      'CustomizeConnectors',
      'SettingsDialogOpen',
      'DarkHighContrastWorkspace',
      'ReducedMotionCodeWorkspace',
      'WorkspacePlayground',
    ],
    storyFile: 'WorkspaceCompositions.stories.tsx',
    usage: 'Render the full assistant workspace from grouped controllers.',
  },
  {
    ...entryContracts.routes,
    docsStory: 'assistant-ui-product-docs--routes-contract',
    gates: ['docs'],
    hostResponsibilities: ['Use helpers instead of private route tables', 'Keep route availability aligned with capabilities'],
    kind: 'helper',
    owner: 'route helpers',
    specifier: '@maya/assistant-ui/routes',
    states: [
      state('primary routes', 'RoutesContract'),
      state('settings routes', 'RoutesContract'),
      state('customize routes', 'RoutesContract'),
      state('capability disabled', 'RoutesContract'),
    ],
    ...stableLifecycle,
    stories: ['RoutesContract'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Resolve workspace routes and labels outside the workspace shell.',
  },
  {
    ...entryContracts.share,
    docsStory: 'assistant-ui-product-docs--shared-chat-contract',
    gates: ['docs', 'visual', 'a11y'],
    hostResponsibilities: ['Load shared chat data', 'Own revoked/unavailable link state', 'Keep transcript read-only'],
    kind: 'component',
    owner: 'shared chat page',
    specifier: '@maya/assistant-ui/share',
    states: [
      state('contract', 'SharedChatContract'),
      state('default', 'SharedChatDefault'),
      state('loading', 'SharedChatLoading'),
      state('error', 'SharedChatError'),
      state('revoked', 'SharedChatRevoked'),
      state('empty', 'SharedChatEmpty'),
    ],
    ...stableLifecycle,
    stories: ['SharedChatContract', 'SharedChatDefault', 'SharedChatLoading', 'SharedChatError', 'SharedChatRevoked', 'SharedChatEmpty'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Render a read-only shared chat page without host workspace state.',
  },
  {
    ...entryContracts.tokens,
    docsStory: 'assistant-ui-token-platform--token-catalog',
    gates: ['docs', 'visual', 'a11y'],
    hostResponsibilities: ['Override public semantic CSS variables only', 'Avoid depending on internal theme object paths'],
    kind: 'token',
    owner: 'token platform',
    specifier: '@maya/assistant-ui/tokens',
    states: [
      state('semantic catalog', 'TokenCatalog'),
      state('theme axes', 'ThemeAxes'),
      state('change levels', 'TokenLifecycle'),
      state('component boundaries', 'TokenCatalog'),
    ],
    ...stableLifecycle,
    stories: ['TokenCatalog', 'ThemeAxes', 'TokenLifecycle'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Read generated token metadata or render a token catalog from the manifest.',
  },
  {
    ...entryContracts.stylesCss,
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import styles.css where components render', 'Import global.css only at app edge'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/styles.css',
    states: [state('scoped component CSS', 'CssEntryContract')],
    ...stableLifecycle,
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Consume scoped component styles under .aui-root.',
  },
  {
    ...entryContracts.globalCss,
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import global.css only once at the application edge'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/global.css',
    states: [state('global opt-in', 'CssEntryContract')],
    ...stableLifecycle,
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Opt into the document-level reset without importing a second package documentation source.',
  },
  {
    ...entryContracts.tokensCss,
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import tokens.css when consuming generated CSS variables without JS tokens'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/tokens.css',
    states: [state('token-only CSS', 'CssEntryContract')],
    ...stableLifecycle,
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Consume generated --aui-* variables without component CSS.',
  },
  {
    ...entryContracts.packageJson,
    docsStory: 'assistant-ui-product-docs--package-metadata-contract',
    gates: ['docs'],
    hostResponsibilities: ['Use package metadata for tooling only'],
    kind: 'metadata',
    owner: 'package metadata',
    specifier: '@maya/assistant-ui/package.json',
    states: [state('metadata export', 'PackageMetadataContract')],
    ...stableLifecycle,
    stories: ['PackageMetadataContract'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Allow package-aware tools to inspect published metadata.',
  },
];

const curatedScenarioGroups: AssistantUiScenarioGroup[] = [
  {
    gates: ['docs', 'interaction'],
    id: 'assistant-interaction',
    purpose: 'Make AI states explainable and recoverable: streaming, tools, choices, limits, privacy, and errors.',
    stories: [
      'StreamingWithToolActivity',
      'ProtocolRichResponse',
      'ErrorAndRetry',
      'ActivityApprovalRequested',
      'ActivityApprovalDenied',
      'ActivityResumable',
      'ActivityBlocked',
      'ReadOnlySharedTranscript',
    ],
    title: 'Assistant Interaction',
  },
  {
    gates: ['docs', 'visual', 'a11y'],
    id: 'transcript-product-states',
    purpose: 'Document standalone transcript display states, including rich content, empty logs, read-only share mode, and long histories.',
    stories: ['RichTranscript', 'EmptyTranscript', 'CompleteWithArtifacts', 'ReadOnlySharedTranscript', 'LongTranscript'],
    title: 'Transcript Product States',
  },
  {
    gates: ['docs', 'visual', 'a11y'],
    id: 'workspace-durability',
    purpose: 'Keep the shell usable through empty, loading, error, long-list, mobile, contrast, and reduced-motion states.',
    stories: [
      'EmptyWorkspace',
      'LoadingWorkspace',
      'ErrorWorkspace',
      'LongConversationList',
      'MessageHeavyConversation',
      'CustomizeConnectors',
      'DarkHighContrastWorkspace',
      'ReducedMotionCodeWorkspace',
    ],
    title: 'Workspace Durability',
  },
  {
    gates: ['docs', 'visual'],
    id: 'theming-contract',
    purpose: 'Show the public theme protocol and the generated token manifest without hand-maintained token tables.',
    stories: ['TokenCatalog', 'ThemeAxes', 'TokenLifecycle'],
    title: 'Theming Contract',
  },
];

const publicEntryScenarioGroups: AssistantUiScenarioGroup[] = publicStoryCoverage.map((entry) => ({
  gates: ['docs'],
  id: `public-entry-${slugSpecifier(entry.specifier)}`,
  purpose: `${entry.specifier} is documented through ${entry.stories.length} public story contract${entry.stories.length === 1 ? '' : 's'} owned by ${entry.owner}.`,
  stories: entry.stories,
  title: `${entry.specifier} Coverage`,
}));

export const scenarioGroups: AssistantUiScenarioGroup[] = [
  ...curatedScenarioGroups,
  ...publicEntryScenarioGroups,
];

export const storybookDocumentationPrinciples = [
  'Package exports remain the public ABI source.',
  'Long-form package consumption docs stay in .docs/packages/assistant-ui.md.',
  'Storybook owns visual states, controls, interaction contracts, and token catalog examples.',
  'Token docs and CSS are verified from src/tokens/theme.ts rather than maintained as a second table.',
] as const;

function slugSpecifier(specifier: string) {
  return specifier
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}
