import type {
  TranscriptArtifactVersion,
  TranscriptAttachment,
  TranscriptAttachmentEncoding,
  TranscriptChatPrivacySnapshot,
  TranscriptActivity,
  TranscriptActivityAction,
  TranscriptArtifactPreview,
  TranscriptCitation,
  TranscriptCitationSource,
  TranscriptCompletionReason,
  TranscriptInteraction,
  TranscriptMessage,
  TranscriptMessageErrorCode,
  TranscriptMessageVersion,
  TranscriptToolCall,
  TranscriptToolResult,
  TranscriptUsageNotice,
} from '../../components/transcript';

export type WorkspaceArtifactVersion = TranscriptArtifactVersion;
export type WorkspaceAttachment = TranscriptAttachment;
export type WorkspaceAttachmentEncoding = TranscriptAttachmentEncoding;
export type WorkspaceChatPrivacySnapshot = TranscriptChatPrivacySnapshot;
export type WorkspaceMessage = TranscriptMessage;
export type WorkspaceMessageErrorCode = TranscriptMessageErrorCode;
export type WorkspaceMessageVersion = TranscriptMessageVersion;
export type WorkspaceActivity = TranscriptActivity;
export type WorkspaceActivityAction = TranscriptActivityAction;
export type WorkspaceArtifactPreview = TranscriptArtifactPreview;
export type WorkspaceCitation = TranscriptCitation;
export type WorkspaceCitationSource = TranscriptCitationSource;
export type WorkspaceCompletionReason = TranscriptCompletionReason;
export type WorkspaceInteraction = TranscriptInteraction;
export type WorkspaceToolCall = TranscriptToolCall;
export type WorkspaceToolResult = TranscriptToolResult;
export type WorkspaceUsageNotice = TranscriptUsageNotice;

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
