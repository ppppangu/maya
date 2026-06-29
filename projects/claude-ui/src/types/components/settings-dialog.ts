import type { AssistantCustomizeView, AssistantSettingsSection, MaybePromise } from '../shared';
import type { AssistantUiColorTheme } from '../../tokens/theme';
import type { AssistantUiLocalization } from '../localization';

export type SettingsCustomizeView = AssistantCustomizeView;
export type SettingsSection = AssistantSettingsSection;
export type SettingsActionId =
  | 'logout-all-devices'
  | 'logout-current-device'
  | 'delete-account'
  | 'copy-organization-id'
  | 'shared-chats'
  | 'memory-start-import'
  | 'claude-code-token-delete'
  | 'claude-code-manage';

export interface SettingsDataExportReceipt {
  filename: string;
  exportedAt: string;
  summary: string;
}

export interface SettingsActionReceipt {
  id: string;
  action: SettingsActionId;
  title: string;
  status: 'complete' | 'attention';
  generatedAt: string;
  summary: string;
  details: string[];
  metadata?: Record<string, string | number | boolean>;
}

export interface SettingsAccountSession {
  id: string;
  title: string;
  detail: string;
  platform: string;
  kind: 'browser' | 'desktop' | 'mobile' | 'unknown';
  current: boolean;
  createdAt: string;
  expiresAt: string;
  location: string;
  lastActiveAt: string;
  action?: Extract<SettingsActionId, 'logout-current-device'>;
}

export interface SettingsSummary {
  displayName: string;
  fullName: string;
  email: string;
  plan: string;
  selectedModel: string;
  effort: 'default' | 'max';
  dataTrainingEnabled: boolean;
  dataRetentionDays: number;
  artifactsEnabled: boolean;
  webSearchEnabled: boolean;
  researchEnabled: boolean;
  chatSearchEnabled: boolean;
  connectorSearchEnabled: boolean;
  timezone: string;
  language: string;
  style: string;
  theme: 'system' | 'light' | 'dark';
  colorTheme: AssistantUiColorTheme;
  density: 'normal' | 'compact' | 'comfortable';
  motion: 'system' | 'reduced';
  avatarColor: string;
  locationMetadataEnabled: boolean;
  browserExtensionDefaultPolicy: 'ask' | 'allow' | 'deny';
  classifySessionStatesEnabled: boolean;
  claudeCodeAppearance: 'light' | 'dark';
  codeFontFamily: string;
  toolsLoadWhenNeeded: boolean;
  preferredName: string;
  workDescription: string;
  spokenLanguage: string;
  voiceStyle: 'buttery' | 'calm' | 'direct';
  voiceSpeed: 'normal' | 'faster' | 'slower';
  chatFont: 'anthropic-serif' | 'system-sans';
  memoryEnabled: boolean;
  aiPoweredArtifactsEnabled: boolean;
  inlineVisualizationsEnabled: boolean;
  flaggedMessageModelSwitching: boolean;
  skillCustomizationEnabled: boolean;
  notificationsEnabled: boolean;
  codeNotifications: boolean;
  codePermissionNotifications: boolean;
  codeEmailNotifications: boolean;
  dispatchNotifications: boolean;
  responseCompletionNotifications: boolean;
  createPullRequestsAutomatically: boolean;
  autofixPullRequestsEnabled: boolean;
  packageManagersOnly: boolean;
  highContrastDarkThemeEnabled: boolean;
  codeExecutionAllowedDomains: string[];
}

export interface SettingsConnector {
  id: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  status: 'available' | 'connected' | 'attention';
  authMode?: 'oauth' | 'apiKey';
  scopes: string[];
  detailBullets: string[];
  source?: 'mcpConnector' | 'remoteServer';
  remoteServerId?: string;
  remoteServerUrl?: string;
  updatedAt?: string;
  featured?: boolean;
}

export interface SettingsSkill {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'enabled' | 'disabled';
  prompt: string;
  triggerExamples: string[];
  updatedAt: string;
  featured?: boolean;
}

export interface SettingsPlugin {
  id: string;
  name: string;
  description: string;
  category: string;
  provider: string;
  status: 'enabled' | 'disabled';
  prompt?: string;
  triggerExamples?: string[];
  directoryUrl?: string;
  updatedAt?: string;
  featured?: boolean;
}

export interface SettingsModel {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  available?: boolean;
  disabledReason?: string;
}

export interface SettingsDialogProps {
  accountSessions: SettingsAccountSession[];
  activeSection: SettingsSection;
  connectors: SettingsConnector[];
  localization?: AssistantUiLocalization;
  plugins: SettingsPlugin[];
  settings: SettingsSummary;
  skills: SettingsSkill[];
  models: SettingsModel[];
  onClose: () => void;
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
  onDataExport: () => MaybePromise<SettingsDataExportReceipt>;
  onSettingsAction: (action: SettingsActionId) => MaybePromise<SettingsActionReceipt>;
  onSave: (settings: SettingsSummary) => MaybePromise<void>;
  onSectionChange: (section: SettingsSection) => void;
}
