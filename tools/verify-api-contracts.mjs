import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultClaudeModels,
  selectableClaudeModelIds,
  defaultOfficialProjectToolManifest,
  defaultOfficialToolManifest,
  chatMockCreateConversationOptionsForScenario,
  chatMockStreamScenarios,
  expectedSettingsActionReceiptStatus,
  isChatMockStreamScenario,
  officialChatStreamContentBlockEventTypes,
  officialChatStreamContentBlockTypes,
  officialChatStreamDeltaTypes,
  officialChatStreamErrorCodes,
  officialChatStreamEventTypes,
  officialChatStreamInitialEventTypes,
  officialChatStreamStopReasons,
  officialChatStreamTerminalEventTypes,
  officialMcpBootstrapStreamEventTypes,
  officialProjectPermission,
  officialRemoteServerCustomOauthClientSecretMask,
  settingsActionContractScenarioById,
  settingsActionIds,
  settingsActionReceiptTitleById,
} from '../projects/claude-protocol/src/official.ts';
import {
  artifactCreateRequestBody,
  artifactDownloadBundleRequestBody,
  artifactUpdateRequestBody,
  attachmentCreateRequestBody,
  authStartRequestBody,
  chatCompletionFollowupRequestBody,
  chatCompletionRequestBody,
  connectorCreateRequestBody,
  connectorUpdateRequestBody,
  consumerPricingRequestBody,
  conversationTitleRequestBody,
  conversationUpdateRequestBody,
  messageUpdateRequestBody,
  notificationChannelsRequestBody,
  pluginCreateRequestBody,
  pluginUpdateRequestBody,
  projectDocumentCreateRequestBody,
  projectGDriveSyncCreateRequestBody,
  projectGitHubSyncCreateRequestBody,
  projectKnowledgeCreateRequestBody,
  projectMcpResourceSyncCreateRequestBody,
  projectMutationRequestBody,
  projectSyncCreateRequestBody,
  projectSyncDeleteManyRequestBody,
  projectSyncTriggerRequestBody,
  projectSyncUpdateRequestBody,
  remoteServerCreateRequestBody,
  settingsActionRequestBody,
  settingsUpdateRequestBody,
  skillCreateRequestBody,
  skillUpdateRequestBody,
} from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const scenarios = Array.from(chatMockStreamScenarios);
const officialChatStreamEventTypeSet = new Set(officialChatStreamEventTypes);
const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);
const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);
const officialNonErrorChatStreamEventTypes = officialChatStreamEventTypes.filter((eventType) => eventType !== 'error');
const officialDisplayClaudeModelIds = defaultClaudeModels.map((model) => model.id);
const officialSelectableClaudeModelIds = selectableClaudeModelIds;
const officialSelectableClaudeModelIdSet = new Set(officialSelectableClaudeModelIds);
const officialChatStreamAllowedTopLevelKeys = new Map([
  ['conversation_ready', ['type']],
  ['message_start', ['type', 'message', 'discarded_parent_message_uuid']],
  ['content_block_start', ['type', 'index', 'content_block']],
  ['content_block_delta', ['type', 'index', 'delta']],
  ['content_block_stop', ['type', 'index', 'stop_timestamp']],
  ['message_delta', ['type', 'delta', 'usage']],
  ['message_limit', ['type', 'message_limit']],
  ['message_stop', ['type']],
  ['error', ['type', 'error', 'code', 'retryAfterMs', 'recoverable', 'message_limit']],
]);
const results = [];
let apiContractRunSequence = 0;

function isIntegerOrNull(value) {
  return value === null || Number.isInteger(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value ?? {}, key);
}

async function verifyAuthEntryLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'auth_entry_lifecycle';
  const errors = [];
  const authPath = '/api/auth/start';

  const emailStart = await postJson(
    `${baseUrl}${authPath}`,
    authStartRequestBody({
      method: 'email',
      application_slug: 'claude-ai',
      email: 'controlled.user@example.com',
      redirect_url: '/new',
    }),
  );
  if (emailStart.status !== 202) errors.push(`email auth start returned ${emailStart.status}`);
  if (emailStart.body?.receipt?.method !== 'email' || emailStart.body?.receipt?.next_step !== 'email_link') {
    errors.push('email auth start did not return email_link receipt');
  }
  if (emailStart.body?.receipt?.credential_values_persisted !== false) errors.push('email auth receipt did not keep credential_values_persisted=false');
  if (emailStart.body?.receipt?.is_anonymous_session_preserved !== true) errors.push('email auth did not preserve anonymous boundary flag');

  const googleStart = await postJson(
    `${baseUrl}${authPath}`,
    authStartRequestBody({
      method: 'google',
      application_slug: 'claude-ai',
      redirect_url: '/new',
    }),
  );
  if (googleStart.status !== 202 || googleStart.body?.receipt?.next_step !== 'oauth_redirect') {
    errors.push('google auth start did not return oauth_redirect receipt');
  }

  const ssoStart = await postJson(
    `${baseUrl}${authPath}`,
    authStartRequestBody({
      method: 'sso',
      application_slug: 'claude-ai',
      redirect_url: '/new',
    }),
  );
  if (ssoStart.status !== 202 || ssoStart.body?.receipt?.next_step !== 'sso_redirect') {
    errors.push('sso auth start did not return sso_redirect receipt');
  }

  const malformedEmail = await postJson(
    `${baseUrl}${authPath}`,
    authStartRequestBody({
      method: 'email',
      application_slug: 'claude-ai',
      email: 'not-an-email',
      redirect_url: '/new',
    }),
  );
  if (malformedEmail.status !== 400 || !JSON.stringify(malformedEmail.body).includes('email is required')) {
    errors.push('auth start did not reject malformed email');
  }

  const unsupportedField = await postJson(`${baseUrl}${authPath}`, {
    method: 'google',
    application_slug: 'claude-ai',
    unsupportedFieldProbe: true,
  });
  if (unsupportedField.status !== 400 || !JSON.stringify(unsupportedField.body).includes('auth start field is not supported')) {
    errors.push('auth start did not reject unsupported fields');
  }

  return {
    scenario,
    ok: errors.length === 0,
    receiptsChecked: [emailStart.body?.receipt?.next_step, googleStart.body?.receipt?.next_step, ssoStart.body?.receipt?.next_step],
    validationStatuses: [malformedEmail.status, unsupportedField.status],
    errors,
  };
}

async function verifyAnonymousQnaLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'anonymous_qna_lifecycle';
  const errors = [];
  const temporaryConversationId = `anonymous-${conversationId('anonymous-qna-lifecycle')}`;
  const completionRequest = completionBody('anonymous_qna_lifecycle');
  completionRequest.effort = 'default';
  completionRequest.create_conversation_params = {
    ...completionRequest.create_conversation_params,
    name: '',
    tool_search_mode: 'off',
    is_temporary: true,
    enabled_imagine: false,
  };
  chatCompletionRequestBody(completionRequest);

  const completion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/completion`,
    completionRequest,
  );
  if (completion.status !== 200 || !String(completion.contentType).includes('text/event-stream')) {
    errors.push(`anonymous completion returned ${completion.status} ${completion.contentType}`);
  }

  const events = parseSse(completion.text);
  const namedEvents = parseNamedSse(completion.text);
  const eventTypes = events.map((event) => event.type);
  if (namedEvents.length !== events.length) errors.push('anonymous SSE named event count did not match payload count');
  const namedEventError = validateNamedSseEvents(namedEvents, scenario);
  if (namedEventError) errors.push(namedEventError);
  errors.push(...validateOfficialSsePayloadShapes(events, scenario));
  errors.push(...validateOfficialSseEventOrder(events, scenario));
  if (!eventTypes.includes('message_stop')) errors.push('anonymous stream did not finish with message_stop');

  const detail = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`,
  );
  if (detail.status !== 404) errors.push(`anonymous detail probe returned ${detail.status} instead of 404`);

  const negativeBoundaryResults = [];
  const anonymousBoundaryNegativeCases = [
    {
      name: 'tool_search_auto',
      mutate: (body) => {
        body.create_conversation_params.tool_search_mode = 'auto';
      },
    },
    {
      name: 'enabled_imagine_true',
      mutate: (body) => {
        body.create_conversation_params.enabled_imagine = true;
      },
    },
    {
      name: 'project_uuid',
      mutate: (body) => {
        body.tools = defaultOfficialProjectToolManifest.map((tool) => JSON.parse(JSON.stringify(tool)));
        body.create_conversation_params.project_uuid = 'missing-project';
      },
    },
    {
      name: 'attachment',
      mutate: (body) => {
        body.attachments = [
          {
            id: 'anonymous-negative-attachment',
            name: 'anonymous-negative.txt',
            mimeType: 'text/plain',
            size: 42,
            encoding: 'metadata',
          },
        ];
      },
    },
    {
      name: 'files',
      mutate: (body) => {
        body.files = [{ id: 'anonymous-negative-file' }];
      },
    },
    {
      name: 'sync_sources',
      mutate: (body) => {
        body.sync_sources = [{ id: 'anonymous-negative-sync-source' }];
      },
    },
  ];

  for (const negativeCase of anonymousBoundaryNegativeCases) {
    const negativeConversationId = `anonymous-${conversationId(`anonymous-qna-${negativeCase.name}`)}`;
    const negativeRequest = JSON.parse(JSON.stringify(completionRequest));
    negativeCase.mutate(negativeRequest);
    const rejected = await postText(
      `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${negativeConversationId}/completion`,
      negativeRequest,
    );
    const negativeDetail = await getJson(
      `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${negativeConversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`,
    );
    negativeBoundaryResults.push({
      name: negativeCase.name,
      status: rejected.status,
      detailStatus: negativeDetail.status,
    });
    if (rejected.status !== 400 || !rejected.text.includes('anonymous temporary completion boundary')) {
      errors.push(`anonymous boundary negative ${negativeCase.name} returned ${rejected.status} without boundary error`);
    }
    if (negativeDetail.status !== 404) {
      errors.push(`anonymous boundary negative ${negativeCase.name} detail probe returned ${negativeDetail.status} instead of 404`);
    }
  }

  return {
    scenario,
    ok: errors.length === 0,
    completionStatus: completion.status,
    detailStatus: detail.status,
    eventTypes,
    negativeBoundaryResults,
    errors,
  };
}

async function verifyCodeRouteLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'code_route_lifecycle';
  const errors = [];

  const invalidRepos = await getJson(`${baseUrl}/api/organizations/not-a-uuid/code/repos?skip_status=true`);
  if (invalidRepos.status !== 404) errors.push(`invalid code repos org returned ${invalidRepos.status} instead of 404`);

  const invalidBranches = await getJson(`${baseUrl}/api/github/organizations/not-a-uuid/github/local/pretext-TUI/branches`);
  if (invalidBranches.status !== 404) errors.push(`invalid code branches org returned ${invalidBranches.status} instead of 404`);

  const reposResponse = await getJson(`${baseUrl}/api/organizations/${organizationId}/code/repos?skip_status=true`);
  if (reposResponse.status !== 200) errors.push(`code repos returned ${reposResponse.status}`);

  const reposKeys = Object.keys(reposResponse.body ?? {}).sort();
  if (JSON.stringify(reposKeys) !== JSON.stringify(['has_more', 'next_page', 'repos'])) {
    errors.push(`code repos used non-official response keys ${reposKeys.join(',')}`);
  }
  if (!Array.isArray(reposResponse.body?.repos)) errors.push('code repos did not return official repos array');
  if (reposResponse.body?.has_more !== false) errors.push('code repos did not return has_more=false');
  if (reposResponse.body?.next_page !== null) errors.push('code repos did not return next_page=null');
  for (const retiredKey of ['repositories', 'items', 'data', 'total', 'hasMore', 'nextPage']) {
    if (hasOwn(reposResponse.body, retiredKey)) errors.push(`code repos leaked retired local ${retiredKey} field`);
  }

  const firstRepo = reposResponse.body?.repos?.[0];
  if (!firstRepo) {
    errors.push('code repos did not include first repository');
  } else {
    if (firstRepo.name !== 'pretext-TUI') errors.push('code first repository name did not preserve official first-viewport label');
    if (firstRepo.provider !== 'github') errors.push('code first repository provider did not preserve github provider segment');
    if (typeof firstRepo.owner !== 'string' || !firstRepo.owner) errors.push('code first repository owner was not a string');
    if (firstRepo.default_branch !== 'main') errors.push('code first repository default_branch did not preserve main');
    if (hasOwn(firstRepo, 'fullName') || hasOwn(firstRepo, 'defaultBranch')) {
      errors.push('code first repository leaked camelCase local compatibility fields');
    }
  }

  const provider = encodeURIComponent(firstRepo?.provider ?? 'github');
  const owner = encodeURIComponent(firstRepo?.owner ?? 'local');
  const repo = encodeURIComponent(firstRepo?.name ?? 'pretext-TUI');
  const branchesResponse = await getJson(`${baseUrl}/api/github/organizations/${organizationId}/${provider}/${owner}/${repo}/branches`);
  if (branchesResponse.status !== 200) errors.push(`code branches returned ${branchesResponse.status}`);
  if (!Array.isArray(branchesResponse.body?.branches)) errors.push('code branches did not return official branches array');
  if (branchesResponse.body?.owner !== decodeURIComponent(owner)) errors.push('code branches owner did not echo request owner');
  if (branchesResponse.body?.repository !== decodeURIComponent(repo)) errors.push('code branches repository did not echo request repository');
  if (hasOwn(branchesResponse.body, 'data') || hasOwn(branchesResponse.body, 'items')) {
    errors.push('code branches leaked retired local list wrapper fields');
  }

  const mainBranch = branchesResponse.body?.branches?.find((branch) => branch?.name === 'main');
  if (!mainBranch) errors.push('code branches did not include main branch');
  if (mainBranch && mainBranch.default !== true) errors.push('code main branch did not preserve default=true');
  if (mainBranch && typeof mainBranch.commit?.sha !== 'string') errors.push('code main branch did not include commit sha string');

  return {
    scenario,
    ok: errors.length === 0,
    reposStatus: reposResponse.status,
    branchesStatus: branchesResponse.status,
    repoCount: Array.isArray(reposResponse.body?.repos) ? reposResponse.body.repos.length : 0,
    branchCount: Array.isArray(branchesResponse.body?.branches) ? branchesResponse.body.branches.length : 0,
    errors,
  };
}

async function verifyIncognitoChatLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'incognito_chat_lifecycle';
  const errors = [];
  const temporaryConversationId = conversationId('incognito-chat-lifecycle');
  const completionRequest = completionBody(scenario);
  completionRequest.create_conversation_params = {
    ...completionRequest.create_conversation_params,
    name: '',
    tool_search_mode: 'auto',
    is_temporary: true,
    enabled_imagine: true,
  };
  chatCompletionRequestBody(completionRequest);

  const completion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/completion`,
    completionRequest,
  );
  if (completion.status !== 200 || !String(completion.contentType).includes('text/event-stream')) {
    errors.push(`incognito completion returned ${completion.status} ${completion.contentType}`);
  }

  const events = parseSse(completion.text);
  const namedEvents = parseNamedSse(completion.text);
  const eventTypes = events.map((event) => event.type);
  if (namedEvents.length !== events.length) errors.push('incognito SSE named event count did not match payload count');
  const namedEventError = validateNamedSseEvents(namedEvents, scenario);
  if (namedEventError) errors.push(namedEventError);
  errors.push(...validateOfficialSsePayloadShapes(events, scenario));
  errors.push(...validateOfficialSseEventOrder(events, scenario));
  if (!eventTypes.includes('message_stop')) errors.push('incognito stream did not finish with message_stop');

  const title = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/title`,
    conversationTitleRequestBody({
      message_content: completionRequest.prompt,
      recent_titles: [],
    }),
  );
  if (title.status !== 200) errors.push(`incognito title request returned ${title.status}`);

  const detail = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=eventual`,
  );
  if (detail.status !== 200) errors.push(`incognito detail probe returned ${detail.status} instead of 200`);
  if (detail.body?.is_temporary !== true) errors.push('incognito detail did not expose is_temporary=true');
  if (!Array.isArray(detail.body?.chat_messages) || detail.body.chat_messages.length < 2) {
    errors.push('incognito detail did not include the streamed transcript');
  }
  const assistantMessage = detail.body?.chat_messages?.find((message) => message.sender === 'assistant');
  let followupStatus = null;
  let followupEventTypes = [];
  if (!assistantMessage?.uuid) {
    errors.push('incognito detail did not expose an assistant parent message uuid for follow-up');
  } else {
    const followupRequest = completionFollowupBody('incognito_followup', assistantMessage.uuid);
    if (hasOwn(followupRequest, 'create_conversation_params')) {
      errors.push('incognito follow-up request leaked create_conversation_params');
    }
    const followup = await postText(
      `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/completion`,
      followupRequest,
    );
    followupStatus = followup.status;
    if (followup.status !== 200 || !String(followup.contentType).includes('text/event-stream')) {
      errors.push(`incognito follow-up completion returned ${followup.status} ${followup.contentType}`);
    }

    const followupEvents = parseSse(followup.text);
    const followupNamedEvents = parseNamedSse(followup.text);
    followupEventTypes = followupEvents.map((event) => event.type);
    if (followupNamedEvents.length !== followupEvents.length) {
      errors.push('incognito follow-up SSE named event count did not match payload count');
    }
    const followupNamedEventError = validateNamedSseEvents(followupNamedEvents, 'incognito_followup');
    if (followupNamedEventError) errors.push(followupNamedEventError);
    errors.push(...validateOfficialSsePayloadShapes(followupEvents, 'incognito_followup'));
    errors.push(...validateOfficialFollowupSseEventOrder(followupEvents, 'incognito_followup'));
    if (followupEventTypes.includes('conversation_ready')) errors.push('incognito follow-up stream unexpectedly emitted conversation_ready');
    if (followupEventTypes[0] !== 'message_start') errors.push('incognito follow-up stream did not start with message_start');
    if (!followupEventTypes.includes('message_limit') || followupEventTypes.at(-1) !== 'message_stop') {
      errors.push('incognito follow-up stream did not finish through message_limit/message_stop');
    }
  }

  const list = await getJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations_v2?limit=30&offset=0&consistency=eventual`);
  if (list.status !== 200) errors.push(`incognito list probe returned ${list.status}`);
  if (list.body?.data?.some((conversation) => conversation.id === temporaryConversationId)) {
    errors.push('incognito conversation leaked into chat_conversations_v2 history');
  }

  const promotionRequest = completionBody('incognito_promotion_probe');
  promotionRequest.create_conversation_params = {
    ...promotionRequest.create_conversation_params,
    is_temporary: false,
  };
  const promotion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/completion`,
    promotionRequest,
  );
  if (promotion.status !== 400 || !promotion.text.includes('temporary status cannot change')) {
    errors.push('incognito conversation accepted non-temporary follow-up on the same id');
  }

  const share = await postJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${temporaryConversationId}/share`, {});
  if (share.status !== 404) errors.push(`incognito share returned ${share.status} instead of 404`);

  const exported = await getJson(`${baseUrl}/api/organizations/${organizationId}/settings/export`);
  if (exported.status !== 200) errors.push(`incognito export returned ${exported.status}`);
  if (exported.body?.export?.data?.conversations?.some((conversation) => conversation.id === temporaryConversationId)) {
    errors.push('incognito conversation leaked into settings export');
  }

  const artifactCreate = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/artifacts`,
    artifactCreateRequestBody({
      title: 'Incognito linked artifact',
      artifactType: 'document',
      conversationId: temporaryConversationId,
      preview: 'Temporary artifact preview.',
      content: 'Temporary artifact body.',
    }),
  );
  const temporaryArtifactId = artifactCreate.body?.artifact?.id;
  if (artifactCreate.status !== 201 || !temporaryArtifactId) errors.push(`incognito linked artifact create returned ${artifactCreate.status}`);

  if (temporaryArtifactId) {
    const artifactList = await getJson(`${baseUrl}/api/organizations/${organizationId}/artifacts`);
    if (artifactList.body?.artifacts?.some((artifact) => artifact.id === temporaryArtifactId)) {
      errors.push('incognito linked artifact leaked into artifact list');
    }

    const artifactDetail = await getJson(`${baseUrl}/api/organizations/${organizationId}/artifacts/${temporaryArtifactId}`);
    if (artifactDetail.status !== 404) errors.push(`incognito linked artifact detail returned ${artifactDetail.status} instead of 404`);

    const artifactDownload = await getJson(`${baseUrl}/api/organizations/${organizationId}/artifacts/${temporaryArtifactId}/download`);
    if (artifactDownload.status !== 404) errors.push(`incognito linked artifact download returned ${artifactDownload.status} instead of 404`);

    const artifactBundle = await postJson(
      `${baseUrl}/api/organizations/${organizationId}/artifacts/download-bundle`,
      artifactDownloadBundleRequestBody({ artifactIds: [temporaryArtifactId] }),
    );
    if (artifactBundle.status !== 200 || artifactBundle.body?.bundle?.artifacts?.length !== 0) {
      errors.push('incognito linked artifact leaked into download bundle');
    }

    const artifactUpdate = await patchJson(
      `${baseUrl}/api/organizations/${organizationId}/artifacts/${temporaryArtifactId}`,
      artifactUpdateRequestBody({ title: 'Visible update probe' }),
    );
    if (artifactUpdate.status !== 404) errors.push(`incognito linked artifact update returned ${artifactUpdate.status} instead of 404`);

    const artifactDelete = await deleteJson(`${baseUrl}/api/organizations/${organizationId}/artifacts/${temporaryArtifactId}`);
    if (artifactDelete.status !== 404) errors.push(`incognito linked artifact delete returned ${artifactDelete.status} instead of 404`);
  }

  return {
    scenario,
    ok: errors.length === 0,
    completionStatus: completion.status,
    detailStatus: detail.status,
    listStatus: list.status,
    promotionStatus: promotion.status,
    shareStatus: share.status,
    eventTypes,
    followupStatus,
    followupEventTypes,
    errors,
  };
}

for (let index = 0; index < scenarios.length; index += 1) {
  const scenario = scenarios[index];
  const storePath = storePathFor(scenario);
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyScenario({ port: backend.port, scenario }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('attachment');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyAttachmentLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('artifact');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyArtifactLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('connectors-skills');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyConnectorsSkillsLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('project-remote-servers');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyProjectRemoteServersLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'retry_version';
  const storePath = storePathFor('message-actions');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyMessageActionsLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('project-chat');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyProjectChatLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('projects-lifecycle');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyProjectsLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('settings-privacy');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifySettingsPrivacyLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('sharing');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifySharingLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('settings-general-account');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifySettingsGeneralAccountLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('settings-billing-usage');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifySettingsBillingUsageLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('settings-capabilities-developer');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifySettingsCapabilitiesDeveloperLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('auth-entry');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyAuthEntryLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('anonymous-qna');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyAnonymousQnaLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('incognito-chat');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyIncognitoChatLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('code-route');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyCodeRouteLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

{
  const scenario = 'simple';
  const storePath = storePathFor('startup-reload');
  const backend = await startBackend({ scenario, storePath });

  try {
    results.push(await verifyStartupReloadLifecycle({ port: backend.port }));
  } finally {
    await stopBackend(backend);
    await rm(storePath, { force: true });
  }
}

results.push(verifySettingsActionContractCoverageMap());

const failed = results.filter((result) => !result.ok);
const summary = {
  ok: failed.length === 0,
  checkedAt: new Date().toISOString(),
  organizationIdShape: 'uuid',
  scenarios: results,
};

console.log(JSON.stringify(summary, null, 2));
if (failed.length) process.exitCode = 1;

async function startBackend({ scenario, storePath }) {
  const backendPort = await availablePort();
  await mkdir(path.dirname(storePath), { recursive: true });
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const child = spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(backendPort),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: scenario,
      ASSISTANT_STORE_PATH: storePath,
      SILICONFLOW_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const logs = [];
  child.stdout.on('data', (chunk) => logs.push(String(chunk).trim()));
  child.stderr.on('data', (chunk) => logs.push(String(chunk).trim()));
  await waitForHealth(backendPort, logs, child);
  child.port = backendPort;
  return child;
}

async function stopBackend(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;

  const stopped = new Promise((resolve) => {
    child.once('exit', resolve);
  });
  child.kill();

  await Promise.race([
    stopped,
    sleep(5000).then(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }),
  ]);
}

async function verifyScenario({ port, scenario }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const errors = [];
  const goodConversationId = conversationId(scenario);
  const badConversationId = `${conversationId(scenario)}-bad`;
  const health = await getJson(`${baseUrl}/health`);
  if (health.status !== 200 || !health.body?.ok) errors.push('health endpoint failed');

  const invalidOrg = await getJson(`${baseUrl}/api/organizations/not-a-uuid`);
  if (invalidOrg.status !== 404) errors.push('invalid organization id did not return 404');

  const smoke = await smokeReadOnlyRoutes(baseUrl);
  errors.push(...smoke.errors);

  const badTools = await postText(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${badConversationId}/completion`, {
    ...completionBody(scenario),
    tools: [],
  });
  if (badTools.status !== 400 || !badTools.text.includes('official tools manifest is required')) {
    errors.push('completion request-shape validation did not reject missing tools');
  }

  const unknownCompletionField = await postText(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${badConversationId}-unknown/completion`, {
    ...completionBody(scenario),
    unsupportedFieldProbe: true,
  });
  if (unknownCompletionField.status !== 400 || !unknownCompletionField.text.includes('completion field is not supported')) {
    errors.push('completion request-shape validation did not reject unknown fields');
  }

  const unknownCompletionNestedFieldBody = completionBody(scenario);
  const unknownCompletionNestedField = await postText(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${badConversationId}-nested/completion`, {
    ...unknownCompletionNestedFieldBody,
    create_conversation_params: {
      ...unknownCompletionNestedFieldBody.create_conversation_params,
      unsupportedFieldProbe: true,
    },
  });
  if (
    unknownCompletionNestedField.status !== 400 ||
    !unknownCompletionNestedField.text.includes('completion create_conversation_params field is not supported')
  ) {
    errors.push('completion request-shape validation did not reject unknown create_conversation_params fields');
  }

  const unknownModel = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${badConversationId}-unknown-model/completion`,
    completionBody(scenario, { model: 'unsupported-model-probe', allowUnsupportedModelForNegativeTest: true }),
  );
  if (unknownModel.status !== 400 || !unknownModel.text.includes('model is not supported')) {
    errors.push('completion request-shape validation did not reject unknown model');
  }

  const completion = await postText(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${goodConversationId}/completion`, completionBody(scenario));
  if (completion.status !== 200 || !String(completion.contentType).includes('text/event-stream')) {
    errors.push(`completion returned ${completion.status} ${completion.contentType}`);
  }

  const events = parseSse(completion.text);
  const namedEvents = parseNamedSse(completion.text);
  const eventTypes = events.map((event) => event.type);
  if (namedEvents.length !== events.length) {
    errors.push(`${scenario} SSE named event count did not match payload count`);
  }
  const namedEventError = validateNamedSseEvents(namedEvents, scenario);
  if (namedEventError) errors.push(namedEventError);
  errors.push(...validateOfficialSsePayloadShapes(events, scenario));
  errors.push(...validateOfficialSseEventOrder(events, scenario));
  const unsupportedEventTypes = eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType));
  if (unsupportedEventTypes.length) {
    errors.push(`${scenario} emitted unsupported SSE event types: ${unsupportedEventTypes.join(', ')}`);
  }
  const textFromDelta = events.map((event) => event.delta?.text ?? '').join('');
  const messageLimitIndex = eventTypes.indexOf('message_limit');
  const messageStopIndex = eventTypes.indexOf('message_stop');

  if (scenario === 'rate_limit') {
    if (!eventTypes.includes('error')) errors.push('rate_limit scenario did not emit error');
    const rateLimitEvent = events.find((event) => event.code === 'rate_limited');
    if (!rateLimitEvent) errors.push('rate_limit scenario did not preserve rate_limited code');
    if (completion.retryAfter !== '120') errors.push(`rate_limit completion did not return Retry-After=120, got ${completion.retryAfter ?? 'missing'}`);
    if (rateLimitEvent?.retryAfterMs !== 120000) errors.push('rate_limit SSE did not preserve retryAfterMs=120000');
    if (rateLimitEvent?.recoverable !== true) errors.push('rate_limit SSE did not preserve recoverable=true');
  } else {
    for (const required of officialNonErrorChatStreamEventTypes) {
      if (!eventTypes.includes(required)) errors.push(`${scenario} missing ${required}`);
    }
    if (messageLimitIndex === -1 || messageStopIndex === -1 || messageLimitIndex > messageStopIndex) {
      errors.push(`${scenario} did not emit message_limit before message_stop`);
    }
    if (!textFromDelta.trim()) errors.push(`${scenario} did not provide renderable delta.text`);
  }

  if (scenario === 'web_search_tool' && !events.some((event) => event.content_block?.type === 'tool_use' && event.content_block?.name === 'web_search')) {
    errors.push('web_search_tool scenario did not include web_search tool_use block');
  }
  if (scenario === 'web_search_tool' && !events.some((event) => event.content_block?.type === 'tool_result' && event.content_block?.name === 'web_search')) {
    errors.push('web_search_tool scenario did not include web_search tool_result block');
  }
  if (scenario === 'web_search_tool' && !events.some((event) => event.delta?.type === 'citation_start_delta')) {
    errors.push('web_search_tool scenario did not include citation_start_delta');
  }
  if (scenario === 'web_search_tool' && !events.some((event) => event.delta?.type === 'citation_end_delta')) {
    errors.push('web_search_tool scenario did not include citation_end_delta');
  }
  if (scenario === 'stop' && !events.some((event) => event.delta?.stop_reason === 'max_tokens')) {
    errors.push('stop scenario did not preserve max_tokens stop reason');
  }
  if (scenario === 'mermaid_code_table') {
    if (!textFromDelta.includes('```mermaid')) errors.push('mermaid_code_table scenario did not stream mermaid fence');
    if (!textFromDelta.includes('```ts')) errors.push('mermaid_code_table scenario did not stream code fence');
    if (!textFromDelta.includes('| Surface | Evidence |')) errors.push('mermaid_code_table scenario did not stream markdown table');
  }

  const detail = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${goodConversationId}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`,
  );
  if (detail.status !== 200) {
    errors.push(`conversation detail returned ${detail.status}`);
  }

  const assistantMessage = detail.body?.chat_messages?.find((message) => message.sender === 'assistant');
  if (!assistantMessage) {
    errors.push('conversation detail did not include assistant message');
  } else {
    const detailText = textFromOfficialMessage(assistantMessage);
    if (scenario !== 'rate_limit' && detailText !== textFromDelta) {
      errors.push(`${scenario} detail text did not match streamed delta text`);
    }
    if (scenario === 'rate_limit') {
      if (assistantMessage.status !== 'error') errors.push('rate_limit detail did not preserve error status');
      if (assistantMessage.error_code !== 'rate_limited') errors.push('rate_limit detail did not preserve error_code');
      if (!assistantMessage.message_limit) errors.push('rate_limit detail did not preserve message_limit');
      if (assistantMessage.retry_after_ms !== 120000) errors.push('rate_limit detail did not preserve retry_after_ms');
      if (assistantMessage.recoverable !== true) errors.push('rate_limit detail did not preserve recoverable=true');
    }
    if (scenario === 'web_search_tool' && !officialMessageTools(assistantMessage).some((tool) => tool.name === 'web_search')) {
      errors.push('web_search_tool detail did not preserve tool metadata');
    }
    if (scenario === 'web_search_tool' && !officialMessageToolResults(assistantMessage).some((result) => result.name === 'web_search')) {
      errors.push('web_search_tool detail did not preserve tool_result metadata');
    }
    if (scenario === 'web_search_tool') {
      const citations = officialMessageCitations(assistantMessage);
      if (!citations.some((citation) => citation.uuid)) {
        errors.push('web_search_tool detail did not preserve citation metadata');
      }
      if (!citations.some(isCompleteCitation)) {
        errors.push('web_search_tool detail did not preserve citation_end_delta completion metadata');
      }
    }
    if (scenario === 'artifact_widget' && !officialMessageArtifacts(assistantMessage).some((artifact) => artifact.id)) {
      errors.push('artifact_widget detail did not preserve artifact metadata');
    }
    if (scenario === 'user_choice' && officialMessageInteraction(assistantMessage)?.kind !== 'choice') {
      errors.push('user_choice detail did not preserve interaction metadata');
    }
    if (scenario === 'stop' && assistantMessage.stop_reason !== 'max_tokens') {
      errors.push('stop detail did not preserve max_tokens stop reason');
    }
    if (scenario === 'mermaid_code_table') {
      if (!detailText.includes('```mermaid')) errors.push('mermaid_code_table detail did not preserve mermaid fence');
      if (!detailText.includes('```ts')) errors.push('mermaid_code_table detail did not preserve code fence');
      if (!detailText.includes('| Surface | Evidence |')) errors.push('mermaid_code_table detail did not preserve table markdown');
    }
  }

  if (scenario === 'artifact_widget') {
    const artifactList = await getJson(`${baseUrl}/api/organizations/${organizationId}/artifacts`);
    const hasStreamArtifact = artifactList.body?.artifacts?.some((artifact) => artifact.title === 'controlled_protocol_artifact');
    if (!hasStreamArtifact) errors.push('artifact_widget stream artifact was not persisted to artifacts list');
  }

  if (scenario === 'mermaid_code_table' && assistantMessage?.uuid) {
    const followupRequest = completionFollowupBody(scenario, assistantMessage.uuid);
    const followup = await postText(
      `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${goodConversationId}/completion`,
      followupRequest,
    );
    if (followup.status !== 200 || !String(followup.contentType).includes('text/event-stream')) {
      errors.push(`follow-up completion returned ${followup.status} ${followup.contentType}`);
    }

    const followupEvents = parseSse(followup.text);
    const followupNamedEvents = parseNamedSse(followup.text);
    const followupEventTypes = followupEvents.map((event) => event.type);
    const followupTextFromDelta = followupEvents.map((event) => event.delta?.text ?? '').join('');
    if (followupNamedEvents.length !== followupEvents.length) {
      errors.push('follow-up SSE named event count did not match payload count');
    }
    const followupNamedEventError = validateNamedSseEvents(followupNamedEvents, `${scenario}.followup`);
    if (followupNamedEventError) errors.push(followupNamedEventError);
    errors.push(...validateOfficialSsePayloadShapes(followupEvents, `${scenario}.followup`));
    errors.push(...validateOfficialFollowupSseEventOrder(followupEvents, `${scenario}.followup`));
    if (followupEventTypes.includes('conversation_ready')) errors.push('follow-up stream unexpectedly emitted conversation_ready');
    if (followupEventTypes[0] !== 'message_start') errors.push('follow-up stream did not start with message_start');
    if (!followupEventTypes.includes('message_limit') || followupEventTypes.at(-1) !== 'message_stop') {
      errors.push('follow-up stream did not finish through message_limit/message_stop');
    }
    if (!followupTextFromDelta.includes('```mermaid')) errors.push('follow-up mermaid_code_table did not stream mermaid fence');
    if (!followupTextFromDelta.includes('```ts')) errors.push('follow-up mermaid_code_table did not stream code fence');
    if (!followupTextFromDelta.includes('| Surface | Evidence |')) errors.push('follow-up mermaid_code_table did not stream markdown table');
  }

  return {
    scenario,
    ok: errors.length === 0,
    eventTypes,
    textFromDeltaLength: textFromDelta.length,
    smokeRoutesChecked: smoke.checked,
    errors,
  };
}

async function verifyAttachmentLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'attachment_lifecycle';
  const errors = [];
  const conversationIdValue = conversationId(scenario);
  const sourceText = 'Controlled attachment evidence body.\nLine two is preserved.';
  const createAttachment = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/attachments`,
    attachmentCreateRequestBody({
      name: 'controlled-attachment.txt',
      mimeType: 'text/plain',
      size: Buffer.byteLength(sourceText, 'utf8'),
      contentText: sourceText,
    }),
  );
  const attachment = createAttachment.body?.attachment;

  if (createAttachment.status !== 201) errors.push(`attachment create returned ${createAttachment.status}`);
  if (!attachment?.id) errors.push('attachment create did not return id');
  if (attachment?.encoding !== 'text') errors.push('attachment create did not preserve text encoding');
  if (!attachment?.contentDigest?.startsWith('sha256:')) errors.push('attachment create did not return content digest');

  const unknownAttachmentCreate = await postJson(`${baseUrl}/api/organizations/${organizationId}/attachments`, {
    name: 'controlled-attachment-extra.txt',
    mimeType: 'text/plain',
    size: 1,
    contentText: 'x',
    unsupportedFieldProbe: true,
  });
  if (unknownAttachmentCreate.status !== 400 || !JSON.stringify(unknownAttachmentCreate.body).includes('attachment create field is not supported')) {
    errors.push('attachment create did not reject unknown fields');
  }

  const listAttachments = await getJson(`${baseUrl}/api/organizations/${organizationId}/attachments`);
  if (listAttachments.status !== 200) errors.push(`attachment list returned ${listAttachments.status}`);
  if (!listAttachments.body?.attachments?.some((item) => item.id === attachment?.id)) {
    errors.push('attachment list did not include created attachment');
  }

  const badAttachmentCompletion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}-bad/completion`,
    {
      ...completionBody('simple'),
      attachments: [{ id: 'missing-fields' }],
    },
  );
  if (badAttachmentCompletion.status !== 400 || !badAttachmentCompletion.text.includes('attachment 0 name is required')) {
    errors.push('completion request-shape validation did not reject malformed attachment');
  }

  const completionAttachment = toCompletionAttachment(attachment);
  const completion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/completion`,
    {
      ...completionBody('simple'),
      attachments: [completionAttachment],
    },
  );
  if (completion.status !== 200 || !String(completion.contentType).includes('text/event-stream')) {
    errors.push(`attachment completion returned ${completion.status} ${completion.contentType}`);
  }

  const detail = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`,
  );
  const userMessage = detail.body?.chat_messages?.find((message) => message.sender === 'human');
  if (detail.status !== 200) errors.push(`attachment conversation detail returned ${detail.status}`);
  if (!userMessage?.attachments?.some((item) => item.id === attachment?.id && item.name === attachment?.name)) {
    errors.push('conversation detail did not preserve user attachment summary');
  }

  if (attachment?.id) {
    const download = await getJson(`${baseUrl}/api/organizations/${organizationId}/attachments/${encodeURIComponent(attachment.id)}/download`);
    if (download.status !== 200) errors.push(`attachment download returned ${download.status}`);
    const downloadedText = download.body?.attachment?.contentBase64
      ? Buffer.from(download.body.attachment.contentBase64, 'base64').toString('utf8')
      : '';
    if (downloadedText !== sourceText) errors.push('attachment download did not preserve text body');
  }

  return {
    scenario,
    ok: errors.length === 0,
    createdAttachmentId: attachment?.id,
    textBytes: Buffer.byteLength(sourceText, 'utf8'),
    errors,
  };
}

async function verifyArtifactLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'artifact_lifecycle';
  const errors = [];
  const initialContent = '# Controlled Artifact\n\nInitial controlled body.';
  const updatedContent = '# Controlled Artifact v2\n\nUpdated controlled body.';
  const createPath = `/api/organizations/${organizationId}/artifacts`;

  const invalidOrg = await getJson(`${baseUrl}/api/organizations/not-a-uuid/artifacts`);
  if (invalidOrg.status !== 404) errors.push('invalid organization id did not reject artifact list');

  const malformedCreate = await postJson(`${baseUrl}${createPath}`, { title: 'Bad artifact', artifactType: 'spreadsheet' });
  if (malformedCreate.status !== 400 || !JSON.stringify(malformedCreate.body).includes('artifact type is not supported')) {
    errors.push('artifact create did not reject unsupported artifactType');
  }

  const unknownCreate = await postJson(`${baseUrl}${createPath}`, { title: 'Bad artifact', unsupportedFieldProbe: true });
  if (unknownCreate.status !== 400 || !JSON.stringify(unknownCreate.body).includes('artifact create field is not supported')) {
    errors.push('artifact create did not reject unknown fields');
  }

  const create = await postJson(
    `${baseUrl}${createPath}`,
    artifactCreateRequestBody({
      title: 'Controlled route artifact',
      artifactType: 'document',
      preview: 'Initial controlled artifact preview.',
      content: initialContent,
    }),
  );
  const artifact = create.body?.artifact;
  if (create.status !== 201) errors.push(`artifact create returned ${create.status}`);
  if (!artifact?.id) errors.push('artifact create did not return id');
  if (artifact?.content !== initialContent) errors.push('artifact create did not preserve content');
  if (artifact?.versions?.length !== 1) errors.push('artifact create did not seed one current version');

  const list = await getJson(`${baseUrl}${createPath}`);
  if (list.status !== 200) errors.push(`artifact list returned ${list.status}`);
  if (!list.body?.artifacts?.some((item) => item.id === artifact?.id)) errors.push('artifact list did not include created artifact');

  const detailPath = `${createPath}/${encodeURIComponent(artifact?.id ?? 'missing')}`;
  const detail = await getJson(`${baseUrl}${detailPath}`);
  if (detail.status !== 200) errors.push(`artifact detail returned ${detail.status}`);
  if (detail.body?.artifact?.title !== 'Controlled route artifact') errors.push('artifact detail did not preserve title');

  const emptyPatch = await patchJson(`${baseUrl}${detailPath}`, {});
  if (emptyPatch.status !== 400 || !JSON.stringify(emptyPatch.body).includes('artifact update is empty')) {
    errors.push('artifact update did not reject empty body');
  }

  const malformedPatch = await patchJson(`${baseUrl}${detailPath}`, artifactUpdateRequestBody({ archived: 'yes' }));
  if (malformedPatch.status !== 400 || !JSON.stringify(malformedPatch.body).includes('artifact archived must be a boolean')) {
    errors.push('artifact update did not reject malformed archived flag');
  }

  const unknownPatch = await patchJson(`${baseUrl}${detailPath}`, { copied: true });
  if (unknownPatch.status !== 400 || !JSON.stringify(unknownPatch.body).includes('artifact update field is not supported')) {
    errors.push('artifact update did not reject unknown fields');
  }

  const update = await patchJson(
    `${baseUrl}${detailPath}`,
    artifactUpdateRequestBody({
      title: 'Controlled route artifact v2',
      preview: 'Updated controlled artifact preview.',
      content: updatedContent,
    }),
  );
  if (update.status !== 200) errors.push(`artifact update returned ${update.status}`);
  if (update.body?.artifact?.content !== updatedContent) errors.push('artifact update did not preserve content');
  if ((update.body?.artifact?.versions?.length ?? 0) < 2) errors.push('artifact update did not create a second version');

  const versions = await getJson(`${baseUrl}${detailPath}/versions?source=w`);
  const officialVersions = versions.body?.artifact_versions ?? [];
  if (versions.status !== 200) errors.push(`artifact versions returned ${versions.status}`);
  if (officialVersions.length < 2) errors.push('artifact versions did not include update history');
  if (!officialVersions.some((version) => version.current && version.content === updatedContent && version.source === 'w')) {
    errors.push('artifact versions did not preserve current version content/source');
  }

  const download = await getJson(`${baseUrl}${detailPath}/download`);
  const downloadedText = download.body?.artifact?.contentBase64
    ? Buffer.from(download.body.artifact.contentBase64, 'base64').toString('utf8')
    : '';
  if (download.status !== 200) errors.push(`artifact download returned ${download.status}`);
  if (downloadedText !== updatedContent) errors.push('artifact download did not preserve updated content');
  if (!download.body?.artifact?.filename?.endsWith('.md')) errors.push('artifact download filename did not use document extension');

  const bundle = await postJson(
    `${baseUrl}${createPath}/download-bundle`,
    artifactDownloadBundleRequestBody({ artifactIds: [artifact?.id, artifact?.id, 'missing-artifact'] }),
  );
  if (bundle.status !== 200) errors.push(`artifact bundle returned ${bundle.status}`);
  if (bundle.body?.bundle?.artifacts?.length !== 1) errors.push('artifact bundle did not dedupe/filter artifact ids');

  const badBundle = await postJson(`${baseUrl}${createPath}/download-bundle`, artifactDownloadBundleRequestBody({ artifactIds: [] }));
  if (badBundle.status !== 400 || !JSON.stringify(badBundle.body).includes('artifactIds are required')) {
    errors.push('artifact bundle did not reject empty artifactIds');
  }

  const unknownBundle = await postJson(`${baseUrl}${createPath}/download-bundle`, {
    artifactIds: [artifact?.id],
    unsupportedFieldProbe: true,
  });
  if (unknownBundle.status !== 400 || !JSON.stringify(unknownBundle.body).includes('artifact download bundle field is not supported')) {
    errors.push('artifact bundle did not reject unknown fields');
  }

  const archive = await patchJson(`${baseUrl}${detailPath}`, artifactUpdateRequestBody({ archived: true }));
  if (archive.status !== 200) errors.push(`artifact archive returned ${archive.status}`);
  const activeAfterArchive = await getJson(`${baseUrl}${createPath}`);
  if (activeAfterArchive.body?.artifacts?.some((item) => item.id === artifact?.id)) {
    errors.push('archived artifact remained in active list');
  }
  const archivedList = await getJson(`${baseUrl}${createPath}?is_archived=true`);
  if (!archivedList.body?.artifacts?.some((item) => item.id === artifact?.id && item.archived === true)) {
    errors.push('archived artifact did not appear in archived list');
  }

  const unarchive = await patchJson(`${baseUrl}${detailPath}`, artifactUpdateRequestBody({ archived: false }));
  if (unarchive.status !== 200) errors.push(`artifact unarchive returned ${unarchive.status}`);

  const deleted = await deleteJson(`${baseUrl}${detailPath}`);
  if (deleted.status !== 200 || deleted.body?.ok !== true) errors.push('artifact delete did not return ok');
  const detailAfterDelete = await getJson(`${baseUrl}${detailPath}`);
  if (detailAfterDelete.status !== 404) errors.push('artifact detail after delete did not return 404');

  return {
    scenario,
    ok: errors.length === 0,
    createdArtifactId: artifact?.id,
    versionCount: officialVersions.length,
    updatedContentBytes: Buffer.byteLength(updatedContent, 'utf8'),
    errors,
  };
}

async function verifyConnectorsSkillsLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'connectors_skills_lifecycle';
  const errors = [];
  const connectorPath = `/api/organizations/${organizationId}/mcp/v2/connectors`;
  const skillPath = `/api/organizations/${organizationId}/skills`;
  const pluginPath = `/api/organizations/${organizationId}/plugins`;

  const invalidOrg = await getJson(`${baseUrl}/api/organizations/not-a-uuid/mcp/v2/bootstrap`);
  if (invalidOrg.status !== 404) errors.push('invalid organization id did not reject connector bootstrap');

  const defaultMarketplaces = await getJson(`${baseUrl}/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`);
  if (defaultMarketplaces.status !== 200) errors.push(`default marketplace returned ${defaultMarketplaces.status}`);
  if (!defaultMarketplaces.body?.marketplaces?.length) errors.push('default marketplace did not include catalog entry');

  const marketplaceId = defaultMarketplaces.body?.marketplaces?.[0]?.id ?? 'default';
  const marketplaceDetail = await getJson(`${baseUrl}/api/organizations/${organizationId}/marketplaces/${encodeURIComponent(marketplaceId)}`);
  if (marketplaceDetail.status !== 200) errors.push(`marketplace detail returned ${marketplaceDetail.status}`);

  const bootstrap = await getJson(`${baseUrl}/api/organizations/${organizationId}/mcp/v2/bootstrap`);
  if (bootstrap.status !== 200) errors.push(`mcp bootstrap returned ${bootstrap.status}`);
  if (!Array.isArray(bootstrap.body?.connectors)) errors.push('mcp bootstrap did not include connectors array');
  if (!Array.isArray(bootstrap.body?.skills)) errors.push('mcp bootstrap did not include skills array');

  const malformedConnector = await postJson(`${baseUrl}${connectorPath}`, { name: 'Bad connector', status: 'connected' });
  if (malformedConnector.status !== 400 || !JSON.stringify(malformedConnector.body).includes('connector create field is not supported')) {
    errors.push('connector create did not reject unknown fields');
  }

  const createConnector = await postJson(
    `${baseUrl}${connectorPath}`,
    connectorCreateRequestBody({
      name: 'Controlled connector',
      provider: 'Controlled Provider',
      category: 'Research',
      description: 'Controlled connector lifecycle body.',
      scopes: ['Read repository', 'Search docs'],
    }),
  );
  const connector = createConnector.body?.connector;
  if (createConnector.status !== 201) errors.push(`connector create returned ${createConnector.status}`);
  if (!connector?.id) errors.push('connector create did not return id');
  if (connector?.status !== 'available') errors.push('connector create did not start as available');
  if (connector?.authMode !== 'oauth') errors.push('connector create did not preserve oauth authMode');

  const connectorList = await getJson(`${baseUrl}${connectorPath}?searchQuery=Controlled`);
  if (connectorList.status !== 200) errors.push(`connector list returned ${connectorList.status}`);
  if (!connectorList.body?.connectors?.some((item) => item.id === connector?.id)) {
    errors.push('connector list search did not include created connector');
  }

  const emptyConnectorPatch = await patchJson(`${baseUrl}${connectorPath}/${encodeURIComponent(connector?.id ?? 'missing')}`, {});
  if (emptyConnectorPatch.status !== 400 || !JSON.stringify(emptyConnectorPatch.body).includes('connector update is empty')) {
    errors.push('connector update did not reject empty body');
  }

  const badConnectorPatch = await patchJson(
    `${baseUrl}${connectorPath}/${encodeURIComponent(connector?.id ?? 'missing')}`,
    connectorUpdateRequestBody({ status: 'disabled' }),
  );
  if (badConnectorPatch.status !== 400 || !JSON.stringify(badConnectorPatch.body).includes('connector status is not supported')) {
    errors.push('connector update did not reject unsupported status');
  }

  const connectedConnector = await patchJson(
    `${baseUrl}${connectorPath}/${encodeURIComponent(connector?.id ?? 'missing')}`,
    connectorUpdateRequestBody({ status: 'connected' }),
  );
  if (connectedConnector.status !== 200) errors.push(`connector connected update returned ${connectedConnector.status}`);
  if (connectedConnector.body?.connector?.status !== 'connected') errors.push('connector status did not update to connected');

  const attentionConnector = await patchJson(
    `${baseUrl}${connectorPath}/${encodeURIComponent(connector?.id ?? 'missing')}`,
    connectorUpdateRequestBody({ status: 'attention' }),
  );
  if (attentionConnector.status !== 200) errors.push(`connector attention update returned ${attentionConnector.status}`);
  if (attentionConnector.body?.connector?.status !== 'attention') errors.push('connector status did not update to attention');

  const malformedSkill = await postJson(`${baseUrl}${skillPath}`, { name: 'Bad skill', enabled: true });
  if (malformedSkill.status !== 400 || !JSON.stringify(malformedSkill.body).includes('skill create field is not supported')) {
    errors.push('skill create did not reject unknown fields');
  }

  const createSkill = await postJson(
    `${baseUrl}${skillPath}`,
    skillCreateRequestBody({
      name: 'Controlled skill',
      description: 'Controlled skill lifecycle body.',
      category: 'Research',
      prompt: 'Use this controlled skill when validating connector and skill surfaces.',
      triggerExamples: ['controlled connector audit', 'controlled skill audit'],
    }),
  );
  const skill = createSkill.body?.skill;
  if (createSkill.status !== 201) errors.push(`skill create returned ${createSkill.status}`);
  if (!skill?.id) errors.push('skill create did not return id');
  if (skill?.status !== 'enabled') errors.push('skill create did not start enabled');

  const skillList = await getJson(`${baseUrl}/api/organizations/${organizationId}/skills/list-skills?searchQuery=Controlled`);
  if (skillList.status !== 200) errors.push(`skill list returned ${skillList.status}`);
  if (!skillList.body?.skills?.some((item) => item.id === skill?.id)) errors.push('skill list search did not include created skill');

  const pluginList = await getJson(`${baseUrl}/api/organizations/${organizationId}/plugins/list-plugins?searchQuery=Controlled`);
  if (pluginList.status !== 200) errors.push(`plugin list returned ${pluginList.status}`);
  if (pluginList.body?.plugins?.some((item) => item.id === skill?.id)) errors.push('plugin list included created skill');

  const emptySkillPatch = await patchJson(`${baseUrl}${skillPath}/${encodeURIComponent(skill?.id ?? 'missing')}`, {});
  if (emptySkillPatch.status !== 400 || !JSON.stringify(emptySkillPatch.body).includes('skill update is empty')) {
    errors.push('skill update did not reject empty body');
  }

  const badSkillPatch = await patchJson(
    `${baseUrl}${skillPath}/${encodeURIComponent(skill?.id ?? 'missing')}`,
    skillUpdateRequestBody({ status: 'archived' }),
  );
  if (badSkillPatch.status !== 400 || !JSON.stringify(badSkillPatch.body).includes('skill status is not supported')) {
    errors.push('skill update did not reject unsupported status');
  }

  const disabledSkill = await patchJson(
    `${baseUrl}${skillPath}/${encodeURIComponent(skill?.id ?? 'missing')}`,
    skillUpdateRequestBody({ status: 'disabled' }),
  );
  if (disabledSkill.status !== 200) errors.push(`skill disabled update returned ${disabledSkill.status}`);
  if (disabledSkill.body?.skill?.status !== 'disabled') errors.push('skill status did not update to disabled');

  const enabledSkill = await patchJson(
    `${baseUrl}${skillPath}/${encodeURIComponent(skill?.id ?? 'missing')}`,
    skillUpdateRequestBody({ status: 'enabled' }),
  );
  if (enabledSkill.status !== 200) errors.push(`skill enabled update returned ${enabledSkill.status}`);
  if (enabledSkill.body?.skill?.status !== 'enabled') errors.push('skill status did not update to enabled');

  const malformedPlugin = await postJson(`${baseUrl}${pluginPath}`, { name: 'Bad plugin', enabled: true });
  if (malformedPlugin.status !== 400 || !JSON.stringify(malformedPlugin.body).includes('plugin create field is not supported')) {
    errors.push('plugin create did not reject unknown fields');
  }

  const createPlugin = await postJson(
    `${baseUrl}${pluginPath}`,
    pluginCreateRequestBody({
      name: 'Controlled plugin',
      description: 'Controlled plugin lifecycle body.',
      category: 'Research',
      provider: 'Controlled Provider',
      prompt: 'Use this controlled plugin when validating connector, skill, and plugin surfaces.',
      triggerExamples: ['controlled plugin audit', 'controlled directory plugin audit'],
    }),
  );
  const plugin = createPlugin.body?.plugin;
  if (createPlugin.status !== 201) errors.push(`plugin create returned ${createPlugin.status}`);
  if (!plugin?.id) errors.push('plugin create did not return id');
  if (plugin?.status !== 'enabled') errors.push('plugin create did not start enabled');
  if (plugin?.provider !== 'Controlled Provider') errors.push('plugin create did not preserve provider');

  const pluginListAfterCreate = await getJson(`${baseUrl}/api/organizations/${organizationId}/plugins/list-plugins?searchQuery=Controlled`);
  if (pluginListAfterCreate.status !== 200) errors.push(`plugin list after create returned ${pluginListAfterCreate.status}`);
  if (!pluginListAfterCreate.body?.plugins?.some((item) => item.id === plugin?.id)) {
    errors.push('plugin list search did not include created plugin');
  }
  if (pluginListAfterCreate.body?.plugins?.some((item) => item.id === skill?.id)) {
    errors.push('plugin list after create included created skill');
  }

  const emptyPluginPatch = await patchJson(`${baseUrl}${pluginPath}/${encodeURIComponent(plugin?.id ?? 'missing')}`, {});
  if (emptyPluginPatch.status !== 400 || !JSON.stringify(emptyPluginPatch.body).includes('plugin update is empty')) {
    errors.push('plugin update did not reject empty body');
  }

  const badPluginPatch = await patchJson(
    `${baseUrl}${pluginPath}/${encodeURIComponent(plugin?.id ?? 'missing')}`,
    pluginUpdateRequestBody({ status: 'archived' }),
  );
  if (badPluginPatch.status !== 400 || !JSON.stringify(badPluginPatch.body).includes('plugin status is not supported')) {
    errors.push('plugin update did not reject unsupported status');
  }

  const disabledPlugin = await patchJson(
    `${baseUrl}${pluginPath}/${encodeURIComponent(plugin?.id ?? 'missing')}`,
    pluginUpdateRequestBody({ status: 'disabled' }),
  );
  if (disabledPlugin.status !== 200) errors.push(`plugin disabled update returned ${disabledPlugin.status}`);
  if (disabledPlugin.body?.plugin?.status !== 'disabled') errors.push('plugin status did not update to disabled');

  const enabledOnlyAfterDisable = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/plugins/list-plugins?enabled_only=true&searchQuery=Controlled`,
  );
  if (enabledOnlyAfterDisable.status !== 200) errors.push(`plugin enabled_only disabled list returned ${enabledOnlyAfterDisable.status}`);
  if (enabledOnlyAfterDisable.body?.plugins?.some((item) => item.id === plugin?.id)) {
    errors.push('plugin enabled_only list included disabled plugin');
  }

  const enabledPlugin = await patchJson(
    `${baseUrl}${pluginPath}/${encodeURIComponent(plugin?.id ?? 'missing')}`,
    pluginUpdateRequestBody({ status: 'enabled' }),
  );
  if (enabledPlugin.status !== 200) errors.push(`plugin enabled update returned ${enabledPlugin.status}`);
  if (enabledPlugin.body?.plugin?.status !== 'enabled') errors.push('plugin status did not update to enabled');

  const enabledOnlyAfterEnable = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/plugins/list-plugins?enabled_only=true&searchQuery=Controlled`,
  );
  if (enabledOnlyAfterEnable.status !== 200) errors.push(`plugin enabled_only enabled list returned ${enabledOnlyAfterEnable.status}`);
  if (!enabledOnlyAfterEnable.body?.plugins?.some((item) => item.id === plugin?.id)) {
    errors.push('plugin enabled_only list did not include re-enabled plugin');
  }

  const bootstrapAfterMutations = await getJson(`${baseUrl}/api/organizations/${organizationId}/mcp/v2/bootstrap?searchQuery=Controlled`);
  if (!bootstrapAfterMutations.body?.connectors?.some((item) => item.id === connector?.id && item.status === 'attention')) {
    errors.push('mcp bootstrap did not preserve connector mutation');
  }
  if (!bootstrapAfterMutations.body?.skills?.some((item) => item.id === skill?.id && item.status === 'enabled')) {
    errors.push('mcp bootstrap did not preserve skill mutation');
  }

  return {
    scenario,
    ok: errors.length === 0,
    connectorId: connector?.id,
    skillId: skill?.id,
    pluginId: plugin?.id,
    bootstrapConnectorCount: bootstrap.body?.connectors?.length ?? 0,
    bootstrapSkillCount: bootstrap.body?.skills?.length ?? 0,
    errors,
  };
}

async function verifyProjectRemoteServersLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'project_remote_servers_lifecycle';
  const errors = [];
  const remoteServersPath = `/api/organizations/${organizationId}/mcp/remote_servers`;
  const bootstrapPath = `/api/organizations/${organizationId}/mcp/v2/bootstrap`;

  const malformedCreate = await postJson(`${baseUrl}${remoteServersPath}`, {
    name: 'Bad connector',
    url: 'http://example.invalid/mcp',
  });
  if (malformedCreate.status !== 400 || !JSON.stringify(malformedCreate.body).includes("must start with 'https://'")) {
    errors.push('remote server create did not reject non-https URL');
  }

  const standardRequest = remoteServerCreateRequestBody({
    name: 'Protocol capture connector contract',
    url: 'https://example.invalid/mcp',
    id_jag_config: null,
    attestations: [],
  });
  const standardCreate = await postJson(`${baseUrl}${remoteServersPath}`, standardRequest);
  const standardServer = standardCreate.body;
  if (standardCreate.status !== 201) errors.push(`standard remote server create returned ${standardCreate.status}`);
  if (!standardServer?.uuid) errors.push('standard remote server create did not return uuid');
  if (standardServer?.custom_oauth_client_id !== null) errors.push('standard create should not expose oauth client id');
  if (standardServer?.has_custom_oauth_credentials !== false) errors.push('standard create should not mark oauth credentials');
  if (standardServer?.custom_oauth_client_secret_mask !== null) errors.push('standard create should not include secret mask');

  const standardList = await getJson(`${baseUrl}${remoteServersPath}`);
  const standardListItem = standardList.body?.find?.((item) => item.uuid === standardServer?.uuid);
  if (standardList.status !== 200 || !Array.isArray(standardList.body)) errors.push('standard remote server list did not return bare array');
  if (!standardListItem) errors.push('standard remote server list did not include created server');

  const standardBootstrap = await getEventStream(`${baseUrl}${bootstrapPath}`);
  assertRemoteServerBootstrap({
    errors,
    label: 'standard',
    response: standardBootstrap,
    expectedServerId: standardServer?.uuid,
    expectedName: standardRequest.name,
    expectedUrl: standardRequest.url,
  });

  const standardDelete = await deleteJson(`${baseUrl}${remoteServersPath}/${encodeURIComponent(standardServer?.uuid ?? 'missing')}`);
  if (standardDelete.status !== 204) errors.push(`standard remote server delete returned ${standardDelete.status}`);

  const oauthRequest = remoteServerCreateRequestBody({
    name: 'Protocol OAuth connector contract',
    url: 'https://example.invalid/oauth-mcp',
    custom_oauth_client_id: ':testClientId',
    custom_oauth_client_secret: ':testClientSecret',
    id_jag_config: null,
    attestations: [],
  });
  const oauthCreate = await postJson(`${baseUrl}${remoteServersPath}`, oauthRequest);
  const oauthServer = oauthCreate.body;
  if (oauthCreate.status !== 201) errors.push(`oauth remote server create returned ${oauthCreate.status}`);
  if (oauthServer?.custom_oauth_client_id !== oauthRequest.custom_oauth_client_id) {
    errors.push('oauth create did not echo custom_oauth_client_id');
  }
  if (oauthServer?.has_custom_oauth_credentials !== true) errors.push('oauth create did not mark oauth credentials');
  if (oauthServer?.custom_oauth_client_secret_mask !== officialRemoteServerCustomOauthClientSecretMask) {
    errors.push('oauth create did not return the official create-response secret mask value');
  }
  if (oauthServer?.custom_oauth_client_secret_mask === oauthRequest.custom_oauth_client_secret) {
    errors.push('oauth create leaked the submitted client secret as the mask value');
  }

  const oauthList = await getJson(`${baseUrl}${remoteServersPath}`);
  const oauthListItem = oauthList.body?.find?.((item) => item.uuid === oauthServer?.uuid);
  if (!oauthListItem) {
    errors.push('oauth remote server list did not include created server');
  } else {
    if (oauthListItem.custom_oauth_client_id !== null) errors.push('oauth list did not hide custom_oauth_client_id');
    if (oauthListItem.custom_oauth_client_secret_mask !== null) errors.push('oauth list did not hide custom_oauth_client_secret_mask');
    if (oauthListItem.has_custom_oauth_credentials !== true) errors.push('oauth list did not preserve credential presence flag');
  }

  const oauthBootstrap = await getEventStream(`${baseUrl}${bootstrapPath}`);
  assertRemoteServerBootstrap({
    errors,
    label: 'oauth',
    response: oauthBootstrap,
    expectedServerId: oauthServer?.uuid,
    expectedName: oauthRequest.name,
    expectedUrl: oauthRequest.url,
  });

  const oauthDelete = await deleteJson(`${baseUrl}${remoteServersPath}/${encodeURIComponent(oauthServer?.uuid ?? 'missing')}`);
  if (oauthDelete.status !== 204) errors.push(`oauth remote server delete returned ${oauthDelete.status}`);
  const finalList = await getJson(`${baseUrl}${remoteServersPath}`);
  if (finalList.status !== 200 || finalList.body?.length !== 0) errors.push('remote server cleanup did not leave empty list');

  return {
    scenario,
    ok: errors.length === 0,
    standardRemoteServerId: standardServer?.uuid,
    oauthRemoteServerId: oauthServer?.uuid,
    standardBootstrapEvents: standardBootstrap.events.map((event) => event.event),
    oauthBootstrapEvents: oauthBootstrap.events.map((event) => event.event),
    errors,
  };
}

function assertRemoteServerBootstrap({ errors, label, response, expectedServerId, expectedName, expectedUrl }) {
  if (response.status !== 200 || !String(response.contentType).includes('text/event-stream')) {
    errors.push(`${label} remote server bootstrap returned ${response.status} ${response.contentType}`);
  }

  const eventNames = response.events.map((event) => event.event);
  const expectedEvents = [...officialMcpBootstrapStreamEventTypes];
  if (JSON.stringify(eventNames) !== JSON.stringify(expectedEvents)) {
    errors.push(`${label} remote server bootstrap emitted ${eventNames.join(',') || 'no events'}`);
  }

  const [serverListEvent, serverBaseEvent] = officialMcpBootstrapStreamEventTypes;
  const serverList = response.events.find((event) => event.event === serverListEvent)?.data;
  const listedServer = serverList?.servers?.find?.((server) => server.uuid === expectedServerId);
  if (!listedServer) errors.push(`${label} remote server bootstrap server_list missed created server`);
  if (listedServer?.name !== expectedName) errors.push(`${label} remote server bootstrap server_list name mismatch`);
  if (listedServer?.url !== expectedUrl) errors.push(`${label} remote server bootstrap server_list url mismatch`);
  if (!Array.isArray(listedServer?.cai_flags)) errors.push(`${label} remote server bootstrap server_list missing cai_flags`);

  const serverBase = response.events.find((event) => event.event === serverBaseEvent)?.data;
  if (serverBase?.uuid !== expectedServerId) errors.push(`${label} remote server bootstrap server_base id mismatch`);
  if (serverBase?.custom_oauth_client_id !== null) errors.push(`${label} remote server bootstrap should hide oauth client id`);
  if (serverBase?.connected !== false) errors.push(`${label} remote server bootstrap connected flag mismatch`);
  if (serverBase?.usedAuthentication !== false) errors.push(`${label} remote server bootstrap usedAuthentication mismatch`);
  if (serverBase?.connectionError !== 'initialize_failed') errors.push(`${label} remote server bootstrap connectionError mismatch`);
  if (!String(serverBase?.iconUrl ?? '').includes('google.com/s2/favicons')) {
    errors.push(`${label} remote server bootstrap iconUrl mismatch`);
  }
}

async function verifyMessageActionsLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'message_actions_lifecycle';
  const errors = [];
  const conversationIdValue = 'conv-welcome';
  const assistantMessageId = 'asst-welcome';
  const messagePath = `/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/messages/${assistantMessageId}`;
  const detailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;

  const detailBefore = await getJson(`${baseUrl}${detailPath}`);
  const assistantBefore = detailBefore.body?.chat_messages?.find((message) => message.uuid === assistantMessageId);
  const secondVersionText = assistantBefore?.versions?.[1]?.content;
  if (detailBefore.status !== 200) errors.push(`message actions detail returned ${detailBefore.status}`);
  if ((assistantBefore?.versions?.length ?? 0) < 2) errors.push('seed assistant message did not expose versions in official detail');

  const readAloudAt = new Date('2026-06-20T00:00:00.000Z').toISOString();
  const update = await patchJson(
    `${baseUrl}${messagePath}`,
    messageUpdateRequestBody({
      feedback: 'positive',
      readAloudAt,
      activeVersionIndex: 1,
    }),
  );
  if (update.status !== 200) errors.push(`message update returned ${update.status}`);
  if (update.body?.message?.feedback !== 'positive') errors.push('message update did not preserve positive feedback');
  if (update.body?.message?.readAloudAt !== readAloudAt) errors.push('message update did not preserve read aloud timestamp');
  if (update.body?.message?.activeVersionIndex !== 1) errors.push('message update did not preserve active version index');
  if (secondVersionText && update.body?.message?.content !== secondVersionText) errors.push('message update did not switch message content to selected version');

  const detailAfter = await getJson(`${baseUrl}${detailPath}`);
  const assistantAfter = detailAfter.body?.chat_messages?.find((message) => message.uuid === assistantMessageId);
  if (assistantAfter?.feedback !== 'positive') errors.push('official detail did not preserve feedback');
  if (assistantAfter?.read_aloud_at !== readAloudAt) errors.push('official detail did not preserve read_aloud_at');
  if (assistantAfter?.active_version_index !== 1) errors.push('official detail did not preserve active_version_index');
  if (secondVersionText && textFromOfficialMessage(assistantAfter) !== secondVersionText) errors.push('official detail text did not reflect selected version');

  const clearFeedback = await patchJson(`${baseUrl}${messagePath}`, messageUpdateRequestBody({ feedback: null }));
  if (clearFeedback.status !== 200) errors.push(`message feedback clear returned ${clearFeedback.status}`);
  if (clearFeedback.body?.message?.feedback) errors.push('message feedback clear did not remove feedback');

  const unknownField = await patchJson(`${baseUrl}${messagePath}`, { copied: true });
  if (unknownField.status !== 400 || !JSON.stringify(unknownField.body).includes('message update field is not supported')) {
    errors.push('message update did not reject unknown fields');
  }

  const malformedReadAloud = await patchJson(`${baseUrl}${messagePath}`, messageUpdateRequestBody({ readAloudAt: 'not-a-date' }));
  if (malformedReadAloud.status !== 400 || !JSON.stringify(malformedReadAloud.body).includes('message read aloud timestamp is malformed')) {
    errors.push('message update did not reject malformed read aloud timestamp');
  }

  const outOfRangeVersion = await patchJson(`${baseUrl}${messagePath}`, messageUpdateRequestBody({ activeVersionIndex: 9 }));
  if (outOfRangeVersion.status !== 400 || !JSON.stringify(outOfRangeVersion.body).includes('message active version index is out of range')) {
    errors.push('message update did not reject out-of-range active version index');
  }

  const emptyPatch = await patchJson(`${baseUrl}${messagePath}`, {});
  if (emptyPatch.status !== 400 || !JSON.stringify(emptyPatch.body).includes('message update is empty')) {
    errors.push('message update did not reject empty body');
  }

  const titleUnknownField = await postJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/title`, {
    message_content: 'Controlled conversation title request body',
    recent_titles: [],
    unsupportedFieldProbe: true,
  });
  if (titleUnknownField.status !== 400 || !JSON.stringify(titleUnknownField.body).includes('title request field is not supported')) {
    errors.push('conversation title did not reject unknown fields');
  }

  const titleCreate = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/title`,
    conversationTitleRequestBody({
      message_content: 'Controlled conversation title request body',
      recent_titles: ['Welcome back'],
    }),
  );
  if (titleCreate.status !== 200 || typeof titleCreate.body?.title !== 'string' || !titleCreate.body.title.trim()) {
    errors.push('conversation title did not return generated title');
  }

  return {
    scenario,
    ok: errors.length === 0,
    messageId: assistantMessageId,
    versionCount: assistantAfter?.versions?.length ?? 0,
    activeVersionIndex: assistantAfter?.active_version_index,
    errors,
  };
}

async function verifyProjectChatLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'project_chat_lifecycle';
  const errors = [];
  const projectId = 'proj-evidence-review';
  const projectPath = `/api/organizations/${organizationId}/projects/${projectId}`;
  const conversationIdValue = conversationId(scenario);
  const completionPath = `/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/completion`;
  const documentCreateRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled project chat knowledge',
    content: 'Controlled local project context for project chat lifecycle verification.',
  });
  const createdDocument = await postJson(`${baseUrl}${projectPath}/docs`, documentCreateRequest);
  const createdDocumentId = createdDocument.body?.uuid;
  if (createdDocument.status !== 201 || !createdDocumentId) {
    errors.push(`project document create returned ${createdDocument.status}`);
  }

  const fanoutPaths = [
    projectPath,
    `${projectPath}/accounts`,
    `${projectPath}/permissions`,
    `${projectPath}/roles`,
    `/api/organizations/${organizationId}/grantable_share_groups`,
    `${projectPath}/kb/stats`,
    `${projectPath}/conversations_v2?limit=30&offset=0`,
    `${projectPath}/docs`,
    `${projectPath}/syncs?calculate_size=false`,
    `${projectPath}/files`,
    `${projectPath}/sync`,
    `${projectPath}/knowledge`,
  ];
  const fanout = await Promise.all(fanoutPaths.map((pathName) => getJson(`${baseUrl}${pathName}`)));
  fanout.forEach((response, index) => {
    if (response.status !== 200) errors.push(`project fan-out ${fanoutPaths[index]} returned ${response.status}`);
  });
  const projectDetailBefore = fanout[0].body;
  if (projectDetailBefore?.uuid !== projectId) errors.push('project detail did not preserve project uuid');
  if (!Array.isArray(projectDetailBefore?.permissions) || !projectDetailBefore.permissions.includes('chat_project:chat:create')) {
    errors.push('project detail did not include official permissions');
  }
  if (!isIntegerOrNull(projectDetailBefore?.docs_count) || !isIntegerOrNull(projectDetailBefore?.files_count)) {
    errors.push('project detail did not include official knowledge counts');
  }
  if (!Array.isArray(fanout[1].body) || fanout[1].body[0]?.account?.uuid === undefined) {
    errors.push('project accounts did not return official account-role array');
  }
  if (!Array.isArray(fanout[2].body?.permissions) || !fanout[2].body.permissions.includes('chat_project:chat:create')) {
    errors.push('project permissions did not return official permission strings');
  }
  if (!Array.isArray(fanout[3].body?.group_assignments)) errors.push('project roles did not return group assignments');
  if (!Array.isArray(fanout[4].body?.groups)) errors.push('grantable share groups did not return groups array');
  if (!fanout[11].body?.knowledge?.some((item) => item.id === createdDocumentId)) {
    errors.push('project knowledge did not include controlled runtime document summary');
  }
  if (!fanout[7].body?.some((item) => item.uuid === createdDocumentId && item.project_uuid === projectId && item.content)) {
    errors.push('project docs did not preserve official document content');
  }

  const invalidProjectSyncField = await postJson(`${baseUrl}${projectPath}/sync`, { projectUuid: projectId, unsupported_field: true });
  if (invalidProjectSyncField.status !== 400 || !JSON.stringify(invalidProjectSyncField.body).includes('project sync trigger field is not supported')) {
    errors.push('project sync trigger did not reject unsupported field');
  }

  const invalidProjectSyncUuid = await postJson(`${baseUrl}${projectPath}/sync`, projectSyncTriggerRequestBody({ projectUuid: `${projectId}-other` }));
  if (invalidProjectSyncUuid.status !== 400 || !JSON.stringify(invalidProjectSyncUuid.body).includes('projectUuid must match route project id')) {
    errors.push('project sync trigger did not reject mismatched projectUuid');
  }

  const projectSync = await postJson(`${baseUrl}${projectPath}/sync`, projectSyncTriggerRequestBody({ projectUuid: projectId }));
  if (projectSync.status !== 202) errors.push(`project sync returned ${projectSync.status}`);
  if (projectSync.body?.kb_resync_status !== 'no_op') errors.push('project sync did not return official no_op status');

  const malformedBody = completionBody('simple');
  const malformedProject = await postText(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}-malformed/completion`, {
    ...malformedBody,
    create_conversation_params: {
      ...malformedBody.create_conversation_params,
      project_uuid: 123,
    },
  });
  if (malformedProject.status !== 400 || !malformedProject.text.includes('project_uuid is malformed')) {
    errors.push('completion did not reject malformed project_uuid');
  }

  const missingProject = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}-missing/completion`,
    completionBodyForProject('simple', 'missing-project'),
  );
  if (missingProject.status !== 400 || !missingProject.text.includes('project_uuid was not found')) {
    errors.push('completion did not reject missing project_uuid');
  }

  const completionRequest = completionBodyForProject('simple', projectId);
  if (!completionRequest.tools.some((tool) => tool.type === 'project_knowledge_search' && tool.name === 'project_knowledge_search')) {
    errors.push('project completion request did not include project_knowledge_search tool');
  }
  if (completionRequest.create_conversation_params.name !== '') {
    errors.push('project completion request name was not empty');
  }
  if (completionRequest.create_conversation_params.tool_search_mode !== 'auto') {
    errors.push('project completion request did not use auto tool_search_mode');
  }
  const completion = await postText(`${baseUrl}${completionPath}`, completionRequest);
  if (completion.status !== 200 || !String(completion.contentType).includes('text/event-stream')) {
    errors.push(`project completion returned ${completion.status} ${completion.contentType}`);
  }

  const events = parseSse(completion.text);
  const namedEvents = parseNamedSse(completion.text);
  const eventTypes = events.map((event) => event.type);
  if (namedEvents.length !== events.length) {
    errors.push('project completion SSE named event count did not match payload count');
  }
  const namedEventError = validateNamedSseEvents(namedEvents, 'project completion');
  if (namedEventError) errors.push(namedEventError);
  errors.push(...validateOfficialSsePayloadShapes(events, 'project completion'));
  errors.push(...validateOfficialSseEventOrder(events, 'project completion'));
  const unsupportedEventTypes = eventTypes.filter((eventType) => !officialChatStreamEventTypeSet.has(eventType));
  if (unsupportedEventTypes.length) {
    errors.push(`project completion emitted unsupported SSE event types: ${unsupportedEventTypes.join(', ')}`);
  }
  if (!eventTypes.includes('conversation_ready')) errors.push('project completion did not emit conversation_ready');
  if (!events.some((event) => event.content_block?.type === 'tool_use' && event.content_block?.name === 'project_knowledge_search')) {
    errors.push('project completion did not emit project_knowledge_search tool_use block');
  }
  if (!events.some((event) => event.delta?.type === 'input_json_delta' && typeof event.delta.partial_json === 'string')) {
    errors.push('project completion did not emit project knowledge input_json_delta');
  }
  if (!events.some((event) => event.content_block?.type === 'tool_result')) {
    errors.push('project completion did not emit project knowledge tool_result block');
  }

  const conversationDetailPath = `/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`;
  const conversationDetail = await getJson(`${baseUrl}${conversationDetailPath}`);
  if (conversationDetail.status !== 200) errors.push(`project conversation detail returned ${conversationDetail.status}`);
  if (conversationDetail.body?.project_uuid !== projectId) errors.push('conversation detail did not preserve project_uuid');
  if (!conversationDetail.body?.chat_messages?.some((message) => message.sender === 'human')) {
    errors.push('project conversation detail did not include user message');
  }
  const assistantMessage = conversationDetail.body?.chat_messages?.find((message) => message.sender === 'assistant');
  if (!officialMessageToolResults(assistantMessage).some((result) => result.name === 'project_knowledge_search')) {
    errors.push('project conversation detail did not preserve project knowledge tool_result');
  }

  const projectDetailAfter = await getJson(`${baseUrl}${projectPath}`);
  if (projectDetailAfter.body?.uuid !== projectId) {
    errors.push('project detail after chat did not preserve official uuid');
  }

  const projectConversations = await getJson(`${baseUrl}${projectPath}/conversations_v2?limit=30&offset=0`);
  if (!projectConversations.body?.data?.some((conversation) => conversation.uuid === conversationIdValue && conversation.project_uuid === projectId)) {
    errors.push('project conversations_v2 did not include created project conversation');
  }
  if (projectConversations.body?.pagination?.limit !== 30 || projectConversations.body?.pagination?.offset !== 0) {
    errors.push('project conversations_v2 did not preserve official pagination');
  }

  return {
    scenario,
    ok: errors.length === 0,
    projectId,
    conversationId: conversationIdValue,
    fanoutChecked: fanoutPaths.length,
    eventTypes,
    errors,
  };
}

async function verifyProjectsLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'projects_lifecycle';
  const errors = [];
  const activeProjectsPath = `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false`;
  const archivedProjectsPath = `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true`;
  const starredProjectsPath = `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=30&starred=true`;
  const countsPath = `/api/organizations/${organizationId}/projects/count`;
  const starterProjectPath = `/api/organizations/${organizationId}/starter_project`;
  const createProjectPath = `/api/organizations/${organizationId}/projects`;

  const invalidOrg = await getJson(
    `${baseUrl}/api/organizations/not-a-uuid/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=false`,
  );
  if (invalidOrg.status !== 404) errors.push('invalid organization id did not reject projects_v2');

  const [activeBefore, archivedBefore, starredBefore, countsBefore, starterBeforeCreate] = await Promise.all([
    getJson(`${baseUrl}${activeProjectsPath}`),
    getJson(`${baseUrl}${archivedProjectsPath}`),
    getJson(`${baseUrl}${starredProjectsPath}`),
    getJson(`${baseUrl}${countsPath}`),
    getJson(`${baseUrl}${starterProjectPath}`),
  ]);
  if (activeBefore.status !== 200 || !Array.isArray(activeBefore.body?.data)) errors.push('active projects_v2 did not return official data array');
  if (activeBefore.body?.pagination?.limit !== 30 || activeBefore.body?.pagination?.offset !== 0) {
    errors.push('active projects_v2 did not preserve official pagination');
  }
  if (activeBefore.body?.data?.some((project) => !project.uuid || Object.prototype.hasOwnProperty.call(project, 'id'))) {
    errors.push('active projects_v2 leaked retired local project ids');
  }
  if (archivedBefore.status !== 200 || !Array.isArray(archivedBefore.body?.data)) errors.push('archived projects_v2 did not return official data array');
  if (starredBefore.status !== 200 || !Array.isArray(starredBefore.body)) errors.push('legacy starred projects did not return official array');
  if (countsBefore.status !== 200 || typeof countsBefore.body?.count !== 'number') {
    errors.push('projects count did not return official count');
  }
  if (starterBeforeCreate.status !== 200) errors.push(`starter_project returned ${starterBeforeCreate.status}`);

  const malformedCreate = await postJson(`${baseUrl}${createProjectPath}`, { name: 42 });
  if (malformedCreate.status !== 400 || !JSON.stringify(malformedCreate.body).includes('name must be a string')) {
    errors.push('project create did not reject malformed name');
  }

  const unsupportedCreate = await postJson(`${baseUrl}${createProjectPath}`, { name: 'Bad alias', unsupported_field: 'retired' });
  if (unsupportedCreate.status !== 400 || !JSON.stringify(unsupportedCreate.body).includes('project mutation field is not supported')) {
    errors.push('project create did not reject unsupported local alias field');
  }

  const createRequest = projectMutationRequestBody(
    {
      name: 'Controlled contract project',
      description: 'Controlled project lifecycle contract.',
      custom_instructions: 'Use local controlled evidence only.',
      is_private: true,
    },
    ['name'],
  );
  const created = await postJson(`${baseUrl}${createProjectPath}`, createRequest);
  const projectId = created.body?.uuid;
  if (created.status !== 201 || !projectId) errors.push(`project create returned ${created.status}`);
  if (created.body?.prompt_template !== createRequest.custom_instructions) errors.push('project create did not preserve prompt_template');
  if (created.body?.is_private !== true) errors.push('project create did not preserve official is_private=true');
  if (!Array.isArray(created.body?.permissions) || !created.body.permissions.includes(officialProjectPermission.settingsEdit)) {
    errors.push('project create did not return official permissions');
  }

  if (!projectId) {
    return { scenario, ok: false, errors };
  }

  const projectPath = `/api/organizations/${organizationId}/projects/${encodeURIComponent(projectId)}`;
  const createFanout = await readProjectsFanout(baseUrl, projectsCreateFanoutPaths({
    projectId,
    projectPath,
    starredProjectsPath,
    activeProjectsPath,
    archivedProjectsPath,
    countsPath,
    starterProjectPath,
  }));
  createFanout.forEach((response, index) => {
    if (response.status !== 200 && response.status !== 202) errors.push(`project create official fan-out ${index} returned ${response.status}`);
  });

  const fanoutPaths = projectsLifecycleFanoutPaths(projectPath);
  const fanout = await Promise.all(fanoutPaths.map((item) => getJson(`${baseUrl}${item.path}`)));
  fanout.forEach((response, index) => {
    if (response.status !== 200) errors.push(`project lifecycle fan-out ${fanoutPaths[index].id} returned ${response.status}`);
  });
  if (fanout[0].body?.uuid !== projectId) errors.push('project detail did not preserve created project uuid');
  if (fanout[0].body?.prompt_template !== createRequest.custom_instructions) errors.push('project detail did not preserve prompt_template');
  if (fanout[0].body?.project || fanout[0].body?.knowledge || fanout[0].body?.conversations) {
    errors.push('project detail leaked retired local bundle fields');
  }
  if (!Array.isArray(fanout[0].body?.permissions) || !fanout[0].body.permissions.includes(officialProjectPermission.knowledgeEdit)) {
    errors.push('project detail did not include official permission strings');
  }
  if (!Array.isArray(fanout[1].body) || fanout[1].body[0]?.account?.uuid === undefined || fanout[1].body[0]?.role !== 'user') {
    errors.push('project accounts did not return official account-role array');
  }
  if (!Array.isArray(fanout[2].body?.permissions) || !fanout[2].body.permissions.includes('chat_project:chat:create')) {
    errors.push('project permissions did not return official permission strings');
  }
  if (!Array.isArray(fanout[3].body?.group_assignments)) {
    errors.push('project roles did not return official group_assignments array');
  }
  if (!Array.isArray(fanout[4].body?.groups)) {
    errors.push('grantable share groups did not return official groups array');
  }
  if (
    typeof fanout[5].body?.knowledge_size !== 'number' ||
    typeof fanout[5].body?.max_knowledge_size !== 'number' ||
    fanout[5].body?.use_project_knowledge_search !== true
  ) {
    errors.push('project kb stats did not preserve stats shape');
  }
  if (!Array.isArray(fanout[6].body?.data) || typeof fanout[6].body?.pagination?.has_more !== 'boolean') {
    errors.push('project conversations_v2 did not return official data/pagination shape');
  }
  for (const retiredKey of ['conversations', 'limit', 'offset', 'total', 'hasMore']) {
    if (Object.prototype.hasOwnProperty.call(fanout[6].body ?? {}, retiredKey)) {
      errors.push(`project conversations_v2 leaked retired local ${retiredKey} field`);
    }
  }
  if (!Array.isArray(fanout[7].body)) errors.push('project docs did not return docs array');
  if (!Array.isArray(fanout[8].body)) errors.push('project syncs did not return syncs array');
  if (!Array.isArray(fanout[9].body)) errors.push('project files did not return files array');
  if (fanout[10].body?.status !== 'idle') errors.push('project sync did not return idle status');
  if (!Array.isArray(fanout[11].body?.knowledge)) errors.push('project knowledge did not return knowledge array');
  if (
    !Array.isArray(fanout[12].body) ||
    Object.prototype.hasOwnProperty.call(fanout[12].body ?? {}, 'shares') ||
    Object.prototype.hasOwnProperty.call(fanout[12].body ?? {}, 'has_more')
  ) {
    errors.push('project organization shares fan-out did not return official array shape');
  }

  const syncsPath = `${projectPath}/syncs`;
  const invalidSyncCreate = await postJson(`${baseUrl}${syncsPath}`, {
    sync_source_type: 'github',
    sync_source_config: { repo: 'anthropic/claude-web-parity' },
    unsupported_field: 'retired',
  });
  if (invalidSyncCreate.status !== 400 || !JSON.stringify(invalidSyncCreate.body).includes('project sync field is not supported')) {
    errors.push('project sync create did not reject unknown fields');
  }

  const unsupportedSyncType = await postJson(`${baseUrl}${syncsPath}`, {
    sync_source_type: 'dropbox',
    sync_source_config: { uri: 'dropbox://controlled-folder' },
  });
  if (unsupportedSyncType.status !== 400 || !JSON.stringify(unsupportedSyncType.body).includes('sync_source_type is not supported')) {
    errors.push('project sync create did not reject unsupported sync_source_type');
  }

  const syncCreateRequest = projectGitHubSyncCreateRequestBody({
    uri: 'https://github.com/anthropic/claude-web-parity/tree/main/docs',
    repo: 'anthropic/claude-web-parity',
    branch: 'main',
    path: 'docs',
  });
  const syncCreate = await postJson(`${baseUrl}${syncsPath}`, syncCreateRequest);
  const syncSourceId = syncCreate.body?.uuid;
  if (syncCreate.status !== 201 || !syncSourceId) errors.push(`project sync create returned ${syncCreate.status}`);
  if (
    syncCreate.body?.type !== 'github' ||
    syncCreate.body?.config?.uri !== syncCreateRequest.sync_source_config.uri ||
    syncCreate.body?.config?.repo !== syncCreateRequest.sync_source_config.repo ||
    syncCreate.body?.config?.branch !== syncCreateRequest.sync_source_config.branch ||
    syncCreate.body?.config?.path !== syncCreateRequest.sync_source_config.path ||
    syncCreate.body?.status?.state !== 'ready' ||
    typeof syncCreate.body?.status?.current_size_bytes !== 'number' ||
    Object.prototype.hasOwnProperty.call(syncCreate.body ?? {}, 'sync_source_type') ||
    Object.prototype.hasOwnProperty.call(syncCreate.body ?? {}, 'sync_source_config') ||
    Object.prototype.hasOwnProperty.call(syncCreate.body ?? {}, 'projectId')
  ) {
    errors.push('project sync create did not return official sync source shape');
  }

  const syncsAfterCreate = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  if (!Array.isArray(syncsAfterCreate.body) || !syncsAfterCreate.body.some((item) => item.uuid === syncSourceId)) {
    errors.push('project syncs list did not include created sync source');
  }

  const syncUpdate = await putJson(
    `${baseUrl}${syncsPath}`,
    projectSyncUpdateRequestBody({
      uuid: syncSourceId,
      sync_source_config: {
        repo: 'anthropic/claude-web-parity',
        branch: 'main',
        path: 'src',
      },
    }),
  );
  if (syncUpdate.status !== 200 || syncUpdate.body?.uuid !== syncSourceId || syncUpdate.body?.config?.path !== 'src') {
    errors.push('project sync update did not preserve official uuid/config shape');
  }

  const unsupportedSyncStatus = await putJson(`${baseUrl}${syncsPath}`, {
    uuid: syncSourceId,
    status: {
      state: 'paused',
    },
  });
  if (unsupportedSyncStatus.status !== 400 || !JSON.stringify(unsupportedSyncStatus.body).includes('status.state is not supported')) {
    errors.push('project sync update did not reject unsupported status.state');
  }

  const syncDelete = await deleteJson(`${baseUrl}${syncsPath}/${encodeURIComponent(syncSourceId)}`);
  if (syncDelete.status !== 200) errors.push(`project sync delete returned ${syncDelete.status}`);
  const syncsAfterDelete = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  if (Array.isArray(syncsAfterDelete.body) && syncsAfterDelete.body.some((item) => item.uuid === syncSourceId)) {
    errors.push('project syncs list still included deleted sync source');
  }

  const syncCreateA = await postJson(
    `${baseUrl}${syncsPath}`,
    projectGDriveSyncCreateRequestBody({
      uri: 'gdrive://controlled-folder',
      title: 'Controlled Drive folder',
      provider: 'Google',
    }),
  );
  const syncCreateB = await postJson(
    `${baseUrl}${syncsPath}`,
    projectMcpResourceSyncCreateRequestBody({
      server_uuid: '00000000-0000-4000-8000-000000000099',
      resource: { uri: 'file://controlled/resource.md', name: 'Controlled MCP resource' },
    }),
  );
  const invalidSyncDeleteManyField = await postJson(`${baseUrl}${syncsPath}/delete_many`, {
    sync_source_uuids: [syncCreateA.body?.uuid].filter(Boolean),
    unsupported_field: 'retired',
  });
  if (
    invalidSyncDeleteManyField.status !== 400 ||
    !JSON.stringify(invalidSyncDeleteManyField.body).includes('project sync field is not supported')
  ) {
    errors.push('project sync delete_many did not reject unknown fields');
  }

  const invalidSyncDeleteManyShape = await postJson(`${baseUrl}${syncsPath}/delete_many`, {
    sync_source_uuids: syncCreateB.body?.uuid,
  });
  if (
    invalidSyncDeleteManyShape.status !== 400 ||
    !JSON.stringify(invalidSyncDeleteManyShape.body).includes('sync_source_uuids must be a string array')
  ) {
    errors.push('project sync delete_many did not reject non-array sync_source_uuids');
  }

  const syncDeleteManyRequest = projectSyncDeleteManyRequestBody({
    sync_source_uuids: [syncCreateA.body?.uuid, syncCreateB.body?.uuid].filter(Boolean),
  });
  const syncDeleteMany = await postJson(`${baseUrl}${syncsPath}/delete_many`, syncDeleteManyRequest);
  if (syncDeleteMany.status !== 200 || syncDeleteMany.body?.sync_source_uuids?.length !== syncDeleteManyRequest.sync_source_uuids.length) {
    errors.push('project sync delete_many did not return deleted sync_source_uuids');
  }
  const syncsAfterDeleteMany = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  if (
    Array.isArray(syncsAfterDeleteMany.body) &&
    syncsAfterDeleteMany.body.some((item) => syncDeleteManyRequest.sync_source_uuids.includes(item.uuid))
  ) {
    errors.push('project syncs list still included delete_many sync sources');
  }

  const invalidDocCreate = await postJson(`${baseUrl}${projectPath}/docs`, {
    file_name: 'Bad document',
    content: 'Controlled docs body.',
    localPreview: 'retired-field',
  });
  if (invalidDocCreate.status !== 400 || !JSON.stringify(invalidDocCreate.body).includes('project document field is not supported')) {
    errors.push('project docs create did not reject unknown fields');
  }

  const docCreateRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled official project doc',
    content: 'Controlled official docs endpoint content.',
  });
  const docCreate = await postJson(`${baseUrl}${projectPath}/docs`, docCreateRequest);
  const docId = docCreate.body?.uuid;
  if (docCreate.status !== 201 || !docId) errors.push(`project docs create returned ${docCreate.status}`);
  if (
    docCreate.body?.project_uuid !== projectId ||
    docCreate.body?.file_name !== docCreateRequest.file_name ||
    docCreate.body?.content !== docCreateRequest.content ||
    docCreate.body?.source_type !== 'text' ||
    Object.prototype.hasOwnProperty.call(docCreate.body ?? {}, 'preview')
  ) {
    errors.push('project docs create did not return official document shape');
  }
  if (docId) {
    const docDetail = await getJson(`${baseUrl}${projectPath}/docs/${encodeURIComponent(docId)}`);
    if (docDetail.status !== 200 || docDetail.body?.uuid !== docId || docDetail.body?.content !== docCreateRequest.content) {
      errors.push('project docs detail did not preserve official document content');
    }

    const docDelete = await deleteJson(`${baseUrl}${projectPath}/docs/${encodeURIComponent(docId)}`);
    if (docDelete.status !== 200) errors.push(`project docs delete returned ${docDelete.status}`);

    const docAfterDelete = await getJson(`${baseUrl}${projectPath}/docs/${encodeURIComponent(docId)}`);
    if (docAfterDelete.status !== 404) errors.push('project docs detail did not return 404 after delete');
  }

  const search = await getJson(
    `${baseUrl}/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=name&searchQuery=${encodeURIComponent('Controlled contract')}&is_archived=false`,
  );
  if (!search.body?.data?.some((project) => project.uuid === projectId)) errors.push('project search/sort did not include created official project');

  const invalidKnowledge = await postJson(`${baseUrl}${projectPath}/knowledge`, {
    title: 'Invalid source',
    sourceType: 'profile-store',
    contentText: 'controlled invalid knowledge',
  });
  if (invalidKnowledge.status !== 400 || !JSON.stringify(invalidKnowledge.body).includes('project knowledge source type is not supported')) {
    errors.push('project knowledge did not reject unsupported source type');
  }

  const unknownKnowledge = await postJson(`${baseUrl}${projectPath}/knowledge`, {
    title: 'Invalid local alias',
    sourceType: 'text',
    contentText: 'controlled invalid knowledge',
    unsupportedFieldProbe: true,
  });
  if (unknownKnowledge.status !== 400 || !JSON.stringify(unknownKnowledge.body).includes('project knowledge field is not supported')) {
    errors.push('project knowledge did not reject unknown fields');
  }

  const textKnowledgeRejected = await postJson(`${baseUrl}${projectPath}/knowledge`, {
    title: 'Retired text knowledge path',
    sourceType: 'text',
    contentText: 'Controlled project lifecycle note.',
  });
  if (
    textKnowledgeRejected.status !== 400 ||
    !JSON.stringify(textKnowledgeRejected.body).includes('project knowledge source type is not supported')
  ) {
    errors.push('project knowledge did not reject retired text source type');
  }

  const persistentDocRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled contract note',
    content: 'Controlled project lifecycle note.',
  });
  const persistentDocCreate = await postJson(`${baseUrl}${projectPath}/docs`, persistentDocRequest);
  const persistentDocId = persistentDocCreate.body?.uuid;
  if (persistentDocCreate.status !== 201 || !persistentDocId) errors.push(`project docs text create returned ${persistentDocCreate.status}`);
  if (persistentDocCreate.body?.project_uuid !== projectId) errors.push('project document did not preserve project_uuid');

  const docsAfterKnowledge = await getJson(`${baseUrl}${projectPath}/docs`);
  const createdDoc = Array.isArray(docsAfterKnowledge.body) ? docsAfterKnowledge.body.find((doc) => doc.uuid === persistentDocId) : undefined;
  if (!createdDoc || createdDoc.project_uuid !== projectId) {
    errors.push('project docs did not include created persistent document');
  }
  if (
    createdDoc &&
    (createdDoc.file_name !== 'Controlled contract note' ||
      createdDoc.content !== persistentDocRequest.content ||
      createdDoc.source_type !== 'text' ||
      typeof createdDoc.file_size !== 'number' ||
      Object.prototype.hasOwnProperty.call(createdDoc, 'preview'))
  ) {
    errors.push('project docs persistent document did not match official document shape');
  }
  const detailAfterKnowledge = await getJson(`${baseUrl}${projectPath}`);
  if (detailAfterKnowledge.body?.docs_count !== 1 || detailAfterKnowledge.body?.files_count !== 0) {
    errors.push('project detail counts did not reflect created document knowledge');
  }

  const fileKnowledgeRequest = projectKnowledgeCreateRequestBody({
    title: 'Controlled contract file.pdf',
    sourceType: 'file',
    mimeType: 'application/pdf',
    size: 32,
    contentBase64: Buffer.from('%PDF controlled project file').toString('base64'),
  });
  const fileKnowledgeCreate = await postJson(`${baseUrl}${projectPath}/knowledge`, fileKnowledgeRequest);
  const fileKnowledgeId = fileKnowledgeCreate.body?.knowledge?.id;
  if (fileKnowledgeCreate.status !== 201 || !fileKnowledgeId) errors.push(`project file knowledge create returned ${fileKnowledgeCreate.status}`);

  const filesAfterFileKnowledge = await getJson(`${baseUrl}${projectPath}/files`);
  const createdFile = Array.isArray(filesAfterFileKnowledge.body)
    ? filesAfterFileKnowledge.body.find((file) => file.uuid === fileKnowledgeId)
    : undefined;
  if (!createdFile) {
    errors.push('project files did not include created file knowledge');
  } else {
    const expectedKeys = [
      'success',
      'path',
      'sanitized_name',
      'file_kind',
      'file_uuid',
      'file_name',
      'created_at',
      'user_uuid',
      'size_bytes',
      'thumbnail_asset',
      'preview_asset',
      'document_asset',
      'uuid',
    ];
    const actualKeys = Object.keys(createdFile);
    if (expectedKeys.some((key) => !actualKeys.includes(key))) {
      errors.push('project files entry missed official file keys');
    }
    if (['project_uuid', 'file_size', 'source_type', 'preview'].some((key) => actualKeys.includes(key))) {
      errors.push('project files entry leaked retired local fields');
    }
    if (
      createdFile.success !== true ||
      createdFile.path !== null ||
      createdFile.sanitized_name !== null ||
      createdFile.file_kind !== 'document' ||
      createdFile.file_uuid !== fileKnowledgeId ||
      createdFile.file_name !== 'Controlled contract file.pdf' ||
      createdFile.user_uuid !== null ||
      createdFile.size_bytes !== null ||
      createdFile.preview_asset !== null ||
      createdFile.document_asset?.file_variant !== 'original' ||
      createdFile.thumbnail_asset?.file_variant !== 'thumbnail'
    ) {
      errors.push('project files entry did not match official file response shape');
    }
  }
  const detailAfterFileKnowledge = await getJson(`${baseUrl}${projectPath}`);
  if (detailAfterFileKnowledge.body?.docs_count !== 1 || detailAfterFileKnowledge.body?.files_count !== 1) {
    errors.push('project detail counts did not reflect created file knowledge');
  }

  const knowledgeDelete = await deleteJson(`${baseUrl}/api/organizations/${organizationId}/project_knowledge/${encodeURIComponent(fileKnowledgeId)}`);
  if (knowledgeDelete.status !== 200) errors.push(`project file knowledge delete returned ${knowledgeDelete.status}`);

  const filesAfterKnowledgeDelete = await getJson(`${baseUrl}${projectPath}/files`);
  if (Array.isArray(filesAfterKnowledgeDelete.body) && filesAfterKnowledgeDelete.body.some((file) => file.uuid === fileKnowledgeId)) {
    errors.push('project files still included deleted file knowledge');
  }

  const malformedUpdate = await putJson(`${baseUrl}${projectPath}`, { is_starred: 'yes' });
  if (malformedUpdate.status !== 400 || !JSON.stringify(malformedUpdate.body).includes('is_starred must be a boolean')) {
    errors.push('project update did not reject malformed is_starred');
  }

  const starUpdate = await putJson(`${baseUrl}${projectPath}`, projectMutationRequestBody({ is_starred: true }, ['is_starred']));
  if (starUpdate.status !== 202 || starUpdate.body?.is_starred !== true) errors.push('project star update did not persist official is_starred=true');

  const starredAfter = await getJson(`${baseUrl}${starredProjectsPath}`);
  if (!starredAfter.body?.some((project) => project.uuid === projectId && project.is_starred === true)) {
    errors.push('legacy starred projects did not include starred project official shape');
  }

  const updateRequest = projectMutationRequestBody(
    {
      name: 'Controlled contract project renamed',
      description: 'Updated controlled lifecycle contract.',
      custom_instructions: 'Updated controlled instructions.',
    },
    ['name'],
  );
  const detailUpdate = await putJson(`${baseUrl}${projectPath}`, updateRequest);
  if (detailUpdate.status !== 202) errors.push(`project detail update returned ${detailUpdate.status}`);
  if (detailUpdate.body?.name !== updateRequest.name || detailUpdate.body?.prompt_template !== updateRequest.custom_instructions) {
    errors.push('project detail update did not preserve name/prompt_template');
  }

  const archiveUpdate = await putJson(
    `${baseUrl}${projectPath}`,
    projectMutationRequestBody({ is_archived: true, is_starred: true }, ['is_archived']),
  );
  if (archiveUpdate.status !== 202 || archiveUpdate.body?.archived_at === null || archiveUpdate.body?.archived_at === undefined) {
    errors.push('project archive update did not persist official archived_at');
  }
  const archiveFanout = await Promise.all(projectsArchiveFanoutPaths({ projectPath, starredProjectsPath }).map((item) => getJson(`${baseUrl}${item.path}`)));
  archiveFanout.forEach((response, index) => {
    if (response.status !== 200) errors.push(`project archive official fan-out ${index} returned ${response.status}`);
  });

  const archivedAfter = await getJson(`${baseUrl}${archivedProjectsPath}`);
  if (!archivedAfter.body?.data?.some((project) => project.uuid === projectId && project.archived_at)) {
    errors.push('archived projects_v2 did not include archived project');
  }

  const unarchiveUpdate = await putJson(`${baseUrl}${projectPath}`, projectMutationRequestBody({ is_archived: false }, ['is_archived']));
  if (unarchiveUpdate.status !== 202) errors.push(`project unarchive returned ${unarchiveUpdate.status}`);
  if (unarchiveUpdate.body?.archived_at !== null || unarchiveUpdate.body?.archiver !== null) {
    errors.push('project unarchive did not clear official archive metadata');
  }
  const unarchiveFanout = await Promise.all(projectsUnarchiveFanoutPaths({ projectPath, starredProjectsPath }).map((item) => getJson(`${baseUrl}${item.path}`)));
  unarchiveFanout.forEach((response, index) => {
    if (response.status !== 200) errors.push(`project unarchive official fan-out ${index} returned ${response.status}`);
  });

  const activeAfterUnarchive = await getJson(`${baseUrl}${activeProjectsPath}`);
  if (!activeAfterUnarchive.body?.data?.some((project) => project.uuid === projectId && project.archived_at === null)) {
    errors.push('active projects_v2 did not include unarchived project');
  }

  const archivedAfterUnarchive = await getJson(`${baseUrl}${archivedProjectsPath}`);
  if (archivedAfterUnarchive.body?.data?.some((project) => project.uuid === projectId)) {
    errors.push('archived projects_v2 still included unarchived project');
  }

  const deleteProject = await deleteJson(`${baseUrl}${projectPath}`);
  if (deleteProject.status !== 204) errors.push(`project delete returned ${deleteProject.status}`);
  const deleteFanout = await Promise.all(
    projectsDeleteFanoutPaths({
      projectPath,
      starredProjectsPath,
      activeProjectsPath,
      archivedProjectsPath,
      countsPath,
    }).map((item) => getJson(`${baseUrl}${item.path}`)),
  );
  deleteFanout.forEach((response, index) => {
    if (![200, 404].includes(response.status)) errors.push(`project delete official fan-out ${index} returned ${response.status}`);
  });

  const detailAfterDelete = await getJson(`${baseUrl}${projectPath}`);
  if (detailAfterDelete.status !== 404) errors.push('project detail did not return 404 after delete');

  const knowledgeAfterDelete = await getJson(`${baseUrl}${projectPath}/knowledge`);
  if (knowledgeAfterDelete.status !== 404) errors.push('project knowledge did not return 404 after project delete');

  return {
    scenario,
    ok: errors.length === 0,
    projectId,
    fanoutChecked: fanoutPaths.length,
    documentId: persistentDocId,
    fileKnowledgeId,
    archivedProjectCount: archivedAfter.body?.data?.length,
    errors,
  };
}

function projectsLifecycleFanoutPaths(projectPath) {
  return [
    { id: 'detail', path: projectPath },
    { id: 'accounts', path: `${projectPath}/accounts` },
    { id: 'permissions', path: `${projectPath}/permissions` },
    { id: 'roles', path: `${projectPath}/roles` },
    { id: 'grantable_share_groups', path: `/api/organizations/${organizationId}/grantable_share_groups` },
    { id: 'kb_stats', path: `${projectPath}/kb/stats` },
    { id: 'conversations_v2', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'docs', path: `${projectPath}/docs` },
    { id: 'syncs', path: `${projectPath}/syncs?calculate_size=false` },
    { id: 'files', path: `${projectPath}/files` },
    { id: 'sync', path: `${projectPath}/sync` },
    { id: 'knowledge', path: `${projectPath}/knowledge` },
    { id: 'organization_shares', path: `/api/organizations/${organizationId}/shares` },
  ];
}

function projectsCreateFanoutPaths({
  projectId,
  projectPath,
  starredProjectsPath,
  activeProjectsPath,
  archivedProjectsPath,
  countsPath,
  starterProjectPath,
}) {
  return [
    { id: 'starred_projects', path: starredProjectsPath },
    { id: 'archived_projects', path: archivedProjectsPath },
    { id: 'active_projects', path: activeProjectsPath },
    { id: 'project_counts', path: countsPath },
    { id: 'starter_project', path: starterProjectPath },
    { id: 'project_detail', path: projectPath },
    { id: 'project_accounts', path: `${projectPath}/accounts` },
    { id: 'project_permissions', path: `${projectPath}/permissions` },
    { id: 'project_kb_stats', path: `${projectPath}/kb/stats` },
    { id: 'project_detail_repeat', path: projectPath },
    ...projectsIndexRefreshFanoutPaths(),
    { id: 'project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'project_docs', path: `${projectPath}/docs` },
    { id: 'project_syncs', path: `${projectPath}/syncs?calculate_size=false` },
    { id: 'project_files', path: `${projectPath}/files` },
    { id: 'project_sync_post', method: 'POST', path: `${projectPath}/sync`, body: projectSyncTriggerRequestBody({ projectUuid: projectId }) },
  ];
}

function projectsArchiveFanoutPaths({ projectPath, starredProjectsPath }) {
  return [
    { id: 'starred_projects', path: starredProjectsPath },
    ...projectsIndexRefreshFanoutPaths(),
    { id: 'project_detail', path: projectPath },
    { id: 'project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'project_accounts', path: `${projectPath}/accounts` },
  ];
}

function projectsUnarchiveFanoutPaths({ projectPath, starredProjectsPath }) {
  return [
    { id: 'starred_projects', path: starredProjectsPath },
    { id: 'project_detail', path: projectPath },
    { id: 'project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'project_accounts', path: `${projectPath}/accounts` },
    ...projectsIndexRefreshFanoutPaths(),
  ];
}

function projectsDeleteFanoutPaths({
  projectPath,
  starredProjectsPath,
  activeProjectsPath,
  archivedProjectsPath,
  countsPath,
}) {
  return [
    { id: 'starred_projects', path: starredProjectsPath },
    ...projectsIndexRefreshFanoutPaths(),
    { id: 'archived_projects', path: archivedProjectsPath },
    { id: 'active_projects', path: activeProjectsPath },
    { id: 'project_counts', path: countsPath },
    { id: 'project_detail', path: projectPath },
    { id: 'project_accounts', path: `${projectPath}/accounts` },
    { id: 'active_projects_next_page', path: activeProjectsPath.replace('offset=0', 'offset=30') },
  ];
}

function projectsIndexRefreshFanoutPaths() {
  return [
    { id: 'creator_projects', path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_creator` },
    { id: 'non_creator_projects', path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_not_creator` },
    { id: 'projects_v2_limit_one', path: `/api/organizations/${organizationId}/projects_v2?limit=1&offset=0` },
  ];
}

async function readProjectsFanout(baseUrl, paths) {
  return Promise.all(paths.map((item) => {
    if (item.method === 'POST') {
      return postJson(`${baseUrl}${item.path}`, item.body);
    }

    return getJson(`${baseUrl}${item.path}`);
  }));
}

async function verifySettingsPrivacyLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'settings_privacy_lifecycle';
  const errors = [];
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const actionPath = `/api/organizations/${organizationId}/settings/actions`;
  const exportPath = `/api/organizations/${organizationId}/settings/export`;

  const fanoutPaths = [
    syncSettingsPath,
    '/api/account_profile',
    `/api/organizations/${organizationId}/memory/settings`,
    `/api/organizations/${organizationId}/kyc_status`,
    `/api/organizations/${organizationId}/shared_chats?include_revoked=true`,
  ];
  const fanout = await Promise.all([
    ...fanoutPaths.map((pathName) => getJson(`${baseUrl}${pathName}`)),
    postJson(`${baseUrl}/api/auth/token_bakeoff`),
    postJson(`${baseUrl}/api/organizations/${organizationId}/notification/channels`, notificationChannelsRequestBody()),
  ]);
  fanout.forEach((response, index) => {
    if (![200, 204].includes(response.status)) errors.push(`privacy fan-out ${index} returned ${response.status}`);
  });

  const syncBefore = fanout[0].body;
  if (!Array.isArray(syncBefore)) errors.push('sync settings did not return integration array');
  if (Array.isArray(syncBefore) && !syncBefore.some((item) => item.type === 'github')) {
    errors.push('sync settings did not include github integration state');
  }

  const malformedUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      data_training_enabled: 'yes',
    },
  });
  if (malformedUpdate.status !== 400 || !JSON.stringify(malformedUpdate.body).includes('data_training_enabled must be a boolean')) {
    errors.push('privacy settings update did not reject malformed data_training_enabled');
  }

  const unknownUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      privacyCompatibilityAlias: true,
    },
  });
  if (unknownUpdate.status !== 400 || !JSON.stringify(unknownUpdate.body).includes('settings field is not supported')) {
    errors.push('privacy settings update did not reject unknown field');
  }

  const malformedRetentionUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      data_retention_days: -1,
    },
  });
  if (
    malformedRetentionUpdate.status !== 400 ||
    !JSON.stringify(malformedRetentionUpdate.body).includes('data_retention_days must be a positive number')
  ) {
    errors.push('privacy settings update did not reject malformed data_retention_days');
  }

  const updateRequest = settingsUpdateRequestBody({
    settings: {
      data_training_enabled: true,
      location_metadata_enabled: true,
      data_retention_days: 14,
    },
  });
  const update = await putJson(`${baseUrl}${syncSettingsPath}`, updateRequest);
  if (update.status !== 200) errors.push(`privacy settings update returned ${update.status}`);
  if (update.body?.settings?.data_training_enabled !== true) errors.push('privacy settings update did not enable data training');
  if (update.body?.settings?.location_metadata_enabled !== true) errors.push('privacy settings update did not enable location metadata');
  if (update.body?.settings?.data_retention_days !== 14) errors.push('privacy settings update did not preserve data retention days');

  const memoryUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        memory_enabled: true,
        chat_search_enabled: false,
      },
    }),
  );
  if (memoryUpdate.status !== 200) errors.push(`privacy memory settings update returned ${memoryUpdate.status}`);
  if (memoryUpdate.body?.settings?.memory_enabled !== true) errors.push('privacy memory update did not enable memory');
  if (memoryUpdate.body?.settings?.chat_search_enabled !== false) errors.push('privacy memory update did not preserve chat_search_enabled=false');

  const memorySettings = await getJson(`${baseUrl}/api/organizations/${organizationId}/memory/settings`);
  if (memorySettings.status !== 200) errors.push(`memory settings returned ${memorySettings.status}`);
  if (!Object.prototype.hasOwnProperty.call(memorySettings.body ?? {}, 'enabled_saffron_search')) {
    errors.push('memory settings did not include enabled_saffron_search');
  }
  if (memorySettings.body?.enabled_saffron !== true) errors.push('memory settings did not reflect memory_enabled=true');
  if (memorySettings.body?.enabled_saffron_search !== false) errors.push('memory settings did not reflect chat_search_enabled=false');
  if (memorySettings.body?.memory_mode !== 'enabled') errors.push('memory settings did not reflect enabled memory_mode');

  const unknownNotificationChannelField = await postJson(`${baseUrl}/api/organizations/${organizationId}/notification/channels`, {
    unsupportedFieldProbe: true,
  });
  if (
    unknownNotificationChannelField.status !== 400 ||
    !JSON.stringify(unknownNotificationChannelField.body).includes('notification channels field is not supported')
  ) {
    errors.push('notification channels did not reject unknown fields');
  }

  const sharedChatsBefore = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats?include_revoked=true`);
  if (sharedChatsBefore.status !== 200) errors.push(`shared chats list returned ${sharedChatsBefore.status}`);
  if (!Array.isArray(sharedChatsBefore.body?.sharedChats)) errors.push('shared chats list did not return sharedChats array');

  const sharedChatsAction = await postJson(`${baseUrl}${actionPath}`, settingsActionRequestBody('shared-chats'));
  checkSettingsActionResponse(errors, sharedChatsAction, 'shared-chats', 'shared-chats action');
  if (sharedChatsAction.body?.receipt?.metadata?.externalPublish !== false) errors.push('shared-chats action did not preserve safe externalPublish=false');

  const exportResponse = await getJson(`${baseUrl}${exportPath}`);
  const exportPayload = exportResponse.body?.export;
  if (exportResponse.status !== 200) errors.push(`settings export returned ${exportResponse.status}`);
  if (exportPayload?.source !== 'claude-web') errors.push('settings export did not preserve source');
  if (!exportPayload?.safety?.excludes?.some((item) => String(item).includes('cookies'))) {
    errors.push('settings export did not declare cookie exclusion');
  }
  if (exportPayload?.data?.settings?.dataTrainingEnabled !== true) errors.push('settings export did not include updated dataTrainingEnabled');
  if (exportPayload?.counts?.settingsActions !== 1) errors.push('settings export did not count shared-chats action receipt');

  const invalidAction = await postJson(`${baseUrl}${actionPath}`, settingsActionRequestBody('logout-official-session', { allowUnknown: true }));
  if (invalidAction.status !== 400 || !JSON.stringify(invalidAction.body).includes('Unknown settings action')) {
    errors.push('settings action did not reject unknown action');
  }

  return {
    scenario,
    ok: errors.length === 0,
    fanoutChecked: fanout.length,
    dataTrainingEnabled: update.body?.settings?.data_training_enabled,
    locationMetadataEnabled: update.body?.settings?.location_metadata_enabled,
    memoryEnabled: memorySettings.body?.enabled_saffron,
    chatSearchEnabled: memorySettings.body?.enabled_saffron_search,
    malformedRetentionStatus: malformedRetentionUpdate.status,
    exportCounts: exportPayload?.counts,
    errors,
  };
}

async function verifySharingLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'sharing_lifecycle';
  const errors = [];
  const conversationIdValue = conversationId(scenario);
  const completion = await postText(
    `${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/completion`,
    {
      ...completionBody('simple'),
      prompt: 'Controlled sharing lifecycle prompt.',
      create_conversation_params: {
        ...completionBody('simple').create_conversation_params,
        name: 'sharing lifecycle',
      },
    },
  );
  const completionEvents = parseSse(completion.text);

  if (completion.status !== 200) errors.push(`sharing seed completion returned ${completion.status}`);
  if (!completionEvents.some((event) => event.type === 'message_stop')) errors.push('sharing seed completion did not finish');

  const conversationUpdatePath = `/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}`;
  const emptyConversationUpdate = await patchJson(`${baseUrl}${conversationUpdatePath}`, {});
  if (emptyConversationUpdate.status !== 400 || !JSON.stringify(emptyConversationUpdate.body).includes('conversation update is empty')) {
    errors.push('conversation update did not reject empty body');
  }

  const unknownConversationUpdate = await patchJson(`${baseUrl}${conversationUpdatePath}`, { unsupportedFieldProbe: true });
  if (
    unknownConversationUpdate.status !== 400 ||
    !JSON.stringify(unknownConversationUpdate.body).includes('conversation update field is not supported')
  ) {
    errors.push('conversation update did not reject unknown fields');
  }

  const malformedConversationUpdate = await patchJson(
    `${baseUrl}${conversationUpdatePath}`,
    conversationUpdateRequestBody({ archived: 'yes' }),
  );
  if (
    malformedConversationUpdate.status !== 400 ||
    !JSON.stringify(malformedConversationUpdate.body).includes('conversation archived must be a boolean')
  ) {
    errors.push('conversation update did not reject malformed archived flag');
  }

  const conversationUpdate = await patchJson(
    `${baseUrl}${conversationUpdatePath}`,
    conversationUpdateRequestBody({
      title: 'Controlled sharing lifecycle renamed',
      starred: true,
    }),
  );
  if (conversationUpdate.status !== 200) errors.push(`conversation update returned ${conversationUpdate.status}`);
  if (conversationUpdate.body?.conversation?.title !== 'Controlled sharing lifecycle renamed') {
    errors.push('conversation update did not preserve updated title');
  }
  if (conversationUpdate.body?.conversation?.starred !== true) errors.push('conversation update did not preserve starred=true');

  const share = await postJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/${conversationIdValue}/share`);
  const sharedChat = share.body?.sharedChat;
  if (share.status !== 201) errors.push(`share create returned ${share.status}`);
  if (!sharedChat?.id || sharedChat?.conversationId !== conversationIdValue) errors.push('share create did not return shared chat for conversation');
  if (!String(sharedChat?.url ?? '').startsWith('/share/')) errors.push('share create did not return /share url');

  const missingShare = await postJson(`${baseUrl}/api/organizations/${organizationId}/chat_conversations/missing-conversation/share`);
  if (missingShare.status !== 404) errors.push('missing conversation share did not return 404');

  const listActive = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats`);
  if (listActive.status !== 200) errors.push(`active shared chats returned ${listActive.status}`);
  if (!listActive.body?.sharedChats?.some((item) => item.id === sharedChat?.id && !item.revokedAt)) {
    errors.push('active shared chats did not include new share');
  }

  const listSearch = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats?searchQuery=${encodeURIComponent('sharing')}`);
  if (listSearch.status !== 200) errors.push(`shared chats search returned ${listSearch.status}`);
  if (!listSearch.body?.sharedChats?.some((item) => item.id === sharedChat?.id)) {
    errors.push('shared chats search did not find controlled share');
  }

  const sharedDetail = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats/${encodeURIComponent(sharedChat?.id ?? 'missing')}`);
  if (sharedDetail.status !== 200) errors.push(`shared chat detail returned ${sharedDetail.status}`);
  if (sharedDetail.body?.sharedChat?.id !== sharedChat?.id) errors.push('shared chat detail did not preserve id');

  const publicDetail = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`);
  if (publicDetail.status !== 200) errors.push(`public shared conversation returned ${publicDetail.status}`);
  if (publicDetail.body?.conversation?.id !== conversationIdValue) errors.push('public shared conversation did not return source conversation');
  if (!publicDetail.body?.conversation?.messages?.some((message) => message.role === 'assistant')) {
    errors.push('public shared conversation did not include assistant message');
  }

  const revoke = await deleteJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats/${encodeURIComponent(sharedChat?.id ?? 'missing')}`);
  if (revoke.status !== 200) errors.push(`shared chat revoke returned ${revoke.status}`);
  if (!revoke.body?.sharedChat?.revokedAt) errors.push('shared chat revoke did not set revokedAt');

  const publicAfterRevoke = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats/${encodeURIComponent(sharedChat?.id ?? 'missing')}/conversation`);
  if (publicAfterRevoke.status !== 410) errors.push(`revoked public shared conversation returned ${publicAfterRevoke.status}`);

  const listAfterRevoke = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats`);
  if (listAfterRevoke.body?.sharedChats?.some((item) => item.id === sharedChat?.id)) {
    errors.push('active shared chats still included revoked link');
  }

  const listIncludeRevoked = await getJson(`${baseUrl}/api/organizations/${organizationId}/shared_chats?include_revoked=true`);
  if (!listIncludeRevoked.body?.sharedChats?.some((item) => item.id === sharedChat?.id && item.revokedAt)) {
    errors.push('include_revoked shared chats did not include revoked link');
  }

  return {
    scenario,
    ok: errors.length === 0,
    conversationId: conversationIdValue,
    sharedChatId: sharedChat?.id,
    completionEventTypes: completionEvents.map((event) => event.type),
    errors,
  };
}

async function verifySettingsGeneralAccountLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'settings_general_account_lifecycle';
  const errors = [];
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const fanout = [
    ['memory_settings', `/api/organizations/${organizationId}/memory/settings`],
    ['kyc_status', `/api/organizations/${organizationId}/kyc_status`],
    ['account_profile', '/api/account_profile'],
    ['raven_eligible', '/api/account/raven_eligible'],
    ['organizations_discoverable', '/api/organizations/discoverable'],
    ['organization_root', `/api/organizations/${organizationId}`],
    ['pending_domain_claim', `/api/organizations/${organizationId}/pending_domain_claim`],
    ['notification_preferences', `/api/organizations/${organizationId}/notification/preferences`],
    ['account_deletion_allowed', '/api/account/deletion-allowed'],
    ['active_sessions', '/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai'],
    ['account_invites', `/api/accounts/${organizationId}/invites`],
    ['cowork_settings', `/api/organizations/${organizationId}/cowork_settings`],
  ];
  const observations = [];

  const tokenBakeoff = await postJson(`${baseUrl}/api/auth/token_bakeoff`);
  if (tokenBakeoff.status !== 204) errors.push(`token bakeoff returned ${tokenBakeoff.status}`);

  for (const [id, pathName] of fanout) {
    const response = await getJson(`${baseUrl}${pathName}`);
    observations.push({ id, path: pathName, ...response });
    if (response.status !== 200) errors.push(`${id} returned ${response.status}`);
  }

  const body = (id) => observations.find((item) => item.id === id)?.body;
  if (!hasOwn(body('memory_settings'), 'enabled_saffron_search')) {
    errors.push('memory settings did not include enabled_saffron_search');
  }
  if (body('kyc_status')?.status !== 'not_required') errors.push('kyc_status did not preserve not_required status');
  if (!isOfficialAccountProfilePayload(body('account_profile'))) errors.push('account profile did not preserve official preference shape');
  if (body('raven_eligible')?.eligible !== false) errors.push('raven eligibility did not preserve eligible=false');
  if (!Array.isArray(body('organizations_discoverable')?.organizations)) {
    errors.push('organizations discoverable did not include organizations array');
  }
  if (body('organization_root')?.id !== organizationId || body('organization_root')?.role !== 'owner') {
    errors.push('organization root did not include owner organization shape');
  }
  if (!hasOwn(body('pending_domain_claim'), 'pending_domain_claim')) {
    errors.push('pending domain claim did not include pending_domain_claim key');
  }
  if (!hasOwn(body('notification_preferences')?.preferences, 'notifications_enabled')) {
    errors.push('notification preferences did not include notifications_enabled');
  }
  if (body('account_deletion_allowed')?.allowed !== true) errors.push('account deletion allowed did not preserve allowed=true');
  if (!hasCurrentOfficialActiveSession(body('active_sessions'))) {
    errors.push('active sessions did not include current session');
  }
  if (!Array.isArray(body('account_invites'))) errors.push('account invites did not return array');
  if (body('cowork_settings')?.enabled !== false) errors.push('cowork settings did not preserve disabled state');

  const profileUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        display_name: 'Controlled profile user',
        full_name: 'Controlled profile user',
        preferred_name: 'Controlled',
        work_description: 'Protocol evidence',
        timezone: 'Asia/Shanghai',
      },
    }),
  );
  if (profileUpdate.status !== 200) errors.push(`profile settings update returned ${profileUpdate.status}`);
  if (profileUpdate.body?.settings?.display_name !== 'Controlled profile user') {
    errors.push('profile settings update did not preserve display_name');
  }

  const profileAfter = await getJson(`${baseUrl}/api/account_profile`);
  if (!isOfficialAccountProfilePayload(profileAfter.body)) {
    errors.push('account profile update did not preserve official preference shape');
  }
  if (profileAfter.body?.work_function !== 'Protocol evidence') {
    errors.push('account profile did not reflect updated work_function');
  }
  if (profileAfter.body?.conversation_preferences?.preferred_name !== 'Controlled') {
    errors.push('account profile did not reflect updated preferred_name preference');
  }

  const malformedPreferenceUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      theme: 'neon',
    },
  });
  if (
    malformedPreferenceUpdate.status !== 400 ||
    !JSON.stringify(malformedPreferenceUpdate.body).includes('theme is not supported')
  ) {
    errors.push('preference settings update did not reject malformed theme');
  }

  const unsupportedSettingsUpdateField = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      theme: 'dark',
    },
    credentialMetadata: 'retired-local-alias',
  });
  if (
    unsupportedSettingsUpdateField.status !== 400 ||
    !JSON.stringify(unsupportedSettingsUpdateField.body).includes('settings update field is not supported')
  ) {
    errors.push('settings update did not reject unsupported top-level request field');
  }

  const malformedModelUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        selected_model: 'unsupported-model-probe',
      },
    }),
  );
  if (
    malformedModelUpdate.status !== 400 ||
    !JSON.stringify(malformedModelUpdate.body).includes('selected_model is not supported')
  ) {
    errors.push('model settings update did not reject unknown selected_model');
  }

  const modelUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        selected_model: 'sonnet-4.8',
        effort: 'default',
      },
    }),
  );
  if (modelUpdate.status !== 200) errors.push(`model settings update returned ${modelUpdate.status}`);
  if (modelUpdate.body?.settings?.selected_model !== 'sonnet-4.8') {
    errors.push('model settings update did not preserve selected_model');
  }
  if (modelUpdate.body?.settings?.effort !== 'default') {
    errors.push('model settings update did not preserve effort');
  }

  const appStartAfterModelUpdate = await getJson(
    `${baseUrl}/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
  );
  const accountSettingsAfterModelUpdate = appStartAfterModelUpdate.body?.account?.settings;
  if (accountSettingsAfterModelUpdate?.selected_model !== 'sonnet-4.8') {
    errors.push('app_start account settings did not reflect updated selected_model');
  }
  if (accountSettingsAfterModelUpdate?.default_model !== 'sonnet-4.8') {
    errors.push('app_start account settings did not reflect updated default_model');
  }
  if (accountSettingsAfterModelUpdate?.effort !== 'default') {
    errors.push('app_start account settings did not reflect updated effort');
  }
  const selectedModelState = appStartAfterModelUpdate.body?.model_selector_state?.find((item) => item.model === 'sonnet-4.8');
  if (selectedModelState?.selection_source !== 'default') {
    errors.push('app_start model selector did not mark updated model as default');
  }

  const preferencesUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        theme: 'dark',
        chat_font: 'system-sans',
        color_theme: 'dark',
        density: 'compact',
        motion: 'reduced',
        language: 'English',
        spoken_language: 'English',
        voice_style: 'direct',
        voice_speed: 'faster',
      },
    }),
  );
  if (preferencesUpdate.status !== 200) errors.push(`preference settings update returned ${preferencesUpdate.status}`);
  if (preferencesUpdate.body?.settings?.theme !== 'dark') errors.push('preference settings update did not preserve theme');
  if (preferencesUpdate.body?.settings?.chat_font !== 'system-sans') errors.push('preference settings update did not preserve chat_font');
  if (preferencesUpdate.body?.settings?.motion !== 'reduced') errors.push('preference settings update did not preserve motion');
  if (preferencesUpdate.body?.settings?.voice_style !== 'direct') errors.push('preference settings update did not preserve voice_style');
  if (preferencesUpdate.body?.settings?.voice_speed !== 'faster') errors.push('preference settings update did not preserve voice_speed');

  const malformedNotificationUpdate = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      notifications_enabled: 'yes',
    },
  });
  if (
    malformedNotificationUpdate.status !== 400 ||
    !JSON.stringify(malformedNotificationUpdate.body).includes('notifications_enabled must be a boolean')
  ) {
    errors.push('notification settings update did not reject malformed notifications_enabled');
  }

  const notificationUpdate = await putJson(
    `${baseUrl}${syncSettingsPath}`,
    settingsUpdateRequestBody({
      settings: {
        notifications_enabled: true,
        response_completion_notifications: true,
        code_notifications: false,
        code_permission_notifications: true,
        code_email_notifications: true,
        dispatch_notifications: true,
      },
    }),
  );
  if (notificationUpdate.status !== 200) errors.push(`notification settings update returned ${notificationUpdate.status}`);
  if (notificationUpdate.body?.settings?.response_completion_notifications !== true) {
    errors.push('notification settings update did not preserve response_completion_notifications');
  }
  if (notificationUpdate.body?.settings?.code_notifications !== false) {
    errors.push('notification settings update did not preserve code_notifications=false');
  }

  const notificationPreferencesAfter = await getJson(`${baseUrl}/api/organizations/${organizationId}/notification/preferences`);
  if (notificationPreferencesAfter.body?.preferences?.notifications_enabled !== true) {
    errors.push('notification preferences did not reflect notifications_enabled=true');
  }
  if (notificationPreferencesAfter.body?.preferences?.code_notifications !== false) {
    errors.push('notification preferences did not reflect code_notifications=false');
  }

  const notificationChannels = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/notification/channels`,
    notificationChannelsRequestBody(),
  );
  if (notificationChannels.status !== 200 || !Array.isArray(notificationChannels.body?.channels)) {
    errors.push('notification channels did not return channels array');
  }

  const copyOrganizationId = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('copy-organization-id'),
  );
  checkSettingsActionResponse(errors, copyOrganizationId, 'copy-organization-id', 'copy organization id action');
  if (copyOrganizationId.body?.receipt?.metadata?.organizationId !== organizationId) {
    errors.push('copy organization id action did not preserve organization id metadata');
  }

  const logoutCurrentDevice = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('logout-current-device'),
  );
  checkSettingsActionResponse(errors, logoutCurrentDevice, 'logout-current-device', 'logout current device action');
  if (logoutCurrentDevice.body?.receipt?.metadata?.currentSessionRevoked !== false) {
    errors.push('logout current device action did not preserve currentSessionRevoked=false');
  }
  if (logoutCurrentDevice.body?.receipt?.metadata?.officialSessionTouched !== false) {
    errors.push('logout current device action touched an official session');
  }

  const logoutAllDevices = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('logout-all-devices'),
  );
  checkSettingsActionResponse(errors, logoutAllDevices, 'logout-all-devices', 'logout all devices action');

  const deleteAccount = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('delete-account'),
  );
  checkSettingsActionResponse(errors, deleteAccount, 'delete-account', 'delete account action');
  if (deleteAccount.body?.receipt?.status !== 'attention' || deleteAccount.body?.receipt?.metadata?.deleted !== false) {
    errors.push('delete account action did not preserve attention/deleted=false guard');
  }

  const invalidAction = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('remove-account-now', { allowUnknown: true }),
  );
  if (invalidAction.status !== 400) errors.push('invalid settings action did not return 400');

  const unsupportedActionField = await postJson(`${baseUrl}/api/organizations/${organizationId}/settings/actions`, {
    action: 'copy-organization-id',
    credentialMetadata: 'retired-local-alias',
  });
  if (unsupportedActionField.status !== 400 || !JSON.stringify(unsupportedActionField.body).includes('settings action field is not supported')) {
    errors.push('settings action did not reject unsupported request field');
  }

  return {
    scenario,
    ok: errors.length === 0,
    fanoutChecked: observations.length,
    profileDisplayName: profileUpdate.body?.settings?.display_name,
    settingsActionsChecked: 5,
    preferenceTheme: preferencesUpdate.body?.settings?.theme,
    notificationsEnabled: notificationPreferencesAfter.body?.preferences?.notifications_enabled,
    errors,
  };
}

async function verifySettingsBillingUsageLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'settings_billing_usage_lifecycle';
  const errors = [];
  const billingFanout = [
    ['organizations_discoverable', '/api/organizations/discoverable'],
    ['subscription_details', `/api/organizations/${organizationId}/subscription_details`],
    ['stripe_balance', `/api/stripe/${organizationId}/balance`],
    ['gift_purchase_eligibility', `/api/billing/${organizationId}/gift/purchase_eligibility`],
    ['current_user_access', `/api/bootstrap/${organizationId}/current_user_access`],
    ['marketplaces_account', `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`],
    ['marketplaces_default', `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`],
    ['paused_subscription_details', `/api/organizations/${organizationId}/paused_subscription_details`],
  ];
  const usageFanout = [
    ['overage_spend_limit', `/api/organizations/${organizationId}/overage_spend_limit`],
    ['subscription_cached', `/api/organizations/${organizationId}/subscription_details?cached=true`],
    ['overage_credit_grant', `/api/organizations/${organizationId}/overage_credit_grant`],
    ['prepaid_credits', `/api/organizations/${organizationId}/prepaid/credits`],
    ['payment_method', `/api/organizations/${organizationId}/payment_method`],
    ['usage', `/api/organizations/${organizationId}/usage`],
  ];
  const observations = [];

  for (const [id, pathName] of [...billingFanout, ...usageFanout]) {
    const response = await getJson(`${baseUrl}${pathName}`);
    observations.push({ id, path: pathName, ...response });
    if (response.status !== 200) errors.push(`${id} returned ${response.status}`);
  }

  const monthlyPricing = await postJson(
    `${baseUrl}/api/billing/${organizationId}/consumer_pricing`,
    consumerPricingRequestBody({ billingInterval: 'monthly' }),
  );
  if (monthlyPricing.status !== 200) errors.push(`monthly consumer pricing returned ${monthlyPricing.status}`);
  if (monthlyPricing.body?.currency !== 'USD' || monthlyPricing.body?.price !== 2000) {
    errors.push('monthly consumer pricing did not preserve USD monthly price');
  }

  const yearlyPricing = await postJson(
    `${baseUrl}/api/billing/${organizationId}/consumer_pricing`,
    consumerPricingRequestBody({ billingInterval: 'yearly' }),
  );
  if (yearlyPricing.status !== 200) errors.push(`yearly consumer pricing returned ${yearlyPricing.status}`);
  if (yearlyPricing.body?.price !== 20000) errors.push('yearly consumer pricing did not preserve yearly price');

  const malformedPricing = await postJson(
    `${baseUrl}/api/billing/${organizationId}/consumer_pricing`,
    consumerPricingRequestBody({ billingInterval: 'lifetime' }),
  );
  if (malformedPricing.status !== 400 || !JSON.stringify(malformedPricing.body).includes('billingInterval is not supported')) {
    errors.push('consumer pricing did not reject malformed billingInterval');
  }

  const unknownPricingField = await postJson(`${baseUrl}/api/billing/${organizationId}/consumer_pricing`, {
    billingInterval: 'monthly',
    unsupportedFieldProbe: true,
  });
  if (unknownPricingField.status !== 400 || !JSON.stringify(unknownPricingField.body).includes('consumer pricing field is not supported')) {
    errors.push('consumer pricing did not reject unknown fields');
  }

  const body = (id) => observations.find((item) => item.id === id)?.body;
  if (!Array.isArray(body('organizations_discoverable')?.organizations)) {
    errors.push('organizations discoverable did not include organizations array');
  }
  if (body('subscription_details')?.status !== 'active') errors.push('subscription details did not preserve active status');
  if (body('stripe_balance')?.balance !== 0) errors.push('stripe balance did not preserve zero balance');
  if (body('gift_purchase_eligibility')?.eligible !== false) errors.push('gift purchase eligibility did not preserve eligible=false');
  if (!body('current_user_access')?.features?.some((item) => item.feature === 'projects' && item.status === 'enabled')) {
    errors.push('current user access did not include projects enabled feature');
  }
  if (!Array.isArray(body('marketplaces_account')?.marketplaces)) errors.push('account marketplaces did not return marketplaces array');
  if (!Array.isArray(body('marketplaces_default')?.marketplaces)) errors.push('default marketplaces did not return marketplaces array');
  if (body('paused_subscription_details')?.plan_type !== 'free') errors.push('paused subscription did not preserve free plan type');
  if (body('overage_spend_limit') !== null) errors.push('overage spend limit did not preserve null response');
  if (body('overage_credit_grant')?.eligible !== false) errors.push('overage credit grant did not preserve eligible=false');
  if (body('prepaid_credits')?.amount !== 0) errors.push('prepaid credits did not preserve zero amount');
  if (body('payment_method') !== null) errors.push('payment method did not preserve null response');

  const usage = body('usage');
  if (!Array.isArray(usage?.limits) || usage.limits.length < 3) errors.push('usage did not include expected limit rows');
  if (!usage?.limits?.some((limit) => limit.group === 'five_hour' && limit.kind === 'session')) {
    errors.push('usage did not include five_hour session limit');
  }
  if (usage?.extra_usage?.is_enabled !== false) errors.push('usage did not preserve extra usage disabled');

  return {
    scenario,
    ok: errors.length === 0,
    fanoutChecked: observations.length,
    monthlyPrice: monthlyPricing.body?.price,
    yearlyPrice: yearlyPricing.body?.price,
    malformedPricingStatus: malformedPricing.status,
    usageLimitCount: usage?.limits?.length ?? 0,
    errors,
  };
}

async function verifySettingsCapabilitiesDeveloperLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'settings_capabilities_developer_lifecycle';
  const errors = [];
  const syncSettingsPath = `/api/organizations/${organizationId}/sync/settings`;
  const fanout = [
    ['memory_settings', `/api/organizations/${organizationId}/memory/settings`],
    ['memory', `/api/organizations/${organizationId}/memory`],
    ['mcp_bootstrap', `/api/organizations/${organizationId}/mcp/v2/bootstrap`],
    ['claude_code_oauth_tokens', `/api/oauth/organizations/${organizationId}/oauth_tokens?application_slug=claude-code`],
    ['claude_code_referral', `/api/organizations/${organizationId}/referral/eligibility?campaign=claude_code_guest_pass&source=claude_code`],
    ['claude_web_experience', `/api/organizations/${organizationId}/experiences/claude_web?locale=en-US`],
    ['raven_eligible', '/api/account/raven_eligible'],
  ];
  const observations = [];

  for (const [id, pathName] of fanout) {
    const response = await getJson(`${baseUrl}${pathName}`);
    observations.push({ id, path: pathName, ...response });
    if (response.status !== 200) errors.push(`${id} returned ${response.status}`);
  }

  const body = (id) => observations.find((item) => item.id === id)?.body;
  if (!hasOwn(body('memory_settings'), 'enabled_saffron_search')) {
    errors.push('memory settings did not include enabled_saffron_search');
  }
  if (typeof body('memory')?.memory !== 'string') errors.push('memory did not include memory string');
  if (!Object.prototype.hasOwnProperty.call(body('memory') ?? {}, 'updated_at')) errors.push('memory did not include updated_at');
  if (!Array.isArray(body('mcp_bootstrap')?.connectors)) errors.push('mcp bootstrap did not include connectors array');
  if (!Array.isArray(body('mcp_bootstrap')?.skills)) errors.push('mcp bootstrap did not include skills array');
  if (!Array.isArray(body('claude_code_oauth_tokens')?.tokens)) errors.push('claude code oauth tokens did not include tokens array');
  if (body('claude_code_referral')?.campaign !== 'claude_code_guest_pass') errors.push('referral eligibility did not preserve campaign');
  if (!hasEnabledExperience(body('claude_web_experience'), 'claude_web')) {
    errors.push('claude web experience did not preserve enabled claude_web payload');
  }
  if (!hasExperienceRules(body('claude_web_experience'))) {
    errors.push('claude web experience did not preserve official rules payload');
  }
  if (hasOwn(body('claude_web_experience'), 'locale')) {
    errors.push('claude web experience leaked retired top-level locale field');
  }
  if (!hasOfficialExperienceList(body('claude_web_experience'), 11)) {
    errors.push('claude web experience did not preserve official multi-item experience shape');
  }
  if (body('raven_eligible')?.eligible !== false) errors.push('raven eligibility did not preserve eligible=false');

  const malformedDomains = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      code_execution_allowed_domains: ['docs.example.com', 123],
    },
  });
  if (malformedDomains.status !== 400 || !JSON.stringify(malformedDomains.body).includes('code_execution_allowed_domains must be a non-empty string array')) {
    errors.push('capabilities settings update did not reject malformed code_execution_allowed_domains');
  }

  const malformedPolicy = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      browser_extension_default_policy: 'always',
    },
  });
  if (malformedPolicy.status !== 400 || !JSON.stringify(malformedPolicy.body).includes('browser_extension_default_policy is not supported')) {
    errors.push('experience settings update did not reject malformed browser_extension_default_policy');
  }

  const malformedAppearance = await putJson(`${baseUrl}${syncSettingsPath}`, {
    settings: {
      claude_code_appearance: 'neon',
    },
  });
  if (malformedAppearance.status !== 400 || !JSON.stringify(malformedAppearance.body).includes('claude_code_appearance is not supported')) {
    errors.push('developer settings update did not reject malformed claude_code_appearance');
  }

  const updateRequest = settingsUpdateRequestBody({
    settings: {
      memory_enabled: true,
      chat_search_enabled: true,
      tools_load_when_needed: true,
      connector_search_enabled: true,
      flagged_message_model_switching: true,
      artifacts_enabled: true,
      ai_powered_artifacts_enabled: true,
      inline_visualizations_enabled: true,
      package_managers_only: true,
      code_execution_allowed_domains: ['docs.example.com', 'registry.npmjs.org'],
      skill_customization_enabled: true,
      classify_session_states_enabled: true,
      claude_code_appearance: 'dark',
      code_font_family: 'JetBrains Mono',
      high_contrast_dark_theme_enabled: true,
      create_pull_requests_automatically: true,
      autofix_pull_requests_enabled: false,
      browser_extension_default_policy: 'ask',
    },
  });
  const update = await putJson(`${baseUrl}${syncSettingsPath}`, updateRequest);
  if (update.status !== 200) errors.push(`capabilities developer settings update returned ${update.status}`);
  if (update.body?.settings?.memory_enabled !== true) errors.push('capabilities update did not enable memory');
  if (update.body?.settings?.tools_load_when_needed !== true) errors.push('capabilities update did not enable tools_load_when_needed');
  if (!update.body?.settings?.code_execution_allowed_domains?.includes('registry.npmjs.org')) {
    errors.push('capabilities update did not preserve code execution domains');
  }
  if (update.body?.settings?.claude_code_appearance !== 'dark') errors.push('developer update did not preserve claude_code_appearance');
  if (update.body?.settings?.browser_extension_default_policy !== 'ask') {
    errors.push('experience update did not preserve browser_extension_default_policy');
  }

  const memoryAfter = await getJson(`${baseUrl}/api/organizations/${organizationId}/memory/settings`);
  if (memoryAfter.body?.enabled_saffron_search !== true) errors.push('memory settings did not reflect memory_enabled=true');

  const claudeCodeUserSettingsAfter = await getJson(`${baseUrl}/api/claude_code/organizations/${organizationId}/user_settings`);
  if (claudeCodeUserSettingsAfter.body?.content?.entries?.['ccd/dframe-starred-cowork-remote'] !== 'false') {
    errors.push('claude code user settings did not reflect dispatch_notifications=false');
  }

  const appStartAfter = await getJson(
    `${baseUrl}/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
  );
  if (appStartAfter.body?.features?.memory !== true) errors.push('app_start did not reflect memory feature enabled');
  if (appStartAfter.body?.features?.ai_powered_artifacts !== true) {
    errors.push('app_start did not reflect ai_powered_artifacts enabled');
  }
  if (appStartAfter.body?.account?.settings?.enabled_artifacts_attachments !== true) {
    errors.push('app_start account settings did not reflect artifacts enabled');
  }

  const memoryAction = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('memory-start-import'),
  );
  checkSettingsActionResponse(errors, memoryAction, 'memory-start-import', 'memory-start-import action');

  const tokenDeleteAction = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('claude-code-token-delete'),
  );
  checkSettingsActionResponse(errors, tokenDeleteAction, 'claude-code-token-delete', 'claude-code-token-delete action');

  const manageAction = await postJson(
    `${baseUrl}/api/organizations/${organizationId}/settings/actions`,
    settingsActionRequestBody('claude-code-manage'),
  );
  checkSettingsActionResponse(errors, manageAction, 'claude-code-manage', 'claude-code-manage action');

  return {
    scenario,
    ok: errors.length === 0,
    fanoutChecked: observations.length,
    settingsActionsChecked: 3,
    validationStatuses: [malformedDomains.status, malformedPolicy.status, malformedAppearance.status],
    errors,
  };
}

function hasEnabledExperience(payload, key) {
  return Array.isArray(payload?.experiences) && payload.experiences.some((experience) => experience?.key === key && experience.enabled === true);
}

function hasExperienceRules(payload) {
  return (
    payload?.rules &&
    typeof payload.rules === 'object' &&
    payload.rules.global &&
    typeof payload.rules.global === 'object' &&
    payload.rules.placements &&
    typeof payload.rules.placements === 'object'
  );
}

function hasOfficialExperienceList(payload, expectedCount) {
  return (
    Array.isArray(payload?.experiences) &&
    payload.experiences.length === expectedCount &&
    payload.experiences.every((item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.key === 'string' &&
      typeof item.exp_id === 'string' &&
      typeof item.placement_key === 'string' &&
      (item.template_key === null || typeof item.template_key === 'string') &&
      (item.variant_key === null || typeof item.variant_key === 'string') &&
      typeof item.enabled === 'boolean' &&
      item.config &&
      typeof item.config === 'object' &&
      item.config.platform &&
      typeof item.config.platform === 'object' &&
      (item.config.platform.allowed_paths === null || Array.isArray(item.config.platform.allowed_paths)) &&
      (item.content === null || (typeof item.content === 'object' && !Array.isArray(item.content))),
    )
  );
}

function isOfficialAccountProfilePayload(payload) {
  return (
    payload &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    !hasOwn(payload, 'account') &&
    hasOwn(payload, 'work_function') &&
    (payload.work_function === null || typeof payload.work_function === 'string') &&
    (payload.conversation_preferences === null ||
      (payload.conversation_preferences &&
        typeof payload.conversation_preferences === 'object' &&
        !Array.isArray(payload.conversation_preferences))) &&
    typeof payload.locale === 'string' &&
    Array.isArray(payload.onboarding_topics) &&
    hasOwn(payload, 'avatar') &&
    (payload.avatar === null || typeof payload.avatar === 'string') &&
    hasOwn(payload, 'pixel_avatar') &&
    (payload.pixel_avatar === null || typeof payload.pixel_avatar === 'string') &&
    hasOwn(payload, 'avatar_image_url') &&
    (payload.avatar_image_url === null || typeof payload.avatar_image_url === 'string')
  );
}

function hasCurrentOfficialActiveSession(payload) {
  return Array.isArray(payload?.data) && payload.data.some((session) => session?.is_current === true);
}

async function verifyStartupReloadLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const scenario = 'startup_reload_lifecycle';
  const errors = [];
  const fanoutPaths = startupReloadFanoutPaths();

  const invalidAppStart = await getJson(
    `${baseUrl}/edge-api/bootstrap/not-a-uuid/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
  );
  if (invalidAppStart.status !== 404) errors.push('invalid organization id did not reject startup app_start');

  const invalidOrganization = await getJson(`${baseUrl}/api/organizations/not-a-uuid`);
  if (invalidOrganization.status !== 404) errors.push('invalid organization id did not reject organization root');

  const health = await getJson(`${baseUrl}/health`);
  if (health.status !== 200) errors.push(`health returned ${health.status}`);
  if (health.body?.modelsMapped !== officialSelectableClaudeModelIds.length) {
    errors.push('health modelsMapped did not match selectable protocol model count');
  }

  const observations = [];
  for (const item of fanoutPaths) {
    const response = item.method === 'POST'
      ? await postJson(`${baseUrl}${item.path}`, item.body ?? {})
      : await getJson(`${baseUrl}${item.path}`);
    observations.push({ ...item, ...response });
    if (response.status !== 200) errors.push(`${item.id} returned ${response.status}`);
    if (credentialLikeResponseKey(response.body)) errors.push(`${item.id} response exposed credential-like key`);
  }

  const body = (id) => observations.find((item) => item.id === id)?.body;

  const appStart = body('app_start');
  if (appStart?.account?.memberships?.[0]?.organization?.uuid !== organizationId) {
    errors.push('app_start did not preserve organization membership uuid');
  }
  if (!Array.isArray(appStart?.model_selector_state) || !appStart.model_selector_state.length) {
    errors.push('app_start did not include model selector state');
  }
  const selectorModelIds = Array.isArray(appStart?.model_selector_state)
    ? appStart.model_selector_state.map((item) => item.model).sort()
    : [];
  if (JSON.stringify(selectorModelIds) !== JSON.stringify([...officialDisplayClaudeModelIds].sort())) {
    errors.push('app_start model selector state did not match protocol model ids');
  }
  const selectorConfigModelIds = appStart?.model_selector_config?.[0]?.models?.map((item) => item.model_id).sort() ?? [];
  if (JSON.stringify(selectorConfigModelIds) !== JSON.stringify([...officialDisplayClaudeModelIds].sort())) {
    errors.push('app_start model selector config did not match protocol model ids');
  }
  if (appStart?.default_model && !officialSelectableClaudeModelIdSet.has(appStart.default_model)) {
    errors.push('app_start default_model used unknown model id');
  }
  if (
    appStart?.features?.projects !== true ||
    appStart?.features?.artifacts !== true ||
    appStart?.features?.claude_code !== true ||
    appStart?.features?.design !== true
  ) {
    errors.push('app_start did not include enabled projects/artifacts/claude_code/design feature flags');
  }

  const syncSettings = body('sync_settings');
  if (!Array.isArray(syncSettings) || !syncSettings.some((item) => item.type === 'github')) {
    errors.push('sync settings did not include official integration array');
  }

  if (!hasCurrentOfficialActiveSession(body('active_sessions'))) {
    errors.push('active sessions did not include current session summary');
  }

  const accountProfile = body('account_profile');
  if (!isOfficialAccountProfilePayload(accountProfile)) {
    errors.push('account profile did not preserve official preference shape');
  }

  const organization = body('organization_root');
  if (organization?.id !== organizationId || organization?.role !== 'owner') {
    errors.push('organization root did not include owner organization shape');
  }

  const access = body('current_user_access');
  if (!access?.features?.some((item) => item.feature === 'projects' && item.status === 'enabled')) {
    errors.push('current user access did not include projects permission feature');
  }
  if (!access?.features?.some((item) => item.feature === 'claude_code' && item.status === 'enabled')) {
    errors.push('current user access did not include enabled claude_code feature');
  }
  if (!access?.features?.some((item) => item.feature === 'design' && item.status === 'enabled')) {
    errors.push('current user access did not include enabled design feature');
  }

  for (const id of ['conversations_starred', 'conversations_unstarred', 'conversations_archived']) {
    const conversations = body(id);
    const responseKeys = Object.keys(conversations ?? {}).sort();
    if (JSON.stringify(responseKeys) !== JSON.stringify(['data', 'has_more'])) {
      errors.push(`${id} did not return exact official data/has_more response shape`);
    }
    if (!Array.isArray(conversations?.data)) errors.push(`${id} did not return official data array`);
    if (typeof conversations?.has_more !== 'boolean') errors.push(`${id} did not return official has_more boolean`);
    for (const retiredKey of ['conversations', 'limit', 'offset', 'total', 'hasMore']) {
      if (Object.prototype.hasOwnProperty.call(conversations ?? {}, retiredKey)) {
        errors.push(`${id} leaked retired local ${retiredKey} field`);
      }
    }
  }

  for (const id of ['projects_active', 'projects_archived']) {
    const projects = body(id);
    if (!Array.isArray(projects?.data)) errors.push(`${id} did not return official data array`);
    if (projects?.pagination?.limit !== 30 || projects?.pagination?.offset !== 0) errors.push(`${id} did not preserve official pagination`);
  }

  if (!Array.isArray(body('projects_legacy_starred'))) errors.push('legacy starred projects did not return array');
  if (body('subscription_cached')?.status !== 'active') errors.push('cached subscription details did not preserve active status');
  if (body('cowork_settings')?.enabled !== false) errors.push('cowork settings did not preserve disabled state');
  if (!body('claude_code_user_settings')?.content?.entries) errors.push('claude code user settings did not include content entries');
  if (!Array.isArray(body('marketplaces_default')?.marketplaces)) errors.push('default marketplaces did not return marketplaces array');
  if (!Array.isArray(body('marketplaces_account')?.marketplaces)) errors.push('account marketplaces did not return marketplaces array');
  if (!Array.isArray(body('notification_channels')?.channels)) errors.push('notification channels did not return channels array');

  const projectKnowledge = body('project_knowledge');
  if (!Array.isArray(projectKnowledge?.knowledge)) errors.push('project knowledge did not return knowledge array');

  const artifacts = body('artifacts');
  if (!Array.isArray(artifacts?.artifacts)) errors.push('artifacts did not return artifacts array');

  const attachments = body('attachments');
  if (!Array.isArray(attachments?.attachments)) errors.push('attachments did not return attachments array');

  const connectors = body('connectors');
  if (!Array.isArray(connectors?.connectors)) errors.push('connectors did not return connectors array');

  const skills = body('skills');
  if (!Array.isArray(skills?.skills)) errors.push('skills did not return skills array');

  const sharedChats = body('shared_chats');
  if (!Array.isArray(sharedChats?.sharedChats)) errors.push('shared chats did not return sharedChats array');

  return {
    scenario,
    ok: errors.length === 0,
    fanoutChecked: observations.length,
    checkedIds: observations.map((item) => item.id),
    errors,
  };
}

function startupReloadFanoutPaths() {
  return [
    {
      id: 'app_start',
      path: `/edge-api/bootstrap/${organizationId}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`,
    },
    {
      id: 'sync_settings',
      path: `/api/organizations/${organizationId}/sync/settings`,
    },
    {
      id: 'experience',
      path: `/api/organizations/${organizationId}/experiences/claude_web?locale=en-US`,
    },
    {
      id: 'projects_legacy_starred',
      path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=30&starred=true`,
    },
    {
      id: 'active_sessions',
      path: '/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai',
    },
    {
      id: 'conversations_starred',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=true`,
    },
    {
      id: 'conversations_unstarred',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&starred=false`,
    },
    {
      id: 'conversations_archived',
      path: `/api/organizations/${organizationId}/chat_conversations_v2?limit=30&consistency=eventual&is_archived=true`,
    },
    {
      id: 'projects_active',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false`,
    },
    {
      id: 'projects_archived',
      path: `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true`,
    },
    {
      id: 'subscription_cached',
      path: `/api/organizations/${organizationId}/subscription_details?cached=true`,
    },
    {
      id: 'cowork_settings',
      path: `/api/organizations/${organizationId}/cowork_settings`,
    },
    {
      id: 'claude_code_user_settings',
      path: `/api/claude_code/organizations/${organizationId}/user_settings`,
    },
    {
      id: 'project_knowledge',
      path: `/api/organizations/${organizationId}/project_knowledge`,
    },
    {
      id: 'artifacts',
      path: `/api/organizations/${organizationId}/artifacts`,
    },
    {
      id: 'attachments',
      path: `/api/organizations/${organizationId}/attachments`,
    },
    {
      id: 'connectors',
      path: `/api/organizations/${organizationId}/mcp/v2/connectors`,
    },
    {
      id: 'skills',
      path: `/api/organizations/${organizationId}/skills/list-skills`,
    },
    {
      id: 'shared_chats',
      path: `/api/organizations/${organizationId}/shared_chats?include_revoked=true`,
    },
    {
      id: 'account_profile',
      path: '/api/account_profile',
    },
    {
      id: 'account_invites',
      path: `/api/accounts/${organizationId}/invites`,
    },
    {
      id: 'organizations_discoverable',
      path: '/api/organizations/discoverable',
    },
    {
      id: 'organization_root',
      path: `/api/organizations/${organizationId}`,
    },
    {
      id: 'billing_gift_purchase_eligibility',
      path: `/api/billing/${organizationId}/gift/purchase_eligibility`,
    },
    {
      id: 'overage_spend_limit',
      path: `/api/organizations/${organizationId}/overage_spend_limit`,
    },
    {
      id: 'current_user_access',
      path: `/api/bootstrap/${organizationId}/current_user_access`,
    },
    {
      id: 'marketplaces_account',
      path: `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`,
    },
    {
      id: 'marketplaces_default',
      path: `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`,
    },
    {
      id: 'notification_channels',
      method: 'POST',
      path: `/api/organizations/${organizationId}/notification/channels`,
      body: notificationChannelsRequestBody(),
    },
  ];
}

function credentialLikeResponseKey(value) {
  if (Array.isArray(value)) return value.some(credentialLikeResponseKey);
  if (!value || typeof value !== 'object') return false;

  return Object.entries(value).some(([key, entry]) => {
    if (/^(authorization|cookie|set-cookie|access_token|refresh_token|id_token|session_token|csrf_token|xsrf_token|password)$/i.test(key)) {
      return true;
    }
    return credentialLikeResponseKey(entry);
  });
}

function verifySettingsActionContractCoverageMap() {
  const errors = [];
  const protocolActionIds = new Set(settingsActionIds);
  const mappedActionIds = Object.keys(settingsActionContractScenarioById);

  for (const actionId of settingsActionIds) {
    if (!settingsActionContractScenarioById[actionId]) {
      errors.push(`settings action ${actionId} is missing API contract coverage`);
    }
  }

  for (const actionId of mappedActionIds) {
    if (!protocolActionIds.has(actionId)) {
      errors.push(`settings action contract map includes unknown action ${actionId}`);
    }
  }

  return {
    scenario: 'settings_action_contract_coverage',
    ok: errors.length === 0,
    settingsActionsChecked: mappedActionIds.length,
    protocolSettingsActions: settingsActionIds.length,
    coverageByAction: settingsActionContractScenarioById,
    errors,
  };
}

function checkSettingsActionResponse(errors, response, actionId, label) {
  if (response.status !== 200) {
    errors.push(`${label} returned ${response.status}`);
    return;
  }

  const receipt = response.body?.receipt;
  const expectedStatus = expectedSettingsActionReceiptStatus(actionId);
  const expectedTitle = settingsActionReceiptTitleById[actionId];

  if (!receipt || typeof receipt !== 'object') {
    errors.push(`${label} did not return receipt object`);
    return;
  }
  if (typeof receipt.id !== 'string' || !receipt.id.startsWith('settings-action-')) {
    errors.push(`${label} did not return settings-action receipt id`);
  }
  if (receipt.action !== actionId) errors.push(`${label} did not return matching receipt action`);
  if (receipt.status !== expectedStatus) errors.push(`${label} did not preserve ${expectedStatus} receipt status`);
  if (receipt.title !== expectedTitle) errors.push(`${label} did not preserve ${expectedTitle} receipt title`);
  if (typeof receipt.generatedAt !== 'string' || Number.isNaN(Date.parse(receipt.generatedAt))) {
    errors.push(`${label} did not return parseable generatedAt`);
  }
  if (typeof receipt.title !== 'string' || !receipt.title.trim()) errors.push(`${label} did not return receipt title`);
  if (typeof receipt.summary !== 'string' || !receipt.summary.trim()) errors.push(`${label} did not return receipt summary`);
  if (!Array.isArray(receipt.details) || !receipt.details.length || receipt.details.some((detail) => typeof detail !== 'string' || !detail.trim())) {
    errors.push(`${label} did not return non-empty receipt details`);
  }
  if (receipt.metadata !== undefined && (!receipt.metadata || typeof receipt.metadata !== 'object' || Array.isArray(receipt.metadata))) {
    errors.push(`${label} did not return object receipt metadata`);
  }
  if (credentialLikeResponseKey(receipt)) {
    errors.push(`${label} receipt exposed credential-like key`);
  }
}

async function smokeReadOnlyRoutes(baseUrl) {
  const paths = [
    '/edge-api/bootstrap/:organizationId/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false',
    '/api/organizations/:organizationId/sync/settings',
    '/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=30&starred=true',
    '/api/organizations/:organizationId/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=false',
    '/api/organizations/:organizationId/projects/count',
    '/api/organizations/:organizationId/starter_project',
    '/api/organizations/:organizationId/artifacts',
    '/api/organizations/:organizationId/attachments',
    '/api/organizations/:organizationId/shared_chats',
    '/api/organizations/:organizationId/mcp/v2/bootstrap',
    '/api/organizations/:organizationId/memory/settings',
  ];
  const errors = [];
  let checked = 0;

  for (const pathTemplate of paths) {
    const pathName = pathTemplate.replace(':organizationId', organizationId);
    const response = await fetchWithRetry(`${baseUrl}${pathName}`);
    checked += 1;
    if (!response.ok) errors.push(`${pathTemplate} returned ${response.status}`);
  }

  return { checked, errors };
}

function completionBody(scenario, options = {}) {
  const model = options.model ?? 'claude-opus-4-8';
  const mockScenario = isChatMockStreamScenario(scenario) ? scenario : 'simple';
  const mockOptions = chatMockCreateConversationOptionsForScenario(mockScenario);
  return chatCompletionRequestBody(
    {
      prompt: `Controlled protocol contract prompt for ${scenario}.`,
      timezone: 'Asia/Shanghai',
      locale: 'zh-CN',
      model,
      effort: 'max',
      thinking_mode: 'off',
      tools: defaultOfficialToolManifest.map((tool) => JSON.parse(JSON.stringify(tool))),
      turn_message_uuids: {
        human_message_uuid: crypto.randomUUID(),
        assistant_message_uuid: crypto.randomUUID(),
      },
      attachments: [],
      files: [],
      sync_sources: [],
      rendering_mode: 'messages',
      create_conversation_params: {
        name: `contract ${scenario}`,
        model,
        include_conversation_preferences: true,
        paprika_mode: null,
        compass_mode: null,
        tool_search_mode: mockOptions.tool_search_mode,
        is_temporary: false,
        enabled_imagine: mockOptions.enabled_imagine,
      },
    },
    { requireProjectUuid: false, allowUnsupportedModelForNegativeTest: options.allowUnsupportedModelForNegativeTest },
  );
}

function completionBodyForProject(scenario, projectId) {
  const body = completionBody(scenario);
  body.tools = defaultOfficialProjectToolManifest.map((tool) => JSON.parse(JSON.stringify(tool)));
  body.create_conversation_params = {
    ...body.create_conversation_params,
    name: '',
    tool_search_mode: 'auto',
    enabled_imagine: true,
    project_uuid: projectId,
  };
  return chatCompletionRequestBody(body, { requireProjectUuid: true });
}

function completionFollowupBody(scenario, parentMessageUuid) {
  const body = completionBody(scenario);
  const { create_conversation_params: _createConversationParams, ...followupBody } = body;
  return chatCompletionFollowupRequestBody({
    ...followupBody,
    prompt: `Controlled protocol contract follow-up prompt for ${scenario}.`,
    parent_message_uuid: parentMessageUuid,
    turn_message_uuids: {
      human_message_uuid: crypto.randomUUID(),
      assistant_message_uuid: crypto.randomUUID(),
    },
  });
}

function conversationId(scenario) {
  return `contract-${uniqueRunId(scenario)}`;
}

function uniqueRunId(label) {
  apiContractRunSequence += 1;
  const normalizedLabel = String(label).replace(/[^a-z0-9_-]+/gi, '-');
  return `${normalizedLabel}-${Date.now().toString(36)}-${apiContractRunSequence.toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

function storePathFor(label) {
  return path.join(workspace, '.tmp', `api-contract-${uniqueRunId(label)}.json`);
}

async function availablePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        if (!address || typeof address === 'string') {
          reject(new Error('Could not reserve an API contract backend port'));
          return;
        }
        resolve(address.port);
      });
    });
  });
}

async function getJson(url) {
  const response = await fetchWithRetry(url);
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function getEventStream(url) {
  const response = await fetchWithRetry(url, {
    headers: {
      Accept: 'text/event-stream',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
  });
  const text = await response.text();
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    events: parseNamedSse(text),
    text,
  };
}

async function postText(url, body) {
  const response = await fetchWithRetry(url, {
    method: 'POST',
    headers: {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    retryAfter: response.headers.get('retry-after'),
    text: await response.text(),
  };
}

async function postJson(url, body) {
  const response = await fetchWithRetry(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function putJson(url, body) {
  const response = await fetchWithRetry(url, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function patchJson(url, body) {
  const response = await fetchWithRetry(url, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function deleteJson(url) {
  const response = await fetchWithRetry(url, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': 'api-contract-verify-device',
    },
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function fetchWithRetry(url, init, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(url, init);
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !isRetryableFetchError(error)) throw error;
      await sleep(100 * attempt);
    }
  }
  throw lastError;
}

function isRetryableFetchError(error) {
  const cause = error?.cause;
  const code = cause?.code ?? error?.code;
  return ['ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'UND_ERR_SOCKET'].includes(code);
}

function toCompletionAttachment(attachment) {
  return {
    id: attachment.id,
    name: attachment.name,
    mimeType: attachment.mimeType,
    size: attachment.size,
    encoding: attachment.encoding,
    contentPreview: attachment.contentPreview,
    contentDigest: attachment.contentDigest,
  };
}

function parseSse(raw) {
  return raw
    .split(/\r?\n\r?\n/)
    .map((block) => block.split(/\r?\n/).find((line) => line.startsWith('data:')))
    .filter(Boolean)
    .map((line) => parseJson(line.slice(5).trim()))
    .filter(Boolean);
}

function parseNamedSse(raw) {
  return raw
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const event = block.split(/\r?\n/).find((line) => line.startsWith('event:'))?.slice(6).trim() || 'message';
      const data = block.split(/\r?\n/).find((line) => line.startsWith('data:'))?.slice(5).trim();
      if (!data) return undefined;
      return { event, data: parseJson(data) };
    })
    .filter(Boolean);
}

function validateNamedSseEvents(namedEvents, label) {
  for (const namedEvent of namedEvents) {
    if (!officialChatStreamEventTypeSet.has(namedEvent.event)) {
      return `${label} emitted unsupported SSE event name: ${namedEvent.event}`;
    }
    if (namedEvent.event !== namedEvent.data?.type) {
      return `${label} SSE event name did not match payload type: ${namedEvent.event} !== ${namedEvent.data?.type}`;
    }
  }
  return undefined;
}

function validateOfficialSsePayloadShapes(events, label) {
  const errors = [];
  const stopReasons = new Set(officialChatStreamStopReasons);
  const contentBlockTypes = new Set(officialChatStreamContentBlockTypes);
  const deltaTypes = new Set(officialChatStreamDeltaTypes);
  const errorCodes = new Set(officialChatStreamErrorCodes);

  events.forEach((event, index) => {
    const prefix = `${label} SSE ${event?.type ?? 'unknown'}[${index}]`;
    if (!officialChatStreamEventTypeSet.has(event?.type)) {
      errors.push(`${prefix} has unsupported payload type`);
      return;
    }
    validateOfficialSseTopLevelKeys(event, prefix, errors);
    if (event.type === 'message_start') {
      validateMessageStart(event, prefix, errors);
    }

    if (event.type === 'content_block_start') {
      validateContentBlockStart(event, prefix, errors, contentBlockTypes);
    }

    if (event.type === 'content_block_delta') {
      validateContentBlockDelta(event, prefix, errors, deltaTypes);
    }

    if (event.type === 'content_block_stop') {
      validateContentBlockIndexes(event, prefix, errors);
      if ('stop_timestamp' in event && event.stop_timestamp !== undefined && !isParseableDate(event.stop_timestamp)) {
        errors.push(`${prefix} malformed stop_timestamp`);
      }
    }

    if (event.type === 'message_delta') {
      const stopReason = event.delta?.stop_reason;
      if (!stopReasons.has(stopReason)) errors.push(`${prefix} missing supported stop reason`);
      if ('stopReason' in event || 'stop_reason' in event) errors.push(`${prefix} used non-official top-level stop reason`);
    }

    if (event.type === 'message_limit') {
      validateMessageLimit(event, prefix, errors);
    }

    if (event.type === 'message_stop') {
      if ('stopReason' in event || 'stop_reason' in event || 'delta' in event) errors.push(`${prefix} used non-official stop payload`);
    }

    if (event.type === 'error') {
      if (!isNonEmptyString(event.error)) errors.push(`${prefix} missing error message`);
      if (!errorCodes.has(event.code)) errors.push(`${prefix} missing supported error code`);
      if ('recoverable' in event && typeof event.recoverable !== 'boolean') errors.push(`${prefix} recoverable was not boolean`);
      if (event.code === 'rate_limited') validateMessageLimit(event, prefix, errors);
    }
  });

  return errors;
}

function validateOfficialSseTopLevelKeys(event, prefix, errors) {
  const allowed = officialChatStreamAllowedTopLevelKeys.get(event.type);
  if (!allowed) return;
  const extraKeys = Object.keys(event).filter((key) => !allowed.includes(key));
  if (extraKeys.length) errors.push(`${prefix} included non-official top-level keys: ${extraKeys.join(', ')}`);
}

function validateOfficialSseEventOrder(events, label) {
  const errors = [];
  const [conversationReadyEvent, messageStartEvent] = officialChatStreamInitialEventTypes;
  if (!events.length) return [`${label} SSE stream was empty`];
  if (events[0]?.type !== conversationReadyEvent) errors.push(`${label} SSE did not start with conversation_ready`);
  if (events[1]?.type !== messageStartEvent) errors.push(`${label} SSE did not emit message_start immediately after conversation_ready`);

  const finalEvent = events.at(-1);
  if (!officialChatStreamTerminalEventTypeSet.has(finalEvent?.type)) {
    errors.push(`${label} SSE did not finish with message_stop or error`);
  }

  const blockStates = new Map();
  let messageDeltaSeen = false;
  let messageLimitSeen = false;
  let terminalSeen = false;

  events.forEach((event, index) => {
    const prefix = `${label} SSE order ${event?.type ?? 'unknown'}[${index}]`;
    if (terminalSeen) errors.push(`${prefix} appeared after terminal event`);
    if (officialChatStreamTerminalEventTypeSet.has(event.type)) terminalSeen = true;

    if (officialChatStreamContentBlockEventTypeSet.has(event.type) && messageDeltaSeen) {
      errors.push(`${prefix} appeared after message_delta`);
    }

    if (event.type === 'content_block_start') {
      const blockIndex = event.index;
      const state = blockStates.get(blockIndex);
      if (state && !state.stopped) errors.push(`${prefix} restarted an open content block`);
      blockStates.set(blockIndex, { startedAt: index, stopped: false, deltas: 0 });
    }

    if (event.type === 'content_block_delta') {
      const state = blockStates.get(event.index);
      if (!state) errors.push(`${prefix} appeared before content_block_start`);
      else if (state.stopped) errors.push(`${prefix} appeared after content_block_stop`);
      else state.deltas += 1;
    }

    if (event.type === 'content_block_stop') {
      const state = blockStates.get(event.index);
      if (!state) errors.push(`${prefix} appeared before content_block_start`);
      else if (state.stopped) errors.push(`${prefix} duplicated content_block_stop`);
      else state.stopped = true;
    }

    if (event.type === 'message_delta') {
      for (const [contentBlockIndex, state] of blockStates) {
        if (!state.stopped) errors.push(`${prefix} appeared before content block ${contentBlockIndex} stopped`);
      }
      messageDeltaSeen = true;
    }

    if (event.type === 'message_limit') {
      if (!messageDeltaSeen) errors.push(`${prefix} appeared before message_delta`);
      messageLimitSeen = true;
    }

    if (event.type === 'message_stop') {
      if (!messageDeltaSeen) errors.push(`${prefix} appeared before message_delta`);
      if (!messageLimitSeen) errors.push(`${prefix} appeared before message_limit`);
      for (const [contentBlockIndex, state] of blockStates) {
        if (!state.stopped) errors.push(`${prefix} appeared before content block ${contentBlockIndex} stopped`);
      }
    }

    if (event.type === 'error' && index < 2) {
      errors.push(`${prefix} appeared before stream initialization`);
    }
  });

  return errors;
}

function validateOfficialFollowupSseEventOrder(events, label) {
  return validateOfficialSseEventOrder([{ type: officialChatStreamInitialEventTypes[0] }, ...events], label);
}

function validateContentBlockStart(event, prefix, errors, contentBlockTypes) {
  validateContentBlockIndexes(event, prefix, errors);
  const contentBlock = event.content_block;
  if (!contentBlock || typeof contentBlock !== 'object') {
    errors.push(`${prefix} missing content_block`);
    return;
  }
  if (!contentBlockTypes.has(contentBlock.type)) {
    errors.push(`${prefix} content_block.type was not official`);
    return;
  }
  if (contentBlock.type === 'text' && typeof contentBlock.text !== 'string') {
    errors.push(`${prefix} text content_block missing text`);
  }
  if (contentBlock.type === 'tool_use') {
    if (!isNonEmptyString(contentBlock.id)) errors.push(`${prefix} tool_use content_block missing id`);
    if (!isNonEmptyString(contentBlock.name)) errors.push(`${prefix} tool_use content_block missing name`);
  }
  if (contentBlock.type === 'tool_result' && !isNonEmptyString(contentBlock.tool_use_id)) {
    errors.push(`${prefix} tool_result content_block missing tool_use_id`);
  }
}

function validateContentBlockDelta(event, prefix, errors, deltaTypes) {
  validateContentBlockIndexes(event, prefix, errors);
  const delta = event.delta;
  if (!delta || typeof delta !== 'object') {
    errors.push(`${prefix} missing delta`);
    return;
  }
  if (!deltaTypes.has(delta.type)) {
    errors.push(`${prefix} delta.type was not official`);
    return;
  }
  if (delta.type === 'text_delta' && typeof delta.text !== 'string') {
    errors.push(`${prefix} text_delta missing text`);
  }
  if (delta.type === 'input_json_delta' && typeof delta.partial_json !== 'string') {
    errors.push(`${prefix} input_json_delta missing partial_json`);
  }
  if (delta.type === 'citation_start_delta') {
    if (!delta.citation || typeof delta.citation !== 'object') errors.push(`${prefix} citation_start_delta missing citation`);
    if (!isNonEmptyString(delta.citation?.uuid)) errors.push(`${prefix} citation_start_delta missing citation uuid`);
  }
  if (delta.type === 'citation_end_delta' && !isNonEmptyString(delta.citation_uuid)) {
    errors.push(`${prefix} citation_end_delta missing citation_uuid`);
  }
}

function validateContentBlockIndexes(event, prefix, errors) {
  if (!Number.isInteger(event.index) || event.index < 0) errors.push(`${prefix} missing numeric index`);
}

function validateMessageLimit(event, prefix, errors) {
  const messageLimit = event.message_limit;
  if (!messageLimit || typeof messageLimit !== 'object') {
    errors.push(`${prefix} missing message_limit`);
    return;
  }
  if (messageLimit.type !== 'within_limit') errors.push(`${prefix} message_limit type was not within_limit`);
  if (typeof messageLimit.overageInUse !== 'boolean') errors.push(`${prefix} message_limit.overageInUse was not boolean`);
  if (!messageLimit.windows || typeof messageLimit.windows !== 'object' || Array.isArray(messageLimit.windows)) {
    errors.push(`${prefix} message_limit.windows was not an object`);
  } else {
    for (const key of ['5h', '7d']) {
      const window = messageLimit.windows[key];
      if (!window || typeof window !== 'object') errors.push(`${prefix} message_limit.windows.${key} missing`);
      else {
        if (!isNonEmptyString(window.status)) errors.push(`${prefix} message_limit.windows.${key}.status missing`);
        if (typeof window.resets_at !== 'number') errors.push(`${prefix} message_limit.windows.${key}.resets_at was not numeric`);
        if (typeof window.utilization !== 'number') errors.push(`${prefix} message_limit.windows.${key}.utilization was not numeric`);
      }
    }
  }
  if (!messageLimit.resolved || typeof messageLimit.resolved !== 'object' || Array.isArray(messageLimit.resolved)) {
    errors.push(`${prefix} message_limit.resolved was not an object`);
  } else {
    if (!isNonEmptyString(messageLimit.resolved.status)) errors.push(`${prefix} message_limit.resolved.status missing`);
    if (!messageLimit.resolved.limit || typeof messageLimit.resolved.limit !== 'object') {
      errors.push(`${prefix} message_limit.resolved.limit missing`);
    }
  }
}

function validateMessageStart(event, prefix, errors) {
  const message = event.message;
  if (!message || typeof message !== 'object') {
    errors.push(`${prefix} missing message object`);
    return;
  }
  if (message.type !== 'message') errors.push(`${prefix} message.type was not message`);
  if (message.role !== 'assistant') errors.push(`${prefix} message.role was not assistant`);
  if (!isNonEmptyString(message.id)) errors.push(`${prefix} message.id missing`);
  if (!isNonEmptyString(message.uuid)) errors.push(`${prefix} message.uuid missing`);
  if (!isNonEmptyString(message.model)) errors.push(`${prefix} message.model missing`);
  if (isNonEmptyString(message.model) && !officialSelectableClaudeModelIdSet.has(message.model)) errors.push(`${prefix} message.model used unknown model`);
  if (!Array.isArray(message.content)) errors.push(`${prefix} message.content was not an array`);
  if (!('stop_reason' in message)) errors.push(`${prefix} message.stop_reason missing`);
  if (!('stop_sequence' in message)) errors.push(`${prefix} message.stop_sequence missing`);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isParseableDate(value) {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function textFromOfficialMessage(message) {
  if (!message) return '';
  if (typeof message.text === 'string') return message.text;
  return (message.content ?? [])
    .filter((part) => !part.type || part.type === 'text')
    .map((part) => part.text ?? '')
    .join('');
}

function officialMessageTools(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_tools) && message.stream_tools.length) return message.stream_tools;
  return (message.content ?? []).map((part) => part.tool_use).filter(Boolean);
}

function officialMessageToolResults(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_tool_results) && message.stream_tool_results.length) return message.stream_tool_results;
  return (message.content ?? []).map((part) => part.tool_result).filter(Boolean);
}

function officialMessageCitations(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_citations) && message.stream_citations.length) return message.stream_citations;
  return (message.content ?? []).flatMap((part) => part.citations ?? []).filter(Boolean);
}

function isCompleteCitation(citation) {
  return citation?.ended === true || citation?.isEnded === true || citation?.is_ended === true || ['complete', 'completed', 'ended'].includes(citation?.status);
}

function officialMessageArtifacts(message) {
  if (!message) return [];
  if (Array.isArray(message.stream_artifacts) && message.stream_artifacts.length) return message.stream_artifacts;
  return (message.content ?? []).map((part) => part.artifact).filter(Boolean);
}

function officialMessageInteraction(message) {
  if (!message) return undefined;
  return message.stream_interaction ?? (message.content ?? []).map((part) => part.interaction).find(Boolean);
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

async function waitForHealth(port, logs, child) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (child && (child.exitCode !== null || child.signalCode !== null)) {
      throw new Error(`backend exited before becoming healthy on ${port}: ${logs.join('\n')}`);
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`backend did not become healthy on ${port}: ${logs.join('\n')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
