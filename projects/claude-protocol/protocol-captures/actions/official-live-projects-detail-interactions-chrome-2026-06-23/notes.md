# Official live Projects detail interactions Chrome shape

- Capture status: official Claude Project detail opened in Google Chrome with the user's existing logged-in profile.
- Route boundary: persisted as `/project/:project_uuid`; raw project, chat, account, organization, file, document, sync, and knowledge identifiers are generalized.
- Interactions covered: Project detail action menu, Edit details dialog with Cancel, Archive confirmation with Cancel/Escape/no confirm, Delete confirmation with Cancel/no confirm, composer Add files/connectors entrypoint, and Project instructions dialog with Cancel.
- Persisted data boundary: shape-only. Request bodies, response bodies, header values, cookies, browser storage, browser profile data, raw project/chat titles, reusable identifiers, and screenshots are not persisted.
- Official destructive or mutating confirmations were not submitted: no Edit save, no Instructions save, no Archive confirm, no Delete confirm.
- Network shape preserves endpoint, method, status, query-key, safe header-name, and body-omission metadata only. Automatic page fan-out POSTs may be observed but are marked automatic and body/header values are omitted.
