import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docs: [
    {
      type: 'category',
      label: 'Start',
      collapsed: false,
      items: [
        { type: 'doc', id: 'index', label: 'Overview' },
        {
          type: 'doc',
          id: 'guides/workspace-composition-10-minute-developer-happy-path',
          label: 'Add a module in 10 minutes',
        },
        { type: 'link', href: '/components', label: 'Components' },
        { type: 'link', href: '/patterns', label: 'Patterns' },
        { type: 'link', href: '/tokens', label: 'Tokens' },
        { type: 'doc', id: 'packages/index', label: 'Choose a package' },
      ],
    },
    {
      type: 'category',
      label: 'Components',
      collapsed: true,
      items: [
        { type: 'doc', id: 'components/index', label: 'Components overview' },
        { type: 'doc', id: 'components/root', label: 'Root package' },
        { type: 'doc', id: 'components/auth', label: 'AuthEntry' },
        { type: 'doc', id: 'components/composer', label: 'Composer' },
        { type: 'doc', id: 'components/transcript', label: 'Transcript' },
        { type: 'doc', id: 'components/dialog', label: 'Dialog' },
        { type: 'doc', id: 'components/menu', label: 'Menu' },
        { type: 'doc', id: 'components/route-list', label: 'RouteList' },
        { type: 'doc', id: 'components/settings-dialog', label: 'SettingsDialog' },
        { type: 'doc', id: 'components/workspace', label: 'Workspace' },
        { type: 'doc', id: 'components/share', label: 'Shared Chat' },
      ],
    },
    {
      type: 'category',
      label: 'Patterns',
      collapsed: true,
      items: [
        { type: 'doc', id: 'patterns/index', label: 'Pattern overview' },
        { type: 'doc', id: 'components/render-runtime', label: 'Render runtime' },
        { type: 'doc', id: 'components/routes', label: 'Route helpers' },
      ],
    },
    {
      type: 'category',
      label: 'Composition',
      collapsed: true,
      items: [
        { type: 'doc', id: 'composition/index', label: 'Runtime chain' },
        { type: 'link', href: '/architecture/workspace-composition', label: 'Architecture overview' },
        { type: 'link', href: '/architecture/workspace-composition-module-authoring', label: 'Module authoring' },
        { type: 'link', href: '/architecture/workspace-composition-react-render-runtime', label: 'React render runtime' },
      ],
    },
    {
      type: 'category',
      label: 'Tokens',
      collapsed: true,
      items: [
        { type: 'doc', id: 'tokens/index', label: 'Token playground' },
        { type: 'doc', id: 'components/tokens', label: 'Token manifest' },
        { type: 'doc', id: 'components/styles-css', label: 'styles.css' },
        { type: 'doc', id: 'components/tokens-css', label: 'tokens.css' },
        { type: 'doc', id: 'components/global-css', label: 'global.css' },
        {
          type: 'category',
          label: 'Scoped CSS assets',
          collapsed: true,
          items: [
            { type: 'doc', id: 'components/auth-css', label: 'auth.css' },
            { type: 'doc', id: 'components/composer-css', label: 'composer.css' },
            { type: 'doc', id: 'components/dialog-css', label: 'dialog.css' },
            { type: 'doc', id: 'components/menu-css', label: 'menu.css' },
            { type: 'doc', id: 'components/route-list-css', label: 'route-list.css' },
            { type: 'doc', id: 'components/settings-dialog-css', label: 'settings-dialog.css' },
            { type: 'doc', id: 'components/share-css', label: 'share.css' },
            { type: 'doc', id: 'components/transcript-css', label: 'transcript.css' },
          ],
        },
        { type: 'doc', id: 'components/package-json', label: 'package.json' },
      ],
    },
    {
      type: 'category',
      label: 'Packages',
      collapsed: true,
      items: [
        {
          type: 'category',
          label: 'Public packages',
          collapsed: false,
          items: [
            { type: 'doc', id: 'packages/assistant-composition', label: 'Assistant Composition' },
            { type: 'doc', id: 'packages/assistant-ui', label: 'Assistant UI' },
            { type: 'doc', id: 'packages/assistant-protocol', label: 'Assistant Protocol' },
          ],
        },
        {
          type: 'category',
          label: 'Workspace-private packages',
          collapsed: true,
          items: [
            { type: 'doc', id: 'packages/claude-workspace', label: 'Claude Workspace' },
            { type: 'doc', id: 'packages/data-lab-module', label: 'Data Lab Module' },
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Architecture',
      collapsed: true,
      items: [
        { type: 'doc', id: 'architecture/index', label: 'Architecture Overview' },
        { type: 'doc', id: 'architecture/workspace-composition', label: 'Workspace Composition' },
        { type: 'doc', id: 'architecture/workspace-composition-module-authoring', label: 'Module Authoring' },
        {
          type: 'category',
          label: 'Focused specs',
          collapsed: true,
          items: [
            { type: 'doc', id: 'architecture/workspace-composition-kernel', label: 'Composition Kernel' },
            {
              type: 'doc',
              id: 'architecture/workspace-composition-namespace-diagnostics-versioning',
              label: 'Namespace And Diagnostics',
            },
            { type: 'doc', id: 'architecture/workspace-composition-react-render-runtime', label: 'React Render Runtime' },
            { type: 'doc', id: 'architecture/workspace-composition-security-trust', label: 'Security And Trust' },
          ],
        },
        {
          type: 'category',
          label: 'Decisions and migration',
          collapsed: true,
          items: [
            { type: 'doc', id: 'architecture/workspace-composition-decisions', label: 'Composition Decisions' },
            { type: 'doc', id: 'architecture/workspace-composition-v0-roadmap', label: 'v0 Roadmap' },
            { type: 'doc', id: 'architecture/workspace-composition-surface-migration-map', label: 'Surface Migration Map' },
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Operations & Governance',
      collapsed: true,
      items: [
        { type: 'doc', id: 'operations/index', label: 'Operations Overview' },
        { type: 'doc', id: 'operations/verification', label: 'Verification' },
        { type: 'doc', id: 'operations/release-governance', label: 'Release Governance' },
        { type: 'doc', id: 'security/supply-chain', label: 'Supply Chain' },
        {
          type: 'category',
          label: 'Maintain docs site',
          collapsed: true,
          items: [
            { type: 'doc', id: 'architecture/docs-web-ia', label: 'Information Architecture' },
            { type: 'doc', id: 'architecture/docs-web-decisions', label: 'Decision Register' },
            { type: 'doc', id: 'architecture/docs-web-source-policy', label: 'Source Policy' },
            { type: 'doc', id: 'architecture/docs-web-api-reference-runway', label: 'API Reference Runway' },
            { type: 'doc', id: 'ops/cloudflare-pages-docs', label: 'Docs Cloudflare Pages' },
            { type: 'doc', id: 'ops/cloudflare-pages-storybook', label: 'Storybook Cloudflare Pages' },
            { type: 'doc', id: 'ops/release-deploy-runbook', label: 'Release Deploy Runbook' },
            { type: 'doc', id: 'ops/secrets-and-environments', label: 'Secrets And Environments' },
            { type: 'doc', id: 'ops/smoke-checks', label: 'Smoke Checks' },
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      collapsed: true,
      items: [
        { type: 'doc', id: 'reference/api', label: 'API reference' },
        { type: 'doc', id: 'reference/component-states', label: 'Component states' },
        { type: 'doc', id: 'agent-native/capability-map', label: 'Agent-native capability map' },
        {
          type: 'link',
          label: 'Storybook live preview',
          href: 'https://storybook.mayadev.cloud',
        },
        {
          type: 'link',
          label: 'GitHub',
          href: 'https://github.com/ppppangu/maya',
        },
      ],
    },
  ],
};

export default sidebars;
