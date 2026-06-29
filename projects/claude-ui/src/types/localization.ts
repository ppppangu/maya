import type { ReactNode } from 'react';

export type AssistantUiTextDirection = 'ltr' | 'rtl' | 'auto';
export type AssistantUiTranslateValue = string | number;
export type AssistantUiTranslateValues = Record<string, AssistantUiTranslateValue>;

export interface AssistantUiLocalization {
  locale?: string;
  dir?: AssistantUiTextDirection;
  productName?: string;
  assistantName?: string;
  providerName?: string;
  labels?: AssistantUiLocalizationLabels;
  translate?: (key: string, fallback: string, values?: AssistantUiTranslateValues) => string;
  formatDate?: (value?: string) => string;
  formatBytes?: (value: number) => string;
}

export interface AssistantUiLocalizationLabels {
  auth?: AssistantUiAuthLabels;
  composer?: AssistantUiComposerLabels;
  message?: AssistantUiMessageLabels;
  routeList?: AssistantUiRouteListLabels;
  settings?: AssistantUiSettingsLabels;
  sharedChat?: AssistantUiSharedChatLabels;
  transcript?: AssistantUiTranscriptLabels;
  workspace?: AssistantUiWorkspaceLabels;
}

export interface AssistantUiAuthLabels {
  mainLabel?: string;
  brandLabel?: string;
  headline?: ReactNode;
  subtitle?: ReactNode;
  continueWithGoogle?: ReactNode;
  divider?: ReactNode;
  emailLabel?: string;
  emailAriaLabel?: string;
  emailPlaceholder?: string;
  continueWithEmail?: ReactNode;
  continueWithSso?: ReactNode;
  legalNotice?: ReactNode;
  downloadDesktop?: ReactNode;
}

export interface AssistantUiComposerLabels {
  regionLabel?: string;
  textareaLabel?: string;
  placeholder?: string;
  submittingStatus?: string;
  submitErrorFallback?: string;
}

export interface AssistantUiTranscriptLabels {
  emptyLabel?: ReactNode;
  logLabel?: string;
  showOlderMessages?: (count: number) => string;
  hiddenMessages?: (count: number) => string;
  scrollToBottom?: string;
}

export interface AssistantUiMessageLabels {
  actionsLabel?: string;
  retry?: string;
  edit?: string;
  copy?: string;
  copied?: string;
  copyReceipt?: string;
  readAloud?: string;
  positiveFeedback?: string;
  negativeFeedback?: string;
  userMessageHeading?: string;
  assistantMessageHeading?: string;
  thinking?: string;
  responseStreamFailed?: string;
  rateLimitReached?: string;
  providerInterrupted?: string;
  malformedStream?: string;
  backendError?: string;
  retryAfter?: (seconds: number) => string;
  retryAvailable?: string;
  notRecoverable?: string;
  codeLabel?: (language: string) => string;
  diagramCodeLabel?: string;
  diagramPreviewLabel?: string;
  diagramRenderedLabel?: string;
  diagramRenderingLabel?: string;
  diagramFallbackPreviewLabel?: string;
  diagramRenderFailed?: (message: string) => string;
  diagramPreviewEmptyLabel?: string;
  copyCode?: string;
  copiedCode?: string;
  codeCopiedReceipt?: string;
  filesLabel?: string;
  submittedFile?: (name: string) => string;
  attachmentEncoding?: (encoding?: string) => string;
  download?: string;
  downloadItem?: (name: string) => string;
  artifact?: (title: string) => string;
  view?: string;
  viewItem?: (title: string) => string;
  downloadAll?: string;
  artifactPreviewAvailable?: string;
  artifactPreviewMeta?: (artifactType: string) => string;
  messageVersionsLabel?: string;
  versions?: string;
  currentMessageVersion?: string;
  previousVersion?: string;
  nextVersion?: string;
  messageLimitResetsAt?: (date: string) => string;
  toolResultMeta?: (state: string, itemCount?: number, itemLabel?: string) => string;
  toolStatusMeta?: (category: string, status: string) => string;
}

export interface AssistantUiRouteListLabels {
  ariaLabel?: string;
  emptyLabel?: ReactNode;
  selectItem?: (title: string) => string;
  showingItems?: (visible: number, total: number) => string;
  showMore?: string;
}

export interface AssistantUiSharedChatLabels {
  mainLabel?: string;
  titleFallback?: string;
  metadataLabel?: string;
  messageCount?: (count: number) => string;
  sharedAt?: (date: string) => string;
  revokedAt?: (date: string) => string;
  anyoneCanView?: string;
  newChat?: string;
  loadingTitle?: string;
  loadingDetail?: string;
  unavailableTitle?: string;
  unavailableAction?: string;
  revokedTitle?: string;
  revokedDetail?: string;
  openOriginal?: string;
  emptyTitle?: string;
  emptyDetail?: string;
  shareDialogLabel?: string;
  closeShareDialog?: string;
  shareChat?: string;
  creatingLink?: string;
  shareFailed?: string;
  shareRequestFailed?: string;
  revokeRequestFailed?: string;
  done?: string;
  sharedChatLink?: string;
  sharedChatRevoked?: string;
  linkInactive?: string;
  anyoneWithLinkCanView?: string;
  copy?: string;
  copied?: string;
  linkCopied?: string;
  copyUnavailable?: string;
  revokeLink?: string;
}

export interface AssistantUiWorkspaceLabels {
  sidebarLabel?: string;
  search?: string;
  openSidebar?: string;
  closeSidebar?: string;
  useIncognito?: string;
  exitIncognito?: string;
  statusRetry?: string;
  statusRetrying?: string;
  statusLoading?: string;
  statusRefreshing?: string;
  statusDegraded?: string;
  statusUnavailable?: string;
  chatPromptLabel?: string;
  projectPromptLabel?: string;
  incognitoComposerPlaceholder?: string;
  projectComposerPlaceholder?: string;
}

export interface AssistantUiSettingsLabels {
  dialogLabel?: string;
  close?: string;
  saveFailed?: string;
  actionFailed?: string;
  dataExportFailed?: string;
  searchLabel?: string;
  searchPlaceholder?: string;
  searchResultsLabel?: string;
  noSearchResults?: string;
  sectionsLabel?: string;
  settingsNavLabel?: string;
  customizeNavLabel?: string;
  sectionLabel?: (section: string, fallback: string) => string;
  actionResultLabel?: (title: string) => string;
  actionStatusComplete?: string;
  actionStatusAttention?: string;
  actionDone?: string;
  activeSessions?: string;
  currentSession?: string;
  unknownLocation?: string;
  sessionLogout?: string;
  sessionTerminate?: string;
  sessionActionsCurrent?: (title: string) => string;
  sessionActionsFor?: (title: string, createdAt: string) => string;
}
