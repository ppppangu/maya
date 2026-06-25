import {
  defaultClaudeModels,
  defaultSettingsState,
  defaultSessionCapabilities,
  officialArtifactCreateRequestBody,
  officialArtifactDownloadBundleRequestBody,
  officialArtifactUpdateRequestBody,
  officialAttachmentCreateRequestBody,
  officialConnectorCreateRequestBody,
  officialConnectorUpdateRequestBody,
  officialConsumerPricingRequestBody,
  officialConversationTitleRequestBody,
  officialConversationUpdateRequestBody,
  officialMcpBootstrapStreamEventTypes,
  officialMessageUpdateRequestBody,
  officialNotificationChannelsRequestBody,
  officialPluginCreateRequestBody,
  officialPluginUpdateRequestBody,
  officialProjectDocumentCreateRequestBody,
  officialProjectKnowledgeCreateRequestBody,
  officialProjectMutationRequestBody,
  officialProjectSyncCreateRequestBody,
  officialProjectSyncTriggerRequestBody,
  officialRemoteServerCreateRequestBody,
  officialSettingsActionRequestBody,
  officialSettingsUpdateRequestBody,
  officialSkillCreateRequestBody,
  officialSkillUpdateRequestBody,
} from '@maya/assistant-protocol';
import type {
  ArtifactDownloadBundle,
  ArtifactDownloadPayload,
  ArtifactSummary,
  ArtifactVersionSummary,
  AttachmentDownloadPayload,
  AttachmentSummary,
  ChatStreamArtifact,
  ChatStreamCitation,
  ChatStreamInteraction,
  ChatStreamMessageLimit,
  ChatStreamStopReason,
  ChatStreamToolResult,
  ChatStreamToolUse,
  ConnectorCreateInput,
  ConnectorSummary,
  ConversationDetail,
  ConversationListPayload,
  ConversationSummary,
  DataExportPayload,
  MessageUpdateInput,
  OfficialAccountInvitesPayload,
  OfficialAccountDeletionAllowedPayload,
  OfficialAccountProfilePayload,
  AccountSessionSummary,
  OfficialArtifactDeletePayload,
  OfficialArtifactDownloadBundlePayload,
  OfficialArtifactDownloadBundleRequest,
  OfficialArtifactDownloadPayload,
  OfficialArtifactListPayload,
  OfficialArtifactResponsePayload,
  OfficialArtifactVersionsPayload,
  OfficialArtifactVersionPayload,
  OfficialActiveSessionPayload,
  OfficialActiveSessionsPayload,
  OfficialAppStartPayload,
  OfficialAttachmentCreateRequest,
  OfficialAttachmentDownloadPayload,
  OfficialAttachmentResponsePayload,
  OfficialChatMessagePayload,
  OfficialBillingGiftPurchaseEligibilityPayload,
  OfficialClaudeCodeUserSettingsPayload,
  OfficialClaudeCodeRepositoryListPayload,
  OfficialClaudeCodeRepositoryPayload,
  OfficialConsumerPricingPayload,
  OfficialConversationDetailPayload,
  OfficialClaudeWebExperiencePayload,
  OfficialConnectorCreateRequest,
  OfficialConnectorListPayload,
  OfficialConnectorResponsePayload,
  OfficialConnectorUpdateRequest,
  OfficialConversationListPayload,
  OfficialConversationDeletePayload,
  OfficialConversationResponsePayload,
  OfficialConversationTitleResponsePayload,
  OfficialGrantableShareGroupsPayload,
  OfficialConversationTitleRequest,
  OfficialConversationUpdateRequest,
  OfficialConsumerPricingRequest,
  OfficialDataExportResponsePayload,
  OfficialDirectoryServersPayload,
  OfficialCoworkSettingsPayload,
  OfficialCurrentUserAccessPayload,
  OfficialKycStatusPayload,
  OfficialGitHubReposPayload,
  OfficialGitHubBranchesPayload,
  OfficialGitHubBranchPayload,
  OfficialGitHubSyncAuthPayload,
  OfficialLegacyProjectListPayload,
  OfficialMarketplaceListPayload,
  OfficialMemoryPayload,
  OfficialMemorySettingsPayload,
  OfficialMessageUpdateRequest,
  OfficialMessageResponsePayload,
  OfficialNotificationChannelsPayload,
  OfficialNotificationChannelsRequest,
  OfficialNotificationPreferencesPayload,
  OfficialMcpBootstrapPayload,
  OfficialMcpBootstrapStreamEvent,
  OfficialOAuthTokensPayload,
  OfficialOrganizationDetailsPayload,
  OfficialOrganizationsDiscoverablePayload,
  OfficialOverageSpendLimitPayload,
  OfficialPaymentMethodPayload,
  OfficialPendingDomainClaimPayload,
  OfficialPluginListPayload,
  OfficialPluginResponsePayload,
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
  OfficialProjectConversationsPayload,
  OfficialProjectConversationRow,
  OfficialProjectKnowledgeDeletePayload,
  OfficialProjectKnowledgeListPayload,
  OfficialProjectKnowledgeResponsePayload,
  OfficialProjectKnowledgeCreateRequest,
  OfficialProjectKnowledgeStatsPayload,
  OfficialProjectListPayload,
  OfficialProjectPermissionsPayload,
  OfficialProjectRolesPayload,
  OfficialRemoteServerCreateRequest,
  OfficialSettingsActionRequest,
  OfficialSettingsActionResponsePayload,
  OfficialSettingsUpdateRequest,
  OfficialProjectSyncSourceListPayload,
  OfficialProjectSyncSourcePayload,
  OfficialProjectSyncCreateRequest,
  OfficialProjectSyncStatusPayload,
  OfficialProjectSyncTriggerPayload,
  OfficialOverageCreditGrantPayload,
  OfficialPausedSubscriptionDetailsPayload,
  OfficialPrepaidCreditsPayload,
  OfficialRavenEligibilityPayload,
  OfficialReferralEligibilityPayload,
  OfficialRemoteServerListPayload,
  OfficialRemoteServerResponsePayload,
  OfficialSettingsSectionKey,
  OfficialSharesPayload,
  OfficialSharedChatDetailPayload,
  OfficialSharedChatListPayload,
  OfficialSharedChatResponsePayload,
  OfficialSyncSettingsPayload,
  OfficialSkillCreateRequest,
  OfficialSkillListPayload,
  OfficialSkillResponsePayload,
  OfficialSkillUpdateRequest,
  OfficialStripeBalancePayload,
  OfficialStarterProjectPayload,
  OfficialSubscriptionDetailsPayload,
  OfficialTokenBakeoffPayload,
  OfficialUsagePayload,
  PluginCreateInput,
  PluginSummary,
  ProjectDetailBundle,
  ProjectKnowledgeSummary,
  ProjectSummary,
  RemoteServerCreateInput,
  RemoteServerSummary,
  SessionPayload,
  SettingsActionId,
  SettingsActionReceipt,
  SettingsState,
  SharedChatDetail,
  SharedChatSummary,
  SkillCreateInput,
  SkillSummary,
  StoredMessage as ProtocolStoredMessage,
} from '@maya/assistant-protocol';
import type { WorkspaceProjectCustomConnectorCreateInput } from '@maya/assistant-ui/workspace';
import { officialClientHeaders } from './officialClientHeaders';

const defaultOrganizationId = import.meta.env.VITE_CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const organizationToken = ':organizationId';

export type {
  ArtifactDownloadBundle,
  ArtifactDownloadPayload,
  ArtifactSummary,
  ArtifactVersionSummary,
  AttachmentDownloadPayload,
  AttachmentSummary,
  ChatPrivacySnapshot,
  ConnectorCreateInput,
  ConnectorSummary,
  PluginCreateInput,
  PluginSummary,
  ConversationDetail,
  ConversationListPayload,
  ConversationSummary,
  DataExportPayload,
  ClaudeModel,
  OfficialProjectCountPayload,
  OfficialProjectDetailPayload,
  OfficialProjectKnowledgeStatsPayload,
  OfficialProjectListPayload,
  OfficialGrantableShareGroupsPayload,
  OfficialProjectAccountPayload,
  OfficialProjectPermissionsPayload,
  OfficialProjectRolesPayload,
  OfficialProjectSyncSourcePayload,
  ProjectDetailBundle,
  ProjectKnowledgeSummary,
  ProjectSummary,
  ProviderModelMapping,
  SessionPayload,
  SettingsActionId,
  SettingsActionReceipt,
  SettingsState,
  SharedChatDetail,
  SharedChatSummary,
  SkillCreateInput,
  SkillSummary,
} from '@maya/assistant-protocol';

export interface WorkspaceSnapshot {
  session: SessionPayload;
  conversations: ConversationSummary[];
  archivedConversations: ConversationSummary[];
  sidebarProjects: ProjectSummary[];
  projects: ProjectSummary[];
  archivedProjects: ProjectSummary[];
  projectConversations: ConversationSummary[];
  projectAccess: ProjectAccessSummary[];
  projectKnowledgeStats: ProjectKnowledgeStatsSummary[];
  projectKnowledge: ProjectKnowledgeSummary[];
  projectSyncSources: OfficialProjectSyncSourcePayload[];
  artifacts: ArtifactSummary[];
  connectors: ConnectorSummary[];
  skills: SkillSummary[];
  plugins: PluginSummary[];
  sharedChats: SharedChatSummary[];
}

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

export interface ProjectKnowledgeStatsSummary {
  projectId: string;
  stats: OfficialProjectKnowledgeStatsPayload;
}

export interface CodeRepositorySummary {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  defaultBranch: string;
  provider: string;
  private: boolean;
}

export interface CodeBranchSummary {
  name: string;
  sha?: string;
  protected?: boolean;
  default?: boolean;
}

export interface CodeRouteSnapshot {
  repositories: CodeRepositorySummary[];
  branches: CodeBranchSummary[];
}

type ArchiveMode = 'active' | 'all' | 'archived';
type ConversationConsistency = 'eventual' | 'strong';
export type ProjectOrderBy = 'updated_at' | 'created_at';

export class HttpWorkspaceBackendAdapter {
  constructor(
    private readonly baseUrl = import.meta.env.VITE_ASSISTANT_API_BASE ?? 'http://127.0.0.1:8787',
    private readonly organizationId = defaultOrganizationId,
  ) {}

  async snapshot(query?: string, projectOrderBy: ProjectOrderBy = 'updated_at'): Promise<WorkspaceSnapshot> {
    const [session, conversations, projects] = await Promise.all([
      this.getSession(),
      this.listConversations(query),
      this.listProjects(query, 'active', projectOrderBy),
    ]);
    const {
      archivedConversations,
      sidebarProjects,
      archivedProjects,
      projectKnowledge,
      artifacts,
      connectors,
      remoteServers,
      skills,
      plugins,
      sharedChats,
    } = await resolveOptionalSnapshotResources({
      archivedConversations: { promise: this.listConversations(query, 'archived'), fallback: [] as ConversationSummary[] },
      sidebarProjects: { promise: this.listSidebarProjects(), fallback: [] as ProjectSummary[] },
      archivedProjects: { promise: this.listProjects(query, 'archived', projectOrderBy), fallback: [] as ProjectSummary[] },
      projectKnowledge: { promise: this.listProjectKnowledge(undefined, query), fallback: [] as ProjectKnowledgeSummary[] },
      artifacts: { promise: this.listArtifacts(query), fallback: [] as ArtifactSummary[] },
      connectors: { promise: this.listConnectors(), fallback: [] as ConnectorSummary[] },
      remoteServers: { promise: this.listRemoteServers(), fallback: [] as RemoteServerSummary[] },
      skills: { promise: this.listSkills(), fallback: [] as SkillSummary[] },
      plugins: { promise: this.listPlugins(), fallback: [] as PluginSummary[] },
      sharedChats: {
        promise: this.listSharedChats({ query, includeRevoked: true }),
        fallback: [] as SharedChatSummary[],
      },
    });

    return {
      session,
      conversations,
      archivedConversations,
      sidebarProjects,
      projects,
      archivedProjects,
      projectConversations: [],
      projectAccess: [],
      projectKnowledgeStats: [],
      projectKnowledge,
      projectSyncSources: [],
      artifacts,
      connectors: [...connectors, ...remoteServers.map(toRemoteServerConnector)],
      skills,
      plugins,
      sharedChats,
    };
  }

  async getSession(): Promise<SessionPayload> {
    const [appStart, syncSettings] = await Promise.all([
      this.request<OfficialAppStartPayload>('/edge-api/bootstrap/:organizationId/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false'),
      this.request<OfficialSyncSettingsPayload>('/api/organizations/:organizationId/sync/settings'),
    ]);
    const { activeSessions } = await resolveOptionalSnapshotResources({
      activeSessions: {
        promise: this.request<OfficialActiveSessionsPayload>('/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai'),
        fallback: emptyActiveSessionsPayload(),
      },
    });
    const officialSettingsSource = {
      ...settingsFromOfficialAppStart(appStart),
      ...settingsFromOfficialSyncPayload(syncSettings),
    };
    const settings = settingsFromOfficialSync(officialSettingsSource);

    return {
      user: {
        displayName: appStart.user?.display_name ?? appStart.account?.display_name ?? appStart.account?.full_name ?? settings.displayName,
        email: appStart.user?.email ?? appStart.account?.email_address ?? settings.email,
        plan: appStart.user?.plan ?? settings.plan,
      },
      accountSessions: accountSessionsFromOfficial(activeSessions),
      models: defaultClaudeModels.map((model) => ({ ...model })),
      modelMappings: [],
      capabilities: {
        ...defaultSessionCapabilities,
        artifacts: appStart.features?.artifacts ?? booleanValue(officialSettingsSource.enabled_artifacts_attachments, settings.artifactsEnabled),
        webSearch: appStart.features?.web_search ?? booleanValue(officialSettingsSource.enabled_web_search, settings.webSearchEnabled),
        connectors: appStart.features?.connectors ?? connectorsEnabledFromOfficialSync(syncSettings) ?? true,
        skills: appStart.features?.skills ?? defaultSessionCapabilities.skills,
        code: appStart.features?.claude_code ?? appStart.features?.code ?? officialCapabilityEnabled(appStart, ['claude_code', 'code']),
        design: appStart.features?.design ?? officialCapabilityEnabled(appStart, ['design']),
      },
      settings,
    };
  }

  async prefetchGlobalBootstrap(): Promise<void> {
    const requests: Array<Promise<unknown>> = [];

    requests.push(this.request<OfficialAppStartPayload>('/edge-api/bootstrap/:organizationId/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false'));
    requests.push(this.request<OfficialSyncSettingsPayload>('/api/organizations/:organizationId/sync/settings'));
    requests.push(this.request<OfficialClaudeWebExperiencePayload>('/api/organizations/:organizationId/experiences/claude_web?locale=en-US'));
    requests.push(this.request<OfficialAccountProfilePayload>('/api/account_profile'));
    requests.push(this.request<OfficialAccountInvitesPayload>('/api/accounts/:organizationId/invites'));
    requests.push(this.request<OfficialOrganizationsDiscoverablePayload>('/api/organizations/discoverable'));
    requests.push(this.request<OfficialOrganizationDetailsPayload>('/api/organizations/:organizationId'));
    requests.push(this.request<OfficialBillingGiftPurchaseEligibilityPayload>('/api/billing/:organizationId/gift/purchase_eligibility'));
    requests.push(this.request<OfficialOverageSpendLimitPayload>('/api/organizations/:organizationId/overage_spend_limit'));
    requests.push(this.request<OfficialCurrentUserAccessPayload>('/api/bootstrap/:organizationId/current_user_access'));
    requests.push(this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-account-marketplaces'));

    await Promise.all(requests);
  }

  async prefetchCustomizeRoute(view: 'overview' | 'connectors' | 'skills'): Promise<void> {
    const requests: Array<Promise<unknown>> = [];

    requests.push(this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=30&starred=true'));
    requests.push(this.request<OfficialSubscriptionDetailsPayload>('/api/organizations/:organizationId/subscription_details?cached=true'));
    requests.push(this.request<OfficialCoworkSettingsPayload>('/api/organizations/:organizationId/cowork_settings'));
    requests.push(this.request<OfficialClaudeCodeUserSettingsPayload>('/api/claude_code/organizations/:organizationId/user_settings'));
    requests.push(this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces'));
    requests.push(this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'));
    requests.push(this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'));

    if (view === 'connectors') {
      requests.push(this.request<OfficialGitHubSyncAuthPayload>('/api/organizations/:organizationId/sync/github/auth'));
      requests.push(this.request<OfficialOAuthTokensPayload>('/api/oauth/organizations/:organizationId/oauth_tokens?application_slug=xcode'));
      requests.push(this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap'));
    }

    await Promise.all(requests);
  }

  async getCodeRoute(): Promise<CodeRouteSnapshot> {
    const repositoriesPayload = await this.request<OfficialClaudeCodeRepositoryListPayload>('/api/organizations/:organizationId/code/repos?skip_status=true');
    const repositories = codeRepositoriesFromOfficial(repositoriesPayload);
    const firstRepository = repositories[0];
    const branches = firstRepository
      ? codeBranchesFromOfficial(
          await this.request<OfficialGitHubBranchesPayload>(
            `/api/github/organizations/:organizationId/${encodeURIComponent(firstRepository.provider)}/${encodeURIComponent(firstRepository.owner)}/${encodeURIComponent(firstRepository.name)}/branches`,
          ),
        )
      : [];

    return {
      repositories,
      branches,
    };
  }

  async prefetchSettingsSection(section: OfficialSettingsSectionKey): Promise<void> {
    const requests: Array<Promise<unknown>> = [];

    if (section === 'general') {
      requests.push(this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'));
      requests.push(this.request<OfficialKycStatusPayload>('/api/organizations/:organizationId/kyc_status'));
      requests.push(this.request<OfficialAccountProfilePayload>('/api/account_profile'));
      requests.push(this.request<OfficialRavenEligibilityPayload>('/api/account/raven_eligible'));
      requests.push(this.request<OfficialOrganizationsDiscoverablePayload>('/api/organizations/discoverable'));
      requests.push(this.request<OfficialOrganizationDetailsPayload>('/api/organizations/:organizationId'));
      requests.push(this.request<OfficialPendingDomainClaimPayload>('/api/organizations/:organizationId/pending_domain_claim'));
      requests.push(this.request<OfficialNotificationPreferencesPayload>('/api/organizations/:organizationId/notification/preferences'));
      requests.push(this.request<OfficialTokenBakeoffPayload>('/api/auth/token_bakeoff', { method: 'POST' }));
    }

    if (section === 'account') {
      requests.push(this.request<OfficialAccountDeletionAllowedPayload>('/api/account/deletion-allowed'));
      requests.push(this.request<OfficialActiveSessionsPayload>('/api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai'));
      requests.push(this.request<OfficialAccountInvitesPayload>('/api/accounts/:organizationId/invites'));
      requests.push(this.request<OfficialCoworkSettingsPayload>('/api/organizations/:organizationId/cowork_settings'));
    }

    if (section === 'privacy') {
      const notificationChannelsRequest = officialNotificationChannelsRequestBody();
      requests.push(this.request<OfficialSyncSettingsPayload>('/api/organizations/:organizationId/sync/settings'));
      requests.push(this.request<OfficialAccountProfilePayload>('/api/account_profile'));
      requests.push(this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'));
      requests.push(this.request<OfficialKycStatusPayload>('/api/organizations/:organizationId/kyc_status'));
      requests.push(this.request<OfficialTokenBakeoffPayload>('/api/auth/token_bakeoff', { method: 'POST' }));
      requests.push(
        this.request<OfficialNotificationChannelsPayload>('/api/organizations/:organizationId/notification/channels', {
          method: 'POST',
          body: JSON.stringify(notificationChannelsRequest),
        }),
      );
    }

    if (section === 'billing') {
      const consumerPricingRequest = officialConsumerPricingRequestBody({ billingInterval: 'monthly' });
      requests.push(this.request<OfficialOrganizationsDiscoverablePayload>('/api/organizations/discoverable'));
      requests.push(this.request<OfficialSubscriptionDetailsPayload>('/api/organizations/:organizationId/subscription_details'));
      requests.push(this.request<OfficialStripeBalancePayload>('/api/stripe/:organizationId/balance'));
      requests.push(this.request<OfficialBillingGiftPurchaseEligibilityPayload>('/api/billing/:organizationId/gift/purchase_eligibility'));
      requests.push(this.request<OfficialCurrentUserAccessPayload>('/api/bootstrap/:organizationId/current_user_access'));
      requests.push(this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-account-marketplaces'));
      requests.push(this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces'));
      requests.push(
        this.request<OfficialConsumerPricingPayload>('/api/billing/:organizationId/consumer_pricing', {
          method: 'POST',
          body: JSON.stringify(consumerPricingRequest),
        }),
      );
      requests.push(this.request<OfficialPausedSubscriptionDetailsPayload>('/api/organizations/:organizationId/paused_subscription_details'));
    }

    if (section === 'usage') {
      requests.push(this.request<OfficialOverageSpendLimitPayload>('/api/organizations/:organizationId/overage_spend_limit'));
      requests.push(this.request<OfficialSubscriptionDetailsPayload>('/api/organizations/:organizationId/subscription_details?cached=true'));
      requests.push(this.request<OfficialOverageCreditGrantPayload>('/api/organizations/:organizationId/overage_credit_grant'));
      requests.push(this.request<OfficialPrepaidCreditsPayload>('/api/organizations/:organizationId/prepaid/credits'));
      requests.push(this.request<OfficialPaymentMethodPayload>('/api/organizations/:organizationId/payment_method'));
      requests.push(this.request<OfficialUsagePayload>('/api/organizations/:organizationId/usage'));
    }

    if (section === 'capabilities') {
      requests.push(this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'));
      requests.push(this.request<OfficialMemoryPayload>('/api/organizations/:organizationId/memory'));
    }

    if (section === 'skills') {
      requests.push(this.request<OfficialSkillListPayload>('/api/organizations/:organizationId/skills/list-skills'));
    }

    if (section === 'developer') {
      requests.push(this.request<OfficialOAuthTokensPayload>('/api/oauth/organizations/:organizationId/oauth_tokens?application_slug=claude-code'));
      requests.push(this.request<OfficialReferralEligibilityPayload>('/api/organizations/:organizationId/referral/eligibility?campaign=claude_code_guest_pass&source=claude_code'));
    }

    if (section === 'connectors') {
      requests.push(this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap'));
    }

    if (section === 'plugins') {
      requests.push(this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'));
    }

    if (section === 'experience') {
      requests.push(this.request<OfficialClaudeWebExperiencePayload>('/api/organizations/:organizationId/experiences/claude_web?locale=en-US'));
      requests.push(this.request<OfficialRavenEligibilityPayload>('/api/account/raven_eligible'));
    }

    await Promise.all(requests);
  }

  async prefetchChatDetail(conversationId: string, artifactIds: string[] = []): Promise<void> {
    const requests: Array<Promise<unknown>> = [];

    requests.push(this.request<OfficialNotificationPreferencesPayload>('/api/organizations/:organizationId/notification/preferences'));
    requests.push(this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=200&creator_filter=is_creator'));
    requests.push(this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=200&creator_filter=is_not_creator'));
    requests.push(this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces'));
    requests.push(this.request<OfficialCoworkSettingsPayload>('/api/organizations/:organizationId/cowork_settings'));
    requests.push(this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'));
    requests.push(this.request<OfficialMemoryPayload>('/api/organizations/:organizationId/memory'));
    requests.push(this.request<OfficialClaudeCodeUserSettingsPayload>('/api/claude_code/organizations/:organizationId/user_settings'));
    requests.push(this.request<OfficialSkillListPayload>('/api/organizations/:organizationId/skills/list-skills'));
    requests.push(this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'));
    requests.push(this.request<OfficialPendingDomainClaimPayload>('/api/organizations/:organizationId/pending_domain_claim'));

    for (const artifactId of artifactIds) {
      requests.push(this.request<OfficialArtifactVersionsPayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}/versions?source=w`));
    }

    await Promise.all(requests);
    void conversationId;
  }

  async prefetchPostCompletion(
    conversationId: string,
    options: { projectId?: string; artifactIds?: string[] } = {},
  ): Promise<void> {
    const requests: Array<Promise<unknown>> = [];

    requests.push(this.request<OfficialOrganizationDetailsPayload>('/api/organizations/:organizationId'));
    requests.push(this.request<OfficialMemoryPayload>('/api/organizations/:organizationId/memory'));
    requests.push(this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap'));
    requests.push(this.request<OfficialArtifactVersionsPayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(conversationId)}/versions?source=w`));

    for (const artifactId of options.artifactIds ?? []) {
      requests.push(this.request<OfficialArtifactVersionsPayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}/versions?source=w`));
    }

    if (options.projectId) {
      requests.push(this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(options.projectId)}`));
    }

    await Promise.all(requests);
  }

  async prefetchProjectDetail(projectId: string): Promise<void> {
    const encodedProjectId = encodeURIComponent(projectId);
    await Promise.all([
      this.request<OfficialRavenEligibilityPayload>('/api/account/raven_eligible'),
      this.request<OfficialNotificationPreferencesPayload>('/api/organizations/:organizationId/notification/preferences'),
      this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=200&creator_filter=is_creator'),
      this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=200&creator_filter=is_not_creator'),
      this.request<OfficialProjectListPayload>('/api/organizations/:organizationId/projects_v2?limit=1&offset=0'),
      this.request<OfficialRemoteServerListPayload>('/api/organizations/:organizationId/mcp/remote_servers'),
      this.request<OfficialSharesPayload>('/api/organizations/:organizationId/shares'),
      this.request<OfficialGitHubSyncAuthPayload>('/api/organizations/:organizationId/sync/github/auth'),
      this.request<OfficialOAuthTokensPayload>('/api/oauth/organizations/:organizationId/oauth_tokens?application_slug=xcode'),
      this.request<OfficialMemorySettingsPayload>('/api/organizations/:organizationId/memory/settings'),
      this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'),
      this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}`),
      this.request<OfficialProjectAccountsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/accounts`),
      this.request<OfficialProjectPermissionsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/permissions`),
      this.request<OfficialProjectRolesPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/roles`),
      this.request<OfficialGrantableShareGroupsPayload>('/api/organizations/:organizationId/grantable_share_groups'),
      this.request<OfficialProjectKnowledgeStatsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/kb/stats`),
      this.request<OfficialProjectConversationsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/conversations_v2?limit=30&offset=0`),
      this.request<OfficialProjectDocumentListPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/docs`),
      this.request<OfficialProjectSyncSourceListPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/syncs?calculate_size=false`),
      this.request<OfficialProjectFileListPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/files`),
      this.request<OfficialProjectSyncStatusPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/sync`),
      this.request<OfficialProjectSyncTriggerPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/sync`, {
        method: 'POST',
        body: JSON.stringify(officialProjectSyncTriggerRequestBody({ projectUuid: projectId })),
      }),
    ]);
  }

  async prefetchProjectGitHubRepos(projectId: string): Promise<void> {
    await Promise.all([
      this.request<OfficialGitHubSyncAuthPayload>('/api/organizations/:organizationId/sync/github/auth'),
      this.request<OfficialGitHubReposPayload>('/api/organizations/:organizationId/sync/github/repos'),
      this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}`),
    ]);
  }

  async prefetchProjectDirectory(projectId: string): Promise<void> {
    await Promise.all([
      this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces'),
      this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-account-marketplaces'),
      this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'),
      this.request<OfficialConnectorListPayload>('/api/organizations/:organizationId/mcp/v2/connectors'),
      this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap'),
      this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}`),
    ]);
  }

  async prefetchConnectorDirectory(): Promise<void> {
    await Promise.all([
      this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-default-marketplaces'),
      this.request<OfficialMarketplaceListPayload>('/api/organizations/:organizationId/marketplaces/list-account-marketplaces'),
      this.request<OfficialPluginListPayload>('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true'),
      this.request<OfficialConnectorListPayload>('/api/organizations/:organizationId/mcp/v2/connectors'),
      this.request<OfficialMcpBootstrapPayload>('/api/organizations/:organizationId/mcp/v2/bootstrap'),
    ]);
  }

  async prefetchProjectCustomConnector(projectId: string): Promise<void> {
    const directoryServersPath = '/api/directory/servers?limit=500&visibility=commercial%2Chealth%2Cgsuite-google';
    await this.publicDirectoryRequest<OfficialDirectoryServersPayload>(directoryServersPath);
    void projectId;
  }

  async prefetchProjectCreateDialog(): Promise<void> {
    await this.request<OfficialStarterProjectPayload>('/api/organizations/:organizationId/starter_project');
  }

  async createProjectCustomConnector(input: WorkspaceProjectCustomConnectorCreateInput): Promise<RemoteServerSummary> {
    const requestBody = officialRemoteServerCreateRequestBody(remoteServerCreateInputFromUi(input));
    const remoteServer = await this.request<OfficialRemoteServerResponsePayload>('/api/organizations/:organizationId/mcp/remote_servers', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    await this.request<OfficialRemoteServerListPayload>('/api/organizations/:organizationId/mcp/remote_servers');
    const bootstrapEvents = await this.requestEventStream<OfficialMcpBootstrapStreamEvent>('/api/organizations/:organizationId/mcp/v2/bootstrap');
    validateOfficialMcpBootstrapStreamEvents(bootstrapEvents);
    return remoteServer;
  }

  async prefetchProjectsRoute(query?: string, orderBy: ProjectOrderBy = 'updated_at'): Promise<void> {
    const activeParams = new URLSearchParams({
      limit: '30',
      offset: '0',
      filter: 'is_creator',
      order_by: orderBy,
      searchQuery: query?.trim() ?? '',
      is_archived: 'false',
    });
    const archivedParams = new URLSearchParams({
      limit: '30',
      offset: '0',
      filter: 'is_creator',
      order_by: orderBy,
      is_archived: 'true',
    });

    await Promise.all([
      this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=30&starred=true'),
      this.request<OfficialProjectListPayload>(`/api/organizations/:organizationId/projects_v2?${activeParams.toString()}`),
      this.request<OfficialProjectListPayload>(`/api/organizations/:organizationId/projects_v2?${archivedParams.toString()}`),
      this.request<OfficialProjectCountPayload>('/api/organizations/:organizationId/projects/count'),
    ]);
  }

  async listConversations(query?: string, archiveMode: ArchiveMode = 'active'): Promise<ConversationSummary[]> {
    if (archiveMode === 'active') {
      return this.listActiveConversations(query);
    }

    const payload = await this.request<OfficialConversationListPayload>(
      this.conversationListPath(query, archiveMode),
    );
    return conversationRowsFromOfficialList(payload);
  }

  private async listActiveConversations(query?: string): Promise<ConversationSummary[]> {
    const baseParams = new URLSearchParams({
      limit: '30',
      consistency: 'eventual',
    });
    if (query?.trim()) baseParams.set('searchQuery', query.trim());

    const starredParams = new URLSearchParams(baseParams);
    starredParams.set('starred', 'true');
    const unstarredParams = new URLSearchParams(baseParams);
    unstarredParams.set('starred', 'false');

    const [starred, unstarred] = await Promise.all([
      this.request<OfficialConversationListPayload>(`/api/organizations/:organizationId/chat_conversations_v2?${starredParams.toString()}`),
      this.request<OfficialConversationListPayload>(`/api/organizations/:organizationId/chat_conversations_v2?${unstarredParams.toString()}`),
    ]);

    return mergeConversationLists(conversationRowsFromOfficialList(starred), conversationRowsFromOfficialList(unstarred));
  }

  async getConversation(conversationId: string, consistency: ConversationConsistency = 'eventual'): Promise<ConversationDetail> {
    const payload = await this.request<OfficialConversationDetailPayload>(this.conversationDetailPath(conversationId, consistency));
    return conversationFromOfficialDetail(payload);
  }

  async createConversationTitle(conversationId: string, input: { messageContent: string; recentTitles?: string[] }): Promise<ConversationSummary> {
    const requestBody = officialConversationTitleRequestBody({
      message_content: input.messageContent,
      recent_titles: input.recentTitles ?? [],
    });
    const payload = await this.request<OfficialConversationTitleResponsePayload>(
      `${this.conversationPath(conversationId)}/title`,
      {
        method: 'POST',
        body: JSON.stringify(requestBody),
      },
    );
    if (payload.conversation) return payload.conversation;

    return conversationSummaryFromDetail(await this.getConversation(conversationId, 'strong'));
  }

  async updateMessage(
    conversationId: string,
    messageId: string,
    update: MessageUpdateInput,
  ): Promise<StoredMessage> {
    const requestBody = officialMessageUpdateRequestBody(update);
    const payload = await this.request<OfficialMessageResponsePayload>(
      `${this.conversationPath(conversationId)}/messages/${encodeURIComponent(messageId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(requestBody),
      },
    );
    return payload.message;
  }

  async updateConversation(
    conversationId: string,
    update: { title?: string; archived?: boolean; projectId?: string | null; starred?: boolean },
  ): Promise<ConversationSummary> {
    const requestBody = officialConversationUpdateRequestBody(update);
    const payload = await this.request<OfficialConversationResponsePayload>(this.conversationPath(conversationId), {
      method: 'PATCH',
      body: JSON.stringify(requestBody),
    });
    return payload.conversation;
  }

  async deleteConversation(conversationId: string): Promise<void> {
    await this.request<OfficialConversationDeletePayload>(this.conversationPath(conversationId), { method: 'DELETE' });
  }

  async listSharedChats(options: { query?: string; includeRevoked?: boolean } = {}): Promise<SharedChatSummary[]> {
    const params = new URLSearchParams();
    if (options.query?.trim()) params.set('searchQuery', options.query.trim());
    if (options.includeRevoked) params.set('include_revoked', 'true');
    const path = params.size ? `/api/organizations/:organizationId/shared_chats?${params.toString()}` : '/api/organizations/:organizationId/shared_chats';
    const payload = await this.request<OfficialSharedChatListPayload>(path);
    return payload.sharedChats;
  }

  async shareConversation(conversationId: string): Promise<SharedChatSummary> {
    const payload = await this.request<OfficialSharedChatResponsePayload>(`${this.conversationPath(conversationId)}/share`, {
      method: 'POST',
    });
    return payload.sharedChat;
  }

  async getSharedChat(sharedChatId: string): Promise<SharedChatSummary> {
    const payload = await this.request<OfficialSharedChatResponsePayload>(`/api/organizations/:organizationId/shared_chats/${encodeURIComponent(sharedChatId)}`);
    return payload.sharedChat;
  }

  async revokeSharedChat(sharedChatId: string): Promise<SharedChatSummary> {
    const payload = await this.request<OfficialSharedChatResponsePayload>(`/api/organizations/:organizationId/shared_chats/${encodeURIComponent(sharedChatId)}`, {
      method: 'DELETE',
    });
    return payload.sharedChat;
  }

  async getSharedChatDetail(sharedChatId: string): Promise<SharedChatDetail> {
    return this.request<OfficialSharedChatDetailPayload>(`/api/organizations/:organizationId/shared_chats/${encodeURIComponent(sharedChatId)}/conversation`);
  }

  async listProjects(query?: string, archiveMode: ArchiveMode = 'active', orderBy: ProjectOrderBy = 'updated_at'): Promise<ProjectSummary[]> {
    const params = new URLSearchParams({
      limit: '30',
      offset: '0',
      filter: 'is_creator',
      order_by: orderBy,
      searchQuery: query?.trim() ?? '',
      is_archived: archiveMode === 'archived' ? 'true' : 'false',
    });
    const payload = await this.request<OfficialProjectListPayload>(`/api/organizations/:organizationId/projects_v2?${params.toString()}`);
    return payload.data.map(projectFromOfficialDetail);
  }

  async listSidebarProjects(): Promise<ProjectSummary[]> {
    const payload = await this.request<OfficialLegacyProjectListPayload>('/api/organizations/:organizationId/projects?include_harmony_projects=true&limit=30&starred=true');
    return payload.map(projectFromOfficialDetail);
  }

  async getProjectCounts(): Promise<OfficialProjectCountPayload> {
    return this.request<OfficialProjectCountPayload>('/api/organizations/:organizationId/projects/count');
  }

  async getProjectDetail(projectId: string): Promise<ProjectDetailBundle> {
    const encodedProjectId = encodeURIComponent(projectId);
    const [projectPayload, accounts, permissions, roles, grantableShareGroups, knowledgeStats, knowledge, syncSources, conversationsPayload, artifacts] = await Promise.all([
      this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}`),
      this.request<OfficialProjectAccountsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/accounts`),
      this.request<OfficialProjectPermissionsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/permissions`),
      this.request<OfficialProjectRolesPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/roles`),
      this.request<OfficialGrantableShareGroupsPayload>('/api/organizations/:organizationId/grantable_share_groups'),
      this.request<OfficialProjectKnowledgeStatsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/kb/stats`),
      this.listProjectKnowledge(projectId),
      this.listProjectSyncSources(projectId),
      this.request<OfficialProjectConversationsPayload>(`/api/organizations/:organizationId/projects/${encodedProjectId}/conversations_v2?limit=30&offset=0`),
      this.listArtifacts(),
    ]);
    const conversations = projectConversationRowsFromOfficialPayload(conversationsPayload);
    const conversationIds = new Set(conversations.map((conversation) => conversation.id));

    return {
      project: projectFromOfficialDetail(projectPayload),
      accounts,
      permissions,
      roles,
      grantableShareGroups,
      knowledgeStats,
      knowledge,
      syncSources,
      conversations,
      artifacts: artifacts.filter((artifact) => artifact.conversationId && conversationIds.has(artifact.conversationId)),
    };
  }

  async listProjectSyncSources(projectId: string): Promise<OfficialProjectSyncSourcePayload[]> {
    return this.request<OfficialProjectSyncSourceListPayload>(
      `/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/syncs?calculate_size=false`,
    );
  }

  async createProjectSyncSource(projectId: string, body: OfficialProjectSyncCreateRequest): Promise<OfficialProjectSyncSourcePayload> {
    const requestBody = officialProjectSyncCreateRequestBody(body);
    return this.request<OfficialProjectSyncSourcePayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/syncs`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
  }

  async createProject(input: { name?: string; description?: string; instructions?: string } = {}): Promise<ProjectSummary> {
    const requestBody = officialProjectMutationRequestBody({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.instructions !== undefined ? { custom_instructions: input.instructions } : {}),
      is_private: true,
    }, ['is_private']);
    const payload = await this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return projectFromOfficialDetail(payload);
  }

  async updateProject(
    projectId: string,
    update: { name?: string; description?: string; instructions?: string; archived?: boolean; starred?: boolean },
  ): Promise<ProjectSummary> {
    const requestBody = officialProjectMutationRequestBody({
      ...(update.name !== undefined ? { name: update.name } : {}),
      ...(update.description !== undefined ? { description: update.description } : {}),
      ...(update.instructions !== undefined ? { custom_instructions: update.instructions } : {}),
      ...(update.archived !== undefined ? { is_archived: update.archived } : {}),
      ...(update.starred !== undefined ? { is_starred: update.starred } : {}),
    });
    const payload = await this.request<OfficialProjectDetailPayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}`, {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    });
    return projectFromOfficialDetail(payload);
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.request<OfficialProjectDeletePayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
  }

  async listProjectKnowledge(projectId?: string, query?: string): Promise<ProjectKnowledgeSummary[]> {
    const params = new URLSearchParams();
    if (query?.trim()) params.set('searchQuery', query.trim());
    if (!projectId) {
      const path = params.size ? `/api/organizations/:organizationId/project_knowledge?${params.toString()}` : '/api/organizations/:organizationId/project_knowledge';
      const payload = await this.request<OfficialProjectKnowledgeListPayload>(path);
      return payload.knowledge;
    }

    const path = params.size
      ? `/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/knowledge?${params.toString()}`
      : `/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/knowledge`;
    const payload = await this.request<OfficialProjectKnowledgeListPayload>(path);
    return payload.knowledge;
  }

  async createProjectKnowledge(
    projectId: string,
    input: {
      title?: string;
      sourceType?: ProjectKnowledgeSummary['sourceType'];
      mimeType?: string;
      size?: number;
      contentText?: string;
      contentBase64?: string;
    },
  ): Promise<ProjectKnowledgeSummary> {
    if (input.sourceType === 'text' && typeof input.contentText === 'string') {
      const document = await this.createProjectDocument(projectId, {
        file_name: input.title || 'Untitled document',
        content: input.contentText,
      });
      return projectKnowledgeFromOfficialDocument(document);
    }

    const requestBody = officialProjectKnowledgeCreateRequestBody(input);
    const payload = await this.request<OfficialProjectKnowledgeResponsePayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/knowledge`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.knowledge;
  }

  async listProjectDocuments(projectId: string): Promise<OfficialProjectDocumentPayload[]> {
    return this.request<OfficialProjectDocumentListPayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/docs`);
  }

  async getProjectDocument(projectId: string, documentId: string): Promise<OfficialProjectDocumentPayload> {
    return this.request<OfficialProjectDocumentResponsePayload>(
      `/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/docs/${encodeURIComponent(documentId)}`,
    );
  }

  async createProjectDocument(
    projectId: string,
    input: { file_name: string; content: string },
  ): Promise<OfficialProjectDocumentPayload> {
    const requestBody = officialProjectDocumentCreateRequestBody(input);
    return this.request<OfficialProjectDocumentResponsePayload>(`/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/docs`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
  }

  async deleteProjectDocument(projectId: string, documentId: string): Promise<void> {
    await this.request<OfficialProjectDocumentDeletePayload>(
      `/api/organizations/:organizationId/projects/${encodeURIComponent(projectId)}/docs/${encodeURIComponent(documentId)}`,
      { method: 'DELETE' },
    );
  }

  async deleteProjectKnowledge(knowledgeId: string): Promise<void> {
    await this.request<OfficialProjectKnowledgeDeletePayload>(`/api/organizations/:organizationId/project_knowledge/${encodeURIComponent(knowledgeId)}`, { method: 'DELETE' });
  }

  async listArtifacts(query?: string): Promise<ArtifactSummary[]> {
    const payload = await this.request<OfficialArtifactListPayload>(withQuery('/api/organizations/:organizationId/artifacts', query));
    return payload.artifacts;
  }

  async createArtifact(conversationId?: string): Promise<ArtifactSummary> {
    const requestBody = officialArtifactCreateRequestBody({
      title: 'Untitled artifact',
      artifactType: 'document',
      ...(conversationId !== undefined ? { conversationId } : {}),
    });
    const payload = await this.request<OfficialArtifactResponsePayload>('/api/organizations/:organizationId/artifacts', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.artifact;
  }

  async getArtifact(artifactId: string): Promise<ArtifactSummary> {
    const payload = await this.request<OfficialArtifactResponsePayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}`);
    return payload.artifact;
  }

  async downloadArtifact(artifactId: string): Promise<ArtifactDownloadPayload> {
    const payload = await this.request<OfficialArtifactDownloadPayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}/download`);
    return payload.artifact;
  }

  async listArtifactVersions(artifactId: string): Promise<ArtifactVersionSummary[]> {
    const payload = await this.request<OfficialArtifactVersionsPayload>(
      `/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}/versions`,
    );
    return payload.artifact_versions.map(artifactVersionFromOfficial);
  }

  async downloadArtifactBundle(artifactIds: string[]): Promise<ArtifactDownloadBundle> {
    const requestBody = officialArtifactDownloadBundleRequestBody({ artifactIds });
    const payload = await this.request<OfficialArtifactDownloadBundlePayload>('/api/organizations/:organizationId/artifacts/download-bundle', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.bundle;
  }

  async updateArtifact(
    artifactId: string,
    update: { title?: string; preview?: string; content?: string; artifactType?: ArtifactSummary['artifactType']; archived?: boolean },
  ): Promise<ArtifactSummary> {
    const requestBody = officialArtifactUpdateRequestBody(update);
    const payload = await this.request<OfficialArtifactResponsePayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}`, {
      method: 'PATCH',
      body: JSON.stringify(requestBody),
    });
    return payload.artifact;
  }

  async deleteArtifact(artifactId: string): Promise<void> {
    await this.request<OfficialArtifactDeletePayload>(`/api/organizations/:organizationId/artifacts/${encodeURIComponent(artifactId)}`, { method: 'DELETE' });
  }

  async createAttachment(input: {
    name: string;
    mimeType: string;
    size: number;
    contentText?: string;
    contentBase64?: string;
  }, signal?: AbortSignal): Promise<AttachmentSummary> {
    const requestBody = officialAttachmentCreateRequestBody(input);
    const payload = await this.request<OfficialAttachmentResponsePayload>('/api/organizations/:organizationId/attachments', {
      method: 'POST',
      signal,
      body: JSON.stringify(requestBody),
    });
    return payload.attachment;
  }

  async downloadAttachment(attachmentId: string): Promise<AttachmentDownloadPayload> {
    const payload = await this.request<OfficialAttachmentDownloadPayload>(`/api/organizations/:organizationId/attachments/${encodeURIComponent(attachmentId)}/download`);
    return payload.attachment;
  }

  async listConnectors(query?: string): Promise<ConnectorSummary[]> {
    const payload = await this.request<OfficialConnectorListPayload>(withQuery('/api/organizations/:organizationId/mcp/v2/connectors', query));
    return payload.connectors;
  }

  async listRemoteServers(): Promise<RemoteServerSummary[]> {
    return this.request<OfficialRemoteServerListPayload>('/api/organizations/:organizationId/mcp/remote_servers');
  }

  async updateConnector(connectorId: string, update: { status?: ConnectorSummary['status'] }): Promise<ConnectorSummary> {
    const requestBody = officialConnectorUpdateRequestBody(update);
    const payload = await this.request<OfficialConnectorResponsePayload>(`/api/organizations/:organizationId/mcp/v2/connectors/${encodeURIComponent(connectorId)}`, {
      method: 'PATCH',
      body: JSON.stringify(requestBody),
    });
    return payload.connector;
  }

  async createConnector(input: ConnectorCreateInput): Promise<ConnectorSummary> {
    const requestBody = officialConnectorCreateRequestBody(input);
    const payload = await this.request<OfficialConnectorResponsePayload>('/api/organizations/:organizationId/mcp/v2/connectors', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.connector;
  }

  async listSkills(query?: string): Promise<SkillSummary[]> {
    const payload = await this.request<OfficialSkillListPayload>(withQuery('/api/organizations/:organizationId/skills/list-skills', query));
    return payload.skills;
  }

  async createSkill(input: SkillCreateInput): Promise<SkillSummary> {
    const requestBody = officialSkillCreateRequestBody(input);
    const payload = await this.request<OfficialSkillResponsePayload>('/api/organizations/:organizationId/skills', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.skill;
  }

  async updateSkill(skillId: string, update: { status?: SkillSummary['status'] }): Promise<SkillSummary> {
    const requestBody = officialSkillUpdateRequestBody(update);
    const payload = await this.request<OfficialSkillResponsePayload>(`/api/organizations/:organizationId/skills/${encodeURIComponent(skillId)}`, {
      method: 'PATCH',
      body: JSON.stringify(requestBody),
    });
    return payload.skill;
  }

  async listPlugins(query?: string): Promise<PluginSummary[]> {
    const payload = await this.request<OfficialPluginListPayload>(
      withQuery('/api/organizations/:organizationId/plugins/list-plugins?enabled_only=true', query),
    );
    return payload.plugins;
  }

  async createPlugin(input: PluginCreateInput): Promise<PluginSummary> {
    const requestBody = officialPluginCreateRequestBody(input);
    const payload = await this.request<OfficialPluginResponsePayload>('/api/organizations/:organizationId/plugins', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.plugin;
  }

  async updatePlugin(pluginId: string, update: { status?: PluginSummary['status'] }): Promise<PluginSummary> {
    const requestBody = officialPluginUpdateRequestBody(update);
    const payload = await this.request<OfficialPluginResponsePayload>(`/api/organizations/:organizationId/plugins/${encodeURIComponent(pluginId)}`, {
      method: 'PATCH',
      body: JSON.stringify(requestBody),
    });
    return payload.plugin;
  }

  async updateSettings(settings: SettingsState): Promise<SettingsState> {
    const requestBody = officialSettingsUpdateRequestBody({ settings: settingsToOfficialSync(settings) });
    const payload = await this.request<OfficialSyncSettingsPayload>('/api/organizations/:organizationId/sync/settings', {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    });
    return settingsFromOfficialSync(settingsFromOfficialSyncPayload(payload));
  }

  async performSettingsAction(action: SettingsActionId): Promise<SettingsActionReceipt> {
    const requestBody = officialSettingsActionRequestBody(action);
    const payload = await this.request<OfficialSettingsActionResponsePayload>('/api/organizations/:organizationId/settings/actions', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    return payload.receipt;
  }

  async exportData(): Promise<DataExportPayload> {
    const payload = await this.request<OfficialDataExportResponsePayload>('/api/organizations/:organizationId/settings/export');
    return payload.export;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${this.officialPath(path)}`, {
      ...init,
      headers: {
        ...officialClientHeaders(),
        ...init?.headers,
      },
    });

    if (!response.ok) {
      let detail = `Workspace request failed with HTTP ${response.status}`;
      try {
        const payload = (await response.json()) as { error?: string };
        if (payload.error) detail = payload.error;
      } catch {
        // Keep the generic HTTP error when the backend does not return JSON.
      }
      throw new Error(detail);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  private async publicDirectoryRequest<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      credentials: 'omit',
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Directory request failed with HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  }

  private async requestEventStream<TEvent extends { event: string; data: unknown }>(path: string): Promise<TEvent[]> {
    const response = await fetch(`${this.baseUrl}${this.officialPath(path)}`, {
      headers: officialClientHeaders({ accept: 'text/event-stream' }),
    });

    if (!response.ok) {
      throw new Error(`Event stream request failed with HTTP ${response.status}`);
    }

    return parseEventStream<TEvent>(await response.text());
  }

  private conversationListPath(query?: string, archiveMode: ArchiveMode = 'active') {
    const params = new URLSearchParams({
      limit: '30',
      consistency: 'eventual',
    });
    if (query?.trim()) params.set('searchQuery', query.trim());
    if (archiveMode === 'archived') params.set('is_archived', 'true');
    if (archiveMode === 'all') params.set('archived', 'true');
    return `/api/organizations/:organizationId/chat_conversations_v2?${params.toString()}`;
  }

  private conversationPath(conversationId: string) {
    return `/api/organizations/${organizationToken}/chat_conversations/${encodeURIComponent(conversationId)}`;
  }

  private conversationDetailPath(conversationId: string, consistency: ConversationConsistency = 'eventual') {
    const params = new URLSearchParams({
      tree: 'True',
      rendering_mode: 'messages',
      render_all_tools: 'true',
      consistency,
    });
    return `${this.conversationPath(conversationId)}?${params.toString()}`;
  }

  private officialPath(path: string) {
    return path.replaceAll(organizationToken, encodeURIComponent(this.organizationId));
  }
}

type OptionalSnapshotResources<T extends Record<string, unknown>> = {
  [Key in keyof T]: {
    promise: Promise<T[Key]>;
    fallback: T[Key];
  };
};

async function resolveOptionalSnapshotResources<T extends Record<string, unknown>>(resources: OptionalSnapshotResources<T>): Promise<T> {
  const keys = Object.keys(resources) as Array<keyof T>;
  const results = await Promise.allSettled(keys.map((key) => resources[key].promise));
  const values = {} as T;

  keys.forEach((key, index) => {
    const result = results[index];
    values[key] = result.status === 'fulfilled' ? result.value : resources[key].fallback;
  });

  return values;
}

function emptyActiveSessionsPayload(): OfficialActiveSessionsPayload {
  return {
    data: [],
    pagination: {
      total: 0,
      limit: 10,
      offset: 0,
      has_more: false,
    },
  };
}

function settingsFromOfficialAppStart(appStart: OfficialAppStartPayload): Record<string, unknown> {
  return {
    ...(appStart.account?.settings ?? {}),
    ...(appStart.organization?.settings ?? {}),
  };
}

function settingsFromOfficialSyncPayload(payload: OfficialSyncSettingsPayload): Record<string, unknown> {
  if (!Array.isArray(payload)) return payload.settings ?? {};

  const source: Record<string, unknown> = {};
  for (const item of payload) {
    if (typeof item.type !== 'string') continue;

    const normalizedType = item.type.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    source[`${normalizedType}_enabled`] = item.enabled;
    source[`enabled_${normalizedType}`] = item.enabled;
  }

  if (payload.some((item) => item.enabled === true)) source.connector_search_enabled = true;
  return source;
}

function conversationFromOfficialDetail(payload: OfficialConversationDetailPayload): ConversationDetail {
  const messages = (payload.chat_messages ?? []).map(messageFromOfficialChatMessage);
  const updatedAt = payload.updated_at ?? messages.at(-1)?.createdAt ?? new Date().toISOString();
  const title = payload.name || 'New conversation';
  const preview = payload.summary || messages.at(-1)?.content || '';

  return {
    id: payload.uuid,
    title,
    preview,
    model: payload.model || defaultSettingsState.selectedModel,
    updatedAt,
    messageCount: messages.length,
    archived: false,
    starred: payload.is_starred,
    isTemporary: Boolean(payload.is_temporary),
    currentLeafMessageId: payload.current_leaf_message_uuid ?? undefined,
    projectId: payload.project_uuid ?? undefined,
    messages,
  };
}

function projectConversationRowsFromOfficialPayload(payload: OfficialProjectConversationsPayload): ConversationSummary[] {
  return payload.data.map(conversationSummaryFromOfficialProjectRow);
}

function conversationSummaryFromOfficialProjectRow(payload: OfficialProjectConversationRow): ConversationSummary {
  return {
    id: payload.uuid,
    title: payload.name || 'New conversation',
    preview: payload.summary || '',
    model: payload.model || defaultSettingsState.selectedModel,
    updatedAt: payload.updated_at || payload.created_at || new Date().toISOString(),
    messageCount: 0,
    projectId: payload.project_uuid ?? undefined,
    archived: false,
    starred: payload.is_starred,
    isTemporary: Boolean(payload.is_temporary),
  };
}

function projectFromOfficialDetail(payload: OfficialProjectDetailPayload): ProjectSummary {
  const docsCount = numberValue(payload.docs_count, 0);
  const filesCount = numberValue(payload.files_count, 0);

  return {
    id: payload.uuid,
    name: payload.name || 'Untitled project',
    description: payload.description ?? '',
    instructions: payload.prompt_template || undefined,
    itemCount: docsCount + filesCount,
    createdAt: payload.created_at || payload.updated_at || new Date().toISOString(),
    updatedAt: payload.updated_at || payload.created_at || new Date().toISOString(),
    archived: payload.archived_at !== null && payload.archived_at !== undefined,
    starred: payload.is_starred,
  };
}

function projectKnowledgeFromOfficialDocument(payload: OfficialProjectDocumentPayload): ProjectKnowledgeSummary {
  return {
    id: payload.uuid,
    projectId: payload.project_uuid,
    title: payload.file_name,
    sourceType: payload.source_type,
    mimeType: 'text/plain',
    size: numberValue(payload.file_size, utf8ByteLength(payload.content)),
    preview: payload.content,
    createdAt: payload.created_at,
    updatedAt: payload.updated_at,
  };
}

function remoteServerCreateInputFromUi(input: WorkspaceProjectCustomConnectorCreateInput): RemoteServerCreateInput {
  return {
    name: input.name,
    url: input.url,
    ...(input.oauthClientId ? { custom_oauth_client_id: input.oauthClientId } : {}),
    ...(input.oauthClientSecret ? { custom_oauth_client_secret: input.oauthClientSecret } : {}),
    id_jag_config: null,
    attestations: [],
  };
}

function utf8ByteLength(value: string) {
  return new TextEncoder().encode(value).length;
}

function toRemoteServerConnector(remoteServer: RemoteServerSummary): ConnectorSummary {
  const provider = providerFromRemoteServerUrl(remoteServer.url);
  const credentialScope = remoteServer.has_custom_oauth_credentials ? 'Custom OAuth credentials' : undefined;

  return {
    id: `remote-server:${remoteServer.uuid}`,
    name: remoteServer.name,
    provider,
    category: 'Custom',
    description: `Remote MCP server at ${remoteServer.url}.`,
    status: 'attention',
    authMode: 'oauth',
    scopes: ['Remote MCP server', credentialScope].filter(isPresent),
    detailBullets: [
      'Chat - Load tools exposed by this remote MCP server after it connects.',
      'Projects - Use the same custom connector created from Project context.',
      `Remote URL - ${remoteServer.url}`,
    ],
    updatedAt: remoteServer.updated_at,
    featured: false,
    source: 'remote_server',
    remoteServerId: remoteServer.uuid,
    remoteServerUrl: remoteServer.url,
  };
}

function providerFromRemoteServerUrl(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return 'Remote MCP';
  }
}

function messageFromOfficialChatMessage(message: OfficialChatMessagePayload): StoredMessage {
  const createdAt = message.created_at ?? message.updated_at ?? new Date().toISOString();
  const contentBlocks = message.content ?? [];
  const textContent =
    message.text?.trim()
      ? message.text
      : contentBlocks
          .filter((part) => !part.type || part.type === 'text')
          .map((part) => part.text)
          .filter(Boolean)
          .join('');
  const streamTools = message.stream_tools?.length
    ? message.stream_tools
    : contentBlocks.map((part) => part.tool_use).filter(isPresent);
  const streamToolResults = message.stream_tool_results?.length
    ? message.stream_tool_results
    : contentBlocks.map((part) => part.tool_result).filter(isPresent);
  const streamArtifacts = message.stream_artifacts?.length
    ? message.stream_artifacts
    : contentBlocks.map((part) => part.artifact).filter(isPresent);
  const streamInteraction =
    message.stream_interaction ?? contentBlocks.map((part) => part.interaction).find(isPresent);
  const streamCitations = message.stream_citations?.length
    ? message.stream_citations
    : contentBlocks.flatMap((part) => part.citations ?? []).filter(isPresent);
  const messageLimit =
    message.message_limit ?? contentBlocks.map((part) => part.message_limit).find(isPresent);
  const stopReason =
    message.stop_reason ?? contentBlocks.map((part) => part.stop_reason).find(isPresent);
  const status = message.status ?? (message.error_code ? 'error' : 'complete');

  return {
    id: message.uuid,
    role: message.sender === 'human' ? 'user' : 'assistant',
    content: textContent,
    status,
    createdAt,
    attachments: message.attachments,
    ...(message.privacy ? { privacy: message.privacy } : {}),
    ...(streamTools.length ? { streamTools } : {}),
    ...(streamToolResults.length ? { streamToolResults } : {}),
    ...(streamArtifacts.length ? { streamArtifacts } : {}),
    ...(streamInteraction ? { streamInteraction } : {}),
    ...(streamCitations.length ? { streamCitations } : {}),
    ...(messageLimit ? { messageLimit } : {}),
    ...(stopReason ? { stopReason } : {}),
    ...(message.error_code ? { errorCode: message.error_code } : {}),
    ...(typeof message.retry_after_ms === 'number' ? { retryAfterMs: message.retry_after_ms } : {}),
    ...(typeof message.recoverable === 'boolean' ? { recoverable: message.recoverable } : {}),
    ...(message.feedback ? { feedback: message.feedback } : {}),
    ...(message.read_aloud_at ? { readAloudAt: message.read_aloud_at } : {}),
    ...(message.versions?.length ? { versions: message.versions } : {}),
    ...(typeof message.active_version_index === 'number' ? { activeVersionIndex: message.active_version_index } : {}),
  };
}

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function conversationSummaryFromDetail(detail: ConversationDetail): ConversationSummary {
  const { messages: _messages, ...summary } = detail;
  return summary;
}

function artifactVersionFromOfficial(version: OfficialArtifactVersionPayload): ArtifactVersionSummary {
  return {
    id: version.id,
    artifactId: version.artifact_id ?? '',
    label: version.label ?? '1',
    title: version.title ?? 'Artifact',
    artifactType: version.type ?? 'document',
    preview: version.preview ?? '',
    content: version.content,
    createdAt: version.created_at ?? new Date().toISOString(),
    updatedAt: version.updated_at ?? version.created_at ?? new Date().toISOString(),
    current: Boolean(version.current),
  };
}

function accountSessionsFromOfficial(payload: OfficialActiveSessionsPayload): AccountSessionSummary[] {
  return (payload.data ?? []).map((session, index) => accountSessionFromOfficial(session, index));
}

function accountSessionFromOfficial(session: OfficialActiveSessionPayload, index: number): AccountSessionSummary {
  const title = officialSessionTitle(session);
  const location = officialSessionLocation(session.location_info);
  const platform = session.user_agent.os_family || session.user_agent.device_family || 'Unknown';

  return {
    id: `official-session-${index}-${session.created_at}`,
    title,
    detail: location,
    platform,
    kind: officialSessionKind(session),
    current: session.is_current,
    createdAt: session.created_at,
    expiresAt: session.expires_at,
    location,
    lastActiveAt: session.updated_at,
    action: session.is_current ? 'logout-current-device' : undefined,
  };
}

function officialSessionTitle(session: OfficialActiveSessionPayload) {
  const browser = session.user_agent.browser_family || session.user_agent.device_family || 'Unknown';
  const os = session.user_agent.os_family || session.user_agent.os_version || 'Unknown';
  return `${browser} (${os})`;
}

function officialSessionLocation(location: OfficialActiveSessionPayload['location_info']) {
  return [location.city, location.region, location.country].filter(Boolean).join(', ');
}

function officialSessionKind(session: OfficialActiveSessionPayload): AccountSessionSummary['kind'] {
  const browser = session.user_agent.browser_family.toLowerCase();
  const device = session.user_agent.device_family.toLowerCase();
  if (browser.includes('claude desktop')) return 'desktop';
  if (device.includes('iphone') || device.includes('android') || device.includes('mobile')) return 'mobile';
  if (browser) return 'browser';
  return 'unknown';
}

function connectorsEnabledFromOfficialSync(payload: OfficialSyncSettingsPayload) {
  if (!Array.isArray(payload)) return undefined;
  return payload.some((item) => item.enabled === true);
}

function officialCapabilityEnabled(appStart: OfficialAppStartPayload, names: string[]) {
  const wanted = new Set(names);
  const capabilities = [
    ...(appStart.organization?.capabilities ?? []),
    ...((appStart.account?.memberships ?? []).flatMap((membership) => membership.organization?.capabilities ?? [])),
  ];

  return capabilities.some((capability) => {
    if (typeof capability === 'string') return wanted.has(capability);
    return [capability.key, capability.name, capability.type].some((value) => typeof value === 'string' && wanted.has(value));
  });
}

function settingsFromOfficialSync(source: Record<string, unknown> = {}): SettingsState {
  const selectedModel = modelValue(source.selected_model ?? source.default_model);

  return {
    ...defaultSettingsState,
    displayName: stringValue(source.display_name, defaultSettingsState.displayName),
    email: stringValue(source.email, defaultSettingsState.email),
    fullName: stringValue(source.full_name, defaultSettingsState.fullName),
    preferredName: stringValue(source.preferred_name, defaultSettingsState.preferredName),
    avatarColor: stringValue(source.avatar_color, defaultSettingsState.avatarColor),
    plan: stringValue(source.plan, defaultSettingsState.plan),
    style: stringValue(source.style, defaultSettingsState.style),
    workDescription: stringValue(source.work_description, defaultSettingsState.workDescription),
    selectedModel,
    effort: enumValue(source.effort, ['default', 'max'] as const, defaultSettingsState.effort),
    theme: enumValue(source.theme, ['system', 'light', 'dark'] as const, defaultSettingsState.theme),
    chatFont: enumValue(source.chat_font, ['anthropic-serif', 'system-sans'] as const, defaultSettingsState.chatFont),
    colorTheme: enumValue(source.color_theme, ['buttery', 'light', 'dark'] as const, defaultSettingsState.colorTheme),
    density: enumValue(source.density, ['normal', 'compact', 'comfortable'] as const, defaultSettingsState.density),
    motion: enumValue(source.motion, ['system', 'reduced'] as const, defaultSettingsState.motion),
    language: stringValue(source.language, defaultSettingsState.language),
    spokenLanguage: stringValue(source.spoken_language, defaultSettingsState.spokenLanguage),
    voiceStyle: enumValue(source.voice_style, ['buttery', 'calm', 'direct'] as const, defaultSettingsState.voiceStyle),
    voiceSpeed: enumValue(source.voice_speed, ['normal', 'faster', 'slower'] as const, defaultSettingsState.voiceSpeed),
    timezone: stringValue(source.timezone, defaultSettingsState.timezone),
    memoryEnabled: booleanValue(source.memory_enabled, defaultSettingsState.memoryEnabled),
    chatSearchEnabled: booleanValue(source.chat_search_enabled, defaultSettingsState.chatSearchEnabled),
    webSearchEnabled: booleanValue(source.web_search_enabled ?? source.enabled_web_search, defaultSettingsState.webSearchEnabled),
    researchEnabled: booleanValue(source.research_enabled, defaultSettingsState.researchEnabled),
    toolsLoadWhenNeeded: booleanValue(source.tools_load_when_needed, defaultSettingsState.toolsLoadWhenNeeded),
    connectorSearchEnabled: booleanValue(
      source.connector_search_enabled ?? source.enabled_connector_suggestions,
      defaultSettingsState.connectorSearchEnabled,
    ),
    flaggedMessageModelSwitching: booleanValue(source.flagged_message_model_switching, defaultSettingsState.flaggedMessageModelSwitching),
    artifactsEnabled: booleanValue(
      source.artifacts_enabled ?? source.enabled_artifacts_attachments ?? source.preview_feature_uses_artifacts,
      defaultSettingsState.artifactsEnabled,
    ),
    aiPoweredArtifactsEnabled: booleanValue(source.ai_powered_artifacts_enabled, defaultSettingsState.aiPoweredArtifactsEnabled),
    inlineVisualizationsEnabled: booleanValue(source.inline_visualizations_enabled, defaultSettingsState.inlineVisualizationsEnabled),
    packageManagersOnly: booleanValue(source.package_managers_only, defaultSettingsState.packageManagersOnly),
    codeExecutionAllowedDomains: stringArrayValue(source.code_execution_allowed_domains, defaultSettingsState.codeExecutionAllowedDomains),
    skillCustomizationEnabled: booleanValue(source.skill_customization_enabled, defaultSettingsState.skillCustomizationEnabled),
    notificationsEnabled: booleanValue(source.notifications_enabled, defaultSettingsState.notificationsEnabled),
    responseCompletionNotifications: booleanValue(source.response_completion_notifications, defaultSettingsState.responseCompletionNotifications),
    codeNotifications: booleanValue(source.code_notifications, defaultSettingsState.codeNotifications),
    codePermissionNotifications: booleanValue(source.code_permission_notifications, defaultSettingsState.codePermissionNotifications),
    codeEmailNotifications: booleanValue(source.code_email_notifications, defaultSettingsState.codeEmailNotifications),
    dispatchNotifications: booleanValue(source.dispatch_notifications, defaultSettingsState.dispatchNotifications),
    dataTrainingEnabled: booleanValue(source.data_training_enabled, defaultSettingsState.dataTrainingEnabled),
    dataRetentionDays: numberValue(source.data_retention_days, defaultSettingsState.dataRetentionDays),
    classifySessionStatesEnabled: booleanValue(source.classify_session_states_enabled, defaultSettingsState.classifySessionStatesEnabled),
    claudeCodeAppearance: enumValue(source.claude_code_appearance, ['light', 'dark'] as const, defaultSettingsState.claudeCodeAppearance),
    codeFontFamily: stringValue(source.code_font_family, defaultSettingsState.codeFontFamily),
    highContrastDarkThemeEnabled: booleanValue(source.high_contrast_dark_theme_enabled, defaultSettingsState.highContrastDarkThemeEnabled),
    createPullRequestsAutomatically: booleanValue(
      source.create_pull_requests_automatically,
      defaultSettingsState.createPullRequestsAutomatically,
    ),
    autofixPullRequestsEnabled: booleanValue(source.autofix_pull_requests_enabled, defaultSettingsState.autofixPullRequestsEnabled),
    browserExtensionDefaultPolicy: enumValue(
      source.browser_extension_default_policy,
      ['ask', 'allow', 'deny'] as const,
      defaultSettingsState.browserExtensionDefaultPolicy,
    ),
    locationMetadataEnabled: booleanValue(source.location_metadata_enabled, defaultSettingsState.locationMetadataEnabled),
  };
}

function codeRepositoriesFromOfficial(payload: OfficialClaudeCodeRepositoryListPayload): CodeRepositorySummary[] {
  return (Array.isArray(payload.repos) ? payload.repos : []).map(codeRepositoryFromOfficial);
}

function codeRepositoryFromOfficial(repository: OfficialClaudeCodeRepositoryPayload): CodeRepositorySummary {
  return {
    id: String(repository.id),
    name: String(repository.name),
    fullName: String(repository.full_name),
    owner: String(repository.owner),
    defaultBranch: String(repository.default_branch),
    provider: String(repository.provider),
    private: Boolean(repository.private),
  };
}

function codeBranchesFromOfficial(payload: OfficialGitHubBranchesPayload): CodeBranchSummary[] {
  return (Array.isArray(payload.branches) ? payload.branches : []).map(codeBranchFromOfficial);
}

function codeBranchFromOfficial(branch: OfficialGitHubBranchPayload): CodeBranchSummary {
  return {
    name: String(branch.name),
    sha: branch.commit?.sha,
    protected: branch.protected,
    default: branch.default,
  };
}

const officialClaudeModelIds = new Set(defaultClaudeModels.map((model) => model.id));

function modelValue(value: unknown) {
  return typeof value === 'string' && officialClaudeModelIds.has(value) ? value : defaultSettingsState.selectedModel;
}

function settingsToOfficialSync(settings: SettingsState): OfficialSettingsUpdateRequest['settings'] {
  return {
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
  };
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback;
}

function booleanValue(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function numberValue(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function stringArrayValue(value: unknown, fallback: string[]) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : fallback;
}

function enumValue<const T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && options.includes(value as T) ? (value as T) : fallback;
}

function withQuery(path: string, query?: string, params?: Record<string, string>) {
  const questionIndex = path.indexOf('?');
  const basePath = questionIndex === -1 ? path : path.slice(0, questionIndex);
  const existingQuery = questionIndex === -1 ? '' : path.slice(questionIndex + 1);
  const searchParams = new URLSearchParams(existingQuery);
  Object.entries(params ?? {}).forEach(([key, value]) => searchParams.set(key, value));
  const trimmed = query?.trim();
  if (trimmed) searchParams.set('searchQuery', trimmed);
  const queryString = searchParams.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

function parseEventStream<TEvent extends { event: string; data: unknown }>(text: string): TEvent[] {
  return text
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const eventLine = lines.find((line) => line.startsWith('event:'));
      const dataLine = lines.find((line) => line.startsWith('data:'));
      const event = eventLine?.slice('event:'.length).trim() ?? 'message';
      const data = dataLine ? JSON.parse(dataLine.slice('data:'.length).trim()) : {};
      return { event, data } as TEvent;
    });
}

const officialMcpBootstrapStreamEventTypeSet = new Set<string>(officialMcpBootstrapStreamEventTypes);
const [, , mcpBootstrapFirstPassCompleteEvent, mcpBootstrapCompletedEvent] = officialMcpBootstrapStreamEventTypes;

function validateOfficialMcpBootstrapStreamEvents(events: OfficialMcpBootstrapStreamEvent[]) {
  for (const event of events) {
    if (!officialMcpBootstrapStreamEventTypeSet.has(event.event)) {
      throw new Error(`Unexpected MCP bootstrap event: ${event.event}`);
    }
  }

  if (!events.some((event) => event.event === mcpBootstrapFirstPassCompleteEvent) || !events.some((event) => event.event === mcpBootstrapCompletedEvent)) {
    throw new Error('MCP bootstrap event stream did not complete.');
  }
}

function mergeConversationLists(...lists: ConversationSummary[][]) {
  const byId = new Map<string, ConversationSummary>();

  for (const list of lists) {
    for (const conversation of list) {
      byId.set(conversation.id, conversation);
    }
  }

  return [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function conversationRowsFromOfficialList(payload: OfficialConversationListPayload): ConversationSummary[] {
  return payload.data;
}
