# official-live-incognito-followup-chrome-2026-06-24

- Official Google Chrome logged-in `claude.ai` incognito follow-up capture, observed on `/new?incognito=` after an existing temporary conversation was already created.
- The follow-up completion POST reused `/api/organizations/:organizationId/chat_conversations/:conversationId/completion`.
- The follow-up request used `parent_message_uuid`, did not include `create_conversation_params`, kept `model=claude-opus-4-8`, `effort=max`, `thinking_mode=off`, `rendering_mode=messages`, empty `attachments`/`files`/`sync_sources`, and the same 13-tool official manifest.
- The response stream started with `message_start` and did not include `conversation_ready`; observed lifecycle was `message_start`, text `content_block_start`, text deltas, `content_block_stop`, `message_delta`, `message_limit`, and `message_stop`.
- This confirms the official temporary-chat lifecycle uses create-params only on the first turn, then switches to the standard follow-up body shape with `parent_message_uuid`.
- Credential values, browser profile data, browser storage, request bodies, response bodies, raw prompt text, raw assistant text, raw title text, raw account identifiers, and raw conversation ids are not persisted.
