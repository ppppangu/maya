# anonymous-qna

- Browser completion status: 200
- Browser title status: 200
- Browser detail status after stream: 200
- Direct detail probe status after stream: 200
- Ordinary chat list probe statuses after stream: 200, 200
- Stream event types: conversation_ready, message_start, content_block_start, content_block_delta, content_block_stop, message_delta, message_limit, message_stop
- Official boundary alignment: `/ask` renders the Claude-style 404 route with `Page not found` and `Go back home` linking to `/new`.
- Temporary chat entry is `/new?incognito=` and renders the incognito workspace without a sidebar.
- The completion body keeps `create_conversation_params.is_temporary=true`, no project UUID, `tool_search_mode=auto`, and `enabled_imagine=true`.
- Post-stream fan-out includes the title request and temporary conversation-detail readback; detail returns 200 and remains temporary, while ordinary starred/unstarred `chat_conversations_v2` list probes do not include the temporary conversation.
- DOM/layout evidence keeps incognito heading, chat input aria/placeholder, model/send/exit controls, post-stream transcript messages, Exit incognito click-through to `/new`, control states, and a responsive incognito viewport matrix.
- Credential values: not persisted.
- Browser profile/session storage: temporary profile removed after capture and not persisted.
