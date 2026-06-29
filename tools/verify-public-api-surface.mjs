import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import {
  buildPublicDeclarationContract,
  changedContractFiles,
  classifyPublicApiReleaseImpact,
  highestReleaseLevel,
  publicDeclarationModelHash,
} from './public-api-contract.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const updateUiDtsContract = process.argv.includes('--update-ui-dts-contract');

const packages = [
  {
    name: '@maya/assistant-protocol',
    root: path.join(workspace, 'projects', 'claude-protocol'),
    expectedExportKeys: ['.', './auth', './official', './package.json'],
    cssEntries: {},
    exactExportNames: {
      './auth': [
        'OfficialAuthStartMethod',
        'OfficialAuthStartReceipt',
        'OfficialAuthStartRequest',
        'OfficialAuthStartResponsePayload',
        'officialAuthStartKeys',
        'officialAuthStartRequestBody',
      ],
    },
    exactExportNameHashes: {
      '.': {
        count: 40,
        sha256: 'fb91af1ea35ccd50e549a165d9591d1b0129e71941d1a97c66a70818b3738e46',
      },
      './official': {
        count: 385,
        sha256: '1d287a7c1f82b5ce7a3973fc48a6813c5a2e61ea4975a109a88b7d79836c958b',
      },
    },
    forbiddenExportNamePatterns: {
      '.': [
        { name: 'official-wire-type', pattern: /^Official[A-Z]/ },
        { name: 'official-wire-value', pattern: /^official[A-Z]/ },
        { name: 'default-official-wire-value', pattern: /^defaultOfficial[A-Z]/ },
        { name: 'stored-message-storage-type', pattern: /^StoredMessage/ },
        { name: 'chat-response-wire-chunk', pattern: /^ChatResponseChunk$/ },
        { name: 'stream-wire-shape', pattern: /^ChatStream/ },
        { name: 'wire-payload-type', pattern: /Payload$/ },
      ],
    },
    requiredExportNames: {
      '.': [
        'ChatRequest',
        'defaultClaudeModels',
        'defaultSettingsState',
      ],
      './official': [
        'OfficialChatCompletionFollowupRequest',
        'OfficialChatCompletionRequest',
        'OfficialChatStreamPayload',
        'officialAuthStartRequestBody',
        'officialChatCompletionFollowupRequestBody',
        'officialChatCompletionRequestBody',
        'officialChatStreamEventTypes',
        'officialChatStreamPayload',
        'officialChatStreamPayloadBody',
        'officialProjectDirectoryCardsBySection',
        'officialSettingsSectionRoutes',
      ],
    },
  },
  {
    name: '@maya/assistant-ui',
    root: path.join(workspace, 'projects', 'claude-ui'),
    expectedExportKeys: [
      '.',
      './auth',
      './workspace',
      './routes',
      './share',
      './tokens',
      './composer',
      './transcript',
      './dialog',
      './menu',
      './route-list',
      './settings-dialog',
      './auth.css',
      './composer.css',
      './dialog.css',
      './menu.css',
      './route-list.css',
      './settings-dialog.css',
      './share.css',
      './transcript.css',
      './styles.css',
      './global.css',
      './tokens.css',
      './package.json',
    ],
    cssEntries: {
      './auth.css': './dist/auth.css',
      './composer.css': './dist/composer.css',
      './dialog.css': './dist/dialog.css',
      './menu.css': './dist/menu.css',
      './route-list.css': './dist/route-list.css',
      './settings-dialog.css': './dist/settings-dialog.css',
      './share.css': './dist/share.css',
      './transcript.css': './dist/transcript.css',
      './styles.css': './dist/styles.css',
      './global.css': './dist/global.css',
      './tokens.css': './dist/tokens.css',
    },
    exactExportNames: {
      '.': [
        'AssistantSharedChatPage',
        'AssistantSharedChatPageProps',
        'AssistantUiAuthLabels',
        'AssistantUiComposerLabels',
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiMessageLabels',
        'AssistantUiRouteListLabels',
        'AssistantUiSettingsLabels',
        'AssistantUiSharedChatLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranscriptLabels',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'AssistantUiWorkspaceLabels',
        'AssistantWorkspace',
        'AssistantWorkspaceArtifactsController',
        'AssistantWorkspaceChatController',
        'AssistantWorkspaceDirectoryController',
        'AssistantWorkspaceGroupedProps',
        'AssistantWorkspaceProjectsController',
        'AssistantWorkspaceSettingsController',
        'AssistantWorkspaceShellController',
        'AuthEntry',
        'AuthEntryProps',
        'WorkspaceShellStatus',
        'WorkspaceShellStatusLevel',
      ],
      './auth': [
        'AssistantUiAuthLabels',
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'AuthEntry',
        'AuthEntryProps',
      ],
      './composer': [
        'AssistantUiComposerLabels',
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'Composer',
        'ComposerProps',
      ],
      './dialog': ['Dialog', 'DialogProps'],
      './menu': ['Menu', 'MenuProps'],
      './route-list': [
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiRouteListLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'RouteList',
        'RouteListItem',
        'RouteListProps',
      ],
      './routes': [
        'WorkspaceCustomizeView',
        'WorkspaceRoute',
        'WorkspaceRouteCapabilities',
        'WorkspaceRouteCapabilityKey',
        'WorkspaceRouteMeta',
        'WorkspaceSettingsRouteSection',
        'WorkspaceSidebarPolicyContext',
        'WorkspaceSidebarPreference',
        'WorkspaceSidebarResolutionInput',
        'WorkspaceSidebarSection',
        'workspaceCustomizeViewFromPath',
        'workspaceCustomizeViews',
        'workspaceDesktopSidebarMinWidth',
        'workspaceHasSettingsSectionLocation',
        'workspaceHrefForCustomizeView',
        'workspaceHrefForRoute',
        'workspaceLabelForCustomizeView',
        'workspaceLabelForRoute',
        'workspaceMobileSidebarMaxWidth',
        'workspaceMobileSidebarMediaQuery',
        'workspacePrimaryRoutes',
        'workspaceProductRoutes',
        'workspaceResolveSidebarOpen',
        'workspaceRouteEnabledByCapabilities',
        'workspaceRouteFromPath',
        'workspaceRouteMeta',
        'workspaceRoutesForSidebarSection',
        'workspaceSettingsPathForSection',
        'workspaceSettingsRouteFromLocation',
        'workspaceSettingsSectionFromLocation',
        'workspaceSettingsSectionHashes',
        'workspaceSettingsSectionRoutes',
        'workspaceShouldCollapseSidebar',
        'workspaceShouldForceClosedSidebar',
        'workspaceSidebarCanPersistPreference',
        'workspaceSidebarDefaultOpen',
        'workspaceSidebarPreferenceFromBoolean',
        'workspaceSidebarPreferenceStorageKey',
        'workspaceSidebarPreferenceToBoolean',
      ],
      './settings-dialog': [
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiSettingsLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'SettingsAccountSession',
        'SettingsActionId',
        'SettingsActionReceipt',
        'SettingsConnector',
        'SettingsCustomizeView',
        'SettingsDataExportReceipt',
        'SettingsDialog',
        'SettingsDialogProps',
        'SettingsModel',
        'SettingsPlugin',
        'SettingsSection',
        'SettingsSkill',
        'SettingsSummary',
      ],
      './share': [
        'AssistantSharedChatPage',
        'AssistantSharedChatPageProps',
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiMessageLabels',
        'AssistantUiSharedChatLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'WorkspaceMessage',
        'WorkspaceSharedChat',
      ],
      './tokens': [
        'AssistantUiColorTheme',
        'AssistantUiTokenCategory',
        'AssistantUiTokenManifestEntry',
        'AssistantUiTokenMetadata',
        'AssistantUiTokenVisibility',
        'AssistantUiTokens',
        'assistantUiColorThemes',
        'tokenManifest',
        'tokenMetadata',
        'tokens',
      ],
      './transcript': [
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiMessageLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranscriptLabels',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'Transcript',
        'TranscriptProps',
      ],
      './workspace': [
        'AssistantUiAuthLabels',
        'AssistantUiComposerLabels',
        'AssistantUiLocalization',
        'AssistantUiLocalizationLabels',
        'AssistantUiMessageLabels',
        'AssistantUiRouteListLabels',
        'AssistantUiSettingsLabels',
        'AssistantUiSharedChatLabels',
        'AssistantUiTextDirection',
        'AssistantUiTranscriptLabels',
        'AssistantUiTranslateValue',
        'AssistantUiTranslateValues',
        'AssistantUiWorkspaceLabels',
        'AssistantWorkspace',
        'AssistantWorkspaceArtifactsController',
        'AssistantWorkspaceChatController',
        'AssistantWorkspaceDirectoryController',
        'AssistantWorkspaceGroupedProps',
        'AssistantWorkspaceProjectsController',
        'AssistantWorkspaceSettingsController',
        'AssistantWorkspaceShellController',
        'MaybePromise',
        'Nullable',
        'WorkspaceAccountSession',
        'WorkspaceArtifactUpdateInput',
        'WorkspaceArtifactVersion',
        'WorkspaceAttachment',
        'WorkspaceAttachmentEncoding',
        'WorkspaceAttachmentUpload',
        'WorkspaceCapabilities',
        'WorkspaceChatPrivacySnapshot',
        'WorkspaceCodeBranch',
        'WorkspaceCodeRepository',
        'WorkspaceConnector',
        'WorkspaceConnectorCreateInput',
        'WorkspaceDataExportReceipt',
        'WorkspaceListItem',
        'WorkspaceActivity',
        'WorkspaceActivityAction',
        'WorkspaceMessage',
        'WorkspaceMessageErrorCode',
        'WorkspaceMessageVersion',
        'WorkspaceArtifactPreview',
        'WorkspaceCitation',
        'WorkspaceCitationSource',
        'WorkspaceCompletionReason',
        'WorkspaceInteraction',
        'WorkspaceModel',
        'WorkspacePlugin',
        'WorkspacePluginCreateInput',
        'WorkspaceProjectAccess',
        'WorkspaceProjectAccessEntity',
        'WorkspaceProjectAccessEntityKind',
        'WorkspaceProjectDirectoryCard',
        'WorkspaceProjectDirectoryCardsBySection',
        'WorkspaceProjectDirectorySection',
        'WorkspaceProjectCreateInput',
        'WorkspaceProjectCustomConnectorCreateInput',
        'WorkspaceProjectDirectoryConnectorCreateInput',
        'WorkspaceProjectKnowledge',
        'WorkspaceProjectKnowledgeCreateInput',
        'WorkspaceProjectKnowledgeStats',
        'WorkspaceProjectSortMode',
        'WorkspaceProjectSyncSource',
        'WorkspaceProjectSyncSourceType',
        'WorkspaceProjectUpdateInput',
        'WorkspaceSettingsActionId',
        'WorkspaceSettingsActionReceipt',
        'WorkspaceSettingsSection',
        'WorkspaceSettingsSummary',
        'WorkspaceSettingsUpdateInput',
        'WorkspaceSharedChat',
        'WorkspaceShellStatus',
        'WorkspaceShellStatusLevel',
        'WorkspaceSkill',
        'WorkspaceSkillCreateInput',
        'WorkspaceToolCall',
        'WorkspaceToolResult',
        'WorkspaceUsageNotice',
      ],
    },
    forbiddenDeclarationPatterns: [
      { name: 'protocol-import', pattern: /@maya\/assistant-protocol/ },
      { name: 'official-wire-type', pattern: /\bOfficial[A-Z]\w*/ },
      { name: 'stored-message-wire-type', pattern: /\bStoredMessage\b/ },
      { name: 'chat-response-chunk-wire-type', pattern: /\bChatResponseChunk\b/ },
      { name: 'legacy-flat-workspace-props', pattern: /\bAssistantWorkspaceProps\b/ },
      { name: 'legacy-workspace-component-props', pattern: /\bAssistantWorkspaceComponentProps\b/ },
      { name: 'legacy-workspace-controller-alias', pattern: /\bAssistantWorkspaceControllerProps\b/ },
      { name: 'wire-uuid-field', pattern: /^\s+uuid\??:/m },
      { name: 'wire-uuid-name', pattern: /\b\w*Uuid\w*\b/ },
      { name: 'snake-case-wire-field', pattern: /^\s+[a-z][a-z0-9]*_[a-z0-9_]*\??:/m },
      { name: 'snake-case-string-literal', pattern: /['"`][^'"`]*[a-z0-9]+_[a-z0-9_]*[^'"`]*['"`]/ },
      { name: 'ui-stream-type-name', pattern: /\b(?:Transcript|Workspace)Stream[A-Z]\w*/ },
      { name: 'ui-stream-field-name', pattern: /\bstream(?:Tools|ToolResults|Artifacts|Interaction|Citations)\??:/ },
      { name: 'ui-wire-stop-field-name', pattern: /\bstopReason\??:/ },
      { name: 'ui-wire-limit-field-name', pattern: /\bmessageLimit\??:/ },
    ],
    forbiddenExportNamePatterns: {
      '.': uiWireExportNamePatterns(),
      './workspace': uiWireExportNamePatterns(),
      './share': uiWireExportNamePatterns(),
      './composer': uiWireExportNamePatterns(),
      './transcript': uiWireExportNamePatterns(),
      './settings-dialog': uiWireExportNamePatterns(),
    },
    forbiddenDeclarationPathPatterns: [
      { name: 'public-types-compat-declaration', pattern: /(^|\/)public-types\.d\.ts$/ },
      { name: 'types-public-compat-declaration', pattern: /(^|\/)types\/public\.d\.ts$/ },
    ],
    forbiddenSourcePathPatterns: [
      { name: 'public-types-compat-source', pattern: /(^|\/)src\/public-types\.ts$/ },
      { name: 'types-public-compat-source', pattern: /(^|\/)src\/types\/public\.ts$/ },
      { name: 'components-public-compat-source', pattern: /(^|\/)src\/components\/public\// },
    ],
    forbiddenSourcePatterns: [
      { name: 'legacy-flat-workspace-props', pattern: /\bAssistantWorkspaceProps\b/ },
      { name: 'legacy-workspace-component-props', pattern: /\bAssistantWorkspaceComponentProps\b/ },
      { name: 'legacy-workspace-controller-alias', pattern: /\bAssistantWorkspaceControllerProps\b/ },
      { name: 'compat-alias-export', pattern: /export\s*\{\s*\w+\s+as\s+\w+/ },
    ],
    entryDeclarationImportDenylist: {
      './composer': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
      './dialog': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
      './menu': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
      './route-list': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
      './transcript': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
      './settings-dialog': [/@maya\/assistant-protocol/, /types\/workspace/, /workspaceRoutes/],
    },
    verifyTokenApiShape: true,
    declarationContractPath: path.join(workspace, 'projects', 'claude-ui', 'api-contract', 'public-dts-contract.json'),
    requiredExportNames: {
      '.': [
        'AssistantSharedChatPage',
        'AssistantSharedChatPageProps',
        'AssistantWorkspace',
        'AssistantWorkspaceArtifactsController',
        'AssistantWorkspaceChatController',
        'AssistantWorkspaceDirectoryController',
        'AssistantWorkspaceGroupedProps',
        'AssistantWorkspaceProjectsController',
        'AssistantWorkspaceSettingsController',
        'AssistantWorkspaceShellController',
        'AuthEntry',
        'AuthEntryProps',
      ],
      './workspace': [
        'AssistantWorkspace',
        'AssistantWorkspaceGroupedProps',
        'WorkspaceMessage',
        'WorkspaceSettingsSummary',
      ],
      './settings-dialog': ['SettingsDialog', 'SettingsDialogProps', 'SettingsSummary', 'SettingsActionId'],
      './share': ['AssistantSharedChatPage', 'AssistantSharedChatPageProps', 'WorkspaceMessage', 'WorkspaceSharedChat'],
      './routes': [
        'WorkspaceRoute',
        'workspaceHrefForRoute',
        'workspacePrimaryRoutes',
        'workspaceRouteFromPath',
        'workspaceRouteMeta',
        'workspaceCustomizeViews',
        'workspaceSettingsPathForSection',
        'workspaceSettingsSectionRoutes',
      ],
    },
  },
];

const packageSummaries = [];

for (const packageConfig of packages) {
  packageSummaries.push(await verifyPackage(packageConfig));
}

const failures = checks.filter((checkResult) => !checkResult.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  packages: packageSummaries,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function verifyPackage(packageConfig) {
  const packageJsonPath = path.join(packageConfig.root, 'package.json');
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
  const exportMap = packageJson.exports ?? {};
  const exportKeys = Object.keys(exportMap);
  const publicEntries = [];
  const declarationIssues = [];
  const wildcardDeclarationExports = [];
  const forbiddenDeclarationMatches = [];
  const declarationFiles = await listFiles(path.join(packageConfig.root, 'dist'), (filePath) => filePath.endsWith('.d.ts'));
  const forbiddenDeclarationPaths = [];
  const sourceFiles = await listFiles(
    path.join(packageConfig.root, 'src'),
    (filePath) => /\.(?:ts|tsx)$/.test(filePath) && !filePath.endsWith('.d.ts'),
  );
  const forbiddenSourcePaths = [];
  const forbiddenSourceMatches = [];
  const publicDeclarationContractFiles = [];

  check(`${packageConfig.name}.package-name`, packageJson.name === packageConfig.name, {
    actual: packageJson.name,
    expected: packageConfig.name,
  });
  check(`${packageConfig.name}.exports.public-subpaths`, sameMembers(exportKeys, packageConfig.expectedExportKeys), {
    actual: exportKeys,
    expected: packageConfig.expectedExportKeys,
  });
  for (const declarationFile of declarationFiles) {
    const relativeDeclarationPath = relativePath(declarationFile);
    for (const { name, pattern } of packageConfig.forbiddenDeclarationPathPatterns ?? []) {
      if (pattern.test(relativeDeclarationPath)) {
        forbiddenDeclarationPaths.push({ file: relativeDeclarationPath, pattern: name });
      }
    }
  }
  check(`${packageConfig.name}.dist-dts.no-forbidden-compat-declarations`, forbiddenDeclarationPaths.length === 0, {
    forbiddenDeclarationPaths,
  });
  for (const sourceFile of sourceFiles) {
    const relativeSourcePath = relativePath(sourceFile);
    for (const { name, pattern } of packageConfig.forbiddenSourcePathPatterns ?? []) {
      if (pattern.test(relativeSourcePath)) forbiddenSourcePaths.push({ file: relativeSourcePath, pattern: name });
    }
  }
  check(`${packageConfig.name}.src.no-forbidden-compat-source-paths`, forbiddenSourcePaths.length === 0, {
    forbiddenSourcePaths,
  });

  for (const sourceFile of sourceFiles) {
    const source = await readFile(sourceFile, 'utf8');
    for (const { name, pattern } of packageConfig.forbiddenSourcePatterns ?? []) {
      const match = source.match(pattern);
      if (match) forbiddenSourceMatches.push({ file: relativePath(sourceFile), pattern: name, match: match[0] });
    }
  }
  check(`${packageConfig.name}.src.no-compat-wrapper-symbols`, forbiddenSourceMatches.length === 0, {
    forbiddenSourceMatches,
  });

  const relativeTsImports = [];
  const extensionlessRelativeSpecifiers = [];
  for (const declarationFile of declarationFiles) {
    const source = await readFile(declarationFile, 'utf8');
    for (const specifier of relativeSpecifiersIn(source)) {
      if (hasForbiddenSourceExtension(specifier)) {
        relativeTsImports.push({
          file: relativePath(declarationFile),
          specifier,
        });
      }
      if (hasMissingRuntimeExtension(specifier)) {
        extensionlessRelativeSpecifiers.push({
          file: relativePath(declarationFile),
          specifier,
        });
      }
    }
  }
  check(`${packageConfig.name}.dist-dts.no-relative-ts-imports`, relativeTsImports.length === 0, {
    relativeTsImports,
  });
  check(`${packageConfig.name}.dist-dts.relative-specifiers-have-runtime-extensions`, extensionlessRelativeSpecifiers.length === 0, {
    extensionlessRelativeSpecifiers,
  });

  const entryNameSets = new Map();
  for (const [subpath, entry] of Object.entries(exportMap)) {
    if (subpath === './package.json') {
      check(`${packageConfig.name}.${subpath}.package-json-export`, entry === './package.json', { actual: entry });
      publicEntries.push({ subpath, kind: 'metadata', target: entry });
      continue;
    }

    if (subpath.endsWith('.css')) {
      const expectedCssTarget = packageConfig.cssEntries[subpath];
      const cssPath = typeof entry === 'string' ? entry : undefined;
      const cssFilePath = cssPath ? path.join(packageConfig.root, cssPath) : undefined;
      check(`${packageConfig.name}.${subpath}.css-entry`, Boolean(expectedCssTarget) && cssPath === expectedCssTarget, {
        actual: cssPath,
        expected: expectedCssTarget,
      });
      check(`${packageConfig.name}.${subpath}.css-file-exists`, Boolean(cssFilePath) && (await fileExists(cssFilePath)), {
        target: cssPath,
      });
      publicEntries.push({ subpath, kind: 'css', target: cssPath });
      continue;
    }

    const normalized = normalizeConditionalExport(entry);
    check(`${packageConfig.name}.${subpath}.has-types-entry`, Boolean(normalized.types), { entry });
    check(`${packageConfig.name}.${subpath}.has-import-entry`, Boolean(normalized.import), { entry });
    check(`${packageConfig.name}.${subpath}.types-target-is-dts`, typeof normalized.types === 'string' && normalized.types.endsWith('.d.ts'), {
      target: normalized.types,
    });
    check(`${packageConfig.name}.${subpath}.import-target-is-js`, typeof normalized.import === 'string' && normalized.import.endsWith('.js'), {
      target: normalized.import,
    });

    const typesPath = normalized.types ? path.join(packageConfig.root, normalized.types) : undefined;
    const importPath = normalized.import ? path.join(packageConfig.root, normalized.import) : undefined;
    check(`${packageConfig.name}.${subpath}.types-file-exists`, Boolean(typesPath) && (await fileExists(typesPath)), {
      target: normalized.types,
    });
    check(`${packageConfig.name}.${subpath}.import-file-exists`, Boolean(importPath) && (await fileExists(importPath)), {
      target: normalized.import,
    });
    if (typesPath) publicDeclarationContractFiles.push(typesPath);

    const exportedNames = typesPath && (await fileExists(typesPath)) ? await collectDeclarationExports(typesPath, declarationIssues) : new Set();
    const declaredValueNames = typesPath && (await fileExists(typesPath)) ? await collectDeclarationValueExports(typesPath, declarationIssues) : new Set();
    const runtimeNames = importPath && (await fileExists(importPath)) ? await collectRuntimeExports(importPath) : new Set();
    const missingRuntimeNames = [...declaredValueNames].filter((name) => !runtimeNames.has(name)).sort();
    const extraRuntimeNames = [...runtimeNames].filter((name) => !declaredValueNames.has(name)).sort();
    if (typesPath && (await fileExists(typesPath))) {
      wildcardDeclarationExports.push(...(await collectWildcardDeclarationExports(typesPath)));
      const entryDeclarationSource = await readFile(typesPath, 'utf8');
      const deniedEntryImports = [];
      for (const pattern of packageConfig.entryDeclarationImportDenylist?.[subpath] ?? []) {
        if (pattern.test(entryDeclarationSource)) {
          deniedEntryImports.push({ subpath, target: normalized.types, pattern: pattern.source });
        }
      }
      check(`${packageConfig.name}.${subpath}.dist-dts.no-denied-entry-imports`, deniedEntryImports.length === 0, {
        deniedEntryImports,
      });
    }
    const sortedNames = [...exportedNames].sort();
    entryNameSets.set(subpath, exportedNames);
    publicEntries.push({
      subpath,
      kind: 'types',
      types: normalized.types,
      import: normalized.import,
      exportedNameCount: sortedNames.length,
      exportedNames: previewNames(sortedNames),
    });
    check(`${packageConfig.name}.${subpath}.exports-named-surface`, sortedNames.length > 0, {
      exportedNames: sortedNames,
    });
    check(`${packageConfig.name}.${subpath}.runtime-exports-match-declarations`, missingRuntimeNames.length === 0 && extraRuntimeNames.length === 0, {
      declaredValueNames: [...declaredValueNames].sort(),
      runtimeNames: [...runtimeNames].sort(),
      missingRuntimeNames,
      extraRuntimeNames,
    });
  }

  for (const [subpath, expectedNames] of Object.entries(packageConfig.exactExportNames)) {
    const actualNames = [...(entryNameSets.get(subpath) ?? new Set())].sort();
    check(`${packageConfig.name}.${subpath}.exports-exact-names`, sameArray(actualNames, [...expectedNames].sort()), {
      actual: actualNames,
      expected: [...expectedNames].sort(),
    });
  }

  for (const [subpath, expectedHash] of Object.entries(packageConfig.exactExportNameHashes ?? {})) {
    const actualNames = [...(entryNameSets.get(subpath) ?? new Set())].sort();
    const actualHash = hashExportNames(actualNames);
    check(`${packageConfig.name}.${subpath}.exports-exact-name-hash`, actualNames.length === expectedHash.count && actualHash === expectedHash.sha256, {
      actualCount: actualNames.length,
      expectedCount: expectedHash.count,
      actualHash,
      expectedHash: expectedHash.sha256,
      actualNames,
    });
  }

  for (const [subpath, requiredNames] of Object.entries(packageConfig.requiredExportNames)) {
    const actualNames = entryNameSets.get(subpath) ?? new Set();
    const missing = requiredNames.filter((name) => !actualNames.has(name));
    check(`${packageConfig.name}.${subpath}.exports-required-names`, missing.length === 0, {
      missing,
      required: requiredNames,
    });
  }

  for (const [subpath, patterns] of Object.entries(packageConfig.forbiddenExportNamePatterns ?? {})) {
    const actualNames = [...(entryNameSets.get(subpath) ?? new Set())].sort();
    const matches = [];
    for (const exportedName of actualNames) {
      for (const { name, pattern } of patterns) {
        if (!pattern.test(exportedName)) continue;
        matches.push({ exportedName, pattern: name });
      }
    }
    check(`${packageConfig.name}.${subpath}.exports-no-forbidden-names`, matches.length === 0, {
      matches,
    });
  }

  check(`${packageConfig.name}.declaration-reexports-resolve`, declarationIssues.length === 0, {
    declarationIssues,
  });
  check(`${packageConfig.name}.public-entry-dts.no-wildcard-exports`, wildcardDeclarationExports.length === 0, {
    wildcardDeclarationExports,
  });
  if (packageConfig.forbiddenDeclarationPatterns?.length) {
    for (const declarationFile of declarationFiles) {
      const source = await readFile(declarationFile, 'utf8');
      for (const { name, pattern } of packageConfig.forbiddenDeclarationPatterns) {
        const match = source.match(pattern);
        if (match) {
          forbiddenDeclarationMatches.push({
            file: relativePath(declarationFile),
            pattern: name,
            match: match[0],
          });
        }
      }
    }
    check(`${packageConfig.name}.dist-dts.no-protocol-wire-shape`, forbiddenDeclarationMatches.length === 0, {
      forbiddenDeclarationMatches,
    });
  }
  const cssExportKeys = exportKeys.filter((key) => key.endsWith('.css'));
  const packageMarksCssSideEffects =
    cssExportKeys.length === 0 ||
    packageJson.sideEffects === true ||
    (Array.isArray(packageJson.sideEffects) && packageJson.sideEffects.includes('**/*.css'));
  check(`${packageConfig.name}.css-side-effects`, packageMarksCssSideEffects, {
    cssExportKeys,
    sideEffects: packageJson.sideEffects,
  });
  if (packageConfig.verifyTokenApiShape) {
    await verifyAssistantUiTokenApiShape(packageConfig);
  }
  if (packageConfig.declarationContractPath) {
    await verifyPublicDeclarationContract(packageConfig, publicDeclarationContractFiles);
  }

  return {
    name: packageConfig.name,
    root: relativePath(packageConfig.root),
    exportKeys,
    declarationFiles: declarationFiles.map(relativePath).sort(),
    publicEntries,
  };
}

async function verifyPublicDeclarationContract(packageConfig, files) {
  const nextContract = await buildPublicDeclarationContract({ packageRoot: packageConfig.root, files });

  if (updateUiDtsContract) {
    await mkdir(path.dirname(packageConfig.declarationContractPath), { recursive: true });
    await writeFile(packageConfig.declarationContractPath, `${JSON.stringify(nextContract, null, 2)}\n`);
  }

  const snapshotSource = await tryReadFile(packageConfig.declarationContractPath);
  let snapshot;
  let parseError;
  if (snapshotSource) {
    try {
      snapshot = JSON.parse(snapshotSource);
    } catch (error) {
      parseError = error instanceof Error ? error.message : String(error);
    }
  }

  check(`${packageConfig.name}.public-dts-contract.exists`, Boolean(snapshotSource) && !parseError, {
    contract: relativePath(packageConfig.declarationContractPath),
    parseError,
  });
  if (!snapshot || parseError) return;

  check(`${packageConfig.name}.public-dts-contract.schema`, snapshot.schemaVersion === nextContract.schemaVersion, {
    actual: snapshot.schemaVersion,
    expected: nextContract.schemaVersion,
  });
  check(`${packageConfig.name}.public-dts-contract.generated-from`, snapshot.generatedFrom === nextContract.generatedFrom, {
    actual: snapshot.generatedFrom,
    expected: nextContract.generatedFrom,
  });
  const releaseChanges = classifyPublicApiReleaseImpact(snapshot, nextContract);
  check(`${packageConfig.name}.public-dts-contract.release-impact-classified`, true, {
    changes: releaseChanges,
    highestRequiredLevel: highestReleaseLevel(releaseChanges),
  });
  const snapshotModelHash = publicDeclarationModelHash(snapshot);
  check(`${packageConfig.name}.public-dts-contract.model-sha256.self`, snapshot.modelSha256 === snapshotModelHash, {
    actual: snapshot.modelSha256,
    expected: snapshotModelHash,
  });
  check(`${packageConfig.name}.public-dts-contract.model-sha256`, snapshot.modelSha256 === nextContract.modelSha256, {
    actual: nextContract.modelSha256,
    expected: snapshot.modelSha256,
    highestRequiredLevel: highestReleaseLevel(releaseChanges),
    releaseChanges,
  });
  check(`${packageConfig.name}.public-dts-contract.sha256`, snapshot.sha256 === nextContract.sha256, {
    actual: nextContract.sha256,
    expected: snapshot.sha256,
    changedFiles: changedContractFiles(snapshot.files ?? [], nextContract.files),
    highestRequiredLevel: highestReleaseLevel(releaseChanges),
    releaseChanges,
  });
  check(`${packageConfig.name}.public-dts-contract.files`, JSON.stringify(snapshot.files) === JSON.stringify(nextContract.files), {
    actual: nextContract.files,
    expected: snapshot.files,
  });
}

async function verifyAssistantUiTokenApiShape(packageConfig) {
  const declarationPath = path.join(packageConfig.root, 'dist', 'tokens.d.ts');
  const manifestPath = path.join(packageConfig.root, 'dist', 'token-manifest.json');
  const runtimePath = path.join(packageConfig.root, 'dist', 'tokens.js');
  const declarationSource = await tryReadFile(declarationPath);
  const metadataMembers = declarationSource ? interfaceMemberNames(declarationSource, declarationPath, 'AssistantUiTokenMetadata') : [];
  const manifestMembers = declarationSource ? interfaceMemberNames(declarationSource, declarationPath, 'AssistantUiTokenManifestEntry') : [];
  const expectedMetadataMembers = [
    'category',
    'changeLevel',
    'cssProperties',
    'cssProperty',
    'cssVar',
    'deprecatedReason',
    'description',
    'doNotUseFor',
    'fallback',
    'guidanceSource',
    'introducedIn',
    'layer',
    'owner',
    'public',
    'replacement',
    'role',
    'status',
    'themeAxis',
    'usage',
    'visibility',
  ];
  const expectedManifestOwnMembers = ['name', 'path', 'selector', 'theme', 'value'];

  check(`${packageConfig.name}.tokens.declaration-source-exists`, Boolean(declarationSource), {
    declaration: relativePath(declarationPath),
  });
  check(`${packageConfig.name}.tokens.metadata-interface-shape`, sameArray(metadataMembers.sort(), expectedMetadataMembers.sort()), {
    actual: metadataMembers.sort(),
    expected: expectedMetadataMembers.sort(),
  });
  check(`${packageConfig.name}.tokens.manifest-entry-interface-shape`, sameArray(manifestMembers.sort(), expectedManifestOwnMembers.sort()), {
    actual: manifestMembers.sort(),
    expected: expectedManifestOwnMembers.sort(),
  });
  check(`${packageConfig.name}.tokens.metadata-declaration-not-unknown`, !/\btokenMetadata:\s*unknown\b/.test(declarationSource ?? ''), {
    declaration: relativePath(declarationPath),
  });

  let runtimeModule;
  try {
    runtimeModule = await import(`${pathToFileURL(runtimePath).href}?verify=${Date.now()}`);
    check(`${packageConfig.name}.tokens.runtime-import`, true, { runtime: relativePath(runtimePath) });
  } catch (error) {
    check(`${packageConfig.name}.tokens.runtime-import`, false, {
      error: error instanceof Error ? error.message : String(error),
      runtime: relativePath(runtimePath),
    });
  }

  if (runtimeModule) {
    const expectedRootKeys = ['color', 'font', 'radius', 'shadow', 'sidebar'];
    const tokenRootKeys = objectKeys(runtimeModule.tokens);
    const tokenMetadataRootKeys = objectKeys(runtimeModule.tokenMetadata);
    check(`${packageConfig.name}.tokens.root-keys`, sameArray(tokenRootKeys, expectedRootKeys), {
      actual: tokenRootKeys,
      expected: expectedRootKeys,
    });
    check(`${packageConfig.name}.tokens.no-raw-theme-roots`, ['theme', 'colorTheme', 'highContrastDark'].every((key) => !(key in (runtimeModule.tokens ?? {}))), {
      actual: tokenRootKeys,
    });
    check(`${packageConfig.name}.tokens.metadata-root-keys`, sameArray(tokenMetadataRootKeys, expectedRootKeys), {
      actual: tokenMetadataRootKeys,
      expected: expectedRootKeys,
    });
  }

  const manifestSource = await tryReadFile(manifestPath);
  let manifest = [];
  let manifestParseError;
  if (manifestSource) {
    try {
      const parsed = JSON.parse(manifestSource);
      manifest = Array.isArray(parsed) ? parsed : [];
      if (!Array.isArray(parsed)) manifestParseError = `Expected array, received ${typeof parsed}`;
    } catch (error) {
      manifestParseError = error instanceof Error ? error.message : String(error);
    }
  }
  check(`${packageConfig.name}.tokens.manifest-json`, Boolean(manifestSource) && !manifestParseError, {
    error: manifestParseError,
    manifest: relativePath(manifestPath),
  });

  const requiredManifestKeys = [
    'category',
    'changeLevel',
    'cssProperties',
    'cssProperty',
    'cssVar',
    'description',
    'doNotUseFor',
    'fallback',
    'guidanceSource',
    'introducedIn',
    'layer',
    'name',
    'owner',
    'path',
    'public',
    'role',
    'selector',
    'status',
    'theme',
    'themeAxis',
    'usage',
    'value',
    'visibility',
  ];
  const allowedManifestKeys = new Set([...requiredManifestKeys, 'deprecatedReason', 'replacement']);
  const manifestShapeIssues = [];
  for (const [index, entry] of manifest.entries()) {
    if (!isRecord(entry)) {
      manifestShapeIssues.push({ index, reason: 'entry is not an object' });
      continue;
    }

    const keys = Object.keys(entry);
    const missing = requiredManifestKeys.filter((key) => !(key in entry));
    const extra = keys.filter((key) => !allowedManifestKeys.has(key));
    const publicShape = entry.public === true && entry.visibility === 'public' && /^--aui-[a-z0-9-]+$/.test(String(entry.name));
    if (missing.length || extra.length || !publicShape) {
      manifestShapeIssues.push({
        extra,
        index,
        missing,
        name: entry.name,
        public: entry.public,
        visibility: entry.visibility,
      });
    }
  }
  check(`${packageConfig.name}.tokens.manifest-entry-runtime-shape`, manifest.length > 0 && manifestShapeIssues.length === 0, {
    count: manifest.length,
    manifestShapeIssues: previewNames(manifestShapeIssues),
  });
}

async function tryReadFile(filePath) {
  try {
    return await readFile(filePath, 'utf8');
  } catch {
    return undefined;
  }
}

function interfaceMemberNames(source, filePath, interfaceName) {
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const members = [];

  for (const statement of sourceFile.statements) {
    if (!ts.isInterfaceDeclaration(statement) || statement.name.text !== interfaceName) continue;
    for (const member of statement.members) {
      const name = member.name;
      if (ts.isIdentifier(name) || ts.isStringLiteral(name)) members.push(name.text);
    }
  }

  return members.sort();
}

function objectKeys(value) {
  return isRecord(value) ? Object.keys(value).sort() : [];
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

async function collectWildcardDeclarationExports(filePath, seen = new Set()) {
  const normalizedPath = path.normalize(filePath);
  if (seen.has(normalizedPath)) return [];
  seen.add(normalizedPath);

  const source = await readFile(normalizedPath, 'utf8');
  const sourceFile = ts.createSourceFile(normalizedPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const wildcardExports = [];

  for (const statement of sourceFile.statements) {
    if (!ts.isExportDeclaration(statement)) continue;
    const specifier = stringLiteralText(statement.moduleSpecifier);
    if (!statement.exportClause) {
      wildcardExports.push({
        file: relativePath(normalizedPath),
        line: sourceFile.getLineAndCharacterOfPosition(statement.getStart(sourceFile)).line + 1,
        specifier,
      });
    }
    if (specifier?.startsWith('.')) {
      const target = await resolveDeclarationModule(normalizedPath, specifier);
      if (target) wildcardExports.push(...(await collectWildcardDeclarationExports(target, seen)));
    }
  }

  return wildcardExports;
}

async function collectDeclarationExports(filePath, issues, seen = new Set()) {
  const normalizedPath = path.normalize(filePath);
  if (seen.has(normalizedPath)) return new Set();
  seen.add(normalizedPath);

  const source = await readFile(normalizedPath, 'utf8');
  const sourceFile = ts.createSourceFile(normalizedPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names = new Set();

  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement)) {
      const specifier = stringLiteralText(statement.moduleSpecifier);
      if (specifier?.startsWith('.')) {
        const target = await resolveDeclarationModule(normalizedPath, specifier);
        if (!target) {
          issues.push({
            file: relativePath(normalizedPath),
            specifier,
            reason: 'relative declaration re-export target was not found',
          });
        }
      }

      const exportClause = statement.exportClause;
      if (!exportClause) {
        if (specifier?.startsWith('.')) {
          const target = await resolveDeclarationModule(normalizedPath, specifier);
          if (target) {
            for (const name of await collectDeclarationExports(target, issues, seen)) names.add(name);
          }
        }
        continue;
      }

      if (ts.isNamedExports(exportClause)) {
        for (const element of exportClause.elements) names.add(element.name.text);
        continue;
      }

      if (ts.isNamespaceExport(exportClause)) names.add(exportClause.name.text);
      continue;
    }

    if (!hasExportModifier(statement)) continue;

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        collectBindingNames(declaration.name, names);
      }
      continue;
    }

    const namedStatement = statement;
    if (namedStatement.name && ts.isIdentifier(namedStatement.name)) {
      names.add(namedStatement.name.text);
    }
  }

  return names;
}

async function collectDeclarationValueExports(filePath, issues, seen = new Set()) {
  const normalizedPath = path.normalize(filePath);
  if (seen.has(normalizedPath)) return new Set();
  seen.add(normalizedPath);

  const source = await readFile(normalizedPath, 'utf8');
  const sourceFile = ts.createSourceFile(normalizedPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names = new Set();

  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (statement.isTypeOnly) continue;

      const specifier = stringLiteralText(statement.moduleSpecifier);
      const exportClause = statement.exportClause;

      if (!exportClause) {
        if (specifier?.startsWith('.')) {
          const target = await resolveDeclarationModule(normalizedPath, specifier);
          if (target) {
            for (const name of await collectDeclarationValueExports(target, issues, seen)) names.add(name);
          }
        }
        continue;
      }

      if (ts.isNamedExports(exportClause)) {
        for (const element of exportClause.elements) {
          if (!element.isTypeOnly) names.add(element.name.text);
        }
      }
      continue;
    }

    if (!hasExportModifier(statement)) continue;

    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) continue;
    if (ts.isModuleDeclaration(statement)) continue;

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        collectBindingNames(declaration.name, names);
      }
      continue;
    }

    if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement)) && statement.name) {
      names.add(statement.name.text);
    }
  }

  return names;
}

async function collectRuntimeExports(filePath) {
  const moduleUrl = pathToFileURL(filePath).href;
  const imported = await import(moduleUrl);
  return new Set(Object.keys(imported).filter((name) => name !== 'default'));
}

function collectBindingNames(name, names) {
  if (ts.isIdentifier(name)) {
    names.add(name.text);
    return;
  }
  if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
    for (const element of name.elements) {
      if (ts.isBindingElement(element)) collectBindingNames(element.name, names);
    }
  }
}

async function resolveDeclarationModule(fromFile, specifier) {
  const basePath = path.resolve(path.dirname(fromFile), specifier);
  const extension = path.extname(basePath);
  const candidates = [];
  if (extension === '.js' || extension === '.mjs' || extension === '.cjs' || extension === '.ts' || extension === '.tsx') {
    candidates.push(basePath.replace(/\.(?:[cm]?js|tsx?)$/, '.d.ts'));
  } else if (extension === '.d.ts') {
    candidates.push(basePath);
  } else if (extension) {
    candidates.push(basePath);
  } else {
    candidates.push(`${basePath}.d.ts`, path.join(basePath, 'index.d.ts'));
  }

  for (const candidate of candidates) {
    if (await fileExists(candidate)) return candidate;
  }
  return undefined;
}

function normalizeConditionalExport(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return {};
  return {
    types: entry.types,
    import: entry.import,
  };
}

function relativeSpecifiersIn(source) {
  const specifiers = [];
  const literalPattern = /(['"])(\.{1,2}\/[^'"]+)\1/g;
  let match;
  while ((match = literalPattern.exec(source))) specifiers.push(match[2]);
  return specifiers;
}

function hasForbiddenSourceExtension(specifier) {
  return /\.[cm]?tsx?$/.test(specifier) && !/\.d\.[cm]?tsx?$/.test(specifier);
}

function hasMissingRuntimeExtension(specifier) {
  if (specifier.endsWith('/')) return true;
  const lastSegment = specifier.split('/').at(-1) ?? '';
  return !/\.[a-zA-Z0-9]+$/.test(lastSegment);
}

async function listFiles(directory, predicate) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(entryPath, predicate)));
    } else if (entry.isFile() && predicate(entryPath)) {
      files.push(entryPath);
    }
  }
  return files;
}

function previewNames(names) {
  if (names.length <= 120) return names;
  return [...names.slice(0, 120), `... ${names.length - 120} more`];
}

function stringLiteralText(node) {
  return node && ts.isStringLiteral(node) ? node.text : undefined;
}

function hasExportModifier(node) {
  return Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
}

async function fileExists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function sameMembers(actual, expected) {
  return sameArray([...actual].sort(), [...expected].sort());
}

function sameArray(actual, expected) {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function hashExportNames(names) {
  return createHash('sha256').update(JSON.stringify([...names].sort())).digest('hex');
}

function uiWireExportNamePatterns() {
  return [
    { name: 'payload-suffix', pattern: /Payload$/ },
    { name: 'wire-name', pattern: /Wire/ },
    { name: 'dto-name', pattern: /Dto|DTO/ },
    { name: 'protocol-name', pattern: /Protocol/ },
    { name: 'chunk-name', pattern: /Chunk/ },
    { name: 'ui-stream-name', pattern: /^(?:Transcript|Workspace)Stream[A-Z]/ },
    { name: 'official-name', pattern: /^Official[A-Z]/ },
    { name: 'stored-message-storage-type', pattern: /^StoredMessage$/ },
  ];
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
