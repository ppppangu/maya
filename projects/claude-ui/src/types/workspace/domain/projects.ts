export type WorkspaceProjectSortMode = 'Last updated' | 'Date created';
export type WorkspaceProjectDirectorySection = 'Skills' | 'Connectors' | 'Plugins';
export type WorkspaceProjectSyncSourceType =
  | 'gdrive'
  | 'github'
  | 'mcpres'
  | 'slack'
  | 'sfdc'
  | 'gmail'
  | 'gcal'
  | 'asana'
  | 'canvas'
  | 'outlin'
  | 'fiddlehead'
  | 'cuttlefish';

export interface WorkspaceProjectDirectoryCard {
  title: string;
  provider: string;
  detail: string;
  category?: string;
  prompt?: string;
  triggerExamples?: string[];
  scopes?: string[];
  directoryUrl?: string;
}

export type WorkspaceProjectDirectoryCardsBySection = Record<WorkspaceProjectDirectorySection, WorkspaceProjectDirectoryCard[]>;

export interface WorkspaceCodeRepository {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  defaultBranch: string;
  provider: string;
  private: boolean;
}

export interface WorkspaceCodeBranch {
  name: string;
  sha?: string;
  protected?: boolean;
  default?: boolean;
}

export interface WorkspaceProjectKnowledge {
  id: string;
  projectId: string;
  title: string;
  sourceType: 'text' | 'file' | 'connector';
  mimeType?: string;
  size: number;
  preview?: string;
  contentDigest?: string;
  updatedAt: string;
}

export interface WorkspaceProjectKnowledgeStats {
  projectId: string;
  knowledgeSize: number;
  maxKnowledgeSize: number;
  projectKnowledgeSearchThreshold: number;
  useProjectKnowledgeSearch: boolean;
}

export interface WorkspaceProjectSyncSource {
  id: string;
  type: WorkspaceProjectSyncSourceType;
  title: string;
  status: string;
  statusExtra?: string | null;
  sizeBytes: number | null;
  updatedAt: string;
}

export type WorkspaceProjectAccessEntityKind = 'user' | 'group' | 'organization' | 'workspace' | 'unknown';

export interface WorkspaceProjectAccessEntity {
  id: string;
  label: string;
  kind: WorkspaceProjectAccessEntityKind;
  description?: string;
  role?: string;
}

export interface WorkspaceProjectAccess {
  projectId: string;
  accounts: Array<{
    account: {
      id: string;
      fullName: string;
      displayName?: string;
      emailAddress?: string;
    };
    role: 'none' | 'user' | 'view' | string;
    createdAt: string;
    updatedAt: string;
  }>;
  permissions: string[];
  roleAssignments: WorkspaceProjectAccessEntity[];
  grantableShareGroups: WorkspaceProjectAccessEntity[];
}
