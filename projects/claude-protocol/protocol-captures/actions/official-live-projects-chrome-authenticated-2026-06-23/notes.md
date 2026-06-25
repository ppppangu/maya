# Official live Projects Chrome authenticated shape

- Capture status: official Claude Projects opened in Google Chrome with the user's existing logged-in profile and returned the authenticated `/projects` route.
- Persisted data boundary: shape-only. Request bodies, response bodies, header values, cookies, browser storage, browser profile data, reusable identifiers, and raw historical chat/project titles are not persisted.
- Path identifiers are generalized to `:organization_uuid`, `:account_uuid`, or `:uuid`; Cloudflare challenge paths are redacted.
- One unsafe account/billing boundary path observed during startup fan-out was omitted from persisted network records.
- Network shape preserves route probe, `app_start`, sync settings, Projects legacy list, Projects v2 list, Projects count, account invites, discoverable organizations, cowork/settings/access, Claude Code user settings, experience config, i18n, manifest, and redacted Cloudflare challenge records.
