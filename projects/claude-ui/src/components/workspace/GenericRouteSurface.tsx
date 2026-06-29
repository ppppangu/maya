import { Plus, Search } from 'lucide-react';
import { useMemo } from 'react';
import { workspaceHrefForCustomizeView, type WorkspaceCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceListItem,
  WorkspaceModel,
  WorkspaceSettingsSection,
  WorkspaceSettingsSummary,
  WorkspaceSharedChat,
} from '../../types/workspace/domain/index';
import type { WorkspaceArtifactUpdateInput, WorkspaceProjectCreateInput } from '../../types/workspace/inputs';
import { browserExtensionDefaultPolicyLabel } from '../settings/labels';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import { ArtifactPreviewPanel } from './ArtifactPreviewPanel';
import { useProgressiveListItems } from './progressiveList';
import { RouteBulkToolbar } from './RouteBulkToolbar';
import { RouteCard } from './RouteCard';

export function GenericRouteSurface({
  activeArtifactId,
  artifacts,
  conversations,
  customizeView,
  models,
  projects,
  route,
  searchQuery,
  selectedRouteItemIds,
  settings,
  onArtifactCreate,
  onArtifactSelect,
  onArtifactSave,
  onArtifactDownload,
  onArtifactsDownload,
  onArtifactArchive,
  onArtifactDelete,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationSelect,
  onProjectCreate,
  onRouteChange,
  onSearchChange,
  onSettingsModalChange,
  onRouteItemSelectionChange,
  onRouteSelectionArchive,
  onRouteSelectionClear,
  onRouteSelectionDelete,
  onRouteSelectionSelectAll,
}: {
  activeArtifactId: string | null;
  artifacts: WorkspaceListItem[];
  conversations: WorkspaceListItem[];
  customizeView: WorkspaceCustomizeView;
  models: WorkspaceModel[];
  projects: WorkspaceListItem[];
  route: WorkspaceRoute;
  searchQuery: string;
  selectedRouteItemIds: string[];
  settings: WorkspaceSettingsSummary;
  onArtifactCreate: () => MaybePromise<void>;
  onArtifactSelect: (artifactId: string | null) => void;
  onArtifactSave: (artifactId: string, input: WorkspaceArtifactUpdateInput) => MaybePromise<void>;
  onArtifactDownload: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload: (artifactIds: string[]) => MaybePromise<void>;
  onArtifactArchive: (artifactId: string) => MaybePromise<void>;
  onArtifactDelete: (artifactId: string) => MaybePromise<void>;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationSelect: (conversationId: string) => void;
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSearchChange: (value: string) => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
  onRouteItemSelectionChange: (itemId: string, selected: boolean) => void;
  onRouteSelectionArchive: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionClear: () => void;
  onRouteSelectionDelete: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionSelectAll: (itemIds: string[]) => void;
}) {
  const text = useAssistantUiText();
  const selectedRouteItemIdSet = useMemo(() => new Set(selectedRouteItemIds), [selectedRouteItemIds]);
  const config = routeConfig(route, text);
  const items = useMemo(
    () => routeItems(route, conversations, projects, artifacts, settings, models, customizeView),
    [artifacts, conversations, customizeView, models, projects, route, settings],
  );
  const activeArtifact = route === 'artifacts' ? artifacts.find((artifact) => artifact.id === activeArtifactId) : undefined;
  const supportsSelection = route === 'artifacts';
  const {
    hasMore,
    hiddenCount,
    nextCount,
    showMore,
    visibleItems,
  } = useProgressiveListItems(items, {
    initialCount: route === 'artifacts' ? 24 : 80,
    increment: route === 'artifacts' ? 48 : 80,
    resetKey: `${route}:${searchQuery}:${items.length}`,
  });
  const visibleItemIds = supportsSelection ? visibleItems.map((item) => item.id) : [];
  const visibleSelectedCount = visibleItemIds.filter((itemId) => selectedRouteItemIdSet.has(itemId)).length;

  return (
    <section className="aui-route-surface" aria-label={config.title}>
      <div className="aui-route-header">
        <div>
          <p>{config.eyebrow}</p>
          <h1>{config.title}</h1>
        </div>
        <button
          type="button"
          onClick={() => handleRouteAction(route, onRouteChange, onProjectCreate, onArtifactCreate, onSettingsModalChange)}
        >
          <Plus size={17} />
          {config.action}
        </button>
      </div>
      {route === 'artifacts' ? (
        <label className="aui-route-search">
          <Search size={17} />
          <input
            data-aui-shortcut="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={text.workspace.searchRoute(config.title)}
          />
        </label>
      ) : null}
      {supportsSelection && items.length ? (
        <RouteBulkToolbar
          route={route}
          selectedCount={selectedRouteItemIds.length}
          visibleItemIds={visibleItemIds}
          visibleSelectedCount={visibleSelectedCount}
          onArchive={() => onRouteSelectionArchive(route, selectedRouteItemIds)}
          onClear={onRouteSelectionClear}
          onDelete={() => onRouteSelectionDelete(route, selectedRouteItemIds)}
          onDownload={() => onArtifactsDownload(selectedRouteItemIds)}
          onSelectAll={() => onRouteSelectionSelectAll(visibleItemIds)}
        />
      ) : null}
      <div className={`aui-route-content ${activeArtifact ? 'has-preview' : ''}`}>
        <div className="aui-route-grid">
          {visibleItems.map((item) => (
            <RouteCard
              key={item.id}
              item={item}
              route={route}
              selected={selectedRouteItemIdSet.has(item.id)}
              onArtifactArchive={onArtifactArchive}
              onArtifactDelete={onArtifactDelete}
              onArtifactDownload={onArtifactDownload}
              onArtifactSelect={onArtifactSelect}
              onConversationArchive={onConversationArchive}
              onConversationDelete={onConversationDelete}
              onConversationRename={onConversationRename}
              onConversationShare={onConversationShare}
              onConversationSelect={onConversationSelect}
              onRouteChange={onRouteChange}
              onSelectionChange={onRouteItemSelectionChange}
              onSettingsModalChange={onSettingsModalChange}
            />
          ))}
        </div>
        {hasMore ? (
          <button className="aui-list-show-more" type="button" onClick={showMore}>
            {text.workspace.showMoreItems(nextCount || hiddenCount)}
          </button>
        ) : null}
        {activeArtifact ? (
          <ArtifactPreviewPanel
            item={activeArtifact}
            onClose={() => onArtifactSelect(null)}
            onDownload={onArtifactDownload}
            onSave={onArtifactSave}
          />
        ) : null}
      </div>
    </section>
  );
}

function routeConfig(route: WorkspaceRoute, text: ReturnType<typeof useAssistantUiText>) {
  const map = {
    chats: {
      title: text.workspace.routeChats,
      eyebrow: text.workspace.routeHistoryEyebrow,
      action: text.workspace.routeNewChat,
    },
    projects: {
      title: text.workspace.routeProjects,
      eyebrow: text.workspace.routeProjectsEyebrow,
      action: text.workspace.newProject,
    },
    artifacts: {
      title: text.workspace.routeArtifacts,
      eyebrow: text.workspace.routeArtifactsEyebrow,
      action: text.workspace.createArtifact,
    },
    customize: {
      title: text.workspace.routeCustomize,
      eyebrow: text.workspace.routeCustomizeEyebrow,
      action: text.workspace.update,
    },
    code: {
      title: text.workspace.routeCode,
      eyebrow: text.workspace.routeProductsEyebrow,
      action: text.workspace.newSession,
    },
    design: {
      title: text.workspace.routeDesign,
      eyebrow: text.workspace.routeProductsEyebrow,
      action: text.workspace.newCanvas,
    },
    new: {
      title: text.workspace.routeNewChat,
      eyebrow: text.workspace.routeComposerEyebrow,
      action: text.workspace.start,
    },
  } satisfies Record<WorkspaceRoute, { title: string; eyebrow: string; action: string }>;

  return map[route];
}

function routeItems(
  route: WorkspaceRoute,
  conversations: WorkspaceListItem[],
  projects: WorkspaceListItem[],
  artifacts: WorkspaceListItem[],
  settings: WorkspaceSettingsSummary,
  models: WorkspaceModel[],
  customizeView: WorkspaceCustomizeView,
) {
  if (route === 'chats') return conversations;
  if (route === 'projects') return projects;
  if (route === 'artifacts') return artifacts;
  if (route === 'customize') {
    return [
      {
        id: 'settings-general',
        title: 'General',
        subtitle: `${settings.style} · ${settings.language}`,
        meta: `${settings.plan} · ${settings.timezone}`,
        kind: 'project',
        settingsSection: 'general',
      },
      {
        id: 'settings-account',
        title: 'Account',
        subtitle: 'Active sessions · Organization ID',
        meta: settings.plan,
        kind: 'document',
        settingsSection: 'account',
      },
      {
        id: 'settings-web-search',
        title: 'Capabilities',
        subtitle: `${settings.chatSearchEnabled ? 'Chat search on' : 'Chat search off'} · ${settings.toolsLoadWhenNeeded ? 'Tools load when needed' : 'Manual tools'}`,
        meta: settings.artifactsEnabled ? 'Artifacts on' : 'Artifacts off',
        kind: 'canvas',
        settingsSection: 'capabilities',
      },
      {
        id: 'settings-privacy',
        title: 'Privacy',
        subtitle: `${settings.dataTrainingEnabled ? 'Training allowed' : 'Training disabled'} · ${settings.dataRetentionDays} day retention`,
        meta: settings.locationMetadataEnabled ? 'Location metadata on' : 'Location metadata off',
        kind: 'document',
        settingsSection: 'privacy',
      },
      {
        id: 'customize-connectors',
        title: 'Connectors',
        subtitle: 'Browse, connect, and manage web integrations',
        meta: customizeView === 'connectors' ? 'Open' : workspaceHrefForCustomizeView('connectors'),
        kind: 'canvas',
        customizeView: 'connectors',
      },
      {
        id: 'settings-experience',
        title: 'Claude in Chrome',
        subtitle: `Default policy: ${browserExtensionDefaultPolicyLabel(settings.browserExtensionDefaultPolicy)}`,
        meta: 'Site permissions',
        kind: 'project',
        settingsSection: 'experience',
      },
      {
        id: 'settings-developer',
        title: 'Claude Code',
        subtitle: `Claude ${settings.claudeCodeAppearance === 'dark' ? 'Dark' : 'Light'} · ${settings.codeFontFamily}`,
        meta: settings.classifySessionStatesEnabled ? 'Classify session states' : 'Session classification off',
        kind: 'code',
        settingsSection: 'developer',
      },
    ] satisfies WorkspaceListItem[];
  }

  return [];
}

function handleRouteAction(
  route: WorkspaceRoute,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>,
  onArtifactCreate: () => MaybePromise<void>,
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void,
) {
  if (route === 'chats') {
    onRouteChange('new');
    return;
  }

  if (route === 'projects') {
    runAsyncAction(() => onProjectCreate());
    return;
  }

  if (route === 'artifacts') {
    runAsyncAction(onArtifactCreate);
    return;
  }

  if (route === 'customize') {
    onSettingsModalChange(true);
  }
}
