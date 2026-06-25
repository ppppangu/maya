# official-live-chat-web-search-chrome-2026-06-23

- Route: `/new -> /chat/:conversationId` in authenticated Google Chrome.
- Scenario: one controlled web-search prompt using the official chat composer and send button.
- Network shape preserves completion, organization/memory refreshes, title POST, artifact-version readback, and conversation-detail readback paths with generalized organization, conversation, and artifact identifiers.
- Completion body is represented only as keys, tool names/types, counts, and create-conversation parameter shape. Raw prompt text is omitted.
- SSE body was read in memory once to parse event, block, delta, citation, tool-use, and tool-result shapes; raw assistant text, tool input JSON, search result payloads, citation payloads, and response bodies are omitted.
- Browser cookies, authorization headers, localStorage, sessionStorage, IndexedDB, Chrome profile files, and credential values were not read or persisted.
