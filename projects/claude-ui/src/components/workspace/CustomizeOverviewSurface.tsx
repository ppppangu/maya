import { ArrowLeft, Github, Link2, Plus, Search, Sparkles, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { workspaceHrefForCustomizeView, type WorkspaceCustomizeView, type WorkspaceRoute } from '../../workspaceRoutes';
import type { MaybePromise } from '../../types/shared';
import type {
  WorkspaceConnector,
  WorkspacePlugin,
  WorkspaceProjectDirectoryCardsBySection,
  WorkspaceProjectDirectorySection,
  WorkspaceSkill,
} from '../../types/workspace/domain/index';
import type {
  WorkspaceConnectorCreateInput,
  WorkspacePluginCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceSkillCreateInput,
} from '../../types/workspace/inputs';
import { ProjectCustomConnectorDialog } from '../directory/ProjectCustomConnectorDialog';
import { ProjectDirectoryDialog } from '../directory/ProjectDirectoryDialog';
import { connectorStatusLabel as statusLabel, skillStatusLabel } from '../settings/labels';
import { runAsyncAction, useModalDialog } from '../primitives/interaction';
import { handleCustomizeLinkClick } from './navigation';
import { CustomizePersonalPluginsPanel } from './CustomizePersonalPluginsPanel';

type IconComponent = LucideIcon;
type ProjectDirectorySection = WorkspaceProjectDirectorySection;

export function CustomizeOverviewSurface({
  activeView,
  projectDirectoryCardsBySection,
  connectors,
  plugins,
  skills,
  onConnectorCreate,
  onConnectorStatusChange,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  activeView: WorkspaceCustomizeView;
  projectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection;
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const openPluginsDirectory = () => setDirectoryDialogOpen(true);

  return (
    <section className="aui-customize-workspace" aria-label="Customize">
      <aside className="aui-customize-panel" aria-label="Customize">
        <header>
          <button type="button" aria-label="Back" onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>Customize</strong>
        </header>
        <nav aria-label="Customize sections">
          <a
            aria-current={activeView === 'skills' ? 'page' : undefined}
            href={workspaceHrefForCustomizeView('skills')}
            onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}
          >
            <Sparkles size={18} />
            <span>Skills</span>
          </a>
          <a
            aria-current={activeView === 'connectors' ? 'page' : undefined}
            href={workspaceHrefForCustomizeView('connectors')}
            onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}
          >
            <Link2 size={18} />
            <span>Connectors</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <main className="aui-customize-overview" aria-label="Customize overview">
        <button type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          <span>
            <strong>Connect your apps</strong>
            <small>Let Claude read and write to the tools you already use.</small>
          </span>
        </button>
        <button type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('skills'))}>
          <span>
            <strong>Create new skills</strong>
            <small>Teach Claude your processes, team norms, and expertise.</small>
          </span>
        </button>
        <button type="button" onClick={openPluginsDirectory}>
          <span>
            <strong>Browse plugins</strong>
            <small>Add pre-built knowledge for your field.</small>
          </span>
        </button>
      </main>
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          cardsBySection={projectDirectoryCardsBySection}
          connectors={connectors}
          initialSection="Plugins"
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
    </section>
  );
}
