# Supply Chain Rules

The Maya workspace keeps supply-chain checks static and offline. The verifier intentionally avoids package installation, registry lookups, browser runs, and network requests.

## Package Metadata

Every `projects/*/package.json` package must declare:

- `description`;
- `license`;
- `homepage` and `bugs.url` for publishable packages;
- `repository.type`;
- `repository.url`;
- `repository.directory`;
- `keywords`.

Publishable public packages must use a valid SPDX license and must not combine `publishConfig.access: "public"` with `UNLICENSED`. The current public component-library remediation uses MIT, backed by the root `LICENSE` file. Private workspace-only packages may remain `UNLICENSED`.

Publishable package `homepage` values point to the canonical `.docs/packages/*` consumption guide for that package. Package-root README files are still disallowed so there is no duplicate truth.

## Dependency Specs

Dependency ranges must stay registry or workspace scoped. The static verifier rejects specs that begin with `http:`, `https:`, `git:`, `github:`, `git+`, `file:`, or `link:` because those forms bypass the normal lockfile and registry review path.

`workspace:*` is allowed for internal package links.

## Lifecycle Scripts

Project packages may keep local build, typecheck, dev, start, preview, prepack, and pack-check scripts. Install-time scripts such as `postinstall`, `preinstall`, `install`, and `prepare` are rejected in project package manifests because they execute during dependency installation.

## Package Contents

Publishable packages keep `"files": ["dist", "LICENSE"]`. Canonical package docs live under `.docs`; package-root `README.md`, `dist/docs/*`, and `docs/*` are not allowed as package documentation sources because they create duplicate truth. Package tarball smokes also reject those duplicate documentation files.

Run:

```sh
node tools/verify-supply-chain.mjs
node tools/smoke-consumer.mjs --pack-only
```

`node tools/verify-supply-chain.mjs` also writes `.tmp/reports/supply-chain.json` for CI artifact upload.

## Workflow Actions

GitHub Actions must be pinned to commit SHAs in `.github/workflows/*.yml`. Keep a short comment with the human version tag above each pinned action so upgrades are reviewable without reintroducing tag drift.

CI reads the Node runtime from `.node-version`. npm publish is manual, protected by the `npm-publish` environment, and guarded to `main` or semver `v*` tags. A semver tag must match both publishable package versions before the workflow can publish. The publish workflow must run `pnpm release:gate` for the exact commit before any dry-run or real publish step. It grants `id-token: write` for npm provenance, defaults to `npm publish --provenance --dry-run`, and only runs real `npm publish --provenance` steps when the manual `dry_run` input is disabled.
