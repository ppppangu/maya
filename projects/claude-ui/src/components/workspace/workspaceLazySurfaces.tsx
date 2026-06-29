import { lazy } from 'react';
import type {
  WorkspaceListItem,
  WorkspaceProjectDirectoryCardsBySection,
} from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';

export const lazyWorkspaceSurfaces = {
  NewChatSurface: lazy(() => import('./NewChatSurface').then((module) => ({ default: module.NewChatSurface }))),
  ProductSurface: lazy(() => import('./ProductSurface').then((module) => ({ default: module.ProductSurface }))),
  ConnectorsSurface: lazy(() => import('./ConnectorsSurface').then((module) => ({ default: module.ConnectorsSurface }))),
  SkillsSurface: lazy(() => import('./SkillsSurface').then((module) => ({ default: module.SkillsSurface }))),
  RouteSurface: lazy(() => import('./WorkspaceRouteSurface').then((module) => ({ default: module.RouteSurface }))),
};

export const lazyWorkspaceDialogs = {
  SettingsDialog: lazy(() => import('../settings/SettingsDialog').then((module) => ({ default: module.SettingsDialog }))),
  ShareDialog: lazy(() => import('../share/ShareDialog').then((module) => ({ default: module.ShareDialog }))),
};

export const emptyWorkspaceListItems: WorkspaceListItem[] = [];
export const emptyProjectDirectoryCardsBySection: WorkspaceProjectDirectoryCardsBySection = {
  Skills: [],
  Connectors: [],
  Plugins: [],
};

export function WorkspaceSurfaceFallback({ label }: { label?: string } = {}) {
  const text = useAssistantUiText();
  return (
    <section className="aui-route-surface" role="status" aria-live="polite" aria-busy="true">
      {label ?? text.workspace.statusLoading}
    </section>
  );
}
