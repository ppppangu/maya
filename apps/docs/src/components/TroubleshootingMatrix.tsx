import type { ReactElement } from 'react';

const rows = [
  {
    symptom: 'Missing render pack',
    signal: 'WCP-HANDLE-001 or required handle coverage fails.',
    fix: 'Check instanceId alignment and include the module render pack plus Claude route render pack.',
  },
  {
    symptom: 'Route does not appear',
    signal: 'Composition succeeds but no route key for the module instance is active.',
    fix: 'Verify routeBasePath, policy effects, runtime status, and route-only policy assumptions.',
  },
  {
    symptom: 'Renderer claim conflict',
    signal: 'Namespace or renderer diagnostics identify competing owners.',
    fix: 'Use distinct instanceId values and avoid duplicate renderer claims across modules.',
  },
  {
    symptom: 'UI looks unscoped',
    signal: 'Styles escape the Assistant UI surface or tokens do not resolve.',
    fix: 'Import module CSS under the same aui-root token scope as Assistant UI styles.',
  },
];

export default function TroubleshootingMatrix(): ReactElement {
  return (
    <section className="maya-visual maya-troubleshooting" aria-labelledby="maya-troubleshooting-title">
      <div className="maya-section-heading">
        <p className="maya-eyebrow">Debug faster</p>
        <h2 id="maya-troubleshooting-title">Common module wiring failures</h2>
      </div>
      <div className="maya-matrix" role="table" aria-label="Common module wiring failures">
        <div className="maya-matrix-row maya-matrix-head" role="row">
          <span role="columnheader">Symptom</span>
          <span role="columnheader">Signal</span>
          <span role="columnheader">Fix</span>
        </div>
        {rows.map((row) => (
          <div className="maya-matrix-row" role="row" key={row.symptom}>
            <span role="cell">{row.symptom}</span>
            <span role="cell">{row.signal}</span>
            <span role="cell">{row.fix}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
