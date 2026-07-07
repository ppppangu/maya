# Changelog

This root changelog records workspace-level release, security, governance, and user-facing changes for Maya. Package consumption details remain in `.docs/packages/`; package-root changelogs are intentionally not used.

Keep newest entries first. Use `Unreleased` for merged changes that have not been tagged, and move entries under a version heading when a release is cut.

## Unreleased

### Added

- Docusaurus docs app under `apps/docs` for `docs.maya.dev`, backed by a generated view of canonical `.docs` content.
- Cloudflare Pages runbooks for the docs site and standalone Storybook deployment at `storybook.maya.dev`.
- Docs web decision register, information architecture, source-of-truth policy, API reference runway, and post-deploy smoke checks.
- Repo-managed security headers for the docs site and Storybook static artifact.
- Root release governance in `.docs/release-governance.md`, covering release readiness, versioning, changelog policy, security coordination, and artifact boundaries.
- Repository security policy in `SECURITY.md`, covering supported scope, vulnerability reporting, handling, and release coordination.
- Root changelog governance in `CHANGELOG.md` so workspace-level release, security, governance, and user-facing changes have a single history without package-root changelogs.
- Repository ownership routing in `.github/CODEOWNERS`.
- Production readiness and adoption guidance in `.docs/packages/assistant-ui.md`.
- Public API declaration release-impact classification for `@maya/assistant-ui`.
- First-party `@maya/data-lab-module` sample module proving trusted module authoring, explicit render packs, scoped CSS, fixtures, and multi-instance composition.
- WCP-022 module conformance checklist and sample-module negative fixtures for exports, state boundary, render-pack coverage, scoped CSS, docs drift, and gate wiring.
- WCP-026 release checklist, v0 package support matrix, known limitations, and remaining open decision reconciliation for workspace composition v0 readiness.

### Changed

- Supply-chain policy now includes the private `@maya/docs` app and explicitly approves the Docusaurus-required `core-js` build script.
- Documentation structure checks now require release governance, security, changelog, ownership routing, and assistant UI production-readiness coverage.
- Release governance now names v0 release decision points without duplicating the full release-gate command graph.
- The checked-in UI public `.d.ts` contract now records structured entries and symbols in addition to file hashes.
