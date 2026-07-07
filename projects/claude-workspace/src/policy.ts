import {
  formatCanonicalContributionKey,
  type CanonicalContributionKey,
  type CompositionPolicy,
  type ContributionKind,
} from '@maya/assistant-composition';
import { claudeWorkspaceBuiltins } from './builtins.ts';

const routeOnlyHiddenCollections = [
  ['configurationSurfaces', 'configuration-surfaces'],
  ['integrationSurfaces', 'integration-surfaces'],
  ['messageRenderers', 'message-renderers'],
  ['messageAppenders', 'message-appenders'],
  ['toolRenderers', 'tool-renderers'],
  ['activityRenderers', 'activity-renderers'],
  ['fallbackSurfaces', 'fallback-surfaces'],
] as const;

export const claudeWorkspaceRouteOnlyPolicy = createClaudeWorkspaceRouteOnlyPolicy();

export function createClaudeWorkspaceRouteOnlyPolicy(): CompositionPolicy {
  return {
    policySchemaVersion: '0.1',
    operations: routeOnlyHiddenCollections.flatMap(([property, contributionKind]) =>
      claudeWorkspaceBuiltins.contributions[property].map((contribution) => ({
        id: `route-only-hide-${contributionKind}-${contribution.id}`,
        kind: 'hide',
        target: contributionKey(contributionKind, contribution.id),
      })),
    ),
  };
}

function contributionKey(contributionKind: ContributionKind, localId: string): CanonicalContributionKey {
  return formatCanonicalContributionKey({
    ownerId: claudeWorkspaceBuiltins.owner.ownerId,
    contributionKind,
    localId,
  });
}
