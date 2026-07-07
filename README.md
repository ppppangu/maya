# maya

Local Claude web replication workspace.

## Documentation

- [Verification guide](.docs/verification.md) is the canonical source for build, verification, evidence, and release-gate behavior.
- [Release governance](.docs/release-governance.md) defines release readiness, versioning, changelog, security, and artifact-boundary policy.
- [Security policy](SECURITY.md) explains supported security scope, vulnerability reporting, and coordinated fixes.
- [Changelog](CHANGELOG.md) records workspace-level release, security, governance, and user-facing changes.
- [Code owners](.github/CODEOWNERS) route review for package, release, security, and verification changes.
- [Workspace composition architecture](.docs/architecture/workspace-composition.md) records the current and planned module-instance, headless composition, render-runtime, and Claude workspace package direction.
- [Workspace composition decisions](.docs/architecture/workspace-composition-decisions.md) locks the canonical v0 decisions, forbidden drift, and reopen conditions.
- [Docs web decisions](.docs/architecture/docs-web-decisions.md) locks the Docusaurus, Cloudflare Pages, Storybook, API reference, and source-of-truth decisions for the online documentation site.
- [Docs web IA](.docs/architecture/docs-web-ia.md) maps canonical repository docs to public Docusaurus routes and sidebar groups.
- [Docs web source policy](.docs/architecture/docs-web-source-policy.md) defines how `apps/docs` consumes `.docs` without creating a second committed documentation truth.
- [Docs web API runway](.docs/architecture/docs-web-api-reference-runway.md) defines future generated API reference inputs, outputs, and reopen criteria.
- [Workspace composition module authoring](.docs/architecture/workspace-composition-module-authoring.md) defines trusted npm module package shape, factories, render packs, CSS, fixtures, module conformance rules, and the WCP-022 checklist.
- [Workspace composition security and trust model](.docs/architecture/workspace-composition-security-trust.md) locks build-time trust, UI activation grants, secret handling, redaction, prohibited code loading, and host/backend enforcement boundaries.
- [Workspace composition namespace, diagnostics, and versioning](.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md) defines canonical IDs, conflict diagnostics, schema version fields, and golden fixture cases.
- [Workspace composition kernel](.docs/architecture/workspace-composition-kernel.md) defines `composeWorkspace`, v0 policy operations, result shape, fallback behavior, and kernel fixture mapping.
- [Workspace composition React render runtime](.docs/architecture/workspace-composition-react-render-runtime.md) defines scoped client/test `ReactRenderRuntime`, render packs, handle coverage, fallback, ErrorBoundary, preload, diagnostics behavior, and the deferred SSR boundary.
- [Workspace composition surface migration map](.docs/architecture/workspace-composition-surface-migration-map.md) maps current Claude UI source surfaces to contribution descriptors, unsupported surfaces, risks, and the first safe visual parity milestone.
- [Workspace composition v0 roadmap](.docs/architecture/workspace-composition-v0-roadmap.md) breaks the platform plan into executable phases, deliverables, acceptance gates, and non-goals.
- [Workspace composition Linear backlog](.docs/architecture/workspace-composition-linear-backlog.md) is the source for the Linear project milestones and issues.
- [Workspace composition 10-minute developer happy path](.docs/guides/workspace-composition-10-minute-developer-happy-path.md) shows the current product-kit wiring path for trusted build-time React modules.
- [Composition package docs](.docs/packages/assistant-composition.md) describe the public `@maya/assistant-composition` headless contract package and boundary.
- [Component package docs](.docs/packages/assistant-ui.md) cover the publishable `@maya/assistant-ui` entrypoints, CSS imports, and controller contract.
- [Claude workspace package boundary](.docs/packages/claude-workspace.md) describes the private `@maya/claude-workspace` product-kit package, WCP-019 runtime builder, deferred React entries, render-pack ownership, and migration boundary.
- [Data Lab module package](.docs/packages/data-lab-module.md) documents the private first-party `@maya/data-lab-module` sample module for WCP-021.
- [Protocol package docs](.docs/packages/assistant-protocol.md) cover `@maya/assistant-protocol` request builders and export boundaries.
- [Agent-native capability map](.docs/agent-native/capability-map.md) maps UI callbacks to protocol/backend/evidence status without creating a second source of truth.
- [Supply chain rules](.docs/security/supply-chain.md) describe the static package metadata and dependency checks enforced by `pnpm security:supply-chain`.
- [Docs Cloudflare Pages runbook](.docs/ops/cloudflare-pages-docs.md), [Storybook Pages runbook](.docs/ops/cloudflare-pages-storybook.md), and [smoke checks](.docs/ops/smoke-checks.md) describe deployment operations for `docs.mayadev.cloud` and `storybook.mayadev.cloud`.
