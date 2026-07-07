import type { BuiltinContributionSet, CompositionPolicy, RenderHandle } from '@maya/assistant-composition';

export const claudeWorkspaceBuiltinOwner = {
  ownerKind: 'builtin',
  ownerId: 'builtin-claude-workspace',
  packageId: '@maya/claude-workspace',
} as const satisfies BuiltinContributionSet['owner'];

export const claudeWorkspaceDefaultPolicy = {
  policySchemaVersion: '0.1',
  operations: [],
} as const satisfies CompositionPolicy;

export const claudeWorkspaceBuiltins = {
  owner: claudeWorkspaceBuiltinOwner,
  contributions: {
    routes: [
      {
        id: 'new',
        path: '/new',
        label: 'New chat',
        metadata: { sidebarSection: 'primary', iconGlyph: 'E001', pathMatchers: ['/new', '/settings'], workspaceChromeRole: 'new-chat' },
        renderHandle: handle('route', 'claude.route.new-chat'),
      },
      {
        id: 'chats',
        path: '/recents',
        label: 'Chats',
        metadata: { sidebarSection: 'primary', iconGlyph: 'E039', pathMatchers: ['/recents', '/chats', '/chat/'] },
        renderHandle: handle('route', 'claude.route.chats'),
      },
      {
        id: 'projects',
        path: '/projects',
        label: 'Projects',
        metadata: { sidebarSection: 'primary', iconGlyph: 'E0C9', pathMatchers: ['/projects', '/project/'] },
        renderHandle: handle('route', 'claude.route.projects'),
      },
      {
        id: 'artifacts',
        path: '/artifacts',
        label: 'Artifacts',
        metadata: { requiredCapability: 'artifacts', sidebarSection: 'primary', iconGlyph: 'E017', pathMatchers: ['/artifacts'] },
        renderHandle: handle('route', 'claude.route.artifacts'),
      },
      {
        id: 'customize',
        path: '/customize',
        label: 'Customize',
        metadata: { sidebarSection: 'primary', iconGlyph: 'E100', pathMatchers: ['/customize'] },
        renderHandle: handle('route', 'claude.route.customize'),
      },
      {
        id: 'code',
        path: '/code',
        label: 'Code',
        metadata: { requiredCapability: 'code', sidebarSection: 'product', iconGlyph: 'E048', pathMatchers: ['/code'] },
        renderHandle: handle('route', 'claude.route.code'),
      },
      {
        id: 'design',
        path: '/design',
        label: 'Design',
        metadata: { requiredCapability: 'design', sidebarSection: 'product', iconGlyph: 'E0B8', pathMatchers: ['/design'] },
        renderHandle: handle('route', 'claude.route.design'),
      },
    ],
    sidebarItems: [
      { id: 'new', label: 'New chat', section: 'primary', routeKey: 'builtin-claude-workspace:routes/new' },
      { id: 'chats', label: 'Chats', section: 'primary', routeKey: 'builtin-claude-workspace:routes/chats' },
      { id: 'projects', label: 'Projects', section: 'primary', routeKey: 'builtin-claude-workspace:routes/projects' },
      {
        id: 'artifacts',
        label: 'Artifacts',
        section: 'primary',
        routeKey: 'builtin-claude-workspace:routes/artifacts',
        metadata: { requiredCapability: 'artifacts' },
      },
      { id: 'customize', label: 'Customize', section: 'primary', routeKey: 'builtin-claude-workspace:routes/customize' },
      {
        id: 'code',
        label: 'Code',
        section: 'product',
        routeKey: 'builtin-claude-workspace:routes/code',
        metadata: { requiredCapability: 'code' },
      },
      {
        id: 'design',
        label: 'Design',
        section: 'product',
        routeKey: 'builtin-claude-workspace:routes/design',
        metadata: { requiredCapability: 'design' },
      },
    ],
    configurationSurfaces: [
      settingsSurface('settings.general', 'General', 'settings.general', 'general', 'claude.settings.general'),
      settingsSurface('settings.account', 'Account', 'settings.account', 'account', 'claude.settings.account'),
      settingsSurface('settings.privacy', 'Privacy', 'settings.privacy', 'data-privacy-controls', 'claude.settings.privacy'),
      settingsSurface('settings.billing', 'Billing', 'settings.billing', 'billing', 'claude.settings.billing'),
      settingsSurface('settings.usage', 'Usage', 'settings.usage', 'usage', 'claude.settings.usage'),
      settingsSurface('settings.capabilities', 'Capabilities', 'settings.capabilities', 'capabilities', 'claude.settings.capabilities'),
      settingsSurface('settings.skills', 'Skills', 'settings.skills', 'customize-skills', 'claude.settings.skills'),
      settingsSurface('settings.connectors', 'Connectors', 'settings.connectors', 'customize-connectors', 'claude.settings.connectors'),
      settingsSurface('settings.plugins', 'Plugins', 'settings.plugins', 'customize-plugins', 'claude.settings.plugins'),
      settingsSurface('settings.developer', 'Developer', 'settings.developer', 'claude-code', 'claude.settings.developer'),
      settingsSurface('settings.experience', 'Experience', 'settings.experience', 'browser-extension', 'claude.settings.experience'),
    ],
    integrationSurfaces: [
      {
        id: 'customize.overview',
        label: 'Plugins',
        purpose: 'customize.overview',
        metadata: { href: '/customize' },
        renderHandle: handle('integration-surface', 'claude.customize.overview'),
      },
      {
        id: 'customize.skills',
        label: 'Skills',
        purpose: 'customize.skills',
        metadata: { href: '/customize/skills' },
        renderHandle: handle('integration-surface', 'claude.customize.skills'),
      },
      {
        id: 'customize.connectors',
        label: 'Connectors',
        purpose: 'customize.connectors',
        metadata: { href: '/customize/connectors' },
        renderHandle: handle('integration-surface', 'claude.customize.connectors'),
      },
      cardSurface('customize.connect-apps-card', 'Connect apps', 'customize.card.connect-apps', 'claude.customize.connect-apps-card'),
      cardSurface('customize.create-skills-card', 'Create skills', 'customize.card.create-skills', 'claude.customize.create-skills-card'),
      cardSurface('customize.browse-plugins-card', 'Browse plugins', 'customize.card.browse-plugins', 'claude.customize.browse-plugins-card'),
      cardSurface('customize.personal-plugins', 'Personal plugins', 'customize.personal-plugins', 'claude.customize.personal-plugins'),
      cardSurface('directory.catalog', 'Directory catalog', 'directory.catalog', 'claude.directory.catalog'),
      cardSurface('directory.custom-connector', 'Custom connector', 'directory.custom-connector', 'claude.directory.custom-connector'),
    ],
    messageRenderers: [
      {
        id: 'assistant-error',
        label: 'Assistant error',
        claim: 'message:assistant-error',
        renderHandle: handle('message-renderer', 'claude.message.assistant-error'),
      },
    ],
    messageAppenders: [
      { id: 'user-attachments', targetMessageType: 'user', position: 'after', renderHandle: handle('message-appender', 'claude.message.user-attachments') },
      { id: 'user-actions', targetMessageType: 'user', position: 'after', renderHandle: handle('message-appender', 'claude.message.user-actions') },
      {
        id: 'assistant-protocol-stack',
        targetMessageType: 'assistant',
        position: 'after',
        renderHandle: handle('message-appender', 'claude.message.protocol-stack'),
      },
      { id: 'assistant-artifacts', targetMessageType: 'assistant', position: 'after', renderHandle: handle('message-appender', 'claude.message.artifacts') },
      {
        id: 'assistant-version-controls',
        targetMessageType: 'assistant',
        position: 'after',
        renderHandle: handle('message-appender', 'claude.message.version-controls'),
      },
      { id: 'assistant-actions', targetMessageType: 'assistant', position: 'after', renderHandle: handle('message-appender', 'claude.message.actions') },
    ],
    toolRenderers: [
      {
        id: 'web-search',
        label: 'Web search',
        claim: 'tool:web_search',
        renderHandle: handle('tool-renderer', 'claude.tool.web-search'),
      },
      {
        id: 'project-knowledge-search',
        label: 'Project knowledge search',
        claim: 'tool:project_knowledge_search',
        renderHandle: handle('tool-renderer', 'claude.tool.project-knowledge-search'),
      },
    ],
    activityRenderers: [
      {
        id: 'tool',
        label: 'Tool activity',
        claim: 'activity:tool',
        renderHandle: handle('activity-renderer', 'claude.activity.tool-card'),
      },
      {
        id: 'agent',
        label: 'Agent activity',
        claim: 'activity:agent',
        renderHandle: handle('activity-renderer', 'claude.activity.agent-card'),
      },
      {
        id: 'workspace-status',
        label: 'Workspace status',
        claim: 'activity:workspace.status',
        renderHandle: handle('activity-renderer', 'claude.activity.workspace-status'),
      },
    ],
    fallbackSurfaces: [
      { id: 'read-only', label: 'Read-only', status: 'readOnly', renderHandle: handle('fallback-surface', 'claude.fallback.read-only') },
      {
        id: 'needs-configuration',
        label: 'Needs configuration',
        status: 'needsConfiguration',
        renderHandle: handle('fallback-surface', 'claude.fallback.needs-configuration'),
      },
      { id: 'unauthorized', label: 'Unauthorized', status: 'unauthorized', renderHandle: handle('fallback-surface', 'claude.fallback.unauthorized') },
      { id: 'disabled', label: 'Disabled', status: 'disabled', renderHandle: handle('fallback-surface', 'claude.fallback.disabled') },
      { id: 'error', label: 'Error', status: 'error', renderHandle: handle('fallback-surface', 'claude.fallback.error') },
    ],
  },
} as const satisfies BuiltinContributionSet;

function settingsSurface(id: string, label: string, purpose: string, settingsHash: string, handleId: string) {
  return { id, label, purpose, metadata: { settingsHash }, renderHandle: handle('configuration-surface', handleId) };
}

function cardSurface(id: string, label: string, purpose: string, handleId: string) {
  return { id, label, purpose, renderHandle: handle('integration-surface', handleId) };
}

function handle(kind: string, id: string): RenderHandle {
  return { renderHandleVersion: '0.1', kind, id };
}
