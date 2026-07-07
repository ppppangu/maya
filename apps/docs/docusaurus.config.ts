import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import { themes as prismThemes } from 'prism-react-renderer';

const config: Config = {
  title: 'Maya Docs',
  tagline: 'Developer documentation for the Maya assistant workspace platform.',
  favicon: 'img/favicon.svg',

  url: 'https://docs.mayadev.cloud',
  baseUrl: '/',
  trailingSlash: false,

  organizationName: 'ppppangu',
  projectName: 'maya',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',
  markdown: {
    format: 'mdx',
    hooks: {
      onBrokenMarkdownLinks: 'throw',
      onBrokenMarkdownImages: 'throw',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: '.generated/docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          editUrl: undefined,
          showLastUpdateAuthor: false,
          showLastUpdateTime: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/maya-docs-social-card.svg',
    navbar: {
      title: 'Maya Docs',
      logo: {
        alt: 'Maya Docs',
        src: 'img/favicon.svg',
      },
      items: [
        { to: '/', label: 'Start', position: 'left' },
        { to: '/components', label: 'Components', position: 'left' },
        { to: '/patterns', label: 'Patterns', position: 'left' },
        { to: '/tokens', label: 'Tokens', position: 'left' },
        { to: '/packages', label: 'Packages', position: 'left' },
        { to: '/reference/api', label: 'Reference', position: 'left' },
        { type: 'search', position: 'right' },
        {
          href: 'https://storybook.mayadev.cloud',
          label: 'Storybook',
          position: 'right',
        },
        {
          href: 'https://github.com/ppppangu/maya',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'Start',
          items: [
            { label: 'Overview', to: '/' },
            { label: '10-minute guide', to: '/guides/workspace-composition-10-minute-developer-happy-path' },
            { label: 'Components', to: '/components' },
            { label: 'Patterns', to: '/patterns' },
            { label: 'Tokens', to: '/tokens' },
          ],
        },
        {
          title: 'Packages',
          items: [
            { label: 'Choose a package', to: '/packages' },
            { label: 'Assistant UI', to: '/packages/assistant-ui' },
            { label: 'Assistant Composition', to: '/packages/assistant-composition' },
            { label: 'Claude Workspace', to: '/packages/claude-workspace' },
          ],
        },
        {
          title: 'Reference',
          items: [
            { label: 'API reference', to: '/reference/api' },
            { label: 'Component states', to: '/reference/component-states' },
            { label: 'Storybook', href: 'https://storybook.mayadev.cloud' },
            { label: 'GitHub', href: 'https://github.com/ppppangu/maya' },
          ],
        },
      ],
      copyright: `Copyright (c) ${new Date().getFullYear()} Maya.`,
    },
    prism: {
      theme: prismThemes.oneLight,
      darkTheme: prismThemes.oneDark,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
