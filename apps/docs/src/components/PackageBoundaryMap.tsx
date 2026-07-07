import type { ReactElement } from 'react';

type PackageStatus = 'public' | 'private' | 'planned';

const packages: Array<{
  name: string;
  status: PackageStatus;
  audience: string;
  use: string;
  href: string;
}> = [
  {
    name: '@maya/assistant-composition',
    status: 'public',
    audience: 'Module and product-kit authors',
    use: 'Headless contracts, policy validation, namespace diagnostics, and composeWorkspace.',
    href: '/packages/assistant-composition',
  },
  {
    name: '@maya/assistant-ui',
    status: 'public',
    audience: 'React host applications',
    use: 'Workspace rendering, scoped render runtime, component states, tokens, and UI primitives.',
    href: '/packages/assistant-ui',
  },
  {
    name: '@maya/assistant-protocol',
    status: 'public',
    audience: 'Backend and protocol adapters',
    use: 'Official-shaped request, response, auth, and SSE helper contracts.',
    href: '/packages/assistant-protocol',
  },
  {
    name: '@maya/claude-workspace',
    status: 'private',
    audience: 'Maya workspace hosts',
    use: 'Workspace-private Claude product defaults and route-first runtime builder.',
    href: '/packages/claude-workspace',
  },
  {
    name: '@maya/data-lab-module',
    status: 'private',
    audience: 'Module authors learning by example',
    use: 'First-party trusted sample module, render pack, CSS, fixtures, and smoke path.',
    href: '/packages/data-lab-module',
  },
  {
    name: 'Generated API reference',
    status: 'planned',
    audience: 'All package consumers',
    use: 'Future contract-derived reference. Current v0 stays on package guides.',
    href: '/reference/api',
  },
];

const statusLabel: Record<PackageStatus, string> = {
  public: 'Public npm',
  private: 'Workspace-private',
  planned: 'Planned',
};

export default function PackageBoundaryMap(): ReactElement {
  return (
    <section className="maya-visual maya-package-map" aria-labelledby="maya-package-map-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Package boundary</p>
        <h2 id="maya-package-map-title">Pick the contract that matches your job</h2>
      </div>
      <div className="maya-package-grid">
        {packages.map((pkg) => (
          <a className={`maya-package-card maya-package-card--${pkg.status}`} href={pkg.href} key={pkg.name}>
            <span className="maya-pill">{statusLabel[pkg.status]}</span>
            <h3>{pkg.name}</h3>
            <p className="maya-package-audience">{pkg.audience}</p>
            <p>{pkg.use}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
