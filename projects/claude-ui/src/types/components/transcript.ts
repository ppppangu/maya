import type { MaybePromise, Nullable } from '../shared';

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
  streamTools?: TranscriptStreamToolUse[];
  streamToolResults?: TranscriptStreamToolResult[];
  streamArtifacts?: TranscriptStreamArtifact[];
  streamInteraction?: TranscriptStreamInteraction;
  streamCitations?: TranscriptStreamCitation[];
  citations?: TranscriptStreamCitation[];
  messageLimit?: TranscriptStreamMessageLimit;
  stopReason?: TranscriptStreamStopReason;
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

export interface TranscriptStreamToolUse {
  id: string;
  name: string;
  type?: string;
  input?: unknown;
  status?: 'pending' | 'running' | 'complete' | 'error';
}

export interface TranscriptStreamToolResult {
  name: string;
  toolUseId?: string;
  content?: unknown;
  structuredContent?: unknown;
  meta?: unknown;
  isError?: boolean;
}

export interface TranscriptStreamArtifact {
  id: string;
  title: string;
  artifactType: 'document' | 'code' | 'canvas';
  version?: number;
  preview?: string;
}

export interface TranscriptStreamInteraction {
  id: string;
  kind: 'choice';
  prompt: string;
  choices: Array<{ id: string; label: string }>;
}

export interface TranscriptStreamCitationDetail {
  id: string;
  title?: string;
  url?: string;
  metadata?: unknown;
  sourceName?: string;
  sources?: TranscriptStreamCitationSource[];
}

export interface TranscriptStreamCitationSource {
  id?: string;
  title?: string;
  url?: string;
  sourceName?: string;
  metadata?: unknown;
}

export interface TranscriptStreamCitation extends TranscriptStreamCitationDetail {
  ended?: boolean;
  status?: string;
  blockIndex?: number;
  startIndex?: number;
  endIndex?: number;
}

export interface TranscriptStreamMessageLimit {
  kind: 'withinLimit' | 'model' | string;
  claim?: string;
  resetsAt?: string | null;
  remaining?: number | null;
  perModelLimit?: boolean;
}

export type TranscriptMessageErrorCode = 'providerError' | 'rateLimited' | 'backendError' | 'malformedStream';
export type TranscriptStreamStopReason = 'endTurn' | 'stopSequence' | 'maxTokens' | 'error' | string;

export interface TranscriptProps {
  artifacts?: TranscriptArtifact[];
  messages: TranscriptMessage[];
  readOnly?: boolean;
  userRetryVisible?: boolean;
  onArtifactSelect?: (artifactId: Nullable<string>) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: TranscriptMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: Nullable<'positive' | 'negative'>) => MaybePromise<void>;
  onMessageReadAloud?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageRetry?: (message: TranscriptMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
}
