import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const protocolSourcePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'official.ts');
const protocolAuthSourcePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'auth.ts');
const protocolRootRuntimeSourcePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'rootRuntime.ts');
const backendProtocolSourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'protocol.ts');
const backendServerSourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'server.ts');
const backendStreamProjectionSourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'chat', 'streamProjection.ts');
const backendProviderSourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'provider.ts');
const backendModelRegistrySourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'modelRegistry.ts');
const backendStoreSourcePath = path.join(workspace, 'projects', 'claude-webbackend', 'src', 'store.ts');
const appSourcePath = path.join(workspace, 'projects', 'web', 'src', 'App.tsx');
const workspacePageSourcePath = path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx');
const workspaceUiMapperSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'mappers', 'workspaceUiMapper.ts');
const assistantWorkspaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const projectSurfaceSourcePaths = [
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectListRow.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSurface.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailHeader.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailComposer.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailSidePanel.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDetailDialogs.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectDialogs.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAddContextMenu.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectChatPanel.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectGitHubDialog.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectKnowledgeCaptureController.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectVoiceSettingsMenu.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProjectAccessDialog.tsx'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectDetailModel.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledge.ts'),
  path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'projectKnowledgeCapture.ts'),
];
const projectDirectoryDialogSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'directory', 'ProjectDirectoryDialog.tsx');
const newChatSurfaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'NewChatSurface.tsx');
const newChatComposerPanelSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'NewChatComposerPanel.tsx');
const localizationSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'localization.ts');
const workspaceMainSurfaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'WorkspaceMainSurface.tsx');
const productSurfaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ProductSurface.tsx');
const codeWorkspaceSurfaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'CodeWorkspaceSurface.tsx');
const settingsDialogSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'SettingsDialog.tsx');
const settingsMetadataSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'metadata.ts');
const settingsSearchNavSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'SettingsSearchNav.tsx');
const viewMetadataSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'viewMetadata.ts');
const assistantWorkspacePublicEntrySourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspace.ts');
const workspaceRoutesSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspaceRoutes.ts');
const sharedChatPageSourcePath = path.join(workspace, 'projects', 'web', 'src', 'pages', 'SharedChatPage.tsx');
const notFoundPageSourcePath = path.join(workspace, 'projects', 'web', 'src', 'pages', 'NotFoundPage.tsx');
const authBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'adapters', 'authBackend.ts');
const workspaceBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts');
const chatBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'chatBackend.ts');
const officialClientHeadersSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'officialClientHeaders.ts');
const apiContractsSourcePath = path.join(workspace, 'tools', 'verify-api-contracts.mjs');
const protocolRequestHelpersSourcePath = path.join(workspace, 'tools', 'protocol-request-helpers.mjs');
const captureProjectsLifecycleSourcePath = path.join(workspace, 'tools', 'capture-projects-lifecycle-evidence.mjs');
const captureProjectChatSourcePath = path.join(workspace, 'tools', 'capture-project-chat-evidence.mjs');
const captureAnonymousQnaSourcePath = path.join(workspace, 'tools', 'capture-anonymous-qna-evidence.mjs');
const captureSharingSourcePath = path.join(workspace, 'tools', 'capture-sharing-evidence.mjs');
const captureMockScenarioSourcePath = path.join(workspace, 'tools', 'capture-mock-scenario-evidence.mjs');
const captureMessageActionsSourcePath = path.join(workspace, 'tools', 'capture-message-actions-evidence.mjs');
const captureAttachmentSourcePath = path.join(workspace, 'tools', 'capture-attachment-evidence.mjs');
const captureArtifactRouteSourcePath = path.join(workspace, 'tools', 'capture-artifact-route-evidence.mjs');
const captureConnectorsSkillsSourcePath = path.join(workspace, 'tools', 'capture-connectors-skills-evidence.mjs');
const captureProjectConnectorSourcePath = path.join(workspace, 'tools', 'capture-project-connector-evidence.mjs');
const smokeProjectsSourcePath = path.join(workspace, 'tools', 'smoke-projects-browser.mjs');
const smokeSettingsSourcePath = path.join(workspace, 'tools', 'smoke-settings-browser.mjs');
const captureSettingsGeneralAccountSourcePath = path.join(workspace, 'tools', 'capture-settings-general-account-evidence.mjs');
const captureSettingsPrivacySourcePath = path.join(workspace, 'tools', 'capture-settings-privacy-evidence.mjs');
const captureSettingsBillingUsageSourcePath = path.join(workspace, 'tools', 'capture-settings-billing-usage-evidence.mjs');
const captureSettingsCapabilitiesDeveloperSourcePath = path.join(workspace, 'tools', 'capture-settings-capabilities-developer-evidence.mjs');
const evidenceStructureSourcePath = path.join(workspace, 'tools', 'verify-evidence-structure.mjs');
const projectsProtocolSourcePath = path.join(workspace, 'tools', 'verify-projects-protocol-parity.mjs');
const settingsSurfaceSourcePath = path.join(workspace, 'tools', 'verify-settings-surface-parity.mjs');

const [
  protocolSource,
  protocolAuthSource,
  protocolRootRuntimeSource,
  backendProtocolSource,
  backendServerSource,
  backendStreamProjectionSource,
  backendProviderSource,
  backendModelRegistrySource,
  backendStoreSource,
  appSource,
  workspacePageSource,
  workspaceUiMapperSource,
  assistantWorkspaceSource,
  projectSurfacesSourceParts,
  projectDirectoryDialogSource,
  newChatSurfaceSource,
  newChatComposerPanelSource,
  localizationSource,
  workspaceMainSurfaceSource,
  productSurfaceSource,
  codeWorkspaceSurfaceSource,
  settingsDialogSource,
  settingsMetadataSource,
  settingsSearchNavSource,
  viewMetadataSource,
  assistantWorkspacePublicEntrySource,
  workspaceRoutesSource,
  sharedChatPageSource,
  notFoundPageSource,
  authBackendSource,
  workspaceBackendSource,
  chatBackendSource,
  officialClientHeadersSource,
  apiContractsSource,
  protocolRequestHelpersSource,
  captureProjectsLifecycleSource,
  captureProjectChatSource,
  captureAnonymousQnaSource,
  captureSharingSource,
  captureMockScenarioSource,
  captureMessageActionsSource,
  captureAttachmentSource,
  captureArtifactRouteSource,
  captureConnectorsSkillsSource,
  captureProjectConnectorSource,
  smokeProjectsSource,
  smokeSettingsSource,
  captureSettingsGeneralAccountSource,
  captureSettingsPrivacySource,
  captureSettingsBillingUsageSource,
  captureSettingsCapabilitiesDeveloperSource,
  evidenceStructureSource,
  projectsProtocolSource,
  settingsSurfaceSource,
] = await Promise.all([
  readFile(protocolSourcePath, 'utf8'),
  readFile(protocolAuthSourcePath, 'utf8'),
  readFile(protocolRootRuntimeSourcePath, 'utf8'),
  readFile(backendProtocolSourcePath, 'utf8'),
  readFile(backendServerSourcePath, 'utf8'),
  readFile(backendStreamProjectionSourcePath, 'utf8'),
  readFile(backendProviderSourcePath, 'utf8'),
  readFile(backendModelRegistrySourcePath, 'utf8'),
  readFile(backendStoreSourcePath, 'utf8'),
  readFile(appSourcePath, 'utf8'),
  readFile(workspacePageSourcePath, 'utf8'),
  readFile(workspaceUiMapperSourcePath, 'utf8'),
  readFile(assistantWorkspaceSourcePath, 'utf8'),
  Promise.all(projectSurfaceSourcePaths.map((sourcePath) => readFile(sourcePath, 'utf8'))),
  readFile(projectDirectoryDialogSourcePath, 'utf8'),
  readFile(newChatSurfaceSourcePath, 'utf8'),
  readFile(newChatComposerPanelSourcePath, 'utf8'),
  readFile(localizationSourcePath, 'utf8'),
  readFile(workspaceMainSurfaceSourcePath, 'utf8'),
  readFile(productSurfaceSourcePath, 'utf8'),
  readFile(codeWorkspaceSurfaceSourcePath, 'utf8'),
  readFile(settingsDialogSourcePath, 'utf8'),
  readFile(settingsMetadataSourcePath, 'utf8'),
  readFile(settingsSearchNavSourcePath, 'utf8'),
  readFile(viewMetadataSourcePath, 'utf8'),
  readFile(assistantWorkspacePublicEntrySourcePath, 'utf8'),
  readFile(workspaceRoutesSourcePath, 'utf8'),
  readFile(sharedChatPageSourcePath, 'utf8'),
  readFile(notFoundPageSourcePath, 'utf8'),
  readFile(authBackendSourcePath, 'utf8'),
  readFile(workspaceBackendSourcePath, 'utf8'),
  readFile(chatBackendSourcePath, 'utf8'),
  readFile(officialClientHeadersSourcePath, 'utf8'),
  readFile(apiContractsSourcePath, 'utf8'),
  readFile(protocolRequestHelpersSourcePath, 'utf8'),
  readFile(captureProjectsLifecycleSourcePath, 'utf8'),
  readFile(captureProjectChatSourcePath, 'utf8'),
  readFile(captureAnonymousQnaSourcePath, 'utf8'),
  readFile(captureSharingSourcePath, 'utf8'),
  readFile(captureMockScenarioSourcePath, 'utf8'),
  readFile(captureMessageActionsSourcePath, 'utf8'),
  readFile(captureAttachmentSourcePath, 'utf8'),
  readFile(captureArtifactRouteSourcePath, 'utf8'),
  readFile(captureConnectorsSkillsSourcePath, 'utf8'),
  readFile(captureProjectConnectorSourcePath, 'utf8'),
  readFile(smokeProjectsSourcePath, 'utf8'),
  readFile(smokeSettingsSourcePath, 'utf8'),
  readFile(captureSettingsGeneralAccountSourcePath, 'utf8'),
  readFile(captureSettingsPrivacySourcePath, 'utf8'),
  readFile(captureSettingsBillingUsageSourcePath, 'utf8'),
  readFile(captureSettingsCapabilitiesDeveloperSourcePath, 'utf8'),
  readFile(evidenceStructureSourcePath, 'utf8'),
  readFile(projectsProtocolSourcePath, 'utf8'),
  readFile(settingsSurfaceSourcePath, 'utf8'),
]);

const protocolSurfaceSource = `${protocolSource}\n${protocolAuthSource}\n${protocolRootRuntimeSource}`;
const projectSurfacesSource = projectSurfacesSourceParts.join('\n');
const assistantWorkspaceSurfaceSource = `${assistantWorkspaceSource}\n${newChatSurfaceSource}\n${newChatComposerPanelSource}`;
const projectSurfaceSource = `${projectSurfacesSource}\n${projectDirectoryDialogSource}`;

const guardedRequestKeys = [
  { exportName: 'officialAuthStartKeys', setName: 'officialAuthStartKeySet' },
  { exportName: 'officialChatCompletionKeys', setName: 'officialChatCompletionKeySet' },
  { exportName: 'officialChatCompletionCreateConversationKeys', setName: 'officialChatCompletionCreateConversationKeySet' },
  { exportName: 'officialChatCompletionFollowupKeys', setName: 'officialChatCompletionFollowupKeySet' },
  { exportName: 'officialProjectMutationKeys', setName: 'officialProjectMutationKeySet' },
  { exportName: 'officialProjectDocumentCreateKeys', setName: 'officialProjectDocumentCreateKeySet' },
  { exportName: 'officialProjectKnowledgeCreateKeys', setName: 'officialProjectKnowledgeCreateKeySet' },
  { exportName: 'officialProjectSyncCreateKeys', setName: 'officialProjectSyncCreateKeySet' },
  { exportName: 'officialProjectSyncUpdateKeys', setName: 'officialProjectSyncUpdateKeySet' },
  { exportName: 'officialProjectSyncDeleteManyKeys', setName: 'officialProjectSyncDeleteManyKeySet' },
  { exportName: 'officialProjectSyncTriggerKeys', setName: 'officialProjectSyncTriggerKeySet' },
  { exportName: 'officialConnectorCreateKeys', setName: 'officialConnectorCreateKeySet' },
  { exportName: 'officialConnectorUpdateKeys', setName: 'officialConnectorUpdateKeySet' },
  { exportName: 'officialRemoteServerCreateKeys', setName: 'officialRemoteServerCreateKeySet' },
  { exportName: 'officialSkillCreateKeys', setName: 'officialSkillCreateKeySet' },
  { exportName: 'officialSkillUpdateKeys', setName: 'officialSkillUpdateKeySet' },
  { exportName: 'officialPluginCreateKeys', setName: 'officialPluginCreateKeySet' },
  { exportName: 'officialPluginUpdateKeys', setName: 'officialPluginUpdateKeySet' },
  { exportName: 'officialSettingsWireKeys', setName: 'officialSettingsKeys' },
  { exportName: 'officialSettingsActionKeys', setName: 'officialSettingsActionKeySet' },
  { exportName: 'officialConsumerPricingKeys', setName: 'officialConsumerPricingKeySet' },
  { exportName: 'officialNotificationChannelsKeys', setName: 'officialNotificationChannelsKeySet' },
  { exportName: 'officialConversationTitleKeys', setName: 'officialConversationTitleKeySet' },
  { exportName: 'officialConversationUpdateKeys', setName: 'officialConversationUpdateKeySet' },
  { exportName: 'officialMessageUpdateKeys', setName: 'officialMessageUpdateKeySet' },
  { exportName: 'officialArtifactCreateKeys', setName: 'officialArtifactCreateKeySet' },
  { exportName: 'officialArtifactUpdateKeys', setName: 'officialArtifactUpdateKeySet' },
  { exportName: 'officialArtifactDownloadBundleKeys', setName: 'officialArtifactDownloadBundleKeySet' },
  { exportName: 'officialAttachmentCreateKeys', setName: 'officialAttachmentCreateKeySet' },
];

const guardedRequestTypes = [
  { typeName: 'OfficialAuthStartRequest', reader: 'readJson<OfficialAuthStartRequest>' },
  { typeName: 'OfficialChatCompletionRequest', reader: 'readJson<OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest>' },
  { typeName: 'OfficialChatCompletionFollowupRequest', reader: 'readJson<OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest>' },
  { typeName: 'OfficialProjectMutationRequest', reader: 'readJson<OfficialProjectMutationRequest>' },
  { typeName: 'OfficialProjectDocumentCreateRequest', reader: 'readJson<ProjectDocumentCreateBody>' },
  { typeName: 'OfficialProjectKnowledgeCreateRequest', reader: 'readJson<OfficialProjectKnowledgeCreateRequest>' },
  { typeName: 'OfficialProjectSyncCreateRequest', reader: 'readJson<ProjectSyncCreateBody>' },
  { typeName: 'OfficialProjectSyncUpdateRequest', reader: 'readJson<ProjectSyncUpdateBody>' },
  { typeName: 'OfficialProjectSyncDeleteManyRequest', reader: 'readJson<ProjectSyncDeleteManyBody>' },
  { typeName: 'OfficialProjectSyncTriggerRequest', reader: 'readJson<OfficialProjectSyncTriggerRequest>' },
  { typeName: 'OfficialConnectorCreateRequest', reader: 'readJson<OfficialConnectorCreateRequest>' },
  { typeName: 'OfficialConnectorUpdateRequest', reader: 'readJson<OfficialConnectorUpdateRequest>' },
  { typeName: 'OfficialRemoteServerCreateRequest', reader: 'readJson<OfficialRemoteServerCreateRequest>' },
  { typeName: 'OfficialSkillCreateRequest', reader: 'readJson<OfficialSkillCreateRequest>' },
  { typeName: 'OfficialSkillUpdateRequest', reader: 'readJson<OfficialSkillUpdateRequest>' },
  { typeName: 'OfficialPluginCreateRequest', reader: 'readJson<OfficialPluginCreateRequest>' },
  { typeName: 'OfficialPluginUpdateRequest', reader: 'readJson<OfficialPluginUpdateRequest>' },
  { typeName: 'OfficialSettingsUpdateRequest', reader: 'readJson<OfficialSettingsUpdateRequest>' },
  { typeName: 'OfficialSettingsActionRequest', reader: 'readJson<OfficialSettingsActionRequest>' },
  { typeName: 'OfficialConsumerPricingRequest', reader: 'readJson<OfficialConsumerPricingRequest>' },
  { typeName: 'OfficialNotificationChannelsRequest', reader: 'readJson<OfficialNotificationChannelsRequest>' },
  { typeName: 'OfficialConversationTitleRequest', reader: 'readJson<OfficialConversationTitleRequest>' },
  { typeName: 'OfficialConversationUpdateRequest', reader: 'readJson<OfficialConversationUpdateRequest>' },
  { typeName: 'OfficialMessageUpdateRequest', reader: 'readJson<OfficialMessageUpdateRequest>' },
  { typeName: 'OfficialArtifactCreateRequest', reader: 'readJson<ArtifactCreateBody>' },
  { typeName: 'OfficialArtifactUpdateRequest', reader: 'readJson<ArtifactUpdateBody>' },
  { typeName: 'OfficialArtifactDownloadBundleRequest', reader: 'readJson<OfficialArtifactDownloadBundleRequest>' },
  { typeName: 'OfficialAttachmentCreateRequest', reader: 'readJson<OfficialAttachmentCreateRequest>' },
];

const guardedProtocolExports = [
  'officialChatStreamEventTypes',
  'officialChatStreamInitialEventTypes',
  'officialChatStreamContentBlockEventTypes',
  'officialChatStreamTerminalEventTypes',
  'officialChatStreamStopReasons',
  'officialChatStreamContentBlockTypes',
  'officialChatStreamDeltaTypes',
  'officialChatStreamErrorCodes',
  'officialMcpBootstrapStreamEventTypes',
];

const guardedProtocolValueSets = [
  { exportName: 'officialProjectSyncSourceTypes', setName: 'officialProjectSyncSourceTypeSet' },
  { exportName: 'officialProjectSyncStatusStates', setName: 'officialProjectSyncStatusStateSet' },
];

const guardedResponseTypes = [
  {
    typeName: 'OfficialAuthStartResponsePayload',
    backendReturn: 'const payload: OfficialAuthStartResponsePayload = { receipt: officialAuthStartReceipt(body) };',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialHealthPayload',
    backendReturn: 'const payload: OfficialHealthPayload = {',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialDirectoryServersPayload',
    backendReturn: 'const payload: OfficialDirectoryServersPayload = {',
    frontendRequest: 'this.publicDirectoryRequest<OfficialDirectoryServersPayload>(directoryServersPath)',
  },
  {
    typeName: 'OfficialAccountProfilePayload',
    backendReturn: 'function officialAccountProfile(settings: SettingsState): OfficialAccountProfilePayload',
    frontendRequest: "this.request<OfficialAccountProfilePayload>('/api/account_profile')",
  },
  {
    typeName: 'OfficialOrganizationDetailsPayload',
    backendReturn: 'function officialOrganizationDetails(settings: SettingsState): OfficialOrganizationDetailsPayload',
    frontendRequest: "this.request<OfficialOrganizationDetailsPayload>('/api/organizations/:organizationId')",
  },
  {
    typeName: 'OfficialOverageSpendLimitPayload',
    backendReturn: 'const payload: OfficialOverageSpendLimitPayload = null;',
    frontendRequest: "this.request<OfficialOverageSpendLimitPayload>('/api/organizations/:organizationId/overage_spend_limit')",
  },
  {
    typeName: 'OfficialPaymentMethodPayload',
    backendReturn: 'const payload: OfficialPaymentMethodPayload = null;',
    frontendRequest: "this.request<OfficialPaymentMethodPayload>('/api/organizations/:organizationId/payment_method')",
  },
  {
    typeName: 'OfficialUsagePayload',
    backendReturn: 'function officialUsageResponse(): OfficialUsagePayload',
    frontendRequest: "this.request<OfficialUsagePayload>('/api/organizations/:organizationId/usage')",
  },
  {
    typeName: 'OfficialConversationListPayload',
    backendReturn: '}): Promise<OfficialConversationListPayload> {',
    frontendRequest: 'this.request<OfficialConversationListPayload>(',
  },
  {
    typeName: 'OfficialClaudeWebExperiencePayload',
    backendReturn: 'function officialClaudeWebExperience(settings: SettingsState): OfficialClaudeWebExperiencePayload',
    frontendRequest: "this.request<OfficialClaudeWebExperiencePayload>('/api/organizations/:organizationId/experiences/claude_web?locale=en-US')",
  },
  {
    typeName: 'OfficialActiveSessionsPayload',
    backendReturn: 'function officialActiveSessions(page: number, perPage: number): OfficialActiveSessionsPayload',
    frontendRequest: "this.request<OfficialActiveSessionsPayload>('/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai')",
  },
  {
    typeName: 'OfficialTokenBakeoffPayload',
    backendReturn: 'const payload: OfficialTokenBakeoffPayload = undefined;',
    frontendRequest: "this.request<OfficialTokenBakeoffPayload>('/api/auth/token_bakeoff'",
  },
  {
    typeName: 'OfficialSyncSettingsPayload',
    backendReturn: 'function officialSyncSettings(settings: SettingsState): OfficialSyncSettingsPayload',
    frontendRequest: "this.request<OfficialSyncSettingsPayload>('/api/organizations/:organizationId/sync/settings')",
  },
  {
    typeName: 'OfficialAppStartPayload',
    backendReturn: 'function officialAppStart(settings: SettingsState, url: URL): OfficialAppStartPayload',
    frontendRequest: "this.request<OfficialAppStartPayload>('/edge-api/bootstrap/:organizationId/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false')",
  },
  {
    typeName: 'OfficialConversationDetailPayload',
    backendReturn: 'function toOfficialConversationDetail(conversation: ConversationDetail): OfficialConversationDetailPayload',
    frontendRequest: 'this.request<OfficialConversationDetailPayload>(this.conversationDetailPath(conversationId, consistency))',
  },
  {
    typeName: 'OfficialConversationTitleResponsePayload',
    backendReturn: 'const payload: OfficialConversationTitleResponsePayload = { conversation, title };',
    frontendRequest: 'this.request<OfficialConversationTitleResponsePayload>(',
  },
  {
    typeName: 'OfficialConversationResponsePayload',
    backendReturn: 'const payload: OfficialConversationResponsePayload = { conversation };',
    frontendRequest: 'this.request<OfficialConversationResponsePayload>(this.conversationPath(conversationId)',
  },
  {
    typeName: 'OfficialConversationDeletePayload',
    backendReturn: 'const payload: OfficialConversationDeletePayload = { ok: true };',
    frontendRequest: 'this.request<OfficialConversationDeletePayload>(',
  },
  {
    typeName: 'OfficialProjectDocumentDeletePayload',
    backendReturn: 'const payload: OfficialProjectDocumentDeletePayload = { uuid: documentId };',
    frontendRequest: 'this.request<OfficialProjectDocumentDeletePayload>(',
  },
  {
    typeName: 'OfficialProjectDetailPayload',
    backendReturn: 'async function toOfficialProjectDetail(project: ProjectSummary): Promise<OfficialProjectDetailPayload>',
    frontendRequest: 'this.request<OfficialProjectDetailPayload>(',
  },
  {
    typeName: 'OfficialProjectAccountsPayload',
    backendReturn: 'const payload: OfficialProjectAccountsPayload = await toOfficialProjectAccounts(project);',
    frontendRequest: 'this.request<OfficialProjectAccountsPayload>(',
  },
  {
    typeName: 'OfficialProjectPermissionsPayload',
    backendReturn: 'const payload: OfficialProjectPermissionsPayload = toOfficialProjectPermissions();',
    frontendRequest: 'this.request<OfficialProjectPermissionsPayload>(',
  },
  {
    typeName: 'OfficialProjectRolesPayload',
    backendReturn: 'const payload: OfficialProjectRolesPayload = toOfficialProjectRoles();',
    frontendRequest: 'this.request<OfficialProjectRolesPayload>(',
  },
  {
    typeName: 'OfficialProjectListPayload',
    backendReturn: 'const payload: OfficialProjectListPayload = {',
    frontendRequest: 'this.request<OfficialProjectListPayload>(',
  },
  {
    typeName: 'OfficialProjectDeletePayload',
    backendReturn: 'const payload: OfficialProjectDeletePayload = undefined;',
    frontendRequest: 'this.request<OfficialProjectDeletePayload>(',
  },
  {
    typeName: 'OfficialLegacyProjectListPayload',
    backendReturn: 'const payload: OfficialLegacyProjectListPayload =',
    frontendRequest: 'this.request<OfficialLegacyProjectListPayload>(',
  },
  {
    typeName: 'OfficialProjectCountPayload',
    backendReturn: 'const payload: OfficialProjectCountPayload = await projectCountPayload();',
    frontendRequest: "this.request<OfficialProjectCountPayload>('/api/organizations/:organizationId/projects/count')",
  },
  {
    typeName: 'OfficialStarterProjectPayload',
    backendReturn: 'const payload: OfficialStarterProjectPayload = null;',
    frontendRequest: "this.request<OfficialStarterProjectPayload>('/api/organizations/:organizationId/starter_project')",
  },
  {
    typeName: 'OfficialGrantableShareGroupsPayload',
    backendReturn: 'const payload: OfficialGrantableShareGroupsPayload = { groups: [] };',
    frontendRequest: "this.request<OfficialGrantableShareGroupsPayload>('/api/organizations/:organizationId/grantable_share_groups')",
  },
  {
    typeName: 'OfficialProjectKnowledgeStatsPayload',
    backendReturn: 'const payload: OfficialProjectKnowledgeStatsPayload = {',
    frontendRequest: 'this.request<OfficialProjectKnowledgeStatsPayload>(',
  },
  {
    typeName: 'OfficialProjectSyncDeleteManyPayload',
    backendReturn: 'const payload: OfficialProjectSyncDeleteManyPayload = { sync_source_uuids: deletedIds };',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialProjectDocumentListPayload',
    backendReturn: 'const payload: OfficialProjectDocumentListPayload = knowledge',
    frontendRequest: 'this.request<OfficialProjectDocumentListPayload>(',
  },
  {
    typeName: 'OfficialProjectDocumentResponsePayload',
    backendReturn: 'const payload: OfficialProjectDocumentResponsePayload = toOfficialProjectDocument',
    frontendRequest: 'this.request<OfficialProjectDocumentResponsePayload>(',
  },
  {
    typeName: 'OfficialProjectSyncSourceListPayload',
    backendReturn: 'const payload: OfficialProjectSyncSourceListPayload = await store.listProjectSyncSources(project.id);',
    frontendRequest: 'this.request<OfficialProjectSyncSourceListPayload>(',
  },
  {
    typeName: 'OfficialProjectSyncSourceResponsePayload',
    backendReturn: 'const payload: OfficialProjectSyncSourceResponsePayload = syncSource;',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialProjectSyncSourceDeletePayload',
    backendReturn: 'const payload: OfficialProjectSyncSourceDeletePayload = { uuid: syncSourceId };',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialProjectFileListPayload',
    backendReturn: 'const payload: OfficialProjectFileListPayload = files.map(toOfficialProjectFile);',
    frontendRequest: 'this.request<OfficialProjectFileListPayload>(',
  },
  {
    typeName: 'OfficialProjectSyncStatusPayload',
    backendReturn: 'const payload: OfficialProjectSyncStatusPayload = {',
    frontendRequest: 'this.request<OfficialProjectSyncStatusPayload>(',
  },
  {
    typeName: 'OfficialProjectSyncTriggerPayload',
    backendReturn: 'const payload: OfficialProjectSyncTriggerPayload = {',
    frontendRequest: 'this.request<OfficialProjectSyncTriggerPayload>(',
  },
  {
    typeName: 'OfficialArtifactVersionsPayload',
    backendReturn: 'const payload: OfficialArtifactVersionsPayload = {',
    frontendRequest: 'this.request<OfficialArtifactVersionsPayload>(',
  },
  {
    typeName: 'OfficialArtifactListPayload',
    backendReturn: 'const payload: OfficialArtifactListPayload = {',
    frontendRequest: 'this.request<OfficialArtifactListPayload>(',
  },
  {
    typeName: 'OfficialArtifactResponsePayload',
    backendReturn: 'const payload: OfficialArtifactResponsePayload = { artifact:',
    frontendRequest: 'this.request<OfficialArtifactResponsePayload>(',
  },
  {
    typeName: 'OfficialArtifactDownloadPayload',
    backendReturn: 'const payload: OfficialArtifactDownloadPayload = { artifact };',
    frontendRequest: 'this.request<OfficialArtifactDownloadPayload>(',
  },
  {
    typeName: 'OfficialArtifactDownloadBundlePayload',
    backendReturn: 'const payload: OfficialArtifactDownloadBundlePayload = { bundle:',
    frontendRequest: 'this.request<OfficialArtifactDownloadBundlePayload>(',
  },
  {
    typeName: 'OfficialArtifactDeletePayload',
    backendReturn: 'const payload: OfficialArtifactDeletePayload = { ok: true };',
    frontendRequest: 'this.request<OfficialArtifactDeletePayload>(',
  },
  {
    typeName: 'OfficialAttachmentListPayload',
    backendReturn: 'const payload: OfficialAttachmentListPayload = { attachments:',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialAttachmentResponsePayload',
    backendReturn: 'const payload: OfficialAttachmentResponsePayload = {',
    frontendRequest: 'this.request<OfficialAttachmentResponsePayload>(',
  },
  {
    typeName: 'OfficialAttachmentDownloadPayload',
    backendReturn: 'const payload: OfficialAttachmentDownloadPayload = { attachment };',
    frontendRequest: 'this.request<OfficialAttachmentDownloadPayload>(',
  },
  {
    typeName: 'OfficialConnectorListPayload',
    backendReturn: 'const payload: OfficialConnectorListPayload = {',
    frontendRequest: 'this.request<OfficialConnectorListPayload>(',
  },
  {
    typeName: 'OfficialConnectorResponsePayload',
    backendReturn: 'const payload: OfficialConnectorResponsePayload = { connector:',
    frontendRequest: 'this.request<OfficialConnectorResponsePayload>(',
  },
  {
    typeName: 'OfficialSkillListPayload',
    backendReturn: 'const payload: OfficialSkillListPayload = {',
    frontendRequest: 'this.request<OfficialSkillListPayload>(',
  },
  {
    typeName: 'OfficialSkillResponsePayload',
    backendReturn: 'const payload: OfficialSkillResponsePayload = { skill:',
    frontendRequest: 'this.request<OfficialSkillResponsePayload>(',
  },
  {
    typeName: 'OfficialPluginResponsePayload',
    backendReturn: 'const payload: OfficialPluginResponsePayload = { plugin:',
    frontendRequest: 'this.request<OfficialPluginResponsePayload>(',
  },
  {
    typeName: 'OfficialNotificationPreferencesPayload',
    backendReturn: 'const payload: OfficialNotificationPreferencesPayload = {',
    frontendRequest: 'this.request<OfficialNotificationPreferencesPayload>(',
  },
  {
    typeName: 'OfficialNotificationChannelsPayload',
    backendReturn: 'const payload: OfficialNotificationChannelsPayload = { channels: [] };',
    frontendRequest: 'this.request<OfficialNotificationChannelsPayload>(',
  },
  {
    typeName: 'OfficialStripeBalancePayload',
    backendReturn: 'const payload: OfficialStripeBalancePayload = {',
    frontendRequest: 'this.request<OfficialStripeBalancePayload>(',
  },
  {
    typeName: 'OfficialConsumerPricingPayload',
    backendReturn: 'const payload: OfficialConsumerPricingPayload = {',
    frontendRequest: 'this.request<OfficialConsumerPricingPayload>(',
  },
  {
    typeName: 'OfficialPausedSubscriptionDetailsPayload',
    backendReturn: 'const payload: OfficialPausedSubscriptionDetailsPayload = {',
    frontendRequest: 'this.request<OfficialPausedSubscriptionDetailsPayload>(',
  },
  {
    typeName: 'OfficialOverageCreditGrantPayload',
    backendReturn: 'const payload: OfficialOverageCreditGrantPayload = {',
    frontendRequest: 'this.request<OfficialOverageCreditGrantPayload>(',
  },
  {
    typeName: 'OfficialPrepaidCreditsPayload',
    backendReturn: 'const payload: OfficialPrepaidCreditsPayload = {',
    frontendRequest: 'this.request<OfficialPrepaidCreditsPayload>(',
  },
  {
    typeName: 'OfficialAccountInvitesPayload',
    backendReturn: 'const payload: OfficialAccountInvitesPayload = [];',
    frontendRequest: "this.request<OfficialAccountInvitesPayload>('/api/accounts/:organizationId/invites')",
  },
  {
    typeName: 'OfficialCurrentUserAccessPayload',
    backendReturn: 'function officialCurrentUserAccess(settings: SettingsState): OfficialCurrentUserAccessPayload',
    frontendRequest: "this.request<OfficialCurrentUserAccessPayload>('/api/bootstrap/:organizationId/current_user_access')",
  },
  {
    typeName: 'OfficialSubscriptionDetailsPayload',
    backendReturn: 'function officialSubscriptionDetails(_settings: SettingsState): OfficialSubscriptionDetailsPayload',
    frontendRequest: "this.request<OfficialSubscriptionDetailsPayload>('/api/organizations/:organizationId/subscription_details",
  },
  {
    typeName: 'OfficialRemoteServerListPayload',
    backendReturn: 'const payload: OfficialRemoteServerListPayload = await store.listRemoteServers();',
    frontendRequest: "this.request<OfficialRemoteServerListPayload>('/api/organizations/:organizationId/mcp/remote_servers')",
  },
  {
    typeName: 'OfficialRemoteServerResponsePayload',
    backendReturn: 'const payload: OfficialRemoteServerResponsePayload = await store.createRemoteServer',
    frontendRequest: "this.request<OfficialRemoteServerResponsePayload>('/api/organizations/:organizationId/mcp/remote_servers'",
  },
  {
    typeName: 'OfficialRemoteServerDeletePayload',
    backendReturn: 'const payload: OfficialRemoteServerDeletePayload = undefined;',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialSharesPayload',
    backendReturn: 'const payload: OfficialSharesPayload = [];',
    frontendRequest: "this.request<OfficialSharesPayload>('/api/organizations/:organizationId/shares')",
  },
  {
    typeName: 'OfficialGitHubSyncAuthPayload',
    backendReturn: 'const payload: OfficialGitHubSyncAuthPayload = {',
    frontendRequest: "this.request<OfficialGitHubSyncAuthPayload>('/api/organizations/:organizationId/sync/github/auth')",
  },
  {
    typeName: 'OfficialGitHubReposPayload',
    backendReturn: 'const payload: OfficialGitHubReposPayload = {',
    frontendRequest: "this.request<OfficialGitHubReposPayload>('/api/organizations/:organizationId/sync/github/repos')",
  },
  {
    typeName: 'OfficialPluginListPayload',
    backendReturn: 'const payload: OfficialPluginListPayload = {',
    frontendRequest: "this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins",
  },
  {
    typeName: 'OfficialMcpBootstrapPayload',
    backendReturn: 'const payload: OfficialMcpBootstrapPayload = {',
    frontendRequest: "this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap')",
  },
  {
    typeName: 'OfficialMcpBootstrapStreamEvent',
    backendReturn: 'function sendNamedEventStream(response: ServerResponse, events: OfficialMcpBootstrapStreamEvent[])',
    frontendRequest: 'this.requestEventStream<OfficialMcpBootstrapStreamEvent>(',
  },
  {
    typeName: 'OfficialOAuthTokensPayload',
    backendReturn: 'const payload: OfficialOAuthTokensPayload = {',
    frontendRequest: "this.request<OfficialOAuthTokensPayload>('/api/oauth/organizations/:organizationId/oauth_tokens",
  },
  {
    typeName: 'OfficialReferralEligibilityPayload',
    backendReturn: 'const payload: OfficialReferralEligibilityPayload = {',
    frontendRequest: "this.request<OfficialReferralEligibilityPayload>('/api/organizations/:organizationId/referral/eligibility",
  },
  {
    typeName: 'OfficialRavenEligibilityPayload',
    backendReturn: 'const payload: OfficialRavenEligibilityPayload = {',
    frontendRequest: "this.request<OfficialRavenEligibilityPayload>('/api/account/raven_eligible')",
  },
  {
    typeName: 'OfficialAccountDeletionAllowedPayload',
    backendReturn: 'const payload: OfficialAccountDeletionAllowedPayload = {',
    frontendRequest: "this.request<OfficialAccountDeletionAllowedPayload>('/api/account/deletion-allowed')",
  },
  {
    typeName: 'OfficialOrganizationsDiscoverablePayload',
    backendReturn: 'const payload: OfficialOrganizationsDiscoverablePayload = {',
    frontendRequest: "this.request<OfficialOrganizationsDiscoverablePayload>('/api/organizations/discoverable')",
  },
  {
    typeName: 'OfficialClaudeCodeUserSettingsPayload',
    backendReturn: 'const payload: OfficialClaudeCodeUserSettingsPayload = {',
    frontendRequest: "this.request<OfficialClaudeCodeUserSettingsPayload>('/api/claude_code/organizations/:organizationId/user_settings')",
  },
  {
    typeName: 'OfficialClaudeCodeRepositoryListPayload',
    backendReturn: 'const payload: OfficialClaudeCodeRepositoryListPayload = {',
    frontendRequest: "this.request<OfficialClaudeCodeRepositoryListPayload>('/api/organizations/:organizationId/code/repos?skip_status=true')",
  },
  {
    typeName: 'OfficialClaudeCodeRepositoryPayload',
    backendReturn: 'function officialClaudeCodeRepositories(_settings: SettingsState): OfficialClaudeCodeRepositoryPayload[]',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialGitHubBranchesPayload',
    backendReturn: 'function officialGitHubBranches(_provider: string, owner: string, repository: string): OfficialGitHubBranchesPayload',
    frontendRequest: 'this.request<OfficialGitHubBranchesPayload>(',
  },
  {
    typeName: 'OfficialGitHubBranchPayload',
    backendReturn: 'function officialGitHubBranches(_provider: string, owner: string, repository: string): OfficialGitHubBranchesPayload',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialBillingGiftPurchaseEligibilityPayload',
    backendReturn: 'const payload: OfficialBillingGiftPurchaseEligibilityPayload = {',
    frontendRequest: "this.request<OfficialBillingGiftPurchaseEligibilityPayload>('/api/billing/:organizationId/gift/purchase_eligibility')",
  },
  {
    typeName: 'OfficialKycStatusPayload',
    backendReturn: 'const payload: OfficialKycStatusPayload = {',
    frontendRequest: "this.request<OfficialKycStatusPayload>('/api/organizations/:organizationId/kyc_status')",
  },
  {
    typeName: 'OfficialPendingDomainClaimPayload',
    backendReturn: 'const payload: OfficialPendingDomainClaimPayload = {',
    frontendRequest: "this.request<OfficialPendingDomainClaimPayload>('/api/organizations/:organizationId/pending_domain_claim')",
  },
  {
    typeName: 'OfficialCoworkSettingsPayload',
    backendReturn: 'const payload: OfficialCoworkSettingsPayload = {',
    frontendRequest: "this.request<OfficialCoworkSettingsPayload>('/api/organizations/:organizationId/cowork_settings')",
  },
  {
    typeName: 'OfficialMemorySettingsPayload',
    backendReturn: 'const payload: OfficialMemorySettingsPayload = {',
    frontendRequest: "this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings')",
  },
  {
    typeName: 'OfficialMemoryPayload',
    backendReturn: 'const payload: OfficialMemoryPayload = {',
    frontendRequest: "this.request<OfficialMemoryPayload>('/api/organizations/:organizationId/memory')",
  },
  {
    typeName: 'OfficialMarketplaceListPayload',
    backendReturn: 'const payload: OfficialMarketplaceListPayload = {',
    frontendRequest: "this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces')",
  },
  {
    typeName: 'OfficialMarketplaceDetailPayload',
    backendReturn: 'const payload: OfficialMarketplaceDetailPayload = {',
    frontendRequest: null,
  },
  {
    typeName: 'OfficialSettingsActionResponsePayload',
    backendReturn: 'const payload: OfficialSettingsActionResponsePayload = { receipt: await store.performSettingsAction(body.action) };',
    frontendRequest: "this.request<OfficialSettingsActionResponsePayload>('/api/organizations/:organizationId/settings/actions'",
  },
  {
    typeName: 'OfficialDataExportResponsePayload',
    backendReturn: 'const payload: OfficialDataExportResponsePayload = { export: await store.exportData() };',
    frontendRequest: "this.request<OfficialDataExportResponsePayload>('/api/organizations/:organizationId/settings/export')",
  },
  {
    typeName: 'OfficialMessageResponsePayload',
    backendReturn: 'const payload: OfficialMessageResponsePayload = { message };',
    frontendRequest: 'this.request<OfficialMessageResponsePayload>(',
  },
  {
    typeName: 'OfficialSharedChatResponsePayload',
    backendReturn: 'const payload: OfficialSharedChatResponsePayload = { sharedChat };',
    frontendRequest: 'this.request<OfficialSharedChatResponsePayload>(',
  },
  {
    typeName: 'OfficialSharedChatDetailPayload',
    backendReturn: 'const payload: OfficialSharedChatDetailPayload = { sharedChat, conversation };',
    frontendRequest: 'this.request<OfficialSharedChatDetailPayload>(',
  },
  {
    typeName: 'OfficialSharedChatListPayload',
    backendReturn: 'const payload: OfficialSharedChatListPayload = {',
    frontendRequest: 'this.request<OfficialSharedChatListPayload>(path)',
  },
  {
    typeName: 'OfficialProjectConversationsPayload',
    backendReturn: 'const payload: OfficialProjectConversationsPayload = {',
    frontendRequest: 'this.request<OfficialProjectConversationsPayload>(',
  },
  {
    typeName: 'OfficialProjectKnowledgeListPayload',
    backendReturn: 'const payload: OfficialProjectKnowledgeListPayload = {',
    frontendRequest: 'this.request<OfficialProjectKnowledgeListPayload>(path)',
  },
  {
    typeName: 'OfficialProjectKnowledgeResponsePayload',
    backendReturn: 'const payload: OfficialProjectKnowledgeResponsePayload = { knowledge };',
    frontendRequest: 'this.request<OfficialProjectKnowledgeResponsePayload>(',
  },
  {
    typeName: 'OfficialProjectKnowledgeDeletePayload',
    backendReturn: 'const payload: OfficialProjectKnowledgeDeletePayload = { ok: true };',
    frontendRequest: 'this.request<OfficialProjectKnowledgeDeletePayload>(',
  },
];

const checks = [];

for (const entry of guardedRequestKeys) {
  const derivedSet = `const ${entry.setName}: ReadonlySet<string> = new Set(${entry.exportName});`;

  check(`${entry.exportName}.protocol-export`, protocolSurfaceSource.includes(`export const ${entry.exportName}`));
  check(`${entry.exportName}.backend-reexport`, backendProtocolSource.includes(entry.exportName));
  check(`${entry.exportName}.server-import`, backendServerSource.includes(entry.exportName));
  check(`${entry.exportName}.server-derived-set`, backendServerSource.includes(derivedSet), { expected: derivedSet });
  check(`${entry.exportName}.no-server-local-literal-set`, !hasLocalLiteralSet(entry.exportName), {
    forbidden: `const ${entry.exportName} = new Set([...])`,
  });
}

for (const entry of guardedRequestTypes) {
  check(
    `${entry.typeName}.protocol-export`,
    protocolSurfaceSource.includes(`export interface ${entry.typeName}`) || protocolSurfaceSource.includes(`export type ${entry.typeName}`),
  );
  check(`${entry.typeName}.backend-type-reexport`, backendProtocolSource.includes(entry.typeName));
  check(`${entry.typeName}.server-reader`, backendServerSource.includes(entry.reader), { expected: entry.reader });
}

for (const exportName of guardedProtocolExports) {
  check(`${exportName}.protocol-export`, protocolSurfaceSource.includes(`export const ${exportName}`));
  check(`${exportName}.backend-reexport`, backendProtocolSource.includes(exportName));
}

for (const entry of guardedProtocolValueSets) {
  const derivedSet = `const ${entry.setName}: ReadonlySet<string> = new Set(${entry.exportName});`;

  check(`${entry.exportName}.protocol-export`, protocolSurfaceSource.includes(`export const ${entry.exportName}`));
  check(`${entry.exportName}.backend-reexport`, backendProtocolSource.includes(entry.exportName));
  check(`${entry.exportName}.server-import`, backendServerSource.includes(entry.exportName));
  check(`${entry.exportName}.server-derived-set`, backendServerSource.includes(derivedSet), { expected: derivedSet });
  check(`${entry.exportName}.no-server-local-literal-set`, !hasLocalLiteralSet(entry.exportName), {
    forbidden: `const ${entry.exportName} = new Set([...])`,
  });
}

for (const entry of guardedResponseTypes) {
  check(
    `${entry.typeName}.protocol-export`,
    protocolSurfaceSource.includes(`export interface ${entry.typeName}`) || protocolSurfaceSource.includes(`export type ${entry.typeName}`),
  );
  check(`${entry.typeName}.backend-type-reexport`, backendProtocolSource.includes(entry.typeName));
  check(`${entry.typeName}.server-return`, backendServerSource.includes(entry.backendReturn), { expected: entry.backendReturn });
  if (entry.frontendRequest) {
    check(`${entry.typeName}.frontend-request`, workspaceBackendSource.includes(entry.frontendRequest), { expected: entry.frontendRequest });
  }
}

check(
  'CodeRoute.official-endpoint-source',
  protocolSource.includes('export interface OfficialClaudeCodeRepositoryListPayload') &&
    protocolSource.includes('export interface OfficialGitHubBranchesPayload') &&
    backendProtocolSource.includes('OfficialClaudeCodeRepositoryPayload') &&
    backendProtocolSource.includes('OfficialGitHubBranchPayload') &&
    backendServerSource.includes("if (request.method === 'GET' && suffix === 'code/repos')") &&
    backendServerSource.includes("url.pathname.match(githubOrganizationRoute('/([^/]+)/([^/]+)/([^/]+)/branches'))") &&
    backendServerSource.includes('repos: officialClaudeCodeRepositories(settings),') &&
    workspaceBackendSource.includes("this.request<OfficialClaudeCodeRepositoryListPayload>('/api/organizations/:organizationId/code/repos?skip_status=true')") &&
    workspaceBackendSource.includes('`/api/github/organizations/:organizationId/${encodeURIComponent(firstRepository.provider)}/${encodeURIComponent(firstRepository.owner)}/${encodeURIComponent(firstRepository.name)}/branches`') &&
    workspacePageSource.includes('.getCodeRoute()') &&
    workspaceMainSurfaceSource.includes('<lazyWorkspaceSurfaces.ProductSurface') &&
    workspaceMainSurfaceSource.includes('codeRepositories={codeRepositories}') &&
    workspaceMainSurfaceSource.includes('codeBranches={codeBranches}') &&
    productSurfaceSource.includes("const Surface = props.route === 'code' ? codeWorkspaceSurface : designWorkspaceSurface;") &&
    productSurfaceSource.includes('<Surface {...props} />') &&
    codeWorkspaceSurfaceSource.includes('const activeRepository = codeRepositories[0];') &&
    codeWorkspaceSurfaceSource.includes('const activeBranch = codeBranches.find((branch) => branch.default) ?? codeBranches[0];') &&
    codeWorkspaceSurfaceSource.includes('{repositoryName}') &&
    codeWorkspaceSurfaceSource.includes('{branchName}') &&
    apiContractsSource.includes('code_route_lifecycle') &&
    apiContractsSource.includes('/api/github/organizations/not-a-uuid/github/local/pretext-TUI/branches') &&
    !workspaceBackendSource.includes('/api/github/organizations/:organizationId/${encodeURIComponent(firstRepository.owner)}/${encodeURIComponent(firstRepository.name)}/branches'),
);

check(
  'OfficialAccountProfilePayload.official-preference-shape',
  /export interface OfficialAccountProfilePayload\s*{[\s\S]*work_function: string \| null;[\s\S]*conversation_preferences: Record<string, unknown> \| null;[\s\S]*locale: string;[\s\S]*onboarding_topics: string\[];[\s\S]*avatar: string \| null;[\s\S]*pixel_avatar: string \| null;[\s\S]*avatar_image_url: string \| null;[\s\S]*}/.test(protocolSource) &&
    !/export interface OfficialAccountProfilePayload\s*{[\s\S]*\baccount:/.test(protocolSource) &&
    backendServerSource.includes('work_function: settings.workDescription || null') &&
    backendServerSource.includes('function officialConversationPreferences(settings: SettingsState): Record<string, unknown> | null') &&
    apiContractsSource.includes("!hasOwn(payload, 'account')") &&
    apiContractsSource.includes('payload.conversation_preferences === null') &&
    evidenceStructureSource.includes("!Object.prototype.hasOwnProperty.call(body, 'account')"),
);

check(
  'OfficialClaudeWebExperiencePayload.no-top-level-locale',
  /export interface OfficialClaudeWebExperiencePayload\s*{\s*experiences: OfficialClaudeWebExperience\[];\s*rules: OfficialExperienceRulesPayload;\s*}/.test(protocolSource) &&
    !/function officialClaudeWebExperience[\s\S]*locale:/.test(sourceSliceBetween(backendServerSource, 'function officialClaudeWebExperience', 'function toOfficialArtifactVersion')) &&
    backendServerSource.includes("['claude_web_chat_input_nudge', 'chat-input-nudge', 'composer_nudge']") &&
    apiContractsSource.includes("hasOfficialExperienceList(body('claude_web_experience'), 11)") &&
    evidenceStructureSource.includes('body.experiences.length === 11') &&
    apiContractsSource.includes("hasOwn(body('claude_web_experience'), 'locale')") &&
    evidenceStructureSource.includes("!Object.prototype.hasOwnProperty.call(body ?? {}, 'locale')"),
);

check(
  'OfficialProjectDetailPayload.nullable-knowledge-counts',
  protocolSource.includes('docs_count: number | null;') &&
    protocolSource.includes('files_count: number | null;') &&
    workspaceBackendSource.includes('const docsCount = numberValue(payload.docs_count, 0);') &&
    workspaceBackendSource.includes('const filesCount = numberValue(payload.files_count, 0);') &&
    apiContractsSource.includes('isIntegerOrNull(projectDetailBefore?.docs_count)') &&
    projectsProtocolSource.includes('isIntegerOrNull(firstActiveProject?.docs_count)'),
);

check(
  'OfficialConversationListPayload.uses-official-data-has-more-shape',
  /export interface ConversationListPayload\s*{\s*data: ConversationSummary\[];\s*has_more: boolean;\s*}/.test(protocolSource) &&
    /export interface OfficialProjectConversationsPayload\s*{\s*data: OfficialProjectConversationRow\[];\s*pagination:\s*{\s*limit: number;\s*offset: number;\s*total: number;\s*has_more: boolean;\s*};\s*}/.test(protocolSource) &&
    backendServerSource.includes('data: pagedConversations') &&
    backendServerSource.includes('has_more: options.offset + pagedConversations.length < conversations.length') &&
    backendServerSource.includes('data: pageDetails.map(toOfficialProjectConversationRow)') &&
    backendServerSource.includes('has_more: offset + page.length < conversations.length') &&
    !backendServerSource.includes('consistency: options.consistency') &&
    workspaceBackendSource.includes('return payload.data.map(conversationSummaryFromOfficialProjectRow);') &&
    workspaceBackendSource.includes('function conversationRowsFromOfficialList(payload: OfficialConversationListPayload): ConversationSummary[]') &&
    workspaceBackendSource.includes('return payload.data;') &&
    workspaceBackendSource.includes('conversationRowsFromOfficialList(starred)') &&
    workspaceBackendSource.includes('conversationRowsFromOfficialList(unstarred)') &&
    !workspaceBackendSource.includes('payload.conversations') &&
    !workspaceBackendSource.includes('starred.conversations') &&
    !workspaceBackendSource.includes('unstarred.conversations') &&
    apiContractsSource.includes('project conversations_v2 did not return official data/pagination shape') &&
    apiContractsSource.includes("JSON.stringify(responseKeys) !== JSON.stringify(['data', 'has_more'])") &&
    evidenceStructureSource.includes("typeof body?.has_more === 'boolean'") &&
    evidenceStructureSource.includes("!Object.prototype.hasOwnProperty.call(body, 'conversations')"),
);

check(
  'ChatStreamEventType.derives-from-officialChatStreamEventTypes',
  protocolSource.includes('export type ChatStreamEventType = (typeof officialChatStreamEventTypes)[number];'),
);
check(
  'chatDetail.humanPrivacySnapshot.roundtrip',
  protocolSource.includes("privacy?: StoredMessage['privacy'];") &&
    backendServerSource.includes('...(message.privacy ? { privacy: message.privacy } : {})') &&
    workspaceBackendSource.includes('...(message.privacy ? { privacy: message.privacy } : {})'),
);
check(
  'ChatStreamPhaseEventTypes.deriveFromProtocolTuples',
  protocolSource.includes("export const officialChatStreamInitialEventTypes = ['conversation_ready', 'message_start'] as const satisfies readonly ChatStreamEventType[];") &&
    protocolSource.includes('export type ChatStreamInitialEventType = (typeof officialChatStreamInitialEventTypes)[number];') &&
    protocolSource.includes("export const officialChatStreamContentBlockEventTypes = ['content_block_start', 'content_block_delta', 'content_block_stop'] as const satisfies readonly ChatStreamEventType[];") &&
    protocolSource.includes('export type ChatStreamContentBlockEventType = (typeof officialChatStreamContentBlockEventTypes)[number];'),
);
check(
  'chatStreamPhaseEventTypes.backendReexport',
  backendProtocolSource.includes('officialChatStreamInitialEventTypes') && backendProtocolSource.includes('officialChatStreamContentBlockEventTypes'),
);
check(
  'ChatStreamTerminalEventType.derives-from-officialChatStreamTerminalEventTypes',
  protocolSource.includes("export const officialChatStreamTerminalEventTypes = ['message_stop', 'error'] as const satisfies readonly ChatStreamEventType[];") &&
    protocolSource.includes('export type ChatStreamTerminalEventType = (typeof officialChatStreamTerminalEventTypes)[number];') &&
    backendProtocolSource.includes('officialChatStreamTerminalEventTypes'),
);
check(
  'chatStreamPayloadEnums.deriveFromProtocolTuples',
  protocolSource.includes('export type ChatStreamStopReason = (typeof officialChatStreamStopReasons)[number];') &&
    protocolSource.includes('export type ChatStreamContentBlockType = (typeof officialChatStreamContentBlockTypes)[number];') &&
    protocolSource.includes('export type ChatStreamDeltaType = (typeof officialChatStreamDeltaTypes)[number];') &&
    protocolSource.includes('export type ChatStreamErrorCode = (typeof officialChatStreamErrorCodes)[number];'),
);
check(
  'chatStreamPayloadEnums.backendReexport',
  ['officialChatStreamStopReasons', 'officialChatStreamContentBlockTypes', 'officialChatStreamDeltaTypes', 'officialChatStreamErrorCodes'].every((exportName) =>
    backendProtocolSource.includes(exportName),
  ),
);
check(
  'chatStreamDeltaHelpers.single-protocol-source',
  protocolSource.includes('export function chatStreamContentBlockDelta(') &&
    protocolSource.includes('export function chatStreamContentBlockDeltaText(') &&
    protocolSource.includes('export function chatStreamMessageStopReason(') &&
    backendProtocolSource.includes('chatStreamContentBlockDelta') &&
    backendProtocolSource.includes('chatStreamContentBlockDeltaText') &&
    backendProtocolSource.includes('chatStreamMessageStopReason') &&
    backendStreamProjectionSource.includes('chatStreamContentBlockDelta(chunk.delta)') &&
    backendStreamProjectionSource.includes('chatStreamContentBlockDeltaText(chunk)') &&
    backendStreamProjectionSource.includes('chatStreamMessageStopReason(chunk)') &&
    workspaceUiMapperSource.includes('chatStreamContentBlockDeltaText(chunk)') &&
    workspaceUiMapperSource.includes('chatStreamMessageStopReason(chunk)') &&
    !backendServerSource.includes('function contentBlockDelta(') &&
    !backendServerSource.includes('function streamTextDelta(') &&
    !backendServerSource.includes('function streamStopReason(') &&
    !workspacePageSource.includes('function contentBlockDelta(') &&
    !workspacePageSource.includes('function streamTextDelta(') &&
    !workspacePageSource.includes('function streamStopReason('),
);
const retiredChatTextDeltaEventName = ['content', 'delta'].join('_');
check(
  'chatStream.rejectsLegacyContentDeltaEventName',
  [
    protocolSource,
    backendProtocolSource,
    backendServerSource,
    backendProviderSource,
    workspacePageSource,
    chatBackendSource,
    apiContractsSource,
    protocolRequestHelpersSource,
    captureProjectChatSource,
    captureAnonymousQnaSource,
    captureSharingSource,
    captureMockScenarioSource,
    captureMessageActionsSource,
    captureAttachmentSource,
    evidenceStructureSource,
    projectsProtocolSource,
  ].every((source) => !source.includes(retiredChatTextDeltaEventName)),
);
check(
  'chatStream.contractRequiredNonErrorEvents.fromProtocolTuple',
  apiContractsSource.includes("const officialNonErrorChatStreamEventTypes = officialChatStreamEventTypes.filter((eventType) => eventType !== 'error');") &&
    apiContractsSource.includes('for (const required of officialNonErrorChatStreamEventTypes)'),
);
check(
  'chatStream.contractPayloadEnums.fromProtocolTuples',
  apiContractsSource.includes('const stopReasons = new Set(officialChatStreamStopReasons);') &&
    apiContractsSource.includes('const contentBlockTypes = new Set(officialChatStreamContentBlockTypes);') &&
    apiContractsSource.includes('const deltaTypes = new Set(officialChatStreamDeltaTypes);') &&
    apiContractsSource.includes('const errorCodes = new Set(officialChatStreamErrorCodes);'),
);
check(
  'chatStream.officialStopReasonPayloadOnly',
  protocolSource.includes('stop_reason?: ChatStreamStopReason;') &&
    !protocolSource.includes("stop_reason?: ChatResponseChunk['stopReason']") &&
    !backendProviderSource.includes('stopReason:') &&
    !backendServerSource.includes('chunk.stopReason') &&
    !backendServerSource.includes('chunk.stop_reason') &&
    !workspacePageSource.includes('chunk.stopReason') &&
    !workspacePageSource.includes('chunk.stop_reason') &&
    apiContractsSource.includes("if ('stopReason' in event || 'stop_reason' in event) errors.push(`${prefix} used non-official top-level stop reason`)") &&
    apiContractsSource.includes("if ('stopReason' in event || 'stop_reason' in event || 'delta' in event) errors.push(`${prefix} used non-official stop payload`)") &&
    evidenceStructureSource.includes('message_delta used non-official top-level stop fields') &&
    evidenceStructureSource.includes('message_stop used non-official stop fields'),
);
check(
  'chatStream.terminalEvents.fromProtocolTuple',
  apiContractsSource.includes('const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);') &&
    evidenceStructureSource.includes('const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);') &&
    projectsProtocolSource.includes('const officialChatStreamTerminalEventTypeSet = new Set(officialChatStreamTerminalEventTypes);'),
);
check(
  'chatStream.phaseEvents.fromProtocolTuples',
  apiContractsSource.includes('const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);') &&
    apiContractsSource.includes('const [conversationReadyEvent, messageStartEvent] = officialChatStreamInitialEventTypes;') &&
    evidenceStructureSource.includes('const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);') &&
    evidenceStructureSource.includes('const [officialChatStreamConversationReadyEvent, officialChatStreamMessageStartEvent] = officialChatStreamInitialEventTypes;') &&
    projectsProtocolSource.includes('const officialChatStreamContentBlockEventTypeSet = new Set(officialChatStreamContentBlockEventTypes);') &&
    projectsProtocolSource.includes('const [officialChatStreamConversationReadyEvent, officialChatStreamMessageStartEvent] = officialChatStreamInitialEventTypes;'),
);
check(
  'officialArtifactUpdateKeys.protocol-reuses-create-keys',
  protocolSource.includes("export const officialArtifactUpdateKeys = [...officialArtifactCreateKeys, 'archived'] as const;"),
);
check(
  'officialSettingsWireKeys.server-settings-set',
  backendServerSource.includes('const officialSettingsKeys: ReadonlySet<string> = new Set(officialSettingsWireKeys);'),
);
check('settingsActionIds.protocol-export', protocolRootRuntimeSource.includes('export const settingsActionIds = ['));
check(
  'SettingsActionId.derives-from-settingsActionIds',
  protocolRootRuntimeSource.includes('export type SettingsActionId = (typeof settingsActionIds)[number];'),
);
check(
  'isSettingsActionId.derives-from-settingsActionIds',
  protocolRootRuntimeSource.includes('const settingsActionIdSet = new Set<string>(settingsActionIds);') &&
    protocolRootRuntimeSource.includes('export function isSettingsActionId(action: string): action is SettingsActionId'),
);
check('settingsActionIds.backend-reexport', backendProtocolSource.includes('settingsActionIds'));
check('isSettingsActionId.backend-reexport', backendProtocolSource.includes('isSettingsActionId'));
check(
  'settingsActionReceiptStatus.protocol-export',
  protocolRootRuntimeSource.includes("export type SettingsActionReceiptStatus = 'complete' | 'attention';") &&
    protocolRootRuntimeSource.includes('export const settingsActionReceiptStatusById = {') &&
    protocolRootRuntimeSource.includes('export function expectedSettingsActionReceiptStatus(action: SettingsActionId): SettingsActionReceiptStatus'),
);
check(
  'settingsActionReceiptStatus.backend-reexport',
  backendProtocolSource.includes('settingsActionReceiptStatusById') && backendProtocolSource.includes('expectedSettingsActionReceiptStatus'),
);
check(
  'settingsActionReceiptTitles.protocol-export',
  protocolRootRuntimeSource.includes('export const settingsActionReceiptTitleById = {') &&
    protocolRootRuntimeSource.includes("'logout-current-device': 'Log out'") &&
    protocolRootRuntimeSource.includes("'copy-organization-id': 'Organization ID'") &&
    protocolRootRuntimeSource.includes("'shared-chats': 'Shared chats'") &&
    !protocolSource.includes("'backend-session':") &&
    protocolRootRuntimeSource.includes('} as const satisfies Record<SettingsActionId, string>;'),
);
check(
  'settingsActionReceiptTitles.backend-reexport',
  backendProtocolSource.includes('settingsActionReceiptTitleById'),
);
check('isSettingsActionId.server-import', backendServerSource.includes('isSettingsActionId'));
check(
  'settingsActions.server-uses-protocol-predicate',
  backendServerSource.includes('if (!isSettingsActionId(body.action))') &&
    backendServerSource.includes("sendJson(response, 400, { error: 'Unknown settings action.' });"),
);
check(
  'settingsActionReceiptStatus.consumers-use-protocol-function',
  backendStoreSource.includes('expectedSettingsActionReceiptStatus') &&
    backendStoreSource.includes('status: expectedSettingsActionReceiptStatus(receipt.action),') &&
    apiContractsSource.includes('expectedSettingsActionReceiptStatus(actionId)') &&
    evidenceStructureSource.includes('expectedSettingsActionReceiptStatus(actionId)'),
);
check(
  'settingsActionReceiptTitles.consumers-use-protocol-map',
  backendStoreSource.includes('settingsActionReceiptTitleById') &&
    backendStoreSource.includes('title: settingsActionReceiptTitleById[action],') &&
    apiContractsSource.includes('settingsActionReceiptTitleById') &&
    apiContractsSource.includes('const expectedTitle = settingsActionReceiptTitleById[actionId];'),
);
check(
  'settingsActiveSessions.frontend-uses-official-active-sessions-only',
  workspacePageSource.includes('const accountSessions = workspace?.session.accountSessions ?? [];') &&
    workspaceBackendSource.includes('accountSessions: accountSessionsFromOfficial(activeSessions),') &&
    workspaceBackendSource.includes('function accountSessionsFromOfficial(payload: OfficialActiveSessionsPayload): AccountSessionSummary[]') &&
    !workspacePageSource.includes('fallbackAccountSessions') &&
    !workspacePageSource.includes('fallback-browser-session') &&
    !workspacePageSource.includes('fallback-backend-session') &&
    !protocolSource.includes("'backend-session'"),
);
check(
  'sessionBootstrap.frontend-has-no-local-session-fallbacks',
  workspaceUiMapperSource.includes('export const workspaceDefaultSettingsState = defaultSettingsState;') &&
    workspaceUiMapperSource.includes('export const workspaceDefaultModels = defaultClaudeModels;') &&
    workspaceUiMapperSource.includes('export const workspaceDefaultSessionCapabilities = defaultSessionCapabilities;') &&
    workspacePageSource.includes('const settings = workspaceUi.toSettingsSummary(workspace?.session.settings ?? workspaceUi.workspaceDefaultSettingsState);') &&
    workspacePageSource.includes('const models = workspace?.session.models ?? workspaceUi.workspaceDefaultModels;') &&
    workspacePageSource.includes('const capabilities = workspace?.session.capabilities ?? workspaceUi.workspaceDefaultSessionCapabilities;') &&
    !workspacePageSource.includes('fallbackSettings') &&
    !workspacePageSource.includes('fallbackModels') &&
    !workspacePageSource.includes('fallbackCapabilities'),
);
check(
  'sessionBootstrap.capabilities-use-protocol-default',
  protocolRootRuntimeSource.includes('export const defaultSessionCapabilities: SessionCapabilities = {') &&
    backendProtocolSource.includes('defaultSessionCapabilities') &&
    workspaceBackendSource.includes('...defaultSessionCapabilities') &&
    backendServerSource.includes('...defaultSessionCapabilities'),
);
check(
  'settingsActionCoverageMaps.protocol-export',
  protocolSource.includes('export const settingsActionContractScenarioById = {') &&
    protocolSource.includes("settings_general_account_lifecycle") &&
    protocolSource.includes('export const settingsActionEvidenceDirById = {') &&
    protocolSource.includes("settings-capabilities-developer") &&
    protocolSource.includes('} as const satisfies Record<SettingsActionId, string>;'),
);
check(
  'settingsActionCoverageMaps.backend-reexport',
  backendProtocolSource.includes('settingsActionContractScenarioById') &&
    backendProtocolSource.includes('settingsActionEvidenceDirById'),
);
check(
  'settingsActionCoverageMaps.verifiers-use-protocol-maps',
  apiContractsSource.includes('settingsActionContractScenarioById') &&
    !apiContractsSource.includes('const settingsActionContractScenarioById = {') &&
    evidenceStructureSource.includes('settingsActionEvidenceDirById') &&
    evidenceStructureSource.includes('const settingsActionEvidenceDirs = settingsActionEvidenceDirById;'),
);
check(
  'settingsActionRequestHelper.protocol-source',
  protocolSource.includes('export function officialSettingsActionRequestBody(action: SettingsActionId): OfficialSettingsActionRequest') &&
    backendProtocolSource.includes('officialSettingsActionRequestBody') &&
    protocolRequestHelpersSource.includes('officialSettingsActionRequestBody') &&
    protocolRequestHelpersSource.includes('settingsActionIds') &&
    protocolRequestHelpersSource.includes('export function settingsActionRequestBody(action, options = {})') &&
    protocolRequestHelpersSource.includes('return officialSettingsActionRequestBody(action);') &&
    protocolRequestHelpersSource.includes('const knownAction = settingsActionIds.includes(action);'),
);
check(
  'settingsBackendValidation.protocol-builder-use',
  backendServerSource.includes('officialSettingsUpdateRequestBody(body)') &&
    backendServerSource.includes('settings update request body does not match official contract') &&
    backendServerSource.includes('officialSettingsActionRequestBody(body.action)') &&
    backendServerSource.includes('settings action request body does not match official contract'),
);
check(
  'authStartRequestHelper.protocol-source',
  protocolAuthSource.includes('export function officialAuthStartRequestBody(body: OfficialAuthStartRequest): OfficialAuthStartRequest') &&
    protocolSource.includes("} from './auth.ts';") &&
    backendProtocolSource.includes('officialAuthStartRequestBody') &&
    protocolRequestHelpersSource.includes('officialAuthStartRequestBody') &&
    protocolRequestHelpersSource.includes('export function authStartRequestBody(body)') &&
    protocolRequestHelpersSource.includes('return officialAuthStartRequestBody(body);'),
);
check(
  'chatArtifactRequestHelpers.protocol-source',
  protocolSource.includes('export function officialChatCompletionRequestBody(') &&
    protocolSource.includes('export interface OfficialChatCompletionRequestBodyOptions') &&
    protocolSource.includes('export function officialChatCompletionFollowupRequestBody(') &&
    protocolSource.includes('Chat completion request create_conversation_params.model must match model') &&
    backendProtocolSource.includes('officialChatCompletionRequestBody') &&
    backendProtocolSource.includes('officialChatCompletionFollowupRequestBody') &&
    backendProtocolSource.includes('OfficialChatCompletionRequestBodyOptions') &&
    protocolRequestHelpersSource.includes('officialChatCompletionRequestBody') &&
    protocolRequestHelpersSource.includes('officialChatCompletionFollowupRequestBody') &&
    protocolRequestHelpersSource.includes('officialConsumerPricingRequestBody') &&
    protocolRequestHelpersSource.includes('officialNotificationChannelsRequestBody') &&
    protocolRequestHelpersSource.includes('officialConversationTitleRequestBody') &&
    protocolRequestHelpersSource.includes('officialConversationUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialMessageUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialArtifactCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialArtifactUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialArtifactDownloadBundleRequestBody') &&
    protocolRequestHelpersSource.includes('officialAttachmentCreateRequestBody') &&
    protocolRequestHelpersSource.includes('export function chatCompletionRequestBody(body, options = {})') &&
    protocolRequestHelpersSource.includes('export function chatCompletionFollowupRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function consumerPricingRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function notificationChannelsRequestBody()') &&
    protocolRequestHelpersSource.includes('export function messageUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function conversationTitleRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function conversationUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function attachmentCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function artifactCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function artifactUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function artifactDownloadBundleRequestBody(body)') &&
    protocolRequestHelpersSource.includes('return officialChatCompletionRequestBody(body, options);') &&
    protocolRequestHelpersSource.includes('return officialChatCompletionFollowupRequestBody(body);'),
);
check(
  'chatCompletionBackendValidation.protocol-builder-use',
  backendServerSource.includes('officialChatCompletionRequestBody') &&
    backendServerSource.includes('officialChatCompletionFollowupRequestBody') &&
    backendServerSource.includes('function validateOfficialChatCompletionRequest(body: OfficialChatCompletionRequest | OfficialChatCompletionFollowupRequest)') &&
    backendServerSource.includes('officialChatCompletionFollowupRequestBody(body);') &&
    backendServerSource.includes('officialChatCompletionRequestBody(body, {') &&
    backendServerSource.includes('requireProjectUuid: typeof body.create_conversation_params.project_uuid ===') &&
    backendServerSource.includes('completion request body does not match official contract'),
);
check(
  'projectRequestHelpers.protocol-source',
  protocolSource.includes('export function officialProjectMutationRequestBody(') &&
    protocolSource.includes('export function officialProjectGDriveSyncCreateRequestBody(config: OfficialProjectGDriveSyncConfig)') &&
    protocolSource.includes('export function officialProjectMcpResourceSyncCreateRequestBody(config: OfficialProjectMcpResourceSyncConfig)') &&
    backendProtocolSource.includes('officialProjectMutationRequestBody') &&
    backendProtocolSource.includes('officialProjectGDriveSyncCreateRequestBody') &&
    backendProtocolSource.includes('officialProjectMcpResourceSyncCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectMutationRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectDocumentCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectKnowledgeCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectSyncCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectGitHubSyncCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectGDriveSyncCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectMcpResourceSyncCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectSyncUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectSyncDeleteManyRequestBody') &&
    protocolRequestHelpersSource.includes('officialProjectSyncTriggerRequestBody') &&
    protocolRequestHelpersSource.includes('export function projectMutationRequestBody(body, requiredKeys = [])') &&
    protocolRequestHelpersSource.includes('export function projectDocumentCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function projectKnowledgeCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function projectSyncCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function projectGitHubSyncCreateRequestBody(config)') &&
    protocolRequestHelpersSource.includes('export function projectGDriveSyncCreateRequestBody(config)') &&
    protocolRequestHelpersSource.includes('export function projectMcpResourceSyncCreateRequestBody(config)') &&
    protocolRequestHelpersSource.includes('export function projectSyncUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function projectSyncDeleteManyRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function projectSyncTriggerRequestBody(body)') &&
    protocolRequestHelpersSource.includes('return officialProjectGitHubSyncCreateRequestBody(config);') &&
    protocolRequestHelpersSource.includes('return officialProjectGDriveSyncCreateRequestBody(config);') &&
    protocolRequestHelpersSource.includes('return officialProjectMcpResourceSyncCreateRequestBody(config);') &&
    protocolRequestHelpersSource.includes('return officialProjectSyncTriggerRequestBody(body);') &&
    protocolSource.includes("Project sync create request uses unsupported sync_source_type") &&
    protocolSource.includes('Project sync trigger request projectUuid is required') &&
    protocolSource.includes("Project sync update request uses unsupported status.state"),
);
check(
  'projectsBackendValidation.protocol-builder-use',
  backendServerSource.includes('officialProjectMutationRequestBody(body)') &&
    backendServerSource.includes('project mutation request body does not match official contract') &&
    backendServerSource.includes('officialProjectDocumentCreateRequestBody(body)') &&
    backendServerSource.includes('project document request body does not match official contract') &&
    backendServerSource.includes('officialProjectKnowledgeCreateRequestBody(body)') &&
    backendServerSource.includes('project knowledge request body does not match official contract') &&
    backendServerSource.includes('officialProjectSyncCreateRequestBody(body)') &&
    backendServerSource.includes('project sync create request body does not match official contract') &&
    backendServerSource.includes('officialProjectGitHubSyncCreateRequestBody(body.sync_source_config as OfficialProjectGitHubSyncConfig)') &&
    backendServerSource.includes('officialProjectGDriveSyncCreateRequestBody(body.sync_source_config as OfficialProjectGDriveSyncConfig)') &&
    backendServerSource.includes('officialProjectMcpResourceSyncCreateRequestBody(body.sync_source_config as OfficialProjectMcpResourceSyncConfig)') &&
    backendServerSource.includes('project sync ${body.sync_source_type} config does not match official contract') &&
    backendServerSource.includes('officialProjectSyncUpdateRequestBody(body)') &&
    backendServerSource.includes('project sync update request body does not match official contract') &&
    backendServerSource.includes('officialProjectSyncDeleteManyRequestBody(body)') &&
    backendServerSource.includes('project sync delete_many request body does not match official contract') &&
    backendServerSource.includes('officialProjectSyncTriggerRequestBody(body)') &&
    backendServerSource.includes('project sync trigger request body does not match official contract') &&
    workspaceBackendSource.includes('body: JSON.stringify(officialProjectSyncTriggerRequestBody({ projectUuid: projectId }))'),
);
check(
  'projectsSyncTriggerFanout.protocol-builder-use',
  apiContractsSource.includes("{ id: 'project_sync_post', method: 'POST', path: `${projectPath}/sync`, body: projectSyncTriggerRequestBody({ projectUuid: projectId }) }") &&
    captureProjectsLifecycleSource.includes('projectSyncTriggerRequestBody,') &&
    captureProjectsLifecycleSource.includes("{ id: 'create_project_sync_post', method: 'POST', path: `${projectPath}/sync`, body: projectSyncTriggerRequestBody({ projectUuid: projectId }) }"),
);
check(
  'artifactAttachmentConnectorSkillBackendValidation.protocol-builder-use',
  backendServerSource.includes('officialArtifactDownloadBundleRequestBody(body)') &&
    backendServerSource.includes('artifact download bundle request body does not match official contract') &&
    backendServerSource.includes('officialArtifactCreateRequestBody(body)') &&
    backendServerSource.includes('artifact create request body does not match official contract') &&
    backendServerSource.includes('officialArtifactUpdateRequestBody(body)') &&
    backendServerSource.includes('artifact update request body does not match official contract') &&
    backendServerSource.includes('officialAttachmentCreateRequestBody(body)') &&
    backendServerSource.includes('attachment create request body does not match official contract') &&
    backendServerSource.includes('officialConnectorCreateRequestBody(body)') &&
    backendServerSource.includes('connector create request body does not match official contract') &&
    backendServerSource.includes('officialConnectorUpdateRequestBody(body)') &&
    backendServerSource.includes('connector update request body does not match official contract') &&
    backendServerSource.includes('officialSkillCreateRequestBody(body)') &&
    backendServerSource.includes('skill create request body does not match official contract') &&
    backendServerSource.includes('officialSkillUpdateRequestBody(body)') &&
    backendServerSource.includes('skill update request body does not match official contract') &&
    backendServerSource.includes('officialPluginCreateRequestBody(body)') &&
    backendServerSource.includes('plugin create request body does not match official contract') &&
    backendServerSource.includes('officialPluginUpdateRequestBody(body)') &&
    backendServerSource.includes('plugin update request body does not match official contract'),
);
check(
  'authBillingNotificationMessageConversationRemoteBackendValidation.protocol-builder-use',
  backendServerSource.includes('officialAuthStartRequestBody(body)') &&
    backendServerSource.includes('auth start request body does not match official contract') &&
    backendServerSource.includes('officialConsumerPricingRequestBody(body)') &&
    backendServerSource.includes('consumer pricing request body does not match official contract') &&
    backendServerSource.includes('officialNotificationChannelsRequestBody()') &&
    backendServerSource.includes('notification channels request body does not match official contract') &&
    backendServerSource.includes('officialMessageUpdateRequestBody(body)') &&
    backendServerSource.includes('message update request body does not match official contract') &&
    backendServerSource.includes('officialConversationTitleRequestBody(body)') &&
    backendServerSource.includes('conversation title request body does not match official contract') &&
    backendServerSource.includes('officialConversationUpdateRequestBody(body)') &&
    backendServerSource.includes('conversation update request body does not match official contract') &&
    backendServerSource.includes('officialRemoteServerCreateRequestBody(body)') &&
    backendServerSource.includes('remote server create request body does not match official contract'),
);
check(
  'projectGitHubSyncConfig.protocol-source',
  protocolSource.includes('export interface OfficialProjectGitHubSyncConfig') &&
    protocolSource.includes('repo: string;') &&
    protocolSource.includes('branch: string;') &&
    protocolSource.includes('path: string;') &&
    backendProtocolSource.includes('OfficialProjectGitHubSyncConfig'),
);
check(
  'projectGDriveSyncConfig.protocol-source',
  protocolSource.includes('export interface OfficialProjectGDriveSyncConfig') &&
    protocolSource.includes('uri: string;') &&
    protocolSource.includes('title: string;') &&
    protocolSource.includes('provider?: string;') &&
    protocolSource.includes('export function officialProjectGDriveSyncCreateRequestBody') &&
    backendProtocolSource.includes('OfficialProjectGDriveSyncConfig'),
);
check(
  'projectMcpResourceSyncConfig.protocol-source',
  protocolSource.includes('export interface OfficialProjectMcpResourceSyncConfig') &&
    protocolSource.includes('server_uuid: string;') &&
    protocolSource.includes('resource: Record<string, unknown>;') &&
    protocolSource.includes('export function officialProjectMcpResourceSyncCreateRequestBody') &&
    backendProtocolSource.includes('OfficialProjectMcpResourceSyncConfig'),
);
check(
  'projectSyncSourceLabels.protocol-source',
  protocolSource.includes('export const officialProjectSyncSourceLabels: Record<OfficialProjectSyncSourceType, string>') &&
    protocolSource.includes('export function officialProjectSyncSourceLabel(type: OfficialProjectSyncSourceType): string') &&
    backendProtocolSource.includes('officialProjectSyncSourceLabels') &&
    backendProtocolSource.includes('officialProjectSyncSourceLabel') &&
    backendStoreSource.includes('officialProjectSyncSourceLabel') &&
    backendStoreSource.includes('resource?.name ?? resource?.uri') &&
    workspaceUiMapperSource.includes('officialProjectSyncSourceLabel(item.type)') &&
    !viewMetadataSource.includes('projectSyncSourceLabels') &&
    projectSurfacesSource.includes('function projectSyncSourceIconFor(type: ProjectSyncSourceType): LucideIcon'),
);
check(
  'projectAccessPermissions.protocol-source',
  protocolSource.includes('export const officialProjectPermission = {') &&
    protocolSource.includes('export const officialProjectPermissions = [') &&
    protocolSource.includes("membersManage: 'chat_project:members:manage'") &&
    protocolSource.includes("settingsEdit: 'chat_project:settings:edit'") &&
    protocolSource.includes("knowledgeEdit: 'chat_project:knowledge:edit'") &&
    backendProtocolSource.includes('officialProjectPermission') &&
    backendProtocolSource.includes('officialProjectPermissions') &&
    backendServerSource.includes('officialProjectPermissions') &&
    backendServerSource.includes('permissions: [...officialProjectPermissions]') &&
    !backendServerSource.includes("const officialProjectPermissions = [") &&
    viewMetadataSource.includes("settingsEdit: 'chat_project:settings:edit'") &&
    viewMetadataSource.includes("knowledgeEdit: 'chat_project:knowledge:edit'") &&
    viewMetadataSource.includes("membersManage: 'chat_project:members:manage'") &&
    projectSurfacesSource.includes('hasProjectPermission(projectPermission.settingsEdit)') &&
    projectSurfacesSource.includes('hasProjectPermission(projectPermission.knowledgeEdit)') &&
    projectSurfacesSource.includes('hasProjectPermission(projectPermission.membersManage)'),
);
check(
  'connectorSkillRemoteRequestHelpers.protocol-source',
  protocolSource.includes('export function officialConnectorCreateRequestBody') &&
    protocolSource.includes('export function officialRemoteServerCreateRequestBody') &&
    protocolSource.includes('export function officialPluginCreateRequestBody') &&
    protocolSource.includes('export function officialPluginUpdateRequestBody') &&
    backendProtocolSource.includes('officialConnectorCreateRequestBody') &&
    backendProtocolSource.includes('officialRemoteServerCreateRequestBody') &&
    backendProtocolSource.includes('officialPluginCreateRequestBody') &&
    backendProtocolSource.includes('officialPluginUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialConnectorCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialConnectorUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialSkillCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialSkillUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialPluginCreateRequestBody') &&
    protocolRequestHelpersSource.includes('officialPluginUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialRemoteServerCreateRequestBody') &&
    protocolRequestHelpersSource.includes('export function connectorCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function connectorUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function skillCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function skillUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function pluginCreateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function pluginUpdateRequestBody(body)') &&
    protocolRequestHelpersSource.includes('export function remoteServerCreateRequestBody(body)') &&
    protocolSource.includes('Remote server create request must keep OAuth client id and secret together'),
);
check(
  'settingsUpdateRequestHelper.protocol-source',
  protocolRequestHelpersSource.includes('export function settingsUpdateRequestBody(input)') &&
    protocolSource.includes('export function officialSettingsUpdateRequestBody(body: OfficialSettingsUpdateRequest): OfficialSettingsUpdateRequest') &&
    backendProtocolSource.includes('officialSettingsUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('officialSettingsUpdateRequestBody') &&
    protocolRequestHelpersSource.includes('return officialSettingsUpdateRequestBody(body);') &&
    protocolRequestHelpersSource.includes('function isSettingsUpdateBody(input)') &&
    protocolRequestHelpersSource.includes("Object.hasOwn(input, 'settings')"),
);
check(
  'protocolRequestHelpers.delegates-no-local-key-validator',
  !protocolRequestHelpersSource.includes('function officialRequestBody') &&
    !protocolRequestHelpersSource.includes('function assertAllowedRequestKeys') &&
    !protocolRequestHelpersSource.includes('function assertOfficialRequestKeys') &&
    !protocolRequestHelpersSource.includes('function assertRequiredRequestKeys'),
);
check(
  'settingsActionRequestHelper.contracts-use-shared-helper',
  apiContractsSource.includes("} from './protocol-request-helpers.mjs';") &&
    apiContractsSource.includes('settingsActionRequestBody') &&
    apiContractsSource.includes('settingsUpdateRequestBody') &&
    !apiContractsSource.includes('function settingsActionRequestBody(action, options = {})') &&
    !apiContractsSource.includes('function settingsUpdateRequestBody(body)') &&
    !apiContractsSource.includes('officialSettingsActionKeys,') &&
    !apiContractsSource.includes('officialSettingsWireKeys,') &&
    apiContractsSource.includes("settingsActionRequestBody('shared-chats')") &&
    apiContractsSource.includes('const updateRequest = settingsUpdateRequestBody({') &&
    apiContractsSource.includes("settingsActionRequestBody('logout-official-session', { allowUnknown: true })"),
);
check(
  'chatArtifactRequestHelpers.contracts-use-shared-helper',
    apiContractsSource.includes("} from './protocol-request-helpers.mjs';") &&
    apiContractsSource.includes('chatCompletionRequestBody') &&
    apiContractsSource.includes('chatCompletionFollowupRequestBody') &&
    apiContractsSource.includes('consumerPricingRequestBody') &&
    apiContractsSource.includes('notificationChannelsRequestBody') &&
    apiContractsSource.includes('messageUpdateRequestBody') &&
    apiContractsSource.includes('conversationTitleRequestBody') &&
    apiContractsSource.includes('conversationUpdateRequestBody') &&
    apiContractsSource.includes('attachmentCreateRequestBody') &&
    apiContractsSource.includes('artifactCreateRequestBody') &&
    apiContractsSource.includes('artifactUpdateRequestBody') &&
    apiContractsSource.includes('artifactDownloadBundleRequestBody') &&
    !apiContractsSource.includes('function chatCompletionRequestBody') &&
    !apiContractsSource.includes('function chatCompletionFollowupRequestBody') &&
    !apiContractsSource.includes('function consumerPricingRequestBody') &&
    !apiContractsSource.includes('function notificationChannelsRequestBody') &&
    !apiContractsSource.includes('function messageUpdateRequestBody') &&
    !apiContractsSource.includes('function conversationTitleRequestBody') &&
    !apiContractsSource.includes('function conversationUpdateRequestBody') &&
    !apiContractsSource.includes('function attachmentCreateRequestBody') &&
    !apiContractsSource.includes('function artifactCreateRequestBody') &&
    !apiContractsSource.includes('function artifactUpdateRequestBody') &&
    !apiContractsSource.includes('function artifactDownloadBundleRequestBody') &&
    !apiContractsSource.includes('function officialRequestBody') &&
    !apiContractsSource.includes('officialChatCompletionKeys,') &&
    !apiContractsSource.includes('officialChatCompletionCreateConversationKeys,') &&
    !apiContractsSource.includes('officialChatCompletionFollowupKeys,') &&
    !apiContractsSource.includes('officialConsumerPricingKeys,') &&
    !apiContractsSource.includes('officialNotificationChannelsKeys,') &&
    !apiContractsSource.includes('officialConversationTitleKeys,') &&
    !apiContractsSource.includes('officialConversationUpdateKeys,') &&
    !apiContractsSource.includes('officialMessageUpdateKeys,') &&
    !apiContractsSource.includes('officialArtifactCreateKeys,') &&
    !apiContractsSource.includes('officialArtifactUpdateKeys,') &&
    !apiContractsSource.includes('officialArtifactDownloadBundleKeys,') &&
    !apiContractsSource.includes('officialAttachmentCreateKeys,'),
);
check(
  'projectRequestHelpers.contracts-use-shared-helper',
  apiContractsSource.includes("} from './protocol-request-helpers.mjs';") &&
    apiContractsSource.includes('projectMutationRequestBody') &&
    apiContractsSource.includes('projectDocumentCreateRequestBody') &&
    apiContractsSource.includes('projectKnowledgeCreateRequestBody') &&
    apiContractsSource.includes('projectGitHubSyncCreateRequestBody') &&
    apiContractsSource.includes('projectGDriveSyncCreateRequestBody') &&
    apiContractsSource.includes('projectMcpResourceSyncCreateRequestBody') &&
    apiContractsSource.includes('projectSyncCreateRequestBody') &&
    apiContractsSource.includes('projectSyncUpdateRequestBody') &&
    apiContractsSource.includes('projectSyncDeleteManyRequestBody') &&
    apiContractsSource.includes('projectSyncTriggerRequestBody') &&
    !apiContractsSource.includes('function projectMutationRequestBody') &&
    !apiContractsSource.includes('function projectDocumentCreateRequestBody') &&
    !apiContractsSource.includes('function projectKnowledgeCreateRequestBody') &&
    !apiContractsSource.includes('function projectGitHubSyncCreateRequestBody') &&
    !apiContractsSource.includes('function projectGDriveSyncCreateRequestBody') &&
    !apiContractsSource.includes('function projectMcpResourceSyncCreateRequestBody') &&
    !apiContractsSource.includes('function projectSyncCreateRequestBody') &&
    !apiContractsSource.includes('function projectSyncUpdateRequestBody') &&
    !apiContractsSource.includes('function projectSyncDeleteManyRequestBody') &&
    !apiContractsSource.includes('function projectSyncTriggerRequestBody') &&
    !apiContractsSource.includes('officialProjectMutationKeys,') &&
    !apiContractsSource.includes('officialProjectDocumentCreateKeys,') &&
    !apiContractsSource.includes('officialProjectKnowledgeCreateKeys,') &&
    !apiContractsSource.includes('officialProjectSyncCreateKeys,') &&
    !apiContractsSource.includes('officialProjectSyncUpdateKeys,') &&
    !apiContractsSource.includes('officialProjectSyncDeleteManyKeys,') &&
    !apiContractsSource.includes('officialProjectSyncTriggerKeys,') &&
    !apiContractsSource.includes('officialProjectSyncSourceTypes,') &&
    !apiContractsSource.includes('officialProjectSyncStatusStates,'),
);
check(
  'connectorSkillRemoteRequestHelpers.contracts-use-shared-helper',
  apiContractsSource.includes("} from './protocol-request-helpers.mjs';") &&
    apiContractsSource.includes('connectorCreateRequestBody') &&
    apiContractsSource.includes('connectorUpdateRequestBody') &&
    apiContractsSource.includes('skillCreateRequestBody') &&
    apiContractsSource.includes('skillUpdateRequestBody') &&
    apiContractsSource.includes('pluginCreateRequestBody') &&
    apiContractsSource.includes('pluginUpdateRequestBody') &&
    apiContractsSource.includes('remoteServerCreateRequestBody') &&
    !apiContractsSource.includes('function connectorCreateRequestBody') &&
    !apiContractsSource.includes('function connectorUpdateRequestBody') &&
    !apiContractsSource.includes('function skillCreateRequestBody') &&
    !apiContractsSource.includes('function skillUpdateRequestBody') &&
    !apiContractsSource.includes('function pluginCreateRequestBody') &&
    !apiContractsSource.includes('function pluginUpdateRequestBody') &&
    !apiContractsSource.includes('function remoteServerCreateRequestBody') &&
    !apiContractsSource.includes('officialConnectorCreateKeys,') &&
    !apiContractsSource.includes('officialConnectorUpdateKeys,') &&
    !apiContractsSource.includes('officialSkillCreateKeys,') &&
    !apiContractsSource.includes('officialSkillUpdateKeys,') &&
    !apiContractsSource.includes('officialPluginCreateKeys,') &&
    !apiContractsSource.includes('officialPluginUpdateKeys,') &&
    !apiContractsSource.includes('officialRemoteServerCreateKeys,'),
);
check(
  'connectorSkillRequestHelpers.capture-use-shared-helper',
  captureConnectorsSkillsSource.includes("from './protocol-request-helpers.mjs';") &&
    captureConnectorsSkillsSource.includes('const connectorCreateRequest = connectorCreateRequestBody({') &&
    captureConnectorsSkillsSource.includes("const connectorConnectedRequest = connectorUpdateRequestBody({ status: 'connected' });") &&
    captureConnectorsSkillsSource.includes('const skillCreateRequest = skillCreateRequestBody({') &&
    captureConnectorsSkillsSource.includes("const skillDisabledRequest = skillUpdateRequestBody({ status: 'disabled' });") &&
    captureConnectorsSkillsSource.includes("const skillEnabledRequest = skillUpdateRequestBody({ status: 'enabled' });") &&
    captureConnectorsSkillsSource.includes('const pluginCreateRequest = pluginCreateRequestBody({') &&
    captureConnectorsSkillsSource.includes("const pluginDisabledRequest = pluginUpdateRequestBody({ status: 'disabled' });") &&
    captureConnectorsSkillsSource.includes("const pluginEnabledRequest = pluginUpdateRequestBody({ status: 'enabled' });") &&
    !captureConnectorsSkillsSource.includes("const connectorConnectedRequest = { status: 'connected' };") &&
    !captureConnectorsSkillsSource.includes("const skillEnabledRequest = { status: 'enabled' };") &&
    !captureConnectorsSkillsSource.includes("const pluginEnabledRequest = { status: 'enabled' };"),
);
check(
  'customConnectorRequestHelpers.project-capture-use-shared-helper',
  captureProjectConnectorSource.includes("from './protocol-request-helpers.mjs';") &&
    captureProjectConnectorSource.includes("from './evidence-sanitizers.mjs';") &&
    captureProjectConnectorSource.includes('remoteServerCreateRequestBody({') &&
    captureProjectConnectorSource.includes('sanitizeEvidencePayload(value') &&
    !captureProjectConnectorSource.includes("requestBody: {\n      name: 'Protocol capture connector") &&
    !captureProjectConnectorSource.includes("requestBody: {\n      name: 'Protocol OAuth connector"),
);
check(
  'projectRequestHelpers.capture-use-shared-helper',
  captureProjectsLifecycleSource.includes("from './protocol-request-helpers.mjs';") &&
    captureProjectsLifecycleSource.includes('projectGitHubSyncCreateRequestBody,') &&
    captureProjectsLifecycleSource.includes('projectGDriveSyncCreateRequestBody,') &&
    captureProjectsLifecycleSource.includes('projectMcpResourceSyncCreateRequestBody,') &&
    captureProjectsLifecycleSource.includes('const createdProjectRequest = projectMutationRequestBody({') &&
    captureProjectsLifecycleSource.includes('const docCreateRequest = projectDocumentCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const persistentDocRequest = projectDocumentCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const fileKnowledgeRequest = projectKnowledgeCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const syncCreateRequest = projectGitHubSyncCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const syncCreateARequest = projectGDriveSyncCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const syncCreateBRequest = projectMcpResourceSyncCreateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const syncUpdateRequest = projectSyncUpdateRequestBody({') &&
    captureProjectsLifecycleSource.includes('const syncDeleteManyRequest = projectSyncDeleteManyRequestBody({') &&
    captureProjectsLifecycleSource.includes('const starRequest = projectMutationRequestBody({') &&
    captureProjectsLifecycleSource.includes('const archiveRequest = projectMutationRequestBody({') &&
    !captureProjectsLifecycleSource.includes("const createdProjectRequest = {\n    name: 'Controlled projects lifecycle'"),
);
check(
  'projectConversations.detail-uses-project-endpoint-source',
    workspaceBackendSource.includes('projectConversations: ConversationSummary[];') &&
    workspaceBackendSource.includes('projectConversations: [],') &&
    workspacePageSource.includes('const projectConversations = (workspace?.projectConversations ?? []).map((conversation) => toConversationItem(conversation, projectNameById));') &&
    workspacePageSource.includes('projectConversations,') &&
    workspacePageSource.includes('projectConversations: mergeById(') &&
    workspacePageSource.includes('current.projectConversations.filter((conversation) => conversation.projectId !== projectId)') &&
    workspacePageSource.includes("if (route !== 'projects' || !activeProjectId || !workspaceLoaded) return;") &&
    workspacePageSource.includes('}, [activeProjectId, route, workspace?.projectAccess, workspaceAdapter, workspaceLoaded]);') &&
    projectSurfacesSource.includes('projectConversations: WorkspaceListItem[];') &&
    projectSurfacesSource.includes('const visibleProjectConversations = projectConversationItems(project.id, projectConversations);') &&
    projectSurfacesSource.includes('export function projectConversationItems(projectId: string, conversations: WorkspaceListItem[])') &&
    !/id: 'conv-welcome'[\s\S]*?projectId: 'proj-evidence-review'[\s\S]*?messages:/.test(backendStoreSource) &&
    !/function ProjectDetailSurface\([\s\S]*?conversations,\s*[\s\S]*?\}\s*:\s*\{[\s\S]*?conversations: WorkspaceListItem\[\];[\s\S]*?\}\)/.test(assistantWorkspaceSource),
);
check(
  'projectConversations.browser-smoke-nonempty-list-source',
    smokeProjectsSource.includes('createProjectConversationListSmokeProject') &&
    smokeProjectsSource.includes('const projectConversationDetailUrl = `http://127.0.0.1:${webPort}/project/${encodeURIComponent(projectConversationListSmokeProject.projectId)}`;') &&
    smokeProjectsSource.includes('const projectComposerSend = await captureProjectComposerSend(cdp, sessionId, projectConversationDetailUrl, projectConversationListSmokeProject.projectId);') &&
    smokeProjectsSource.includes('projectComposerSend.seededConversation') &&
    smokeProjectsSource.includes('captureProjectConversationList(') &&
    smokeProjectsSource.includes('projectMutationRequestBody') &&
    smokeProjectsSource.includes('/\\\\/chat_conversations\\\\/[^/?]+\\\\/completion$/.test(event.path)') &&
    smokeProjectsSource.includes('event.requestBody?.create_conversation_params?.project_uuid === expectedProjectId') &&
    smokeProjectsSource.includes('completionCreateParams') &&
    smokeProjectsSource.includes('completionPrompt: completionEvent.requestBody?.prompt ?? null') &&
    smokeProjectsSource.includes('completionAttachmentsCount: completionEvent.requestBody?.attachments?.length ?? null') &&
    smokeProjectsSource.includes('completionFilesCount: completionEvent.requestBody?.files?.length ?? null') &&
    smokeProjectsSource.includes('completionSyncSourcesCount: completionEvent.requestBody?.sync_sources?.length ?? null') &&
    smokeProjectsSource.includes('completionToolTypes') &&
    smokeProjectsSource.includes("!capture.sseEventNames?.includes('message_stop')") &&
    smokeProjectsSource.includes('postCompletionFanout') &&
    smokeProjectsSource.includes('/conversations_v2?limit=30&offset=0') &&
    smokeProjectsSource.includes('emptyStatePresent') &&
    smokeProjectsSource.includes('routedToSeededConversation'),
);
check(
  'projectGitHubSyncImport.frontend-protocol-typed',
  workspaceBackendSource.includes('OfficialProjectSyncCreateRequest') &&
    workspaceBackendSource.includes('async createProjectSyncSource(projectId: string, body: OfficialProjectSyncCreateRequest): Promise<OfficialProjectSyncSourcePayload>') &&
    workspaceBackendSource.includes('const requestBody = officialProjectSyncCreateRequestBody(body);') &&
    workspaceBackendSource.includes('/syncs`') &&
    workspaceUiMapperSource.includes('officialProjectGitHubSyncCreateRequestBody(githubSyncConfigFromUrl(rawUrl))') &&
    workspaceUiMapperSource.includes('function githubSyncConfigFromUrl(rawUrl: string): OfficialProjectGitHubSyncConfig') &&
    !workspacePageSource.includes("sync_source_type: 'github'") &&
    workspacePageSource.includes('githubSyncCreateRequestFromUrl(url)') &&
    workspacePageSource.includes('workspaceAdapter.createProjectSyncSource(projectId, request)') &&
    workspacePageSource.includes('await workspaceAdapter.getProjectDetail(projectId)'),
);
check(
  'projectGitHubSyncImport.ui-browser-evidence-guard',
  smokeProjectsSource.includes('isProjectSyncsPath') &&
    smokeProjectsSource.includes('syncCreateObserved') &&
    smokeProjectsSource.includes('sourceListVisible') &&
    smokeProjectsSource.includes('button[aria-label="Add GitHub source"]:not(:disabled)') &&
    evidenceStructureSource.includes('checkProjectsBrowserSmokeGitHubImport') &&
    projectsProtocolSource.includes('071.add-context.github-sync-create-request-shape') &&
    projectsProtocolSource.includes('071.add-context.github-sync-create-response-no-wire-field-leaks'),
);
check(
  'projectDirectoryConnectorSyncImport.frontend-protocol-typed',
  protocolSource.includes('OfficialProjectGDriveSyncConfig') &&
    workspaceUiMapperSource.includes('function projectDirectoryConnectorSyncCreateRequest(input: WorkspaceProjectDirectoryConnectorCreateInput): OfficialProjectSyncCreateRequest | undefined') &&
    workspaceUiMapperSource.includes('return officialProjectGDriveSyncCreateRequestBody({') &&
    workspaceUiMapperSource.includes("uri: 'gdrive://google-drive'") &&
    workspaceUiMapperSource.includes('const projectDirectoryGenericSyncSources = [') &&
    workspaceUiMapperSource.includes("syncSourceType: 'slack'") &&
    workspaceUiMapperSource.includes("uri: 'slack://slack'") &&
    workspaceUiMapperSource.includes("syncSourceType: 'sfdc'") &&
    workspaceUiMapperSource.includes("uri: 'sfdc://salesforce'") &&
    !workspaceUiMapperSource.includes("normalizedProvider === 'salesforce'") &&
    !workspaceUiMapperSource.includes("uri: 'slack://salesforce/slack'") &&
    workspacePageSource.includes('workspaceAdapter.createProjectSyncSource(projectId, request)') &&
    workspacePageSource.includes('workspaceAdapter.listProjectSyncSources(projectId)') &&
    projectSurfaceSource.includes('WorkspaceProjectDirectoryConnectorCreateInput') &&
    projectSurfaceSource.includes('onProjectConnectorSyncCreate') &&
    projectSurfaceSource.includes('projectConnectorSyncInput(card)'),
);
check(
  'frontendRequestBodyBuilders.protocol-export',
  [
    'officialChatCompletionRequestBody',
    'officialAuthStartRequestBody',
    'officialConsumerPricingRequestBody',
    'officialNotificationChannelsRequestBody',
    'officialConversationTitleRequestBody',
    'officialMessageUpdateRequestBody',
    'officialConversationUpdateRequestBody',
    'officialProjectMutationRequestBody',
    'officialProjectDocumentCreateRequestBody',
    'officialProjectKnowledgeCreateRequestBody',
    'officialProjectSyncCreateRequestBody',
    'officialProjectSyncTriggerRequestBody',
    'officialProjectGitHubSyncCreateRequestBody',
    'officialProjectGDriveSyncCreateRequestBody',
    'officialProjectMcpResourceSyncCreateRequestBody',
    'officialArtifactCreateRequestBody',
    'officialArtifactUpdateRequestBody',
    'officialArtifactDownloadBundleRequestBody',
    'officialAttachmentCreateRequestBody',
    'officialConnectorCreateRequestBody',
    'officialConnectorUpdateRequestBody',
    'officialRemoteServerCreateRequestBody',
    'officialSkillCreateRequestBody',
    'officialSkillUpdateRequestBody',
    'officialPluginCreateRequestBody',
    'officialPluginUpdateRequestBody',
    'officialSettingsUpdateRequestBody',
    'officialSettingsActionRequestBody',
  ].every((name) => protocolSurfaceSource.includes(`export function ${name}`)),
);
check(
  'frontendRequestBodyBuilders.chat-adapter-use',
  chatBackendSource.includes('officialChatCompletionRequestBody') &&
    chatBackendSource.includes('return officialChatCompletionRequestBody(') &&
    chatBackendSource.includes('{ requireProjectUuid: Boolean(request.projectId) }') &&
    chatBackendSource.includes('body: JSON.stringify(completion)') &&
    !chatBackendSource.includes('return {\n    prompt: request.prompt'),
);
check(
  'frontendRequestBodyBuilders.workspace-adapter-use',
  workspaceBackendSource.includes('officialNotificationChannelsRequestBody()') &&
    workspaceBackendSource.includes("officialConsumerPricingRequestBody({ billingInterval: 'monthly' })") &&
    workspaceBackendSource.includes('officialRemoteServerCreateRequestBody(remoteServerCreateInputFromUi(input))') &&
    workspaceBackendSource.includes('function remoteServerCreateInputFromUi(input: ProjectCustomConnectorCreateInput): RemoteServerCreateInput') &&
    workspaceBackendSource.includes('officialConversationTitleRequestBody({') &&
    workspaceBackendSource.includes('officialMessageUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialConversationUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialProjectMutationRequestBody({') &&
    workspaceBackendSource.includes('officialProjectKnowledgeCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialProjectDocumentCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialProjectSyncTriggerRequestBody({ projectUuid: projectId })') &&
    workspaceBackendSource.includes('officialArtifactCreateRequestBody({') &&
    workspaceBackendSource.includes('officialArtifactUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialArtifactDownloadBundleRequestBody({ artifactIds })') &&
    workspaceBackendSource.includes('officialAttachmentCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialConnectorCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialConnectorUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialSkillCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialSkillUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialPluginCreateRequestBody(input)') &&
    workspaceBackendSource.includes('officialPluginUpdateRequestBody(update)') &&
    workspaceBackendSource.includes('officialSettingsUpdateRequestBody({ settings: settingsToOfficialSync(settings) })') &&
    workspaceBackendSource.includes('officialSettingsActionRequestBody(action)') &&
    !workspaceBackendSource.includes('const notificationChannelsRequest: OfficialNotificationChannelsRequest = {};') &&
    !workspaceBackendSource.includes("const consumerPricingRequest: OfficialConsumerPricingRequest = { billingInterval: 'monthly' };") &&
    !workspaceBackendSource.includes('const requestBody: OfficialSettingsActionRequest = { action };'),
);
check(
  'frontendRequestBodyBuilders.auth-and-project-use',
  authBackendSource.includes('officialAuthStartRequestBody({') &&
    authBackendSource.includes("from '@maya/assistant-protocol/auth'") &&
    !authBackendSource.includes("from '@maya/assistant-protocol';") &&
    workspaceUiMapperSource.includes('officialProjectGitHubSyncCreateRequestBody(githubSyncConfigFromUrl(rawUrl))') &&
    workspaceUiMapperSource.includes('officialProjectGDriveSyncCreateRequestBody({') &&
    workspaceUiMapperSource.includes('officialProjectSyncCreateRequestBody({') &&
    !authBackendSource.includes('const body: OfficialAuthStartRequest = {') &&
    !workspacePageSource.includes('const request: OfficialProjectSyncCreateRequest = {'),
);
check(
  'projectDirectoryConnectorSyncImport.browser-evidence-guard',
  smokeProjectsSource.includes('Directory connector project sync create POST') &&
    smokeProjectsSource.includes('connectorSyncCreateObserved') &&
    smokeProjectsSource.includes('connectorSyncListObserved') &&
    evidenceStructureSource.includes('checkProjectsBrowserSmokeDirectoryConnectorSync') &&
    projectsProtocolSource.includes('071.add-context.directory-connector-project-sync-create-request') &&
    projectsProtocolSource.includes('071.add-context.directory-connector-project-sync-list-readback'),
);
check(
  'chatArtifactRequestHelpers.capture-use-shared-helper',
  captureSharingSource.includes('chatCompletionRequestBody') &&
    captureSharingSource.includes('return chatCompletionRequestBody({') &&
    captureMockScenarioSource.includes('chatCompletionRequestBody') &&
    captureMockScenarioSource.includes('return chatCompletionRequestBody({') &&
    captureMessageActionsSource.includes('chatCompletionRequestBody') &&
    captureMessageActionsSource.includes('messageUpdateRequestBody') &&
    captureMessageActionsSource.includes('const messageUpdateRequest = messageUpdateRequestBody({') &&
    captureMessageActionsSource.includes('const feedbackClearRequest = messageUpdateRequestBody({ feedback: null });') &&
    captureMessageActionsSource.includes('return chatCompletionRequestBody({') &&
    captureAttachmentSource.includes('attachmentCreateRequestBody') &&
    captureAttachmentSource.includes('chatCompletionRequestBody') &&
    captureAttachmentSource.includes('const createRequest = attachmentCreateRequestBody({') &&
    captureAttachmentSource.includes('return chatCompletionRequestBody({') &&
    captureProjectChatSource.includes('chatCompletionRequestBody') &&
    captureProjectChatSource.includes('projectDocumentCreateRequestBody') &&
    captureProjectChatSource.includes('projectSyncTriggerRequestBody') &&
    captureProjectChatSource.includes('const projectDocumentCreateRequest = projectDocumentCreateRequestBody({') &&
    captureProjectChatSource.includes('const projectSyncRequest = projectSyncTriggerRequestBody({ projectUuid: projectId });') &&
    captureProjectChatSource.includes('return chatCompletionRequestBody({') &&
    !captureSharingSource.includes('function completionBody(prompt) {\n  return {\n') &&
    !captureMockScenarioSource.includes('function completionBody(scenario) {\n  return {\n') &&
    !captureMessageActionsSource.includes('function completionBody(scenario) {\n  return {\n') &&
    !captureAttachmentSource.includes('function completionBody(attachments) {\n  return {\n') &&
    !captureProjectChatSource.includes('function completionBodyForProject(projectId) {\n  return {\n'),
);
check(
  'settingsActionCaptureScripts.useProtocolActionHelper',
  captureSettingsGeneralAccountSource.includes("import { notificationChannelsRequestBody, settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';") &&
    !captureSettingsGeneralAccountSource.includes('function settingsActionRequest(action)') &&
    captureSettingsGeneralAccountSource.includes('const profileUpdateRequest = settingsUpdateRequestBody({') &&
    captureSettingsGeneralAccountSource.includes('const notificationChannelsRequest = notificationChannelsRequestBody();') &&
    captureSettingsGeneralAccountSource.includes("const copyOrganizationIdRequest = settingsActionRequestBody('copy-organization-id');") &&
    captureSettingsGeneralAccountSource.includes("const logoutAllDevicesRequest = settingsActionRequestBody('logout-all-devices');") &&
    !captureSettingsGeneralAccountSource.includes('const notificationChannelsRequest = {};') &&
    !captureSettingsGeneralAccountSource.includes("const copyOrganizationIdRequest = { action: 'copy-organization-id' }") &&
    !captureSettingsGeneralAccountSource.includes("const deleteAccountRequest = { action: 'delete-account' }") &&
    captureSettingsPrivacySource.includes("import { settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';") &&
    !captureSettingsPrivacySource.includes('function settingsActionRequest(action)') &&
    captureSettingsPrivacySource.includes('const updateRequest = settingsUpdateRequestBody({') &&
    captureSettingsPrivacySource.includes("const sharedChatsActionRequest = settingsActionRequestBody('shared-chats');") &&
    !captureSettingsPrivacySource.includes("const sharedChatsActionRequest = { action: 'shared-chats' }") &&
    captureSettingsCapabilitiesDeveloperSource.includes("import { settingsActionRequestBody, settingsUpdateRequestBody } from './protocol-request-helpers.mjs';") &&
    !captureSettingsCapabilitiesDeveloperSource.includes('function settingsActionRequest(action)') &&
    captureSettingsCapabilitiesDeveloperSource.includes('const capabilityUpdateRequest = settingsUpdateRequestBody({') &&
    captureSettingsCapabilitiesDeveloperSource.includes("const memoryImportRequest = settingsActionRequestBody('memory-start-import');") &&
    captureSettingsCapabilitiesDeveloperSource.includes("const codeManageRequest = settingsActionRequestBody('claude-code-manage');") &&
    !captureSettingsCapabilitiesDeveloperSource.includes("const memoryImportRequest = { action: 'memory-start-import' }") &&
    !captureSettingsCapabilitiesDeveloperSource.includes("const codeManageRequest = { action: 'claude-code-manage' }"),
);
check(
  'settingsBillingCaptureScripts.useConsumerPricingHelper',
  captureSettingsBillingUsageSource.includes("import { consumerPricingRequestBody } from './protocol-request-helpers.mjs';") &&
    captureSettingsBillingUsageSource.includes("const monthlyPricingRequest = consumerPricingRequestBody({ billingInterval: 'monthly' });") &&
    captureSettingsBillingUsageSource.includes("const yearlyPricingRequest = consumerPricingRequestBody({ billingInterval: 'yearly' });") &&
    captureSettingsBillingUsageSource.includes("const malformedPricingRequest = consumerPricingRequestBody({ billingInterval: 'lifetime' });") &&
    !captureSettingsBillingUsageSource.includes("const monthlyPricingRequest = { billingInterval: 'monthly' };") &&
    !captureSettingsBillingUsageSource.includes("const yearlyPricingRequest = { billingInterval: 'yearly' };"),
);
check(
  'settingsSectionRoutes.protocol-export',
  protocolSource.includes('export const officialSettingsSectionHashes = Object.fromEntries(') &&
    protocolSource.includes("key: 'privacy',") &&
    protocolSource.includes("hash: 'data-privacy-controls',") &&
    protocolSource.includes('export const officialSettingsSectionRoutes = Object.fromEntries(') &&
    protocolSource.includes("`/new#settings/${section.hash}`") &&
    protocolSource.includes('export function isOfficialSettingsSectionHash(value: string): value is OfficialSettingsSectionHash') &&
    protocolSource.includes('export function isOfficialSettingsSectionKey(value: string): value is OfficialSettingsSectionKey') &&
    protocolSource.includes('export function officialSettingsSectionKeyFromOfficialId(') &&
    protocolSource.includes('export function officialSettingsSectionKeyFromLocation(pathname: string, hash: string): OfficialSettingsSectionKey | undefined') &&
    protocolSource.includes('export function officialSettingsRouteFromLocation('),
);
check(
  'settingsSectionRoutes.backend-reexport',
  backendProtocolSource.includes('officialSettingsSectionHashes') &&
    backendProtocolSource.includes('officialSettingsSectionRoutes') &&
    backendProtocolSource.includes('isOfficialSettingsSectionHash') &&
    backendProtocolSource.includes('isOfficialSettingsSectionKey') &&
    backendProtocolSource.includes('officialSettingsSectionKeyFromLocation') &&
    backendProtocolSource.includes('officialSettingsRouteFromLocation') &&
    backendProtocolSource.includes('OfficialSettingsSectionHash') &&
    backendProtocolSource.includes('OfficialSettingsSectionKey'),
);
check(
  'settingsSectionRoutes.frontend-uses-ui-route-parser',
  workspaceRoutesSource.includes('export const workspaceSettingsSectionHashes = {') &&
    workspaceRoutesSource.includes('workspaceSettingsSectionKeyFromLocation(pathname, hash)') &&
    workspaceRoutesSource.includes('return workspaceSettingsSectionRoutes[section];') &&
    workspaceRoutesSource.includes("return workspaceSettingsSectionKeyFromLocation(pathname, hash) ?? 'general';") &&
    appSource.includes('workspaceSettingsRouteFromLocation') &&
    workspacePageSource.includes('hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash)') &&
    workspacePageSource.includes('settingsPathForSection(section)') &&
    workspacePageSource.includes('settingsSectionFromLocation(window.location.pathname, window.location.search, window.location.hash)'),
);
check(
  'settingsSectionRoutes.assistantSettingsMetadata-carries-official-keys',
  settingsMetadataSource.includes('officialKey: WorkspaceSettingsSection') &&
    assistantWorkspacePublicEntrySource.includes('WorkspaceSettingsSection') &&
    settingsMetadataSource.includes('export const settingsNavigationSections') &&
    settingsMetadataSource.includes("officialKey: 'general'") &&
    settingsMetadataSource.includes('export const settingsCustomizeLinks') &&
    settingsMetadataSource.includes("view: 'overview'") &&
    settingsMetadataSource.includes('export const settingsSearchItems') &&
    settingsSearchNavSource.includes('settingsNavigationSections.map') &&
    settingsSearchNavSource.includes('settingsCustomizeNavLinks.map'),
);
check(
  'settingsSectionRoutes.tools-use-protocol-routes',
  smokeSettingsSource.includes('officialSettingsSectionHashes') &&
    smokeSettingsSource.includes('const sections = officialSettingsSectionHashes;') &&
    evidenceStructureSource.includes('officialSettingsSectionRoutes') &&
    evidenceStructureSource.includes('const settingsVisualSections = officialSettingsSectionRoutes;') &&
    settingsSurfaceSource.includes('officialSettingsSectionHashes') &&
    settingsSurfaceSource.includes('officialSettingsSectionRoutes'),
);
check(
  'responsiveViewportMatrix.protocol-export',
  protocolSource.includes('export const officialResponsiveViewportMatrix = [') &&
    protocolSource.includes("name: 'desktop-1440x900', width: 1440, height: 900") &&
    protocolSource.includes("name: 'mobile-390x844', width: 390, height: 844") &&
    protocolSource.includes("export type OfficialResponsiveViewportName = (typeof officialResponsiveViewportMatrix)[number]['name'];"),
);
check(
  'responsiveViewportMatrix.backend-reexport',
  backendProtocolSource.includes('officialResponsiveViewportMatrix') &&
    backendProtocolSource.includes('OfficialResponsiveViewportName'),
);
check(
  'responsiveViewportMatrix.tools-use-protocol-matrix',
  smokeProjectsSource.includes('officialResponsiveViewportMatrix') &&
    smokeProjectsSource.includes('const viewportMatrixViewports = officialResponsiveViewportMatrix;') &&
    smokeSettingsSource.includes('officialResponsiveViewportMatrix') &&
    smokeSettingsSource.includes('const viewportMatrixViewports = officialResponsiveViewportMatrix;') &&
    evidenceStructureSource.includes('officialResponsiveViewportMatrix.map((viewport) => viewport.name)') &&
    settingsSurfaceSource.includes('officialResponsiveViewportMatrix.map(({ name, width, height }) => [name, width, height])'),
);
check('defaultClaudeModels.protocol-export', protocolRootRuntimeSource.includes('export const defaultClaudeModels: ClaudeModel[] = ['));
check('defaultClaudeModels.backend-reexport', backendProtocolSource.includes('defaultClaudeModels'));
check('defaultEffortForClaudeModel.protocol-export', protocolRootRuntimeSource.includes('export function defaultEffortForClaudeModel(modelId: string)'));
check('defaultEffortForClaudeModel.backend-reexport', backendProtocolSource.includes('defaultEffortForClaudeModel'));
check(
  'modelRegistry.claudeModels.derivedFromProtocolModels',
  backendModelRegistrySource.includes("import { defaultClaudeModels, selectableClaudeModels } from './protocol.js';") &&
    backendModelRegistrySource.includes('export const claudeModels: ClaudeModel[] = defaultClaudeModels.map((model) => ({ ...model }));') &&
    backendModelRegistrySource.includes('export const selectableProviderClaudeModels: ClaudeModel[] = selectableClaudeModels.map((model) => ({ ...model }));'),
);
check(
  'modelRegistry.providerModelMappings.derivedFromClaudeModels',
  backendModelRegistrySource.includes('export const providerModelMappings: ProviderModelMapping[] = selectableProviderClaudeModels.map((model) => ({') &&
    backendModelRegistrySource.includes('claudeModelId: model.id,') &&
    backendModelRegistrySource.includes('providerModel: providerModelFor(model.id),'),
);
check(
  'modelRegistry.isKnownClaudeModel.derivedFromClaudeModels',
  backendModelRegistrySource.includes('export function isKnownClaudeModel(claudeModelId: string)') &&
    backendModelRegistrySource.includes('return selectableProviderClaudeModels.some((model) => model.id === claudeModelId);'),
);
check(
  'server.chatCompletion.usesModelRegistryPredicate',
  backendServerSource.includes("import { claudeModels, isKnownClaudeModel, providerModelMappings } from './modelRegistry.js';") &&
    backendServerSource.includes('if (!isKnownClaudeModel(body.model))') &&
    backendServerSource.includes('if (typeof settings.selected_model !== \'string\' || !isKnownClaudeModel(settings.selected_model))'),
);
check(
  'server.modelSelector.usesModelRegistryModels',
  backendServerSource.includes('model_selector_state: claudeModels.map((model) => ({') &&
    backendServerSource.includes('models: claudeModels.map((model) => ({'),
);
check(
  'store.settingsModelNormalization.usesProtocolModels',
  backendStoreSource.includes('defaultClaudeModels') &&
  backendStoreSource.includes('defaultEffortForClaudeModel') &&
  backendStoreSource.includes('defaultSettingsState') &&
  backendStoreSource.includes('expectedSettingsActionReceiptStatus') &&
  backendStoreSource.includes('isSelectableClaudeModelId') &&
  backendStoreSource.includes('isSettingsActionId') &&
    backendStoreSource.includes('return isSelectableClaudeModelId(modelId) ? modelId : defaultSettingsState.selectedModel;'),
);
check(
  'workspaceBackend.responseRequests.useProtocolDtoNames',
  !/this\.request<\s*\{/.test(workspaceBackendSource),
  { forbidden: 'this.request<{ ... }>' },
);
check(
  'workspaceBackend.responseRequests.noUnknownDto',
  !/this\.request<unknown>/.test(workspaceBackendSource),
  { forbidden: 'this.request<unknown>' },
);
check(
  'workspaceBackend.responseRequests.noPublicDirectoryUnknownDto',
  !/publicDirectoryRequest<unknown>/.test(workspaceBackendSource),
  { forbidden: 'publicDirectoryRequest<unknown>' },
);
check(
  'workspaceBackend.responseRequests.noVoidDto',
  !/this\.request<void>/.test(workspaceBackendSource),
  { forbidden: 'this.request<void>' },
);
check(
  'workspaceBackend.responseRequests.noRemoteServerBareArrayDto',
  !/this\.request<RemoteServerSummary\[\]>/.test(workspaceBackendSource),
  { forbidden: 'this.request<RemoteServerSummary[]>' },
);
check(
  'sharedChatPage.publicRoute.usesConversationDetailOnly',
  sharedChatPageSource.includes('.getSharedChatDetail(sharedChatId)') &&
    !sharedChatPageSource.includes('.getSharedChat(sharedChatId)'),
);
check(
  'authBackend.responseRequests.useProtocolDtoNames',
  authBackendSource.includes('request<OfficialAuthStartResponsePayload>') &&
    !/request<\s*\{/.test(authBackendSource) &&
    !/request<unknown>/.test(authBackendSource),
);
check(
  'loginEntry.actions.callAuthBoundary',
  authBackendSource.includes("'/api/auth/start'") &&
    protocolAuthSource.includes('export interface OfficialAuthStartResponsePayload') &&
    backendServerSource.includes('const payload: OfficialAuthStartResponsePayload = { receipt: officialAuthStartReceipt(body) };'),
);
check(
  'officialAskRoute.notFoundBeforeWorkspace',
  appSource.includes("if (window.location.pathname === '/ask')") &&
    appSource.includes('return <NotFoundPage />') &&
    appSource.indexOf("window.location.pathname === '/ask'") < appSource.indexOf('<WorkspacePage route=') &&
    notFoundPageSource.includes('Page not found') &&
    notFoundPageSource.includes('Claude can help with many things') &&
    notFoundPageSource.includes('href="/new"'),
);
check(
  'officialRootRoute.replacesToNew',
  appSource.includes("window.history.replaceState(null, '', canonicalPath)") &&
    appSource.includes("if (!settingsRoute) return window.location.pathname === '/' ? '/new' : undefined;") &&
    appSource.includes("return window.location.pathname === '/' ? '/new' : window.location.pathname"),
);
check(
  'incognito.frontendTemporaryBoundary',
  workspacePageSource.includes('const incognitoAtSend = isIncognito;') &&
    workspacePageSource.includes('isTemporary: incognitoAtSend') &&
    workspacePageSource.includes("const routeAtSend = incognitoAtSend ? 'new' : route") &&
    workspacePageSource.includes("incognitoAtSend || (routeAtSend !== 'code' && routeAtSend !== 'design' && settings.artifactsEnabled)") &&
    newChatSurfaceSource.includes('isIncognito ? text.workspace.incognitoGreeting') &&
    newChatComposerPanelSource.includes('placeholder={isIncognito ? text.workspace.incognitoComposerPlaceholder : text.composer.placeholder}') &&
    newChatComposerPanelSource.includes('{text.workspace.incognitoNotice}') &&
    localizationSource.includes("incognitoGreeting: 'Greetings, whoever you are'") &&
    localizationSource.includes("incognitoComposerPlaceholder: 'How can I help you today?'") &&
    localizationSource.includes('incognitoNotice: "Incognito chats aren\'t saved to history or used to train models."'),
);
check(
  'anonymousQna.completionRequestTemporaryKeys',
  protocolSource.includes('isTemporary?: boolean;') &&
    protocolSource.includes("'anonymous'") &&
    chatBackendSource.includes("const isOfficialIncognito = Boolean(request.isTemporary && request.client?.route !== 'anonymous');") &&
    chatBackendSource.includes('is_temporary: Boolean(request.isTemporary)') &&
    chatBackendSource.includes('ephemeralDeviceId: Boolean(request?.isTemporary)') &&
    officialClientHeadersSource.includes('ephemeralDeviceId?: boolean') &&
    officialClientHeadersSource.includes('options.ephemeralDeviceId ? randomUuid() : officialDeviceId()'),
);
check(
  'chatCompletion.officialTraceHeaders',
  chatBackendSource.includes("officialClientHeaders({ accept: 'text/event-stream', surface: 'completion'") &&
    officialClientHeadersSource.includes("if (options.surface === 'completion')") &&
    officialClientHeadersSource.includes('...officialTraceHeaders(),') &&
    officialClientHeadersSource.includes('traceparent: `00-${traceId}-${spanId}-01`') &&
    officialClientHeadersSource.includes("'x-datadog-origin': 'rum'") &&
    officialClientHeadersSource.includes("'x-datadog-parent-id': datadogParentId") &&
    officialClientHeadersSource.includes("'x-datadog-sampling-priority': '1'") &&
    officialClientHeadersSource.includes("'x-datadog-trace-id': datadogTraceId"),
);
check(
  'mcpBootstrap.eventStreamOfficialHeaders',
  workspaceBackendSource.includes("requestEventStream<OfficialMcpBootstrapStreamEvent>('/api/organizations/:organizationId/mcp/v2/bootstrap')") &&
    workspaceBackendSource.includes("headers: officialClientHeaders({ accept: 'text/event-stream' })"),
);
check(
  'chatCompletion.evidenceTraceHeaders',
  protocolRequestHelpersSource.includes('export function officialEvidenceCompletionHeaders()') &&
    protocolRequestHelpersSource.includes("traceparent: ':traceparent'") &&
    protocolRequestHelpersSource.includes("tracestate: ':tracestate'") &&
    protocolRequestHelpersSource.includes("'x-datadog-origin': 'rum'") &&
    protocolRequestHelpersSource.includes("'x-datadog-parent-id': ':trace-id'") &&
    protocolRequestHelpersSource.includes("'x-datadog-sampling-priority': '1'") &&
    protocolRequestHelpersSource.includes("'x-datadog-trace-id': ':trace-id'") &&
    captureMockScenarioSource.includes('officialEvidenceCompletionHeaders') &&
    captureMockScenarioSource.includes('return officialEvidenceCompletionHeaders();') &&
    captureProjectChatSource.includes('officialEvidenceCompletionHeaders') &&
    captureProjectChatSource.includes('return officialEvidenceCompletionHeaders();') &&
    captureAttachmentSource.includes('officialEvidenceCompletionHeaders') &&
    captureAttachmentSource.includes('return officialEvidenceCompletionHeaders();') &&
    captureMessageActionsSource.includes('officialEvidenceCompletionHeaders') &&
    captureMessageActionsSource.includes('return officialEvidenceCompletionHeaders();') &&
    captureSharingSource.includes('officialEvidenceCompletionHeaders') &&
    captureSharingSource.includes('return officialEvidenceCompletionHeaders();'),
);
check(
  'anonymousQna.backendTemporaryStreamAvoidsStore',
    backendServerSource.includes('const isAnonymousBoundary = !isFollowup && isAnonymousBoundaryCompletion(body, urlConversationId);') &&
    backendServerSource.includes('isAnonymousBoundary\n          ? streamTemporaryChat(chatRequest, { signal: streamAbortController.signal })') &&
    backendServerSource.includes(': streamAndPersistChat(chatRequest, { isTemporary: chatRequest.isTemporary, signal: streamAbortController.signal })') &&
    backendServerSource.includes('async function* streamTemporaryChat(body: ChatRequest, options: { signal?: AbortSignal } = {})') &&
    backendServerSource.includes('const isTemporary = isOfficialChatCompletionFollowupRequest(body) ? Boolean(existingConversation?.isTemporary) : body.create_conversation_params.is_temporary;') &&
    backendServerSource.includes('isTemporary,') &&
    backendServerSource.includes("route: options.isAnonymousBoundary ? 'anonymous' : projectId ? 'project' : 'chat'") &&
    backendServerSource.includes('is_temporary: true'),
);
check(
  'anonymousQna.evidenceScriptCapturesBrowserBoundary',
  apiContractsSource.includes('verifyAnonymousQnaLifecycle') &&
    captureAnonymousQnaSource.includes("'/new?incognito='") &&
    captureAnonymousQnaSource.includes('captureAsk404Dom') &&
    captureAnonymousQnaSource.includes('browserCompletionRequested') &&
    captureAnonymousQnaSource.includes("tool_search_mode === 'auto'") &&
    captureAnonymousQnaSource.includes('enabled_imagine === true') &&
    captureAnonymousQnaSource.includes('directDetailProbeStatus') &&
    captureAnonymousQnaSource.includes('workspaceFanoutRequested') &&
    captureAnonymousQnaSource.includes('create_conversation_params?.is_temporary === true'),
);
check(
  'mcpBootstrapStream.serverEventNames.fromProtocolTuple',
  backendServerSource.includes('const [serverListEvent, serverBaseEvent, firstPassCompleteEvent, completedEvent] = officialMcpBootstrapStreamEventTypes;'),
);
check(
  'mcpBootstrapStream.frontendValidation.fromProtocolTuple',
  workspaceBackendSource.includes('const officialMcpBootstrapStreamEventTypeSet = new Set<string>(officialMcpBootstrapStreamEventTypes);') &&
    workspaceBackendSource.includes('const [, , mcpBootstrapFirstPassCompleteEvent, mcpBootstrapCompletedEvent] = officialMcpBootstrapStreamEventTypes;') &&
    workspaceBackendSource.includes('event.event === mcpBootstrapFirstPassCompleteEvent') &&
    workspaceBackendSource.includes('event.event === mcpBootstrapCompletedEvent') &&
    workspaceBackendSource.includes('validateOfficialMcpBootstrapStreamEvents(bootstrapEvents);'),
);
check(
  'mcpBootstrapStream.contractExpectedEvents.fromProtocolTuple',
  apiContractsSource.includes('officialMcpBootstrapStreamEventTypes') &&
    apiContractsSource.includes('const expectedEvents = [...officialMcpBootstrapStreamEventTypes];') &&
    apiContractsSource.includes('const [serverListEvent, serverBaseEvent] = officialMcpBootstrapStreamEventTypes;'),
);
check(
  'mcpBootstrapStream.projectsSmokeExpectedEvents.fromProtocolTuple',
  smokeProjectsSource.includes('officialMcpBootstrapStreamEventTypes') &&
    smokeProjectsSource.includes('const expectedBootstrapEvents = [...officialMcpBootstrapStreamEventTypes];'),
);
check(
  'mcpBootstrapStream.evidenceStructureExpectedEvents.fromProtocolTuple',
  evidenceStructureSource.includes('officialMcpBootstrapStreamEventTypes') &&
    evidenceStructureSource.includes('for (const eventName of officialMcpBootstrapStreamEventTypes)'),
);
check(
  'mcpBootstrapStream.projectsProtocolServerBase.fromProtocolTuple',
  projectsProtocolSource.includes('officialMcpBootstrapStreamEventTypes') &&
    projectsProtocolSource.includes('const [, serverBaseEvent] = officialMcpBootstrapStreamEventTypes;') &&
    projectsProtocolSource.includes('event.event === serverBaseEvent'),
);
check(
  'projectsCount.noLocalExpandedDto',
  !/\binterface\s+ProjectCountPayload\b/.test(protocolSource) &&
    !/\bProjectCountPayload\b/.test(workspaceBackendSource) &&
    workspaceBackendSource.includes('async getProjectCounts(): Promise<OfficialProjectCountPayload>') &&
    workspaceBackendSource.includes("return this.request<OfficialProjectCountPayload>('/api/organizations/:organizationId/projects/count');"),
);
check(
  'negativeProtocolProbes.noLocalOnlyMetadataField',
  ![
    protocolSource,
    backendServerSource,
    workspaceBackendSource,
    apiContractsSource,
    captureAttachmentSource,
    captureProjectsLifecycleSource,
    captureArtifactRouteSource,
    evidenceStructureSource,
    projectsProtocolSource,
  ].some((source) => source.includes('localOnlyMetadata')),
);

const failures = checks.filter((checkResult) => !checkResult.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  guardedRequestKeys: guardedRequestKeys.map((entry) => entry.exportName),
  guardedRequestTypes: guardedRequestTypes.map((entry) => entry.typeName),
  guardedProtocolExports,
  guardedProtocolValueSets: guardedProtocolValueSets.map((entry) => entry.exportName),
  guardedResponseTypes: guardedResponseTypes.map((entry) => entry.typeName),
  sources: {
    protocol: relativePath(protocolSourcePath),
    protocolAuth: relativePath(protocolAuthSourcePath),
    backendProtocol: relativePath(backendProtocolSourcePath),
    backendServer: relativePath(backendServerSourcePath),
    backendStreamProjection: relativePath(backendStreamProjectionSourcePath),
    backendProvider: relativePath(backendProviderSourcePath),
    backendModelRegistry: relativePath(backendModelRegistrySourcePath),
    backendStore: relativePath(backendStoreSourcePath),
    app: relativePath(appSourcePath),
    workspacePage: relativePath(workspacePageSourcePath),
    workspaceUiMapper: relativePath(workspaceUiMapperSourcePath),
    assistantWorkspace: relativePath(assistantWorkspaceSourcePath),
    projectSurfaces: projectSurfaceSourcePaths.map(relativePath),
    newChatSurface: relativePath(newChatSurfaceSourcePath),
    workspaceMainSurface: relativePath(workspaceMainSurfaceSourcePath),
    productSurface: relativePath(productSurfaceSourcePath),
    codeWorkspaceSurface: relativePath(codeWorkspaceSurfaceSourcePath),
    settingsDialog: relativePath(settingsDialogSourcePath),
    settingsMetadata: relativePath(settingsMetadataSourcePath),
    settingsSearchNav: relativePath(settingsSearchNavSourcePath),
    viewMetadata: relativePath(viewMetadataSourcePath),
    assistantWorkspacePublicEntry: relativePath(assistantWorkspacePublicEntrySourcePath),
    workspaceRoutes: relativePath(workspaceRoutesSourcePath),
    sharedChatPage: relativePath(sharedChatPageSourcePath),
    notFoundPage: relativePath(notFoundPageSourcePath),
    authBackend: relativePath(authBackendSourcePath),
    workspaceBackend: relativePath(workspaceBackendSourcePath),
    chatBackend: relativePath(chatBackendSourcePath),
    officialClientHeaders: relativePath(officialClientHeadersSourcePath),
    apiContracts: relativePath(apiContractsSourcePath),
    protocolRequestHelpers: relativePath(protocolRequestHelpersSourcePath),
    captureProjectsLifecycle: relativePath(captureProjectsLifecycleSourcePath),
    captureProjectChat: relativePath(captureProjectChatSourcePath),
    captureAnonymousQna: relativePath(captureAnonymousQnaSourcePath),
    captureSharing: relativePath(captureSharingSourcePath),
    captureMockScenario: relativePath(captureMockScenarioSourcePath),
    captureMessageActions: relativePath(captureMessageActionsSourcePath),
    captureAttachment: relativePath(captureAttachmentSourcePath),
    captureArtifactRoute: relativePath(captureArtifactRouteSourcePath),
    captureConnectorsSkills: relativePath(captureConnectorsSkillsSourcePath),
    smokeProjects: relativePath(smokeProjectsSourcePath),
    smokeSettings: relativePath(smokeSettingsSourcePath),
    captureSettingsGeneralAccount: relativePath(captureSettingsGeneralAccountSourcePath),
    captureSettingsPrivacy: relativePath(captureSettingsPrivacySourcePath),
    captureSettingsBillingUsage: relativePath(captureSettingsBillingUsageSourcePath),
    captureSettingsCapabilitiesDeveloper: relativePath(captureSettingsCapabilitiesDeveloperSourcePath),
    evidenceStructure: relativePath(evidenceStructureSourcePath),
    projectsProtocol: relativePath(projectsProtocolSourcePath),
    settingsSurface: relativePath(settingsSurfaceSourcePath),
  },
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function hasLocalLiteralSet(exportName) {
  return new RegExp(`const\\s+${exportName}\\s*=\\s*new\\s+Set\\s*\\(`).test(backendServerSource);
}

function sourceSliceBetween(source, start, end) {
  const startIndex = source.indexOf(start);
  const endIndex = source.indexOf(end, startIndex === -1 ? 0 : startIndex + start.length);
  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) return '';
  return source.slice(startIndex, endIndex);
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
