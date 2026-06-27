export type AssistantUiStoryKind = 'component' | 'composition' | 'helper' | 'token' | 'asset' | 'metadata';
export type AssistantUiStoryGate = 'docs' | 'visual' | 'a11y' | 'interaction' | 'bundle' | 'render';

export interface AssistantUiStoryState {
  label: string;
  story: string;
}

export interface AssistantUiStoryCoverage {
  specifier: string;
  kind: AssistantUiStoryKind;
  owner: string;
  status: 'stable' | 'internal-contract';
  docsStory: string;
  storyFile: string;
  stories: string[];
  states: AssistantUiStoryState[];
  gates: AssistantUiStoryGate[];
  usage: string;
  hostResponsibilities: string[];
}

export interface AssistantUiScenarioGroup {
  id: string;
  title: string;
  purpose: string;
  stories: string[];
  gates: AssistantUiStoryGate[];
}

export const canonicalAssistantUiDocsPath = '.docs/packages/assistant-ui.md';

const state = (label: string, story: string): AssistantUiStoryState => ({ label, story });

export const publicStoryCoverage: AssistantUiStoryCoverage[] = [
  {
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
    ],
    status: 'stable',
    stories: ['PackageContract', 'ComponentStateMatrix'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Application shells that render the full assistant experience.',
  },
  {
    docsStory: 'assistant-ui-product-docs--auth-entry-contract',
    gates: ['docs', 'visual'],
    hostResponsibilities: ['Own auth submission and provider redirects', 'Keep email state controlled'],
    kind: 'component',
    owner: 'auth entry',
    specifier: '@maya/assistant-ui/auth',
    states: [
      state('default', 'AuthEntryDefault'),
      state('empty email', 'AuthEntryEmptyEmail'),
      state('long email', 'AuthEntryLongEmail'),
      state('mobile', 'AuthEntryMobile'),
    ],
    status: 'stable',
    stories: ['AuthEntryDefault', 'AuthEntryEmptyEmail', 'AuthEntryLongEmail', 'AuthEntryMobile'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Render the packaged sign-in surface without importing workspace code.',
  },
  {
    docsStory: 'assistant-ui-public-components--chat-composer',
    gates: ['docs', 'visual', 'interaction', 'bundle'],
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
    status: 'stable',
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
    docsStory: 'assistant-ui-message-states--complete-with-artifacts',
    gates: ['docs', 'visual', 'a11y', 'render'],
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
      state('read-only', 'ReadOnlySharedTranscript'),
      state('long', 'LongTranscript'),
    ],
    status: 'stable',
    stories: [
      'EmptyTranscript',
      'CompleteWithArtifacts',
      'StreamingWithToolActivity',
      'ProtocolRichResponse',
      'ErrorAndRetry',
      'ReadOnlySharedTranscript',
      'LongTranscript',
    ],
    storyFile: 'MessageStates.stories.tsx',
    usage: 'Render assistant/user message history without pulling the workspace shell.',
  },
  {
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
    status: 'stable',
    stories: ['ModalDialog', 'DestructiveDialog', 'LongContentDialog', 'DialogKeyboardInteractions'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Use for modal surfaces with package-managed focus behavior.',
  },
  {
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
    status: 'stable',
    stories: ['ActionMenu', 'DisabledActionMenu', 'DenseActionMenu', 'MenuKeyboardInteractions'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Use for lightweight action menus with keyboard navigation.',
  },
  {
    docsStory: 'assistant-ui-public-components--conversation-route-list',
    gates: ['docs', 'visual', 'bundle'],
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
    status: 'stable',
    stories: ['ConversationRouteList', 'EmptyRouteList', 'LongRouteList'],
    storyFile: 'PublicComponents.stories.tsx',
    usage: 'Render navigation lists without the full workspace shell.',
  },
  {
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
    status: 'stable',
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
      state('project detail', 'ProjectDetail'),
      state('settings open', 'SettingsDialogOpen'),
      state('dark high contrast', 'DarkHighContrastWorkspace'),
      state('reduced motion', 'ReducedMotionCodeWorkspace'),
    ],
    status: 'stable',
    stories: [
      'NewChat',
      'EmptyWorkspace',
      'LoadingWorkspace',
      'ErrorWorkspace',
      'LongConversationList',
      'ProjectDetail',
      'SettingsDialogOpen',
      'DarkHighContrastWorkspace',
      'ReducedMotionCodeWorkspace',
    ],
    storyFile: 'WorkspaceCompositions.stories.tsx',
    usage: 'Render the full assistant workspace from grouped controllers.',
  },
  {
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
    status: 'stable',
    stories: ['RoutesContract'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Resolve workspace routes and labels outside the workspace shell.',
  },
  {
    docsStory: 'assistant-ui-product-docs--shared-chat-contract',
    gates: ['docs', 'visual'],
    hostResponsibilities: ['Load shared chat data', 'Own revoked/unavailable link state', 'Keep transcript read-only'],
    kind: 'component',
    owner: 'shared chat page',
    specifier: '@maya/assistant-ui/share',
    states: [
      state('default', 'SharedChatDefault'),
      state('loading', 'SharedChatLoading'),
      state('error', 'SharedChatError'),
      state('revoked', 'SharedChatRevoked'),
      state('empty', 'SharedChatEmpty'),
    ],
    status: 'stable',
    stories: ['SharedChatDefault', 'SharedChatLoading', 'SharedChatError', 'SharedChatRevoked', 'SharedChatEmpty'],
    storyFile: 'ProductDocs.stories.tsx',
    usage: 'Render a read-only shared chat page without host workspace state.',
  },
  {
    docsStory: 'assistant-ui-token-platform--token-catalog',
    gates: ['docs', 'visual'],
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
    status: 'stable',
    stories: ['TokenCatalog', 'ThemeAxes', 'TokenLifecycle'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Read generated token metadata or render a token catalog from the manifest.',
  },
  {
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import styles.css where components render', 'Import global.css only at app edge'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/styles.css',
    states: [state('scoped component CSS', 'CssEntryContract')],
    status: 'stable',
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Consume scoped component styles under .aui-root.',
  },
  {
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import global.css only once at the application edge'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/global.css',
    states: [state('global opt-in', 'CssEntryContract')],
    status: 'stable',
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Opt into the document-level reset without importing a second package documentation source.',
  },
  {
    docsStory: 'assistant-ui-token-platform--css-entry-contract',
    gates: ['docs', 'bundle'],
    hostResponsibilities: ['Import tokens.css when consuming generated CSS variables without JS tokens'],
    kind: 'asset',
    owner: 'CSS assets',
    specifier: '@maya/assistant-ui/tokens.css',
    states: [state('token-only CSS', 'CssEntryContract')],
    status: 'stable',
    stories: ['CssEntryContract'],
    storyFile: 'TokenPlatform.stories.tsx',
    usage: 'Consume generated --aui-* variables without component CSS.',
  },
  {
    docsStory: 'assistant-ui-product-docs--package-metadata-contract',
    gates: ['docs'],
    hostResponsibilities: ['Use package metadata for tooling only'],
    kind: 'metadata',
    owner: 'package metadata',
    specifier: '@maya/assistant-ui/package.json',
    states: [state('metadata export', 'PackageMetadataContract')],
    status: 'stable',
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
    stories: ['StreamingWithToolActivity', 'ProtocolRichResponse', 'ErrorAndRetry', 'ReadOnlySharedTranscript'],
    title: 'Assistant Interaction',
  },
  {
    gates: ['docs', 'visual', 'a11y'],
    id: 'workspace-durability',
    purpose: 'Keep the shell usable through empty, loading, error, long-list, mobile, contrast, and reduced-motion states.',
    stories: ['EmptyWorkspace', 'LoadingWorkspace', 'ErrorWorkspace', 'LongConversationList', 'DarkHighContrastWorkspace', 'ReducedMotionCodeWorkspace'],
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
