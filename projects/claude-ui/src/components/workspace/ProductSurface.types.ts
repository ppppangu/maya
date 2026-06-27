import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import type { WorkspaceRoute } from '../../workspaceRoutes';

export type ProductSurfaceProps = Pick<
  AssistantWorkspaceViewModel,
  | 'activeConversationId'
  | 'activeMenu'
  | 'codeBranches'
  | 'codeRepositories'
  | 'composerValue'
  | 'isSending'
  | 'messages'
  | 'models'
  | 'settings'
  | 'onComposerChange'
  | 'onMenuChange'
  | 'onRouteChange'
  | 'onSendMessage'
  | 'onSettingsPatch'
> & {
  route: Extract<WorkspaceRoute, 'code' | 'design'>;
};
