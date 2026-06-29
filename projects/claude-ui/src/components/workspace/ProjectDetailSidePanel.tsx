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
import { useAssistantUiText } from '../localizationContext';
import { initialsForName } from '../settings/labels';
import { localizedProjectAccessRoleLabel, projectAccessAccountName } from './ProjectAccessDialog';
import { localizedProjectSyncSourceMeta, projectSyncSourceTitle } from './projectKnowledge';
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
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.projects.detail.${key}`, fallback);

  return (
    <aside className="aui-project-side-panel" aria-label={text.workspace.projectContext}>
      <section className="aui-project-side-section" data-project-side-section="instructions" aria-label={t('instructions.label', 'Instructions')}>
        <header>
          <h3>{t('instructions.heading', 'Instructions')}</h3>
          <button type="button" aria-label={t('instructions.edit', 'Edit instructions')} disabled={!canEditProjectSettings} onClick={onEditInstructions}>
            <Plus size={18} />
          </button>
        </header>
        <p>{instructionText}</p>
      </section>

      <section className="aui-project-side-section" data-project-side-section="files" aria-label={t('files.label', 'Files')}>
        <header>
          <h3>{t('files.heading', 'Files')}</h3>
          <button type="button" aria-label={text.workspace.addFiles} disabled={!canEditProjectKnowledge} onClick={onChooseProjectFiles}>
            <Plus size={18} />
          </button>
        </header>
        {projectKnowledgeItems.length ? (
          <div className="aui-project-knowledge-list" aria-label={t('files.projectFiles', 'Project files')}>
            {projectKnowledgeItems.slice(0, 6).map((item) => (
              <article key={item.id}>
                {item.sourceType === 'text' ? <FileText size={15} /> : item.sourceType === 'connector' ? <Link2 size={15} /> : <Paperclip size={15} />}
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.preview ?? text.workspace.projectFileSavedSize(text.formatBytes(item.size))}</small>
                </span>
                <button
                  type="button"
                  aria-label={text.workspace.removeAttachment(item.title)}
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
          <p className="aui-project-side-empty">{t('files.empty', 'Add PDFs, documents, or other text to reference in this project.')}</p>
        )}
      </section>

      {projectSyncSourceItems.length ? (
        <section className="aui-project-side-section" data-project-side-section="sources" aria-label={t('sources.label', 'Sources')}>
          <header>
            <h3>{t('sources.heading', 'Sources')}</h3>
            <span>{projectSyncSourceItems.length}</span>
          </header>
          <div className="aui-project-sync-list" aria-label={t('sources.syncSources', 'Project sync sources')}>
            {projectSyncSourceItems.slice(0, 6).map((source) => {
              const SourceIcon = projectSyncSourceIconFor(source.type);
              return (
                <article key={source.id}>
                  <SourceIcon size={15} aria-hidden="true" />
                  <span>
                    <strong>{projectSyncSourceTitle(source)}</strong>
                    <small>{localizedProjectSyncSourceMeta(source, text)}</small>
                  </span>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
      {showProjectAccessSection ? (
        <section className="aui-project-side-section" data-project-side-section="access" aria-label={t('access.label', 'Access')}>
          <header>
            <h3>{t('access.heading', 'Access')}</h3>
            <button type="button" aria-label={t('access.manage', 'Manage access')} onClick={onManageAccess}>
              <Plus size={18} />
            </button>
          </header>
          {projectAccessMemberCount ? (
            <div className="aui-project-access-list" aria-label={t('access.members', 'Project members')}>
              {projectAccessAccounts.slice(0, 4).map((entry) => (
                <article key={entry.account.id}>
                  <span className="aui-project-access-avatar" aria-hidden="true">
                    {initialsForName(projectAccessAccountName(entry))}
                  </span>
                  <span>
                    <strong>{projectAccessAccountName(entry)}</strong>
                    <small>{localizedProjectAccessRoleLabel(entry.role, text)}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="aui-project-side-empty">{t('access.empty', 'Only people added to this project appear here.')}</p>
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
