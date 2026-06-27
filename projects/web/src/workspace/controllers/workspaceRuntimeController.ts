import { useMemo } from 'react';
import type { ChatClientContext } from '@maya/assistant-protocol/official';
import type { WorkspaceRoute } from '@maya/assistant-ui/routes';

import { HttpChatBackendAdapter } from '../adapters/chatBackend';
import {
  HttpWorkspaceBackendAdapter,
  type AttachmentDownloadPayload,
  type AttachmentSummary,
  type ArtifactDownloadPayload,
  type ArtifactSummary,
  type ConversationSummary,
  type CodeBranchSummary,
  type CodeRepositorySummary,
  type CodeRouteSnapshot,
  type DataExportPayload,
  type ProjectKnowledgeStatsSummary,
  type ProjectKnowledgeSummary,
  type ProjectSummary,
  type SharedChatDetail,
  type SharedChatSummary,
  type PluginSummary,
  type SkillSummary,
  type WorkspaceSnapshot,
} from '../adapters/workspaceBackend';
import type { StoredMessage } from '../domainTypes';
import {
  githubSyncCreateRequestFromUrl,
  isConnectorStatus,
  isPluginStatus,
  isSkillStatus,
  mergeWorkspaceStreamMetadata,
  projectDirectoryConnectorSyncCreateRequest,
  renderingModeForRoute,
  toBackendSettingsActionId,
  toBackendSettingsState,
  toProjectAccessSummary,
  toProjectSyncSourceItem,
  toWorkspaceProjectAccess,
  toSettingsSummary,
  toWorkspaceMessage,
  toWorkspaceSettingsActionReceipt,
  workspaceDefaultModels,
  workspaceProjectDirectoryCardsBySection,
  workspaceDefaultSessionCapabilities,
  workspaceDefaultSettingsState,
  workspaceStreamDeltaText,
  workspaceStreamHasMetadata,
  toWorkspaceConnector,
} from '../mappers/workspaceUiMapper';

export type {
  AttachmentDownloadPayload,
  AttachmentSummary,
  ArtifactDownloadPayload,
  ArtifactSummary,
  ConversationSummary,
  CodeBranchSummary,
  CodeRepositorySummary,
  CodeRouteSnapshot,
  DataExportPayload,
  ProjectKnowledgeStatsSummary,
  ProjectKnowledgeSummary,
  ProjectSummary,
  SharedChatDetail,
  SharedChatSummary,
  PluginSummary,
  SkillSummary,
  StoredMessage,
  WorkspaceSnapshot,
};

export type WorkspaceProjectDetailBundle = Awaited<ReturnType<HttpWorkspaceBackendAdapter['getProjectDetail']>>;

export function useWorkspaceRuntimeController() {
  return useMemo(
    () => ({
      chatAdapter: new HttpChatBackendAdapter(),
      workspaceAdapter: new HttpWorkspaceBackendAdapter(),
      ui: workspaceRuntimeUi,
    }),
    [],
  );
}

export const workspaceRuntimeUi = {
  chatClientContext,
  githubSyncCreateRequestFromUrl,
  isConnectorStatus,
  isPluginStatus,
  isSkillStatus,
  mergeWorkspaceStreamMetadata,
  projectDirectoryConnectorSyncCreateRequest,
  renderingModeForRoute,
  toBackendSettingsActionId,
  toBackendSettingsState,
  toProjectAccessSummary,
  toProjectSyncSourceItem,
  toWorkspaceConnector,
  toWorkspaceProjectAccess,
  toSettingsSummary,
  toWorkspaceMessage,
  toWorkspaceSettingsActionReceipt,
  workspaceDefaultModels,
  workspaceProjectDirectoryCardsBySection,
  workspaceDefaultSessionCapabilities,
  workspaceDefaultSettingsState,
  workspaceStreamDeltaText,
  workspaceStreamHasMetadata,
} as const;

function chatClientContext(route: WorkspaceRoute, activeProjectId?: string): ChatClientContext {
  const effectiveRoute = activeProjectId ? 'project' : route === 'code' || route === 'design' ? route : 'chat';
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const locale = navigator.language || 'en';
  return {
    app: 'assistant-web',
    route: effectiveRoute,
    timezone,
    locale,
    viewport: {
      width: Math.max(0, Math.round(window.innerWidth)),
      height: Math.max(0, Math.round(window.innerHeight)),
      pixelRatio: Number(window.devicePixelRatio.toFixed(2)),
    },
  };
}
