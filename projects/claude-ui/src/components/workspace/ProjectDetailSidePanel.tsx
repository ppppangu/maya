import {
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckSquare,
  FileText,
  Github,
  Link2,
  Mail,
  MessageCircle,
  Palette,
  Paperclip,
  Plus,
  Puzzle,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceProjectAccess,
  WorkspaceProjectKnowledge,
  WorkspaceProjectSyncSource,
} from '../../types/workspace/domain/index';
import { initialsForName } from '../settings/labels';
import { formatBytes } from './formatters';
import { projectAccessAccountName, projectAccessRoleLabel } from './ProjectAccessDialog';
import { projectSyncSourceMeta, projectSyncSourceTitle } from './projectKnowledge';
import { runAsyncAction } from '../primitives/interaction';
import type { ProjectSyncSourceType } from './viewMetadata';

export type ProjectDetailSidePanelProps = {
  canEditProjectKnowledge: boolean;
  canEditProjectSettings: boolean;
  instructionText: string;
  projectAccessAccounts: WorkspaceProjectAccess['accounts'];
  projectAccessMemberCount: number;
  projectKnowledgeItems: WorkspaceProjectKnowledge[];
  projectSyncSourceItems: WorkspaceProjectSyncSource[];
  showProjectAccessSection: boolean;
  onChooseProjectFiles: () => void;
  onEditInstructions: () => void;
  onManageAccess: () => void;
  onProjectKnowledgeDelete: (knowledgeId: string) => MaybePromise<void>;
};

export function ProjectDetailSidePanel({
  canEditProjectKnowledge,
  canEditProjectSettings,
  instructionText,
  projectAccessAccounts,
  projectAccessMemberCount,
  projectKnowledgeItems,
  projectSyncSourceItems,
  showProjectAccessSection,
  onChooseProjectFiles,
  onEditInstructions,
  onManageAccess,
  onProjectKnowledgeDelete,
}: ProjectDetailSidePanelProps) {
  return (
    <aside className="aui-project-side-panel" aria-label="Project context">
      <section className="aui-project-side-section" aria-label="Instructions">
        <header>
          <h3>Instructions</h3>
          <button type="button" aria-label="Edit instructions" disabled={!canEditProjectSettings} onClick={onEditInstructions}>
            <Plus size={18} />
          </button>
        </header>
        <p>{instructionText}</p>
      </section>

      <section className="aui-project-side-section" aria-label="Files">
        <header>
          <h3>Files</h3>
          <button type="button" aria-label="Add files" disabled={!canEditProjectKnowledge} onClick={onChooseProjectFiles}>
            <Plus size={18} />
          </button>
        </header>
        {projectKnowledgeItems.length ? (
          <div className="aui-project-knowledge-list" aria-label="Project files">
            {projectKnowledgeItems.slice(0, 6).map((item) => (
              <article key={item.id}>
                {item.sourceType === 'text' ? <FileText size={15} /> : item.sourceType === 'connector' ? <Link2 size={15} /> : <Paperclip size={15} />}
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.preview ?? `${formatBytes(item.size)} saved`}</small>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${item.title}`}
                  disabled={!canEditProjectKnowledge}
                  onClick={() => {
                    if (canEditProjectKnowledge) runAsyncAction(() => onProjectKnowledgeDelete(item.id));
                  }}
                >
                  <X size={14} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p className="aui-project-side-empty">Add PDFs, documents, or other text to reference in this project.</p>
        )}
      </section>

      {projectSyncSourceItems.length ? (
        <section className="aui-project-side-section" aria-label="Sources">
          <header>
            <h3>Sources</h3>
            <span>{projectSyncSourceItems.length}</span>
          </header>
          <div className="aui-project-sync-list" aria-label="Project sync sources">
            {projectSyncSourceItems.slice(0, 6).map((source) => {
              const SourceIcon = projectSyncSourceIconFor(source.type);
              return (
                <article key={source.id}>
                  <SourceIcon size={15} aria-hidden="true" />
                  <span>
                    <strong>{projectSyncSourceTitle(source)}</strong>
                    <small>{projectSyncSourceMeta(source)}</small>
                  </span>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
      {showProjectAccessSection ? (
        <section className="aui-project-side-section" aria-label="Access">
          <header>
            <h3>Access</h3>
            <button type="button" aria-label="Manage access" onClick={onManageAccess}>
              <Plus size={18} />
            </button>
          </header>
          {projectAccessMemberCount ? (
            <div className="aui-project-access-list" aria-label="Project members">
              {projectAccessAccounts.slice(0, 4).map((entry) => (
                <article key={entry.account.id}>
                  <span className="aui-project-access-avatar" aria-hidden="true">
                    {initialsForName(projectAccessAccountName(entry))}
                  </span>
                  <span>
                    <strong>{projectAccessAccountName(entry)}</strong>
                    <small>{projectAccessRoleLabel(entry.role)}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="aui-project-side-empty">Only people added to this project appear here.</p>
          )}
        </section>
      ) : null}
    </aside>
  );
}

function projectSyncSourceIconFor(type: ProjectSyncSourceType): LucideIcon {
  switch (type) {
    case 'github':
      return Github;
    case 'gdrive':
      return FileText;
    case 'outlin':
      return BookOpen;
    case 'sfdc':
      return Briefcase;
    case 'gmail':
      return Mail;
    case 'gcal':
      return CalendarDays;
    case 'slack':
      return MessageCircle;
    case 'asana':
      return CheckSquare;
    case 'canvas':
      return Palette;
    case 'fiddlehead':
      return Sparkles;
    case 'cuttlefish':
      return Puzzle;
    case 'mcpres':
      return Link2;
  }
  return Link2;
}
