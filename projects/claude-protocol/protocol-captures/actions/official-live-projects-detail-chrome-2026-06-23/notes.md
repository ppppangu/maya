# Official live Projects detail Chrome shape

- Capture status: official Claude Project detail opened in Google Chrome with the user's existing logged-in profile.
- Route boundary: persisted as `/project/:project_uuid`; raw project, account, organization, file, document, sync, and knowledge identifiers are generalized.
- Persisted data boundary: shape-only. Request bodies, response bodies, header values, cookies, browser storage, browser profile data, raw project/chat titles, reusable identifiers, and screenshots are not persisted.
- Network shape preserves endpoint, method, status, query-key, safe header-name, and body-omission metadata for the detail reload fan-out.
- `network-focused-001.ndjson` preserves safe request/response type trees for key Project list/detail subresources (`projects_v2`, count, detail, accounts, permissions, docs, syncs, files, conversations, and the automatic sync trigger) with raw request/response bodies omitted.
- The official page automatically issued `POST /api/organizations/:organization_uuid/projects/:project_uuid/sync` during reload; it is recorded as an observed automatic page fan-out, with no request body or header values persisted and no user-submitted official mutation.
