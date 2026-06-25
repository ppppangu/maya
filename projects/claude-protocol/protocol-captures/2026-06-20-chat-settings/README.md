# 2026-06-20 Chat and Settings Capture

Raw capture directory:

```txt
C:\Users\meidi\.codex\automations\claude-web-uiux\captures\2026-06-20T00-33-40-550Z
```

This repo copy is intentionally a distilled index. The raw files contain full request and response headers, request bodies, JSON responses, and SSE stream bodies.

## Actions Covered

1. Reloaded `https://claude.ai/new`.
2. Sent a simple chat prompt: `Protocol capture ping: reply with exactly pong.`
3. Navigated to `https://claude.ai/customize#settings/profile`.

## Observed Chat Lifecycle

1. `POST /api/organizations/{organization_id}/chat_conversations/{conversation_id}/completion`
   - Request includes `prompt`, `timezone`, `locale`, `model`, `effort`, `thinking_mode`, `tools`, `turn_message_uuids`, `attachments`, `files`, `sync_sources`, `rendering_mode`, and `create_conversation_params`.
   - Response is `text/event-stream`.
   - Observed events: `conversation_ready`, `message_start`, `content_block_start`, repeated `content_block_delta`, `content_block_stop`, `message_delta`, `message_limit`, `message_stop`.
2. `GET /api/organizations/{organization_id}`
3. `GET /api/organizations/{organization_id}/memory`
4. `POST /api/organizations/{organization_id}/chat_conversations/{conversation_id}/title`
   - Request shape: `{ message_content, recent_titles }`
   - Response shape: `{ title }`
5. `GET /api/organizations/{organization_id}/artifacts/{conversation_or_artifact_id}/versions?source=w`
   - Response shape: `{ artifact_versions: [] }`
6. `GET /api/organizations/{organization_id}/chat_conversations/{conversation_id}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=eventual`
7. `GET /api/organizations/{organization_id}/chat_conversations/{conversation_id}?tree=True&rendering_mode=messages&render_all_tools=true&consistency=strong`

## Observed Customize Startup Fanout

1. `GET /edge-api/bootstrap/{organization_id}/app_start?statsig_hashing_algorithm=djb2&growthbook_format=sdk&include_system_prompts=false`
2. `GET /api/organizations/{organization_id}/sync/settings`
   - Response is an array of sync integration entries, not an app settings object.
3. `GET /api/organizations/{organization_id}/projects?include_harmony_projects=true&limit=30&starred=true`
4. `GET /api/accounts/{account_id}/invites`
5. `GET /api/organizations/{organization_id}/marketplaces/list-default-marketplaces`
6. `GET /api/organizations/discoverable`
7. `GET /api/billing/{organization_id}/gift/purchase_eligibility`
8. `GET /api/organizations/{organization_id}/overage_spend_limit`
9. `GET /api/organizations/{organization_id}/cowork_settings`
10. `GET /api/claude_code/organizations/{organization_id}/user_settings`
11. `GET /api/bootstrap/{organization_id}/current_user_access`
12. `GET /api/organizations/{organization_id}/experiences/claude_web?locale=en-US`
13. `GET /api/organizations/{organization_id}/memory/settings`
14. `GET /api/organizations/{organization_id}/plugins/list-plugins?enabled_only=true`
15. `GET /api/organizations/{organization_id}/marketplaces/list-account-marketplaces`

## Implementation Decisions From This Capture

1. Preserve the official `turn_message_uuids` through the mock backend so reloaded conversation details can keep the human and assistant message ids from the completion request.
2. Return official read-only shapes for `title`, `memory`, `memory/settings`, `sync/settings`, `account invites`, `plugins/list-plugins`, `cowork_settings`, default marketplaces, and artifact versions.
3. Keep frontend UI state internal, but make the workspace adapter accept official flat conversation details and map them back to `ConversationDetail`.
