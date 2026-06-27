# Assistant UI Package

`@maya/assistant-ui` is the public React component library for the Maya assistant workspace. This file is the single documentation source for consuming the package: install shape, peer dependencies, CSS assets, public subentries, tokens, controller wiring, accessibility expectations, and performance guidance all live here.

The package is UI-only. Host applications own protocol mapping, backend calls, persistence, command runtimes, and environment-specific adapters before passing data into the public controller types.

## Install

```sh
pnpm add @maya/assistant-ui react react-dom
```

```tsx
import '@maya/assistant-ui/styles.css';
import { AssistantWorkspace } from '@maya/assistant-ui';
```

Import `@maya/assistant-ui/global.css` only when the host wants the optional document-level reset.

## Peer Dependencies

| Peer | Range | Required | Notes |
| --- | --- | --- | --- |
| `react` | `>=18.2.0 <20` | Yes | React 18 and React 19 are supported. |
| `react-dom` | `>=18.2.0 <20` | Yes | Match the host application's React major. |
| `mermaid` | `^11.15.0` | No | Optional peer used only when transcript code blocks render Mermaid diagrams. |

`lucide-react` is a package dependency. Host apps do not need to install it separately.

## CSS And Global Opt-In

Use these CSS entries deliberately:

| CSS entry | Scope | Use |
| --- | --- | --- |
| `@maya/assistant-ui/styles.css` | Component-scoped under `.aui-root` | Required for visible components. Includes the generated token variables and package font-face declarations. It must not reset host `body`, host buttons, or non-package controls. |
| Component CSS subentries such as `@maya/assistant-ui/composer.css` | Component-scoped under `.aui-root` | Import for lightweight standalone components when the host does not render the full workspace. These files are generated from the same CSS partials as `styles.css`; they are not a second style source. |
| `@maya/assistant-ui/tokens.css` | Token-only custom properties | Import instead of `styles.css` only when the host wants generated `--aui-*` variables without component CSS or JavaScript token data. |
| `@maya/assistant-ui/global.css` | Document-level opt-in | Optional reset layer. Import once at the application edge, not inside reusable widgets. |

Wrap rendered package surfaces in `.aui-root` unless a component already creates the root wrapper:

```tsx
import '@maya/assistant-ui/styles.css';

export function AssistantPane() {
  return (
    <section className="aui-root" data-theme="system" data-resolved-theme="light">
      <AssistantWorkspace {...workspaceControllers} />
    </section>
  );
}
```

## Subentry Import Matrix

Prefer the lightest subentry that fits the use case. Public imports are exact; private source paths are not part of the package contract.

| Package path | Use when | Exported symbols |
| --- | --- | --- |
| `@maya/assistant-ui` | Application shell wants the main public surface. | `AssistantSharedChatPage`, `AssistantSharedChatPageProps`, `AssistantWorkspace`, `AssistantWorkspaceArtifactsController`, `AssistantWorkspaceChatController`, `AssistantWorkspaceDirectoryController`, `AssistantWorkspaceGroupedProps`, `AssistantWorkspaceProjectsController`, `AssistantWorkspaceSettingsController`, `AssistantWorkspaceShellController`, `AuthEntry`, `AuthEntryProps` |
| `@maya/assistant-ui/auth` | Render the auth entry screen. | `AuthEntry`, `AuthEntryProps` |
| `@maya/assistant-ui/workspace` | Render the workspace shell or type grouped workspace controllers. | `AssistantWorkspace`, `AssistantWorkspaceArtifactsController`, `AssistantWorkspaceChatController`, `AssistantWorkspaceDirectoryController`, `AssistantWorkspaceGroupedProps`, `AssistantWorkspaceProjectsController`, `AssistantWorkspaceSettingsController`, `AssistantWorkspaceShellController`, `MaybePromise`, `Nullable`, `WorkspaceAccountSession`, `WorkspaceActivity`, `WorkspaceActivityAction`, `WorkspaceArtifactPreview`, `WorkspaceArtifactUpdateInput`, `WorkspaceArtifactVersion`, `WorkspaceAttachment`, `WorkspaceAttachmentEncoding`, `WorkspaceAttachmentUpload`, `WorkspaceCapabilities`, `WorkspaceChatPrivacySnapshot`, `WorkspaceCitation`, `WorkspaceCitationSource`, `WorkspaceCodeBranch`, `WorkspaceCodeRepository`, `WorkspaceCompletionReason`, `WorkspaceConnector`, `WorkspaceConnectorCreateInput`, `WorkspaceDataExportReceipt`, `WorkspaceInteraction`, `WorkspaceListItem`, `WorkspaceMessage`, `WorkspaceMessageErrorCode`, `WorkspaceMessageVersion`, `WorkspaceModel`, `WorkspacePlugin`, `WorkspacePluginCreateInput`, `WorkspaceProjectAccess`, `WorkspaceProjectAccessEntity`, `WorkspaceProjectAccessEntityKind`, `WorkspaceProjectCreateInput`, `WorkspaceProjectCustomConnectorCreateInput`, `WorkspaceProjectDirectoryCard`, `WorkspaceProjectDirectoryCardsBySection`, `WorkspaceProjectDirectoryConnectorCreateInput`, `WorkspaceProjectDirectorySection`, `WorkspaceProjectKnowledge`, `WorkspaceProjectKnowledgeCreateInput`, `WorkspaceProjectKnowledgeStats`, `WorkspaceProjectSortMode`, `WorkspaceProjectSyncSource`, `WorkspaceProjectSyncSourceType`, `WorkspaceProjectUpdateInput`, `WorkspaceSettingsActionId`, `WorkspaceSettingsActionReceipt`, `WorkspaceSettingsSection`, `WorkspaceSettingsSummary`, `WorkspaceSettingsUpdateInput`, `WorkspaceSharedChat`, `WorkspaceSkill`, `WorkspaceSkillCreateInput`, `WorkspaceToolCall`, `WorkspaceToolResult`, `WorkspaceUsageNotice` |
| `@maya/assistant-ui/routes` | Build workspace links, labels, route guards, and sidebar behavior outside the full workspace. | `WorkspaceCustomizeView`, `WorkspaceRoute`, `WorkspaceRouteCapabilities`, `WorkspaceRouteCapabilityKey`, `WorkspaceRouteMeta`, `WorkspaceSettingsRouteSection`, `WorkspaceSidebarPolicyContext`, `WorkspaceSidebarPreference`, `WorkspaceSidebarResolutionInput`, `WorkspaceSidebarSection`, `workspaceCustomizeViewFromPath`, `workspaceCustomizeViews`, `workspaceDesktopSidebarMinWidth`, `workspaceHasSettingsSectionLocation`, `workspaceHrefForCustomizeView`, `workspaceHrefForRoute`, `workspaceLabelForCustomizeView`, `workspaceLabelForRoute`, `workspaceMobileSidebarMaxWidth`, `workspaceMobileSidebarMediaQuery`, `workspacePrimaryRoutes`, `workspaceProductRoutes`, `workspaceResolveSidebarOpen`, `workspaceRouteEnabledByCapabilities`, `workspaceRouteFromPath`, `workspaceRouteMeta`, `workspaceRoutesForSidebarSection`, `workspaceSettingsPathForSection`, `workspaceSettingsRouteFromLocation`, `workspaceSettingsSectionFromLocation`, `workspaceSettingsSectionHashes`, `workspaceSettingsSectionRoutes`, `workspaceShouldCollapseSidebar`, `workspaceShouldForceClosedSidebar`, `workspaceSidebarCanPersistPreference`, `workspaceSidebarDefaultOpen`, `workspaceSidebarPreferenceFromBoolean`, `workspaceSidebarPreferenceStorageKey`, `workspaceSidebarPreferenceToBoolean` |
| `@maya/assistant-ui/share` | Render a shared-chat page or type shared-chat data. | `AssistantSharedChatPage`, `AssistantSharedChatPageProps`, `WorkspaceMessage`, `WorkspaceSharedChat` |
| `@maya/assistant-ui/tokens` | Read JavaScript token data or a generated token manifest. | `AssistantUiColorTheme`, `AssistantUiTokenCategory`, `AssistantUiTokenManifestEntry`, `AssistantUiTokenMetadata`, `AssistantUiTokenVisibility`, `AssistantUiTokens`, `assistantUiColorThemes`, `tokenManifest`, `tokenMetadata`, `tokens` |
| `@maya/assistant-ui/composer` | Use the standalone message composer. | `Composer`, `ComposerProps` |
| `@maya/assistant-ui/transcript` | Use the standalone transcript renderer. | `Transcript`, `TranscriptProps` |
| `@maya/assistant-ui/dialog` | Use the standalone dialog primitive. | `Dialog`, `DialogProps` |
| `@maya/assistant-ui/menu` | Use the standalone menu primitive. | `Menu`, `MenuProps` |
| `@maya/assistant-ui/route-list` | Use route list rendering without the full workspace. | `RouteList`, `RouteListItem`, `RouteListProps` |
| `@maya/assistant-ui/settings-dialog` | Render settings as a packaged dialog. | `SettingsAccountSession`, `SettingsActionId`, `SettingsActionReceipt`, `SettingsConnector`, `SettingsCustomizeView`, `SettingsDataExportReceipt`, `SettingsDialog`, `SettingsDialogProps`, `SettingsModel`, `SettingsPlugin`, `SettingsSection`, `SettingsSkill`, `SettingsSummary` |
| `@maya/assistant-ui/auth.css` | Import AuthEntry CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/composer.css` | Import Composer CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/dialog.css` | Import Dialog CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/menu.css` | Import Menu CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/route-list.css` | Import RouteList CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/settings-dialog.css` | Import SettingsDialog CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/share.css` | Import shared-chat page CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/transcript.css` | Import Transcript CSS without the full workspace stylesheet. | CSS asset |
| `@maya/assistant-ui/styles.css` | Import component CSS. | CSS asset |
| `@maya/assistant-ui/global.css` | Opt into the document-level reset. | CSS asset |
| `@maya/assistant-ui/tokens.css` | Import generated CSS variables without component CSS. | CSS asset |
| `@maya/assistant-ui/package.json` | Let tooling inspect package metadata. | Metadata asset |

## Storybook Product Documentation

Storybook is the package's product documentation and verification surface for visible states. It is not a second install guide or API matrix. The canonical package consumption guide remains this file, while Storybook shows how the public components behave across states, themes, keyboard paths, and host-owned data.

The Storybook coverage matrix is machine-readable in `projects/claude-ui/stories/storyMetadata.ts` and is checked by `pnpm verify:ui-stories`. Every public package entry maps to a story contract:

| Public surface | Storybook responsibility |
| --- | --- |
| Components such as `Composer`, `Transcript`, `Dialog`, `Menu`, `RouteList`, `SettingsDialog`, `AuthEntry`, and `AssistantSharedChatPage` | Show default, empty, loading, error, long-content, disabled, mobile, theme, and interaction states where they apply. |
| `AssistantWorkspace` | Show grouped-controller compositions for route, shell, project, settings, artifact, long-list, contrast, and reduced-motion states. |
| `@maya/assistant-ui/routes` | Show route labels and href helpers without exposing private route tables. |
| `@maya/assistant-ui/tokens` | Render the token catalog and theme axes from `tokenManifest`, with motion and forced-colors listed as style behavior contracts. |
| CSS entries | Explain scoped component CSS, generated token CSS, and global opt-in CSS behavior. |

Storybook stories can use controls, `play` checks, visual scenarios, axe checks, and render budgets. Long-form installation, peer dependency, controller ownership, and package governance text should stay here so there is not a second prose source to keep in sync.

## Component Lifecycle

Every public Storybook surface has machine-readable lifecycle metadata in `projects/claude-ui/stories/storyMetadata.ts`: `status`, `introducedIn`, `releaseImpact`, `replacement`, `deprecatedSince`, and `removalTarget`.

| Status | Meaning |
| --- | --- |
| `preview` | Available for feedback but not allowed in the stable public export map. |
| `stable` | Part of the public component-library contract. |
| `deprecated` | Still shipped, but has a documented replacement, deprecation version, and removal target. |
| `removed` | No longer shipped; kept only in release history and migration notes. |
| `internal-contract` | Used by package tooling or docs and not exported as public component API. |

Public component changes follow the same release discipline as tokens. Value-only visual tuning that preserves semantics is `patch`; adding public props, states, subentries, or token hooks is `minor`; removing or repurposing public props, DOM landmarks, keyboard behavior, data attributes, CSS variables, or documented states is `major`. Deprecations require a reason, replacement, migration path, and target removal version before the old surface can be removed.

## Grouped Controllers

`AssistantWorkspace` receives `AssistantWorkspaceGroupedProps`. The controller groups are the only public workspace API:

```tsx
import type { AssistantWorkspaceGroupedProps } from '@maya/assistant-ui/workspace';
import { AssistantWorkspace } from '@maya/assistant-ui/workspace';

export function WorkspaceHost(props: AssistantWorkspaceGroupedProps) {
  return <AssistantWorkspace {...props} />;
}
```

Controller ownership is split by domain:

| Controller | Owns |
| --- | --- |
| `AssistantWorkspaceShellController` | Current route, navigation, sidebar, viewport, account shell state. |
| `AssistantWorkspaceChatController` | Messages, composer state, attachments, model choice, send and stream callbacks. |
| `AssistantWorkspaceProjectsController` | Project lists, project detail state, knowledge, access, sync sources, project actions. |
| `AssistantWorkspaceSettingsController` | Settings sections, account sessions, connectors, plugins, skills, data export, privacy controls. |
| `AssistantWorkspaceArtifactsController` | Stream artifacts, artifact version state, artifact update callbacks. |
| `AssistantWorkspaceDirectoryController` | Directory cards, directory connector creation, route-scoped directory data. |

The UI package receives view models and emits callbacks. It does not fetch, persist, read local storage for product data, or import host runtime adapters.

## Tokens And Theme

`tokens/theme.ts` is the package token source and publishes these JavaScript exports through `@maya/assistant-ui/tokens`: `tokens`, `tokenManifest`, `tokenMetadata`, `assistantUiColorThemes`, `AssistantUiColorTheme`, `AssistantUiTokens`, `AssistantUiTokenManifestEntry`, `AssistantUiTokenMetadata`, `AssistantUiTokenCategory`, and `AssistantUiTokenVisibility`.

Use public CSS variables as semantic `--aui-*` values. Component-private exact values may exist inside package CSS, but host themes should target public semantic variables only.

`tokens` contains the base light token object for ergonomic JavaScript access. Tooling that needs the full theme matrix, selector scope, `changeLevel`, or `themeAxis` should use `tokenManifest`.

The package also builds `dist/token-manifest.json` for tooling inside the published tarball. The public JavaScript entry is still `@maya/assistant-ui/tokens`; the JSON file mirrors the generated manifest so smoke tests and documentation gates can verify package contents.

## Token Layers

Token metadata is part of the package contract. Every manifest entry includes `name`, `cssVar`, `category`, `layer`, `role`, `usage`, `doNotUseFor`, `cssProperty`, `cssProperties`, `guidanceSource`, `themeAxis`, `changeLevel`, `status`, `introducedIn`, `fallback`, `owner`, `path`, `public`, `visibility`, selector, theme, and value fields.

| Layer | Visibility | Use |
| --- | --- | --- |
| `semantic` | Public | App-wide semantic roles such as canvas, surface, text, border, focus, primary action, status, code, radius, font, and elevation. |
| `component` | Public but scoped by role | Stable component-region tokens such as sidebar colors. These are public only for the named component region. |
| `theme` | Internal source-only | Reserved for raw appearance/color/contrast objects inside `tokens/theme.ts`. The published `tokenManifest` contains public `semantic` and `component` entries only until the gates explicitly add internal manifest support. |

Public token names use `--aui-*` and are scoped to `.aui-root` or `.aui-root[...]` theme selectors. Host applications may override public semantic variables under their own `.aui-root` boundary, but should not override private selectors, private `--_aui-*` component variables, or alternate unscoped `:root` definitions.

Component CSS can keep exact private values for layout details that are not product theme API. Promote a value into `tokens/theme.ts` only when host applications are expected to theme it or when multiple public components need the same semantic role.

Theme attributes:

| Attribute | Meaning |
| --- | --- |
| `.aui-root` | Scope root for package styles. |
| `data-theme` | Host preference: `light`, `dark`, or `system`. |
| `data-resolved-theme` | Runtime result after resolving system preference. |
| `data-color-theme` | Optional named product color theme. |
| `data-high-contrast-dark` | Enables high-contrast dark adjustments. |
| `data-motion` | Motion preference such as `system` or `reduced`; this affects interaction styling, not token value generation. |

## Token Change Policy

Token changes follow package API rules:

| Change | Level |
| --- | --- |
| Value tuning for an existing public token without changing its semantic role | `patch` |
| Adding a new public semantic or component token | `minor` |
| Removing, renaming, or repurposing a public token role | `major` |
| Marking a token as deprecated while keeping its value and documenting a replacement | `minor` |

Initial public tokens are marked `minor` because they create stable theme API. Later value tuning for an existing public token is `patch`; adding a new public semantic or component token is `minor`; removing, renaming, or repurposing a public token is `major`.

`changeLevel` describes the expected release impact for the current token entry. `themeAxis` identifies whether a value belongs to base variables, appearance, color theme, or contrast. `doNotUseFor` is required so consumers do not turn a narrow semantic token into a broad brand or layout escape hatch.

Required gates verify explicit public token approval, release-impact classification, color-theme domain parity, `tokens.css`, `styles.css`, `token-manifest.json`, Storybook token catalog stories, and this documentation against `src/tokens/theme.ts`.

## SSR, Vite, And Next

Vite consumers can import CSS in the application entry and import components from the exact subentry they render.

Next.js App Router consumers should render interactive components from a client component boundary:

```tsx
'use client';

import '@maya/assistant-ui/styles.css';
import { Composer } from '@maya/assistant-ui/composer';
```

Server-rendered shells can pass serialized view models into client components. Keep backend payload mapping outside the UI package boundary and pass camelCase view models into the controllers.

For optional Mermaid rendering, install `mermaid` only in applications that render diagram blocks. Lightweight imports such as `@maya/assistant-ui/composer`, `@maya/assistant-ui/dialog`, `@maya/assistant-ui/menu`, and `@maya/assistant-ui/route-list` must not eagerly load workspace surfaces or Mermaid.

## A11y Contract

The package components are expected to provide accessible structure and keyboard behavior:

| Area | Package responsibility | Host responsibility |
| --- | --- | --- |
| `Dialog` | Label wiring, focus trap, initial focus, Escape close, focus restore, and background inert behavior. | Provide meaningful titles and close callbacks. |
| `Menu` | Roving keyboard navigation, focus-visible behavior, Escape close, and stable item roles. | Supply item labels and disabled state truthfully. |
| `Composer` | Proper upload progress/live regions and submit state. | Announce host-side failures through controller state. |
| `Transcript` | Message semantics, copy/action labels, and code block controls. | Provide message authoring state and content that is safe to render. |
| `RouteList` | Current route indication, list semantics, and keyboard reachable items. | Keep route ids and hrefs stable. |
| `SettingsDialog` | Section navigation, dialog semantics, keyboard operation, and form labels. | Wire callbacks to durable settings state. |

Required verification covers keyboard navigation, axe checks, desktop/mobile layout, 200 percent zoom, forced colors or high contrast, and reduced motion.

## Performance Guidance

Choose subentries by weight:

- Use `@maya/assistant-ui/composer`, `@maya/assistant-ui/dialog`, `@maya/assistant-ui/menu`, or `@maya/assistant-ui/route-list` for lightweight use cases.
- Pair lightweight JS subentries with their matching CSS subentry, such as `@maya/assistant-ui/composer.css`, when the host is not already importing `styles.css`.
- Use `@maya/assistant-ui/workspace` only when the full assistant workspace is rendered.
- Install `mermaid` only for transcript diagram rendering.
- Keep long message lists and large route/project lists stable by preserving ids and callback references.
- Batch streaming message updates in the host runtime before passing message arrays into `Transcript` or `AssistantWorkspace`.
- Keep tokens and CSS imported once at the application edge.

Bundle and render budgets are enforced outside the package docs. Performance reports are temporary build artifacts and are not committed documentation sources.

## Migration

For source-path consumers migrating to the package boundary:

1. Replace source-path imports with package subentries from the matrix above.
2. Move protocol or backend payload conversion into the host application boundary.
3. Create grouped controller objects and pass `AssistantWorkspaceGroupedProps` into `AssistantWorkspace`.
4. Import `styles.css` for the full component stylesheet, a matching component CSS subentry for lightweight standalone components, `tokens.css` only for token-only consumers, and `global.css` only at the application edge.
5. Update route, token, composer, transcript, dialog, menu, route-list, settings, and share imports to exact subentries.
6. Run the package build, public API surface gate, docs/API parity gate, `tools/verify-agent-capability-map.mjs`, consumer smoke, and application typecheck before release.

## Documentation Source

Canonical package consumption docs stay in `.docs/packages/assistant-ui.md`. Package-root README copies, generated `dist` docs, and copied package docs are intentionally not published so consumers and maintainers have no duplicate docs and do not have two documentation truths.
