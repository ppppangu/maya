# Release Governance

This document defines the durable release policy for the Maya workspace. Command details stay in `.docs/verification.md`, supply-chain assertions stay in `.docs/security/supply-chain.md`, ownership routing stays in `.github/CODEOWNERS`, and package consumption details stay in `.docs/packages`.

## Release Readiness

A release candidate is ready only when the change set has a clear owner, workspace-level impact is reflected in `CHANGELOG.md`, security-relevant changes are coordinated through `SECURITY.md`, and package-facing behavior links back to the canonical package guide instead of copying package documentation.

Before a release branch or tag is considered shippable, run the static documentation and supply-chain checks from the workspace root:

```sh
pnpm verify:docs-dx
pnpm security:supply-chain
```

`pnpm verify:docs-dx` covers the static documentation structure gate (`node tools/verify-docs-structure.mjs`) and the package docs/API parity gate (`node tools/verify-docs-api-parity.mjs`).
`pnpm security:supply-chain` is the manual entry point for the static supply-chain gate.

`pnpm release:gate` remains the release gate for publishable artifacts. The exact command graph lives in `.docs/verification.md` and `tools/gate-commands.mjs`; this governance file should not restate the release-gate inventory. Evidence capture scripts are separate from the release gate and must not run in CI as a way to refresh committed evidence.

## Versioning And Tags

Publishable package versions live in their package manifests. When npm publish runs from a semver tag, the `v*` tag must match both publishable package versions before publish can proceed. When npm publish runs from `main`, the workflow relies on package manifest versions and published-version preflight. Manual npm publish uses the protected `npm-publish` environment, npm provenance, and the release gate for the exact commit.

Classify public changes by the broadest affected contract:

- `patch`: fixes, documentation clarifications, static policy updates, or visual value tuning that preserves public semantics.
- `minor`: new public exports, documented states, public tokens, package subentries, or additive host integration behavior.
- `major`: removed or repurposed public exports, documented states, CSS variables, data attributes, keyboard behavior, package contents, or release/security guarantees.

Package API classifiers use the highest reported level across public declarations, package subentries, CSS assets, token contracts, and documented states. A release can always choose a higher level than the classifier reports, but must not choose a lower level for a published package.

## Changelog Policy

`CHANGELOG.md` is the root change history for workspace-level release, security, governance, and user-facing behavior. Keep newest entries first, keep an `Unreleased` section for changes already merged but not tagged, and use durable categories such as Added, Changed, Fixed, Security, and Removed.

Package-root changelogs are intentionally not used. Package-specific entries in the root changelog should link to `.docs/packages/assistant-ui.md` or `.docs/packages/assistant-protocol.md` when consumers need installation, export, token, or controller details.

## Security Coordination

Security reports follow `SECURITY.md`. Security fixes should keep exploit detail out of public issues and commits until maintainers choose a disclosure path. When a security fix changes release behavior, package contents, evidence handling, dependency policy, or publish policy, update the root changelog and the relevant `.docs/security` policy in the same change set.

## Artifact Boundaries

Release artifacts must not carry duplicate documentation truth. Publishable packages keep tarballs focused on `dist` and `LICENSE`; package-root `README.md`, package-root changelogs, generated `dist/docs/*`, and copied `docs/*` package docs are disallowed. The package guides in `.docs/packages` remain canonical for consumers, while this file governs release process.

## Ownership

`.github/CODEOWNERS` routes review for publishable packages, release workflows, security policy, changelog policy, and package verification tooling. Code owner review is a repository policy signal; branch protection decides whether it is required before merge.
