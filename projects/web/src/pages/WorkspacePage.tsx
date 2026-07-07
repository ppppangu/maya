import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AssistantWorkspace,
  AssistantWorkspaceRouteRenderSurface,
  type WorkspaceActivity,
  type WorkspaceActivityAction,
  type WorkspaceAttachment,
  type WorkspaceAttachmentUpload,
  type WorkspaceArtifactVersion,
  type WorkspaceListItem,
  type WorkspaceMessage,
  type WorkspaceModel,
  type WorkspaceProjectSortMode,
  type WorkspaceProjectKnowledge,
  type WorkspaceProjectKnowledgeStats,
  type WorkspaceConnectorCreateInput,
  type WorkspaceProjectCreateInput,
  type WorkspaceProjectCustomConnectorCreateInput,
  type WorkspaceProjectDirectoryConnectorCreateInput,
  type WorkspaceProjectKnowledgeCreateInput,
  type WorkspaceProjectSyncSource,
  type WorkspaceProjectUpdateInput,
  type WorkspaceSettingsActionId,
  type WorkspaceSettingsActionReceipt,
  type WorkspaceSettingsSection,
  type WorkspaceSettingsSummary,
  type WorkspaceSharedChat,
  type WorkspacePlugin,
  type WorkspacePluginCreateInput,
  type WorkspaceSkill,
  type WorkspaceSkillCreateInput,
} from '@maya/assistant-ui/workspace';
import { createReactRenderRuntime } from '@maya/assistant-ui/render-runtime';
import {
  type WorkspaceCustomizeView,
  type WorkspaceRoute,
  type WorkspaceSidebarPreference,
  workspaceCustomizeViewFromPath,
  workspaceResolveSidebarOpen,
  workspaceRouteEnabledByCapabilities,
  workspaceHasSettingsSectionLocation as hasSettingsSectionLocation,
  workspaceSettingsPathForSection as settingsPathForSection,
  workspaceSettingsSectionFromLocation as settingsSectionFromLocation,
  workspaceSidebarCanPersistPreference,
  workspaceSidebarDefaultOpen,
  workspaceSidebarPreferenceFromBoolean,
  workspaceSidebarPreferenceStorageKey,
} from '@maya/assistant-ui/routes';
import {
  createClaudeBuiltinRouteRenderPack,
  createClaudeWorkspaceRouteOnlyPolicy,
  createClaudeWorkspaceRuntime,
} from '@maya/claude-workspace';
import {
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
  type SharedChatSummary,
  type PluginSummary,
  type SkillSummary,
  type StoredMessage,
  type WorkspaceSnapshot,
  useWorkspaceRuntimeController,
  workspaceRuntimeUi,
  type WorkspaceProjectDetailBundle,
} from '../workspace/controllers/workspaceRuntimeController';
import { createWorkspaceSendCommand } from '../workspace/runtime/commands';
import { latestAssistantLeafMessageId, latestAssistantLeafMessageIdFromStored } from '../workspace/runtime/messageSelectors';
import { nextWorkspaceReadbackVersion, isCurrentWorkspaceReadbackVersion } from '../workspace/runtime/readback';
import { isWorkspaceAbortError } from '../workspace/runtime/requests';
import { conversationIdFromPath, incognitoFromLocationPath, projectIdFromLocationPath, projectOrderByFromSortMode } from '../workspace/runtime/routeSelectors';
import { createWorkspaceSendLifecycle } from '../workspace/runtime/sendLifecycle';
import { reduceWorkspaceStreamMessage } from '../workspace/runtime/streamReducer';
import { readLocalStorage, writeLocalStorage } from '../utils/browserStorage';

interface WorkspacePageProps {
  route: WorkspaceRoute;
  locationPath: string;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string, options?: WorkspaceRouteChangeOptions) => void;
}

type SettingsReturnLocation = {
  route: WorkspaceRoute;
  path: string;
};

type WorkspaceRouteChangeOptions = {
  replace?: boolean;
};

const maxAttachmentBytes = 5 * 1024 * 1024;
const projectSyncInProgressStates = new Set(['created', 'pending', 'updating']);

type AttachmentUploadSource = File | AttachmentInput;
type RefreshWorkspaceOptions = {
  isCurrent?: () => boolean;
  updateLoading?: boolean;
};

export function WorkspacePage({ route, locationPath, onRouteChange }: WorkspacePageProps) {
  const { chatAdapter, workspaceAdapter, ui: workspaceUi } = useWorkspaceRuntimeController();
  const uploadSourcesRef = useRef(new Map<string, AttachmentUploadSource>());
  const uploadControllersRef = useRef(new Map<string, AbortController>());
  const sendLifecycleRef = useRef(createWorkspaceSendLifecycle());
  const chatDetailPrefetchKeyRef = useRef('');
  const projectDetailPrefetchKeyRef = useRef('');
  const projectsRoutePrefetchKeyRef = useRef<string | null>(null);
  const projectsRouteListKeyRef = useRef<string | null>(null);
  const projectsRouteListSeqRef = useRef(0);
  const workspaceRefreshSeqRef = useRef(0);
  const conversationReadbackSeqRef = useRef(0);
  const customizeRoutePrefetchKeyRef = useRef<string | null>(null);
  const customizeView = customizeViewFromPath(locationPath);
  const initialProjectId = projectIdFromLocationPath(`${window.location.pathname}${window.location.search}`);
  const [sidebarOpen, setSidebarOpen] = useState(() => resolveWorkspaceSidebarOpen(route, customizeView, initialProjectId));
  const [composerValue, setComposerValue] = useState('');
  const [activeMenu, setActiveMenu] = useState<'add' | 'model' | null>(null);
  const [messages, setMessages] = useState<WorkspaceMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [currentLeafMessageId, setCurrentLeafMessageId] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [projectSortMode, setProjectSortMode] = useState<WorkspaceProjectSortMode>('Last updated');
  const [pendingAttachments, setPendingAttachments] = useState<WorkspaceAttachment[]>([]);
  const [attachmentUploads, setAttachmentUploads] = useState<WorkspaceAttachmentUpload[]>([]);
  const [activeArtifactId, setActiveArtifactId] = useState<string | undefined>();
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(() => initialProjectId);
  const [codeRouteSnapshot, setCodeRouteSnapshot] = useState<CodeRouteSnapshot | undefined>();
  const [settingsModalOpen, setSettingsModalOpen] = useState(() =>
    hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash),
  );
  const [settingsModalSection, setSettingsModalSection] = useState<WorkspaceSettingsSection>(() =>
    settingsSectionFromLocation(window.location.pathname, window.location.search, window.location.hash),
  );
  const [settingsReturnLocation, setSettingsReturnLocation] = useState<SettingsReturnLocation | undefined>();
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRouteItemIds, setSelectedRouteItemIds] = useState<string[]>([]);
  const fullWorkspaceSearchQuery = route === 'projects' ? '' : searchQuery;
  const fullWorkspaceProjectOrderBy = route === 'projects' ? 'updated_at' : projectOrderByFromSortMode(projectSortMode);
  const projectSyncPollingIntervalMs = projectSyncPollingIntervalFor(workspace?.projectSyncSources ?? []);
  const workspaceLoaded = Boolean(workspace);
  const isIncognito = route === 'new' && incognitoFromLocationPath(locationPath);
  const previousIncognitoRef = useRef(isIncognito);
  const workspaceCompositionRuntime = useMemo(
    () =>
      createClaudeWorkspaceRuntime({
        createRenderRuntime: createReactRenderRuntime,
        policy: createClaudeWorkspaceRouteOnlyPolicy(),
        renderPacks: [createClaudeBuiltinRouteRenderPack({ routeSurface: AssistantWorkspaceRouteRenderSurface })],
      }),
    [],
  );
  const compositionActiveRoutePath = useMemo(() => compositionRoutePathFromLocationPath(locationPath), [locationPath]);

  const invalidateCompletedSend = useCallback(() => {
    if (sendLifecycleRef.current.invalidateCompletedSend()) {
      setIsSending(false);
    }
  }, []);

  const cancelActiveSend = useCallback((releaseSending = true, markCancelled = false) => {
    const activeSend = sendLifecycleRef.current.cancelActiveSend();

    if (markCancelled && activeSend) {
      setMessages((current) =>
        current.map((message) =>
          message.id === activeSend.assistantMessageId && message.status === 'streaming'
            ? {
                ...message,
                content: message.content || 'Request cancelled.',
                status: 'error',
                errorCode: 'backendError',
                recoverable: true,
              }
            : message,
        ),
      );
    }

    if (releaseSending) setIsSending(false);
  }, []);

  const interruptSendForNavigation = useCallback(() => {
    conversationReadbackSeqRef.current = nextWorkspaceReadbackVersion(conversationReadbackSeqRef.current);
    if (sendLifecycleRef.current.hasActiveSend()) {
      cancelActiveSend(true, true);
    } else {
      invalidateCompletedSend();
    }
  }, [cancelActiveSend, invalidateCompletedSend]);

  useEffect(() => () => cancelActiveSend(false), [cancelActiveSend]);

  const refreshWorkspace = useCallback(async (options: RefreshWorkspaceOptions = {}) => {
    const isCurrent = options.isCurrent ?? (() => true);
    const requestSeq = nextWorkspaceReadbackVersion(workspaceRefreshSeqRef.current);
    workspaceRefreshSeqRef.current = requestSeq;
    const isLatestRefresh = () => isCurrentWorkspaceReadbackVersion(workspaceRefreshSeqRef.current, requestSeq) && isCurrent();
    const updateLoading = options.updateLoading ?? true;
    if (updateLoading) setIsWorkspaceLoading(true);

    try {
      const snapshot = await workspaceAdapter.snapshot(fullWorkspaceSearchQuery, fullWorkspaceProjectOrderBy);
      if (!isLatestRefresh()) return;
      setWorkspace(snapshot);
      setWorkspaceError(undefined);
    } catch (error) {
      if (!isLatestRefresh()) return;
      setWorkspaceError(error instanceof Error ? error.message : 'Workspace request failed.');
    } finally {
      if (isLatestRefresh() && updateLoading) setIsWorkspaceLoading(false);
    }
  }, [fullWorkspaceProjectOrderBy, fullWorkspaceSearchQuery, workspaceAdapter]);

  const resetNewChatState = (nextProjectId?: string) => {
    conversationReadbackSeqRef.current = nextWorkspaceReadbackVersion(conversationReadbackSeqRef.current);
    cancelActiveSend();
    setConversationId(undefined);
    setCurrentLeafMessageId(undefined);
    setMessages([]);
    setComposerValue('');
    setPendingAttachments([]);
    setAttachmentUploads([]);
    uploadControllersRef.current.forEach((controller) => controller.abort());
    uploadControllersRef.current.clear();
    uploadSourcesRef.current.clear();
    setActiveMenu(null);
    setActiveProjectId(nextProjectId);
  };

  const changeRoute = (nextRoute: WorkspaceRoute, pathOverride?: string) => {
    const nextProjectId = pathOverride ? projectIdFromLocationPath(pathOverride) : undefined;
    interruptSendForNavigation();

    if (isIncognito && nextRoute !== 'new') {
      resetNewChatState(nextProjectId);
      setActiveArtifactId(undefined);
    }

    if (nextRoute === 'new') {
      resetNewChatState(nextProjectId);
    }

    if (nextRoute === 'projects') {
      setActiveProjectId(nextProjectId);
    }

    if (nextRoute !== 'new' && nextRoute !== 'projects' && nextRoute !== 'chats') {
      setActiveProjectId(undefined);
    }

    onRouteChange(nextRoute, pathOverride);
  };

  const changeIncognitoMode = (enabled: boolean) => {
    resetNewChatState(undefined);
    setActiveArtifactId(undefined);
    onRouteChange('new', enabled ? '/new?incognito=' : '/new');
  };

  const changeSidebarOpen = useCallback(
    (open: boolean) => {
      if (typeof window === 'undefined') {
        setSidebarOpen(open);
        return;
      }

      const viewportWidth = window.innerWidth;
      const policyContext = { activeProjectId, customizeView };

      if (!workspaceSidebarDefaultOpen(viewportWidth)) {
        setSidebarOpen(open);
        return;
      }

      const nextOpen = workspaceResolveSidebarOpen({
        route,
        ...policyContext,
        viewportWidth,
        preference: workspaceSidebarPreferenceFromBoolean(open),
      });

      setSidebarOpen(nextOpen);

      if (!workspaceSidebarCanPersistPreference(viewportWidth, route, policyContext)) return;

      writeLocalStorage(workspaceSidebarPreferenceStorageKey, workspaceSidebarPreferenceFromBoolean(nextOpen));
    },
    [activeProjectId, customizeView, route],
  );

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    void workspaceAdapter.prefetchGlobalBootstrap().catch(() => {
      // Global startup fan-out mirrors official app loading; canonical UI state stays in the workspace snapshot.
    });
  }, [workspaceAdapter]);

  useEffect(() => {
    const syncSettingsSectionFromLocation = () => {
      if (!hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash)) {
        setSettingsModalOpen(false);
        setSettingsReturnLocation(undefined);
        return;
      }

      setSettingsModalSection(settingsSectionFromLocation(window.location.pathname, window.location.search, window.location.hash));
      setSettingsModalOpen(true);
    };

    syncSettingsSectionFromLocation();
    window.addEventListener('hashchange', syncSettingsSectionFromLocation);
    window.addEventListener('popstate', syncSettingsSectionFromLocation);

    return () => {
      window.removeEventListener('hashchange', syncSettingsSectionFromLocation);
      window.removeEventListener('popstate', syncSettingsSectionFromLocation);
    };
  }, [locationPath]);

  useEffect(() => {
    const syncSidebarOpen = () => setSidebarOpen(resolveWorkspaceSidebarOpen(route, customizeView, activeProjectId));

    syncSidebarOpen();
    window.addEventListener('resize', syncSidebarOpen);

    return () => window.removeEventListener('resize', syncSidebarOpen);
  }, [activeProjectId, customizeView, route]);

  useEffect(() => {
    if (route !== 'customize') return;
    if (customizeRoutePrefetchKeyRef.current === customizeView) return;

    customizeRoutePrefetchKeyRef.current = customizeView;
    void workspaceAdapter.prefetchCustomizeRoute(customizeView).catch(() => {
      // Customize route fan-out mirrors official page loading; canonical visible state still comes from the workspace snapshot.
    });
  }, [customizeView, route, workspaceAdapter]);

  useEffect(() => {
    if (route !== 'customize' || customizeView !== 'skills') return;

    let active = true;
    void workspaceAdapter
      .listSkills()
      .then((skills) => {
        if (!active) return;
        setWorkspace((current) => (current ? { ...current, skills } : current));
      })
      .catch(() => {
        // Skills refresh is opportunistic; the Customize view remains usable from the latest workspace snapshot.
      });

    return () => {
      active = false;
    };
  }, [customizeView, route, workspaceAdapter]);

  useEffect(() => {
    if (!settingsModalOpen) return;

    void workspaceAdapter.prefetchSettingsSection(settingsModalSection).catch(() => {
      // Settings fan-out is parity prefetch; canonical UI state is assembled from official-style bootstrap and sync settings.
    });
  }, [settingsModalOpen, settingsModalSection, workspaceAdapter]);

  useEffect(() => {
    setSelectedRouteItemIds([]);
  }, [route]);

  useEffect(() => {
    if (route !== 'chats') return;

    const pathConversationId = conversationIdFromPath(window.location.pathname);
    if (!pathConversationId) return;

    const artifactIds = (workspace?.artifacts ?? [])
      .filter((artifact) => artifact.conversationId === pathConversationId)
      .map((artifact) => artifact.id);
    const prefetchKey = `${pathConversationId}:${artifactIds.join(',')}`;

    if (chatDetailPrefetchKeyRef.current !== prefetchKey) {
      chatDetailPrefetchKeyRef.current = prefetchKey;
      void workspaceAdapter.prefetchChatDetail(pathConversationId, artifactIds).catch(() => {
        // Chat-detail fan-out mirrors official page loading; transcript state comes from the organization-scoped chat conversation detail.
      });
    }

    if (pathConversationId === conversationId) return;

    let active = true;

    void workspaceAdapter
      .getConversation(pathConversationId)
      .then((detail) => {
        if (!active) return;
        setConversationId(detail.id);
        setCurrentLeafMessageId(detail.currentLeafMessageId ?? latestAssistantLeafMessageIdFromStored(detail.messages));
        setActiveProjectId(detail.projectId);
        setMessages(detail.messages.map(workspaceUi.toWorkspaceMessage));
        setWorkspaceError(undefined);
      })
      .catch((error) => {
        if (!active) return;
        setWorkspaceError(error instanceof Error ? error.message : 'Conversation request failed.');
      });

    return () => {
      active = false;
    };
  }, [conversationId, route, workspace?.artifacts, workspaceAdapter, workspaceUi]);

  useEffect(() => {
    const nextProjectId = projectIdFromLocationPath(locationPath);
    const wasIncognito = previousIncognitoRef.current;
    previousIncognitoRef.current = isIncognito;

    if (wasIncognito && !isIncognito) {
      resetNewChatState(nextProjectId);
      setActiveArtifactId(undefined);
      return;
    }

    if (nextProjectId) {
      setActiveProjectId(nextProjectId);
      return;
    }

    if (route === 'new' || route === 'projects') {
      setActiveProjectId(undefined);
    }
  }, [isIncognito, locationPath, route]);

  useEffect(() => {
    if (route !== 'projects' || !activeProjectId || !workspaceLoaded) return;
    const hasActiveProjectAccess = workspace?.projectAccess.some((item) => item.projectId === activeProjectId) ?? false;
    if (projectDetailPrefetchKeyRef.current === activeProjectId && hasActiveProjectAccess) return;

    projectDetailPrefetchKeyRef.current = activeProjectId;
    let active = true;
    void workspaceAdapter.prefetchProjectDetail(activeProjectId).catch(() => {
      // Project-detail fan-out mirrors official page loading; visible state still comes from the workspace snapshot.
    });
    void workspaceAdapter
      .getProjectDetail(activeProjectId)
      .then((detail) => {
        if (!active) return;
        setWorkspace((current) => (current ? mergeProjectDetailBundle(current, detail) : current));
      })
      .catch(() => {
        // Project detail remains usable from the route snapshot; sync source details refresh opportunistically.
      });

    return () => {
      active = false;
    };
  }, [activeProjectId, route, workspace?.projectAccess, workspaceAdapter, workspaceLoaded]);

  useEffect(() => {
    if (route !== 'projects' || !activeProjectId || !workspaceLoaded) return;

    let active = true;
    const refreshProjectSyncSources = () => {
      void workspaceAdapter
        .listProjectSyncSources(activeProjectId)
        .then((projectSyncSources) => {
          if (!active) return;
          setWorkspace((current) => (current ? { ...current, projectSyncSources } : current));
        })
        .catch(() => {
          // Official sync source polling is opportunistic; page state remains usable from the last successful project detail payload.
        });
    };
    const interval = window.setInterval(refreshProjectSyncSources, projectSyncPollingIntervalMs);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeProjectId, projectSyncPollingIntervalMs, route, workspaceAdapter, workspaceLoaded]);

  useEffect(() => {
    if (route !== 'projects' || activeProjectId) return;

    const prefetchKey = projectOrderByFromSortMode(projectSortMode);
    if (projectsRoutePrefetchKeyRef.current === prefetchKey) return;

    projectsRoutePrefetchKeyRef.current = prefetchKey;
    void workspaceAdapter.prefetchProjectsRoute(undefined, projectOrderByFromSortMode(projectSortMode)).catch(() => {
      // Projects route fan-out mirrors official page loading; visible list state stays in the active projects_v2 snapshot.
    });
  }, [activeProjectId, projectSortMode, route, workspaceAdapter]);

  useEffect(() => {
    if (route !== 'projects' || activeProjectId || !workspace) return;

    const orderBy = projectOrderByFromSortMode(projectSortMode);
    const query = searchQuery.trim();
    const listKey = `${orderBy}:${query}`;
    if (projectsRouteListKeyRef.current === listKey) return;

    projectsRouteListKeyRef.current = listKey;
    const requestSeq = nextWorkspaceReadbackVersion(projectsRouteListSeqRef.current);
    projectsRouteListSeqRef.current = requestSeq;
    let active = true;
    void workspaceAdapter
      .listProjects(query, 'active', orderBy)
      .then((projects) => {
        if (!active || !isCurrentWorkspaceReadbackVersion(projectsRouteListSeqRef.current, requestSeq) || projectsRouteListKeyRef.current !== listKey) return;
        setWorkspace((current) => (current ? { ...current, projects } : current));
        setWorkspaceError(undefined);
      })
      .catch((error) => {
        if (!active || !isCurrentWorkspaceReadbackVersion(projectsRouteListSeqRef.current, requestSeq) || projectsRouteListKeyRef.current !== listKey) return;
        setWorkspaceError(error instanceof Error ? error.message : 'Projects request failed.');
      });
    return () => {
      active = false;
    };
  }, [activeProjectId, projectSortMode, route, searchQuery, workspace, workspaceAdapter]);

  const sendMessage = async () => {
    const prompt = composerValue.trim();
    if (!prompt) return;
    if (attachmentUploads.some((upload) => upload.status === 'uploading')) return;
    if (sendLifecycleRef.current.hasActiveSend()) {
      cancelActiveSend(true, true);
    } else if (isSending) {
      return;
    }

    const attachmentsAtSend = pendingAttachments;
    const privacySnapshot = {
      dataTrainingEnabled: settings.dataTrainingEnabled,
      retentionDays: settings.dataRetentionDays ?? workspaceUi.workspaceDefaultSettingsState.dataRetentionDays,
      attachmentCount: attachmentsAtSend.length,
      submittedAt: new Date().toISOString(),
    };
    const parentMessageId = conversationId ? currentLeafMessageId ?? latestAssistantLeafMessageId(messages) : undefined;
    const localMessageStamp = Date.now();
    const assistantId = `assistant-${localMessageStamp}`;
    const sendRun = sendLifecycleRef.current.beginSend({ assistantMessageId: assistantId });
    const userMessage: WorkspaceMessage = {
      id: `user-${localMessageStamp}`,
      role: 'user',
      content: prompt,
      status: 'complete',
      attachments: attachmentsAtSend,
      privacy: privacySnapshot,
    };

    setMessages((current) => [
      ...current,
      userMessage,
      { id: assistantId, role: 'assistant', content: '', status: 'streaming' },
    ]);
    setComposerValue('');
    setIsSending(true);
    let nextConversationId = conversationId;
    const isStartingConversation = !conversationId;
    const incognitoAtSend = isIncognito;
    const projectIdAtSend = incognitoAtSend ? undefined : activeProjectId;
    const routeAtSend = incognitoAtSend ? 'new' : route;
    const sendCommand = createWorkspaceSendCommand({
      requestId: sendRun.requestId,
      prompt,
      conversationId,
      parentMessageId,
      currentLeafMessageId: parentMessageId,
      projectId: projectIdAtSend,
      isTemporary: incognitoAtSend,
      route: routeAtSend,
      createdAt: privacySnapshot.submittedAt,
    });
    let routedNewConversation = false;
    let streamAssistantMessageId: string | undefined;
    let pendingStreamFrame: number | undefined;
    let pendingAssistantPatch: ((message: WorkspaceMessage) => WorkspaceMessage) | undefined;
    const flushAssistantPatch = () => {
      if (pendingStreamFrame !== undefined) {
        window.cancelAnimationFrame(pendingStreamFrame);
        pendingStreamFrame = undefined;
      }

      const patch = pendingAssistantPatch;
      pendingAssistantPatch = undefined;
      if (!patch) return;
      if (!sendRun.isCurrent()) return;

      setMessages((current) => current.map((message) => (message.id === assistantId ? patch(message) : message)));
    };
    const enqueueAssistantPatch = (patch: (message: WorkspaceMessage) => WorkspaceMessage) => {
      const previousPatch = pendingAssistantPatch;
      pendingAssistantPatch = previousPatch ? (message) => patch(previousPatch(message)) : patch;
      if (pendingStreamFrame !== undefined) return;

      pendingStreamFrame = window.requestAnimationFrame(() => {
        pendingStreamFrame = undefined;
        if (!sendRun.isCurrent()) {
          pendingAssistantPatch = undefined;
          return;
        }
        flushAssistantPatch();
      });
    };
    const finalizeCompletedSend = async (completedConversationId?: string) => {
      if (!completedConversationId || !sendRun.isCurrent()) return;

      try {
        await workspaceAdapter.prefetchPostCompletion(completedConversationId, { projectId: projectIdAtSend }).catch(() => {
          // Post-completion fan-out mirrors official refresh requests; final transcript state is still read from conversation detail.
        });
        if (!sendRun.isCurrent()) return;

        if (isStartingConversation) {
          await workspaceAdapter
            .createConversationTitle(completedConversationId, {
              messageContent: sendCommand.prompt,
              recentTitles: (workspace?.conversations ?? []).slice(0, 20).map((conversation) => conversation.title),
            })
            .catch(() => undefined);
        }
        if (!sendRun.isCurrent()) return;

        const eventualDetail = await workspaceAdapter.getConversation(completedConversationId, 'eventual').catch((error) => {
          if (sendRun.isCurrent()) {
            setWorkspaceError(error instanceof Error ? error.message : 'Conversation readback failed.');
          }
          return undefined;
        });
        if (!sendRun.isCurrent()) return;
        if (eventualDetail) {
          setActiveProjectId(incognitoAtSend ? undefined : eventualDetail.projectId);
          setCurrentLeafMessageId(eventualDetail.currentLeafMessageId ?? latestAssistantLeafMessageIdFromStored(eventualDetail.messages));
          setMessages(eventualDetail.messages.map(workspaceUi.toWorkspaceMessage));
        }

        const strongDetail = eventualDetail
          ? await workspaceAdapter.getConversation(completedConversationId, 'strong').catch(() => undefined)
          : undefined;
        if (!sendRun.isCurrent()) return;
        if (strongDetail) {
          setActiveProjectId(incognitoAtSend ? undefined : strongDetail.projectId);
          setCurrentLeafMessageId(strongDetail.currentLeafMessageId ?? latestAssistantLeafMessageIdFromStored(strongDetail.messages));
          setMessages(strongDetail.messages.map(workspaceUi.toWorkspaceMessage));
        }

        if (isStartingConversation && !routedNewConversation && !incognitoAtSend) {
          onRouteChange('chats', `/chat/${encodeURIComponent(completedConversationId)}`);
        }

        if (!sendRun.isCurrent()) return;
        await refreshWorkspace({ isCurrent: sendRun.isCurrent, updateLoading: false });
      } catch (error) {
        if (sendRun.isCurrent()) {
          setWorkspaceError(error instanceof Error ? error.message : 'Workspace refresh failed.');
        }
      }
    };

    try {
      for await (const chunk of chatAdapter.sendMessage(
        {
          conversationId: sendCommand.conversationId,
          parentMessageId: sendCommand.parentMessageId,
          currentLeafMessageId: sendCommand.currentLeafMessageId,
          isTemporary: sendCommand.isTemporary,
          projectId: sendCommand.projectId,
          model: settings.selectedModel,
          prompt: sendCommand.prompt,
          client: workspaceUi.chatClientContext(routeAtSend, projectIdAtSend),
          request: {
            id: sendCommand.requestId,
            assistantMessageId: sendRun.assistantTurnMessageId,
            createdAt: sendCommand.createdAt,
            source: 'composer',
            ...(sendCommand.parentMessageId ? { parentMessageId: sendCommand.parentMessageId, currentLeafMessageId: sendCommand.currentLeafMessageId } : {}),
          },
          rendering: {
            mode: workspaceUi.renderingModeForRoute(routeAtSend),
            responseFormat: 'markdown',
            artifacts:
              incognitoAtSend || (routeAtSend !== 'code' && routeAtSend !== 'design' && settings.artifactsEnabled)
                ? 'auto'
                : 'disabled',
          },
          attachments: attachmentsAtSend,
          options: {
            effort: settings.effort,
            webSearch: settings.webSearchEnabled,
            research: settings.researchEnabled,
            privacy: privacySnapshot,
          },
        },
        { signal: sendRun.signal },
      )) {
        if (!sendRun.isCurrent()) break;

        if (chunk.type === 'message_start' && chunk.messageId) {
          streamAssistantMessageId = chunk.messageId;
        }

        if (chunk.conversationId) {
          const chunkConversationId = chunk.conversationId;
          const conversationIdChanged = nextConversationId !== chunkConversationId;
          nextConversationId = chunkConversationId;
          if (conversationIdChanged) setConversationId(chunkConversationId);

          if (isStartingConversation && !routedNewConversation && !incognitoAtSend) {
            routedNewConversation = true;
            onRouteChange('chats', `/chat/${encodeURIComponent(chunkConversationId)}`);
          }
        }

        const deltaText = workspaceUi.workspaceStreamDeltaText(chunk);

        if (chunk.type === 'content_block_delta' && deltaText) {
          enqueueAssistantPatch((message) =>
            reduceWorkspaceStreamMessage(
              message,
              { type: 'delta', text: deltaText, metadata: chunk },
              { mergeMetadata: workspaceUi.mergeWorkspaceStreamMetadata },
            ),
          );
        } else if (workspaceUi.workspaceStreamHasMetadata(chunk)) {
          enqueueAssistantPatch((message) =>
            reduceWorkspaceStreamMessage(message, { type: 'metadata', metadata: chunk }, { mergeMetadata: workspaceUi.mergeWorkspaceStreamMetadata }),
          );
        }

        if (chunk.type === 'message_stop') {
          const terminalClaim = sendRun.claimTerminal('message_stop');
          if (!terminalClaim.accepted) break;
          flushAssistantPatch();
          if (streamAssistantMessageId) {
            setCurrentLeafMessageId(streamAssistantMessageId);
          }
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantId
                ? reduceWorkspaceStreamMessage(message, { type: 'message_stop', metadata: chunk }, { mergeMetadata: workspaceUi.mergeWorkspaceStreamMetadata })
                : message,
            ),
          );
          break;
        }

        if (chunk.type === 'error') {
          const terminalClaim = sendRun.claimTerminal('error');
          if (!terminalClaim.accepted) break;
          flushAssistantPatch();
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantId
                ? reduceWorkspaceStreamMessage(
                    message,
                    {
                      type: 'error',
                      error: chunk.error,
                      code: chunk.code,
                      retryAfterMs: chunk.retryAfterMs,
                      recoverable: chunk.recoverable,
                      metadata: chunk,
                    },
                    { mergeMetadata: workspaceUi.mergeWorkspaceStreamMetadata },
                  )
                : message,
            ),
          );
          break;
        }
      }
    } catch (error) {
      if (sendRun.isAbortError(error)) return;

      flushAssistantPatch();
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? reduceWorkspaceStreamMessage(message, {
                type: 'error',
                error: error instanceof Error ? error.message : 'Backend stream failed.',
                code: 'backendError',
                recoverable: true,
              })
            : message,
        ),
      );
    } finally {
      flushAssistantPatch();
      if (!sendRun.sawTerminal() && sendRun.isCurrent() && !sendRun.signal.aborted) {
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId && message.status === 'streaming'
              ? reduceWorkspaceStreamMessage(message, {
                  type: 'incomplete',
                  fallbackContent: 'Backend stream ended before completion.',
                })
              : message,
          ),
        );
      }
      if (sendRun.isCurrent()) {
        setPendingAttachments([]);
      }
      if (sendRun.finish()) setIsSending(false);
    }

    if (sendRun.terminalType() === 'message_stop' && sendRun.isCurrent()) {
      void finalizeCompletedSend(nextConversationId);
    }
  };

  const selectConversation = async (nextConversationId: string) => {
    interruptSendForNavigation();
    const requestSeq = nextWorkspaceReadbackVersion(conversationReadbackSeqRef.current);
    conversationReadbackSeqRef.current = requestSeq;
    const isLatestConversationReadback = () => isCurrentWorkspaceReadbackVersion(conversationReadbackSeqRef.current, requestSeq);
    try {
      const detail = await workspaceAdapter.getConversation(nextConversationId);
      if (!isLatestConversationReadback()) return;
      setConversationId(nextConversationId);
      setCurrentLeafMessageId(detail.currentLeafMessageId ?? latestAssistantLeafMessageIdFromStored(detail.messages));
      setActiveProjectId(detail.projectId);
      setMessages(detail.messages.map(workspaceUi.toWorkspaceMessage));
      setComposerValue('');
      setPendingAttachments([]);
      setActiveMenu(null);
      setWorkspaceError(undefined);
      onRouteChange('chats', `/chat/${encodeURIComponent(nextConversationId)}`);
    } catch (error) {
      if (!isLatestConversationReadback()) return;
      setWorkspaceError(error instanceof Error ? error.message : 'Conversation request failed.');
    }
  };

  const updateMessageMetadata = async (
    messageId: string,
    update: { feedback?: 'positive' | 'negative' | null; readAloudAt?: string; activeVersionIndex?: number },
  ) => {
    if (!conversationId) return;

    const message = await workspaceAdapter.updateMessage(conversationId, messageId, update);
    setMessages((current) =>
      current.map((item) => (item.id === message.id ? workspaceUi.toWorkspaceMessage(message) : item)),
    );
  };

  const editMessage = (message: WorkspaceMessage) => {
    setComposerValue(message.content);
    setActiveMenu(null);
    window.requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('[data-aui-shortcut="composer"]')?.focus());
  };

  const retryMessage = (message: WorkspaceMessage) => {
    const messageIndex = messages.findIndex((item) => item.id === message.id);
    const previousUserMessage = [...messages.slice(0, messageIndex === -1 ? messages.length : messageIndex)]
      .reverse()
      .find((item) => item.role === 'user');
    setComposerValue(previousUserMessage?.content ?? message.content);
    setActiveMenu(null);
    window.requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('[data-aui-shortcut="composer"]')?.focus());
  };

  const changeMessageVersion = async (messageId: string, versionIndex: number) => {
    await updateMessageMetadata(messageId, { activeVersionIndex: versionIndex });
  };

  const handleActivityAction = (message: WorkspaceMessage, activity: WorkspaceActivity, action: WorkspaceActivityAction) => {
    setMessages((current) =>
      current.map((item) => {
        if (item.id !== message.id) return item;
        return {
          ...item,
          activity: (item.activity ?? []).map((candidate) => {
            if (candidate.id !== activity.id) return candidate;
            if (action.id.startsWith('approve:')) {
              return {
                ...candidate,
                lifecycle: 'approved',
                actions: candidate.actions?.map((itemAction) => ({ ...itemAction, disabled: true })),
                approval: {
                  ...candidate.approval,
                  resolvedAt: new Date().toISOString(),
                },
              } satisfies WorkspaceActivity;
            }
            if (action.id.startsWith('deny:')) {
              return {
                ...candidate,
                lifecycle: 'denied',
                actions: candidate.actions?.map((itemAction) => ({ ...itemAction, disabled: true })),
                approval: {
                  ...candidate.approval,
                  deniedReason: 'Denied from the workspace.',
                  resolvedAt: new Date().toISOString(),
                },
              } satisfies WorkspaceActivity;
            }
            if (action.id.startsWith('resume:')) {
              return {
                ...candidate,
                lifecycle: 'running',
                actions: candidate.actions?.map((itemAction) => ({ ...itemAction, disabled: true })),
              } satisfies WorkspaceActivity;
            }
            return candidate;
          }),
        };
      }),
    );
  };

  const readMessageAloud = async (message: WorkspaceMessage) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(message.content));
    }

    await updateMessageMetadata(message.id, { readAloudAt: new Date().toISOString() });
  };

  const createProject = async (input?: WorkspaceProjectCreateInput) => {
    const project = await workspaceAdapter.createProject(input);
    await workspaceAdapter.getProjectCounts();
    await refreshWorkspace();
    setActiveProjectId(project.id);
    onRouteChange('projects', `/project/${encodeURIComponent(project.id)}`);
  };

  const selectProject = (projectId: string) => {
    interruptSendForNavigation();
    setActiveProjectId(projectId);
    setSelectedRouteItemIds([]);
    onRouteChange('projects', `/project/${encodeURIComponent(projectId)}`);
  };

  const updateProject = async (projectId: string, input: WorkspaceProjectUpdateInput) => {
    const projectIsActive = activeProjectId === projectId;
    await workspaceAdapter.updateProject(projectId, input);
    await workspaceAdapter.prefetchProjectDetail(projectId);
    if (projectIsActive) setActiveProjectId(projectId);
    await refreshWorkspace();
  };

  const refreshProjectDetail = async (projectId: string) => {
    const detail = await workspaceAdapter.getProjectDetail(projectId);
    setWorkspace((current) => (current ? mergeProjectDetailBundle(current, detail) : current));
    setActiveProjectId(projectId);
    setWorkspaceError(undefined);
  };

  const createProjectKnowledge = async (projectId: string, input: WorkspaceProjectKnowledgeCreateInput) => {
    const created = await workspaceAdapter.createProjectKnowledge(projectId, input);
    setWorkspace((current) =>
      current
        ? {
            ...current,
            projectKnowledge: mergeById([created], current.projectKnowledge.filter((item) => item.id !== created.id)),
          }
        : current,
    );
    setActiveProjectId(projectId);
    await refreshProjectDetail(projectId);
  };

  const importProjectGitHubUrl = async (projectId: string, url: string) => {
    const request = workspaceUi.githubSyncCreateRequestFromUrl(url);
    await workspaceAdapter.createProjectSyncSource(projectId, request);
    const detail = await workspaceAdapter.getProjectDetail(projectId);
    setWorkspace((current) => (current ? mergeProjectDetailBundle(current, detail) : current));
    setActiveProjectId(projectId);
    setWorkspaceError(undefined);
  };

  const createProjectDirectoryConnectorSync = async (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => {
    const request = workspaceUi.projectDirectoryConnectorSyncCreateRequest(input);
    if (!request) return;

    await workspaceAdapter.createProjectSyncSource(projectId, request);
    const projectSyncSources = await workspaceAdapter.listProjectSyncSources(projectId);
    setWorkspace((current) => (current ? { ...current, projectSyncSources } : current));
    setActiveProjectId(projectId);
    setWorkspaceError(undefined);
  };

  const browseProjectGitHub = (projectId: string) => {
    void workspaceAdapter.prefetchProjectGitHubRepos(projectId).catch(() => {
      // The GitHub repository picker remains visible; this mirrors official protocol fan-out without blocking UI.
    });
  };

  const browseProjectDirectory = (projectId: string) => {
    void workspaceAdapter.prefetchProjectDirectory(projectId).catch(() => {
      // Directory UI is local-first; failed fan-out is captured by focused protocol evidence instead of blocking.
    });
  };

  const browseConnectorDirectory = () => {
    void workspaceAdapter.prefetchConnectorDirectory().catch(() => {
      // Customize Connectors Directory remains local-first; focused smoke evidence captures the official-style fan-out.
    });
  };

  const openProjectCustomConnector = (projectId: string) => {
    void workspaceAdapter.prefetchProjectCustomConnector(projectId).catch(() => {
      // Custom connector modal is local-first; official directory fan-out is captured by focused protocol evidence.
    });
  };

  const openCustomConnector = () => {
    void workspaceAdapter.prefetchProjectCustomConnector(activeProjectId ?? '').catch(() => {
      // Custom connector modal remains usable; official directory fan-out is captured by focused protocol evidence.
    });
  };

  const openProjectCreateDialog = () => {
    void workspaceAdapter.prefetchProjectCreateDialog().catch(() => {
      // The create dialog remains usable; starter project fan-out is captured by focused protocol evidence.
    });
  };

  const createProjectCustomConnector = async (input: WorkspaceProjectCustomConnectorCreateInput) => {
    try {
      await workspaceAdapter.createProjectCustomConnector(input);
      await refreshWorkspace();
      setWorkspaceError(undefined);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connector request failed.';
      setWorkspaceError(message);
      throw new Error(message);
    }
  };

  const deleteProjectKnowledge = async (knowledgeId: string) => {
    const projectId = workspace?.projectKnowledge.find((item) => item.id === knowledgeId)?.projectId ?? activeProjectId;
    await workspaceAdapter.deleteProjectKnowledge(knowledgeId);
    setWorkspace((current) =>
      current
        ? {
            ...current,
            projectKnowledge: current.projectKnowledge.filter((item) => item.id !== knowledgeId),
          }
        : current,
    );
    if (projectId) {
      await refreshProjectDetail(projectId);
    } else {
      await refreshWorkspace();
    }
  };

  const archiveProject = async (projectId: string, archived = true) => {
    const project = workspace?.projects.find((item) => item.id === projectId);
    await workspaceAdapter.updateProject(projectId, {
      archived,
      ...(archived ? { starred: Boolean(project?.starred) } : {}),
    });
    await refreshWorkspace();
  };

  const starProject = async (projectId: string, starred: boolean) => {
    await workspaceAdapter.updateProject(projectId, { starred });
    await refreshWorkspace();
  };

  const deleteProject = async (projectId: string) => {
    await workspaceAdapter.deleteProject(projectId);
    if (activeProjectId === projectId) {
      setActiveProjectId(undefined);
      onRouteChange('projects', '/projects');
    }
    await workspaceAdapter.prefetchProjectsRoute('', projectOrderByFromSortMode(projectSortMode));
    await refreshWorkspace();
  };

  const createArtifact = async () => {
    const artifact = await workspaceAdapter.createArtifact(conversationId);
    setActiveArtifactId(artifact.id);
    await refreshWorkspace();
    onRouteChange('artifacts');
  };

  const saveArtifact = async (artifactId: string, update: { title: string; content: string }) => {
    const artifact = await workspaceAdapter.updateArtifact(artifactId, update);
    setActiveArtifactId(artifact.id);
    await refreshWorkspace();
  };

  const archiveArtifact = async (artifactId: string) => {
    await workspaceAdapter.updateArtifact(artifactId, { archived: true });
    if (activeArtifactId === artifactId) setActiveArtifactId(undefined);
    await refreshWorkspace();
  };

  const deleteArtifact = async (artifactId: string) => {
    await workspaceAdapter.deleteArtifact(artifactId);
    if (activeArtifactId === artifactId) setActiveArtifactId(undefined);
    await refreshWorkspace();
  };

  const downloadArtifact = async (artifactId: string) => {
    try {
      const payload = await workspaceAdapter.downloadArtifact(artifactId);
      downloadArtifactPayload(payload);
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Artifact download failed.');
    }
  };

  const downloadArtifacts = async (artifactIds: string[]) => {
    if (!artifactIds.length) return;

    try {
      const bundle = await workspaceAdapter.downloadArtifactBundle(artifactIds);
      downloadJson(bundle.filename, bundle);
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Artifact bundle download failed.');
    }
  };

  const renameConversation = async (nextConversationId: string, title?: string) => {
    const conversation = workspace?.conversations.find((item) => item.id === nextConversationId);
    await workspaceAdapter.updateConversation(nextConversationId, {
      title: title?.trim() || `Edited ${conversation?.title ?? 'conversation'}`,
    });
    await refreshWorkspace();
  };

  const moveConversationToProject = async (nextConversationId: string, projectId: string | null) => {
    const conversation = await workspaceAdapter.updateConversation(nextConversationId, { projectId });
    if (conversationId === nextConversationId) {
      setActiveProjectId(conversation.projectId);
    }
    await refreshWorkspace();
  };

  const starConversation = async (nextConversationId: string, starred: boolean) => {
    await workspaceAdapter.updateConversation(nextConversationId, { starred });
    await refreshWorkspace();
  };

  const archiveConversation = async (nextConversationId: string) => {
    await workspaceAdapter.updateConversation(nextConversationId, { archived: true });
    if (conversationId === nextConversationId) {
      setConversationId(undefined);
      setCurrentLeafMessageId(undefined);
      setMessages([]);
      onRouteChange('chats');
    }
    await refreshWorkspace();
  };

  const restoreConversation = async (nextConversationId: string) => {
    await workspaceAdapter.updateConversation(nextConversationId, { archived: false });
    await refreshWorkspace();
  };

  const deleteConversation = async (nextConversationId: string) => {
    await workspaceAdapter.deleteConversation(nextConversationId);
    if (conversationId === nextConversationId) {
      setConversationId(undefined);
      setCurrentLeafMessageId(undefined);
      setMessages([]);
      onRouteChange('chats');
    }
    await refreshWorkspace();
  };

  const shareConversation = async (nextConversationId: string): Promise<WorkspaceSharedChat> => {
    const sharedChat = await workspaceAdapter.shareConversation(nextConversationId);
    setWorkspace((current) =>
      current
        ? {
            ...current,
            conversations: current.conversations.map((conversation) =>
              conversation.id === sharedChat.conversationId
                ? {
                    ...conversation,
                    sharedLinkId: sharedChat.id,
                    sharedUrl: sharedChat.url,
                    sharedAt: sharedChat.createdAt,
                  }
                : conversation,
            ),
            sharedChats: [sharedChat, ...current.sharedChats.filter((item) => item.id !== sharedChat.id)],
          }
        : current,
    );
    setWorkspaceError(undefined);
    return toWorkspaceSharedChat(sharedChat);
  };

  const revokeSharedChat = async (sharedChatId: string): Promise<WorkspaceSharedChat> => {
    const sharedChat = await workspaceAdapter.revokeSharedChat(sharedChatId);
    setWorkspace((current) =>
      current
        ? {
            ...current,
            conversations: current.conversations.map((conversation) =>
              conversation.id === sharedChat.conversationId
                ? {
                    ...conversation,
                    sharedLinkId: undefined,
                    sharedUrl: undefined,
                    sharedAt: undefined,
                  }
                : conversation,
            ),
            sharedChats: [sharedChat, ...current.sharedChats.filter((item) => item.id !== sharedChat.id)],
          }
        : current,
    );
    setWorkspaceError(undefined);
    return toWorkspaceSharedChat(sharedChat);
  };

  const changeRouteItemSelection = (itemId: string, selected: boolean) => {
    setSelectedRouteItemIds((current) => {
      if (!selected) return current.filter((selectedItemId) => selectedItemId !== itemId);
      return current.includes(itemId) ? current : [...current, itemId];
    });
  };

  const selectRouteItems = (itemIds: string[]) => {
    setSelectedRouteItemIds(Array.from(new Set(itemIds)));
  };

  const clearRouteSelection = () => {
    setSelectedRouteItemIds([]);
  };

  const archiveRouteItems = async (targetRoute: WorkspaceRoute, itemIds: string[]) => {
    await bulkMutateRouteItems(targetRoute, itemIds, 'archive');
  };

  const restoreRouteItems = async (targetRoute: WorkspaceRoute, itemIds: string[]) => {
    await bulkMutateRouteItems(targetRoute, itemIds, 'restore');
  };

  const deleteRouteItems = async (targetRoute: WorkspaceRoute, itemIds: string[]) => {
    await bulkMutateRouteItems(targetRoute, itemIds, 'delete');
  };

  const bulkMutateRouteItems = async (targetRoute: WorkspaceRoute, itemIds: string[], action: 'archive' | 'restore' | 'delete') => {
    const uniqueItemIds = Array.from(new Set(itemIds));
    if (!uniqueItemIds.length) return;

    try {
      if (targetRoute === 'chats') {
        for (const itemId of uniqueItemIds) {
          if (action === 'archive') {
            await workspaceAdapter.updateConversation(itemId, { archived: true });
          } else if (action === 'restore') {
            await workspaceAdapter.updateConversation(itemId, { archived: false });
          } else {
            await workspaceAdapter.deleteConversation(itemId);
          }
        }

        if (conversationId && uniqueItemIds.includes(conversationId)) {
          setConversationId(undefined);
          setCurrentLeafMessageId(undefined);
          setMessages([]);
          onRouteChange('chats');
        }
      }

      if (targetRoute === 'projects') {
        for (const itemId of uniqueItemIds) {
          if (action === 'archive') {
            await workspaceAdapter.updateProject(itemId, { archived: true });
          } else if (action === 'restore') {
            await workspaceAdapter.updateProject(itemId, { archived: false });
          } else {
            await workspaceAdapter.deleteProject(itemId);
          }
        }
      }

      if (targetRoute === 'artifacts') {
        for (const itemId of uniqueItemIds) {
          if (action === 'archive') {
            await workspaceAdapter.updateArtifact(itemId, { archived: true });
          } else if (action === 'restore') {
            await workspaceAdapter.updateArtifact(itemId, { archived: false });
          } else {
            await workspaceAdapter.deleteArtifact(itemId);
          }
        }

        if (activeArtifactId && uniqueItemIds.includes(activeArtifactId)) {
          setActiveArtifactId(undefined);
        }
      }

      setWorkspaceError(undefined);
      setSelectedRouteItemIds([]);
      await refreshWorkspace();
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : `Batch ${action} failed.`);
    }
  };

  const createAttachment = async (files?: File[]) => {
    setWorkspaceError(undefined);
    setActiveMenu(null);

    if (files?.length) {
      files.forEach((file) => startAttachmentUpload(file));
      return;
    }
  };

  const removeAttachment = (attachmentId: string) => {
    setPendingAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId));
  };

  const startAttachmentUpload = (source: AttachmentUploadSource, uploadId = createUploadId()) => {
    const descriptor = uploadDescriptor(source);
    const controller = new AbortController();

    uploadSourcesRef.current.set(uploadId, source);
    uploadControllersRef.current.set(uploadId, controller);
    setAttachmentUploads((current) => [
      ...current.filter((upload) => upload.id !== uploadId),
      {
        id: uploadId,
        name: descriptor.name,
        size: descriptor.size,
        status: 'uploading',
        progress: 8,
      },
    ]);

    void runAttachmentUpload(uploadId, source, controller);
  };

  const runAttachmentUpload = async (uploadId: string, source: AttachmentUploadSource, controller: AbortController) => {
    try {
      await uploadDelay(90, controller.signal);
      setAttachmentUploadProgress(uploadId, 28);

      const input = isFileSource(source) ? await toAttachmentInput(source, controller.signal) : source;
      if (input.size > maxAttachmentBytes) {
        throw new Error(`attachment exceeds ${maxAttachmentBytes} byte limit`);
      }

      setAttachmentUploadProgress(uploadId, 62);
      const attachment = isIncognito ? temporaryAttachment(input, uploadId) : await workspaceAdapter.createAttachment(input, controller.signal);
      setAttachmentUploadProgress(uploadId, 94);
      await uploadDelay(80, controller.signal);

      setPendingAttachments((current) => [...current, toAttachment(attachment)]);
      setAttachmentUploads((current) => current.filter((upload) => upload.id !== uploadId));
      uploadSourcesRef.current.delete(uploadId);
      uploadControllersRef.current.delete(uploadId);
    } catch (error) {
      uploadControllersRef.current.delete(uploadId);
      const wasCancelled = controller.signal.aborted;
      setAttachmentUploads((current) =>
        current.map((upload) =>
          upload.id === uploadId
            ? {
                ...upload,
                status: wasCancelled ? 'cancelled' : 'error',
                progress: wasCancelled ? upload.progress : 100,
                error: wasCancelled ? undefined : errorMessage(error),
              }
            : upload,
        ),
      );
    }
  };

  const cancelAttachmentUpload = (uploadId: string) => {
    const controller = uploadControllersRef.current.get(uploadId);
    if (controller) {
      controller.abort();
      return;
    }

    uploadSourcesRef.current.delete(uploadId);
    setAttachmentUploads((current) => current.filter((upload) => upload.id !== uploadId));
  };

  const retryAttachmentUpload = (uploadId: string) => {
    const source = uploadSourcesRef.current.get(uploadId);
    if (!source) return;
    startAttachmentUpload(source, uploadId);
  };

  const setAttachmentUploadProgress = (uploadId: string, progress: number) => {
    setAttachmentUploads((current) =>
      current.map((upload) =>
        upload.id === uploadId && upload.status === 'uploading'
          ? {
              ...upload,
              progress,
            }
          : upload,
      ),
    );
  };

  const saveSettings = async (nextSettings: WorkspaceSettingsSummary) => {
    try {
      const settings = await workspaceAdapter.updateSettings(workspaceUi.toBackendSettingsState(nextSettings, workspace?.session.settings ?? workspaceUi.workspaceDefaultSettingsState));
      setWorkspace((current) =>
        current
          ? {
              ...current,
              session: {
                ...current.session,
                settings,
                user: {
                  displayName: settings.displayName,
                  email: settings.email,
                  plan: settings.plan,
                },
              },
            }
          : current,
      );
      setWorkspaceError(undefined);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Settings request failed.';
      setWorkspaceError(message);
      throw new Error(message);
    }
  };

  const patchSettings = (patch: Partial<WorkspaceSettingsSummary>) => {
    void saveSettings({
      ...settings,
      ...patch,
    });
  };

  const exportSettingsData = async () => {
    const payload = await workspaceAdapter.exportData();
    const filename = `claude-export-${payload.exportedAt.replace(/[:.]/g, '-')}.json`;
    downloadJson(filename, payload);

    return {
      filename,
      exportedAt: payload.exportedAt,
      summary: exportSummary(payload),
    };
  };

  const performSettingsAction = async (action: WorkspaceSettingsActionId) => {
    return workspaceUi.toWorkspaceSettingsActionReceipt(await workspaceAdapter.performSettingsAction(workspaceUi.toBackendSettingsActionId(action)));
  };

  const downloadAttachment = async (attachmentId: string) => {
    try {
      downloadAttachmentPayload(await workspaceAdapter.downloadAttachment(attachmentId));
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Attachment download failed.');
    }
  };

  const updateConnectorStatus = async (connectorId: string, status: string) => {
    if (!workspaceUi.isConnectorStatus(status)) return;

    try {
      const connector = await workspaceAdapter.updateConnector(connectorId, { status });
      setWorkspace((current) =>
        current
          ? {
              ...current,
              connectors: current.connectors.map((item) => (item.id === connector.id ? connector : item)),
            }
          : current,
      );
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Connector request failed.');
    }
  };

  const createConnector = async (input: WorkspaceConnectorCreateInput) => {
    try {
      const connector = await workspaceAdapter.createConnector(input);
      setWorkspace((current) =>
        current
          ? {
              ...current,
              connectors: [connector, ...current.connectors.filter((item) => item.id !== connector.id)],
            }
          : current,
      );
      setWorkspaceError(undefined);
      return workspaceUi.toWorkspaceConnector(connector);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connector request failed.';
      setWorkspaceError(message);
      throw new Error(message);
    }
  };

  const createSkill = async (input: WorkspaceSkillCreateInput) => {
    try {
      const skill = await workspaceAdapter.createSkill(input);
      setWorkspace((current) =>
        current
          ? {
              ...current,
              skills: [skill, ...current.skills.filter((item) => item.id !== skill.id)],
            }
          : current,
      );
      setWorkspaceError(undefined);
      return skill;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Skill request failed.';
      setWorkspaceError(message);
      throw new Error(message);
    }
  };

  const updateSkillStatus = async (skillId: string, status: string) => {
    if (!workspaceUi.isSkillStatus(status)) return;

    try {
      const skill = await workspaceAdapter.updateSkill(skillId, { status });
      setWorkspace((current) =>
        current
          ? {
              ...current,
              skills: [skill, ...current.skills.filter((item) => item.id !== skill.id)],
            }
          : current,
      );
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Skill request failed.');
    }
  };

  const createPlugin = async (input: WorkspacePluginCreateInput) => {
    try {
      const plugin = await workspaceAdapter.createPlugin(input);
      setWorkspace((current) =>
        current
          ? {
              ...current,
              plugins: [plugin, ...current.plugins.filter((item) => item.id !== plugin.id)],
            }
          : current,
      );
      setWorkspaceError(undefined);
      return plugin;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Plugin request failed.';
      setWorkspaceError(message);
      throw new Error(message);
    }
  };

  const updatePluginStatus = async (pluginId: string, status: string) => {
    if (!workspaceUi.isPluginStatus(status)) return;

    try {
      const plugin = await workspaceAdapter.updatePlugin(pluginId, { status });
      setWorkspace((current) =>
        current
          ? {
              ...current,
              plugins: current.plugins.map((item) => (item.id === plugin.id ? plugin : item)),
            }
          : current,
      );
      setWorkspaceError(undefined);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Plugin request failed.');
    }
  };

  const changeSettingsModal = (open: boolean, section?: WorkspaceSettingsSection) => {
    const nextSection = section ?? settingsModalSection;
    if (section) setSettingsModalSection(section);
    setSettingsModalOpen(open);

    if (open) {
      if (!hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash)) {
        setSettingsReturnLocation((current) => current ?? { route, path: locationPath });
      }
      onRouteChange(route, settingsPathForSection(nextSection), { replace: true });
    } else if (hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash)) {
      const returnLocation = settingsReturnLocation ?? { route: 'new' as const, path: '/new' };
      setSettingsReturnLocation(undefined);
      onRouteChange(returnLocation.route, returnLocation.path, { replace: true });
    }
  };

  const changeSettingsSection = (section: WorkspaceSettingsSection) => {
    setSettingsModalSection(section);
    setSettingsModalOpen(true);
    onRouteChange(route, settingsPathForSection(section), { replace: true });
  };

  const selectSuggestion = (label: string) => {
    const prompts: Record<string, string> = {
      Write: 'Help me write a concise first draft.',
      Learn: 'Explain a concept step by step.',
      Code: 'Help me reason through this code problem.',
      'Life stuff': 'Help me organize a personal task.',
      "Claude's choice": 'Surprise me with a useful way to get started.',
    };

    setComposerValue(prompts[label] ?? label);
    setActiveMenu(null);
  };

  const sidebarProjects = (workspace?.sidebarProjects ?? []).map(toProjectItem);
  const projects = (workspace?.projects ?? []).map(toProjectItem);
  const archivedProjects = (workspace?.archivedProjects ?? []).map(toProjectItem);
  const projectNameById = projectNameMap([...sidebarProjects, ...projects, ...archivedProjects]);
  const conversations = (workspace?.conversations ?? []).map((conversation) => toConversationItem(conversation, projectNameById));
  const archivedConversations = (workspace?.archivedConversations ?? []).map((conversation) => toConversationItem(conversation, projectNameById));
  const projectsForActiveRoute = activeProjectId ? mergeWorkspaceItems(projects, archivedProjects) : projects;
  const projectConversations = (workspace?.projectConversations ?? []).map((conversation) => toConversationItem(conversation, projectNameById));
  const projectKnowledge = (workspace?.projectKnowledge ?? []).map(toProjectKnowledgeItem);
  const projectKnowledgeStats = (workspace?.projectKnowledgeStats ?? []).map(toWorkspaceProjectKnowledgeStats);
  const projectSyncSources = (workspace?.projectSyncSources ?? []).map(workspaceUi.toProjectSyncSourceItem);
  const projectAccess = (workspace?.projectAccess ?? []).map(workspaceUi.toWorkspaceProjectAccess);
  const artifacts = (workspace?.artifacts ?? []).map(toArtifactItem);
  const connectors = (workspace?.connectors ?? []).map(workspaceUi.toWorkspaceConnector);
  const skills = (workspace?.skills ?? []).map(toSkillItem);
  const plugins = (workspace?.plugins ?? []).map(toPluginItem);
  const sharedChats = (workspace?.sharedChats ?? []).map(toWorkspaceSharedChat);
  const settings = workspaceUi.toSettingsSummary(workspace?.session.settings ?? workspaceUi.workspaceDefaultSettingsState);
  const models = workspace?.session.models ?? workspaceUi.workspaceDefaultModels;
  const accountSessions = workspace?.session.accountSessions ?? [];
  const capabilities = workspace?.session.capabilities ?? workspaceUi.workspaceDefaultSessionCapabilities;
  const workspaceReady = Boolean(workspace && !isWorkspaceLoading);
  const codeRouteEnabled = workspaceRouteEnabledByCapabilities('code', capabilities);
  const codeRepositories = codeRouteSnapshot?.repositories ?? defaultCodeRepositories();
  const codeBranches = codeRouteSnapshot?.branches ?? defaultCodeBranches(codeRepositories);

  useEffect(() => {
    if (route !== 'code') return;
    if (!workspaceReady) return;
    if (!codeRouteEnabled) {
      setCodeRouteSnapshot(undefined);
      return;
    }

    let active = true;
    void workspaceAdapter
      .getCodeRoute()
      .then((snapshot) => {
        if (!active) return;
        setCodeRouteSnapshot(snapshot);
        setWorkspaceError(undefined);
      })
      .catch((error) => {
        if (!active) return;
        setWorkspaceError(error instanceof Error ? error.message : 'Code route request failed.');
      });

    return () => {
      active = false;
    };
  }, [codeRouteEnabled, route, workspaceAdapter, workspaceReady]);

  useEffect(() => {
    if (!workspace || isWorkspaceLoading) return;
    if (workspaceRouteEnabledByCapabilities(route, capabilities)) return;

    onRouteChange('new');
  }, [capabilities, isWorkspaceLoading, onRouteChange, route, workspace]);

  if (!workspaceCompositionRuntime.ok || !workspaceCompositionRuntime.composition) {
    return (
      <section className="aui-route-surface" data-workspace-composition-unavailable="true" role="status" aria-live="polite">
        Workspace composition unavailable
      </section>
    );
  }

  return (
    <AssistantWorkspace
      composition={workspaceCompositionRuntime.composition}
      renderRuntime={workspaceCompositionRuntime.renderRuntime}
      activeRoutePath={compositionActiveRoutePath}
      shell={{
        route,
        sidebarOpen,
        capabilities,
        isWorkspaceLoading,
        workspaceError,
        searchQuery,
        selectedRouteItemIds,
        onRouteChange: changeRoute,
        onSidebarOpenChange: changeSidebarOpen,
        onSearchChange: setSearchQuery,
        onRouteItemSelectionChange: changeRouteItemSelection,
        onRouteSelectionSelectAll: selectRouteItems,
        onRouteSelectionClear: clearRouteSelection,
        onRouteSelectionArchive: archiveRouteItems,
        onRouteSelectionRestore: restoreRouteItems,
        onRouteSelectionDelete: deleteRouteItems,
      }}
      chat={{
        activeConversationId: conversationId,
        activeMenu,
        composerValue,
        messages,
        conversations,
        archivedConversations,
        attachments: pendingAttachments,
        attachmentUploads,
        sharedChats,
        models,
        isSending,
        isIncognito,
        onComposerChange: setComposerValue,
        onMenuChange: setActiveMenu,
        onSendMessage: sendMessage,
        onIncognitoChange: changeIncognitoMode,
        onSuggestionSelect: selectSuggestion,
        onAttachmentCreate: createAttachment,
        onAttachmentCancel: cancelAttachmentUpload,
        onAttachmentDownload: downloadAttachment,
        onAttachmentRemove: removeAttachment,
        onAttachmentRetry: retryAttachmentUpload,
        onConversationSelect: selectConversation,
        onConversationRename: renameConversation,
        onConversationMoveToProject: moveConversationToProject,
        onConversationStar: starConversation,
        onConversationArchive: archiveConversation,
        onConversationRestore: restoreConversation,
        onConversationDelete: deleteConversation,
        onConversationShare: shareConversation,
        onSharedChatRevoke: revokeSharedChat,
        onMessageEdit: editMessage,
        onMessageFeedback: (messageId, feedback) => void updateMessageMetadata(messageId, { feedback }),
        onMessageReadAloud: (message) => void readMessageAloud(message),
        onMessageRetry: retryMessage,
        onMessageVersionChange: (messageId, versionIndex) => void changeMessageVersion(messageId, versionIndex),
        onActivityAction: handleActivityAction,
      }}
      projects={{
        activeProjectId,
        projects: projectsForActiveRoute,
        sidebarProjects,
        projectConversations,
        projectKnowledge,
        projectKnowledgeStats,
        projectSyncSources,
        projectAccess,
        projectDirectoryCardsBySection: workspaceUi.workspaceProjectDirectoryCardsBySection,
        projectSortMode,
        codeRepositories,
        codeBranches,
        onProjectCreate: createProject,
        onProjectCreateOpen: openProjectCreateDialog,
        onProjectUpdate: updateProject,
        onProjectKnowledgeCreate: createProjectKnowledge,
        onProjectKnowledgeDelete: deleteProjectKnowledge,
        onProjectGitHubBrowse: browseProjectGitHub,
        onProjectGitHubImport: importProjectGitHubUrl,
        onProjectDirectoryBrowse: browseProjectDirectory,
        onProjectDirectoryConnectorSyncCreate: createProjectDirectoryConnectorSync,
        onProjectCustomConnectorOpen: openProjectCustomConnector,
        onProjectCustomConnectorSubmit: createProjectCustomConnector,
        onProjectSelect: selectProject,
        onProjectStar: starProject,
        onProjectArchive: archiveProject,
        onProjectDelete: deleteProject,
        onProjectSortChange: setProjectSortMode,
      }}
      settings={{
        accountSessions,
        settings,
        settingsModalOpen,
        settingsModalSection,
        onSettingsModalChange: changeSettingsModal,
        onSettingsSectionChange: changeSettingsSection,
        onSettingsSave: saveSettings,
        onSettingsPatch: patchSettings,
        onSettingsDataExport: exportSettingsData,
        onSettingsAction: performSettingsAction,
      }}
      artifacts={{
        activeArtifactId,
        artifacts,
        onArtifactSelect: (artifactId) => setActiveArtifactId(artifactId ?? undefined),
        onArtifactSave: saveArtifact,
        onArtifactDownload: downloadArtifact,
        onArtifactsDownload: downloadArtifacts,
        onArtifactArchive: archiveArtifact,
        onArtifactDelete: deleteArtifact,
        onArtifactCreate: createArtifact,
      }}
      directory={{
        connectors,
        skills,
        plugins,
        customizeView,
        onConnectorDirectoryBrowse: browseConnectorDirectory,
        onCustomConnectorOpen: openCustomConnector,
        onCustomConnectorSubmit: createProjectCustomConnector,
        onConnectorCreate: createConnector,
        onConnectorStatusChange: updateConnectorStatus,
        onSkillCreate: (input: WorkspaceSkillCreateInput) => createSkill(input),
        onSkillStatusChange: updateSkillStatus,
        onPluginCreate: (input: WorkspacePluginCreateInput) => createPlugin(input),
        onPluginStatusChange: updatePluginStatus,
      }}
    />
  );
}

function toConversationItem(conversation: ConversationSummary, projectNameById: Map<string, string> = new Map()): WorkspaceListItem {
  const sharedPrefix = conversation.sharedLinkId ? 'Shared · ' : '';
  return {
    id: conversation.id,
    title: conversation.title,
    subtitle: conversation.preview,
    meta: `${sharedPrefix}${conversation.messageCount} messages · ${formatDate(conversation.updatedAt)}`,
    kind: 'conversation',
    updatedAt: conversation.updatedAt,
    projectId: conversation.projectId,
    projectName: conversation.projectId ? projectNameById.get(conversation.projectId) : undefined,
    starred: conversation.starred,
    sharedLinkId: conversation.sharedLinkId,
    sharedUrl: conversation.sharedUrl,
    sharedAt: conversation.sharedAt,
    archived: conversation.archived,
  };
}

function projectNameMap(projects: WorkspaceListItem[]) {
  return new Map(projects.map((project) => [project.id, project.title]));
}

function compositionRoutePathFromLocationPath(locationPath: string) {
  const [path] = locationPath.split(/[?#]/);
  return path?.startsWith('/') ? path : '/new';
}

function toWorkspaceSharedChat(sharedChat: SharedChatSummary): WorkspaceSharedChat {
  return sharedChat;
}

function toProjectItem(project: ProjectSummary): WorkspaceListItem {
  return {
    id: project.id,
    title: project.name,
    subtitle: project.description || `${project.itemCount} items`,
    meta: `${project.itemCount} items · Updated ${formatDate(project.updatedAt)}`,
    content: project.instructions,
    kind: 'project',
    starred: project.starred,
    archived: project.archived,
  };
}

function defaultCodeRepositories(): CodeRepositorySummary[] {
  return [
    {
      id: 'repo-pretext-tui',
      name: 'pretext-TUI',
      fullName: 'local/pretext-TUI',
      owner: 'local',
      defaultBranch: 'main',
      provider: 'github',
      private: true,
    },
  ];
}

function defaultCodeBranches(repositories: CodeRepositorySummary[]): CodeBranchSummary[] {
  return [
    {
      name: repositories[0]?.defaultBranch ?? 'main',
      sha: '0000000000000000000000000000000000000000',
      protected: false,
      default: true,
    },
  ];
}

function mergeWorkspaceItems(primary: WorkspaceListItem[], secondary: WorkspaceListItem[]) {
  const byId = new Map<string, WorkspaceListItem>();
  for (const item of primary) byId.set(item.id, item);
  for (const item of secondary) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()];
}


function mergeProjectDetailBundle(current: WorkspaceSnapshot, detail: WorkspaceProjectDetailBundle): WorkspaceSnapshot {
  const projectId = detail.project.id;
  const nextActiveProjects = detail.project.archived
    ? current.projects.filter((project) => project.id !== projectId)
    : mergeById([detail.project], current.projects.filter((project) => project.id !== projectId));
  const nextArchivedProjects = detail.project.archived
    ? mergeById([detail.project], current.archivedProjects.filter((project) => project.id !== projectId))
    : current.archivedProjects.filter((project) => project.id !== projectId);
  const nextSidebarProjects =
    detail.project.starred && !detail.project.archived
      ? mergeById([detail.project], current.sidebarProjects.filter((project) => project.id !== projectId))
      : current.sidebarProjects.filter((project) => project.id !== projectId);
  const detailConversationIds = new Set(detail.conversations.map((conversation) => conversation.id));

  return {
    ...current,
    projects: nextActiveProjects,
    archivedProjects: nextArchivedProjects,
    sidebarProjects: nextSidebarProjects,
    projectKnowledge: mergeById(
      detail.knowledge,
      current.projectKnowledge.filter((item) => item.projectId !== projectId),
    ),
    projectAccess: [
      workspaceRuntimeUi.toProjectAccessSummary(projectId, detail),
      ...current.projectAccess.filter((item) => item.projectId !== projectId),
    ],
    projectKnowledgeStats: [
      toProjectKnowledgeStatsSummary(projectId, detail),
      ...current.projectKnowledgeStats.filter((item) => item.projectId !== projectId),
    ],
    projectSyncSources: detail.syncSources,
    projectConversations: mergeById(
      detail.conversations,
      current.projectConversations.filter((conversation) => conversation.projectId !== projectId),
    ),
    conversations: mergeById(detail.conversations, current.conversations),
    artifacts: mergeById(
      detail.artifacts,
      current.artifacts.filter((artifact) => !artifact.conversationId || !detailConversationIds.has(artifact.conversationId)),
    ),
  };
}

function toProjectKnowledgeStatsSummary(projectId: string, detail: WorkspaceProjectDetailBundle): ProjectKnowledgeStatsSummary {
  return {
    projectId,
    stats: detail.knowledgeStats,
  };
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]) {
  const byId = new Map<string, T>();
  for (const item of primary) byId.set(item.id, item);
  for (const item of secondary) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

function projectSyncPollingIntervalFor(projectSyncSources: WorkspaceSnapshot['projectSyncSources']) {
  return projectSyncSources.some((source) => projectSyncInProgressStates.has(source.status.state)) ? 5_000 : 300_000;
}

function toWorkspaceProjectKnowledgeStats(item: ProjectKnowledgeStatsSummary): WorkspaceProjectKnowledgeStats {
  return {
    projectId: item.projectId,
    knowledgeSize: item.stats.knowledge_size,
    maxKnowledgeSize: item.stats.max_knowledge_size,
    projectKnowledgeSearchThreshold: item.stats.project_knowledge_search_threshold,
    useProjectKnowledgeSearch: item.stats.use_project_knowledge_search,
  };
}

function toProjectKnowledgeItem(item: ProjectKnowledgeSummary): WorkspaceProjectKnowledge {
  return {
    id: item.id,
    projectId: item.projectId,
    title: item.title,
    sourceType: item.sourceType,
    mimeType: item.mimeType,
    size: item.size,
    preview: item.preview,
    contentDigest: item.contentDigest,
    updatedAt: item.updatedAt,
  };
}

function toArtifactItem(artifact: ArtifactSummary): WorkspaceListItem {
  return {
    id: artifact.id,
    title: artifact.title,
    subtitle: artifact.preview,
    meta: `${artifact.artifactType} · ${formatDate(artifact.updatedAt)}`,
    content: artifact.content,
    kind: artifact.artifactType,
    conversationId: artifact.conversationId,
    artifactVersions: toWorkspaceArtifactVersions(artifact),
    activeArtifactVersionIndex: artifact.activeVersionIndex,
  };
}

function toWorkspaceArtifactVersions(artifact: ArtifactSummary): WorkspaceArtifactVersion[] | undefined {
  if (!artifact.versions?.length) return undefined;

  return artifact.versions.map((version) => ({
    id: version.id,
    artifactId: version.artifactId,
    label: version.label,
    title: version.title,
    artifactType: version.artifactType,
    content: version.content ?? artifact.content,
    preview: version.preview,
    createdAt: version.createdAt,
    updatedAt: version.updatedAt,
    current: version.current,
  }));
}

function toSkillItem(skill: SkillSummary): WorkspaceSkill {
  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    category: skill.category,
    status: skill.status,
    prompt: skill.prompt,
    triggerExamples: skill.triggerExamples,
    updatedAt: skill.updatedAt,
    featured: skill.featured,
  };
}

function toPluginItem(plugin: PluginSummary): WorkspacePlugin {
  return {
    id: plugin.id,
    name: plugin.name,
    description: plugin.description,
    category: plugin.category,
    provider: plugin.provider,
    status: plugin.status,
    prompt: plugin.prompt,
    triggerExamples: plugin.triggerExamples,
    directoryUrl: plugin.directoryUrl,
    updatedAt: plugin.updatedAt,
    featured: plugin.featured,
  };
}

function toAttachment(attachment: {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  encoding?: WorkspaceAttachment['encoding'];
  contentPreview?: string;
  contentDigest?: string;
}): WorkspaceAttachment {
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

function temporaryAttachment(input: AttachmentInput, uploadId: string): WorkspaceAttachment {
  return toAttachment({
    id: uploadId,
    name: input.name,
    mimeType: input.mimeType,
    size: input.size,
    encoding: input.contentText ? 'text' : input.contentBase64 ? 'base64' : 'metadata',
    contentPreview: input.contentText?.slice(0, 2048),
  });
}

interface AttachmentInput {
  name: string;
  mimeType: string;
  size: number;
  contentText?: string;
  contentBase64?: string;
}

async function toAttachmentInput(file: File, signal?: AbortSignal): Promise<AttachmentInput> {
  throwIfAborted(signal);
  const base = {
    name: file.name || 'untitled',
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
  };

  if (isTextAttachment(file)) {
    const contentText = await file.text();
    throwIfAborted(signal);
    return {
      ...base,
      contentText,
    };
  }

  return {
    ...base,
    contentBase64: await readFileAsBase64(file, signal),
  };
}

function isTextAttachment(file: File) {
  const mimeType = file.type.toLowerCase();
  if (mimeType.startsWith('text/')) return true;

  const textLikeMimeTypes = new Set([
    'application/json',
    'application/javascript',
    'application/typescript',
    'application/xml',
    'image/svg+xml',
  ]);
  if (textLikeMimeTypes.has(mimeType)) return true;

  return /\.(csv|json|log|md|mdx|txt|ts|tsx|js|jsx|css|html|xml|yaml|yml)$/i.test(file.name);
}

function readFileAsBase64(file: File, signal?: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => {
      reader.abort();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };
    if (signal?.aborted) {
      abort();
      return;
    }
    signal?.addEventListener('abort', abort, { once: true });
    reader.addEventListener('load', () => {
      signal?.removeEventListener('abort', abort);
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    });
    reader.addEventListener('error', () => {
      signal?.removeEventListener('abort', abort);
      reject(reader.error ?? new Error('File read failed.'));
    });
    reader.readAsDataURL(file);
  });
}

function isFileSource(source: AttachmentUploadSource): source is File {
  return typeof File !== 'undefined' && source instanceof File;
}

function uploadDescriptor(source: AttachmentUploadSource) {
  return {
    name: source.name || 'untitled',
    size: source.size,
  };
}

function uploadDelay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));
      return;
    }

    const timeout = window.setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);

    const abort = () => {
      window.clearTimeout(timeout);
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };

    signal.addEventListener('abort', abort, { once: true });
  });
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Upload cancelled', 'AbortError');
  }
}

function errorMessage(error: unknown) {
  if (isWorkspaceAbortError(error)) return 'Upload cancelled';
  return error instanceof Error ? error.message : 'Attachment upload failed.';
}

function createUploadId() {
  return `upload-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function downloadArtifactPayload(payload: ArtifactDownloadPayload) {
  const bytes = Uint8Array.from(window.atob(payload.contentBase64), (character) => character.charCodeAt(0));
  downloadBlob(filenameWithFallback(payload.filename), new Blob([bytes], { type: payload.contentType }));
}

function downloadAttachmentPayload(payload: AttachmentDownloadPayload) {
  const bytes = Uint8Array.from(window.atob(payload.contentBase64), (character) => character.charCodeAt(0));
  downloadBlob(filenameWithFallback(payload.filename), new Blob([bytes], { type: payload.contentType }));
}

function downloadJson(filename: string, payload: unknown) {
  downloadBlob(filename, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function filenameWithFallback(filename: string) {
  return filename.trim() || 'artifact.txt';
}

function exportSummary(payload: DataExportPayload) {
  return `${payload.counts.conversations} chats, ${payload.counts.projects} projects, ${payload.counts.artifacts} artifacts, ${payload.counts.sharedChats} shared links`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function customizeViewFromPath(pathname: string): WorkspaceCustomizeView {
  return workspaceCustomizeViewFromPath(pathname);
}

function resolveWorkspaceSidebarOpen(route: WorkspaceRoute, customizeView: WorkspaceCustomizeView, activeProjectId?: string) {
  if (typeof window === 'undefined') return false;

  return workspaceResolveSidebarOpen({
    route,
    activeProjectId,
    customizeView,
    viewportWidth: window.innerWidth,
    preference: readWorkspaceSidebarPreference(),
  });
}

function readWorkspaceSidebarPreference(): WorkspaceSidebarPreference | undefined {
  const value = readLocalStorage(workspaceSidebarPreferenceStorageKey);
  if (value === 'open' || value === 'closed') return value;
  return undefined;
}
