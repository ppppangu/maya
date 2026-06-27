import type { Preview } from '@storybook/react-vite';
import React from 'react';
import '../dist/global.css';
import '../dist/styles.css';
import '../dist/tokens.css';

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [
    (Story, context) => {
      const theme = String(context.globals.theme ?? 'light');
      const resolvedTheme = theme === 'system' ? 'light' : theme;
      if (context.title === 'Assistant UI/Workspace Compositions') {
        return <Story />;
      }
      return (
        <div
          className="aui-root"
          data-color-theme="buttery"
          data-high-contrast-dark={context.globals.highContrastDark ? 'true' : undefined}
          data-motion={context.globals.reducedMotion ? 'reduced' : 'system'}
          data-resolved-theme={resolvedTheme}
          data-theme={theme}
          style={{ minHeight: '100vh' }}
        >
          <Story />
        </div>
      );
    },
  ],
  globalTypes: {
    theme: {
      description: 'Assistant UI theme mode',
      toolbar: {
        dynamicTitle: true,
        icon: 'circlehollow',
        items: ['light', 'dark', 'system'],
        title: 'Theme',
      },
    },
    highContrastDark: {
      description: 'Enable high-contrast dark theme variables',
      toolbar: {
        dynamicTitle: true,
        icon: 'contrast',
        items: [
          { title: 'Contrast off', value: false },
          { title: 'Contrast on', value: true },
        ],
        title: 'Contrast',
      },
    },
    reducedMotion: {
      description: 'Preview reduced-motion data attributes',
      toolbar: {
        dynamicTitle: true,
        icon: 'time',
        items: [
          { title: 'Motion system', value: false },
          { title: 'Reduced motion', value: true },
        ],
        title: 'Motion',
      },
    },
  },
  initialGlobals: {
    highContrastDark: false,
    reducedMotion: false,
    theme: 'light',
  },
  parameters: {
    controls: { expanded: true },
    docs: {
      toc: true,
    },
    layout: 'fullscreen',
    options: {
      storySort: {
        order: [
          'Assistant UI',
          ['Product Docs', 'Token Platform', 'Public Components', 'Message States', 'Workspace Compositions'],
        ],
      },
    },
  },
};

export default preview;
