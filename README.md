# maya

Local Claude web replication workspace.

## Documentation

- [Verification guide](.docs/verification.md) is the canonical source for build, verification, evidence, and release-gate behavior.
- [Release governance](.docs/release-governance.md) defines release readiness, versioning, changelog, security, and artifact-boundary policy.
- [Security policy](SECURITY.md) explains supported security scope, vulnerability reporting, and coordinated fixes.
- [Changelog](CHANGELOG.md) records workspace-level release, security, governance, and user-facing changes.
- [Code owners](.github/CODEOWNERS) route review for package, release, security, and verification changes.
- [Workspace composition architecture](.docs/architecture/workspace-composition.md) records the planned module-instance, headless composition, render-runtime, and Claude workspace package direction.
- [Workspace composition decisions](.docs/architecture/workspace-composition-decisions.md) locks the canonical v0 decisions, forbidden drift, and reopen conditions.
- [Workspace composition v0 roadmap](.docs/architecture/workspace-composition-v0-roadmap.md) breaks the platform plan into executable phases, deliverables, acceptance gates, and non-goals.
- [Workspace composition Linear backlog](.docs/architecture/workspace-composition-linear-backlog.md) is the source for the Linear project milestones and issues.
- [Component package docs](.docs/packages/assistant-ui.md) cover the publishable `@maya/assistant-ui` entrypoints, CSS imports, and controller contract.
- [Protocol package docs](.docs/packages/assistant-protocol.md) cover `@maya/assistant-protocol` request builders and export boundaries.
- [Agent-native capability map](.docs/agent-native/capability-map.md) maps UI callbacks to protocol/backend/evidence status without creating a second source of truth.
- [Supply chain rules](.docs/security/supply-chain.md) describe the static package metadata and dependency checks enforced by `pnpm security:supply-chain`.
