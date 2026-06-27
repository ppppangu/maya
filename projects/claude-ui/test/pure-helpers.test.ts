import { describe, expect, it } from 'vitest';
import { matchesTextQuery, normalizeDirectoryMatchText } from '../src/components/directory/search';
import { attachmentEncodingLabel as messageAttachmentEncodingLabel, formatBytes as formatMessageBytes, formatShortDate as formatMessageShortDate } from '../src/components/message/messageFormatters';
import { parseMessageMarkdown } from '../src/components/message/messageMarkdownParser';
import {
  nextAvatarColor,
  settingBrowserExtensionDefaultPolicy,
  settingClaudeCodeAppearance,
  settingsSummaryEqual,
  settingVoiceSpeed,
  settingVoiceStyle,
} from '../src/components/settings/draft';
import { settingsSearchItems } from '../src/components/settings/metadata';
import { settingsSearchMatches } from '../src/components/settings/helpers';
import { attachmentEncodingLabel as workspaceAttachmentEncodingLabel, formatBytes as formatWorkspaceBytes, formatShortDate as formatWorkspaceShortDate } from '../src/components/workspace/formatters';
import { clampPercent, firstUserMessageTitle, projectKnowledgeStatus, uploadStatusText } from '../src/components/workspace/newChatSurfaceModel';
import type { WorkspaceSettingsSummary } from '../src/types/workspace/domain';

describe('markdown parser', () => {
  it('splits paragraphs, tables, and fenced code blocks without mixing block types', () => {
    const blocks = parseMessageMarkdown([
      'Intro paragraph',
      '',
      '| Name | Value |',
      '| --- | ---: |',
      '| API | stable |',
      '',
      '```ts',
      'export const ok = true;',
      '```',
    ].join('\n'));

    expect(blocks).toEqual([
      { type: 'paragraph', text: 'Intro paragraph' },
      { type: 'table', headers: ['Name', 'Value'], rows: [['API', 'stable']] },
      { type: 'code', language: 'ts', code: 'export const ok = true;' },
    ]);
  });
});

describe('settings helpers', () => {
  it('compares the full settings summary and detects array changes', () => {
    const left = makeSettingsSummary();
    const right = makeSettingsSummary();
    const changed = makeSettingsSummary({ codeExecutionAllowedDomains: ['api.example.test', 'docs.example.test'] });

    expect(settingsSummaryEqual(left, right)).toBe(true);
    expect(settingsSummaryEqual(left, changed)).toBe(false);
  });

  it('normalizes bounded settings values instead of leaking arbitrary strings', () => {
    expect(nextAvatarColor('#5a564f')).toBe('#7c5f46');
    expect(nextAvatarColor('#not-in-palette')).toBe('#5a564f');
    expect(settingVoiceStyle('direct')).toBe('direct');
    expect(settingVoiceStyle('mystery')).toBe('buttery');
    expect(settingVoiceSpeed('faster')).toBe('faster');
    expect(settingVoiceSpeed('warp')).toBe('normal');
    expect(settingClaudeCodeAppearance('dark')).toBe('dark');
    expect(settingClaudeCodeAppearance('sepia')).toBe('light');
    expect(settingBrowserExtensionDefaultPolicy('allow')).toBe('allow');
    expect(settingBrowserExtensionDefaultPolicy('prompt')).toBe('ask');
  });

  it('matches search metadata against section labels, details, and keywords', () => {
    const memoryItem = settingsSearchItems.find((item) => item.title === 'Memory preferences');
    expect(memoryItem).toBeDefined();
    expect(memoryItem ? settingsSearchMatches(memoryItem, 'privacy') : false).toBe(true);
    expect(memoryItem ? settingsSearchMatches(memoryItem, 'personalization') : false).toBe(true);
    expect(memoryItem ? settingsSearchMatches(memoryItem, '') : true).toBe(false);
  });
});

describe('directory and workspace helpers', () => {
  it('normalizes directory search input and treats blank search as match-all', () => {
    expect(normalizeDirectoryMatchText('  GitHub   Connector  ')).toBe('github connector');
    expect(matchesTextQuery('', 'anything')).toBe(true);
    expect(matchesTextQuery('drive', 'Google Drive', 'Docs')).toBe(true);
    expect(matchesTextQuery('slack', 'Google Drive', 'Docs')).toBe(false);
  });

  it('formats upload, message, and attachment display values predictably', () => {
    expect(clampPercent(-10)).toBe(0);
    expect(clampPercent(33.6)).toBe(34);
    expect(clampPercent(140)).toBe(100);
    expect(uploadStatusText({ id: 'u1', name: 'log.txt', progress: 27, status: 'uploading' })).toBe('Uploading 27%');
    expect(uploadStatusText({ id: 'u2', name: 'log.txt', progress: 0, status: 'error', error: 'Too large' })).toBe('Too large');
    expect(firstUserMessageTitle([{ id: 'm1', role: 'assistant', content: 'hello' }])).toBe('New chat');
    expect(firstUserMessageTitle([{ id: 'm2', role: 'user', content: 'x'.repeat(60) }])).toHaveLength(48);
    expect(projectKnowledgeStatus(0)).toBe('Project instructions available');
    expect(projectKnowledgeStatus(2)).toBe('2 project knowledge sources available');
  });

  it('keeps public display formatter behavior stable', () => {
    expect(formatMessageBytes(Number.NaN)).toBe('0 B');
    expect(formatMessageBytes(1536)).toBe('1.5 KB');
    expect(formatMessageShortDate('not-a-date')).toBe('not-a-date');
    expect(messageAttachmentEncodingLabel('base64')).toBe('Binary');
    expect(messageAttachmentEncodingLabel(undefined)).toBe('Attachment');

    expect(formatWorkspaceBytes(1536)).toBe('2 KB');
    expect(formatWorkspaceShortDate('not-a-date')).toBe('now');
    expect(workspaceAttachmentEncodingLabel('metadata')).toBe('Metadata');
  });
});

function makeSettingsSummary(overrides: Partial<WorkspaceSettingsSummary> = {}): WorkspaceSettingsSummary {
  return {
    aiPoweredArtifactsEnabled: true,
    artifactsEnabled: true,
    autofixPullRequestsEnabled: false,
    avatarColor: '#5a564f',
    browserExtensionDefaultPolicy: 'ask',
    chatFont: 'anthropic-serif',
    chatSearchEnabled: true,
    claudeCodeAppearance: 'dark',
    classifySessionStatesEnabled: false,
    codeEmailNotifications: false,
    codeExecutionAllowedDomains: ['api.example.test'],
    codeFontFamily: 'monospace',
    codeNotifications: false,
    codePermissionNotifications: false,
    colorTheme: 'buttery',
    connectorSearchEnabled: true,
    createPullRequestsAutomatically: false,
    dataRetentionDays: 30,
    dataTrainingEnabled: false,
    density: 'normal',
    dispatchNotifications: false,
    displayName: 'Maya',
    effort: 'default',
    email: 'maya@example.test',
    flaggedMessageModelSwitching: false,
    fullName: 'Maya Example',
    highContrastDarkThemeEnabled: false,
    inlineVisualizationsEnabled: true,
    language: 'en',
    locationMetadataEnabled: false,
    memoryEnabled: true,
    motion: 'system',
    notificationsEnabled: true,
    packageManagersOnly: false,
    plan: 'Team',
    preferredName: 'Maya',
    researchEnabled: true,
    responseCompletionNotifications: false,
    selectedModel: 'claude-story',
    skillCustomizationEnabled: true,
    spokenLanguage: 'en',
    style: 'concise',
    theme: 'system',
    timezone: 'UTC',
    toolsLoadWhenNeeded: true,
    voiceSpeed: 'normal',
    voiceStyle: 'calm',
    webSearchEnabled: true,
    workDescription: 'Testing component-library stories',
    ...overrides,
  };
}
