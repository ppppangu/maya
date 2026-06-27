# maya

Local Claude web replication workspace.

## Documentation

- [Verification guide](.docs/verification.md) is the canonical source for build, verification, evidence, and release-gate behavior.
- [Component package docs](.docs/packages/assistant-ui.md) cover the publishable `@maya/assistant-ui` entrypoints, CSS imports, and controller contract.
- [Protocol package docs](.docs/packages/assistant-protocol.md) cover `@maya/assistant-protocol` request builders and export boundaries.
- [Agent-native capability map](.docs/agent-native/capability-map.md) maps UI callbacks to protocol/backend/evidence status without creating a second source of truth.
- [Supply chain rules](.docs/security/supply-chain.md) describe the static package metadata and dependency checks enforced by `security:supply-chain`.
