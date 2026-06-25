# official-live-settings-account-sessions-chrome-2026-06-23

- Source is official Google Chrome `https://claude.ai/new#settings/account`, not localhost.
- Captures the official Account Active sessions table: 4 visible session rows, 744px table width at 1707x876, 32x32 More buttons.
- Official menu behavior observed: non-current session More opens `Terminate`; current session More opens `Log out`.
- Network event shape captured for `GET /api/auth/sessions/list-active?page=1&per_page=10&application_slug=claude-ai`: 200 JSON Fetch, safe request/response header names, and official `data`/`pagination` response shape; body values are not persisted.
- Request/response header values, credential values, browser profile data, browser storage, request bodies, and response bodies are not persisted.
- No screenshot is persisted in this official evidence. A generated crop was inspected and removed because it showed official `/new` composer content rather than Settings Account; local localhost Settings screenshots remain under `settings-visual` and are not official screenshots.
