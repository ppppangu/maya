#!/usr/bin/env node

import fs from 'node:fs';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const distRoot = path.join(packageRoot, 'dist');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-render-budget.json');
const budgetsMs = {
  composer: 120,
  dialog: 35,
  menu: 35,
  routeList1000: 900,
  workspaceArtifactGrid1000: 1200,
  workspaceChatList1000: 1200,
  workspaceProjectList1000: 1200,
  transcript100: 700,
  transcript1000: 7000,
};
const advisoryTargetsMs = {
  composer: 40,
  dialog: 20,
  menu: 20,
  routeList1000: 350,
  workspaceArtifactGrid1000: 450,
  workspaceChatList1000: 450,
  workspaceProjectList1000: 450,
  transcript100: 220,
  transcript1000: 1800,
};

const workspaceRouteSurfaceFile = findDistFile('WorkspaceRouteSurface-', '.js');
for (const file of ['composer.js', 'dialog.js', 'menu.js', 'route-list.js', 'transcript.js', workspaceRouteSurfaceFile]) {
  if (!fs.existsSync(path.join(distRoot, file))) {
    writeAndExit({
      schemaVersion: 1,
      ok: false,
      checks: [{ name: 'render.precondition', ok: false, message: `Missing dist/${file}. Run pnpm --filter @maya/assistant-ui build first.` }],
    });
  }
}

const requireFromUiPackage = createRequire(path.join(packageRoot, 'package.json'));
const React = requireFromUiPackage('react');
const { renderToString } = requireFromUiPackage('react-dom/server');
const { Composer } = await import(pathToFileURL(path.join(distRoot, 'composer.js')).href);
const { Dialog } = await import(pathToFileURL(path.join(distRoot, 'dialog.js')).href);
const { Menu } = await import(pathToFileURL(path.join(distRoot, 'menu.js')).href);
const { RouteList } = await import(pathToFileURL(path.join(distRoot, 'route-list.js')).href);
const { Transcript } = await import(pathToFileURL(path.join(distRoot, 'transcript.js')).href);
const { RouteSurface } = await import(pathToFileURL(path.join(distRoot, workspaceRouteSurfaceFile)).href);
const e = React.createElement;
const checks = [];
const samples = {};

measure('composer', () => e(Composer, {
  ariaLabel: 'Budget composer',
  value: 'Draft a release note',
  onChange: noop,
  onSubmit: noop,
}));
measure('dialog', () => e(Dialog, {
  ariaLabel: 'Budget dialog',
  onClose: noop,
  title: 'Dialog budget',
}, e('p', null, 'Dialog body')));
measure('menu', () => e(Menu, { ariaLabel: 'Budget menu', role: 'menu' },
  e('button', { role: 'menuitem', type: 'button' }, 'Rename'),
  e('button', { role: 'menuitem', type: 'button' }, 'Archive'),
));
measure('routeList1000', () => e(RouteList, {
  ariaLabel: 'Routes',
  items: makeRouteItems(1000),
  selectedItemIds: ['route-10', 'route-20'],
  onItemSelectionChange: noop,
}));
measure('workspaceChatList1000', () => e(RouteSurface, makeRouteSurfaceProps({
  conversations: makeRouteItems(1000),
  route: 'chats',
  selectedRouteItemIds: ['route-10', 'route-20'],
})));
measure('workspaceProjectList1000', () => e(RouteSurface, makeRouteSurfaceProps({
  projects: makeRouteItems(1000).map((item) => ({ ...item, kind: 'project' })),
  route: 'projects',
})));
measure('workspaceArtifactGrid1000', () => e(RouteSurface, makeRouteSurfaceProps({
  activeArtifactId: null,
  artifacts: makeRouteItems(1000).map((item) => ({ ...item, kind: 'document', content: `Artifact ${item.id}` })),
  route: 'artifacts',
  selectedRouteItemIds: ['route-10', 'route-20'],
})));
measure('transcript100', () => e(Transcript, {
  messages: makeMessages(100),
  readOnly: true,
}));
measure('transcript1000', () => e(Transcript, {
  messages: makeMessages(1000),
  readOnly: true,
}));

writeAndExit({
  schemaVersion: 1,
  ok: checks.every((item) => item.ok),
  advisoryTargetsMs,
  budgetsMs,
  samples,
  checks,
});

function measure(name, factory) {
  renderToString(factory());
  const durations = [];
  let html = '';
  for (let index = 0; index < 3; index += 1) {
    const startedAt = performance.now();
    html = renderToString(factory());
    durations.push(performance.now() - startedAt);
  }
  durations.sort((left, right) => left - right);
  const durationMs = durations[1];
  samples[name] = {
    advisoryTargetMs: advisoryTargetsMs[name],
    durationMs: Number(durationMs.toFixed(2)),
    runsMs: durations.map((duration) => Number(duration.toFixed(2))),
    htmlBytes: Buffer.byteLength(html),
  };
  checks.push({
    name: `render.${name}.under-budget`,
    ok: durationMs <= budgetsMs[name],
    durationMs: Number(durationMs.toFixed(2)),
    budgetMs: budgetsMs[name],
  });
}

function makeRouteItems(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `route-${index}`,
    meta: `${index}m ago`,
    subtitle: index % 2 ? 'Project conversation' : 'Direct conversation',
    title: `Conversation ${index}`,
  }));
}

function makeMessages(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `message-${index}`,
    role: index % 2 ? 'assistant' : 'user',
    content: index % 10 === 0 ? `| Field | Value |\n| --- | --- |\n| Row | ${index} |` : `Message ${index} content for render budget.`,
    status: 'complete',
  }));
}

function noop() {}

function makeRouteSurfaceProps(overrides) {
  const settings = {
    artifactsEnabled: true,
    browserExtensionDefaultPolicy: 'ask',
    chatSearchEnabled: true,
    claudeCodeAppearance: 'dark',
    codeFontFamily: 'monospace',
    colorTheme: 'buttery',
    dataRetentionDays: 30,
    dataTrainingEnabled: false,
    highContrastDarkThemeEnabled: false,
    language: 'en',
    plan: 'Team',
    researchEnabled: false,
    selectedModel: 'model',
    style: 'default',
    theme: 'system',
    timezone: 'UTC',
    toolsLoadWhenNeeded: true,
    webSearchEnabled: true,
  };

  return {
    activeMenu: null,
    activeArtifactId: null,
    activeProjectId: null,
    archivedConversations: [],
    artifacts: [],
    composerValue: '',
    connectors: [],
    conversations: [],
    customizeView: 'overview',
    isSending: false,
    models: [{ id: 'model', label: 'Model', shortLabel: 'Model' }],
    plugins: [],
    projectAccess: [],
    projectConversations: [],
    projectDirectoryCardsBySection: { Connectors: [], Plugins: [], Skills: [] },
    projectKnowledge: [],
    projectKnowledgeStats: [],
    projectSortMode: 'Last updated',
    projectSyncSources: [],
    projects: [],
    route: 'chats',
    searchQuery: '',
    selectedRouteItemIds: [],
    settings,
    skills: [],
    onArtifactArchive: noop,
    onArtifactCreate: noop,
    onArtifactDelete: noop,
    onArtifactDownload: noop,
    onArtifactSave: noop,
    onArtifactSelect: noop,
    onArtifactsDownload: noop,
    onComposerChange: noop,
    onConnectorCreate: noop,
    onConnectorStatusChange: noop,
    onConversationArchive: noop,
    onConversationDelete: noop,
    onConversationRename: noop,
    onConversationRestore: noop,
    onConversationSelect: noop,
    onConversationShare: () => ({ id: 'share', conversationId: 'route-1', title: 'Share', url: 'https://example.test', createdAt: '', updatedAt: '' }),
    onConversationStar: noop,
    onMenuChange: noop,
    onPluginCreate: noop,
    onPluginStatusChange: noop,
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
    onRouteChange: noop,
    onRouteItemSelectionChange: noop,
    onRouteSelectionArchive: noop,
    onRouteSelectionClear: noop,
    onRouteSelectionDelete: noop,
    onRouteSelectionRestore: noop,
    onRouteSelectionSelectAll: noop,
    onSearchChange: noop,
    onSendMessage: noop,
    onSettingsModalChange: noop,
    onSettingsPatch: noop,
    onSkillCreate: noop,
    onSkillStatusChange: noop,
    ...overrides,
  };
}

function findDistFile(prefix, suffix) {
  if (!fs.existsSync(distRoot)) return `${prefix}missing${suffix}`;
  const file = fs.readdirSync(distRoot).find((entry) => entry.startsWith(prefix) && entry.endsWith(suffix));
  if (!file) return `${prefix}missing${suffix}`;
  return file;
}

function writeAndExit(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}
