# Workspace Composition Platform v0 Linear Backlog

Project name: Maya Workspace Composition Platform v0

Project summary: Ship the first developer-facing workspace composition platform for Maya using trusted build-time React modules, a headless composition kernel, scoped render runtime, and Claude product kit defaults.

Project description:

```txt
Core invariant:
Host resolves runtime. Composer composes structure. Render runtime executes UI. ClaudeWorkspace packages product defaults. Modules are trusted React UI adapters, not state/runtime owners.

v0 explicitly excludes plugin marketplace, iframe sandboxing, remote ESM, runtime untrusted installs, and built-in page local patching.
```

Recommended milestones:

- Phase 0: Decision Freeze And Specs
- Phase 1: Headless Composition Kernel
- Phase 2: Claude Built-Ins As Contributions
- Phase 3: Scoped React Render Runtime
- Phase 4: Composition-Based Workspace Rendering
- Phase 5: Developer Module Happy Path
- Phase 6: Release Gates And Documentation

Recommended labels:

- area:composition
- area:render-runtime
- area:claude-workspace
- area:module-ecosystem
- area:security
- area:docs
- area:tests
- phase:0
- phase:1
- phase:2
- phase:3
- phase:4
- phase:5
- phase:6

## Phase 0: Decision Freeze And Specs

### WCP-001: Publish canonical decision register

Problem: the architecture has strong principles but needs locked decisions that future issues can cite.

Scope: publish the decision register with decision IDs, rationale, forbidden drift, and reopen conditions.

Non-goals: implementation code, package creation, or issue-specific design changes.

Acceptance Criteria:

- decision register includes WCP-ADR-001 through WCP-ADR-016
- every decision states forbidden drift
- reopen process is documented
- docs index links to the register

Dependencies: none.

Verification: run docs structure verification and inspect decision links.

Linked decision IDs: WCP-ADR-001 through WCP-ADR-016.

### WCP-002: Write module authoring spec v0

Problem: module packages need a stable authoring contract before sample modules or external modules exist.

Scope: define standard exports, package manifest fields, factory shape, contract shape, render pack export, styles entry, peer dependency expectations, fixtures, and compatibility metadata.

Non-goals: marketplace metadata, module auto-discovery, sandbox policy, or remote loading.

Acceptance Criteria:

- spec includes `packageId`, `packageVersion`, and `instanceId` responsibilities
- spec shows explicit host import and factory usage
- spec states modules cannot own persistent state
- spec describes render pack and CSS subentry expectations

Dependencies: WCP-001.

Verification: docs review plus sample module design review against the spec.

Linked decision IDs: WCP-ADR-005, WCP-ADR-007, WCP-ADR-009, WCP-ADR-016.

### WCP-003: Write namespace, diagnostics, and versioning spec

Problem: conflicts and compatibility need stable machine-readable contracts.

Scope: define canonical ID grammar, route path conflict rules, renderer claim conflict rules, diagnostic code format, severity levels, and schema version fields.

Non-goals: full semver automation or policy DSL.

Acceptance Criteria:

- spec defines `instanceId:localId` namespace grammar
- spec defines route and renderer conflict diagnostics
- spec defines `compositionSchemaVersion`, `moduleApiVersion`, and `renderHandleVersion`
- spec requires diagnostics to be structured and testable

Dependencies: WCP-001.

Verification: golden fixture cases can be listed from the spec.

Linked decision IDs: WCP-ADR-003, WCP-ADR-006, WCP-ADR-015.

### WCP-004: Write security and trust model v0

Problem: grants, permissions, and trust language can be misunderstood as a frontend security boundary.

Scope: document build-time trust assumptions, frontend grant limits, backend enforcement responsibility, secret handling, action model, diagnostic redaction, and prohibited code-loading paths.

Non-goals: iframe sandbox, marketplace review process, remote plugin signing, or backend auth implementation.

Acceptance Criteria:

- spec states grants are UI activation contracts
- spec says modules must not receive real secrets
- spec states host/backend enforce real authorization
- spec bans remote ESM and runtime untrusted installs in v0

Dependencies: WCP-001.

Verification: security docs review and issue template checks for linked security decisions.

Linked decision IDs: WCP-ADR-008, WCP-ADR-009, WCP-ADR-016.

### WCP-005: Write composition kernel spec v0

Problem: the kernel needs a narrow contract before package implementation starts.

Scope: define inputs, outputs, supported contributions, policy operations, diagnostics, fallback entries, and result object shape.

Non-goals: React rendering, runtime resolution, storage, fetch, or product-specific controllers.

Acceptance Criteria:

- spec defines `composeWorkspace({ builtins, modules, policy })`
- spec lists v0 policy operations only
- spec states the package is headless
- spec defines composer result with diagnostics

Dependencies: WCP-001, WCP-003.

Verification: composition fixture list maps to spec sections.

Linked decision IDs: WCP-ADR-001, WCP-ADR-002, WCP-ADR-010, WCP-ADR-015.

### WCP-006: Write React render runtime spec v0

Problem: executable UI resolution needs a scoped runtime contract before `AssistantWorkspace` depends on composition.

Scope: define `ReactRenderRuntime`, `ReactRenderPack`, handle coverage validation, unknown handle fallback, ErrorBoundary policy, preload policy, and diagnostics bridge.

Non-goals: global registry, remote ESM, module federation, automatic render pack discovery, or iframe execution.

Acceptance Criteria:

- spec states render handles are opaque
- spec requires host to pass render runtime explicitly
- spec defines unknown handle behavior
- spec defines eager versus lazy default policy

Dependencies: WCP-003, WCP-005.

Verification: render runtime tests can be derived from the spec.

Linked decision IDs: WCP-ADR-003, WCP-ADR-004, WCP-ADR-014, WCP-ADR-015.

## Phase 1: Headless Composition Kernel

### WCP-007: Scaffold `@maya/assistant-composition`

Problem: the composition kernel needs its own package boundary to prevent UI package gravity.

Scope: add package shell, exports, build target, package metadata, and basic verification wiring.

Non-goals: React rendering, Claude built-ins, or package publishing.

Acceptance Criteria:

- package builds independently
- package has no React, DOM, CSS, fetch, or storage dependency
- package exports only headless types and functions
- workspace verification includes the package

Dependencies: WCP-005.

Verification: build, dependency boundary check, and package metadata check.

Linked decision IDs: WCP-ADR-001, WCP-ADR-002.

### WCP-008: Define core composition types

Problem: implementation needs stable types for module instances, runtime status, contributions, policy, render handles, and composition output.

Scope: add the core type set and schema version fields.

Non-goals: runtime resolution, product controllers, or React components.

Acceptance Criteria:

- types include `ModuleContract`, `ResolvedModuleRuntime`, `ResolvedModuleInstance`, `WorkspaceComposition`, and `RenderHandle`
- runtime status supports ready, read-only, needs-configuration, unauthorized, disabled, and error
- render handles cannot carry executable UI

Dependencies: WCP-007.

Verification: type tests and public API snapshot.

Linked decision IDs: WCP-ADR-003, WCP-ADR-005, WCP-ADR-008.

### WCP-009: Implement namespace and conflict diagnostics

Problem: module collisions must fail predictably instead of depending on import order.

Scope: implement canonical namespace generation and diagnostics for duplicate instances, contribution keys, route paths, and renderer claims.

Non-goals: automatic suffixing, implicit override, or policy DSL.

Acceptance Criteria:

- duplicate `instanceId` reports structured diagnostic
- route path conflict reports owners
- renderer claim conflict reports owners
- no conflict is silently resolved by order

Dependencies: WCP-008.

Verification: golden composition fixtures.

Linked decision IDs: WCP-ADR-006, WCP-ADR-010, WCP-ADR-015.

### WCP-010: Implement explicit v0 policy operations

Problem: hosts need controlled customization without a general patching language.

Scope: support `hide`, `reorder`, `replace`, `pathAlias`, and `rendererOverride` as explicit descriptor-level policy operations.

Non-goals: predicates, scripts, local DOM patching, catch-all override hooks, or public built-in page replacement/local slot APIs.

Acceptance Criteria:

- each operation has deterministic ordering
- invalid policy targets produce diagnostics
- policy cannot silently create missing render handles
- built-ins and modules follow the same policy path

Dependencies: WCP-009.

Verification: policy fixture matrix.

Linked decision IDs: WCP-ADR-010, WCP-ADR-011, WCP-ADR-014.

### WCP-011: Add composition golden fixture suite

Problem: the headless kernel needs cheap, stable tests before UI migration begins.

Scope: add fixtures for success, conflicts, policy changes, runtime statuses, fallbacks, and required render handles.

Non-goals: screenshots, browser tests, or React rendering tests.

Acceptance Criteria:

- fixtures cover all runtime statuses
- fixtures cover route and renderer conflicts
- fixtures assert diagnostics codes
- fixtures assert required render handle manifest

Dependencies: WCP-010.

Verification: unit test command in package and root verification.

Linked decision IDs: WCP-ADR-002, WCP-ADR-015.

## Phase 2: Claude Built-Ins As Contributions

### WCP-012: Define `@maya/claude-workspace` package boundary

Problem: Claude product defaults should not live in the headless kernel or generic UI package.

Scope: document package exports, dependencies, built-in ownership, render pack ownership, and facade responsibilities.

Non-goals: moving every React component immediately or publishing the package.

Acceptance Criteria:

- package depends on composition and UI layers
- product-specific built-ins are owned here
- low-level and high-level facades are named
- no hidden global state is allowed

Dependencies: WCP-005, WCP-006.

Verification: docs review and package boundary plan.

Linked decision IDs: WCP-ADR-001, WCP-ADR-014.

### WCP-013: Model Claude built-ins as descriptors

Problem: current built-in routes and surfaces need to enter the same composer path as modules.

Scope: create descriptors for routes, sidebar, settings, customize, transcript renderers, tool renderers, activity renderers, and fallbacks.

Non-goals: public built-in replacement API or arbitrary built-in page slots.

Acceptance Criteria:

- built-ins can be passed to `composeWorkspace`
- built-in ownership appears in diagnostics
- no special built-in merge path exists outside the composer
- current product behavior remains representable

Dependencies: WCP-012, WCP-010.

Verification: composition snapshot for default Claude workspace.

Linked decision IDs: WCP-ADR-011, WCP-ADR-012, WCP-ADR-014.

### WCP-014: Create migration map for current workspace surfaces

Problem: migration needs a concrete mapping from current source-level surfaces to contribution descriptors.

Scope: map route switch cases, sidebar items, settings panels, customize panels, message renderers, tool cards, and activity cards to descriptor categories.

Non-goals: code movement or route replacement API.

Acceptance Criteria:

- each current surface has a target descriptor category
- unsupported surfaces are called out as explicit gaps
- migration risk is ranked by product impact
- map identifies the first safe visual parity milestone

Dependencies: WCP-013.

Verification: architecture review and parity checklist.

Linked decision IDs: WCP-ADR-013, WCP-ADR-014.

## Phase 3: Scoped React Render Runtime

### WCP-015: Implement `ReactRenderRuntime` foundation

Problem: `WorkspaceComposition` needs executable React resolution without embedding components in the composition.

Scope: add runtime interface, render pack registration by explicit host input, handle lookup, and diagnostics hooks.

Non-goals: global registry, automatic discovery, remote loading, or marketplace trust.

Acceptance Criteria:

- host can create isolated runtime instances
- unknown handles report diagnostics
- runtime accepts explicit render packs only
- multiple runtimes can coexist

Dependencies: WCP-006, WCP-008.

Verification: unit tests and runtime API snapshot.

Linked decision IDs: WCP-ADR-003, WCP-ADR-004, WCP-ADR-015.

### WCP-016: Add render pack coverage validation

Problem: developers need immediate feedback when a composition requires handles that no render pack provides.

Scope: validate required render handles against supplied render packs and report missing, duplicate, or disallowed handles.

Non-goals: loading missing packs automatically or installing modules.

Acceptance Criteria:

- missing handle diagnostic includes handle owner and kind
- duplicate handle provider diagnostic includes all providers
- validation can run without rendering
- production fallback remains possible

Dependencies: WCP-015, WCP-011.

Verification: runtime validation tests.

Linked decision IDs: WCP-ADR-003, WCP-ADR-004, WCP-ADR-015.

### WCP-017: Add ErrorBoundary and preload behavior

Problem: runtime execution needs predictable failure and loading behavior.

Scope: define and implement ErrorBoundary levels, unknown-handle fallback, route preload, intent preload, visible preload, and eager core rendering policy.

Non-goals: RSC support, module federation, or remote import policy.

Acceptance Criteria:

- core shell and default transcript can render eagerly
- module pages can lazy load
- renderer failure is isolated to the owning surface
- preload policy is explicit and testable

Dependencies: WCP-015.

Verification: render runtime tests and Storybook diagnostics states.

Linked decision IDs: WCP-ADR-004, WCP-ADR-012, WCP-ADR-015.

## Phase 4: Composition-Based Workspace Rendering

### WCP-018: Add composition input to `AssistantWorkspace`

Problem: the generic workspace renderer needs to consume composed structure instead of raw modules or hard-coded product routes.

Scope: add `composition` and `renderRuntime` as explicit inputs while preserving host-owned controllers.

Non-goals: full deletion of legacy props or route replacement API.

Acceptance Criteria:

- `AssistantWorkspace` can render from composition
- `renderRuntime` is required for handle execution
- controllers remain host-owned
- no module runtime resolution happens in UI

Dependencies: WCP-015, WCP-013.

Verification: component tests and Storybook parity scenario.

Linked decision IDs: WCP-ADR-001, WCP-ADR-004, WCP-ADR-007.

### WCP-019: Build `createClaudeWorkspaceRuntime()`

Problem: default developers need one helper that wires Claude built-ins, modules, policy, composition, and render runtime without hiding a second pipeline.

Scope: create deterministic builder returning composition, render runtime, diagnostics, and required handle coverage.

Non-goals: host grant resolution, hidden global registry, or package auto-discovery.

Acceptance Criteria:

- builder calls the same composer used by low-level APIs
- builder accepts resolved modules and explicit render packs
- diagnostics are returned to host
- output can be cached or tested without rendering

Dependencies: WCP-013, WCP-015.

Verification: unit tests comparing `createClaudeWorkspaceRuntime(...)` output with the equivalent explicit `composeWorkspace(...)` plus scoped render-runtime setup.

Linked decision IDs: WCP-ADR-001, WCP-ADR-014, WCP-ADR-015.

### WCP-020: Replace primary route switch with composed route rendering

Problem: page-level extensibility requires routes to come from composition rather than a closed switch.

Scope: route rendering through composition for the primary workspace path with visual parity.

Non-goals: deleting all legacy helpers immediately or publishing route replacement.

Acceptance Criteria:

- default Claude routes render through composed route entries
- module routes can be inserted by composition
- route path conflicts are caught before render
- visual smoke remains stable

Dependencies: WCP-018, WCP-019.

Verification: browser smoke, Storybook, and composition route fixtures.

Linked decision IDs: WCP-ADR-010, WCP-ADR-011, WCP-ADR-014.

## Phase 5: Developer Module Happy Path

### WCP-021: Build first-party sample module

Problem: the platform needs one module proving the package, contract, runtime, composition, render pack, and CSS path.

Scope: create a sample trusted module with route, sidebar item, configuration surface, integration card, custom tool renderer, fallback surface, and multi-instance example.

Non-goals: marketplace, sandboxing, module-owned storage, or complex business logic.

Acceptance Criteria:

- same package can be enabled twice with different `instanceId`
- render pack is passed explicitly by host
- module cannot persist state through platform APIs
- CSS is scoped under `.aui-root`

Dependencies: WCP-019, WCP-020.

Verification: sample module smoke and conformance checklist.

Linked decision IDs: WCP-ADR-005, WCP-ADR-007, WCP-ADR-009, WCP-ADR-016.

### WCP-022: Add module conformance checklist and tests

Problem: module authors need a clear pass/fail path before publishing or sharing modules.

Scope: define checks for exports, manifest, namespace, render pack, scoped CSS, no persistent state ownership, and diagnostics fixtures.

Non-goals: third-party certification, marketplace review, or security sandbox validation.

Acceptance Criteria:

- checklist maps each check to decision IDs
- sample module passes checklist
- CSS scope violations are documented as failures
- missing render pack produces expected diagnostics

Dependencies: WCP-021.

Verification: conformance test command or documented manual gate.

Linked decision IDs: WCP-ADR-006, WCP-ADR-007, WCP-ADR-015, WCP-ADR-016.

### WCP-023: Write 10-minute developer happy path

Problem: the architecture can be correct but still too hard to adopt.

Scope: document workspace dependency wiring, imports, host runtime resolution, composition, render packs, CSS, and `createClaudeWorkspaceRuntime(...)` plus `AssistantWorkspace` usage in the shortest currently supported path.

Non-goals: every advanced policy option, marketplace docs, or untrusted plugin docs.

Acceptance Criteria:

- guide starts from final app usage code
- guide includes missing render pack troubleshooting
- guide shows module instance ID choice
- guide links to advanced low-level APIs

Dependencies: WCP-021, WCP-022.

Verification: smoke consumer follows the guide without source-path imports.

Linked decision IDs: WCP-ADR-004, WCP-ADR-005, WCP-ADR-014.

## Phase 6: Release Gates And Documentation

### WCP-024: Add workspace package classification registry and verifier updates

Problem: new packages can be missed by build, docs, API, and release gates unless the package list is machine-readable.

Scope: add registry for publishable packages and update verification scripts to include composition, UI, Claude workspace, and sample module gates.

Non-goals: complete automated semver propagation or npm publish automation.

Acceptance Criteria:

- root verification includes new packages
- API snapshots include new public packages
- package boundary checks enforce headless composition
- docs verifier includes decision and roadmap docs

Dependencies: WCP-007, WCP-012.

Verification: root verification and package boundary check.

Linked decision IDs: WCP-ADR-002, WCP-ADR-015.

### WCP-025: Add product-kit consumer smoke

Problem: v0 must prove the public DX works outside internal source paths.

Scope: create smoke consumer for `@maya/claude-workspace` using explicit modules, render packs, composition, render runtime, and CSS imports through package entrypoints.

Non-goals: broad browser matrix, third-party module marketplace tests, or implementing the future `ClaudeWorkspace` React facade.

Acceptance Criteria:

- consumer app imports package entrypoints only
- smoke covers `createClaudeWorkspaceRuntime`
- smoke covers lower-level `AssistantWorkspace` composition/render-runtime path
- missing render pack scenario is asserted

Dependencies: WCP-023, WCP-024.

Verification: consumer smoke command.

Linked decision IDs: WCP-ADR-004, WCP-ADR-014, WCP-ADR-015.

### WCP-026: Publish v0 docs and release checklist

Problem: release readiness needs one coherent checklist across architecture, specs, tests, and DX.

Scope: finalize docs index, release checklist, known limitations, remaining open decisions, and v0 non-goals.

Non-goals: solving future untrusted plugin architecture, route replacement public API, runtime plugin isolation, marketplace review/certification, arbitrary third-party plugin safety, or full `ClaudeWorkspace`/`ClaudeWorkspaceRenderer` React facade API parity. v0 documents and verifies only the currently implemented builder path: `createClaudeWorkspaceRuntime(...)` plus explicit `AssistantWorkspace` composition/render-runtime wiring.

Acceptance Criteria:

- docs index links architecture, decisions, roadmap, and backlog
- release checklist cites verification commands
- known limitations list all v0 non-goals
- remaining open decisions are explicit

Dependencies: WCP-024, WCP-025.

Verification: docs verification, `pnpm pack:dry-run`, and `pnpm release:gate` for the exact commit.

Linked decision IDs: WCP-ADR-001, WCP-ADR-009, WCP-ADR-010, WCP-ADR-015.

## Top Five Start Issues

1. WCP-001: Publish canonical decision register
2. WCP-003: Write namespace, diagnostics, and versioning spec
3. WCP-005: Write composition kernel spec v0
4. WCP-006: Write React render runtime spec v0
5. WCP-007: Scaffold `@maya/assistant-composition`

## Closed By Canonical Specs

- WCP-003 owns the diagnostic code registry.
- WCP-005 owns the v0 `CompositionPolicy` JSON shape.
- WCP-006 owns the current render runtime contract and marks SSR as a future decision.
- WCP-019 and WCP-018 own `createClaudeWorkspaceRuntime(...)` and `AssistantWorkspaceCompositionInput`.
- Release governance owns package versioning and npm publish readiness checks.
- WCP-ADR-008 and the security trust model define grants as UI activation contracts, not frontend authorization.

## Remaining Open Decisions

- future closed/extended registry for `RenderHandle.kind` values beyond the current contribution-to-handle mapping
- SSR contract for `ReactRenderRuntime`
- public built-in route replacement timing and route context shape after v0
- future untrusted external module architecture, including marketplace, sandbox, remote loading, and permission enforcement
