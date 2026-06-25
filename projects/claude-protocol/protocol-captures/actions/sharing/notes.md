# sharing

- Completion seed status: 200
- Share create status: 201
- Share revoke status: 200
- Public route after revoke status: 410
- Public `/share/:id` reads the organization-scoped shared-chat conversation detail endpoint and does not add a summary request after a revoked detail response.
- Credential values: not persisted.
- Browser profile/session storage: not used or persisted.
- The shared-chat conversation and response text are controlled local mock data.
