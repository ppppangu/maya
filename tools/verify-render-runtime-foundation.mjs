#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const sourceFiles = [
  'projects/claude-ui/src/render-runtime.ts',
  'projects/claude-ui/src/renderRuntime/createReactRenderRuntime.ts',
  'projects/claude-ui/src/renderRuntime/diagnostics.ts',
  'projects/claude-ui/src/renderRuntime/identity.ts',
  'projects/claude-ui/src/renderRuntime/types.ts',
];
const testPath = 'projects/claude-ui/test/render-runtime.test.ts';
const diagnosticsStoryPath = 'projects/claude-ui/stories/RenderRuntimeDiagnostics.stories.tsx';
const assistantUiDocsPath = '.docs/packages/assistant-ui.md';
const diagnosticSpecPath = '.docs/architecture/workspace-composition-namespace-diagnostics-versioning.md';
const packageJsonPath = 'projects/claude-ui/package.json';
const viteConfigPath = 'projects/claude-ui/vite.config.ts';
const declarationBundlerPath = 'projects/claude-ui/scripts/bundle-declarations.mjs';
const smokeConsumerPath = 'tools/smoke-consumer.mjs';

for (const filePath of [...sourceFiles, testPath, diagnosticsStoryPath]) {
  await checkFileExists(filePath);
}

const sourceTexts = Object.fromEntries(
  await Promise.all(sourceFiles.map(async (filePath) => [filePath, await readWorkspaceFile(filePath)])),
);
const combinedSource = Object.entries(sourceTexts)
  .map(([filePath, source]) => `\n// ${filePath}\n${source}`)
  .join('\n');
const testSource = await readWorkspaceFile(testPath);
const diagnosticsStorySource = await readWorkspaceFile(diagnosticsStoryPath);
const assistantUiDocs = await readWorkspaceFile(assistantUiDocsPath);
const diagnosticSpec = await readWorkspaceFile(diagnosticSpecPath);
const packageJson = JSON.parse(await readWorkspaceFile(packageJsonPath));
const viteConfig = await readWorkspaceFile(viteConfigPath);
const declarationBundler = await readWorkspaceFile(declarationBundlerPath);
const smokeConsumer = await readWorkspaceFile(smokeConsumerPath);

check('render-runtime.public-subentry.package-json', Boolean(packageJson.exports?.['./render-runtime']), {
  expected: './render-runtime export',
});
check('render-runtime.public-subentry.vite-entry', viteConfig.includes("'render-runtime': resolve(packageRoot, 'src/render-runtime.ts')"), {
  expected: 'render-runtime Vite library entry',
});
check('render-runtime.public-subentry.declaration-bundler', declarationBundler.includes("'render-runtime.d.ts'"), {
  expected: 'render-runtime.d.ts in public declaration bundle list',
});
check('render-runtime.public-subentry.smoke-consumer', smokeConsumer.includes("'./render-runtime'") && smokeConsumer.includes('dist/render-runtime.js'), {
  expected: 'render-runtime packed export and files in smoke consumer',
});
check('render-runtime.public-subentry.docs', assistantUiDocs.includes('`@maya/assistant-ui/render-runtime`'), {
  expected: 'assistant-ui docs include render-runtime subentry',
});

for (const expected of [
  'createReactRenderRuntime',
  'ReactRenderRuntime',
  'ReactRenderPack',
  'ReactRenderProvider',
  'ReactRenderResolution',
  'ReactRenderCoverageEventSummary',
  'ReactRenderCoverageResult',
  'ReactRenderEventHandleSummary',
  'ReactRenderEventTargetSummary',
  'ReactRenderRuntimeEvent',
  'ReactRenderRuntimeListener',
  'ReactRenderFallbackProps',
  'ReactRenderErrorEvent',
  'ReactRenderErrorSummary',
  'ReactRenderComponentStackSummary',
  'ReactRenderPreloadPolicy',
  'ReactRenderPreloadOverride',
]) {
  check(`render-runtime.docs.symbol.${expected}`, assistantUiDocs.includes(`\`${expected}\``), { expected });
}

for (const fixtureId of [
  'fixture-render-runtime-happy-eager-core',
  'fixture-render-runtime-happy-lazy-module-route',
  'fixture-render-runtime-missing-handle',
  'fixture-render-runtime-duplicate-and-blocked-fallback',
  'fixture-render-runtime-unsupported-version',
  'fixture-render-runtime-load-failed',
  'fixture-render-runtime-sync-load-throw',
  'fixture-render-runtime-render-failed',
  'fixture-render-runtime-error-boundary-isolation',
  'fixture-render-runtime-error-boundary-lifecycle-mount',
  'fixture-render-runtime-renderer-appender-isolation',
  'fixture-render-runtime-preload-eager-core',
  'fixture-render-runtime-preload-default-transcript-eager-policy',
  'fixture-render-runtime-preload-route-lazy-module-page',
  'fixture-render-runtime-preload-visible-and-intent',
  'fixture-render-runtime-preload-never-and-manual',
  'fixture-render-runtime-preload-terminal-states',
  'fixture-render-runtime-provider-shape-fail-closed',
  'fixture-render-runtime-future-schema-provider-shape-fail-closed',
  'fixture-render-runtime-preload-failure-phase',
  'fixture-render-runtime-events-redact-target-handle-data-values',
  'fixture-render-runtime-unknown-target-fallback',
  'fixture-render-runtime-malformed-owner-fallback',
  'fixture-render-runtime-test-mode-event-log',
  'fixture-render-runtime-handle-coverage-complete',
  'fixture-render-runtime-duplicate-provider',
  'fixture-render-runtime-blocked-handle',
  'fixture-render-runtime-unsupported-provider',
  'fixture-render-runtime-owner-isolation-coverage',
  'fixture-render-runtime-claude-builtins-coverage-smoke',
  'fixture-render-runtime-production-fallback-after-coverage-failure',
  'fixture-render-runtime-multi-workspace-isolation',
  'fixture-render-runtime-client-events-are-subscription-only',
  'fixture-render-runtime-diagnostics-redact-handle-data-values',
]) {
  check(`render-runtime.tests.fixture-id.${fixtureId}`, testSource.includes(fixtureId), { fixtureId });
}

for (const fixtureId of [
  'fixture-required-render-handles-dedupe-and-policy',
  'fixture-claude-builtins-default-composition',
]) {
  check(`render-runtime.tests.cross-package-fixture.${fixtureId}`, testSource.includes(fixtureId), { fixtureId });
}

for (const code of [
  'WCP-HANDLE-001',
  'WCP-HANDLE-002',
  'WCP-HANDLE-003',
  'WCP-HANDLE-004',
  'WCP-HANDLE-005',
  'WCP-HANDLE-006',
  'WCP-HANDLE-007',
]) {
  check(`render-runtime.diagnostic-registry.${code}`, diagnosticSpec.includes(`\`${code}\``), { code });
  check(`render-runtime.tests.diagnostic-code.${code}`, testSource.includes(code), { code });
  check(`render-runtime.stories.diagnostic-code.${code}`, diagnosticsStorySource.includes(code), { code });
}

check('render-runtime.stories.diagnostics-matrix-story', diagnosticsStorySource.includes('RenderRuntimeDiagnosticsMatrix'), {
  expected: 'Storybook diagnostics matrix story exists',
});
check('render-runtime.stories.uses-runtime-factory', diagnosticsStorySource.includes('createReactRenderRuntime'), {
  expected: 'diagnostics story dogfoods the render runtime factory',
});

for (const detailShape of [
  '`provider`: JSON-safe render provider summary',
  '`providers`: array of `provider` summaries',
  '`admissionReason`: stable render admission block reason string',
  '`unsupportedReason`: stable unsupported render provider reason string',
  '`failurePhase`: stable render load failure phase string',
]) {
  check(`render-runtime.diagnostic-detail-shape.${detailShape}`, diagnosticSpec.includes(detailShape), { detailShape });
}

for (const { name, pattern } of forbiddenSourcePatterns()) {
  const matches = [];
  for (const [filePath, source] of Object.entries(sourceTexts)) {
    for (const match of source.matchAll(pattern)) {
      matches.push({ file: filePath, match: match[0] });
    }
  }
  check(`render-runtime.source.no-${name}`, matches.length === 0, { matches });
}

check('render-runtime.source.explicit-packs-only', /packs:\s*readonly ReactRenderPack<(?:any|unknown)>\[\]/.test(combinedSource), {
  expected: 'runtime options require explicit render packs',
});
check('render-runtime.source.scoped-provider-map', /function createReactRenderRuntime[\s\S]*const providerRecords = new Map/.test(combinedSource), {
  expected: 'provider map is scoped inside createReactRenderRuntime',
});
check('render-runtime.source.no-root-reexport', !(await readWorkspaceFile('projects/claude-ui/src/index.ts')).includes('render-runtime'), {
  expected: 'root entry does not re-export render-runtime before WCP-018/WCP-024 publish flow',
});
check('render-runtime.source.no-workspace-reexport', !(await readWorkspaceFile('projects/claude-ui/src/workspace.ts')).includes('render-runtime'), {
  expected: 'workspace grouped-controller entry does not imply composition runtime support yet',
});

const runtimeSource = sourceTexts['projects/claude-ui/src/renderRuntime/createReactRenderRuntime.ts'];
const runtimeTypes = sourceTexts['projects/claude-ui/src/renderRuntime/types.ts'];
check('render-runtime.preload.policy-public-type', runtimeTypes.includes('ReactRenderPreloadPolicy') && runtimeTypes.includes('preloadPolicy?: ReactRenderPreloadPolicy'), {
  expected: 'preloadPolicy is public on CreateReactRenderRuntimeOptions',
});
check('render-runtime.preload.effective-mode-resolver', runtimeSource.includes('function effectivePreloadMode'), {
  expected: 'runtime resolves effective preload mode explicitly',
});
check('render-runtime.preload.override-precedence', runtimeSource.includes('matchingPreloadOverride(target)') && runtimeSource.includes('record.provider.preloadHint'), {
  expected: 'runtime checks overrides before provider preloadHint',
});
check('render-runtime.preload.never-skip-guard', runtimeSource.includes('function shouldRunPreload') && runtimeSource.includes("trigger === 'manual'"), {
  expected: 'manual preload can bypass proactive trigger policy while never still skips proactive triggers',
});
check('render-runtime.preload.provider-callback-props', runtimeSource.includes('controller: record.pack.controller') && runtimeSource.includes('trigger: request.trigger'), {
  expected: 'provider preload receives target, controller, and trigger',
});
check('render-runtime.preload.failure-phase-diagnostics', runtimeSource.includes("'provider-preload'") && runtimeSource.includes("'lazy-load'"), {
  expected: 'load diagnostics distinguish provider preload from lazy load failure',
});
check('render-runtime.preload.terminal-events', [
  'preload:resolved',
  'preload:failed',
  'preload:skipped',
  'preload:blocked',
  'preload:missing',
].every((eventType) => runtimeSource.includes(eventType)), {
  expected: 'preload terminal events are implemented',
});
check('render-runtime.error-boundary.component-did-catch', runtimeSource.includes('componentDidCatch') && runtimeSource.includes('render:failed'), {
  expected: 'ErrorBoundary records render failures',
});
check('render-runtime.tests.error-boundary.lifecycle-mount', [
  'fixture-render-runtime-error-boundary-lifecycle-mount',
  'createRoot(container)',
  'root.render(runtime.render(target)',
  'container.textContent',
].every((snippet) => testSource.includes(snippet)), {
  expected: 'tests mount runtime render output through React DOM to exercise componentDidCatch',
});
check('render-runtime.error-boundary.redacted-error-callback', [
  'error: { redacted: true, thrown: true }',
  'componentStack: { redacted: true, present: true }',
  'target: eventTarget',
  'renderHandle: eventTarget.renderHandle',
].every((snippet) => runtimeSource.includes(snippet)), {
  expected: 'onRenderError receives redacted target, handle, error, and stack summaries',
});
check('render-runtime.provider-shape.fail-closed', runtimeSource.includes('function providerLoadShape') && runtimeSource.includes("'provider-shape'"), {
  expected: 'runtime validates provider shape before execution',
});
check('render-runtime.events.redacted-target-summary', runtimeTypes.includes('ReactRenderEventTargetSummary') && runtimeSource.includes('function eventTargetFor'), {
  expected: 'runtime events use redacted target summaries',
});
check('render-runtime.events.coverage-summary', runtimeTypes.includes('ReactRenderCoverageEventSummary') && runtimeSource.includes('coverageEventSummary(result)'), {
  expected: 'coverage events use summary counts instead of raw required handles',
});
check('render-runtime.diagnostics.provider-shape-has-provider-details', [
  'providerDetails: unsupportedProviderReference(target, reason)',
  "packageId: target.contribution.owner.packageId ?? 'unknown'",
  "loadKind: 'unsupported'",
  'unsupportedReason: reason',
  'redacted: true',
].every((snippet) => runtimeSource.includes(snippet) || sourceTexts['projects/claude-ui/src/renderRuntime/diagnostics.ts'].includes(snippet)), {
  expected: 'provider-shape diagnostics satisfy provider detail contract with redacted provider summary',
});
check('render-runtime.tests.provider-shape-provider-details', [
  "unsupportedReason: 'provider-shape'",
  "packageId: owner.packageId",
  "loadKind: 'unsupported'",
  'provider: expect.objectContaining',
  'expectProviderSummarySafe(result.diagnostics[0].details.provider, routeHandle)',
  'expectProviderSummarySafe(coverage.diagnostics[0].details.provider, routeHandle)',
].every((snippet) => testSource.includes(snippet)), {
  expected: 'provider-shape tests assert required provider details for preload and coverage diagnostics',
});
check('render-runtime.diagnostics.unknown-target-required-details', [
  'unknownOwnerReference()',
  'unknownHandleReference()',
  "kind = typeof renderHandle?.kind === 'string' ? renderHandle.kind : 'unknown'",
].every((snippet) => sourceTexts['projects/claude-ui/src/renderRuntime/diagnostics.ts'].includes(snippet)), {
  expected: 'unknown target diagnostics always include owner, renderHandle, and kind details',
});
check('render-runtime.tests.unknown-target-required-details', [
  "expectRenderDiagnosticContract(diagnostic, 'WCP-HANDLE-007')",
  "renderHandle: { renderHandleVersion: 'unknown', kind: 'unknown', id: 'unknown' }",
  "kind: 'unknown'",
].every((snippet) => testSource.includes(snippet)), {
  expected: 'unknown-target tests assert required detail contract',
});

const validateCoverageSource = sourceTexts['projects/claude-ui/src/renderRuntime/createReactRenderRuntime.ts']
  .match(/function validateCoverage[\s\S]*?\n  function resolve/)?.[0] ?? '';
check('render-runtime.coverage.uses-required-render-handles', validateCoverageSource.includes('composition.requiredRenderHandles'), {
  expected: 'coverage validation walks composition.requiredRenderHandles',
});
check('render-runtime.coverage.uses-validate-admission-phase', validateCoverageSource.includes("'validate'"), {
  expected: 'coverage validation uses the validate admission phase',
});
check('render-runtime.coverage.emits-coverage-event', validateCoverageSource.includes("coverage:validated"), {
  expected: 'coverage validation emits coverage:validated',
});
check('render-runtime.coverage.no-load-lazy-provider', !validateCoverageSource.includes('loadLazyProvider('), {
  expected: 'coverage validation does not load lazy providers',
});
check('render-runtime.coverage.no-create-element', !validateCoverageSource.includes('createElement('), {
  expected: 'coverage validation does not create React elements',
});
check('render-runtime.coverage.no-react-lazy', !validateCoverageSource.includes('lazy('), {
  expected: 'coverage validation does not create React lazy wrappers',
});

const summary = {
  ok: checks.every((result) => result.ok),
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures: checks.filter((result) => !result.ok),
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) process.exitCode = 1;

async function checkFileExists(filePath) {
  try {
    await readWorkspaceFile(filePath);
    check(`render-runtime.file.${filePath}`, true, { filePath });
  } catch (error) {
    check(`render-runtime.file.${filePath}`, false, {
      filePath,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function readWorkspaceFile(filePath) {
  return readFile(path.join(workspace, filePath), 'utf8');
}

function forbiddenSourcePatterns() {
  return [
    { name: 'global-registry-api', pattern: /\b(?:registerRenderPack|registerRenderer|globalRenderRegistry|renderRegistry)\b/g },
    { name: 'auto-discovery-api', pattern: /\b(?:discoverRenderPacks?|autoDiscover|scanPackages?|packageJsonLookup)\b/g },
    { name: 'remote-loading', pattern: /\b(?:remoteEsm|remoteModule|moduleFederation|iframe|marketplace)\b/gi },
    { name: 'dynamic-import', pattern: /\bimport\s*\(/g },
    { name: 'import-meta-glob', pattern: /\bimport\.meta\.glob\b/g },
    { name: 'browser-global', pattern: /\b(?:window|document|localStorage|sessionStorage|indexedDB)\b/g },
    { name: 'node-filesystem', pattern: /\b(?:node:fs|node:fs\/promises|readdir|readFile|writeFile|statSync|readFileSync)\b/g },
    { name: 'eval', pattern: /\beval\s*\(/g },
    { name: 'function-constructor', pattern: /\bnew\s+Function\b/g },
    { name: 'global-state', pattern: /\bglobalThis\b/g },
  ];
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}
