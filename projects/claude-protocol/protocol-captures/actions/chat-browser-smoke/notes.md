# chat-browser-smoke

- Controlled local browser smoke for Chat `/new` to `/chat/:id` create and follow-up flows.
- Starts the local mock backend, local Vite web app, and a temporary headless Chrome profile.
- Uses local mock stream scenario `mermaid_code_table` so Mermaid/code/table content is controlled and not official claude.ai content.
- Captures completion request body shapes, SSE event order, DOM transcript/action-bar controls, Mermaid SVG rendering, conversation detail readback, user-message privacy readback, screenshot, and the official responsive viewport matrix imported from `officialResponsiveViewportMatrix`.
- The first completion must carry `create_conversation_params`; the follow-up must carry `parent_message_uuid` and omit `create_conversation_params`.
- Credential values: not persisted.
- Browser profile/session storage: temporary profile removed after capture and not persisted.
