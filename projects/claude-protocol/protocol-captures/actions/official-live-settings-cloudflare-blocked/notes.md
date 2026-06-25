# Official live Settings blocked shape

- Capture source: in-app browser attempted Claude Settings entry after official Projects gate.
- Result: Cloudflare/security/login gate appeared before authenticated Settings API data was available.
- Credential values, browser storage, request bodies, response bodies, and dynamic Cloudflare challenge values are not persisted.
- Official account/billing/subscription/delete boundary paths are excluded from the persisted shape record.
- This record preserves the official visible blocker state and network/resource shape so the next authenticated pass has a stable safety baseline.
