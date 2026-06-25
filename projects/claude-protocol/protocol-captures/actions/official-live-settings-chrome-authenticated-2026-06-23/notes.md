# Official live Settings Chrome authenticated shape

- Captured from Google Chrome logged-in official Claude route using shape-only recording.
- Route probe was `/settings`; the visible app resolved to `/new#settings/[section]` with the Settings dialog open.
- Network evidence preserves method, origin, generalized path, query-key names, status, resource type, MIME type, and header-name sets after credential-name filtering. Header values, bodies, cookies, Authorization, browser storage, browser profile data, and reusable account identifiers are not persisted.
- Settings sidebar evidence preserves safe visible structure only: Settings items plus the current Customize group (Skills, Connectors, Plugins). Sidebar chat titles, account/profile data, input values, and raw organization/account identifiers are excluded.
- Unsafe account/billing/subscription/delete boundary paths were omitted before persistence; omitted count: 2.
- Firebase/FCM registration token paths were omitted before persistence; omitted count: 3.
