import type {
  ChatStreamArtifact,
  ChatStreamCitation,
  ChatStreamInteraction,
  ChatStreamMessageLimit,
  ChatStreamStopReason,
  ChatStreamToolResult,
  ChatStreamToolUse,
  OfficialGrantableShareGroupsPayload,
  OfficialProjectAccountPayload,
  OfficialProjectRolesPayload,
  StoredMessage as ProtocolStoredMessage,
} from '@maya/assistant-protocol/official';

export interface ProjectAccessSummary {
  projectId: string;
  accounts: OfficialProjectAccountPayload[];
  permissions: string[];
  roleAssignments: OfficialProjectRolesPayload['group_assignments'];
  grantableShareGroups: OfficialGrantableShareGroupsPayload['groups'];
}

export interface StoredMessage extends ProtocolStoredMessage {
  streamTools?: ChatStreamToolUse[];
  streamToolResults?: ChatStreamToolResult[];
  streamArtifacts?: ChatStreamArtifact[];
  streamInteraction?: ChatStreamInteraction;
  streamCitations?: ChatStreamCitation[];
  messageLimit?: ChatStreamMessageLimit;
  stopReason?: ChatStreamStopReason;
}
