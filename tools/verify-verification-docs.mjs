import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifierCount = (summary) => {
  if (typeof summary.checks === 'number') return summary.checks;
  if (typeof summary.checked === 'number') return summary.checked;
  throw new Error('Verifier summary did not include a numeric checks or checked field');
};
const packageJsonPath = path.join(workspace, 'package.json');
const readmePath = path.join(workspace, 'README.md');
const coverageMatrixPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'COVERAGE_MATRIX.md');
const actionEvidenceSchemaPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'ACTION_EVIDENCE_SCHEMA.md');
const releaseGateWorkflowPath = path.join(workspace, '.github', 'workflows', 'release-gate.yml');
const createActionEvidenceSourcePath = path.join(workspace, 'tools', 'create-action-evidence.mjs');
const projectsCaptureSourcePath = path.join(workspace, 'tools', 'capture-projects-lifecycle-evidence.mjs');
const chatSmokeSourcePath = path.join(workspace, 'tools', 'smoke-chat-browser.mjs');
const smokeProjectsSourcePath = path.join(workspace, 'tools', 'smoke-projects-browser.mjs');
const apiContractsSourcePath = path.join(workspace, 'tools', 'verify-api-contracts.mjs');
const protocolRequestHelpersSourcePath = path.join(workspace, 'tools', 'protocol-request-helpers.mjs');
const protocolPackageSourcePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'index.ts');
const projectsProtocolSourcePath = path.join(workspace, 'tools', 'verify-projects-protocol-parity.mjs');
const projectsVisualSourcePath = path.join(workspace, 'tools', 'verify-projects-visual-parity.mjs');
const chatSurfaceSourcePath = path.join(workspace, 'tools', 'verify-chat-surface-parity.mjs');
const customizeSurfaceSourcePath = path.join(workspace, 'tools', 'verify-customize-surface-parity.mjs');
const settingsSurfaceSourcePath = path.join(workspace, 'tools', 'verify-settings-surface-parity.mjs');
const sidebarSurfaceSourcePath = path.join(workspace, 'tools', 'verify-sidebar-surface-parity.mjs');
const coverageMatrixVerifierSourcePath = path.join(workspace, 'tools', 'verify-coverage-matrix.mjs');
const evidenceStructureSourcePath = path.join(workspace, 'tools', 'verify-evidence-structure.mjs');
const evidenceSafetySourcePath = path.join(workspace, 'tools', 'verify-evidence-safety.mjs');
const cleanWorktreeSourcePath = path.join(workspace, 'tools', 'verify-clean-worktree.mjs');
const runtimeReliabilitySourcePath = path.join(workspace, 'tools', 'verify-runtime-reliability.mjs');
const officialLiveShapeSourcePath = path.join(workspace, 'tools', 'create-official-live-shape-evidence.mjs');
const officialLiveShapeWriterVerifierPath = path.join(workspace, 'tools', 'verify-official-live-shape-writer.mjs');
const protocolRequestKeysSourcePath = path.join(workspace, 'tools', 'verify-protocol-request-keys.mjs');
const captureArtifactRouteSourcePath = path.join(workspace, 'tools', 'capture-artifact-route-evidence.mjs');
const captureAttachmentSourcePath = path.join(workspace, 'tools', 'capture-attachment-evidence.mjs');
const captureConnectorsSkillsSourcePath = path.join(workspace, 'tools', 'capture-connectors-skills-evidence.mjs');
const captureAuthEntrySourcePath = path.join(workspace, 'tools', 'capture-auth-entry-evidence.mjs');
const captureAnonymousQnaSourcePath = path.join(workspace, 'tools', 'capture-anonymous-qna-evidence.mjs');
const captureSharingSourcePath = path.join(workspace, 'tools', 'capture-sharing-evidence.mjs');
const chatBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'adapters', 'chatBackend.ts');
const settingsSmokeSourcePath = path.join(workspace, 'tools', 'smoke-settings-browser.mjs');
const captureSettingsGeneralAccountSourcePath = path.join(workspace, 'tools', 'capture-settings-general-account-evidence.mjs');
const captureSettingsPrivacySourcePath = path.join(workspace, 'tools', 'capture-settings-privacy-evidence.mjs');
const captureSettingsBillingUsageSourcePath = path.join(workspace, 'tools', 'capture-settings-billing-usage-evidence.mjs');
const captureSettingsCapabilitiesDeveloperSourcePath = path.join(workspace, 'tools', 'capture-settings-capabilities-developer-evidence.mjs');
const projectsListDetailNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'projects-list-detail',
  'notes.md',
);
const chatBrowserSmokeNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'chat-browser-smoke',
  'notes.md',
);
const customizeSurfaceNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'customize-surface',
  'notes.md',
);
const settingsVisualNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'settings-visual',
  'notes.md',
);
const authEntryNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'auth-entry',
  'notes.md',
);
const anonymousQnaNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'anonymous-qna',
  'notes.md',
);
const sharingNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'sharing',
  'notes.md',
);
const attachmentNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'chat-attachment',
  'notes.md',
);
const artifactRouteNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'artifacts-route',
  'notes.md',
);
const officialLiveSettingsNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-settings-cloudflare-blocked',
  'notes.md',
);
const officialChromeProjectsScreenshotProvenancePath = path.join(
  workspace,
  '.sessions',
  '2026-06-23-claude-projects-chrome-official',
  'screenshot-provenance.json',
);
const officialLiveIncognitoNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-incognito-chat-chrome-2026-06-23',
  'notes.md',
);
const officialLiveIncognitoFollowupNotesPath = path.join(
  workspace,
  'projects',
  'claude-protocol',
  'protocol-captures',
  'actions',
  'official-live-incognito-followup-chrome-2026-06-24',
  'notes.md',
);

const [
  packageJson,
  readme,
  coverageMatrix,
  actionEvidenceSchema,
  releaseGateWorkflow,
  createActionEvidenceSource,
  projectsCaptureSource,
  chatSmokeSource,
  smokeProjectsSource,
  apiContractsSource,
  protocolRequestHelpersSource,
  protocolPackageSource,
  projectsProtocolSource,
  projectsVisualSource,
  chatSurfaceSource,
  customizeSurfaceSource,
  settingsSurfaceSource,
  sidebarSurfaceSource,
  evidenceStructureSource,
  coverageMatrixVerifierSource,
  evidenceSafetySource,
  cleanWorktreeSource,
  runtimeReliabilitySource,
  officialLiveShapeSource,
  officialLiveShapeWriterVerifier,
  protocolRequestKeysSource,
  captureArtifactRouteSource,
  captureAttachmentSource,
  captureConnectorsSkillsSource,
  captureAuthEntrySource,
  captureAnonymousQnaSource,
  captureSharingSource,
  chatBackendSource,
  settingsSmokeSource,
  captureSettingsGeneralAccountSource,
  captureSettingsPrivacySource,
  captureSettingsBillingUsageSource,
  captureSettingsCapabilitiesDeveloperSource,
  projectsListDetailNotes,
  chatBrowserSmokeNotes,
  customizeSurfaceNotes,
  settingsVisualNotes,
  authEntryNotes,
  anonymousQnaNotes,
  sharingNotes,
  attachmentNotes,
  artifactRouteNotes,
  officialLiveSettingsNotes,
  officialChromeProjectsScreenshotProvenance,
  officialLiveIncognitoNotes,
  officialLiveIncognitoFollowupNotes,
] = await Promise.all([
  readJson(packageJsonPath),
  readFile(readmePath, 'utf8'),
  readFile(coverageMatrixPath, 'utf8'),
  readFile(actionEvidenceSchemaPath, 'utf8'),
  readFile(releaseGateWorkflowPath, 'utf8'),
  readFile(createActionEvidenceSourcePath, 'utf8'),
  readFile(projectsCaptureSourcePath, 'utf8'),
  readFile(chatSmokeSourcePath, 'utf8'),
  readFile(smokeProjectsSourcePath, 'utf8'),
  readFile(apiContractsSourcePath, 'utf8'),
  readFile(protocolRequestHelpersSourcePath, 'utf8'),
  readFile(protocolPackageSourcePath, 'utf8'),
  readFile(projectsProtocolSourcePath, 'utf8'),
  readFile(projectsVisualSourcePath, 'utf8'),
  readFile(chatSurfaceSourcePath, 'utf8'),
  readFile(customizeSurfaceSourcePath, 'utf8'),
  readFile(settingsSurfaceSourcePath, 'utf8'),
  readFile(sidebarSurfaceSourcePath, 'utf8'),
  readFile(evidenceStructureSourcePath, 'utf8'),
  readFile(coverageMatrixVerifierSourcePath, 'utf8'),
  readFile(evidenceSafetySourcePath, 'utf8'),
  readFile(cleanWorktreeSourcePath, 'utf8'),
  readFile(runtimeReliabilitySourcePath, 'utf8'),
  readFile(officialLiveShapeSourcePath, 'utf8'),
  readFile(officialLiveShapeWriterVerifierPath, 'utf8'),
  readFile(protocolRequestKeysSourcePath, 'utf8'),
  readFile(captureArtifactRouteSourcePath, 'utf8'),
  readFile(captureAttachmentSourcePath, 'utf8'),
  readFile(captureConnectorsSkillsSourcePath, 'utf8'),
  readFile(captureAuthEntrySourcePath, 'utf8'),
  readFile(captureAnonymousQnaSourcePath, 'utf8'),
  readFile(captureSharingSourcePath, 'utf8'),
  readFile(chatBackendSourcePath, 'utf8'),
  readFile(settingsSmokeSourcePath, 'utf8'),
  readFile(captureSettingsGeneralAccountSourcePath, 'utf8'),
  readFile(captureSettingsPrivacySourcePath, 'utf8'),
  readFile(captureSettingsBillingUsageSourcePath, 'utf8'),
  readFile(captureSettingsCapabilitiesDeveloperSourcePath, 'utf8'),
  readFile(projectsListDetailNotesPath, 'utf8'),
  readFile(chatBrowserSmokeNotesPath, 'utf8'),
  readFile(customizeSurfaceNotesPath, 'utf8'),
  readFile(settingsVisualNotesPath, 'utf8'),
  readFile(authEntryNotesPath, 'utf8'),
  readFile(anonymousQnaNotesPath, 'utf8'),
  readFile(sharingNotesPath, 'utf8'),
  readFile(attachmentNotesPath, 'utf8'),
  readFile(artifactRouteNotesPath, 'utf8'),
  readFile(officialLiveSettingsNotesPath, 'utf8'),
  readJson(officialChromeProjectsScreenshotProvenancePath),
  readFile(officialLiveIncognitoNotesPath, 'utf8'),
  readFile(officialLiveIncognitoFollowupNotesPath, 'utf8'),
]);

const projectsProtocolSummary = await runJsonVerifier(projectsProtocolSourcePath);
const projectsVisualSummary = await runJsonVerifier(projectsVisualSourcePath);
const chatSurfaceSummary = await runJsonVerifier(chatSurfaceSourcePath);
const customizeSurfaceSummary = await runJsonVerifier(customizeSurfaceSourcePath);
const settingsSurfaceSummary = await runJsonVerifier(settingsSurfaceSourcePath);
const sidebarSurfaceSummary = await runJsonVerifier(sidebarSurfaceSourcePath);
const projectsProtocolCount = verifierCount(projectsProtocolSummary);
const projectsVisualCount = verifierCount(projectsVisualSummary);
const chatSurfaceCount = verifierCount(chatSurfaceSummary);
const customizeSurfaceCount = verifierCount(customizeSurfaceSummary);
const settingsSurfaceCount = verifierCount(settingsSurfaceSummary);
const sidebarSurfaceCount = verifierCount(sidebarSurfaceSummary);
const projectsProtocolCurrentReadmeText = `the current suite checks ${projectsProtocolCount} assertions`;
const projectsProtocolCurrentCaptureText = `currently checks ${projectsProtocolCount} assertions`;
const projectsVisualCurrentText = `the current suite checks ${projectsVisualCount} visual and responsive viewport assertions`;
const chatSurfaceCurrentText = `the current suite checks ${chatSurfaceCount} Chat surface assertions`;
const customizeSurfaceCurrentText = `the current suite checks ${customizeSurfaceCount} Customize surface assertions`;
const customizeCustomConnectorDeepLifecycleText =
  'Customize custom connector deep lifecycle covers validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/connectors readback/cleanup with OAuth credential redaction.';
const customizeCustomConnectorSubmitLifecycleText =
  'Add custom connector validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/readback/cleanup';
const settingsSurfaceCurrentText = `the current suite checks ${settingsSurfaceCount} DOM`;
const sidebarSurfaceCurrentText = `the current suite checks ${sidebarSurfaceCount} sidebar assertions`;

const checks = [];
const verifyScript = packageJson.scripts?.verify ?? '';
const releaseGateScript = packageJson.scripts?.['release:gate'] ?? '';

compareIncludes(
  'sidebarSurface.summary.officialEvidence.settingsGlobalCustomize',
  JSON.stringify(sidebarSurfaceSummary.officialEvidence ?? []),
  'official-live-settings-global-customize-chrome-2026-06-24',
);
compareEquals(
  'sidebarSurface.summary.crossSurfaceChecks.settingsGlobalCustomizeExecuted',
  true,
  Number(sidebarSurfaceSummary.crossSurfaceChecks?.officialSettingsGlobalCustomize ?? 0) > 0,
);
compareEquals('package.packageManager.pnpm', 'pnpm@10.18.3', packageJson.packageManager);
compareCommandSequence('package.verifyFull.orderedStages', packageJson.scripts?.['verify:full'], [
  'pnpm build',
  'pnpm verify:web-bundle-budget',
  'pnpm verify',
]);
compareCommandSequence('package.releaseGate.orderedStages', releaseGateScript, [
  'pnpm install --frozen-lockfile',
  'pnpm typecheck',
  'pnpm verify:full',
  'pnpm verify:a11y-keyboard',
  'pnpm pack:dry-run',
  'pnpm smoke:consumer',
  'pnpm verify:clean-worktree',
]);
compareIncludes('package.releaseGate.includesFrozenInstall', releaseGateScript, 'pnpm install --frozen-lockfile');
compareIncludes('package.releaseGate.includesTypecheck', releaseGateScript, 'pnpm typecheck');
compareIncludes('package.releaseGate.includesVerifyFull', releaseGateScript, 'pnpm verify:full');
compareIncludes('package.releaseGate.includesA11y', releaseGateScript, 'pnpm verify:a11y-keyboard');
compareIncludes('package.releaseGate.includesPackDryRun', releaseGateScript, 'pnpm pack:dry-run');
compareIncludes('package.releaseGate.includesConsumerSmoke', releaseGateScript, 'pnpm smoke:consumer');
compareIncludes('package.releaseGate.includesGitDiffClean', releaseGateScript, 'pnpm verify:clean-worktree');
compareEquals('package.packDryRun.pinsSmokeConsumerPackOnly', 'node tools/smoke-consumer.mjs --pack-only', packageJson.scripts?.['pack:dry-run']);
compareEquals('package.smokeConsumer.pinsSmokeConsumer', 'node tools/smoke-consumer.mjs', packageJson.scripts?.['smoke:consumer']);
compareExcludes('package.releaseGate.noEvidenceRefresh', releaseGateScript, 'pnpm evidence:');
compareExcludes('package.releaseGate.noVisualSmokeRefresh.chat', releaseGateScript, 'pnpm smoke:chat');
compareExcludes('package.releaseGate.noVisualSmokeRefresh.projects', releaseGateScript, 'pnpm smoke:projects');
compareExcludes('package.releaseGate.noVisualSmokeRefresh.settings', releaseGateScript, 'pnpm smoke:settings');
compareIncludes('releaseGateWorkflow.installsDependenciesBeforeBrowser', releaseGateWorkflow, 'run: pnpm install --frozen-lockfile');
compareIncludes('releaseGateWorkflow.runsReleaseGate', releaseGateWorkflow, 'run: pnpm release:gate');
compareExcludes('releaseGateWorkflow.noEvidenceRefresh', releaseGateWorkflow, 'pnpm evidence:');
compareExcludes('releaseGateWorkflow.noDirectChatSmoke', releaseGateWorkflow, 'pnpm smoke:chat');
compareExcludes('releaseGateWorkflow.noDirectProjectsSmoke', releaseGateWorkflow, 'pnpm smoke:projects');
compareExcludes('releaseGateWorkflow.noDirectSettingsSmoke', releaseGateWorkflow, 'pnpm smoke:settings');
compareIncludes('package.verify.includesProtocolRequestKeys', verifyScript, 'pnpm verify:protocol-request-keys');
compareIncludes('package.verify.includesChatSurface', verifyScript, 'pnpm verify:chat-surface');
compareIncludes('package.verify.includesCustomizeSurface', verifyScript, 'pnpm verify:customize-surface');
compareIncludes('package.verify.includesSidebarSurface', verifyScript, 'pnpm verify:sidebar-surface');
compareIncludes('package.verify.includesOfficialLiveShapeWriter', verifyScript, 'pnpm verify:official-live-shape-writer');
compareIncludes('package.verify.includesRuntimeReliability', verifyScript, 'pnpm verify:runtime-reliability');
compareIncludes('package.verify.includesDocsGuard', verifyScript, 'pnpm verify:verification-docs');
compareEquals(
  'package.verifyProtocolRequestKeys.command',
  'node tools/verify-protocol-request-keys.mjs',
  packageJson.scripts?.['verify:protocol-request-keys'],
);
compareEquals('package.smokeChat.command', 'node tools/smoke-chat-browser.mjs', packageJson.scripts?.['smoke:chat']);
compareEquals('package.smokeCustomize.command', 'node tools/smoke-customize-browser.mjs', packageJson.scripts?.['smoke:customize']);
compareEquals('package.smokeCustomizeReuse.command', 'node tools/smoke-customize-browser.mjs --reuse-projects-smoke', packageJson.scripts?.['smoke:customize:reuse']);
compareEquals('package.verifyChatSurface.command', 'node tools/verify-chat-surface-parity.mjs', packageJson.scripts?.['verify:chat-surface']);
compareEquals('package.verifyCustomizeSurface.command', 'node tools/verify-customize-surface-parity.mjs', packageJson.scripts?.['verify:customize-surface']);
compareEquals('package.verifySidebarSurface.command', 'node tools/verify-sidebar-surface-parity.mjs', packageJson.scripts?.['verify:sidebar-surface']);
compareEquals('package.verifyRuntimeReliability.command', 'node tools/verify-runtime-reliability.mjs', packageJson.scripts?.['verify:runtime-reliability']);
compareEquals('package.verifyDocs.command', 'node tools/verify-verification-docs.mjs', packageJson.scripts?.['verify:verification-docs']);
compareEquals(
  'package.verifyOfficialLiveShapeWriter.command',
  'node tools/verify-official-live-shape-writer.mjs',
  packageJson.scripts?.['verify:official-live-shape-writer'],
);
compareEquals('package.evidenceArtifacts.command', 'node tools/capture-artifact-route-evidence.mjs', packageJson.scripts?.['evidence:artifacts']);
compareEquals('package.evidenceAttachment.command', 'node tools/capture-attachment-evidence.mjs', packageJson.scripts?.['evidence:attachment']);
compareEquals('package.evidenceAuthEntry.command', 'node tools/capture-auth-entry-evidence.mjs', packageJson.scripts?.['evidence:auth-entry']);
compareEquals('package.evidenceAnonymousQna.command', 'node tools/capture-anonymous-qna-evidence.mjs', packageJson.scripts?.['evidence:anonymous-qna']);
compareEquals('package.evidenceSharing.command', 'node tools/capture-sharing-evidence.mjs', packageJson.scripts?.['evidence:sharing']);
compareEquals('package.evidenceVisual.command', 'pnpm smoke:chat && pnpm smoke:projects && pnpm smoke:customize:reuse && pnpm smoke:settings', packageJson.scripts?.['evidence:visual']);
compareEquals('package.evidenceOfficialLiveShape.command', 'node tools/create-official-live-shape-evidence.mjs', packageJson.scripts?.['evidence:official-live-shape']);
compareEquals('package.evidenceAll.startsWithBuild', true, packageJson.scripts?.['evidence:all']?.startsWith('pnpm build && '));
compareIncludes('package.evidenceAll.includesArtifacts', packageJson.scripts?.['evidence:all'], 'pnpm evidence:artifacts');
compareIncludes('package.evidenceAll.includesAttachment', packageJson.scripts?.['evidence:all'], 'pnpm evidence:attachment');
compareIncludes('package.evidenceAll.includesAuthEntry', packageJson.scripts?.['evidence:all'], 'pnpm evidence:auth-entry');
compareIncludes('package.evidenceAll.includesAnonymousQna', packageJson.scripts?.['evidence:all'], 'pnpm evidence:anonymous-qna');
compareIncludes('package.evidenceAll.includesSharing', packageJson.scripts?.['evidence:all'], 'pnpm evidence:sharing');
compareIncludes('package.evidenceAll.includesVisual', packageJson.scripts?.['evidence:all'], 'pnpm evidence:visual');
compareIncludes('readme.build.documented', readme, '`pnpm build` builds the protocol, UI, web, and backend packages');
compareIncludes('readme.verifyFull.documented', readme, '`pnpm verify:full` runs `pnpm build`, `pnpm verify:web-bundle-budget`, and then `pnpm verify`');
compareIncludes('readme.releaseGate.documented', readme, '`pnpm release:gate` runs a frozen install, typecheck, `pnpm verify:full`, a11y keyboard checks, package dry-run, consumer smoke, and the git diff plus untracked-file clean check');
compareIncludes('readme.releaseGate.noEvidenceRefresh', readme, 'It intentionally does not run `evidence:*` capture scripts or visual evidence refresh smokes');
compareIncludes('cleanWorktree.usesDiff', cleanWorktreeSource, "['diff', '--exit-code']");
compareIncludes('cleanWorktree.usesCachedDiff', cleanWorktreeSource, "['diff', '--cached', '--exit-code']");
compareIncludes('cleanWorktree.usesUntrackedCheck', cleanWorktreeSource, "['ls-files', '--others', '--exclude-standard']");
compareIncludes('runtimeReliability.sourcePresent', runtimeReliabilitySource, 'verify-runtime-reliability.mjs');
compareIncludes('readme.evidenceVisual.documented', readme, '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence');
compareIncludes('readme.evidenceAll.startsWithBuild', readme, '`pnpm evidence:all` runs `pnpm build`, then the protocol/action capture scripts');
compareIncludes('readme.evidenceAll.staleBuildGuard', readme, 'preventing stale build artifacts from being captured');
compareIncludes('readme.smokeChat.documented', readme, '`pnpm smoke:chat` refreshes local `chat-browser-smoke` create/follow-up browser evidence');
compareIncludes('readme.smokeCustomize.documented', readme, '`pnpm smoke:customize` refreshes standalone local `customize-surface` evidence');
compareIncludes('readme.verifyChatSurface.documented', readme, '`pnpm verify:chat-surface` compares controlled local Chat create/follow-up browser smoke evidence');
compareIncludes('readme.verifyCustomizeSurface.documented', readme, '`pnpm verify:customize-surface` compares standalone local `customize-surface` evidence');
compareIncludes('readme.verifyCustomizeSurface.currentCount', readme, customizeSurfaceCurrentText);
compareIncludes('readme.customizeCustomConnectorDeepLifecycle', readme, customizeCustomConnectorDeepLifecycleText);
compareIncludes('readme.responsiveMatrix.customizeIncluded', readme, 'Chat, Projects, Customize, and Settings responsive visual-smoke');
compareIncludes('readme.evidenceOfficialLiveShape.documented', readme, '`pnpm evidence:official-live-shape -- --id <id> --surface <surface> --route <route>`');
compareIncludes('readme.verifyOfficialLiveShapeWriter.documented', readme, '`pnpm verify:official-live-shape-writer` feeds a credential-bearing synthetic browser/CDP shape');
compareIncludes('actionEvidenceSchema.smokeChat.command', actionEvidenceSchema, 'Use `pnpm smoke:chat` after `pnpm build`');
compareIncludes('actionEvidenceSchema.smokeCustomize.command', actionEvidenceSchema, 'Use `pnpm smoke:customize` after `pnpm build`');
compareIncludes('actionEvidenceSchema.smokeCustomize.customConnectorDeepLifecycle', actionEvidenceSchema, customizeCustomConnectorSubmitLifecycleText);
compareIncludes('actionEvidenceSchema.verifyCustomizeSurface.command', actionEvidenceSchema, 'Use `pnpm verify:customize-surface` after `pnpm smoke:customize`');
compareIncludes('actionEvidenceSchema.officialLiveShape.command', actionEvidenceSchema, 'pnpm evidence:official-live-shape -- --id <id> --surface <surface> --route <route>');
compareIncludes('officialLiveShape.sourceKind', officialLiveShapeSource, "source: 'official-live-shape-only'");
compareIncludes('officialLiveShape.rejectsBodies', officialLiveShapeSource, '/"requestBody"\\s*:/i');
compareIncludes('officialLiveShape.rejectsStorage', officialLiveShapeSource, '/"(localStorage|sessionStorage|indexedDB|browserStorage)"\\s*:\\s*(?!false|null|\\[\\]|\\{\\})/i');
compareIncludes('officialLiveShape.rejectsDynamicTokens', officialLiveShapeSource, '/[A-Za-z0-9_-]{80,}/');
compareIncludes('officialLiveShapeWriterVerifier.syntheticCredentialShape', officialLiveShapeWriterVerifier, 'buildRawShapeInput');
compareIncludes('officialLiveShapeWriterVerifier.noRawCredentialValue', officialLiveShapeWriterVerifier, 'output.noAuthorizationValue');
compareIncludes('officialLiveShapeWriterVerifier.noBrowserStorageValue', officialLiveShapeWriterVerifier, 'output.noRequestBodyValue');
compareIncludes('readme.officialLiveShape.requiredProjectsSettings', readme, 'requires both `official-live-projects-cloudflare-blocked` and `official-live-settings-cloudflare-blocked`');
compareIncludes('readme.officialLiveShape.projectsRouteBoundary', readme, '`official-live-projects-login-boundary-2026-06-23` current `/projects` route-boundary/collapsed-sidebar shape');
compareIncludes('readme.officialLiveShape.projectsChromeAuthenticated', readme, '`official-live-projects-chrome-authenticated-2026-06-23`, captured through Google Chrome logged-in route/network/layout shape');
compareIncludes('readme.officialLiveShape.projectsChromeAuthenticatedHeaderNames', readme, 'official query-key and app/browser header-name guards');
compareIncludes('readme.officialLiveShape.projectsChromeInteractions', readme, '`official-live-projects-chrome-interactions-2026-06-23`, captured through Google Chrome official Projects sort/search/new-project/row-menu interaction DOM/network/layout shape');
compareIncludes('readme.officialLiveShape.projectsDetailChrome', readme, '`official-live-projects-detail-chrome-2026-06-23`, captured through Google Chrome official Project detail reload fan-out DOM/network/layout shape');
compareIncludes('readme.officialLiveShape.projectsDetailInteractionsChrome', readme, '`official-live-projects-detail-interactions-chrome-2026-06-23`, captured through Google Chrome official Project detail action menu/Edit details/Archive/Delete/Add files/Instructions non-mutating interaction DOM/network/layout shape');
compareIncludes('readme.officialLiveShape.projectsDetailModelMenuChrome', readme, '`official-live-projects-detail-model-menu-chrome-2026-06-24`, captured through Google Chrome official Project detail model menu route/origin/safety/network fan-out/menu item/geometry shape');
compareIncludes('readme.officialLiveShape.projectsDetailEffortMenuChrome', readme, '`official-live-projects-detail-effort-menu-chrome-2026-06-24`, captured through Google Chrome official Project detail Effort submenu hover shape');
compareIncludes(
  'readme.evidenceSourceLabels.projectsLocalNotOfficial',
  readme,
  '`projects-list-detail/screenshot.png` and `browser-smoke-summary.json` are local localhost-controlled smoke evidence and must not be described as official screenshots',
);
compareIncludes(
  'readme.evidenceSourceLabels.settingsLocalNotOfficial',
  readme,
  '`settings-visual/screenshot.png` is local localhost-controlled Settings smoke evidence for `/new#settings/general`, not an official `claude.ai` screenshot',
);
compareIncludes(
  'readme.evidenceSourceLabels.officialChromeProjectsScreenshot',
  readme,
  '`.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png` is the official Google Chrome Projects viewport screenshot with sanitized DOM/network summaries',
);
compareIncludes(
  'readme.evidenceSourceLabels.officialChromeProjectsScreenshotManifest',
  readme,
  '`.sessions/2026-06-23-claude-projects-chrome-official/screenshot-provenance.json` separates the official screenshot from local comparison screenshots in that same session',
);
compareIncludes('readme.screenshotEvidenceProvenance', readme, 'Screenshot evidence must carry `action.screenshot.path`, `route`, `source`, `origin`, and `officialClaudeAi`');
compareIncludes('readme.officialLiveShape.settingsChromeAuthenticated', readme, '`official-live-settings-chrome-authenticated-2026-06-23`, captured through Google Chrome logged-in route/hash modal/network/layout shape');
compareIncludes('readme.officialLiveShape.settingsPrivacyChrome', readme, '`official-live-settings-privacy-chrome-2026-06-24`, captured through Google Chrome logged-in Settings Privacy route/hash modal/network/layout shape');
compareIncludes('readme.officialLiveShape.settingsCustomizeNavChrome', readme, '`official-live-settings-customize-nav-chrome-2026-06-23`, captured through Google Chrome logged-in Settings Customize Skills/Connectors/Plugins click/hash/nav/network shape');
compareIncludes('readme.officialLiveShape.settingsCapabilitiesMovedLinkChrome', readme, '`official-live-settings-capabilities-moved-link-chrome-2026-06-23`, captured through Google Chrome logged-in Settings Capabilities moved-link shape');
compareIncludes('readme.officialLiveShape.settingsGlobalCustomizeChrome', readme, '`official-live-settings-global-customize-chrome-2026-06-24`, captured through Google Chrome logged-in Settings Privacy shape proving the global `/customize` sidebar anchor');
compareIncludes('readme.officialShape.settingsBillingUsageSanitized', readme, '`official-settings-billing-usage-sanitized-2026-06-24`, derived from official records 066/067');
compareIncludes('readme.officialLiveShape.incognitoChrome', readme, 'official Chrome `/new?incognito=` temporary chat request/SSE/fan-out shape');
compareIncludes('readme.officialLiveShape.unsafeBoundaryPaths', readme, 'unsafe official account/billing/subscription/delete boundary paths');
compareIncludes('evidenceStructure.requiredOfficialLiveShapeActions', evidenceStructureSource, 'requiredOfficialLiveShapeActions');
compareIncludes('evidenceStructure.projectsEvidenceProvenance', evidenceStructureSource, 'checkProjectsEvidenceProvenance');
compareIncludes('evidenceStructure.officialProjectsEvidenceProvenance', evidenceStructureSource, 'checkOfficialProjectsEvidenceProvenance');
compareIncludes('evidenceStructure.officialChromeProjectsScreenshotManifestGuard', evidenceStructureSource, 'checkOfficialChromeProjectsScreenshotProvenance');
compareIncludes('evidenceStructure.officialIncognitoChatEvidence', evidenceStructureSource, 'checkOfficialLiveIncognitoChatEvidence');
compareIncludes('evidenceStructure.projectsOfficialChromeScreenshotProvenance', evidenceStructureSource, 'official-projects-chrome-viewport.png');
compareIncludes('evidenceStructure.requiredOfficialLiveSettings', evidenceStructureSource, "'official-live-settings-cloudflare-blocked'");
compareIncludes('evidenceStructure.requiredOfficialLiveSettingsRoute', evidenceStructureSource, "route: '/settings'");
compareIncludes('settingsSurface.officialLiveSettingsSource', settingsSurfaceSource, "officialLiveSettings: settingsEvidencePath('official-live-settings-cloudflare-blocked')");
compareIncludes('settingsSurface.officialLiveSettingsCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsBoundary');
compareIncludes('settingsSurface.officialLiveSettingsRouteProbe', settingsSurfaceSource, "record.path === '/settings'");
compareIncludes('settingsSurface.officialLiveSettingsSafety', settingsSurfaceSource, 'officialLiveSettings.action.safety.cloudflareDynamicValuesPersisted');
compareIncludes('settingsSurface.officialLiveSettingsUnsafeBoundaryGuard', settingsSurfaceSource, 'officialLiveSettings.network.noUnsafeAccountBoundaryPaths');
compareIncludes('settingsSurface.officialLiveSettingsChromeAuthenticatedSource', settingsSurfaceSource, "officialLiveSettingsChromeAuthenticated: settingsEvidencePath('official-live-settings-chrome-authenticated-2026-06-23')");
compareIncludes('settingsSurface.officialLiveSettingsChromeAuthenticatedCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsChromeAuthenticatedShape');
compareIncludes('settingsSurface.officialLiveSettingsChromeAuthenticatedRouteHash', settingsSurfaceSource, "officialLiveSettingsChromeAuthenticated.dom.hash");
compareIncludes('settingsSurface.officialLiveSettingsChromeAuthenticatedCustomizeLabels', settingsSurfaceSource, "JSON.stringify(['Skills', 'Connectors', 'Plugins'])");
compareIncludes('settingsSurface.officialLiveSettingsChromeAuthenticatedNetworkGuard', settingsSurfaceSource, 'officialLiveSettingsChromeAuthenticated.network.notificationChannels.bodyOmitted');
compareIncludes('settingsSurface.officialLiveSettingsPrivacyChromeSource', settingsSurfaceSource, "officialLiveSettingsPrivacyChrome: settingsEvidencePath('official-live-settings-privacy-chrome-2026-06-24')");
compareIncludes('settingsSurface.officialLiveSettingsPrivacyChromeCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsPrivacyChromeShape');
compareIncludes('settingsSurface.officialLiveSettingsCustomizeNavChromeSource', settingsSurfaceSource, "officialLiveSettingsCustomizeNavChrome: settingsEvidencePath('official-live-settings-customize-nav-chrome-2026-06-23')");
compareIncludes('settingsSurface.officialLiveSettingsCustomizeNavChromeCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsCustomizeNavChromeShape');
compareIncludes('settingsSurface.officialLiveSettingsCustomizeNavChromeNetworkGuard', settingsSurfaceSource, '/api/oauth/organizations/:uuid/oauth_tokens');
compareIncludes('settingsSurface.officialLiveSettingsCapabilitiesMovedLinkChromeSource', settingsSurfaceSource, "officialLiveSettingsCapabilitiesMovedLinkChrome: settingsEvidencePath('official-live-settings-capabilities-moved-link-chrome-2026-06-23')");
compareIncludes('settingsSurface.officialLiveSettingsCapabilitiesMovedLinkChromeCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsCapabilitiesMovedLinkChromeShape');
compareIncludes('settingsSurface.officialLiveSettingsCapabilitiesMovedLinkChromeNoCustomizeButton', settingsSurfaceSource, 'officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.leftNavButtonCount');
compareIncludes('settingsSurface.officialLiveSettingsCapabilitiesMovedLinkChromeMovedLinkHref', settingsSurfaceSource, '/customize/skills');
compareIncludes('settingsSurface.officialLiveSettingsGlobalCustomizeChromeSource', settingsSurfaceSource, "officialLiveSettingsGlobalCustomizeChrome: settingsEvidencePath('official-live-settings-global-customize-chrome-2026-06-24')");
compareIncludes('settingsSurface.officialLiveSettingsGlobalCustomizeChromeCheck', settingsSurfaceSource, 'checkOfficialLiveSettingsGlobalCustomizeChromeShape');
compareIncludes('settingsSurface.officialLiveSettingsGlobalCustomizeChromeHref', settingsSurfaceSource, "officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.href");
compareIncludes(
  'sidebarSurface.officialLiveSettingsGlobalCustomizeChromeSource',
  sidebarSurfaceSource,
  'official-live-settings-global-customize-chrome-2026-06-24',
);
compareIncludes(
  'sidebarSurface.officialLiveSettingsGlobalCustomizeChromeCheck',
  sidebarSurfaceSource,
  'checkOfficialSettingsGlobalCustomizeSidebarEvidence',
);
compareIncludes('settingsSurface.officialSettingsBillingUsageSanitizedSource', settingsSurfaceSource, "officialSettingsBillingUsageSanitized: settingsEvidencePath('official-settings-billing-usage-sanitized-2026-06-24')");
compareIncludes('settingsSurface.officialSettingsBillingUsageSanitizedCheck', settingsSurfaceSource, 'checkOfficialSettingsBillingUsageSanitizedShape');
compareIncludes('settingsSurface.officialSettingsBillingUsageSanitizedPricingOmitted', settingsSurfaceSource, 'officialSettingsBillingUsageSanitized.network.consumerPricingOmitted');
compareIncludes('settingsSurface.settingsSidebarStructureGuard', settingsSurfaceSource, 'checkSettingsSidebarStructure');
compareIncludes('settingsSurface.settingsSidebarStructureNoCustomizeButton', settingsSurfaceSource, 'settingsVisual.settingsSidebarStructure.customizeTextLeftNavButtonCount');
compareIncludes('settingsSurface.settingsSidebarStructureCustomizeButtonHrefNull', settingsSurfaceSource, 'settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.href');
compareIncludes('settingsSurface.settingsSidebarStructureCustomizeButtonTargetHref', settingsSurfaceSource, 'settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.targetHref');
compareIncludes('settingsSurface.settingsSourceCustomizeButtonTypeOnly', settingsSurfaceSource, 'settingsSource.ui.nav.customizeEntries.buttonTypeOnly');
compareIncludes('settingsSurface.settingsSourceCustomizeTargetHrefMetadata', settingsSurfaceSource, 'settingsSource.ui.nav.customizeEntries.targetHrefMetadata');
compareIncludes('settingsSurface.settingsSourceCustomizeModalSectionChange', settingsSurfaceSource, 'settingsSource.ui.nav.customizeEntries.modalSectionChange');
compareIncludes('settingsSurface.settingsSourceCustomizeNoAnchorTags', settingsSurfaceSource, 'settingsSource.ui.nav.customizeEntries.noAnchorTags');
compareIncludes('settingsSurface.settingsSourceCustomizeNoDirectStandaloneRoute', settingsSurfaceSource, 'settingsSource.ui.nav.customizeEntries.noDirectStandaloneRoute');
compareIncludes('readme.settingsSidebarStructureCustomizeHref', readme, 'Settings Customize sidebar entries now preserve the official button shape');
compareIncludes('readme.settingsSidebarStructureCustomizeTargetHref', readme, 'button DOM `href` is null while standalone route targets are recorded separately as `targetHref`');
compareIncludes('settingsSurface.settingsSidebarStructureMovedLinkColor', settingsSurfaceSource, "settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.color");
compareIncludes('settingsSurface.leftNavClickSequenceGuard', settingsSurfaceSource, 'checkSettingsNavClickSequence');
compareIncludes('settingsSurface.leftNavClickSequenceHitPointGuard', settingsSurfaceSource, "compareEquals(`${prefix}.click.method`, 'hit-point-mouse-events'");
compareIncludes('officialLiveSettingsNotes.title', officialLiveSettingsNotes, '# Official live Settings blocked shape');
compareIncludes('officialLiveSettingsNotes.safety', officialLiveSettingsNotes, 'Credential values, browser storage, request bodies, response bodies, and dynamic Cloudflare challenge values are not persisted.');
compareIncludes('readme.contracts.sseEventNamePayloadType', readme, 'completion SSE `event:` names match `data.type`');
compareIncludes('readme.contracts.ssePayloadShapes', readme, 'validates required SSE payload shapes');
compareIncludes('readme.contracts.requiredNonErrorChatSseEvents', readme, 'required non-error Chat SSE events from `officialChatStreamEventTypes`');
compareIncludes('readme.contracts.chatSsePhaseEvents', readme, 'derive Chat SSE initialization and content-block phase checks from protocol-package tuples');
compareIncludes('readme.contracts.chatSseTerminalEvents', readme, 'derive Chat SSE terminal event checks from `officialChatStreamTerminalEventTypes`');
compareIncludes('readme.contracts.chatSsePayloadEnums', readme, 'Chat SSE stop reasons, content-block types, delta types, and error codes from protocol-package tuples');
compareIncludes('readme.contracts.sseEventOrder', readme, 'content-block event order');
compareIncludes('readme.contracts.chatCompletionRequestKeys', readme, 'officialChatCompletionKeys');
compareIncludes('readme.contracts.chatCompletionCreateConversationRequestKeys', readme, 'officialChatCompletionCreateConversationKeys');
compareIncludes('readme.contracts.chatCompletionFollowupRequestKeys', readme, 'officialChatCompletionFollowupKeys');
compareIncludes('readme.protocolRequestKeys.documented', readme, '`pnpm verify:protocol-request-keys`');
compareIncludes('readme.protocolRequestKeys.noAnonymousResponseWrappers', readme, 'frontend adapter rejection of anonymous `this.request<{ ... }>` response wrappers');
compareIncludes('readme.protocolRequestKeys.noUnknownResponseGenerics', readme, '`this.request<unknown>`, `publicDirectoryRequest<unknown>`, and `this.request<void>` response generics');
compareIncludes('readme.protocolRequestKeys.chatStreamDeltaHelpers', readme, 'frontend/backend stream text and stop-reason parsing use protocol-package official Chat SSE delta helpers instead of local compatibility readers');
compareIncludes('protocolRequestKeys.chatStreamDeltaHelpersGuard', protocolRequestKeysSource, 'chatStreamDeltaHelpers.single-protocol-source');
compareIncludes('protocolRequestKeys.noLegacyContentDeltaGuard', protocolRequestKeysSource, 'chatStream.rejectsLegacyContentDeltaEventName');
compareIncludes('readme.contracts.chatActionRequestKeys', readme, 'builds Chat message/conversation action requests from protocol-package conversation/message request-key arrays');
compareIncludes('readme.contracts.artifactAttachmentRequestKeys', readme, 'builds artifact and attachment requests from protocol-package artifact/attachment request-key arrays');
compareIncludes('readme.contracts.connectorSkillRequestKeys', readme, 'builds Directory connector/skill requests from protocol-package connector/skill request-key arrays');
compareIncludes('readme.contracts.projectsRequestKeys', readme, 'builds Projects lifecycle requests from protocol-package project request-key arrays');
compareIncludes('readme.contracts.projectSyncTriggerRequestBody', readme, 'officialProjectSyncTriggerRequestBody');
compareIncludes('readme.contracts.codeRouteEndpoints', readme, 'validates the official-shaped Code `code/repos` and provider/owner/repo `branches` response wrappers without local compatibility fields');
compareIncludes('readme.projectsBackendValidation', readme, 'Backend Projects mutation/document/knowledge/sync validation also calls protocol-package `officialProject*RequestBody` builders');
compareIncludes(
  'readme.projectsSyncConfigBackendValidation',
  readme,
  'Backend Projects sync create validation also calls the protocol-package GitHub, Google Drive, and MCP resource sync config builders',
);
compareIncludes(
  'readme.projectsSyncTriggerFanoutBody',
  readme,
  'Projects create post-action fan-out and lifecycle evidence POST `/projects/:projectId/sync` through `projectSyncTriggerRequestBody({ projectUuid })`',
);
compareIncludes(
  'coverageMatrix.projectsSyncTriggerFanoutBody',
  coverageMatrix,
  'create-time `/projects/:projectId/sync` trigger POST through `projectSyncTriggerRequestBody({ projectUuid })`',
);
compareIncludes(
  'protocolRequestKeys.projectsSyncTriggerFanoutGuard',
  protocolRequestKeysSource,
  'projectsSyncTriggerFanout.protocol-builder-use',
);
compareIncludes(
  'readme.artifactAttachmentConnectorSkillBackendValidation',
  readme,
  'Backend Artifacts, Attachments, Connectors, and Skills validation also calls protocol-package',
);
compareIncludes(
  'readme.authBillingNotificationMessageConversationRemoteBackendValidation',
  readme,
  'Backend Auth, Billing, Notification, message-action, conversation-action, and custom remote-server validation also calls protocol-package',
);
compareIncludes('readme.chatCompletionBackendValidation', readme, 'Backend Chat completion validation also calls protocol-package `officialChatCompletionRequestBody`');
compareIncludes('readme.settingsBackendValidation', readme, 'Backend Settings update/action validation also calls protocol-package `officialSettingsUpdateRequestBody`');
compareIncludes('readme.contracts.settingsWireRequestKeys', readme, 'officialSettingsWireKeys');
compareIncludes('readme.contracts.authStartRequestKeys', readme, 'officialAuthStartKeys');
compareIncludes('readme.contracts.authEntryReceiptSafety', readme, 'validates auth-entry receipt shape/status/credential safety');
compareIncludes('readme.contracts.billingNotificationRequestKeys', readme, 'officialConsumerPricingKeys');
compareIncludes('readme.contracts.notificationChannelsRequestKeys', readme, 'officialNotificationChannelsKeys');
compareIncludes('readme.contracts.remoteServerRequestKeys', readme, 'officialRemoteServerCreateKeys');
compareIncludes('readme.evidenceStructure.chatSse', readme, 'requires all persisted chat SSE evidence to keep official event types');
compareIncludes('readme.evidenceStructure.chatTranscriptSurface', readme, 'requires chat transcript-surface DOM/layout evidence');
compareIncludes('readme.evidenceStructure.chatTranscriptSurfaceCards', readme, 'tool/artifact/choice/Markdown/limit/stop/error card states');
compareIncludes('readme.evidenceStructure.focusedNetworkEvidence', readme, 'parses and safety-checks optional `network-focused-*.ndjson` evidence files');
compareIncludes('readme.evidenceStructure.focusedNetworkSafetyFlags', readme, 'requires any focused record safety flags');
compareIncludes('readme.evidenceStructure.chatCompletionNetwork', readme, 'requires persisted chat completion network evidence to keep official request keys');
compareIncludes('readme.evidenceStructure.chatMessageActionsDom', readme, 'requires `chat-message-actions` to keep user/assistant action button order/icon/network metadata');
compareIncludes('readme.evidenceStructure.chatMessageActionsLayout', readme, 'responsive action-bar layout matrix evidence');
compareIncludes('readme.evidenceStructure.chatAttachmentDom', readme, 'requires `chat-attachment` to keep composer chip name/size/remove state');
compareIncludes('readme.evidenceStructure.chatAttachmentLayout', readme, 'responsive composer-chip/transcript-card width matrix');
compareIncludes('readme.evidenceStructure.authEntryDom', readme, 'requires `auth-entry` to keep auth-card control order');
compareIncludes('readme.evidenceStructure.authEntryLayout', readme, 'responsive login card width matrix');
compareIncludes('readme.evidenceStructure.authEntryControlStates', readme, 'Google/email/SSO hover/focus/invalid control states');
compareIncludes('readme.evidenceStructure.sharingDom', readme, 'requires `sharing` to keep conversation-menu entry state');
compareIncludes('readme.evidenceStructure.sharingLayout', readme, 'responsive dialog/public-content layout matrix');
compareIncludes('readme.evidenceStructure.artifactsDom', readme, 'requires `artifacts-route` to keep route shell controls');
compareIncludes('readme.evidenceStructure.artifactsLayout', readme, 'responsive grid/preview-panel layout matrix');
compareIncludes('readme.evidenceStructure.connectorsSkillsDom', readme, 'requires `connectors-skills` to keep Customize navigation tabs');
compareIncludes('readme.evidenceStructure.connectorsSkillsLayout', readme, 'responsive list/detail panel width matrix');
compareIncludes('readme.evidenceStructure.sensitiveCredentialValuePlaceholders', readme, 'notification `registration_token` to be redacted placeholders');
compareIncludes('readme.evidenceSafety.packageScripts', readme, 'root `package.json` scripts');
compareIncludes('readme.evidenceSafety.captureSourceFixedIds', readme, 'source capture helpers that would write fixed `anthropic-device-id`');
compareIncludes('readme.evidenceStructure.projectsBrowserSmokeBackendRequests', readme, 'all 46 Projects browser-smoke backend request summaries with category counts');
compareIncludes(
  'readme.evidenceStructure.projectsRequestKeys',
  readme,
  'protocol-package request key shape for Project create, docs create, project knowledge create, sync create, sync update, sync delete-many, and sync-trigger bodies, focused custom connector remote-server create/list/bootstrap/cleanup evidence with official request-key guard',
);
compareIncludes('readme.evidenceStructure.settingsRequestShapes', readme, 'official Settings update/action request body key shapes');
compareIncludes('readme.evidenceStructure.settingsVisualNetworkContext', readme, 'network context tags for every Settings section and viewport-matrix section/viewport pair');
compareIncludes('readme.evidenceStructure.settingsVisualNetworkSummaryPaths', readme, 'binds every Settings visual `networkBySection.paths` summary entry back to a network record');
compareIncludes('readme.evidenceStructure.settingsVisualCustomizeSearchNoResults', readme, 'Settings visual evidence structure also guards `Customize` search no-results evidence and protocol search-index exclusion for the `Customize` group label.');
compareIncludes('readme.evidenceStructure.longContentBase64Rejected', readme, 'long raw `contentBase64` payloads');
compareIncludes('readme.settingsSmoke.localScreenshotEvidence', readme, 'local `settings-visual/screenshot.png` for the Settings General modal at `/new#settings/general`');
compareIncludes('readme.coverageMatrix.actionMetadata', readme, 'reads each mapped `action.json` to verify id/source/route/safety metadata');
compareIncludes('readme.protocolRequestKeys.dtoTypesDocumented', readme, 'official request-key arrays, official request DTO types, official response DTO types');
compareIncludes('readme.protocolRequestKeys.healthDto', readme, 'OfficialHealthPayload');
compareIncludes('readme.protocolRequestKeys.directoryServersDto', readme, 'OfficialDirectoryServersPayload');
compareIncludes('readme.protocolRequestKeys.accountProfileDto', readme, 'OfficialAccountProfilePayload');
compareIncludes('readme.protocolRequestKeys.organizationDetailsDto', readme, 'OfficialOrganizationDetailsPayload');
compareIncludes('readme.protocolRequestKeys.overageSpendLimitDto', readme, 'OfficialOverageSpendLimitPayload');
compareIncludes('readme.protocolRequestKeys.paymentMethodDto', readme, 'OfficialPaymentMethodPayload');
compareIncludes('readme.protocolRequestKeys.usageDto', readme, 'OfficialUsagePayload');
compareIncludes('readme.protocolRequestKeys.conversationListDto', readme, 'OfficialConversationListPayload');
compareIncludes('readme.protocolRequestKeys.claudeWebExperienceDto', readme, 'OfficialClaudeWebExperiencePayload');
compareIncludes('readme.protocolRequestKeys.activeSessionsDto', readme, 'OfficialActiveSessionsPayload');
compareIncludes('readme.protocolRequestKeys.tokenBakeoffDto', readme, 'OfficialTokenBakeoffPayload');
compareIncludes('readme.protocolRequestKeys.syncSettingsDto', readme, 'OfficialSyncSettingsPayload');
compareIncludes('readme.protocolRequestKeys.appStartDto', readme, 'OfficialAppStartPayload');
compareIncludes('readme.protocolRequestKeys.conversationDetailDto', readme, 'OfficialConversationDetailPayload');
compareIncludes('readme.protocolRequestKeys.conversationTitleResponseDto', readme, 'OfficialConversationTitleResponsePayload');
compareIncludes('readme.protocolRequestKeys.conversationResponseDto', readme, 'OfficialConversationResponsePayload');
compareIncludes('readme.protocolRequestKeys.conversationDeleteDto', readme, 'OfficialConversationDeletePayload');
compareIncludes('readme.protocolRequestKeys.projectDocumentDeleteDto', readme, 'OfficialProjectDocumentDeletePayload');
compareIncludes('readme.protocolRequestKeys.projectDocumentListDto', readme, 'OfficialProjectDocumentListPayload');
compareIncludes('readme.protocolRequestKeys.projectDocumentResponseDto', readme, 'OfficialProjectDocumentResponsePayload');
compareIncludes('readme.protocolRequestKeys.projectDetailDto', readme, 'OfficialProjectDetailPayload');
compareIncludes('readme.protocolRequestKeys.projectAccountsDto', readme, 'OfficialProjectAccountsPayload');
compareIncludes('readme.protocolRequestKeys.projectPermissionsDto', readme, 'OfficialProjectPermissionsPayload');
compareIncludes('readme.protocolRequestKeys.projectRolesDto', readme, 'OfficialProjectRolesPayload');
compareIncludes('readme.protocolRequestKeys.projectSyncSourceListDto', readme, 'OfficialProjectSyncSourceListPayload');
compareIncludes('readme.protocolRequestKeys.projectSyncSourceResponseDto', readme, 'OfficialProjectSyncSourceResponsePayload');
compareIncludes('readme.protocolRequestKeys.projectSyncSourceDeleteDto', readme, 'OfficialProjectSyncSourceDeletePayload');
compareIncludes('readme.protocolRequestKeys.projectFileListDto', readme, 'OfficialProjectFileListPayload');
compareIncludes('readme.protocolRequestKeys.projectSyncStatusDto', readme, 'OfficialProjectSyncStatusPayload');
compareIncludes('readme.protocolRequestKeys.projectSyncTriggerDto', readme, 'OfficialProjectSyncTriggerPayload');
compareIncludes('readme.protocolRequestKeys.projectListDto', readme, 'OfficialProjectListPayload');
compareIncludes('readme.protocolRequestKeys.projectDeleteDto', readme, 'OfficialProjectDeletePayload');
compareIncludes('readme.protocolRequestKeys.legacyProjectListDto', readme, 'OfficialLegacyProjectListPayload');
compareIncludes('readme.protocolRequestKeys.projectCountDto', readme, 'OfficialProjectCountPayload');
compareIncludes('readme.protocolRequestKeys.starterProjectDto', readme, 'OfficialStarterProjectPayload');
compareIncludes('readme.protocolRequestKeys.grantableShareGroupsDto', readme, 'OfficialGrantableShareGroupsPayload');
compareIncludes('readme.protocolRequestKeys.projectKnowledgeStatsDto', readme, 'OfficialProjectKnowledgeStatsPayload');
compareIncludes('readme.protocolRequestKeys.projectSyncDeleteManyDto', readme, 'OfficialProjectSyncDeleteManyPayload');
compareIncludes('readme.protocolRequestKeys.projectGitHubSyncConfigDto', readme, 'OfficialProjectGitHubSyncConfig');
compareIncludes('readme.protocolRequestKeys.projectGDriveSyncConfigDto', readme, 'OfficialProjectGDriveSyncConfig');
compareIncludes('readme.protocolRequestKeys.projectMcpResourceSyncConfigDto', readme, 'OfficialProjectMcpResourceSyncConfig');
compareIncludes('readme.protocolRequestKeys.artifactVersionsDto', readme, 'OfficialArtifactVersionsPayload');
compareIncludes('readme.protocolRequestKeys.artifactListDto', readme, 'OfficialArtifactListPayload');
compareIncludes('readme.protocolRequestKeys.artifactResponseDto', readme, 'OfficialArtifactResponsePayload');
compareIncludes('readme.protocolRequestKeys.artifactDownloadDto', readme, 'OfficialArtifactDownloadPayload');
compareIncludes('readme.protocolRequestKeys.artifactDownloadBundleDto', readme, 'OfficialArtifactDownloadBundlePayload');
compareIncludes('readme.protocolRequestKeys.artifactDeleteDto', readme, 'OfficialArtifactDeletePayload');
compareIncludes('readme.protocolRequestKeys.attachmentListDto', readme, 'OfficialAttachmentListPayload');
compareIncludes('readme.protocolRequestKeys.attachmentResponseDto', readme, 'OfficialAttachmentResponsePayload');
compareIncludes('readme.protocolRequestKeys.attachmentDownloadDto', readme, 'OfficialAttachmentDownloadPayload');
compareIncludes('readme.protocolRequestKeys.connectorListDto', readme, 'OfficialConnectorListPayload');
compareIncludes('readme.protocolRequestKeys.connectorResponseDto', readme, 'OfficialConnectorResponsePayload');
compareIncludes('readme.protocolRequestKeys.skillListDto', readme, 'OfficialSkillListPayload');
compareIncludes('readme.protocolRequestKeys.skillResponseDto', readme, 'OfficialSkillResponsePayload');
compareIncludes('readme.protocolRequestKeys.notificationPreferencesDto', readme, 'OfficialNotificationPreferencesPayload');
compareIncludes('readme.protocolRequestKeys.notificationChannelsDto', readme, 'OfficialNotificationChannelsPayload');
compareIncludes('readme.protocolRequestKeys.stripeBalanceDto', readme, 'OfficialStripeBalancePayload');
compareIncludes('readme.protocolRequestKeys.consumerPricingDto', readme, 'OfficialConsumerPricingPayload');
compareIncludes('readme.protocolRequestKeys.pausedSubscriptionDto', readme, 'OfficialPausedSubscriptionDetailsPayload');
compareIncludes('readme.protocolRequestKeys.overageCreditGrantDto', readme, 'OfficialOverageCreditGrantPayload');
compareIncludes('readme.protocolRequestKeys.prepaidCreditsDto', readme, 'OfficialPrepaidCreditsPayload');
compareIncludes('readme.protocolRequestKeys.accountInvitesDto', readme, 'OfficialAccountInvitesPayload');
compareIncludes('readme.protocolRequestKeys.currentUserAccessDto', readme, 'OfficialCurrentUserAccessPayload');
compareIncludes('readme.protocolRequestKeys.subscriptionDetailsDto', readme, 'OfficialSubscriptionDetailsPayload');
compareIncludes('readme.protocolRequestKeys.remoteServerListDto', readme, 'OfficialRemoteServerListPayload');
compareIncludes('readme.protocolRequestKeys.remoteServerResponseDto', readme, 'OfficialRemoteServerResponsePayload');
compareIncludes('readme.protocolRequestKeys.remoteServerDeleteDto', readme, 'OfficialRemoteServerDeletePayload');
compareIncludes('readme.protocolRequestKeys.sharesDto', readme, 'OfficialSharesPayload');
compareIncludes('readme.protocolRequestKeys.githubSyncAuthDto', readme, 'OfficialGitHubSyncAuthPayload');
compareIncludes('readme.protocolRequestKeys.githubReposDto', readme, 'OfficialGitHubReposPayload');
compareIncludes('readme.protocolRequestKeys.pluginListDto', readme, 'OfficialPluginListPayload');
compareIncludes('readme.protocolRequestKeys.mcpBootstrapDto', readme, 'OfficialMcpBootstrapPayload');
compareIncludes('readme.protocolRequestKeys.mcpBootstrapStreamEventTypes', readme, 'officialMcpBootstrapStreamEventTypes');
compareIncludes('readme.protocolRequestKeys.mcpBootstrapStreamEventDto', readme, 'OfficialMcpBootstrapStreamEvent');
compareIncludes('readme.protocolRequestKeys.mcpBootstrapStreamTypedPaths', readme, 'custom connector bootstrap SSE event names and payloads stay typed on both backend emit and frontend parse paths');
compareIncludes('readme.contracts.mcpBootstrapStreamExpectedOrder', readme, 'derives custom connector bootstrap SSE expected event order from `officialMcpBootstrapStreamEventTypes`');
compareIncludes('readme.projectsSmoke.mcpBootstrapStreamExpectedOrder', readme, 'during Customize Connectors browser interaction checks');
compareIncludes('readme.evidenceAndProjectsProtocol.mcpBootstrapStreamAssertions', readme, 'derive custom connector bootstrap SSE event assertions from `officialMcpBootstrapStreamEventTypes`');
compareIncludes('readme.protocolRequestKeys.oauthTokensDto', readme, 'OfficialOAuthTokensPayload');
compareIncludes('readme.protocolRequestKeys.referralEligibilityDto', readme, 'OfficialReferralEligibilityPayload');
compareIncludes('readme.protocolRequestKeys.ravenEligibilityDto', readme, 'OfficialRavenEligibilityPayload');
compareIncludes('readme.protocolRequestKeys.accountDeletionAllowedDto', readme, 'OfficialAccountDeletionAllowedPayload');
compareIncludes('readme.protocolRequestKeys.organizationsDiscoverableDto', readme, 'OfficialOrganizationsDiscoverablePayload');
compareIncludes('readme.protocolRequestKeys.claudeCodeUserSettingsDto', readme, 'OfficialClaudeCodeUserSettingsPayload');
compareIncludes('readme.protocolRequestKeys.billingGiftEligibilityDto', readme, 'OfficialBillingGiftPurchaseEligibilityPayload');
compareIncludes('readme.protocolRequestKeys.kycStatusDto', readme, 'OfficialKycStatusPayload');
compareIncludes('readme.protocolRequestKeys.pendingDomainClaimDto', readme, 'OfficialPendingDomainClaimPayload');
compareIncludes('readme.protocolRequestKeys.coworkSettingsDto', readme, 'OfficialCoworkSettingsPayload');
compareIncludes('readme.protocolRequestKeys.memorySettingsDto', readme, 'OfficialMemorySettingsPayload');
compareIncludes('readme.protocolRequestKeys.memoryDto', readme, 'OfficialMemoryPayload');
compareIncludes('readme.protocolRequestKeys.marketplaceListDto', readme, 'OfficialMarketplaceListPayload');
compareIncludes('readme.protocolRequestKeys.marketplaceDetailDto', readme, 'OfficialMarketplaceDetailPayload');
compareIncludes('readme.protocolRequestKeys.settingsActionResponseDto', readme, 'OfficialSettingsActionResponsePayload');
compareIncludes('readme.protocolRequestKeys.dataExportResponseDto', readme, 'OfficialDataExportResponsePayload');
compareIncludes('readme.protocolRequestKeys.messageResponseDto', readme, 'OfficialMessageResponsePayload');
compareIncludes('readme.protocolRequestKeys.sharedChatResponseDto', readme, 'OfficialSharedChatResponsePayload');
compareIncludes('readme.protocolRequestKeys.sharedChatDetailDto', readme, 'OfficialSharedChatDetailPayload');
compareIncludes('readme.protocolRequestKeys.sharedChatListDto', readme, 'OfficialSharedChatListPayload');
compareIncludes('readme.protocolRequestKeys.projectConversationsDto', readme, 'OfficialProjectConversationsPayload');
compareIncludes('readme.protocolRequestKeys.claudeCodeRepositoryListDto', readme, 'OfficialClaudeCodeRepositoryListPayload');
compareIncludes('readme.protocolRequestKeys.claudeCodeRepositoryDto', readme, 'OfficialClaudeCodeRepositoryPayload');
compareIncludes('readme.protocolRequestKeys.githubBranchesDto', readme, 'OfficialGitHubBranchesPayload');
compareIncludes('readme.protocolRequestKeys.githubBranchDto', readme, 'OfficialGitHubBranchPayload');
compareIncludes('readme.protocolRequestKeys.codeRouteEndpointGuard', readme, 'source guards for the provider/owner/repo branches endpoint and first-viewport repository/branch UI bindings');
compareIncludes('readme.protocolRequestKeys.projectConversationsSingleSource', readme, 'Project detail stores and renders its chats from the official `projects/:projectId/conversations_v2` snapshot field');
compareIncludes('readme.protocolRequestKeys.projectConversationsDirectLoad', readme, 'waits for the workspace snapshot before merging direct detail fan-out');
compareIncludes('readme.protocolRequestKeys.projectConversationsSmokeSource', readme, 'official project-scoped completion plus `projects/:projectId/conversations_v2` readback');
compareIncludes('readme.protocolRequestKeys.projectKnowledgeListDto', readme, 'OfficialProjectKnowledgeListPayload');
compareIncludes('readme.protocolRequestKeys.projectKnowledgeResponseDto', readme, 'OfficialProjectKnowledgeResponsePayload');
compareIncludes('readme.protocolRequestKeys.projectKnowledgeDeleteDto', readme, 'OfficialProjectKnowledgeDeletePayload');
compareIncludes(
  'readme.protocolRequestKeys.messageArtifactCoverage',
  readme,
  'Chat completion, Projects, sync sources, Directory connectors/skills, custom connectors, Settings update/action payloads, Billing consumer pricing, Notification channels, conversation title/update, message updates, artifact create/update/download-bundle payloads, attachment create payloads, and health/directory responses / account and organization bootstrap responses / token bakeoff response / conversation list responses / Claude in Chrome experience / active session / sync settings / app_start / conversation detail / conversation title/update/delete responses / project document delete response / project list/delete responses / project knowledge stats and sync delete-many responses / artifact versions / artifact and attachment lifecycle responses / connector and skill lifecycle responses / remote server delete response / notification preference/channel responses / Billing and Usage fan-out responses / Settings bootstrap and marketplace fan-out responses / Projects list/detail/count and subresource fan-out responses / Settings action receipt / Settings export / message update / shared chat responses / project conversations and knowledge responses',
);
compareIncludes('readme.projectsProtocol.currentCount', readme, projectsProtocolCurrentReadmeText);
compareIncludes(
  'readme.projectsProtocol.fileUploadDocsDeleteRequestResponseShape',
  readme,
  'file upload official doc-key/response roundtrip plus project_knowledge list/delete readback',
);
compareIncludes('readme.projectsProtocol.projectConversationsRequestResponseShape', readme, 'project conversations_v2 response roundtrip, row/click binding, and chat detail privacy/message_limit/message_delta readback');
compareIncludes(
  'readme.projectsProtocol.listRowStarRequestResponseShape',
  readme,
  'row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback',
);
compareIncludes(
  'readme.projectsProtocol.detailStarRequestResponseShape',
  readme,
  'detail topbar Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and projects_v2 refresh readback',
);
compareIncludes(
  'readme.projectsProtocol.detailArchiveRequestResponseShape',
  readme,
  'detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, request/response archived-state roundtrip, response shape, permissions, active/archived list refresh readback',
);
compareIncludes(
  'readme.projectsProtocol.createDialogSubmitRequestResponseShape',
  readme,
  'Project create dialog submit request/response-shape plus official derived mutation-key/browser response roundtrip, lifecycle create derived request/response roundtrip, and refresh fan-out',
);
compareIncludes('readme.projectsProtocol.accessBrowserSmokeShapes', readme, 'browser-smoke grantable groups/organization shares response-shape guards');
compareIncludes('readme.projectsProtocol.kbStatsCapacityGuards', readme, 'Project detail `kb/stats` bundle/UI capacity guards');
compareIncludes(
  'readme.projectsProtocol.projectSyncTriggerBody',
  readme,
  'official `{ projectUuid }` `POST /api/organizations/:organizationId/projects/:projectId/sync` body',
);
compareIncludes('readme.projectsProtocol.archiveConfirmNoMutation', readme, 'no archive mutation before confirmation');
compareIncludes(
  'readme.projectsProtocol.listRowVisualMetricGuards',
  readme,
  'list sort, list Edit details save/list-refresh with derived mutation-key guard, Project detail Edit details save/list-refresh plus official derived mutation-key/response roundtrip, Project instructions save/list-refresh plus official derived mutation-key/response roundtrip, row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback, and row Archive/Delete cancel source plus visual-metric guards',
);
compareIncludes(
  'readme.projectsVisual.currentCount',
  readme,
  projectsVisualCurrentText,
);
checkNoStaleVerifierCounts(
  'readme.projectsVisual.noStaleCounts',
  readme,
  projectsVisualCount,
  /the current suite checks (\d+) visual and responsive viewport assertions/g,
);
compareIncludes('readme.projectsVisual.hitPointCoordinates', readme, 'all Projects hit-point coordinate visibility');
compareIncludes('readme.projectsVisual.archivedComposerLifecycle', readme, 'archived Project composer/send disabled lifecycle');
compareIncludes(
  'readme.projectsVisual.projectConversationListLifecycle',
  readme,
  'Project conversation list conversations_v2 row field/order/click/detail readback lifecycle state including chat detail settings, human privacy, assistant message_limit, and message_delta shape',
);
compareIncludes('readme.projectsVisual.githubPickerLifecycle', readme, 'GitHub picker Escape-close no-sync-mutation state plus repository menu, URL import, sync create/readback, detail refresh, and source-row UI state');
compareIncludes('readme.projectsVisual.directoryInstallLifecycle', readme, 'Directory install lifecycle for skill/plugin/connector buttons with official request-key/response roundtrip, source rows, and Installed filter state');
compareIncludes('readme.projectsVisual.customizePluginsLifecycle', readme, 'Customize overview and Connectors/Skills side-panel Plugins Directory entrypoint lifecycle state');
compareIncludes(
  'readme.projectsVisual.customizeConnectorsLifecycle',
  readme,
  'Customize Connectors Browse connectors Slack POST/PATCH response-shape/list-bootstrap readback and Add custom connector POST/list/bootstrap/connectors readback lifecycle state',
);
compareIncludes('readme.projectsVisual.confirmButtonState', readme, 'Archive/Delete confirm button hit-test, focus, geometry, and color state');
compareIncludes('readme.projectsVisual.newProjectButtonState', readme, 'Projects New project button before/hover/focus state');
compareIncludes('readme.projectsVisual.newProjectButtonExactGeometry', readme, 'Projects New project button exact geometry/style state');
compareIncludes('readme.projectsVisual.sortButtonState', readme, 'Projects Sort button before/hover/focus state');
compareIncludes('readme.projectsVisual.sortButtonExactGeometry', readme, 'Projects Sort button exact geometry/style state');
compareIncludes('readme.projectsVisual.searchExactGeometry', readme, 'Projects list search shell/input/icon exact geometry/style state');
compareIncludes(
  'readme.projectsVisual.officialChromeProjectsListGeometry',
  readme,
  'Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence',
);
compareIncludes(
  'readme.projectsVisual.officialChromeProjectsGlobalNavigation',
  readme,
  'Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence',
);
compareIncludes('readme.projectsVisual.firstRowExactGeometry', readme, 'Projects first row card/title/meta/more-button exact geometry/style state');
compareIncludes('readme.projectsVisual.modelButtonState', readme, 'Project model button before/hover/focus state');
compareIncludes('readme.projectsVisual.modelVoiceMenuState', readme, 'model/voice menu structure and selected-state assertions');
compareIncludes(
  'readme.projectsVisual.listEditDetailsProtocolReadback',
  readme,
  'Project list Edit details PUT request echo, response shape, permissions, detail/shortcut/list refresh readback',
);
compareIncludes('readme.projectsVisual.accessManageButtonState', readme, 'Manage access button before/hover/focus state');
compareIncludes('readme.projectsVisual.accessManageButtonExactGeometry', readme, 'Manage access button exact geometry/style state');
compareIncludes('readme.projectsVisual.accessCloseButtonState', readme, 'Manage access Close before/hover/focus state');
compareIncludes(
  'readme.projectsVisual.accessDialogFineGrain',
  readme,
  'side-panel member row, dialog section copy, member email/role readback, permission-chip geometry/color/style',
);
compareIncludes('readme.projectsVisual.createCloseButtonState', readme, 'Create project Close before/hover/focus state');
compareIncludes('readme.projectsVisual.createCloseButtonExactGeometry', readme, 'Create project Close exact geometry/style state');
compareIncludes('readme.projectsVisual.createCancelButtonState', readme, 'Create project Cancel before/hover/focus state');
compareIncludes('readme.projectsVisual.createCancelButtonExactGeometry', readme, 'Create project Cancel exact geometry/style state');
compareIncludes(
  'readme.projectsVisual.detailEditInstructionsProtocolReadback',
  readme,
  'Project detail edit/instructions PUT request echo, response shape, permissions, prompt-template/list refresh readback',
);
compareIncludes('readme.projectsSmoke.createDialogNoCreateLifecycle', readme, 'create dialog hit-point open/empty-submit/Close/dirty-Cancel/Escape no-create lifecycle');
compareIncludes('readme.projectsSmoke.createCountRefresh', readme, 'successful create POST/list/count refresh/UI-confirmed cleanup DELETE fan-out');
compareIncludes(
  'readme.projectsSmoke.sortMenuLifecycle',
  readme,
  'list sort menu hit-point open/Date created/Last updated restore lifecycle with projects_v2 query/pagination/order readback, list Edit details PUT/save/list-refresh protocol with derived mutation-key guard, Project detail Edit details PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, Project instructions PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards',
);
compareIncludes('readme.projectsSmoke.sortMenuHitTest', readme, 'hit-test/click-layer guards');
compareIncludes(
  'readme.projectsSmoke.rowActionHitTest',
  readme,
  'row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback plus row Archive/Delete cancel dialogs with no destructive mutation plus hit-point mouse-event and hit-test/click-layer guards',
);
compareIncludes('readme.projectsSmoke.detailActionHitPointClicks', readme, 'detail action menu/edit details/project instructions/archive/delete hit-point click behavior');
compareIncludes('readme.projectsSmoke.accessHitPointClicks', readme, 'hit-point mouse-event open/reopen/Close clicks, Manage access button before/hover/focus state, disabled Invite no-mutation click evidence');
compareIncludes('readme.projectsSmoke.addContextHitPointToggles', readme, 'Research/Web search hit-point toggle clicks with raw/normalized checked-state evidence');
compareIncludes(
  'readme.projectsSmoke.screenshotKnowledgeRoundtrip',
  readme,
  'Take a screenshot browser-capture-to-project-knowledge POST with official knowledge-key/derived request-key/response roundtrip flow',
);
compareIncludes('readme.projectsSmoke.modelVoiceHitPointClicks', readme, 'project model More models/default-effort hit-point click behavior');
compareIncludes('readme.projectsVisual.viewportExactAnchors', readme, 'exact Projects viewport matrix layout anchors');
compareIncludes('readme.projectsSmoke.searchClearRestore', readme, 'search empty state plus Clear search restore lifecycle');
compareIncludes('readme.projectsSmoke.accessManagement', readme, 'Project detail Access/Manage access side-panel and dialog');
compareIncludes('readme.projectsSmoke.kbStatsCapacity', readme, 'GitHub dialog capacity footer derived from official `kb/stats`');
compareIncludes('readme.projectsProtocol.modelVoiceBrowserStateGuards', readme, 'model menu app_start model_selector_state/config binding, and voice/settings source plus browser-state and visual-metric guards');
compareIncludes('readme.projectsProtocol.directoryCardSourceInventory', readme, 'Directory card source inventory and single protocol catalog guards');
compareIncludes('readme.projectsProtocol.directoryInstalledFilter', readme, 'Directory Installed filter source/smoke guard');
compareIncludes('readme.projectsProtocol.customizeSkillsLifecycle', readme, 'Customize Skills lifecycle source/smoke guards');
compareIncludes('readme.projectsProtocol.customizePluginsLifecycle', readme, 'Customize Plugins lifecycle source/smoke guards');
compareIncludes('readme.projectsProtocol.customizeOverviewActions', readme, 'Customize overview action/Plugins Directory source/smoke guards');
compareIncludes('readme.projectsProtocol.customizeSidePanelPlugins', readme, 'Connectors/Skills side-panel Plugins Directory source/smoke guards');
compareIncludes('readme.projectsProtocol.skillsSubmenuNavigation', readme, 'Project Add context Skills submenu navigation source/smoke guards');
compareIncludes('readme.projectsProtocol.sidebarProjectsShortcuts', readme, 'Projects sidebar `All projects` shortcut source/smoke guards');
compareIncludes('readme.projectsSmoke.sidebarStarredShortcutRow', readme, 'non-empty starred project shortcut row from the official legacy starred projects endpoint');
compareIncludes('readme.projectsProtocol.githubSyncConfigOfficialKeys', readme, 'GitHub sync create/request/readback/official config-key/no-wire-field-leak evidence');
compareIncludes('readme.projectsProtocol.mcpresSyncConfig', readme, 'MCP resource sync config roundtrip/official config-key/no-wire-field-leak evidence');
compareIncludes('readme.projectsProtocol.slackGenericSync', readme, 'generic Slack sync source request/config/readback/no-wire-field-leak evidence');
compareIncludes('readme.projectsProtocol.sourceLabelIcons', readme, 'official source label/icon guards');
compareIncludes('readme.projectsProtocol.persistedSseOrder', readme, 'persisted project chat completion request core fields/tool types/turn UUIDs/event-stream headers and SSE protocol order');
compareIncludes('readme.projectsProtocol.requestKeySingleSource', readme, 'Projects request-key single-source guards for project, sync, Directory connector/skill, and custom connector payloads');
compareIncludes('readme.projectsSmoke.projectConversationList', readme, 'temporary Project creation plus official project-scoped `/chat_conversations/:conversationId/completion` seeding');
compareIncludes('readme.projectsSmoke.directoryInstalledFilter', readme, 'Directory section/search/filter/sort controls plus Installed filter state');
compareIncludes('readme.projectsSmoke.customizeOverview', readme, 'Customize overview action rows plus Plugins Directory openings from main/side Add/Browse plugin entrypoints');
compareIncludes('readme.projectsSmoke.customizeSidePanelPlugins', readme, 'Connectors/Skills side-panel Add/Browse plugin entrypoints');
compareIncludes('readme.projectsSmoke.customizePlugins', readme, 'Customize Plugins Directory Carta investors Install/Disable/Enable/Cleanup with `/plugins` official request-key POST, status PATCH request echo, and plugin response readback');
compareIncludes('readme.projectsSmoke.customizeSkills', readme, 'Customize Skills search/Create skill/Disable/Enable with `/skills` official request-key POST, status PATCH request echo, and skill response readback');
compareIncludes('readme.evidenceStructure.projectConversationList', readme, 'non-empty Project chat-list completion/conversations_v2 row/click readback');
checkNoStaleProjectProtocolCounts('readme.projectsProtocol.noStaleCounts', readme);
compareIncludes('readme.settingsSurface.currentCount', readme, settingsSurfaceCurrentText);
checkNoStaleVerifierCounts('readme.settingsSurface.noStaleCounts', readme, settingsSurfaceCount, /the current suite checks (\d+) DOM/g);
compareIncludes('readme.settingsSurface.visibleActionRowHitPoint', readme, 'action receipt dialogs with visible action-row hit-point/raw-hit guards');
compareIncludes('readme.settingsSurface.hitPointCoordinates', readme, 'all Settings hit-point coordinate visibility');
compareIncludes('readme.settingsSurface.searchEscapeClick', readme, 'Settings search result/no-result/Enter-selection/Escape-clear behavior that keeps the dialog open plus real click-selection hit-point mouse-event behavior with hit-test/click-layer guards');
compareIncludes('readme.settingsSurface.customizeSearchSelection', readme, 'Settings search selection into Customize Skills/Connectors/Plugins');
compareIncludes('readme.settingsSurface.customizeAddNavigation', readme, 'Skills Add and Plugins Add navigation into standalone Customize surfaces');
compareIncludes('readme.settingsSurface.leftNavClickSequence', readme, 'full Settings left-nav hit-point click sequence across the current official Settings group');
compareIncludes('readme.settingsSurface.navExactGeometry', readme, 'exact Settings/Customize nav geometry/style state');
compareIncludes('readme.settingsSurface.searchExactGeometry', readme, 'Settings search shell/input exact geometry/style state');
compareIncludes('readme.settingsSurface.dialogExactGeometry', readme, 'Settings dialog/sidebar/close exact geometry/style state');
compareIncludes('readme.settingsSurface.activeSectionExactGeometry', readme, 'Settings active content section exact geometry/style state');
compareIncludes('readme.settingsSurface.headingExactGeometry', readme, 'Settings section heading exact geometry/style state');
compareIncludes('readme.settingsSurface.keyElementExactGeometry', readme, 'Settings key element exact geometry/style state');
compareIncludes('readme.settingsSurface.leftNavState', readme, 'left-nav before/hover/focus geometry/style state');
compareIncludes('readme.settingsSurface.closeLifecycleState', readme, 'Settings Close lifecycle before/hover/focus state');
compareIncludes('readme.settingsSurface.actionReceiptDoneState', readme, 'Settings action receipt Done before/hover/focus state');
compareIncludes('readme.settingsSurface.privacyExportDataExactGeometry', readme, 'Privacy Export data button exact geometry/style state');
compareIncludes('readme.settingsSurface.privacySharedChatsExactGeometry', readme, 'Privacy Shared chats button exact geometry/style state');
compareIncludes('readme.settingsSurface.privacyMemoryPreferencesExactGeometry', readme, 'Privacy Memory preferences button exact geometry/style state');
compareIncludes('readme.settingsSurface.usageControlsExactGeometry', readme, 'Usage help links/switch exact geometry/style state');
compareIncludes('readme.settingsSurface.classifySwitchState', readme, 'Developer classify switch before/hover/focus state');
compareIncludes('readme.settingsSurface.classifySwitchExactGeometry', readme, 'Developer classify switch exact geometry/style state');
compareIncludes('readme.settingsSurface.developerRowsHoverState', readme, 'Developer Delete/Manage row hover state');
compareIncludes('readme.settingsSurface.developerRowsExactGeometry', readme, 'Developer Delete/Manage row exact geometry/style state');
compareIncludes('readme.settingsSurface.developerCodeSelectState', readme, 'Developer code select before/hover/focus visual state');
compareIncludes('readme.settingsSurface.developerCodeSelectExactGeometry', readme, 'Developer code select exact geometry/style state');
compareIncludes('readme.settingsSurface.exactViewportAnchors', readme, 'exact Settings viewport matrix layout anchors');
compareIncludes('readme.settingsSurface.actionReceiptDoneRealClick', readme, 'Settings action receipt dialogs plus action-row, Done, Close, Privacy Export data, Privacy Memory preferences, Connectors Open navigation, and Developer classify switch hit-point mouse-event clicks with hit-test/click-layer guards');
compareIncludes('readme.settingsSurface.actionReceiptDialogs', readme, 'action receipt dialogs');
compareIncludes('readme.settingsSurface.uiMetadataGuards', readme, 'UI navigation/search metadata official-key guards');
compareIncludes('readme.settingsSurface.navigationOrderGuards', readme, 'exact navigation order guards');
compareIncludes('readme.settingsSurface.searchIndexGuards', readme, 'Settings search index order/limit/keyboard guards');
compareIncludes('readme.settingsSurface.fullReverseSectionMapping', readme, 'including all official forward/reverse section mappings');
compareIncludes('readme.settingsSurface.exactDto', readme, 'exact Settings update/action DTOs');
compareIncludes('readme.settingsSurface.accountActiveSessionsMoreExactGeometry', readme, 'Account Active sessions More button exact geometry/style state');
compareIncludes('readme.settingsSurface.accountActiveSessionsTerminateLogOutMenuExactGeometry', readme, 'Account Active sessions `Terminate`/`Log out` menu geometry/style state');
compareIncludes('readme.settingsSurface.chromeExperienceShape', readme, 'Claude in Chrome experience `experiences[]` plus `rules.placements` response-shape readback');
compareIncludes('readme.settingsSurface.officialLiveSettingsBlocked', readme, '`official-live-settings-cloudflare-blocked` shape-only evidence for the current in-app browser official `/settings` Cloudflare/login-gate boundary without credential/body persistence');
compareIncludes('readme.settingsSurface.officialLiveSettingsChromeAuthenticated', readme, '`official-live-settings-chrome-authenticated-2026-06-23` Chrome authenticated Settings route/hash modal/network/layout shape');
compareIncludes('readme.settingsSurface.officialLiveSettingsCapabilitiesMovedLinkChrome', readme, '`official-live-settings-capabilities-moved-link-chrome-2026-06-23` Chrome authenticated Capabilities moved-link evidence proving no left-nav `Customize` button');
compareIncludes('readme.settingsSurface.officialLiveSettingsGlobalCustomizeChrome', readme, '`official-live-settings-global-customize-chrome-2026-06-24` Chrome authenticated evidence proving the global sidebar `Customize`');
compareIncludes('readme.settingsSurface.officialSettingsBillingUsageSanitized', readme, '`official-settings-billing-usage-sanitized-2026-06-24` safe derived Billing/Usage official action evidence');
compareIncludes('readme.sidebarSurface.currentCount', readme, sidebarSurfaceCurrentText);
checkNoStaleVerifierCounts(
  'readme.sidebarSurface.noStaleCounts',
  readme,
  sidebarSurfaceCount,
  /the current suite checks (\d+) sidebar assertions/g,
);
compareIncludes('readme.sidebarSurface.hitPointCoordinates', readme, 'account-menu hit-point coordinate visibility guards');
compareIncludes('readme.sidebarSurface.officialNavGlyphs', readme, 'official nav order/glyphs');
compareIncludes(
  'readme.sidebarSurface.officialLiveSettingsGlobalCustomizeChrome',
  readme,
  '`official-live-settings-global-customize-chrome-2026-06-24` global sidebar `Customize` `/customize` anchor evidence distinct from the Settings dialog `Customize` group label',
);
compareIncludes(
  'coverageMatrix.verifyFull.acceptance',
  coverageMatrix,
  'Implementation evidence includes `pnpm verify:full`, which chains `pnpm build`, bundle-budget verification, protocol/UI/evidence verification, and runtime reliability guards',
);
compareIncludes('coverageMatrix.settingsBillingUsageSanitized', coverageMatrix, '`official-settings-billing-usage-sanitized-2026-06-24` safe official-derived action evidence');
compareIncludes('coverageMatrix.settingsBillingUsageMap', coverageMatrixVerifierSource, "'settings-billing-usage': ['settings-billing-usage', 'official-settings-billing-usage-sanitized-2026-06-24']");
compareIncludes(
  'coverageMatrix.customizeSurfaceEvidenceMap',
  coverageMatrixVerifierSource,
  "'customize-surface': ['customize-surface', 'projects-list-detail']",
);
compareIncludes(
  'coverageMatrix.customizePluginsLifecycleEvidenceMap',
  coverageMatrixVerifierSource,
  "'customize-plugins-lifecycle': ['customize-surface', 'projects-list-detail']",
);
compareIncludes('coverageMatrix.evidenceSafety.chatSse', coverageMatrix, 'persisted chat SSE evidence guards for official event types');
compareIncludes('coverageMatrix.evidenceSafety.focusedNetworkEvidence', coverageMatrix, 'optional `network-focused-*.ndjson` evidence files are parsed, non-empty, credential-safe');
compareIncludes('coverageMatrix.evidenceSafety.focusedNetworkSafetyFlags', coverageMatrix, 'forced to keep focused safety flags explicitly safe');
compareIncludes('coverageMatrix.evidenceSafety.chatCompletionNetwork', coverageMatrix, 'persisted chat completion network evidence guards for official request keys');
compareIncludes(
  'coverageMatrix.evidenceSafety.sensitiveClientIds',
  coverageMatrix,
  'raw Anthropic client/session identifiers and notification `registration_token` values must stay redacted',
);
compareIncludes('coverageMatrix.evidenceSafety.projectsBrowserSmokeBackendRequests', coverageMatrix, 'all 46 Projects browser-smoke backend request summaries with category counts');
compareIncludes(
  'coverageMatrix.projectsListRowStarRequestResponseShape',
  coverageMatrix,
  'list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback',
);
compareIncludes(
  'coverageMatrix.projectsDetailArchiveRequestResponseShape',
  coverageMatrix,
  'project detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, active/archived list refresh readback',
);
compareIncludes('coverageMatrix.projectsSharedComposerSourceWiring', coverageMatrix, 'shared `/new`/Project composer source wiring');
compareIncludes('coverageMatrix.projectsViewportExactAnchors', coverageMatrix, 'exact responsive viewport matrix layout anchors');
compareIncludes('coverageMatrix.projectsArchivedComposerLifecycle', coverageMatrix, 'archived Project composer/send disabled lifecycle');
compareIncludes('coverageMatrix.chatBrowserSmoke', coverageMatrix, 'local `chat-browser-smoke` create/follow-up browser evidence');
compareIncludes('coverageMatrix.chatBrowserSmokeFollowup', coverageMatrix, 'official-shaped create and `parent_message_uuid` follow-up request keys');
compareIncludes('coverageMatrix.chatMessageActionsDom', coverageMatrix, 'user/assistant action button order/icon/network metadata');
compareIncludes('coverageMatrix.chatMessageActionsLayout', coverageMatrix, 'responsive action-bar layout matrix');
compareIncludes('coverageMatrix.sharingDialogStates', coverageMatrix, 'share-dialog idle/creating/ready/revoked states and controls');
compareIncludes('coverageMatrix.sharingLayout', coverageMatrix, 'responsive dialog/public-content layout matrix');
compareIncludes('coverageMatrix.sharingControlStates', coverageMatrix, 'share/copy/revoke hover/focus/loading control states');
compareIncludes('coverageMatrix.artifactsRouteDom', coverageMatrix, 'route shell controls, card actions, preview panel tabs/version/footer/content');
compareIncludes('coverageMatrix.artifactsRouteLayout', coverageMatrix, 'responsive grid/preview-panel layout matrix');
compareIncludes('coverageMatrix.artifactsRouteValidation', coverageMatrix, 'unsupported create/update/download-bundle field plus malformed-body 400 validation evidence');
compareIncludes(
  'coverageMatrix.customizeSurface',
  coverageMatrix,
  '| customize-surface | Customize | Standalone `customize-surface` action',
);
compareIncludes(
  'coverageMatrix.customizeSurfaceNoPluginsRoute',
  coverageMatrix,
  'explicit `/customize/plugins`, `/code`, and `/design` exclusions',
);
compareIncludes(
  'coverageMatrix.customizeSkillsLifecycle',
  coverageMatrix,
  '/customize/skills` browser route smoke from the refreshed `projects-list-detail` action and standalone `customize-surface` action',
);
compareIncludes(
  'coverageMatrix.customizeSkillsOfficialSkillsPost',
  coverageMatrix,
  'official skill create request body keys and body echo, `/skills` POST response envelope/skill readback',
);
compareIncludes(
  'coverageMatrix.customizeSkillsOfficialSkillsPatch',
  coverageMatrix,
  'Disable and Enable `/skills/:skillId` status PATCH bodies/skill readback',
);
compareIncludes(
  'coverageMatrix.customizePluginsLifecycle',
  coverageMatrix,
  '| customize-plugins-lifecycle | Customize Plugins |',
);
compareIncludes(
  'coverageMatrix.customizePluginsOfficialPluginPost',
  coverageMatrix,
  'official plugin create request body keys and body echo, `/plugins` POST response envelope/plugin readback',
);
compareIncludes(
  'coverageMatrix.customizePluginsNoRouteClaim',
  coverageMatrix,
  'without claiming a `/customize/plugins` route',
);
compareIncludes(
  'coverageMatrix.customizeOverviewActions',
  coverageMatrix,
  '/customize` overview browser route smoke from the refreshed `projects-list-detail` action and standalone `customize-surface` action',
);
compareIncludes(
  'coverageMatrix.projectAddContextSkillsNavigation',
  coverageMatrix,
  'Project detail Add context `Skills` submenu browser state from the refreshed `projects-list-detail` action',
);
compareIncludes('coverageMatrix.sidebarSurface.implemented', coverageMatrix, '| sidebar-surface | Sidebar shell |');
compareIncludes('coverageMatrix.sidebarSurface.hitPointCoordinates', coverageMatrix, 'account-menu hit-point coordinate visibility guards');
compareIncludes('coverageMatrix.sidebarSurface.status', coverageMatrix, 'official Chrome authenticated `/projects` expanded sidebar geometry/active-row shape-only evidence');
compareIncludes(
  'coverageMatrix.sidebarSurface.officialLiveSettingsGlobalCustomizeChrome',
  coverageMatrix,
  '| sidebar-surface | Sidebar shell | Safe official Chrome `/new` expanded/closed sidebar width, nav order, glyph, button, and rect evidence, official Chrome authenticated `/projects` expanded sidebar geometry/active-row shape-only evidence, `official-live-settings-global-customize-chrome-2026-06-24` cross-check proving the global sidebar `Customize` is an `<a href="/customize">` and remains distinct from the Settings dialog `Customize` group label',
);
compareIncludes(
  'coverageMatrix.sidebarSurfaceEvidenceMap.settingsGlobalCustomize',
  coverageMatrixVerifierSource,
  "'sidebar-surface': [\n    'official-live-chat-sidebar-chrome-2026-06-23',\n    'official-live-projects-chrome-authenticated-2026-06-23',\n    'official-live-settings-global-customize-chrome-2026-06-24'",
);
compareIncludes(
  'coverageMatrix.projectsRequestKeys',
  coverageMatrix,
  'protocol-package request key shape for Project create/docs create/project knowledge create/sync create/sync update/sync delete-many and sync-trigger bodies plus GitHub, Google Drive, MCP resource, and Slack generic sync config/request/readback/no-wire-field-leak evidence',
);
compareIncludes(
  'coverageMatrix.projectsMcpresSyncConfig',
  coverageMatrix,
  'Projects sync config coverage includes GitHub, Google Drive, MCP resource, and Slack generic sync config/request/readback/no-wire-field-leak evidence plus official source label/icon guards',
);
compareIncludes(
  'coverageMatrix.evidenceSafety.focusedConnectors',
  coverageMatrix,
  'focused custom connector remote-server create/list/bootstrap/cleanup guards with official request-key guard',
);
compareIncludes('coverageMatrix.evidenceSafety.settingsVisualNetworkContext', coverageMatrix, 'raw section/route context tags, viewport-matrix section/viewport network coverage guards');
compareIncludes('coverageMatrix.evidenceSafety.settingsVisualNetworkSummaryPaths', coverageMatrix, '`networkBySection.paths` summary-to-raw method/path/status/shape binding');
compareIncludes('coverageMatrix.evidenceSafety.settingsRequestShapes', coverageMatrix, 'official Settings update/action request body key shape guards');
compareIncludes('coverageMatrix.officialLiveSettingsBlocked', coverageMatrix, '`official-live-settings-cloudflare-blocked` shape-only evidence for the current in-app browser official `/settings` Cloudflare/login-gate boundary without credential/body persistence');
compareIncludes('coverageMatrix.officialLiveSettingsChromeAuthenticated', coverageMatrix, '`official-live-settings-chrome-authenticated-2026-06-23` Chrome authenticated route/hash modal/network/layout shape');
compareIncludes('coverageMatrix.officialLiveSettingsPrivacyChrome', coverageMatrix, '`official-live-settings-privacy-chrome-2026-06-24` Chrome authenticated Settings Privacy route/hash modal/network/layout shape');
compareIncludes('coverageMatrix.officialLiveSettingsCustomizeNavChrome', coverageMatrix, '`official-live-settings-customize-nav-chrome-2026-06-23` Chrome authenticated Customize Skills/Connectors/Plugins sidebar entry shape-only evidence');
compareIncludes('coverageMatrix.officialLiveSettingsCapabilitiesMovedLinkChrome', coverageMatrix, '`official-live-settings-capabilities-moved-link-chrome-2026-06-23` Chrome authenticated Capabilities moved-link shape proving one non-clickable `Customize` group label');
compareIncludes('coverageMatrix.officialLiveSettingsGlobalCustomizeChrome', coverageMatrix, '`official-live-settings-global-customize-chrome-2026-06-24` Chrome authenticated Settings Privacy shape proving the global sidebar `Customize`');
compareIncludes('coverageMatrix.requiredOfficialLiveShapeRecords', coverageMatrix, 'required `official-live-projects-cloudflare-blocked` and `official-live-settings-cloudflare-blocked` shape-only records keep route probe, blocker, false credential/body/storage persistence flags, and no unsafe official account/billing/subscription/delete boundary paths');
compareIncludes('coverageMatrix.projectsRouteBoundaryEvidence', coverageMatrix, '`official-live-projects-login-boundary-2026-06-23` current `/projects` route-boundary/collapsed-sidebar shape');
compareIncludes('coverageMatrix.projectsChromeAuthenticatedEvidence', coverageMatrix, '`official-live-projects-chrome-authenticated-2026-06-23` Chrome authenticated route/network/layout shape');
compareIncludes('coverageMatrix.projectsChromeAuthenticatedHeaderNames', coverageMatrix, 'exact app/browser header-name and query-key shape guards');
compareIncludes('coverageMatrix.settingsCloseLifecycleBackToNew', coverageMatrix, 'Settings Close button and Escape close lifecycle back to `/new`');
compareIncludes('coverageMatrix.projectsChromeInteractionsEvidence', coverageMatrix, '`official-live-projects-chrome-interactions-2026-06-23` Google Chrome official Projects sort/search/new-project/row-menu interaction shape');
compareIncludes('coverageMatrix.projectsDetailChromeEvidence', coverageMatrix, '`official-live-projects-detail-chrome-2026-06-23` Google Chrome official Project detail reload fan-out DOM/network/layout shape');
compareIncludes('coverageMatrix.projectsDetailInteractionsChromeEvidence', coverageMatrix, '`official-live-projects-detail-interactions-chrome-2026-06-23` Google Chrome official Project detail action menu/Edit details/Archive/Delete/Add files/Instructions non-mutating interaction DOM/network/layout shape');
compareIncludes('coverageMatrix.projectsDetailModelMenuChromeEvidence', coverageMatrix, '`official-live-projects-detail-model-menu-chrome-2026-06-24` Google Chrome official Project detail model menu shape');
compareIncludes('coverageMatrix.projectsDetailModelMenuChromeAcceptance', coverageMatrix, 'Fable 5 unavailable, Opus 4.8 selected, Sonnet 4.6, Haiku 4.5, Effort Max, More models, exact menu geometry/style');
compareIncludes('coverageMatrix.projectsDetailEffortMenuChromeEvidence', coverageMatrix, '`official-live-projects-detail-effort-menu-chrome-2026-06-24` Google Chrome official Project detail Effort submenu hover shape');
compareIncludes('coverageMatrix.projectsDetailEffortMenuChromeAcceptance', coverageMatrix, 'Low, Medium, High Default, Extra, Max checked, Thinking, exact menu geometry/style');
compareIncludes('coverageMatrix.settingsChromeExperienceShape', coverageMatrix, 'Chrome experience `experiences[]` plus `rules.placements` response-shape readback');
compareIncludes('projectsCapture.officialLiveProjectsDetailEffortMenuChrome', projectsCaptureSource, 'Official Projects detail Effort submenu parity is covered by `official-live-projects-detail-effort-menu-chrome-2026-06-24`');
compareIncludes(
  'projectsCapture.fileUploadDocsDeleteRequestResponseShape',
  projectsCaptureSource,
  'file upload official doc-key/response roundtrip plus project_knowledge list/delete readback',
);
compareIncludes('projectsCapture.projectConversationsRequestResponseShape', projectsCaptureSource, 'project conversations_v2 response roundtrip, row/click binding, and chat detail privacy/message_limit/message_delta readback');
compareIncludes(
  'projectsCapture.listRowStarRequestResponseShape',
  projectsCaptureSource,
  'list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback',
);
compareIncludes(
  'projectsCapture.detailStarRequestResponseShape',
  projectsCaptureSource,
  'detail topbar Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and projects_v2 refresh readback',
);
compareIncludes(
  'projectsCapture.detailArchiveRequestResponseShape',
  projectsCaptureSource,
  'detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, request/response archived-state roundtrip, response shape, permissions, active/archived list refresh readback',
);
compareIncludes(
  'projectsCapture.createDialogSubmitRequestResponseShape',
  projectsCaptureSource,
  'Project create dialog submit request/response-shape plus official derived mutation-key/browser response roundtrip, lifecycle create derived request/response roundtrip, and refresh fan-out',
);
compareIncludes('projectsCapture.accessBrowserSmokeShapes', projectsCaptureSource, 'browser-smoke grantable groups/organization shares response-shape guards');
compareIncludes('projectsCapture.kbStatsCapacity', projectsCaptureSource, 'Project detail knowledge capacity is covered from the official `kb/stats` subresource');
compareIncludes(
  'projectsCapture.evidenceProvenance.officialChromeScreenshotManifest',
  projectsCaptureSource,
  '.sessions/2026-06-23-claude-projects-chrome-official/screenshot-provenance.json',
);
compareIncludes('projectsCapture.archiveConfirmNoMutation', projectsCaptureSource, 'no archive mutation before confirmation');
compareIncludes('projectsCapture.hitPointCoordinates', projectsCaptureSource, 'all Projects hit-point coordinate visibility');
compareIncludes('projectsCapture.newProjectButtonState', projectsCaptureSource, 'Projects New project button before/hover/focus state');
compareIncludes('projectsCapture.newProjectButtonExactGeometry', projectsCaptureSource, 'Projects New project button exact geometry/style state');
compareIncludes('projectsCapture.sortButtonState', projectsCaptureSource, 'Projects Sort button before/hover/focus state');
compareIncludes('projectsCapture.sortButtonExactGeometry', projectsCaptureSource, 'Projects Sort button exact geometry/style state');
compareIncludes('projectsCapture.searchExactGeometry', projectsCaptureSource, 'Projects list search shell/input/icon exact geometry/style state');
compareIncludes(
  'projectsCapture.officialChromeProjectsListGeometry',
  projectsCaptureSource,
  'Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence',
);
compareIncludes('projectsCapture.firstRowExactGeometry', projectsCaptureSource, 'Projects first row card/title/meta/more-button exact geometry/style state');
compareIncludes('projectsCapture.modelButtonState', projectsCaptureSource, 'Project model button before/hover/focus state');
compareIncludes(
  'projectsCapture.listEditDetailsProtocolReadback',
  projectsCaptureSource,
  'Project list Edit details PUT request echo, response shape, permissions, detail/shortcut/list refresh readback',
);
compareIncludes('projectsCapture.accessManageButtonState', projectsCaptureSource, 'Manage access button before/hover/focus state');
compareIncludes('projectsCapture.accessManageButtonExactGeometry', projectsCaptureSource, 'Manage access button exact geometry/style state');
compareIncludes('projectsCapture.accessCloseButtonState', projectsCaptureSource, 'Manage access Close before/hover/focus state');
compareIncludes(
  'projectsCapture.accessDialogFineGrain',
  projectsCaptureSource,
  'side-panel member row, dialog section copy, member email/role readback, permission-chip geometry/color/style',
);
compareIncludes('projectsCapture.createCloseButtonState', projectsCaptureSource, 'Create project Close before/hover/focus state');
compareIncludes('projectsCapture.createCloseButtonExactGeometry', projectsCaptureSource, 'Create project Close exact geometry/style state');
compareIncludes('projectsCapture.createCancelButtonState', projectsCaptureSource, 'Create project Cancel before/hover/focus state');
compareIncludes('projectsCapture.createCancelButtonExactGeometry', projectsCaptureSource, 'Create project Cancel exact geometry/style state');
compareIncludes(
  'projectsCapture.detailEditInstructionsProtocolReadback',
  projectsCaptureSource,
  'Project detail edit/instructions PUT request echo, response shape, permissions, prompt-template/list refresh readback',
);
compareIncludes('projectsCapture.createDialogNoCreateLifecycle', projectsCaptureSource, 'create project dialog plus hit-point open/empty-submit/Close/dirty-Cancel/Escape no-create lifecycle');
compareIncludes('projectsCapture.createUiDeleteCleanup', projectsCaptureSource, 'successful create POST/list/count refresh/UI-confirmed cleanup DELETE fan-out');
compareIncludes(
  'projectsCapture.sortMenuLifecycle',
  projectsCaptureSource,
  'list sort menu hit-point open/Date created/Last updated restore lifecycle with projects_v2 query/pagination/order readback, list Edit details PUT/save/list-refresh protocol with derived mutation-key guard, Project detail Edit details PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, Project instructions PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards',
);
compareIncludes('projectsCapture.sortMenuHitTest', projectsCaptureSource, 'hit-test/click-layer guards');
compareIncludes('projectsCapture.detailActionHitPointClicks', projectsCaptureSource, 'detail action menu/edit details/project instructions/archive/delete hit-point click behavior');
compareIncludes('projectsCapture.modelVoiceHitPointClicks', projectsCaptureSource, 'project model More models/default-effort hit-point click behavior');
compareIncludes('projectsCapture.searchClearRestore', projectsCaptureSource, 'search empty state plus Clear search restore lifecycle');
compareIncludes('projectsCapture.accessManagement', projectsCaptureSource, 'Project detail Access/Manage access UI');
compareIncludes('projectsCapture.modelVoiceBrowserStateGuards', projectsCaptureSource, 'model menu app_start model_selector_state/config binding, and voice/settings source plus browser-state and visual-metric guards');
compareIncludes('projectsCapture.customizeSkillsLifecycle', projectsCaptureSource, 'Customize Skills lifecycle source/smoke guards');
compareIncludes('projectsCapture.customizePluginsLifecycle', projectsCaptureSource, 'Customize Plugins lifecycle source/smoke guards');
compareIncludes('projectsCapture.customizeOverviewActions', projectsCaptureSource, 'Customize overview action/Plugins Directory source/smoke guards');
compareIncludes('projectsCapture.customizeSidePanelPlugins', projectsCaptureSource, 'Connectors/Skills side-panel Plugins Directory source/smoke guards');
compareIncludes('projectsCapture.skillsSubmenuNavigation', projectsCaptureSource, 'Project Add context Skills submenu navigation source/smoke guards');
compareIncludes('projectsCapture.sidebarProjectsShortcuts', projectsCaptureSource, 'Projects sidebar `All projects` shortcut source/smoke guards');
compareIncludes('projectsCapture.sidebarStarredShortcutRow', projectsCaptureSource, 'non-empty starred project shortcut row from the official legacy starred projects endpoint');
compareIncludes('projectsCapture.directoryCardSourceInventory', projectsCaptureSource, 'Directory card source inventory and single protocol catalog guards');
compareIncludes('projectsCapture.directoryInstalledFilter', projectsCaptureSource, 'Directory Installed filter source/smoke guard');
compareIncludes('projectsCapture.githubSyncConfigOfficialKeys', projectsCaptureSource, 'GitHub sync create/request/readback/official config-key/no-wire-field-leak evidence');
compareIncludes('projectsCapture.mcpresSyncConfig', projectsCaptureSource, 'MCP resource sync config roundtrip/official config-key/no-wire-field-leak evidence');
compareIncludes('projectsCapture.slackGenericSync', projectsCaptureSource, 'Slack generic sync source request/config/readback/no-wire-field-leak evidence');
compareIncludes('projectsCapture.sourceLabelIcons', projectsCaptureSource, 'official sync source label/icon guards');
compareIncludes('projectsCapture.requestKeySingleSource', projectsCaptureSource, 'Projects request-key single-source guards for project, sync, Directory connector/skill, and custom connector payloads');
compareIncludes('smokeProjects.hitPointCoordinates', smokeProjectsSource, 'all Projects hit-point coordinate visibility');
compareIncludes('smokeProjects.newProjectButtonState', smokeProjectsSource, 'Projects New project button before/hover/focus state');
compareIncludes('smokeProjects.newProjectButtonExactGeometry', smokeProjectsSource, 'Projects New project button exact geometry/style state');
compareIncludes('smokeProjects.sortButtonState', smokeProjectsSource, 'Projects Sort button before/hover/focus state');
compareIncludes('smokeProjects.sortButtonExactGeometry', smokeProjectsSource, 'Projects Sort button exact geometry/style state');
compareIncludes('smokeProjects.searchExactGeometry', smokeProjectsSource, 'Projects list search shell/input/icon exact geometry/style state');
compareIncludes('smokeProjects.firstRowExactGeometry', smokeProjectsSource, 'Projects first row card/title/meta/more-button exact geometry/style state');
compareIncludes('smokeProjects.modelButtonState', smokeProjectsSource, 'Project model button before/hover/focus state');
compareIncludes('smokeProjects.modelVoiceMenuState', smokeProjectsSource, 'model/voice menu structure and selected-state assertions');
compareIncludes('smokeProjects.accessManageButtonState', smokeProjectsSource, 'Manage access button before/hover/focus state');
compareIncludes('smokeProjects.accessManageButtonExactGeometry', smokeProjectsSource, 'Manage access button exact geometry/style state');
compareIncludes('smokeProjects.accessCloseButtonState', smokeProjectsSource, 'Manage access Close before/hover/focus state');
compareIncludes('smokeProjects.createCloseButtonState', smokeProjectsSource, 'Create project Close before/hover/focus state');
compareIncludes('smokeProjects.createCloseButtonExactGeometry', smokeProjectsSource, 'Create project Close exact geometry/style state');
compareIncludes('smokeProjects.createCancelButtonState', smokeProjectsSource, 'Create project Cancel before/hover/focus state');
compareIncludes('smokeProjects.createCancelButtonExactGeometry', smokeProjectsSource, 'Create project Cancel exact geometry/style state');
compareIncludes('protocolRequestKeys.messageUpdate', protocolRequestKeysSource, 'officialMessageUpdateKeys');
compareIncludes('protocolRequestKeys.chatStreamEventTypes', protocolRequestKeysSource, 'officialChatStreamEventTypes');
compareIncludes('protocolRequestKeys.chatStreamPhaseEvents', protocolRequestKeysSource, 'officialChatStreamInitialEventTypes');
compareIncludes('protocolRequestKeys.chatStreamTerminalEvents', protocolRequestKeysSource, 'officialChatStreamTerminalEventTypes');
compareIncludes('protocolRequestKeys.chatStreamPayloadEnums', protocolRequestKeysSource, 'officialChatStreamStopReasons');
compareIncludes('protocolRequestKeys.settingsActionReceiptStatus', protocolRequestKeysSource, 'expectedSettingsActionReceiptStatus');
compareIncludes('protocolRequestKeys.settingsActionReceiptTitles', protocolRequestKeysSource, 'settingsActionReceiptTitleById');
compareIncludes('protocolRequestKeys.settingsActiveSessionsOfficialOnly', protocolRequestKeysSource, 'settingsActiveSessions.frontend-uses-official-active-sessions-only');
compareIncludes('protocolRequestKeys.settingsActionCoverageMaps', protocolRequestKeysSource, 'settingsActionContractScenarioById');
compareIncludes('protocolRequestKeys.settingsActionRequestHelper', protocolRequestKeysSource, 'settingsActionRequestHelper.protocol-source');
compareIncludes('protocolRequestKeys.settingsActionCaptureScripts', protocolRequestKeysSource, 'settingsActionCaptureScripts.useProtocolActionHelper');
compareIncludes('protocolRequestKeys.settingsSectionRoutes', protocolRequestKeysSource, 'officialSettingsSectionRoutes');
compareIncludes('protocolRequestKeys.responsiveViewportMatrix', protocolRequestKeysSource, 'officialResponsiveViewportMatrix');
compareIncludes('readme.settingsActionReceiptTitles', readme, 'Settings action receipt titles derive from protocol-package `settingsActionReceiptTitleById`');
compareIncludes(
  'readme.settingsActiveSessionsBackendOnly',
  readme,
  'frontend Account active-session rows come only from the official-shaped active-sessions response and do not synthesize fallback sessions',
);
compareIncludes('settingsSurface.activeSessionsBackendOnly', settingsSurfaceSource, 'settingsSource.activeSessions.backendSessionOnly');
compareIncludes('settingsSurface.activeSessionsNoFallback', settingsSurfaceSource, 'settingsSource.activeSessions.noFallbackSessions');
compareIncludes('readme.settingsActionCoverageMaps', readme, 'settingsActionContractScenarioById` and `settingsActionEvidenceDirById');
compareIncludes('readme.chatArtifactRequestHelper', readme, 'Chat completion, message/conversation, artifact/attachment, Billing consumer pricing, and Notification channel contract requests build through shared `tools/protocol-request-helpers.mjs`');
compareIncludes('readme.artifactsRouteRequestHelper', readme, 'Artifacts route evidence builds create/update/download-bundle request bodies through shared protocol helpers');
compareIncludes('readme.chatEvidenceRequestHelper', readme, 'Chat, sharing, attachment, message-action, and project-chat evidence capture scripts build persisted completion/message/attachment/project-document request bodies through shared `tools/protocol-request-helpers.mjs`');
compareIncludes('readme.chatHumanPrivacySnapshot', readme, 'chat detail payloads preserve the submitted human-message privacy snapshot');
compareIncludes('readme.attachmentLifecycle', readme, 'Attachment contract and evidence scripts pin the create/list/download plus chat-completion lifecycle');
compareIncludes('readme.projectsRequestHelper', readme, 'Projects lifecycle contract/evidence requests build known project/doc/knowledge/sync bodies through shared `tools/protocol-request-helpers.mjs`');
compareIncludes('readme.connectorSkillRemoteRequestHelper', readme, 'Directory connector/skill and custom connector remote-server contract requests also build through shared `tools/protocol-request-helpers.mjs`');
compareIncludes(
  'readme.connectorSkillEvidenceRequestHelper',
  readme,
  'Connectors/Skills evidence builds connector, skill, and plugin create/update request bodies through shared protocol helpers',
);
compareIncludes('readme.frontendRequestBodyBuilders', readme, 'Frontend Chat completion, Auth, Projects, Settings, Artifacts, Attachments, Connectors, Skills, and custom connector request bodies build through protocol-package `official*RequestBody` helpers');
compareIncludes('protocolRequestKeys.frontendRequestBodyBuilderGuard', protocolRequestKeysSource, 'frontendRequestBodyBuilders.workspace-adapter-use');
compareIncludes('protocolRequestKeys.chatFrontendRequestBodyBuilderGuard', protocolRequestKeysSource, 'frontendRequestBodyBuilders.chat-adapter-use');
compareIncludes('protocolRequestKeys.authProjectRequestBodyBuilderGuard', protocolRequestKeysSource, 'frontendRequestBodyBuilders.auth-and-project-use');
compareIncludes('readme.settingsActionRequestHelper', readme, 'Settings action/update contract and evidence scripts build known requests through shared `tools/protocol-request-helpers.mjs`');
compareIncludes('readme.settingsBillingNotificationRequestHelper', readme, 'Settings Billing/Usage and General/Account evidence build consumer-pricing and notification-channel request bodies through shared protocol helpers');
compareIncludes('readme.settingsActionCaptureScripts', readme, 'Settings action evidence capture scripts build known action requests through protocol-package `settingsActionIds`');
compareIncludes('readme.authEntryRequestHelper', readme, 'Auth entry contract and evidence scripts build known safe auth-start requests through shared `tools/protocol-request-helpers.mjs`');
compareIncludes('readme.anonymousQnaBoundary', readme, 'Anonymous Q&A evidence now pins the official route boundary');
compareIncludes('readme.anonymousQnaOrdinaryListBoundary', readme, 'ordinary starred/unstarred `chat_conversations_v2` list probes that exclude the temporary conversation');
compareIncludes('readme.anonymousQnaVisualMatrix', readme, 'incognito heading/chat-input/model/send/exit controls, post-stream transcript messages, Exit incognito click-through to `/new`, control states, and a responsive incognito viewport matrix');
compareIncludes('readme.anonymousQnaFollowup', readme, 'follow-up `parent_message_uuid` request/SSE shape without `create_conversation_params` or `conversation_ready`');
compareIncludes('readme.sharingBoundary', readme, 'Sharing contract and evidence scripts keep the organization-scoped shared-chat lifecycle pinned');
compareIncludes('readme.settingsSectionRoutes', readme, 'official Settings section hash routes from `officialSettingsSectionHashes` and `officialSettingsSectionRoutes`');
compareIncludes('readme.settingsSectionMetadataOfficialKeys', readme, 'Settings navigation and search metadata carry protocol-package `OfficialSettingsSectionKey` values');
compareIncludes('protocolRequestKeys.settingsSectionMetadataOfficialKeys', protocolRequestKeysSource, 'settingsSectionRoutes.assistantSettingsMetadata-carries-official-keys');
compareIncludes('readme.responsiveViewportMatrix', readme, 'viewport matrix from `officialResponsiveViewportMatrix`');
compareIncludes('contracts.sseEventNamePayloadType', apiContractsSource, 'SSE event name did not match payload type');
compareIncludes('contracts.ssePayloadShapes', apiContractsSource, 'validateOfficialSsePayloadShapes');
compareIncludes('contracts.sseEventOrder', apiContractsSource, 'validateOfficialSseEventOrder');
compareIncludes('contracts.chatCompletionRequestKeys', protocolPackageSource, 'officialChatCompletionKeys');
compareIncludes('contracts.chatCompletionCreateConversationRequestKeys', protocolPackageSource, 'officialChatCompletionCreateConversationKeys');
compareIncludes('contracts.chatCompletionFollowupRequestKeys', protocolPackageSource, 'officialChatCompletionFollowupKeys');
compareIncludes('contracts.chatCompletionProtocolBuilder', protocolPackageSource, 'officialChatCompletionRequestBody');
compareIncludes('contracts.chatCompletionHelperDelegates', protocolRequestHelpersSource, 'return officialChatCompletionRequestBody(body, options);');
compareIncludes('contracts.chatCompletionRequestBodyHelper', apiContractsSource, 'chatCompletionRequestBody');
compareIncludes('contracts.chatCompletionModelSource', apiContractsSource, 'defaultClaudeModels');
compareIncludes('contracts.chatCompletionModelValueGuard', protocolPackageSource, 'Chat completion request uses unknown model');
compareIncludes('contracts.chatCompletionNegativeModelGuard', protocolPackageSource, 'Chat completion negative request used known model');
compareIncludes('contracts.chatCompletionSseModelGuard', apiContractsSource, 'used unknown model');
compareIncludes('contracts.settingsSelectedModelRejectsUnknown', apiContractsSource, 'model settings update did not reject unknown selected_model');
compareIncludes('contracts.settingsSelectedModelAccountReadback', apiContractsSource, 'app_start account settings did not reflect updated selected_model');
compareIncludes('contracts.settingsSelectedModelAppStartReadback', apiContractsSource, 'app_start model selector did not mark updated model as default');
compareIncludes('contracts.settingsActionRequestKeys', protocolPackageSource, 'officialSettingsActionKeys');
compareIncludes('contracts.settingsWireRequestKeys', protocolPackageSource, 'officialSettingsWireKeys');
compareIncludes('contracts.settingsActionProtocolBuilder', protocolPackageSource, 'officialSettingsActionRequestBody');
compareIncludes('contracts.settingsUpdateProtocolBuilder', protocolPackageSource, 'officialSettingsUpdateRequestBody');
compareIncludes('contracts.settingsUpdateRequestBodyHelper', apiContractsSource, 'settingsUpdateRequestBody');
compareIncludes('contracts.settingsActionRequestBodyHelper', apiContractsSource, 'settingsActionRequestBody');
compareIncludes('contracts.settingsActionSharedHelperImport', apiContractsSource, './protocol-request-helpers.mjs');
compareIncludes('contracts.settingsActionValueGuard', protocolRequestHelpersSource, 'Settings action request uses unknown protocol action');
compareIncludes('contracts.settingsActionNegativeValueGuard', protocolRequestHelpersSource, 'Settings action negative request used known protocol action');
compareIncludes('contracts.settingsActionReceiptStatus', apiContractsSource, 'expectedSettingsActionReceiptStatus(actionId)');
compareIncludes('contracts.settingsActionReceiptTitles', apiContractsSource, 'settingsActionReceiptTitleById');
compareIncludes('contracts.consumerPricingRequestKeys', protocolPackageSource, 'officialConsumerPricingKeys');
compareIncludes('contracts.notificationChannelsRequestKeys', protocolPackageSource, 'officialNotificationChannelsKeys');
compareIncludes('contracts.consumerPricingHelperDelegates', protocolRequestHelpersSource, 'return officialConsumerPricingRequestBody(body);');
compareIncludes('contracts.notificationChannelsHelperDelegates', protocolRequestHelpersSource, 'return officialNotificationChannelsRequestBody();');
compareIncludes('contracts.consumerPricingRequestBodyHelper', apiContractsSource, 'consumerPricingRequestBody');
compareIncludes('contracts.notificationChannelsRequestBodyHelper', apiContractsSource, 'notificationChannelsRequestBody');
compareIncludes('contracts.messageUpdateRequestKeys', protocolPackageSource, 'officialMessageUpdateKeys');
compareIncludes('contracts.conversationTitleRequestKeys', protocolPackageSource, 'officialConversationTitleKeys');
compareIncludes('contracts.conversationUpdateRequestKeys', protocolPackageSource, 'officialConversationUpdateKeys');
compareIncludes('contracts.messageUpdateRequestBodyHelper', apiContractsSource, 'messageUpdateRequestBody');
compareIncludes('contracts.conversationTitleRequestBodyHelper', apiContractsSource, 'conversationTitleRequestBody');
compareIncludes('contracts.conversationUpdateRequestBodyHelper', apiContractsSource, 'conversationUpdateRequestBody');
compareIncludes('contracts.artifactCreateRequestKeys', protocolPackageSource, 'officialArtifactCreateKeys');
compareIncludes('contracts.artifactUpdateRequestKeys', protocolPackageSource, 'officialArtifactUpdateKeys');
compareIncludes('contracts.artifactDownloadBundleRequestKeys', protocolPackageSource, 'officialArtifactDownloadBundleKeys');
compareIncludes('contracts.attachmentCreateRequestKeys', protocolPackageSource, 'officialAttachmentCreateKeys');
compareIncludes('contracts.artifactCreateRequestBodyHelper', apiContractsSource, 'artifactCreateRequestBody');
compareIncludes('contracts.artifactUpdateRequestBodyHelper', apiContractsSource, 'artifactUpdateRequestBody');
compareIncludes('contracts.artifactDownloadBundleRequestBodyHelper', apiContractsSource, 'artifactDownloadBundleRequestBody');
compareIncludes('contracts.attachmentCreateRequestBodyHelper', apiContractsSource, 'attachmentCreateRequestBody');
compareIncludes('contracts.codeRouteLifecycle', apiContractsSource, 'code_route_lifecycle');
compareIncludes('contracts.codeRouteOfficialReposWrapper', apiContractsSource, 'code repos used non-official response keys');
compareIncludes('contracts.codeRouteProviderBranchesPath', apiContractsSource, '/api/github/organizations/not-a-uuid/github/local/pretext-TUI/branches');
compareIncludes('contracts.connectorCreateRequestKeys', protocolPackageSource, 'officialConnectorCreateKeys');
compareIncludes('contracts.connectorUpdateRequestKeys', protocolPackageSource, 'officialConnectorUpdateKeys');
compareIncludes('contracts.skillCreateRequestKeys', protocolPackageSource, 'officialSkillCreateKeys');
compareIncludes('contracts.skillUpdateRequestKeys', protocolPackageSource, 'officialSkillUpdateKeys');
compareIncludes('contracts.connectorCreateRequestBodyHelper', apiContractsSource, 'connectorCreateRequestBody');
compareIncludes('contracts.connectorUpdateRequestBodyHelper', apiContractsSource, 'connectorUpdateRequestBody');
compareIncludes('contracts.skillCreateRequestBodyHelper', apiContractsSource, 'skillCreateRequestBody');
compareIncludes('contracts.skillUpdateRequestBodyHelper', apiContractsSource, 'skillUpdateRequestBody');
compareIncludes('contracts.projectMutationRequestKeys', protocolPackageSource, 'officialProjectMutationKeys');
compareIncludes('contracts.projectDocumentRequestKeys', protocolPackageSource, 'officialProjectDocumentCreateKeys');
compareIncludes('contracts.projectKnowledgeRequestKeys', protocolPackageSource, 'officialProjectKnowledgeCreateKeys');
compareIncludes('contracts.projectSyncCreateRequestKeys', protocolPackageSource, 'officialProjectSyncCreateKeys');
compareIncludes('contracts.projectSyncUpdateRequestKeys', protocolPackageSource, 'officialProjectSyncUpdateKeys');
compareIncludes('contracts.projectSyncTriggerRequestKeys', protocolPackageSource, 'officialProjectSyncTriggerKeys');
compareIncludes('contracts.projectSyncDeleteManyRequestKeys', protocolPackageSource, 'officialProjectSyncDeleteManyKeys');
compareIncludes('contracts.projectSyncSourceTypes', protocolPackageSource, 'officialProjectSyncSourceTypes');
compareIncludes('contracts.projectSyncStatusStates', protocolPackageSource, 'officialProjectSyncStatusStates');
compareIncludes('contracts.projectMutationRequestBodyHelper', apiContractsSource, 'projectMutationRequestBody');
compareIncludes('contracts.projectDocumentRequestBodyHelper', apiContractsSource, 'projectDocumentCreateRequestBody');
compareIncludes('contracts.projectKnowledgeRequestBodyHelper', apiContractsSource, 'projectKnowledgeCreateRequestBody');
compareIncludes('contracts.projectSyncCreateRequestBodyHelper', apiContractsSource, 'projectSyncCreateRequestBody');
compareIncludes('contracts.projectSyncUpdateRequestBodyHelper', apiContractsSource, 'projectSyncUpdateRequestBody');
compareIncludes('contracts.projectSyncTriggerRequestBodyHelper', apiContractsSource, 'projectSyncTriggerRequestBody');
compareIncludes('contracts.projectSyncDeleteManyRequestBodyHelper', apiContractsSource, 'projectSyncDeleteManyRequestBody');
compareIncludes('contracts.projectSyncTriggerValidation', apiContractsSource, 'project sync trigger did not reject mismatched projectUuid');
compareIncludes('projectsCapture.projectMutationRequestBodyHelper', projectsCaptureSource, 'projectMutationRequestBody');
compareIncludes('projectsCapture.projectDocumentRequestBodyHelper', projectsCaptureSource, 'projectDocumentCreateRequestBody');
compareIncludes('projectsCapture.projectKnowledgeRequestBodyHelper', projectsCaptureSource, 'projectKnowledgeCreateRequestBody');
compareIncludes('projectsCapture.projectSyncCreateRequestBodyHelper', projectsCaptureSource, 'projectSyncCreateRequestBody');
compareIncludes('projectsCapture.projectSyncUpdateRequestBodyHelper', projectsCaptureSource, 'projectSyncUpdateRequestBody');
compareIncludes('projectsCapture.projectSyncTriggerRequestBodyHelper', projectsCaptureSource, 'projectSyncTriggerRequestBody');
compareIncludes('projectsCapture.projectSyncDeleteManyRequestBodyHelper', projectsCaptureSource, 'projectSyncDeleteManyRequestBody');
compareIncludes('contracts.projectSyncTriggerHelperDelegates', protocolRequestHelpersSource, 'return officialProjectSyncTriggerRequestBody(body);');
compareIncludes('contracts.protocolRequestHelperDelegates', protocolRequestHelpersSource, 'from \'../projects/claude-protocol/src/index.ts\';');
compareExcludes('contracts.noLocalOfficialRequestBodyHelper', protocolRequestHelpersSource, 'function officialRequestBody');
compareIncludes('protocolRequestKeys.chatCompletionOfficialTraceHeaders', protocolRequestKeysSource, 'chatCompletion.officialTraceHeaders');
compareIncludes('protocolRequestKeys.chatCompletionEvidenceTraceHeaders', protocolRequestKeysSource, 'chatCompletion.evidenceTraceHeaders');
compareIncludes('readme.chatSseOfficialStopPayload', readme, '`message_delta` carries `delta.stop_reason`, while `message_stop` has no top-level `stopReason`');
compareIncludes('protocolRequestKeys.chatSseOfficialStopPayload', protocolRequestKeysSource, 'chatStream.officialStopReasonPayloadOnly');
compareIncludes('contracts.chatSseOfficialStopPayload', apiContractsSource, 'used non-official top-level stop reason');
compareIncludes('evidenceStructure.chatSseOfficialStopPayload', evidenceStructureSource, 'message_stop used non-official stop fields');
compareIncludes('contracts.remoteServerRequestKeys', protocolPackageSource, 'officialRemoteServerCreateKeys');
compareIncludes('contracts.remoteServerRequestBodyHelper', apiContractsSource, 'remoteServerCreateRequestBody');
compareIncludes('projectsProtocol.persistedProjectChatSseOrder', projectsProtocolSource, 'validatePersistedProjectChatSseOrder');
compareIncludes('projectsProtocol.projectKnowledgeSseOrder', projectsProtocolSource, 'validateProjectKnowledgeSseOrder');
compareIncludes('projectsProtocol.projectChatCompletionCoreFields', projectsProtocolSource, '079.project-chat.completion-request-core-fields');
compareIncludes('projectsProtocol.projectChatCompletionTurnUuids', projectsProtocolSource, '079.project-chat.completion-request-turn-message-uuids');
compareIncludes('projectsProtocol.projectChatCompletionToolTypes', projectsProtocolSource, '079.project-chat.tool-manifest-types');
compareIncludes('projectsProtocol.projectChatCompletionCoreHeaders', projectsProtocolSource, '079.project-chat.completion-request-core-headers');
compareIncludes('projectsProtocol.projectChatCompletionTraceHeaders', projectsProtocolSource, '079.project-chat.completion-request-trace-headers-redacted');
compareIncludes('projectsProtocol.officialLiveProjectsShapeEvidence', projectsProtocolSource, 'checkOfficialLiveProjectsShapeEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsNetworkSource', projectsProtocolSource, 'officialLiveProjectsNetwork');
compareIncludes('projectsProtocol.officialLiveProjectsRouteBoundarySource', projectsProtocolSource, 'officialLiveProjectsLoginBoundaryNetwork');
compareIncludes('projectsProtocol.officialLiveProjectsRouteBoundaryActiveControl', projectsProtocolSource, 'official-live-projects-login-boundary.dom.projects-active-control');
compareIncludes('projectsProtocol.officialLiveProjectsCredentialSafety', projectsProtocolSource, 'credentialValuesPersisted === false');
compareIncludes('projectsProtocol.officialLiveProjectsCloudflareRedaction', projectsProtocolSource, '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]');
compareIncludes('projectsProtocol.officialLiveProjectsUnsafeBoundaryGuard', projectsProtocolSource, 'official-live-projects.network.no-unsafe-account-boundary-paths');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedAction', projectsProtocolSource, 'official-live-projects-chrome-authenticated-2026-06-23');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedNetworkSource', projectsProtocolSource, 'officialLiveProjectsChromeAuthenticatedNetwork');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedQueryKeys', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.query-keys.projects-v2');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedAppStartQueryKeys', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.query-keys.app-start');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedHeaderNames', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.fetch-request-app-header-names');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedBrowserHeaderNames', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.fetch-request-browser-header-names');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedContentTypeHeaderName', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.api-fetch-content-type-header-name');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedCloudflareRedacted', projectsProtocolSource, 'official-live-projects-chrome-authenticated.network.cloudflare-challenge-redacted');
compareIncludes('projectsProtocol.officialLiveProjectsChromeAuthenticatedLayout', projectsProtocolSource, 'official-live-projects-chrome-authenticated.layout.main-anchors');
compareIncludes('projectsProtocol.officialLiveProjectsChromeInteractionsAction', projectsProtocolSource, 'official-live-projects-chrome-interactions-2026-06-23');
compareIncludes('projectsProtocol.officialLiveProjectsChromeInteractionsCheck', projectsProtocolSource, 'checkOfficialLiveProjectsChromeInteractionsEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsChromeInteractionsDateCreated', projectsProtocolSource, 'official-live-projects-chrome-interactions.network.date-created-query');
compareIncludes('projectsProtocol.officialLiveProjectsChromeInteractionsNoMutation', projectsProtocolSource, 'mutatingOfficialRequestsSubmitted === false');
compareIncludes('projectsProtocol.officialLiveProjectsDetailChromeAction', projectsProtocolSource, 'official-live-projects-detail-chrome-2026-06-23');
compareIncludes('projectsProtocol.officialLiveProjectsDetailChromeCheck', projectsProtocolSource, 'checkOfficialLiveProjectsDetailChromeEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsDetailChromeFanout', projectsProtocolSource, "'project-sync-trigger', { method: 'POST', path: '/api/organizations/:organization_uuid/projects/:project_uuid/sync' }");
compareIncludes('projectsProtocol.officialLiveProjectsDetailChromeAutoSync', projectsProtocolSource, 'automaticOfficialSyncRequestObserved === true');
compareIncludes('projectsProtocol.officialLiveProjectsDetailInteractionsChromeAction', projectsProtocolSource, 'official-live-projects-detail-interactions-chrome-2026-06-23');
compareIncludes('projectsProtocol.officialLiveProjectsDetailInteractionsChromeCheck', projectsProtocolSource, 'checkOfficialLiveProjectsDetailInteractionsChromeEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsDetailInteractionsChromeAutomaticPosts', projectsProtocolSource, 'official-live-projects-detail-interactions-chrome.network.only-automatic-posts');
compareIncludes('projectsProtocol.officialLiveProjectsDetailInteractionsChromeActionMenuOrder', projectsProtocolSource, 'official-live-projects-detail-interactions-chrome.dom.action-menu-order');
compareIncludes('projectsProtocol.officialLiveProjectsDetailModelMenuChromeAction', projectsProtocolSource, 'official-live-projects-detail-model-menu-chrome-2026-06-24');
compareIncludes('projectsProtocol.officialLiveProjectsDetailModelMenuChromeCheck', projectsProtocolSource, 'checkOfficialLiveProjectsDetailModelMenuChromeEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsDetailModelMenuChromeSafety', projectsProtocolSource, 'official-live-projects-detail-model-menu-chrome.action.safety');
compareIncludes('projectsProtocol.officialLiveProjectsDetailModelMenuChromeFanout', projectsProtocolSource, "['notification-channels', { method: 'POST', path: '/api/organizations/:organization_uuid/notification/channels' }]");
compareIncludes('projectsProtocol.officialLiveProjectsDetailModelMenuChromeMenuItems', projectsProtocolSource, 'official-live-projects-detail-model-menu-chrome.dom.menu-items');
compareIncludes('projectsProtocol.officialLiveProjectsDetailEffortMenuChromeAction', projectsProtocolSource, 'official-live-projects-detail-effort-menu-chrome-2026-06-24');
compareIncludes('projectsProtocol.officialLiveProjectsDetailEffortMenuChromeCheck', projectsProtocolSource, 'checkOfficialLiveProjectsDetailEffortMenuChromeEvidence');
compareIncludes('projectsProtocol.officialLiveProjectsDetailEffortMenuChromeSafety', projectsProtocolSource, 'official-live-projects-detail-effort-menu-chrome.action.safety');
compareIncludes('projectsProtocol.officialLiveProjectsDetailEffortMenuChromeMenuItems', projectsProtocolSource, 'official-live-projects-detail-effort-menu-chrome.dom.effort-menu-items');
compareIncludes('readme.projectsProtocol.currentCount', readme, projectsProtocolCurrentReadmeText);
compareIncludes('projectsVisual.officialLiveProjectsSource', projectsVisualSource, "officialLiveProjectsPath = path.join");
compareIncludes('projectsVisual.officialLiveProjectsCheck', projectsVisualSource, 'checkOfficialLiveProjectsVisualBoundary');
compareIncludes('projectsVisual.officialLiveProjectsRouteBoundarySource', projectsVisualSource, 'officialLiveProjectsRouteBoundaryPath = path.join');
compareIncludes('projectsVisual.officialLiveProjectsRouteBoundaryCheck', projectsVisualSource, 'checkOfficialLiveProjectsRouteBoundaryVisual');
compareIncludes('projectsVisual.officialLiveProjectsRouteBoundaryActiveControl', projectsVisualSource, "backgroundColor: 'rgb(239, 238, 235)'");
compareIncludes('projectsVisual.officialLiveProjectsChromeInteractionsSource', projectsVisualSource, 'officialLiveProjectsChromeInteractionsPath = path.join');
compareIncludes('projectsVisual.officialLiveProjectsChromeInteractionsCheck', projectsVisualSource, 'checkOfficialLiveProjectsChromeInteractionsVisual');
compareIncludes('projectsVisual.officialLiveProjectsChromeInteractionsSortRect', projectsVisualSource, 'officialLiveProjectsChromeInteractions.layout.sortMenu.rect');
compareIncludes('projectsVisual.officialLiveProjectsDetailInteractionsSource', projectsVisualSource, 'officialLiveProjectsDetailInteractionsChromePath = path.join');
compareIncludes('projectsVisual.officialLiveProjectsDetailInteractionsCheck', projectsVisualSource, 'checkOfficialLiveProjectsDetailInteractionsChromeVisual');
compareIncludes('projectsVisual.officialLiveProjectsDetailInteractionsActionMenuRect', projectsVisualSource, 'officialLiveProjectsDetailInteractionsChrome.layout.actionMenu.rect');
compareIncludes('projectsVisual.officialLiveProjectsDetailModelMenuSource', projectsVisualSource, 'officialLiveProjectsDetailModelMenuChromePath = path.join');
compareIncludes('projectsVisual.officialLiveProjectsDetailModelMenuCheck', projectsVisualSource, 'checkOfficialLiveProjectsDetailModelMenuChromeVisual');
compareIncludes('projectsVisual.officialLiveProjectsDetailModelMenuOrder', projectsVisualSource, 'officialLiveProjectsDetailModelMenuChrome.dom.menuItems.order');
compareIncludes('projectsVisual.officialLiveProjectsDetailEffortMenuSource', projectsVisualSource, 'officialLiveProjectsDetailEffortMenuChromePath = path.join');
compareIncludes('projectsVisual.officialLiveProjectsDetailEffortMenuCheck', projectsVisualSource, 'checkOfficialLiveProjectsDetailEffortMenuChromeVisual');
compareIncludes('projectsVisual.officialLiveProjectsDetailEffortMenuOrder', projectsVisualSource, 'officialLiveProjectsDetailEffortMenuChrome.dom.effortItems.order');
compareIncludes('projectsVisual.projectsEvidenceProvenanceCheck', projectsVisualSource, 'checkProjectsEvidenceProvenance');
compareIncludes('projectsVisual.projectsEvidenceProvenanceLocalSource', projectsVisualSource, 'local-controlled-projects-browser-smoke');
compareIncludes(
  'projectsVisual.projectsEvidenceProvenanceLocalScreenshot',
  projectsVisualSource,
  'projects/claude-protocol/protocol-captures/actions/projects-list-detail/screenshot.png',
);
compareIncludes('projectsVisual.officialChromeProjectsSource', projectsVisualSource, 'officialChromeProjectsDomPath');
compareIncludes('projectsVisual.officialChromeProjectsNetworkSource', projectsVisualSource, 'officialChromeProjectsNetworkPath');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotSource', projectsVisualSource, 'officialChromeProjectsScreenshotPath');
compareIncludes('projectsVisual.officialChromeProjectsNetworkSafety', projectsVisualSource, 'officialChromeProjects.network.noRawRegistrationToken');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotProvenance', projectsVisualSource, 'official-projects-chrome-viewport.png');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotProvenanceManifest', projectsVisualSource, 'screenshot-provenance.json');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotOfficialOrigin', projectsVisualSource, 'official-claude-ai');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotLocalOrigin', projectsVisualSource, 'local-localhost-controlled');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotOfficialBasenameGuard', projectsVisualSource, 'basenameOfficialPrefix');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotLocalBasenameGuard', projectsVisualSource, 'basenameLocalPrefix');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotLocalSourceGuard', projectsVisualSource, 'noneOfficialSource');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotImageReader', projectsVisualSource, 'readImageDimensions');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotImageFormatGuard', projectsVisualSource, 'screenshot.image.format');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotManifestFormatGuard', projectsVisualSource, 'manifest.official.imageFormat');
compareIncludes('projectsVisual.officialChromeProjectsScreenshotLocalFormatGuard', projectsVisualSource, 'manifest.local.imageFormatMatchesFile');
compareIncludes('evidenceStructure.screenshotImageFormatGuard', evidenceStructureSource, 'screenshot.provenance.image.supportedFormat');
compareIncludes('evidenceStructure.screenshotImageDimensionGuard', evidenceStructureSource, 'screenshot.provenance.image.width');
compareEquals(
  'officialChromeProjectsScreenshotProvenance.session',
  '2026-06-23-claude-projects-chrome-official',
  officialChromeProjectsScreenshotProvenance.session,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.path',
  '.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png',
  officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.path,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.origin',
  'official-claude-ai',
  officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.origin,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.officialClaudeAi',
  true,
  officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.officialClaudeAi,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.imageFormat',
  'jpeg',
  officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.imageFormat,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.basenameOfficialPrefix',
  true,
  path.basename(String(officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.path ?? '')).startsWith('official-'),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.official.sourceNotLocal',
  false,
  String(officialChromeProjectsScreenshotProvenance.officialScreenshots?.[0]?.source ?? '').startsWith('local-'),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.count',
  3,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.length,
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.allLocalOrigin',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) => record.origin === 'local-localhost-controlled'),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.noneOfficialClaudeAi',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) => record.officialClaudeAi === false),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.imageFormat',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) => record.imageFormat === 'png'),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.basenameLocalPrefix',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) =>
    path.basename(String(record.path ?? '')).startsWith('local-'),
  ),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.noneOfficialSource',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) => !String(record.source ?? '').startsWith('official-')),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.local.noneOfficialPath',
  true,
  officialChromeProjectsScreenshotProvenance.localComparisonScreenshots?.every((record) =>
    !path.basename(String(record.path ?? '')).startsWith('official-'),
  ),
);
compareEquals(
  'officialChromeProjectsScreenshotProvenance.rules.doNotTreatLocalComparisonsAsOfficial',
  true,
  officialChromeProjectsScreenshotProvenance.rules?.doNotTreatLocalComparisonsAsOfficial,
);
compareIncludes('projectsVisual.officialChromeProjectsListGeometryGuard', projectsVisualSource, 'projectsList.heading.chromeOfficial.rect');
compareIncludes('projectsVisual.officialChromeAuthenticatedNavigationGuard', projectsVisualSource, 'checkOfficialLiveProjectsChromeAuthenticatedNavigationVisual');
compareIncludes('projectsVisual.officialChromeAuthenticatedNavigationSource', projectsVisualSource, 'officialLiveProjectsChromeAuthenticatedPath');
compareIncludes('projectsVisual.officialChromeAuthenticatedCustomizeAnchor', projectsVisualSource, "['Customize', '/customize', 'customize', false]");
compareIncludes('projectsVisual.officialLiveProjectsDomLayout', projectsVisualSource, 'officialLiveProjects.layout.heading.security.rect');
compareIncludes('projectsVisual.officialLiveProjectsSafety', projectsVisualSource, 'officialLiveProjects.network.noCredentialOrProfileData');
compareIncludes('projectsVisual.officialLiveProjectsUnsafeBoundaryGuard', projectsVisualSource, 'officialLiveProjects.network.noUnsafeAccountBoundaryPaths');
compareIncludes('projectsVisual.sharedComposerSourceGuard', projectsVisualSource, 'projects.source.sharedComposerComponent');
compareIncludes('projectsVisual.sharedComposerProjectVariantGuard', projectsVisualSource, 'projects.source.sharedComposerProjectVariant');
compareIncludes('projectsVisual.archivedComposerLifecycleGuard', projectsVisualSource, 'detailArchive.archivedComposer.sendDisabled');
compareIncludes('projectsVisual.addSkillsNavigationGuard', projectsVisualSource, 'checkProjectAddSkillsNavigationLayout');
compareIncludes('projectsVisual.customizeSkillsLifecycleGuard', projectsVisualSource, 'checkCustomizeSkillsLifecycleLayout');
compareIncludes('projectsVisual.customizeSkillsRequestGuard', projectsVisualSource, 'compareCustomizeSkillRequest');
compareIncludes('projectsVisual.customizeSkillsResponseGuard', projectsVisualSource, 'compareCustomizeSkillResponse');
compareIncludes('projectsVisual.listEditDetailsLifecycleGuard', projectsVisualSource, 'checkProjectEditDetailsLifecycle');
compareIncludes('projectsVisual.projectsV2SortRefreshGuard', projectsVisualSource, 'compareProjectsV2SortRefresh');
compareIncludes('projectsVisual.detailEditInstructionsLifecycleGuard', projectsVisualSource, 'checkProjectDetailEditAndInstructionsLifecycle');
compareIncludes('projectsVisual.projectKnowledgeEntryPointLifecycleGuard', projectsVisualSource, 'checkProjectKnowledgeEntryPointLifecycle');
compareIncludes('projectsVisual.projectKnowledgeScreenshotFetchGuard', projectsVisualSource, 'projectKnowledge.screenshot.fetch.path');
compareIncludes('projectsVisual.projectKnowledgeDocsFetchGuard', projectsVisualSource, 'compareProjectDocsCreateFetchEvent');
compareIncludes('projectsVisual.projectKnowledgeListReadbackGuard', projectsVisualSource, 'projectKnowledge.file.remainingSidePanelRowText');
compareIncludes('projectsVisual.sidebarAccountMenuLifecycleGuard', projectsVisualSource, 'checkProjectsSidebarAccountMenuLifecycle');
compareIncludes('projectsVisual.detailStarLifecycleGuard', projectsVisualSource, 'checkProjectDetailStarLifecycle');
compareIncludes('projectsVisual.createSubmitCleanupLifecycleGuard', projectsVisualSource, 'checkProjectCreateSubmitAndCleanupLifecycle');
compareIncludes('projectsVisual.projectConversationListLifecycleGuard', projectsVisualSource, 'checkProjectConversationListLifecycle');
compareIncludes('projectsVisual.projectConversationListRowFieldGuard', projectsVisualSource, 'expectedConversationRowKeys');
compareIncludes('projectsVisual.projectConversationListRowResponseBinding', projectsVisualSource, 'projectConversationList.rowBinding.matchesResponse.preview');
compareIncludes('projectsVisual.githubPickerLifecycleGuard', projectsVisualSource, 'checkProjectGitHubPickerLifecycle');
compareIncludes('projectsVisual.githubSyncCreateGuard', projectsVisualSource, 'addContext.github.syncCreate.config.uri');
compareIncludes('projectsVisual.modelSelectorAppStartGuard', projectsVisualSource, 'compareModelSelectorAppStart');
compareIncludes('projectsVisual.directoryInstallLifecycleGuard', projectsVisualSource, 'checkProjectDirectoryInstallLifecycle');
compareIncludes('projectsVisual.directoryInstallButtonGuard', projectsVisualSource, 'compareProjectDirectoryInstallButton');
compareIncludes('projectsVisual.directoryConnectorSyncReadbackGuard', projectsVisualSource, "item?.uuid === syncCreate?.responseBody?.uuid && item?.type === 'gdrive'");
compareIncludes('projectsVisual.customizeOverviewPluginsLifecycleGuard', projectsVisualSource, 'checkCustomizeOverviewPluginsLifecycleLayout');
compareIncludes('projectsVisual.customizeSidePanelPluginsLifecycleGuard', projectsVisualSource, 'checkCustomizeSidePanelPluginsLifecycleLayout');
compareIncludes('projectsVisual.customizePluginDirectoryCardsGuard', projectsVisualSource, 'compareCustomizePluginCard');
compareIncludes('projectsVisual.customizeConnectorsDirectoryLifecycleGuard', projectsVisualSource, 'checkCustomizeConnectorsDirectoryConnectorLifecycle');
compareIncludes('projectsVisual.customizeConnectorsDirectoryResponseGuard', projectsVisualSource, 'compareConnectorDirectoryResponse');
compareIncludes('projectsVisual.customizeConnectorsCustomLifecycleGuard', projectsVisualSource, 'checkCustomizeConnectorsCustomConnectorLifecycle');
compareIncludes('projectsVisual.customizeConnectorsBootstrapGuard', projectsVisualSource, 'customizeConnectors.custom.bootstrapEventNames');
compareIncludes('projectsVisual.customizeConnectorsRemoteServerRequestGuard', projectsVisualSource, 'compareRemoteServerRequest');
compareIncludes('projectsVisual.customizeConnectorsRemoteServerResponseGuard', projectsVisualSource, 'compareRemoteServerResponse');
compareIncludes('evidenceStructure.officialLiveUnsafeBoundaryGuard', evidenceStructureSource, 'path.noUnsafeAccountBoundary');
compareIncludes('projectsProtocol.customizeSkillsLifecycle', projectsProtocolSource, 'checkCustomizeSkillsLifecycle');
compareIncludes('projectsProtocol.customizeOverviewActions', projectsProtocolSource, 'checkCustomizeOverviewActions');
compareIncludes('projectsProtocol.projectsV2ItemKeys', projectsProtocolSource, '080.projects-v2.project-item-keys');
compareIncludes('projectsProtocol.projectsV2OfficialScalars', projectsProtocolSource, '080.projects-v2.project-item-official-scalars');
compareIncludes('projectsProtocol.projectsV2CreatorSettingsPermissions', projectsProtocolSource, '080.projects-v2.project-item-creator-settings-permissions');
compareIncludes('projectsProtocol.projectDetailRolesResponseKeys', projectsProtocolSource, '081.project-detail.roles-response-keys');
compareIncludes('projectsProtocol.projectDetailGrantableGroupsResponseKeys', projectsProtocolSource, '081.project-detail.grantable-groups-response-keys');
compareIncludes('projectsProtocol.projectDetailOrganizationSharesResponseKeys', projectsProtocolSource, '081.project-detail.organization-shares-response-keys');
compareIncludes('projectsProtocol.projectDetailKbStatsResponseKeys', projectsProtocolSource, '081.project-detail.kb-stats-response-keys');
compareIncludes('projectsProtocol.projectDocsInvalidFieldGuard', projectsProtocolSource, '081.project-detail.docs-invalid-field-rejected');
compareIncludes('projectsProtocol.projectDocsCreateRoundtrip', projectsProtocolSource, '081.project-detail.docs-create-response-roundtrip');
compareIncludes('projectsProtocol.projectDocsCreateOfficialRequestKeys', projectsProtocolSource, '081.project-detail.docs-create-official-request-keys');
compareIncludes('projectsProtocol.customizeConnectorCreateOfficialRequestKeys', projectsProtocolSource, '071.customize-connectors.directory-create-official-request-keys');
compareIncludes('projectsProtocol.customizeConnectorConnectOfficialRequestKeys', projectsProtocolSource, '071.customize-connectors.directory-connect-official-request-keys');
compareIncludes('projectsProtocol.customizeConnectorRemoveOfficialRequestKeys', projectsProtocolSource, '071.customize-connectors.directory-remove-official-request-keys');
compareIncludes('projectsProtocol.customizeSkillCreateOfficialRequestKeys', projectsProtocolSource, '071.customize-skills.create-official-request-keys');
compareIncludes('projectsProtocol.customizeSkillDisableOfficialRequestKeys', projectsProtocolSource, '071.customize-skills.disable-official-request-keys');
compareIncludes('projectsProtocol.customizeSkillEnableOfficialRequestKeys', projectsProtocolSource, '071.customize-skills.enable-official-request-keys');
compareIncludes(
  'projectsProtocol.syncUpdateDerivedRequestKeys',
  projectsProtocolSource,
  '082.project-syncs.update-request-keys-derived-from-official-sync-update-keys',
);
compareIncludes(
  'projectsProtocol.listEditDetailsDerivedRequestKeys',
  projectsProtocolSource,
  '099.project-list.edit-details-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.detailEditDetailsDerivedRequestKeys',
  projectsProtocolSource,
  '070.project-detail.edit-details-save-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.screenshotKnowledgeDerivedRequestKeys',
  projectsProtocolSource,
  '071.add-context.screenshot-request-keys-derived-from-official-knowledge-keys',
);
compareIncludes(
  'projectsProtocol.listRowStarDerivedRequestKeys',
  projectsProtocolSource,
  '099.project-list.row-star-unstar-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.detailStarDerivedRequestKeys',
  projectsProtocolSource,
  '070.project-detail.star-unstar-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.detailArchiveDerivedRequestKeys',
  projectsProtocolSource,
  '078.project-detail.archive-unarchive-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.archiveLifecycleCreateDerivedRequestKeys',
  projectsProtocolSource,
  '078.archive-delete.create-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.createDialogDerivedRequestKeys',
  projectsProtocolSource,
  '078.archive-delete.create-dialog-browser-submit-request-keys-derived-from-official-mutation-keys',
);
compareIncludes(
  'projectsProtocol.instructionsDerivedRequestKeys',
  projectsProtocolSource,
  '070.project-detail.instructions-save-request-keys-derived-from-official-mutation-keys',
);
compareIncludes('projectsProtocol.projectDocsDetailReadback', projectsProtocolSource, '081.project-detail.docs-detail-readback');
compareIncludes('projectsProtocol.projectDocsDeleteReadback', projectsProtocolSource, '081.project-detail.docs-delete-readback');
compareIncludes('projectsProtocol.projectSyncUpdateRequestKeys', projectsProtocolSource, '082.project-syncs.update-request-keys');
compareIncludes('projectsProtocol.projectSyncUpdateConfigRoundtrip', projectsProtocolSource, '082.project-syncs.update-config-roundtrip');
compareIncludes('projectsProtocol.projectSyncDeleteOneReadback', projectsProtocolSource, '082.project-syncs.delete-one-readback');
compareIncludes('projectsProtocol.projectSyncDeleteManyRequestResponseSet', projectsProtocolSource, '082.project-syncs.delete-many-request-response-set');
compareIncludes('projectsProtocol.projectSyncDeleteManyResponseKeys', projectsProtocolSource, '082.project-syncs.delete-many-response-keys');
compareIncludes('projectsProtocol.projectSyncDeleteManyEmptyAfterDelete', projectsProtocolSource, '082.project-syncs.empty-after-delete-many');
compareIncludes('projectsProtocol.projectArchiveCreateRequestKeys', projectsProtocolSource, '078.archive-delete.create-request-keys');
compareIncludes('projectsProtocol.projectArchiveCreateResponseRoundtrip', projectsProtocolSource, '078.archive-delete.create-response-roundtrip');
compareIncludes('projectsProtocol.projectArchiveRequestResponseState', projectsProtocolSource, '078.archive-delete.archive-request-response-state');
compareIncludes('projectsProtocol.projectUnarchiveRequestResponseState', projectsProtocolSource, '078.archive-delete.unarchive-request-response-state');
compareIncludes('projectsProtocol.projectDeleteNoBodyAnd404Readback', projectsProtocolSource, '078.archive-delete.delete-no-body-and-404-readback');
compareIncludes('projectsProtocol.projectInstructionsOfficialMutationKeys', projectsProtocolSource, '070.project-detail.instructions-save-request-official-mutation-keys');
compareIncludes('projectsProtocol.projectInstructionsResponseRoundtrip', projectsProtocolSource, '070.project-detail.instructions-save-response-roundtrip');
compareIncludes('projectsProtocol.projectEditDetailsOfficialMutationKeys', projectsProtocolSource, '070.project-detail.edit-details-save-request-official-mutation-keys');
compareIncludes('projectsProtocol.projectEditDetailsResponseRoundtrip', projectsProtocolSource, '070.project-detail.edit-details-save-response-roundtrip');
compareIncludes('protocolPackage.chatEvidenceRegistry', protocolPackageSource, 'officialChatEvidenceScenarios');
compareIncludes('protocolPackage.chatEvidenceByActionId', protocolPackageSource, 'chatEvidenceScenarioByActionId');
compareIncludes('protocolPackage.chatCoverageEvidenceByRowId', protocolPackageSource, 'chatCoverageEvidenceByRowId');
compareIncludes('protocolPackage.chatMockEvidenceByScenario', protocolPackageSource, 'chatMockEvidenceScenarioByScenario');
compareIncludes('protocolPackage.chatMockCreateConversationOptions', protocolPackageSource, 'chatMockCreateConversationOptionsForScenario');
compareIncludes('protocolPackage.chatMockExpectedCards', protocolPackageSource, 'chatMockExpectedCardsForScenario');
compareIncludes('protocolPackage.chatMockStreamScenarios', protocolPackageSource, 'chatMockStreamScenarios');
compareIncludes('protocolPackage.chatMockScenarioEvidenceMap', protocolPackageSource, 'chatMockScenarioEvidenceMap');
compareIncludes('protocolPackage.isChatMockStreamScenario', protocolPackageSource, 'isChatMockStreamScenario');
compareIncludes('evidenceStructure.chatSseExpectations', evidenceStructureSource, 'chatSseEvidenceExpectations');
compareIncludes('evidenceStructure.chatEvidenceRegistry', evidenceStructureSource, 'chatEvidenceScenarioByActionId');
compareIncludes('contracts.chatMockStreamScenarios', apiContractsSource, 'chatMockStreamScenarios');
compareIncludes('contracts.isChatMockStreamScenario', apiContractsSource, 'isChatMockStreamScenario');
compareIncludes('contracts.chatMockCreateConversationOptions', apiContractsSource, 'chatMockCreateConversationOptionsForScenario');
compareIncludes('evidenceStructure.focusedNetworkEvidence', evidenceStructureSource, 'checkFocusedNetworkRecord');
compareIncludes('evidenceStructure.focusedNetworkSafetyFlags', evidenceStructureSource, 'checkOptionalFalseFlag');
compareIncludes('actionEvidenceSchema.focusedNetworkEvidence', actionEvidenceSchema, 'Optional `network-focused-*.ndjson` files may store API-scoped request/response summaries');
compareIncludes('evidenceStructure.chatSseEvidence', evidenceStructureSource, 'checkChatSseEvidence');
compareIncludes('evidenceStructure.chatCompletionNetworkEvidence', evidenceStructureSource, 'checkChatCompletionNetworkEvidence');
compareIncludes('evidenceStructure.chatTranscriptSurfaceEvidence', evidenceStructureSource, 'checkChatTranscriptSurfaceEvidence');
compareIncludes(
  'evidenceStructure.officialChatMermaidCodeTableEvidence',
  evidenceStructureSource,
  'checkOfficialLiveChatMermaidCodeTableEvidence',
);
compareIncludes('protocolPackage.chatCompletionFollowupKeys', protocolPackageSource, 'officialChatCompletionFollowupKeys');
compareIncludes('coverageMatrixVerifier.chatEvidenceRegistry', coverageMatrixVerifierSource, 'chatCoverageEvidenceByRowId');
compareIncludes('customizeSurface.provenanceRunBinding', customizeSurfaceSource, 'summary.derivedFrom?.runId');
compareIncludes('customizeSurface.noPluginsRouteGuard', customizeSurfaceSource, '/customize/plugins');
compareIncludes('customizeSurface.connectorOfficialKeys', customizeSurfaceSource, 'officialConnectorCreateKeys');
compareIncludes('customizeSurface.skillOfficialKeys', customizeSurfaceSource, 'officialSkillCreateKeys');
compareIncludes('customizeSurface.pluginOfficialKeys', customizeSurfaceSource, 'officialPluginCreateKeys');
compareIncludes('customizeSurface.pluginLifecycle', customizeSurfaceSource, 'checkPluginLifecycle');
compareIncludes('customizeSurface.remoteServerOfficialKeys', customizeSurfaceSource, 'officialRemoteServerCreateKeys');
compareIncludes('customizeSurface.mcpBootstrapEvents', customizeSurfaceSource, 'officialMcpBootstrapStreamEventTypes');
compareIncludes('customizeNotes.singleTruth', customizeSurfaceNotes, 'single Projects browser smoke walker');
compareIncludes('customizeNotes.customConnectorDeepLifecycle', customizeSurfaceNotes, customizeCustomConnectorSubmitLifecycleText);
compareIncludes('evidenceStructure.customizeSurfaceEvidence', evidenceStructureSource, 'checkCustomizeSurfaceEvidence');
compareIncludes('evidenceStructure.customizeSurfacePluginCreate', evidenceStructureSource, 'pluginCreate');
compareIncludes(
  'protocolPackage.chatMermaidOfficialEvidenceMap',
  protocolPackageSource,
  'official-live-chat-mermaid-code-table-chrome-2026-06-23',
);
compareIncludes('evidenceStructure.chatTranscriptSurfaceCards', evidenceStructureSource, 'layout.cards.error');
compareIncludes('evidenceStructure.chatHumanPrivacySnapshot', evidenceStructureSource, 'humanPrivacyAttachmentCount');
compareIncludes('evidenceStructure.chatMessageActionsDom', evidenceStructureSource, 'dom.assistantActionBar.buttons');
compareIncludes('evidenceStructure.chatMessageActionsLayout', evidenceStructureSource, 'layout.viewportMatrix');
compareIncludes('evidenceStructure.chatAttachmentDom', evidenceStructureSource, 'dom.composerChip.label');
compareIncludes('evidenceStructure.chatAttachmentLayout', evidenceStructureSource, 'layout.${viewportName}.composerChipMaxWidth');
compareIncludes('evidenceStructure.chatAttachmentValidation', evidenceStructureSource, 'unsupportedCreateField400');
compareIncludes('evidenceStructure.chatAttachmentMalformedContent', evidenceStructureSource, 'malformedContentText400');
compareIncludes('evidenceStructure.authEntryDom', evidenceStructureSource, 'dom.authCard.controls');
compareIncludes('evidenceStructure.authEntryLayout', evidenceStructureSource, 'layout.${viewportName}.cardWidth');
compareIncludes('evidenceStructure.authEntryControlStates', evidenceStructureSource, 'layout.controls.emailInput');
compareIncludes('evidenceStructure.anonymousQnaAsk404', evidenceStructureSource, 'dom.ask404.heading');
compareIncludes('evidenceStructure.anonymousQnaControlStates', evidenceStructureSource, 'layout.controlStates.sendButton');
compareIncludes('evidenceStructure.anonymousQnaViewportMatrix', evidenceStructureSource, 'layout.${viewportName}.composerWithinViewport');
compareIncludes('evidenceStructure.anonymousQnaDomOrdinaryListStatuses', evidenceStructureSource, 'dom.boundary.ordinaryListProbeStatuses');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListCount', evidenceStructureSource, 'network.ordinaryLists.count');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListStatuses', evidenceStructureSource, 'network.ordinaryLists.statuses');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListShapes', evidenceStructureSource, 'network.ordinaryLists.shapes');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListBoundary', evidenceStructureSource, 'network.ordinaryLists.temporaryConversationExcluded');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListStarredTruePath', evidenceStructureSource, 'network.ordinaryLists.starredTruePath');
compareIncludes('evidenceStructure.anonymousQnaOrdinaryListStarredFalsePath', evidenceStructureSource, 'network.ordinaryLists.starredFalsePath');
compareIncludes('evidenceStructure.incognitoFollowupFunction', evidenceStructureSource, 'checkOfficialLiveIncognitoFollowupEvidence');
compareIncludes('evidenceStructure.incognitoFollowupKeys', evidenceStructureSource, 'officialChatCompletionFollowupKeys');
compareIncludes('evidenceStructure.officialIncognitoConversationListRefresh', evidenceStructureSource, 'network.conversationListStarredRefresh');
compareIncludes('evidenceStructure.sharingDom', evidenceStructureSource, 'dom.shareDialog.states');
compareIncludes('evidenceStructure.sharingLayout', evidenceStructureSource, 'layout.copyButtonStates');
compareIncludes('evidenceStructure.artifactsDom', evidenceStructureSource, 'dom.preview.versionLabel');
compareIncludes('evidenceStructure.artifactsLayout', evidenceStructureSource, 'layout.${viewportName}.gridColumns');
compareIncludes('evidenceStructure.artifactsValidation', evidenceStructureSource, 'unsupportedCreateField400');
compareIncludes('evidenceStructure.artifactsBundleValidation', evidenceStructureSource, 'unsupportedBundleField400');
compareIncludes('evidenceStructure.connectorsSkillsDom', evidenceStructureSource, 'dom.connectors.created.actionLabel');
compareIncludes('evidenceStructure.connectorsSkillsLayout', evidenceStructureSource, 'layout.${viewportName}.detailPanelMinWidth');
compareIncludes('evidenceStructure.sensitiveCredentialValueKeys', evidenceStructureSource, 'sensitiveCredentialValueKeys');
compareIncludes('evidenceStructure.settingsActionReceiptStatus', evidenceStructureSource, 'expectedSettingsActionReceiptStatus(actionId)');
compareIncludes('evidenceStructure.settingsActionEvidenceDirById', evidenceStructureSource, 'const settingsActionEvidenceDirs = settingsActionEvidenceDirById;');
compareIncludes('evidenceStructure.settingsSectionRoutes', evidenceStructureSource, 'const settingsVisualSections = officialSettingsSectionRoutes;');
compareIncludes('evidenceStructure.responsiveViewportMatrix', evidenceStructureSource, 'officialResponsiveViewportMatrix.map((viewport) => viewport.name)');
compareIncludes('chatSmoke.source', chatSmokeSource, "const source = 'local-controlled-chat-browser-smoke';");
compareIncludes('chatSmoke.responsiveViewportMatrix', chatSmokeSource, 'const viewportMatrixViewports = officialResponsiveViewportMatrix;');
compareIncludes('chatSmoke.createFollowupEvidence', chatSmokeSource, 'create and follow-up smoke with SSE, DOM, detail readback, privacy readback, and responsive layout evidence');
compareIncludes('chatSmoke.followupParentMessageUuid', chatSmokeSource, 'parent_message_uuid');
compareIncludes('chatSurface.sseSummaryGuard', chatSurfaceSource, 'summary.sseSummary?.completionCount');
compareIncludes('chatSurface.officialKeys', chatSurfaceSource, 'officialChatCompletionFollowupKeys');
compareIncludes('chatSurface.browserSmokeNotes', chatBrowserSmokeNotes, 'Controlled local browser smoke for Chat `/new` to `/chat/:id` create and follow-up flows.');
compareIncludes('settingsSmoke.settingsSectionHashes', settingsSmokeSource, 'const sections = officialSettingsSectionHashes;');
compareIncludes('settingsSmoke.responsiveViewportMatrix', settingsSmokeSource, 'const viewportMatrixViewports = officialResponsiveViewportMatrix;');
compareIncludes('settingsSmoke.screenshotPath', settingsSmokeSource, "const screenshotPath = path.join(captureDir, 'screenshot.png');");
compareIncludes('settingsSmoke.captureScreenshot', settingsSmokeSource, 'Page.captureScreenshot');
compareIncludes('settingsSmoke.screenshotSource', settingsSmokeSource, "source: 'local-controlled-settings-browser-smoke'");
compareIncludes('settingsActionHelper.protocolActionBuilder', protocolRequestHelpersSource, 'officialSettingsActionRequestBody');
compareIncludes('settingsActionHelper.settingsActionIds', protocolRequestHelpersSource, 'settingsActionIds');
compareIncludes('settingsUpdateHelper.protocolUpdateBuilder', protocolRequestHelpersSource, 'officialSettingsUpdateRequestBody');
compareIncludes('settingsUpdateHelper.settingsOnlyTopLevel', protocolPackageSource, "officialExactRequestBody('Settings update request', body, ['settings']);");
compareIncludes('settingsCapture.generalAccountActionIds', captureSettingsGeneralAccountSource, 'settingsActionRequestBody');
compareIncludes('settingsCapture.generalAccountNotificationChannelsHelper', captureSettingsGeneralAccountSource, 'notificationChannelsRequestBody');
compareIncludes('settingsCapture.privacyActionIds', captureSettingsPrivacySource, 'settingsActionRequestBody');
compareIncludes('settingsCapture.billingConsumerPricingHelper', captureSettingsBillingUsageSource, 'consumerPricingRequestBody');
compareIncludes('settingsCapture.capabilitiesDeveloperActionIds', captureSettingsCapabilitiesDeveloperSource, 'settingsActionRequestBody');
compareIncludes('artifactRouteCapture.createRequestHelper', captureArtifactRouteSource, 'artifactCreateRequestBody');
compareIncludes('artifactRouteCapture.updateRequestHelper', captureArtifactRouteSource, 'artifactUpdateRequestBody');
compareIncludes('artifactRouteCapture.bundleRequestHelper', captureArtifactRouteSource, 'artifactDownloadBundleRequestBody');
compareIncludes('artifactRouteCapture.versionsRoute', captureArtifactRouteSource, '/versions?source=w');
compareIncludes('artifactRouteCapture.unsupportedCreateField', captureArtifactRouteSource, 'unsupportedFieldProbe');
compareIncludes('artifactRouteCapture.emptyUpdateValidation', captureArtifactRouteSource, 'emptyUpdateRequest');
compareIncludes('artifactRouteCapture.malformedBundleValidation', captureArtifactRouteSource, 'malformedBundleRequest');
compareIncludes('attachmentCapture.attachmentRequestHelper', captureAttachmentSource, 'attachmentCreateRequestBody');
compareIncludes('attachmentCapture.completionRequestHelper', captureAttachmentSource, 'chatCompletionRequestBody');
compareIncludes('attachmentCapture.digestEvidence', captureAttachmentSource, 'contentDigest');
compareIncludes('attachmentCapture.downloadEvidence', captureAttachmentSource, '/download');
compareIncludes('attachmentCapture.unsupportedCreateField', captureAttachmentSource, 'unsupportedFieldProbe');
compareIncludes('attachmentCapture.missingNameValidation', captureAttachmentSource, 'missingNameRequest');
compareIncludes('attachmentCapture.malformedContentValidation', captureAttachmentSource, 'malformedContentRequest');
compareIncludes('connectorsSkillsCapture.connectorCreateHelper', captureConnectorsSkillsSource, 'connectorCreateRequestBody');
compareIncludes('connectorsSkillsCapture.connectorUpdateHelper', captureConnectorsSkillsSource, 'connectorUpdateRequestBody');
compareIncludes('connectorsSkillsCapture.skillCreateHelper', captureConnectorsSkillsSource, 'skillCreateRequestBody');
compareIncludes('connectorsSkillsCapture.skillUpdateHelper', captureConnectorsSkillsSource, 'skillUpdateRequestBody');
compareIncludes('authEntryCapture.requestHelper', captureAuthEntrySource, 'authStartRequestBody');
compareIncludes('authEntryCapture.redactedHeader', captureAuthEntrySource, "'anthropic-device-id': '[redacted-credential]'");
compareIncludes('authEntryCapture.boundaryFlags', captureAuthEntrySource, 'credentialValuesPersisted: false');
compareIncludes('anonymousQnaCapture.route', captureAnonymousQnaSource, "'/new?incognito='");
compareIncludes('anonymousQnaCapture.ephemeralDeviceHeader', captureAnonymousQnaSource, "'anthropic-device-id': '[redacted-credential]'");
compareIncludes('anonymousQnaCapture.detailProbe', captureAnonymousQnaSource, 'directDetailProbeStatus');
compareIncludes('anonymousQnaCapture.ordinaryConversationListProbes', captureAnonymousQnaSource, 'ordinaryConversationListProbes');
compareIncludes('anonymousQnaCapture.viewportMatrix', captureAnonymousQnaSource, 'captureIncognitoViewportMatrix');
compareIncludes('anonymousQnaCapture.responsiveViewports', captureAnonymousQnaSource, 'responsiveViewports');
compareIncludes('anonymousQnaCapture.tempProfileCleanup', captureAnonymousQnaSource, 'rmWithRetry(chromeProfileDir');
compareIncludes('anonymousQnaCoverageMatrix.officialIncognito', coverageMatrix, 'official Chrome `/new?incognito=` temporary chat request/SSE/fan-out shape');
compareIncludes('anonymousQnaCoverageMatrix.officialIncognitoFollowup', coverageMatrix, 'official Chrome `/new?incognito=` follow-up request/SSE shape');
compareIncludes('anonymousQnaApiContracts.boundaryNegativeCases', apiContractsSource, 'anonymousBoundaryNegativeCases');
compareIncludes('anonymousQnaApiContracts.incognitoFollowup', apiContractsSource, 'incognito follow-up request leaked create_conversation_params');
compareIncludes('anonymousQnaApiContracts.boundaryProjectUuidNegative', apiContractsSource, "name: 'project_uuid'");
compareIncludes('anonymousQnaChatBackend.temporaryRequest', chatBackendSource, 'is_temporary: Boolean(request.isTemporary)');
compareIncludes('anonymousQnaChatBackend.noProjectUuidWhenMissing', chatBackendSource, '...(request.projectId ? { project_uuid: request.projectId } : {})');
compareIncludes('anonymousQnaChatBackend.officialIncognitoRouteGuard', chatBackendSource, "request.client?.route !== 'anonymous'");
compareIncludes('anonymousQnaChatBackend.searchOff', chatBackendSource, "const toolSearchMode = request.projectId || request.options?.webSearch || request.options?.research || isOfficialIncognito ? 'auto' : 'off';");
compareIncludes('anonymousQnaChatBackend.artifactsDisabled', chatBackendSource, "enabled_imagine: request.rendering?.artifacts !== 'disabled'");
compareIncludes('anonymousQnaChatBackend.ephemeralDeviceId', chatBackendSource, 'ephemeralDeviceId: Boolean(request?.isTemporary)');
compareIncludes('sharingCapture.requestHelper', captureSharingSource, 'chatCompletionRequestBody');
compareIncludes('sharingCapture.publicBoundary', captureSharingSource, 'doesNotRequestSummaryAfterRevokedDetail: true');
compareIncludes('sharingCapture.includeRevoked', captureSharingSource, 'include_revoked=true');
compareIncludes('actionEvidenceSchema.authEntryCommand', actionEvidenceSchema, 'Use `pnpm evidence:auth-entry` after `pnpm build`');
compareIncludes('actionEvidenceSchema.anonymousQnaCommand', actionEvidenceSchema, 'Use `pnpm evidence:anonymous-qna` after `pnpm build`');
compareIncludes('evidenceStructure.registrationTokenGuard', evidenceStructureSource, 'registration_token');
compareIncludes('evidenceSafety.registrationPathGuard', evidenceSafetySource, 'raw Firebase registration token path in official evidence');
compareIncludes('evidenceSafety.fixedClientIdSourceGuard', evidenceSafetySource, 'capture source writes fixed Anthropic client/session id placeholder');
compareIncludes('evidenceSafety.chatSmokeProfileGuard', evidenceSafetySource, "path.resolve(workspace, 'tools/smoke-chat-browser.mjs')");
compareIncludes('evidenceSafety.projectsIabLoginDropRoot', evidenceSafetySource, ".sessions/2026-06-22-claude-projects-iab-login-drop");
compareIncludes('evidenceSafety.projectsDetailChromeRoot', evidenceSafetySource, ".sessions/2026-06-23-claude-projects-detail-chrome-official");
compareIncludes('evidenceSafety.projectsDetailInteractionsChromeRoot', evidenceSafetySource, ".sessions/2026-06-23-claude-projects-detail-interactions-chrome-official");
compareIncludes('evidenceSafety.projectsRestrictedBoundaryRoot', evidenceSafetySource, ".sessions/2026-06-24-claude-projects-chrome-restricted-boundary");
compareIncludes('evidenceSafety.packageScriptsSourceFile', evidenceSafetySource, "path.resolve(workspace, 'package.json')");
compareIncludes('evidenceSafety.actualScannedSourceCount', evidenceSafetySource, 'scannedSourceFileCount: scannedFiles.source.size');
compareIncludes('evidenceSafety.sourceRootFilesRecorded', evidenceSafetySource, "scannedFiles[kind]?.add(relative)");
compareIncludes('evidenceSafety.scannedSourceFilesSummary', evidenceSafetySource, 'scannedSourceFiles');
compareIncludes('readme.evidenceSafety.actualScannedSourceSummary', readme, 'Its summary reports the actual `scannedSourceFileCount` and `scannedSourceFiles`');
compareIncludes('readme.evidenceSafety.smokeProfileGuards', readme, 'source-guards the Chat, Projects, and Settings Chrome smoke scripts');
compareIncludes('readme.evidenceSafety.customizeExtractorGuard', readme, 'source-guards the Customize extractor so it reuses the single Projects smoke walker');
compareIncludes('readme.evidenceSafety.projectsRestrictedBoundary', readme, '.sessions/2026-06-24-claude-projects-chrome-restricted-boundary` Chrome `/restricted` diagnostic that must not be treated as usable Projects page evidence');
compareIncludes('actionEvidenceSchema.evidenceSafetyScanScope', actionEvidenceSchema, 'sanitized official `.sessions` evidence fixtures used by parity verifiers');
compareIncludes('coverageMatrix.evidenceSafety.actualScannedSourceSummary', coverageMatrix, 'reports actual `scannedSourceFileCount` and `scannedSourceFiles`');
compareIncludes('actionEvidenceSchema.sensitiveClientIdentifiers', actionEvidenceSchema, 'Redact reusable client identifiers and push tokens before writing evidence');
compareIncludes('evidenceStructure.projectChatSseEvidence', evidenceStructureSource, 'checkProjectChatSseEvidence');
compareIncludes('evidenceStructure.projectsRequestKeys', evidenceStructureSource, 'requestBodyKeysMatch');
compareIncludes('evidenceStructure.projectKnowledgeRequestKeys', evidenceStructureSource, 'officialProjectKnowledgeCreateKeys');
compareIncludes('evidenceStructure.projectSyncUpdateRequestKeys', evidenceStructureSource, 'officialProjectSyncUpdateKeys');
compareIncludes('evidenceStructure.projectFocusedConnectorEvidence', evidenceStructureSource, 'checkProjectsFocusedConnectorEvidence');
compareIncludes('evidenceStructure.remoteServerRequestKeys', evidenceStructureSource, 'officialRemoteServerCreateKeys');
compareIncludes('evidenceStructure.projectsBrowserSmokeBackendRequests', evidenceStructureSource, 'checkProjectsBrowserSmokeBackendRequests');
compareIncludes('evidenceStructure.customizeSkillsBrowserSmoke', evidenceStructureSource, 'checkProjectsBrowserSmokeCustomizeSkills');
compareIncludes('evidenceStructure.customizeOverviewBrowserSmoke', evidenceStructureSource, 'checkProjectsBrowserSmokeCustomizeOverview');
compareIncludes('evidenceStructure.settingsVisualNetworkContext', evidenceStructureSource, 'checkSettingsVisualNetworkContextEvidence');
compareIncludes('evidenceStructure.settingsVisualNetworkSummaryPaths', evidenceStructureSource, 'checkSettingsVisualNetworkSummaryPaths');
compareIncludes('evidenceStructure.settingsVisualCustomizeSearchNoResults', evidenceStructureSource, 'checkSettingsVisualCustomizeSearchEvidence');
compareIncludes('evidenceStructure.settingsVisualCustomizeSearchSourceItems', evidenceStructureSource, 'officialSettingsSearchItems.filter');
compareIncludes('evidenceStructure.settingsVisualCustomizeEntryTargets', evidenceStructureSource, 'checkSettingsVisualCustomizeEntryTargets');
compareIncludes('evidenceStructure.optionalScreenshotSize', evidenceStructureSource, "files.has('screenshot.png')");
compareIncludes('evidenceStructure.screenshotProvenance', evidenceStructureSource, 'checkScreenshotProvenance');
compareIncludes('evidenceStructure.screenshotOfficialClaudeAiFlag', evidenceStructureSource, 'screenshot?.officialClaudeAi');
compareIncludes('evidenceStructure.screenshotMetadataRequiresFile', evidenceStructureSource, 'screenshot.metadataRequiresFile');
compareIncludes('readme.screenshotSessionManifestGuard', readme, 'Session-level screenshot manifests such as `.sessions/2026-06-23-claude-projects-chrome-official/screenshot-provenance.json` are also checked by `pnpm verify:evidence-structure`');
compareIncludes('actionEvidenceSchema.screenshotProvenance', actionEvidenceSchema, 'When `screenshot.png` exists, `action.screenshot` is required');
compareIncludes('actionEvidenceSchema.screenshotAbsentMetadataGuard', actionEvidenceSchema, 'When `screenshot.png` is absent, `action.screenshot` must be absent');
compareIncludes('readme.screenshotMetadataRequiresFile', readme, '`action.screenshot` metadata is only valid when the matching local `screenshot.png` file exists');
compareIncludes('createActionEvidence.existingScreenshotMetadata', createActionEvidenceSource, 'existingScreenshotMetadata');
compareIncludes('createActionEvidence.localScreenshotOrigin', createActionEvidenceSource, "origin: isOfficial ? 'official-claude-ai' : 'local-localhost-controlled'");
compareIncludes('settingsSurface.localVisualScreenshotSource', settingsSurfaceSource, 'localVisualScreenshot: relativePath(settingsVisualScreenshotPath)');
compareIncludes('settingsSurface.settingsVisualScreenshotFileGuard', settingsSurfaceSource, 'settingsVisual.screenshot.file.size');
compareIncludes('settingsSurface.settingsVisualScreenshotSafetyFlag', settingsSurfaceSource, 'settingsVisual.evidenceSafety?.screenshotIsLocalControlled');
compareIncludes('evidenceStructure.officialChatStreamEventTypes', evidenceStructureSource, 'officialChatStreamEventTypes');
compareIncludes('evidenceStructure.officialChatCompletionKeys', evidenceStructureSource, 'officialChatCompletionKeys');
compareIncludes('evidenceStructure.officialChatCompletionCreateConversationKeys', evidenceStructureSource, 'officialChatCompletionCreateConversationKeys');
compareIncludes('evidenceStructure.officialChatCompletionFollowupKeys', evidenceStructureSource, 'officialChatCompletionFollowupKeys');
compareIncludes('protocolRequestKeys.conversationTitle', protocolRequestKeysSource, 'officialConversationTitleKeys');
compareIncludes('protocolRequestKeys.conversationUpdate', protocolRequestKeysSource, 'officialConversationUpdateKeys');
compareIncludes('protocolRequestKeys.projectKnowledgeCreate', protocolRequestKeysSource, 'officialProjectKnowledgeCreateKeys');
compareIncludes('protocolRequestKeys.projectSyncTrigger', protocolRequestKeysSource, 'officialProjectSyncTriggerKeys');
compareIncludes('protocolRequestKeys.projectSyncTriggerHelper', protocolRequestKeysSource, 'projectSyncTriggerRequestBody');
compareIncludes('protocolRequestKeys.projectSyncSourceTypes', protocolRequestKeysSource, 'officialProjectSyncSourceTypes');
compareIncludes('protocolRequestKeys.projectSyncStatusStates', protocolRequestKeysSource, 'officialProjectSyncStatusStates');
compareIncludes('protocolRequestKeys.guardedProtocolValueSets', protocolRequestKeysSource, 'guardedProtocolValueSets');
compareIncludes('protocolRequestKeys.noAnonymousResponseWrappers', protocolRequestKeysSource, 'workspaceBackend.responseRequests.useProtocolDtoNames');
compareIncludes('protocolRequestKeys.settingsActionIds', protocolRequestKeysSource, 'settingsActionIds');
compareIncludes('protocolRequestKeys.isSettingsActionId', protocolRequestKeysSource, 'isSettingsActionId');
compareIncludes('protocolRequestKeys.defaultClaudeModels', protocolRequestKeysSource, 'defaultClaudeModels.protocol-export');
compareIncludes('protocolRequestKeys.modelRegistrySource', protocolRequestKeysSource, 'backendModelRegistrySource');
compareIncludes('protocolRequestKeys.modelRegistryDerivedModels', protocolRequestKeysSource, 'modelRegistry.claudeModels.derivedFromDefaultClaudeModels');
compareIncludes('protocolRequestKeys.modelRegistryDerivedMappings', protocolRequestKeysSource, 'modelRegistry.providerModelMappings.derivedFromClaudeModels');
compareIncludes('protocolRequestKeys.modelRegistryPredicate', protocolRequestKeysSource, 'modelRegistry.isKnownClaudeModel.derivedFromClaudeModels');
compareIncludes('protocolRequestKeys.serverModelPredicate', protocolRequestKeysSource, 'server.chatCompletion.usesModelRegistryPredicate');
compareIncludes('protocolRequestKeys.chatCompletionBackendValidation', protocolRequestKeysSource, 'chatCompletionBackendValidation.protocol-builder-use');
compareIncludes('protocolRequestKeys.settingsBackendValidation', protocolRequestKeysSource, 'settingsBackendValidation.protocol-builder-use');
compareIncludes('protocolRequestKeys.projectsBackendValidation', protocolRequestKeysSource, 'projectsBackendValidation.protocol-builder-use');
compareIncludes(
  'protocolRequestKeys.artifactAttachmentConnectorSkillBackendValidation',
  protocolRequestKeysSource,
  'artifactAttachmentConnectorSkillBackendValidation.protocol-builder-use',
);
compareIncludes(
  'protocolRequestKeys.authBillingNotificationMessageConversationRemoteBackendValidation',
  protocolRequestKeysSource,
  'authBillingNotificationMessageConversationRemoteBackendValidation.protocol-builder-use',
);
compareIncludes('protocolRequestKeys.storeModelNormalization', protocolRequestKeysSource, 'store.settingsModelNormalization.usesProtocolModels');
compareIncludes('protocolRequestKeys.consumerPricing', protocolRequestKeysSource, 'officialConsumerPricingKeys');
compareIncludes('protocolRequestKeys.notificationChannels', protocolRequestKeysSource, 'officialNotificationChannelsKeys');
compareIncludes('protocolRequestKeys.artifactCreate', protocolRequestKeysSource, 'officialArtifactCreateKeys');
compareIncludes('protocolRequestKeys.artifactUpdate', protocolRequestKeysSource, 'officialArtifactUpdateKeys');
compareIncludes('protocolRequestKeys.artifactDownloadBundle', protocolRequestKeysSource, 'officialArtifactDownloadBundleKeys');
compareIncludes('protocolRequestKeys.attachmentCreate', protocolRequestKeysSource, 'officialAttachmentCreateKeys');
compareIncludes('protocolRequestKeys.settingsWire', protocolRequestKeysSource, 'officialSettingsWireKeys');
compareIncludes('protocolRequestKeys.settingsAction', protocolRequestKeysSource, 'officialSettingsActionKeys');
compareIncludes('protocolRequestKeys.remoteServer', protocolRequestKeysSource, 'officialRemoteServerCreateKeys');
compareIncludes('protocolRequestKeys.guardedResponseTypes', protocolRequestKeysSource, 'guardedResponseTypes');
compareIncludes('protocolRequestKeys.codeRouteOfficialEndpointSource', protocolRequestKeysSource, 'CodeRoute.official-endpoint-source');
compareIncludes('protocolRequestKeys.codeRouteProviderBranchesPath', protocolRequestKeysSource, "githubOrganizationRoute('/([^/]+)/([^/]+)/([^/]+)/branches')");
compareIncludes('protocolRequestKeys.claudeWebExperiencePayload', protocolRequestKeysSource, 'OfficialClaudeWebExperiencePayload');
compareIncludes('protocolRequestKeys.activeSessionsPayload', protocolRequestKeysSource, 'OfficialActiveSessionsPayload');
compareIncludes('protocolRequestKeys.syncSettingsPayload', protocolRequestKeysSource, 'OfficialSyncSettingsPayload');
compareIncludes('protocolRequestKeys.appStartPayload', protocolRequestKeysSource, 'OfficialAppStartPayload');
compareIncludes('protocolRequestKeys.conversationDetailPayload', protocolRequestKeysSource, 'OfficialConversationDetailPayload');
compareIncludes('protocolRequestKeys.artifactVersionsPayload', protocolRequestKeysSource, 'OfficialArtifactVersionsPayload');
compareIncludes('protocolRequestKeys.settingsActionResponsePayload', protocolRequestKeysSource, 'OfficialSettingsActionResponsePayload');
compareIncludes('protocolRequestKeys.dataExportResponsePayload', protocolRequestKeysSource, 'OfficialDataExportResponsePayload');
compareIncludes('protocolRequestKeys.messageResponsePayload', protocolRequestKeysSource, 'OfficialMessageResponsePayload');
compareIncludes('protocolRequestKeys.sharedChatResponsePayload', protocolRequestKeysSource, 'OfficialSharedChatResponsePayload');
compareIncludes('protocolRequestKeys.sharedChatListPayload', protocolRequestKeysSource, 'OfficialSharedChatListPayload');
compareIncludes('protocolRequestKeys.workspaceBackendSource', protocolRequestKeysSource, 'workspaceBackendSource');
compareIncludes('protocolRequestKeys.projectConversationsSingleSource', protocolRequestKeysSource, 'projectConversations.detail-uses-project-endpoint-source');
compareIncludes('protocolRequestKeys.projectConversationsBrowserSmoke', protocolRequestKeysSource, 'projectConversations.browser-smoke-nonempty-list-source');
compareIncludes('evidenceStructure.projectConversationList', evidenceStructureSource, 'checkProjectsBrowserSmokeProjectConversationList');
compareIncludes(
  'projectsNotes.fileUploadDocsDeleteRequestResponseShape',
  projectsListDetailNotes,
  'file upload official doc-key/response roundtrip plus project_knowledge list/delete readback',
);
compareIncludes('projectsNotes.projectConversationsRequestResponseShape', projectsListDetailNotes, 'project conversations_v2 response roundtrip, row/click binding, and chat detail privacy/message_limit/message_delta readback');
compareIncludes(
  'projectsNotes.listRowStarRequestResponseShape',
  projectsListDetailNotes,
  'list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback',
);
compareIncludes(
  'projectsNotes.detailStarRequestResponseShape',
  projectsListDetailNotes,
  'detail topbar Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and projects_v2 refresh readback',
);
compareIncludes(
  'projectsNotes.detailArchiveRequestResponseShape',
  projectsListDetailNotes,
  'detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, request/response archived-state roundtrip, response shape, permissions, active/archived list refresh readback',
);
compareIncludes(
  'projectsNotes.createDialogSubmitRequestResponseShape',
  projectsListDetailNotes,
  'Project create dialog submit request/response-shape plus official derived mutation-key/browser response roundtrip, lifecycle create derived request/response roundtrip, and refresh fan-out',
);
compareIncludes('projectsNotes.accessBrowserSmokeShapes', projectsListDetailNotes, 'browser-smoke grantable groups/organization shares response-shape guards');
compareIncludes('projectsNotes.kbStatsCapacity', projectsListDetailNotes, 'Project detail knowledge capacity is covered from the official `kb/stats` subresource');
compareIncludes(
  'projectsNotes.projectSyncTriggerBody',
  projectsListDetailNotes,
  'Project detail sync trigger protocol pins the official `{ projectUuid }` `POST /projects/:projectId/sync` request body',
);
compareIncludes(
  'projectsNotes.evidenceProvenance.localScreenshotNotOfficial',
  projectsListDetailNotes,
  '`screenshot.png` and `browser-smoke-summary.json` in this directory are local localhost-controlled smoke evidence, not official `claude.ai` screenshots',
);
compareIncludes(
  'projectsNotes.evidenceProvenance.officialChromeScreenshot',
  projectsListDetailNotes,
  'sanitized `.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png` Google Chrome Projects viewport screenshot and companion DOM/network summaries',
);
compareIncludes(
  'projectsNotes.evidenceProvenance.officialChromeScreenshotManifest',
  projectsListDetailNotes,
  '.sessions/2026-06-23-claude-projects-chrome-official/screenshot-provenance.json',
);
compareIncludes('projectsNotes.archiveConfirmNoMutation', projectsListDetailNotes, 'no archive mutation before confirmation');
compareIncludes('projectsNotes.hitPointCoordinates', projectsListDetailNotes, 'all Projects hit-point coordinate visibility');
compareIncludes('projectsNotes.archivedComposerLifecycle', projectsListDetailNotes, 'archived Project composer/send disabled lifecycle');
compareIncludes(
  'projectsNotes.projectConversationListLifecycle',
  projectsListDetailNotes,
  'Project conversation list conversations_v2 row field/order/click/detail readback lifecycle state including chat detail settings, human privacy, assistant message_limit, and message_delta shape',
);
compareIncludes('projectsNotes.githubPickerLifecycle', projectsListDetailNotes, 'GitHub picker Escape-close no-sync-mutation state plus repository menu, URL import, sync create/readback, detail refresh, and source-row UI state');
compareIncludes('projectsNotes.directoryInstallLifecycle', projectsListDetailNotes, 'Directory install lifecycle for skill/plugin/connector buttons with official request-key/response roundtrip, source rows, and Installed filter state');
compareIncludes('projectsNotes.customizePluginsLifecycle', projectsListDetailNotes, 'Customize overview and Connectors/Skills side-panel Plugins Directory entrypoint lifecycle state');
compareIncludes(
  'projectsNotes.customizeConnectorsLifecycle',
  projectsListDetailNotes,
  'Customize Connectors Browse connectors Slack POST/PATCH response-shape/list-bootstrap readback and Add custom connector POST/list/bootstrap/connectors readback lifecycle state',
);
compareIncludes('projectsNotes.customizeCustomConnectorDeepLifecycle', projectsListDetailNotes, customizeCustomConnectorDeepLifecycleText);
compareIncludes('projectsNotes.confirmButtonState', projectsListDetailNotes, 'Archive/Delete confirm button hit-test, focus, geometry, and color state');
compareIncludes('projectsNotes.newProjectButtonState', projectsListDetailNotes, 'Projects New project button before/hover/focus state');
compareIncludes('projectsNotes.newProjectButtonExactGeometry', projectsListDetailNotes, 'Projects New project button exact geometry/style state');
compareIncludes('projectsNotes.sortButtonState', projectsListDetailNotes, 'Projects Sort button before/hover/focus state');
compareIncludes('projectsNotes.sortButtonExactGeometry', projectsListDetailNotes, 'Projects Sort button exact geometry/style state');
compareIncludes('projectsNotes.searchExactGeometry', projectsListDetailNotes, 'Projects list search shell/input/icon exact geometry/style state');
compareIncludes(
  'projectsNotes.officialChromeProjectsListGeometry',
  projectsListDetailNotes,
  'Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence',
);
compareIncludes(
  'projectsNotes.officialChromeProjectsGlobalNavigation',
  projectsListDetailNotes,
  'Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence',
);
compareIncludes('projectsNotes.officialChromeProjectsInteractionsEvidence', projectsListDetailNotes, '`official-live-projects-chrome-interactions-2026-06-23` Google Chrome official Projects sort/search/new-project/row-menu interaction DOM/network/layout shape');
compareIncludes('projectsNotes.officialChromeProjectsDetailEvidence', projectsListDetailNotes, 'Google Chrome official Project detail reload fan-out shape guards');
compareIncludes('projectsNotes.officialChromeProjectsDetailInteractionsEvidence', projectsListDetailNotes, 'Google Chrome official Project detail action menu/Edit details/Archive/Delete/Add files/Instructions non-mutating interaction shape guards');
compareIncludes('projectsNotes.officialChromeProjectsHeaderNameShape', projectsListDetailNotes, 'Chrome authenticated route/network/layout evidence safety guards plus exact app/browser header-name and query-key shape guards');
compareIncludes('projectsNotes.officialLiveProjectsDetailEffortMenuChrome', projectsListDetailNotes, 'Official Projects detail Effort submenu parity is covered by `official-live-projects-detail-effort-menu-chrome-2026-06-24`');
compareIncludes('projectsNotes.firstRowExactGeometry', projectsListDetailNotes, 'Projects first row card/title/meta/more-button exact geometry/style state');
compareIncludes('projectsNotes.modelButtonState', projectsListDetailNotes, 'Project model button before/hover/focus state');
compareIncludes('projectsNotes.modelVoiceMenuState', projectsListDetailNotes, 'model/voice menu structure and selected-state assertions');
compareIncludes(
  'projectsNotes.listEditDetailsProtocolReadback',
  projectsListDetailNotes,
  'Project list Edit details PUT request echo, response shape, permissions, detail/shortcut/list refresh readback',
);
compareIncludes('projectsNotes.accessManageButtonState', projectsListDetailNotes, 'Manage access button before/hover/focus state');
compareIncludes('projectsNotes.accessManageButtonExactGeometry', projectsListDetailNotes, 'Manage access button exact geometry/style state');
compareIncludes('projectsNotes.accessCloseButtonState', projectsListDetailNotes, 'Manage access Close before/hover/focus state');
compareIncludes(
  'projectsNotes.accessDialogFineGrain',
  projectsListDetailNotes,
  'side-panel member row, dialog section copy, member email/role readback, permission-chip geometry/color/style',
);
compareIncludes('projectsNotes.createCloseButtonState', projectsListDetailNotes, 'Create project Close before/hover/focus state');
compareIncludes('projectsNotes.createCloseButtonExactGeometry', projectsListDetailNotes, 'Create project Close exact geometry/style state');
compareIncludes('projectsNotes.createCancelButtonState', projectsListDetailNotes, 'Create project Cancel before/hover/focus state');
compareIncludes('projectsNotes.createCancelButtonExactGeometry', projectsListDetailNotes, 'Create project Cancel exact geometry/style state');
compareIncludes(
  'projectsNotes.detailEditInstructionsProtocolReadback',
  projectsListDetailNotes,
  'Project detail edit/instructions PUT request echo, response shape, permissions, prompt-template/list refresh readback',
);
compareIncludes('projectsNotes.createDialogNoCreateLifecycle', projectsListDetailNotes, 'create project dialog plus hit-point open/empty-submit/Close/dirty-Cancel/Escape no-create lifecycle');
compareIncludes('projectsNotes.createUiDeleteCleanup', projectsListDetailNotes, 'successful create POST/list/count refresh/UI-confirmed cleanup DELETE fan-out');
compareIncludes(
  'projectsNotes.sortMenuLifecycle',
  projectsListDetailNotes,
  'list sort menu hit-point open/Date created/Last updated restore lifecycle with projects_v2 query/pagination/order readback, list Edit details PUT/save/list-refresh protocol with derived mutation-key guard, Project detail Edit details PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, Project instructions PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards',
);
compareIncludes('projectsNotes.sortMenuHitTest', projectsListDetailNotes, 'hit-test/click-layer guards');
compareIncludes(
  'projectsNotes.rowActionHitTest',
  projectsListDetailNotes,
  'list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback plus list row Archive/Delete cancel dialogs with no destructive mutation plus hit-point mouse-event and hit-test/click-layer guards',
);
compareIncludes('projectsNotes.listRowStarDerivedMutationKeys', projectsListDetailNotes, 'official derived mutation-key/response roundtrip');
compareIncludes('projectsNotes.detailActionHitPointClicks', projectsListDetailNotes, 'detail action menu/edit details/project instructions/archive/delete hit-point click behavior');
compareIncludes('projectsNotes.accessHitPointClicks', projectsListDetailNotes, 'hit-point mouse-event open/reopen/Close clicks, Manage access button before/hover/focus state, disabled Invite no-mutation click evidence');
compareIncludes('projectsNotes.addContextHitPointToggles', projectsListDetailNotes, 'Research/Web search hit-point toggle clicks with raw/normalized checked-state evidence');
compareIncludes('projectsNotes.modelVoiceHitPointClicks', projectsListDetailNotes, 'project model More models/default-effort hit-point click behavior');
compareIncludes('projectsNotes.searchClearRestore', projectsListDetailNotes, 'search empty state plus Clear search restore lifecycle');
compareIncludes('projectsNotes.accessManagement', projectsListDetailNotes, 'Project detail Access/Manage access UI');
compareIncludes('projectsNotes.modelVoiceBrowserStateGuards', projectsListDetailNotes, 'model menu app_start model_selector_state/config binding, and voice/settings source plus browser-state and visual-metric guards');
compareIncludes('projectsNotes.customizeSkillsLifecycle', projectsListDetailNotes, 'Customize Skills lifecycle source/smoke guards');
compareIncludes('projectsNotes.customizePluginsLifecycle', projectsListDetailNotes, 'Customize Plugins lifecycle source/smoke guards');
compareIncludes('projectsNotes.customizeOverviewActions', projectsListDetailNotes, 'Customize overview action/Plugins Directory source/smoke guards');
compareIncludes('projectsNotes.customizeSidePanelPlugins', projectsListDetailNotes, 'Connectors/Skills side-panel Plugins Directory source/smoke guards');
compareIncludes('projectsNotes.skillsSubmenuNavigation', projectsListDetailNotes, 'Project Add context Skills submenu navigation source/smoke guards');
compareIncludes('projectsNotes.sidebarProjectsShortcuts', projectsListDetailNotes, 'Projects sidebar `All projects` shortcut source/smoke guards');
compareIncludes('projectsNotes.sidebarStarredShortcutRow', projectsListDetailNotes, 'non-empty starred project shortcut row from the official legacy starred projects endpoint');
compareIncludes('projectsNotes.githubSyncConfigOfficialKeys', projectsListDetailNotes, 'GitHub sync create/request/readback/official config-key/no-wire-field-leak evidence');
compareIncludes('projectsNotes.mcpresSyncConfig', projectsListDetailNotes, 'MCP resource sync config roundtrip/official config-key/no-wire-field-leak evidence');
compareIncludes('projectsNotes.slackGenericSync', projectsListDetailNotes, 'Slack generic sync source request/config/readback/no-wire-field-leak evidence');
compareIncludes('projectsNotes.syncDeleteManyOfficialKeys', projectsListDetailNotes, 'delete_many official request-key guard');
compareIncludes('projectsNotes.sourceLabelIcons', projectsListDetailNotes, 'official sync source label/icon guards');
compareIncludes('projectsNotes.persistedSseOrder', projectsListDetailNotes, 'persisted project chat completion request core fields/tool types/turn UUIDs/event-stream headers and SSE protocol order');
compareIncludes('projectsNotes.requestKeySingleSource', projectsListDetailNotes, 'Projects request-key single-source guards for project, sync, Directory connector/skill, and custom connector payloads');
compareIncludes('projectsNotes.directoryCardSourceInventory', projectsListDetailNotes, 'Directory card source inventory and single protocol catalog guards');
compareIncludes('projectsNotes.directoryInstalledFilter', projectsListDetailNotes, 'Directory Installed filter source/smoke guard');
compareIncludes('projectsNotes.docsCreateOfficialRequestKeys', projectsListDetailNotes, 'text docs creation/detail/delete roundtrip with official request-key guard');
compareIncludes('projectsNotes.screenshotKnowledgeDerivedRequestKeys', projectsListDetailNotes, 'official knowledge-key/derived request-key/response roundtrip');
compareIncludes('projectsNotes.projectConversationList', projectsListDetailNotes, 'temporary Project creation plus official project-scoped `/chat_conversations/:conversationId/completion` seeding');
compareIncludes('projectsNotes.customizeOverviewSmoke', projectsListDetailNotes, 'Customize overview action rows plus Plugins Directory openings from main/side Add/Browse plugin entrypoints');
compareIncludes('projectsNotes.customizeSidePanelPluginsSmoke', projectsListDetailNotes, 'Connectors/Skills side-panel Add/Browse plugin entrypoints');
compareIncludes('projectsNotes.customizeSkillsSmoke', projectsListDetailNotes, 'Customize Skills browser smoke renders `/customize/skills`');
compareIncludes('projectsNotes.projectDetailCustomConnectorSubmitSmoke', projectsListDetailNotes, 'project detail Add custom connector submit/list/bootstrap/cleanup flow with official remote-server request-key guard');
compareIncludes(
  'projectsNotes.screenshotKnowledgeRoundtrip',
  projectsListDetailNotes,
  '`POST /projects/:projectId/knowledge -> 201` official knowledge-key/derived request-key/response roundtrip',
);
compareIncludes('projectsNotes.projectListEditDetailsProtocol', projectsListDetailNotes, 'list Edit details PUT/save/list-refresh protocol');
compareIncludes('projectsNotes.projectDetailEditDetailsProtocol', projectsListDetailNotes, 'Project detail Edit details PUT/save/list-refresh protocol');
compareIncludes('projectsNotes.projectInstructionsSaveProtocol', projectsListDetailNotes, 'Project instructions PUT/save/list-refresh protocol');
compareIncludes('projectsNotes.viewportMatrix', projectsListDetailNotes, 'captures a Projects responsive viewport matrix for 1440x900, 1280x720, 900x1100, and 390x844');
compareIncludes('projectsNotes.viewportExactAnchors', projectsListDetailNotes, 'exact Projects viewport matrix layout anchors');
compareIncludes('projectsNotes.accessBundleGuard', projectsListDetailNotes, 'project detail access-bundle/state/UI permission source guards');
compareIncludes('projectsSmoke.viewportExactAnchors', smokeProjectsSource, 'exact Projects viewport matrix layout anchors');
compareIncludes('settingsSmoke.surfaceCurrentCount', settingsSmokeSource, settingsSurfaceCurrentText);
checkNoStaleVerifierCounts('settingsSmoke.surfaceNoStaleCounts', settingsSmokeSource, settingsSurfaceCount, /the current suite checks (\d+) DOM/g);
compareIncludes('settingsSmoke.visibleActionRowHitPoint', settingsSmokeSource, 'action receipt dialogs with visible action-row hit-point/raw-hit guards');
compareIncludes('settingsSmoke.hitPointCoordinates', settingsSmokeSource, 'all Settings hit-point coordinate visibility');
compareIncludes('settingsSmoke.searchEscapeClick', settingsSmokeSource, 'Settings search result/no-result/Enter-selection/Escape-clear behavior that keeps the dialog open plus real click-selection hit-point mouse-event behavior with hit-test/click-layer guards');
compareIncludes('settingsSmoke.customizeSearchSelection', settingsSmokeSource, 'Settings search selection into Customize Skills/Connectors/Plugins');
compareIncludes('settingsSmoke.customizeAddNavigation', settingsSmokeSource, 'Skills Add and Plugins Add navigation into standalone Customize surfaces');
compareIncludes('settingsSmoke.leftNavClickSequence', settingsSmokeSource, 'full Settings left-nav hit-point click sequence across the current official Settings group');
compareIncludes('settingsSmoke.navExactGeometry', settingsSmokeSource, 'exact Settings/Customize nav geometry/style state');
compareIncludes('settingsSmoke.customizeTriNav', settingsSmokeSource, 'Customize Skills/Connectors/Plugins entry navigation');
compareIncludes('settingsSmoke.searchExactGeometry', settingsSmokeSource, 'Settings search shell/input exact geometry/style state');
compareIncludes('settingsSmoke.dialogExactGeometry', settingsSmokeSource, 'Settings dialog/sidebar/close exact geometry/style state');
compareIncludes('settingsSmoke.activeSectionExactGeometry', settingsSmokeSource, 'Settings active content section exact geometry/style state');
compareIncludes('settingsSmoke.headingExactGeometry', settingsSmokeSource, 'Settings section heading exact geometry/style state');
compareIncludes('settingsSmoke.keyElementExactGeometry', settingsSmokeSource, 'Settings key element exact geometry/style state');
compareIncludes('settingsSmoke.leftNavState', settingsSmokeSource, 'left-nav before/hover/focus geometry/style state');
compareIncludes('settingsSmoke.closeLifecycleState', settingsSmokeSource, 'Settings Close lifecycle before/hover/focus state');
compareIncludes('settingsSmoke.actionReceiptDoneState', settingsSmokeSource, 'Settings action receipt Done before/hover/focus state');
compareIncludes('settingsSmoke.privacyExportDataExactGeometry', settingsSmokeSource, 'Privacy Export data button exact geometry/style state');
compareIncludes('settingsSmoke.privacySharedChatsExactGeometry', settingsSmokeSource, 'Privacy Shared chats button exact geometry/style state');
compareIncludes('settingsSmoke.privacyMemoryPreferencesExactGeometry', settingsSmokeSource, 'Privacy Memory preferences button exact geometry/style state');
compareIncludes('settingsSmoke.usageControlsExactGeometry', settingsSmokeSource, 'Usage help links/switch exact geometry/style state');
compareIncludes('settingsSmoke.accountActiveSessionsMoreExactGeometry', settingsSmokeSource, 'Account Active sessions More button exact geometry/style state');
compareIncludes('settingsSmoke.accountActiveSessionsTerminateLogOutMenuExactGeometry', settingsSmokeSource, 'Account Active sessions `Terminate`/`Log out` menu geometry/style state');
compareIncludes('settingsSmoke.classifySwitchState', settingsSmokeSource, 'Developer classify switch before/hover/focus state');
compareIncludes('settingsSmoke.classifySwitchExactGeometry', settingsSmokeSource, 'Developer classify switch exact geometry/style state');
compareIncludes('settingsSmoke.developerRowsHoverState', settingsSmokeSource, 'Developer Delete/Manage row hover state');
compareIncludes('settingsSmoke.developerRowsExactGeometry', settingsSmokeSource, 'Developer Delete/Manage row exact geometry/style state');
compareIncludes('settingsSmoke.developerCodeSelectState', settingsSmokeSource, 'Developer code select before/hover/focus visual state');
compareIncludes('settingsSmoke.developerCodeSelectExactGeometry', settingsSmokeSource, 'Developer code select exact geometry/style state');
compareIncludes('settingsSmoke.exactViewportAnchors', settingsSmokeSource, 'exact Settings viewport matrix layout anchors');
compareIncludes('settingsSmoke.actionReceiptDialogs', settingsSmokeSource, 'action receipt dialogs plus action-row, Done, Close, Privacy Export data, Privacy Memory preferences, Connectors Open navigation, and Developer classify switch hit-point mouse-event clicks with hit-test/click-layer guards for General, Account active-session, Privacy export/shared-chat/memory-navigation, Usage credits visual switch/help links, Capabilities, Connectors navigation, and Developer Delete/Manage/classify actions');
compareIncludes('settingsSmoke.uiMetadataGuards', settingsSmokeSource, 'UI navigation/search metadata official-key guards');
compareIncludes('settingsSmoke.navigationOrderGuards', settingsSmokeSource, 'exact navigation order guards');
compareIncludes('settingsSmoke.searchIndexGuards', settingsSmokeSource, 'Settings search index order/limit/keyboard guards');
compareIncludes('settingsSmoke.exactDto', settingsSmokeSource, 'exact Settings update/action DTOs');
compareIncludes('settingsSmoke.chromeExperienceShape', settingsSmokeSource, 'Claude in Chrome experience `experiences[]` plus `rules.placements` response-shape readback');
compareIncludes('settingsSmoke.officialLiveSettingsChromeAuthenticated', settingsSmokeSource, '`official-live-settings-chrome-authenticated-2026-06-23` Chrome authenticated Settings route/hash modal/network/layout shape');
compareIncludes('settingsSmoke.officialLiveSettingsCustomizeNavChrome', settingsSmokeSource, '`official-live-settings-customize-nav-chrome-2026-06-23` Chrome authenticated Settings Customize Skills/Connectors/Plugins click/hash/nav/network shape');
compareIncludes('settingsSmoke.officialLiveSettingsCapabilitiesMovedLinkChrome', settingsSmokeSource, '`official-live-settings-capabilities-moved-link-chrome-2026-06-23` Chrome authenticated Capabilities moved-link evidence proving no left-nav `Customize` button');
compareIncludes('settingsSmoke.officialLiveSettingsGlobalCustomizeChrome', settingsSmokeSource, '`official-live-settings-global-customize-chrome-2026-06-24` Chrome authenticated evidence proving the global sidebar `Customize`');
compareIncludes('settingsSmoke.officialSettingsBillingUsageSanitized', settingsSmokeSource, '`official-settings-billing-usage-sanitized-2026-06-24` safe derived Billing/Usage official action evidence');
compareIncludes('settingsNotes.surfaceCurrentCount', settingsVisualNotes, settingsSurfaceCurrentText);
checkNoStaleVerifierCounts('settingsNotes.surfaceNoStaleCounts', settingsVisualNotes, settingsSurfaceCount, /the current suite checks (\d+) DOM/g);
compareIncludes('settingsNotes.localScreenshotNotOfficial', settingsVisualNotes, '`screenshot.png` is local localhost-controlled Settings smoke evidence captured at `/new#settings/general`; it is not an official `claude.ai` screenshot.');
compareIncludes('settingsNotes.visibleActionRowHitPoint', settingsVisualNotes, 'action receipt dialogs with visible action-row hit-point/raw-hit guards');
compareIncludes('settingsNotes.hitPointCoordinates', settingsVisualNotes, 'all Settings hit-point coordinate visibility');
compareIncludes('settingsNotes.searchEscapeClick', settingsVisualNotes, 'Settings search result/no-result/Enter-selection/Escape-clear behavior that keeps the dialog open plus real click-selection hit-point mouse-event behavior with hit-test/click-layer guards');
compareIncludes('settingsNotes.customizeSearchSelection', settingsVisualNotes, 'Settings search selection into Customize Skills/Connectors/Plugins');
compareIncludes('settingsNotes.customizeAddNavigation', settingsVisualNotes, 'Skills Add and Plugins Add navigation into standalone Customize surfaces');
compareIncludes('settingsNotes.leftNavClickSequence', settingsVisualNotes, 'full Settings left-nav hit-point click sequence across the current official Settings group');
compareIncludes('settingsNotes.navExactGeometry', settingsVisualNotes, 'exact Settings/Customize nav geometry/style state');
compareIncludes('settingsNotes.customizeTriNav', settingsVisualNotes, 'Customize Skills/Connectors/Plugins entry navigation');
compareIncludes('settingsNotes.searchExactGeometry', settingsVisualNotes, 'Settings search shell/input exact geometry/style state');
compareIncludes('settingsNotes.dialogExactGeometry', settingsVisualNotes, 'Settings dialog/sidebar/close exact geometry/style state');
compareIncludes('settingsNotes.activeSectionExactGeometry', settingsVisualNotes, 'Settings active content section exact geometry/style state');
compareIncludes('settingsNotes.headingExactGeometry', settingsVisualNotes, 'Settings section heading exact geometry/style state');
compareIncludes('settingsNotes.keyElementExactGeometry', settingsVisualNotes, 'Settings key element exact geometry/style state');
compareIncludes('settingsNotes.leftNavState', settingsVisualNotes, 'left-nav before/hover/focus geometry/style state');
compareIncludes('settingsNotes.closeLifecycleState', settingsVisualNotes, 'Settings Close lifecycle before/hover/focus state');
compareIncludes('settingsNotes.actionReceiptDoneState', settingsVisualNotes, 'Settings action receipt Done before/hover/focus state');
compareIncludes('settingsNotes.privacyExportDataExactGeometry', settingsVisualNotes, 'Privacy Export data button exact geometry/style state');
compareIncludes('settingsNotes.privacySharedChatsExactGeometry', settingsVisualNotes, 'Privacy Shared chats button exact geometry/style state');
compareIncludes('settingsNotes.privacyMemoryPreferencesExactGeometry', settingsVisualNotes, 'Privacy Memory preferences button exact geometry/style state');
compareIncludes('settingsNotes.usageControlsExactGeometry', settingsVisualNotes, 'Usage help links/switch exact geometry/style state');
compareIncludes('settingsNotes.accountActiveSessionsMoreExactGeometry', settingsVisualNotes, 'Account Active sessions More button exact geometry/style state');
compareIncludes('settingsNotes.accountActiveSessionsTerminateLogOutMenuExactGeometry', settingsVisualNotes, 'Account Active sessions `Terminate`/`Log out` menu geometry/style state');
compareIncludes('settingsNotes.classifySwitchState', settingsVisualNotes, 'Developer classify switch before/hover/focus state');
compareIncludes('settingsNotes.classifySwitchExactGeometry', settingsVisualNotes, 'Developer classify switch exact geometry/style state');
compareIncludes('settingsNotes.developerRowsHoverState', settingsVisualNotes, 'Developer Delete/Manage row hover state');
compareIncludes('settingsNotes.developerRowsExactGeometry', settingsVisualNotes, 'Developer Delete/Manage row exact geometry/style state');
compareIncludes('settingsNotes.developerCodeSelectState', settingsVisualNotes, 'Developer code select before/hover/focus visual state');
compareIncludes('settingsNotes.developerCodeSelectExactGeometry', settingsVisualNotes, 'Developer code select exact geometry/style state');
compareIncludes('settingsNotes.officialSettingsBillingUsageSanitized', settingsVisualNotes, '`official-settings-billing-usage-sanitized-2026-06-24` safe derived Billing/Usage official action evidence');
compareIncludes('settingsNotes.exactViewportAnchors', settingsVisualNotes, 'exact Settings viewport matrix layout anchors');
compareIncludes('settingsNotes.actionReceiptDialogs', settingsVisualNotes, 'action receipt dialogs plus action-row, Done, Close, Privacy Export data, Privacy Memory preferences, Connectors Open navigation, and Developer classify switch hit-point mouse-event clicks with hit-test/click-layer guards for General, Account active-session, Privacy export/shared-chat/memory-navigation, Usage credits visual switch/help links, Capabilities, Connectors navigation, and Developer Delete/Manage/classify actions');
compareIncludes('settingsNotes.uiMetadataGuards', settingsVisualNotes, 'UI navigation/search metadata official-key guards');
compareIncludes('settingsNotes.navigationOrderGuards', settingsVisualNotes, 'exact navigation order guards');
compareIncludes('settingsNotes.searchIndexGuards', settingsVisualNotes, 'Settings search index order/limit/keyboard guards');
compareIncludes('settingsNotes.chromeExperienceShape', settingsVisualNotes, 'Claude in Chrome experience `experiences[]` plus `rules.placements` response-shape readback');
compareIncludes('settingsNotes.officialLiveSettingsChromeAuthenticated', settingsVisualNotes, '`official-live-settings-chrome-authenticated-2026-06-23` Chrome authenticated Settings route/hash modal/network/layout shape');
compareIncludes('settingsNotes.officialLiveSettingsCustomizeNavChrome', settingsVisualNotes, '`official-live-settings-customize-nav-chrome-2026-06-23` Chrome authenticated Settings Customize Skills/Connectors/Plugins click/hash/nav/network shape');
compareIncludes('settingsNotes.officialLiveSettingsCapabilitiesMovedLinkChrome', settingsVisualNotes, '`official-live-settings-capabilities-moved-link-chrome-2026-06-23` Chrome authenticated Capabilities moved-link evidence proving no left-nav `Customize` button');
compareIncludes('settingsNotes.officialLiveSettingsGlobalCustomizeChrome', settingsVisualNotes, '`official-live-settings-global-customize-chrome-2026-06-24` Chrome authenticated evidence proving the global sidebar `Customize`');
compareIncludes(
  'coverageMatrix.chatToolSurface',
  coverageMatrix,
  'tool-card DOM state, responsive transcript/message width matrix, and official Chrome web_search tool completion request/SSE/fan-out shape evidence',
);
compareIncludes('coverageMatrix.chatArtifactSurface', coverageMatrix, 'artifact-card DOM state, and responsive transcript/message width matrix');
compareIncludes('coverageMatrix.chatChoiceSurface', coverageMatrix, 'choice-card DOM state, and responsive transcript/message width matrix');
compareIncludes(
  'coverageMatrix.chatMarkdownSurface',
  coverageMatrix,
  'Mermaid/code/table DOM states, responsive transcript/message width matrix, and official Chrome follow-up completion request/SSE/DOM/layout shape evidence',
);
compareIncludes(
  'coverageMatrix.chatMarkdownOfficialEvidence',
  coverageMatrix,
  'official-live-chat-mermaid-code-table-chrome-2026-06-23',
);
compareIncludes(
  'readme.chatMermaidOfficialShape',
  readme,
  'Complex Markdown rendering is pinned by `official-live-chat-mermaid-code-table-chrome-2026-06-23`',
);
compareIncludes('coverageMatrix.chatStopSurface', coverageMatrix, 'stop/limit DOM states, and responsive transcript/message width matrix');
compareIncludes('coverageMatrix.chatErrorSurface', coverageMatrix, 'error/limit DOM states, and responsive transcript/message width matrix');
compareIncludes('coverageMatrix.settingsSelectedModelReadback', coverageMatrix, 'selected_model rejection plus model/effort update and app_start account/settings selector readback');
compareIncludes('coverageMatrix.settingsLeftNavClickSequence', coverageMatrix, 'full Settings left-nav hit-point click sequence across the current official Settings group');
compareIncludes('coverageMatrix.settingsNavExactGeometry', coverageMatrix, 'exact Settings/Customize nav geometry/style state');
compareIncludes('coverageMatrix.settingsSearchExactGeometry', coverageMatrix, 'Settings search shell/input exact geometry/style state');
compareIncludes('coverageMatrix.settingsCustomizeSearchNoResults', coverageMatrix, '`Customize` query no-results behavior and source-level Settings search token exclusion');
compareIncludes('coverageMatrix.settingsDialogExactGeometry', coverageMatrix, 'Settings dialog/sidebar/close exact geometry/style state');
compareIncludes('coverageMatrix.settingsActiveSectionExactGeometry', coverageMatrix, 'Settings active content section exact geometry/style state');
compareIncludes('coverageMatrix.settingsHeadingExactGeometry', coverageMatrix, 'Settings section heading exact geometry/style state');
compareIncludes('coverageMatrix.settingsKeyElementExactGeometry', coverageMatrix, 'Settings key element exact geometry/style state');
compareIncludes('coverageMatrix.settingsLeftNavState', coverageMatrix, 'left-nav before/hover/focus geometry/style state');
compareIncludes('coverageMatrix.settingsCloseLifecycleState', coverageMatrix, 'Settings Close lifecycle before/hover/focus state');
compareIncludes('coverageMatrix.settingsActionReceiptDoneState', coverageMatrix, 'Settings action receipt Done before/hover/focus state');
compareIncludes('coverageMatrix.settingsPrivacyExportDataExactGeometry', coverageMatrix, 'Privacy Export data button exact geometry/style state');
compareIncludes('coverageMatrix.settingsPrivacySharedChatsExactGeometry', coverageMatrix, 'Privacy Shared chats button exact geometry/style state');
compareIncludes('coverageMatrix.settingsPrivacyMemoryPreferencesExactGeometry', coverageMatrix, 'Privacy Memory preferences button exact geometry/style state');
compareIncludes('coverageMatrix.settingsUsageControlsExactGeometry', coverageMatrix, 'Usage help links/switch exact geometry/style state');
compareIncludes('coverageMatrix.settingsAccountActiveSessionsMoreExactGeometry', coverageMatrix, 'Account Active sessions More button exact geometry/style state');
compareIncludes('coverageMatrix.settingsAccountActiveSessionsTerminateLogOutMenuExactGeometry', coverageMatrix, 'Account Active sessions `Terminate`/`Log out` menu geometry/style state');
compareIncludes('coverageMatrix.settingsClassifySwitchState', coverageMatrix, 'Developer classify switch before/hover/focus state');
compareIncludes('coverageMatrix.settingsClassifySwitchExactGeometry', coverageMatrix, 'Developer classify switch exact geometry/style state');
compareIncludes('coverageMatrix.settingsDeveloperRowsHoverState', coverageMatrix, 'Developer Delete/Manage row hover state');
compareIncludes('coverageMatrix.settingsDeveloperRowsExactGeometry', coverageMatrix, 'Developer Delete/Manage row exact geometry/style state');
compareIncludes('coverageMatrix.settingsDeveloperCodeSelectState', coverageMatrix, 'Developer code select before/hover/focus visual state');
compareIncludes('coverageMatrix.settingsDeveloperCodeSelectExactGeometry', coverageMatrix, 'Developer code select exact geometry/style state');
compareIncludes('coverageMatrix.settingsExactViewportAnchors', coverageMatrix, 'exact Settings viewport matrix layout anchors');
compareIncludes('coverageMatrix.codeRouteOfficialShape', coverageMatrix, 'official-live-code-chrome-authenticated-2026-06-23');
compareIncludes('coverageMatrix.codeRouteOfficialEndpoints', coverageMatrix, 'GET /api/github/organizations/:uuid/github/:owner/:repo/branches');
compareIncludes('coverageMatrix.codeRouteLocalScreenshotBoundary', coverageMatrix, 'localhost screenshots remain local-only evidence');
compareIncludes('readme.codeRouteOfficialShape', readme, '`official-live-code-chrome-authenticated-2026-06-23` is mapped as safe official `/code` route-shell shape evidence');
compareIncludes('readme.codeRouteOfficialEndpoints', readme, 'GET /api/github/organizations/:uuid/github/:owner/:repo/branches');
compareIncludes('readme.codeRouteLocalScreenshotBoundary', readme, 'without treating local localhost screenshots as official evidence');
compareIncludes('coverageMatrixVerifier.codeRouteEvidenceMap', coverageMatrixVerifierSource, "'code-route': ['official-live-code-chrome-authenticated-2026-06-23']");
compareIncludes('coverageMatrix.projectsNewProjectButtonState', coverageMatrix, 'Projects New project button before/hover/focus state');
compareIncludes('coverageMatrix.projectsNewProjectButtonExactGeometry', coverageMatrix, 'Projects New project button exact geometry/style state');
compareIncludes('coverageMatrix.projectsSortButtonState', coverageMatrix, 'Projects Sort button before/hover/focus state');
compareIncludes('coverageMatrix.projectsSortButtonExactGeometry', coverageMatrix, 'Projects Sort button exact geometry/style state');
compareIncludes('coverageMatrix.projectsSearchExactGeometry', coverageMatrix, 'Projects list search shell/input/icon exact geometry/style state');
compareIncludes('coverageMatrix.projectsFirstRowExactGeometry', coverageMatrix, 'Projects first row card/title/meta/more-button exact geometry/style state');
compareIncludes('coverageMatrix.projectModelButtonState', coverageMatrix, 'Project model button before/hover/focus state');
compareIncludes('coverageMatrix.projectModelVoiceMenuState', coverageMatrix, 'model/voice menu structure and selected-state assertions');
compareIncludes('coverageMatrix.projectsAccessCloseButtonState', coverageMatrix, 'Manage access Close before/hover/focus state');
compareIncludes('coverageMatrix.projectsAccessManageButtonState', coverageMatrix, 'Manage access button before/hover/focus state');
compareIncludes('coverageMatrix.projectsAccessManageButtonExactGeometry', coverageMatrix, 'Manage access button exact geometry/style state');
compareIncludes('coverageMatrix.projectsCreateCloseButtonState', coverageMatrix, 'Create project Close before/hover/focus state');
compareIncludes('coverageMatrix.projectsCreateCloseButtonExactGeometry', coverageMatrix, 'Create project Close exact geometry/style state');
compareIncludes('coverageMatrix.projectsCreateCancelButtonState', coverageMatrix, 'Create project Cancel before/hover/focus state');
compareIncludes('coverageMatrix.projectsCreateCancelButtonExactGeometry', coverageMatrix, 'Create project Cancel exact geometry/style state');
compareIncludes('coverageMatrix.settingsCapabilitiesReadback', coverageMatrix, 'Claude Code user_settings readback, app_start feature/account readback');
compareIncludes('coverageMatrix.projectConversationList', coverageMatrix, 'non-empty Project chat-list smoke through official project-scoped completion');
compareIncludes(
  'coverageMatrix.projectSyncTriggerBody',
  coverageMatrix,
  'Projects detail sync trigger coverage pins the official `{ projectUuid }` `POST /projects/:projectId/sync` request body',
);
compareIncludes('coverageMatrix.artifactsRoute', coverageMatrix, '| artifacts-route | Artifacts route |');
compareIncludes('coverageMatrix.artifactsRouteLifecycle', coverageMatrix, 'List/create/detail/update/download/version routes');
compareIncludes('coverageMatrix.artifactsRouteValidationRepeat', coverageMatrix, 'unsupported create/update/download-bundle field plus malformed-body 400 validation evidence');
compareIncludes('coverageMatrix.attachment', coverageMatrix, '| chat-attachment | File attachment |');
compareIncludes('coverageMatrix.attachmentDom', coverageMatrix, 'composer chip name/size/remove state');
compareIncludes('coverageMatrix.attachmentLayout', coverageMatrix, 'responsive composer-chip/transcript-card width matrix');
compareIncludes('coverageMatrix.attachmentCompletionBody', coverageMatrix, 'completion body attachment fields');
compareIncludes('coverageMatrix.attachmentValidation', coverageMatrix, 'unsupported create field/missing name/malformed contentText 400 validation evidence');
compareIncludes('coverageMatrix.authEntry', coverageMatrix, '| auth-entry | Auth entry and anonymous boundary |');
compareIncludes('coverageMatrix.authEntryCredentialBoundary', coverageMatrix, 'no credential/session persistence');
compareIncludes('coverageMatrix.authEntryLayout', coverageMatrix, 'responsive login card width matrix');
compareIncludes('coverageMatrix.authEntryControlStates', coverageMatrix, 'Google/email/SSO hover/focus/invalid control states');
compareIncludes('coverageMatrix.anonymousQna', coverageMatrix, '| anonymous-qna | Anonymous Q&A |');
compareIncludes('coverageMatrix.anonymousQnaVisualMatrix', coverageMatrix, 'incognito heading/chat-input/model/send/exit controls, post-stream transcript messages, Exit incognito click-through to `/new`, control states, and a responsive incognito viewport matrix');
compareIncludes('coverageMatrix.anonymousQnaTemporaryBoundary', coverageMatrix, 'temporary detail `200` readback');
compareIncludes('coverageMatrix.anonymousQnaOrdinaryListBoundary', coverageMatrix, 'ordinary starred/unstarred `chat_conversations_v2` list probes that exclude the temporary conversation');
compareIncludes('coverageMatrix.sharing', coverageMatrix, '| sharing | Shared chats |');
compareIncludes('coverageMatrix.sharingReadBoundary', coverageMatrix, 'without a revoked-detail summary fallback');
compareIncludes('coverageMatrix.connectorsSkills', coverageMatrix, '| connectors-skills | Connectors and skills |');
compareIncludes(
  'coverageMatrix.connectorsSkillsOfficialLifecycle',
  coverageMatrix,
  'connector/skill/plugin list/create/update lifecycle with official request-key guards, response envelopes, and readback',
);
compareExcludes('coverageMatrix.connectorsSkillsNoMockContracts', coverageMatrix, 'list/create/update mock contracts');
compareIncludes('coverageMatrix.connectorsSkillsDom', coverageMatrix, 'Customize tabs, connector/skill search and add/create controls');
compareIncludes('coverageMatrix.connectorsSkillsLayout', coverageMatrix, 'responsive list/detail panel width matrix');
compareIncludes('settingsNotes.exactDto', settingsVisualNotes, 'exact Settings update/action DTOs');
compareIncludes('settingsNotes.viewportMatrix', settingsVisualNotes, 'responsive viewport matrix for 1440x900, 1280x720, 900x1100, and 390x844');
compareIncludes('settingsNotes.networkFanout', settingsVisualNotes, 'per-section Settings network fan-out');
compareIncludes('artifactRouteNotes.createStatus', artifactRouteNotes, 'Create status: 201');
compareIncludes('artifactRouteNotes.updateStatus', artifactRouteNotes, 'Update status: 200');
compareIncludes('artifactRouteNotes.versionCount', artifactRouteNotes, 'Version count: 2');
compareIncludes('artifactRouteNotes.deleteStatus', artifactRouteNotes, 'Delete status: 200');
compareIncludes('artifactRouteNotes.validationStatuses', artifactRouteNotes, 'Validation statuses: unsupported create field 400, empty update 400, malformed archived 400, malformed download-bundle 400, unsupported download-bundle field 400.');
compareIncludes('artifactRouteNotes.noCredentialPersistence', artifactRouteNotes, 'Credential values: not persisted.');
compareIncludes('attachmentNotes.completionStatus', attachmentNotes, 'Completion status: 200');
compareIncludes('attachmentNotes.attachmentId', attachmentNotes, 'Attachment id: file-');
compareIncludes('attachmentNotes.validationStatuses', attachmentNotes, 'Validation statuses: 400, 400, 400 for unsupported create field, missing name, and malformed contentText.');
compareIncludes('attachmentNotes.noCredentialPersistence', attachmentNotes, 'Credential values: not persisted.');
compareIncludes('attachmentNotes.controlledContent', attachmentNotes, 'Attachment content is controlled local text evidence.');
compareIncludes('authEntryNotes.emailStatus', authEntryNotes, 'Email auth start status: 202');
compareIncludes('authEntryNotes.googleStatus', authEntryNotes, 'Google auth start status: 202');
compareIncludes('authEntryNotes.ssoStatus', authEntryNotes, 'SSO auth start status: 202');
compareIncludes('authEntryNotes.malformedEmailStatus', authEntryNotes, 'Malformed email status: 400');
compareIncludes('authEntryNotes.unsupportedFieldStatus', authEntryNotes, 'Unsupported field status: 400');
compareIncludes('authEntryNotes.noCredentialPersistence', authEntryNotes, 'Credential values: not persisted.');
compareIncludes('anonymousQnaNotes.completionStatus', anonymousQnaNotes, 'Browser completion status: 200');
compareIncludes('anonymousQnaNotes.detailProbe200', anonymousQnaNotes, 'Direct detail probe status after stream: 200');
compareIncludes('anonymousQnaNotes.ordinaryListProbeStatuses', anonymousQnaNotes, 'Ordinary chat list probe statuses after stream: 200, 200');
compareIncludes('anonymousQnaNotes.ordinaryListBoundary', anonymousQnaNotes, 'ordinary starred/unstarred `chat_conversations_v2` list probes do not include the temporary conversation');
compareIncludes('anonymousQnaNotes.visualMatrix', anonymousQnaNotes, 'DOM/layout evidence keeps incognito heading, chat input aria/placeholder, model/send/exit controls, post-stream transcript messages, Exit incognito click-through to `/new`, control states, and a responsive incognito viewport matrix');
compareIncludes('anonymousQnaNotes.temporaryRequest', anonymousQnaNotes, '`create_conversation_params.is_temporary=true`, no project UUID, `tool_search_mode=auto`, and `enabled_imagine=true`');
compareIncludes('anonymousQnaNotes.noCredentialPersistence', anonymousQnaNotes, 'Credential values: not persisted.');
compareIncludes('anonymousQnaNotes.profileCleanup', anonymousQnaNotes, 'Browser profile/session storage: temporary profile removed after capture and not persisted.');
compareIncludes('officialLiveIncognitoNotes.route', officialLiveIncognitoNotes, 'official temporary chat entry observed here is `/new?incognito=`');
compareIncludes('officialLiveIncognitoNotes.ask404', officialLiveIncognitoNotes, 'Official `/ask` in this logged-in Chrome session returned the Claude 404 page');
compareIncludes('officialLiveIncognitoNotes.temporaryParams', officialLiveIncognitoNotes, '`tool_search_mode=auto`, `enabled_imagine=true`');
compareIncludes('officialLiveIncognitoNotes.conversationListRefresh', officialLiveIncognitoNotes, 'post-send ordinary list refresh to `chat_conversations_v2?limit=30&consistency=eventual&starred=true`');
compareIncludes('officialLiveIncognitoNotes.localMirrorsIncognito', officialLiveIncognitoNotes, 'the local guarded boundary now mirrors this through `/new?incognito=` while keeping `/ask` as the 404 route');
compareIncludes('officialLiveIncognitoNotes.noRawPersistence', officialLiveIncognitoNotes, 'raw prompt text, raw assistant text, raw title text');
compareIncludes('officialLiveIncognitoFollowupNotes.route', officialLiveIncognitoFollowupNotes, 'Official Google Chrome logged-in `claude.ai` incognito follow-up capture');
compareIncludes('officialLiveIncognitoFollowupNotes.requestShape', officialLiveIncognitoFollowupNotes, 'used `parent_message_uuid`, did not include `create_conversation_params`');
compareIncludes('officialLiveIncognitoFollowupNotes.streamShape', officialLiveIncognitoFollowupNotes, 'started with `message_start` and did not include `conversation_ready`');
compareIncludes('officialLiveIncognitoFollowupNotes.lifecycle', officialLiveIncognitoFollowupNotes, 'uses create-params only on the first turn');
compareIncludes('officialLiveIncognitoFollowupNotes.noRawPersistence', officialLiveIncognitoFollowupNotes, 'raw prompt text, raw assistant text, raw title text');
compareIncludes('sharingNotes.shareStatus', sharingNotes, 'Share create status: 201');
compareIncludes('sharingNotes.revokeStatus', sharingNotes, 'Share revoke status: 200');
compareIncludes('sharingNotes.publicAfterRevokeStatus', sharingNotes, 'Public route after revoke status: 410');
compareIncludes('sharingNotes.noSummaryFallback', sharingNotes, 'does not add a summary request after a revoked detail response');
compareIncludes('sharingNotes.noCredentialPersistence', sharingNotes, 'Credential values: not persisted.');
compareIncludes('evidenceStructure.settingsRequestShapes', evidenceStructureSource, 'checkSettingsRequestShapes');
compareIncludes('evidenceStructure.settingsActionKnownProtocolIds', evidenceStructureSource, 'knownProtocolAction');

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  sources: {
    packageJson: relativePath(packageJsonPath),
    readme: relativePath(readmePath),
    coverageMatrix: relativePath(coverageMatrixPath),
    actionEvidenceSchema: relativePath(actionEvidenceSchemaPath),
    createActionEvidenceSource: relativePath(createActionEvidenceSourcePath),
    projectsCaptureSource: relativePath(projectsCaptureSourcePath),
    chatSmokeSource: relativePath(chatSmokeSourcePath),
    smokeProjectsSource: relativePath(smokeProjectsSourcePath),
    apiContractsSource: relativePath(apiContractsSourcePath),
    protocolRequestHelpersSource: relativePath(protocolRequestHelpersSourcePath),
    protocolPackageSource: relativePath(protocolPackageSourcePath),
    projectsProtocolSource: relativePath(projectsProtocolSourcePath),
    projectsVisualSource: relativePath(projectsVisualSourcePath),
    chatSurfaceSource: relativePath(chatSurfaceSourcePath),
    customizeSurfaceSource: relativePath(customizeSurfaceSourcePath),
    settingsSurfaceSource: relativePath(settingsSurfaceSourcePath),
    sidebarSurfaceSource: relativePath(sidebarSurfaceSourcePath),
    coverageMatrixVerifierSource: relativePath(coverageMatrixVerifierSourcePath),
    evidenceStructureSource: relativePath(evidenceStructureSourcePath),
    evidenceSafetySource: relativePath(evidenceSafetySourcePath),
    officialLiveShapeSource: relativePath(officialLiveShapeSourcePath),
    officialLiveShapeWriterVerifier: relativePath(officialLiveShapeWriterVerifierPath),
    protocolRequestKeysSource: relativePath(protocolRequestKeysSourcePath),
    captureArtifactRouteSource: relativePath(captureArtifactRouteSourcePath),
    captureAttachmentSource: relativePath(captureAttachmentSourcePath),
    captureConnectorsSkillsSource: relativePath(captureConnectorsSkillsSourcePath),
    captureAuthEntrySource: relativePath(captureAuthEntrySourcePath),
    captureAnonymousQnaSource: relativePath(captureAnonymousQnaSourcePath),
    captureSharingSource: relativePath(captureSharingSourcePath),
    chatBackendSource: relativePath(chatBackendSourcePath),
    settingsSmokeSource: relativePath(settingsSmokeSourcePath),
    captureSettingsGeneralAccountSource: relativePath(captureSettingsGeneralAccountSourcePath),
    captureSettingsPrivacySource: relativePath(captureSettingsPrivacySourcePath),
    captureSettingsBillingUsageSource: relativePath(captureSettingsBillingUsageSourcePath),
    captureSettingsCapabilitiesDeveloperSource: relativePath(captureSettingsCapabilitiesDeveloperSourcePath),
    projectsListDetailNotes: relativePath(projectsListDetailNotesPath),
    chatBrowserSmokeNotes: relativePath(chatBrowserSmokeNotesPath),
    customizeSurfaceNotes: relativePath(customizeSurfaceNotesPath),
    settingsVisualNotes: relativePath(settingsVisualNotesPath),
    artifactRouteNotes: relativePath(artifactRouteNotesPath),
    attachmentNotes: relativePath(attachmentNotesPath),
    authEntryNotes: relativePath(authEntryNotesPath),
    anonymousQnaNotes: relativePath(anonymousQnaNotesPath),
    sharingNotes: relativePath(sharingNotesPath),
    officialLiveSettingsNotes: relativePath(officialLiveSettingsNotesPath),
    officialChromeProjectsScreenshotProvenance: relativePath(officialChromeProjectsScreenshotProvenancePath),
  },
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function runJsonVerifier(filePath) {
  const { stdout } = await execFileAsync('node', [filePath], {
    cwd: workspace,
    maxBuffer: 1024 * 1024 * 80,
  });
  return JSON.parse(stdout);
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: Object.is(actual, expected), expected, actual });
}

function compareIncludes(name, actual, expected) {
  checks.push({ name, ok: String(actual).includes(expected), expected, actual: String(actual).includes(expected) });
}

function compareExcludes(name, actual, forbidden) {
  checks.push({ name, ok: !String(actual).includes(forbidden), forbidden, actual: String(actual).includes(forbidden) });
}

function compareCommandSequence(name, actual, expectedStages) {
  const actualStages = String(actual)
    .split('&&')
    .map((stage) => stage.trim())
    .filter(Boolean);
  let lastIndex = -1;
  const missing = [];

  for (const expectedStage of expectedStages) {
    const nextIndex = actualStages.findIndex((stage, index) => index > lastIndex && stage === expectedStage);
    if (nextIndex === -1) {
      missing.push(expectedStage);
      continue;
    }
    lastIndex = nextIndex;
  }

  checks.push({
    name,
    ok: missing.length === 0,
    expected: expectedStages,
    actual: actualStages,
    missing,
  });
}

function checkNoStaleProjectProtocolCounts(name, text) {
  const staleMatches = [...String(text).matchAll(/(?:the current suite checks|currently checks) (\d+) assertions/g)]
    .map((match) => Number(match[1]))
    .filter((count) => count !== projectsProtocolCount);
  checks.push({
    name,
    ok: staleMatches.length === 0,
    expected: `only Projects protocol count ${projectsProtocolCount}`,
    actual: staleMatches,
  });
}

function checkNoStaleVerifierCounts(name, text, expectedCount, pattern) {
  const staleMatches = [...String(text).matchAll(pattern)]
    .map((match) => Number(match[1]))
    .filter((count) => count !== expectedCount);
  checks.push({
    name,
    ok: staleMatches.length === 0,
    expected: `only verifier count ${expectedCount}`,
    actual: staleMatches,
  });
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}




