import type { WorkspaceSettingsSection } from '../../types/workspace/domain/index';

export type SettingsNavigationSection = {
  id: WorkspaceSettingsSection;
  officialKey: WorkspaceSettingsSection;
  label: string;
};

export type SettingsCustomizeLink = {
  href: string;
  label: string;
  officialKey: Extract<WorkspaceSettingsSection, 'skills' | 'connectors' | 'plugins'>;
  section: Extract<WorkspaceSettingsSection, 'skills' | 'connectors' | 'plugins'>;
  view: 'overview' | 'skills' | 'connectors';
};

export type SettingsSearchItem = {
  title: string;
  detail: string;
  keywords: string[];
  section: WorkspaceSettingsSection;
};

export const settingsNavigationSections: SettingsNavigationSection[] = [
  { id: 'general', officialKey: 'general', label: 'General' },
  { id: 'account', officialKey: 'account', label: 'Account' },
  { id: 'privacy', officialKey: 'privacy', label: 'Privacy' },
  { id: 'billing', officialKey: 'billing', label: 'Billing' },
  { id: 'usage', officialKey: 'usage', label: 'Usage' },
  { id: 'capabilities', officialKey: 'capabilities', label: 'Capabilities' },
  { id: 'developer', officialKey: 'developer', label: 'Claude Code' },
  { id: 'experience', officialKey: 'experience', label: 'Claude in Chrome' },
];

export const settingsCustomizeLinks: SettingsCustomizeLink[] = [
  { href: '/customize/skills', label: 'Skills', officialKey: 'skills', section: 'skills', view: 'skills' },
  { href: '/customize/connectors', label: 'Connectors', officialKey: 'connectors', section: 'connectors', view: 'connectors' },
  { href: '/customize', label: 'Plugins', officialKey: 'plugins', section: 'plugins', view: 'overview' },
];

export const settingsSectionLabels: Record<WorkspaceSettingsSection, string> = {
  general: 'General',
  account: 'Account',
  privacy: 'Privacy',
  billing: 'Billing',
  usage: 'Usage',
  capabilities: 'Capabilities',
  skills: 'Skills',
  connectors: 'Connectors',
  plugins: 'Plugins',
  developer: 'Claude Code',
  experience: 'Claude in Chrome',
};

export const settingsSearchItems: SettingsSearchItem[] = [
  { title: 'Full name', detail: 'Profile', keywords: ['name', 'profile'], section: 'general' },
  { title: 'Email', detail: 'Profile', keywords: ['email', 'account email', 'identity'], section: 'general' },
  { title: 'Display name', detail: 'Profile', keywords: ['preferred name', 'nickname', 'call you'], section: 'general' },
  { title: 'Work description', detail: 'Profile', keywords: ['work', 'role', 'student', 'researcher', 'developer'], section: 'general' },
  { title: 'Instructions for Claude', detail: 'Profile', keywords: ['custom instructions', 'style', 'memory'], section: 'general' },
  { title: 'Anthropic Serif', detail: 'Preferences', keywords: ['chat font', 'serif', 'font'], section: 'general' },
  { title: 'Spoken language', detail: 'Voice', keywords: ['spoken language', 'voice'], section: 'general' },
  { title: 'Voice style', detail: 'Voice', keywords: ['voice style', 'voice'], section: 'general' },
  { title: 'Voice speed', detail: 'Voice', keywords: ['voice speed', 'voice'], section: 'general' },
  { title: 'Log out of all devices', detail: 'Account', keywords: ['logout', 'session', 'devices'], section: 'account' },
  { title: 'Log out', detail: 'Account', keywords: ['logout', 'current device'], section: 'account' },
  { title: 'Delete account', detail: 'Account', keywords: ['delete', 'remove account'], section: 'account' },
  { title: 'Organization ID', detail: 'Account', keywords: ['org', 'organization', 'copy'], section: 'account' },
  { title: 'Active sessions', detail: 'Account', keywords: ['chrome', 'backend', 'current session'], section: 'account' },
  { title: 'How we protect your data', detail: 'Privacy Center and Privacy Policy', keywords: ['privacy center', 'privacy policy', 'data protection'], section: 'privacy' },
  { title: 'How we use your data', detail: 'Transparent data practices', keywords: ['data use', 'privacy policy'], section: 'privacy' },
  { title: 'Location metadata', detail: 'Preferences', keywords: ['location', 'city', 'region'], section: 'privacy' },
  { title: 'Help improve our AI models', detail: 'Preferences', keywords: ['training', 'model improvement', 'data training'], section: 'privacy' },
  { title: 'Export data', detail: 'Your data', keywords: ['download', 'export', 'privacy-safe copy'], section: 'privacy' },
  { title: 'Shared chats', detail: 'Your data', keywords: ['share', 'shared links'], section: 'privacy' },
  { title: 'Memory preferences', detail: 'Your data', keywords: ['memory', 'personalization'], section: 'privacy' },
  { title: 'Search and reference chats', detail: 'Memory', keywords: ['memory', 'chat search', 'reference chats'], section: 'capabilities' },
  { title: 'Start import', detail: 'Memory', keywords: ['memory import', 'import'], section: 'capabilities' },
  { title: 'Load tools when needed', detail: 'General', keywords: ['tools', 'auto load'], section: 'capabilities' },
  { title: 'Connector search', detail: 'General', keywords: ['connectors', 'search'], section: 'capabilities' },
  { title: 'Switch models when a message is flagged', detail: 'General', keywords: ['model switch', 'flagged message'], section: 'capabilities' },
  { title: 'Artifacts', detail: 'Visuals', keywords: ['artifacts', 'visuals'], section: 'capabilities' },
  { title: 'AI-powered artifacts', detail: 'Visuals', keywords: ['ai artifacts', 'visuals'], section: 'capabilities' },
  { title: 'Inline visualizations', detail: 'Visuals', keywords: ['inline visualizations', 'charts'], section: 'capabilities' },
  { title: 'Package managers only', detail: 'Code execution and file creation', keywords: ['package managers', 'code execution'], section: 'capabilities' },
  { title: 'Allowed domain input', detail: 'Code execution and file creation', keywords: ['allowed domain', 'domain input'], section: 'capabilities' },
  { title: 'Adjust plan', detail: 'Billing', keywords: ['plan', 'billing', 'subscription'], section: 'billing' },
  { title: 'Subscribed via Android app', detail: 'Billing', keywords: ['android', 'subscription', 'billing'], section: 'billing' },
  { title: 'Plan usage limits', detail: 'Usage', keywords: ['usage', 'limits', 'plan'], section: 'usage' },
  { title: 'Weekly limits', detail: 'Usage', keywords: ['weekly', 'usage', 'limits'], section: 'usage' },
  { title: 'Usage credits', detail: 'Usage', keywords: ['credits', 'usage'], section: 'usage' },
  { title: 'Skills', detail: 'Skills', keywords: ['skills', 'create skill'], section: 'skills' },
  { title: 'Connectors', detail: 'Connectors', keywords: ['github', 'integration', 'browse connectors'], section: 'connectors' },
  { title: 'Plugins', detail: 'Plugins', keywords: ['plugins', 'directory', 'browse plugins'], section: 'plugins' },
  { title: 'Classify session states', detail: 'General', keywords: ['code', 'session states'], section: 'developer' },
  { title: 'Claude Light', detail: 'Code appearance', keywords: ['code', 'appearance', 'light'], section: 'developer' },
  { title: 'Claude Dark', detail: 'Code appearance', keywords: ['code', 'appearance', 'dark'], section: 'developer' },
  { title: 'Code font family', detail: 'Code appearance', keywords: ['font', 'code'], section: 'developer' },
  { title: 'High-contrast dark theme', detail: 'Appearance', keywords: ['contrast', 'dark theme'], section: 'developer' },
  { title: 'Create pull requests automatically', detail: 'Pull requests', keywords: ['pull requests'], section: 'developer' },
  { title: 'Autofix pull requests', detail: 'Pull requests', keywords: ['autofix', 'pull requests'], section: 'developer' },
  { title: 'Delete', detail: 'Authorization tokens', keywords: ['token', 'delete'], section: 'developer' },
  { title: 'Manage', detail: 'Claude Code (CLI, Desktop, IDE)', keywords: ['cli', 'desktop', 'ide'], section: 'developer' },
  { title: 'Select default policy', detail: 'Site permissions', keywords: ['chrome', 'site permissions', 'default policy'], section: 'experience' },
];
