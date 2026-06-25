# Action Evidence Schema

Each captured action lives in one directory:

```txt
actions/<action-id>/
  action.json
  network.ndjson
  network-focused-<id>.ndjson # optional safe focused request/response summary
  sse.ndjson
  dom.json
  layout.json
  notes.md
  screenshot.png        # optional
```

## `action.json`

```json
{
  "id": "chat-simple",
  "surface": "chat",
  "route": "/new",
  "action": "send controlled prompt",
  "createdAt": "2026-06-20T00:00:00.000Z",
  "source": "local-controlled",
  "viewportMatrix": [
    { "width": 1440, "height": 900 },
    { "width": 1280, "height": 720 },
    { "width": 900, "height": 1100 },
    { "width": 390, "height": 844 }
  ],
  "safety": {
    "credentialValuesPersisted": false,
    "browserProfileDataPersisted": false,
    "controlledPromptOrResponseMayBePersisted": true,
    "omittedCredentialHeaderNames": []
  },
  "screenshot": {
    "path": "actions/chat-simple/screenshot.png",
    "route": "/new",
    "source": "local-controlled",
    "origin": "local-localhost-controlled",
    "officialClaudeAi": false
  }
}
```

When `screenshot.png` exists, `action.screenshot` is required. When `screenshot.png` is absent, `action.screenshot` must be absent and any `screenshotPersisted` flag must be `false`. Local localhost-controlled screenshots must use `origin: "local-localhost-controlled"` and `officialClaudeAi: false`; official `claude.ai` screenshots must use `origin: "official-claude-ai"` and `officialClaudeAi: true`.

## `network.ndjson`

One JSON object per request/response observation:

```json
{"step":1,"method":"POST","path":"/api/organizations/:organizationId/chat_conversations/:conversationId/completion","status":200,"mimeType":"text/event-stream","requestBody":{},"responseBody":{},"timingMs":123}
```

Safe request/response bodies may be stored for controlled test flows. Credential headers and browser session data must not be stored.

Optional `network-focused-*.ndjson` files may store API-scoped request/response summaries for a focused UI operation. If these records include `bodyPersisted`, `credentialValuesPersisted`, or `browserProfileDataPersisted`, the value must be `false`; if they include `omittedCredentialHeaderNames`, it must be an empty array.

Official live browser captures that are not fully authenticated must use `source: "official-live-shape-only"`. These records may preserve method, origin, redacted path, search key names, status, resource type, MIME type, header names, body byte counts, and blocker state, but must not persist request/response bodies, header values, browser storage, profile data, or dynamic Cloudflare challenge tokens.

## `sse.ndjson`

One parsed SSE event per line. Assistant text must remain under `delta.text` for render-path verification.

```json
{"type":"content_block_delta","delta":{"type":"text_delta","text":"pong"}}
```

## `dom.json`

Visible structure, roles, labels, focus order, and state flags. Do not include private user/account text unless the flow is a controlled local test.

## `layout.json`

Container and control measurements by viewport:

```json
{
  "viewport": { "width": 1440, "height": 900 },
  "rects": {
    "composer": { "x": 420, "y": 712, "width": 600, "height": 104 }
  }
}
```

## Safety Rules

- Do not write Cookie, Authorization, token, password, CSRF, session, localStorage, sessionStorage, browser profile, or browser history material.
- Redact reusable client identifiers and push tokens before writing evidence, including `anthropic-anonymous-id`, `anthropic-device-id`, `x-activity-session-id`, and notification `registration_token` values.
- For `official-live-shape-only` evidence, persist only protocol shape metadata and visible UI measurements. Dynamic challenge path segments, request bodies, response bodies, and header values must be omitted or redacted before writing.
- Use `pnpm evidence:official-live-shape -- --id <id> --surface <surface> --route <route>` with captured browser/CDP shape JSON on stdin to write guarded official live shape-only records.
- Do not place evidence under paths copied from browser profile directories; copied `chrome-profile-*`, `Default/Cache`, `Default/Code Cache`, `Default/IndexedDB`, service worker, extension, sync, or shared storage directories are evidence failures.
- Use `node tools/create-action-evidence.mjs --id <id> --surface <surface>` to create guarded records.
- Use `pnpm evidence:mock` after `pnpm build` to regenerate guarded local mock chat records for tool, artifact, choice, stop, limit, and retry flows.
- Use `pnpm evidence:startup-reload` after `pnpm build` to regenerate the guarded local startup/reload fan-out record.
- Use `pnpm evidence:attachment` after `pnpm build` to regenerate the guarded local attachment lifecycle record.
- Use `pnpm evidence:artifacts` after `pnpm build` to regenerate the guarded local artifacts route lifecycle record.
- Use `pnpm evidence:auth-entry` after `pnpm build` to regenerate the guarded local auth entry boundary record.
- Use `pnpm evidence:anonymous-qna` after `pnpm build` to regenerate the guarded local `/ask` 404 plus `/new?incognito=` temporary chat boundary record.
- Use `pnpm evidence:connectors-skills` after `pnpm build` to regenerate the guarded local connectors and skills lifecycle record.
- Use `pnpm evidence:message-actions` after `pnpm build` to regenerate the guarded local message action lifecycle record.
- Use `pnpm smoke:chat` after `pnpm build` to render Chat `/new` to `/chat/:id` in headless Chrome, send a controlled create and follow-up message with the local `mermaid_code_table` mock stream, capture official-shaped completion request keys, SSE event order, transcript action-bar controls, Mermaid rendered SVG state, detail/privacy readback, screenshot, and the responsive viewport matrix from `officialResponsiveViewportMatrix`, and refresh `actions/chat-browser-smoke/browser-smoke-summary.json`.
- Use `pnpm evidence:projects` after `pnpm build` to regenerate the guarded local projects list/detail lifecycle record.
- Use `pnpm smoke:projects` after `pnpm build` to render Projects in headless Chrome at the official 1707x876 Projects viewport, verify the route/search/bootstrap/detail/connector backend request surface, exercise list sort Name/Last updated, list row Star/Unstar request/response-shape and refresh fan-out, list row Archive/Delete cancel, detail topbar Star/Unstar, detail Archive/Unarchive request/response-shape and refresh fan-out, add-context Research/Web search toggles, Take a screenshot browser-capture-to-project-knowledge flow, Add files or photos, side-panel Add files, project knowledge Remove, GitHub repository menu/URL input, Directory section/search/filter/sort/install controls, Add plugins direct Directory entry, project model More models/default-effort behavior, and voice/settings controls, and refresh `actions/projects-list-detail/browser-smoke-summary.json` with rect, computed style, hover, focus, toggle, screenshot-capture, file-knowledge, picker, directory, add-plugins, model, voice, list-row-menu, detail-star, detail-archive, and measured backend status/request-shape/response-shape evidence.
- Use `pnpm smoke:customize` after `pnpm build` to refresh standalone local `actions/customize-surface` evidence for `/customize`, `/customize/connectors`, and `/customize/skills` by running the single Projects browser smoke walker and extracting Customize overview, Plugins Directory modal entrypoints, Plugins Directory Carta investors install/disable/enable/cleanup, Connectors Directory Slack install/connect/remove, Add custom connector validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/readback/cleanup, Skills search/create/disable/enable, protocol-package request-key guards, and MCP bootstrap SSE order. Use `pnpm smoke:customize:reuse` immediately after a fresh `pnpm smoke:projects` run to extract the same standalone Customize action without launching the browser walker twice.
- Use `pnpm verify:projects-visual` after `pnpm smoke:projects` to compare Projects list/search/create/detail actions, add-context menu, direct Add plugins Directory, and custom connector modal/validation/Advanced settings metrics against official visual evidence 058, 059, 070, 071, 072, 073, 074, and 075.
- Use `pnpm verify:customize-surface` after `pnpm smoke:customize` or `pnpm smoke:customize:reuse` to verify standalone Customize evidence provenance, routes, plugin-directory modal behavior, plugin install/disable/enable request keys, connector/skill/custom-connector request keys, custom connector validation/Advanced/Cancel/Escape no-mutation plus standard/OAuth submit/list/bootstrap/readback/cleanup, and MCP bootstrap SSE order without claiming a `/customize/plugins` route.
- Use `pnpm verify:projects-protocol` to compare guarded local Projects protocol captures against official evidence 070, 076, 077, 078, 079, 080, 081, and 082 and source-guard Projects detail fan-out measured status/body-shape evidence, list sort, list row Star/Unstar request/response-shape and refresh fan-out, list row Archive/Delete cancel, detail topbar Star/Unstar request/response-shape and refresh fan-out, detail Archive/Unarchive request/response-shape and refresh fan-out, project conversations_v2 request/response-shape, add-context screenshot request/response-shape, file upload docs/delete request/response-shape, GitHub, Directory, Add plugins, model, and voice/settings entrypoints.
- Use `pnpm evidence:project-chat` after `pnpm build` to regenerate the guarded local project chat lifecycle record.
- Use `pnpm evidence:sharing` after `pnpm build` to regenerate the guarded local shared-chat lifecycle record.
- Use `pnpm evidence:settings-general-account` after `pnpm build` to regenerate the guarded local Settings General/Account lifecycle record.
- Use `pnpm evidence:settings-privacy` after `pnpm build` to regenerate the guarded local Settings Privacy lifecycle record.
- Use `pnpm evidence:settings-billing-usage` after `pnpm build` to regenerate the guarded local Settings Billing/Usage lifecycle record.
- Use `pnpm evidence:settings-capabilities-developer` after `pnpm build` to regenerate the guarded local Settings Capabilities/Connectors/Claude Code/Claude in Chrome lifecycle record.
- Use `pnpm evidence:all` after `pnpm build` to refresh all local controlled action records.
- Use `pnpm verify:evidence` before treating any evidence as stable; it scans protocol captures, sanitized official `.sessions` evidence fixtures used by parity verifiers, and capture/verifier source files.
