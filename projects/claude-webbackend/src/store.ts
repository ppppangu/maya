import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import type {
  ArtifactDownloadBundle,
  ArtifactDownloadPayload,
  ArtifactSummary,
  ArtifactVersionSummary,
  AttachmentDownloadPayload,
  AttachmentSummary,
  ConnectorSummary,
  ConnectorCreateInput,
  ConversationDetail,
  ConversationSummary,
  DataExportPayload,
  OfficialProjectSyncSourcePayload,
  OfficialProjectSyncSourceType,
  OfficialProjectSyncStatusState,
  PluginCreateInput,
  PluginSummary,
  ProjectContext,
  ProjectKnowledgeSummary,
  ProjectSummary,
  RemoteServerCreateInput,
  RemoteServerSummary,
  SettingsActionId,
  SettingsActionReceipt,
  SettingsState,
  SharedChatSummary,
  SkillCreateInput,
  SkillSummary,
  StoredMessage,
} from './protocol.js';
import {
  defaultClaudeModels,
  defaultEffortForClaudeModel,
  defaultSettingsState,
  expectedSettingsActionReceiptStatus,
  isSelectableClaudeModelId,
  isSettingsActionId,
  officialProjectSyncSourceTypes,
  officialProjectSyncStatusStates,
  officialProjectSyncSourceLabel,
  officialRemoteServerCustomOauthClientSecretMask,
  settingsActionReceiptTitleById,
} from './protocol.js';
import { streamContentBlocksFromMessage } from './chat/streamProjection.js';

interface StoreState {
  conversations: ConversationDetail[];
  projects: ProjectSummary[];
  projectKnowledge: StoredProjectKnowledge[];
  projectSyncs: StoredProjectSyncSource[];
  artifacts: ArtifactSummary[];
  attachments: StoredAttachment[];
  connectors: ConnectorSummary[];
  remoteServers: RemoteServerSummary[];
  skills: SkillSummary[];
  plugins: PluginSummary[];
  sharedChats: SharedChatSummary[];
  settings: SettingsState;
  settingsActionReceipts: SettingsActionReceipt[];
}

interface StoredProjectKnowledge extends ProjectKnowledgeSummary {
  contentText?: string;
  contentBase64?: string;
}

interface StoredProjectSyncSource extends OfficialProjectSyncSourcePayload {
  projectId: string;
}

interface StoredAttachment extends AttachmentSummary {
  contentText?: string;
  contentBase64?: string;
}

const officialProjectSyncSourceTypeSet: ReadonlySet<string> = new Set(officialProjectSyncSourceTypes);
const officialProjectSyncStatusStateSet: ReadonlySet<string> = new Set(officialProjectSyncStatusStates);

interface NewAttachmentInput {
  name: string;
  mimeType: string;
  size: number;
  contentText?: string;
  contentBase64?: string;
}

interface NewProjectKnowledgeInput {
  title?: string;
  sourceType?: ProjectKnowledgeSummary['sourceType'];
  mimeType?: string;
  size?: number;
  contentText?: string;
  contentBase64?: string;
}

interface NewProjectSyncSourceInput {
  type: OfficialProjectSyncSourceType;
  config: Record<string, unknown>;
}

interface UpdateProjectSyncSourceInput {
  uuid: string;
  config?: Record<string, unknown>;
  statusState?: OfficialProjectSyncStatusState;
}

interface NewArtifactInput {
  id?: string;
  title?: string;
  artifactType?: ArtifactSummary['artifactType'];
  conversationId?: string;
  preview?: string;
  content?: string;
}

type ArchiveMode = 'active' | 'all' | 'archived';
type ProjectOrderBy = 'updated_at' | 'created_at';

export class ClaudeWorkspaceStore {
  constructor(private readonly filePath: string) {}

  async listConversations(options: { query?: string; includeArchived?: boolean; archiveMode?: ArchiveMode } = {}): Promise<ConversationSummary[]> {
    const state = await this.read();
    return [...state.conversations]
      .filter((conversation) => !isTemporaryConversation(conversation))
      .filter((conversation) => shouldIncludeByArchiveMode(conversation.archived, options.archiveMode, options.includeArchived))
      .filter((conversation) => matchesQuery(options.query, conversation.title, conversation.preview, ...conversation.messages.map((message) => message.content)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((conversation) => toConversationSummary(conversation, state.sharedChats));
  }

  async getConversation(id: string): Promise<ConversationDetail | undefined> {
    const state = await this.read();
    const conversation = state.conversations.find((item) => item.id === id);
    return conversation ? withConversationShare(conversation, state.sharedChats) : undefined;
  }

  async updateConversation(
    id: string,
    update: { title?: string; archived?: boolean; projectId?: string | null; starred?: boolean },
  ): Promise<ConversationSummary | undefined> {
    const state = await this.read();
    const conversation = state.conversations.find((item) => item.id === id);
    if (!conversation) return undefined;

    if (typeof update.title === 'string' && update.title.trim()) {
      conversation.title = update.title.trim();
    }

    if (typeof update.archived === 'boolean') {
      conversation.archived = update.archived;
    }

    if (typeof update.starred === 'boolean') {
      conversation.starred = update.starred;
    }

    if (Object.prototype.hasOwnProperty.call(update, 'projectId')) {
      conversation.projectId = update.projectId || undefined;
      updateProjectItemCounts(state);
    }

    conversation.updatedAt = now();
    await this.write(state);
    return toConversationSummary(conversation, state.sharedChats);
  }

  async deleteConversation(id: string): Promise<boolean> {
    const state = await this.read();
    const nextConversations = state.conversations.filter((conversation) => conversation.id !== id);
    const deleted = nextConversations.length !== state.conversations.length;
    state.conversations = nextConversations;
    if (deleted) {
      const timestamp = now();
      state.sharedChats = state.sharedChats.map((share) =>
        share.conversationId === id && !share.revokedAt
          ? {
              ...share,
              revokedAt: timestamp,
              updatedAt: timestamp,
            }
          : share,
      );
    }
    await this.write(state);
    return deleted;
  }

  async listSharedChats(options: { query?: string; includeRevoked?: boolean } = {}): Promise<SharedChatSummary[]> {
    const state = await this.read();
    return [...state.sharedChats]
      .filter((share) => options.includeRevoked || !share.revokedAt)
      .filter((share) => matchesQuery(options.query, share.title, share.preview, share.url))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getSharedChat(id: string): Promise<SharedChatSummary | undefined> {
    const state = await this.read();
    return state.sharedChats.find((share) => share.id === id);
  }

  async shareConversation(conversationId: string): Promise<SharedChatSummary | undefined> {
    const state = await this.read();
    const conversation = state.conversations.find((item) => item.id === conversationId && !item.archived && !isTemporaryConversation(item));
    if (!conversation) return undefined;

    const existing = state.sharedChats.find((share) => share.conversationId === conversation.id && !share.revokedAt);
    if (existing) {
      existing.title = conversation.title;
      existing.preview = conversation.preview;
      existing.updatedAt = now();
      await this.write(state);
      return existing;
    }

    const timestamp = now();
    const id = createId('share');
    const sharedChat: SharedChatSummary = {
      id,
      conversationId: conversation.id,
      title: conversation.title,
      preview: conversation.preview,
      url: `/share/${encodeURIComponent(id)}`,
      visibility: 'link',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    state.sharedChats = [sharedChat, ...state.sharedChats];
    await this.write(state);
    return sharedChat;
  }

  async revokeSharedChat(id: string): Promise<SharedChatSummary | undefined> {
    const state = await this.read();
    const sharedChat = state.sharedChats.find((share) => share.id === id);
    if (!sharedChat) return undefined;

    const timestamp = now();
    sharedChat.revokedAt = sharedChat.revokedAt ?? timestamp;
    sharedChat.updatedAt = timestamp;
    await this.write(state);
    return sharedChat;
  }

  async ensureConversation(
    conversationId: string | undefined,
    prompt: string,
    model: string,
    projectId?: string,
    options: { isTemporary?: boolean } = {},
  ): Promise<ConversationDetail> {
    const state = await this.read();
    const existing = conversationId ? state.conversations.find((conversation) => conversation.id === conversationId) : undefined;

    if (existing) {
      existing.model = model;
      if (projectId) existing.projectId = projectId;
      if (existing.isTemporary !== true && typeof options.isTemporary === 'boolean') existing.isTemporary = options.isTemporary;
      existing.updatedAt = now();
      updateProjectItemCounts(state);
      await this.write(state);
      return existing;
    }

    const conversation: ConversationDetail = {
      id: conversationId ?? createId('conv'),
      title: titleFromPrompt(prompt),
      preview: prompt,
      model,
      updatedAt: now(),
      messageCount: 0,
      projectId,
      isTemporary: options.isTemporary,
      archived: false,
      messages: [],
    };

    state.conversations.unshift(conversation);
    updateProjectItemCounts(state);
    await this.write(state);
    return conversation;
  }

  async appendMessage(conversationId: string, message: Omit<StoredMessage, 'id' | 'createdAt'> & { id?: string }): Promise<StoredMessage> {
    const state = await this.read();
    const conversation = state.conversations.find((item) => item.id === conversationId);

    if (!conversation) {
      throw new Error(`Conversation ${conversationId} was not found`);
    }

    const { id, ...messageWithoutId } = message;
    const storedMessage: StoredMessage = {
      id: id ?? createId(message.role === 'assistant' ? 'asst' : 'user'),
      createdAt: now(),
      ...messageWithoutId,
    };
    const normalizedMessage = normalizeMessage(storedMessage);

    conversation.messages.push(normalizedMessage);
    conversation.messageCount = conversation.messages.length;
    conversation.preview = normalizedMessage.content.slice(0, 180);
    conversation.updatedAt = normalizedMessage.createdAt;

    if (conversation.title === 'New conversation' && message.role === 'user') {
      conversation.title = titleFromPrompt(message.content);
    }

    await this.write(state);
    return normalizedMessage;
  }

  async updateMessage(
    conversationId: string,
    messageId: string,
    update: { feedback?: StoredMessage['feedback'] | null; readAloudAt?: string; activeVersionIndex?: number },
  ): Promise<StoredMessage | undefined> {
    const state = await this.read();
    const conversation = state.conversations.find((item) => item.id === conversationId);
    const message = conversation?.messages.find((item) => item.id === messageId);
    if (!conversation || !message) return undefined;

    if (Object.prototype.hasOwnProperty.call(update, 'feedback')) {
      if (update.feedback) {
        message.feedback = update.feedback;
      } else {
        delete message.feedback;
      }
    }

    if (typeof update.readAloudAt === 'string') {
      message.readAloudAt = update.readAloudAt;
    }

    if (typeof update.activeVersionIndex === 'number') {
      const versions = messageVersions(message);
      if (update.activeVersionIndex >= 0 && update.activeVersionIndex < versions.length) {
        message.versions = versions;
        message.activeVersionIndex = update.activeVersionIndex;
        message.content = versions[update.activeVersionIndex].content;
      }
    }

    conversation.updatedAt = now();
    await this.write(state);
    return message;
  }

  async listProjects(
    options: { query?: string; includeArchived?: boolean; archiveMode?: ArchiveMode; starredOnly?: boolean; orderBy?: ProjectOrderBy } = {},
  ): Promise<ProjectSummary[]> {
    const state = await this.read();
    updateProjectItemCounts(state);
    return [...state.projects]
      .filter((project) => shouldIncludeByArchiveMode(project.archived, options.archiveMode, options.includeArchived))
      .filter((project) => (options.starredOnly ? Boolean(project.starred) : true))
      .filter((project) => matchesQuery(options.query, project.name, project.description, project.instructions ?? ''))
      .sort((a, b) => sortProjectsByOrder(a, b, options.orderBy ?? 'updated_at'));
  }

  async getProject(id: string): Promise<ProjectSummary | undefined> {
    const state = await this.read();
    updateProjectItemCounts(state);
    const project = state.projects.find((item) => item.id === id);
    return project ? { ...project } : undefined;
  }

  async createProject(input: { name?: string; description?: string; instructions?: string } = {}): Promise<ProjectSummary> {
    const state = await this.read();
    const timestamp = now();
    const project: ProjectSummary = {
      id: createId('proj'),
      name: input.name?.trim() || `Research space ${state.projects.length + 1}`,
      description: input.description?.trim() || 'Project shell for documents, instructions, and pinned context.',
      instructions: input.instructions?.trim() || 'Use this project to collect relevant chats, files, and standing instructions.',
      itemCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
      starred: false,
    };

    state.projects.unshift(project);
    await this.write(state);
    return project;
  }

  async updateProject(
    id: string,
    update: { name?: string; description?: string; instructions?: string; archived?: boolean; starred?: boolean },
  ): Promise<ProjectSummary | undefined> {
    const state = await this.read();
    const project = state.projects.find((item) => item.id === id);
    if (!project) return undefined;

    if (typeof update.name === 'string' && update.name.trim()) {
      project.name = update.name.trim();
    }

    if (typeof update.description === 'string') {
      project.description = update.description.trim();
    }

    if (typeof update.instructions === 'string') {
      project.instructions = update.instructions.trim();
    }

    if (typeof update.archived === 'boolean') {
      project.archived = update.archived;
    }

    if (typeof update.starred === 'boolean') {
      project.starred = update.starred;
    }

    updateProjectItemCounts(state);
    project.updatedAt = now();
    await this.write(state);
    return project;
  }

  async listProjectKnowledge(options: { projectId?: string; query?: string; includeArchived?: boolean; archiveMode?: ArchiveMode } = {}): Promise<ProjectKnowledgeSummary[]> {
    const state = await this.read();
    return [...state.projectKnowledge]
      .filter((item) => (options.projectId ? item.projectId === options.projectId : true))
      .filter((item) => shouldIncludeByArchiveMode(item.archived, options.archiveMode, options.includeArchived))
      .filter((item) => matchesQuery(options.query, item.title, item.preview ?? '', item.mimeType ?? ''))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toProjectKnowledgeSummary);
  }

  async listProjectKnowledgeWithContent(
    options: { projectId?: string; query?: string; includeArchived?: boolean; archiveMode?: ArchiveMode } = {},
  ): Promise<Array<ProjectKnowledgeSummary & { contentText?: string; contentBase64?: string }>> {
    const state = await this.read();
    return [...state.projectKnowledge]
      .filter((item) => (options.projectId ? item.projectId === options.projectId : true))
      .filter((item) => shouldIncludeByArchiveMode(item.archived, options.archiveMode, options.includeArchived))
      .filter((item) => matchesQuery(options.query, item.title, item.preview ?? '', item.mimeType ?? '', item.contentText ?? ''))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((item) => ({ ...item }));
  }

  async getProjectKnowledgeWithContent(id: string): Promise<(ProjectKnowledgeSummary & { contentText?: string; contentBase64?: string }) | undefined> {
    const state = await this.read();
    const item = state.projectKnowledge.find((item) => item.id === id);
    return item ? { ...item } : undefined;
  }

  async getProjectContext(projectId: string): Promise<ProjectContext | undefined> {
    const state = await this.read();
    const project = state.projects.find((item) => item.id === projectId && !item.archived);
    if (!project) return undefined;

    return {
      projectId: project.id,
      name: project.name,
      description: project.description,
      instructions: project.instructions,
      knowledge: state.projectKnowledge
        .filter((item) => item.projectId === project.id && !item.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((item) => ({
          id: item.id,
          title: item.title,
          sourceType: item.sourceType,
          mimeType: item.mimeType,
          preview: item.preview,
          contentText: item.contentText,
          contentDigest: item.contentDigest,
        })),
    };
  }

  async createProjectKnowledge(projectId: string, input: NewProjectKnowledgeInput): Promise<ProjectKnowledgeSummary | undefined> {
    const state = await this.read();
    const project = state.projects.find((item) => item.id === projectId);
    if (!project) return undefined;

    const content = input.contentText ?? input.contentBase64 ?? '';
    const sourceType = input.sourceType ?? (input.contentText ? 'text' : 'file');
    const mimeType = input.mimeType?.trim() || (sourceType === 'text' ? 'text/plain' : 'application/octet-stream');
    const size = typeof input.size === 'number' ? input.size : content.length;
    const timestamp = now();
    const item: StoredProjectKnowledge = {
      id: createId('know'),
      projectId,
      title: input.title?.trim() || defaultKnowledgeTitle(sourceType),
      sourceType,
      mimeType,
      size,
      preview: projectKnowledgePreview(input),
      contentDigest: projectKnowledgeDigest(input),
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
      contentText: input.contentText,
      contentBase64: input.contentBase64,
    };

    state.projectKnowledge.unshift(item);
    project.updatedAt = timestamp;
    updateProjectItemCounts(state);
    await this.write(state);
    return toProjectKnowledgeSummary(item);
  }

  async deleteProjectKnowledge(id: string): Promise<boolean> {
    const state = await this.read();
    const nextProjectKnowledge = state.projectKnowledge.filter((item) => item.id !== id);
    const deleted = nextProjectKnowledge.length !== state.projectKnowledge.length;
    state.projectKnowledge = nextProjectKnowledge;
    updateProjectItemCounts(state);
    await this.write(state);
    return deleted;
  }

  async listProjectSyncSources(projectId: string): Promise<OfficialProjectSyncSourcePayload[]> {
    const state = await this.read();
    return state.projectSyncs
      .filter((syncSource) => syncSource.projectId === projectId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map(toProjectSyncSourcePayload);
  }

  async createProjectSyncSource(projectId: string, input: NewProjectSyncSourceInput): Promise<OfficialProjectSyncSourcePayload | undefined> {
    const state = await this.read();
    const project = state.projects.find((item) => item.id === projectId);
    if (!project) return undefined;

    const timestamp = now();
    const syncSource: StoredProjectSyncSource = {
      uuid: createId('sync'),
      projectId,
      type: input.type,
      config: input.config,
      status: projectSyncStatus(input.type, input.config, 'ready', timestamp),
      created_at: timestamp,
      updated_at: timestamp,
    };

    state.projectSyncs.unshift(syncSource);
    project.updatedAt = timestamp;
    await this.write(state);
    return toProjectSyncSourcePayload(syncSource);
  }

  async updateProjectSyncSource(projectId: string, input: UpdateProjectSyncSourceInput): Promise<OfficialProjectSyncSourcePayload | undefined> {
    const state = await this.read();
    const project = state.projects.find((item) => item.id === projectId);
    if (!project) return undefined;

    const syncSource = state.projectSyncs.find((item) => item.projectId === projectId && item.uuid === input.uuid);
    if (!syncSource) return undefined;

    const timestamp = now();
    if (input.config) {
      syncSource.config = input.config;
    }
    syncSource.status = projectSyncStatus(syncSource.type, syncSource.config, input.statusState ?? syncSource.status.state, timestamp);
    syncSource.updated_at = timestamp;
    project.updatedAt = timestamp;
    await this.write(state);
    return toProjectSyncSourcePayload(syncSource);
  }

  async deleteProjectSyncSource(projectId: string, syncSourceId: string): Promise<boolean> {
    const state = await this.read();
    const nextProjectSyncs = state.projectSyncs.filter((syncSource) => !(syncSource.projectId === projectId && syncSource.uuid === syncSourceId));
    const deleted = nextProjectSyncs.length !== state.projectSyncs.length;
    state.projectSyncs = nextProjectSyncs;
    if (deleted) {
      const project = state.projects.find((item) => item.id === projectId);
      if (project) project.updatedAt = now();
    }
    await this.write(state);
    return deleted;
  }

  async deleteManyProjectSyncSources(projectId: string, syncSourceIds: string[]): Promise<string[]> {
    const uniqueIds = [...new Set(syncSourceIds)];
    const state = await this.read();
    const deletedIds: string[] = [];
    state.projectSyncs = state.projectSyncs.filter((syncSource) => {
      const shouldDelete = syncSource.projectId === projectId && uniqueIds.includes(syncSource.uuid);
      if (shouldDelete) deletedIds.push(syncSource.uuid);
      return !shouldDelete;
    });

    if (deletedIds.length) {
      const project = state.projects.find((item) => item.id === projectId);
      if (project) project.updatedAt = now();
    }
    await this.write(state);
    return deletedIds;
  }

  async deleteProject(id: string): Promise<boolean> {
    const state = await this.read();
    const nextProjects = state.projects.filter((project) => project.id !== id);
    const deleted = nextProjects.length !== state.projects.length;
    state.projects = nextProjects;
    if (deleted) {
      state.projectKnowledge = state.projectKnowledge.filter((item) => item.projectId !== id);
      state.projectSyncs = state.projectSyncs.filter((item) => item.projectId !== id);
      state.conversations = state.conversations.map((conversation) =>
        conversation.projectId === id
          ? {
              ...conversation,
              projectId: undefined,
            }
          : conversation,
      );
    }
    await this.write(state);
    return deleted;
  }

  async listArtifacts(options: { query?: string; includeArchived?: boolean; archiveMode?: ArchiveMode } = {}): Promise<ArtifactSummary[]> {
    const state = await this.read();
    const temporaryConversationIds = new Set(state.conversations.filter(isTemporaryConversation).map((conversation) => conversation.id));
    return [...state.artifacts]
      .filter((artifact) => !artifact.conversationId || !temporaryConversationIds.has(artifact.conversationId))
      .filter((artifact) => shouldIncludeByArchiveMode(artifact.archived, options.archiveMode, options.includeArchived))
      .filter((artifact) => matchesQuery(options.query, artifact.title, artifact.preview, artifact.content ?? ''))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getArtifact(id: string): Promise<ArtifactSummary | undefined> {
    const state = await this.read();
    return visibleArtifactById(state, id);
  }

  async getArtifactVersions(id: string): Promise<ArtifactVersionSummary[] | undefined> {
    const state = await this.read();
    const artifact = visibleArtifactById(state, id);
    return artifact ? artifactVersions(artifact) : undefined;
  }

  async getArtifactDownload(id: string): Promise<ArtifactDownloadPayload | undefined> {
    const state = await this.read();
    const artifact = visibleArtifactById(state, id);
    return artifact ? toArtifactDownloadPayload(artifact) : undefined;
  }

  async getArtifactDownloadBundle(ids: string[]): Promise<ArtifactDownloadBundle> {
    const state = await this.read();
    const visibleArtifacts = state.artifacts.filter((artifact) => isVisibleArtifact(state, artifact));
    const byId = new Map(visibleArtifacts.map((artifact) => [artifact.id, artifact]));
    const seen = new Set<string>();
    const artifacts: ArtifactDownloadPayload[] = [];

    for (const id of ids) {
      if (seen.has(id)) continue;
      const artifact = byId.get(id);
      if (!artifact) continue;
      artifacts.push(toArtifactDownloadPayload(artifact));
      seen.add(id);
    }

    const generatedAt = now();
    return {
      filename: `claude-artifacts-${generatedAt.replace(/[:.]/g, '-')}.json`,
      generatedAt,
      artifacts,
    };
  }

  async createArtifact(input?: NewArtifactInput): Promise<ArtifactSummary> {
    const state = await this.read();
    const timestamp = now();
    const id = input?.id?.trim() || createId('art');
    const existing = state.artifacts.find((item) => item.id === id);
    if (existing) {
      return existing;
    }

    const artifactType = input?.artifactType ?? 'document';
    const content = input?.content ?? defaultArtifactContent(artifactType);
    const artifact = normalizeArtifact({
      id,
      title: input?.title?.trim() || `Draft artifact ${state.artifacts.length + 1}`,
      artifactType,
      preview: input?.preview ?? previewFromContent(content),
      content,
      updatedAt: timestamp,
      conversationId: input?.conversationId,
      archived: false,
    });

    state.artifacts.unshift(artifact);
    await this.write(state);
    return artifact;
  }

  async updateArtifact(
    id: string,
    update: { title?: string; preview?: string; content?: string; artifactType?: ArtifactSummary['artifactType']; archived?: boolean },
  ): Promise<ArtifactSummary | undefined> {
    const state = await this.read();
    const artifact = visibleArtifactById(state, id);
    if (!artifact) return undefined;

    const previousVersions = artifactVersions(artifact);
    const nextTitle = typeof update.title === 'string' && update.title.trim() ? update.title.trim() : artifact.title;
    const nextArtifactType = update.artifactType ?? artifact.artifactType;
    const nextContent = typeof update.content === 'string' ? update.content : artifact.content ?? defaultArtifactContent(artifact.artifactType);
    const nextPreview =
      typeof update.content === 'string'
        ? update.preview ?? previewFromContent(update.content)
        : typeof update.preview === 'string'
          ? update.preview.trim()
          : artifact.preview;
    const shouldCreateVersion =
      nextTitle !== artifact.title ||
      nextArtifactType !== artifact.artifactType ||
      nextContent !== (artifact.content ?? defaultArtifactContent(artifact.artifactType)) ||
      nextPreview !== artifact.preview;

    if (typeof update.title === 'string' && update.title.trim()) {
      artifact.title = update.title.trim();
    }

    if (typeof update.preview === 'string') {
      artifact.preview = update.preview.trim();
    }

    if (typeof update.content === 'string') {
      artifact.content = update.content;
      artifact.preview = update.preview ?? previewFromContent(update.content);
    }

    if (update.artifactType) {
      artifact.artifactType = update.artifactType;
    }

    if (typeof update.archived === 'boolean') {
      artifact.archived = update.archived;
    }

    const timestamp = now();
    artifact.updatedAt = timestamp;
    if (shouldCreateVersion) {
      artifact.versions = [
        ...previousVersions.map((version) => ({ ...version, current: false })),
        artifactVersionFromSummary(artifact, previousVersions.length, timestamp, true),
      ];
      artifact.activeVersionIndex = artifact.versions.length - 1;
    }

    const normalizedArtifact = normalizeArtifact(artifact);
    Object.assign(artifact, normalizedArtifact);
    await this.write(state);
    return artifact;
  }

  async deleteArtifact(id: string): Promise<boolean> {
    const state = await this.read();
    const existing = visibleArtifactById(state, id);
    if (!existing) return false;
    const nextArtifacts = state.artifacts.filter((artifact) => artifact.id !== id);
    const deleted = true;
    state.artifacts = nextArtifacts;
    await this.write(state);
    return deleted;
  }

  async listAttachments(): Promise<AttachmentSummary[]> {
    const state = await this.read();
    return [...state.attachments].map(toAttachmentSummary).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getAttachmentDownload(id: string): Promise<AttachmentDownloadPayload | undefined> {
    const state = await this.read();
    const attachment = state.attachments.find((item) => item.id === id);
    return attachment ? toAttachmentDownloadPayload(attachment) : undefined;
  }

  async createAttachment(input: NewAttachmentInput): Promise<AttachmentSummary> {
    const state = await this.read();
    const contentDigest = attachmentDigest(input);
    const attachment: StoredAttachment = {
      id: createId('file'),
      name: input.name,
      mimeType: input.mimeType,
      size: input.size,
      encoding: input.contentText ? 'text' : input.contentBase64 ? 'base64' : 'metadata',
      contentPreview: attachmentPreview(input),
      contentDigest,
      createdAt: now(),
      contentText: input.contentText,
      contentBase64: input.contentBase64,
    };

    state.attachments.unshift(attachment);
    await this.write(state);
    return toAttachmentSummary(attachment);
  }

  async listConnectors(options: { query?: string } = {}): Promise<ConnectorSummary[]> {
    const state = await this.read();
    return [...state.connectors]
      .filter((connector) =>
        matchesQuery(options.query, connector.name, connector.provider, connector.category, connector.description, ...connector.scopes),
      )
      .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || a.name.localeCompare(b.name));
  }

  async createConnector(input: ConnectorCreateInput): Promise<ConnectorSummary> {
    const state = await this.read();
    const timestamp = now();
    const name = input.name.trim();
    const provider = input.provider?.trim() || name;
    const category = input.category?.trim() || 'Custom';
    const description = input.description?.trim() || `Custom connector for ${provider}.`;
    const scopes = (input.scopes ?? [])
      .map((scope) => scope.trim())
      .filter(Boolean)
      .slice(0, 8);
    const effectiveScopes = scopes.length ? scopes : ['Workspace context'];

    const connector: ConnectorSummary = {
      id: createId('connector'),
      name,
      provider,
      category,
      description,
      status: 'available',
      authMode: 'oauth',
      scopes: effectiveScopes,
      detailBullets: [
        'Chat - Attach connector context without sending external account credentials.',
        'Projects - Reference this source as project knowledge when an integration is added.',
        'Settings - Manage connection state from this workspace.',
      ],
      updatedAt: timestamp,
      featured: false,
    };

    state.connectors.unshift(connector);
    await this.write(state);
    return connector;
  }

  async updateConnector(id: string, update: { status?: ConnectorSummary['status'] }): Promise<ConnectorSummary | undefined> {
    const state = await this.read();
    const connector = state.connectors.find((item) => item.id === id);
    if (!connector) return undefined;

    if (update.status && isConnectorStatus(update.status)) {
      connector.status = update.status;
    }

    connector.updatedAt = now();
    await this.write(state);
    return connector;
  }

  async listRemoteServers(): Promise<RemoteServerSummary[]> {
    const state = await this.read();
    return [...state.remoteServers].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async createRemoteServer(input: RemoteServerCreateInput): Promise<RemoteServerSummary> {
    const state = await this.read();
    const timestamp = now();
    const hasCustomOauthCredentials = Boolean(input.custom_oauth_client_id || input.custom_oauth_client_secret);
    const storedRemoteServer: RemoteServerSummary = {
      uuid: randomUUID(),
      name: input.name.trim(),
      url: input.url.trim(),
      created_at: timestamp,
      updated_at: timestamp,
      mcp_directory_server_uuid: null,
      custom_oauth_client_id: null,
      has_custom_oauth_credentials: hasCustomOauthCredentials,
      custom_oauth_client_secret_mask: null,
      sensitive_data_types: null,
      id_jag_config: input.id_jag_config ?? null,
      install_summary: null,
      install_inputs: null,
      warnings: [],
    };
    const remoteServer: RemoteServerSummary = {
      ...storedRemoteServer,
      created_at: timestamp,
      updated_at: timestamp,
      custom_oauth_client_id: input.custom_oauth_client_id?.trim() || null,
      custom_oauth_client_secret_mask: input.custom_oauth_client_secret
        ? officialRemoteServerCustomOauthClientSecretMask
        : null,
    };

    state.remoteServers.unshift(storedRemoteServer);
    await this.write(state);
    return remoteServer;
  }

  async deleteRemoteServer(remoteServerId: string): Promise<boolean> {
    const state = await this.read();
    const before = state.remoteServers.length;
    state.remoteServers = state.remoteServers.filter((remoteServer) => remoteServer.uuid !== remoteServerId);
    if (state.remoteServers.length === before) return false;

    await this.write(state);
    return true;
  }

  async listSkills(options: { query?: string } = {}): Promise<SkillSummary[]> {
    const state = await this.read();
    return [...state.skills]
      .filter((skill) =>
        matchesQuery(options.query, skill.name, skill.description, skill.category, skill.prompt, ...skill.triggerExamples),
      )
      .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || a.name.localeCompare(b.name));
  }

  async createSkill(input: SkillCreateInput): Promise<SkillSummary> {
    const state = await this.read();
    const timestamp = now();
    const name = input.name.trim();
    const description = input.description?.trim() || `Skill for ${name}.`;
    const category = input.category?.trim() || 'Custom';
    const prompt = input.prompt?.trim() || `Use the ${name} skill when the current task matches its description.`;
    const triggerExamples = (input.triggerExamples ?? [])
      .map((example) => example.trim())
      .filter(Boolean)
      .slice(0, 8);

    const skill: SkillSummary = {
      id: createId('skill'),
      name,
      description,
      category,
      status: 'enabled',
      prompt,
      triggerExamples: triggerExamples.length ? triggerExamples : [name],
      updatedAt: timestamp,
      featured: false,
    };

    state.skills.unshift(skill);
    await this.write(state);
    return skill;
  }

  async updateSkill(id: string, update: { status?: SkillSummary['status'] }): Promise<SkillSummary | undefined> {
    const state = await this.read();
    const skill = state.skills.find((item) => item.id === id);
    if (!skill) return undefined;

    if (update.status && isSkillStatus(update.status)) {
      skill.status = update.status;
    }

    skill.updatedAt = now();
    await this.write(state);
    return skill;
  }

  async listPlugins(options: { query?: string; enabledOnly?: boolean } = {}): Promise<PluginSummary[]> {
    const state = await this.read();
    return [...state.plugins]
      .filter((plugin) =>
        (!options.enabledOnly || plugin.status === 'enabled') &&
        matchesQuery(options.query, plugin.name, plugin.description, plugin.category, plugin.provider, plugin.prompt, ...plugin.triggerExamples),
      )
      .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || a.name.localeCompare(b.name));
  }

  async createPlugin(input: PluginCreateInput): Promise<PluginSummary> {
    const state = await this.read();
    const timestamp = now();
    const name = input.name.trim();
    const provider = input.provider?.trim() || 'Anthropic';
    const description = input.description?.trim() || `Plugin for ${name}.`;
    const category = input.category?.trim() || 'Plugin';
    const prompt = input.prompt?.trim() || `Use the ${name} plugin when the current task matches its marketplace description.`;
    const triggerExamples = (input.triggerExamples ?? [])
      .map((example) => example.trim())
      .filter(Boolean)
      .slice(0, 8);

    const plugin: PluginSummary = {
      id: createId('plugin'),
      name,
      description,
      category,
      status: 'enabled',
      provider,
      prompt,
      triggerExamples: triggerExamples.length ? triggerExamples : [name],
      updatedAt: timestamp,
      featured: false,
      ...(input.directoryUrl?.trim() ? { directoryUrl: input.directoryUrl.trim() } : {}),
    };

    state.plugins.unshift(plugin);
    await this.write(state);
    return plugin;
  }

  async updatePlugin(id: string, update: { status?: PluginSummary['status'] }): Promise<PluginSummary | undefined> {
    const state = await this.read();
    const plugin = state.plugins.find((item) => item.id === id);
    if (!plugin) return undefined;

    if (update.status && isPluginStatus(update.status)) {
      plugin.status = update.status;
    }

    plugin.updatedAt = now();
    await this.write(state);
    return plugin;
  }

  async getSettings(): Promise<SettingsState> {
    const state = await this.read();
    return state.settings;
  }

  async updateSettings(update: Partial<SettingsState>): Promise<SettingsState> {
    const state = await this.read();
    state.settings = {
      ...state.settings,
      ...update,
    };
    await this.write(state);
    return state.settings;
  }

  async performSettingsAction(action: SettingsActionId): Promise<SettingsActionReceipt> {
    const state = await this.read();
    const receipt = createSettingsActionReceipt(action, state);
    state.settingsActionReceipts = [receipt, ...(state.settingsActionReceipts ?? [])].slice(0, 80);
    await this.write(state);
    return receipt;
  }

  async exportData(): Promise<DataExportPayload> {
    const state = await this.read();
    const exportedAt = now();
    const conversations = state.conversations.filter((conversation) => !isTemporaryConversation(conversation));
    const conversationIds = new Set(conversations.map((conversation) => conversation.id));
    const artifacts = state.artifacts.filter((artifact) => !artifact.conversationId || conversationIds.has(artifact.conversationId));
    const sharedChats = normalizeSharedChats(state.sharedChats, conversations);
    const messageCount = conversations.reduce((count, conversation) => count + conversation.messages.length, 0);

    return {
      version: 1,
      exportedAt,
      source: 'claude-web',
      safety: {
        excludes: [
          'official Claude cookies',
          'official Claude authorization headers',
          'official account identifiers',
          'provider API keys',
          'attachment binary payloads',
          'raw base64 project knowledge payloads',
        ],
      },
      counts: {
        conversations: conversations.length,
        messages: messageCount,
        projects: state.projects.length,
        projectKnowledge: state.projectKnowledge.length,
        artifacts: artifacts.length,
        attachments: state.attachments.length,
        connectors: state.connectors.length,
        skills: state.skills.length,
        plugins: state.plugins.length,
        sharedChats: sharedChats.length,
        settingsActions: state.settingsActionReceipts.length,
      },
      data: {
        conversations: conversations.map(withoutTemporaryFlag),
        projects: state.projects,
        projectKnowledge: state.projectKnowledge.map(toProjectKnowledgeSummary),
        artifacts,
        attachments: state.attachments.map(toAttachmentSummary),
        connectors: state.connectors,
        skills: state.skills,
        plugins: state.plugins,
        sharedChats,
        settings: state.settings,
        settingsActionReceipts: state.settingsActionReceipts,
      },
    };
  }

  private async read(): Promise<StoreState> {
    try {
      return normalizeState(JSON.parse(await readFile(this.filePath, 'utf8')) as StoreState);
    } catch {
      const state = defaultState();
      await this.write(state);
      return state;
    }
  }

  private async write(state: StoreState) {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  }
}

function defaultState(): StoreState {
  const seedTime = now();

  return {
    conversations: [
      {
        id: 'conv-welcome',
        title: 'Workspace overview',
        preview: 'This seed conversation keeps the chat history surface populated without private data.',
        model: defaultSettingsState.selectedModel,
        updatedAt: seedTime,
        messageCount: 2,
        archived: false,
        starred: false,
        messages: [
          {
            id: 'user-welcome',
            role: 'user',
            content: 'Help me understand what is available in this workspace.',
            status: 'complete',
            createdAt: seedTime,
            model: defaultSettingsState.selectedModel,
          },
          {
            id: 'asst-welcome',
            role: 'assistant',
            content: 'I can help you review chats, projects, files, and artifacts from this workspace.',
            status: 'complete',
            createdAt: seedTime,
            model: defaultSettingsState.selectedModel,
            activeVersionIndex: 0,
            versions: [
              {
                id: 'asst-welcome-v1',
                label: '1',
                content: 'Understood. Pages should preserve interaction shape while keeping auth and private data out of storage.',
                createdAt: seedTime,
                model: defaultSettingsState.selectedModel,
              },
              {
                id: 'asst-welcome-v2',
                label: '2',
                content:
                  'Understood. I will keep UI behavior evidence-backed, store only sanitized protocol shapes, and avoid persisting credentials or private account data.',
                createdAt: seedTime,
                model: defaultSettingsState.selectedModel,
              },
            ],
          },
        ],
      },
    ],
    projects: [
      {
        id: 'proj-evidence-review',
        name: 'Evidence review',
        description: 'Project used to mirror the projects page layout and controls.',
        instructions: '',
        itemCount: 3,
        createdAt: seedTime,
        updatedAt: seedTime,
        archived: false,
        starred: false,
      },
      {
        id: 'proj-draft-workspace',
        name: 'Draft workspace',
        description: 'Shell for instructions, files, and pinned context.',
        instructions: 'Use concise drafts and preserve private data boundaries.',
        itemCount: 1,
        createdAt: seedTime,
        updatedAt: seedTime,
        archived: false,
        starred: true,
      },
    ],
    projectKnowledge: [],
    projectSyncs: [],
    artifacts: [
      {
        id: 'art-doc',
        title: 'Replication checklist',
        artifactType: 'document',
        preview: 'A safe artifact summary for validating the artifacts gallery.',
        content: '# Replication checklist\n\n- Preserve private data boundaries.\n- Keep UI behavior evidence-backed.\n- Route provider credentials through backend environment variables only.',
        updatedAt: seedTime,
        conversationId: 'conv-welcome',
        archived: false,
      },
      {
        id: 'art-code',
        title: 'Streaming adapter sketch',
        artifactType: 'code',
        preview: 'Code artifact shell used for future split-pane rendering.',
        content: 'export async function streamResponse() {\n  return "artifact preview";\n}',
        updatedAt: seedTime,
        conversationId: 'conv-welcome',
        archived: false,
      },
    ],
    attachments: [],
    connectors: defaultConnectors(seedTime),
    remoteServers: [],
    skills: defaultSkills(seedTime),
    plugins: defaultPlugins(seedTime),
    sharedChats: [],
    settingsActionReceipts: [],
    settings: { ...defaultSettingsState },
  };
}

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function titleFromPrompt(prompt: string) {
  const normalized = prompt.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'New conversation';
  return normalized.length > 58 ? `${normalized.slice(0, 55)}...` : normalized;
}

function now() {
  return new Date().toISOString();
}

function createSettingsActionReceipt(action: SettingsActionId, state: StoreState): SettingsActionReceipt {
  const generatedAt = now();
  const base = {
    id: createId('settings-action'),
    action,
    generatedAt,
  };

  if (action === 'copy-organization-id') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Organization id is available for this workspace.',
      details: [
        'The organization id is generated by the workspace backend.',
        'No official Claude organization id, account id, cookie, or authorization header is stored.',
      ],
      metadata: {
        organizationId: '00000000-0000-4000-8000-000000000000',
      },
    };
  }

  if (action === 'logout-all-devices') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Recorded a sign-out request without deleting workspace data.',
      details: [
        'The development backend session remains available so the workspace can continue running.',
        'A production auth backend can later consume this receipt to revoke real sessions.',
      ],
      metadata: {
        activeSessions: 2,
      },
    };
  }

  if (action === 'logout-current-device') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Recorded a current-device sign-out request without ending the development session.',
      details: [
        'The current browser session remains available so verification can continue.',
        'A production auth backend can later consume this receipt to revoke the current device session.',
        'No official Claude session, cookie, CSRF token, or authorization header is read or revoked.',
      ],
      metadata: {
        currentSessionRevoked: false,
        officialSessionTouched: false,
      },
    };
  }

  if (action === 'delete-account') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'attention',
      summary: 'Account deletion requires a destructive confirmation flow and was not executed.',
      details: [
        'This workspace records the request but preserves chats, projects, attachments, and settings.',
        'The final backend should require explicit confirmation before removing workspace state.',
      ],
      metadata: {
        destructive: true,
        deleted: false,
      },
    };
  }

  if (action === 'shared-chats') {
    const activeSharedLinks = activeSharedChats(state.sharedChats).length;
    const revokedSharedLinks = state.sharedChats.filter((share) => share.revokedAt).length;
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: activeSharedLinks ? `${activeSharedLinks} shared-chat link is active.` : 'No shared-chat links are active in this workspace.',
      details: [
        activeSharedLinks ? `${activeSharedLinks} active link can be revoked from its share dialog.` : 'Create a link from a conversation menu to make it visible here.',
        revokedSharedLinks
          ? `${revokedSharedLinks} revoked link${revokedSharedLinks === 1 ? '' : 's'} remain in the audit trail.`
          : 'No revoked shared-chat links are currently recorded.',
        'Shared links point to /share routes; no cookie or authorization header is stored.',
      ],
      metadata: {
        activeSharedLinks,
        revokedSharedLinks,
        externalPublish: false,
      },
    };
  }

  if (action === 'memory-start-import') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Recorded a memory import request without reading external account data.',
      details: [
        `Search and reference chats: ${state.settings.chatSearchEnabled ? 'enabled' : 'off'}`,
        `Memory: ${state.settings.memoryEnabled ? 'enabled' : 'off'}`,
        'No official Claude memories, chats, files, or browser data are imported by this action.',
      ],
      metadata: {
        chatSearchEnabled: state.settings.chatSearchEnabled,
        memoryEnabled: state.settings.memoryEnabled,
        importedExternalData: false,
      },
    };
  }

  if (action === 'claude-code-token-delete') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Authorization token deletion was recorded for Claude Code settings.',
      details: [
        'The visible Settings control is preserved without storing official Claude authorization tokens.',
        'No token value, cookie, CSRF token, or official session header is read by this workspace.',
      ],
      metadata: {
        officialTokenStored: false,
        officialCredentialsTouched: false,
      },
    };
  }

  if (action === 'claude-code-manage') {
    return {
      ...base,
      title: settingsActionReceiptTitleById[action],
      status: 'complete',
      summary: 'Claude Code management is represented by the official Settings surface.',
      details: [
        `Classify session states: ${state.settings.classifySessionStatesEnabled ? 'enabled' : 'off'}`,
        `Code appearance: Claude ${state.settings.claudeCodeAppearance === 'dark' ? 'Dark' : 'Light'}`,
        `Code font family: ${state.settings.codeFontFamily}`,
        'CLI, Desktop, and IDE connection details remain backend-owned and do not copy official account secrets.',
      ],
      metadata: {
        classifySessionStatesEnabled: state.settings.classifySessionStatesEnabled,
        claudeCodeAppearance: state.settings.claudeCodeAppearance,
        codeFontFamily: state.settings.codeFontFamily,
      },
    };
  }

  return {
    ...base,
    title: settingsActionReceiptTitleById[action],
    status: 'complete',
    summary: state.settings.memoryEnabled ? 'Memory is enabled for personalization.' : 'Memory is disabled for personalization.',
    details: [
      `Memory enabled: ${state.settings.memoryEnabled ? 'yes' : 'no'}`,
      `Personal style instruction: ${state.settings.style || 'not set'}`,
      'Memory preferences are stored only in settings until a dedicated memory backend exists.',
    ],
    metadata: {
      memoryEnabled: state.settings.memoryEnabled,
    },
  };
}

function normalizeState(state: StoreState): StoreState {
  const conversations = (state.conversations ?? []).map((conversation) => ({
    ...conversation,
    archived: conversation.archived ?? false,
    starred: conversation.starred ?? false,
    isTemporary: conversation.isTemporary ?? false,
    messageCount: conversation.messages?.length ?? conversation.messageCount ?? 0,
    messages: (conversation.messages ?? []).map(normalizeMessage),
  }));

  const normalized: StoreState = {
    conversations,
    projects: (state.projects ?? []).map((project) => ({
      ...project,
      archived: project.archived ?? false,
      starred: project.starred ?? false,
      createdAt: project.createdAt ?? project.updatedAt ?? now(),
      updatedAt: project.updatedAt ?? project.createdAt ?? now(),
      instructions: project.instructions ?? 'Use this project to collect relevant chats, files, and standing instructions.',
    })),
    projectKnowledge: (state.projectKnowledge ?? []).map(normalizeProjectKnowledge),
    projectSyncs: (state.projectSyncs ?? []).map(normalizeProjectSyncSource),
    artifacts: (state.artifacts ?? []).map(normalizeArtifact),
    attachments: (state.attachments ?? []).map((attachment) => ({
      ...attachment,
      encoding: attachment.encoding ?? (attachment.contentPreview ? 'text' : 'metadata'),
    })),
    connectors: normalizeConnectors(state.connectors),
    remoteServers: normalizeRemoteServers(state.remoteServers),
    skills: normalizeSkills(state.skills),
    plugins: normalizePlugins(state.plugins),
    sharedChats: normalizeSharedChats(state.sharedChats, conversations),
    settingsActionReceipts: normalizeSettingsActionReceipts(state.settingsActionReceipts),
    settings: normalizeSettingsState(state.settings),
  };
  updateProjectItemCounts(normalized);
  return normalized;
}

function normalizeSettingsState(settings: SettingsState | undefined): SettingsState {
  const normalized = { ...defaultSettingsState };
  const source = settings as Record<string, unknown> | undefined;
  if (!source) return normalized;

  for (const key of Object.keys(defaultSettingsState) as Array<keyof SettingsState>) {
    const value = source[key];
    if (value !== undefined) {
      (normalized as Record<keyof SettingsState, unknown>)[key] = value;
    }
  }

  normalized.selectedModel = normalizeClaudeModelId(normalized.selectedModel);
  normalized.effort = normalized.effort === 'default' || normalized.effort === 'max' ? normalized.effort : defaultSettingsState.effort;
  normalized.plan = normalizePlan(normalized.plan);
  if (normalized.selectedModel === defaultSettingsState.selectedModel) {
    normalized.effort = defaultEffortForClaudeModel(normalized.selectedModel);
  }

  return normalized;
}

function normalizeClaudeModelId(modelId: unknown) {
  return isSelectableClaudeModelId(modelId) ? modelId : defaultSettingsState.selectedModel;
}

function normalizePlan(plan: unknown) {
  return typeof plan === 'string' && plan.trim().toLowerCase() === 'max' ? 'Max' : defaultSettingsState.plan;
}

function normalizeMessage(message: StoredMessage): StoredMessage {
  const privacy = normalizeChatPrivacySnapshot(message.privacy);

  if (message.role !== 'assistant') {
    const { versions: _versions, activeVersionIndex: _activeVersionIndex, privacy: _privacy, ...rest } = message;
    return privacy ? { ...rest, privacy } : rest;
  }

  const versions = messageVersions(message);
  const activeVersionIndex =
    typeof message.activeVersionIndex === 'number' && message.activeVersionIndex >= 0 && message.activeVersionIndex < versions.length
      ? message.activeVersionIndex
      : 0;

  const {
    streamTools: _streamTools,
    streamToolResults: _streamToolResults,
    streamArtifacts: _streamArtifacts,
    streamInteraction: _streamInteraction,
    streamCitations: _streamCitations,
    messageLimit: _messageLimit,
    stopReason: _stopReason,
    ...messageWithoutLegacyStreamFields
  } = message as StoredMessage & {
    streamTools?: unknown;
    streamToolResults?: unknown;
    streamArtifacts?: unknown;
    streamInteraction?: unknown;
    streamCitations?: unknown;
    messageLimit?: unknown;
    stopReason?: unknown;
  };

  const normalized = {
    ...messageWithoutLegacyStreamFields,
    versions,
    activeVersionIndex,
    content: versions[activeVersionIndex]?.content ?? message.content,
    streamContentBlocks: streamContentBlocksFromMessage(message),
  };

  return privacy ? { ...normalized, privacy } : normalized;
}

function normalizeChatPrivacySnapshot(privacy: StoredMessage['privacy'] | undefined): StoredMessage['privacy'] | undefined {
  if (!privacy) return undefined;

  return {
    dataTrainingEnabled: Boolean(privacy.dataTrainingEnabled),
    retentionDays: Number.isFinite(privacy.retentionDays) ? privacy.retentionDays : defaultSettingsState.dataRetentionDays,
    attachmentCount: Number.isFinite(privacy.attachmentCount) ? privacy.attachmentCount : 0,
    submittedAt: privacy.submittedAt || now(),
  };
}

function normalizeProjectKnowledge(item: StoredProjectKnowledge): StoredProjectKnowledge {
  const preview = item.preview ?? projectKnowledgePreview(item);
  const contentText = item.contentText;

  return {
    ...item,
    sourceType: isProjectKnowledgeSourceType(item.sourceType) ? item.sourceType : 'text',
    mimeType: item.mimeType ?? 'text/plain',
    size: item.size ?? (contentText ?? item.contentBase64 ?? '').length,
    preview,
    contentText,
    contentDigest: projectKnowledgeDigest({ contentText, contentBase64: item.contentBase64 }),
    createdAt: item.createdAt ?? item.updatedAt ?? now(),
    updatedAt: item.updatedAt ?? item.createdAt ?? now(),
    archived: item.archived ?? false,
  };
}

function normalizeProjectSyncSource(item: StoredProjectSyncSource): StoredProjectSyncSource {
  const timestamp = item.updated_at ?? item.created_at ?? now();
  const type = isProjectSyncSourceType(item.type) ? item.type : 'github';
  const config = isRecord(item.config) ? item.config : {};
  const statusState = isProjectSyncStatusState(item.status?.state) ? item.status.state : 'ready';

  return {
    uuid: item.uuid || createId('sync'),
    projectId: item.projectId,
    type,
    config,
    status: {
      ...projectSyncStatus(type, config, statusState, timestamp),
      current_size_bytes:
        typeof item.status?.current_size_bytes === 'number' && Number.isFinite(item.status.current_size_bytes)
          ? item.status.current_size_bytes
          : projectSyncCurrentSizeBytes(config),
      extra: typeof item.status?.extra === 'string' ? item.status.extra : projectSyncExtra(type, config),
      error: typeof item.status?.error === 'string' ? item.status.error : null,
    },
    created_at: item.created_at ?? timestamp,
    updated_at: timestamp,
  };
}

function toProjectSyncSourcePayload(syncSource: StoredProjectSyncSource): OfficialProjectSyncSourcePayload {
  const { projectId: _projectId, ...payload } = syncSource;
  return payload;
}

function projectSyncStatus(
  type: OfficialProjectSyncSourceType,
  config: Record<string, unknown>,
  state: OfficialProjectSyncStatusState,
  timestamp: string,
): OfficialProjectSyncSourcePayload['status'] {
  return {
    state,
    current_size_bytes: state === 'ready' ? projectSyncCurrentSizeBytes(config) : null,
    extra: projectSyncExtra(type, config),
    error: state === 'failed' || state === 'update_failed' ? 'Sync source could not be updated.' : null,
    updated_at: timestamp,
  };
}

function projectSyncCurrentSizeBytes(config: Record<string, unknown>) {
  const explicitSize = config.size_bytes ?? config.current_size_bytes;
  if (typeof explicitSize === 'number' && Number.isFinite(explicitSize) && explicitSize >= 0) {
    return Math.floor(explicitSize);
  }

  const serialized = JSON.stringify(config);
  return Math.max(0, Buffer.byteLength(serialized, 'utf8') * 64);
}

function projectSyncExtra(type: OfficialProjectSyncSourceType, config: Record<string, unknown>) {
  const resource = isRecord(config.resource) ? config.resource : undefined;
  const label = config.title ?? config.name ?? config.repo ?? config.uri ?? resource?.name ?? resource?.uri ?? config.server_uuid;
  if (typeof label === 'string' && label.trim()) return label.trim();
  return officialProjectSyncSourceLabel(type);
}

function sortProjectsByOrder(a: ProjectSummary, b: ProjectSummary, orderBy: ProjectOrderBy) {
  if (orderBy === 'created_at') return (b.createdAt ?? b.updatedAt).localeCompare(a.createdAt ?? a.updatedAt);
  return b.updatedAt.localeCompare(a.updatedAt);
}

function normalizeArtifact(artifact: ArtifactSummary): ArtifactSummary {
  const artifactType = isArtifactType(artifact.artifactType) ? artifact.artifactType : 'document';
  const updatedAt = artifact.updatedAt ?? now();
  const base: ArtifactSummary = {
    ...artifact,
    artifactType,
    preview: artifact.preview ?? previewFromContent(artifact.content ?? defaultArtifactContent(artifactType)),
    content: artifact.content ?? defaultArtifactContent(artifactType),
    updatedAt,
    archived: artifact.archived ?? false,
  };
  const versions = artifactVersions(base);
  const activeVersionIndex =
    typeof artifact.activeVersionIndex === 'number' && artifact.activeVersionIndex >= 0 && artifact.activeVersionIndex < versions.length
      ? artifact.activeVersionIndex
      : versions.length - 1;

  return {
    ...base,
    versions,
    activeVersionIndex,
    content: versions[activeVersionIndex]?.content ?? base.content,
    preview: versions[activeVersionIndex]?.preview ?? base.preview,
    title: versions[activeVersionIndex]?.title ?? base.title,
    artifactType: versions[activeVersionIndex]?.artifactType ?? base.artifactType,
  };
}

function artifactVersions(artifact: ArtifactSummary): ArtifactVersionSummary[] {
  const activeVersionIndex =
    typeof artifact.activeVersionIndex === 'number' && artifact.activeVersionIndex >= 0 && artifact.activeVersionIndex < (artifact.versions?.length ?? 0)
      ? artifact.activeVersionIndex
      : Math.max(0, (artifact.versions?.length ?? 1) - 1);

  if (artifact.versions?.length) {
    return artifact.versions.map((version, index) => ({
      id: version.id || `${artifact.id}-v${index + 1}`,
      artifactId: version.artifactId || artifact.id,
      label: version.label || String(index + 1),
      title: version.title || artifact.title,
      artifactType: isArtifactType(version.artifactType) ? version.artifactType : artifact.artifactType,
      preview: version.preview ?? previewFromContent(version.content ?? artifact.content ?? defaultArtifactContent(artifact.artifactType)),
      content: version.content ?? artifact.content ?? defaultArtifactContent(artifact.artifactType),
      createdAt: version.createdAt || artifact.updatedAt,
      updatedAt: version.updatedAt || version.createdAt || artifact.updatedAt,
      current: index === activeVersionIndex,
    }));
  }

  return [artifactVersionFromSummary(artifact, 0, artifact.updatedAt, true)];
}

function artifactVersionFromSummary(artifact: ArtifactSummary, index: number, timestamp: string, current: boolean): ArtifactVersionSummary {
  const content = artifact.content ?? defaultArtifactContent(artifact.artifactType);
  return {
    id: `${artifact.id}-v${index + 1}`,
    artifactId: artifact.id,
    label: String(index + 1),
    title: artifact.title,
    artifactType: artifact.artifactType,
    preview: artifact.preview || previewFromContent(content),
    content,
    createdAt: timestamp,
    updatedAt: timestamp,
    current,
  };
}

function messageVersions(message: StoredMessage) {
  if (message.versions?.length) {
    return message.versions.map((version, index) => ({
      id: version.id || `${message.id}-v${index + 1}`,
      label: version.label || String(index + 1),
      content: version.content,
      createdAt: version.createdAt || message.createdAt,
      model: version.model ?? message.model,
    }));
  }

  return [
    {
      id: `${message.id}-v1`,
      label: '1',
      content: message.content,
      createdAt: message.createdAt,
      model: message.model,
    },
  ];
}

function isArtifactType(value: string | undefined): value is ArtifactSummary['artifactType'] {
  return value === 'document' || value === 'code' || value === 'canvas';
}

function updateProjectItemCounts(state: StoreState) {
  state.projects.forEach((project) => {
    const conversationCount = state.conversations.filter(
      (conversation) => conversation.projectId === project.id && !conversation.archived && !isTemporaryConversation(conversation),
    ).length;
    const knowledgeCount = state.projectKnowledge.filter((item) => item.projectId === project.id && !item.archived).length;
    const artifactCount = state.artifacts.filter((artifact) => {
      const conversation = artifact.conversationId ? state.conversations.find((item) => item.id === artifact.conversationId) : undefined;
      return conversation?.projectId === project.id && !isTemporaryConversation(conversation) && !artifact.archived;
    }).length;
    project.itemCount = conversationCount + knowledgeCount + artifactCount;
  });
}

function isTemporaryConversation(conversation: { isTemporary?: boolean }) {
  return conversation.isTemporary === true;
}

function withoutTemporaryFlag<T extends { isTemporary?: boolean }>(conversation: T) {
  const { isTemporary: _isTemporary, ...rest } = conversation;
  return rest;
}

function visibleArtifactById(state: StoreState, id: string) {
  const artifact = state.artifacts.find((item) => item.id === id);
  return artifact && isVisibleArtifact(state, artifact) ? artifact : undefined;
}

function isVisibleArtifact(state: StoreState, artifact: ArtifactSummary) {
  if (!artifact.conversationId) return true;
  const conversation = state.conversations.find((item) => item.id === artifact.conversationId);
  return !conversation || !isTemporaryConversation(conversation);
}

function shouldIncludeByArchiveMode(archived: boolean | undefined, archiveMode: ArchiveMode = 'active', includeArchived = false) {
  if (archiveMode === 'all' || includeArchived) return true;
  if (archiveMode === 'archived') return Boolean(archived);
  return !archived;
}

function matchesQuery(query: string | undefined, ...values: string[]) {
  const normalized = query?.trim().toLowerCase();
  if (!normalized) return true;
  return values.some((value) => value.toLowerCase().includes(normalized));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toConversationSummary(conversation: ConversationDetail, sharedChats: SharedChatSummary[]): ConversationSummary {
  const { messages: _messages, ...summary } = conversation;
  return withConversationShare(summary, sharedChats);
}

function withConversationShare<T extends ConversationSummary>(conversation: T, sharedChats: SharedChatSummary[]): T {
  const sharedChat = activeSharedChats(sharedChats).find((share) => share.conversationId === conversation.id);
  return {
    ...conversation,
    sharedLinkId: sharedChat?.id,
    sharedUrl: sharedChat?.url,
    sharedAt: sharedChat?.createdAt,
  };
}

function activeSharedChats(sharedChats: SharedChatSummary[]) {
  return sharedChats.filter((share) => !share.revokedAt);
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

function normalizeSettingsActionReceipts(receipts: SettingsActionReceipt[] | undefined) {
  return (receipts ?? [])
    .filter((receipt) => isSettingsActionId(receipt.action))
    .map(normalizeSettingsActionReceipt)
    .slice(0, 80);
}

function normalizeSettingsActionReceipt(receipt: SettingsActionReceipt): SettingsActionReceipt {
  const metadata = normalizeSettingsReceiptMetadata(receipt);
  const details = receipt.details.filter((detail) => !detail.toLowerCase().includes('provider'));

  return {
    ...receipt,
    status: expectedSettingsActionReceiptStatus(receipt.action),
    details,
    ...(metadata && Object.keys(metadata).length ? { metadata } : { metadata: undefined }),
  };
}

function normalizeSettingsReceiptMetadata(receipt: SettingsActionReceipt): SettingsActionReceipt['metadata'] | undefined {
  if (!receipt.metadata) return undefined;

  const allowedKeys = settingsReceiptMetadataKeysByAction[receipt.action];
  if (!allowedKeys) return receipt.metadata;

  return Object.fromEntries(Object.entries(receipt.metadata).filter(([key]) => allowedKeys.has(key)));
}

const settingsReceiptMetadataKeysByAction: Partial<Record<SettingsActionId, Set<string>>> = {};

function normalizeSharedChats(sharedChats: SharedChatSummary[] | undefined, conversations: ConversationDetail[]) {
  const conversationById = new Map(conversations.filter((conversation) => !isTemporaryConversation(conversation)).map((conversation) => [conversation.id, conversation]));
  return (sharedChats ?? [])
    .filter((share) => share?.id && share.conversationId && conversationById.has(share.conversationId))
    .map((share) => {
      const conversation = conversationById.get(share.conversationId);
      const createdAt = share.createdAt ?? share.updatedAt ?? now();
      return {
        id: share.id,
        conversationId: share.conversationId,
        title: share.title || conversation?.title || 'Shared chat',
        preview: share.preview || conversation?.preview || 'Shared-chat link',
        url: share.url || `/share/${encodeURIComponent(share.id)}`,
        visibility: 'link',
        createdAt,
        updatedAt: share.updatedAt ?? createdAt,
        revokedAt: share.revokedAt,
      } satisfies SharedChatSummary;
    });
}

function isProjectKnowledgeSourceType(value: string | undefined): value is ProjectKnowledgeSummary['sourceType'] {
  return value === 'text' || value === 'file' || value === 'connector';
}

function isProjectSyncSourceType(value: string | undefined): value is OfficialProjectSyncSourceType {
  return typeof value === 'string' && officialProjectSyncSourceTypeSet.has(value);
}

function isProjectSyncStatusState(value: string | undefined): value is OfficialProjectSyncStatusState {
  return typeof value === 'string' && officialProjectSyncStatusStateSet.has(value);
}

function normalizeConnectors(connectors: ConnectorSummary[] | undefined) {
  const defaults = defaultConnectors(now());
  if (!connectors?.length) return defaults;

  const byId = new Map(defaults.map((connector) => [connector.id, connector]));
  connectors.forEach((connector) => {
    byId.set(connector.id, {
      ...byId.get(connector.id),
      ...connector,
      status: isConnectorStatus(connector.status) ? connector.status : 'available',
      scopes: connector.scopes ?? [],
      detailBullets: connector.detailBullets ?? [],
      updatedAt: connector.updatedAt ?? now(),
    });
  });

  return [...byId.values()];
}

function normalizeRemoteServers(remoteServers: RemoteServerSummary[] | undefined) {
  return (remoteServers ?? [])
    .filter((remoteServer) => remoteServer?.uuid && remoteServer.name && remoteServer.url)
    .map((remoteServer) => ({
      uuid: remoteServer.uuid,
      name: remoteServer.name,
      url: remoteServer.url,
      created_at: remoteServer.created_at ?? now(),
      updated_at: remoteServer.updated_at ?? remoteServer.created_at ?? now(),
      mcp_directory_server_uuid: remoteServer.mcp_directory_server_uuid ?? null,
      custom_oauth_client_id: remoteServer.custom_oauth_client_id ?? null,
      has_custom_oauth_credentials: Boolean(remoteServer.has_custom_oauth_credentials),
      custom_oauth_client_secret_mask: remoteServer.custom_oauth_client_secret_mask ?? null,
      sensitive_data_types: remoteServer.sensitive_data_types ?? null,
      id_jag_config: remoteServer.id_jag_config ?? null,
      install_summary: remoteServer.install_summary ?? null,
      install_inputs: remoteServer.install_inputs ?? null,
      warnings: Array.isArray(remoteServer.warnings) ? remoteServer.warnings : [],
    }));
}

function normalizeSkills(skills: SkillSummary[] | undefined) {
  const defaults = defaultSkills(now());
  if (!skills?.length) return defaults;

  const byId = new Map(defaults.map((skill) => [skill.id, skill]));
  skills.forEach((skill) => {
    const normalizedId = legacySkillIdAliases.get(skill.id) ?? skill.id;
    byId.set(normalizedId, {
      ...byId.get(normalizedId),
      ...skill,
      id: normalizedId,
      status: isSkillStatus(skill.status) ? skill.status : 'enabled',
      triggerExamples: skill.triggerExamples ?? [],
      updatedAt: skill.updatedAt ?? now(),
    });
  });

  return [...byId.values()];
}

function normalizePlugins(plugins: PluginSummary[] | undefined) {
  const defaults = defaultPlugins(now());
  if (!plugins?.length) return defaults;

  const byId = new Map(defaults.map((plugin) => [plugin.id, plugin]));
  plugins.forEach((plugin) => {
    byId.set(plugin.id, {
      ...byId.get(plugin.id),
      ...plugin,
      status: isPluginStatus(plugin.status) ? plugin.status : 'enabled',
      provider: plugin.provider || 'Anthropic',
      triggerExamples: plugin.triggerExamples ?? [],
      updatedAt: plugin.updatedAt ?? now(),
    });
  });

  return [...byId.values()];
}

const legacySkillIdAliases = new Map([
  ['skill-local-writing', 'skill-writing'],
  ['skill-local-code-review', 'skill-code-review'],
]);

function defaultConnectors(timestamp: string): ConnectorSummary[] {
  return [
    {
      id: 'github-integration',
      name: 'GitHub Integration',
      provider: 'GitHub',
      category: 'Web',
      description: "Connect your GitHub account to give Claude access to your repositories across Claude's products.",
      status: 'connected',
      authMode: 'oauth',
      scopes: ['Repository picker', 'Branches', 'Pull requests'],
      detailBullets: [
        'Chat - Attach files directly from a repo when asking Claude a question.',
        'Projects - Sync repository files into a Project so Claude always has your codebase as context.',
        'Claude Code - Select repositories, browse branches, and track pull requests in remote sessions.',
        'And more - Power repository selection across code review, admin settings, and other GitHub-backed features.',
      ],
      updatedAt: timestamp,
      featured: true,
    },
  ];
}

function defaultSkills(timestamp: string): SkillSummary[] {
  return [
    {
      id: 'skill-writing',
      name: 'Writing style',
      description: 'Keep drafts concise, source-faithful, and ready to paste into a working document.',
      category: 'Writing',
      status: 'enabled',
      prompt: 'When writing, keep structure clear, preserve uncertainty, and avoid inventing evidence.',
      triggerExamples: ['Draft a response', 'Rewrite this note', 'Make this clearer'],
      updatedAt: timestamp,
      featured: true,
    },
    {
      id: 'skill-code-review',
      name: 'Code review',
      description: 'Prioritize behavioral regressions, missing tests, and protocol mismatches.',
      category: 'Development',
      status: 'enabled',
      prompt: 'When reviewing code, lead with concrete findings, severity, and file references.',
      triggerExamples: ['Review this change', 'Find regressions', 'Check the protocol path'],
      updatedAt: timestamp,
      featured: true,
    },
  ];
}

function defaultPlugins(timestamp: string): PluginSummary[] {
  return [
    {
      id: 'plugin-code-review',
      name: 'Code review',
      description: 'Give Claude review context for regressions, protocol drift, and missing tests.',
      category: 'Development',
      status: 'enabled',
      provider: 'Anthropic',
      prompt: 'Review changes for behavioral regressions, protocol mismatches, and missing verification.',
      triggerExamples: ['review this diff', 'check protocol parity', 'find missing tests'],
      updatedAt: timestamp,
      featured: true,
    },
    {
      id: 'plugin-writing',
      name: 'Writing style',
      description: 'Keep long-form responses concise, structured, and consistent with the workspace voice.',
      category: 'Writing',
      status: 'enabled',
      provider: 'Anthropic',
      prompt: 'Keep copy clear, grounded, and ready to use.',
      triggerExamples: ['polish this', 'make it clearer', 'draft a response'],
      updatedAt: timestamp,
      featured: true,
    },
  ];
}

function toAttachmentSummary(attachment: StoredAttachment): AttachmentSummary {
  const { contentText: _contentText, contentBase64: _contentBase64, ...summary } = attachment;
  return summary;
}

function toAttachmentDownloadPayload(attachment: StoredAttachment): AttachmentDownloadPayload {
  const contentBase64 = attachmentDownloadBase64(attachment);
  return {
    id: attachment.id,
    name: attachment.name,
    filename: attachmentFilename(attachment),
    contentType: attachment.mimeType || 'application/octet-stream',
    encoding: attachment.encoding,
    contentBase64,
    size: Buffer.from(contentBase64, 'base64').byteLength,
    contentDigest: attachment.contentDigest,
    createdAt: attachment.createdAt,
  };
}

function attachmentDownloadBase64(attachment: StoredAttachment) {
  if (attachment.contentBase64) return attachment.contentBase64;
  if (attachment.contentText) return Buffer.from(attachment.contentText, 'utf8').toString('base64');
  return Buffer.from(attachmentMetadataDownloadText(attachment), 'utf8').toString('base64');
}

function attachmentMetadataDownloadText(attachment: StoredAttachment) {
  return [
    `Name: ${attachment.name}`,
    `MIME type: ${attachment.mimeType}`,
    `Stored size: ${attachment.size} bytes`,
    `Encoding: ${attachment.encoding}`,
    `Created: ${attachment.createdAt}`,
    attachment.contentDigest ? `Digest: ${attachment.contentDigest}` : 'Digest: unavailable',
    '',
    'This workspace has only a safe metadata summary for this attachment.',
  ].join('\n');
}

function attachmentFilename(attachment: Pick<StoredAttachment, 'name' | 'id' | 'encoding'>) {
  const cleanName = attachment.name.trim().replace(/[\\/:*?"<>|]+/g, '-');
  if (cleanName) return cleanName;
  return attachment.encoding === 'metadata' ? `${attachment.id}.txt` : attachment.id;
}

function toProjectKnowledgeSummary(item: StoredProjectKnowledge): ProjectKnowledgeSummary {
  const { contentText: _contentText, contentBase64: _contentBase64, ...summary } = item;
  return summary;
}

function defaultKnowledgeTitle(sourceType: ProjectKnowledgeSummary['sourceType']) {
  if (sourceType === 'connector') return 'Connected source';
  if (sourceType === 'file') return 'Uploaded project file';
  return 'Pasted project knowledge';
}

function projectKnowledgeDigest(input: Pick<StoredProjectKnowledge, 'contentText' | 'contentBase64'>) {
  const content = input.contentText ?? input.contentBase64;
  if (!content) return undefined;
  return `sha256:${createHash('sha256').update(content).digest('hex')}`;
}

function projectKnowledgePreview(input: Pick<StoredProjectKnowledge, 'contentText' | 'contentBase64' | 'mimeType'>) {
  if (input.contentText) return previewFromContent(input.contentText);
  if (input.contentBase64) return `[base64 ${input.mimeType ?? 'application/octet-stream'} content stored]`;
  return 'Project knowledge source stored.';
}

function attachmentDigest(input: NewAttachmentInput) {
  const content = input.contentText ?? input.contentBase64;
  if (!content) return undefined;
  return `sha256:${createHash('sha256').update(content).digest('hex')}`;
}

function attachmentPreview(input: NewAttachmentInput) {
  if (input.contentText) return previewFromContent(input.contentText);
  if (input.contentBase64) return `[base64 ${input.mimeType} content stored]`;
  return undefined;
}

function defaultArtifactContent(type: ArtifactSummary['artifactType']) {
  if (type === 'code') {
    return 'export function artifactExample() {\n  return "Editable code artifact";\n}\n';
  }

  if (type === 'canvas') {
    return 'Canvas artifact placeholder: editable scene metadata.';
  }

  return '# Artifact\n\nThis document is stored in the backend and can be edited from the preview panel.';
}

function toArtifactDownloadPayload(artifact: ArtifactSummary): ArtifactDownloadPayload {
  const content = artifact.content ?? defaultArtifactContent(artifact.artifactType);
  return {
    id: artifact.id,
    title: artifact.title,
    filename: artifactFilename(artifact),
    contentType: artifactContentType(artifact.artifactType),
    artifactType: artifact.artifactType,
    contentBase64: Buffer.from(content, 'utf8').toString('base64'),
    size: Buffer.byteLength(content, 'utf8'),
    updatedAt: artifact.updatedAt,
  };
}

function artifactFilename(artifact: ArtifactSummary) {
  const base = artifact.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  const extension = artifact.artifactType === 'document' ? 'md' : artifact.artifactType === 'canvas' ? 'canvas.txt' : 'txt';
  return `${base || 'artifact'}.${extension}`;
}

function artifactContentType(type: ArtifactSummary['artifactType']) {
  if (type === 'document') return 'text/markdown; charset=utf-8';
  return 'text/plain; charset=utf-8';
}

function previewFromContent(content: string) {
  const normalized = content.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Empty artifact';
  return normalized.length > 160 ? `${normalized.slice(0, 157)}...` : normalized;
}
