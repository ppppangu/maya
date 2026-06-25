# official-live-chat-simple-chrome-2026-06-23

- Official Google Chrome logged-in `claude.ai` simple chat capture at `/new -> /chat/:conversationId`; this is official evidence, not localhost evidence.
- Captures completion request key/model/tool/create-conversation shape, post-send fan-out, generated chat DOM/action-bar/composer layout at 1707x876 DPR 1.5, and safe header-name/selected-header summaries.
- Chrome CDP `Network.getResponseBody` returned only the initial stream event for this run, so this directory intentionally marks stream body readback as partial; full simple completion SSE lifecycle remains covered by `official-live-chat-sidebar-chrome-2026-06-23`.
- Prompt text, assistant text, request/response bodies, credential values, browser profile data, browser storage, raw account identifiers, and raw conversation ids are not persisted.
