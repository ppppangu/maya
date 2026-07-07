import type { ReactElement } from 'react';

const steps = [
  {
    title: 'Module declares',
    body: 'A trusted package describes routes, render handles, configuration surfaces, and integration claims.',
  },
  {
    title: 'Host resolves',
    body: 'The app supplies runtime state, grants, controllers, secrets, policy, and backend authority.',
  },
  {
    title: 'Composer composes',
    body: 'The headless kernel validates namespaces, applies explicit policy, and returns deterministic structure.',
  },
  {
    title: 'Render runtime executes',
    body: 'A scoped React runtime maps opaque handles to host-approved render packs and diagnostics.',
  },
  {
    title: 'AssistantWorkspace renders',
    body: 'The product surface receives the composition and render runtime without hidden registries.',
  },
];

export default function MayaMentalModel(): ReactElement {
  return (
    <section className="maya-visual maya-mental-model" aria-labelledby="maya-mental-model-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Mental model</p>
        <h2 id="maya-mental-model-title">One explicit path from module intent to UI</h2>
      </div>
      <div className="maya-flow" role="list">
        {steps.map((step, index) => (
          <article className="maya-flow-step" role="listitem" key={step.title}>
            <span className="maya-step-index">{String(index + 1).padStart(2, '0')}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
