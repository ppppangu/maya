import type { WorkspaceProjectKnowledge, WorkspaceSettingsSummary } from './domain/index';

export interface WorkspaceProjectCreateInput {
  name?: string;
  description?: string;
  instructions?: string;
}

export type WorkspaceProjectUpdateInput = WorkspaceProjectCreateInput;

export interface WorkspaceProjectKnowledgeCreateInput {
  title?: string;
  sourceType?: WorkspaceProjectKnowledge['sourceType'];
  mimeType?: string;
  size?: number;
  contentText?: string;
  contentBase64?: string;
}

export interface WorkspaceConnectorCreateInput {
  name: string;
  provider: string;
  category: string;
  description: string;
  scopes: string[];
}

export interface WorkspaceProjectCustomConnectorCreateInput {
  name: string;
  url: string;
  oauthClientId?: string;
  oauthClientSecret?: string;
}

export interface WorkspaceProjectDirectoryConnectorCreateInput {
  title: string;
  provider: string;
  detail: string;
  category?: string;
  scopes?: string[];
}

export interface WorkspaceSkillCreateInput {
  name: string;
  description: string;
  category: string;
  prompt: string;
  triggerExamples: string[];
}

export interface WorkspacePluginCreateInput {
  name: string;
  description: string;
  category: string;
  provider: string;
  prompt: string;
  triggerExamples: string[];
  directoryUrl?: string;
}

export interface WorkspaceArtifactUpdateInput {
  title: string;
  content: string;
}

export type WorkspaceSettingsUpdateInput = Partial<WorkspaceSettingsSummary>;
