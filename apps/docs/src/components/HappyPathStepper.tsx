import type { ReactElement } from 'react';

const steps = [
  {
    title: 'Install workspace packages',
    detail: 'Use workspace dependencies for Claude Workspace and Data Lab until publishability opens.',
  },
  {
    title: 'Create the module declaration',
    detail: 'Call createDataLabModule with a stable instanceId, route path, label, and tool claim.',
  },
  {
    title: 'Bind host runtime',
    detail: 'The host resolves grants, readiness, backend authority, and controller state before rendering.',
  },
  {
    title: 'Create render packs',
    detail: 'Import the Data Lab render pack and the Claude built-in route render pack explicitly.',
  },
  {
    title: 'Create workspace runtime',
    detail: 'Call createClaudeWorkspaceRuntime with createRenderRuntime, route-only policy, modules, and packs.',
  },
  {
    title: 'Render AssistantWorkspace',
    detail: 'Pass composition and renderRuntime into the existing AssistantWorkspace surface.',
  },
];

export default function HappyPathStepper(): ReactElement {
  return (
    <section className="maya-visual maya-stepper" aria-labelledby="maya-stepper-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">10-minute shape</p>
        <h2 id="maya-stepper-title">The shortest currently supported module path</h2>
      </div>
      <ol className="maya-stepper-list">
        {steps.map((step) => (
          <li key={step.title}>
            <h3>{step.title}</h3>
            <p>{step.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
