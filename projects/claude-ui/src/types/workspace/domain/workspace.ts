import type { WorkspaceCustomizeView } from '../../routes';
import type { SettingsModel } from '../../components/settings-dialog';
import type { WorkspaceArtifactVersion } from './chat';
import type { WorkspaceSettingsSection } from './settings';

export interface WorkspaceCapabilities {
  streaming: boolean;
  attachments: boolean;
  artifacts: boolean;
  webSearch: boolean;
  connectors: boolean;
  skills: boolean;
  sharedChats: boolean;
  code: boolean;
  design: boolean;
}

export interface WorkspaceListItem {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
  content?: string;
  kind?: 'conversation' | 'project' | 'document' | 'code' | 'canvas';
  conversationId?: string;
  updatedAt?: string;
  projectName?: string;
  projectId?: string;
  starred?: boolean;
  sharedLinkId?: string;
  sharedUrl?: string;
  sharedAt?: string;
  settingsSection?: WorkspaceSettingsSection;
  customizeView?: WorkspaceCustomizeView;
  archived?: boolean;
  artifactVersions?: WorkspaceArtifactVersion[];
  activeArtifactVersionIndex?: number;
}

export type WorkspaceModel = SettingsModel;
