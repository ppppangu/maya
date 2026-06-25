import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import './env.js';
import { claudeModels, isKnownClaudeModel, providerModelMappings } from './modelRegistry.js';
import { streamAssistantResponse } from './provider.js';
import type {
  ChatRequest,
  ChatResponseChunk,
  OfficialChatCompletionFollowupRequest,
  OfficialChatCompletionRequest,
  ArtifactSummary,
  ArtifactVersionSummary,
  OfficialArtifactDeletePayload,
  OfficialArtifactDownloadBundlePayload,
  OfficialArtifactVersionPayload,
  OfficialArtifactVersionsPayload,
  OfficialArtifactDownloadPayload,
  OfficialArtifactListPayload,
  OfficialArtifactResponsePayload,
  ConnectorCreateInput,
  ConnectorSummary,
  ConversationDetail,
  OfficialAccountInvitesPayload,
  OfficialAccountDeletionAllowedPayload,
  OfficialAccountProfilePayload,
  OfficialBillingGiftPurchaseEligibilityPayload,
  OfficialActiveSessionsPayload,
  OfficialClaudeCodeUserSettingsPayload,
  OfficialClaudeCodeRepositoryListPayload,
  OfficialClaudeCodeRepositoryPayload,
  OfficialClaudeWebExperiencePayload,
  OfficialProjectAccountPayload,
  OfficialProjectAccountsPayload,
  OfficialProjectCountPayload,
  OfficialProjectDeletePayload,
  OfficialProjectDetailPayload,
  OfficialProjectDocumentCreateRequest,
  OfficialProjectDocumentDeletePayload,
  OfficialProjectDocumentListPayload,
  OfficialProjectDocumentPayload,
  OfficialProjectDocumentResponsePayload,
  OfficialProjectFileListPayload,
  OfficialProjectFilePayload,
  OfficialProjectGDriveSyncConfig,
  OfficialProjectGitHubSyncConfig,
  OfficialProjectListPayload,
  OfficialProjectMcpResourceSyncConfig,
  OfficialProjectPermissionsPayload,
  OfficialProjectRolesPayload,
  OfficialProjectSyncCreateRequest,
  OfficialProjectSyncDeleteManyRequest,
  OfficialProjectSyncSourceType,
  OfficialProjectSyncStatusState,
  OfficialProjectSyncUpdateRequest,
  OfficialProjectSyncTriggerRequest,
  OfficialSyncSettingsPayload,
  OfficialAppStartPayload,
  OfficialArtifactCreateRequest,
  OfficialArtifactDownloadBundleRequest,
  OfficialArtifactUpdateRequest,
  OfficialAuthStartReceipt,
  OfficialAuthStartRequest,
  OfficialAuthStartResponsePayload,
  OfficialAttachmentCreateRequest,
  OfficialAttachmentDownloadPayload,
  OfficialAttachmentListPayload,
  OfficialAttachmentResponsePayload,
  ProjectKnowledgeSummary,
  ProjectSummary,
  ProviderConfig,
  RemoteServerCreateInput,
  RemoteServerSummary,
  ChatMockStreamScenario,
  ChatStreamCitation,
  ChatStreamArtifact,
  ChatStreamInteraction,
  ChatStreamMessageLimit,
  ChatStreamStopReason,
  ChatStreamToolResult,
  ChatStreamToolUse,
  MessageUpdateInput,
  OfficialConnectorCreateRequest,
  OfficialConnectorListPayload,
  OfficialConnectorResponsePayload,
  OfficialConnectorUpdateRequest,
  OfficialConversationListPayload,
  OfficialConversationDetailPayload,
  OfficialConversationDeletePayload,
  OfficialConversationResponsePayload,
  OfficialConversationTitleResponsePayload,
  OfficialConversationTitleRequest,
  OfficialConversationUpdateRequest,
  OfficialConsumerPricingRequest,
  OfficialConsumerPricingPayload,
  OfficialCoworkSettingsPayload,
  OfficialCurrentUserAccessPayload,
  OfficialDataExportResponsePayload,
  OfficialDirectoryServersPayload,
  OfficialGrantableShareGroupsPayload,
  OfficialHealthPayload,
  OfficialGitHubReposPayload,
  OfficialGitHubBranchesPayload,
  OfficialGitHubSyncAuthPayload,
  OfficialKycStatusPayload,
  OfficialLegacyProjectListPayload,
  OfficialMarketplaceDetailPayload,
  OfficialMarketplaceListPayload,
  OfficialMemoryPayload,
  OfficialMemorySettingsPayload,
  OfficialMessageResponsePayload,
  OfficialMessageUpdateRequest,
  OfficialNotificationChannelsPayload,
  OfficialNotificationChannelsRequest,
  OfficialNotificationPreferencesPayload,
  OfficialMcpBootstrapPayload,
  OfficialMcpBootstrapStreamEvent,
  OfficialMcpBootstrapStreamServerBasePayload,
  OfficialMcpBootstrapStreamServerListItemPayload,
  OfficialOAuthTokensPayload,
  OfficialOrganizationsDiscoverablePayload,
  OfficialOrganizationDetailsPayload,
  OfficialOverageCreditGrantPayload,
  OfficialOverageSpendLimitPayload,
  OfficialPendingDomainClaimPayload,
  OfficialPaymentMethodPayload,
  OfficialPluginCreateRequest,
  OfficialPluginListPayload,
  OfficialPluginResponsePayload,
  OfficialPluginUpdateRequest,
  OfficialProjectKnowledgeCreateRequest,
  OfficialProjectKnowledgeDeletePayload,
  OfficialProjectKnowledgeListPayload,
  OfficialProjectKnowledgeResponsePayload,
  OfficialProjectKnowledgeStatsPayload,
  OfficialProjectMutationRequest,
  OfficialProjectConversationRow,
  OfficialProjectConversationsPayload,
  OfficialRemoteServerCreateRequest,
  OfficialRemoteServerDeletePayload,
  OfficialSettingsActionRequest,
  OfficialSettingsActionResponsePayload,
  OfficialSettingsUpdateRequest,
  OfficialSharedChatListPayload,
  OfficialSharedChatResponsePayload,
  OfficialSkillCreateRequest,
  OfficialSkillListPayload,
  OfficialSkillResponsePayload,
  OfficialSkillUpdateRequest,
  OfficialProjectSyncDeleteManyPayload,
  OfficialProjectSyncSourceDeletePayload,
  OfficialProjectSyncSourceListPayload,
  OfficialProjectSyncSourceResponsePayload,
  OfficialProjectSyncStatusPayload,
  OfficialProjectSyncTriggerPayload,
  OfficialPausedSubscriptionDetailsPayload,
  OfficialPrepaidCreditsPayload,
  OfficialRavenEligibilityPayload,
  OfficialReferralEligibilityPayload,
  OfficialRemoteServerListPayload,
  OfficialRemoteServerResponsePayload,
  OfficialSharesPayload,
  OfficialSharedChatDetailPayload,
  SettingsActionId,
  SettingsState,
  SharedChatDetail,
  PluginCreateInput,
  PluginSummary,
  SkillCreateInput,
  SkillSummary,
  OfficialStripeBalancePayload,
  OfficialStarterProjectPayload,
  OfficialSubscriptionDetailsPayload,
  OfficialTokenBakeoffPayload,
  OfficialUsagePayload,
  OfficialActiveSessionPayload,
  StoredMessage,
  StoredMessageContentBlock,
} from './protocol.js';
import {
  defaultEffortForClaudeModel,
  defaultSettingsState,
  defaultOfficialProjectToolManifest,
  defaultOfficialToolManifest,
  defaultSessionCapabilities,
  defaultUsageViewState,
  chatStreamContentBlockDelta,
  chatStreamContentBlockDeltaText,
  chatStreamMessageStopReason,
  isChatMockStreamScenario,
  isSettingsActionId,
  officialArtifactDownloadBundleKeys,
  officialArtifactDownloadBundleRequestBody,
  officialArtifactCreateKeys,
  officialArtifactCreateRequestBody,
  officialArtifactUpdateKeys,
  officialArtifactUpdateRequestBody,
  officialAuthStartKeys,
  officialAuthStartRequestBody,
  officialAttachmentCreateKeys,
  officialAttachmentCreateRequestBody,
  officialChatCompletionCreateConversationKeys,
  officialChatCompletionFollowupKeys,
  officialChatCompletionFollowupRequestBody,
  officialChatCompletionKeys,
  officialChatCompletionRequestBody,
  officialChatStreamPayload,
  officialConsumerPricingKeys,
  officialConsumerPricingRequestBody,
  officialConnectorCreateKeys,
  officialConnectorCreateRequestBody,
  officialConnectorUpdateKeys,
  officialConnectorUpdateRequestBody,
  officialConversationTitleKeys,
  officialConversationTitleRequestBody,
  officialConversationUpdateKeys,
  officialConversationUpdateRequestBody,
  officialDirectoryServers,
  officialProjectDirectoryCardsBySection,
  officialMessageUpdateKeys,
  officialMessageUpdateRequestBody,
  officialMcpBootstrapStreamEventTypes,
  officialNotificationChannelsKeys,
  officialNotificationChannelsRequestBody,
  officialPluginCreateKeys,
  officialPluginCreateRequestBody,
  officialPluginUpdateKeys,
  officialPluginUpdateRequestBody,
  officialProjectDocumentCreateKeys,
  officialProjectDocumentCreateRequestBody,
  officialProjectGDriveSyncCreateRequestBody,
  officialProjectGitHubSyncCreateRequestBody,
  officialProjectKnowledgeCreateKeys,
  officialProjectKnowledgeCreateRequestBody,
  officialProjectMcpResourceSyncCreateRequestBody,
  officialProjectMutationKeys,
  officialProjectMutationRequestBody,
  officialProjectPermissions,
  officialProjectSyncCreateKeys,
  officialProjectSyncCreateRequestBody,
  officialProjectSyncDeleteManyKeys,
  officialProjectSyncDeleteManyRequestBody,
  officialProjectSyncTriggerKeys,
  officialProjectSyncTriggerRequestBody,
  officialProjectSyncSourceTypes,
  officialProjectSyncStatusStates,
  officialProjectSyncUpdateKeys,
  officialProjectSyncUpdateRequestBody,
  officialRemoteServerCreateKeys,
  officialRemoteServerCreateRequestBody,
  officialSettingsActionKeys,
  officialSettingsActionRequestBody,
  officialSettingsUpdateRequestBody,
  officialSettingsWireKeys,
  officialSkillCreateKeys,
  officialSkillCreateRequestBody,
  officialSkillUpdateKeys,
  officialSkillUpdateRequestBody,
} from './protocol.js';
import { ClaudeWorkspaceStore } from './store.js';

const port = Number(process.env.PORT ?? 8787);
const maxAttachmentBytes = 5 * 1024 * 1024;
const defaultStorePath = fileURLToPath(new URL('../../../.tmp/assistant-backend-store.json', import.meta.url));
const defaultOrganizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const defaultAccountId = process.env.CLAUDE_ACCOUNT_ID ?? '00000000-0000-4000-8000-000000000001';
const store = new ClaudeWorkspaceStore(process.env.ASSISTANT_STORE_PATH ?? defaultStorePath);
const officialOrganizationPathSegment = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const officialOrganizationIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const organizationScopedPathPatterns = [
  /^\/api\/organizations\/([^/]+)(?:\/|$)/,
  /^\/edge-api\/bootstrap\/([^/]+)(?:\/|$)/,
  /^\/api\/accounts\/([^/]+)(?:\/|$)/,
  /^\/api\/billing\/([^/]+)(?:\/|$)/,
  /^\/api\/stripe\/([^/]+)(?:\/|$)/,
  /^\/api\/bootstrap\/([^/]+)(?:\/|$)/,
  /^\/api\/oauth\/organizations\/([^/]+)(?:\/|$)/,
  /^\/api\/github\/organizations\/([^/]+)(?:\/|$)/,
  /^\/api\/claude_code\/organizations\/([^/]+)(?:\/|$)/,
] as const;

const config: ProviderConfig = {
  siliconFlowBaseUrl: process.env.SILICONFLOW_BASE_URL ?? 'https://api.siliconflow.cn/v1',
  siliconFlowApiKey: process.env.SILICONFLOW_API_KEY,
  projectContextMaxChars: envPositiveInt('PROJECT_CONTEXT_MAX_CHARS', 4800),
  projectContextMaxSourceChars: envPositiveInt('PROJECT_CONTEXT_MAX_SOURCE_CHARS', 900),
  projectContextMaxSources: envPositiveInt('PROJECT_CONTEXT_MAX_SOURCES', 6),
  providerMode: providerModeFromEnv(process.env.ASSISTANT_PROVIDER_MODE),
  mockStreamScenario: mockStreamScenarioFromEnv(process.env.ASSISTANT_MOCK_STREAM_SCENARIO),
};

function officialOrganizationCapabilities() {
  const capabilities = { ...defaultSessionCapabilities };
  return [
    'claude_ai',
    ...(capabilities.code ? ['claude_code'] : []),
    ...(capabilities.design ? ['design'] : []),
  ];
}

type ArtifactCreateBody = OfficialArtifactCreateRequest;
type ArtifactUpdateBody = OfficialArtifactUpdateRequest;

type ProjectDocumentCreateBody = OfficialProjectDocumentCreateRequest;
type ProjectSyncCreateBody = OfficialProjectSyncCreateRequest;
type ProjectSyncUpdateBody = OfficialProjectSyncUpdateRequest;
type ProjectSyncDeleteManyBody = OfficialProjectSyncDeleteManyRequest;

createServer(async (request, response) => {
  try {
    await route(request, response);
  } catch (error) {
    if (response.headersSent) {
      if (!response.writableEnded) {
        const errorPayload = officialChatStreamPayload({
          type: 'error',
          error: error instanceof Error ? error.message : 'Unknown server error',
          code: 'backend_error',
          recoverable: true,
        });
        response.write(`event: error\n`);
        response.write(`data: ${JSON.stringify(errorPayload)}\n\n`);
        response.end();
      }
      return;
    }

    sendJson(response, 500, {
      error: error instanceof Error ? error.message : 'Unknown server error',
    });
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`assistant backend listening on http://127.0.0.1:${port}`);
});

async function route(request: IncomingMessage, response: ServerResponse) {
  setCors(request, response);

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? '127.0.0.1'}`);
  if (hasInvalidOrganizationId(url.pathname)) {
    sendJson(response, 404, { error: 'Organization not found' });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/health') {
    const payload: OfficialHealthPayload = {
      ok: true,
      provider: 'siliconflow',
      hasProviderKey: Boolean(config.siliconFlowApiKey),
      modelsMapped: providerModelMappings.length,
    };
    sendJson(response, 200, payload);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/directory/servers') {
    const servers = officialDirectoryServers();
    const payload: OfficialDirectoryServersPayload = {
      next_cursor: null,
      servers,
      stale_feeds: [],
      total: servers.length,
    };
    sendJson(response, 200, payload);
    return;
  }

  if (await handleOfficialRoutes(request, response, url)) {
    return;
  }

  const conversationShareMatch = url.pathname.match(organizationRoute('/chat_conversations/([^/]+)/share'));
  if (conversationShareMatch) {
    const conversationId = decodeURIComponent(conversationShareMatch[1]);

    if (request.method === 'POST') {
      const sharedChat = await store.shareConversation(conversationId);
      if (!sharedChat) {
        sendJson(response, 404, { error: 'Conversation not found' });
        return;
      }

      const payload: OfficialSharedChatResponsePayload = { sharedChat };
      sendJson(response, 201, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const conversationMessageMatch = url.pathname.match(organizationRoute('/chat_conversations/([^/]+)/messages/([^/]+)'));
  if (conversationMessageMatch) {
    const conversationId = decodeURIComponent(conversationMessageMatch[1]);
    const messageId = decodeURIComponent(conversationMessageMatch[2]);

    if (request.method === 'PATCH') {
      const body = await readJson<OfficialMessageUpdateRequest>(request);
      const validationError = validateMessageUpdateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const activeVersionError = await validateMessageActiveVersionIndex(conversationId, messageId, body);
      if (activeVersionError) {
        sendJson(response, activeVersionError.status, { error: activeVersionError.error });
        return;
      }

      const message = await store.updateMessage(conversationId, messageId, body as MessageUpdateInput);
      if (!message) {
        sendJson(response, 404, { error: 'Message not found' });
        return;
      }

      const payload: OfficialMessageResponsePayload = { message };
      sendJson(response, 200, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const conversationTitleMatch = url.pathname.match(organizationRoute('/chat_conversations/([^/]+)/title'));
  if (conversationTitleMatch) {
    const conversationId = decodeURIComponent(conversationTitleMatch[1]);

    if (request.method === 'POST') {
      const body = await readJson<OfficialConversationTitleRequest>(request);
      const validationError = validateConversationTitleRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const title = titleFromMessageContent(body.message_content);
      const conversation = await store.updateConversation(conversationId, { title });
      if (!conversation) {
        sendJson(response, 404, { error: 'Conversation not found' });
        return;
      }

      const payload: OfficialConversationTitleResponsePayload = { conversation, title };
      sendJson(response, 200, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const conversationMatch = url.pathname.match(organizationRoute('/chat_conversations/([^/]+)'));
  if (conversationMatch) {
    const conversationId = decodeURIComponent(conversationMatch[1]);

    if (request.method === 'GET') {
      const conversation = await store.getConversation(conversationId);
      if (!conversation) {
        sendJson(response, 404, { error: 'Conversation not found' });
        return;
      }

      const payload: OfficialConversationDetailPayload = toOfficialConversationDetail(conversation);
      sendJson(response, 200, payload);
      return;
    }

    if (request.method === 'PATCH') {
      const body = await readJson<OfficialConversationUpdateRequest>(request);
      const validationError = validateConversationUpdateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const conversation = await store.updateConversation(conversationId, normalizeConversationUpdateRequest(body));
      if (!conversation) {
        sendJson(response, 404, { error: 'Conversation not found' });
        return;
      }

      const payload: OfficialConversationResponsePayload = { conversation };
      sendJson(response, 200, payload);
      return;
    }

    if (request.method === 'DELETE') {
      const deleted = await store.deleteConversation(conversationId);
      if (!deleted) {
        sendJson(response, 404, { error: 'Conversation not found' });
        return;
      }

      const payload: OfficialConversationDeletePayload = { ok: true };
      sendJson(response, 200, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  if (request.method === 'GET' && isProjectsV2Path(url.pathname)) {
    const limit = clampPositiveInt(url.searchParams.get('limit'), 30, 100);
    const offset = Math.max(0, Number(url.searchParams.get('offset') ?? 0) || 0);
    const archiveMode = url.searchParams.get('is_archived') === 'true' ? 'archived' : 'active';
    const starredOnly = url.searchParams.get('starred') === 'true';
    const query = url.searchParams.get('searchQuery') || undefined;
    const projects = await store.listProjects({ query, archiveMode, starredOnly, orderBy: projectOrderByFromSearch(url.searchParams) });
    const pagedProjects = projects.slice(offset, offset + limit);

    const payload: OfficialProjectListPayload = {
      data: await Promise.all(pagedProjects.map(toOfficialProjectDetail)),
      pagination: {
        limit,
        offset,
        total: projects.length,
        has_more: offset + pagedProjects.length < projects.length,
      },
    };
    sendJson(response, 200, payload);
    return;
  }

  const projectKnowledgeMatch = url.pathname.match(organizationRoute('/projects/([^/]+)/knowledge'));
  if (projectKnowledgeMatch) {
    const projectId = decodeURIComponent(projectKnowledgeMatch[1]);

    if (request.method === 'GET') {
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return;
      }

      const payload: OfficialProjectKnowledgeListPayload = {
        knowledge: await store.listProjectKnowledge({
          projectId,
          query: url.searchParams.get('searchQuery') ?? undefined,
          archiveMode: archiveModeFromSearch(url.searchParams),
        }),
      };
      sendJson(response, 200, payload);
      return;
    }

    if (request.method === 'POST') {
      const body = await readJson<OfficialProjectKnowledgeCreateRequest>(request);
      const validationError = validateProjectKnowledgeRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const normalizedBody = normalizeProjectKnowledgeCreateRequest(body);
      const payloadBytes = attachmentPayloadBytes(normalizedBody);
      const effectiveSize = payloadBytes ?? normalizedBody.size ?? 0;
      if (effectiveSize > maxAttachmentBytes) {
        sendJson(response, 413, { error: `project knowledge exceeds ${maxAttachmentBytes} byte limit` });
        return;
      }

      const knowledge = await store.createProjectKnowledge(projectId, {
        ...normalizedBody,
        size: effectiveSize,
      });
      if (!knowledge) {
        sendJson(response, 404, { error: 'Project not found' });
        return;
      }

      const payload: OfficialProjectKnowledgeResponsePayload = { knowledge };
      sendJson(response, 201, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const projectKnowledgeListMatch = url.pathname.match(organizationRoute('/project_knowledge'));
  if (request.method === 'GET' && projectKnowledgeListMatch) {
    const payload: OfficialProjectKnowledgeListPayload = {
      knowledge: await store.listProjectKnowledge({
        projectId: url.searchParams.get('projectId') ?? undefined,
        query: url.searchParams.get('searchQuery') || undefined,
        archiveMode: archiveModeFromSearch(url.searchParams),
      }),
    };
    sendJson(response, 200, payload);
    return;
  }

  const projectKnowledgeDeleteMatch = url.pathname.match(organizationRoute('/project_knowledge/([^/]+)'));
  if (projectKnowledgeDeleteMatch) {
    const knowledgeId = decodeURIComponent(projectKnowledgeDeleteMatch[1]);

    if (request.method === 'DELETE') {
      const deleted = await store.deleteProjectKnowledge(knowledgeId);
      if (!deleted) {
        sendJson(response, 404, { error: 'Project knowledge not found' });
        return;
      }

      const payload: OfficialProjectKnowledgeDeletePayload = { ok: true };
      sendJson(response, 200, payload);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const completionMatch = url.pathname.match(organizationRoute('/chat_conversations/([^/]+)/completion'));
  if (request.method === 'POST' && completionMatch) {
    const body = await readJson<OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest>(request);
    const validationError = validateOfficialChatCompletionRequest(body);
    if (validationError) {
      sendJson(response, 400, { error: validationError });
      return;
    }

    const urlConversationId = decodeURIComponent(completionMatch[1]);
    const isFollowup = isOfficialChatCompletionFollowupRequest(body);
    const isAnonymousBoundary = !isFollowup && isAnonymousBoundaryCompletion(body, urlConversationId);
    if (urlConversationId.startsWith('anonymous-') && !isAnonymousBoundary) {
      sendJson(response, 400, { error: 'anonymous conversation ids require the anonymous temporary completion boundary' });
      return;
    }

    const projectValidationError = await validateCompletionProjectRequest(body, urlConversationId);
    if (projectValidationError) {
      sendJson(response, 400, { error: projectValidationError });
      return;
    }

    const temporaryLifecycleError = await validateCompletionTemporaryLifecycle(body, urlConversationId, isAnonymousBoundary);
    if (temporaryLifecycleError) {
      sendJson(response, 400, { error: temporaryLifecycleError });
      return;
    }
    const chatRequest = await toChatRequest(body, urlConversationId, { isAnonymousBoundary });
    await sendEventStream(
      response,
      isAnonymousBoundary
        ? streamTemporaryChat(chatRequest)
        : streamAndPersistChat(chatRequest, { isTemporary: chatRequest.isTemporary }),
      {
        retryAfterSeconds: mockStreamRetryAfterSeconds(config.mockStreamScenario),
      },
    );
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
}

function setCors(request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Access-Control-Allow-Origin', localDevelopmentOrigin(request.headers.origin) ?? 'http://127.0.0.1:5174');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  response.setHeader(
    'Access-Control-Allow-Headers',
    [
      'Accept',
      'Content-Type',
      'anthropic-anonymous-id',
      'anthropic-client-platform',
      'anthropic-client-sha',
      'anthropic-client-version',
      'anthropic-device-id',
      'traceparent',
      'tracestate',
      'x-activity-session-id',
      'x-datadog-origin',
      'x-datadog-parent-id',
      'x-datadog-sampling-priority',
      'x-datadog-trace-id',
    ].join(', '),
  );
  response.setHeader('Vary', 'Origin');
}

function localDevelopmentOrigin(origin: string | undefined) {
  if (!origin) return undefined;

  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:') return undefined;
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === '[::1]') {
      return origin;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function sendJson(response: ServerResponse, status: number, payload: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(payload, null, 2));
}

async function sendEventStream(
  response: ServerResponse,
  chunks: AsyncIterable<ChatResponseChunk>,
  options: { retryAfterSeconds?: number } = {},
) {
  response.writeHead(200, {
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Content-Type': 'text/event-stream; charset=utf-8',
    ...(options.retryAfterSeconds ? { 'Retry-After': String(options.retryAfterSeconds) } : {}),
  });

  try {
    for await (const chunk of chunks) {
      const payload = officialChatStreamPayload(chunk);
      response.write(`event: ${payload.type}\n`);
      response.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  } catch (error) {
    const errorPayload = officialChatStreamPayload({
      type: 'error',
      error: error instanceof Error ? error.message : 'Backend stream failed.',
      code: 'backend_error',
      recoverable: true,
    });
    response.write(`event: error\n`);
    response.write(`data: ${JSON.stringify(errorPayload)}\n\n`);
  }

  if (!response.writableEnded) {
    response.end();
  }
}

function sendNamedEventStream(response: ServerResponse, events: OfficialMcpBootstrapStreamEvent[]) {
  response.writeHead(200, {
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Content-Type': 'text/event-stream; charset=utf-8',
  });

  for (const event of events) {
    response.write(`event: ${event.event}\n`);
    response.write(`data: ${JSON.stringify(event.data)}\n\n`);
  }

  response.end();
}

function acceptsEventStream(request: IncomingMessage) {
  return String(request.headers.accept ?? '').toLowerCase().includes('text/event-stream');
}

function mockStreamRetryAfterSeconds(scenario: ChatMockStreamScenario) {
  return scenario === 'rate_limit' ? 120 : undefined;
}

async function* streamAndPersistChat(
  body: ChatRequest,
  options: { isTemporary?: boolean } = {},
): AsyncIterable<ChatResponseChunk> {
  const conversation = await store.ensureConversation(body.conversationId, body.prompt, body.model, body.projectId, {
    isTemporary: options.isTemporary,
  });
  const projectContext = conversation.projectId ? await store.getProjectContext(conversation.projectId) : undefined;
  await store.appendMessage(conversation.id, {
    role: 'user',
    id: body.request?.id,
    content: body.prompt,
    status: 'complete',
    model: body.model,
    attachments: body.attachments,
    privacy: body.options?.privacy,
    clientRequestId: body.request?.id,
  });

  let storedTerminalMessage = false;
  const streamContentBlocks: StoredMessageContentBlock[] = [];

  for await (const chunk of streamAssistantResponse({ ...body, conversationId: conversation.id, projectId: conversation.projectId, projectContext }, config)) {
    const normalized: ChatResponseChunk = {
      ...chunk,
      conversationId: conversation.id,
    };

    collectStreamMetadata(normalized, streamContentBlocks);

    if (chunk.type === 'error') {
      storedTerminalMessage = true;
      await store.appendMessage(conversation.id, {
        role: 'assistant',
        content: chunk.error ?? 'Provider stream failed.',
        status: 'error',
        model: body.model,
        clientRequestId: body.request?.id,
        errorCode: chunk.code,
        retryAfterMs: chunk.retryAfterMs,
        recoverable: chunk.recoverable,
        streamContentBlocks,
      });
    }

    if (chunk.type === 'message_stop') {
      storedTerminalMessage = true;
      const streamProjection = streamProjectionFromContentBlocks(streamContentBlocks);
      await persistStreamArtifacts(conversation.id, streamProjection.streamArtifacts);
      await store.appendMessage(conversation.id, {
        role: 'assistant',
        id: body.request?.assistantMessageId,
        content: streamProjection.text || 'No content was returned.',
        status: 'complete',
        model: body.model,
        clientRequestId: body.request?.id,
        streamContentBlocks,
      });
    }

    yield normalized;
  }

  const fallbackProjection = streamProjectionFromContentBlocks(streamContentBlocks);
  if (!storedTerminalMessage && fallbackProjection.text) {
    await persistStreamArtifacts(conversation.id, fallbackProjection.streamArtifacts);
    await store.appendMessage(conversation.id, {
      role: 'assistant',
      id: body.request?.assistantMessageId,
      content: fallbackProjection.text,
      status: 'complete',
      model: body.model,
      clientRequestId: body.request?.id,
      streamContentBlocks,
    });
  }
}

async function* streamTemporaryChat(body: ChatRequest): AsyncIterable<ChatResponseChunk> {
  for await (const chunk of streamAssistantResponse(body, config)) {
    yield {
      ...chunk,
      conversationId: body.conversationId,
      metadata: {
        ...(chunk.metadata ?? {}),
        is_temporary: true,
      },
    };
  }
}

function collectStreamMetadata(chunk: ChatResponseChunk, streamContentBlocks: StoredMessageContentBlock[]) {
  recordStreamContentBlock(chunk, streamContentBlocks);
}

function recordStreamContentBlock(chunk: ChatResponseChunk, streamContentBlocks: StoredMessageContentBlock[]) {
  if (chunk.type === 'content_block_start') {
    const contentBlock = chunk.content_block;
    const storedBlock: StoredMessageContentBlock = {
      index: chunk.index ?? chunk.contentBlockIndex,
      type: contentBlock?.type ?? 'content_block',
      content_block: contentBlock,
    };

    if (contentBlock?.type === 'text') storedBlock.text = contentBlock.text ?? '';
    if (contentBlock?.type === 'tool_use') {
      storedBlock.tool_use =
        chunk.tool_use ??
        {
          id: contentBlock.id,
          name: contentBlock.name,
          type: contentBlock.name,
          input: contentBlock.input,
          status: 'running',
        };
    }
    if (contentBlock?.type === 'tool_result') {
      storedBlock.tool_result =
        chunk.tool_result ??
        {
          name: contentBlock.name ?? 'tool_result',
          tool_use_id: contentBlock.tool_use_id,
          content: contentBlock.content,
          structured_content: contentBlock.structured_content,
          meta: contentBlock.meta,
          is_error: contentBlock.is_error,
        };
    }
    if (chunk.artifact) storedBlock.artifact = chunk.artifact;
    if (chunk.interaction) storedBlock.interaction = chunk.interaction;

    upsertContentBlock(streamContentBlocks, storedBlock);
    if (chunk.tool_use && contentBlock?.type === 'tool_result') {
      upsertToolUseBlock(streamContentBlocks, chunk.tool_use);
    }
  }

  if (chunk.type === 'content_block_delta') {
    const block = ensureContentBlock(streamContentBlocks, chunk.index ?? chunk.contentBlockIndex);
    const delta = chatStreamContentBlockDelta(chunk.delta);
    const deltaText = chatStreamContentBlockDeltaText(chunk);
    if (deltaText) {
      block.type = block.type === 'content_block' ? 'text' : block.type;
      block.text = `${block.text ?? ''}${deltaText}`;
    }
    if (delta?.type === 'input_json_delta') {
      block.partial_json = `${block.partial_json ?? ''}${delta.partial_json ?? ''}`;
      if (block.tool_result) {
        const hydratedToolResult = toolResultWithPartialJson(block.tool_result, block.partial_json);
        if (hydratedToolResult) {
          block.tool_result = hydratedToolResult;
        }
      }
    }
    if (delta?.type === 'citation_start_delta' && delta.citation) {
      const citation = streamCitationFromStartDelta(chunk);
      block.citations = upsertCitation(block.citations ?? [], citation);
    }
    if (delta?.type === 'citation_end_delta') {
      const citation = streamCitationFromEndDelta(chunk);
      if (citation) {
        block.citations = upsertCitation(block.citations ?? [], citation);
      }
    }
  }

  if (chunk.message_limit) {
    upsertContentBlock(streamContentBlocks, {
      type: 'message_limit',
      message_limit: chunk.message_limit,
    });
  }

  const stopReason = chatStreamMessageStopReason(chunk);
  if (stopReason) {
    upsertContentBlock(streamContentBlocks, {
      type: 'message_delta',
      stop_reason: stopReason,
    });
  }

  if (chunk.artifact && chunk.type !== 'content_block_start') {
    upsertContentBlock(streamContentBlocks, {
      type: 'artifact',
      artifact: chunk.artifact,
    });
  }

  if (chunk.interaction && chunk.type !== 'content_block_start') {
    upsertContentBlock(streamContentBlocks, {
      type: 'interaction',
      interaction: chunk.interaction,
    });
  }
}

function ensureContentBlock(blocks: StoredMessageContentBlock[], index: number | undefined) {
  const existing = blocks.find((block) => block.index === index);
  if (existing) return existing;

  const created: StoredMessageContentBlock = { index, type: 'content_block' };
  blocks.push(created);
  return created;
}

function upsertContentBlock(blocks: StoredMessageContentBlock[], nextBlock: StoredMessageContentBlock) {
  const existingIndex =
    typeof nextBlock.index === 'number'
      ? blocks.findIndex((block) => block.index === nextBlock.index)
      : blocks.findIndex((block) => block.index === undefined && unindexedContentBlockKey(block) === unindexedContentBlockKey(nextBlock));
  if (existingIndex === -1) {
    blocks.push(nextBlock);
    return;
  }

  blocks[existingIndex] = {
    ...blocks[existingIndex],
    ...nextBlock,
    text: nextBlock.text ?? blocks[existingIndex].text,
    partial_json: nextBlock.partial_json ?? blocks[existingIndex].partial_json,
    citations: nextBlock.citations ?? blocks[existingIndex].citations,
  };
}

function unindexedContentBlockKey(block: StoredMessageContentBlock) {
  if (block.artifact?.id) return `artifact:${block.artifact.id}`;
  if (block.interaction?.id) return `interaction:${block.interaction.id}`;
  return block.type;
}

function upsertToolUseBlock(blocks: StoredMessageContentBlock[], nextToolUse: ChatStreamToolUse) {
  const existing = blocks.find((block) => block.tool_use?.id === nextToolUse.id);
  if (!existing) return;

  existing.tool_use = {
    ...existing.tool_use,
    ...nextToolUse,
  };
}

function upsertToolResult(results: ChatStreamToolResult[], result: ChatStreamToolResult) {
  const existingIndex = result.tool_use_id === undefined ? -1 : results.findIndex((item) => item.tool_use_id === result.tool_use_id);
  if (existingIndex === -1) {
    results.push(result);
    return;
  }

  results[existingIndex] = {
    ...results[existingIndex],
    ...result,
  };
}

function streamCitationFromStartDelta(chunk: ChatResponseChunk): ChatStreamCitation {
  const delta = chatStreamContentBlockDelta(chunk.delta);
  const citation = delta?.type === 'citation_start_delta' ? delta.citation : undefined;
  return {
    ...citation,
    uuid: citation?.uuid ?? `citation-${chunk.index ?? chunk.contentBlockIndex ?? 0}`,
    status: 'started',
    contentBlockIndex: chunk.index ?? chunk.contentBlockIndex,
    startIndex: chunk.index ?? chunk.contentBlockIndex,
  };
}

function streamCitationFromEndDelta(chunk: ChatResponseChunk): ChatStreamCitation | undefined {
  const delta = chatStreamContentBlockDelta(chunk.delta);
  if (delta?.type !== 'citation_end_delta') return undefined;
  const citationUuid = delta.citation_uuid ?? delta.citation?.uuid;
  if (!citationUuid) return undefined;
  return {
    ...(delta.citation ?? {}),
    uuid: citationUuid,
    ended: true,
    isEnded: true,
    is_ended: true,
    status: 'complete',
    contentBlockIndex: chunk.index ?? chunk.contentBlockIndex,
    endIndex: chunk.index ?? chunk.contentBlockIndex,
  };
}

function upsertCitation(citations: ChatStreamCitation[], citation: ChatStreamCitation) {
  const existingIndex = citations.findIndex((item) => item.uuid === citation.uuid);
  if (existingIndex === -1) {
    citations.push(citation);
    return citations;
  }

  citations[existingIndex] = {
    ...citations[existingIndex],
    ...citation,
  };
  return citations;
}

interface StreamContentBlockProjection {
  text: string;
  streamTools: ChatStreamToolUse[];
  streamToolResults: ChatStreamToolResult[];
  streamArtifacts: ChatStreamArtifact[];
  streamInteraction?: ChatStreamInteraction;
  streamCitations: ChatStreamCitation[];
  messageLimit?: ChatStreamMessageLimit;
  stopReason?: ChatStreamStopReason;
}

type LegacyStreamMessageFields = {
  streamTools?: ChatStreamToolUse[];
  streamToolResults?: ChatStreamToolResult[];
  streamArtifacts?: ChatStreamArtifact[];
  streamInteraction?: ChatStreamInteraction;
  streamCitations?: ChatStreamCitation[];
  messageLimit?: ChatStreamMessageLimit;
  stopReason?: ChatStreamStopReason;
};

function streamProjectionFromContentBlocks(blocks: StoredMessageContentBlock[]): StreamContentBlockProjection {
  const projection: StreamContentBlockProjection = {
    text: '',
    streamTools: [],
    streamToolResults: [],
    streamArtifacts: [],
    streamCitations: [],
  };

  for (const block of blocks) {
    const blockText = block.text ?? textFromContentBlock(block.content_block);
    if (block.type === 'text' || blockText) {
      projection.text += blockText;
    }

    const toolUse = block.tool_use ?? toolUseFromContentBlock(block.content_block);
    if (toolUse) {
      upsertById(projection.streamTools, { ...toolUse });
    }

    const toolResult = toolResultWithPartialJson(block.tool_result ?? toolResultFromContentBlock(block.content_block), block.partial_json);
    if (toolResult) {
      upsertToolResult(projection.streamToolResults, { ...toolResult });
      applyToolResultStatus(projection.streamTools, toolResult);
    }

    if (block.artifact) {
      upsertById(projection.streamArtifacts, { ...block.artifact });
    }

    if (block.interaction) {
      projection.streamInteraction = {
        ...block.interaction,
        choices: block.interaction.choices.map((choice) => ({ ...choice })),
      };
    }

    for (const citation of block.citations ?? []) {
      upsertCitation(projection.streamCitations, { ...citation });
    }

    if (block.message_limit) {
      projection.messageLimit = block.message_limit;
    }

    if (block.stop_reason) {
      projection.stopReason = block.stop_reason;
    }
  }

  return projection;
}

function streamProjectionFromMessage(message: StoredMessage): StreamContentBlockProjection {
  return streamProjectionFromContentBlocks(normalizedStreamContentBlocksFromMessage(message));
}

function normalizedStreamContentBlocksFromMessage(message: StoredMessage): StoredMessageContentBlock[] {
  if (message.streamContentBlocks?.length) {
    return message.streamContentBlocks.map(cloneStoredMessageContentBlock);
  }

  const legacy = message as StoredMessage & LegacyStreamMessageFields;
  const blocks: StoredMessageContentBlock[] = [];

  for (const tool of legacy.streamTools ?? []) {
    blocks.push({ type: 'tool_use', tool_use: { ...tool } });
  }

  for (const result of legacy.streamToolResults ?? []) {
    blocks.push({ type: 'tool_result', tool_result: { ...result } });
  }

  blocks.push({
    type: 'text',
    text: message.content,
    ...(legacy.streamCitations?.length ? { citations: legacy.streamCitations.map((citation) => ({ ...citation })) } : {}),
  });

  for (const artifact of legacy.streamArtifacts ?? []) {
    blocks.push({ type: 'artifact', artifact: { ...artifact } });
  }

  if (legacy.streamInteraction) {
    blocks.push({
      type: 'interaction',
      interaction: {
        ...legacy.streamInteraction,
        choices: legacy.streamInteraction.choices.map((choice) => ({ ...choice })),
      },
    });
  }

  if (legacy.messageLimit) {
    blocks.push({ type: 'message_limit', message_limit: legacy.messageLimit });
  }

  if (legacy.stopReason) {
    blocks.push({ type: 'message_delta', stop_reason: legacy.stopReason });
  }

  return blocks;
}

function cloneStoredMessageContentBlock(block: StoredMessageContentBlock): StoredMessageContentBlock {
  return {
    ...block,
    ...(block.tool_use ? { tool_use: { ...block.tool_use } } : {}),
    ...(block.tool_result ? { tool_result: { ...block.tool_result } } : {}),
    ...(block.artifact ? { artifact: { ...block.artifact } } : {}),
    ...(block.interaction
      ? {
          interaction: {
            ...block.interaction,
            choices: block.interaction.choices.map((choice) => ({ ...choice })),
          },
        }
      : {}),
    ...(block.citations ? { citations: block.citations.map((citation) => ({ ...citation })) } : {}),
  };
}

function applyToolResultStatus(tools: ChatStreamToolUse[], result: ChatStreamToolResult) {
  if (!result.tool_use_id) return;
  const toolUse = tools.find((tool) => tool.id === result.tool_use_id);
  if (!toolUse || (toolUse.status && toolUse.status !== 'running' && toolUse.status !== 'pending')) return;

  toolUse.status = result.is_error ? 'error' : 'complete';
}

function upsertById<T extends { id: string }>(items: T[], nextItem: T) {
  const existingIndex = items.findIndex((item) => item.id === nextItem.id);
  if (existingIndex === -1) {
    items.push(nextItem);
    return;
  }

  items[existingIndex] = {
    ...items[existingIndex],
    ...nextItem,
  };
}

async function persistStreamArtifacts(conversationId: string, artifacts: ChatStreamArtifact[]) {
  for (const artifact of artifacts) {
    await store.createArtifact({
      id: artifact.id,
      title: artifact.title,
      artifactType: artifact.artifactType,
      conversationId,
      preview: artifact.preview,
      content: streamArtifactContent(artifact),
    });
  }
}

function streamArtifactContent(artifact: ChatStreamArtifact) {
  if (artifact.artifactType === 'code') {
    return artifact.preview ?? 'export default function ControlledArtifact() {\n  return null;\n}\n';
  }

  if (artifact.artifactType === 'canvas') {
    return artifact.preview ?? 'Controlled canvas artifact metadata.';
  }

  return `# ${artifact.title}\n\n${artifact.preview ?? 'Controlled artifact metadata for protocol verification.'}`;
}

async function toChatRequest(
  body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest,
  urlConversationId: string,
  options: { isAnonymousBoundary?: boolean } = {},
): Promise<ChatRequest> {
  const settings = options.isAnonymousBoundary ? undefined : await store.getSettings();
  const existingConversation = isOfficialChatCompletionFollowupRequest(body) ? await store.getConversation(urlConversationId) : undefined;
  const projectId = isOfficialChatCompletionFollowupRequest(body) ? existingConversation?.projectId : body.create_conversation_params.project_uuid;
  const isTemporary = isOfficialChatCompletionFollowupRequest(body) ? Boolean(existingConversation?.isTemporary) : body.create_conversation_params.is_temporary;
  const toolNames = new Set(body.tools.map((tool) => tool.name));
  const artifactRendering = isOfficialChatCompletionFollowupRequest(body)
    ? toolNames.has('artifacts') || toolNames.has('show_widget')
      ? 'auto'
      : 'disabled'
    : body.create_conversation_params.enabled_imagine
      ? 'auto'
      : 'disabled';
  const webSearchEnabled = isOfficialChatCompletionFollowupRequest(body)
    ? toolNames.has('web_search')
    : body.create_conversation_params.tool_search_mode === 'auto';

  return {
    conversationId: urlConversationId,
    projectId,
    isTemporary,
    model: body.model,
    prompt: body.prompt,
    client: {
      app: 'assistant-web',
      route: options.isAnonymousBoundary ? 'anonymous' : projectId ? 'project' : 'chat',
      locale: body.locale,
      timezone: body.timezone,
    },
    request: {
      id: body.turn_message_uuids.human_message_uuid,
      assistantMessageId: body.turn_message_uuids.assistant_message_uuid,
      createdAt: new Date().toISOString(),
      source: 'composer',
      ...(isOfficialChatCompletionFollowupRequest(body) ? { parentMessageId: body.parent_message_uuid } : {}),
    },
    rendering: {
      mode: 'chat',
      responseFormat: 'markdown',
      artifacts: artifactRendering,
    },
    attachments: body.attachments,
    options: {
      effort: body.effort ?? defaultEffortForClaudeModel(body.model),
      webSearch: webSearchEnabled,
      research: webSearchEnabled && toolNames.has('research'),
      ...(settings
        ? {
            privacy: {
              dataTrainingEnabled: settings.dataTrainingEnabled,
              retentionDays: settings.dataRetentionDays,
              attachmentCount: body.attachments.length,
              submittedAt: new Date().toISOString(),
            },
          }
        : {}),
    },
  };
}

function isAnonymousBoundaryCompletion(body: OfficialChatCompletionRequest, urlConversationId: string) {
  return (
    urlConversationId.startsWith('anonymous-') &&
    body.create_conversation_params.is_temporary === true &&
    body.create_conversation_params.tool_search_mode === 'off' &&
    body.create_conversation_params.enabled_imagine === false &&
    !body.create_conversation_params.project_uuid &&
    body.attachments.length === 0 &&
    body.files.length === 0 &&
    body.sync_sources.length === 0
  );
}

async function validateCompletionTemporaryLifecycle(
  body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest,
  urlConversationId: string,
  isAnonymousBoundary: boolean,
) {
  if (isOfficialChatCompletionFollowupRequest(body)) return undefined;
  if (isAnonymousBoundary) return undefined;

  const existingConversation = await store.getConversation(urlConversationId);
  if (!existingConversation) return undefined;

  if (Boolean(existingConversation.isTemporary) !== body.create_conversation_params.is_temporary) {
    return 'conversation temporary status cannot change';
  }

  return undefined;
}

async function projectCountPayload(): Promise<OfficialProjectCountPayload> {
  const activeProjects = await store.listProjects({ archiveMode: 'active' });

  return {
    count: activeProjects.length,
  };
}

async function conversationV2Payload(options: {
  limit: number;
  offset: number;
  query?: string;
  starred?: boolean;
  consistency?: string;
  archiveMode?: 'active' | 'all' | 'archived';
}): Promise<OfficialConversationListPayload> {
  const conversations = (await store.listConversations({
    query: options.query,
    archiveMode: options.archiveMode ?? 'active',
  })).filter((conversation) => (typeof options.starred === 'boolean' ? Boolean(conversation.starred) === options.starred : true));
  const pagedConversations = conversations.slice(options.offset, options.offset + options.limit);

  return {
    data: pagedConversations,
    has_more: options.offset + pagedConversations.length < conversations.length,
  };
}

function toOfficialConversationDetail(conversation: ConversationDetail): OfficialConversationDetailPayload {
  return {
    uuid: conversation.id,
    name: conversation.title,
    summary: conversation.preview,
    model: conversation.model,
    created_at: conversation.messages.at(0)?.createdAt ?? conversation.updatedAt,
    updated_at: conversation.updatedAt,
    settings: {
      enabled_web_search: true,
      enabled_monkeys_in_a_barrel: false,
      tool_search_mode: 'auto',
      preview_feature_uses_artifacts: true,
      enabled_turmeric: false,
      thinking_mode: 'off',
      effort_level: defaultEffortForClaudeModel(conversation.model),
    },
    is_starred: Boolean(conversation.starred),
    is_temporary: Boolean(conversation.isTemporary),
    platform: 'claude_web',
    is_wiggle_enabled: false,
    effective_thinking_mode: 'off',
    project_uuid: conversation.projectId ?? null,
    current_leaf_message_uuid: conversation.messages.at(-1)?.id ?? null,
    chat_messages: conversation.messages.map(toOfficialChatMessage),
  };
}

function toOfficialProjectConversationRow(conversation: ConversationDetail): OfficialProjectConversationRow {
  const { chat_messages: _chatMessages, ...row } = toOfficialConversationDetail(conversation);
  return {
    ...row,
    user_uuid: null,
    session_id: null,
  };
}

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function toOfficialChatMessage(message: StoredMessage, index: number, messages: StoredMessage[]) {
  const parentMessage = messages[index - 1];
  const streamProjection = streamProjectionFromMessage(message);

  return {
    uuid: message.id,
    text: message.content,
    content: officialMessageContentBlocks(message),
    sender: message.role === 'user' ? 'human' : 'assistant',
    index,
    created_at: message.createdAt,
    updated_at: message.createdAt,
    truncated: false,
    attachments: message.attachments ?? [],
    ...(message.privacy ? { privacy: message.privacy } : {}),
    files: [],
    sync_sources: [],
    parent_message_uuid: parentMessage?.id ?? '00000000-0000-4000-8000-000000000000',
    stream_tools: streamProjection.streamTools,
    stream_tool_results: streamProjection.streamToolResults,
    stream_artifacts: streamProjection.streamArtifacts,
    stream_interaction: streamProjection.streamInteraction ?? null,
    stream_citations: streamProjection.streamCitations,
    message_limit: streamProjection.messageLimit ?? null,
    stop_reason: streamProjection.stopReason ?? null,
    status: message.status,
    error_code: message.errorCode ?? null,
    retry_after_ms: message.retryAfterMs ?? null,
    recoverable: message.recoverable ?? null,
    feedback: message.feedback ?? null,
    read_aloud_at: message.readAloudAt ?? null,
    versions: message.versions ?? [],
    active_version_index: message.activeVersionIndex ?? 0,
  };
}

function officialMessageContentBlocks(message: StoredMessage) {
  return normalizedStreamContentBlocksFromMessage(message).map(toOfficialMessageContentBlock);
}

function toOfficialMessageContentBlock(block: StoredMessageContentBlock) {
  const base = {
    type: block.type,
  };

  if (block.type === 'text') {
    return {
      ...base,
      text: block.text ?? textFromContentBlock(block.content_block),
      ...(block.artifact ? { artifact: block.artifact } : {}),
      ...(block.interaction ? { interaction: block.interaction } : {}),
      ...(block.citations?.length ? { citations: block.citations } : {}),
    };
  }

  if (block.type === 'tool_use') {
    return {
      ...base,
      tool_use: block.tool_use ?? toolUseFromContentBlock(block.content_block),
    };
  }

  if (block.type === 'tool_result') {
    return {
      ...base,
      tool_result: toolResultWithPartialJson(block.tool_result ?? toolResultFromContentBlock(block.content_block), block.partial_json),
    };
  }

  if (block.type === 'message_limit') {
    return {
      ...base,
      message_limit: block.message_limit,
    };
  }

  if (block.type === 'message_delta') {
    return {
      ...base,
      stop_reason: block.stop_reason,
    };
  }

  return {
    ...base,
    ...(block.artifact ? { artifact: block.artifact } : {}),
    ...(block.interaction ? { interaction: block.interaction } : {}),
    ...(block.text ? { text: block.text } : {}),
    ...(block.citations?.length ? { citations: block.citations } : {}),
  };
}

function toolUseFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  if (contentBlock?.type !== 'tool_use') return undefined;
  return {
    id: contentBlock.id,
    name: contentBlock.name,
    type: contentBlock.name,
    input: contentBlock.input,
  };
}

function textFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  return contentBlock?.type === 'text' ? contentBlock.text : '';
}

function toolResultFromContentBlock(contentBlock: ChatResponseChunk['content_block']) {
  if (contentBlock?.type !== 'tool_result') return undefined;
  return {
    name: contentBlock.name ?? 'tool_result',
    tool_use_id: contentBlock.tool_use_id,
    content: contentBlock.content,
    structured_content: contentBlock.structured_content,
    meta: contentBlock.meta,
    is_error: contentBlock.is_error,
  };
}

function toolResultWithPartialJson(result: ChatStreamToolResult | undefined, partialJson: string | undefined): ChatStreamToolResult | undefined {
  if (!result || !partialJson) return result;
  const parsed = parsePossiblyPartialJson(partialJson);
  if (parsed === undefined) return result;
  return {
    ...result,
    content: Array.isArray(result.content) && result.content.length === 0 ? parsed : (result.content ?? parsed),
    structured_content: result.structured_content ?? parsed,
  };
}

function parsePossiblyPartialJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

async function toOfficialProjectDetail(project: ProjectSummary): Promise<OfficialProjectDetailPayload> {
  const [knowledge, settings] = await Promise.all([
    store.listProjectKnowledge({ projectId: project.id }),
    store.getSettings(),
  ]);
  const creator = {
    uuid: defaultAccountId,
    full_name: settings.fullName || settings.displayName,
  };
  const docsCount = knowledge.filter((item) => item.sourceType !== 'file').length;
  const filesCount = knowledge.filter((item) => item.sourceType === 'file').length;

  return {
    uuid: project.id,
    name: project.name,
    description: project.description,
    is_private: true,
    creator,
    is_starred: Boolean(project.starred),
    is_starter_project: false,
    is_harmony_project: false,
    type: null,
    subtype: null,
    settings: {},
    archiver: project.archived ? creator : null,
    archived_at: project.archived ? project.updatedAt : null,
    created_at: project.createdAt ?? project.updatedAt,
    updated_at: project.updatedAt,
    permissions: [...officialProjectPermissions],
    docs_count: docsCount,
    files_count: filesCount,
    prompt_template: project.instructions ?? '',
    organization_role: 'none',
  };
}

function toOfficialProjectFile(item: ProjectKnowledgeSummary): OfficialProjectFilePayload {
  const mimeType = item.mimeType?.toLowerCase() ?? '';
  const isImage = mimeType.startsWith('image/');
  const isPdf = mimeType === 'application/pdf';
  const documentAsset = isPdf
    ? {
        url: `/api/${defaultOrganizationId}/files/${item.id}/document_pdf`,
        file_variant: 'original',
        page_count: null,
        token_count: null,
      }
    : null;
  const thumbnailAsset = isPdf
    ? {
        url: `/api/${defaultOrganizationId}/files/${item.id}/thumbnail`,
        file_variant: 'thumbnail',
        primary_color: 'ffffff',
        image_width: null,
        image_height: null,
      }
    : null;

  return {
    success: true,
    path: null,
    sanitized_name: null,
    file_kind: isImage ? 'image' : 'document',
    file_uuid: item.id,
    file_name: item.title,
    created_at: item.createdAt,
    user_uuid: null,
    size_bytes: null,
    thumbnail_asset: thumbnailAsset,
    preview_asset: null,
    document_asset: documentAsset,
    uuid: item.id,
  };
}

async function toOfficialProjectAccounts(project: ProjectSummary): Promise<OfficialProjectAccountPayload[]> {
  const settings = await store.getSettings();
  const fullName = settings.fullName || settings.displayName;

  return [
    {
      account: {
        uuid: defaultAccountId,
        full_name: fullName,
        display_name: settings.displayName,
        email_address: settings.email,
      },
      role: 'user',
      created_at: project.createdAt ?? project.updatedAt,
      updated_at: project.updatedAt,
    },
  ];
}

function toOfficialProjectPermissions(): OfficialProjectPermissionsPayload {
  return {
    permissions: [...officialProjectPermissions],
  };
}

function toOfficialProjectRoles(): OfficialProjectRolesPayload {
  return {
    group_assignments: [],
  };
}

function toOfficialProjectDocument(
  projectId: string,
  item: ProjectKnowledgeSummary & { contentText?: string; contentBase64?: string },
): OfficialProjectDocumentPayload {
  const content = projectDocumentContent(item);

  return {
    uuid: item.id,
    project_uuid: projectId,
    file_name: item.title,
    content,
    source_type: item.sourceType,
    file_size: item.size,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

function projectDocumentContent(item: ProjectKnowledgeSummary & { contentText?: string; contentBase64?: string }) {
  if (typeof item.contentText === 'string') return item.contentText;
  if (typeof item.contentBase64 === 'string') {
    try {
      return Buffer.from(item.contentBase64, 'base64').toString('utf8');
    } catch {
      return item.preview ?? '';
    }
  }
  return item.preview ?? '';
}

const officialActiveSessionFixtures: OfficialActiveSessionPayload[] = [
  officialActiveSessionFixture({
    browserFamily: 'Claude Desktop',
    osFamily: 'Windows',
    city: 'Los Angeles',
    region: 'California',
    country: 'US',
    createdAt: '2026-06-23T08:50:00.000Z',
    updatedAt: '2026-06-23T08:50:00.000Z',
    expiresAt: '2026-07-23T08:50:00.000Z',
    current: false,
  }),
  officialActiveSessionFixture({
    browserFamily: 'Chrome',
    osFamily: 'Windows',
    city: 'Los Angeles',
    region: 'California',
    country: 'US',
    createdAt: '2026-06-18T07:33:00.000Z',
    updatedAt: '2026-06-19T12:52:00.000Z',
    expiresAt: '2026-07-18T07:33:00.000Z',
    current: false,
  }),
  officialActiveSessionFixture({
    browserFamily: 'Chrome',
    osFamily: 'Windows',
    city: 'Los Angeles',
    region: 'California',
    country: 'US',
    createdAt: '2026-06-23T06:13:00.000Z',
    updatedAt: '2026-06-23T06:13:00.000Z',
    expiresAt: '2026-07-23T06:13:00.000Z',
    current: true,
  }),
  officialActiveSessionFixture({
    browserFamily: 'Safari',
    osFamily: 'Mac OS X',
    city: 'Bogota',
    region: 'Bogota D.C.',
    country: 'CO',
    createdAt: '2026-05-29T13:13:00.000Z',
    updatedAt: '2026-06-01T13:13:00.000Z',
    expiresAt: '2026-06-29T13:13:00.000Z',
    current: false,
  }),
];

function officialActiveSessions(page: number, perPage: number): OfficialActiveSessionsPayload {
  const offset = Math.max(0, (page - 1) * perPage);
  const data = officialActiveSessionFixtures.slice(offset, offset + perPage);

  return {
    data,
    pagination: {
      total: officialActiveSessionFixtures.length,
      limit: perPage,
      offset,
      has_more: offset + data.length < officialActiveSessionFixtures.length,
    },
  };
}

function officialActiveSessionFixture(input: {
  browserFamily: string;
  osFamily: string;
  city: string;
  region: string;
  country: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  current: boolean;
}): OfficialActiveSessionPayload {
  return {
    created_at: input.createdAt,
    updated_at: input.updatedAt,
    expires_at: input.expiresAt,
    application_slug: 'claude-ai',
    user_agent: {
      browser_family: input.browserFamily,
      browser_version: '',
      os_family: input.osFamily,
      os_version: '',
      device_family: 'Other',
      is_bot: false,
    },
    location_info: {
      country: input.country,
      region: input.region,
      city: input.city,
    },
    is_current: input.current,
  };
}

async function handleOfficialRoutes(request: IncomingMessage, response: ServerResponse, url: URL) {
  const appStartPath = url.pathname.match(edgeBootstrapRoute('/app_start'));
  if (request.method === 'GET' && appStartPath) {
    const payload: OfficialAppStartPayload = officialAppStart(await store.getSettings(), url);
    sendJson(response, 200, payload);
    return true;
  }

  if (request.method === 'POST' && url.pathname === '/api/auth/start') {
    const body = await readJson<OfficialAuthStartRequest>(request);
    const validationError = validateAuthStartRequest(body);
    if (validationError) {
      sendJson(response, 400, { error: validationError });
      return true;
    }

    const payload: OfficialAuthStartResponsePayload = { receipt: officialAuthStartReceipt(body) };
    sendJson(response, 202, payload);
    return true;
  }

  if (request.method === 'POST' && url.pathname === '/api/auth/token_bakeoff') {
    const payload: OfficialTokenBakeoffPayload = undefined;
    void payload;
    response.writeHead(204);
    response.end();
    return true;
  }

  if (request.method === 'GET' && url.pathname === '/api/account_profile') {
    const payload: OfficialAccountProfilePayload = officialAccountProfile(await store.getSettings());
    sendJson(response, 200, payload);
    return true;
  }

  if (request.method === 'GET' && url.pathname === '/api/account/raven_eligible') {
    const payload: OfficialRavenEligibilityPayload = {
      eligible: false,
      reason: null,
    };
    sendJson(response, 200, payload);
    return true;
  }

  if (request.method === 'GET' && url.pathname === '/api/account/deletion-allowed') {
    const payload: OfficialAccountDeletionAllowedPayload = {
      allowed: true,
      reason: null,
    };
    sendJson(response, 200, payload);
    return true;
  }

  if (request.method === 'GET' && url.pathname === '/api/auth/sessions/list-active') {
    const page = clampPositiveInt(url.searchParams.get('page'), 1, 1000);
    const perPage = clampPositiveInt(url.searchParams.get('per_page'), 10, 100);
    const payload: OfficialActiveSessionsPayload = officialActiveSessions(page, perPage);
    sendJson(response, 200, payload);
    return true;
  }

  const accountInvitesPath = url.pathname.match(accountRoute('/invites'));
  if (request.method === 'GET' && accountInvitesPath) {
    const payload: OfficialAccountInvitesPayload = [];
    sendJson(response, 200, payload);
    return true;
  }

  if (request.method === 'GET' && url.pathname === '/api/organizations/discoverable') {
    const payload: OfficialOrganizationsDiscoverablePayload = {
      organizations: [],
      can_create_personal: true,
    };
    sendJson(response, 200, payload);
    return true;
  }

  const claudeCodeUserSettingsPath = url.pathname.match(claudeCodeOrganizationRoute('/user_settings'));
  if (request.method === 'GET' && claudeCodeUserSettingsPath) {
    const settings = await store.getSettings();
    const payload: OfficialClaudeCodeUserSettingsPayload = {
      userId: defaultAccountId,
      version: 1,
      lastModified: new Date().toISOString(),
      checksum: `local-${settings.selectedModel}-${settings.effort}`,
      content: {
        entries: {
          'ccd/dframe-starred-cowork-remote': settings.dispatchNotifications ? 'true' : 'false',
        },
      },
    };
    sendJson(response, 200, payload);
    return true;
  }

  const currentUserAccessPath = url.pathname.match(bootstrapRoute('/current_user_access'));
  if (request.method === 'GET' && currentUserAccessPath) {
    const payload = officialCurrentUserAccess(await store.getSettings());
    sendJson(response, 200, payload);
    return true;
  }

  const codeBranchesPath = url.pathname.match(githubOrganizationRoute('/([^/]+)/([^/]+)/([^/]+)/branches'));
  if (request.method === 'GET' && codeBranchesPath) {
    const provider = decodeURIComponent(codeBranchesPath[1]);
    const owner = decodeURIComponent(codeBranchesPath[2]);
    const repository = decodeURIComponent(codeBranchesPath[3]);
    const payload: OfficialGitHubBranchesPayload = officialGitHubBranches(provider, owner, repository);
    sendJson(response, 200, payload);
    return true;
  }

  const billingGiftEligibilityPath = url.pathname.match(billingRoute('/gift/purchase_eligibility'));
  if (request.method === 'GET' && billingGiftEligibilityPath) {
    const payload: OfficialBillingGiftPurchaseEligibilityPayload = {
      eligible: false,
      reason: 'not_available',
    };
    sendJson(response, 200, payload);
    return true;
  }

  const organizationRootPath = url.pathname.match(organizationRoute());
  if (request.method === 'GET' && organizationRootPath) {
    const payload: OfficialOrganizationDetailsPayload = officialOrganizationDetails(await store.getSettings());
    sendJson(response, 200, payload);
    return true;
  }

  const organizationPath = url.pathname.match(organizationRoute('/(.+)'));
  if (organizationPath) {
    const suffix = organizationPath[1];
    const settings = await store.getSettings();

    if (request.method === 'GET' && suffix === 'sync/settings') {
      const payload: OfficialSyncSettingsPayload = officialSyncIntegrations(settings);
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'code/repos') {
      const payload: OfficialClaudeCodeRepositoryListPayload = {
        repos: officialClaudeCodeRepositories(settings),
        has_more: false,
        next_page: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if ((request.method === 'PUT' || request.method === 'PATCH') && suffix === 'sync/settings') {
      const body = await readJson<OfficialSettingsUpdateRequest>(request);
      const validationError = validateOfficialSettingsUpdate(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const updatedSettings = await store.updateSettings(normalizeOfficialSettingsUpdate(body));
      const payload: OfficialSyncSettingsPayload = officialSyncSettings(updatedSettings);
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'settings/actions') {
      const body = await readJson<OfficialSettingsActionRequest>(request);
      const validationError = validateOfficialSettingsActionRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      if (!isSettingsActionId(body.action)) {
        sendJson(response, 400, { error: 'Unknown settings action.' });
        return true;
      }
      try {
        officialSettingsActionRequestBody(body.action);
      } catch {
        sendJson(response, 400, { error: 'settings action request body does not match official contract' });
        return true;
      }

      const payload: OfficialSettingsActionResponsePayload = { receipt: await store.performSettingsAction(body.action) };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'settings/export') {
      const payload: OfficialDataExportResponsePayload = { export: await store.exportData() };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'experiences/claude_web') {
      const payload: OfficialClaudeWebExperiencePayload = officialClaudeWebExperience(settings);
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'starter_project') {
      const payload: OfficialStarterProjectPayload = null;
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'chat_conversations_v2') {
      const starredParam = url.searchParams.get('starred');
      const archiveMode = url.searchParams.get('is_archived') === 'true' ? 'archived' : 'active';
      const payload: OfficialConversationListPayload = await conversationV2Payload({
        limit: clampPositiveInt(url.searchParams.get('limit'), 30, 100),
        offset: Math.max(0, Number(url.searchParams.get('offset') ?? 0) || 0),
        query: url.searchParams.get('searchQuery') || undefined,
        starred: starredParam === null ? undefined : starredParam === 'true',
        consistency: url.searchParams.get('consistency') ?? undefined,
        archiveMode,
      });
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'projects') {
      const limit = clampPositiveInt(url.searchParams.get('limit'), 30, 200);
      const starred = url.searchParams.get('starred') === 'true';
      const projects = await store.listProjects({
        query: url.searchParams.get('searchQuery') || undefined,
        archiveMode: 'active',
        starredOnly: starred,
        orderBy: projectOrderByFromSearch(url.searchParams),
      });

      const payload: OfficialLegacyProjectListPayload = await Promise.all(projects.slice(0, limit).map(toOfficialProjectDetail));
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'projects/count') {
      const payload: OfficialProjectCountPayload = await projectCountPayload();
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'grantable_share_groups') {
      const payload: OfficialGrantableShareGroupsPayload = { groups: [] };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'projects') {
      const body = await readJson<OfficialProjectMutationRequest>(request);
      const validationError = validateOfficialProjectMutation(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const project = await store.createProject(normalizeOfficialProjectMutation(body));
      const payload: OfficialProjectDetailPayload = await toOfficialProjectDetail(project);
      sendJson(response, 201, payload);
      return true;
    }

    const projectAccountsMatch = suffix.match(/^projects\/([^/]+)\/accounts$/);
    if (request.method === 'GET' && projectAccountsMatch) {
      const projectId = decodeURIComponent(projectAccountsMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectAccountsPayload = await toOfficialProjectAccounts(project);
      sendJson(response, 200, payload);
      return true;
    }

    const projectPermissionsMatch = suffix.match(/^projects\/([^/]+)\/permissions$/);
    if (request.method === 'GET' && projectPermissionsMatch) {
      const projectId = decodeURIComponent(projectPermissionsMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectPermissionsPayload = toOfficialProjectPermissions();
      sendJson(response, 200, payload);
      return true;
    }

    const projectRolesMatch = suffix.match(/^projects\/([^/]+)\/roles$/);
    if (request.method === 'GET' && projectRolesMatch) {
      const projectId = decodeURIComponent(projectRolesMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectRolesPayload = toOfficialProjectRoles();
      sendJson(response, 200, payload);
      return true;
    }

    const projectKnowledgeStatsMatch = suffix.match(/^projects\/([^/]+)\/kb\/stats$/);
    if (request.method === 'GET' && projectKnowledgeStatsMatch) {
      const projectId = decodeURIComponent(projectKnowledgeStatsMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const [knowledge, syncSources] = await Promise.all([store.listProjectKnowledge({ projectId }), store.listProjectSyncSources(projectId)]);
      const payload: OfficialProjectKnowledgeStatsPayload = {
        knowledge_size:
          knowledge.reduce((total, item) => total + item.size, 0) +
          syncSources.reduce((total, item) => total + (item.status.current_size_bytes ?? 0), 0),
        max_knowledge_size: 2_000_000,
        project_knowledge_search_threshold: 50_000,
        use_project_knowledge_search: true,
      };
      sendJson(response, 200, payload);
      return true;
    }

    const projectConversationsV2Match = suffix.match(/^projects\/([^/]+)\/conversations_v2$/);
    if (request.method === 'GET' && projectConversationsV2Match) {
      const projectId = decodeURIComponent(projectConversationsV2Match[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const limit = clampPositiveInt(url.searchParams.get('limit'), 30, 100);
      const offset = Math.max(0, Number(url.searchParams.get('offset') ?? 0) || 0);
      const conversations = (await store.listConversations()).filter((conversation) => conversation.projectId === project.id);
      const page = conversations.slice(offset, offset + limit);
      const pageDetails = (await Promise.all(page.map((conversation) => store.getConversation(conversation.id)))).filter(isPresent);
      const payload: OfficialProjectConversationsPayload = {
        data: pageDetails.map(toOfficialProjectConversationRow),
        pagination: {
          limit,
          offset,
          total: conversations.length,
          has_more: offset + page.length < conversations.length,
        },
      };
      sendJson(response, 200, payload);
      return true;
    }

    const projectDocumentMatch = suffix.match(/^projects\/([^/]+)\/docs\/([^/]+)$/);
    if (projectDocumentMatch) {
      const projectId = decodeURIComponent(projectDocumentMatch[1]);
      const documentId = decodeURIComponent(projectDocumentMatch[2]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'GET') {
        const item = await store.getProjectKnowledgeWithContent(documentId);
        if (!item || item.projectId !== project.id || item.sourceType === 'file') {
          sendJson(response, 404, { error: 'Project document not found' });
          return true;
        }

        const payload: OfficialProjectDocumentResponsePayload = toOfficialProjectDocument(project.id, item);
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'DELETE') {
        const item = await store.getProjectKnowledgeWithContent(documentId);
        if (!item || item.projectId !== project.id || item.sourceType === 'file') {
          sendJson(response, 404, { error: 'Project document not found' });
          return true;
        }

        const deleted = await store.deleteProjectKnowledge(documentId);
        if (!deleted) {
          sendJson(response, 404, { error: 'Project document not found' });
          return true;
        }

        const payload: OfficialProjectDocumentDeletePayload = { uuid: documentId };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const projectDocsMatch = suffix.match(/^projects\/([^/]+)\/docs$/);
    if (projectDocsMatch) {
      const projectId = decodeURIComponent(projectDocsMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'GET') {
        const knowledge = await store.listProjectKnowledgeWithContent({ projectId });
        const payload: OfficialProjectDocumentListPayload = knowledge
          .filter((item) => item.sourceType !== 'file')
          .map((item) => toOfficialProjectDocument(project.id, item));
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'POST') {
        const body = await readJson<ProjectDocumentCreateBody>(request);
        const validationError = validateOfficialProjectDocumentCreate(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const content = body.content as string;
        const knowledge = await store.createProjectKnowledge(project.id, {
          title: body.file_name as string,
          sourceType: 'text',
          mimeType: 'text/plain',
          size: Buffer.byteLength(content, 'utf8'),
          contentText: content,
        });
        if (!knowledge) {
          sendJson(response, 404, { error: 'Project not found' });
          return true;
        }

        const created = await store.getProjectKnowledgeWithContent(knowledge.id);
        const payload: OfficialProjectDocumentResponsePayload = toOfficialProjectDocument(project.id, created ?? { ...knowledge, contentText: content });
        sendJson(response, 201, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const projectSyncsDeleteManyMatch = suffix.match(/^projects\/([^/]+)\/syncs\/delete_many$/);
    if (projectSyncsDeleteManyMatch) {
      const projectId = decodeURIComponent(projectSyncsDeleteManyMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'POST') {
        const body = await readJson<ProjectSyncDeleteManyBody>(request);
        const validationError = validateOfficialProjectSyncDeleteMany(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const deletedIds = await store.deleteManyProjectSyncSources(project.id, body.sync_source_uuids as string[]);
        const payload: OfficialProjectSyncDeleteManyPayload = { sync_source_uuids: deletedIds };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const projectSyncItemMatch = suffix.match(/^projects\/([^/]+)\/syncs\/([^/]+)$/);
    if (projectSyncItemMatch) {
      const projectId = decodeURIComponent(projectSyncItemMatch[1]);
      const syncSourceId = decodeURIComponent(projectSyncItemMatch[2]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'DELETE') {
        const deleted = await store.deleteProjectSyncSource(project.id, syncSourceId);
        if (!deleted) {
          sendJson(response, 404, { error: 'Project sync source not found' });
          return true;
        }

        const payload: OfficialProjectSyncSourceDeletePayload = { uuid: syncSourceId };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const projectSyncsMatch = suffix.match(/^projects\/([^/]+)\/syncs$/);
    if (projectSyncsMatch) {
      const projectId = decodeURIComponent(projectSyncsMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'GET') {
        const payload: OfficialProjectSyncSourceListPayload = await store.listProjectSyncSources(project.id);
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'POST') {
        const body = await readJson<ProjectSyncCreateBody>(request);
        const validationError = validateOfficialProjectSyncCreate(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const syncSource = await store.createProjectSyncSource(project.id, {
          type: body.sync_source_type as OfficialProjectSyncSourceType,
          config: body.sync_source_config as Record<string, unknown>,
        });
        if (!syncSource) {
          sendJson(response, 404, { error: 'Project not found' });
          return true;
        }

        const payload: OfficialProjectSyncSourceResponsePayload = syncSource;
        sendJson(response, 201, payload);
        return true;
      }

      if (request.method === 'PUT') {
        const body = await readJson<ProjectSyncUpdateBody>(request);
        const validationError = validateOfficialProjectSyncUpdate(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const status = isRecord(body.status) ? body.status : undefined;
        const syncSource = await store.updateProjectSyncSource(project.id, {
          uuid: (body.uuid ?? body.sync_source_uuid) as string,
          ...(isRecord(body.sync_source_config) ? { config: body.sync_source_config } : {}),
          ...(isOfficialProjectSyncStatusState(status?.state) ? { statusState: status.state } : {}),
        });
        if (!syncSource) {
          sendJson(response, 404, { error: 'Project sync source not found' });
          return true;
        }

        const payload: OfficialProjectSyncSourceResponsePayload = syncSource;
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const projectFilesMatch = suffix.match(/^projects\/([^/]+)\/files$/);
    if (request.method === 'GET' && projectFilesMatch) {
      const projectId = decodeURIComponent(projectFilesMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const files = (await store.listProjectKnowledge({ projectId })).filter((item) => item.sourceType === 'file');
      const payload: OfficialProjectFileListPayload = files.map(toOfficialProjectFile);
      sendJson(response, 200, payload);
      return true;
    }

    const projectSyncMatch = suffix.match(/^projects\/([^/]+)\/sync$/);
    if ((request.method === 'GET' || request.method === 'POST') && projectSyncMatch) {
      const projectId = decodeURIComponent(projectSyncMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      if (request.method === 'POST') {
        const body = await readJson<OfficialProjectSyncTriggerRequest>(request);
        const validationError = validateOfficialProjectSyncTrigger(body, projectId);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const payload: OfficialProjectSyncTriggerPayload = {
          kb_resync_status: 'no_op',
          conversation_backfill_triggered: true,
          gdrive_resource_backfill_triggered: false,
        };
        sendJson(response, 202, payload);
        return true;
      }

      const payload: OfficialProjectSyncStatusPayload = {
        project_uuid: project.id,
        status: 'idle',
        last_synced_at: null,
        pending_syncs: [],
      };
      sendJson(response, 200, payload);
      return true;
    }

    const projectDetailMatch = suffix.match(/^projects\/([^/]+)$/);
    if (request.method === 'GET' && projectDetailMatch) {
      const projectId = decodeURIComponent(projectDetailMatch[1]);
      const project = await store.getProject(projectId);
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectDetailPayload = await toOfficialProjectDetail(project);
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'PUT' && projectDetailMatch) {
      const projectId = decodeURIComponent(projectDetailMatch[1]);
      const body = await readJson<OfficialProjectMutationRequest>(request);
      const validationError = validateOfficialProjectMutation(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const project = await store.updateProject(projectId, normalizeOfficialProjectMutation(body));
      if (!project) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectDetailPayload = await toOfficialProjectDetail(project);
      sendJson(response, 202, payload);
      return true;
    }

    if (request.method === 'DELETE' && projectDetailMatch) {
      const projectId = decodeURIComponent(projectDetailMatch[1]);
      const deleted = await store.deleteProject(projectId);
      if (!deleted) {
        sendJson(response, 404, { error: 'Project not found' });
        return true;
      }

      const payload: OfficialProjectDeletePayload = undefined;
      void payload;
      response.writeHead(204).end();
      return true;
    }

    if (request.method === 'GET' && suffix === 'skills/list-skills') {
      const payload: OfficialSkillListPayload = {
        skills: await store.listSkills({
          query: url.searchParams.get('searchQuery') || undefined,
        }),
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'skills') {
      const body = await readJson<OfficialSkillCreateRequest>(request);
      const validationError = validateSkillCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialSkillResponsePayload = { skill: await store.createSkill(body as SkillCreateInput) };
      sendJson(response, 201, payload);
      return true;
    }

    const skillMutationMatch = suffix.match(/^skills\/([^/]+)$/);
    if (skillMutationMatch) {
      const skillId = decodeURIComponent(skillMutationMatch[1]);

      if (request.method === 'PATCH') {
        const body = await readJson<OfficialSkillUpdateRequest>(request);
        const validationError = validateSkillUpdateRequest(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const skill = await store.updateSkill(skillId, body as { status: SkillSummary['status'] });
        if (!skill) {
          sendJson(response, 404, { error: 'Skill not found' });
          return true;
        }

        const payload: OfficialSkillResponsePayload = { skill };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix === 'notification/preferences') {
      const payload: OfficialNotificationPreferencesPayload = {
        preferences: {
          notifications_enabled: settings.notificationsEnabled,
          response_completion_notifications: settings.responseCompletionNotifications,
          code_notifications: settings.codeNotifications,
          code_permission_notifications: settings.codePermissionNotifications,
          code_email_notifications: settings.codeEmailNotifications,
          dispatch_notifications: settings.dispatchNotifications,
        },
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'notification/channels') {
      const body = await readJson<OfficialNotificationChannelsRequest>(request);
      const validationError = validateNotificationChannelsRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialNotificationChannelsPayload = { channels: [] };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'kyc_status') {
      const payload: OfficialKycStatusPayload = {
        status: 'not_required',
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'pending_domain_claim') {
      const payload: OfficialPendingDomainClaimPayload = {
        pending_domain_claim: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'mcp/remote_servers') {
      const payload: OfficialRemoteServerListPayload = await store.listRemoteServers();
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'mcp/remote_servers') {
      const body = await readJson<OfficialRemoteServerCreateRequest>(request);
      const validationError = validateRemoteServerCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialRemoteServerResponsePayload = await store.createRemoteServer(toRemoteServerCreateInput(body));
      sendJson(response, 201, payload);
      return true;
    }

    const remoteServerMutationMatch = suffix.match(/^mcp\/remote_servers\/([^/]+)$/);
    if (remoteServerMutationMatch) {
      const remoteServerId = decodeURIComponent(remoteServerMutationMatch[1]);

      if (request.method === 'DELETE') {
        const deleted = await store.deleteRemoteServer(remoteServerId);
        if (!deleted) {
          sendJson(response, 404, { error: 'Remote server not found' });
          return true;
        }

        const payload: OfficialRemoteServerDeletePayload = undefined;
        void payload;
        response.writeHead(204).end();
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix === 'shares') {
      const payload: OfficialSharesPayload = [];
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'cowork_settings') {
      const payload: OfficialCoworkSettingsPayload = {
        enabled: false,
        can_be_enabled: false,
        dittos_enabled: false,
        otlp_endpoint: null,
        otlp_protocol: null,
        otlp_headers: null,
        otlp_resource_attributes: null,
        skip_approvals_enabled: null,
        always_allow_for_mcp_write_tools_enabled: null,
        first_enabled_at: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'subscription_details') {
      const payload = officialSubscriptionDetails(settings);
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'paused_subscription_details') {
      const payload: OfficialPausedSubscriptionDetailsPayload = {
        plan_type: 'free',
        manual_pause_scheduled_at: null,
        payment_paused_until: null,
        price: null,
        currency: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'overage_spend_limit') {
      const payload: OfficialOverageSpendLimitPayload = null;
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'overage_credit_grant') {
      const payload: OfficialOverageCreditGrantPayload = {
        amount_minor_units: null,
        available: false,
        currency: null,
        eligible: false,
        feature: null,
        granted: false,
        needs_payment_setup: false,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'prepaid/credits') {
      const payload: OfficialPrepaidCreditsPayload = {
        amount: 0,
        auto_reload_settings: null,
        currency: null,
        last_paid_purchase_cents: null,
        pending_invoice_amount_cents: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'payment_method') {
      const payload: OfficialPaymentMethodPayload = null;
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'usage') {
      const payload: OfficialUsagePayload = officialUsageResponse();
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'memory/settings') {
      const payload: OfficialMemorySettingsPayload = {
        enabled_saffron: settings.memoryEnabled ? true : null,
        enabled_saffron_search: settings.chatSearchEnabled,
        enabled_melange: null,
        memory_mode: settings.memoryEnabled ? 'enabled' : null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'memory') {
      const payload: OfficialMemoryPayload = {
        memory: settings.memoryEnabled ? settings.style : '',
        controls: null,
        updated_at: settings.memoryEnabled ? new Date().toISOString() : null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'marketplaces/list-default-marketplaces') {
      const payload: OfficialMarketplaceListPayload = {
        marketplaces: [officialDefaultMarketplace()],
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'marketplaces/list-account-marketplaces') {
      const payload: OfficialMarketplaceListPayload = {
        marketplaces: [],
      };
      sendJson(response, 200, payload);
      return true;
    }

    const marketplaceDetailPath = suffix.match(/^marketplaces\/([^/]+)$/);
    if (request.method === 'GET' && marketplaceDetailPath) {
      const payload: OfficialMarketplaceDetailPayload = {
        marketplace: {
          id: decodeURIComponent(marketplaceDetailPath[1]),
          connectors: [],
          featured_connectors: [],
          categories: [],
        },
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'sync/github/auth') {
      const payload: OfficialGitHubSyncAuthPayload = {
        connected: false,
        provider: 'github',
        scopes: [],
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'sync/github/repos') {
      const repositories: OfficialGitHubReposPayload['repositories'] = [
        {
          id: 'repo-local-maya',
          name: 'maya',
          full_name: 'local/maya',
          default_branch: 'main',
          private: true,
          provider: 'github',
          updated_at: new Date().toISOString(),
        },
      ];
      const payload: OfficialGitHubReposPayload = {
        repositories,
        repos: repositories,
        has_more: false,
        next_page: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'plugins/list-plugins') {
      const payload: OfficialPluginListPayload = {
        plugins: await store.listPlugins({
          query: url.searchParams.get('searchQuery') || undefined,
          enabledOnly: url.searchParams.get('enabled_only') === 'true',
        }),
        has_more: false,
        next_page: null,
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'plugins') {
      const body = await readJson<OfficialPluginCreateRequest>(request);
      const validationError = validatePluginCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialPluginResponsePayload = { plugin: await store.createPlugin(body as PluginCreateInput) };
      sendJson(response, 201, payload);
      return true;
    }

    const pluginMutationMatch = suffix.match(/^plugins\/([^/]+)$/);
    if (pluginMutationMatch) {
      const pluginId = decodeURIComponent(pluginMutationMatch[1]);

      if (request.method === 'PATCH') {
        const body = await readJson<OfficialPluginUpdateRequest>(request);
        const validationError = validatePluginUpdateRequest(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const plugin = await store.updatePlugin(pluginId, body as { status: PluginSummary['status'] });
        if (!plugin) {
          sendJson(response, 404, { error: 'Plugin not found' });
          return true;
        }

        const payload: OfficialPluginResponsePayload = { plugin };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix === 'mcp/v2/bootstrap') {
      if (acceptsEventStream(request)) {
        const remoteServers = await store.listRemoteServers();
        const [serverListEvent, serverBaseEvent, firstPassCompleteEvent, completedEvent] = officialMcpBootstrapStreamEventTypes;
        const events: OfficialMcpBootstrapStreamEvent[] = [
          { event: serverListEvent, data: { servers: remoteServers.map(toRemoteServerListEvent) } },
          ...remoteServers.map(
            (remoteServer): OfficialMcpBootstrapStreamEvent => ({ event: serverBaseEvent, data: toRemoteServerBaseEvent(remoteServer) }),
          ),
          { event: firstPassCompleteEvent, data: {} },
          { event: completedEvent, data: {} },
        ];
        sendNamedEventStream(response, events);
        return true;
      }

      const connectors = await store.listConnectors({
        query: url.searchParams.get('searchQuery') || undefined,
      });
      const payload: OfficialMcpBootstrapPayload = {
        connectors: mergeMcpBootstrapDirectoryConnectors(connectors),
        skills: await store.listSkills({
          query: url.searchParams.get('searchQuery') || undefined,
        }),
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'shared_chats') {
      const payload: OfficialSharedChatListPayload = {
        sharedChats: await store.listSharedChats({
          query: url.searchParams.get('searchQuery') || undefined,
          includeRevoked: url.searchParams.get('includeRevoked') === 'true' || url.searchParams.get('include_revoked') === 'true',
        }),
      };
      sendJson(response, 200, payload);
      return true;
    }

    const sharedChatDetailMatch = suffix.match(/^shared_chats\/([^/]+)\/conversation$/);
    if (sharedChatDetailMatch) {
      const sharedChatId = decodeURIComponent(sharedChatDetailMatch[1]);

      if (request.method === 'GET') {
        const sharedChat = await store.getSharedChat(sharedChatId);
        if (!sharedChat) {
          sendJson(response, 404, { error: 'Shared chat not found' });
          return true;
        }

        if (sharedChat.revokedAt) {
          sendJson(response, 410, { error: 'Shared chat link has been revoked' });
          return true;
        }

        const conversation = await store.getConversation(sharedChat.conversationId);
        if (!conversation) {
          sendJson(response, 404, { error: 'Shared chat conversation not found' });
          return true;
        }

        const payload: OfficialSharedChatDetailPayload = { sharedChat, conversation };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    const sharedChatMatch = suffix.match(/^shared_chats\/([^/]+)$/);
    if (sharedChatMatch) {
      const sharedChatId = decodeURIComponent(sharedChatMatch[1]);

      if (request.method === 'GET') {
        const sharedChat = await store.getSharedChat(sharedChatId);
        if (!sharedChat) {
          sendJson(response, 404, { error: 'Shared chat not found' });
          return true;
        }

        const payload: OfficialSharedChatResponsePayload = { sharedChat };
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'DELETE') {
        const sharedChat = await store.revokeSharedChat(sharedChatId);
        if (!sharedChat) {
          sendJson(response, 404, { error: 'Shared chat not found' });
          return true;
        }

        const payload: OfficialSharedChatResponsePayload = { sharedChat };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix === 'attachments') {
      const payload: OfficialAttachmentListPayload = { attachments: await store.listAttachments() };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'attachments') {
      const body = await readJson<OfficialAttachmentCreateRequest>(request);
      const validationError = validateAttachmentCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const declaredSize = typeof body.size === 'number' ? body.size : 0;
      const payloadBytes = attachmentPayloadBytes(body);
      const effectiveSize = payloadBytes ?? declaredSize;
      if (effectiveSize > maxAttachmentBytes) {
        sendJson(response, 413, { error: `attachment exceeds ${maxAttachmentBytes} byte limit` });
        return true;
      }

      const payload: OfficialAttachmentResponsePayload = {
        attachment: await store.createAttachment({
          name: body.name as string,
          mimeType: body.mimeType as string,
          size: effectiveSize,
          contentText: typeof body.contentText === 'string' ? body.contentText : undefined,
          contentBase64: typeof body.contentBase64 === 'string' ? body.contentBase64 : undefined,
        }),
      };
      sendJson(response, 201, payload);
      return true;
    }

    const attachmentDownloadMatch = suffix.match(/^attachments\/([^/]+)\/download$/);
    if (request.method === 'GET' && attachmentDownloadMatch) {
      const attachmentId = decodeURIComponent(attachmentDownloadMatch[1]);
      const attachment = await store.getAttachmentDownload(attachmentId);
      if (!attachment) {
        sendJson(response, 404, { error: 'Attachment not found' });
        return true;
      }

      const payload: OfficialAttachmentDownloadPayload = { attachment };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'GET' && suffix === 'artifacts') {
      const payload: OfficialArtifactListPayload = {
        artifacts: await store.listArtifacts({
          query: url.searchParams.get('searchQuery') || undefined,
          archiveMode: archiveModeFromSearch(url.searchParams),
        }),
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'artifacts') {
      const body = await readJson<ArtifactCreateBody>(request);
      const validationError = validateArtifactCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialArtifactResponsePayload = { artifact: await store.createArtifact(body as Parameters<typeof store.createArtifact>[0]) };
      sendJson(response, 201, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'artifacts/download-bundle') {
      const body = await readJson<OfficialArtifactDownloadBundleRequest>(request);
      const validationError = validateArtifactDownloadBundleRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialArtifactDownloadBundlePayload = { bundle: await store.getArtifactDownloadBundle(body.artifactIds as string[]) };
      sendJson(response, 200, payload);
      return true;
    }

    const artifactDownloadMatch = suffix.match(/^artifacts\/([^/]+)\/download$/);
    if (artifactDownloadMatch) {
      const artifactId = decodeURIComponent(artifactDownloadMatch[1]);

      if (request.method === 'GET') {
        const artifact = await store.getArtifactDownload(artifactId);
        if (!artifact) {
          sendJson(response, 404, { error: 'Artifact not found' });
          return true;
        }

        const payload: OfficialArtifactDownloadPayload = { artifact };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix === 'mcp/v2/connectors') {
      const payload: OfficialConnectorListPayload = {
        connectors: await store.listConnectors({
          query: url.searchParams.get('searchQuery') || undefined,
        }),
      };
      sendJson(response, 200, payload);
      return true;
    }

    if (request.method === 'POST' && suffix === 'mcp/v2/connectors') {
      const body = await readJson<OfficialConnectorCreateRequest>(request);
      const validationError = validateConnectorCreateRequest(body);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return true;
      }

      const payload: OfficialConnectorResponsePayload = { connector: await store.createConnector(body as ConnectorCreateInput) };
      sendJson(response, 201, payload);
      return true;
    }

    const connectorMutationMatch = suffix.match(/^mcp\/v2\/connectors\/([^/]+)$/);
    if (connectorMutationMatch) {
      const connectorId = decodeURIComponent(connectorMutationMatch[1]);

      if (request.method === 'PATCH') {
        const body = await readJson<OfficialConnectorUpdateRequest>(request);
        const validationError = validateConnectorUpdateRequest(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const connector = await store.updateConnector(connectorId, body as { status: ConnectorSummary['status'] });
        if (!connector) {
          sendJson(response, 404, { error: 'Connector not found' });
          return true;
        }

        const payload: OfficialConnectorResponsePayload = { connector };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }

    if (request.method === 'GET' && suffix.startsWith('referral/eligibility')) {
      const payload: OfficialReferralEligibilityPayload = {
        eligible: false,
        campaign: url.searchParams.get('campaign'),
        source: url.searchParams.get('source'),
      };
      sendJson(response, 200, payload);
      return true;
    }

    const artifactVersionsMatch = suffix.match(/^artifacts\/([^/]+)\/versions$/);
    if (request.method === 'GET' && artifactVersionsMatch) {
      const artifactId = decodeURIComponent(artifactVersionsMatch[1]);
      const versions = await store.getArtifactVersions(artifactId);

      const payload: OfficialArtifactVersionsPayload = {
        artifact_versions: (versions ?? []).map((version) => toOfficialArtifactVersion(version, url.searchParams.get('source'))),
      };
      sendJson(response, 200, payload);
      return true;
    }

    const artifactDetailMatch = suffix.match(/^artifacts\/([^/]+)$/);
    if (artifactDetailMatch) {
      const artifactId = decodeURIComponent(artifactDetailMatch[1]);

      if (request.method === 'GET') {
        const artifact = await store.getArtifact(artifactId);
        if (!artifact) {
          sendJson(response, 404, { error: 'Artifact not found' });
          return true;
        }

        const payload: OfficialArtifactResponsePayload = { artifact };
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'PATCH') {
        const body = await readJson<ArtifactUpdateBody>(request);
        const validationError = validateArtifactUpdateRequest(body);
        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        const artifact = await store.updateArtifact(artifactId, body as Parameters<typeof store.updateArtifact>[1]);
        if (!artifact) {
          sendJson(response, 404, { error: 'Artifact not found' });
          return true;
        }

        const payload: OfficialArtifactResponsePayload = { artifact };
        sendJson(response, 200, payload);
        return true;
      }

      if (request.method === 'DELETE') {
        const deleted = await store.deleteArtifact(artifactId);
        if (!deleted) {
          sendJson(response, 404, { error: 'Artifact not found' });
          return true;
        }

        const payload: OfficialArtifactDeletePayload = { ok: true };
        sendJson(response, 200, payload);
        return true;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
      return true;
    }
  }

  const stripeBalancePath = url.pathname.match(stripeRoute('/balance'));
  if (request.method === 'GET' && stripeBalancePath) {
    const payload: OfficialStripeBalancePayload = {
      balance: 0,
      currency: null,
    };
    sendJson(response, 200, payload);
    return true;
  }

  const consumerPricingPath = url.pathname.match(billingRoute('/consumer_pricing'));
  if (request.method === 'POST' && consumerPricingPath) {
    const body = await readJson<OfficialConsumerPricingRequest>(request);
    const validationError = validateConsumerPricingRequest(body);
    if (validationError) {
      sendJson(response, 400, { error: validationError });
      return true;
    }

    const payload: OfficialConsumerPricingPayload = {
      country: 'US',
      currency: 'USD',
      price: body.billingInterval === 'yearly' ? 20000 : 2000,
      taxAmount: null,
      undiscountedPrice: null,
      undiscountedTaxAmount: null,
      offer: null,
      offerDetails: null,
      stripeBalanceToBeApplied: 0,
      trialInfo: null,
      proTrialExperiment: null,
      promotionStatus: null,
      taxDisplay: {
        show_included: false,
        tax_label: null,
      },
    };
    sendJson(response, 200, payload);
    return true;
  }

  const oauthTokensPath = url.pathname.match(oauthOrganizationRoute('/oauth_tokens'));
  if (request.method === 'GET' && oauthTokensPath) {
    const payload: OfficialOAuthTokensPayload = {
      application_slug: url.searchParams.get('application_slug'),
      tokens: [],
    };
    sendJson(response, 200, payload);
    return true;
  }

  return false;
}

const officialProjectMutationKeySet: ReadonlySet<string> = new Set(officialProjectMutationKeys);
const officialChatCompletionKeySet: ReadonlySet<string> = new Set(officialChatCompletionKeys);
const officialChatCompletionCreateConversationKeySet: ReadonlySet<string> = new Set(officialChatCompletionCreateConversationKeys);
const officialChatCompletionFollowupKeySet: ReadonlySet<string> = new Set(officialChatCompletionFollowupKeys);
const officialProjectDocumentCreateKeySet: ReadonlySet<string> = new Set(officialProjectDocumentCreateKeys);
const officialProjectKnowledgeCreateKeySet: ReadonlySet<string> = new Set(officialProjectKnowledgeCreateKeys);
const officialProjectSyncCreateKeySet: ReadonlySet<string> = new Set(officialProjectSyncCreateKeys);
const officialProjectSyncUpdateKeySet: ReadonlySet<string> = new Set(officialProjectSyncUpdateKeys);
const officialProjectSyncDeleteManyKeySet: ReadonlySet<string> = new Set(officialProjectSyncDeleteManyKeys);
const officialProjectSyncTriggerKeySet: ReadonlySet<string> = new Set(officialProjectSyncTriggerKeys);
const officialProjectSyncSourceTypeSet: ReadonlySet<string> = new Set(officialProjectSyncSourceTypes);
const officialProjectSyncStatusStateSet: ReadonlySet<string> = new Set(officialProjectSyncStatusStates);
const officialConversationTitleKeySet: ReadonlySet<string> = new Set(officialConversationTitleKeys);
const officialConversationUpdateKeySet: ReadonlySet<string> = new Set(officialConversationUpdateKeys);
const officialConsumerPricingKeySet: ReadonlySet<string> = new Set(officialConsumerPricingKeys);
const officialNotificationChannelsKeySet: ReadonlySet<string> = new Set(officialNotificationChannelsKeys);
const officialArtifactCreateKeySet: ReadonlySet<string> = new Set(officialArtifactCreateKeys);
const officialArtifactUpdateKeySet: ReadonlySet<string> = new Set(officialArtifactUpdateKeys);
const officialArtifactDownloadBundleKeySet: ReadonlySet<string> = new Set(officialArtifactDownloadBundleKeys);
const officialAttachmentCreateKeySet: ReadonlySet<string> = new Set(officialAttachmentCreateKeys);
const officialConnectorCreateKeySet: ReadonlySet<string> = new Set(officialConnectorCreateKeys);
const officialConnectorUpdateKeySet: ReadonlySet<string> = new Set(officialConnectorUpdateKeys);
const officialRemoteServerCreateKeySet: ReadonlySet<string> = new Set(officialRemoteServerCreateKeys);
const officialSkillCreateKeySet: ReadonlySet<string> = new Set(officialSkillCreateKeys);
const officialSkillUpdateKeySet: ReadonlySet<string> = new Set(officialSkillUpdateKeys);
const officialPluginCreateKeySet: ReadonlySet<string> = new Set(officialPluginCreateKeys);
const officialPluginUpdateKeySet: ReadonlySet<string> = new Set(officialPluginUpdateKeys);
const officialMessageUpdateKeySet: ReadonlySet<string> = new Set(officialMessageUpdateKeys);
const officialAuthStartKeySet: ReadonlySet<string> = new Set(officialAuthStartKeys);

const officialSettingsKeys: ReadonlySet<string> = new Set(officialSettingsWireKeys);
const officialSettingsActionKeySet: ReadonlySet<string> = new Set(officialSettingsActionKeys);

function validateAuthStartRequest(body: OfficialAuthStartRequest) {
  if (!isRecord(body)) return 'auth start body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialAuthStartKeySet.has(key));
  if (unsupportedKey) return `auth start field is not supported: ${unsupportedKey}`;

  if (body.application_slug !== 'claude-ai') return 'application_slug is not supported';
  if (body.method !== 'email' && body.method !== 'google' && body.method !== 'sso') return 'auth method is not supported';

  if (body.method === 'email') {
    if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) return 'email is required';
  } else if (body.email !== undefined && typeof body.email !== 'string') {
    return 'email must be a string';
  }

  if (body.redirect_url !== undefined && typeof body.redirect_url !== 'string') return 'redirect_url must be a string';
  try {
    officialAuthStartRequestBody(body);
  } catch {
    return 'auth start request body does not match official contract';
  }

  return undefined;
}

function officialAuthStartReceipt(body: OfficialAuthStartRequest): OfficialAuthStartReceipt {
  const methodNextStep = {
    email: 'email_link',
    google: 'oauth_redirect',
    sso: 'sso_redirect',
  } as const;

  return {
    id: `auth-${Date.now().toString(36)}`,
    method: body.method,
    status: 'accepted',
    next_step: methodNextStep[body.method],
    application_slug: 'claude-ai',
    ...(body.email?.trim() ? { email: body.email.trim().toLowerCase() } : {}),
    redirect_url: body.redirect_url?.trim() || null,
    created_at: new Date().toISOString(),
    is_anonymous_session_preserved: true,
    credential_values_persisted: false,
  };
}

function validateOfficialProjectMutation(body: OfficialProjectMutationRequest) {
  if (!isRecord(body)) return 'project mutation body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectMutationKeySet.has(key));
  if (unsupportedKey) return `project mutation field is not supported: ${unsupportedKey}`;

  if (body.name !== undefined && typeof body.name !== 'string') return 'name must be a string';
  if (body.description !== undefined && typeof body.description !== 'string') return 'description must be a string';
  if (body.custom_instructions !== undefined && typeof body.custom_instructions !== 'string') return 'custom_instructions must be a string';
  if (body.is_private !== undefined && typeof body.is_private !== 'boolean') return 'is_private must be a boolean';
  if (body.is_archived !== undefined && typeof body.is_archived !== 'boolean') return 'is_archived must be a boolean';
  if (body.is_starred !== undefined && typeof body.is_starred !== 'boolean') return 'is_starred must be a boolean';
  try {
    officialProjectMutationRequestBody(body);
  } catch {
    return 'project mutation request body does not match official contract';
  }

  return undefined;
}

function validateOfficialProjectDocumentCreate(body: ProjectDocumentCreateBody) {
  if (!isRecord(body)) return 'project document body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectDocumentCreateKeySet.has(key));
  if (unsupportedKey) return `project document field is not supported: ${unsupportedKey}`;

  if (typeof body.file_name !== 'string' || !body.file_name.trim()) return 'file_name is required';
  if (typeof body.content !== 'string' || !body.content.trim()) return 'content is required';
  try {
    officialProjectDocumentCreateRequestBody(body);
  } catch {
    return 'project document request body does not match official contract';
  }

  return undefined;
}

function validateOfficialProjectSyncCreate(body: ProjectSyncCreateBody) {
  if (!isRecord(body)) return 'project sync body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectSyncCreateKeySet.has(key));
  if (unsupportedKey) return `project sync field is not supported: ${unsupportedKey}`;

  if (typeof body.sync_source_type !== 'string' || !isOfficialProjectSyncSourceType(body.sync_source_type)) {
    return `sync_source_type is not supported: ${String(body.sync_source_type)}`;
  }
  if (!isRecord(body.sync_source_config)) return 'sync_source_config is required';
  try {
    officialProjectSyncCreateRequestBody(body);
  } catch {
    return 'project sync create request body does not match official contract';
  }
  const configValidationError = validateOfficialProjectSyncCreateConfig(body);
  if (configValidationError) return configValidationError;

  return undefined;
}

function validateOfficialProjectSyncCreateConfig(body: ProjectSyncCreateBody) {
  try {
    if (body.sync_source_type === 'github') {
      officialProjectGitHubSyncCreateRequestBody(body.sync_source_config as OfficialProjectGitHubSyncConfig);
    } else if (body.sync_source_type === 'gdrive') {
      officialProjectGDriveSyncCreateRequestBody(body.sync_source_config as OfficialProjectGDriveSyncConfig);
    } else if (body.sync_source_type === 'mcpres') {
      officialProjectMcpResourceSyncCreateRequestBody(body.sync_source_config as OfficialProjectMcpResourceSyncConfig);
    }
  } catch {
    return `project sync ${body.sync_source_type} config does not match official contract`;
  }

  return undefined;
}

function validateOfficialProjectSyncUpdate(body: ProjectSyncUpdateBody) {
  if (!isRecord(body)) return 'project sync body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectSyncUpdateKeySet.has(key));
  if (unsupportedKey) return `project sync field is not supported: ${unsupportedKey}`;

  const syncSourceId = body.uuid ?? body.sync_source_uuid;
  if (typeof syncSourceId !== 'string' || !syncSourceId.trim()) return 'sync source uuid is required';
  if (body.sync_source_config !== undefined && !isRecord(body.sync_source_config)) return 'sync_source_config must be an object';
  if (body.status !== undefined) {
    if (!isRecord(body.status)) return 'status must be an object';
    if (body.status.state !== undefined && (typeof body.status.state !== 'string' || !isOfficialProjectSyncStatusState(body.status.state))) {
      return `status.state is not supported: ${String(body.status.state)}`;
    }
  }
  if (typeof body.uuid === 'string') {
    try {
      officialProjectSyncUpdateRequestBody(body);
    } catch {
      return 'project sync update request body does not match official contract';
    }
  }

  return undefined;
}

function validateOfficialProjectSyncDeleteMany(body: ProjectSyncDeleteManyBody) {
  if (!isRecord(body)) return 'project sync delete_many body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectSyncDeleteManyKeySet.has(key));
  if (unsupportedKey) return `project sync field is not supported: ${unsupportedKey}`;

  if (!Array.isArray(body.sync_source_uuids) || !body.sync_source_uuids.every((item) => typeof item === 'string' && item.trim())) {
    return 'sync_source_uuids must be a string array';
  }
  try {
    officialProjectSyncDeleteManyRequestBody(body);
  } catch {
    return 'project sync delete_many request body does not match official contract';
  }

  return undefined;
}

function validateOfficialProjectSyncTrigger(body: OfficialProjectSyncTriggerRequest, projectId: string) {
  if (!isRecord(body)) return 'project sync trigger body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialProjectSyncTriggerKeySet.has(key));
  if (unsupportedKey) return `project sync trigger field is not supported: ${unsupportedKey}`;

  if (body.projectUuid !== projectId) return 'project sync trigger projectUuid must match route project id';
  try {
    officialProjectSyncTriggerRequestBody(body);
  } catch {
    return 'project sync trigger request body does not match official contract';
  }

  return undefined;
}

function validateOfficialSettingsUpdate(body: OfficialSettingsUpdateRequest) {
  if (!isRecord(body)) return 'settings update body is required';

  const unsupportedTopLevelKey = Object.keys(body).find((key) => key !== 'settings');
  if (unsupportedTopLevelKey) return `settings update field is not supported: ${unsupportedTopLevelKey}`;

  if (!isRecord(body.settings)) return 'settings body is required';

  const settings = body.settings as Record<string, unknown>;
  const unsupportedKey = Object.keys(settings).find((key) => !officialSettingsKeys.has(key));
  if (unsupportedKey) return `settings field is not supported: ${unsupportedKey}`;
  try {
    officialSettingsUpdateRequestBody(body);
  } catch {
    return 'settings update request body does not match official contract';
  }

  const booleanSettingsKeys = [
    'memory_enabled',
    'chat_search_enabled',
    'web_search_enabled',
    'research_enabled',
    'tools_load_when_needed',
    'connector_search_enabled',
    'flagged_message_model_switching',
    'artifacts_enabled',
    'ai_powered_artifacts_enabled',
    'inline_visualizations_enabled',
    'package_managers_only',
    'skill_customization_enabled',
    'notifications_enabled',
    'response_completion_notifications',
    'code_notifications',
    'code_permission_notifications',
    'code_email_notifications',
    'dispatch_notifications',
    'data_training_enabled',
    'classify_session_states_enabled',
    'high_contrast_dark_theme_enabled',
    'create_pull_requests_automatically',
    'autofix_pull_requests_enabled',
    'location_metadata_enabled',
  ];

  for (const key of booleanSettingsKeys) {
    if (settings[key] !== undefined && typeof settings[key] !== 'boolean') {
      return `${key} must be a boolean`;
    }
  }

  const enumSettingsKeys: Record<string, readonly string[]> = {
    effort: ['default', 'max'],
    theme: ['system', 'light', 'dark'],
    chat_font: ['anthropic-serif', 'system-sans'],
    color_theme: ['buttery', 'light', 'dark'],
    density: ['normal', 'compact', 'comfortable'],
    motion: ['system', 'reduced'],
    voice_style: ['buttery', 'calm', 'direct'],
    voice_speed: ['normal', 'faster', 'slower'],
    claude_code_appearance: ['light', 'dark'],
    browser_extension_default_policy: ['ask', 'allow', 'deny'],
  };

  for (const [key, allowed] of Object.entries(enumSettingsKeys)) {
    const value = settings[key];
    if (value !== undefined && (typeof value !== 'string' || !allowed.includes(value))) {
      return `${key} is not supported: ${String(value)}`;
    }
  }

  if (settings.selected_model !== undefined) {
    if (typeof settings.selected_model !== 'string' || !isKnownClaudeModel(settings.selected_model)) {
      return `selected_model is not supported: ${String(settings.selected_model)}`;
    }
  }

  if (
    settings.code_execution_allowed_domains !== undefined &&
    (!Array.isArray(settings.code_execution_allowed_domains) ||
      !settings.code_execution_allowed_domains.every((domain) => typeof domain === 'string' && domain.trim()))
  ) {
    return 'code_execution_allowed_domains must be a non-empty string array';
  }

  if (
    settings.data_retention_days !== undefined &&
    (typeof settings.data_retention_days !== 'number' || !Number.isFinite(settings.data_retention_days) || settings.data_retention_days < 0)
  ) {
    return 'data_retention_days must be a positive number';
  }

  return undefined;
}

function validateOfficialSettingsActionRequest(body: OfficialSettingsActionRequest) {
  if (!isRecord(body)) return 'settings action body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialSettingsActionKeySet.has(key));
  if (unsupportedKey) return `settings action field is not supported: ${unsupportedKey}`;

  if (typeof body.action !== 'string' || !body.action.trim()) {
    return 'settings action is required';
  }

  return undefined;
}

function validateConsumerPricingRequest(body: OfficialConsumerPricingRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'consumer pricing request body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialConsumerPricingKeySet.has(key));
  if (unsupportedKey) return `consumer pricing field is not supported: ${unsupportedKey}`;

  if (body.billingInterval !== 'monthly' && body.billingInterval !== 'yearly') {
    return `billingInterval is not supported: ${String(body.billingInterval)}`;
  }
  try {
    officialConsumerPricingRequestBody(body);
  } catch {
    return 'consumer pricing request body does not match official contract';
  }

  return undefined;
}

function validateNotificationChannelsRequest(body: OfficialNotificationChannelsRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'notification channels request body is required';

  const unsupportedKey = Object.keys(body).find((key) => !officialNotificationChannelsKeySet.has(key));
  if (unsupportedKey) return `notification channels field is not supported: ${unsupportedKey}`;
  try {
    officialNotificationChannelsRequestBody();
  } catch {
    return 'notification channels request body does not match official contract';
  }

  return undefined;
}

function normalizeOfficialProjectMutation(body: OfficialProjectMutationRequest) {
  const update: {
    name?: string;
    description?: string;
    instructions?: string;
    archived?: boolean;
    starred?: boolean;
  } = {};

  if (typeof body.name === 'string') update.name = body.name;

  if (typeof body.description === 'string') update.description = body.description;

  if (typeof body.custom_instructions === 'string') update.instructions = body.custom_instructions;

  if (typeof body.is_archived === 'boolean') update.archived = body.is_archived;

  if (typeof body.is_starred === 'boolean') update.starred = body.is_starred;

  return update;
}

function normalizeProjectKnowledgeCreateRequest(body: OfficialProjectKnowledgeCreateRequest) {
  return {
    ...(typeof body.title === 'string' ? { title: body.title } : {}),
    ...(typeof body.sourceType === 'string' && isProjectKnowledgeSourceType(body.sourceType) ? { sourceType: body.sourceType } : {}),
    ...(typeof body.mimeType === 'string' ? { mimeType: body.mimeType } : {}),
    ...(typeof body.size === 'number' ? { size: body.size } : {}),
    ...(typeof body.contentText === 'string' ? { contentText: body.contentText } : {}),
    ...(typeof body.contentBase64 === 'string' ? { contentBase64: body.contentBase64 } : {}),
  };
}

function normalizeOfficialSettingsUpdate(body: OfficialSettingsUpdateRequest): Partial<SettingsState> {
  const source: Record<string, unknown> = isRecord(body.settings) ? body.settings : {};
  const update: Partial<SettingsState> = {};
  const target = update as Record<string, unknown>;

  const stringFields: Array<[keyof SettingsState, string]> = [
    ['displayName', 'display_name'],
    ['email', 'email'],
    ['fullName', 'full_name'],
    ['preferredName', 'preferred_name'],
    ['avatarColor', 'avatar_color'],
    ['plan', 'plan'],
    ['style', 'style'],
    ['workDescription', 'work_description'],
    ['selectedModel', 'selected_model'],
    ['effort', 'effort'],
    ['theme', 'theme'],
    ['chatFont', 'chat_font'],
    ['colorTheme', 'color_theme'],
    ['density', 'density'],
    ['motion', 'motion'],
    ['language', 'language'],
    ['spokenLanguage', 'spoken_language'],
    ['voiceStyle', 'voice_style'],
    ['voiceSpeed', 'voice_speed'],
    ['timezone', 'timezone'],
    ['claudeCodeAppearance', 'claude_code_appearance'],
    ['codeFontFamily', 'code_font_family'],
    ['browserExtensionDefaultPolicy', 'browser_extension_default_policy'],
  ];

  const booleanFields: Array<[keyof SettingsState, string]> = [
    ['memoryEnabled', 'memory_enabled'],
    ['chatSearchEnabled', 'chat_search_enabled'],
    ['webSearchEnabled', 'web_search_enabled'],
    ['researchEnabled', 'research_enabled'],
    ['toolsLoadWhenNeeded', 'tools_load_when_needed'],
    ['connectorSearchEnabled', 'connector_search_enabled'],
    ['flaggedMessageModelSwitching', 'flagged_message_model_switching'],
    ['artifactsEnabled', 'artifacts_enabled'],
    ['aiPoweredArtifactsEnabled', 'ai_powered_artifacts_enabled'],
    ['inlineVisualizationsEnabled', 'inline_visualizations_enabled'],
    ['packageManagersOnly', 'package_managers_only'],
    ['skillCustomizationEnabled', 'skill_customization_enabled'],
    ['notificationsEnabled', 'notifications_enabled'],
    ['responseCompletionNotifications', 'response_completion_notifications'],
    ['codeNotifications', 'code_notifications'],
    ['codePermissionNotifications', 'code_permission_notifications'],
    ['codeEmailNotifications', 'code_email_notifications'],
    ['dispatchNotifications', 'dispatch_notifications'],
    ['dataTrainingEnabled', 'data_training_enabled'],
    ['classifySessionStatesEnabled', 'classify_session_states_enabled'],
    ['highContrastDarkThemeEnabled', 'high_contrast_dark_theme_enabled'],
    ['createPullRequestsAutomatically', 'create_pull_requests_automatically'],
    ['autofixPullRequestsEnabled', 'autofix_pull_requests_enabled'],
    ['locationMetadataEnabled', 'location_metadata_enabled'],
  ];

  for (const [field, wireKey] of stringFields) {
    const value = source[wireKey];
    if (typeof value === 'string') target[field] = value;
  }

  for (const [field, wireKey] of booleanFields) {
    const value = source[wireKey];
    if (typeof value === 'boolean') target[field] = value;
  }

  const dataRetentionDays = source.data_retention_days;
  if (typeof dataRetentionDays === 'number' && Number.isFinite(dataRetentionDays)) {
    update.dataRetentionDays = dataRetentionDays;
  }

  const codeExecutionAllowedDomains = source.code_execution_allowed_domains;
  if (Array.isArray(codeExecutionAllowedDomains) && codeExecutionAllowedDomains.every((domain) => typeof domain === 'string')) {
    update.codeExecutionAllowedDomains = codeExecutionAllowedDomains;
  }

  return update;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isOfficialProjectSyncSourceType(value: string): value is OfficialProjectSyncSourceType {
  return officialProjectSyncSourceTypeSet.has(value);
}

function isOfficialProjectSyncStatusState(value: unknown): value is OfficialProjectSyncStatusState {
  return typeof value === 'string' && officialProjectSyncStatusStateSet.has(value);
}

function officialSubscriptionDetails(_settings: SettingsState): OfficialSubscriptionDetailsPayload {
  return {
    plan_ending_before: null,
    plan_ending_at: null,
    next_charge_date: null,
    next_charge_at: null,
    payment_method: null,
    status: 'active',
    billing_interval: 'monthly',
    has_schedule: false,
    has_discounts: false,
    team_promo_ends_at: null,
    gift_details: null,
    payment_paused_until: null,
    scheduled_downgrade: null,
    trial_end_ts: null,
    seat_tier_quantities: null,
    manual_pause_scheduled_at: null,
    subscription_details_url: 'https://play.google.com/store/account/subscriptions',
    subscription_payment_type: null,
    test_clock_frozen_time: null,
    eligible_for_past_due_cycle_reset: null,
    payment_auth_hosted_invoice_url: null,
    currency: null,
  };
}

function officialUsageResponse(): OfficialUsagePayload {
  const allModels = defaultUsageViewState.weeklyLimits.meters[0];
  const sonnetOnly = defaultUsageViewState.weeklyLimits.meters[1];
  const currentSession = defaultUsageViewState.currentSession;
  const nextFiveHourReset = new Date(Date.now() + 2 * 60 * 60 * 1000 + 14 * 60 * 1000).toISOString();
  const nextSevenDayReset = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  return {
    amber_ladder: null,
    cinder_cove: null,
    extra_usage: {
      currency: null,
      daily: null,
      decimal_places: null,
      disabled_reason: null,
      is_enabled: defaultUsageViewState.credits.enabled,
      monthly_limit: null,
      used_credits: null,
      utilization: null,
      weekly: null,
    },
    five_hour: {
      limit_dollars: null,
      remaining_dollars: null,
      resets_at: nextFiveHourReset,
      used_dollars: null,
      utilization: currentSession.percent / 100,
    },
    iguana_necktie: null,
    limits: [
      {
        group: 'five_hour',
        is_active: true,
        kind: 'session',
        percent: currentSession.percent,
        resets_at: nextFiveHourReset,
        scope: null,
        severity: 'ok',
      },
      {
        group: 'seven_day',
        is_active: true,
        kind: 'all_models',
        percent: allModels.percent,
        resets_at: nextSevenDayReset,
        scope: null,
        severity: 'ok',
      },
      {
        group: 'seven_day_sonnet',
        is_active: false,
        kind: 'sonnet',
        percent: sonnetOnly.percent,
        resets_at: nextSevenDayReset,
        scope: null,
        severity: 'ok',
      },
    ],
    omelette_promotional: null,
    seven_day: {
      limit_dollars: null,
      remaining_dollars: null,
      resets_at: nextSevenDayReset,
      used_dollars: null,
      utilization: allModels.percent / 100,
    },
    seven_day_cowork: null,
    seven_day_oauth_apps: null,
    seven_day_omelette: null,
    seven_day_opus: null,
    seven_day_sonnet: {
      limit_dollars: null,
      remaining_dollars: null,
      resets_at: null,
      used_dollars: null,
      utilization: sonnetOnly.percent / 100,
    },
    spend: {
      disabled_reason: null,
      enabled: false,
      limit: null,
      percent: 0,
      severity: 'ok',
      used: {
        amount_minor: 0,
        currency: 'USD',
        exponent: 2,
      },
    },
    tangelo: null,
  };
}

function officialAppStart(settings: SettingsState, url: URL): OfficialAppStartPayload {
  return {
    statsig_hashing_algorithm: url.searchParams.get('statsig_hashing_algorithm') ?? null,
    growthbook_format: url.searchParams.get('growthbook_format') ?? null,
    include_system_prompts: url.searchParams.get('include_system_prompts') === 'true',
    account: {
      tagged_id: `account:${defaultAccountId}`,
      uuid: defaultAccountId,
      email_address: settings.email,
      full_name: settings.fullName,
      display_name: settings.displayName,
      memberships: [
        {
          organization: {
            uuid: defaultOrganizationId,
            name: 'Workspace',
            settings: officialOrganizationSettings(settings),
            capabilities: officialOrganizationCapabilities(),
          },
          role: 'owner',
          seat_tier: {
            tier: settings.plan,
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          notification_preferences: {},
        },
      ],
      workspace_memberships: [],
      invites: [],
      settings: officialAccountSettings(settings),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_verified: true,
      age_is_verified: true,
      is_anonymous: false,
      verified_phone_number_last4: null,
    },
    user: {
      display_name: settings.displayName,
      email: settings.email,
      plan: settings.plan,
    },
    organization: {
      id: defaultOrganizationId,
      name: 'Workspace',
      plan: settings.plan,
    },
    features: {
      claude_web: true,
      projects: true,
      artifacts: settings.artifactsEnabled,
      connectors: true,
      skills: true,
      memory: settings.memoryEnabled,
      chat_search: settings.chatSearchEnabled,
      web_search: settings.webSearchEnabled,
      ai_powered_artifacts: settings.aiPoweredArtifactsEnabled,
      claude_code: true,
      design: true,
    },
    model_selector_state: claudeModels.map((model) => ({
      id: model.id,
      model: model.id,
      thinking: {
        type: 'thinking',
        effort: defaultEffortForClaudeModel(model.id),
        mode: 'off',
      },
      thinking_by_model: [],
      selection_source: model.id === settings.selectedModel ? 'default' : 'available',
    })),
    model_selector_config: [
      {
        id: 'default',
        models: claudeModels.map((model) => ({
          model_id: model.id,
          display_name: model.label,
        })),
      },
    ],
    memory_mode: settings.memoryEnabled ? 'enabled' : null,
  };
}

function officialAccountSettings(settings: SettingsState) {
  return {
    display_name: settings.displayName,
    full_name: settings.fullName,
    default_model: settings.selectedModel,
    selected_model: settings.selectedModel,
    effort: settings.effort,
    enabled_artifacts_attachments: settings.artifactsEnabled,
    enabled_web_search: settings.webSearchEnabled,
    enabled_connector_suggestions: settings.connectorSearchEnabled,
    enabled_model_auto_fallback: false,
    preview_feature_uses_artifacts: settings.artifactsEnabled,
    chat_font: settings.chatFont,
    color_theme: settings.colorTheme,
    theme: settings.theme,
    language: settings.language,
    spoken_language: settings.spokenLanguage,
    data_training_enabled: settings.dataTrainingEnabled,
    response_completion_notifications: settings.responseCompletionNotifications,
    package_managers_only: settings.packageManagersOnly,
    browser_extension_settings: null,
  };
}

function officialOrganizationSettings(settings: SettingsState) {
  return {
    claude_ai_completion_feedback_enabled: true,
    claude_code_metrics_logging_enabled: false,
    managed_agents_enabled: false,
    inline_visualizations_enabled: settings.inlineVisualizationsEnabled,
    claude_ai_integration_sharing_enabled: true,
    claude_ai_chat_sharing_enabled: true,
    default_workspace_settings: {
      enable_api_keys: false,
    },
  };
}

function officialAccountProfile(settings: SettingsState): OfficialAccountProfilePayload {
  return {
    work_function: settings.workDescription || null,
    conversation_preferences: officialConversationPreferences(settings),
    locale: settings.language,
    onboarding_topics: [],
    avatar: null,
    pixel_avatar: null,
    avatar_image_url: null,
  };
}

function officialConversationPreferences(settings: SettingsState): Record<string, unknown> | null {
  const preferences = {
    preferred_name: settings.preferredName,
    style: settings.style,
    selected_model: settings.selectedModel,
    effort: settings.effort,
    chat_font: settings.chatFont,
  };
  const defaultPreferences = {
    preferred_name: defaultSettingsState.preferredName,
    style: defaultSettingsState.style,
    selected_model: defaultSettingsState.selectedModel,
    effort: defaultSettingsState.effort,
    chat_font: defaultSettingsState.chatFont,
  };

  return Object.entries(preferences).some(([key, value]) => value !== defaultPreferences[key as keyof typeof defaultPreferences]) ? preferences : null;
}

function officialOrganizationDetails(settings: SettingsState): OfficialOrganizationDetailsPayload {
  return {
    id: defaultOrganizationId,
    name: 'Workspace',
    display_name: 'Workspace',
    plan: settings.plan,
    role: 'owner',
    settings: {
      timezone: settings.timezone,
      language: settings.language,
      data_training_enabled: settings.dataTrainingEnabled,
    },
  };
}

function officialCurrentUserAccess(settings: SettingsState): OfficialCurrentUserAccessPayload {
  return {
    features: [
      { feature: 'claude_ai', status: 'enabled' },
      { feature: 'projects', status: 'enabled' },
      { feature: 'artifacts', status: settings.artifactsEnabled ? 'enabled' : 'disabled' },
      { feature: 'connectors', status: 'enabled' },
      { feature: 'web_search', status: settings.webSearchEnabled ? 'enabled' : 'disabled' },
      { feature: 'claude_code', status: 'enabled' },
      { feature: 'design', status: 'enabled' },
    ],
    account_permissions: [
      { permission: 'chat.create', status: 'granted' },
      { permission: 'chat.share', status: 'granted' },
      { permission: 'projects.create', status: 'granted' },
      { permission: 'settings.update', status: 'granted' },
    ],
    account_features: [
      { feature: 'max_plan', status: settings.plan.toLowerCase() === 'max' ? 'enabled' : 'disabled' },
    ],
  };
}

function officialSyncIntegrations(settings: SettingsState): OfficialSyncSettingsPayload {
  return [
    {
      type: 'github',
      enabled: settings.connectorSearchEnabled,
      config: null,
    },
    {
      type: 'gdrive',
      enabled: false,
      config: null,
    },
    {
      type: 'slack',
      enabled: false,
      config: null,
    },
    {
      type: 'notion',
      enabled: false,
      config: null,
    },
  ];
}

function officialClaudeCodeRepositories(_settings: SettingsState): OfficialClaudeCodeRepositoryPayload[] {
  return [
    {
      id: 'repo-pretext-tui',
      name: 'pretext-TUI',
      full_name: 'local/pretext-TUI',
      owner: 'local',
      default_branch: 'main',
      private: true,
      provider: 'github',
      updated_at: new Date().toISOString(),
    },
  ];
}

function officialGitHubBranches(_provider: string, owner: string, repository: string): OfficialGitHubBranchesPayload {
  return {
    owner,
    repository,
    branches: [
      {
        name: 'main',
        commit: {
          sha: '0000000000000000000000000000000000000000',
        },
        protected: false,
        default: true,
      },
    ],
  };
}

function officialSyncSettings(settings: SettingsState): OfficialSyncSettingsPayload {
  return {
    settings: {
      display_name: settings.displayName,
      email: settings.email,
      full_name: settings.fullName,
      preferred_name: settings.preferredName,
      avatar_color: settings.avatarColor,
      plan: settings.plan,
      style: settings.style,
      work_description: settings.workDescription,
      selected_model: settings.selectedModel,
      effort: settings.effort,
      theme: settings.theme,
      chat_font: settings.chatFont,
      color_theme: settings.colorTheme,
      density: settings.density,
      motion: settings.motion,
      language: settings.language,
      spoken_language: settings.spokenLanguage,
      voice_style: settings.voiceStyle,
      voice_speed: settings.voiceSpeed,
      timezone: settings.timezone,
      memory_enabled: settings.memoryEnabled,
      chat_search_enabled: settings.chatSearchEnabled,
      web_search_enabled: settings.webSearchEnabled,
      research_enabled: settings.researchEnabled,
      tools_load_when_needed: settings.toolsLoadWhenNeeded,
      connector_search_enabled: settings.connectorSearchEnabled,
      flagged_message_model_switching: settings.flaggedMessageModelSwitching,
      artifacts_enabled: settings.artifactsEnabled,
      ai_powered_artifacts_enabled: settings.aiPoweredArtifactsEnabled,
      inline_visualizations_enabled: settings.inlineVisualizationsEnabled,
      package_managers_only: settings.packageManagersOnly,
      code_execution_allowed_domains: settings.codeExecutionAllowedDomains,
      skill_customization_enabled: settings.skillCustomizationEnabled,
      notifications_enabled: settings.notificationsEnabled,
      response_completion_notifications: settings.responseCompletionNotifications,
      code_notifications: settings.codeNotifications,
      code_permission_notifications: settings.codePermissionNotifications,
      code_email_notifications: settings.codeEmailNotifications,
      dispatch_notifications: settings.dispatchNotifications,
      data_training_enabled: settings.dataTrainingEnabled,
      data_retention_days: settings.dataRetentionDays,
      classify_session_states_enabled: settings.classifySessionStatesEnabled,
      claude_code_appearance: settings.claudeCodeAppearance,
      code_font_family: settings.codeFontFamily,
      high_contrast_dark_theme_enabled: settings.highContrastDarkThemeEnabled,
      create_pull_requests_automatically: settings.createPullRequestsAutomatically,
      autofix_pull_requests_enabled: settings.autofixPullRequestsEnabled,
      browser_extension_default_policy: settings.browserExtensionDefaultPolicy,
      location_metadata_enabled: settings.locationMetadataEnabled,
    },
  };
}

function officialDefaultMarketplace(): OfficialMarketplaceListPayload['marketplaces'][number] {
  const timestamp = new Date().toISOString();

  return {
    id: 'github',
    name: 'github',
    display_name: 'GitHub',
    description: 'Repository-backed connectors and tools.',
    source: 'github',
    source_url: 'https://github.com',
    sync_status: 'idle',
    is_default: true,
    created_at: timestamp,
    updated_at: timestamp,
    sync_started_at: null,
    sync_ended_at: null,
    last_synced_sha: null,
    sync_errors: null,
    auto_sync_on_push: false,
    has_webhook_secret: false,
    default_plugin_installation_preference: null,
    supports_per_org_default_preference: true,
    is_visible_for_org: true,
  };
}

function officialClaudeWebExperience(settings: SettingsState): OfficialClaudeWebExperiencePayload {
  const resetAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  return {
    experiences: officialClaudeWebExperiences(settings),
    rules: {
      global: {
        cooldown: null,
        rate_limit: {
          remaining: 1,
          reset_at: resetAt,
        },
      },
      placements: {
        'admin-capability-tooltip': { cooldown: null, rate_limit: { remaining: 1, reset_at: resetAt } },
        cowork: { cooldown: null, rate_limit: null },
        'global-banner': { cooldown: null, rate_limit: null },
        'home-nudge': { cooldown: null, rate_limit: { remaining: 1, reset_at: resetAt } },
        'sidebar-product-badge': { cooldown: null, rate_limit: null },
        spotlight: { cooldown: null, rate_limit: { remaining: 1, reset_at: resetAt } },
      },
      tiers: {},
    },
  };
}

function officialClaudeWebExperiences(settings: SettingsState): OfficialClaudeWebExperiencePayload['experiences'] {
  const allowedPaths = ['/new', '/chat/*', '/projects', '/project/*', '/customize'];
  const placements = [
    ['claude_web', 'global-banner', 'settings_status'],
    ['claude_web_sidebar_product_badge', 'sidebar-product-badge', null],
    ['claude_web_home_nudge', 'home-nudge', 'home_nudge'],
    ['claude_web_spotlight', 'spotlight', 'spotlight'],
    ['claude_web_cowork', 'cowork', null],
    ['claude_web_admin_capability_tooltip', 'admin-capability-tooltip', 'tooltip'],
    ['claude_web_settings_profile', 'settings-profile', 'settings_status'],
    ['claude_web_projects_nudge', 'projects-nudge', 'project_nudge'],
    ['claude_web_connectors_empty_state', 'connectors-empty-state', 'connector_nudge'],
    ['claude_web_skills_empty_state', 'skills-empty-state', 'skill_nudge'],
    ['claude_web_chat_input_nudge', 'chat-input-nudge', 'composer_nudge'],
  ] as const;

  return placements.map(([key, placementKey, templateKey], index) => ({
    id: `local-claude-web-experience-${index + 1}`,
    key,
    exp_id: key,
    placement_key: placementKey,
    template_key: templateKey,
    variant_key: 'default',
    enabled: true,
    config: {
      bypass_global_rules: false,
      platform: {
        allowed_paths: allowedPaths,
      },
    },
    content:
      index === 0
        ? {
            title: 'Claude web',
            body: `Chrome default policy: ${settings.browserExtensionDefaultPolicy}`,
            buttonText: 'Open settings',
            buttonHref: '/customize#settings/browser-extension',
            ctaType: 'link',
            imageFit: 'cover',
            imageUrl: '',
            imageUrlDark: '',
            template_key: templateKey,
          }
        : null,
  }));
}

function toOfficialArtifactVersion(version: ArtifactVersionSummary, source: string | null): OfficialArtifactVersionPayload {
  return {
    id: version.id,
    artifact_id: version.artifactId,
    title: version.title,
    type: version.artifactType,
    preview: version.preview,
    content: version.content,
    source,
    created_at: version.createdAt,
    updated_at: version.updatedAt,
    current: version.current,
    label: version.label,
  };
}

async function readJson<T>(request: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

function isOfficialChatCompletionFollowupRequest(
  body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest,
): body is OfficialChatCompletionFollowupRequest {
  return Boolean(body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'parent_message_uuid'));
}

function validateOfficialChatCompletionRequest(body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'completion request body is required';
  }

  const isFollowup = isOfficialChatCompletionFollowupRequest(body);
  const allowedKeySet = isFollowup ? officialChatCompletionFollowupKeySet : officialChatCompletionKeySet;
  const unknownKey = Object.keys(body).find((key) => !allowedKeySet.has(key));
  if (unknownKey) return `completion field is not supported: ${unknownKey}`;

  if (typeof body.prompt !== 'string' || !body.prompt.trim()) {
    return 'prompt is required';
  }

  if (typeof body.model !== 'string' || !body.model.trim()) {
    return 'model is required';
  }

  if (!isKnownClaudeModel(body.model)) {
    return `model is not supported: ${body.model}`;
  }

  if (typeof body.timezone !== 'string' || !body.timezone.trim()) return 'timezone is required';
  if (typeof body.locale !== 'string' || !body.locale.trim()) return 'locale is required';
  if (body.thinking_mode !== 'off') return 'thinking_mode is not supported';
  if (!Array.isArray(body.tools)) return 'tools are required';
  if (!body.turn_message_uuids || typeof body.turn_message_uuids.human_message_uuid !== 'string' || typeof body.turn_message_uuids.assistant_message_uuid !== 'string') {
    return 'turn_message_uuids are required';
  }
  if (!Array.isArray(body.attachments)) return 'attachments are required';
  const attachmentsError = validateOfficialCompletionAttachments(body.attachments);
  if (attachmentsError) return attachmentsError;
  if (!Array.isArray(body.files)) return 'files are required';
  if (!Array.isArray(body.sync_sources)) return 'sync_sources are required';
  if (body.rendering_mode !== 'messages') return 'rendering_mode is not supported';
  if (body.effort !== undefined && body.effort !== 'default' && body.effort !== 'max') return 'effort is not supported';

  if (isFollowup) {
    if (typeof body.parent_message_uuid !== 'string' || !body.parent_message_uuid.trim()) {
      return 'parent_message_uuid is required';
    }
    try {
      officialChatCompletionFollowupRequestBody(body);
    } catch {
      return 'completion follow-up request body does not match official contract';
    }
    return undefined;
  }

  if (!body.create_conversation_params || typeof body.create_conversation_params !== 'object' || Array.isArray(body.create_conversation_params)) {
    return 'create_conversation_params are required';
  }
  const unknownCreateConversationKey = Object.keys(body.create_conversation_params).find(
    (key) => !officialChatCompletionCreateConversationKeySet.has(key),
  );
  if (unknownCreateConversationKey) {
    return `completion create_conversation_params field is not supported: ${unknownCreateConversationKey}`;
  }
  if (body.create_conversation_params.model !== body.model) return 'create_conversation_params.model must match model';
  if (typeof body.create_conversation_params.include_conversation_preferences !== 'boolean') return 'include_conversation_preferences is required';
  if (body.create_conversation_params.tool_search_mode !== 'auto' && body.create_conversation_params.tool_search_mode !== 'off') return 'tool_search_mode is not supported';
  if (typeof body.create_conversation_params.is_temporary !== 'boolean') return 'is_temporary is required';
  if (typeof body.create_conversation_params.enabled_imagine !== 'boolean') return 'enabled_imagine is required';
  if (
    body.create_conversation_params.project_uuid !== undefined &&
    (typeof body.create_conversation_params.project_uuid !== 'string' || !body.create_conversation_params.project_uuid.trim())
  ) {
    return 'project_uuid is malformed';
  }
  try {
    officialChatCompletionRequestBody(body, {
      requireProjectUuid: typeof body.create_conversation_params.project_uuid === 'string',
    });
  } catch {
    return 'completion request body does not match official contract';
  }
  const toolsError = validateOfficialToolManifest(body.tools, {
    projectScoped: typeof body.create_conversation_params.project_uuid === 'string',
  });
  if (toolsError) return toolsError;

  return undefined;
}

async function validateCompletionProjectRequest(
  body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest,
  urlConversationId: string,
) {
  if (isOfficialChatCompletionFollowupRequest(body)) {
    const existingConversation = await store.getConversation(urlConversationId);
    if (!existingConversation) return 'conversation is required for follow-up completion';
    if (existingConversation.projectId) {
      const project = await store.getProject(existingConversation.projectId);
      if (!project) return 'project_uuid does not exist';
    }
    const toolsError = validateOfficialToolManifest(body.tools, {
      projectScoped: typeof existingConversation.projectId === 'string',
    });
    if (toolsError) return toolsError;
    return undefined;
  }

  const projectId = body.create_conversation_params.project_uuid;
  if (!projectId) return undefined;
  const project = await store.getProject(projectId);
  return project ? undefined : 'project_uuid was not found';
}

function validateOfficialCompletionAttachments(attachments: OfficialChatCompletionRequest['attachments']) {
  if (attachments.length > 20) return 'too many attachments';

  for (const [index, attachment] of attachments.entries()) {
    if (!attachment || typeof attachment !== 'object') return `attachment ${index} is required`;
    if (typeof attachment.id !== 'string' || !attachment.id.trim()) return `attachment ${index} id is required`;
    if (typeof attachment.name !== 'string' || !attachment.name.trim()) return `attachment ${index} name is required`;
    if (typeof attachment.mimeType !== 'string' || !attachment.mimeType.trim()) return `attachment ${index} mimeType is required`;
    if (typeof attachment.size !== 'number' || !Number.isFinite(attachment.size) || attachment.size < 0) {
      return `attachment ${index} size must be positive`;
    }
    if (attachment.size > maxAttachmentBytes) return `attachment ${index} exceeds ${maxAttachmentBytes} byte limit`;
    if (
      attachment.encoding !== undefined &&
      attachment.encoding !== 'metadata' &&
      attachment.encoding !== 'text' &&
      attachment.encoding !== 'base64'
    ) {
      return `attachment ${index} encoding is not supported`;
    }
    if (attachment.contentPreview !== undefined && typeof attachment.contentPreview !== 'string') {
      return `attachment ${index} contentPreview must be a string`;
    }
    if (attachment.contentDigest !== undefined && typeof attachment.contentDigest !== 'string') {
      return `attachment ${index} contentDigest must be a string`;
    }
  }

  return undefined;
}

function validateOfficialToolManifest(tools: OfficialChatCompletionRequest['tools'], options: { projectScoped?: boolean } = {}) {
  const expectedTools = options.projectScoped ? defaultOfficialProjectToolManifest : defaultOfficialToolManifest;
  if (tools.length !== expectedTools.length) return 'official tools manifest is required';

  for (let index = 0; index < expectedTools.length; index += 1) {
    const expected = expectedTools[index];
    const tool = tools[index];

    if (!tool || tool.name !== expected.name) {
      return `official tool manifest order mismatch at index ${index}`;
    }

    if (stableJson(tool) !== stableJson(expected)) {
      return `official tool manifest mismatch for ${expected.name}`;
    }
  }

  return undefined;
}

function stableJson(value: unknown): string {
  return JSON.stringify(sortJsonValue(value));
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonValue);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, sortJsonValue(entry)]),
  );
}

function validateMessageUpdateRequest(body: OfficialMessageUpdateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'message update is required';
  }

  const keys = Object.keys(body);
  if (!keys.length) {
    return 'message update is empty';
  }

  const unknownKey = keys.find((key) => !officialMessageUpdateKeySet.has(key));
  if (unknownKey) return `message update field is not supported: ${unknownKey}`;

  const hasFeedback = Object.prototype.hasOwnProperty.call(body, 'feedback');
  const hasReadAloudAt = Object.prototype.hasOwnProperty.call(body, 'readAloudAt');
  const hasActiveVersionIndex = Object.prototype.hasOwnProperty.call(body, 'activeVersionIndex');

  if (hasFeedback && body.feedback !== null && body.feedback !== 'positive' && body.feedback !== 'negative') {
    return 'message feedback is not supported';
  }

  if (hasReadAloudAt && (typeof body.readAloudAt !== 'string' || !body.readAloudAt.trim() || Number.isNaN(Date.parse(body.readAloudAt)))) {
    return 'message read aloud timestamp is malformed';
  }

  if (hasActiveVersionIndex) {
    const activeVersionIndex = body.activeVersionIndex;
    if (typeof activeVersionIndex !== 'number' || !Number.isInteger(activeVersionIndex) || activeVersionIndex < 0) {
      return 'message active version index is malformed';
    }
  }
  try {
    officialMessageUpdateRequestBody(body);
  } catch {
    return 'message update request body does not match official contract';
  }

  return undefined;
}

async function validateMessageActiveVersionIndex(conversationId: string, messageId: string, body: OfficialMessageUpdateRequest) {
  if (!Object.prototype.hasOwnProperty.call(body, 'activeVersionIndex')) return undefined;
  const conversation = await store.getConversation(conversationId);
  if (!conversation) return { status: 404, error: 'Message not found' };
  const message = conversation.messages.find((item) => item.id === messageId);
  if (!message) return { status: 404, error: 'Message not found' };
  const versionCount = Math.max(1, message.versions?.length ?? 1);
  if ((body.activeVersionIndex as number) >= versionCount) {
    return { status: 400, error: 'message active version index is out of range' };
  }
  return undefined;
}

function validateConversationTitleRequest(body: OfficialConversationTitleRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'title request is required';
  const unknownKey = Object.keys(body).find((key) => !officialConversationTitleKeySet.has(key));
  if (unknownKey) return `title request field is not supported: ${unknownKey}`;
  if (typeof body.message_content !== 'string' || !body.message_content.trim()) return 'message_content is required';
  if (!Array.isArray(body.recent_titles)) return 'recent_titles are required';
  if (body.recent_titles.some((title) => typeof title !== 'string')) return 'recent_titles must be strings';
  try {
    officialConversationTitleRequestBody(body);
  } catch {
    return 'conversation title request body does not match official contract';
  }

  return undefined;
}

function validateConversationUpdateRequest(body: OfficialConversationUpdateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'conversation update request is required';
  const keys = Object.keys(body);
  if (!keys.length) return 'conversation update is empty';
  const unknownKey = keys.find((key) => !officialConversationUpdateKeySet.has(key));
  if (unknownKey) return `conversation update field is not supported: ${unknownKey}`;

  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim())) {
    return 'conversation title must be a non-empty string';
  }
  if (body.archived !== undefined && typeof body.archived !== 'boolean') return 'conversation archived must be a boolean';
  if (body.starred !== undefined && typeof body.starred !== 'boolean') return 'conversation starred must be a boolean';
  if (body.projectId !== undefined && body.projectId !== null && (typeof body.projectId !== 'string' || !body.projectId.trim())) {
    return 'conversation projectId must be a non-empty string or null';
  }
  try {
    officialConversationUpdateRequestBody(body);
  } catch {
    return 'conversation update request body does not match official contract';
  }

  return undefined;
}

function normalizeConversationUpdateRequest(body: OfficialConversationUpdateRequest) {
  return {
    ...(typeof body.title === 'string' ? { title: body.title } : {}),
    ...(typeof body.archived === 'boolean' ? { archived: body.archived } : {}),
    ...(typeof body.starred === 'boolean' ? { starred: body.starred } : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'projectId') ? { projectId: typeof body.projectId === 'string' ? body.projectId : null } : {}),
  };
}

function titleFromMessageContent(value: unknown) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return 'New conversation';
  return text.replace(/\s+/g, ' ').slice(0, 80);
}

function mergeMcpBootstrapDirectoryConnectors(connectors: ConnectorSummary[]): ConnectorSummary[] {
  const timestamp = new Date().toISOString();
  const byMatchKey = new Map<string, ConnectorSummary>();

  connectors.forEach((connector) => {
    byMatchKey.set(directoryConnectorMatchKey(connector.name, connector.provider), connector);
  });

  officialProjectDirectoryCardsBySection.Connectors.forEach((card) => {
    const existing = [...byMatchKey.values()].find(
      (connector) =>
        normalizeDirectoryMatchText(connector.name) === normalizeDirectoryMatchText(card.title) ||
        normalizeDirectoryMatchText(connector.name) === normalizeDirectoryMatchText(`${card.title} Integration`) ||
        normalizeDirectoryMatchText(connector.provider) === normalizeDirectoryMatchText(card.provider),
    );
    if (existing) return;

    byMatchKey.set(directoryConnectorMatchKey(card.title, card.provider), {
      id: `directory-${slugifyDirectoryId(card.title)}`,
      name: card.title,
      provider: card.provider,
      category: card.category ?? 'Web',
      description: card.detail,
      status: 'available',
      authMode: 'oauth',
      scopes: card.scopes ?? ['Project context'],
      detailBullets: [
        'Chat - Attach connector context without sending external account credentials.',
        'Projects - Reference this source as project knowledge when an integration is added.',
        'Settings - Manage connection state from this workspace.',
      ],
      updatedAt: timestamp,
      featured: false,
    });
  });

  return [...byMatchKey.values()];
}

function directoryConnectorMatchKey(name: string, provider: string) {
  return `${normalizeDirectoryMatchText(name)}:${normalizeDirectoryMatchText(provider)}`;
}

function normalizeDirectoryMatchText(value: string) {
  return value.trim().toLowerCase().replace(/\s+integration$/, '').replace(/\s+/g, ' ');
}

function slugifyDirectoryId(value: string) {
  return normalizeDirectoryMatchText(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'connector';
}

function validateConnectorCreateRequest(body: OfficialConnectorCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'connector create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialConnectorCreateKeySet.has(key));
  if (unknownKey) return `connector create field is not supported: ${unknownKey}`;

  if (!body || typeof body.name !== 'string' || !body.name.trim()) return 'connector name is required';
  if (body.name.trim().length > 80) return 'connector name is too long';

  if (body.provider !== undefined && typeof body.provider !== 'string') return 'connector provider must be a string';
  if (body.provider && body.provider.trim().length > 80) return 'connector provider is too long';

  if (body.category !== undefined && typeof body.category !== 'string') return 'connector category must be a string';
  if (body.category && body.category.trim().length > 40) return 'connector category is too long';

  if (body.description !== undefined && typeof body.description !== 'string') return 'connector description must be a string';
  if (body.description && body.description.trim().length > 240) return 'connector description is too long';

  if (body.scopes !== undefined) {
    if (!Array.isArray(body.scopes)) return 'connector scopes must be an array';
    if (body.scopes.some((scope) => typeof scope !== 'string')) return 'connector scopes must be strings';
    const scopes = body.scopes as string[];
    if (scopes.some((scope) => scope.trim().length > 48)) return 'connector scope is too long';
  }
  try {
    officialConnectorCreateRequestBody(body);
  } catch {
    return 'connector create request body does not match official contract';
  }

  return undefined;
}

function validateRemoteServerCreateRequest(body: OfficialRemoteServerCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'remote server create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialRemoteServerCreateKeySet.has(key));
  if (unknownKey) return `remote server create field is not supported: ${unknownKey}`;

  if (typeof body.name !== 'string' || !body.name.trim()) return 'remote server name is required';
  if (body.name.trim().length > 120) return 'remote server name is too long';

  if (typeof body.url !== 'string' || !body.url.trim()) return 'remote server url is required';
  if (!body.url.trim().startsWith('https://')) return "remote server url must start with 'https://'";
  if (body.url.trim().length > 2048) return 'remote server url is too long';

  if (body.custom_oauth_client_id !== undefined && typeof body.custom_oauth_client_id !== 'string') {
    return 'remote server custom_oauth_client_id must be a string';
  }
  if (typeof body.custom_oauth_client_id === 'string' && body.custom_oauth_client_id.length > 512) {
    return 'remote server custom_oauth_client_id is too long';
  }

  if (body.custom_oauth_client_secret !== undefined && typeof body.custom_oauth_client_secret !== 'string') {
    return 'remote server custom_oauth_client_secret must be a string';
  }
  if (typeof body.custom_oauth_client_secret === 'string' && body.custom_oauth_client_secret.length > 4096) {
    return 'remote server custom_oauth_client_secret is too long';
  }

  if (body.id_jag_config !== undefined && body.id_jag_config !== null) return 'remote server id_jag_config is not supported yet';
  if (body.attestations !== undefined && !Array.isArray(body.attestations)) return 'remote server attestations must be an array';
  try {
    officialRemoteServerCreateRequestBody(body);
  } catch {
    return 'remote server create request body does not match official contract';
  }

  return undefined;
}

function toRemoteServerCreateInput(body: OfficialRemoteServerCreateRequest): RemoteServerCreateInput {
  return {
    name: String(body.name).trim(),
    url: String(body.url).trim(),
    ...(typeof body.custom_oauth_client_id === 'string' && body.custom_oauth_client_id.trim()
      ? { custom_oauth_client_id: body.custom_oauth_client_id.trim() }
      : {}),
    ...(typeof body.custom_oauth_client_secret === 'string' && body.custom_oauth_client_secret.trim()
      ? { custom_oauth_client_secret: body.custom_oauth_client_secret.trim() }
      : {}),
    id_jag_config: body.id_jag_config ?? null,
    attestations: Array.isArray(body.attestations) ? body.attestations : [],
  };
}

function toRemoteServerListEvent(remoteServer: RemoteServerSummary): OfficialMcpBootstrapStreamServerListItemPayload {
  return {
    uuid: remoteServer.uuid,
    name: remoteServer.name,
    url: remoteServer.url,
    cai_flags: [],
    id_jag_config: remoteServer.id_jag_config,
  };
}

function toRemoteServerBaseEvent(remoteServer: RemoteServerSummary): OfficialMcpBootstrapStreamServerBasePayload {
  return {
    uuid: remoteServer.uuid,
    name: remoteServer.name,
    url: remoteServer.url,
    custom_oauth_client_id: null,
    id_jag_config: remoteServer.id_jag_config,
    connected: false,
    usedAuthentication: false,
    authStatus: null,
    authProvenance: null,
    authErrorType: null,
    authErrorSubtype: null,
    connectionError: 'initialize_failed',
    iconUrl: faviconUrlForRemoteServer(remoteServer.url),
    allow_indexing: false,
    allowed_link_domains: null,
    cai_flags: [],
    hasDesignImport: false,
    isDirectoryServer: false,
    instructions: null,
  };
}

function faviconUrlForRemoteServer(url: string) {
  try {
    const hostname = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
  } catch {
    return null;
  }
}

function validateConnectorUpdateRequest(body: OfficialConnectorUpdateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'connector update request is required';
  const keys = Object.keys(body);
  if (!keys.length) return 'connector update is empty';
  const unknownKey = keys.find((key) => !officialConnectorUpdateKeySet.has(key));
  if (unknownKey) return `connector update field is not supported: ${unknownKey}`;
  if (typeof body.status !== 'string' || !isConnectorStatus(body.status)) return `connector status is not supported: ${body.status}`;
  try {
    officialConnectorUpdateRequestBody(body);
  } catch {
    return 'connector update request body does not match official contract';
  }

  return undefined;
}

function validateSkillCreateRequest(body: OfficialSkillCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'skill create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialSkillCreateKeySet.has(key));
  if (unknownKey) return `skill create field is not supported: ${unknownKey}`;

  if (!body || typeof body.name !== 'string' || !body.name.trim()) return 'skill name is required';
  if (body.name.trim().length > 80) return 'skill name is too long';

  if (body.description !== undefined && typeof body.description !== 'string') return 'skill description must be a string';
  if (body.description && body.description.trim().length > 240) return 'skill description is too long';

  if (body.category !== undefined && typeof body.category !== 'string') return 'skill category must be a string';
  if (body.category && body.category.trim().length > 40) return 'skill category is too long';

  if (body.prompt !== undefined && typeof body.prompt !== 'string') return 'skill prompt must be a string';
  if (body.prompt && body.prompt.trim().length > 1200) return 'skill prompt is too long';

  if (body.triggerExamples !== undefined) {
    if (!Array.isArray(body.triggerExamples)) return 'skill trigger examples must be an array';
    if (body.triggerExamples.some((example) => typeof example !== 'string')) return 'skill trigger examples must be strings';
    const triggerExamples = body.triggerExamples as string[];
    if (triggerExamples.some((example) => example.trim().length > 80)) return 'skill trigger example is too long';
  }
  try {
    officialSkillCreateRequestBody(body);
  } catch {
    return 'skill create request body does not match official contract';
  }

  return undefined;
}

function validateSkillUpdateRequest(body: OfficialSkillUpdateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'skill update request is required';
  const keys = Object.keys(body);
  if (!keys.length) return 'skill update is empty';
  const unknownKey = keys.find((key) => !officialSkillUpdateKeySet.has(key));
  if (unknownKey) return `skill update field is not supported: ${unknownKey}`;
  if (typeof body.status !== 'string' || !isSkillStatus(body.status)) return `skill status is not supported: ${body.status}`;
  try {
    officialSkillUpdateRequestBody(body);
  } catch {
    return 'skill update request body does not match official contract';
  }

  return undefined;
}

function validatePluginCreateRequest(body: OfficialPluginCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'plugin create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialPluginCreateKeySet.has(key));
  if (unknownKey) return `plugin create field is not supported: ${unknownKey}`;

  if (typeof body.name !== 'string' || !body.name.trim()) return 'plugin name is required';
  if (body.name.trim().length > 80) return 'plugin name is too long';
  if (body.description !== undefined && typeof body.description !== 'string') return 'plugin description must be a string';
  if (body.description && body.description.trim().length > 320) return 'plugin description is too long';
  if (body.category !== undefined && typeof body.category !== 'string') return 'plugin category must be a string';
  if (body.category && body.category.trim().length > 40) return 'plugin category is too long';
  if (body.provider !== undefined && typeof body.provider !== 'string') return 'plugin provider must be a string';
  if (body.provider && body.provider.trim().length > 80) return 'plugin provider is too long';
  if (body.prompt !== undefined && typeof body.prompt !== 'string') return 'plugin prompt must be a string';
  if (body.prompt && body.prompt.trim().length > 1200) return 'plugin prompt is too long';
  if (body.directoryUrl !== undefined && typeof body.directoryUrl !== 'string') return 'plugin directoryUrl must be a string';
  if (body.directoryUrl && body.directoryUrl.trim().length > 240) return 'plugin directoryUrl is too long';

  if (body.triggerExamples !== undefined) {
    if (!Array.isArray(body.triggerExamples)) return 'plugin trigger examples must be an array';
    if (body.triggerExamples.some((example) => typeof example !== 'string')) return 'plugin trigger examples must be strings';
    const triggerExamples = body.triggerExamples as string[];
    if (triggerExamples.length > 8) return 'plugin trigger examples cannot exceed 8';
    if (triggerExamples.some((example) => example.trim().length > 80)) return 'plugin trigger example is too long';
  }

  try {
    officialPluginCreateRequestBody(body);
  } catch {
    return 'plugin create request body does not match official contract';
  }

  return undefined;
}

function validatePluginUpdateRequest(body: OfficialPluginUpdateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'plugin update request is required';
  const keys = Object.keys(body);
  if (!keys.length) return 'plugin update is empty';
  const unknownKey = keys.find((key) => !officialPluginUpdateKeySet.has(key));
  if (unknownKey) return `plugin update field is not supported: ${unknownKey}`;
  if (typeof body.status !== 'string' || !isPluginStatus(body.status)) return `plugin status is not supported: ${body.status}`;

  try {
    officialPluginUpdateRequestBody(body);
  } catch {
    return 'plugin update request body does not match official contract';
  }

  return undefined;
}

function validateProjectKnowledgeRequest(body: OfficialProjectKnowledgeCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'project knowledge request is required';
  const unknownKey = Object.keys(body).find((key) => !officialProjectKnowledgeCreateKeySet.has(key));
  if (unknownKey) return `project knowledge field is not supported: ${unknownKey}`;

  if (
    ![
      typeof body.title === 'string' ? body.title : '',
      typeof body.contentText === 'string' ? body.contentText : '',
      typeof body.contentBase64 === 'string' ? body.contentBase64 : '',
    ].some((value) => value.trim())
  ) {
    return 'title or content is required';
  }

  if (body.title !== undefined && typeof body.title !== 'string') return 'project knowledge title must be a string';

  if (body.mimeType !== undefined && typeof body.mimeType !== 'string') return 'project knowledge mimeType must be a string';

  if (body.contentText !== undefined && typeof body.contentText !== 'string') return 'project knowledge contentText must be a string';

  if (body.contentBase64 !== undefined && typeof body.contentBase64 !== 'string') return 'project knowledge contentBase64 must be a string';

  if (body.sourceType !== undefined && (typeof body.sourceType !== 'string' || !isProjectKnowledgeSourceType(body.sourceType))) {
    return `project knowledge source type is not supported: ${body.sourceType}`;
  }

  if (body.sourceType === 'text') {
    return 'project knowledge source type is not supported: text; use project docs';
  }

  if (body.size !== undefined && (typeof body.size !== 'number' || !Number.isFinite(body.size))) {
    return 'project knowledge size must be a number';
  }

  if (typeof body.size === 'number' && body.size < 0) {
    return 'project knowledge size must be positive';
  }
  try {
    officialProjectKnowledgeCreateRequestBody(body);
  } catch {
    return 'project knowledge request body does not match official contract';
  }

  return undefined;
}

function validateArtifactDownloadBundleRequest(body: OfficialArtifactDownloadBundleRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'artifact download bundle request is required';
  const unknownKey = Object.keys(body).find((key) => !officialArtifactDownloadBundleKeySet.has(key));
  if (unknownKey) return `artifact download bundle field is not supported: ${unknownKey}`;
  if (!body || !Array.isArray(body.artifactIds)) return 'artifactIds must be an array';
  if (!body.artifactIds.length) return 'artifactIds are required';
  if (body.artifactIds.length > 50) return 'too many artifacts requested';
  if (body.artifactIds.some((id) => typeof id !== 'string' || !id.trim())) return 'artifactIds must be strings';
  try {
    officialArtifactDownloadBundleRequestBody(body);
  } catch {
    return 'artifact download bundle request body does not match official contract';
  }

  return undefined;
}

function validateArtifactCreateRequest(body: ArtifactCreateBody) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'artifact create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialArtifactCreateKeySet.has(key));
  if (unknownKey) return `artifact create field is not supported: ${unknownKey}`;

  const mutationError = validateArtifactMutationFields(body);
  if (mutationError) return mutationError;
  try {
    officialArtifactCreateRequestBody(body);
  } catch {
    return 'artifact create request body does not match official contract';
  }

  return undefined;
}

function validateArtifactUpdateRequest(body: ArtifactUpdateBody) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'artifact update request is required';
  const keys = Object.keys(body);
  if (!keys.length) return 'artifact update is empty';
  const unknownKey = keys.find((key) => !officialArtifactUpdateKeySet.has(key));
  if (unknownKey) return `artifact update field is not supported: ${unknownKey}`;
  if (Object.prototype.hasOwnProperty.call(body, 'archived') && typeof body.archived !== 'boolean') {
    return 'artifact archived must be a boolean';
  }

  const mutationError = validateArtifactMutationFields(body);
  if (mutationError) return mutationError;
  try {
    officialArtifactUpdateRequestBody(body);
  } catch {
    return 'artifact update request body does not match official contract';
  }

  return undefined;
}

function validateArtifactMutationFields(body: ArtifactCreateBody) {
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) return 'artifact title must be a non-empty string';
    if (body.title.trim().length > 160) return 'artifact title is too long';
  }

  if (body.artifactType !== undefined && !isArtifactType(body.artifactType)) {
    return `artifact type is not supported: ${body.artifactType}`;
  }

  if (body.conversationId !== undefined && (typeof body.conversationId !== 'string' || !body.conversationId.trim())) {
    return 'artifact conversationId must be a non-empty string';
  }

  if (body.preview !== undefined) {
    if (typeof body.preview !== 'string') return 'artifact preview must be a string';
    if (body.preview.length > 1200) return 'artifact preview is too long';
  }

  if (body.content !== undefined) {
    if (typeof body.content !== 'string') return 'artifact content must be a string';
    if (body.content.length > 1_000_000) return 'artifact content is too large';
  }

  return undefined;
}

function isArtifactType(value: unknown): value is ArtifactSummary['artifactType'] {
  return value === 'document' || value === 'code' || value === 'canvas';
}

function validateAttachmentCreateRequest(body: OfficialAttachmentCreateRequest) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'attachment create request is required';
  const unknownKey = Object.keys(body).find((key) => !officialAttachmentCreateKeySet.has(key));
  if (unknownKey) return `attachment create field is not supported: ${unknownKey}`;
  if (!body.name || !body.mimeType || typeof body.size !== 'number') return 'name, mimeType, and size are required';
  if (typeof body.name !== 'string' || !body.name.trim()) return 'attachment name is required';
  if (typeof body.mimeType !== 'string' || !body.mimeType.trim()) return 'attachment mimeType is required';
  if (body.contentText !== undefined && typeof body.contentText !== 'string') return 'attachment contentText must be a string';
  if (body.contentBase64 !== undefined && typeof body.contentBase64 !== 'string') return 'attachment contentBase64 must be a string';

  const payloadBytes = attachmentPayloadBytes(body);
  const effectiveSize = payloadBytes ?? body.size;
  if (body.size < 0 || effectiveSize < 0) return 'attachment size must be positive';
  try {
    officialAttachmentCreateRequestBody(body);
  } catch {
    return 'attachment create request body does not match official contract';
  }

  return undefined;
}

function attachmentPayloadBytes(body: { contentText?: unknown; contentBase64?: unknown }) {
  if (typeof body.contentText === 'string') {
    return Buffer.byteLength(body.contentText, 'utf8');
  }

  if (typeof body.contentBase64 === 'string') {
    return Buffer.from(body.contentBase64, 'base64').byteLength;
  }

  return undefined;
}

function isConnectorStatus(status: string): status is ConnectorSummary['status'] {
  return status === 'available' || status === 'connected' || status === 'attention';
}

function isSkillStatus(status: string): status is SkillSummary['status'] {
  return status === 'enabled' || status === 'disabled';
}

function isPluginStatus(status: string): status is PluginSummary['status'] {
  return status === 'enabled' || status === 'disabled';
}

function isProjectKnowledgeSourceType(status: string): status is ProjectKnowledgeSummary['sourceType'] {
  return status === 'text' || status === 'file' || status === 'connector';
}

function pathTail(pathname: string) {
  return decodeURIComponent(pathname.split('/').filter(Boolean).at(-1) ?? '');
}

function envPositiveInt(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function providerModeFromEnv(value: string | undefined): ProviderConfig['providerMode'] {
  if (value === 'mock' || value === 'external') return value;
  return 'auto';
}

function mockStreamScenarioFromEnv(value: string | undefined): ChatMockStreamScenario {
  return isChatMockStreamScenario(value) ? value : 'simple';
}

function archiveModeFromSearch(searchParams: URLSearchParams): 'active' | 'all' | 'archived' {
  const isArchived = searchParams.get('is_archived');
  if (isArchived === 'true') return 'archived';
  if (isArchived === 'false') return 'active';

  const archived = searchParams.get('archived');
  if (archived === 'only') return 'archived';
  if (archived === 'true') return 'all';
  return 'active';
}

function projectOrderByFromSearch(searchParams: URLSearchParams): 'updated_at' | 'created_at' {
  return searchParams.get('order_by') === 'created_at' ? 'created_at' : 'updated_at';
}

function organizationRoute(suffixPattern = '') {
  return new RegExp(`^/api/organizations/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function edgeBootstrapRoute(suffixPattern = '') {
  return new RegExp(`^/edge-api/bootstrap/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function accountRoute(suffixPattern = '') {
  return new RegExp(`^/api/accounts/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function billingRoute(suffixPattern = '') {
  return new RegExp(`^/api/billing/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function stripeRoute(suffixPattern = '') {
  return new RegExp(`^/api/stripe/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function bootstrapRoute(suffixPattern = '') {
  return new RegExp(`^/api/bootstrap/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function oauthOrganizationRoute(suffixPattern = '') {
  return new RegExp(`^/api/oauth/organizations/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function githubOrganizationRoute(suffixPattern = '') {
  return new RegExp(`^/api/github/organizations/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function claudeCodeOrganizationRoute(suffixPattern = '') {
  return new RegExp(`^/api/claude_code/organizations/${officialOrganizationPathSegment}${suffixPattern}$`);
}

function hasInvalidOrganizationId(pathname: string) {
  if (pathname === '/api/organizations/discoverable') return false;

  for (const pattern of organizationScopedPathPatterns) {
    const match = pathname.match(pattern);
    if (match && !officialOrganizationIdPattern.test(decodeURIComponent(match[1]))) {
      return true;
    }
  }

  return false;
}

function isProjectsV2Path(pathname: string) {
  return organizationRoute('/projects_v2').test(pathname);
}

function clampPositiveInt(value: string | null, fallback: number, max: number) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}
