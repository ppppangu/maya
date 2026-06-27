import { defineMain } from '@storybook/react-vite/node';

export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.@(ts|tsx)'],
  core: {
    builder: '@storybook/builder-vite',
  },
  docs: {
    defaultName: 'Docs',
  },
});
