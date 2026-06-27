import type {
  TranscriptArtifactVersion,
  TranscriptAttachment,
  TranscriptAttachmentEncoding,
  TranscriptChatPrivacySnapshot,
  TranscriptMessage,
  TranscriptMessageErrorCode,
  TranscriptMessageVersion,
  TranscriptStreamArtifact,
  TranscriptStreamCitation,
  TranscriptStreamCitationDetail,
  TranscriptStreamCitationSource,
  TranscriptStreamInteraction,
  TranscriptStreamMessageLimit,
  TranscriptStreamStopReason,
  TranscriptStreamToolResult,
  TranscriptStreamToolUse,
} from '../../components/transcript';

export type WorkspaceArtifactVersion = TranscriptArtifactVersion;
export type WorkspaceAttachment = TranscriptAttachment;
export type WorkspaceAttachmentEncoding = TranscriptAttachmentEncoding;
export type WorkspaceChatPrivacySnapshot = TranscriptChatPrivacySnapshot;
export type WorkspaceMessage = TranscriptMessage;
export type WorkspaceMessageErrorCode = TranscriptMessageErrorCode;
export type WorkspaceMessageVersion = TranscriptMessageVersion;
export type WorkspaceStreamArtifact = TranscriptStreamArtifact;
export type WorkspaceStreamCitation = TranscriptStreamCitation;
export type WorkspaceStreamCitationDetail = TranscriptStreamCitationDetail;
export type WorkspaceStreamCitationSource = TranscriptStreamCitationSource;
export type WorkspaceStreamInteraction = TranscriptStreamInteraction;
export type WorkspaceStreamMessageLimit = TranscriptStreamMessageLimit;
export type WorkspaceStreamStopReason = TranscriptStreamStopReason;
export type WorkspaceStreamToolResult = TranscriptStreamToolResult;
export type WorkspaceStreamToolUse = TranscriptStreamToolUse;

export interface WorkspaceAttachmentUpload {
  id: string;
  name: string;
  size: number;
  status: 'uploading' | 'error' | 'cancelled';
  progress: number;
  error?: string;
}

export interface WorkspaceSharedChat {
  id: string;
  conversationId?: string;
  title: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  revokedAt?: string | null;
}
