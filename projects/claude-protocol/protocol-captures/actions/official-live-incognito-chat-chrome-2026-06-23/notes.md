# official-live-incognito-chat-chrome-2026-06-23

- Official Google Chrome logged-in `claude.ai` incognito capture. The official temporary chat entry observed here is `/new?incognito=`.
- Current Chrome re-check on 2026-06-23 shows the incognito empty-state heading as `Greetings, whoever you are`; older same-day captures used `Let’s chat incognito`, so local UI follows the current live heading.
- Official `/ask` in this logged-in Chrome session returned the Claude 404 page with `Page not found` and a `Go back home` link to `/new`; it is not the official incognito composer route.
- The incognito completion POST used `/api/organizations/:organizationId/chat_conversations/:conversationId/completion`, `create_conversation_params.is_temporary=true`, `tool_search_mode=auto`, `enabled_imagine=true`, `model=claude-opus-4-8`, `effort=max`, the 13-tool official manifest, and no `project_uuid`, attachments, files, or sync sources.
- The response stream shape was `conversation_ready`, `message_start`, text `content_block_start`, two text deltas, `content_block_stop`, `message_delta`, `message_limit`, and `message_stop`; all raw delta text is omitted.
- A current live re-check observed the same lifecycle with one text delta, so verifiers treat text-delta chunk count as variable and validate lifecycle/order plus omitted text instead of a fixed chunk count.
- A current live re-check also observed a post-send ordinary list refresh to `chat_conversations_v2?limit=30&consistency=eventual&starred=true`; raw list response content is not persisted.
- Post-send fan-out included organization, memory, MCP bootstrap, generated-title, artifact-version, and conversation-detail readbacks. The detail readback returned `200` and remained temporary; the local guarded boundary now mirrors this through `/new?incognito=` while keeping `/ask` as the 404 route.
- Credential values, browser profile data, browser storage, request bodies, response bodies, raw prompt text, raw assistant text, raw title text, raw account identifiers, and raw conversation/artifact ids are not persisted.
