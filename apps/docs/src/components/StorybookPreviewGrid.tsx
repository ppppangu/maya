import type { ReactElement } from 'react';

const previews = [
  {
    title: 'Assistant UI product docs',
    body: 'Package contract, component-state matrix, routes, auth, and metadata.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-product-docs--docs',
  },
  {
    title: 'Public components',
    body: 'Composer, transcript, dialog, menu, route list, and settings states.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-public-components--docs',
  },
  {
    title: 'Message states',
    body: 'Streaming, tool activity, approvals, errors, blocked, and long transcripts.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-message-states--docs',
  },
  {
    title: 'Workspace compositions',
    body: 'Loading, empty, degraded, customize, settings, and route composition states.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-workspace-compositions--docs',
  },
  {
    title: 'Token platform',
    body: 'Theme axes, token catalog, CSS entry contracts, and lifecycle examples.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-token-platform--docs',
  },
  {
    title: 'Render runtime diagnostics',
    body: 'Scoped render-runtime coverage, fallback, and diagnostic surfaces.',
    href: 'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-render-runtime-diagnostics--docs',
  },
];

export default function StorybookPreviewGrid(): ReactElement {
  return (
    <section className="maya-visual maya-storybook-grid" aria-labelledby="maya-storybook-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Executable previews</p>
        <h2 id="maya-storybook-title">Inspect component states in Storybook</h2>
      </div>
      <div className="maya-card-grid maya-card-grid--three">
        {previews.map((preview) => (
          <a className="maya-action-card" href={preview.href} key={preview.title}>
            <h3>{preview.title}</h3>
            <p>{preview.body}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
