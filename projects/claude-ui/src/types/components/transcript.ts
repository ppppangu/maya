import type { MaybePromise, Nullable } from '../shared';
import type { ReactNode } from 'react';
import type { AssistantUiLocalization } from '../localization';

export interface TranscriptArtifact {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
  content?: string;
  kind?: 'conversation' | 'project' | 'document' | 'code' | 'canvas';
  artifactVersions?: TranscriptArtifactVersion[];
  activeArtifactVersionIndex?: number;
}

export interface TranscriptArtifactVersion {
  id: string;
  artifactId?: string;
  label: string;
  title: string;
  artifactType?: 'document' | 'code' | 'canvas' | string;
  content?: string;
  preview?: string;
  createdAt: string;
  updatedAt: string;
  current: boolean;
}

export type TranscriptAttachmentEncoding = 'metadata' | 'text' | 'base64';

export interface TranscriptAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  encoding?: TranscriptAttachmentEncoding;
  contentPreview?: string;
  contentDigest?: string;
}

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status?: 'streaming' | 'complete' | 'error';
  attachments?: TranscriptAttachment[];
  privacy?: TranscriptChatPrivacySnapshot;
  feedback?: 'positive' | 'negative';
  readAloudAt?: string;
  versions?: TranscriptMessageVersion[];
  activeVersionIndex?: number;
  errorCode?: TranscriptMessageErrorCode;
  retryAfterMs?: number;
  recoverable?: boolean;
  activity?: TranscriptActivity[];
  toolCalls?: TranscriptToolCall[];
  toolResults?: TranscriptToolResult[];
  artifactPreviews?: TranscriptArtifactPreview[];
  interaction?: TranscriptInteraction;
  citations?: TranscriptCitation[];
  usageNotice?: TranscriptUsageNotice;
  completionReason?: TranscriptCompletionReason;
}

export interface TranscriptChatPrivacySnapshot {
  dataTrainingEnabled: boolean;
  retentionDays: number;
  attachmentCount: number;
  submittedAt: string;
}

export interface TranscriptMessageVersion {
  id?: string;
  content: string;
  createdAt?: string;
}

export type TranscriptActivityKind = 'agent' | 'tool';

export type TranscriptActivityLifecycle =
  | 'pending'
  | 'running'
  | 'approvalRequested'
  | 'approved'
  | 'denied'
  | 'resumable'
  | 'blocked'
  | 'partial'
  | 'complete'
  | 'error';

export interface TranscriptActivityAction {
  id: string;
  label: string;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}

export interface TranscriptActivityApproval {
  id?: string;
  prompt?: string;
  requestedAt?: string;
  resolvedAt?: string;
  deniedReason?: string;
}

export interface TranscriptActivityError {
  code?: string;
  message?: string;
  recoverable?: boolean;
}

export interface TranscriptActivity {
  id: string;
  kind: TranscriptActivityKind;
  lifecycle: TranscriptActivityLifecycle;
  title: string;
  subtitle?: string;
  detail?: string;
  name?: string;
  approval?: TranscriptActivityApproval;
  error?: TranscriptActivityError;
  actions?: TranscriptActivityAction[];
}

export type TranscriptToolStatus = 'pending' | 'running' | 'complete' | 'error';

export interface TranscriptToolCall {
  id: string;
  name: string;
  label?: string;
  category?: string;
  summary?: string;
  status?: TranscriptToolStatus;
}

export interface TranscriptToolResult {
  id?: string;
  toolCallId?: string;
  name: string;
  label?: string;
  summary?: string;
  status?: 'complete' | 'error';
  itemCount?: number;
}

export interface TranscriptArtifactPreview {
  id: string;
  title: string;
  artifactType: 'document' | 'code' | 'canvas';
  version?: number;
  preview?: string;
}

export interface TranscriptInteraction {
  id: string;
  kind: 'choice';
  prompt: string;
  choices: Array<{ id: string; label: string }>;
}

export interface TranscriptCitation {
  id: string;
  title?: string;
  url?: string;
  sourceName?: string;
  sources?: TranscriptCitationSource[];
  completed?: boolean;
}

export interface TranscriptCitationSource {
  id?: string;
  title?: string;
  url?: string;
  sourceName?: string;
}

export interface TranscriptUsageNotice {
  kind: 'withinLimit' | 'model' | string;
  claim?: string;
  resetsAt?: string | null;
  remaining?: number | null;
  perModelLimit?: boolean;
}

export type TranscriptMessageErrorCode = 'providerError' | 'rateLimited' | 'backendError' | 'malformedStream';
export type TranscriptCompletionReason = 'completed' | 'stopSequence' | 'lengthLimit' | 'error' | string;

export interface TranscriptProps {
  artifacts?: TranscriptArtifact[];
  emptyLabel?: ReactNode;
  initialVisibleMessageCount?: number;
  localization?: AssistantUiLocalization;
  messageWindowing?: boolean;
  messages: TranscriptMessage[];
  readOnly?: boolean;
  userRetryVisible?: boolean;
  visibleMessageIncrement?: number;
  onArtifactSelect?: (artifactId: Nullable<string>) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: TranscriptMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: Nullable<'positive' | 'negative'>) => MaybePromise<void>;
  onMessageReadAloud?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageRetry?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
  onActivityAction?: (
    message: TranscriptMessage,
    activity: TranscriptActivity,
    action: TranscriptActivityAction,
  ) => MaybePromise<void>;
}
