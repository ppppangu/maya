import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { AssistantWorkspace, type AssistantUiLocalization, type WorkspaceListItem } from '@maya/assistant-ui/workspace';
import { createReactRenderRuntime, type ReactRenderPack, type ReactRenderProps } from '@maya/assistant-ui/render-runtime';
import type { ContributionOwner, RenderHandle, WorkspaceComposition } from '@maya/assistant-composition';
import {
  createWorkspaceProps,
  longRouteItems,
  baseMessages,
  messageStateMessages,
  reliabilityDegradedWorkspaceStatus,
  settingsSummary,
  storyAction,
  workspaceStatusPrecedenceStatus,
  workspaceProjects,
} from './storyData';

const meta = {
  title: 'Assistant UI/Workspace Compositions',
  tags: ['autodocs', 'docs', 'visual-critical', 'a11y-critical', 'render-critical'],
  parameters: {
    docs: {
      description: {
        component:
          'Workspace composition stories exercise grouped controllers across route, shell, project, settings, artifact, loading, degraded, error, precedence, long-list, contrast, and reduced-motion states.',
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;
type WorkspacePlaygroundStory = StoryObj<WorkspacePlaygroundArgs>;
type WorkspacePlaygroundArgs = {
  colorTheme: 'buttery' | 'light' | 'dark';
  messageMode: 'empty' | 'short' | 'heavy' | 'long';
  route: 'new' | 'chats' | 'projects' | 'artifacts' | 'customize' | 'code' | 'design';
  settingsOpen: boolean;
  sidebarOpen: boolean;
  theme: 'system' | 'light' | 'dark';
};

const longConversations: WorkspaceListItem[] = longRouteItems.map((item, index) => ({
  ...item,
  id: `conversation-long-${index + 1}`,
  kind: 'conversation',
  updatedAt: '2026-06-26T08:00:00.000Z',
}));

const rtlLocalization: AssistantUiLocalization = {
  assistantName: 'Maya',
  dir: 'rtl',
  locale: 'ar',
  labels: {
    composer: {
      placeholder: 'اكتب رسالتك إلى Maya',
      textareaLabel: 'مربع الرسالة',
    },
    message: {
      actionsLabel: 'إجراءات الرسالة',
      assistantMessageHeading: 'رد Maya',
      copy: 'نسخ',
    },
    transcript: {
      logLabel: 'المحادثة',
      scrollToBottom: 'انتقل إلى الأسفل',
    },
    workspace: {
      chatPromptLabel: 'رسالة المحادثة',
      closeSidebar: 'إغلاق الشريط الجانبي',
      openSidebar: 'فتح الشريط الجانبي',
      search: 'بحث',
      sidebarLabel: 'الشريط الجانبي',
      statusDegraded: 'بيانات المساحة متأخرة.',
      statusRetry: 'حاول مرة أخرى',
    },
  },
  translate: (key, fallback) => {
    if (key === 'workspace.allChats') return 'كل المحادثات';
    if (key === 'workspace.recents') return 'الأخيرة';
    return fallback;
  },
};

export const NewChat: Story = {
  render: () => <AssistantWorkspace {...createWorkspaceProps()} />,
};

export const WorkspacePlayground: WorkspacePlaygroundStory = {
  args: {
    colorTheme: 'buttery',
    messageMode: 'short',
    route: 'chats',
    settingsOpen: false,
    sidebarOpen: true,
    theme: 'system',
  },
  argTypes: {
    colorTheme: { control: 'select', options: ['buttery', 'light', 'dark'] },
    messageMode: { control: 'select', options: ['empty', 'short', 'heavy', 'long'] },
    route: { control: 'select', options: ['new', 'chats', 'projects', 'artifacts', 'customize', 'code', 'design'] },
    settingsOpen: { control: 'boolean' },
    sidebarOpen: { control: 'boolean' },
    theme: { control: 'select', options: ['system', 'light', 'dark'] },
  },
  render: ({ colorTheme, messageMode, route, settingsOpen, sidebarOpen, theme }) => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        chat: {
          activeConversationId: messageMode === 'empty' || route === 'new' ? undefined : 'conversation-1',
          messages: workspacePlaygroundMessages(messageMode),
        },
        settings: {
          settings: {
            ...settingsSummary,
            colorTheme,
            theme,
          },
          settingsModalOpen: settingsOpen,
          settingsModalSection: settingsOpen ? 'general' : undefined,
        },
        shell: {
          route,
          sidebarOpen,
        },
      })}
    />
  ),
};

export const EmptyWorkspace: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        artifacts: { artifacts: [] },
        chat: {
          archivedConversations: [],
          attachmentUploads: [],
          conversations: [],
          messages: [],
          sharedChats: [],
        },
        projects: {
          projectAccess: [],
          projectConversations: [],
          projectKnowledge: [],
          projectKnowledgeStats: [],
          projectSyncSources: [],
          projects: [],
          sidebarProjects: [],
        },
        shell: { route: 'chats' },
      })}
    />
  ),
};

export const LoadingWorkspace: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          isWorkspaceLoading: true,
          route: 'projects',
        },
      })}
    />
  ),
};

export const ErrorWorkspace: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          route: 'projects',
          workspaceError: 'Project data could not be loaded. Showing cached workspace state.',
        },
      })}
    />
  ),
};

export const ReliabilityDegradedWorkspace: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          onWorkspaceRetry: storyAction('workspace status retry'),
          route: 'projects',
          workspaceStatus: reliabilityDegradedWorkspaceStatus,
        },
      })}
    />
  ),
};

export const WorkspaceStatusPrecedence: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          isWorkspaceLoading: true,
          onWorkspaceRetry: storyAction('workspace status precedence retry'),
          route: 'projects',
          workspaceError: 'Legacy workspace error should not render when workspaceStatus is provided.',
          workspaceStatus: workspaceStatusPrecedenceStatus,
        },
      })}
    />
  ),
};

export const LongConversationList: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        chat: {
          conversations: longConversations,
        },
        shell: {
          route: 'chats',
          selectedRouteItemIds: longConversations.slice(0, 8).map((item) => item.id),
        },
      })}
    />
  ),
};

export const MessageHeavyConversation: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        chat: {
          activeConversationId: 'conversation-1',
          messages: messageStateMessages,
        },
        shell: {
          route: 'chats',
        },
      })}
    />
  ),
};

export const LocalizedRtlWorkspace: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        chat: {
          activeConversationId: 'conversation-1',
          messages: baseMessages,
        },
        shell: {
          localization: rtlLocalization,
          onWorkspaceRetry: storyAction('localized workspace status retry'),
          route: 'chats',
          sidebarOpen: true,
          workspaceStatus: {
            level: 'degraded',
          },
        },
      })}
    />
  ),
};

export const ProjectDetail: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        projects: {
          activeProjectId: workspaceProjects[0]?.id,
        },
        shell: {
          route: 'projects',
        },
      })}
    />
  ),
};

export const CustomizeConnectors: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        directory: {
          customizeView: 'connectors',
        },
        shell: {
          route: 'customize',
        },
      })}
    />
  ),
};

export const SettingsDialogOpen: Story = {
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        settings: {
          settingsModalOpen: true,
          settingsModalSection: 'capabilities',
        },
      })}
    />
  ),
};

export const DarkHighContrastWorkspace: Story = {
  globals: {
    highContrastDark: true,
    theme: 'dark',
  },
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        settings: {
          settings: {
            ...settingsSummary,
            highContrastDarkThemeEnabled: true,
            theme: 'dark',
          },
        },
      })}
    />
  ),
};

export const ReducedMotionCodeWorkspace: Story = {
  globals: {
    reducedMotion: true,
  },
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        directory: {
          customizeView: 'overview',
        },
        shell: {
          route: 'code',
        },
        settings: {
          settings: {
            ...settingsSummary,
            motion: 'reduced',
          },
        },
      })}
    />
  ),
};

export const CompositionParityWorkspace: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Composition route parity')).toBeVisible();
    await expect(canvas.getByText('Host-owned route controller')).toBeVisible();
  },
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          route: 'new',
          sidebarOpen: true,
        },
      })}
      activeRouteKey={compositionParityRoute.key}
      composition={compositionParityWorkspace}
      renderRuntime={compositionParityRuntime}
    />
  ),
};

export const DefaultClaudeRoutesComposition: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Composed default route: Projects')).toBeVisible();
    await expect(canvas.getByText('builtin-claude-workspace:routes/projects')).toBeVisible();
  },
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          route: 'projects',
          sidebarOpen: true,
        },
      })}
      activeRouteKey={compositionDefaultProjectRoute.key}
      composition={compositionDefaultRoutesWorkspace}
      renderRuntime={compositionDefaultRoutesRuntime}
    />
  ),
};

export const CompositionRouteMiss: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Route unavailable')).toBeVisible();
  },
  render: () => (
    <AssistantWorkspace
      {...createWorkspaceProps({
        shell: {
          route: 'projects',
          sidebarOpen: true,
        },
      })}
      activeRouteKey="builtin-claude-workspace:routes/missing"
      composition={compositionDefaultRoutesWorkspace}
      renderRuntime={compositionDefaultRoutesRuntime}
    />
  ),
};

function workspacePlaygroundMessages(messageMode: WorkspacePlaygroundArgs['messageMode']) {
  if (messageMode === 'empty') return [];
  if (messageMode === 'heavy') return messageStateMessages;
  if (messageMode === 'long') {
    return Array.from({ length: 96 }, (_, index) => ({
      ...baseMessages[index % baseMessages.length],
      id: `playground-message-${index}`,
      content: `${baseMessages[index % baseMessages.length]?.content ?? 'Message'}\n\nTurn ${index + 1}`,
    }));
  }

  return baseMessages;
}

const compositionParityOwner = {
  ownerKind: 'builtin',
  ownerId: 'builtin-claude-workspace',
  packageId: '@maya/claude-workspace',
} satisfies ContributionOwner;

const compositionParityHandle = {
  renderHandleVersion: '0.1',
  kind: 'route',
  id: 'claude.new-chat.composition-parity',
} satisfies RenderHandle;

const compositionParityRoute = {
  key: 'builtin-claude-workspace:routes/new',
  kind: 'routes',
  owner: compositionParityOwner,
  localId: 'new',
  label: 'New chat',
  policyIds: [],
  declaredPath: '/new',
  effectivePath: '/new',
  renderHandle: compositionParityHandle,
} satisfies WorkspaceComposition['routes'][number];

const compositionParityWorkspace = {
  compositionSchemaVersion: '0.1',
  policySchemaVersion: '0.1',
  owners: [compositionParityOwner],
  modules: [],
  routes: [compositionParityRoute],
  sidebarItems: [],
  configurationSurfaces: [],
  integrationSurfaces: [],
  messageRenderers: [],
  messageAppenders: [],
  toolRenderers: [],
  activityRenderers: [],
  fallbackSurfaces: [],
  rendererClaims: [],
  requiredRenderHandles: [{
    owner: compositionParityOwner,
    handle: compositionParityHandle,
    usedBy: [compositionParityRoute.key],
  }],
  appliedPolicy: [],
  diagnostics: [],
} satisfies WorkspaceComposition;

const compositionParityRuntime = createReactRenderRuntime({
  packs: [
    {
      renderRuntimeSchemaVersion: '0.1',
      owner: compositionParityOwner,
      packageId: '@maya/claude-workspace',
      controller: { label: 'Host-owned route controller' },
      trustTier: 'core',
      providers: [{
        handle: compositionParityHandle,
        load: {
          kind: 'eager',
          component: CompositionParityRoute,
        },
      }],
    } satisfies ReactRenderPack<{ label: string }>,
  ],
});

const compositionDefaultRouteSpecs = [
  ['new', '/new', 'New chat', 'claude.route.new-chat'],
  ['chats', '/recents', 'Chats', 'claude.route.chats'],
  ['projects', '/projects', 'Projects', 'claude.route.projects'],
  ['artifacts', '/artifacts', 'Artifacts', 'claude.route.artifacts'],
  ['customize', '/customize', 'Customize', 'claude.route.customize'],
  ['code', '/code', 'Code', 'claude.route.code'],
  ['design', '/design', 'Design', 'claude.route.design'],
] as const;

const compositionDefaultRoutes = compositionDefaultRouteSpecs.map(([localId, path, label, handleId]) => ({
  key: `builtin-claude-workspace:routes/${localId}`,
  kind: 'routes' as const,
  owner: compositionParityOwner,
  localId,
  label,
  policyIds: [],
  declaredPath: path,
  effectivePath: path,
  renderHandle: {
    renderHandleVersion: '0.1',
    kind: 'route',
    id: handleId,
  } satisfies RenderHandle,
})) satisfies WorkspaceComposition['routes'];

const compositionDefaultProjectRoute = compositionDefaultRoutes.find((route) => route.localId === 'projects') ?? compositionDefaultRoutes[0]!;

const compositionDefaultRoutesWorkspace = {
  compositionSchemaVersion: '0.1',
  policySchemaVersion: '0.1',
  owners: [compositionParityOwner],
  modules: [],
  routes: compositionDefaultRoutes,
  sidebarItems: [],
  configurationSurfaces: [],
  integrationSurfaces: [],
  messageRenderers: [],
  messageAppenders: [],
  toolRenderers: [],
  activityRenderers: [],
  fallbackSurfaces: [],
  rendererClaims: [],
  requiredRenderHandles: compositionDefaultRoutes.map((route) => ({
    owner: compositionParityOwner,
    handle: route.renderHandle,
    usedBy: [route.key],
  })),
  appliedPolicy: [],
  diagnostics: [],
} satisfies WorkspaceComposition;

const compositionDefaultRoutesRuntime = createReactRenderRuntime({
  packs: [
    {
      renderRuntimeSchemaVersion: '0.1',
      owner: compositionParityOwner,
      packageId: '@maya/claude-workspace',
      controller: { labelPrefix: 'Composed default route' },
      trustTier: 'core',
      providers: compositionDefaultRoutes.map((route) => ({
        handle: route.renderHandle,
        load: {
          kind: 'eager',
          component: DefaultClaudeRoute,
        },
      })),
    } satisfies ReactRenderPack<{ labelPrefix: string }>,
  ],
});

function CompositionParityRoute({ controller }: ReactRenderProps<{ label: string }>) {
  return (
    <section className="aui-route-surface" aria-labelledby="composition-parity-heading">
      <p className="aui-route-eyebrow">WorkspaceComposition</p>
      <h1 id="composition-parity-heading">Composition route parity</h1>
      <p>{controller.label}</p>
    </section>
  );
}

function DefaultClaudeRoute({ contribution, contributionKey, controller }: ReactRenderProps<{ labelPrefix: string }>) {
  return (
    <section className="aui-route-surface" aria-labelledby="composition-default-route-heading">
      <p className="aui-route-eyebrow">WorkspaceComposition</p>
      <h1 id="composition-default-route-heading">{controller.labelPrefix}: {contribution.label}</h1>
      <p>{contributionKey}</p>
    </section>
  );
}
