#!/usr/bin/env node

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';
import { workspacePackageRegistry } from './workspace-package-registry.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const requiredDocs = [
  {
    path: 'README.md',
    h1: '# maya',
    includes: [
      '.docs/verification.md',
      '.docs/release-governance.md',
      '.docs/architecture/workspace-composition.md',
      '.docs/architecture/workspace-composition-decisions.md',
      '.docs/architecture/docs-web-decisions.md',
      '.docs/architecture/docs-web-ia.md',
      '.docs/architecture/docs-web-source-policy.md',
      '.docs/architecture/docs-web-api-reference-runway.md',
      '.docs/architecture/workspace-composition-module-authoring.md',
      '.docs/architecture/workspace-composition-security-trust.md',
      '.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md',
      '.docs/architecture/workspace-composition-kernel.md',
      '.docs/architecture/workspace-composition-react-render-runtime.md',
      '.docs/architecture/workspace-composition-surface-migration-map.md',
      '.docs/architecture/workspace-composition-v0-roadmap.md',
      '.docs/architecture/workspace-composition-linear-backlog.md',
      '.docs/guides/workspace-composition-10-minute-developer-happy-path.md',
      'defines scoped client/test `ReactRenderRuntime`',
      'the deferred SSR boundary',
      'SECURITY.md',
      'CHANGELOG.md',
      '.github/CODEOWNERS',
      '.docs/packages/assistant-composition.md',
      '.docs/packages/assistant-ui.md',
      '.docs/packages/claude-workspace.md',
      '.docs/packages/data-lab-module.md',
      '.docs/packages/assistant-protocol.md',
      '.docs/agent-native/capability-map.md',
      '.docs/security/supply-chain.md',
    ],
    forbidden: [
      '## Verification',
      '`pnpm verify` runs protocol contract checks',
      '`pnpm release:gate` runs a frozen install',
    ],
  },
  {
    path: '.docs/README.md',
    h1: '# Maya Documentation Scaffold',
    includes: [
      'packages/assistant-composition.md',
      'packages/assistant-ui.md',
      'packages/claude-workspace.md',
      'packages/data-lab-module.md',
      'packages/assistant-protocol.md',
      'architecture/workspace-composition.md',
      'architecture/workspace-composition-decisions.md',
      'architecture/docs-web-decisions.md',
      'architecture/docs-web-ia.md',
      'architecture/docs-web-source-policy.md',
      'architecture/docs-web-api-reference-runway.md',
      'architecture/workspace-composition-module-authoring.md',
      'architecture/workspace-composition-security-trust.md',
      'architecture/workspace-composition-namespace-diagnostics-versioning.md',
      'architecture/workspace-composition-kernel.md',
      'architecture/workspace-composition-react-render-runtime.md',
      'canonical scoped client/test React render runtime',
      'deferred SSR boundary spec',
      'architecture/workspace-composition-surface-migration-map.md',
      'architecture/workspace-composition-v0-roadmap.md',
      'architecture/workspace-composition-linear-backlog.md',
      'guides/workspace-composition-10-minute-developer-happy-path.md',
      'verification.md',
      'release-governance.md',
      'ops/cloudflare-pages-docs.md',
      'ops/cloudflare-pages-storybook.md',
      'ops/release-deploy-runbook.md',
      'ops/secrets-and-environments.md',
      'ops/smoke-checks.md',
      'agent-native/capability-map.md',
      'security/supply-chain.md',
      '../SECURITY.md',
      '../CHANGELOG.md',
      '../.github/CODEOWNERS',
      'pnpm verify:docs-dx',
      'pnpm verify:docs-site',
      'pnpm verify:verification-docs',
      'pnpm build:packages',
      'pnpm verify:package-registry',
      'pnpm smoke:consumer',
      'node tools/verify-docs-structure.mjs',
      'pnpm verify:surface-migration-map',
      'node tools/verify-agent-capability-map.mjs',
      'pnpm security:supply-chain',
      'Summaries can include `checkedAt` timestamps for audit logs',
      'This section is not the release-readiness checklist',
      'release readiness lives in `release-governance.md`',
      '`pnpm pack:dry-run`, `pnpm security:supply-chain`, and `pnpm release:gate` are release decision points documented in `release-governance.md`',
      'The `.docs` tree is the only package documentation source',
      '@maya/assistant-composition`, `@maya/assistant-ui`, and `@maya/assistant-protocol` keep `"files": ["dist", "LICENSE"]',
      'tools/workspace-package-registry.mjs',
      '`npmPublishable` and `publicAbiSnapshot`',
      '@maya/claude-workspace` is a private product-kit package with WCP-019 descriptors, runtime builder, and WCP-025 workspace-private consumer smoke',
      '@maya/data-lab-module` is a private WCP-021 sample module',
      'v0 Package Support Matrix',
      'workspace-private validation/example packages',
      'Run `pnpm build:packages` before standalone `pnpm smoke:consumer` from a clean workspace',
      'composition/protocol/UI are checked as packed tarball consumers',
      'the WCP-023 guide consumer and WCP-025 product-kit consumer use workspace-private Claude workspace and Data Lab package entrypoints',
      'Root release governance, security policy, changelog, and ownership files document repository operations only',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition.md',
    h1: '# Workspace Composition Architecture',
    includes: [
      'Modules declare. Host resolves. Composer composes. Render runtime executes UI.',
      'Module declares contract.',
      'Host resolves runtime.',
      'workspace-private package',
      'pnpm --filter your-host add @maya/data-lab-module@workspace:*',
      'external npm installability opens only when the package registry marks it `npmPublishable`',
      '@maya/assistant-composition',
      '@maya/assistant-ui',
      '@maya/claude-workspace',
      '.docs/packages/claude-workspace.md',
      'The system is modeled around module instances, not packages.',
      'Modules are UI adapters for host capabilities. They are not state containers.',
      'Modules declare contracts. Hosts resolve runtime.',
      'workspace-composition-module-authoring.md',
      'workspace-composition-surface-migration-map.md',
      'data-lab-prod:configuration-surfaces/connection',
      'Phase one supports high-cohesion extension points',
      'Modules should not hard-code where their settings appear in the UI.',
      'WorkspaceComposition',
      'typed opaque render handles',
      'No global render registry or import-time auto-registration is allowed in phase one.',
      'B-Lite Runtime Helper',
      'The React facade snippets below are future target shapes, not current runnable imports.',
      '{...workspaceControllers}',
      'Migration Stages',
      'Closed And Remaining Decisions',
      'descriptor-level composition policy only',
      'diagnostic registry, `CompositionPolicy` JSON shape, `AssistantWorkspaceCompositionInput` controller shape',
      'SSR contract for `ReactRenderRuntime`',
      'future untrusted external module architecture',
    ],
    forbidden: [
      'pnpm add @maya/data-lab-module',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-decisions.md',
    h1: '# Workspace Composition Decision Register',
    includes: [
      'Host resolves runtime.',
      'Composer composes structure.',
      'Render runtime executes UI.',
      'ClaudeWorkspace packages product defaults.',
      'Modules are trusted React UI adapters, not state/runtime owners.',
      'WCP-ADR-001: Responsibility Split',
      'WCP-ADR-002: Headless Composition Package',
      'WCP-ADR-003: Opaque Render Handles',
      'WCP-ADR-004: Scoped React Render Runtime',
      'WCP-ADR-005: Module Instance Is The Unit',
      'WCP-ADR-006: Module Contributions Are Namespaced',
      'WCP-ADR-007: Modules Do Not Own Persistent State',
      'WCP-ADR-008: Grants Are UI Activation Contracts',
      'WCP-ADR-009: Build-Time Trusted React Modules',
      'WCP-ADR-010: Explicit v0 Composition Policy',
      'descriptor-level ownership replacement through explicit composition policy',
      'WCP-ADR-011: No Local Built-In Page Patching',
      'WCP-ADR-012: No Default Text Message Override In v0',
      'WCP-ADR-013: Semantic Configuration And Integration Surfaces',
      'WCP-ADR-014: One Pipeline, Two Facades',
      'WCP-ADR-015: Diagnostics Are Product Inputs',
      'WCP-ADR-016: CSS Is Scoped To Assistant UI',
      'Reopen Process',
      'Owner approval follows `.github/CODEOWNERS` for `.docs/architecture` unless superseded by an explicit Linear project owner',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-surface-migration-map.md',
    h1: '# Workspace Composition Surface Migration Map',
    includes: [
      'WCP-014',
      'Descriptor-To-Render Shell Parity',
      'Host resolves runtime.',
      'Composer composes structure.',
      'Render runtime executes UI.',
      'ClaudeWorkspace packages product defaults.',
      'Modules are trusted React UI adapters, not state/runtime owners.',
      'tools/workspace-surface-migration-map.mjs',
      'pnpm verify:surface-migration-map',
      '`route-render-switch`',
      '`settings-dialog-rendering`',
      '`customize-directory-and-custom-connector`',
      '`transcript-default-message-rendering`',
      '`message-appenders`',
      '`message-host-owned-controls`',
      '`protocol-tool-cards`',
      '`generic-tool-fallback-in-protocol-stack`',
      '`protocol-activity-cards`',
      '`workspace-status-and-non-ready-fallbacks`',
      '`public-built-in-page-replacement-api`',
      '`default-user-assistant-text-override`',
      '`dynamic-and-hash-route-contributions`',
      '`generic-tool-renderer-claim`',
      '`runtime-untrusted-plugin-loading`',
      '`suspense-loading-as-runtime-fallback`',
      'first safe visual parity milestone',
      'forty-nine search items',
      'forty-four required render handles',
      'no second documentation truth',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-module-authoring.md',
    h1: '# Workspace Composition Module Authoring',
    includes: [
      'WCP-002: Write module authoring spec v0',
      'WCP-ADR-003',
      'WCP-ADR-004',
      'WCP-ADR-005',
      'WCP-ADR-006',
      'WCP-ADR-007',
      'WCP-ADR-008',
      'WCP-ADR-009',
      'WCP-ADR-015',
      'WCP-ADR-016',
      'trusted build-time npm packages',
      'Package Exports',
      'Module Factory',
      'Module Contract',
      'Render Pack Subentry',
      'CSS Subentry',
      'Host-Owned State Boundary',
      'Compatibility Metadata',
      'fixture-module-authoring-package-exports',
      'WCP-022 Module Conformance Checklist',
      'pnpm verify:module-conformance',
      'pnpm verify:sample-module:conformance',
      'css.aui-root-scope',
      'diagnostics.missing-render-pack',
      'packageId',
      'packageVersion',
      'instanceId',
      'root export has no React import',
      'global render registry',
      'module-owned persistent storage',
      'Claude workspace React facade plus Claude built-in render-pack and CSS exports remain future product-kit convenience work',
      'Duplicate Truth Boundary',
    ],
    forbidden: [
      'until that package lands',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-security-trust.md',
    h1: '# Workspace Composition Security And Trust Model',
    includes: [
      'WCP-004: Write security and trust model v0',
      'WCP-ADR-007',
      'WCP-ADR-008',
      'WCP-ADR-009',
      'WCP-ADR-016',
      'trusted build-time npm packages',
      'frontend grants are UI activation contracts',
      'backend and host policy enforce real authorization',
      'host and backend enforce real authorization',
      'modules must not receive real secrets',
      'host redacts',
      'remote ESM',
      'runtime untrusted installs',
      'Prohibited Code Loading Paths',
      'Diagnostic Redaction',
      'Host Responsibilities',
      'Module Responsibilities',
      'Render Runtime Trust Boundary',
      'Conformance Checks',
      'WCP-007 establishes the `@maya/assistant-composition` headless package boundary',
      'WCP-008 extends that boundary with core type contracts',
      'WCP-009 adds namespace validation fixtures',
      'WCP-010 adds policy validation fixtures',
      'WCP-024 opens composition as the public headless contract package',
      '.aui-root',
      '--aui-*',
      'Duplicate Truth Boundary',
    ],
    forbidden: [
      'allowBuilds',
      'publishConfig.access',
      'files": ["dist", "LICENSE"]',
      'GitHub Actions SHA-pinning rules',
      'dependency range allowlists',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md',
    h1: '# Workspace Composition Namespace, Diagnostics, And Versioning',
    includes: [
      'WCP-003: Write namespace, diagnostics, and versioning spec',
      'WCP-ADR-003',
      'WCP-ADR-006',
      'WCP-ADR-015',
      'canonicalContributionKey',
      'instanceId = lower-alnum *( lower-alnum | "-" )',
      'route path',
      'rendererClaim',
      'WorkspaceDiagnostic',
      'Diagnostic Code Registry',
      'compositionSchemaVersion',
      'moduleApiVersion',
      'renderHandleVersion',
      'diagnosticSchemaVersion',
      'Golden Fixture Matrix',
      'Duplicate Truth Rule',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-kernel.md',
    h1: '# Workspace Composition Kernel',
    includes: [
      'WCP-005: Write composition kernel spec v0',
      'WCP-ADR-001',
      'WCP-ADR-002',
      'WCP-ADR-010',
      'WCP-ADR-014',
      'WCP-ADR-015',
      'composeWorkspace(input: ComposeWorkspaceInput): ComposeWorkspaceResult',
      'composeWorkspace({ builtins, modules, policy })',
      'CompositionPolicy',
      'policySchemaVersion',
      'hide',
      'reorder',
      'replace',
      'pathAlias',
      'rendererOverride',
      'ComposeWorkspaceResult',
      'WorkspaceComposition',
      'requiredRenderHandles',
      'compositionSchemaVersion?:',
      'If `policy` is omitted, the composer uses an empty v0 policy',
      'a provided policy object with a missing or unsupported `policySchemaVersion` is a structural error',
      'Policy Conflict Rules',
      'activeWhen',
      'only active and effective output surfaces contribute required handles',
      '`requiredRenderHandles` is a unique manifest',
      'Runtime Status And Fallbacks',
      'Golden Fixture Map',
      'fixture-policy-hide-route',
      'fixture-policy-replace-descriptor',
      'fixture-unsupported-policy-schema-version',
      'fixture-policy-hide-excludes-required-handle',
      'fixture-kernel-builtins-and-modules-same-pipeline',
      'Duplicate Truth Boundary',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-react-render-runtime.md',
    h1: '# Workspace Composition React Render Runtime',
    includes: [
      'WCP-006: Write React render runtime spec v0',
      'WCP-ADR-003',
      'WCP-ADR-004',
      'WCP-ADR-014',
      'WCP-ADR-015',
      '@maya/assistant-ui',
      '@maya/assistant-composition',
      'The v0 React render runtime is specified for `@maya/assistant-ui`.',
      'The executable runtime lands in WCP-015, and composition-based `AssistantWorkspace` route rendering lands in WCP-018',
      '`@maya/assistant-composition` may define serializable composition and render-handle types, but it must not import React',
      'ReactRenderRuntime',
      'ReactRenderPack',
      'render handles are opaque',
      'host passes render runtime explicitly',
      '`AssistantWorkspace` must not create a hidden runtime, resolve grants, install modules, discover packs, or mutate global render state.',
      '`AssistantWorkspace` must not accept a generic `controllers` prop or `moduleState` prop',
      'WorkspaceComposition.requiredRenderHandles',
      'validateCoverage',
      'validation is metadata-only',
      'unknown handle behavior',
      'eager versus lazy default policy',
      'Effective preload mode is resolved deterministically',
      'For a preload call, events are emitted in this order',
      'ErrorBoundary',
      'Future SSR support requires a separate decision',
      'preload',
      'Client And Test Modes',
      'Diagnostics Bridge',
      'Prohibited Loading And Discovery',
      'WCP-006 applies WCP-004 prohibited code-loading policy to React render-runtime execution.',
      'It does not define a second forbidden-path list',
      'fixture-render-runtime-missing-handle',
      'fixture-render-runtime-preload-terminal-states',
      'fixture-render-runtime-multi-workspace-isolation',
      'Duplicate Truth Boundary',
    ],
    forbidden: [
      'pnpm add @maya/assistant-ui react react-dom',
      '| Package path | Use when | Exported symbols |',
      'WCP-HANDLE-001',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-v0-roadmap.md',
    h1: '# Workspace Composition Platform v0 Roadmap',
    includes: [
      'Phase 0: Decision Freeze And Specs',
      'Phase 1: Headless Composition Kernel',
      'Phase 2: Claude Built-Ins As Contributions',
      'Phase 3: Scoped React Render Runtime',
      'Phase 4: Composition-Based Workspace Rendering',
      'Phase 5: Developer Module Happy Path',
      'Phase 6: Release Gates And Documentation',
      'createClaudeWorkspaceRuntime(...)` plus `AssistantWorkspace` path',
      'future `ClaudeWorkspace`/`ClaudeWorkspaceRenderer` facades',
      'workspace package classification registry',
      'Host resolves runtime.',
      'Composer composes structure.',
      'Render runtime executes UI.',
      'ClaudeWorkspace packages product defaults.',
      'Modules are trusted React UI adapters, not state/runtime owners.',
    ],
  },
  {
    path: '.docs/architecture/workspace-composition-linear-backlog.md',
    h1: '# Workspace Composition Platform v0 Linear Backlog',
    includes: [
      'Project name: Maya Workspace Composition Platform v0',
      'WCP-001: Publish canonical decision register',
      'WCP-002: Write module authoring spec v0',
      'WCP-003: Write namespace, diagnostics, and versioning spec',
      'WCP-004: Write security and trust model v0',
      'WCP-005: Write composition kernel spec v0',
      'WCP-006: Write React render runtime spec v0',
      'WCP-007: Scaffold `@maya/assistant-composition`',
      'WCP-015: Implement `ReactRenderRuntime` foundation',
      'WCP-021: Build first-party sample module',
      'Top Five Start Issues',
      'Closed By Canonical Specs',
      'Remaining Open Decisions',
      'future closed/extended registry for `RenderHandle.kind` values',
      'SSR contract for `ReactRenderRuntime`',
      'future untrusted external module architecture',
    ],
    forbidden: [
      'exact diagnostic code registry',
      'exact `CompositionPolicy` JSON shape',
      'exact structured grant schema',
      'exact package versioning strategy',
      'Exact controller shape for composition-based `AssistantWorkspace`',
    ],
  },
  {
    path: '.docs/architecture/docs-web-decisions.md',
    h1: '# Docs Web Decision Register',
    includes: [
      '.docs owns canonical project, package, architecture, verification, release, and security content.',
      '.docs/ops owns Cloudflare Pages and Storybook deployment runbooks.',
      'apps/docs owns the Docusaurus website shell, navigation, visual presentation, static assets, headers, and generated view.',
      'DOCS-ADR-001: Docusaurus App Boundary',
      'DOCS-ADR-002: Docs Production Domain',
      'DOCS-ADR-003: Storybook Standalone Domain',
      'DOCS-ADR-004: API Reference Runway',
      'DOCS-ADR-005: Static Site V0',
      'DOCS-ADR-006: Explicit Source Of Truth',
      'DOCS-ADR-007: No Committed Cloudflare Secrets',
      'DOCS-ADR-008: Apps Docs Owns Presentation Only',
      'do not iframe Storybook into Docusaurus',
      'do not hand-write disposable symbol tables',
      'do not commit a second hand-maintained copy',
      'Reopen Process',
    ],
  },
  {
    path: '.docs/architecture/docs-web-ia.md',
    h1: '# Docs Web Information Architecture',
    includes: [
      'Routes are semantic and stable',
      '`apps/docs/.generated/docs` is a build output',
      'Storybook is linked as an external executable component-state surface at `storybook.mayadev.cloud`',
      '| generated public homepage | `/` | Developer onboarding landing page |',
      '| `.docs/architecture/workspace-composition-module-authoring.md` | `/architecture/workspace-composition-module-authoring` | Module authoring spec |',
      '| `.docs/ops/cloudflare-pages-docs.md` | `/ops/cloudflare-pages-docs` | Docs deploy runbook |',
      '| generated component states index | `/reference/component-states` | Storybook component-state preview entry |',
      'Search is static and local, generated from the Docusaurus content view without Algolia, Typesense, or another hosted service.',
      '| generated API export-map index | `/reference/api` | Package export-map reference with symbol generation deferred |',
      'Start: generated overview, module happy path, package chooser, and component preview entry',
      'Packages: public packages first, then workspace-private validation packages',
      'Operations & Governance: verification, release, supply chain, and docs-site maintenance runbooks',
      'workspace-composition-linear-backlog.md',
      'Linear planning source, not public product documentation',
      'A document may move from `omit` to `publish` only when',
      '`docs-web-source-policy.md` and `apps/docs/scripts/prepare-content.mjs` are updated in the same change',
    ],
  },
  {
    path: '.docs/architecture/docs-web-source-policy.md',
    h1: '# Docs Web Source-Of-Truth Policy',
    includes: [
      'without creating a second committed documentation truth',
      'Cloudflare Pages and Storybook deployment runbooks',
      '`apps/docs` is the canonical source for:',
      'static headers and assets',
      'apps/docs/.generated/docs',
      'apps/docs/.generated` is ignored and never committed',
      '| generated public homepage | `publish` | Developer onboarding page at `/` |',
      '| `.docs/README.md` | `link` | Authored repository docs inventory; not mirrored as the public homepage |',
      '| `.docs/architecture/workspace-composition-linear-backlog.md` | `omit` | Linear planning source stays out of public navigation |',
      'presentation-only cards, diagrams, and status strips generated by `apps/docs`',
      'When changing Cloudflare Pages or Storybook deployment runbooks, edit `.docs/ops`.',
      'website-specific deployment runbooks in `.docs/ops`',
      'must not be hand-edited',
    ],
    forbidden: [
      '- Cloudflare Pages and Storybook deployment runbooks\n- API export-map reference',
    ],
  },
  {
    path: '.docs/architecture/docs-web-api-reference-runway.md',
    h1: '# Docs Web API Reference Runway',
    includes: [
      'The API reference route exists in v0, but generated API reference pages do not.',
      'v0 publishes only a placeholder at `/reference/api`',
      'package `exports` maps',
      'built `.d.ts` files from package `dist`',
      'tools/workspace-package-registry.mjs',
      'apps/docs/.generated/docs/reference/api/',
      'publicAbiSnapshot: true',
      'no TypeDoc dependency',
      'no declaration parser',
      'no hand-written symbol pages',
      'reopening DOCS-ADR-004',
    ],
  },
  {
    path: '.docs/ops/cloudflare-pages-docs.md',
    h1: '# Cloudflare Pages Docs Runbook',
    includes: [
      'docs.mayadev.cloud',
      'Cloudflare Pages project | `maya-docs`',
      'Build command | `pnpm docs:build`',
      'Build output directory | `apps/docs/build`',
      'Build system version | v3',
      '`NODE_VERSION` | `24.9.0`',
      '`PNPM_VERSION` | `10.18.3`',
      'Keep `NODE_VERSION` aligned with `.node-version` and `PNPM_VERSION` aligned with the root `packageManager`.',
      'pnpm install --frozen-lockfile',
      'pnpm verify:docs-site',
      'apps/docs/static/_headers',
      '.docs/ops/smoke-checks.md',
      'v0 does not document a direct-upload command',
      'Do not use unpinned `pnpm dlx wrangler` in release documentation',
    ],
  },
  {
    path: '.docs/ops/cloudflare-pages-storybook.md',
    h1: '# Cloudflare Pages Storybook Runbook',
    includes: [
      'storybook.mayadev.cloud',
      'Cloudflare Pages project | `maya-storybook`',
      'Build command | `pnpm verify:ui-storybook-build`',
      'Build output directory | `.tmp/storybook/assistant-ui`',
      'Build system version | v3',
      '`NODE_VERSION` | `24.9.0`',
      '`PNPM_VERSION` | `10.18.3`',
      'Keep `NODE_VERSION` aligned with `.node-version` and `PNPM_VERSION` aligned with the root `packageManager`.',
      '.tmp/storybook/assistant-ui/index.html',
      '.tmp/storybook/assistant-ui/iframe.html',
      '.tmp/storybook/assistant-ui/index.json',
      '.tmp/storybook/assistant-ui/_headers',
      'projects/claude-ui/storybook-static-headers',
      'Do not iframe Storybook into Docusaurus',
    ],
  },
  {
    path: '.docs/ops/release-deploy-runbook.md',
    h1: '# Docs And Storybook Release Deploy Runbook',
    includes: [
      'pnpm verify:docs-site',
      'pnpm verify:ui-storybook-build',
      'pnpm verify:docs-dx',
      'pnpm security:supply-chain',
      '`maya-docs` Pages project',
      '`maya-storybook` Pages project',
      'Docs and Storybook may deploy independently',
      'apps/docs/build/_headers',
      '.tmp/storybook/assistant-ui/_headers',
      'projects/claude-ui/storybook-static-headers',
      'Storybook `index.json` smoke result',
    ],
  },
  {
    path: '.docs/ops/secrets-and-environments.md',
    h1: '# Docs Web Secrets And Environments',
    includes: [
      'Docs web v0 should not require secrets to build locally.',
      'pnpm verify:docs-site',
      'pnpm verify:ui-storybook-build',
      'CLOUDFLARE_API_TOKEN',
      'CLOUDFLARE_ACCOUNT_ID',
      'Do not commit them to the repository.',
      'apps/docs/docusaurus.config.ts',
      'apps/docs/static/_headers',
      'docs.mayadev.cloud',
      'storybook.mayadev.cloud',
    ],
  },
  {
    path: '.docs/ops/smoke-checks.md',
    h1: '# Docs And Storybook Smoke Checks',
    includes: [
      'curl -I https://docs.mayadev.cloud/',
      'curl -I https://docs.mayadev.cloud/packages/assistant-ui',
      'curl -I https://docs.mayadev.cloud/reference/component-states',
      'curl -I https://docs.mayadev.cloud/reference/api',
      'curl -I https://storybook.mayadev.cloud/',
      'curl -I https://storybook.mayadev.cloud/iframe.html',
      'curl -I https://storybook.mayadev.cloud/index.json',
      'https://storybook.mayadev.cloud/?path=/docs/assistant-ui-public-components--docs',
      'security headers from `apps/docs/static/_headers` are present',
      'security headers from `projects/claude-ui/storybook-static-headers` are present',
      'apps/docs/build/reference/component-states.html',
      'apps/docs/build/reference/api.html',
      '.tmp/storybook/assistant-ui/_headers',
      'Open or update the Linear issue',
    ],
  },
  {
    path: '.docs/release-governance.md',
    h1: '# Release Governance',
    includes: [
      '.docs/verification.md',
      '.docs/security/supply-chain.md',
      '.docs/packages',
      '.github/CODEOWNERS',
      'Release Checklist',
      'v0 Known Limitations',
      'Remaining Open Decisions',
      'Docs index',
      'Package support',
      'Package artifacts',
      'Docs and DX',
      'Final gate',
      'pnpm verify:docs-dx',
      'pnpm verify:surface-migration-map',
      'node tools/verify-agent-capability-map.mjs',
      'pnpm verify:verification-docs',
      'pnpm pack:dry-run',
      'pnpm smoke:consumer',
      'node tools/verify-docs-structure.mjs',
      'node tools/verify-docs-api-parity.mjs',
      'pnpm security:supply-chain',
      'pnpm release:gate',
      'tools/gate-commands.mjs',
      'must not duplicate the full release-gate command graph',
      'end-user plugin marketplace',
      'remote ESM',
      'iframe execution',
      'automatic render pack discovery',
      'ClaudeWorkspace` and `ClaudeWorkspaceRenderer` React facades',
      'non-route Claude built-in render pack exports and `@maya/claude-workspace/styles.css`',
      '@maya/claude-workspace` and `@maya/data-lab-module` npm publishability',
      'SSR contract for `ReactRenderRuntime`',
      'diagnostic registry, `CompositionPolicy` JSON shape, `AssistantWorkspaceCompositionInput` controller shape',
      'future untrusted external modules',
      'CHANGELOG.md',
      'SECURITY.md',
      'When npm publish runs from a semver tag',
      'When npm publish runs from `main`',
      'tools/workspace-package-registry.mjs',
      '@maya/assistant-composition`, `@maya/assistant-protocol`, and `@maya/assistant-ui`',
      'Package API classifiers use the highest reported level',
      'must not choose a lower level for a published package',
      'Package-root changelogs are intentionally not used',
      'package-root `README.md`',
      'Release artifacts must not carry duplicate documentation truth',
      '.docs/packages/assistant-composition.md',
      'routes review for publishable packages, workspace-private product/sample packages',
      '.docs/packages/claude-workspace.md',
      '.docs/packages/data-lab-module.md',
    ],
    forbidden: [
      'pnpm build:packages && pnpm verify:built && pnpm verify:a11y-keyboard',
      'the full release-gate command graph is',
    ],
  },
  {
    path: 'SECURITY.md',
    h1: '# Security Policy',
    includes: [
      '@maya/assistant-composition',
      '@maya/claude-workspace',
      '@maya/data-lab-module',
      '@maya/assistant-ui',
      '@maya/assistant-protocol',
      '.docs/security/supply-chain.md',
      'https://github.com/ppppangu/maya/security/advisories/new',
      'CHANGELOG.md',
      '.docs/release-governance.md',
      'static docs and supply-chain checks',
    ],
  },
  {
    path: 'CHANGELOG.md',
    h1: '# Changelog',
    includes: [
      'workspace-level release, security, governance, and user-facing changes',
      '.docs/packages/',
      'package-root changelogs are intentionally not used',
      '## Unreleased',
      'WCP-026 release checklist, v0 package support matrix, known limitations',
      'Use `Unreleased` for merged changes that have not been tagged',
    ],
  },
  {
    path: '.github/CODEOWNERS',
    h1: '# Repository Owners',
    includes: [
      '* @ppppangu',
      '/projects/assistant-composition/ @ppppangu',
      '/projects/claude-workspace/ @ppppangu',
      '/projects/data-lab-module/ @ppppangu',
      '/projects/claude-ui/ @ppppangu',
      '/projects/claude-protocol/ @ppppangu',
      '/.docs/guides/ @ppppangu',
      '/.docs/security/ @ppppangu',
      '/tools/workspace-package-registry.mjs @ppppangu',
      '/tools/verify-package-registry.mjs @ppppangu',
      '/tools/verify-public-api-surface.mjs @ppppangu',
      '/tools/module-conformance-checklist.mjs @ppppangu',
      '/tools/verify-module-conformance.mjs @ppppangu',
      '/tools/verify-sample-module.mjs @ppppangu',
      '/tools/verify-sample-module-conformance.test.mjs @ppppangu',
      '/tools/verify-source-boundaries.mjs @ppppangu',
      '/tools/verify-supply-chain.mjs @ppppangu',
    ],
  },
  {
    path: '.docs/verification.md',
    h1: '# Maya Verification Guide',
    includes: [
      '`pnpm build` builds the composition, Claude workspace, Data Lab sample module, protocol, UI, Docusaurus docs site, web, and backend packages',
      '`pnpm verify:full` runs `pnpm build`, web/UI bundle budgets, UI render budgets, and then `pnpm verify:built`',
      '`pnpm release:gate` runs a frozen install, early clean/source-boundary gates, package build and boundary checks',
      'public `.d.ts` release-impact classification',
      'highest required level',
      'WCP-013 Claude built-in descriptor fixtures',
      'WCP-019 Claude workspace runtime builder',
      'WCP-021 first-party Data Lab sample module',
      'WCP-025 product-kit consumer',
      'Claude built-in route/settings parity',
      'WCP-014 source-level map',
      'WCP-023 guide consumer without source-path imports',
      'pnpm verify:claude-workspace-runtime',
      'docs/DX checks, supply-chain checks, and the final git diff plus untracked-file clean check',
      '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence',
      '`pnpm verify:chat-surface` compares controlled local Chat create/follow-up browser smoke evidence',
      '`pnpm verify:surface-migration-map` validates the WCP-014 source-level map',
      '`pnpm verify:claude-workspace-runtime` guards the WCP-019 product-kit builder boundary',
      '`pnpm verify:sample-module` guards the WCP-021 first-party module happy path',
      '`pnpm verify:sample-module:conformance` runs WCP-022 black-box failure fixtures',
      '`pnpm verify:module-conformance` guards the WCP-022 module conformance checklist wiring',
      'The WCP-023 happy path guide lives under `.docs/guides`',
      'Coverage details and evidence ids are intentionally not duplicated here',
    ],
    forbidden: [
      'now also includes',
      'the current suite checks',
      'currently checks',
      'also guards',
      '2026-06-',
    ],
  },
  {
    path: '.docs/guides/workspace-composition-10-minute-developer-happy-path.md',
    h1: '# Workspace Composition 10-Minute Developer Happy Path',
    includes: [
      'Final App Usage',
      'createClaudeWorkspaceRuntime',
      'ClaudeWorkspace` and `ClaudeWorkspaceRenderer` React facades are still deferred',
      'v0 Workspace-Private Example',
      'not an external npm install guide for `@maya/claude-workspace` or `@maya/data-lab-module`',
      'External consumers should install only the public packages',
      'documented workspace package exports',
      'createClaudeBuiltinRouteRenderPack({ routeSurface })',
      'createClaudeWorkspaceRouteOnlyPolicy()',
      'v0 still does not publish built-in page replacement, DOM patching, or page-internal slot APIs',
      'AssistantWorkspace',
      'AssistantWorkspaceRouteRenderSurface',
      'createDataLabModule',
      'defineDataLabRuntime',
      'bindDataLabModuleRuntime',
      'createDataLabRenderPack',
      '@maya/data-lab-module/styles.css',
      'data-lab-prod',
      'tool:data_lab.query',
      'Choose An instanceId',
      'What The Host Owns',
      'UI activation contracts, not security boundaries',
      'Missing Render Pack Troubleshooting',
      'WCP-HANDLE-001',
      'Runnable Smoke Path',
      'route-only policy and the built-in route render pack factory',
      'composeWorkspace',
      'createReactRenderRuntime',
      'wcp-023-smoke:main.tsx',
      'wcp-023-smoke:runtime.tsx',
      '.docs/packages/claude-workspace.md',
      '.docs/packages/data-lab-module.md',
      '.docs/architecture/workspace-composition-module-authoring.md',
      '.docs/architecture/workspace-composition-kernel.md',
      '.docs/architecture/workspace-composition-react-render-runtime.md',
      'The canonical v0 known limitations live in `.docs/release-governance.md`',
      'plugin marketplace',
      'iframe sandbox',
      'remote ESM',
      'runtime untrusted installs',
      'local patching of built-in pages',
    ],
    forbidden: [
      'module-owned persistent storage',
    ],
  },
  {
    path: '.docs/packages/assistant-composition.md',
    h1: '# Assistant Composition Package',
    includes: [
      '@maya/assistant-composition',
      'public headless composition contract package',
      'publishable as the shared headless contract',
      'Claude Workspace and Data Lab remain workspace-private in v0',
      '## Install',
      'pnpm add @maya/assistant-composition',
      "composeWorkspace({ builtins: [], modules: [] })",
      '## Headless Boundary',
      'Host applications resolve module runtime',
      '@maya/assistant-composition` composes workspace structure',
      '@maya/assistant-ui` executes React rendering',
      'no React, DOM, CSS, fetch, storage, host adapter, backend adapter, or browser API dependency belongs here',
      '.docs/architecture/workspace-composition-kernel.md',
      '.docs/architecture/workspace-composition-react-render-runtime.md',
      '## Public Core Type Exports',
      '@maya/assistant-composition/package.json',
      'AssistantCompositionApiVersion',
      'AssistantCompositionPackageInfo',
      'AssistantCompositionPackageLayer',
      'AssistantCompositionPackageStatus',
      'AppliedCompositionPolicyGraph',
      'CompositionPolicyGraph',
      'CompositionPolicyApplicationResult',
      'CompositionPolicyValidationResult',
      'ComposeWorkspaceInput',
      'ComposeWorkspaceResult',
      'ModuleContract',
      'ResolvedModuleRuntime',
      'ResolvedModuleInstance',
      'WorkspaceComposition',
      'RenderHandle',
      'WorkspaceDiagnosticCode',
      'SupportedCompositionVersions',
      '`ready`',
      '`readOnly`',
      '`needsConfiguration`',
      '`unauthorized`',
      '`disabled`',
      '`error`',
      'render handles cannot carry executable UI',
      '`hide`',
      '`reorder`',
      '`replace`',
      '`pathAlias`',
      '`rendererOverride`',
      '## Policy Validation And Application',
      'validateCompositionPolicy',
      'applyCompositionPolicy',
      'composeWorkspace',
      'Invalid policy is atomic',
      '## Composition Kernel',
      'WCP-011 fixtures',
      'WCP-013 fixtures',
      'fixture-claude-builtins-default-composition',
      'fixture-kernel-builtins-and-modules-same-pipeline',
      'fixture-builtin-any-non-ready-fallback-omitted',
      'builtin-claude-workspace',
      'status-specific built-in fallback surfaces',
      'WCP-011 policy fixtures continue to cover built-in `hide` and `replace` behavior',
      'requiredRenderHandles',
      '## Namespace Validation',
      'validateWorkspaceNamespace',
      'duplicate module instances',
      'protected default text renderer claims',
      'assistantCompositionApiVersion',
      'assistantCompositionPackageInfo',
      'getAssistantCompositionPackageInfo',
      'WorkspaceComposition',
      'WCP-011',
      'pnpm build:composition',
      'pnpm --filter @maya/assistant-composition typecheck',
      'pnpm --filter @maya/assistant-composition test',
      'pnpm --filter @maya/assistant-composition pack:check',
      'pnpm verify:package-registry',
      'node tools/verify-public-api-surface.mjs',
      'node tools/verify-docs-api-parity.mjs',
      'no second documentation truth',
      'tarball is limited to `dist`, `LICENSE`, and `package.json`',
    ],
    forbidden: [
      '## Peer Dependencies',
      '## Subentry Import Matrix',
    ],
  },
  {
    path: '.docs/packages/assistant-ui.md',
    h1: '# Assistant UI Package',
    includes: [
      '@maya/assistant-ui',
      'production-grade React workspace UI package',
      '@maya/assistant-ui/workspace',
      '@maya/assistant-ui/routes',
      'Workspace Composition Boundary',
      '@maya/claude-workspace',
      'owner for Claude product defaults',
      'WCP-019 adds its private package root for descriptors and the deterministic runtime builder',
      'Non-route Claude built-in render pack exports remain deferred',
      'must not import `@maya/claude-workspace`',
      'AssistantWorkspace',
      'API Change Scope',
      'The public package API includes export specifiers',
      'Private source paths, Storybook fixtures, host adapters, generated reports, and `.tmp` artifacts are outside the package API',
      'snapshots bundled `.d.ts` files and classifies declaration changes',
      'Byte-only declaration changes',
      'Adding optional view-model fields',
      'adding required fields',
      'highest reported level',
      'Production Readiness / Adoption Playbook',
      'Full assistant workspace',
      'Focused assistant surface',
      'Shared or signed-out surface',
      'Token or route integration',
      'Storybook product states',
      'consumer smoke',
      'Host-specific notes link back to this guide',
      'tools/verify-agent-capability-map.mjs',
      'no duplicate docs',
    ],
    forbidden: [
      'assistant workspace product kit',
      'Use the package as a product kit',
      'Claude render packs. WCP-019',
    ],
  },
  {
    path: '.docs/packages/claude-workspace.md',
    h1: '# Claude Workspace Package',
    includes: [
      '@maya/claude-workspace',
      'WCP-019 implements a private package root',
      'Implemented In WCP-019',
      'Implemented In WCP-025',
      'Deferred Beyond WCP-019',
      'v0 Installability',
      'This package is not installable from npm in v0',
      'consumed only by monorepo hosts, workspace-private guide consumers, and workspace-private smoke consumers from built workspace output',
      'Possible publishability opens only if `tools/workspace-package-registry.mjs` explicitly changes its `npmPublishable` classification to `true`',
      'Host applications resolve runtime',
      '@maya/assistant-composition` composes workspace structure',
      '@maya/assistant-ui` executes React rendering through a scoped render runtime',
      '@maya/claude-workspace` packages Claude Web product defaults',
      'Dependency Boundary',
      '@maya/assistant-composition',
      '@maya/assistant-ui',
      'must not depend on',
      '@maya/assistant-protocol',
      'projects/web',
      'projects/claude-webbackend',
      'builtin-claude-workspace',
      'Owned Product Defaults',
      'Descriptor Fixture Boundary',
      'fixture-claude-builtins-default-composition',
      'fixture-kernel-builtins-and-modules-same-pipeline',
      'fixture-builtin-any-non-ready-fallback-omitted',
      'fixture-builtin-module-route-conflict-diagnostic',
      'fixture-builtin-module-renderer-conflict-diagnostic',
      'fixture-builtin-owner-shape-diagnostics',
      'seven routes',
      'five status-specific fallback surfaces',
      'pnpm verify:claude-builtins-fixture-parity',
      'pnpm verify:surface-migration-map',
      'Export Status',
      'createClaudeWorkspaceRuntime',
      'workspace-private product-kit consumer smoke',
      'claudeWorkspaceBuiltins',
      'claudeWorkspaceBuiltinOwner',
      'claudeWorkspaceDefaultPolicy',
      'requires explicit render packs',
      'does not discover packages',
      'does not mutate a global render registry',
      'does not resolve grants',
      'does not render React',
      '{...workspaceControllers}',
      'ClaudeWorkspace',
      'ClaudeWorkspaceRenderer',
      '@maya/claude-workspace/styles.css',
      'Runtime Builder',
      'must not bypass `composeWorkspace`',
      'Render Pack Ownership',
      'Host-Owned Runtime',
      'Frontend grants remain UI activation contracts',
      'Current Surface Migration Map',
      '.docs/architecture/workspace-composition-surface-migration-map.md',
      'Descriptor-To-Render Shell Parity',
      'first safe visual parity milestone',
      'runtime-untrusted-plugin-loading',
      'suspense-loading-as-runtime-fallback',
      'pnpm verify:claude-workspace-runtime',
      'no second documentation truth',
    ],
    forbidden: [
      'pnpm add @maya/claude-workspace',
      'npm install @maya/claude-workspace',
      'yarn add @maya/claude-workspace',
      'bun add @maya/claude-workspace',
    ],
  },
  {
    path: '.docs/packages/data-lab-module.md',
    h1: '# Data Lab Module Package',
    includes: [
      '@maya/data-lab-module',
      'WCP-021',
      'first-party trusted sample module',
      'v0 Installability',
      'This package is not installable from npm in v0',
      'consumed only by monorepo hosts, workspace-private guide consumers, and workspace-private smoke consumers from built workspace output',
      'Possible publishability opens only if `tools/workspace-package-registry.mjs` explicitly changes its `npmPublishable` classification to `true`',
      'Module root declares',
      'Host resolves runtime',
      'Composer composes structure',
      'React render runtime executes UI',
      '@maya/data-lab-module/render-pack',
      '@maya/data-lab-module/fixtures',
      '@maya/data-lab-module/styles.css',
      'createDataLabModule',
      'bindDataLabModuleRuntime',
      'createDataLabRenderPack',
      'createClaudeWorkspaceRuntime',
      'multi-instance',
      'does not own persistent state',
      'Frontend grants remain UI activation contracts',
      'pnpm verify:sample-module',
      'pnpm verify:sample-module:conformance',
      'pnpm verify:module-conformance',
      'styles.no-forbidden-global-css',
      'runtime.missing-pack-diagnostic',
      'no second spec',
    ],
    forbidden: [
      'plugin marketplace',
      'remote ESM',
      'iframe sandbox',
      'pnpm add @maya/data-lab-module',
      'npm install @maya/data-lab-module',
      'yarn add @maya/data-lab-module',
      'bun add @maya/data-lab-module',
    ],
  },
  {
    path: '.docs/packages/assistant-protocol.md',
    h1: '# Assistant Protocol Package',
    includes: [
      '@maya/assistant-protocol',
      '@maya/assistant-protocol/official',
      'officialChatCompletionRequestBody',
      'officialChatStreamPayloadBody',
      'second documentation truth',
    ],
  },
  {
    path: '.docs/agent-native/capability-map.md',
    h1: '# Agent-Native Capability Map',
    includes: [
      '| Controller | Callback | Protocol | Backend | Evidence | Status |',
      'AssistantWorkspaceShellController',
      'AssistantWorkspaceChatController',
      'AssistantWorkspaceProjectsController',
      'AssistantWorkspaceSettingsController',
      'AssistantWorkspaceArtifactsController',
      'AssistantWorkspaceDirectoryController',
      '`implemented`',
      '`local-ui`',
      '`manual-boundary`',
    ],
  },
  {
    path: '.docs/security/supply-chain.md',
    h1: '# Supply Chain Rules',
    includes: [
      'static and offline',
      'description',
      'license',
      'repository.directory',
      'workspace:*',
      'postinstall',
      'duplicate truth',
      '.docs/release-governance.md',
      'SECURITY.md',
      'CHANGELOG.md',
      '.github/CODEOWNERS',
      '.tmp/reports/supply-chain.json',
      'pnpm security:supply-chain',
      'must not replace or duplicate the package consumption guides',
    ],
  },
];

await main();

async function main() {
  for (const doc of requiredDocs) {
    await checkDoc(doc);
  }
  await checkDiagnosticCodeRegistry();
  await checkCompositionDocsNoStaleCoreTypeShapes();
  await checkHappyPathGuideImportBoundaries();
  await checkDocsIndexPackageSupportMatrix();
  await checkReleaseGovernanceDoesNotDuplicateReleaseGraph();
  await checkCodeowners();

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    docs: requiredDocs.map((doc) => doc.path),
    failures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function checkDoc(doc) {
  const absolutePath = path.join(workspace, doc.path);
  const exists = await fileExists(absolutePath);
  compareEquals(`${doc.path}.exists`, true, exists);
  if (!exists) return;

  const content = await readFile(absolutePath, 'utf8');
  const lines = content.split(/\r?\n/);
  compareEquals(`${doc.path}.h1`, doc.h1, lines[0]);
  compareEquals(`${doc.path}.nonEmpty`, true, content.trim().length > 0);
  compareEquals(`${doc.path}.noTabs`, false, /\t/.test(content));
  compareEquals(`${doc.path}.noTodoMarkers`, false, /\b(?:TODO|TBD|FIXME)\b/i.test(content));

  for (const expected of doc.includes) {
    compareEquals(`${doc.path}.includes:${expected}`, true, content.includes(expected));
  }
  for (const forbidden of doc.forbidden ?? []) {
    compareEquals(`${doc.path}.excludes:${forbidden}`, false, content.includes(forbidden));
  }
  checkNoDuplicatePackageDocs(doc.path, content);
}

function checkNoDuplicatePackageDocs(docPath, content) {
  if (docPath.startsWith('.docs/packages/')) return;

  for (const forbidden of [
    'pnpm add @maya/assistant-ui react react-dom',
    '| Package path | Use when | Exported symbols |',
    '| Peer | Range | Required | Notes |',
    '## Subentry Import Matrix',
    '## Peer Dependencies',
  ]) {
    compareEquals(`${docPath}.noPackageGuideCopy:${forbidden}`, false, content.includes(forbidden));
  }
}

async function checkHappyPathGuideImportBoundaries() {
  const docPath = '.docs/guides/workspace-composition-10-minute-developer-happy-path.md';
  const content = await readFile(path.join(workspace, docPath), 'utf8');
  const codeBlocks = extractFencedCodeBlocks(content);
  const markedBlocks = {
    main: extractMarkedCodeBlock(content, 'wcp-023-smoke:main.tsx'),
    runtime: extractMarkedCodeBlock(content, 'wcp-023-smoke:runtime.tsx'),
  };
  compareEquals(`${docPath}.smokeBlocks.main.present`, true, markedBlocks.main.length > 0);
  compareEquals(`${docPath}.smokeBlocks.runtime.present`, true, markedBlocks.runtime.length > 0);

  const imports = codeBlocks.flatMap((block) => importSpecifiers(block));
  const mainImports = importSpecifiers(markedBlocks.main);
  const runtimeImports = importSpecifiers(markedBlocks.runtime);
  compareEquals(`${docPath}.imports.includesAssistantUiStyles`, true, imports.includes('@maya/assistant-ui/styles.css'));
  compareEquals(`${docPath}.imports.includesDataLabStyles`, true, imports.includes('@maya/data-lab-module/styles.css'));
  compareEquals(`${docPath}.imports.includesClaudeWorkspaceRoot`, true, imports.includes('@maya/claude-workspace'));
  compareEquals(`${docPath}.imports.includesDataLabRenderPack`, true, imports.includes('@maya/data-lab-module/render-pack'));
  compareEquals(`${docPath}.smokeBlocks.main.importsAssistantUiStyles`, true, mainImports.includes('@maya/assistant-ui/styles.css'));
  compareEquals(`${docPath}.smokeBlocks.main.importsDataLabStyles`, true, mainImports.includes('@maya/data-lab-module/styles.css'));
  compareEquals(`${docPath}.smokeBlocks.main.importsClaudeWorkspaceRoot`, true, mainImports.includes('@maya/claude-workspace'));
  compareEquals(`${docPath}.smokeBlocks.main.importsDataLabRenderPack`, true, mainImports.includes('@maya/data-lab-module/render-pack'));
  compareEquals(`${docPath}.smokeBlocks.runtime.importsCompositionRoot`, true, runtimeImports.includes('@maya/assistant-composition'));
  compareEquals(`${docPath}.smokeBlocks.runtime.importsRenderRuntime`, true, runtimeImports.includes('@maya/assistant-ui/render-runtime'));

  for (const forbidden of [
    '@maya/claude-workspace/styles.css',
    '@maya/assistant-composition/src',
    '@maya/assistant-composition/dist',
    '@maya/assistant-ui/src',
    '@maya/assistant-ui/dist',
    '@maya/claude-workspace/src',
    '@maya/claude-workspace/dist',
    '@maya/data-lab-module/src',
    '@maya/data-lab-module/dist',
  ]) {
    compareEquals(
      `${docPath}.imports.noForbidden:${forbidden}`,
      [],
      imports.filter((specifier) => specifier === forbidden || specifier.startsWith(`${forbidden}/`)),
    );
  }
}

function extractFencedCodeBlocks(markdown) {
  const blocks = [];
  const pattern = /```(?:ts|tsx)\r?\n([\s\S]*?)\r?\n```/g;
  let match;
  while ((match = pattern.exec(markdown))) blocks.push(match[1]);
  return blocks;
}

function extractMarkedCodeBlock(markdown, marker) {
  const markerText = `<!-- ${marker} -->`;
  const markerIndex = markdown.indexOf(markerText);
  if (markerIndex < 0) return '';
  const afterMarker = markdown.slice(markerIndex + markerText.length);
  return afterMarker.match(/```(?:ts|tsx)\r?\n([\s\S]*?)\r?\n```/)?.[1] ?? '';
}

function importSpecifiers(source) {
  const specifiers = [];
  const staticPattern = /\bimport\s+(?:[^'"()]*?\s+from\s*)?['"]([^'"]+)['"]/g;
  const dynamicPattern = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  const exportPattern = /\bexport\s+(?:[^'"()]*?\s+from\s*)['"]([^'"]+)['"]/g;
  for (const pattern of [staticPattern, dynamicPattern, exportPattern]) {
    let match;
    while ((match = pattern.exec(source))) specifiers.push(match[1]);
  }
  return specifiers;
}

async function checkCodeowners() {
  const codeownersPath = path.join(workspace, '.github', 'CODEOWNERS');
  const content = await readFile(codeownersPath, 'utf8');
  const activeRules = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/));
  const activeRuleMap = new Map(activeRules.map(([pattern, ...owners]) => [pattern, owners.join(' ')]));

  for (const [pattern, owners] of [
    ['*', '@ppppangu'],
    ['/apps/docs/', '@ppppangu'],
    ['/projects/assistant-composition/', '@ppppangu'],
    ['/projects/claude-workspace/', '@ppppangu'],
    ['/projects/data-lab-module/', '@ppppangu'],
    ['/projects/claude-ui/', '@ppppangu'],
    ['/projects/claude-protocol/', '@ppppangu'],
    ['/.github/', '@ppppangu'],
    ['/.docs/guides/', '@ppppangu'],
    ['/.docs/ops/', '@ppppangu'],
    ['/.docs/security/', '@ppppangu'],
    ['/tools/verify-docs-structure.mjs', '@ppppangu'],
    ['/tools/verify-docs-site-source.mjs', '@ppppangu'],
    ['/tools/verify-docs-api-parity.mjs', '@ppppangu'],
    ['/tools/verify-claude-workspace-runtime.mjs', '@ppppangu'],
    ['/tools/workspace-package-registry.mjs', '@ppppangu'],
    ['/tools/verify-package-registry.mjs', '@ppppangu'],
    ['/tools/module-conformance-checklist.mjs', '@ppppangu'],
    ['/tools/verify-module-conformance.mjs', '@ppppangu'],
    ['/tools/verify-sample-module.mjs', '@ppppangu'],
    ['/tools/verify-sample-module-conformance.test.mjs', '@ppppangu'],
    ['/tools/verify-source-boundaries.mjs', '@ppppangu'],
    ['/tools/verify-agent-capability-map.mjs', '@ppppangu'],
    ['/tools/verify-public-api-surface.mjs', '@ppppangu'],
    ['/tools/verify-supply-chain.mjs', '@ppppangu'],
    ['/projects/claude-ui/storybook-static-headers', '@ppppangu'],
  ]) {
    compareEquals(`.github/CODEOWNERS.activeRule:${pattern}`, owners, activeRuleMap.get(pattern));
  }
}

async function checkDocsIndexPackageSupportMatrix() {
  const docsIndex = await readFile(path.join(workspace, '.docs', 'README.md'), 'utf8');
  const supportMatrix = markdownSection(docsIndex, '## v0 Package Support Matrix');
  const publishableNames = sortedPackageNames(workspacePackageRegistry.filter((pkg) => pkg.npmPublishable));
  const workspacePrivateNames = sortedPackageNames(workspacePackageRegistry.filter((pkg) => pkg.workspacePrivateConsumer));
  const appPrivateNames = sortedPackageNames(
    workspacePackageRegistry.filter((pkg) => !pkg.npmPublishable && !pkg.workspacePrivateConsumer),
  );

  compareIncludes(
    'docsIndex.supportMatrix.publishableListFromRegistry',
    supportMatrix,
    `only ${formatMarkdownList(publishableNames)} are registry-publishable packages`,
  );
  compareIncludes(
    'docsIndex.supportMatrix.workspacePrivateListFromRegistry',
    supportMatrix,
    `${formatMarkdownList(workspacePrivateNames)} are workspace-private validation/example packages`,
  );
  compareIncludes(
    'docsIndex.supportMatrix.appPrivateListFromRegistry',
    supportMatrix,
    `${formatMarkdownList(appPrivateNames)} are app-private`,
  );

  for (const pkg of workspacePackageRegistry) {
    compareIncludes(`docsIndex.supportMatrix.includes:${pkg.name}`, supportMatrix, pkg.name);
  }
}

async function checkReleaseGovernanceDoesNotDuplicateReleaseGraph() {
  const governance = await readFile(path.join(workspace, '.docs', 'release-governance.md'), 'utf8');
  const releaseCommands = gateSequences.release ?? [];
  const repeatedCommands = releaseCommands.filter((command) => governance.includes(command));
  const allowedCommandMentions = new Set([
    'pnpm verify:docs-dx',
    'pnpm security:supply-chain',
    'pnpm release:gate',
    'pnpm pack:dry-run',
    'pnpm smoke:consumer',
  ]);
  const disallowedCommands = repeatedCommands.filter((command) => !allowedCommandMentions.has(command));

  compareEquals('releaseGovernance.noFullReleaseCommandGraph', [], disallowedCommands);
  compareAtMost('releaseGovernance.allowedReleaseCommandMentions', repeatedCommands.length, allowedCommandMentions.size);
}

function sortedPackageNames(packages) {
  return packages.map((pkg) => pkg.name).sort((left, right) => left.localeCompare(right));
}

function formatMarkdownList(names) {
  const quoted = names.map((name) => `\`${name}\``);
  if (quoted.length <= 1) return quoted.join('');
  if (quoted.length === 2) return `${quoted[0]} and ${quoted[1]}`;
  return `${quoted.slice(0, -1).join(', ')}, and ${quoted.at(-1)}`;
}

function markdownSection(markdown, heading) {
  const start = markdown.indexOf(heading);
  if (start === -1) return '';
  const rest = markdown.slice(start);
  const nextHeading = rest.slice(heading.length).search(/\n## /);
  return nextHeading === -1 ? rest : rest.slice(0, heading.length + nextHeading);
}

async function checkDiagnosticCodeRegistry() {
  const diagnosticSpecPath = '.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md';
  const diagnosticCodePattern = /\bWCP-(?:STRUCT|NS|ROUTE|RENDERER|VERSION|POLICY|HANDLE)-\d{3}\b/g;
  const registryRowPattern = /^\| `(WCP-(?:STRUCT|NS|ROUTE|RENDERER|VERSION|POLICY|HANDLE)-\d{3})` \|/gm;

  const registryContent = await readFile(path.join(workspace, diagnosticSpecPath), 'utf8');
  const registryCodes = [...registryContent.matchAll(registryRowPattern)].map((match) => match[1]);
  compareEquals(`${diagnosticSpecPath}.diagnosticCodes.present`, true, registryCodes.length > 0);
  compareEquals(
    `${diagnosticSpecPath}.diagnosticCodes.unique`,
    registryCodes.length,
    new Set(registryCodes).size,
  );

  const architectureDocs = await readdir(path.join(workspace, '.docs', 'architecture'));
  for (const filename of architectureDocs) {
    if (!filename.endsWith('.md')) continue;
    const docPath = path.posix.join('.docs/architecture', filename);
    if (docPath === diagnosticSpecPath) continue;
    const content = await readFile(path.join(workspace, docPath), 'utf8');
    const matches = content.match(diagnosticCodePattern) ?? [];
    compareEquals(`${docPath}.noDiagnosticCodesOutsideRegistry`, [], matches);
  }
}

async function checkCompositionDocsNoStaleCoreTypeShapes() {
  const architectureOverviewPath = '.docs/architecture/workspace-composition.md';
  const architectureOverview = await readFile(path.join(workspace, architectureOverviewPath), 'utf8');
  for (const { name, pattern } of [
    { name: 'old-module-contributions-type', pattern: /\bModuleContributions\b/ },
    { name: 'old-runtime-missing-type', pattern: /\bModuleRuntimeMissing\b/ },
    { name: 'old-runtime-action-type', pattern: /\bModuleRuntimeAction\b/ },
    { name: 'old-resolved-module-derived-type', pattern: /\btype\s+ResolvedModuleInstance\s*=\s*ModuleInstance\s*&/ },
    { name: 'old-resolved-module-runtime-field', pattern: /\bruntime\s*:\s*ModuleRuntime\b/ },
    { name: 'old-handle-module-instance-field', pattern: /\bmoduleInstanceId\?\s*:/ },
    { name: 'old-handle-trust-tier-field', pattern: /\btrustTier\?\s*:/ },
    { name: 'old-handle-preload-field', pattern: /\bpreload\?\s*:/ },
  ]) {
    const match = architectureOverview.match(pattern)?.[0] ?? null;
    compareEquals(`${architectureOverviewPath}.noStaleCoreTypeShape:${name}`, null, match);
  }

  for (const docPath of [
    '.docs/architecture/workspace-composition-kernel.md',
    '.docs/architecture/workspace-composition-module-authoring.md',
    '.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md',
    '.docs/architecture/workspace-composition-react-render-runtime.md',
  ]) {
    const content = await readFile(path.join(workspace, docPath), 'utf8');
    for (const fieldName of ['data', 'metadata', 'details']) {
      const pattern = new RegExp(`\\b${fieldName}\\??\\s*:\\s*Record<string, unknown>`);
      const match = content.match(pattern)?.[0] ?? null;
      compareEquals(`${docPath}.jsonOnlyFieldNotUnknownRecord:${fieldName}`, null, match);
    }
  }
}

async function fileExists(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile();
  } catch {
    return false;
  }
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareIncludes(name, actual, expected) {
  const ok = Array.isArray(actual) ? actual.includes(expected) : String(actual).includes(expected);
  checks.push({ name, ok, expected, actual: ok });
}

function compareExcludes(name, actual, forbidden) {
  const ok = !String(actual).includes(forbidden);
  checks.push({ name, ok, forbidden, actual: !ok });
}

function compareAtMost(name, actual, maximum) {
  checks.push({ name, ok: Number(actual) <= maximum, maximum, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
