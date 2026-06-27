import type { ClaudeModel, SessionCapabilities, SettingsState, UsageViewState } from './official.ts';

export const defaultSettingsState: SettingsState = {
  displayName: 'Claude user',
  email: 'claude.user@example.com',
  fullName: 'Claude user',
  preferredName: 'Claude user',
  avatarColor: '#5a564f',
  plan: 'Max',
  style: 'Concise, careful, and source-faithful',
  workDescription: 'Other',
  selectedModel: 'claude-opus-4-8',
  effort: 'max',
  theme: 'system',
  chatFont: 'anthropic-serif',
  colorTheme: 'buttery',
  density: 'normal',
  motion: 'system',
  language: 'English',
  spokenLanguage: 'English',
  voiceStyle: 'buttery',
  voiceSpeed: 'normal',
  timezone: 'Asia/Shanghai',
  memoryEnabled: false,
  chatSearchEnabled: true,
  webSearchEnabled: true,
  researchEnabled: false,
  toolsLoadWhenNeeded: true,
  connectorSearchEnabled: true,
  flaggedMessageModelSwitching: false,
  artifactsEnabled: true,
  aiPoweredArtifactsEnabled: true,
  inlineVisualizationsEnabled: true,
  packageManagersOnly: true,
  codeExecutionAllowedDomains: [],
  skillCustomizationEnabled: true,
  notificationsEnabled: false,
  responseCompletionNotifications: false,
  codeNotifications: true,
  codePermissionNotifications: true,
  codeEmailNotifications: false,
  dispatchNotifications: false,
  dataTrainingEnabled: false,
  dataRetentionDays: 30,
  classifySessionStatesEnabled: true,
  claudeCodeAppearance: 'light',
  codeFontFamily: 'System',
  highContrastDarkThemeEnabled: false,
  createPullRequestsAutomatically: false,
  autofixPullRequestsEnabled: false,
  browserExtensionDefaultPolicy: 'ask',
  locationMetadataEnabled: false,
};

export const defaultUsageViewState: UsageViewState = {
  plan: 'Max (20x)',
  currentSession: {
    label: 'Current session',
    detail: 'Resets in 2 hr 14 min',
    percent: 7,
    usedLabel: '7% used',
  },
  weeklyLimits: {
    helpLabel: 'Learn more about usage limits',
    helpHref: 'https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits',
    lastUpdatedLabel: 'Last updated: less than a minute ago',
    meters: [
      {
        label: 'All models',
        detail: 'Resets Wed 1:00 PM',
        percent: 6,
        usedLabel: '6% used',
      },
      {
        label: 'Sonnet only',
        detail: "You haven't used Sonnet yet",
        percent: 0,
        usedLabel: '0% used',
      },
    ],
  },
  credits: {
    title: 'Usage credits',
    description: 'Turn on usage credits to keep using Claude if you hit a limit.',
    helpLabel: 'Learn more',
    helpHref: 'https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans',
    enabled: false,
  },
};

export const settingsActionIds = [
  'logout-all-devices',
  'logout-current-device',
  'delete-account',
  'copy-organization-id',
  'shared-chats',
  'memory-start-import',
  'claude-code-token-delete',
  'claude-code-manage',
] as const;

export type SettingsActionId = (typeof settingsActionIds)[number];

const settingsActionIdSet = new Set<string>(settingsActionIds);

export function isSettingsActionId(action: string): action is SettingsActionId {
  return settingsActionIdSet.has(action);
}

export type SettingsActionReceiptStatus = 'complete' | 'attention';

export const settingsActionReceiptStatusById = {
  'delete-account': 'attention',
} as const satisfies Partial<Record<SettingsActionId, SettingsActionReceiptStatus>>;

export function expectedSettingsActionReceiptStatus(action: SettingsActionId): SettingsActionReceiptStatus {
  return settingsActionReceiptStatusById[action as keyof typeof settingsActionReceiptStatusById] ?? 'complete';
}

export const settingsActionReceiptTitleById = {
  'logout-all-devices': 'Log out of all devices',
  'logout-current-device': 'Log out',
  'delete-account': 'Delete account',
  'copy-organization-id': 'Organization ID',
  'shared-chats': 'Shared chats',
  'memory-start-import': 'Start import',
  'claude-code-token-delete': 'Delete',
  'claude-code-manage': 'Manage',
} as const satisfies Record<SettingsActionId, string>;

export const defaultSessionCapabilities: SessionCapabilities = {
  streaming: true,
  attachments: true,
  artifacts: defaultSettingsState.artifactsEnabled,
  webSearch: defaultSettingsState.webSearchEnabled,
  connectors: true,
  skills: true,
  sharedChats: true,
  code: true,
  design: true,
};

export const defaultClaudeModels: ClaudeModel[] = [
  {
    id: 'display-fable-5',
    label: 'Fable 5',
    shortLabel: 'Fable 5',
    description: 'For your toughest challenges',
    available: false,
    disabledReason: 'Currently unavailable',
  },
  {
    id: 'claude-opus-4-8',
    label: 'Opus 4.8',
    shortLabel: 'Opus 4.8',
    description: 'For complex tasks',
  },
  {
    id: 'sonnet-4.8',
    label: 'Sonnet 4.6',
    shortLabel: 'Sonnet 4.6',
    description: 'Most efficient for everyday tasks',
  },
  {
    id: 'haiku-4.5',
    label: 'Haiku 4.5',
    shortLabel: 'Haiku 4.5',
    description: 'Fastest for quick answers',
  },
];

export const selectableClaudeModels: ClaudeModel[] = defaultClaudeModels.filter((model) => model.available !== false);

export const selectableClaudeModelIds = selectableClaudeModels.map((model) => model.id);

export function isSelectableClaudeModelId(modelId: unknown): modelId is string {
  return typeof modelId === 'string' && selectableClaudeModelIds.includes(modelId);
}

export function defaultEffortForClaudeModel(modelId: string): SettingsState['effort'] {
  return modelId === 'claude-opus-4-8' ? 'max' : 'default';
}
