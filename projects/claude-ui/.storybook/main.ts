import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineMain } from '@storybook/react-vite/node';
import { mergeConfig } from 'vite';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const distRoot = resolve(packageRoot, 'dist');
const publicEntryAliases = [
  'auth',
  'composer',
  'dialog',
  'menu',
  'route-list',
  'render-runtime',
  'routes',
  'settings-dialog',
  'share',
  'tokens',
  'transcript',
  'workspace',
].map((entry) => ({
  find: `@maya/assistant-ui/${entry}`,
  replacement: resolve(distRoot, `${entry}.js`),
}));

export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.@(ts|tsx)'],
  core: {
    builder: '@storybook/builder-vite',
  },
  docs: {
    defaultName: 'Docs',
  },
  viteFinal: async (config) =>
    mergeConfig(config, {
      resolve: {
        alias: [
          ...publicEntryAliases,
          { find: '@maya/assistant-ui', replacement: resolve(distRoot, 'index.js') },
        ],
      },
    }),
});
