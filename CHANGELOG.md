# Changelog

This root changelog records workspace-level release, security, governance, and user-facing changes for Maya. Package consumption details remain in `.docs/packages/assistant-ui.md` and `.docs/packages/assistant-protocol.md`; package-root changelogs are intentionally not used.

Keep newest entries first. Use `Unreleased` for merged changes that have not been tagged, and move entries under a version heading when a release is cut.

## Unreleased

### Added

- Root release governance in `.docs/release-governance.md`, covering release readiness, versioning, changelog policy, security coordination, and artifact boundaries.
- Repository security policy in `SECURITY.md`, covering supported scope, vulnerability reporting, handling, and release coordination.
- Root changelog governance in `CHANGELOG.md` so workspace-level release, security, governance, and user-facing changes have a single history without package-root changelogs.
- Repository ownership routing in `.github/CODEOWNERS`.
- Production readiness and adoption guidance in `.docs/packages/assistant-ui.md`.
- Public API declaration release-impact classification for `@maya/assistant-ui`.

### Changed

- Documentation structure checks now require release governance, security, changelog, ownership routing, and assistant UI production-readiness coverage.
- The checked-in UI public `.d.ts` contract now records structured entries and symbols in addition to file hashes.
