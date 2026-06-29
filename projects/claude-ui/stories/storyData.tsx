import type { ComposerProps } from '@maya/assistant-ui/composer';
import type { DialogProps } from '@maya/assistant-ui/dialog';
import type { MenuProps } from '@maya/assistant-ui/menu';
import type { RouteListItem, RouteListProps } from '@maya/assistant-ui/route-list';
import type { AuthEntryProps } from '@maya/assistant-ui/auth';
import type { AssistantSharedChatPageProps } from '@maya/assistant-ui/share';
import type {
  SettingsAccountSession,
  SettingsActionId,
  SettingsActionReceipt,
  SettingsConnector,
  SettingsDataExportReceipt,
  SettingsDialogProps,
  SettingsModel,
  SettingsPlugin,
  SettingsSection,
  SettingsSkill,
  SettingsSummary,
} from '@maya/assistant-ui/settings-dialog';
import type { TranscriptProps } from '@maya/assistant-ui/transcript';
import type {
  AssistantWorkspaceGroupedProps,
  WorkspaceCodeBranch,
  WorkspaceCodeRepository,
  WorkspaceListItem,
  WorkspaceProjectAccess,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectKnowledge,
  WorkspaceProjectKnowledgeStats,
  WorkspaceProjectSyncSource,
  WorkspaceShellStatus,
} from '@maya/assistant-ui/workspace';

type WorkspaceOverrides = {
  [Key in keyof AssistantWorkspaceGroupedProps]?: Partial<AssistantWorkspaceGroupedProps[Key]>;
} & {
  shell?: Partial<AssistantWorkspaceGroupedProps['shell']> & WorkspaceShellStatusOverrides;
};
type TranscriptArtifact = NonNullable<TranscriptProps['artifacts']>[number];
type TranscriptMessage = TranscriptProps['messages'][number];
type WorkspaceRoute = AssistantWorkspaceGroupedProps['shell']['route'];
type WorkspaceSettingsSection = AssistantWorkspaceGroupedProps['settings']['settingsModalSection'];
type WorkspaceShellStatusOverrides = {
  workspaceStatus?: WorkspaceShellStatus | null;
  onWorkspaceRetry?: (status: WorkspaceShellStatus) => void;
};

export const storyTimestamp = '2026-06-26T08:00:00.000Z';

export const storyAction = <Arguments extends unknown[] = unknown[]>(label: string) =>
  (...args: Arguments) => {
    console.info(`[assistant-ui story] ${label}`, ...args);
  };

export const reliabilityDegradedWorkspaceStatus = {
  level: 'degraded',
  title: 'Some workspace data could not refresh.',
  description: 'You can keep working with the latest available content.',
} satisfies WorkspaceShellStatus;

export const workspaceStatusPrecedenceStatus = {
  level: 'degraded',
  title: 'Workspace data is partially delayed.',
  description: 'You can keep working while project details finish refreshing.',
} satisfies WorkspaceShellStatus;

export const authEntryProps: AuthEntryProps = {
  email: 'maya@example.com',
  onContinueEmail: storyAction('auth:continue-email'),
  onContinueGoogle: storyAction('auth:continue-google'),
  onContinueSso: storyAction('auth:continue-sso'),
  onDownloadDesktop: storyAction('auth:download-desktop'),
  onEmailChange: storyAction<[string]>('auth:email-change'),
};

export const settingsSummary: SettingsSummary = {
  aiPoweredArtifactsEnabled: true,
  artifactsEnabled: true,
  autofixPullRequestsEnabled: false,
  avatarColor: '#141413',
  browserExtensionDefaultPolicy: 'ask',
  chatFont: 'anthropic-serif',
  chatSearchEnabled: true,
  claudeCodeAppearance: 'dark',
  classifySessionStatesEnabled: false,
  codeEmailNotifications: false,
  codeExecutionAllowedDomains: ['api.internal.example', 'cdn.example.com'],
  codeFontFamily: 'monospace',
  codeNotifications: false,
  codePermissionNotifications: false,
  colorTheme: 'buttery',
  connectorSearchEnabled: true,
  createPullRequestsAutomatically: false,
  dataRetentionDays: 30,
  dataTrainingEnabled: false,
  density: 'normal',
  dispatchNotifications: false,
  displayName: 'Maya',
  effort: 'default',
  email: 'maya@example.com',
  flaggedMessageModelSwitching: false,
  fullName: 'Maya Example',
  highContrastDarkThemeEnabled: false,
  inlineVisualizationsEnabled: true,
  language: 'en',
  locationMetadataEnabled: false,
  memoryEnabled: true,
  motion: 'system',
  notificationsEnabled: true,
  packageManagersOnly: false,
  plan: 'Team',
  preferredName: 'Maya',
  researchEnabled: true,
  responseCompletionNotifications: false,
  selectedModel: 'claude-story',
  skillCustomizationEnabled: true,
  spokenLanguage: 'en',
  style: 'concise',
  theme: 'system',
  timezone: 'Asia/Shanghai',
  toolsLoadWhenNeeded: true,
  voiceSpeed: 'normal',
  voiceStyle: 'calm',
  webSearchEnabled: true,
  workDescription: 'Testing component-library release stories.',
};

export const models: SettingsModel[] = [
  {
    id: 'claude-story',
    label: 'Claude Story',
    shortLabel: 'Story',
    description: 'Storybook model fixture for component-library states.',
    available: true,
  },
  {
    id: 'claude-labs',
    label: 'Claude Labs',
    shortLabel: 'Labs',
    description: 'Experimental fixture for model menu coverage.',
    available: true,
  },
  {
    id: 'claude-archived',
    label: 'Claude Archived',
    shortLabel: 'Old',
    description: 'Unavailable fixture for disabled option rendering.',
    available: false,
    disabledReason: 'Not available on this plan.',
  },
];

export const routeItems: RouteListItem[] = Array.from({ length: 18 }, (_, index) => ({
  id: `route-${index + 1}`,
  title: index % 3 === 0 ? `Long saved conversation title ${index + 1}` : `Conversation ${index + 1}`,
  subtitle: index % 2 === 0 ? 'Project research' : 'Direct message',
  meta: `${index + 1}m ago`,
}));

export const longRouteItems: RouteListItem[] = Array.from({ length: 120 }, (_, index) => ({
  id: `long-route-${index + 1}`,
  title: `Conversation thread ${index + 1}`,
  subtitle: index % 4 === 0 ? 'Contains generated artifacts and citations' : 'Workspace regression suite',
  meta: `${index + 1} items`,
}));

export const transcriptArtifacts: TranscriptArtifact[] = [
  {
    id: 'artifact-plan',
    title: 'Release checklist',
    subtitle: 'Document artifact',
    meta: 'Updated now',
    kind: 'document',
    content: 'API boundaries, package artifacts, a11y, theming, consumer smoke, and bundle budgets.',
  },
  {
    id: 'artifact-code',
    title: 'Token manifest validator',
    subtitle: 'TypeScript utility',
    meta: 'v2',
    kind: 'code',
    content: 'export function verifyTokenManifest() { return true; }',
  },
];

export const baseMessages: TranscriptMessage[] = [
  {
    id: 'user-1',
    role: 'user',
    content: 'Summarize the component-library release checklist and flag the risky parts.',
    attachments: [
      {
        id: 'attachment-1',
        name: 'release-gate.txt',
        mimeType: 'text/plain',
        size: 2048,
        encoding: 'text',
        contentPreview: 'typecheck, build, public API, package boundary, consumer smoke',
      },
    ],
    privacy: {
      attachmentCount: 1,
      dataTrainingEnabled: false,
      retentionDays: 30,
      submittedAt: storyTimestamp,
    },
  },
  {
    id: 'assistant-1',
    role: 'assistant',
    status: 'complete',
    content:
      'The release checklist covers API boundaries, package artifacts, accessibility, theming, consumer smoke tests, and bundle budgets.\n\n| Area | Risk |\n| --- | --- |\n| Public API | accidental wire-type leakage |\n| CSS | host selector pollution |\n| Runtime | stale stream requests |',
    usageNotice: {
      kind: 'model',
      claim: 'Within daily project limit.',
      remaining: 12,
      resetsAt: '2026-06-26T12:00:00.000Z',
    },
    artifactPreviews: [
      {
        id: 'artifact-stream',
        title: 'Storybook release matrix',
        artifactType: 'document',
        preview: 'Public components, workspace compositions, visual states, and a11y flows.',
      },
    ],
    citations: [
      {
        id: 'citation-1',
        title: 'Package boundary report',
        url: 'https://example.test/reports/package-boundary',
        sourceName: 'Release gate',
        completed: true,
      },
    ],
    versions: [
      { id: 'assistant-1-v1', content: 'Short checklist summary.', createdAt: storyTimestamp },
      { id: 'assistant-1-v2', content: 'Expanded checklist summary with risks.', createdAt: storyTimestamp },
    ],
    activeVersionIndex: 1,
  },
];

export const sharedChatPageProps: AssistantSharedChatPageProps = {
  loading: false,
  messages: baseMessages,
  onNewChat: storyAction('shared:new-chat'),
  onOpenOriginal: storyAction('shared:open-original'),
  sharedChat: {
    createdAt: storyTimestamp,
    id: 'shared-story',
    title: 'Component-library release audit',
    updatedAt: storyTimestamp,
    url: 'https://example.test/share/shared-story',
  },
};

export const revokedSharedChatPageProps: AssistantSharedChatPageProps = {
  ...sharedChatPageProps,
  messages: [],
  sharedChat: {
    ...sharedChatPageProps.sharedChat!,
    revokedAt: storyTimestamp,
  },
};

export const loadingSharedChatPageProps: AssistantSharedChatPageProps = {
  loading: true,
  messages: [],
  onNewChat: storyAction('shared:new-chat'),
};

export const errorSharedChatPageProps: AssistantSharedChatPageProps = {
  error: 'This link is unavailable or the shared chat was deleted.',
  loading: false,
  messages: [],
  onNewChat: storyAction('shared:new-chat'),
};

export const messageStateMessages: TranscriptMessage[] = [
  ...baseMessages,
  {
    id: 'assistant-streaming',
    role: 'assistant',
    status: 'streaming',
    content: 'Streaming package-boundary analysis',
    toolCalls: [
      {
        id: 'tool-1',
        name: 'verify-public-api-surface',
        status: 'running',
        category: 'verification',
      },
    ],
    toolResults: [
      {
        name: 'verify-source-boundaries',
        toolCallId: 'tool-0',
        status: 'complete',
        summary: 'passed',
      },
    ],
    interaction: {
      id: 'interaction-1',
      kind: 'choice',
      prompt: 'Choose the next remediation area',
      choices: [
        { id: 'a11y', label: 'Accessibility' },
        { id: 'performance', label: 'Performance' },
      ],
    },
  },
  {
    id: 'assistant-mermaid',
    role: 'assistant',
    content: '```mermaid\ngraph TD\n  API[Public API] --> Stories[Stories]\n  Stories --> Budgets[Budgets]\n  Budgets --> Release[Release gate]\n```',
    completionReason: 'lengthLimit',
  },
  {
    id: 'assistant-error',
    role: 'assistant',
    status: 'error',
    content: 'The stream closed before a message_stop event.',
    errorCode: 'malformedStream',
    recoverable: true,
    retryAfterMs: 1500,
  },
];

export const transcriptProps: TranscriptProps = {
  artifacts: transcriptArtifacts,
  messages: baseMessages,
  onArtifactDownload: storyAction<[string]>('artifact download'),
  onArtifactSelect: storyAction<[string | null]>('artifact select'),
  onArtifactsDownload: storyAction<[string[]]>('artifacts download'),
  onAttachmentDownload: storyAction<[string]>('attachment download'),
  onMessageEdit: storyAction<[TranscriptMessage]>('message edit'),
  onMessageFeedback: storyAction<[string, 'positive' | 'negative' | null]>('message feedback'),
  onMessageReadAloud: storyAction<[TranscriptMessage]>('message read aloud'),
  onMessageRetry: storyAction<[TranscriptMessage]>('message retry'),
  onMessageVersionChange: storyAction<[string, number]>('message version change'),
  onActivityAction: storyAction<[
    TranscriptMessage,
    NonNullable<TranscriptMessage['activity']>[number],
    NonNullable<NonNullable<TranscriptMessage['activity']>[number]['actions']>[number],
  ]>('activity action'),
};

export const composerProps: ComposerProps = {
  attachmentsSlot: <span>2 files ready</span>,
  disabled: false,
  footer: <button type="button">Attach</button>,
  onChange: storyAction<[string]>('composer change'),
  onSubmit: storyAction('composer submit'),
  placeholder: 'Ask Maya',
  statusSlot: <span>Press Ctrl Enter to send</span>,
  submitMode: 'mod-enter',
  textareaTestId: 'storybook-composer',
  value: 'Draft a component story',
};

export const projectComposerProps: ComposerProps = {
  ...composerProps,
  ariaLabel: 'Project composer',
  footer: (
    <>
      <button type="button">Add context</button>
      <button type="button">Use project knowledge</button>
    </>
  ),
  placeholder: 'Ask about this project',
  value: 'Compare the current package boundary to the release criteria.',
  variant: 'project',
};

export const dialogProps: DialogProps = {
  ariaDescribedBy: 'story-dialog-description',
  children: <p id="story-dialog-description">This modal verifies scoped dialog rendering, focus trap setup, and close affordances.</p>,
  footer: <button type="button">Confirm</button>,
  onClose: storyAction('dialog close'),
  title: 'Story dialog',
};

export const menuProps: MenuProps = {
  ariaLabel: 'Conversation actions',
  children: (
    <>
      <button type="button" role="menuitem">
        Rename
      </button>
      <button type="button" role="menuitem">
        Share
      </button>
      <button type="button" role="menuitem">
        Archive
      </button>
    </>
  ),
  initialFocus: false,
  onEscape: storyAction('menu escape'),
  role: 'menu',
};

export const routeListProps: RouteListProps = {
  ariaLabel: 'Recent conversations',
  emptyLabel: 'No routes',
  items: routeItems,
  onItemSelect: storyAction<[RouteListItem]>('route select'),
  onItemSelectionChange: storyAction<[string, boolean]>('route selection change'),
  selectedItemIds: ['route-2', 'route-4'],
};

export const accountSessions: SettingsAccountSession[] = [
  {
    id: 'session-1',
    title: 'Chrome on Windows',
    detail: 'Current browser',
    platform: 'Chrome',
    kind: 'browser',
    current: true,
    createdAt: '2026-06-20T08:00:00.000Z',
    expiresAt: '2026-07-20T08:00:00.000Z',
    location: 'Shanghai',
    lastActiveAt: storyTimestamp,
    action: 'logout-current-device',
  },
  {
    id: 'session-2',
    title: 'Maya Desktop',
    detail: 'Signed in yesterday',
    platform: 'Windows',
    kind: 'desktop',
    current: false,
    createdAt: '2026-06-19T08:00:00.000Z',
    expiresAt: '2026-07-19T08:00:00.000Z',
    location: 'San Francisco',
    lastActiveAt: '2026-06-25T08:00:00.000Z',
  },
];

export const connectors: SettingsConnector[] = [
  {
    id: 'connector-drive',
    name: 'Drive',
    provider: 'Google',
    category: 'Files',
    description: 'Search team documents and design specs.',
    status: 'connected',
    authMode: 'oauth',
    scopes: ['read', 'search'],
    detailBullets: ['Documents', 'Slides', 'Sheets'],
    featured: true,
  },
  {
    id: 'connector-github',
    name: 'GitHub',
    provider: 'GitHub',
    category: 'Code',
    description: 'Reference repositories and pull requests.',
    status: 'available',
    authMode: 'oauth',
    scopes: ['repos'],
    detailBullets: ['Issues', 'Pull requests'],
  },
];

export const skills: SettingsSkill[] = [
  {
    id: 'skill-release-review',
    name: 'Release review',
    category: 'Engineering',
    description: 'Review component-library release readiness.',
    status: 'enabled',
    prompt: 'Review this component-library package for release readiness.',
    triggerExamples: ['Review this component', 'Audit the public API'],
    updatedAt: storyTimestamp,
    featured: true,
  },
  {
    id: 'skill-docs',
    name: 'Docs polish',
    category: 'Writing',
    description: 'Tighten public API documentation.',
    status: 'disabled',
    prompt: 'Rewrite this documentation for clear consumer onboarding.',
    triggerExamples: ['Polish install docs'],
    updatedAt: storyTimestamp,
  },
];

export const plugins: SettingsPlugin[] = [
  {
    id: 'plugin-docs-helper',
    name: 'Docs helper',
    provider: 'Maya',
    category: 'Writing',
    description: 'Draft documentation from component examples.',
    status: 'enabled',
    prompt: 'Draft Storybook docs from component behavior.',
    triggerExamples: ['Document this story'],
    updatedAt: storyTimestamp,
  },
];

export function createSettingsDialogProps(activeSection: SettingsSection = 'general'): SettingsDialogProps {
  return {
    accountSessions,
    activeSection,
    connectors,
    models,
    onClose: storyAction('settings close'),
    onCustomizeBrowse: storyAction('settings customize browse'),
    onDataExport: () => dataExportReceipt,
    onSave: storyAction<[SettingsSummary]>('settings save'),
    onSectionChange: storyAction<[SettingsSection]>('settings section change'),
    onSettingsAction: createSettingsActionReceipt,
    plugins,
    settings: settingsSummary,
    skills,
  };
}

export const settingsDialogProps = createSettingsDialogProps();

const dataExportReceipt: SettingsDataExportReceipt = {
  exportedAt: storyTimestamp,
  filename: 'maya-export.zip',
  summary: 'Ready for download.',
};

function createSettingsActionReceipt(action: SettingsActionId): SettingsActionReceipt {
  return {
    id: `receipt-${action}`,
    action,
    generatedAt: storyTimestamp,
    status: action === 'delete-account' ? 'attention' : 'complete',
    title: action === 'delete-account' ? 'Action needs confirmation' : 'Action complete',
    summary: 'Story action completed without remote state changes.',
    details: ['No backend request was sent.', 'The receipt is generated by Storybook fixtures.'],
  };
}

export const workspaceConversations: WorkspaceListItem[] = routeItems.slice(0, 8).map((item, index) => ({
  ...item,
  id: `conversation-${index + 1}`,
  kind: 'conversation',
  starred: index === 1,
  updatedAt: storyTimestamp,
}));

export const workspaceProjects: WorkspaceListItem[] = [
  {
    id: 'project-release',
    title: 'Assistant UI release',
    subtitle: 'Component library remediation',
    meta: '8 chats',
    kind: 'project',
    starred: true,
    updatedAt: storyTimestamp,
  },
  {
    id: 'project-a11y',
    title: 'Accessibility hardening',
    subtitle: 'Dialog, menu, keyboard flows',
    meta: '4 chats',
    kind: 'project',
    updatedAt: storyTimestamp,
  },
];

export const workspaceArtifacts: WorkspaceListItem[] = [
  {
    id: 'artifact-release-plan',
    title: 'Release plan',
    subtitle: 'Markdown document',
    meta: 'Document',
    kind: 'document',
    content: '# Release Plan\n\n- Public API\n- Stories\n- Performance budgets',
    artifactVersions: [
      {
        id: 'artifact-release-plan-v1',
        label: 'v1',
        title: 'Release plan',
        artifactType: 'document',
        content: '# Release Plan\n\nInitial draft.',
        createdAt: storyTimestamp,
        updatedAt: storyTimestamp,
        current: false,
      },
      {
        id: 'artifact-release-plan-v2',
        label: 'v2',
        title: 'Release plan',
        artifactType: 'document',
        content: '# Release Plan\n\n- Public API\n- Stories\n- Performance budgets',
        createdAt: storyTimestamp,
        updatedAt: storyTimestamp,
        current: true,
      },
    ],
    activeArtifactVersionIndex: 1,
  },
  {
    id: 'artifact-token-script',
    title: 'Token generation check',
    subtitle: 'TypeScript',
    meta: 'Code',
    kind: 'code',
    content: 'export const tokenManifestIsCurrent = true;',
  },
];

export const projectKnowledge: WorkspaceProjectKnowledge[] = [
  {
    id: 'knowledge-1',
    projectId: 'project-release',
    title: 'Public API audit',
    sourceType: 'text',
    size: 4200,
    preview: 'Root entry, subentries, CSS, and tarball boundary requirements.',
    updatedAt: storyTimestamp,
  },
  {
    id: 'knowledge-2',
    projectId: 'project-release',
    title: 'Accessibility checklist.pdf',
    sourceType: 'file',
    mimeType: 'application/pdf',
    size: 28100,
    preview: 'Keyboard interaction and focus-management checklist.',
    updatedAt: storyTimestamp,
  },
];

export const projectKnowledgeStats: WorkspaceProjectKnowledgeStats[] = [
  {
    projectId: 'project-release',
    knowledgeSize: 32300,
    maxKnowledgeSize: 100000,
    projectKnowledgeSearchThreshold: 50000,
    useProjectKnowledgeSearch: true,
  },
];

export const projectSyncSources: WorkspaceProjectSyncSource[] = [
  {
    id: 'sync-drive',
    type: 'gdrive',
    title: 'Design system folder',
    status: 'Synced',
    statusExtra: '3 minutes ago',
    sizeBytes: 143000,
    updatedAt: storyTimestamp,
  },
];

export const projectAccess: WorkspaceProjectAccess[] = [
  {
    projectId: 'project-release',
    accounts: [
      {
        account: {
          id: 'account-1',
          fullName: 'Maya Example',
          displayName: 'Maya',
          emailAddress: 'maya@example.com',
        },
        role: 'user',
        createdAt: storyTimestamp,
        updatedAt: storyTimestamp,
      },
    ],
    grantableShareGroups: [],
    permissions: ['read', 'write', 'share'],
    roleAssignments: [
      {
        id: 'workspace-engineering',
        label: 'Engineering',
        kind: 'group',
        description: 'Component-library maintainers',
        role: 'user',
      },
    ],
  },
];

export const projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection = {
  Connectors: connectors.map((connector) => ({
    title: connector.name,
    provider: connector.provider,
    category: connector.category,
    detail: connector.description,
    scopes: connector.scopes,
  })),
  Plugins: plugins.map((plugin) => ({
    title: plugin.name,
    provider: plugin.provider,
    category: plugin.category,
    detail: plugin.description,
    prompt: plugin.prompt,
    triggerExamples: plugin.triggerExamples,
  })),
  Skills: skills.map((skill) => ({
    title: skill.name,
    provider: 'Maya',
    category: skill.category,
    detail: skill.description,
    prompt: skill.prompt,
    triggerExamples: skill.triggerExamples,
  })),
};

export const codeRepositories: WorkspaceCodeRepository[] = [
  {
    id: 'repo-maya',
    name: 'maya',
    fullName: 'earendil-works/maya',
    owner: 'earendil-works',
    defaultBranch: 'main',
    provider: 'GitHub',
    private: true,
  },
];

export const codeBranches: WorkspaceCodeBranch[] = [
  { name: 'main', default: true, protected: true, sha: 'abc123' },
  { name: 'assistant-ui-production', sha: 'def456' },
];

export function createWorkspaceProps(overrides: WorkspaceOverrides = {}): AssistantWorkspaceGroupedProps {
  return {
    artifacts: {
      activeArtifactId: undefined,
      artifacts: workspaceArtifacts,
      onArtifactArchive: storyAction<[string]>('artifact archive'),
      onArtifactCreate: storyAction('artifact create'),
      onArtifactDelete: storyAction<[string]>('artifact delete'),
      onArtifactDownload: storyAction<[string]>('artifact download'),
      onArtifactSave: storyAction('artifact save'),
      onArtifactSelect: storyAction<[string | null]>('artifact select'),
      onArtifactsDownload: storyAction<[string[]]>('artifacts download'),
      ...overrides.artifacts,
    },
    chat: {
      activeConversationId: undefined,
      activeMenu: null,
      archivedConversations: [],
      attachmentUploads: [
        {
          id: 'upload-1',
          name: 'visual-regression.png',
          progress: 0.64,
          size: 182400,
          status: 'uploading',
        },
      ],
      attachments: [],
      composerValue: '',
      conversations: workspaceConversations,
      isIncognito: false,
      isSending: false,
      messages: baseMessages,
      models,
      onAttachmentCancel: storyAction<[string]>('attachment cancel'),
      onAttachmentCreate: storyAction('attachment create'),
      onAttachmentDownload: storyAction<[string]>('attachment download'),
      onAttachmentRemove: storyAction<[string]>('attachment remove'),
      onAttachmentRetry: storyAction<[string]>('attachment retry'),
      onComposerChange: storyAction<[string]>('composer change'),
      onConversationArchive: storyAction<[string]>('conversation archive'),
      onConversationDelete: storyAction<[string]>('conversation delete'),
      onConversationMoveToProject: storyAction<[string, string | null]>('conversation move'),
      onConversationRename: storyAction<[string, string?]>('conversation rename'),
      onConversationRestore: storyAction<[string]>('conversation restore'),
      onConversationSelect: storyAction<[string]>('conversation select'),
      onConversationShare: (conversationId) => ({
        id: `share-${conversationId}`,
        conversationId,
        title: 'Story share',
        url: 'https://example.test/share/story',
        createdAt: storyTimestamp,
        updatedAt: storyTimestamp,
      }),
      onConversationStar: storyAction<[string, boolean]>('conversation star'),
      onIncognitoChange: storyAction<[boolean]>('incognito change'),
      onMenuChange: storyAction<['add' | 'model' | null]>('menu change'),
      onMessageEdit: storyAction<[TranscriptMessage]>('message edit'),
      onMessageFeedback: storyAction<[string, 'positive' | 'negative' | null]>('message feedback'),
      onMessageReadAloud: storyAction<[TranscriptMessage]>('message read aloud'),
      onMessageRetry: storyAction<[TranscriptMessage]>('message retry'),
      onMessageVersionChange: storyAction<[string, number]>('message version change'),
      onSendMessage: storyAction('send message'),
      onSharedChatRevoke: (sharedChatId) => ({
        id: sharedChatId,
        conversationId: 'conversation-1',
        title: 'Story share',
        url: 'https://example.test/share/story',
        createdAt: storyTimestamp,
        updatedAt: storyTimestamp,
        revokedAt: storyTimestamp,
      }),
      onSuggestionSelect: storyAction<[string]>('suggestion select'),
      sharedChats: [
        {
          id: 'share-conversation-1',
          conversationId: 'conversation-1',
          title: 'Release audit share',
          url: 'https://example.test/share/release-audit',
          createdAt: storyTimestamp,
          updatedAt: storyTimestamp,
        },
      ],
      ...overrides.chat,
    },
    directory: {
      connectors,
      customizeView: 'overview',
      onConnectorCreate: async () => connectors[0],
      onConnectorDirectoryBrowse: storyAction('connector browse'),
      onConnectorStatusChange: storyAction('connector status change'),
      onCustomConnectorOpen: storyAction('custom connector open'),
      onCustomConnectorSubmit: storyAction('custom connector submit'),
      onPluginCreate: async () => plugins[0],
      onPluginStatusChange: storyAction('plugin status change'),
      onSkillCreate: async () => skills[0],
      onSkillStatusChange: storyAction('skill status change'),
      plugins,
      skills,
      ...overrides.directory,
    },
    projects: {
      activeProjectId: undefined,
      codeBranches,
      codeRepositories,
      onProjectArchive: storyAction('project archive'),
      onProjectCreate: storyAction('project create'),
      onProjectCreateOpen: storyAction('project create open'),
      onProjectCustomConnectorOpen: storyAction('project custom connector open'),
      onProjectCustomConnectorSubmit: storyAction('project custom connector submit'),
      onProjectDelete: storyAction('project delete'),
      onProjectDirectoryBrowse: storyAction('project directory browse'),
      onProjectDirectoryConnectorSyncCreate: storyAction('project connector sync create'),
      onProjectGitHubBrowse: storyAction('project github browse'),
      onProjectGitHubImport: storyAction('project github import'),
      onProjectKnowledgeCreate: storyAction('project knowledge create'),
      onProjectKnowledgeDelete: storyAction('project knowledge delete'),
      onProjectSelect: storyAction<[string]>('project select'),
      onProjectSortChange: storyAction('project sort change'),
      onProjectStar: storyAction('project star'),
      onProjectUpdate: storyAction('project update'),
      projectAccess,
      projectConversations: workspaceConversations.slice(0, 4),
      projectDirectoryCardsBySection,
      projectKnowledge,
      projectKnowledgeStats,
      projectSortMode: 'Last updated',
      projectSyncSources,
      projects: workspaceProjects,
      sidebarProjects: workspaceProjects,
      ...overrides.projects,
    },
    settings: {
      accountSessions,
      onSettingsAction: createSettingsActionReceipt,
      onSettingsDataExport: () => dataExportReceipt,
      onSettingsModalChange: storyAction<[boolean, WorkspaceSettingsSection?]>('settings modal change'),
      onSettingsPatch: storyAction('settings patch'),
      onSettingsSave: storyAction<[SettingsSummary]>('settings save'),
      onSettingsSectionChange: storyAction<[WorkspaceSettingsSection]>('settings section change'),
      settings: settingsSummary,
      settingsModalOpen: false,
      settingsModalSection: 'general',
      ...overrides.settings,
    },
    shell: {
      capabilities: {
        artifacts: true,
        attachments: true,
        code: true,
        connectors: true,
        design: true,
        sharedChats: true,
        skills: true,
        streaming: true,
        webSearch: true,
      },
      isWorkspaceLoading: false,
      onRouteChange: storyAction<[WorkspaceRoute, string?]>('route change'),
      onRouteItemSelectionChange: storyAction<[string, boolean]>('route item selection change'),
      onRouteSelectionArchive: storyAction('route selection archive'),
      onRouteSelectionClear: storyAction('route selection clear'),
      onRouteSelectionDelete: storyAction('route selection delete'),
      onRouteSelectionRestore: storyAction('route selection restore'),
      onRouteSelectionSelectAll: storyAction<[string[]]>('route selection select all'),
      onSearchChange: storyAction<[string]>('search change'),
      onSidebarOpenChange: storyAction<[boolean]>('sidebar open change'),
      route: 'new',
      searchQuery: '',
      selectedRouteItemIds: [],
      sidebarOpen: true,
      workspaceError: undefined,
      ...overrides.shell,
    },
  };
}

export const workspaceProps = createWorkspaceProps();
