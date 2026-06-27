import type { Meta, StoryObj } from '@storybook/react-vite';
import { AssistantWorkspace, type WorkspaceListItem } from '@maya/assistant-ui/workspace';
import {
  createWorkspaceProps,
  longRouteItems,
  baseMessages,
  messageStateMessages,
  settingsSummary,
  workspaceProjects,
} from './storyData';

const meta = {
  title: 'Assistant UI/Workspace Compositions',
  tags: ['autodocs', 'docs', 'visual-critical', 'a11y-critical', 'render-critical'],
  parameters: {
    docs: {
      description: {
        component:
          'Workspace composition stories exercise grouped controllers across route, shell, project, settings, artifact, loading, error, long-list, contrast, and reduced-motion states.',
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
