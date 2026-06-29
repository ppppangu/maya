import type {
  AssistantUiAuthLabels,
  AssistantUiComposerLabels,
  AssistantUiLocalization,
  AssistantUiMessageLabels,
  AssistantUiRouteListLabels,
  AssistantUiSettingsLabels,
  AssistantUiSharedChatLabels,
  AssistantUiTextDirection,
  AssistantUiTranslateValues,
  AssistantUiTranscriptLabels,
  AssistantUiWorkspaceLabels,
} from './types/localization';

type ResolvedLabels<T extends object> = { [Key in keyof T]-?: Exclude<T[Key], undefined> };
type ResolvedAuthLabels = Omit<ResolvedLabels<AssistantUiAuthLabels>, 'legalNotice'> & Pick<AssistantUiAuthLabels, 'legalNotice'>;
type InternalWorkspaceLabels = ResolvedLabels<AssistantUiWorkspaceLabels> & {
  addConnector: string;
  addCustomConnector: string;
  addFiles: string;
  addFilesOrPhotos: string;
  addMenu: string;
  addFromGitHub: string;
  addPlugins: string;
  addSkill: string;
  addToProject: string;
  allChats: string;
  allProjects: string;
  archive: string;
  archiveItem: (title: string) => string;
  attachedFiles: string;
  attachmentUploadCancelled: string;
  attachmentUploadFailed: string;
  availabilityUnavailable: string;
  browseConnectors: string;
  cancel: string;
  cancelAttachment: (name: string) => string;
  chatHistoryLabel: string;
  chatListActionsColumn: string;
  chatListChatColumn: string;
  chatListLabel: string;
  chatListSelectColumn: string;
  chatName: string;
  chooseFiles: string;
  clear: string;
  clearSearch: string;
  composerDisclaimer: string;
  createArtifact: string;
  customizeConnectors: string;
  customizePlugins: string;
  customizeSkills: string;
  delete: string;
  deleteItem: (title: string) => string;
  deselectItem: (title: string) => string;
  dismiss: string;
  dismissAttachment: (name: string) => string;
  download: string;
  downloadItem: (title: string) => string;
  effort: string;
  effortDefault: string;
  effortMax: string;
  filterAll: string;
  filterArchived: string;
  filterBy: (mode: string) => string;
  filterStarred: string;
  groupBy: string;
  groupDate: string;
  groupEarlier: string;
  groupNoProject: string;
  groupNone: string;
  groupPrevious7Days: string;
  groupProject: string;
  groupToday: string;
  groupYesterday: string;
  incognitoChat: string;
  incognitoGreeting: string;
  incognitoLearnMore: string;
  incognitoNotice: string;
  learnMore: string;
  manageShare: string;
  manageShareFor: (title: string) => string;
  manageSkills: string;
  modelSelector: (model: string, effort: string) => string;
  moreModels: string;
  moreOptionsFor: (title: string) => string;
  moveChat: string;
  moveChatDetail: string;
  newCanvas: string;
  newProject: string;
  newSession: string;
  noChatsFound: string;
  noItemsSelected: (noun: string) => string;
  noMatchingProjects: string;
  open: string;
  openItem: (title: string) => string;
  openProject: (title: string) => string;
  products: string;
  projectContext: string;
  projectFileSavedSize: (size: string) => string;
  projectsShortcuts: string;
  recents: string;
  rename: string;
  renameChat: (title: string) => string;
  renameItem: (title: string) => string;
  recordVoice: string;
  research: string;
  restore: string;
  routeArtifacts: string;
  routeArtifactsEyebrow: string;
  routeBulkActionsLabel: (noun: string) => string;
  routeChats: string;
  routeCode: string;
  routeComposerEyebrow: string;
  routeCustomize: string;
  routeCustomizeEyebrow: string;
  routeDesign: string;
  routeHistoryEyebrow: string;
  routeNewChat: string;
  routeNounArtifacts: string;
  routeNounChats: string;
  routeNounProjects: string;
  routeProductsEyebrow: string;
  routeProjects: string;
  routeProjectsEyebrow: string;
  searchChats: string;
  searchChatsPlaceholder: string;
  searchOrCreateProject: string;
  searchRoute: (title: string) => string;
  selectAll: string;
  selectChat: (title: string) => string;
  selectChats: string;
  selectItem: (title: string) => string;
  selectProject: string;
  selectedCount: (count: number) => string;
  sendMessage: string;
  settings: string;
  shareChat: string;
  shareItem: (title: string) => string;
  shared: string;
  showMoreItems: (count: number) => string;
  sidebarSearchChat: string;
  sidebarSearchClose: string;
  sidebarSearchEnter: string;
  sidebarSearchLabel: string;
  sidebarSearchNoResults: string;
  sidebarSearchProject: string;
  sidebarSearchResults: string;
  skillCreator: string;
  skills: string;
  starChat: string;
  start: string;
  suggestionAssistantChoice: (assistantName: string) => string;
  suggestionCode: string;
  suggestionLearn: string;
  suggestionLifeStuff: string;
  suggestionWrite: string;
  takeScreenshot: string;
  unstarChat: string;
  update: string;
  uploadProgressFor: (name: string) => string;
  uploadingAttachment: (progress: number) => string;
  retryAttachment: (name: string) => string;
  retryUpload: string;
  removeAttachment: (name: string) => string;
  voiceMode: string;
  webSearch: string;
  welcome: (displayName: string) => string;
};

type AssistantUiResolvedText = {
  assistantName: string;
  dir?: AssistantUiTextDirection;
  formatBytes: (value: number) => string;
  formatDate: (value?: string) => string;
  locale?: string;
  productName: string;
  providerName: string;
  translate: (key: string, fallback: string, values?: AssistantUiTranslateValues) => string;
  auth: ResolvedAuthLabels;
  composer: ResolvedLabels<AssistantUiComposerLabels>;
  message: ResolvedLabels<AssistantUiMessageLabels>;
  routeList: ResolvedLabels<AssistantUiRouteListLabels>;
  settings: ResolvedLabels<AssistantUiSettingsLabels>;
  sharedChat: ResolvedLabels<AssistantUiSharedChatLabels>;
  transcript: ResolvedLabels<AssistantUiTranscriptLabels>;
  workspace: InternalWorkspaceLabels;
};

export const defaultAssistantUiText: AssistantUiResolvedText = {
  assistantName: 'Claude',
  productName: 'Claude',
  providerName: 'Anthropic',
  formatBytes: defaultFormatBytes,
  formatDate: defaultFormatDate,
  translate: (_key, fallback) => fallback,
  auth: {
    mainLabel: 'Sign in',
    brandLabel: 'Claude',
    headline: 'Think fast,\nbuild faster',
    subtitle: 'Brainstorm in chat, build in Cowork',
    continueWithGoogle: 'Continue with Google',
    divider: 'OR',
    emailLabel: 'Email',
    emailAriaLabel: 'Email',
    emailPlaceholder: 'Enter your email',
    continueWithEmail: 'Continue with email',
    continueWithSso: 'Continue with SSO',
    downloadDesktop: 'Download desktop app',
  },
  composer: {
    regionLabel: 'Composer',
    textareaLabel: 'Write your prompt to Claude',
    placeholder: 'Write your prompt to Claude',
    submittingStatus: 'Sending message...',
    submitErrorFallback: 'Message request failed.',
  },
  message: {
    actionsLabel: 'Message actions',
    retry: 'Retry',
    edit: 'Edit',
    copy: 'Copy',
    copied: 'Copied',
    copyReceipt: 'Message copied.',
    readAloud: 'Read aloud',
    positiveFeedback: 'Give positive feedback',
    negativeFeedback: 'Give negative feedback',
    userMessageHeading: 'User message',
    assistantMessageHeading: 'Assistant response',
    thinking: 'Thinking...',
    responseStreamFailed: 'The response stream failed.',
    rateLimitReached: 'Rate limit reached',
    providerInterrupted: 'Provider interrupted',
    malformedStream: 'Malformed stream',
    backendError: 'Backend error',
    retryAfter: (seconds) => `Retry after ${seconds}s`,
    retryAvailable: 'Retry available',
    notRecoverable: 'Not recoverable',
    codeLabel: (language) => `${language} code block`,
    diagramCodeLabel: 'Diagram code',
    diagramPreviewLabel: 'Diagram preview',
    diagramRenderedLabel: 'Rendered diagram',
    diagramRenderingLabel: 'Rendering diagram',
    diagramFallbackPreviewLabel: 'Diagram fallback preview',
    diagramRenderFailed: (message) => `Diagram render failed: ${message}`,
    diagramPreviewEmptyLabel: 'Diagram preview',
    copyCode: 'Copy code',
    copiedCode: 'Copied code',
    codeCopiedReceipt: 'Code copied.',
    filesLabel: 'Files',
    submittedFile: (name) => `Submitted file ${name}`,
    attachmentEncoding: (encoding) => {
      if (encoding === 'base64') return 'Binary';
      if (encoding === 'text') return 'Text';
      return 'Attachment';
    },
    download: 'Download',
    downloadItem: (name) => `Download ${name}`,
    artifact: (title) => `Artifact ${title}`,
    view: 'View',
    viewItem: (title) => `View ${title}`,
    downloadAll: 'Download all',
    artifactPreviewAvailable: 'Artifact preview available.',
    artifactPreviewMeta: (artifactType) => `${artifactType} · Preview`,
    messageVersionsLabel: 'Message versions',
    versions: 'Versions',
    currentMessageVersion: 'Current message version',
    previousVersion: 'Previous version',
    nextVersion: 'Next version',
    messageLimitResetsAt: (date) => `Resets ${date}`,
    toolResultMeta: (state, itemCount, itemLabel) => {
      if (itemCount === undefined || itemLabel === undefined) return state;
      return `${state} · ${itemCount} ${itemLabel}`;
    },
    toolStatusMeta: (category, status) => `${category} · ${status}`,
  },
  routeList: {
    ariaLabel: 'Items',
    emptyLabel: 'No items',
    selectItem: (title) => `Select ${title}`,
    showingItems: (visible, total) => `Showing ${visible} of ${total}`,
    showMore: 'Show more',
  },
  settings: {
    dialogLabel: 'Settings',
    close: 'Close',
    saveFailed: 'Save failed',
    actionFailed: 'Action failed',
    dataExportFailed: 'Export failed',
    searchLabel: 'Search settings',
    searchPlaceholder: 'Search',
    searchResultsLabel: 'Settings search results',
    noSearchResults: 'No matching settings',
    sectionsLabel: 'Settings sections',
    settingsNavLabel: 'Settings',
    customizeNavLabel: 'Customize',
    sectionLabel: (_section, fallback) => fallback,
    actionResultLabel: (title) => `${title} result`,
    actionStatusComplete: 'Complete',
    actionStatusAttention: 'Needs confirmation',
    actionDone: 'Done',
    activeSessions: 'Active sessions',
    currentSession: 'Current',
    unknownLocation: 'Unknown location',
    sessionLogout: 'Log out',
    sessionTerminate: 'Terminate',
    sessionActionsCurrent: (title) => `Session actions for ${title} (current session)`,
    sessionActionsFor: (title, createdAt) => `Session actions for ${title} created ${createdAt}`,
  },
  sharedChat: {
    mainLabel: 'Shared chat',
    titleFallback: 'Shared chat',
    metadataLabel: 'Shared chat metadata',
    messageCount: (count) => `${count} message${count === 1 ? '' : 's'}`,
    sharedAt: (date) => `Shared ${date}`,
    revokedAt: (date) => `Revoked ${date}`,
    anyoneCanView: 'Anyone with the link can view',
    newChat: 'New chat',
    loadingTitle: 'Loading shared chat',
    loadingDetail: 'Fetching the read-only transcript.',
    unavailableTitle: 'Shared chat unavailable',
    unavailableAction: 'Start a new chat',
    revokedTitle: 'This shared chat is no longer available',
    revokedDetail: 'The shared-chat link was revoked from Settings or the share dialog.',
    openOriginal: 'Open in workspace',
    emptyTitle: 'No messages in this shared chat',
    emptyDetail: 'The link is active, but the conversation does not contain saved messages yet.',
    shareDialogLabel: 'Share chat',
    closeShareDialog: 'Close share dialog',
    shareChat: 'Share chat',
    creatingLink: 'Creating link...',
    shareFailed: 'Share failed',
    shareRequestFailed: 'Share request failed.',
    revokeRequestFailed: 'Revoke request failed.',
    done: 'Done',
    sharedChatLink: 'Shared chat link',
    sharedChatRevoked: 'Shared chat revoked',
    linkInactive: 'This link is no longer active.',
    anyoneWithLinkCanView: 'Anyone with this link can view the read-only shared chat.',
    copy: 'Copy',
    copied: 'Copied',
    linkCopied: 'Shared chat link copied.',
    copyUnavailable: 'Copy unavailable. The link remains visible.',
    revokeLink: 'Revoke link',
  },
  transcript: {
    emptyLabel: 'No messages yet. Start a conversation or load a transcript to review assistant activity.',
    logLabel: 'Conversation',
    showOlderMessages: (count) => `Show ${count} older messages`,
    hiddenMessages: (count) => `${count} hidden`,
    scrollToBottom: 'Scroll to bottom',
  },
  workspace: {
    sidebarLabel: 'Sidebar',
    search: 'Search',
    groupBy: 'Group by',
    groupNone: 'None',
    groupDate: 'Date',
    groupProject: 'Project',
    groupNoProject: 'No project',
    groupEarlier: 'Earlier',
    groupToday: 'Today',
    groupYesterday: 'Yesterday',
    groupPrevious7Days: 'Previous 7 days',
    openSidebar: 'Open sidebar',
    closeSidebar: 'Close sidebar',
    useIncognito: 'Use incognito',
    exitIncognito: 'Exit incognito',
    products: 'Products',
    recents: 'Recents',
    allChats: 'All chats',
    projectsShortcuts: 'Projects shortcuts',
    allProjects: 'All projects',
    routeNewChat: 'New chat',
    routeChats: 'Chats',
    routeProjects: 'Projects',
    routeArtifacts: 'Artifacts',
    routeCustomize: 'Customize',
    routeCode: 'Code',
    routeDesign: 'Design',
    routeHistoryEyebrow: 'History',
    routeProjectsEyebrow: 'Workspace collections',
    routeArtifactsEyebrow: 'Generated files and canvases',
    routeCustomizeEyebrow: 'Preferences',
    routeProductsEyebrow: 'Products',
    routeComposerEyebrow: 'Composer',
    newProject: 'New project',
    createArtifact: 'Create artifact',
    update: 'Update',
    newSession: 'New session',
    newCanvas: 'New canvas',
    start: 'Start',
    searchRoute: (title: string) => `Search ${title.toLowerCase()}`,
    customizePlugins: 'Plugins',
    customizeSkills: 'Skills',
    customizeConnectors: 'Connectors',
    openProject: (title: string) => `Open project ${title}`,
    open: 'Open',
    moreOptionsFor: (title: string) => `More options for ${title}`,
    chatName: 'Chat name',
    renameChat: (title: string) => `${title}, rename chat`,
    starChat: 'Star',
    unstarChat: 'Unstar',
    shareChat: 'Share',
    manageShare: 'Manage share',
    rename: 'Rename',
    archive: 'Archive',
    restore: 'Restore',
    delete: 'Delete',
    addToProject: 'Add to project',
    chatHistoryLabel: 'Chats',
    chatListLabel: 'Chat list',
    filterBy: (mode: string) => `Filter by ${mode}`,
    filterAll: 'All',
    filterStarred: 'Starred',
    filterArchived: 'Archived',
    selectChats: 'Select chats',
    cancel: 'Cancel',
    searchChats: 'Search your chats',
    searchChatsPlaceholder: 'Search chats...',
    clearSearch: 'Clear search',
    selectChat: (title: string) => `Select ${title}`,
    selectItem: (title: string) => `Select ${title}`,
    deselectItem: (title: string) => `Deselect ${title}`,
    openItem: (title: string) => `Open ${title}`,
    shareItem: (title: string) => `Share ${title}`,
    manageShareFor: (title: string) => `Manage share for ${title}`,
    shared: 'Shared',
    renameItem: (title: string) => `Rename ${title}`,
    archiveItem: (title: string) => `Archive ${title}`,
    deleteItem: (title: string) => `Delete ${title}`,
    downloadItem: (title: string) => `Download ${title}`,
    chatListSelectColumn: 'Select',
    chatListChatColumn: 'Chat',
    chatListActionsColumn: 'Actions',
    noChatsFound: 'No chats found.',
    showMoreItems: (count: number) => `Show ${count} more`,
    routeBulkActionsLabel: (noun: string) => `${noun} batch actions`,
    routeNounChats: 'chats',
    routeNounProjects: 'projects',
    routeNounArtifacts: 'artifacts',
    selectAll: 'Select all',
    selectedCount: (count: number) => `${count} selected`,
    noItemsSelected: (noun: string) => `No ${noun} selected`,
    download: 'Download',
    clear: 'Clear',
    welcome: (displayName: string) => `Welcome, ${displayName}`,
    incognitoGreeting: 'Greetings, whoever you are',
    suggestionWrite: 'Write',
    suggestionLearn: 'Learn',
    suggestionCode: 'Code',
    suggestionLifeStuff: 'Life stuff',
    suggestionAssistantChoice: (assistantName: string) => `${assistantName}'s choice`,
    moveChat: 'Move chat',
    moveChatDetail: 'Select a project to move this chat into.',
    searchOrCreateProject: 'Search or create a project',
    selectProject: 'Select a project',
    noMatchingProjects: 'No matching projects',
    projectFileSavedSize: (size: string) => `${size} saved`,
    statusRetry: 'Retry',
    statusRetrying: 'Retrying...',
    statusLoading: 'Loading workspace...',
    statusRefreshing: 'Refreshing workspace...',
    statusDegraded: 'Workspace data is delayed.',
    statusUnavailable: 'Workspace temporarily unavailable.',
    chatPromptLabel: 'Chat prompt',
    projectPromptLabel: 'Project prompt',
    incognitoComposerPlaceholder: 'How can I help you today?',
    projectComposerPlaceholder: 'How can I help you today?',
    availabilityUnavailable: 'Claude Fable 5 is currently unavailable.',
    learnMore: 'Learn more',
    dismiss: 'Dismiss',
    projectContext: 'Project context',
    incognitoNotice: "Incognito chats aren't saved to history or used to train models.",
    incognitoLearnMore: 'Learn more about how your data is used.',
    incognitoChat: 'Incognito chat',
    composerDisclaimer: 'Claude is AI and can make mistakes. Please double-check responses.',
    chooseFiles: 'Choose files',
    addMenu: 'Add files, connectors, and more',
    addFiles: 'Add files',
    addFilesOrPhotos: 'Add files or photos',
    takeScreenshot: 'Take a screenshot',
    addFromGitHub: 'Add from GitHub',
    skills: 'Skills',
    skillCreator: 'skill-creator',
    manageSkills: 'Manage skills',
    addSkill: 'Add skill',
    addConnector: 'Add connector',
    browseConnectors: 'Browse connectors',
    addCustomConnector: 'Add custom connector',
    addPlugins: 'Add plugins...',
    research: 'Research',
    webSearch: 'Web search',
    modelSelector: (model, effort) => `Model: ${model} ${effort}`,
    settings: 'Settings',
    recordVoice: 'Press and hold to record',
    voiceMode: 'Use voice mode',
    sendMessage: 'Send message',
    effort: 'Effort',
    effortMax: 'Max',
    effortDefault: 'Default',
    moreModels: 'More models',
    attachedFiles: 'Attached files',
    removeAttachment: (name) => `Remove ${name}`,
    uploadProgressFor: (name) => `Upload progress for ${name}`,
    retryAttachment: (name) => `Retry ${name}`,
    cancelAttachment: (name) => `Cancel ${name}`,
    dismissAttachment: (name) => `Dismiss ${name}`,
    retryUpload: 'Retry',
    uploadingAttachment: (progress) => `Uploading ${progress}%`,
    attachmentUploadCancelled: 'Cancelled',
    attachmentUploadFailed: 'Upload failed',
    sidebarSearchClose: 'Close search',
    sidebarSearchLabel: 'Search chats and projects',
    sidebarSearchResults: 'Search results',
    sidebarSearchNoResults: 'No results',
    sidebarSearchProject: 'Project',
    sidebarSearchChat: 'Chat',
    sidebarSearchEnter: 'Enter',
  },
};

export type AssistantUiText = typeof defaultAssistantUiText;

export function resolveAssistantUiText(localization?: AssistantUiLocalization, base: AssistantUiText = defaultAssistantUiText): AssistantUiText {
  const labels = localization?.labels ?? {};
  const locale = localization?.locale ?? base.locale;
  const assistantName = localization?.assistantName ?? base.assistantName;
  const productName = localization?.productName ?? base.productName;
  const providerName = localization?.providerName ?? base.providerName;
  const nameAwareBase =
    base === defaultAssistantUiText &&
    (localization?.assistantName !== undefined || localization?.productName !== undefined || localization?.providerName !== undefined)
      ? defaultTextForNames(base, { assistantName, productName, providerName })
      : base;
  const translate = localization?.translate ?? nameAwareBase.translate;
  const translatedWorkspace = translateWorkspaceLabels(nameAwareBase.workspace, translate);

  return {
    assistantName,
    dir: localization?.dir ?? nameAwareBase.dir,
    formatBytes: localization?.formatBytes ?? nameAwareBase.formatBytes,
    formatDate: localization?.formatDate ?? (localization?.locale ? (value) => defaultFormatDate(value, locale) : nameAwareBase.formatDate),
    locale,
    productName,
    providerName,
    translate,
    auth: mergeDefined(nameAwareBase.auth, labels.auth),
    composer: mergeDefined(nameAwareBase.composer, labels.composer),
    message: mergeDefined(nameAwareBase.message, labels.message),
    routeList: mergeDefined(nameAwareBase.routeList, labels.routeList),
    settings: mergeDefined(nameAwareBase.settings, labels.settings),
    sharedChat: mergeDefined(nameAwareBase.sharedChat, labels.sharedChat),
    transcript: mergeDefined(nameAwareBase.transcript, labels.transcript),
    workspace: mergeDefined(translatedWorkspace, labels.workspace),
  };
}

function mergeDefined<T extends object>(base: T, overrides?: Partial<T>): T {
  if (!overrides) return base;
  const next = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) next[key as keyof T] = value as T[keyof T];
  }
  return next;
}

function translateWorkspaceLabels(workspace: InternalWorkspaceLabels, translate: AssistantUiResolvedText['translate']): InternalWorkspaceLabels {
  const next: Record<string, unknown> = { ...workspace };
  for (const [key, value] of Object.entries(workspace)) {
    if (typeof value === 'string') {
      next[key] = translate(`workspace.${key}`, value);
      continue;
    }
    if (typeof value === 'function') {
      const label = value as (...args: unknown[]) => string;
      next[key] = (...args: unknown[]) => translate(`workspace.${key}`, label(...args), translateValuesForWorkspaceLabel(key, args));
    }
  }
  return next as InternalWorkspaceLabels;
}

const workspaceTranslateValueNames: Record<string, string[]> = {
  archiveItem: ['title'],
  cancelAttachment: ['name'],
  deleteItem: ['title'],
  deselectItem: ['title'],
  dismissAttachment: ['name'],
  downloadItem: ['title'],
  filterBy: ['mode'],
  manageShareFor: ['title'],
  modelSelector: ['model', 'effort'],
  moreOptionsFor: ['title'],
  noItemsSelected: ['noun'],
  openItem: ['title'],
  openProject: ['title'],
  projectFileSavedSize: ['size'],
  removeAttachment: ['name'],
  renameChat: ['title'],
  renameItem: ['title'],
  retryAttachment: ['name'],
  routeBulkActionsLabel: ['noun'],
  searchRoute: ['title'],
  selectChat: ['title'],
  selectItem: ['title'],
  selectedCount: ['count'],
  shareItem: ['title'],
  showMoreItems: ['count'],
  suggestionAssistantChoice: ['assistantName'],
  uploadProgressFor: ['name'],
  uploadingAttachment: ['progress'],
  welcome: ['displayName'],
};

function translateValuesForWorkspaceLabel(key: string, args: unknown[]): AssistantUiTranslateValues | undefined {
  const names = workspaceTranslateValueNames[key];
  if (!names) return undefined;
  const values: AssistantUiTranslateValues = {};
  names.forEach((name, index) => {
    const value = args[index];
    if (typeof value === 'string' || typeof value === 'number') values[name] = value;
  });
  return Object.keys(values).length ? values : undefined;
}

function defaultTextForNames(
  base: AssistantUiText,
  names: {
    assistantName: string;
    productName: string;
    providerName: string;
  },
): AssistantUiText {
  return {
    ...base,
    assistantName: names.assistantName,
    productName: names.productName,
    providerName: names.providerName,
    auth: {
      ...base.auth,
      brandLabel: names.productName,
    },
    composer: {
      ...base.composer,
      textareaLabel: `Write your prompt to ${names.assistantName}`,
      placeholder: `Write your prompt to ${names.assistantName}`,
    },
    message: {
      ...base.message,
      assistantMessageHeading: `${names.assistantName} response`,
      providerInterrupted: `${names.providerName} interrupted`,
    },
    workspace: {
      ...base.workspace,
      availabilityUnavailable: `${names.assistantName} Fable 5 is currently unavailable.`,
      composerDisclaimer: `${names.assistantName} is AI and can make mistakes. Please double-check responses.`,
    },
  };
}

function defaultFormatDate(value?: string, locale?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
}

function defaultFormatBytes(value: number) {
  if (!Number.isFinite(value)) return '0 B';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
