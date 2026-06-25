# official-live-settings-privacy-chrome-2026-06-24

- Google Chrome authenticated read-only shape capture for Claude Settings Privacy at `/new#settings/data-privacy-controls`.
- Confirms the current official Privacy page has `How we protect your data`, `How we use your data`, `Location metadata`, `Help improve our AI models`, `Export data`, `Shared chats`, and `Memory preferences` rows.
- Confirms `Location metadata` and `Help improve our AI models` render as checked switch controls, while `Export data`, `Shared chats`, and `Memory preferences` render action buttons.
- Network shape includes safe endpoint/header-name metadata for the Settings Privacy fan-out, including `sync/settings`, `account_profile`, `memory/settings`, `notification/preferences`, `kyc_status`, and `app_start`; request bodies, response bodies, header values, browser storage, browser profile data, and screenshots are not persisted.
