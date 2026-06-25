# Official Chrome Chat + Sidebar Capture

Captured in Google Chrome on the logged-in official `claude.ai` web app at 1707x876, DPR 1.5.

- Sidebar expanded `nav` width is 288px; closed `nav` width is 48.792px.
- Closed `Open sidebar` uses the glyph sequence `U+E0DD U+E0DF`; expanded `Close sidebar` uses `U+E0DD`.
- Product links `Code` and `Design` were visible for this account, so local UI keeps those links controlled by capability data.
- Controlled chat send used a short prompt and persisted only protocol shape metadata. Raw request bodies, response bodies, credential values, browser storage, and profile data were not written.
- Completion protocol uses `POST /api/organizations/:organizationId/chat_conversations/:conversationId/completion` with `accept: text/event-stream`, followed by title generation and conversation-detail readback.
