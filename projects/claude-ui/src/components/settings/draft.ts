import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { assistantUiAvatarThemeValues } from '../../tokens/internalAvatar';

const workspaceSettingsSummaryKeys = [
  'displayName',
  'fullName',
  'email',
  'plan',
  'selectedModel',
  'effort',
  'dataTrainingEnabled',
  'dataRetentionDays',
  'artifactsEnabled',
  'webSearchEnabled',
  'researchEnabled',
  'chatSearchEnabled',
  'connectorSearchEnabled',
  'timezone',
  'language',
  'style',
  'theme',
  'colorTheme',
  'density',
  'motion',
  'avatarColor',
  'locationMetadataEnabled',
  'browserExtensionDefaultPolicy',
  'classifySessionStatesEnabled',
  'claudeCodeAppearance',
  'codeFontFamily',
  'toolsLoadWhenNeeded',
  'preferredName',
  'workDescription',
  'spokenLanguage',
  'voiceStyle',
  'voiceSpeed',
  'chatFont',
  'memoryEnabled',
  'aiPoweredArtifactsEnabled',
  'inlineVisualizationsEnabled',
  'flaggedMessageModelSwitching',
  'skillCustomizationEnabled',
  'notificationsEnabled',
  'codeNotifications',
  'codePermissionNotifications',
  'codeEmailNotifications',
  'dispatchNotifications',
  'responseCompletionNotifications',
  'createPullRequestsAutomatically',
  'autofixPullRequestsEnabled',
  'packageManagersOnly',
  'highContrastDarkThemeEnabled',
  'codeExecutionAllowedDomains',
] as const;

const workspaceSettingsSummaryKeysExhaustive: Record<
  Exclude<keyof WorkspaceSettingsSummary, (typeof workspaceSettingsSummaryKeys)[number]>,
  never
> = {};
void workspaceSettingsSummaryKeysExhaustive;

export function settingsSummaryEqual(left: WorkspaceSettingsSummary, right: WorkspaceSettingsSummary) {
  for (const key of workspaceSettingsSummaryKeys) {
    const leftValue = left[key];
    const rightValue = right[key];

    if (Array.isArray(leftValue) || Array.isArray(rightValue)) {
      if (!Array.isArray(leftValue) || !Array.isArray(rightValue)) return false;
      if (leftValue.length !== rightValue.length) return false;
      if (leftValue.some((value, index) => value !== rightValue[index])) return false;
      continue;
    }

    if (leftValue !== rightValue) return false;
  }

  return true;
}

const settingsAvatarColors: readonly string[] = assistantUiAvatarThemeValues.palette;

export function nextAvatarColor(currentColor: string) {
  const currentIndex = settingsAvatarColors.indexOf(currentColor);
  return settingsAvatarColors[(currentIndex + 1 + settingsAvatarColors.length) % settingsAvatarColors.length];
}

export function settingVoiceStyle(value: string): WorkspaceSettingsSummary['voiceStyle'] {
  if (value === 'calm' || value === 'direct') return value;
  return 'buttery';
}

export function settingVoiceSpeed(value: string): WorkspaceSettingsSummary['voiceSpeed'] {
  if (value === 'faster' || value === 'slower') return value;
  return 'normal';
}

export function settingClaudeCodeAppearance(value: string): WorkspaceSettingsSummary['claudeCodeAppearance'] {
  return value === 'dark' ? 'dark' : 'light';
}

export function settingBrowserExtensionDefaultPolicy(value: string): WorkspaceSettingsSummary['browserExtensionDefaultPolicy'] {
  if (value === 'allow' || value === 'deny') return value;
  return 'ask';
}
