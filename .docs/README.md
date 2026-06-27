# Maya Documentation Scaffold

This documentation tree captures the package, developer-experience, security, and agent-native contracts that are intentionally kept outside the root README.

## Documents

- `packages/assistant-ui.md`: user-facing guide for the React component library.
- `packages/assistant-protocol.md`: protocol package guide for official-shaped request, response, and SSE helpers.
- `verification.md`: canonical build, verification, evidence, and release-gate guide.
- `agent-native/capability-map.md`: UI controller callback map to protocol helpers, backend routes, evidence, and implementation status.
- `security/supply-chain.md`: static supply-chain rules for package metadata, dependency specs, package contents, and lifecycle scripts.

## Static Verifiers

Run these from the workspace root:

```sh
node tools/verify-docs-structure.mjs
node tools/verify-agent-capability-map.mjs
node tools/verify-supply-chain.mjs
```

The docs and package metadata verifiers are static and offline. They make pass/fail decisions from committed source, package metadata, and Markdown files; they do not install packages, run browsers, hit the network, or mutate evidence. Summaries can include `checkedAt` timestamps for audit logs, and supply-chain verification also writes an ignored CI report under `.tmp/reports`.

## Package Documentation Rule

`@maya/assistant-ui` and `@maya/assistant-protocol` both keep `"files": ["dist", "LICENSE"]` so package tarballs stay focused on build output and license metadata. The `.docs` tree is the only package documentation source in this repository; package tarballs intentionally exclude package-root `README.md`, `dist/docs/*`, and `docs/*` copies so release artifacts do not carry a second documentation truth.
