import { createElement } from 'react';
import type { ComponentProps, ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AssistantWorkspace } from '../src/components/AssistantWorkspace';
import { Composer } from '../src/components/chat/Composer';
import { Transcript } from '../src/components/chat/Transcript';
import { ProjectDirectoryDialog } from '../src/components/directory/ProjectDirectoryDialog';
import { AssistantUiTextProvider } from '../src/components/localizationContext';
import { MessageMermaidFallbackPreview } from '../src/components/message/MessageMermaidFallbackPreview';
import { RouteList } from '../src/components/routes/RouteList';
import { CapabilitiesSettingsSection } from '../src/components/settings/CapabilitiesSettingsSection';
import { GeneralSettingsSection } from '../src/components/settings/GeneralSettingsSection';
import { SettingsDialog } from '../src/components/settings/SettingsDialog';
import { AssistantSharedChatPage } from '../src/components/share/AssistantSharedChatPage';
import { ShareDialog } from '../src/components/share/ShareDialog';
import { ChatComposerAttachments } from '../src/components/workspace/ChatComposerAttachments';
import { DesignWorkspaceSurface } from '../src/components/workspace/DesignWorkspaceSurface';
import { SidebarAccountMenu } from '../src/components/workspace/sidebarAccountMenu';
import * as workspaceStatusModule from '../src/components/workspace/WorkspaceStatus';
import type { AssistantUiLocalization } from '../src/types/localization';
import type { AssistantWorkspaceGroupedProps, WorkspaceShellStatus } from '../src/types/workspace/controllers';
import type { WorkspaceSettingsSummary } from '../src/types/workspace/domain';

type WorkspaceStatusProps = {
  status?: WorkspaceShellStatus | null;
  onRetry?: (status: WorkspaceShellStatus) => void;
};

const WorkspaceStatus = workspaceStatusModule.WorkspaceStatus as ComponentType<WorkspaceStatusProps>;

describe('WorkspaceStatus SSR render contract', () => {
  it('renders degraded status as a polite live status', () => {
    const markup = renderWorkspaceStatus({
      status: {
        level: 'degraded',
        title: 'Some workspace data could not refresh.',
        description: 'You can keep working with the latest available content.',
      },
    });

    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('Some workspace data could not refresh.');
    expect(markup).toContain('You can keep working with the latest available content.');
  });

  it('renders unavailable status as an alert', () => {
    const markup = renderWorkspaceStatus({
      status: {
        level: 'unavailable',
        title: 'Workspace temporarily unavailable.',
        description: 'Refresh the workspace before continuing.',
      },
    });

    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Workspace temporarily unavailable.');
    expect(markup).toContain('Refresh the workspace before continuing.');
  });

  it('renders a described retry button when a retry callback exists', () => {
    const markup = renderWorkspaceStatus({
      onRetry: () => undefined,
      status: {
        level: 'degraded',
        title: 'Some workspace data could not refresh.',
        description: 'You can keep working with the latest available content.',
      },
    });

    expect(markup).toContain('<button');
    expect(markup).toContain('Retry');
    expect(markup).toMatch(/aria-describedby="[^"]+"/);
  });

  it('renders loading text for loading status', () => {
    const markup = renderWorkspaceStatus({
      onRetry: () => undefined,
      status: {
        level: 'loading',
      },
    });

    expect(markup).toContain('role="status"');
    expect(markup).toContain('Loading workspace...');
    expect(markup).not.toContain('Retry');
  });
});

describe('public component localization SSR contracts', () => {
  const localization: AssistantUiLocalization = {
    dir: 'rtl',
    locale: 'ar',
    labels: {
      composer: {
        placeholder: 'Ask here',
        regionLabel: 'Prompt region',
        textareaLabel: 'Localized prompt input',
      },
      message: {
        actionsLabel: 'Localized message actions',
        assistantMessageHeading: 'Localized assistant response',
        copy: 'Duplicate',
      },
      routeList: {
        ariaLabel: 'Localized items',
        emptyLabel: 'No localized items',
        selectItem: (title) => `Choose ${title}`,
        showingItems: (visible, total) => `${visible}/${total} visible`,
        showMore: 'Show additional items',
      },
      sharedChat: {
        mainLabel: 'Localized shared chat',
        metadataLabel: 'Localized metadata',
        newChat: 'New localized chat',
        openOriginal: 'Open localized original',
      },
    },
    formatDate: (value) => `date:${value ?? ''}`,
  };

  it('localizes composer textarea names and status description wiring', () => {
    const markup = renderToStaticMarkup(
      createElement(Composer, {
        localization,
        statusSlot: createElement('p', null, 'Composer status'),
        value: '',
        onChange: () => undefined,
        onSubmit: () => undefined,
      }),
    );

    expect(markup).toContain('dir="rtl"');
    expect(markup).toContain('aria-label="Localized prompt input"');
    expect(markup).toContain('placeholder="Ask here"');
    expect(markup).toMatch(/aria-describedby="[^"]+"/);
  });

  it('localizes route list selection and show-more labels', () => {
    const markup = renderToStaticMarkup(
      createElement(RouteList, {
        initialVisibleItemCount: 1,
        items: [
          { id: 'a', title: 'Alpha', subtitle: 'One' },
          { id: 'b', title: 'Beta', subtitle: 'Two' },
        ],
        localization,
        selectedItemIds: ['a'],
        visibleItemIncrement: 1,
        onItemSelectionChange: () => undefined,
      }),
    );

    expect(markup).toContain('aria-label="Localized items"');
    expect(markup).toContain('aria-label="Choose Alpha"');
    expect(markup).toContain('1/2 visible');
    expect(markup).toContain('Show additional items');
  });

  it('localizes transcript headings and action labels without duplicating message content in hidden headings', () => {
    const markup = renderToStaticMarkup(
      createElement(Transcript, {
        localization,
        messages: [{ id: 'm1', role: 'assistant', content: 'Visible assistant content', status: 'complete' }],
        onMessageRetry: () => undefined,
      }),
    );

    expect(markup).toContain('Localized assistant response');
    expect(markup).toContain('Localized message actions');
    expect(markup).toContain('Visible assistant content');
    expect(markup).not.toContain('Claude responded: Visible assistant content');
  });

  it('localizes transcript message version controls', () => {
    const markup = renderToStaticMarkup(
      createElement(Transcript, {
        localization: {
          labels: {
            message: {
              currentMessageVersion: 'Localized current version',
              messageVersionsLabel: 'Localized version controls',
              nextVersion: 'Localized next version',
              previousVersion: 'Localized previous version',
              versions: 'Localized versions',
            },
          },
        },
        messages: [
          {
            id: 'm1',
            role: 'assistant',
            content: 'Second draft',
            status: 'complete',
            activeVersionIndex: 1,
            versions: [{ content: 'First draft' }, { content: 'Second draft' }],
          },
        ],
        onMessageVersionChange: () => undefined,
      }),
    );

    expect(markup).toContain('aria-label="Localized version controls"');
    expect(markup).toContain('Localized versions');
    expect(markup).toContain('aria-label="Localized current version"');
    expect(markup).toContain('aria-label="Localized previous version"');
    expect(markup).toContain('aria-label="Localized next version"');
  });

  it('applies transcript direction and language to the scroll control', () => {
    const markup = renderToStaticMarkup(
      createElement(Transcript, {
        localization,
        messages: [{ id: 'm1', role: 'assistant', content: 'Visible assistant content', status: 'complete' }],
      }),
    );

    expect(markup).toMatch(/class="aui-scroll-bottom"[^>]*dir="rtl"[^>]*lang="ar"/);
    expect(markup).toContain('aria-label="Scroll to bottom"');
  });

  it('localizes settings dialog chrome when rendered standalone', () => {
    const props = makeSettingsDialogProps({
      localization: {
        dir: 'rtl',
        locale: 'ar',
        labels: {
          settings: {
            dialogLabel: 'Localized settings',
            close: 'Close localized settings',
            searchLabel: 'Localized search settings',
            searchPlaceholder: 'Localized search',
          },
        },
      },
    });

    const markup = renderToStaticMarkup(createElement(SettingsDialog, props));

    expect(markup).toContain('dir="rtl"');
    expect(markup).toContain('lang="ar"');
    expect(markup).toContain('aria-label="Localized settings"');
    expect(markup).toContain('aria-label="Localized search settings"');
    expect(markup).toContain('placeholder="Localized search"');
  });

  it('localizes Mermaid fallback preview labels', () => {
    const markup = renderToStaticMarkup(
      createElement(AssistantUiTextProvider, {
        localization: {
          labels: {
            message: {
              diagramFallbackPreviewLabel: 'Localized diagram fallback',
              diagramPreviewEmptyLabel: 'Localized diagram preview',
            },
          },
        },
      }, createElement(MessageMermaidFallbackPreview, { code: 'flowchart TD' })),
    );

    expect(markup).toContain('aria-label="Localized diagram fallback"');
    expect(markup).toContain('Localized diagram preview');
  });

  it('renders workspace metadata attachment encoding with the workspace label contract', () => {
    const markup = renderToStaticMarkup(
      createElement(AssistantUiTextProvider, null, createElement(ChatComposerAttachments, {
        attachments: [{
          id: 'att-1',
          name: 'context.json',
          mimeType: 'application/json',
          size: 42,
          encoding: 'metadata',
        }],
        attachmentUploads: [],
        onAttachmentCancel: () => undefined,
        onAttachmentRemove: () => undefined,
        onAttachmentRetry: () => undefined,
      })),
    );

    expect(markup).toContain('context.json');
    expect(markup).toContain('42 B · Metadata');
    expect(markup).not.toContain('42 B · Attachment');
  });

  it('passes named translate values for dynamic workspace and settings labels', () => {
    const seen: Array<{ key: string; values?: Record<string, string | number> }> = [];
    const localization: AssistantUiLocalization = {
      translate: (key, fallback, values) => {
        seen.push({ key, values });
        return fallback;
      },
    };
    const workspace = makeWorkspaceProps();
    const settings = {
      ...workspace.settings.settings,
      codeExecutionAllowedDomains: ['api.example.com'],
      selectedModel: 'opus',
    } as WorkspaceSettingsSummary;
    const noop = () => undefined;

    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(ProjectDirectoryDialog, {
      cardsBySection: {
        Connectors: [],
        Plugins: [{ title: 'Notion', provider: 'Notion Labs', detail: 'Project notes' }],
        Skills: [],
      },
      connectors: [],
      plugins: [],
      skills: [],
      onClose: noop,
      onConnectorCreate: () => ({ id: 'connector', name: 'Connector', description: '', provider: 'Provider', status: 'available' }),
      onConnectorStatusChange: noop,
      onPluginCreate: () => ({ id: 'plugin', name: 'Plugin', description: '', status: 'enabled' }),
      onPluginStatusChange: noop,
      onSkillCreate: () => ({ id: 'skill', name: 'Skill', description: '', status: 'enabled' }),
      onSkillStatusChange: noop,
    } satisfies ComponentProps<typeof ProjectDirectoryDialog>)));
    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(ProjectDirectoryDialog, {
      cardsBySection: {
        Connectors: [],
        Plugins: [{ title: 'Notion', provider: 'Notion Labs', detail: 'Project notes' }],
        Skills: [],
      },
      connectors: [],
      plugins: [{ id: 'plugin-notion', name: 'Notion', description: 'Project notes', category: 'Productivity', provider: 'Notion Labs', status: 'enabled' }],
      skills: [],
      onClose: noop,
      onConnectorCreate: () => ({ id: 'connector', name: 'Connector', description: '', provider: 'Provider', status: 'available' }),
      onConnectorStatusChange: noop,
      onPluginCreate: () => ({ id: 'plugin', name: 'Plugin', description: '', status: 'enabled' }),
      onPluginStatusChange: noop,
      onSkillCreate: () => ({ id: 'skill', name: 'Skill', description: '', status: 'enabled' }),
      onSkillStatusChange: noop,
    } satisfies ComponentProps<typeof ProjectDirectoryDialog>)));
    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(CapabilitiesSettingsSection, {
      actionState: { status: 'idle' },
      allowedDomainInput: '',
      draft: settings,
      setDraft: noop,
      onAction: noop,
      onAddAllowedDomain: noop,
      onAllowedDomainInputChange: noop,
      onCustomizeBrowse: noop,
    } satisfies ComponentProps<typeof CapabilitiesSettingsSection>)));
    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(SidebarAccountMenu, {
      open: false,
      settings,
      sidebarOpen: true,
      onOpenChange: noop,
      onRouteChange: noop,
      onSettingsAction: () => ({ id: 'open-settings', status: 'completed', title: 'Done' }),
      onSettingsModalChange: noop,
    } satisfies ComponentProps<typeof SidebarAccountMenu>)));
    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(GeneralSettingsSection, {
      draft: settings,
      setDraft: noop,
    } satisfies ComponentProps<typeof GeneralSettingsSection>)));
    renderToStaticMarkup(createElement(AssistantUiTextProvider, { localization }, createElement(DesignWorkspaceSurface, {
      activeMenu: null,
      composerValue: '',
      isSending: false,
      messages: [],
      models: [{ id: 'opus', label: 'Claude Opus', shortLabel: 'Opus', description: 'Reasoning model' }],
      settings,
      onComposerChange: noop,
      onMenuChange: noop,
      onRouteChange: noop,
      onSendMessage: noop,
      onSettingsPatch: noop,
    } satisfies ComponentProps<typeof DesignWorkspaceSurface>)));

    expect(seen).toContainEqual({ key: 'workspace.directory.installCard', values: { title: 'Notion' } });
    expect(seen).toContainEqual({ key: 'workspace.directory.removeCard', values: { title: 'Notion' } });
    expect(seen).toContainEqual({ key: 'settings.capabilities.removeDomain', values: { domain: 'api.example.com' } });
    expect(seen).toContainEqual({ key: 'workspace.accountMenu.profileSettings', values: { accountName: 'Maya' } });
    expect(seen).toContainEqual({ key: 'settings.general.preferredName', values: { assistantName: 'Claude' } });
    expect(seen).toContainEqual({ key: 'settings.general.guidelines', values: { providerName: 'Anthropic' } });
    expect(seen).toContainEqual({ key: 'workspace.design.starters', values: { tab: 'Recent' } });
    expect(seen).toContainEqual({ key: 'workspace.design.changeModelLabel', values: { model: 'Claude Opus' } });
  });

  it('localizes shared chat chrome and date formatting', () => {
    const markup = renderToStaticMarkup(
      createElement(AssistantSharedChatPage, {
        localization,
        loading: false,
        messages: [],
        sharedChat: {
          id: 'share',
          conversationId: 'chat',
          createdAt: '2026-06-28',
          title: 'Shared title',
          updatedAt: '2026-06-29',
          url: '#',
        },
        onNewChat: () => undefined,
        onOpenOriginal: () => undefined,
      }),
    );

    expect(markup).toContain('aria-label="Localized shared chat"');
    expect(markup).toContain('aria-label="Localized metadata"');
    expect(markup).toContain('New localized chat');
    expect(markup).toContain('Open localized original');
    expect(markup).toContain('Shared date:2026-06-28');
  });

  it('renders share dialog relative URLs during SSR without window access', () => {
    const markup = renderToStaticMarkup(createElement(AssistantUiTextProvider, null, createElement(ShareDialog, {
      state: {
        status: 'complete',
        sharedChat: { id: 'share', conversationId: 'chat', createdAt: '', title: 'Shared title', updatedAt: '', url: 'share/chat' },
      },
      onClose: () => undefined,
      onRevoke: () => undefined,
    })));

    expect(markup).toContain('/share/chat');
    expect(markup).not.toContain('undefined/share/chat');
  });
});

describe('AssistantWorkspace SSR status contract', () => {
  it('lets explicit status win and avoids loading aria-busy for degraded workspaces', () => {
    const markup = renderWorkspace({
      isWorkspaceLoading: true,
      workspaceError: 'Legacy error should not render.',
      workspaceStatus: {
        level: 'degraded',
        title: 'Workspace data is partially delayed.',
        description: 'You can keep working.',
      },
    });

    expect(markup).toContain('Workspace data is partially delayed.');
    expect(markup).toContain('You can keep working.');
    expect(markup).not.toContain('Legacy error should not render.');
    expect(mainTag(markup)).not.toContain('aria-busy="true"');
  });

  it('maps legacy loading and error fields through the public workspace shell', () => {
    const loadingMarkup = renderWorkspace({ isWorkspaceLoading: true });
    const errorMarkup = renderWorkspace({ workspaceError: 'Cached workspace data is still available.' });

    expect(mainTag(loadingMarkup)).toContain('aria-busy="true"');
    expect(loadingMarkup).toContain('Loading workspace...');
    expect(errorMarkup).toContain('Cached workspace data is still available.');
    expect(mainTag(errorMarkup)).not.toContain('aria-busy="true"');
  });

  it('uses shell localization for workspace chrome and status fallback text', () => {
    const markup = renderWorkspace({
      isWorkspaceLoading: true,
      localization: {
        dir: 'rtl',
        locale: 'ar',
        labels: {
          workspace: {
            openSidebar: 'Open localized sidebar',
            statusLoading: 'Localized workspace loading',
          },
        },
      },
      sidebarOpen: false,
    });

    expect(markup).toContain('dir="rtl"');
    expect(markup).toContain('lang="ar"');
    expect(markup).toContain('Localized workspace loading');
  });

  it('renders localized busy fallback while settings dialog chunk loads', () => {
    const seen: Array<{ key: string; values?: Record<string, string | number> }> = [];
    const props = makeWorkspaceProps({
      localization: {
        translate: (key, fallback, values) => {
          seen.push({ key, values });
          return key === 'settings.loading' ? 'Localized settings loading' : fallback;
        },
      },
    });
    props.settings.settingsModalOpen = true;

    const markup = renderToStaticMarkup(createElement(AssistantWorkspace, props));

    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('Localized settings loading');
    expect(seen).toContainEqual({ key: 'settings.loading', values: { label: 'Settings' } });
  });
});

function renderWorkspaceStatus(props: WorkspaceStatusProps) {
  return renderToStaticMarkup(createElement(WorkspaceStatus, props));
}

function renderWorkspace(shell: Partial<AssistantWorkspaceGroupedProps['shell']>) {
  return renderToStaticMarkup(createElement(AssistantWorkspace, makeWorkspaceProps(shell)));
}

function makeSettingsDialogProps(overrides: Partial<ComponentProps<typeof SettingsDialog>> = {}) {
  const workspace = makeWorkspaceProps();
  return {
    accountSessions: workspace.settings.accountSessions,
    activeSection: 'general',
    connectors: workspace.directory.connectors,
    localization: undefined,
    models: workspace.chat.models,
    plugins: workspace.directory.plugins,
    settings: workspace.settings.settings,
    skills: workspace.directory.skills,
    onClose: () => undefined,
    onCustomizeBrowse: () => undefined,
    onDataExport: workspace.settings.onSettingsDataExport,
    onSave: workspace.settings.onSettingsSave,
    onSectionChange: workspace.settings.onSettingsSectionChange,
    onSettingsAction: workspace.settings.onSettingsAction,
    ...overrides,
  } satisfies ComponentProps<typeof SettingsDialog>;
}

function mainTag(markup: string) {
  return markup.match(/<main[^>]*>/)?.[0] ?? '';
}

function makeWorkspaceProps(shell: Partial<AssistantWorkspaceGroupedProps['shell']> = {}): AssistantWorkspaceGroupedProps {
  const noop = () => undefined;
  return {
    shell: {
      capabilities: { artifacts: true, attachments: true, code: true, connectors: true, design: true, sharedChats: true, skills: true, streaming: true, webSearch: true },
      isWorkspaceLoading: false,
      onRouteChange: noop,
      onRouteItemSelectionChange: noop,
      onRouteSelectionArchive: noop,
      onRouteSelectionClear: noop,
      onRouteSelectionDelete: noop,
      onRouteSelectionRestore: noop,
      onRouteSelectionSelectAll: noop,
      onSearchChange: noop,
      onSidebarOpenChange: noop,
      route: 'projects',
      searchQuery: '',
      selectedRouteItemIds: [],
      sidebarOpen: false,
      ...shell,
    },
    chat: {
      activeMenu: null,
      archivedConversations: [],
      attachmentUploads: [],
      attachments: [],
      composerValue: '',
      conversations: [],
      isIncognito: true,
      isSending: false,
      messages: [],
      models: [],
      onAttachmentCancel: noop,
      onAttachmentCreate: noop,
      onAttachmentDownload: noop,
      onAttachmentRemove: noop,
      onAttachmentRetry: noop,
      onComposerChange: noop,
      onConversationArchive: noop,
      onConversationDelete: noop,
      onConversationMoveToProject: noop,
      onConversationRename: noop,
      onConversationRestore: noop,
      onConversationSelect: noop,
      onConversationShare: () => ({ id: 'share', conversationId: 'chat', title: 'Share', url: '#', createdAt: '', updatedAt: '' }),
      onConversationStar: noop,
      onIncognitoChange: noop,
      onMenuChange: noop,
      onMessageEdit: noop,
      onMessageFeedback: noop,
      onMessageReadAloud: noop,
      onMessageRetry: noop,
      onMessageVersionChange: noop,
      onSendMessage: noop,
      onSharedChatRevoke: () => ({ id: 'share', conversationId: 'chat', title: 'Share', url: '#', createdAt: '', updatedAt: '', revokedAt: '' }),
      onSuggestionSelect: noop,
      sharedChats: [],
    },
    projects: {
      codeBranches: [],
      codeRepositories: [],
      onProjectArchive: noop,
      onProjectCreate: noop,
      onProjectCreateOpen: noop,
      onProjectCustomConnectorOpen: noop,
      onProjectCustomConnectorSubmit: noop,
      onProjectDelete: noop,
      onProjectDirectoryBrowse: noop,
      onProjectDirectoryConnectorSyncCreate: noop,
      onProjectGitHubBrowse: noop,
      onProjectGitHubImport: noop,
      onProjectKnowledgeCreate: noop,
      onProjectKnowledgeDelete: noop,
      onProjectSelect: noop,
      onProjectSortChange: noop,
      onProjectStar: noop,
      onProjectUpdate: noop,
      projectAccess: [],
      projectConversations: [],
      projectKnowledge: [],
      projectKnowledgeStats: [],
      projectSortMode: 'Last updated',
      projectSyncSources: [],
      projects: [],
      sidebarProjects: [],
    },
    settings: {
      accountSessions: [],
      onSettingsAction: () => ({ id: 'open-settings', status: 'completed', title: 'Done' }),
      onSettingsDataExport: () => ({ id: 'export', status: 'requested', requestedAt: '' }),
      onSettingsModalChange: noop,
      onSettingsPatch: noop,
      onSettingsSave: noop,
      onSettingsSectionChange: noop,
      settings: {
        avatarColor: '#5a564f',
        colorTheme: 'buttery',
        displayName: 'Maya',
        email: 'maya@example.test',
        fullName: 'Maya Example',
        highContrastDarkThemeEnabled: false,
        motion: 'system',
        plan: 'Team',
        theme: 'light',
      } as WorkspaceSettingsSummary,
      settingsModalOpen: false,
      settingsModalSection: 'general',
    },
    artifacts: {
      artifacts: [],
      onArtifactArchive: noop,
      onArtifactCreate: noop,
      onArtifactDelete: noop,
      onArtifactDownload: noop,
      onArtifactSave: noop,
      onArtifactSelect: noop,
      onArtifactsDownload: noop,
    },
    directory: {
      connectors: [],
      customizeView: 'overview',
      onConnectorCreate: () => ({ id: 'connector', name: 'Connector', description: '', status: 'enabled' }),
      onConnectorDirectoryBrowse: noop,
      onConnectorStatusChange: noop,
      onCustomConnectorOpen: noop,
      onCustomConnectorSubmit: noop,
      onPluginCreate: () => ({ id: 'plugin', name: 'Plugin', description: '', status: 'enabled' }),
      onPluginStatusChange: noop,
      onSkillCreate: () => ({ id: 'skill', name: 'Skill', description: '', status: 'enabled' }),
      onSkillStatusChange: noop,
      plugins: [],
      skills: [],
    },
  };
}
