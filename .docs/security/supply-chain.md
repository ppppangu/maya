# Supply Chain Rules

The Maya workspace keeps supply-chain checks static and offline. The verifier intentionally avoids package installation, registry lookups, browser runs, and network requests.

## Package Metadata

Every `projects/*/package.json` package must declare:

- `description`;
- `license`;
- `repository.type`;
- `repository.url`;
- `repository.directory`;
- `keywords`.

The current repository does not include a license file, so package metadata uses `UNLICENSED` until a real license is added.

## Dependency Specs

Dependency ranges must stay registry or workspace scoped. The static verifier rejects specs that begin with `http:`, `https:`, `git:`, `github:`, `git+`, `file:`, or `link:` because those forms bypass the normal lockfile and registry review path.

`workspace:*` is allowed for internal package links.

## Lifecycle Scripts

Project packages may keep local build, typecheck, dev, start, preview, prepack, and pack-check scripts. Install-time scripts such as `postinstall`, `preinstall`, `install`, and `prepare` are rejected in project package manifests because they execute during dependency installation.

## Package Contents

Publishable packages keep `"files": ["dist"]`. Canonical package docs live under `.docs`; package-root `README.md`, `dist/docs/*`, and `docs/*` are not allowed as package documentation sources because they create duplicate truth. Package tarball smokes also reject those duplicate documentation files.

Run:

```sh
node tools/verify-supply-chain.mjs
node tools/smoke-consumer.mjs --pack-only
```

`node tools/verify-supply-chain.mjs` also writes `.tmp/reports/supply-chain.json` for CI artifact upload.

## Workflow Actions

GitHub Actions must be pinned to commit SHAs in `.github/workflows/release-gate.yml`. Keep a short comment with the human version tag above each pinned action so upgrades are reviewable without reintroducing tag drift.
