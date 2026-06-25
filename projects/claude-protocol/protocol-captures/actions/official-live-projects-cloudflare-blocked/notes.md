# Official live Projects blocked shape

- Capture source: in-app browser on Claude Projects.
- Result: page redirected to a Cloudflare/security/login gate before Projects API data was available.
- Credential values, browser storage, request bodies, response bodies, and dynamic Cloudflare challenge path/header values are not persisted.
- Official account/billing/subscription/delete boundary paths are excluded from the persisted shape record.
- This record preserves the official visible blocker state and network shape so the next authenticated/manual verification pass has a stable safety baseline.
- 2026-06-23 in-app browser retry: `https://claude.ai/projects` initially exposed the official Projects shell title, then redirected to `/login?from=...` with Cloudflare "Performing security verification"; no CAPTCHA solve, credential header, Cookie, browser storage, Ray ID, request body, or response body was persisted.

