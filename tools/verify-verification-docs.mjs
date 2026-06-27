#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const paths = {
  packageJson: 'package.json',
  verificationGuide: '.docs/verification.md',
  docsIndex: '.docs/README.md',
  coverageMatrix: 'projects/claude-protocol/protocol-captures/COVERAGE_MATRIX.md',
  actionEvidenceSchema: 'projects/claude-protocol/protocol-captures/ACTION_EVIDENCE_SCHEMA.md',
  releaseWorkflow: '.github/workflows/release-gate.yml',
  chatSurfaceVerifier: 'tools/verify-chat-surface-parity.mjs',
  customizeSurfaceVerifier: 'tools/verify-customize-surface-parity.mjs',
  debtMarkersVerifier: 'tools/verify-debt-markers.mjs',
  projectsProtocolVerifier: 'tools/verify-projects-protocol-parity.mjs',
  settingsSurfaceVerifier: 'tools/verify-settings-surface-parity.mjs',
  evidenceSafetyVerifier: 'tools/verify-evidence-safety.mjs',
  evidenceStructureVerifier: 'tools/verify-evidence-structure.mjs',
  runtimeReliabilityVerifier: 'tools/verify-runtime-reliability.mjs',
  officialShapeWriter: 'tools/create-official-live-shape-evidence.mjs',
};

const files = Object.fromEntries(
  await Promise.all(
    Object.entries(paths).map(async ([key, relativePath]) => [
      key,
      await readFile(path.join(workspace, relativePath), 'utf8'),
    ]),
  ),
);
const packageJson = JSON.parse(files.packageJson);
const scriptSequenceAliases = {
  build: 'build',
  'build:packages': 'build-packages',
  typecheck: 'typecheck',
  'typecheck:all': 'typecheck-all',
  verify: 'verify',
  'verify:built': 'verify-built',
  'verify:full': 'verify-full',
  'verify:a11y-keyboard': 'a11y-keyboard',
  'verify:a11y-keyboard:built': 'a11y-keyboard-built',
  'verify:docs-dx': 'docs-dx',
  'verify:package-boundary': 'package-boundary',
  'verify:package-boundary:built': 'package-boundary-built',
};

checkPackageScripts();
checkGateSequences();
checkVerificationGuide();
checkCiWorkflow();
checkEvidenceSources();
checkVerifierOwnership();

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  sources: paths,
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

function checkPackageScripts() {
  compareEquals('package.packageManager', 'pnpm@10.18.3', packageJson.packageManager);
  compareEquals('package.build.runner', 'node tools/run-gate.mjs build', packageJson.scripts?.build);
  compareEquals('package.buildPackages.runner', 'node tools/run-gate.mjs build-packages', packageJson.scripts?.['build:packages']);
  compareEquals('package.releaseGate.runner', 'node tools/run-gate.mjs release', packageJson.scripts?.['release:gate']);
  compareEquals('package.typecheck.runner', 'node tools/run-gate.mjs typecheck', packageJson.scripts?.typecheck);
  compareEquals('package.typecheckAll.runner', 'node tools/run-gate.mjs typecheck-all', packageJson.scripts?.['typecheck:all']);
  compareEquals('package.verify.runner', 'node tools/run-gate.mjs verify', packageJson.scripts?.verify);
  compareEquals('package.verifyBuilt.runner', 'node tools/run-gate.mjs verify-built', packageJson.scripts?.['verify:built']);
  compareEquals('package.verifyFull.runner', 'node tools/run-gate.mjs verify-full', packageJson.scripts?.['verify:full']);
  compareEquals('package.verifyDebtMarkers.command', 'node tools/verify-debt-markers.mjs', packageJson.scripts?.['verify:debt-markers']);
  compareEquals('package.verifyDocsDx.runner', 'node tools/run-gate.mjs docs-dx', packageJson.scripts?.['verify:docs-dx']);
  compareEquals('package.verifyDocsApiParity.command', 'node tools/verify-docs-api-parity.mjs', packageJson.scripts?.['verify:docs-api-parity']);
  compareEquals('package.verifyUiUnit.command', 'node tools/verify-ui-unit.mjs', packageJson.scripts?.['verify:ui-unit']);
  compareEquals('package.verifyUiStories.command', 'node tools/verify-ui-stories.mjs', packageJson.scripts?.['verify:ui-stories']);
  compareEquals('package.verifyUiStorybookBuild.command', 'pnpm --filter @maya/assistant-ui storybook:build', packageJson.scripts?.['verify:ui-storybook-build']);
  compareEquals('package.verifyUiTokenPlatform.command', 'node tools/verify-ui-token-platform.mjs', packageJson.scripts?.['verify:ui-token-platform']);
  compareEquals('package.verifyUiTokenContract.command', 'node tools/verify-ui-token-contract.mjs', packageJson.scripts?.['verify:ui-token-contract']);
  compareEquals('package.verifyUiVisual.command', 'node tools/verify-ui-visual.mjs', packageJson.scripts?.['verify:ui-visual']);
  compareEquals('package.verifyUiA11y.command', 'node tools/verify-ui-a11y.mjs', packageJson.scripts?.['verify:ui-a11y']);
  compareEquals('package.verifyUiBundleBudget.command', 'node tools/verify-ui-bundle-budget.mjs', packageJson.scripts?.['verify:ui-bundle-budget']);
  compareEquals('package.verifyUiRenderBudget.command', 'node tools/verify-ui-render-budget.mjs', packageJson.scripts?.['verify:ui-render-budget']);
  compareEquals(
    'package.verifyA11yKeyboard.runner',
    'node tools/run-gate.mjs a11y-keyboard',
    packageJson.scripts?.['verify:a11y-keyboard'],
  );
  compareEquals(
    'package.verifyA11yKeyboardBuilt.runner',
    'node tools/run-gate.mjs a11y-keyboard-built',
    packageJson.scripts?.['verify:a11y-keyboard:built'],
  );
  compareEquals('package.verifyPackageBoundary.runner', 'node tools/run-gate.mjs package-boundary', packageJson.scripts?.['verify:package-boundary']);
  compareEquals(
    'package.verifyPackageBoundaryBuilt.runner',
    'node tools/run-gate.mjs package-boundary-built',
    packageJson.scripts?.['verify:package-boundary:built'],
  );
  compareEquals(
    'package.packDryRun.reportPath',
    'node tools/smoke-consumer.mjs --pack-only --report .tmp/reports/pack-dry-run.json',
    packageJson.scripts?.['pack:dry-run'],
  );
  compareEquals('package.smokeConsumer.command', 'node tools/smoke-consumer.mjs', packageJson.scripts?.['smoke:consumer']);
  checkRunGatePackageScriptsHaveSequences();
  checkGateFacingPackageScriptsDoNotInlineShellSequences();
}

function checkGateSequences() {
  compareIncludes('gate.build.buildsPackages', gateSequences.build ?? [], 'pnpm build:packages');
  compareIncludes('gate.build.buildsWeb', gateSequences.build ?? [], 'pnpm build:web');
  compareIncludes('gate.build.buildsBackend', gateSequences.build ?? [], 'pnpm build:backend');
  compareIncludes('gate.buildPackages.buildsProtocol', gateSequences['build-packages'] ?? [], 'pnpm build:protocol');
  compareIncludes('gate.buildPackages.buildsUi', gateSequences['build-packages'] ?? [], 'pnpm build:ui');
  compareIncludes('gate.typecheck.buildsPackages', gateSequences.typecheck ?? [], 'pnpm build:packages');
  compareIncludes('gate.typecheckAll.protocol', gateSequences['typecheck-all'] ?? [], 'pnpm --filter @maya/assistant-protocol typecheck');
  compareIncludes('gate.typecheckAll.ui', gateSequences['typecheck-all'] ?? [], 'pnpm --filter @maya/assistant-ui typecheck');
  compareIncludes('gate.typecheckAll.web', gateSequences['typecheck-all'] ?? [], 'pnpm --filter @maya/assistant-web typecheck');
  compareIncludes('gate.typecheckAll.backend', gateSequences['typecheck-all'] ?? [], 'pnpm --filter @maya/assistant-backend typecheck');
  compareIncludes('gate.verify.runsBuiltVerification', gateSequences.verify ?? [], 'pnpm verify:built');
  compareIncludes('gate.verifyFull.runsBundleBudget', gateSequences['verify-full'] ?? [], 'pnpm verify:web-bundle-budget');
  compareIncludes('gate.verifyFull.runsUiBundleBudget', gateSequences['verify-full'] ?? [], 'pnpm verify:ui-bundle-budget');
  compareIncludes('gate.verifyFull.runsUiRenderBudget', gateSequences['verify-full'] ?? [], 'pnpm verify:ui-render-budget');
  compareIncludes('gate.a11y.installsPrereqs', gateSequences['a11y-keyboard'] ?? [], 'pnpm build:backend');
  compareIncludes('gate.a11yBuilt.playwright', gateSequences['a11y-keyboard-built'] ?? [], 'playwright test --config tools/playwright-a11y.config.ts');
  compareIncludes('gate.packageBoundary.smokeConsumer', gateSequences['package-boundary'] ?? [], 'pnpm smoke:consumer');
  compareIncludes('gate.packageBoundaryBuilt.publicApi', gateSequences['package-boundary-built'] ?? [], 'node tools/verify-public-api-surface.mjs');
  compareIncludes('gate.packageBoundaryBuilt.singleImplementation', gateSequences['package-boundary-built'] ?? [], 'node tools/verify-ui-single-implementation.mjs');
  compareIncludes('gate.packageBoundaryBuilt.copyAssetsCheck', gateSequences['package-boundary-built'] ?? [], 'node projects/claude-ui/scripts/copy-assets.mjs --check');
  compareIncludes('gate.packageBoundaryBuilt.stripOutputMarkers', gateSequences['package-boundary-built'] ?? [], 'node projects/claude-ui/scripts/strip-output-markers.mjs --check');
  compareIncludes('gate.packageBoundaryBuilt.styleSafety', gateSequences['package-boundary-built'] ?? [], 'node tools/verify-ui-style-safety.mjs');
  compareIncludes('gate.packageBoundaryBuilt.tokenPlatform', gateSequences['package-boundary-built'] ?? [], 'node tools/verify-ui-token-platform.mjs');
  compareIncludes('gate.docsDx.docsStructure', gateSequences['docs-dx'] ?? [], 'node tools/verify-docs-structure.mjs');
  compareIncludes('gate.docsDx.docsApiParity', gateSequences['docs-dx'] ?? [], 'node tools/verify-docs-api-parity.mjs');
  compareIncludes('gate.docsDx.capabilityMap', gateSequences['docs-dx'] ?? [], 'node tools/verify-agent-capability-map.mjs');

  const verifyBuilt = gateSequences['verify-built'] ?? [];
  for (const command of [
    'pnpm verify:contracts',
    'pnpm verify:workspace-boundaries',
    'pnpm verify:debt-markers',
    'pnpm verify:package-boundary:built',
    'pnpm verify:protocol-request-keys',
    'pnpm verify:chat-surface',
    'pnpm verify:customize-surface',
    'pnpm verify:projects-protocol',
    'pnpm verify:projects-visual',
    'pnpm verify:settings-surface',
    'pnpm verify:sidebar-surface',
    'pnpm verify:coverage-matrix',
    'pnpm verify:evidence-structure',
    'pnpm verify:evidence',
    'pnpm verify:official-live-shape-writer',
    'pnpm verify:runtime-reliability',
    'pnpm verify:ui-unit',
    'pnpm verify:ui-stories',
    'pnpm verify:ui-token-contract',
    'pnpm verify:ui-storybook-build',
    'pnpm verify:ui-visual',
    'pnpm verify:ui-a11y',
    'pnpm verify:ui-bundle-budget',
    'pnpm verify:ui-render-budget',
    'pnpm verify:verification-docs',
  ]) {
    compareIncludes(`gate.verifyBuilt.includes:${command}`, verifyBuilt, command);
  }

  compareExcludes('gate.verifyBuilt.noDocsDuplicate', verifyBuilt.join('\n'), 'pnpm verify:docs-dx');
  compareExcludes('gate.verifyBuilt.noSupplyChainDuplicate', verifyBuilt.join('\n'), 'pnpm security:supply-chain');
  compareIncludes('gate.verifyBuilt.includesOfficialShapeWriter', verifyBuilt, 'pnpm verify:official-live-shape-writer');

  const release = gateSequences.release ?? [];
  compareEquals('gate.release.firstFrozenInstall', 'pnpm install --frozen-lockfile', release[0]);
  compareEquals('gate.release.secondEarlyClean', 'pnpm verify:clean-worktree', release[1]);
  compareEquals('gate.release.finalClean', 'pnpm verify:clean-worktree', release.at(-1));
  compareOrder('gate.release.docsAfterConsumerSmoke', release, 'pnpm smoke:consumer', 'pnpm verify:docs-dx');
  compareOrder('gate.release.supplyAfterDocs', release, 'pnpm verify:docs-dx', 'pnpm security:supply-chain');
  compareOrder('gate.release.builtBeforeA11y', release, 'pnpm verify:built', 'pnpm verify:a11y-keyboard:built');
  compareEquals('gate.release.docsDxOnce', 1, countCommand(release, 'pnpm verify:docs-dx'));
  compareEquals('gate.release.supplyChainOnce', 1, countCommand(release, 'pnpm security:supply-chain'));
  compareEquals(
    'gate.release.noNestedAliases',
    [],
    release.filter((command) =>
      ['pnpm typecheck', 'pnpm verify', 'pnpm verify:full', 'pnpm verify:a11y-keyboard', 'pnpm verify:package-boundary'].includes(command),
    ),
  );
  compareEquals('gate.release.noEvidenceRefresh', false, expandedGateCommands('release').some((command) => command.startsWith('pnpm evidence:')));
  compareEquals('gate.release.includesOfficialShapeWriter', true, expandedGateCommands('release').includes('pnpm verify:official-live-shape-writer'));
  compareEquals(
    'gate.release.noNonConsumerSmokes',
    [],
    expandedGateCommands('release').filter((command) => command.startsWith('pnpm smoke:') && command !== 'pnpm smoke:consumer'),
  );
}

function checkVerificationGuide() {
  const guide = files.verificationGuide;
  const lines = guide.split(/\r?\n/);

  compareEquals('guide.h1', '# Maya Verification Guide', lines[0]);
  compareAtMost('guide.lineCount', lines.length, 80);
  for (const expected of [
    '`pnpm build` builds the protocol, UI, web, and backend packages',
    '`pnpm verify` builds the publishable packages and then runs `pnpm verify:built`',
    '`pnpm verify:full` runs `pnpm build`, web/UI bundle budgets, UI render budgets, and then `pnpm verify:built`',
    '`pnpm verify:built` runs protocol contract checks, package-boundary checks, request-key guards, UI surface parity checks, UI unit, story coverage, token platform, token contract, Storybook build, visual matrix, a11y, bundle, and render gates',
    '`pnpm release:gate` runs a frozen install, early clean/source-boundary gates, package build and boundary checks',
    'It intentionally does not run `evidence:*` capture scripts or visual evidence refresh smokes',
    '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence',
    '`pnpm verify:chat-surface` compares controlled local Chat create/follow-up browser smoke evidence',
    'Coverage details and evidence ids are intentionally not duplicated here',
    'Package tarballs intentionally exclude package-root `README.md`, `dist/docs/*`, and `docs/*` copies',
    'Docs/API parity is enforced by `node tools/verify-docs-api-parity.mjs`',
  ]) {
    compareIncludes(`guide.includes:${expected}`, guide, expected);
  }

  for (const forbidden of [
    'now also includes',
    'the current suite checks',
    'currently checks',
    'also guards',
    'append-only',
    'ledger',
  ]) {
    compareExcludes(`guide.excludes:${forbidden}`, guide, forbidden);
  }
  compareEquals('guide.noDatedEvidenceIds', false, /official-live-[^\s`]*-\d{4}-\d{2}-\d{2}/.test(guide));
  compareEquals('guide.noReleaseDateEntries', false, /\b20\d{2}-\d{2}-\d{2}\b/.test(guide));
}

function checkCiWorkflow() {
  const workflow = files.releaseWorkflow;
  compareIncludes('workflow.permissionsReadOnly', workflow, 'permissions:\n  contents: read');
  compareIncludes('workflow.checkoutNoPersistCredentials', workflow, 'persist-credentials: false');
  compareIncludes('workflow.runsReleaseGate', workflow, 'run: pnpm release:gate');
  compareIncludes('workflow.reportsDoNotMaskEarlyFailures', workflow, 'if-no-files-found: warn');
  compareIncludes('workflow.uploadsContinueOnError', workflow, 'continue-on-error: true');
  compareExcludes('workflow.releaseGateNoContinueOnError', workflowStepBlock(workflow, 'Run release gate'), 'continue-on-error: true');
  for (const uploadName of ['Upload CI reports', 'Upload a11y report']) {
    const uploadBlock = workflowStepBlock(workflow, uploadName);
    compareIncludes(`workflow.${uploadName}.continueOnError`, uploadBlock, 'continue-on-error: true');
    compareIncludes(`workflow.${uploadName}.missingFilesWarn`, uploadBlock, 'if-no-files-found: warn');
  }
  compareExcludes('workflow.noDirectInstall', workflow, 'run: pnpm install --frozen-lockfile');
  compareExcludes('workflow.noDirectPlaywrightInstall', workflow, 'run: pnpm exec playwright install --with-deps chromium');
  compareExcludes('workflow.noEvidenceRefresh', workflow, 'pnpm evidence:');
  compareExcludes('workflow.noDirectVisualSmoke.chat', workflow, 'pnpm smoke:chat');
  compareExcludes('workflow.noDirectVisualSmoke.projects', workflow, 'pnpm smoke:projects');
  compareExcludes('workflow.noDirectVisualSmoke.settings', workflow, 'pnpm smoke:settings');
}

function checkEvidenceSources() {
  compareIncludes('docsIndex.verificationGuide', files.docsIndex, 'verification.md');
  compareIncludes('coverageMatrix.chatBrowserSmoke', files.coverageMatrix, 'chat-browser-smoke');
  compareIncludes('coverageMatrix.customizeSurface', files.coverageMatrix, 'customize-surface');
  compareIncludes('coverageMatrix.projectsListDetail', files.coverageMatrix, 'projects-list-detail');
  compareIncludes('coverageMatrix.settingsVisual', files.coverageMatrix, 'Settings visual');
  compareIncludes('coverageMatrix.releaseGate', files.coverageMatrix, 'pnpm verify:full');
  compareIncludes('actionEvidenceSchema.visualRefresh', files.actionEvidenceSchema, 'Use `pnpm smoke:chat` after `pnpm build`');
  compareIncludes('actionEvidenceSchema.screenshotOrigin', files.actionEvidenceSchema, 'officialClaudeAi');
}

function checkVerifierOwnership() {
  compareIncludes('chatVerifier.readsGuide', files.chatSurfaceVerifier, "'.docs', 'verification.md'");
  compareIncludes('chatVerifier.evidenceVisualPhrase', files.chatSurfaceVerifier, '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence');
  compareIncludes('customizeVerifier.singleWalker', files.customizeSurfaceVerifier, 'single Projects browser smoke walker');
  compareIncludes('debtMarkersVerifier.scansSourceRoots', files.debtMarkersVerifier, "const scanRoots = ['projects', 'tools'];");
  compareIncludes('debtMarkersVerifier.noDefaultAllowlist', files.debtMarkersVerifier, 'const allowedMarkerKeys = new Set([]);');
  compareIncludes('projectsProtocolVerifier.protocolRequests', files.projectsProtocolVerifier, 'officialProject');
  compareIncludes('settingsSurfaceVerifier.settingsRoutes', files.settingsSurfaceVerifier, 'officialSettings');
  compareIncludes('evidenceSafetyVerifier.sourceScan', files.evidenceSafetyVerifier, 'scannedSourceFileCount');
  compareIncludes('evidenceStructureVerifier.screenshotMetadata', files.evidenceStructureVerifier, 'action?.screenshot');
  compareIncludes('runtimeReliabilityVerifier.abortController', files.runtimeReliabilityVerifier, 'AbortController');
  compareIncludes('officialShapeWriter.rejectsBodies', files.officialShapeWriter, 'bodyPersisted');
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

function checkRunGatePackageScriptsHaveSequences() {
  for (const [scriptName, command] of Object.entries(packageJson.scripts ?? {})) {
    const sequenceName = runGateSequenceName(command);
    if (!sequenceName) continue;
    compareEquals(`package.${scriptName}.runGateSequenceExists`, true, Boolean(gateSequences[sequenceName]));
  }
}

function checkGateFacingPackageScriptsDoNotInlineShellSequences() {
  for (const scriptName of gateFacingPackageScriptNames()) {
    compareExcludes(`package.${scriptName}.noInlineAndAnd`, packageJson.scripts?.[scriptName] ?? '', '&&');
  }
}

function gateFacingPackageScriptNames() {
  const scripts = packageJson.scripts ?? {};
  const names = new Set(['release:gate']);

  for (const [scriptName, command] of Object.entries(scripts)) {
    if (runGateSequenceName(command)) names.add(scriptName);
  }

  for (const commands of Object.values(gateSequences)) {
    for (const command of commands) {
      const scriptName = commandPackageScriptName(command);
      if (scriptName) names.add(scriptName);
    }
  }

  return [...names].filter((scriptName) => Object.hasOwn(scripts, scriptName)).sort();
}

function workflowStepBlock(workflow, stepName) {
  const lines = workflow.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `- name: ${stepName}`);
  if (start === -1) return '';
  const next = lines.findIndex((line, index) => index > start && /^      - name: /.test(line));
  return lines.slice(start, next === -1 ? lines.length : next).join('\n');
}

function compareOrder(name, commands, before, after) {
  const beforeIndex = commands.indexOf(before);
  const afterIndex = commands.indexOf(after);
  checks.push({
    name,
    ok: beforeIndex !== -1 && afterIndex !== -1 && beforeIndex < afterIndex,
    before,
    after,
    beforeIndex,
    afterIndex,
  });
}

function countCommand(commands, command) {
  return commands.filter((candidate) => candidate === command).length;
}

function expandedGateCommands(sequenceName, seen = new Set()) {
  if (seen.has(sequenceName)) return [];
  const nextSeen = new Set(seen);
  nextSeen.add(sequenceName);
  return (gateSequences[sequenceName] ?? []).flatMap((command) => {
    const scriptName = commandPackageScriptName(command);
    const nestedSequence = scriptName ? sequenceNameForPackageScript(scriptName) : null;
    return nestedSequence ? expandedGateCommands(nestedSequence, nextSeen) : [command];
  });
}

function commandPackageScriptName(command) {
  const scriptName = /^pnpm\s+([^\s]+)/.exec(command)?.[1];
  if (!scriptName || ['--filter', 'exec', 'install'].includes(scriptName)) return null;
  return Object.hasOwn(packageJson.scripts ?? {}, scriptName) ? scriptName : null;
}

function sequenceNameForPackageScript(scriptName) {
  return runGateSequenceName(packageJson.scripts?.[scriptName]) ?? scriptSequenceAliases[scriptName] ?? null;
}

function runGateSequenceName(command) {
  return /^node tools\/run-gate\.mjs ([\w-]+)$/.exec(command ?? '')?.[1] ?? null;
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}
