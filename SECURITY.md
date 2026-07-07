# Security Policy

Maya treats security issues as repository-level work, even when the affected code lives in a package, web app, backend, evidence capture script, or release workflow.

## Supported Scope

Security review covers the current mainline workspace, the public `@maya/assistant-composition` headless contract package, the private `@maya/claude-workspace` product-kit package, the private `@maya/data-lab-module` trusted sample module and conformance canary, and the publishable `@maya/assistant-ui` and `@maya/assistant-protocol` packages. It also covers release automation, package metadata, evidence safety, credential handling, and supply-chain policy documented under `.docs/security/supply-chain.md`.

Historical branches, local experiments, generated build output, ignored `.tmp` reports, and uncommitted evidence are not supported security surfaces unless maintainers explicitly promote them into release artifacts.

## Reporting

Use the repository advisory form when available: `https://github.com/ppppangu/maya/security/advisories/new`. If private reporting is unavailable, open a minimal public issue asking for a private maintainer contact and omit exploit details, secrets, tokens, private URLs, and proof-of-concept payloads.

Include the affected package or surface, the vulnerable behavior, prerequisites, impact, and a safe reproduction outline. Do not attach real credentials, browser storage, private profile data, or raw network captures that include sensitive values.

## Handling

Maintainers should triage reports against the current mainline, keep sensitive details private while a fix is being prepared, and coordinate disclosure through the same channel used for the report. Fixes should include focused verification and should update `CHANGELOG.md` under Security when behavior, dependencies, package contents, release policy, or evidence handling changes.

Supply-chain fixes should also update `.docs/security/supply-chain.md` when the durable policy changes. Release-process fixes should update `.docs/release-governance.md` when the release contract changes.

## Release Coordination

Security releases follow `.docs/release-governance.md`. A security fix is release-ready only after the relevant static docs and supply-chain checks pass and the root changelog records the shipped behavior at a level that is safe to disclose.
