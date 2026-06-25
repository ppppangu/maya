# customize-surface

- Routes: /customize, /customize/connectors, /customize/skills
- Excluded routes: /code, /design, /customize/plugins
- Source: local localhost-controlled evidence extracted from `projects/claude-protocol/protocol-captures/actions/projects-list-detail/browser-smoke-summary.json`.
- Projects browser smoke run id: mqthg1v7-edb38aa0
- Customize browser smoke run id: customize-mqthg1v7-edb38aa0
- Single truth source: Customize interactions are walked by the single Projects browser smoke walker `smoke-projects-browser.mjs` and extracted here so Tasks for Customize can verify independently without duplicating browser interaction logic.
- Network records: 29
- SSE records: 8
- Covered UI: Customize overview action rows, Skills/Connectors nav, Personal plugins, Plugins Directory entrypoints, Plugins Directory Carta investors install/disable/enable/cleanup, Connectors Directory Slack install/connect/remove, Add custom connector validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/readback/cleanup, and Skills search/create/disable/enable.
- Protocol source: request keys and MCP bootstrap event order are verified against `@maya/assistant-protocol` exports.
- Credential values: not persisted.
- Browser profile/session storage: not used or persisted.
