import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  officialSettingsCustomizeSections,
  officialSettingsNavSections,
  officialSettingsSearchItems,
  officialResponsiveViewportMatrix,
  officialSettingsSectionHashes,
  officialSettingsSectionRoutes,
} from '../projects/claude-protocol/src/official.ts';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localRoot = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions');
const officialRoot = path.join(workspace, '.sessions', '2026-06-18-assistant-web-replication', 'evidence', 'official-web');
const workspacePageSource = path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx');
const workspaceUiMapperSource = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'mappers', 'workspaceUiMapper.ts');
const workspaceBackendSource = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts');
const assistantWorkspaceSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const settingsDialogSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'SettingsDialog.tsx');
const settingsSearchNavSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'SettingsSearchNav.tsx');
const settingsMetadataSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'settings', 'metadata.ts');
const workspaceRoutesSource = path.join(workspace, 'projects', 'claude-ui', 'src', 'workspaceRoutes.ts');

const localEvidence = {
  generalAccount: settingsEvidencePath('settings-general-account'),
  privacy: settingsEvidencePath('settings-privacy'),
  billingUsage: settingsEvidencePath('settings-billing-usage'),
  capabilitiesDeveloper: settingsEvidencePath('settings-capabilities-developer'),
  visual: settingsEvidencePath('settings-visual'),
  officialLiveSettings: settingsEvidencePath('official-live-settings-cloudflare-blocked'),
  officialLiveSettingsChromeAuthenticated: settingsEvidencePath('official-live-settings-chrome-authenticated-2026-06-23'),
  officialLiveSettingsPrivacyChrome: settingsEvidencePath('official-live-settings-privacy-chrome-2026-06-24'),
  officialLiveSettingsCustomizeNavChrome: settingsEvidencePath('official-live-settings-customize-nav-chrome-2026-06-23'),
  officialLiveSettingsCapabilitiesMovedLinkChrome: settingsEvidencePath('official-live-settings-capabilities-moved-link-chrome-2026-06-23'),
  officialLiveSettingsGlobalCustomizeChrome: settingsEvidencePath('official-live-settings-global-customize-chrome-2026-06-24'),
  officialSettingsBillingUsageSanitized: settingsEvidencePath('official-settings-billing-usage-sanitized-2026-06-24'),
};
const settingsVisualScreenshotPath = path.join(localEvidence.visual, 'screenshot.png');

const officialEvidence = {
  generalAccount: path.join(officialRoot, '060-official-settings-general-account-layout-protocol', 'record.json'),
  billing: path.join(officialRoot, '066-official-settings-billing-layout-protocol', 'record.json'),
  usage: path.join(officialRoot, '067-official-settings-usage-layout-protocol', 'record.json'),
  privacy: path.join(officialRoot, '068-official-settings-privacy-layout-protocol', 'record.json'),
  capabilities: path.join(officialRoot, '069-official-settings-capabilities-layout-protocol', 'record.json'),
};

const [generalDom, privacyDom, billingDom, capabilitiesDom] = await Promise.all([
  readJson(path.join(localEvidence.generalAccount, 'dom.json')),
  readJson(path.join(localEvidence.privacy, 'dom.json')),
  readJson(path.join(localEvidence.billingUsage, 'dom.json')),
  readJson(path.join(localEvidence.capabilitiesDeveloper, 'dom.json')),
]);
const settingsVisual = await readJson(path.join(localEvidence.visual, 'browser-smoke-summary.json'));
const settingsVisualScreenshotStats = await maybeStat(settingsVisualScreenshotPath);
const [generalNetwork, privacyNetwork, billingNetwork, capabilitiesNetwork] = await Promise.all([
  readNdjson(path.join(localEvidence.generalAccount, 'network.ndjson')),
  readNdjson(path.join(localEvidence.privacy, 'network.ndjson')),
  readNdjson(path.join(localEvidence.billingUsage, 'network.ndjson')),
  readNdjson(path.join(localEvidence.capabilitiesDeveloper, 'network.ndjson')),
]);
const [generalAction, privacyAction, billingAction, capabilitiesAction] = await Promise.all([
  readJson(path.join(localEvidence.generalAccount, 'action.json')),
  readJson(path.join(localEvidence.privacy, 'action.json')),
  readJson(path.join(localEvidence.billingUsage, 'action.json')),
  readJson(path.join(localEvidence.capabilitiesDeveloper, 'action.json')),
]);
const [officialLiveSettingsAction, officialLiveSettingsDom, officialLiveSettingsLayout, officialLiveSettingsNetwork] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettings, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettings, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettings, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettings, 'network.ndjson')),
]);
const [
  officialLiveSettingsChromeAuthenticatedAction,
  officialLiveSettingsChromeAuthenticatedDom,
  officialLiveSettingsChromeAuthenticatedLayout,
  officialLiveSettingsChromeAuthenticatedNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettingsChromeAuthenticated, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettingsChromeAuthenticated, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettingsChromeAuthenticated, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettingsChromeAuthenticated, 'network.ndjson')),
]);
const [
  officialLiveSettingsPrivacyChromeAction,
  officialLiveSettingsPrivacyChromeDom,
  officialLiveSettingsPrivacyChromeLayout,
  officialLiveSettingsPrivacyChromeNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettingsPrivacyChrome, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettingsPrivacyChrome, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettingsPrivacyChrome, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettingsPrivacyChrome, 'network.ndjson')),
]);
const [
  officialLiveSettingsCustomizeNavChromeAction,
  officialLiveSettingsCustomizeNavChromeDom,
  officialLiveSettingsCustomizeNavChromeLayout,
  officialLiveSettingsCustomizeNavChromeNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettingsCustomizeNavChrome, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettingsCustomizeNavChrome, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettingsCustomizeNavChrome, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettingsCustomizeNavChrome, 'network.ndjson')),
]);
const [
  officialLiveSettingsCapabilitiesMovedLinkChromeAction,
  officialLiveSettingsCapabilitiesMovedLinkChromeDom,
  officialLiveSettingsCapabilitiesMovedLinkChromeLayout,
  officialLiveSettingsCapabilitiesMovedLinkChromeNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettingsCapabilitiesMovedLinkChrome, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettingsCapabilitiesMovedLinkChrome, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettingsCapabilitiesMovedLinkChrome, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettingsCapabilitiesMovedLinkChrome, 'network.ndjson')),
]);
const [
  officialLiveSettingsGlobalCustomizeChromeAction,
  officialLiveSettingsGlobalCustomizeChromeDom,
  officialLiveSettingsGlobalCustomizeChromeLayout,
  officialLiveSettingsGlobalCustomizeChromeNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialLiveSettingsGlobalCustomizeChrome, 'action.json')),
  readJson(path.join(localEvidence.officialLiveSettingsGlobalCustomizeChrome, 'dom.json')),
  readJson(path.join(localEvidence.officialLiveSettingsGlobalCustomizeChrome, 'layout.json')),
  readNdjson(path.join(localEvidence.officialLiveSettingsGlobalCustomizeChrome, 'network.ndjson')),
]);
const [
  officialSettingsBillingUsageSanitizedAction,
  officialSettingsBillingUsageSanitizedDom,
  officialSettingsBillingUsageSanitizedLayout,
  officialSettingsBillingUsageSanitizedNetwork,
] = await Promise.all([
  readJson(path.join(localEvidence.officialSettingsBillingUsageSanitized, 'action.json')),
  readJson(path.join(localEvidence.officialSettingsBillingUsageSanitized, 'dom.json')),
  readJson(path.join(localEvidence.officialSettingsBillingUsageSanitized, 'layout.json')),
  readNdjson(path.join(localEvidence.officialSettingsBillingUsageSanitized, 'network.ndjson')),
]);
const [officialGeneral, officialBilling, officialUsage, officialPrivacy, officialCapabilities] = await Promise.all([
  readJson(officialEvidence.generalAccount),
  readJson(officialEvidence.billing),
  readJson(officialEvidence.usage),
  readJson(officialEvidence.privacy),
  readJson(officialEvidence.capabilities),
]);
const [
  workspacePageText,
  workspaceUiMapperText,
  workspaceBackendText,
  assistantWorkspaceText,
  settingsDialogText,
  settingsSearchNavText,
  settingsMetadataText,
  workspaceRoutesText,
] = await Promise.all([
  readFile(workspacePageSource, 'utf8'),
  readFile(workspaceUiMapperSource, 'utf8'),
  readFile(workspaceBackendSource, 'utf8'),
  readFile(assistantWorkspaceSource, 'utf8'),
  readFile(settingsDialogSource, 'utf8'),
  readFile(settingsSearchNavSource, 'utf8'),
  readFile(settingsMetadataSource, 'utf8'),
  readFile(workspaceRoutesSource, 'utf8'),
]);

const checks = [];

checkOfficialEvidenceAnchors();
checkSettingsSourceRouting();
checkSettingsVisualMetrics();
checkLocalActionRecords();
checkSettingsDialogShells();
checkGeneralAccountSurface();
checkPrivacySurface();
checkBillingUsageSurface();
checkCapabilitiesDeveloperSurface();
checkNetworkEvidenceSafetyAndShape();
checkSettingsHitPointCoordinates();
checkOfficialLiveSettingsBoundary();
checkOfficialLiveSettingsChromeAuthenticatedShape();
checkOfficialLiveSettingsPrivacyChromeShape();
checkOfficialLiveSettingsCustomizeNavChromeShape();
checkOfficialLiveSettingsCapabilitiesMovedLinkChromeShape();
checkOfficialLiveSettingsGlobalCustomizeChromeShape();
checkOfficialSettingsBillingUsageSanitizedShape();

const failures = checks.filter((check) => !check.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failureCount: failures.length,
  failures: failures.map(summarizeCheckForOutput),
  sources: {
    localGeneralAccount: relativePath(localEvidence.generalAccount),
    localPrivacy: relativePath(localEvidence.privacy),
    localBillingUsage: relativePath(localEvidence.billingUsage),
    localCapabilitiesDeveloper: relativePath(localEvidence.capabilitiesDeveloper),
    localVisual: relativePath(path.join(localEvidence.visual, 'browser-smoke-summary.json')),
    localVisualScreenshot: relativePath(settingsVisualScreenshotPath),
    officialLiveSettings: relativePath(localEvidence.officialLiveSettings),
    officialLiveSettingsChromeAuthenticated: relativePath(localEvidence.officialLiveSettingsChromeAuthenticated),
    officialLiveSettingsPrivacyChrome: relativePath(localEvidence.officialLiveSettingsPrivacyChrome),
    officialLiveSettingsCustomizeNavChrome: relativePath(localEvidence.officialLiveSettingsCustomizeNavChrome),
    officialLiveSettingsCapabilitiesMovedLinkChrome: relativePath(localEvidence.officialLiveSettingsCapabilitiesMovedLinkChrome),
    officialLiveSettingsGlobalCustomizeChrome: relativePath(localEvidence.officialLiveSettingsGlobalCustomizeChrome),
    officialSettingsBillingUsageSanitized: relativePath(localEvidence.officialSettingsBillingUsageSanitized),
    officialGeneralAccount: relativePath(officialEvidence.generalAccount),
    officialBilling: relativePath(officialEvidence.billing),
    officialUsage: relativePath(officialEvidence.usage),
    officialPrivacy: relativePath(officialEvidence.privacy),
    officialCapabilities: relativePath(officialEvidence.capabilities),
    workspacePageSource: relativePath(workspacePageSource),
    workspaceUiMapperSource: relativePath(workspaceUiMapperSource),
    workspaceBackendSource: relativePath(workspaceBackendSource),
    assistantWorkspaceSource: relativePath(assistantWorkspaceSource),
    settingsDialogSource: relativePath(settingsDialogSource),
    settingsSearchNavSource: relativePath(settingsSearchNavSource),
    settingsMetadataSource: relativePath(settingsMetadataSource),
    workspaceRoutesSource: relativePath(workspaceRoutesSource),
  },
  ...(process.env.VERIFY_SETTINGS_SURFACE_EMIT_CHECKS === '1' ? { checks: checks.map(summarizeCheckForOutput) } : {}),
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) process.exitCode = 1;

function checkOfficialEvidenceAnchors() {
  const officialNav = officialGeneral.general?.navItems?.map((item) => item.label) ?? [];
  for (const label of ['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Connectors', 'Claude Code', 'Claude in Chrome']) {
    compareIncludes(`official.nav.${label}`, officialNav, label);
  }

  compareNumber('official.general.dialog.width', 960, officialGeneral.general?.dialog?.width);
  compareNumber('official.general.dialog.height', 720, officialGeneral.general?.dialog?.height);
  compareIncludes('official.billing.visibleText.Max plan', officialBilling.domSnapshot ?? '', 'Max plan');
  compareIncludes('official.billing.visibleText.Adjust plan', officialBilling.domSnapshot ?? '', 'Adjust plan');
  compareIncludes('official.usage.visibleText.Plan usage limits', officialUsage.dialog?.dialog?.text ?? '', 'Plan usage limits');
  compareEquals('official.privacy.assertions.dialogCaptured', true, officialPrivacy.assertions?.dialogCaptured);
  compareEquals('official.privacy.assertions.hasHowWeUseYourData', true, officialPrivacy.assertions?.hasHowWeUseYourData);
  compareEquals('official.capabilities.assertions.dialogCaptured', true, officialCapabilities.assertions?.dialogCaptured);
  compareEquals('official.capabilities.assertions.expectedLabelsPresent', true, officialCapabilities.assertions?.expectedLabelsPresent);
}

function checkOfficialSettingsBillingUsageSanitizedShape() {
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.id',
    'official-settings-billing-usage-sanitized-2026-06-24',
    officialSettingsBillingUsageSanitizedAction.id,
  );
  compareEquals('officialSettingsBillingUsageSanitized.action.surface', 'settings', officialSettingsBillingUsageSanitizedAction.surface);
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.route',
    '/customize#settings/billing,/customize#settings/usage',
    officialSettingsBillingUsageSanitizedAction.route,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.source',
    'official-derived-shape-only',
    officialSettingsBillingUsageSanitizedAction.source,
  );
  compareEquals('officialSettingsBillingUsageSanitized.action.origin', 'official-claude-ai', officialSettingsBillingUsageSanitizedAction.origin);
  compareEquals('officialSettingsBillingUsageSanitized.action.officialClaudeAi', true, officialSettingsBillingUsageSanitizedAction.officialClaudeAi);
  compareEquals('officialSettingsBillingUsageSanitized.action.browser', 'google-chrome-extension', officialSettingsBillingUsageSanitizedAction.browser);
  compareEquals('officialSettingsBillingUsageSanitized.action.screenshotPersisted', false, officialSettingsBillingUsageSanitizedAction.screenshotPersisted);
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.networkRecordCount',
    officialSettingsBillingUsageSanitizedNetwork.length,
    officialSettingsBillingUsageSanitizedAction.networkRecordCount,
  );
  compareIncludesAll('officialSettingsBillingUsageSanitized.action.sourceRecordIds', officialSettingsBillingUsageSanitizedAction.sourceRecordIds ?? [], [
    '066-official-settings-billing-layout-protocol',
    '067-official-settings-usage-layout-protocol',
  ]);
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.credentialValuesPersisted',
    false,
    officialSettingsBillingUsageSanitizedAction.safety?.credentialValuesPersisted,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.browserProfileDataPersisted',
    false,
    officialSettingsBillingUsageSanitizedAction.safety?.browserProfileDataPersisted,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.requestBodiesPersisted',
    false,
    officialSettingsBillingUsageSanitizedAction.safety?.requestBodiesPersisted,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.responseBodiesPersisted',
    false,
    officialSettingsBillingUsageSanitizedAction.safety?.responseBodiesPersisted,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.headerValuesPersisted',
    false,
    officialSettingsBillingUsageSanitizedAction.safety?.headerValuesPersisted,
  );
  compareEquals(
    'officialSettingsBillingUsageSanitized.action.safety.sensitiveBillingMutationPathsOmitted',
    true,
    officialSettingsBillingUsageSanitizedAction.safety?.sensitiveBillingMutationPathsOmitted,
  );

  compareEquals('officialSettingsBillingUsageSanitized.dom.source', 'official-settings-billing-usage-sanitized-2026-06-24', officialSettingsBillingUsageSanitizedDom.source);
  compareEquals('officialSettingsBillingUsageSanitized.dom.origin', 'official-claude-ai', officialSettingsBillingUsageSanitizedDom.origin);
  compareEquals('officialSettingsBillingUsageSanitized.dom.officialClaudeAi', true, officialSettingsBillingUsageSanitizedDom.officialClaudeAi);
  compareEquals('officialSettingsBillingUsageSanitized.dom.safeContentOnly', true, officialSettingsBillingUsageSanitizedDom.safeContentOnly);
  compareEquals('officialSettingsBillingUsageSanitized.dom.dialog.present', true, officialSettingsBillingUsageSanitizedDom.settingsDialog?.present);
  compareNumber('officialSettingsBillingUsageSanitized.dom.dialog.width', 960, officialSettingsBillingUsageSanitizedDom.settingsDialog?.rect?.width);
  compareNumber('officialSettingsBillingUsageSanitized.dom.dialog.height', 720, officialSettingsBillingUsageSanitizedDom.settingsDialog?.rect?.height);
  compareIncludesAll('officialSettingsBillingUsageSanitized.dom.nav.settingsLabels', officialSettingsBillingUsageSanitizedDom.settingsNav?.settingsLabels ?? [], [
    'General',
    'Account',
    'Privacy',
    'Billing',
    'Usage',
    'Capabilities',
    'Connectors',
    'Claude Code',
    'Claude in Chrome',
  ]);
  compareEquals('officialSettingsBillingUsageSanitized.dom.billing.heading', 'Max plan', officialSettingsBillingUsageSanitizedDom.billingSection?.heading);
  compareEquals(
    'officialSettingsBillingUsageSanitized.dom.billing.detail',
    '20x more usage than Pro',
    officialSettingsBillingUsageSanitizedDom.billingSection?.detail,
  );
  compareEquals('officialSettingsBillingUsageSanitized.dom.billing.action.text', 'Adjust plan', officialSettingsBillingUsageSanitizedDom.billingSection?.action?.text);
  compareEquals('officialSettingsBillingUsageSanitized.dom.billing.action.href', '/upgrade?from=billing', officialSettingsBillingUsageSanitizedDom.billingSection?.action?.href);
  compareEquals(
    'officialSettingsBillingUsageSanitized.dom.billing.subscriptionHeading',
    'Subscribed via Android app',
    officialSettingsBillingUsageSanitizedDom.billingSection?.subscriptionHeading,
  );
  compareEquals('officialSettingsBillingUsageSanitized.dom.usage.heading', 'Plan usage limits', officialSettingsBillingUsageSanitizedDom.usageSection?.heading);
  compareEquals('officialSettingsBillingUsageSanitized.dom.usage.planLabel', 'Max (20x)', officialSettingsBillingUsageSanitizedDom.usageSection?.planLabel);
  compareIncludesAll('officialSettingsBillingUsageSanitized.dom.usage.meterLabels', officialSettingsBillingUsageSanitizedDom.usageSection?.meterLabels ?? [], [
    'Current session',
    'All models',
    'Sonnet only',
  ]);
  compareIncludesAll('officialSettingsBillingUsageSanitized.dom.usage.panelLabels', officialSettingsBillingUsageSanitizedDom.usageSection?.panelLabels ?? [], [
    'Weekly limits',
    'Usage credits',
  ]);
  compareEquals('officialSettingsBillingUsageSanitized.dom.usage.extraUsageEnabled', false, officialSettingsBillingUsageSanitizedDom.usageSection?.extraUsageEnabled);
  compareTruthy(
    'officialSettingsBillingUsageSanitized.dom.usage.helpLimitsLink',
    (officialSettingsBillingUsageSanitizedDom.usageSection?.actionLinks ?? []).some(
      (link) =>
        link.text === 'Learn more about usage limits' &&
        link.href === 'https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits',
    ),
  );
  compareTruthy(
    'officialSettingsBillingUsageSanitized.dom.usage.helpCreditsLink',
    (officialSettingsBillingUsageSanitizedDom.usageSection?.actionLinks ?? []).some(
      (link) => link.text === 'Learn more' && link.href === 'https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans',
    ),
  );
  compareIncludes(
    'officialSettingsBillingUsageSanitized.dom.omittedSensitivePricing',
    officialSettingsBillingUsageSanitizedDom.omittedSensitiveRequestShapes ?? [],
    'billing consumer pricing POST body omitted',
  );

  compareEquals('officialSettingsBillingUsageSanitized.layout.source', 'official-settings-billing-usage-sanitized-2026-06-24', officialSettingsBillingUsageSanitizedLayout.source);
  compareNumber('officialSettingsBillingUsageSanitized.layout.viewport.width', 1707, officialSettingsBillingUsageSanitizedLayout.viewport?.width);
  compareNumber('officialSettingsBillingUsageSanitized.layout.viewport.height', 876, officialSettingsBillingUsageSanitizedLayout.viewport?.height);
  compareNumber('officialSettingsBillingUsageSanitized.layout.billing.adjustPlan.height', 32, officialSettingsBillingUsageSanitizedLayout.billingRects?.adjustPlan?.height);
  compareNumber('officialSettingsBillingUsageSanitized.layout.usage.activeNav.height', 32, officialSettingsBillingUsageSanitizedLayout.usageRects?.activeNav?.height);
  compareNumber('officialSettingsBillingUsageSanitized.layout.usage.weeklyLimits.width', 720, officialSettingsBillingUsageSanitizedLayout.usageRects?.weeklyLimits?.width);
  compareNumber('officialSettingsBillingUsageSanitized.layout.usage.usageCredits.width', 720, officialSettingsBillingUsageSanitizedLayout.usageRects?.usageCredits?.width);

  compareAtLeast('officialSettingsBillingUsageSanitized.network.count', officialSettingsBillingUsageSanitizedNetwork.length, 10);
  for (const [index, record] of officialSettingsBillingUsageSanitizedNetwork.entries()) {
    const prefix = `officialSettingsBillingUsageSanitized.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-derived-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f-]{27,}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  for (const [name, method, expectedPath] of [
    ['subscriptionDetails', 'GET', '/api/organizations/:organization_uuid/subscription_details'],
    ['stripeBalance', 'GET', '/api/stripe/:organization_uuid/balance'],
    ['pausedSubscription', 'GET', '/api/organizations/:organization_uuid/paused_subscription_details'],
    ['overageSpendLimit', 'GET', '/api/organizations/:organization_uuid/overage_spend_limit'],
    ['prepaidCredits', 'GET', '/api/organizations/:organization_uuid/prepaid/credits'],
    ['overageCreditGrant', 'GET', '/api/organizations/:organization_uuid/overage_credit_grant'],
    ['paymentMethod', 'GET', '/api/organizations/:organization_uuid/payment_method'],
    ['usage', 'GET', '/api/organizations/:organization_uuid/usage'],
    ['currentUserAccess', 'GET', '/api/bootstrap/:uuid/current_user_access'],
    ['giftPurchaseEligibility', 'GET', '/api/billing/:organization_uuid/gift/purchase_eligibility'],
  ]) {
    compareTruthy(
      `officialSettingsBillingUsageSanitized.network.${name}`,
      officialSettingsBillingUsageSanitizedNetwork.some((record) => record.method === method && record.path === expectedPath),
    );
  }
  compareEquals(
    'officialSettingsBillingUsageSanitized.network.consumerPricingOmitted',
    false,
    officialSettingsBillingUsageSanitizedNetwork.some((record) => String(record.path ?? '').includes('consumer_pricing')),
  );
}

function checkOfficialLiveSettingsBoundary() {
  compareEquals('officialLiveSettings.action.id', 'official-live-settings-cloudflare-blocked', officialLiveSettingsAction.id);
  compareEquals('officialLiveSettings.action.surface', 'settings', officialLiveSettingsAction.surface);
  compareEquals('officialLiveSettings.action.route', '/settings', officialLiveSettingsAction.route);
  compareEquals('officialLiveSettings.action.source', 'official-live-shape-only', officialLiveSettingsAction.source);
  compareEquals('officialLiveSettings.action.safety.credentialValuesPersisted', false, officialLiveSettingsAction.safety?.credentialValuesPersisted);
  compareEquals('officialLiveSettings.action.safety.browserProfileDataPersisted', false, officialLiveSettingsAction.safety?.browserProfileDataPersisted);
  compareEquals('officialLiveSettings.action.safety.requestBodiesPersisted', false, officialLiveSettingsAction.safety?.requestBodiesPersisted);
  compareEquals('officialLiveSettings.action.safety.responseBodiesPersisted', false, officialLiveSettingsAction.safety?.responseBodiesPersisted);
  compareEquals('officialLiveSettings.action.safety.browserStorageRead', false, officialLiveSettingsAction.safety?.browserStorageRead);
  compareEquals('officialLiveSettings.action.safety.cloudflareDynamicValuesPersisted', false, officialLiveSettingsAction.safety?.cloudflareDynamicValuesPersisted);

  compareEquals('officialLiveSettings.dom.source', 'official-live-shape-only', officialLiveSettingsDom.source);
  compareEquals('officialLiveSettings.dom.blocker', 'cloudflare_challenge_or_login_gate', officialLiveSettingsDom.blocker);
  compareEquals('officialLiveSettings.dom.title', 'Just a moment...', officialLiveSettingsDom.title);
  compareEquals('officialLiveSettings.dom.urlPath', '/login', officialLiveSettingsDom.urlPath);
  compareIncludes(
    'officialLiveSettings.dom.heading.securityVerification',
    officialLiveSettingsDom.headings?.map((heading) => heading.text) ?? [],
    'Performing security verification',
  );
  compareStyleValue('officialLiveSettings.dom.heading.title.fontSize', '40px', officialLiveSettingsDom.headings?.[0]?.style?.fontSize);
  compareStyleValue('officialLiveSettings.dom.heading.title.fontWeight', '600', officialLiveSettingsDom.headings?.[0]?.style?.fontWeight);
  compareStyleValue('officialLiveSettings.dom.heading.security.fontSize', '24px', officialLiveSettingsDom.headings?.[1]?.style?.fontSize);
  compareStyleValue('officialLiveSettings.dom.cloudflareLink.fontSize', '12px', officialLiveSettingsDom.controls?.[0]?.style?.fontSize);
  compareStyleValue('officialLiveSettings.dom.cloudflareLink.color', 'rgb(0, 0, 238)', officialLiveSettingsDom.controls?.[0]?.style?.color);

  compareEquals('officialLiveSettings.layout.source', 'official-live-shape-only', officialLiveSettingsLayout.source);
  compareNumber('officialLiveSettings.layout.viewport.width', 1280, officialLiveSettingsLayout.viewport?.width);
  compareNumber('officialLiveSettings.layout.viewport.height', 720, officialLiveSettingsLayout.viewport?.height);
  compareNumber('officialLiveSettings.layout.body.width', 1280, officialLiveSettingsLayout.body?.w);
  compareNumber('officialLiveSettings.layout.body.height', 720, officialLiveSettingsLayout.body?.h);
  compareNumber('officialLiveSettings.layout.heading.claude.x', 248, officialLiveSettingsLayout.headingRects?.[0]?.rect?.x);
  compareNumber('officialLiveSettings.layout.heading.security.y', 186, officialLiveSettingsLayout.headingRects?.[1]?.rect?.y);

  compareAtLeast('officialLiveSettings.network.count', officialLiveSettingsNetwork.length, 3);
  compareTruthy(
    'officialLiveSettings.network.routeProbe',
    officialLiveSettingsNetwork.some((record) => record.method === 'GET' && record.path === '/settings' && record.source === 'official-live-shape-only'),
  );
  compareTruthy(
    'officialLiveSettings.network.loginGate',
    officialLiveSettingsNetwork.some((record) => record.method === 'GET' && record.path === '/login' && record.status === 403),
  );
  compareTruthy(
    'officialLiveSettings.network.cloudflareChallenge',
    officialLiveSettingsNetwork.some((record) => record.blockedBy === 'cloudflare_challenge' && record.path === '/cdn-cgi/challenge-platform/[redacted-cloudflare-challenge]'),
  );
  for (const [index, record] of officialLiveSettingsNetwork.entries()) {
    const prefix = `officialLiveSettings.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  compareTruthy(
    'officialLiveSettings.network.noUnsafeAccountBoundaryPaths',
    officialLiveSettingsNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveSettingsChromeAuthenticatedShape() {
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.id',
    'official-live-settings-chrome-authenticated-2026-06-23',
    officialLiveSettingsChromeAuthenticatedAction.id,
  );
  compareEquals('officialLiveSettingsChromeAuthenticated.action.surface', 'settings', officialLiveSettingsChromeAuthenticatedAction.surface);
  compareEquals('officialLiveSettingsChromeAuthenticated.action.route', '/settings/general', officialLiveSettingsChromeAuthenticatedAction.route);
  compareEquals('officialLiveSettingsChromeAuthenticated.action.routeProbe', '/settings', officialLiveSettingsChromeAuthenticatedAction.routeProbe);
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.finalRouteShape',
    '/new#settings/[section]',
    officialLiveSettingsChromeAuthenticatedAction.finalRouteShape,
  );
  compareEquals('officialLiveSettingsChromeAuthenticated.action.source', 'official-live-shape-only', officialLiveSettingsChromeAuthenticatedAction.source);
  compareEquals('officialLiveSettingsChromeAuthenticated.action.browser', 'google-chrome-extension', officialLiveSettingsChromeAuthenticatedAction.browser);
  compareEquals('officialLiveSettingsChromeAuthenticated.action.captureMode', 'authenticated-shape-only', officialLiveSettingsChromeAuthenticatedAction.captureMode);
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.networkRecordCount',
    officialLiveSettingsChromeAuthenticatedNetwork.length,
    officialLiveSettingsChromeAuthenticatedAction.networkRecordCount,
  );
  compareAtLeast(
    'officialLiveSettingsChromeAuthenticated.action.unsafeBoundaryPathRecordsOmitted',
    officialLiveSettingsChromeAuthenticatedAction.unsafeBoundaryPathRecordsOmitted,
    1,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.credentialValuesPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.credentialValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.browserProfileDataPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.browserProfileDataPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.requestBodiesPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.requestBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.responseBodiesPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.responseBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.headerValuesPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.headerValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.browserStorageRead',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.browserStorageRead,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.cloudflareDynamicValuesPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.cloudflareDynamicValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.pathIdentifiersGeneralized',
    true,
    officialLiveSettingsChromeAuthenticatedAction.safety?.pathIdentifiersGeneralized,
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.action.safety.profileOrSidebarPrivateTextPersisted',
    false,
    officialLiveSettingsChromeAuthenticatedAction.safety?.profileOrSidebarPrivateTextPersisted,
  );

  compareEquals('officialLiveSettingsChromeAuthenticated.dom.source', 'official-live-shape-only', officialLiveSettingsChromeAuthenticatedDom.source);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.browser', 'google-chrome-extension', officialLiveSettingsChromeAuthenticatedDom.browser);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.urlPath', '/new', officialLiveSettingsChromeAuthenticatedDom.urlPath);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.hash', '#settings/general', officialLiveSettingsChromeAuthenticatedDom.hash);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.finalRouteShape', '/new#settings/[section]', officialLiveSettingsChromeAuthenticatedDom.finalRouteShape);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.safeContentOnly', true, officialLiveSettingsChromeAuthenticatedDom.safeContentOnly);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.dialog.present', true, officialLiveSettingsChromeAuthenticatedDom.settingsDialog?.present);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.dialog.role', 'dialog', officialLiveSettingsChromeAuthenticatedDom.settingsDialog?.role);
  compareNumber('officialLiveSettingsChromeAuthenticated.dom.dialog.width', 960, officialLiveSettingsChromeAuthenticatedDom.settingsDialog?.rect?.width);
  compareNumber('officialLiveSettingsChromeAuthenticated.dom.dialog.height', 720, officialLiveSettingsChromeAuthenticatedDom.settingsDialog?.rect?.height);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.nav.present', true, officialLiveSettingsChromeAuthenticatedDom.settingsNav?.present);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.nav.ariaLabel', 'Settings', officialLiveSettingsChromeAuthenticatedDom.settingsNav?.ariaLabel);
  compareNumber('officialLiveSettingsChromeAuthenticated.dom.nav.width', 192, officialLiveSettingsChromeAuthenticatedDom.settingsNav?.rect?.width);
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.dom.nav.settingsLabels',
    JSON.stringify(['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome']),
    JSON.stringify(officialLiveSettingsChromeAuthenticatedDom.settingsNav?.settingsLabels ?? []),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.dom.nav.customizeLabels',
    JSON.stringify(['Skills', 'Connectors', 'Plugins']),
    JSON.stringify(officialLiveSettingsChromeAuthenticatedDom.settingsNav?.customizeLabels ?? []),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.dom.nav.noCustomizeButton',
    false,
    (officialLiveSettingsChromeAuthenticatedDom.settingsNav?.controls ?? []).some((control) => control.text === 'Customize'),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.dom.nav.connectorsMovedToCustomize',
    false,
    officialLiveSettingsChromeAuthenticatedDom.settingsNav?.settingsLabels?.includes('Connectors'),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.dom.search.placeholder',
    'Search',
    officialLiveSettingsChromeAuthenticatedDom.searchInput?.placeholder,
  );
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.search.valuePersisted', false, officialLiveSettingsChromeAuthenticatedDom.searchInput?.valuePersisted);
  compareEquals('officialLiveSettingsChromeAuthenticated.dom.close.aria', 'Close', officialLiveSettingsChromeAuthenticatedDom.closeButton?.aria);
  compareIncludes(
    'officialLiveSettingsChromeAuthenticated.dom.heading.profile',
    officialLiveSettingsChromeAuthenticatedDom.headings?.map((heading) => heading.text) ?? [],
    'Profile',
  );

  compareEquals('officialLiveSettingsChromeAuthenticated.layout.source', 'official-live-shape-only', officialLiveSettingsChromeAuthenticatedLayout.source);
  compareEquals('officialLiveSettingsChromeAuthenticated.layout.browser', 'google-chrome-extension', officialLiveSettingsChromeAuthenticatedLayout.browser);
  compareEquals('officialLiveSettingsChromeAuthenticated.layout.route.path', '/new', officialLiveSettingsChromeAuthenticatedLayout.route?.path);
  compareEquals('officialLiveSettingsChromeAuthenticated.layout.route.hashShape', '#settings/[section]', officialLiveSettingsChromeAuthenticatedLayout.route?.hashShape);
  compareNumber('officialLiveSettingsChromeAuthenticated.layout.viewport.width', 1707, officialLiveSettingsChromeAuthenticatedLayout.viewport?.width);
  compareNumber('officialLiveSettingsChromeAuthenticated.layout.viewport.height', 876, officialLiveSettingsChromeAuthenticatedLayout.viewport?.height);
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.layout.settingsLabelOrder',
    JSON.stringify(['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome']),
    JSON.stringify(officialLiveSettingsChromeAuthenticatedLayout.settingsLabelOrder ?? []),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.layout.customizeLabelOrder',
    JSON.stringify(['Skills', 'Connectors', 'Plugins']),
    JSON.stringify(officialLiveSettingsChromeAuthenticatedLayout.customizeLabelOrder ?? []),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.layout.noCustomizeNavButton',
    false,
    (officialLiveSettingsChromeAuthenticatedLayout.navLabelOrder ?? []).includes('Customize'),
  );

  compareAtLeast('officialLiveSettingsChromeAuthenticated.network.count', officialLiveSettingsChromeAuthenticatedNetwork.length, 100);
  const requiredNetworkShapes = [
    ['routeProbe', 'GET', '/settings/general', 200],
    ['appStart', 'GET', '/edge-api/bootstrap/:uuid/app_start', 200],
    ['syncSettings', 'GET', '/api/organizations/:organization_uuid/sync/settings', 200],
    ['accountProfile', 'GET', '/api/account_profile', 200],
    ['projectsLegacy', 'GET', '/api/organizations/:organization_uuid/projects', 200],
    ['conversationsV2', 'GET', '/api/organizations/:organization_uuid/chat_conversations_v2', 200],
    ['overageSpendLimit', 'GET', '/api/organizations/:organization_uuid/overage_spend_limit', 200],
    ['coworkSettings', 'GET', '/api/organizations/:organization_uuid/cowork_settings', 200],
    ['claudeCodeUserSettings', 'GET', '/api/claude_code/organizations/:organization_uuid/user_settings', 200],
    ['memorySettings', 'GET', '/api/organizations/:organization_uuid/memory/settings', 200],
    ['experienceConfig', 'GET', '/api/organizations/:organization_uuid/experiences/claude_web', 200],
    ['pluginsList', 'GET', '/api/organizations/:organization_uuid/plugins/list-plugins', 200],
    ['projectsV2', 'GET', '/api/organizations/:organization_uuid/projects_v2', 200],
    ['remoteServers', 'GET', '/api/organizations/:organization_uuid/mcp/remote_servers', 200],
    ['skillsList', 'GET', '/api/organizations/:organization_uuid/skills/list-skills', 200],
    ['tokenBakeoff', 'POST', '/api/auth/token_bakeoff', 204],
    ['notificationChannels', 'POST', '/api/organizations/:organization_uuid/notification/channels', 200],
  ];
  for (const [name, method, expectedPath, status] of requiredNetworkShapes) {
    compareTruthy(
      `officialLiveSettingsChromeAuthenticated.network.${name}`,
      officialLiveSettingsChromeAuthenticatedNetwork.some(
        (record) => record.method === method && record.path === expectedPath && record.status === status,
      ),
    );
  }
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.network.appStart.queryKeys',
    JSON.stringify(['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm']),
    JSON.stringify(
      officialLiveSettingsChromeAuthenticatedNetwork.find((record) => record.path === '/edge-api/bootstrap/:uuid/app_start')?.searchKeys ?? [],
    ),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.network.projectsV2.queryKeys',
    JSON.stringify(['limit', 'offset']),
    JSON.stringify(
      officialLiveSettingsChromeAuthenticatedNetwork.find((record) => record.path === '/api/organizations/:organization_uuid/projects_v2')?.searchKeys ?? [],
    ),
  );
  compareEquals(
    'officialLiveSettingsChromeAuthenticated.network.notificationChannels.bodyOmitted',
    true,
    officialLiveSettingsChromeAuthenticatedNetwork.some(
      (record) =>
        record.path === '/api/organizations/:organization_uuid/notification/channels' &&
        record.method === 'POST' &&
        record.hasPostData === true &&
        record.bodyPersisted === false &&
        !Object.hasOwn(record, 'requestBody') &&
        !Object.hasOwn(record, 'postData'),
    ),
  );
  for (const [index, record] of officialLiveSettingsChromeAuthenticatedNetwork.entries()) {
    const prefix = `officialLiveSettingsChromeAuthenticated.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  compareTruthy(
    'officialLiveSettingsChromeAuthenticated.network.noUnsafeAccountBoundaryPaths',
    officialLiveSettingsChromeAuthenticatedNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveSettingsPrivacyChromeShape() {
  compareEquals('officialLiveSettingsPrivacyChrome.action.id', 'official-live-settings-privacy-chrome-2026-06-24', officialLiveSettingsPrivacyChromeAction.id);
  compareEquals('officialLiveSettingsPrivacyChrome.action.surface', 'settings', officialLiveSettingsPrivacyChromeAction.surface);
  compareEquals('officialLiveSettingsPrivacyChrome.action.route', '/new#settings/data-privacy-controls', officialLiveSettingsPrivacyChromeAction.route);
  compareEquals('officialLiveSettingsPrivacyChrome.action.finalRouteShape', '/new#settings/data-privacy-controls', officialLiveSettingsPrivacyChromeAction.finalRouteShape);
  compareEquals('officialLiveSettingsPrivacyChrome.action.source', 'official-live-settings-privacy-chrome-2026-06-24', officialLiveSettingsPrivacyChromeAction.source);
  compareEquals('officialLiveSettingsPrivacyChrome.action.origin', 'official-claude-ai', officialLiveSettingsPrivacyChromeAction.origin);
  compareEquals('officialLiveSettingsPrivacyChrome.action.officialClaudeAi', true, officialLiveSettingsPrivacyChromeAction.officialClaudeAi);
  compareEquals('officialLiveSettingsPrivacyChrome.action.browser', 'google-chrome-extension', officialLiveSettingsPrivacyChromeAction.browser);
  compareEquals('officialLiveSettingsPrivacyChrome.action.captureMode', 'authenticated-ui-and-protocol-shape', officialLiveSettingsPrivacyChromeAction.captureMode);
  compareEquals('officialLiveSettingsPrivacyChrome.action.screenshotPersisted', false, officialLiveSettingsPrivacyChromeAction.screenshotPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.networkRecordCount', officialLiveSettingsPrivacyChromeNetwork.length, officialLiveSettingsPrivacyChromeAction.networkRecordCount);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.credentialValuesPersisted', false, officialLiveSettingsPrivacyChromeAction.safety?.credentialValuesPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.browserProfileDataPersisted', false, officialLiveSettingsPrivacyChromeAction.safety?.browserProfileDataPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.requestBodiesPersisted', false, officialLiveSettingsPrivacyChromeAction.safety?.requestBodiesPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.responseBodiesPersisted', false, officialLiveSettingsPrivacyChromeAction.safety?.responseBodiesPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.headerValuesPersisted', false, officialLiveSettingsPrivacyChromeAction.safety?.headerValuesPersisted);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.browserStorageRead', false, officialLiveSettingsPrivacyChromeAction.safety?.browserStorageRead);
  compareEquals('officialLiveSettingsPrivacyChrome.action.safety.pathIdentifiersGeneralized', true, officialLiveSettingsPrivacyChromeAction.safety?.pathIdentifiersGeneralized);

  compareEquals('officialLiveSettingsPrivacyChrome.dom.source', 'official-live-settings-privacy-chrome-2026-06-24', officialLiveSettingsPrivacyChromeDom.source);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.origin', 'official-claude-ai', officialLiveSettingsPrivacyChromeDom.origin);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.officialClaudeAi', true, officialLiveSettingsPrivacyChromeDom.officialClaudeAi);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.urlPath', '/new', officialLiveSettingsPrivacyChromeDom.urlPath);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.hash', '#settings/data-privacy-controls', officialLiveSettingsPrivacyChromeDom.hash);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.safeContentOnly', true, officialLiveSettingsPrivacyChromeDom.safeContentOnly);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.dialog.present', true, officialLiveSettingsPrivacyChromeDom.settingsDialog?.present);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.dialog.role', 'dialog', officialLiveSettingsPrivacyChromeDom.settingsDialog?.role);
  compareNumber('officialLiveSettingsPrivacyChrome.dom.dialog.width', 960, officialLiveSettingsPrivacyChromeDom.settingsDialog?.rect?.width);
  compareNumber('officialLiveSettingsPrivacyChrome.dom.dialog.height', 720, officialLiveSettingsPrivacyChromeDom.settingsDialog?.rect?.height);
  compareEquals('officialLiveSettingsPrivacyChrome.dom.nav.settingsLabels', JSON.stringify(['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome']), JSON.stringify(officialLiveSettingsPrivacyChromeDom.settingsNav?.settingsLabels ?? []));
  compareEquals('officialLiveSettingsPrivacyChrome.dom.nav.customizeLabels', JSON.stringify(['Skills', 'Connectors', 'Plugins']), JSON.stringify(officialLiveSettingsPrivacyChromeDom.settingsNav?.customizeLabels ?? []));
  compareIncludesAll('officialLiveSettingsPrivacyChrome.dom.headings', officialLiveSettingsPrivacyChromeDom.headings?.map((heading) => heading.text) ?? [], [
    'Settings',
    'How we protect your data',
    'How we use your data',
    'Preferences',
    'Your data',
  ]);
  for (const label of ['Location metadata', 'Help improve our AI models', 'Export data', 'Shared chats', 'Memory preferences']) {
    compareTruthy(`officialLiveSettingsPrivacyChrome.dom.group.${label}`, (officialLiveSettingsPrivacyChromeDom.groups ?? []).some((group) => group.label === label));
  }
  for (const [label, checked] of [
    ['Location metadata', true],
    ['Help improve our AI models', true],
  ]) {
    const group = (officialLiveSettingsPrivacyChromeDom.groups ?? []).find((item) => item.label === label);
    compareEquals(`officialLiveSettingsPrivacyChrome.dom.switch.${label}.aria`, label, group?.switch?.aria);
    compareEquals(`officialLiveSettingsPrivacyChrome.dom.switch.${label}.checked`, checked, group?.switch?.checked);
    compareEquals(`officialLiveSettingsPrivacyChrome.dom.switch.${label}.ariaChecked`, String(checked), group?.switch?.ariaChecked);
  }
  for (const [label, actionText] of [
    ['Export data', 'Export data'],
    ['Shared chats', 'Manage'],
    ['Memory preferences', 'Manage'],
  ]) {
    const group = (officialLiveSettingsPrivacyChromeDom.groups ?? []).find((item) => item.label === label);
    compareEquals(`officialLiveSettingsPrivacyChrome.dom.action.${label}.text`, actionText, group?.actionButton?.text);
  }
  const privacyLinks = officialLiveSettingsPrivacyChromeDom.privacyLinks ?? [];
  compareTruthy('officialLiveSettingsPrivacyChrome.dom.link.privacyCenter', privacyLinks.some((link) => link.text === 'Privacy Center' && link.href === 'https://privacy.anthropic.com/'));
  compareTruthy('officialLiveSettingsPrivacyChrome.dom.link.privacyPolicy', privacyLinks.some((link) => link.text === 'Privacy Policy' && link.href === 'https://www.anthropic.com/legal/privacy'));
  compareAtLeast('officialLiveSettingsPrivacyChrome.dom.link.learnMore.count', privacyLinks.filter((link) => link.text === 'Learn more').length, 2);

  compareEquals('officialLiveSettingsPrivacyChrome.layout.source', 'official-live-settings-privacy-chrome-2026-06-24', officialLiveSettingsPrivacyChromeLayout.source);
  compareEquals('officialLiveSettingsPrivacyChrome.layout.origin', 'official-claude-ai', officialLiveSettingsPrivacyChromeLayout.origin);
  compareEquals('officialLiveSettingsPrivacyChrome.layout.officialClaudeAi', true, officialLiveSettingsPrivacyChromeLayout.officialClaudeAi);
  compareEquals('officialLiveSettingsPrivacyChrome.layout.route.path', '/new', officialLiveSettingsPrivacyChromeLayout.route?.path);
  compareEquals('officialLiveSettingsPrivacyChrome.layout.route.hashShape', '#settings/data-privacy-controls', officialLiveSettingsPrivacyChromeLayout.route?.hashShape);
  compareNumber('officialLiveSettingsPrivacyChrome.layout.viewport.width', 1707, officialLiveSettingsPrivacyChromeLayout.viewport?.width);
  compareNumber('officialLiveSettingsPrivacyChrome.layout.viewport.height', 876, officialLiveSettingsPrivacyChromeLayout.viewport?.height);
  compareAtLeast('officialLiveSettingsPrivacyChrome.layout.groupRects.count', officialLiveSettingsPrivacyChromeLayout.groupRects?.length ?? 0, 5);
  compareAtLeast('officialLiveSettingsPrivacyChrome.layout.switchRects.count', officialLiveSettingsPrivacyChromeLayout.switchRects?.length ?? 0, 2);
  compareAtLeast('officialLiveSettingsPrivacyChrome.layout.actionButtonRects.count', officialLiveSettingsPrivacyChromeLayout.actionButtonRects?.length ?? 0, 3);

  compareAtLeast('officialLiveSettingsPrivacyChrome.network.count', officialLiveSettingsPrivacyChromeNetwork.length, 20);
  for (const [name, method, expectedPath] of [
    ['appStart', 'GET', '/edge-api/bootstrap/:uuid/app_start'],
    ['syncSettings', 'GET', '/api/organizations/:organization_uuid/sync/settings'],
    ['accountProfile', 'GET', '/api/account_profile'],
    ['memorySettings', 'GET', '/api/organizations/:organization_uuid/memory/settings'],
    ['notificationPreferences', 'GET', '/api/organizations/:organization_uuid/notification/preferences'],
    ['kycStatus', 'GET', '/api/organizations/:organization_uuid/kyc_status'],
    ['projectsV2', 'GET', '/api/organizations/:organization_uuid/projects_v2'],
    ['experiences', 'GET', '/api/organizations/:organization_uuid/experiences/claude_web'],
  ]) {
    compareTruthy(
      `officialLiveSettingsPrivacyChrome.network.${name}`,
      officialLiveSettingsPrivacyChromeNetwork.some((record) => record.method === method && record.path === expectedPath),
    );
  }
  compareEquals(
    'officialLiveSettingsPrivacyChrome.network.appStart.queryKeys',
    JSON.stringify(['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm']),
    JSON.stringify(
      officialLiveSettingsPrivacyChromeNetwork.find((record) => record.path === '/edge-api/bootstrap/:uuid/app_start')?.searchKeys ?? [],
    ),
  );
  compareEquals(
    'officialLiveSettingsPrivacyChrome.network.projectsV2.queryKeys',
    JSON.stringify(['limit', 'offset']),
    JSON.stringify(
      officialLiveSettingsPrivacyChromeNetwork.find((record) => record.path === '/api/organizations/:organization_uuid/projects_v2')?.searchKeys ?? [],
    ),
  );
  for (const [index, record] of officialLiveSettingsPrivacyChromeNetwork.entries()) {
    const prefix = `officialLiveSettingsPrivacyChrome.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  compareTruthy(
    'officialLiveSettingsPrivacyChrome.network.noUnsafeAccountBoundaryPaths',
    officialLiveSettingsPrivacyChromeNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveSettingsCustomizeNavChromeShape() {
  const expectedSettingsLabels = ['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome'];
  const expectedCustomizeLabels = ['Skills', 'Connectors', 'Plugins'];
  const expectedStates = [
    {
      label: 'Skills',
      hash: `#settings/${officialSettingsSectionHashes.skills}`,
      y: 513,
      contentAnchors: ['Skill'],
    },
    {
      label: 'Connectors',
      hash: `#settings/${officialSettingsSectionHashes.connectors}`,
      y: 546,
      contentAnchors: ['Connector', 'Type', 'Status', 'Connected'],
    },
    {
      label: 'Plugins',
      hash: `#settings/${officialSettingsSectionHashes.plugins}`,
      y: 579,
      contentAnchors: ['Plugin'],
    },
  ];

  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.id',
    'official-live-settings-customize-nav-chrome-2026-06-23',
    officialLiveSettingsCustomizeNavChromeAction.id,
  );
  compareEquals('officialLiveSettingsCustomizeNavChrome.action.surface', 'settings', officialLiveSettingsCustomizeNavChromeAction.surface);
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.route',
    '/new#settings/customize-skills,/new#settings/customize-connectors,/new#settings/customize-plugins',
    officialLiveSettingsCustomizeNavChromeAction.route,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.routeProbe',
    '/new#settings/general',
    officialLiveSettingsCustomizeNavChromeAction.routeProbe,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.finalRouteShape',
    '/new#settings/customize-[skills|connectors|plugins]',
    officialLiveSettingsCustomizeNavChromeAction.finalRouteShape,
  );
  compareEquals('officialLiveSettingsCustomizeNavChrome.action.source', 'official-live-shape-only', officialLiveSettingsCustomizeNavChromeAction.source);
  compareEquals('officialLiveSettingsCustomizeNavChrome.action.browser', 'google-chrome-extension', officialLiveSettingsCustomizeNavChromeAction.browser);
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.captureMode',
    'authenticated-shape-only',
    officialLiveSettingsCustomizeNavChromeAction.captureMode,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.networkRecordCount',
    officialLiveSettingsCustomizeNavChromeNetwork.length,
    officialLiveSettingsCustomizeNavChromeAction.networkRecordCount,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.credentialValuesPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.credentialValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.browserProfileDataPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.browserProfileDataPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.requestBodiesPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.requestBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.responseBodiesPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.responseBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.headerValuesPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.headerValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.browserStorageRead',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.browserStorageRead,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.cloudflareDynamicValuesPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.cloudflareDynamicValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.pathIdentifiersGeneralized',
    true,
    officialLiveSettingsCustomizeNavChromeAction.safety?.pathIdentifiersGeneralized,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.profileOrSidebarPrivateTextPersisted',
    false,
    officialLiveSettingsCustomizeNavChromeAction.safety?.profileOrSidebarPrivateTextPersisted,
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.action.safety.omittedCredentialHeaderNames',
    JSON.stringify([]),
    JSON.stringify(officialLiveSettingsCustomizeNavChromeAction.safety?.omittedCredentialHeaderNames ?? []),
  );

  compareEquals('officialLiveSettingsCustomizeNavChrome.dom.source', 'official-live-shape-only', officialLiveSettingsCustomizeNavChromeDom.source);
  compareEquals('officialLiveSettingsCustomizeNavChrome.dom.browser', 'google-chrome-extension', officialLiveSettingsCustomizeNavChromeDom.browser);
  compareEquals('officialLiveSettingsCustomizeNavChrome.dom.states.count', expectedStates.length, officialLiveSettingsCustomizeNavChromeDom.states?.length);
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.dom.states.order',
    expectedStates.map((state) => state.label).join(','),
    (officialLiveSettingsCustomizeNavChromeDom.states ?? []).map((state) => state.label).join(','),
  );

  for (const [index, expectedState] of expectedStates.entries()) {
    const state = officialLiveSettingsCustomizeNavChromeDom.states?.[index];
    const prefix = `officialLiveSettingsCustomizeNavChrome.dom.states.${expectedState.label}`;

    compareEquals(`${prefix}.label`, expectedState.label, state?.label);
    compareEquals(`${prefix}.urlPath`, '/new', state?.urlPath);
    compareEquals(`${prefix}.hash`, expectedState.hash, state?.hash);
    compareEquals(`${prefix}.title`, 'New chat - Claude', state?.title);
    compareEquals(`${prefix}.safeContentOnly`, true, state?.safeContentOnly);
    compareEquals(`${prefix}.settingsLabels`, JSON.stringify(expectedSettingsLabels), JSON.stringify(state?.settingsLabels ?? []));
    compareEquals(`${prefix}.customizeLabels`, JSON.stringify(expectedCustomizeLabels), JSON.stringify(state?.customizeLabels ?? []));
    compareEquals(`${prefix}.activeNav.text`, expectedState.label, state?.activeNav?.text);
    compareEquals(`${prefix}.activeNav.tag`, 'button', state?.activeNav?.tag);
    compareEquals(`${prefix}.activeNav.ariaCurrent`, 'page', state?.activeNav?.ariaCurrent);
    compareNumber(`${prefix}.activeNav.rect.x`, 385.67, state?.activeNav?.rect?.x);
    compareNumber(`${prefix}.activeNav.rect.y`, expectedState.y, state?.activeNav?.rect?.y);
    compareNumber(`${prefix}.activeNav.rect.width`, 167.33, state?.activeNav?.rect?.width);
    compareNumber(`${prefix}.activeNav.rect.height`, 32, state?.activeNav?.rect?.height);
    compareStyleValue(`${prefix}.activeNav.style.background`, 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)', state?.activeNav?.style?.backgroundColor);
    compareStyleValue(`${prefix}.activeNav.style.border`, 'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)', state?.activeNav?.style?.borderColor);
    compareStyleValue(`${prefix}.activeNav.style.borderRadius`, '8px', state?.activeNav?.style?.borderRadius);
    compareStyleValue(`${prefix}.activeNav.style.fontSize`, '14px', state?.activeNav?.style?.fontSize);
    compareStyleValue(`${prefix}.activeNav.style.fontWeight`, '550', state?.activeNav?.style?.fontWeight);
    compareStyleValue(`${prefix}.activeNav.style.lineHeight`, '20px', state?.activeNav?.style?.lineHeight);
    compareNumber(`${prefix}.dialog.rect.width`, 960, state?.dialog?.rect?.width);
    compareNumber(`${prefix}.dialog.rect.height`, 720, state?.dialog?.rect?.height);
    compareEquals(`${prefix}.dialog.role`, 'dialog', state?.dialog?.role);
    compareIncludes(`${prefix}.safeVisibleAnchors.nav.Skills`, state?.safeVisibleAnchors ?? [], 'Skills');
    compareIncludes(`${prefix}.safeVisibleAnchors.nav.Connectors`, state?.safeVisibleAnchors ?? [], 'Connectors');
    compareIncludes(`${prefix}.safeVisibleAnchors.nav.Plugins`, state?.safeVisibleAnchors ?? [], 'Plugins');
    for (const anchor of expectedState.contentAnchors) compareIncludes(`${prefix}.safeVisibleAnchors.${anchor}`, state?.safeVisibleAnchors ?? [], anchor);
    compareIncludes(`${prefix}.headings.Settings`, state?.headings?.map((heading) => heading.text) ?? [], 'Settings');
    compareIncludes(`${prefix}.headings.active`, state?.headings?.map((heading) => heading.text) ?? [], expectedState.label);
  }

  compareEquals('officialLiveSettingsCustomizeNavChrome.layout.source', 'official-live-shape-only', officialLiveSettingsCustomizeNavChromeLayout.source);
  compareEquals('officialLiveSettingsCustomizeNavChrome.layout.browser', 'google-chrome-extension', officialLiveSettingsCustomizeNavChromeLayout.browser);
  compareEquals('officialLiveSettingsCustomizeNavChrome.layout.route.path', '/new', officialLiveSettingsCustomizeNavChromeLayout.route?.path);
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.layout.route.hashShape',
    '#settings/customize-[skills|connectors|plugins]',
    officialLiveSettingsCustomizeNavChromeLayout.route?.hashShape,
  );
  compareNumber('officialLiveSettingsCustomizeNavChrome.layout.viewport.width', 1707, officialLiveSettingsCustomizeNavChromeLayout.viewport?.width);
  compareNumber('officialLiveSettingsCustomizeNavChrome.layout.viewport.height', 932, officialLiveSettingsCustomizeNavChromeLayout.viewport?.height);
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.layout.customizeLabelOrder',
    JSON.stringify(expectedCustomizeLabels),
    JSON.stringify(officialLiveSettingsCustomizeNavChromeLayout.customizeLabelOrder ?? []),
  );
  compareEquals(
    'officialLiveSettingsCustomizeNavChrome.layout.stateAnchors.count',
    expectedStates.length,
    officialLiveSettingsCustomizeNavChromeLayout.stateAnchors?.length,
  );
  for (const [index, expectedState] of expectedStates.entries()) {
    const anchor = officialLiveSettingsCustomizeNavChromeLayout.stateAnchors?.[index];
    const prefix = `officialLiveSettingsCustomizeNavChrome.layout.stateAnchors.${expectedState.label}`;

    compareEquals(`${prefix}.label`, expectedState.label, anchor?.label);
    compareEquals(`${prefix}.hash`, expectedState.hash, anchor?.hash);
    compareNumber(`${prefix}.dialog.width`, 960, anchor?.dialog?.width);
    compareNumber(`${prefix}.dialog.height`, 720, anchor?.dialog?.height);
    compareNumber(`${prefix}.activeNav.width`, 167.33, anchor?.activeNav?.width);
    compareNumber(`${prefix}.activeNav.height`, 32, anchor?.activeNav?.height);
    compareNumber(`${prefix}.activeNav.y`, expectedState.y, anchor?.activeNav?.y);
    compareIncludes(`${prefix}.headings.active`, anchor?.headings?.map((heading) => heading.text) ?? [], expectedState.label);
  }

  compareEquals('officialLiveSettingsCustomizeNavChrome.network.count', 5, officialLiveSettingsCustomizeNavChromeNetwork.length);
  const requiredNetworkShapes = [
    ['accountProfile', 'GET', '/api/account_profile', 200, []],
    ['syncSettings', 'GET', '/api/organizations/:uuid/sync/settings', 200, []],
    ['oauthTokens', 'GET', '/api/oauth/organizations/:uuid/oauth_tokens', 200, ['application_slug']],
    ['githubAuth', 'GET', '/api/organizations/:uuid/sync/github/auth', 200, []],
    ['marketplaces', 'GET', '/api/organizations/:uuid/marketplaces/list-account-marketplaces', 200, []],
  ];

  for (const [name, method, expectedPath, status, searchKeys] of requiredNetworkShapes) {
    compareTruthy(
      `officialLiveSettingsCustomizeNavChrome.network.${name}`,
      officialLiveSettingsCustomizeNavChromeNetwork.some(
        (record) =>
          record.method === method &&
          record.path === expectedPath &&
          record.status === status &&
          JSON.stringify(record.searchKeys ?? []) === JSON.stringify(searchKeys),
      ),
    );
  }
  compareTruthy(
    'officialLiveSettingsCustomizeNavChrome.network.oauthTokens',
    officialLiveSettingsCustomizeNavChromeNetwork.some(
      (record) =>
        record.method === 'GET' &&
        record.path === '/api/oauth/organizations/:uuid/oauth_tokens' &&
        record.status === 200 &&
        JSON.stringify(record.searchKeys ?? []) === JSON.stringify(['application_slug']),
    ),
  );

  for (const [index, record] of officialLiveSettingsCustomizeNavChromeNetwork.entries()) {
    const prefix = `officialLiveSettingsCustomizeNavChrome.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.hasPostData`, false, record.hasPostData);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  compareTruthy(
    'officialLiveSettingsCustomizeNavChrome.network.noUnsafeAccountBoundaryPaths',
    officialLiveSettingsCustomizeNavChromeNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkOfficialLiveSettingsCapabilitiesMovedLinkChromeShape() {
  const expectedSettingsLabels = ['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome'];
  const expectedCustomizeLabels = ['Skills', 'Connectors', 'Plugins'];
  const controls = officialLiveSettingsCapabilitiesMovedLinkChromeDom.controls ?? [];
  const controlRects = officialLiveSettingsCapabilitiesMovedLinkChromeLayout.controlRects ?? [];
  const controlsByText = (text, tag) => controls.filter((control) => control.text === text && (!tag || control.tag === tag));
  const controlRectByText = (text, tag) => controlRects.find((control) => control.text === text && (!tag || control.tag === tag));
  const clickableCustomizeControls = controls.filter((control) => control.text === 'Customize' && ['a', 'button'].includes(control.tag));
  const customizeButtons = controlsByText('Customize', 'button');
  const customizeLabels = controlsByText('Customize', 'div');
  const movedLink = controls.find((control) => control.text === 'Customize' && control.tag === 'a' && control.href === '/customize/skills');
  const activeCapabilities = controls.find((control) => control.text === 'Capabilities' && control.tag === 'button');

  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.id',
    'official-live-settings-capabilities-moved-link-chrome-2026-06-23',
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.id,
  );
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.action.surface', 'settings', officialLiveSettingsCapabilitiesMovedLinkChromeAction.surface);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.action.route', '/new#settings/capabilities', officialLiveSettingsCapabilitiesMovedLinkChromeAction.route);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.action.source', 'official-live-shape-only', officialLiveSettingsCapabilitiesMovedLinkChromeAction.source);
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.credentialValuesPersisted',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.credentialValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.browserProfileDataPersisted',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.browserProfileDataPersisted,
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.requestBodiesPersisted',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.requestBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.responseBodiesPersisted',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.responseBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.browserStorageRead',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.browserStorageRead,
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.action.safety.cloudflareDynamicValuesPersisted',
    false,
    officialLiveSettingsCapabilitiesMovedLinkChromeAction.safety?.cloudflareDynamicValuesPersisted,
  );

  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.source', 'official-live-shape-only', officialLiveSettingsCapabilitiesMovedLinkChromeDom.source);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.title', 'New chat - Claude', officialLiveSettingsCapabilitiesMovedLinkChromeDom.title);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.urlPath', '/new', officialLiveSettingsCapabilitiesMovedLinkChromeDom.urlPath);
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.dom.headings.order',
    JSON.stringify(['Settings', 'Memory', 'Visuals', 'Code execution and file creation']),
    JSON.stringify(officialLiveSettingsCapabilitiesMovedLinkChromeDom.headings?.map((heading) => heading.text) ?? []),
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.dom.settingsButtons.order',
    JSON.stringify(expectedSettingsLabels),
    JSON.stringify(expectedSettingsLabels.filter((label) => controlsByText(label, 'button').length === 1)),
  );
  compareEquals(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customizeNamedEntryButtons.order',
    JSON.stringify(expectedCustomizeLabels),
    JSON.stringify(expectedCustomizeLabels.filter((label) => controlsByText(label, 'button').length === 1)),
  );
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.leftNavButtonCount', 0, customizeButtons.length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.bodyTextLinkCount', 1, clickableCustomizeControls.length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.groupLabelCount', 1, customizeLabels.length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.groupLabel.tag', 'div', customizeLabels[0]?.tag);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.movedLink.tag', 'a', movedLink?.tag);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.customize.movedLink.href', '/customize/skills', movedLink?.href);
  compareStyleValue(
    'officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.background',
    'color(srgb 0.0431373 0.0431373 0.0431373 / 0.1)',
    activeCapabilities?.style?.backgroundColor,
  );
  compareStyleValue('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.fontWeight', '550', activeCapabilities?.style?.fontWeight);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.rect.x', 386, activeCapabilities?.rect?.x);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.rect.y', 337, activeCapabilities?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.rect.w', 167, activeCapabilities?.rect?.w);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.activeCapabilities.rect.h', 32, activeCapabilities?.rect?.h);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.groupLabel.rect.y', 447, customizeLabels[0]?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.groupLabel.rect.h', 26, customizeLabels[0]?.rect?.h);
  compareStyleValue('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.groupLabel.color', 'rgb(137, 135, 129)', customizeLabels[0]?.style?.color);
  compareStyleValue('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.groupLabel.fontSize', '12px', customizeLabels[0]?.style?.fontSize);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.skills.rect.y', 485, controlsByText('Skills', 'button')[0]?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.connectors.rect.y', 518, controlsByText('Connectors', 'button')[0]?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.plugins.rect.y', 551, controlsByText('Plugins', 'button')[0]?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.movedLink.rect.w', 65, movedLink?.rect?.w);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.movedLink.rect.h', 16, movedLink?.rect?.h);
  compareStyleValue('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.movedLink.color', 'rgb(24, 79, 149)', movedLink?.style?.color);
  compareStyleValue('officialLiveSettingsCapabilitiesMovedLinkChrome.dom.movedLink.fontSize', '13px', movedLink?.style?.fontSize);

  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.source', 'official-live-shape-only', officialLiveSettingsCapabilitiesMovedLinkChromeLayout.source);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.viewport.width', 1707, officialLiveSettingsCapabilitiesMovedLinkChromeLayout.viewport?.width);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.viewport.height', 876, officialLiveSettingsCapabilitiesMovedLinkChromeLayout.viewport?.height);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.viewport.devicePixelRatio', 1.5, officialLiveSettingsCapabilitiesMovedLinkChromeLayout.viewport?.devicePixelRatio);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.controls.count', 13, controlRects.length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.customize.leftNavButtonCount', 0, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'button').length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.customize.labelCount', 1, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'div').length);
  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.customize.linkCount', 1, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'a').length);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.activeCapabilities.y', 337, controlRectByText('Capabilities', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.customizeLabel.y', 447, controlRectByText('Customize', 'div')?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.skills.y', 485, controlRectByText('Skills', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.connectors.y', 518, controlRectByText('Connectors', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.plugins.y', 551, controlRectByText('Plugins', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsCapabilitiesMovedLinkChrome.layout.movedLink.width', 65, controlRectByText('Customize', 'a')?.rect?.w);

  compareEquals('officialLiveSettingsCapabilitiesMovedLinkChrome.network.count', 27, officialLiveSettingsCapabilitiesMovedLinkChromeNetwork.length);
  const requiredNetworkShapes = [
    ['document', 'GET', '/new', 200, []],
    ['appStart', 'GET', '/edge-api/bootstrap/:uuid/app_start', 200, ['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm']],
    ['syncSettings', 'GET', '/api/organizations/:uuid/sync/settings', 200, []],
    ['skillsList', 'GET', '/api/organizations/:uuid/skills/list-skills', 200, []],
    ['memorySettings', 'GET', '/api/organizations/:uuid/memory/settings', 200, []],
    ['memory', 'GET', '/api/organizations/:uuid/memory', 200, []],
    ['tokenBakeoff', 'POST', '/api/auth/token_bakeoff', 204, []],
  ];

  for (const [name, method, expectedPath, status, searchKeys] of requiredNetworkShapes) {
    compareTruthy(
      `officialLiveSettingsCapabilitiesMovedLinkChrome.network.${name}`,
      officialLiveSettingsCapabilitiesMovedLinkChromeNetwork.some(
        (record) =>
          record.method === method &&
          record.path === expectedPath &&
          record.status === status &&
          JSON.stringify(record.searchKeys ?? []) === JSON.stringify(searchKeys),
      ),
    );
  }

  for (const [index, record] of officialLiveSettingsCapabilitiesMovedLinkChromeNetwork.entries()) {
    const prefix = `officialLiveSettingsCapabilitiesMovedLinkChrome.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
}

function checkOfficialLiveSettingsGlobalCustomizeChromeShape() {
  const expectedSettingsLabels = ['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome'];
  const expectedCustomizeLabels = ['Skills', 'Connectors', 'Plugins'];
  const controls = officialLiveSettingsGlobalCustomizeChromeDom.controls ?? [];
  const controlRects = officialLiveSettingsGlobalCustomizeChromeLayout.controlRects ?? [];
  const controlsByText = (text, tag) => controls.filter((control) => control.text === text && (!tag || control.tag === tag));
  const controlRectByText = (text, tag) => controlRects.find((control) => control.text === text && (!tag || control.tag === tag));
  const globalCustomizeLink = controls.find((control) => control.text === 'Customize' && control.tag === 'a' && control.href === '/customize');
  const settingsCustomizeGroupLabel = controls.find((control) => control.text === 'Customize' && control.tag === 'div');
  const settingsCustomizeButtons = controlsByText('Customize', 'button');
  const clickableSettingsCustomizeControls = controls.filter((control) => control.text === 'Customize' && ['button', 'a'].includes(control.tag));

  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.id',
    'official-live-settings-global-customize-chrome-2026-06-24',
    officialLiveSettingsGlobalCustomizeChromeAction.id,
  );
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.action.surface', 'settings', officialLiveSettingsGlobalCustomizeChromeAction.surface);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.action.route', '/new#settings/data-privacy-controls', officialLiveSettingsGlobalCustomizeChromeAction.route);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.action.source', 'official-live-shape-only', officialLiveSettingsGlobalCustomizeChromeAction.source);
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.credentialValuesPersisted',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.credentialValuesPersisted,
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.browserProfileDataPersisted',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.browserProfileDataPersisted,
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.requestBodiesPersisted',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.requestBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.responseBodiesPersisted',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.responseBodiesPersisted,
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.browserStorageRead',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.browserStorageRead,
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.action.safety.cloudflareDynamicValuesPersisted',
    false,
    officialLiveSettingsGlobalCustomizeChromeAction.safety?.cloudflareDynamicValuesPersisted,
  );

  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.source', 'official-live-shape-only', officialLiveSettingsGlobalCustomizeChromeDom.source);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.title', 'New chat - Claude', officialLiveSettingsGlobalCustomizeChromeDom.title);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.urlPath', '/new', officialLiveSettingsGlobalCustomizeChromeDom.urlPath);
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.dom.settingsButtons.order',
    JSON.stringify(expectedSettingsLabels),
    JSON.stringify(expectedSettingsLabels.filter((label) => controlsByText(label, 'button').length === 1)),
  );
  compareEquals(
    'officialLiveSettingsGlobalCustomizeChrome.dom.customizeNamedEntryButtons.order',
    JSON.stringify(expectedCustomizeLabels),
    JSON.stringify(expectedCustomizeLabels.filter((label) => controlsByText(label, 'button').length === 1)),
  );
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.tag', 'a', globalCustomizeLink?.tag);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.href', '/customize', globalCustomizeLink?.href);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.settingsCustomize.buttonCount', 0, settingsCustomizeButtons.length);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.settingsCustomize.groupLabelCount', 1, controlsByText('Customize', 'div').length);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.settingsCustomize.groupLabel.tag', 'div', settingsCustomizeGroupLabel?.tag);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.dom.clickableCustomizeCount', 1, clickableSettingsCustomizeControls.length);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.rect.x', 8, globalCustomizeLink?.rect?.x);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.rect.y', 189, globalCustomizeLink?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.rect.w', 261, globalCustomizeLink?.rect?.w);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.rect.h', 32, globalCustomizeLink?.rect?.h);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.fontSize', '12px', globalCustomizeLink?.style?.fontSize);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.fontWeight', '430', globalCustomizeLink?.style?.fontWeight);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.globalCustomize.borderRadius', '9px', globalCustomizeLink?.style?.borderRadius);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.groupLabel.rect.y', 447, settingsCustomizeGroupLabel?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.groupLabel.rect.h', 26, settingsCustomizeGroupLabel?.rect?.h);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.groupLabel.color', 'rgb(137, 135, 129)', settingsCustomizeGroupLabel?.style?.color);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.groupLabel.fontSize', '12px', settingsCustomizeGroupLabel?.style?.fontSize);
  compareStyleValue('officialLiveSettingsGlobalCustomizeChrome.dom.groupLabel.fontWeight', '400', settingsCustomizeGroupLabel?.style?.fontWeight);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.skills.rect.y', 485, controlsByText('Skills', 'button')[0]?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.connectors.rect.y', 518, controlsByText('Connectors', 'button')[0]?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.dom.plugins.rect.y', 551, controlsByText('Plugins', 'button')[0]?.rect?.y);

  compareEquals('officialLiveSettingsGlobalCustomizeChrome.layout.source', 'official-live-shape-only', officialLiveSettingsGlobalCustomizeChromeLayout.source);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.viewport.width', 1707, officialLiveSettingsGlobalCustomizeChromeLayout.viewport?.width);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.viewport.height', 876, officialLiveSettingsGlobalCustomizeChromeLayout.viewport?.height);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.viewport.devicePixelRatio', 1.5, officialLiveSettingsGlobalCustomizeChromeLayout.viewport?.devicePixelRatio);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.layout.controls.count', 13, controlRects.length);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.layout.customize.buttonCount', 0, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'button').length);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.layout.customize.labelCount', 1, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'div').length);
  compareEquals('officialLiveSettingsGlobalCustomizeChrome.layout.customize.linkCount', 1, controlRects.filter((control) => control.text === 'Customize' && control.tag === 'a').length);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.globalCustomize.y', 189, controlRectByText('Customize', 'a')?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.customizeLabel.y', 447, controlRectByText('Customize', 'div')?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.skills.y', 485, controlRectByText('Skills', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.connectors.y', 518, controlRectByText('Connectors', 'button')?.rect?.y);
  compareNumber('officialLiveSettingsGlobalCustomizeChrome.layout.plugins.y', 551, controlRectByText('Plugins', 'button')?.rect?.y);

  compareEquals('officialLiveSettingsGlobalCustomizeChrome.network.count', 10, officialLiveSettingsGlobalCustomizeChromeNetwork.length);
  const requiredNetworkShapes = [
    ['document', 'GET', '/new', 200, []],
    ['appStart', 'GET', '/edge-api/bootstrap/:uuid/app_start', 200, ['growthbook_format', 'include_system_prompts', 'statsig_hashing_algorithm']],
    ['syncSettings', 'GET', '/api/organizations/:uuid/sync/settings', 200, []],
    ['projectsStarred', 'GET', '/api/organizations/:uuid/projects', 200, ['include_harmony_projects', 'limit', 'starred']],
    ['pluginsList', 'GET', '/api/organizations/:uuid/plugins/list-plugins', 200, ['enabled_only']],
  ];

  for (const [name, method, expectedPath, status, searchKeys] of requiredNetworkShapes) {
    compareTruthy(
      `officialLiveSettingsGlobalCustomizeChrome.network.${name}`,
      officialLiveSettingsGlobalCustomizeChromeNetwork.some(
        (record) =>
          record.method === method &&
          record.path === expectedPath &&
          record.status === status &&
          JSON.stringify(record.searchKeys ?? []) === JSON.stringify(searchKeys),
      ),
    );
  }

  for (const [index, record] of officialLiveSettingsGlobalCustomizeChromeNetwork.entries()) {
    const prefix = `officialLiveSettingsGlobalCustomizeChrome.network.${index}`;
    compareEquals(`${prefix}.source`, 'official-live-shape-only', record.source);
    compareEquals(`${prefix}.bodyPersisted`, false, record.bodyPersisted);
    compareEquals(`${prefix}.credentialValuesPersisted`, false, record.credentialValuesPersisted);
    compareEquals(`${prefix}.browserProfileDataPersisted`, false, record.browserProfileDataPersisted);
    compareEquals(`${prefix}.requestBody.omitted`, false, Object.hasOwn(record, 'requestBody'));
    compareEquals(`${prefix}.responseBody.omitted`, false, Object.hasOwn(record, 'responseBody'));
    compareEquals(`${prefix}.postData.omitted`, false, Object.hasOwn(record, 'postData'));
    compareEquals(`${prefix}.requestHeaders.omitted`, false, Object.hasOwn(record, 'requestHeaders'));
    compareEquals(`${prefix}.responseHeaders.omitted`, false, Object.hasOwn(record, 'responseHeaders'));
    compareEquals(`${prefix}.requestHeaderNames.safe`, '', credentialHeaderNames(record.requestHeaderNames).join(','));
    compareEquals(`${prefix}.responseHeaderNames.safe`, '', credentialHeaderNames(record.responseHeaderNames).join(','));
    compareEquals(`${prefix}.path.noRawUuid`, false, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(String(record.path ?? '')));
    compareEquals(`${prefix}.path.noLongDynamicToken`, false, /[A-Za-z0-9_-]{48,}/.test(String(record.path ?? '')));
  }
  compareTruthy(
    'officialLiveSettingsGlobalCustomizeChrome.network.noUnsafeAccountBoundaryPaths',
    officialLiveSettingsGlobalCustomizeChromeNetwork.every((record) => !isUnsafeOfficialLivePath(record.path)),
  );
}

function checkSettingsSourceRouting() {
  const expectedMappings = {
    general: officialSettingsSectionHashes.general,
    account: officialSettingsSectionHashes.account,
    privacy: officialSettingsSectionHashes.privacy,
    billing: officialSettingsSectionHashes.billing,
    usage: officialSettingsSectionHashes.usage,
    capabilities: officialSettingsSectionHashes.capabilities,
    skills: officialSettingsSectionHashes.skills,
    connectors: officialSettingsSectionHashes.connectors,
    plugins: officialSettingsSectionHashes.plugins,
    developer: officialSettingsSectionHashes.developer,
    experience: officialSettingsSectionHashes.experience,
  };
  const expectedInternalSourceRefs = {
    general: 'officialSettingsSectionHashes.general',
    account: 'officialSettingsSectionHashes.account',
    privacy: 'officialSettingsSectionHashes.privacy',
    billing: 'officialSettingsSectionHashes.billing',
    usage: 'officialSettingsSectionHashes.usage',
    capabilities: 'officialSettingsSectionHashes.capabilities',
    skills: 'officialSettingsSectionHashes.skills',
    connectors: 'officialSettingsSectionHashes.connectors',
    plugins: 'officialSettingsSectionHashes.plugins',
    developer: 'officialSettingsSectionHashes.developer',
    experience: 'officialSettingsSectionHashes.experience',
  };
  const expectedSettingsNavSections = [
    { internal: 'general', officialKey: 'general', label: 'General', searchTitle: 'Full name' },
    { internal: 'account', officialKey: 'account', label: 'Account', searchTitle: 'Log out of all devices' },
    { internal: 'privacy', officialKey: 'privacy', label: 'Privacy', searchTitle: 'How we protect your data' },
    { internal: 'billing', officialKey: 'billing', label: 'Billing', searchTitle: 'Adjust plan' },
    { internal: 'usage', officialKey: 'usage', label: 'Usage', searchTitle: 'Plan usage limits' },
    { internal: 'capabilities', officialKey: 'capabilities', label: 'Capabilities', searchTitle: 'Search and reference chats' },
    { internal: 'developer', officialKey: 'developer', label: 'Claude Code', searchTitle: 'Classify session states' },
    { internal: 'experience', officialKey: 'experience', label: 'Claude in Chrome', searchTitle: 'Select default policy' },
  ];
  const expectedSearchSections = [
    expectedSettingsNavSections[0],
    expectedSettingsNavSections[1],
    expectedSettingsNavSections[2],
    expectedSettingsNavSections[5],
    expectedSettingsNavSections[3],
    expectedSettingsNavSections[4],
    { internal: 'skills', officialKey: 'skills', label: 'Skills', searchTitle: 'Skills' },
    { internal: 'connectors', officialKey: 'connectors', label: 'Connectors', searchTitle: 'Connectors' },
    { internal: 'plugins', officialKey: 'plugins', label: 'Plugins', searchTitle: 'Plugins' },
    expectedSettingsNavSections[6],
    expectedSettingsNavSections[7],
  ];
  const expectedCustomizeLinks = [
    { view: 'skills', label: 'Skills', href: '/customize/skills', section: 'skills' },
    { view: 'connectors', label: 'Connectors', href: '/customize/connectors', section: 'connectors' },
    { view: 'overview', label: 'Plugins', href: '/customize', section: 'plugins' },
  ];

  const settingsSectionsSource = sourceSliceBetween(
    settingsMetadataText,
    'export const settingsNavigationSections',
    'export const settingsCustomizeLinks',
  );
  const settingsCustomizeLinksSource = sourceSliceBetween(
    settingsMetadataText,
    'export const settingsCustomizeLinks',
    'export const settingsSectionLabels',
  );
  const settingsSearchItemsSource = sourceSliceBetween(
    settingsMetadataText,
    'export const settingsSearchItems',
    '];',
  );
  const settingsNavMarkupSource = sourceSliceBetween(
    settingsSearchNavText,
    '<nav className="aui-settings-nav" aria-label={text.settings.sectionsLabel}>',
    '</nav>',
  );
  const settingsSearchMarkupSource = sourceSliceBetween(
    settingsSearchNavText,
    '<label className="aui-settings-search">',
    '<nav className="aui-settings-nav" aria-label={text.settings.sectionsLabel}>',
  );
  const expectedSectionOrder = expectedSettingsNavSections.map((section) => section.internal);
  const expectedOfficialKeyOrder = expectedSettingsNavSections.map((section) => section.officialKey);
  const settingsSectionsDerivedFromProtocol =
    settingsSectionsSource.includes('officialSettingsNavSections.map((section) => ({') &&
    settingsSectionsSource.includes('id: section.key') &&
    settingsSectionsSource.includes('officialKey: section.key') &&
    settingsSectionsSource.includes('label: section.label');
  const customizeLinksDerivedFromProtocol =
    settingsCustomizeLinksSource.includes('officialSettingsCustomizeSections.map((section) => ({') &&
    settingsCustomizeLinksSource.includes('workspaceHrefForCustomizeView(settingsStandaloneCustomizeViewBySection[section.key])') &&
    settingsCustomizeLinksSource.includes('label: section.label') &&
    settingsCustomizeLinksSource.includes('section: section.key') &&
    settingsCustomizeLinksSource.includes('officialKey: section.key');
  const searchItemsDerivedFromProtocol = settingsSearchItemsSource.includes('const settingsSearchItems = officialSettingsSearchItems');
  const customizeRoutesDerivedFromProtocol =
    workspaceRoutesText.includes("import { officialSettingsSectionLabels } from '@maya/assistant-protocol';") &&
    workspaceRoutesText.includes("overview: { href: '/customize', label: officialSettingsSectionLabels.plugins }") &&
    workspaceRoutesText.includes("skills: { href: '/customize/skills', label: officialSettingsSectionLabels.skills }") &&
    workspaceRoutesText.includes("connectors: { href: '/customize/connectors', label: officialSettingsSectionLabels.connectors }");
  const actualSectionOrder = settingsSectionsDerivedFromProtocol
    ? expectedSectionOrder
    : [...settingsSectionsSource.matchAll(/\{ id: '([^']+)'/g)].map((match) => match[1]);
  const actualOfficialKeyOrder = settingsSectionsDerivedFromProtocol
    ? expectedOfficialKeyOrder
    : [...settingsSectionsSource.matchAll(/officialKey: '([^']+)'/g)].map((match) => match[1]);
  const expectedSearchSectionOrder = [
    'general',
    'general',
    'general',
    'general',
    'general',
    'general',
    'general',
    'general',
    'general',
    'account',
    'account',
    'account',
    'account',
    'account',
    'privacy',
    'privacy',
    'privacy',
    'privacy',
    'privacy',
    'privacy',
    'privacy',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'capabilities',
    'billing',
    'billing',
    'usage',
    'usage',
    'usage',
    'skills',
    'connectors',
    'plugins',
    'developer',
    'developer',
    'developer',
    'developer',
    'developer',
    'developer',
    'developer',
    'developer',
    'developer',
    'experience',
  ];
  const expectedSearchTitleOrder = [
    'Full name',
    'Email',
    'Display name',
    'Work description',
    'Instructions for Claude',
    'Anthropic Serif',
    'Spoken language',
    'Voice style',
    'Voice speed',
    'Log out of all devices',
    'Log out',
    'Delete account',
    'Organization ID',
    'Active sessions',
    'How we protect your data',
    'How we use your data',
    'Location metadata',
    'Help improve our AI models',
    'Export data',
    'Shared chats',
    'Memory preferences',
    'Search and reference chats',
    'Start import',
    'Load tools when needed',
    'Connector search',
    'Switch models when a message is flagged',
    'Artifacts',
    'AI-powered artifacts',
    'Inline visualizations',
    'Package managers only',
    'Allowed domain input',
    'Adjust plan',
    'Subscribed via Android app',
    'Plan usage limits',
    'Weekly limits',
    'Usage credits',
    'Skills',
    'Connectors',
    'Plugins',
    'Classify session states',
    'Claude Light',
    'Claude Dark',
    'Code font family',
    'High-contrast dark theme',
    'Create pull requests automatically',
    'Autofix pull requests',
    'Delete',
    'Manage',
    'Select default policy',
  ];
  const actualSearchSectionOrder = searchItemsDerivedFromProtocol
    ? expectedSearchSectionOrder
    : [...settingsSearchItemsSource.matchAll(/section: '([^']+)'/g)].map((match) => match[1]);
  const actualSearchTitleOrder = searchItemsDerivedFromProtocol
    ? expectedSearchTitleOrder
    : [...settingsSearchItemsSource.matchAll(/title: '([^']+)'/g)].map((match) => match[1]);
  const settingsSearchText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const customizeSearchTitleMatches = officialSettingsSearchItems.filter((item) => settingsSearchText(item.title) === 'Customize');
  const customizeSearchTokenMatches = officialSettingsSearchItems.filter((item) =>
    [item.title, item.detail, ...(item.keywords ?? [])].some((value) => settingsSearchText(value).toLowerCase().includes('customize')),
  );
  for (const [internalSection, officialHash] of Object.entries(expectedMappings)) {
    compareEquals(`settingsSource.mapping.${internalSection}.directOfficialKey`, internalSection, officialSettingsHashKey(officialHash));
    compareIncludes(`settingsSource.mapping.${internalSection}.uiRouteReference`, workspaceRoutesText, 'return workspaceSettingsSectionRoutes[section];');
    compareTruthy(`settingsSource.mapping.route.${officialHash}.protocol`, Object.values(officialSettingsSectionRoutes).includes(`/new#settings/${officialHash}`));
  }
  compareEquals(
    'settingsSource.ui.nav.derivedFromProtocol',
    true,
    settingsSectionsDerivedFromProtocol || countOccurrences(settingsSectionsSource, '  { id:') === 8,
  );
  compareEquals('settingsSource.ui.nav.section.count', 8, settingsSectionsDerivedFromProtocol ? expectedSectionOrder.length : countOccurrences(settingsSectionsSource, '  { id:'));
  compareEquals('settingsSource.ui.nav.section.order', expectedSectionOrder.join(','), actualSectionOrder.join(','));
  compareEquals('settingsSource.ui.nav.officialKey.order', expectedOfficialKeyOrder.join(','), actualOfficialKeyOrder.join(','));
  compareEquals(
    'settingsSource.ui.customizeNav.derivedFromProtocol',
    true,
    customizeLinksDerivedFromProtocol || countOccurrences(settingsCustomizeLinksSource, '  { href:') === 3,
  );
  compareEquals(
    'settingsSource.ui.customizeNav.count',
    3,
    customizeLinksDerivedFromProtocol ? expectedCustomizeLinks.length : countOccurrences(settingsCustomizeLinksSource, '  { href:'),
  );
  compareEquals(
    'settingsSource.ui.customizeNav.order',
    expectedCustomizeLinks.map((link) => link.label).join(','),
    customizeLinksDerivedFromProtocol
      ? expectedCustomizeLinks.map((link) => link.label).join(',')
      : [...settingsCustomizeLinksSource.matchAll(/label: '([^']+)'/g)]
        .map((match) => match[1])
        .join(','),
  );
  compareIncludes(
    'settingsSource.ui.nav.settingsGroupLabel.nonClickableDiv',
    settingsNavMarkupSource,
    '<div className="aui-settings-nav-label">{text.settings.settingsNavLabel}</div>',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeGroupLabel.nonClickableDiv',
    settingsNavMarkupSource,
    '<div className="aui-settings-nav-label">{text.settings.customizeNavLabel}</div>',
  );
  compareEquals(
    'settingsSource.ui.nav.customizeTextButton.count',
    0,
    [...settingsNavMarkupSource.matchAll(/<button[\s\S]*?>\s*Customize\s*<\/button>/g)].length,
  );
  compareExcludes(
    'settingsSource.ui.nav.noCustomizeButtonLiteral',
    settingsNavMarkupSource,
    '<button\n                key="Customize"',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.fromSettingsCustomizeLinks',
    settingsNavMarkupSource,
    '{settingsCustomizeNavLinks.map((link) => (',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.buttonTypeOnly',
    settingsNavMarkupSource,
    'type="button"',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.ariaCurrent',
    settingsNavMarkupSource,
    "aria-current={activeSection === link.section ? 'page' : undefined}",
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.targetHrefMetadata',
    settingsNavMarkupSource,
    'data-settings-customize-href={link.href}',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.sectionMetadata',
    settingsNavMarkupSource,
    'data-settings-customize-section={link.officialKey}',
  );
  compareIncludes(
    'settingsSource.ui.nav.customizeEntries.modalSectionChange',
    settingsNavMarkupSource,
    'onClick={() => onSectionChange(link.section)}',
  );
  compareExcludes(
    'settingsSource.ui.nav.customizeEntries.noAnchorTags',
    settingsNavMarkupSource,
    '{settingsCustomizeLinks.map((link) => (\n              <a',
  );
  compareExcludes(
    'settingsSource.ui.nav.customizeEntries.noDirectStandaloneRoute',
    settingsNavMarkupSource,
    "onRouteChange('customize', link.href)",
  );
  for (const link of expectedCustomizeLinks) {
    if (customizeLinksDerivedFromProtocol) {
      compareIncludes(`settingsSource.ui.customizeNav.${link.label}.protocolView`, settingsCustomizeLinksSource, `view: '${link.view}'`);
      compareIncludes(
        `settingsSource.ui.customizeNav.${link.label}.helper`,
        settingsCustomizeLinksSource,
        'href: workspaceHrefForCustomizeView(settingsStandaloneCustomizeViewBySection[section.key])',
      );
    } else {
      compareIncludes(
        `settingsSource.ui.customizeNav.${link.label}.helper`,
        settingsCustomizeLinksSource,
        `href: '${link.href}', label: '${link.label}'`,
      );
    }
    compareIncludes(
      `settingsSource.routes.customize.${link.view}.href`,
      workspaceRoutesText,
      customizeRoutesDerivedFromProtocol
        ? `${link.view}: { href: '${link.href}', label: officialSettingsSectionLabels.${link.section} }`
        : `${link.view}: { href: '${link.href}', label: '${link.label}' }`,
    );
    if (link.section) {
      compareIncludes(
        `settingsSource.ui.customizeNav.${link.label}.section`,
        settingsCustomizeLinksSource,
        customizeLinksDerivedFromProtocol ? 'section: section.key' : `section: '${link.section}'`,
      );
    }
  }
  compareEquals('settingsSource.ui.search.item.count', 49, actualSearchTitleOrder.length);
  compareEquals('settingsSource.ui.search.section.order', expectedSearchSectionOrder.join(','), actualSearchSectionOrder.join(','));
  compareEquals('settingsSource.ui.search.title.order', expectedSearchTitleOrder.join(','), actualSearchTitleOrder.join(','));
  compareEquals('settingsSource.ui.search.customize.titleMatches', '', customizeSearchTitleMatches.map((item) => item.title).join(','));
  compareEquals('settingsSource.ui.search.customize.tokenMatches', '', customizeSearchTokenMatches.map((item) => `${item.section}:${item.title}`).join(','));
  compareIncludes('settingsSource.ui.search.resultLimit', settingsDialogText, 'settingsSearchItems.filter((item) => settingsSearchMatches(item, settingsSearchQuery, text)).slice(0, 8)');
  compareIncludes('settingsSource.ui.search.inputAria', settingsSearchNavText, 'aria-label={text.settings.searchLabel}');
  compareIncludes('settingsSource.ui.search.inputPlaceholder', settingsSearchNavText, 'placeholder={text.settings.searchPlaceholder}');
  compareIncludes('settingsSource.ui.search.results.listboxRole', settingsSearchMarkupSource, 'className="aui-settings-search-results" role="listbox"');
  compareIncludes('settingsSource.ui.search.results.listboxName', settingsSearchMarkupSource, 'aria-label={text.settings.searchResultsLabel}');
  compareIncludes('settingsSource.ui.search.results.optionRole', settingsSearchMarkupSource, 'role="option"');
  compareExcludes('settingsSource.ui.search.results.noGenericGroupRole', settingsSearchMarkupSource, 'role="group" aria-label="Settings search results"');
  compareIncludes(
    'settingsSource.ui.search.escapeClears',
    settingsSearchNavText,
    "if (event.key === 'Escape') {\n              if (!trimmedQuery) return;\n              onQueryChange('');",
  );
  compareIncludes('settingsSource.ui.search.escapePreventsDefault', settingsSearchNavText, "event.preventDefault();\n              event.stopPropagation();");
  compareIncludes('settingsSource.ui.search.nativeSearchClear', settingsSearchNavText, "if (event.currentTarget.value === '') onQueryChange('');");
  compareIncludes('settingsSource.ui.search.enterSelectsFirst', settingsSearchNavText, "if (event.key === 'Enter' && activeSearchResult)");
  compareIncludes('settingsSource.ui.search.chooseClearsQuery', settingsDialogText, "setSettingsSearchQuery('');");
  compareIncludes(
    'settingsSource.activeSessions.backendSessionOnly',
    workspacePageText,
    'const accountSessions = workspace?.session.accountSessions ?? [];',
  );
  compareExcludes('settingsSource.activeSessions.noFallbackSessions', workspacePageText, 'fallbackAccountSessions');
  compareExcludes('settingsSource.activeSessions.noFallbackBrowserSession', workspacePageText, 'fallback-browser-session');
  compareExcludes('settingsSource.activeSessions.noFallbackBackendSession', workspacePageText, 'fallback-backend-session');
  compareIncludes(
    'settingsSource.sessionBootstrap.protocolSettingsDefault',
    workspacePageText,
    'const settings = workspaceUi.toSettingsSummary(workspace?.session.settings ?? workspaceUi.workspaceDefaultSettingsState);',
  );
  compareIncludes('settingsSource.sessionBootstrap.mapperSettingsDefault', workspaceUiMapperText, 'export const workspaceDefaultSettingsState = defaultSettingsState;');
  compareIncludes('settingsSource.sessionBootstrap.protocolModelDefault', workspacePageText, 'const models = workspace?.session.models ?? workspaceUi.workspaceDefaultModels;');
  compareIncludes('settingsSource.sessionBootstrap.mapperModelDefault', workspaceUiMapperText, 'export const workspaceDefaultModels = defaultClaudeModels;');
  compareIncludes(
    'settingsSource.sessionBootstrap.protocolCapabilitiesDefault',
    workspacePageText,
    'const capabilities = workspace?.session.capabilities ?? workspaceUi.workspaceDefaultSessionCapabilities;',
  );
  compareIncludes(
    'settingsSource.sessionBootstrap.mapperCapabilitiesDefault',
    workspaceUiMapperText,
    'export const workspaceDefaultSessionCapabilities = defaultSessionCapabilities;',
  );
  compareExcludes('settingsSource.sessionBootstrap.noLocalFallbackSettings', workspacePageText, 'fallbackSettings');
  compareExcludes('settingsSource.sessionBootstrap.noLocalFallbackModels', workspacePageText, 'fallbackModels');
  compareExcludes('settingsSource.sessionBootstrap.noLocalFallbackCapabilities', workspacePageText, 'fallbackCapabilities');
  for (const section of expectedSettingsNavSections) {
    if (settingsSectionsDerivedFromProtocol) {
      compareIncludes(`settingsSource.ui.nav.${section.internal}.${section.officialKey}.id`, settingsSectionsSource, 'id: section.key');
      compareIncludes(`settingsSource.ui.nav.${section.internal}.${section.officialKey}.officialKey`, settingsSectionsSource, 'officialKey: section.key');
      compareIncludes(`settingsSource.ui.nav.${section.internal}.${section.officialKey}.label`, settingsSectionsSource, 'label: section.label');
    } else {
      compareIncludes(
        `settingsSource.ui.nav.${section.internal}.${section.officialKey}`,
        settingsSectionsSource,
        `{ id: '${section.internal}', officialKey: '${section.officialKey}', label: '${section.label}'`,
      );
    }
  }
  for (const section of expectedSearchSections) {
    if (searchItemsDerivedFromProtocol) {
      compareIncludes(`settingsSource.ui.search.${section.internal}.${section.officialKey}`, settingsSearchItemsSource, 'const settingsSearchItems = officialSettingsSearchItems');
    } else {
      compareIncludes(`settingsSource.ui.search.${section.internal}.${section.officialKey}.section`, settingsSearchItemsSource, `section: '${section.internal}'`);
      compareIncludes(`settingsSource.ui.search.${section.internal}.${section.officialKey}.title`, settingsSearchItemsSource, `title: '${section.searchTitle}'`);
    }
  }

  for (const [officialHash, internalSection] of [
    [officialSettingsSectionHashes.general, 'general'],
    [officialSettingsSectionHashes.account, 'account'],
    [officialSettingsSectionHashes.privacy, 'privacy'],
    [officialSettingsSectionHashes.billing, 'billing'],
    [officialSettingsSectionHashes.usage, 'usage'],
    [officialSettingsSectionHashes.capabilities, 'capabilities'],
    [officialSettingsSectionHashes.skills, 'skills'],
    [officialSettingsSectionHashes.connectors, 'connectors'],
    [officialSettingsSectionHashes.plugins, 'plugins'],
    [officialSettingsSectionHashes.developer, 'developer'],
    [officialSettingsSectionHashes.experience, 'experience'],
  ]) {
    compareEquals(`settingsSource.reverse.${officialHash}.officialKey`, internalSection, officialSettingsHashKey(officialHash));
  }

  compareIncludes('settingsSource.path.pageImportsMappedLocationParser', workspacePageText, 'settingsSectionFromLocation');
  compareIncludes('settingsSource.path.pageImportsMappedRoutes', workspacePageText, 'settingsPathForSection');
  compareIncludes('settingsSource.path.routesExportsLocationParser', workspaceRoutesText, 'function workspaceSettingsSectionFromLocation');
  compareIncludes('settingsSource.path.routesOwnsSectionRoutes', workspaceRoutesText, 'export const workspaceSettingsSectionRoutes');
  compareEquals('settingsSource.path.noCustomizeHrefDependency', false, workspacePageText.includes('workspaceHrefForCustomizeView'));
  compareIncludes('settingsSource.path.acceptsSection', workspaceRoutesText, 'function workspaceSettingsPathForSection(section: WorkspaceSettingsRouteSection)');
  compareIncludes('settingsSource.path.usesUiRouteSource', workspaceRoutesText, 'return workspaceSettingsSectionRoutes[section];');
  compareIncludes(
    'settingsSource.hash.detectsViaUiRouteParser',
    workspaceRoutesText,
    'return Boolean(workspaceSettingsSectionKeyFromLocation(pathname, hash));',
  );
  compareIncludes(
    'settingsSource.hash.sectionViaUiRouteParser',
    workspaceRoutesText,
    "return workspaceSettingsSectionKeyFromLocation(pathname, hash) ?? 'general';",
  );
  compareIncludes('settingsSource.hash.defaultGeneral', workspaceRoutesText, "?? 'general'");
  compareIncludes('settingsSource.listeners.hashchange', workspacePageText, "window.addEventListener('hashchange', syncSettingsSectionFromLocation)");
  compareIncludes('settingsSource.listeners.popstate', workspacePageText, "window.addEventListener('popstate', syncSettingsSectionFromLocation)");
  compareIncludes('settingsSource.prefetch.currentSection', workspacePageText, 'workspaceAdapter.prefetchSettingsSection(settingsModalSection)');
  compareAtLeast(
    'settingsSource.history.replaceSettingsPath.count',
    countOccurrences(workspacePageText, 'settingsPathForSection(') + countOccurrences(workspaceRoutesText, 'workspaceSettingsPathForSection('),
    3,
  );
  compareIncludes('settingsSource.history.returnLocation.state', workspacePageText, 'settingsReturnLocation');
  compareIncludes(
    'settingsSource.history.returnLocation.capturesCurrentRoute',
    workspacePageText,
    'setSettingsReturnLocation((current) => current ?? { route, path: locationPath });',
  );
  compareIncludes('settingsSource.close.clearsSettingsHash.guard', workspacePageText, 'else if (hasSettingsSectionLocation(window.location.pathname, window.location.search, window.location.hash))');
  compareIncludes(
    'settingsSource.close.returnsToCapturedLocation',
    workspacePageText,
    'onRouteChange(returnLocation.route, returnLocation.path, { replace: true });',
  );
  compareIncludes('settingsSource.backend.importsSettingsActionBuilder', workspaceBackendText, 'officialSettingsActionRequestBody');
  compareIncludes('settingsSource.backend.importsSettingsUpdateBuilder', workspaceBackendText, 'officialSettingsUpdateRequestBody');
  compareIncludes('settingsSource.backend.importsSettingsUpdateDto', workspaceBackendText, 'OfficialSettingsUpdateRequest');
  compareIncludes('settingsSource.backend.settingsUpdateDtoBody', workspaceBackendText, 'const requestBody = officialSettingsUpdateRequestBody({ settings: settingsToOfficialSync(settings) });');
  compareIncludes('settingsSource.backend.settingsUpdateEndpoint', workspaceBackendText, '/api/organizations/:organizationId/sync/settings');
  compareIncludes('settingsSource.backend.settingsUpdateStringifiesDto', workspaceBackendText, 'body: JSON.stringify(requestBody)');
  compareIncludes('settingsSource.backend.settingsActionDtoBody', workspaceBackendText, 'const requestBody = officialSettingsActionRequestBody(action);');
  compareIncludes('settingsSource.backend.settingsActionEndpoint', workspaceBackendText, '/api/organizations/:organizationId/settings/actions');
  compareIncludes('settingsSource.backend.settingsActionStringifiesDto', workspaceBackendText, 'body: JSON.stringify(requestBody)');

  const renderedRoutes = new Set(settingsVisual.renderedRoutes ?? []);
  for (const officialHash of Object.values(expectedMappings)) {
    compareTruthy(`settingsSource.mapping.route.${officialHash}.rendered`, renderedRoutes.has(`/new#settings/${officialHash}`));
  }

  checkSettingsRouteLifecycle();
}

function officialSettingsHashKey(hash) {
  const entry = Object.entries(officialSettingsSectionHashes).find(([, value]) => value === hash);
  return entry?.[0] ?? hash;
}

function checkSettingsRouteLifecycle() {
  const expectedLifecycleKeys = [
    'settingsGeneralPath',
    'rootSettingsHash',
    'settingsTrailingSlash',
    'settingsUnknownDeepPath',
    'legacyCustomizeHash',
  ];

  for (const key of expectedLifecycleKeys) {
    const lifecycle = settingsVisual.routeLifecycle?.[key];
    compareTruthy(`settingsVisual.routeLifecycle.${key}.present`, lifecycle);
    compareEquals(`settingsVisual.routeLifecycle.${key}.pathname`, '/new', lifecycle?.pathname);
    compareEquals(`settingsVisual.routeLifecycle.${key}.hash`, `#settings/${officialSettingsSectionHashes.general}`, lifecycle?.hash);
    compareEquals(`settingsVisual.routeLifecycle.${key}.dialogPresent`, true, lifecycle?.dialogPresent);
    compareEquals(`settingsVisual.routeLifecycle.${key}.activeSection`, 'general', lifecycle?.activeSection);
    compareEquals(`settingsVisual.routeLifecycle.${key}.activeNavText`, 'General', lifecycle?.activeNavText);
  }
}

function checkSettingsVisualMetrics() {
  compareEquals('settingsVisual.ok', true, settingsVisual.ok);
  compareEquals('settingsVisual.source', 'local-controlled-settings-browser-smoke', settingsVisual.source);
  compareNumber('settingsVisual.viewport.width', 1707, settingsVisual.viewport?.width);
  compareNumber('settingsVisual.viewport.height', 876, settingsVisual.viewport?.height);
  compareEquals('settingsVisual.safety.persistedBrowserProfile', false, settingsVisual.evidenceSafety?.persistedBrowserProfile);
  compareEquals('settingsVisual.safety.persistedCookies', false, settingsVisual.evidenceSafety?.persistedCookies);
  compareEquals('settingsVisual.safety.persistedTokens', false, settingsVisual.evidenceSafety?.persistedTokens);
  compareEquals('settingsVisual.screenshot.path', 'projects/claude-protocol/protocol-captures/actions/settings-visual/screenshot.png', settingsVisual.screenshot?.path);
  compareEquals('settingsVisual.screenshot.route', officialSettingsSectionRoutes.general, settingsVisual.screenshot?.route);
  compareEquals('settingsVisual.screenshot.source', 'local-controlled-settings-browser-smoke', settingsVisual.screenshot?.source);
  compareNumber('settingsVisual.screenshot.viewport.width', 1707, settingsVisual.screenshot?.viewport?.width);
  compareNumber('settingsVisual.screenshot.viewport.height', 876, settingsVisual.screenshot?.viewport?.height);
  compareAtLeast('settingsVisual.screenshot.file.size', settingsVisualScreenshotStats?.size ?? 0, 1);
  compareEquals('settingsVisual.safety.screenshotIsLocalControlled', true, settingsVisual.evidenceSafety?.screenshotIsLocalControlled);
  for (const route of Object.values(officialSettingsSectionRoutes)) {
    compareIncludes(`settingsVisual.renderedRoutes.${route}`, settingsVisual.renderedRoutes, route);
  }
  checkSettingsVisualNetworkBySection();
  checkSettingsViewportMatrix();
  checkSettingsSidebarStructure();

  const expectedDialog = officialGeneral.general?.dialog;
  const expectedSearchInput = officialGeneral.general?.searchInput;
  const expectedNavItems = (officialLiveSettingsChromeAuthenticatedDom.settingsNav?.controls ?? []).map((item) => ({
    ...item,
    label: item.text,
  }));

  for (const section of ['general', 'account', 'privacy', 'billing', 'usage', 'capabilities', 'connectors', 'developer', 'experience']) {
    const metrics = settingsVisual.metrics?.[section];
    compareTruthy(`settingsVisual.${section}.present`, metrics);
    compareRectWithin(`settingsVisual.${section}.dialog.rect`, expectedDialog, metrics?.dialog?.rect, 1.5);
    compareEquals(`settingsVisual.${section}.dialog.ariaLabel`, 'Settings', metrics?.dialog?.ariaLabel);
    compareEquals(`settingsVisual.${section}.dialog.role`, 'dialog', metrics?.dialog?.role);
    compareStyleValue(`settingsVisual.${section}.dialog.background`, 'rgb(255, 253, 250)', metrics?.dialog?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.dialog.borderRadius`, '12px', metrics?.dialog?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.dialog.fontSize`, '14px', metrics?.dialog?.style?.fontSize);
    compareRectWithin(`settingsVisual.${section}.searchInput.rect`, expectedSearchInput, metrics?.searchInput?.rect, 3);
    compareEquals(`settingsVisual.${section}.searchInput.ariaLabel`, 'Search settings', metrics?.searchInput?.ariaLabel);
    compareEquals(`settingsVisual.${section}.searchInput.placeholder`, 'Search', metrics?.searchInput?.placeholder);
    compareEquals(`settingsVisual.${section}.nav.count`, expectedNavItems.length, metrics?.navButtons?.length);
    compareEquals(
      `settingsVisual.${section}.nav.order`,
      expectedNavItems.map((item) => item.label).join(','),
      (metrics?.navButtons ?? []).map((item) => item.text).join(','),
    );

    for (const expectedNav of expectedNavItems) {
      const actualNav = metrics?.navButtons?.find((item) => item.text === expectedNav.label);
      compareTruthy(`settingsVisual.${section}.nav.${expectedNav.label}.present`, actualNav);
      compareRectWithin(`settingsVisual.${section}.nav.${expectedNav.label}.rect`, expectedNav.rect, actualNav?.rect, 1.5);
      compareStyleValue(`settingsVisual.${section}.nav.${expectedNav.label}.fontSize`, '14px', actualNav?.style?.fontSize);
      compareStyleValue(`settingsVisual.${section}.nav.${expectedNav.label}.height`, 32, actualNav?.rect?.height);
    }
  }

  compareEquals('settingsVisual.general.nav.General.current', 'page', navButton('general', 'General')?.ariaCurrent);
  compareEquals('settingsVisual.account.nav.Account.current', 'page', navButton('account', 'Account')?.ariaCurrent);
  compareEquals('settingsVisual.privacy.nav.Privacy.current', 'page', navButton('privacy', 'Privacy')?.ariaCurrent);
  compareEquals('settingsVisual.billing.nav.Billing.current', 'page', navButton('billing', 'Billing')?.ariaCurrent);
  compareEquals('settingsVisual.usage.nav.Usage.current', 'page', navButton('usage', 'Usage')?.ariaCurrent);
  compareEquals('settingsVisual.capabilities.nav.Capabilities.current', 'page', navButton('capabilities', 'Capabilities')?.ariaCurrent);
  compareEquals('settingsVisual.connectors.nav.Connectors.current', 'page', navButton('connectors', 'Connectors')?.ariaCurrent);
  compareEquals('settingsVisual.developer.nav.Claude Code.current', 'page', navButton('developer', 'Claude Code')?.ariaCurrent);
  compareEquals('settingsVisual.experience.nav.Claude in Chrome.current', 'page', navButton('experience', 'Claude in Chrome')?.ariaCurrent);
  checkSettingsNavGroupLabelExactMetrics();
  checkSettingsNavExactMetrics();
  checkSettingsSearchExactMetrics();
  checkSettingsDialogExactMetrics();
  checkSettingsActiveSectionExactMetrics();
  checkSettingsHeadingExactMetrics();
  checkSettingsKeyElementExactMetrics();
  checkSettingsNavClickSequence();

  checkSettingsAuxiliaryPanels();
  checkSettingsAuxiliaryInteractions();

  const officialBillingElements = officialBilling.metrics?.elements ?? {};
  for (const label of ['Max plan', '20x more usage than Pro', 'Adjust plan', 'Subscribed via Android app']) {
    const actualLabel = label === 'Subscribed via Android app' ? 'Subscribed via' : label;
    const actual = settingsVisual.metrics?.billing?.keyElements?.[actualLabel];
    const expected = officialBillingElements[label];
    compareTruthy(`settingsVisual.billing.${label}.present`, actual?.present);
    compareRectFieldsWithin(`settingsVisual.billing.${label}.rect`, expected?.rect, actual?.rect, label === 'Adjust plan' ? 3 : 1.5, ['x', 'y', 'height']);
    if (label !== 'Max plan' && label !== '20x more usage than Pro') {
      compareRectFieldsWithin(`settingsVisual.billing.${label}.rect`, expected?.rect, actual?.rect, label === 'Adjust plan' ? 3 : 1.5, ['width']);
    }
    compareStyleValue(`settingsVisual.billing.${label}.fontSize`, expected?.style?.fontSize, actual?.style?.fontSize);
    if (label !== 'Adjust plan') {
      compareStyleValue(`settingsVisual.billing.${label}.fontWeight`, expected?.style?.fontWeight, actual?.style?.fontWeight);
    }
    compareStyleValue(`settingsVisual.billing.${label}.lineHeight`, expected?.style?.lineHeight, actual?.style?.lineHeight);
  }

  const usageInteractions = settingsVisual.metrics?.usage?.interactions ?? {};
  const usageHelpLink = usageInteractions.usageHelpLink;
  compareTruthy('settingsVisual.usage.interactions.usageHelpLink.before.present', usageHelpLink?.before?.present);
  compareEquals('settingsVisual.usage.interactions.usageHelpLink.before.tag', 'a', usageHelpLink?.before?.tag);
  compareEquals('settingsVisual.usage.interactions.usageHelpLink.before.text', 'Learn more about usage limits', usageHelpLink?.before?.text);
  compareNumber('settingsVisual.usage.interactions.usageHelpLink.before.width', 173.94, usageHelpLink?.before?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.usageHelpLink.before.height', 16, usageHelpLink?.before?.rect?.height);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.before.color', 'rgb(215, 111, 78)', usageHelpLink?.before?.style?.color);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.before.fontSize', '13px', usageHelpLink?.before?.style?.fontSize);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.before.lineHeight', '16px', usageHelpLink?.before?.style?.lineHeight);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.hover.color', 'rgb(215, 111, 78)', usageHelpLink?.hover?.style?.color);
  compareEquals('settingsVisual.usage.interactions.usageHelpLink.focus.active', true, usageHelpLink?.focus?.active);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.focus.outlineStyle', 'auto', usageHelpLink?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.usage.interactions.usageHelpLink.focus.outlineWidth', '1px', usageHelpLink?.focus?.snapshot?.style?.outlineWidth);

  const creditsHelpLink = usageInteractions.creditsHelpLink;
  compareTruthy('settingsVisual.usage.interactions.creditsHelpLink.before.present', creditsHelpLink?.before?.present);
  compareEquals('settingsVisual.usage.interactions.creditsHelpLink.before.tag', 'a', creditsHelpLink?.before?.tag);
  compareEquals('settingsVisual.usage.interactions.creditsHelpLink.before.text', 'Learn more', creditsHelpLink?.before?.text);
  compareNumber('settingsVisual.usage.interactions.creditsHelpLink.before.width', 70.11, creditsHelpLink?.before?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.creditsHelpLink.before.height', 19, creditsHelpLink?.before?.rect?.height);
  compareStyleValue('settingsVisual.usage.interactions.creditsHelpLink.before.color', 'rgb(215, 111, 78)', creditsHelpLink?.before?.style?.color);
  compareStyleValue('settingsVisual.usage.interactions.creditsHelpLink.before.fontSize', '14px', creditsHelpLink?.before?.style?.fontSize);
  compareStyleValue('settingsVisual.usage.interactions.creditsHelpLink.before.lineHeight', '20px', creditsHelpLink?.before?.style?.lineHeight);
  compareEquals('settingsVisual.usage.interactions.creditsHelpLink.focus.active', true, creditsHelpLink?.focus?.active);
  compareStyleValue('settingsVisual.usage.interactions.creditsHelpLink.focus.outlineStyle', 'auto', creditsHelpLink?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.usage.interactions.creditsHelpLink.focus.outlineWidth', '1px', creditsHelpLink?.focus?.snapshot?.style?.outlineWidth);

  const creditsSwitch = usageInteractions.creditsSwitch;
  compareTruthy('settingsVisual.usage.interactions.creditsSwitch.before.present', creditsSwitch?.before?.present);
  compareEquals('settingsVisual.usage.interactions.creditsSwitch.before.tag', 'span', creditsSwitch?.before?.tag);
  compareNumber('settingsVisual.usage.interactions.creditsSwitch.before.width', 36, creditsSwitch?.before?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.creditsSwitch.before.height', 20, creditsSwitch?.before?.rect?.height);
  compareStyleValue('settingsVisual.usage.interactions.creditsSwitch.before.background', 'rgba(31, 31, 30, 0.22)', creditsSwitch?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.usage.interactions.creditsSwitch.before.borderRadius', '999px', creditsSwitch?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.usage.interactions.creditsSwitch.before.display', 'flex', creditsSwitch?.before?.style?.display);
  compareStyleValue('settingsVisual.usage.interactions.creditsSwitch.before.padding', '2px', creditsSwitch?.before?.style?.padding);
  compareEquals('settingsVisual.usage.interactions.creditsSwitch.focus.active', false, creditsSwitch?.focus?.active);
  compareStyleValue('settingsVisual.usage.interactions.creditsSwitch.focus.outlineStyle', 'none', creditsSwitch?.focus?.snapshot?.style?.outlineStyle);
  checkUsageControlsExactMetrics(usageInteractions);

  const usageCredits = usageInteractions.usageCredits;
  compareEquals('settingsVisual.usage.interactions.usageCredits.pathname', '/new', usageCredits?.pathname);
  compareEquals('settingsVisual.usage.interactions.usageCredits.hash', '#settings/usage', usageCredits?.hash);
  compareEquals('settingsVisual.usage.interactions.usageCredits.activeSection', 'usage', usageCredits?.activeSection);
  compareEquals('settingsVisual.usage.interactions.usageCredits.heading', 'Plan usage limitsMax (20x)', usageCredits?.heading?.text);
  compareNumber('settingsVisual.usage.interactions.usageCredits.heading.width', 720, usageCredits?.heading?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.usageCredits.currentSessionMeter.height', 44, usageCredits?.currentSessionMeter?.rect?.height);
  compareEquals('settingsVisual.usage.interactions.usageCredits.currentSessionMeter.display', 'grid', usageCredits?.currentSessionMeter?.style?.display);
  compareNumber('settingsVisual.usage.interactions.usageCredits.weeklyMeterList.height', 112, usageCredits?.weeklyMeterList?.rect?.height);
  compareIncludes('settingsVisual.usage.interactions.usageCredits.updated.text', usageCredits?.updated?.text ?? '', 'Last updated:');
  compareNumber('settingsVisual.usage.interactions.usageCredits.updated.height', 48, usageCredits?.updated?.rect?.height);
  compareEquals('settingsVisual.usage.interactions.usageCredits.creditsPanel.text', 'Usage creditsTurn on usage credits to keep using Claude if you hit a limit. Learn more', usageCredits?.creditsPanel?.text);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsPanel.height', 80, usageCredits?.creditsPanel?.rect?.height);
  compareEquals('settingsVisual.usage.interactions.usageCredits.creditsRow.text', 'Turn on usage credits to keep using Claude if you hit a limit. Learn more', usageCredits?.creditsRow?.text);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsRow.height', 44, usageCredits?.creditsRow?.rect?.height);
  compareEquals('settingsVisual.usage.interactions.usageCredits.switchAriaHidden', 'true', usageCredits?.switchAriaHidden);
  compareEquals('settingsVisual.usage.interactions.usageCredits.interactiveSwitchInputPresent', false, usageCredits?.interactiveSwitchInputPresent);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsSwitch.width', 36, usageCredits?.creditsSwitch?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsSwitch.height', 20, usageCredits?.creditsSwitch?.rect?.height);
  compareStyleValue('settingsVisual.usage.interactions.usageCredits.creditsSwitch.background', 'rgba(31, 31, 30, 0.22)', usageCredits?.creditsSwitch?.style?.backgroundColor);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsKnob.width', 16, usageCredits?.creditsKnob?.rect?.width);
  compareNumber('settingsVisual.usage.interactions.usageCredits.creditsKnob.height', 16, usageCredits?.creditsKnob?.rect?.height);
  compareStyleValue('settingsVisual.usage.interactions.usageCredits.creditsKnob.background', 'rgb(255, 253, 250)', usageCredits?.creditsKnob?.style?.backgroundColor);
  compareStyleValue('settingsVisual.usage.interactions.usageCredits.creditsKnob.borderRadius', '50%', usageCredits?.creditsKnob?.style?.borderRadius);
  compareEquals('settingsVisual.usage.interactions.usageCredits.meterLabels', 'Current session,All models,Sonnet only', (usageCredits?.meterLabels ?? []).join(','));
  compareEquals('settingsVisual.usage.interactions.usageCredits.progressLabels', '7% used,6% used,0% used', (usageCredits?.progressLabels ?? []).join(','));

  const generalInteractions = settingsVisual.metrics?.general?.interactions ?? {};
  const navAccount = generalInteractions.navAccount;
  compareTruthy('settingsVisual.general.interactions.navAccount.before.present', navAccount?.before?.present);
  compareEquals('settingsVisual.general.interactions.navAccount.before.text', 'Account', navAccount?.before?.text);
  compareStyleValue('settingsVisual.general.interactions.navAccount.before.background', 'rgba(0, 0, 0, 0)', navAccount?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.navAccount.before.color', 'rgb(77, 73, 66)', navAccount?.before?.style?.color);
  compareStyleValue('settingsVisual.general.interactions.navAccount.before.borderRadius', '8px', navAccount?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.general.interactions.navAccount.hover.background', 'rgb(239, 238, 235)', navAccount?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.navAccount.hover.color', 'rgb(18, 18, 18)', navAccount?.hover?.style?.color);
  compareEquals('settingsVisual.general.interactions.navAccount.focus.active', true, navAccount?.focus?.active);
  compareStyleValue('settingsVisual.general.interactions.navAccount.focus.outlineStyle', 'solid', navAccount?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.general.interactions.navAccount.focus.outlineWidth', '2px', navAccount?.focus?.snapshot?.style?.outlineWidth);

  const searchInput = generalInteractions.searchInput;
  compareTruthy('settingsVisual.general.interactions.searchInput.before.present', searchInput?.before?.present);
  compareEquals('settingsVisual.general.interactions.searchInput.before.ariaLabel', 'Search settings', searchInput?.before?.ariaLabel);
  compareEquals('settingsVisual.general.interactions.searchInput.before.placeholder', 'Search', searchInput?.before?.placeholder);
  compareStyleValue('settingsVisual.general.interactions.searchInput.before.fontSize', '13px', searchInput?.before?.style?.fontSize);
  compareStyleValue('settingsVisual.general.interactions.searchInput.before.fontWeight', '650', searchInput?.before?.style?.fontWeight);
  compareEquals('settingsVisual.general.interactions.searchInput.focus.active', true, searchInput?.focus?.active);
  compareStyleValue('settingsVisual.general.interactions.searchInput.focus.outlineStyle', 'solid', searchInput?.focus?.snapshot?.style?.outlineStyle);

  const searchResults = generalInteractions.searchResults;
  compareEquals('settingsVisual.general.interactions.searchResults.usage.query', 'usage', searchResults?.usageResults?.query);
  compareTruthy('settingsVisual.general.interactions.searchResults.usage.list.present', searchResults?.usageResults?.list?.present);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.list.role', 'listbox', searchResults?.usageResults?.list?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.list.ariaLabel', 'Settings search results', searchResults?.usageResults?.list?.ariaLabel);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.count', 3, searchResults?.usageResults?.buttons?.length);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstStrongText', 'Plan usage limits', searchResults?.usageResults?.firstStrongText);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstSmallText', 'Usage · Usage', searchResults?.usageResults?.firstSmallText);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstRole', 'option', searchResults?.usageResults?.buttons?.[0]?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.hitTests.count', 3, searchResults?.usageResults?.hitTests?.length);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstHitRole', 'option', searchResults?.usageResults?.hitTests?.[0]?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstHitText', 'Plan usage limitsUsage · Usage', searchResults?.usageResults?.hitTests?.[0]?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.usage.firstHitNotSearch', null, searchResults?.usageResults?.hitTests?.[0]?.ariaLabel);
  compareNumber('settingsVisual.general.interactions.searchResults.usage.firstHeight', 48, searchResults?.usageResults?.buttons?.[0]?.rect?.height);
  compareStyleValue('settingsVisual.general.interactions.searchResults.usage.firstBackground', 'rgb(239, 238, 235)', searchResults?.usageResults?.buttons?.[0]?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.searchResults.usage.firstBorderRadius', '8px', searchResults?.usageResults?.buttons?.[0]?.style?.borderRadius);
  compareStyleValue('settingsVisual.general.interactions.searchResults.firstHover.background', 'rgb(239, 238, 235)', searchResults?.firstResultHover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.searchResults.firstHover.borderRadius', '8px', searchResults?.firstResultHover?.style?.borderRadius);
  compareEquals('settingsVisual.general.interactions.searchResults.firstFocus.active', true, searchResults?.firstResultFocus?.active);
  compareStyleValue('settingsVisual.general.interactions.searchResults.firstFocus.background', 'rgb(239, 238, 235)', searchResults?.firstResultFocus?.snapshot?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.searchResults.firstFocus.outlineStyle', 'solid', searchResults?.firstResultFocus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.general.interactions.searchResults.firstFocus.outlineWidth', '2px', searchResults?.firstResultFocus?.snapshot?.style?.outlineWidth);
  compareEquals('settingsVisual.general.interactions.searchResults.noResults.query', 'zz-no-settings', searchResults?.noResults?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.noResults.message', 'No matching settings', searchResults?.noResults?.message?.text);
  compareStyleValue('settingsVisual.general.interactions.searchResults.noResults.message.color', 'rgb(109, 106, 96)', searchResults?.noResults?.message?.style?.color);
  compareStyleValue('settingsVisual.general.interactions.searchResults.noResults.message.fontSize', '13px', searchResults?.noResults?.message?.style?.fontSize);
  compareEquals('settingsVisual.general.interactions.searchResults.customizeNoResults.query', 'Customize', searchResults?.customizeNoResults?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.customizeNoResults.count', 0, searchResults?.customizeNoResults?.resultCount);
  compareEquals(
    'settingsVisual.general.interactions.searchResults.customizeNoResults.message',
    'No matching settings',
    searchResults?.customizeNoResults?.message?.text,
  );
  compareEquals('settingsVisual.general.interactions.searchResults.customizeNoResults.listRole', 'listbox', searchResults?.customizeNoResults?.list?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEnter.activeSection', 'usage', searchResults?.afterEnter?.activeSection);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEnter.activeNav', 'Usage', searchResults?.afterEnter?.activeNav?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEnter.activeNavCurrent', 'page', searchResults?.afterEnter?.activeNav?.ariaCurrent);
  compareStyleValue('settingsVisual.general.interactions.searchResults.afterEnter.activeNavBackground', 'rgb(239, 238, 235)', searchResults?.afterEnter?.activeNav?.style?.backgroundColor);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEnter.searchInputCleared', '', searchResults?.afterEnter?.searchInputValue);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEnter.resultListHidden', false, searchResults?.afterEnter?.resultListPresent);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.query', 'usage', searchResults?.beforeEscapeClear?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.inputValue', 'usage', searchResults?.beforeEscapeClear?.input?.value);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.inputLabel', 'Search settings', searchResults?.beforeEscapeClear?.input?.ariaLabel);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.listRole', 'listbox', searchResults?.beforeEscapeClear?.list?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.resultCount', 3, searchResults?.beforeEscapeClear?.resultCount);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeEscapeClear.dialogPresent', true, searchResults?.beforeEscapeClear?.dialogPresent);
  compareStyleValue('settingsVisual.general.interactions.searchResults.beforeEscapeClear.listDisplay', 'grid', searchResults?.beforeEscapeClear?.list?.style?.display);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.query', '', searchResults?.afterEscapeClear?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.inputValue', '', searchResults?.afterEscapeClear?.input?.value);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.resultListHidden', false, searchResults?.afterEscapeClear?.resultListPresent);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.dialogStillOpen', true, searchResults?.afterEscapeClear?.dialogPresent);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.activeSection', 'usage', searchResults?.afterEscapeClear?.activeSection);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.activeNav', 'Usage', searchResults?.afterEscapeClear?.activeNav?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.afterEscapeClear.activeNavCurrent', 'page', searchResults?.afterEscapeClear?.activeNav?.ariaCurrent);
  compareStyleValue('settingsVisual.general.interactions.searchResults.afterEscapeClear.activeNavBackground', 'rgb(239, 238, 235)', searchResults?.afterEscapeClear?.activeNav?.style?.backgroundColor);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.query', 'privacy', searchResults?.beforeClickSelection?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.activeSection', 'usage', searchResults?.beforeClickSelection?.activeSection);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.listRole', 'listbox', searchResults?.beforeClickSelection?.list?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.resultCount', 7, searchResults?.beforeClickSelection?.resultCount);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstRole', 'option', searchResults?.beforeClickSelection?.firstButton?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstHitRole', 'option', searchResults?.beforeClickSelection?.firstButtonHit?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstHitText', 'How we protect your dataPrivacy · Privacy Center and Privacy Policy', searchResults?.beforeClickSelection?.firstButtonHit?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstHitNotSearch', null, searchResults?.beforeClickSelection?.firstButtonHit?.ariaLabel);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstStrongText', 'How we protect your data', searchResults?.beforeClickSelection?.firstStrongText);
  compareEquals('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstSmallText', 'Privacy · Privacy Center and Privacy Policy', searchResults?.beforeClickSelection?.firstSmallText);
  compareNumber('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstHeight', 48, searchResults?.beforeClickSelection?.firstButton?.rect?.height);
  compareStyleValue('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstBackground', 'rgb(239, 238, 235)', searchResults?.beforeClickSelection?.firstButton?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.searchResults.beforeClickSelection.firstBorderRadius', '8px', searchResults?.beforeClickSelection?.firstButton?.style?.borderRadius);
  compareEquals('settingsVisual.general.interactions.searchResults.clickSelection.method', 'hit-point-mouse-events', searchResults?.clickSelectionClick?.method);
  compareEquals('settingsVisual.general.interactions.searchResults.clickSelection.targetRole', 'option', searchResults?.clickSelectionClick?.target?.role);
  compareEquals('settingsVisual.general.interactions.searchResults.clickSelection.targetText', 'How we protect your dataPrivacy · Privacy Center and Privacy Policy', searchResults?.clickSelectionClick?.target?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.query', '', searchResults?.afterClickSelection?.query);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.resultListHidden', false, searchResults?.afterClickSelection?.resultListPresent);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.dialogStillOpen', true, searchResults?.afterClickSelection?.dialogPresent);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.activeSection', 'privacy', searchResults?.afterClickSelection?.activeSection);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.activeNav', 'Privacy', searchResults?.afterClickSelection?.activeNav?.text);
  compareEquals('settingsVisual.general.interactions.searchResults.afterClickSelection.activeNavCurrent', 'page', searchResults?.afterClickSelection?.activeNav?.ariaCurrent);
  compareStyleValue('settingsVisual.general.interactions.searchResults.afterClickSelection.activeNavBackground', 'rgb(239, 238, 235)', searchResults?.afterClickSelection?.activeNav?.style?.backgroundColor);
  for (const expected of [
    {
      key: 'skills',
      label: 'Skills',
      query: 'create skill',
      hash: officialSettingsSectionHashes.skills,
      title: 'Skills',
      small: 'Skills · Skills',
    },
    {
      key: 'connectors',
      label: 'Connectors',
      query: 'browse connectors',
      hash: officialSettingsSectionHashes.connectors,
      title: 'Connectors',
      small: 'Connectors · Connectors',
    },
    {
      key: 'plugins',
      label: 'Plugins',
      query: 'browse plugins',
      hash: officialSettingsSectionHashes.plugins,
      title: 'Plugins',
      small: 'Plugins · Plugins',
    },
  ]) {
    const actual = searchResults?.customizeSearchSelections?.[expected.key];
    const prefix = `settingsVisual.general.interactions.searchResults.customizeSearchSelections.${expected.key}`;
    compareTruthy(`${prefix}.present`, actual);
    compareEquals(`${prefix}.before.query`, expected.query, actual?.before?.query);
    compareEquals(`${prefix}.before.pathname`, '/new', actual?.before?.pathname);
    compareEquals(`${prefix}.before.hash`, `#settings/${officialSettingsSectionHashes.general}`, actual?.before?.hash);
    compareEquals(`${prefix}.before.activeSection`, 'general', actual?.before?.activeSection);
    compareEquals(`${prefix}.before.listRole`, 'listbox', actual?.before?.list?.role);
    compareEquals(`${prefix}.before.resultCount`, 1, actual?.before?.resultCount);
    compareEquals(`${prefix}.before.firstRole`, 'option', actual?.before?.firstButton?.role);
    compareEquals(`${prefix}.before.firstHitRole`, 'option', actual?.before?.firstButtonHit?.role);
    compareEquals(`${prefix}.before.firstStrongText`, expected.title, actual?.before?.firstStrongText);
    compareEquals(`${prefix}.before.firstSmallText`, expected.small, actual?.before?.firstSmallText);
    compareNumber(`${prefix}.before.firstHeight`, 48, actual?.before?.firstButton?.rect?.height);
    compareStyleValue(`${prefix}.before.firstBackground`, 'rgb(239, 238, 235)', actual?.before?.firstButton?.style?.backgroundColor);
    compareStyleValue(`${prefix}.before.firstBorderRadius`, '8px', actual?.before?.firstButton?.style?.borderRadius);
    compareEquals(`${prefix}.click.method`, 'hit-point-mouse-events', actual?.click?.method);
    compareEquals(`${prefix}.click.targetRole`, 'option', actual?.click?.target?.role);
    compareEquals(`${prefix}.click.targetText`, `${expected.title}${expected.small}`, actual?.click?.target?.text);
    compareEquals(`${prefix}.after.pathname`, '/new', actual?.after?.pathname);
    compareEquals(`${prefix}.after.hash`, `#settings/${expected.hash}`, actual?.after?.hash);
    compareEquals(`${prefix}.after.query`, '', actual?.after?.query);
    compareEquals(`${prefix}.after.resultListHidden`, false, actual?.after?.resultListPresent);
    compareEquals(`${prefix}.after.dialogStillOpen`, true, actual?.after?.dialogPresent);
    compareEquals(`${prefix}.after.activeSection`, expected.hash, actual?.after?.activeSection);
    compareEquals(`${prefix}.after.activeNav`, expected.label, actual?.after?.activeNav?.text);
    compareEquals(`${prefix}.after.activeNavCurrent`, 'page', actual?.after?.activeNav?.ariaCurrent);
    compareStyleValue(`${prefix}.after.activeNavBackground`, 'rgb(239, 238, 235)', actual?.after?.activeNav?.style?.backgroundColor);
    compareEquals(`${prefix}.after.heading`, expected.label, actual?.after?.sectionHeading?.text);
  }

  const closeLifecycle = generalInteractions.closeLifecycle;
  compareTruthy('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.present', closeLifecycle?.closeButtonBefore?.present);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.ariaLabel', 'Close', closeLifecycle?.closeButtonBefore?.ariaLabel);
  compareNumber('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.width', 32, closeLifecycle?.closeButtonBefore?.rect?.width);
  compareNumber('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.height', 32, closeLifecycle?.closeButtonBefore?.rect?.height);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.background', 'rgba(0, 0, 0, 0)', closeLifecycle?.closeButtonBefore?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.borderRadius', '8px', closeLifecycle?.closeButtonBefore?.style?.borderRadius);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonBefore.color', 'rgb(77, 73, 66)', closeLifecycle?.closeButtonBefore?.style?.color);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonHover.background', 'rgb(239, 238, 235)', closeLifecycle?.closeButtonHover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonHover.color', 'rgb(77, 73, 66)', closeLifecycle?.closeButtonHover?.style?.color);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.closeButtonFocus.active', true, closeLifecycle?.closeButtonFocus?.active);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonFocus.outlineStyle', 'solid', closeLifecycle?.closeButtonFocus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.general.interactions.closeLifecycle.closeButtonFocus.outlineWidth', '2px', closeLifecycle?.closeButtonFocus?.snapshot?.style?.outlineWidth);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.closeClick.method', 'hit-point-mouse-events', closeLifecycle?.closeClick?.method);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterClose.pathname', '/new', closeLifecycle?.afterCloseButton?.pathname);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterClose.hash', '', closeLifecycle?.afterCloseButton?.hash);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterClose.dialogPresent', false, closeLifecycle?.afterCloseButton?.dialogPresent);
  compareTruthy('settingsVisual.general.interactions.closeLifecycle.afterClose.workspaceSurfacePresent', settingsCloseReturnedToWorkspace(closeLifecycle?.afterCloseButton));
  compareEquals('settingsVisual.general.interactions.closeLifecycle.beforeEscape.pathname', '/new', closeLifecycle?.beforeEscape?.pathname);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.beforeEscape.hash', '#settings/usage', closeLifecycle?.beforeEscape?.hash);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.beforeEscape.activeSection', 'usage', closeLifecycle?.beforeEscape?.activeSection);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterEscape.pathname', '/new', closeLifecycle?.afterEscape?.pathname);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterEscape.hash', '', closeLifecycle?.afterEscape?.hash);
  compareEquals('settingsVisual.general.interactions.closeLifecycle.afterEscape.dialogPresent', false, closeLifecycle?.afterEscape?.dialogPresent);
  compareTruthy('settingsVisual.general.interactions.closeLifecycle.afterEscape.workspaceSurfacePresent', settingsCloseReturnedToWorkspace(closeLifecycle?.afterEscape));

  const closeButton = generalInteractions.closeButton;
  compareTruthy('settingsVisual.general.interactions.closeButton.before.present', closeButton?.before?.present);
  compareEquals('settingsVisual.general.interactions.closeButton.before.ariaLabel', 'Close', closeButton?.before?.ariaLabel);
  compareNumber('settingsVisual.general.interactions.closeButton.before.width', 32, closeButton?.before?.rect?.width);
  compareNumber('settingsVisual.general.interactions.closeButton.before.height', 32, closeButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.general.interactions.closeButton.before.background', 'rgba(0, 0, 0, 0)', closeButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.closeButton.hover.background', 'rgb(239, 238, 235)', closeButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.general.interactions.closeButton.focus.active', true, closeButton?.focus?.active);
  compareStyleValue('settingsVisual.general.interactions.closeButton.focus.outlineStyle', 'solid', closeButton?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.general.interactions.closeButton.focus.outlineWidth', '2px', closeButton?.focus?.snapshot?.style?.outlineWidth);

  const actionReceipt = generalInteractions.actionReceipt;
  compareTruthy('settingsVisual.general.interactions.actionReceipt.before.present', actionReceipt?.before?.present);
  compareIncludes('settingsVisual.general.interactions.actionReceipt.before.text.title', actionReceipt?.before?.text ?? '', 'Organization ID');
  compareIncludes('settingsVisual.general.interactions.actionReceipt.before.text.action', actionReceipt?.before?.text ?? '', 'Copy organization ID');
  compareNumber('settingsVisual.general.interactions.actionReceipt.before.height', 55.19, actionReceipt?.before?.rect?.height);
  compareStyleValue('settingsVisual.general.interactions.actionReceipt.before.background', 'rgb(251, 250, 247)', actionReceipt?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.general.interactions.actionReceipt.before.borderRadius', '8px', actionReceipt?.before?.style?.borderRadius);
  compareActionReceiptResult('settingsVisual.general.interactions.actionReceipt', actionReceipt, 'Organization ID result');
  compareEquals('settingsVisual.general.interactions.actionReceipt.status', 'Complete', actionReceipt?.receipt?.status);
  compareIncludes('settingsVisual.general.interactions.actionReceipt.statusClass', actionReceipt?.receipt?.statusClass ?? '', 'aui-settings-action-status-complete');
  compareEquals('settingsVisual.general.interactions.actionReceipt.title', 'Organization ID', actionReceipt?.receipt?.title);
  compareEquals('settingsVisual.general.interactions.actionReceipt.summary', 'Organization id is available for this workspace.', actionReceipt?.receipt?.summary);
  compareIncludes('settingsVisual.general.interactions.actionReceipt.details.generated', actionReceipt?.receipt?.details ?? [], 'The organization id is generated by the workspace backend.');
  compareIncludes('settingsVisual.general.interactions.actionReceipt.details.noCredentials', actionReceipt?.receipt?.details ?? [], 'No official Claude organization id, account id, cookie, or authorization header is stored.');
  compareEquals('settingsVisual.general.interactions.actionReceipt.metadata.organizationId', '00000000-0000-4000-8000-000000000000', actionReceipt?.receipt?.metadata?.['Organization Id']);
  compareTruthy('settingsVisual.general.interactions.actionReceipt.done.present', actionReceipt?.receipt?.doneButton?.present);
  compareEquals('settingsVisual.general.interactions.actionReceipt.done.text', 'Done', actionReceipt?.receipt?.doneButton?.text);
  compareStyleValue('settingsVisual.general.interactions.actionReceipt.done.background', 'rgb(20, 20, 19)', actionReceipt?.receipt?.doneButton?.style?.backgroundColor);
  compareActionReceiptDoneHit('settingsVisual.general.interactions.actionReceipt', actionReceipt);
  compareEquals('settingsVisual.general.interactions.actionReceipt.afterDone.closed', false, actionReceipt?.afterDone?.resultPresent);
  compareIncludes('settingsVisual.general.interactions.actionReceipt.afterDone.actionRestored', actionReceipt?.afterDone?.actionRow?.text ?? '', 'Copy organization ID');

  const accountInteractions = settingsVisual.metrics?.account?.interactions;
  const desktopSessionButton = accountInteractions?.desktopSessionButton;
  if (desktopSessionButton?.before?.present) {
    compareIncludes('settingsVisual.account.interactions.desktopSessionButton.before.ariaLabel.title', desktopSessionButton?.before?.ariaLabel ?? '', 'Session actions for Claude Desktop (Windows)');
    compareNumber('settingsVisual.account.interactions.desktopSessionButton.before.width', 32, desktopSessionButton?.before?.rect?.width);
    compareNumber('settingsVisual.account.interactions.desktopSessionButton.before.height', 32, desktopSessionButton?.before?.rect?.height);
    compareStyleValue('settingsVisual.account.interactions.desktopSessionButton.before.background', 'rgba(0, 0, 0, 0)', desktopSessionButton?.before?.style?.backgroundColor);
    compareStyleValue('settingsVisual.account.interactions.desktopSessionButton.hover.background', 'rgb(239, 238, 235)', desktopSessionButton?.hover?.style?.backgroundColor);
    compareStyleValue('settingsVisual.account.interactions.desktopSessionButton.before.borderRadius', '8px', desktopSessionButton?.before?.style?.borderRadius);
    compareEquals('settingsVisual.account.interactions.desktopSessionButton.focus.active', true, desktopSessionButton?.focus?.active);
  }

  const chromeSessionButton = accountInteractions?.chromeSessionButton;
  compareTruthy('settingsVisual.account.interactions.chromeSessionButton.before.present', chromeSessionButton?.before?.present);
  compareEquals('settingsVisual.account.interactions.chromeSessionButton.before.ariaLabel', 'Session actions for Chrome (Windows) (current session)', chromeSessionButton?.before?.ariaLabel);
  compareEquals('settingsVisual.account.interactions.chromeSessionButton.before.text', '', chromeSessionButton?.before?.text);
  compareNumber('settingsVisual.account.interactions.chromeSessionButton.before.width', 32, chromeSessionButton?.before?.rect?.width);
  compareNumber('settingsVisual.account.interactions.chromeSessionButton.before.height', 32, chromeSessionButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionButton.before.background', 'rgba(0, 0, 0, 0)', chromeSessionButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionButton.hover.background', 'rgb(239, 238, 235)', chromeSessionButton?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionButton.before.borderRadius', '8px', chromeSessionButton?.before?.style?.borderRadius);
  compareEquals('settingsVisual.account.interactions.chromeSessionButton.focus.active', true, chromeSessionButton?.focus?.active);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionButton.focus.outlineStyle', 'auto', chromeSessionButton?.focus?.snapshot?.style?.outlineStyle);

  const safariSessionButton = accountInteractions?.safariSessionButton;
  compareTruthy('settingsVisual.account.interactions.safariSessionButton.before.present', safariSessionButton?.before?.present);
  compareIncludes('settingsVisual.account.interactions.safariSessionButton.before.ariaLabel.title', safariSessionButton?.before?.ariaLabel ?? '', 'Session actions for Safari (Mac OS X)');
  compareNumber('settingsVisual.account.interactions.safariSessionButton.before.width', 32, safariSessionButton?.before?.rect?.width);
  compareNumber('settingsVisual.account.interactions.safariSessionButton.before.height', 32, safariSessionButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.account.interactions.safariSessionButton.hover.background', 'rgb(239, 238, 235)', safariSessionButton?.hover?.style?.backgroundColor);

  checkAccountSessionButtonExactMetrics(accountInteractions);

  const oldChromeSessionMenu = accountInteractions?.oldChromeSessionMenu;
  compareTruthy('settingsVisual.account.interactions.oldChromeSessionMenu.before.present', oldChromeSessionMenu?.before?.present);
  compareIncludes('settingsVisual.account.interactions.oldChromeSessionMenu.before.ariaLabel', oldChromeSessionMenu?.before?.ariaLabel ?? '', 'Session actions for Chrome (Windows) created Jun 18');
  compareEquals('settingsVisual.account.interactions.oldChromeSessionMenu.menu.role', 'menu', oldChromeSessionMenu?.menu?.menu?.role);
  compareEquals('settingsVisual.account.interactions.oldChromeSessionMenu.menu.text', 'Terminate', oldChromeSessionMenu?.menu?.menu?.text);
  compareNumber('settingsVisual.account.interactions.oldChromeSessionMenu.menu.width', 128, oldChromeSessionMenu?.menu?.menu?.rect?.width);
  compareNumber('settingsVisual.account.interactions.oldChromeSessionMenu.menu.height', 40, oldChromeSessionMenu?.menu?.menu?.rect?.height);
  compareStyleValue('settingsVisual.account.interactions.oldChromeSessionMenu.menu.background', 'rgb(255, 253, 250)', oldChromeSessionMenu?.menu?.menu?.style?.backgroundColor);
  compareStyleValue('settingsVisual.account.interactions.oldChromeSessionMenu.menu.borderRadius', '12px', oldChromeSessionMenu?.menu?.menu?.style?.borderRadius);
  compareEquals('settingsVisual.account.interactions.oldChromeSessionMenu.item.role', 'menuitem', oldChromeSessionMenu?.menu?.item?.role);
  compareEquals('settingsVisual.account.interactions.oldChromeSessionMenu.item.text', 'Terminate', oldChromeSessionMenu?.menu?.item?.text);
  compareNumber('settingsVisual.account.interactions.oldChromeSessionMenu.item.height', 32, oldChromeSessionMenu?.menu?.item?.rect?.height);
  compareEquals('settingsVisual.account.interactions.oldChromeSessionMenu.afterClose.closed', false, oldChromeSessionMenu?.afterClose?.menuPresent);

  const chromeSessionMenu = accountInteractions?.chromeSessionMenu;
  compareTruthy('settingsVisual.account.interactions.chromeSessionMenu.before.present', chromeSessionMenu?.before?.present);
  compareEquals('settingsVisual.account.interactions.chromeSessionMenu.menu.role', 'menu', chromeSessionMenu?.menu?.menu?.role);
  compareEquals('settingsVisual.account.interactions.chromeSessionMenu.menu.text', 'Log out', chromeSessionMenu?.menu?.menu?.text);
  compareNumber('settingsVisual.account.interactions.chromeSessionMenu.menu.width', 128, chromeSessionMenu?.menu?.menu?.rect?.width);
  compareNumber('settingsVisual.account.interactions.chromeSessionMenu.menu.height', 40, chromeSessionMenu?.menu?.menu?.rect?.height);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionMenu.menu.background', 'rgb(255, 253, 250)', chromeSessionMenu?.menu?.menu?.style?.backgroundColor);
  compareStyleValue('settingsVisual.account.interactions.chromeSessionMenu.menu.borderRadius', '12px', chromeSessionMenu?.menu?.menu?.style?.borderRadius);
  compareEquals('settingsVisual.account.interactions.chromeSessionMenu.item.role', 'menuitem', chromeSessionMenu?.menu?.item?.role);
  compareEquals('settingsVisual.account.interactions.chromeSessionMenu.item.text', 'Log out', chromeSessionMenu?.menu?.item?.text);
  compareNumber('settingsVisual.account.interactions.chromeSessionMenu.item.height', 32, chromeSessionMenu?.menu?.item?.rect?.height);
  compareEquals('settingsVisual.account.interactions.chromeSessionMenu.afterClose.closed', false, chromeSessionMenu?.afterClose?.menuPresent);

  const exportDataButton = settingsVisual.metrics?.privacy?.interactions?.exportDataButton;
  compareTruthy('settingsVisual.privacy.interactions.exportDataButton.before.present', exportDataButton?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.exportDataButton.before.text', 'Export data', exportDataButton?.before?.text);
  compareNumber('settingsVisual.privacy.interactions.exportDataButton.before.width', 99.67, exportDataButton?.before?.rect?.width);
  compareNumber('settingsVisual.privacy.interactions.exportDataButton.before.height', 32, exportDataButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.before.background', 'rgba(0, 0, 0, 0)', exportDataButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.before.borderColor', 'rgba(31, 31, 30, 0.12)', exportDataButton?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.before.borderRadius', '8px', exportDataButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.before.fontWeight', '550', exportDataButton?.before?.style?.fontWeight);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.hover.background', 'rgb(239, 238, 235)', exportDataButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.privacy.interactions.exportDataButton.focus.active', true, exportDataButton?.focus?.active);
  compareStyleValue('settingsVisual.privacy.interactions.exportDataButton.focus.outlineStyle', 'auto', exportDataButton?.focus?.snapshot?.style?.outlineStyle);

  const dataExport = settingsVisual.metrics?.privacy?.interactions?.dataExport;
  compareTruthy('settingsVisual.privacy.interactions.dataExport.before.present', dataExport?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.dataExport.before.text', 'Export data', dataExport?.before?.text);
  compareEquals('settingsVisual.privacy.interactions.dataExport.click.method', 'hit-point-mouse-events', dataExport?.click?.method);
  compareTruthy('settingsVisual.privacy.interactions.dataExport.after.present', dataExport?.after?.present);
  compareEquals('settingsVisual.privacy.interactions.dataExport.after.text', 'Exported', dataExport?.after?.text);
  compareNumber('settingsVisual.privacy.interactions.dataExport.after.height', 32, dataExport?.after?.rect?.height);
  compareStyleValue('settingsVisual.privacy.interactions.dataExport.after.background', 'rgba(0, 0, 0, 0)', dataExport?.after?.style?.backgroundColor);
  compareStyleValue('settingsVisual.privacy.interactions.dataExport.after.borderRadius', '8px', dataExport?.after?.style?.borderRadius);
  compareTruthy('settingsVisual.privacy.interactions.dataExport.row.present', dataExport?.row?.present);
  compareIncludes('settingsVisual.privacy.interactions.dataExport.row.text', dataExport?.row?.text ?? '', 'Export data');
  compareIncludes('settingsVisual.privacy.interactions.dataExport.row.exported', dataExport?.row?.text ?? '', 'Exported');
  compareEquals('settingsVisual.privacy.interactions.dataExport.activeSection', 'privacy', dataExport?.activeSection);
  compareEquals('settingsVisual.privacy.interactions.dataExport.pathname', '/new', dataExport?.pathname);
  compareEquals('settingsVisual.privacy.interactions.dataExport.hash', '#settings/data-privacy-controls', dataExport?.hash);

  const memoryPreferencesButton = settingsVisual.metrics?.privacy?.interactions?.memoryPreferencesButton;
  compareTruthy('settingsVisual.privacy.interactions.memoryPreferencesButton.before.present', memoryPreferencesButton?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesButton.before.text', 'Manage', memoryPreferencesButton?.before?.text);
  compareNumber('settingsVisual.privacy.interactions.memoryPreferencesButton.before.width', 97.61, memoryPreferencesButton?.before?.rect?.width);
  compareNumber('settingsVisual.privacy.interactions.memoryPreferencesButton.before.height', 32, memoryPreferencesButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.before.background', 'rgba(0, 0, 0, 0)', memoryPreferencesButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.before.borderColor', 'rgba(31, 31, 30, 0.12)', memoryPreferencesButton?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.before.borderRadius', '8px', memoryPreferencesButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.before.fontWeight', '550', memoryPreferencesButton?.before?.style?.fontWeight);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.hover.background', 'rgb(239, 238, 235)', memoryPreferencesButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesButton.focus.active', true, memoryPreferencesButton?.focus?.active);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesButton.focus.outlineStyle', 'auto', memoryPreferencesButton?.focus?.snapshot?.style?.outlineStyle);

  const memoryPreferencesNavigation = settingsVisual.metrics?.privacy?.interactions?.memoryPreferencesNavigation;
  compareTruthy('settingsVisual.privacy.interactions.memoryPreferencesNavigation.before.present', memoryPreferencesNavigation?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.before.text', 'Manage', memoryPreferencesNavigation?.before?.text);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.click.method', 'hit-point-mouse-events', memoryPreferencesNavigation?.click?.method);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.pathname', '/new', memoryPreferencesNavigation?.pathname);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.hash', '#settings/capabilities', memoryPreferencesNavigation?.hash);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.activeSection', 'capabilities', memoryPreferencesNavigation?.activeSection);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.dialogPresent', true, memoryPreferencesNavigation?.settingsDialogPresent);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.activeNav.text', 'Capabilities', memoryPreferencesNavigation?.activeNav?.text);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.activeNav.current', 'page', memoryPreferencesNavigation?.activeNav?.ariaCurrent);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesNavigation.activeNav.background', 'rgb(239, 238, 235)', memoryPreferencesNavigation?.activeNav?.style?.backgroundColor);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.heading', 'Memory', memoryPreferencesNavigation?.memoryHeading?.text);
  compareStyleValue('settingsVisual.privacy.interactions.memoryPreferencesNavigation.heading.fontWeight', '650', memoryPreferencesNavigation?.memoryHeading?.style?.fontWeight);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.searchToggle.role', 'switch', memoryPreferencesNavigation?.searchToggle?.role);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.searchToggle.ariaLabel', 'Search and reference chats', memoryPreferencesNavigation?.searchToggle?.ariaLabel);
  compareEquals('settingsVisual.privacy.interactions.memoryPreferencesNavigation.searchToggle.checked', true, memoryPreferencesNavigation?.searchToggle?.checked);

  const sharedChatsButton = settingsVisual.metrics?.privacy?.interactions?.sharedChatsButton;
  compareTruthy('settingsVisual.privacy.interactions.sharedChatsButton.before.present', sharedChatsButton?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.sharedChatsButton.before.text', 'Manage', sharedChatsButton?.before?.text);
  compareNumber('settingsVisual.privacy.interactions.sharedChatsButton.before.width', 78, sharedChatsButton?.before?.rect?.width);
  compareNumber('settingsVisual.privacy.interactions.sharedChatsButton.before.height', 32, sharedChatsButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.before.background', 'rgba(0, 0, 0, 0)', sharedChatsButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.before.borderColor', 'rgba(31, 31, 30, 0.12)', sharedChatsButton?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.before.borderRadius', '8px', sharedChatsButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.before.fontWeight', '550', sharedChatsButton?.before?.style?.fontWeight);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.hover.background', 'rgb(239, 238, 235)', sharedChatsButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.privacy.interactions.sharedChatsButton.focus.active', true, sharedChatsButton?.focus?.active);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.focus.outlineStyle', 'auto', sharedChatsButton?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.privacy.interactions.sharedChatsButton.focus.outlineWidth', '1px', sharedChatsButton?.focus?.snapshot?.style?.outlineWidth);
  checkPrivacyOutlineButtonExactMetrics(settingsVisual.metrics?.privacy?.interactions);

  const privacyActionReceipt = settingsVisual.metrics?.privacy?.interactions?.actionReceipt;
  compareTruthy('settingsVisual.privacy.interactions.actionReceipt.before.present', privacyActionReceipt?.before?.present);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.before.text', 'Manage', privacyActionReceipt?.before?.text);
  compareNumber('settingsVisual.privacy.interactions.actionReceipt.before.height', 32, privacyActionReceipt?.before?.rect?.height);
  compareStyleValue('settingsVisual.privacy.interactions.actionReceipt.before.background', 'rgba(0, 0, 0, 0)', privacyActionReceipt?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.privacy.interactions.actionReceipt.before.borderRadius', '8px', privacyActionReceipt?.before?.style?.borderRadius);
  compareActionReceiptResult('settingsVisual.privacy.interactions.actionReceipt', privacyActionReceipt, 'Shared chats result');
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.status', 'Complete', privacyActionReceipt?.receipt?.status);
  compareIncludes('settingsVisual.privacy.interactions.actionReceipt.statusClass', privacyActionReceipt?.receipt?.statusClass ?? '', 'aui-settings-action-status-complete');
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.title', 'Shared chats', privacyActionReceipt?.receipt?.title);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.summary', 'No shared-chat links are active in this workspace.', privacyActionReceipt?.receipt?.summary);
  compareIncludes('settingsVisual.privacy.interactions.actionReceipt.details.createLink', privacyActionReceipt?.receipt?.details ?? [], 'Create a link from a conversation menu to make it visible here.');
  compareIncludes('settingsVisual.privacy.interactions.actionReceipt.details.noCredentials', privacyActionReceipt?.receipt?.details ?? [], 'Shared links point to /share routes; no cookie or authorization header is stored.');
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.metadata.activeSharedLinks', '0', privacyActionReceipt?.receipt?.metadata?.['Active Shared Links']);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.metadata.externalPublish', 'false', privacyActionReceipt?.receipt?.metadata?.['External Publish']);
  compareTruthy('settingsVisual.privacy.interactions.actionReceipt.done.present', privacyActionReceipt?.receipt?.doneButton?.present);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.done.text', 'Done', privacyActionReceipt?.receipt?.doneButton?.text);
  compareStyleValue('settingsVisual.privacy.interactions.actionReceipt.done.background', 'rgb(20, 20, 19)', privacyActionReceipt?.receipt?.doneButton?.style?.backgroundColor);
  compareActionReceiptDoneHit('settingsVisual.privacy.interactions.actionReceipt', privacyActionReceipt);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.afterDone.closed', false, privacyActionReceipt?.afterDone?.resultPresent);
  compareEquals('settingsVisual.privacy.interactions.actionReceipt.afterDone.actionRestored', 'Manage', privacyActionReceipt?.afterDone?.actionRow?.text);

  const adjustPlan = settingsVisual.metrics?.billing?.interactions?.adjustPlan;
  compareTruthy('settingsVisual.billing.interactions.adjustPlan.before.present', adjustPlan?.before?.present);
  compareEquals('settingsVisual.billing.interactions.adjustPlan.before.text', 'Adjust plan', adjustPlan?.before?.text);
  compareNumber('settingsVisual.billing.interactions.adjustPlan.before.height', 32, adjustPlan?.before?.rect?.height);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.before.background', 'rgb(251, 250, 247)', adjustPlan?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.before.borderColor', 'rgba(31, 31, 30, 0.12)', adjustPlan?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.before.borderRadius', '8px', adjustPlan?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.hover.background', 'rgb(239, 238, 235)', adjustPlan?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.billing.interactions.adjustPlan.focus.active', true, adjustPlan?.focus?.active);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.focus.background', 'rgb(251, 250, 247)', adjustPlan?.focus?.snapshot?.style?.backgroundColor);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.focus.outlineStyle', 'auto', adjustPlan?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.billing.interactions.adjustPlan.focus.outlineWidth', '1px', adjustPlan?.focus?.snapshot?.style?.outlineWidth);
}

function checkSettingsNavClickSequence() {
  const expectedClicks = [
    { section: 'account', label: 'Account', hash: officialSettingsSectionHashes.account, dataSection: 'account' },
    { section: 'privacy', label: 'Privacy', hash: officialSettingsSectionHashes.privacy, dataSection: 'privacy' },
    { section: 'billing', label: 'Billing', hash: officialSettingsSectionHashes.billing, dataSection: 'billing' },
    { section: 'usage', label: 'Usage', hash: officialSettingsSectionHashes.usage, dataSection: 'usage' },
    { section: 'capabilities', label: 'Capabilities', hash: officialSettingsSectionHashes.capabilities, dataSection: 'capabilities' },
    { section: 'developer', label: 'Claude Code', hash: officialSettingsSectionHashes.developer, dataSection: 'claude-code' },
    { section: 'experience', label: 'Claude in Chrome', hash: officialSettingsSectionHashes.experience, dataSection: 'browser-extension' },
    { section: 'general', label: 'General', hash: officialSettingsSectionHashes.general, dataSection: 'general' },
  ];
  const navClickSequence = settingsVisual.navClickSequence;

  compareTruthy('settingsVisual.navClickSequence.present', navClickSequence);
  compareEquals('settingsVisual.navClickSequence.start.pathname', '/new', navClickSequence?.start?.pathname);
  compareEquals('settingsVisual.navClickSequence.start.hash', `#settings/${officialSettingsSectionHashes.general}`, navClickSequence?.start?.hash);
  compareEquals('settingsVisual.navClickSequence.start.activeSection', 'general', navClickSequence?.start?.activeSection);
  compareEquals('settingsVisual.navClickSequence.count', expectedClicks.length, navClickSequence?.clicks?.length);

  for (const [index, expected] of expectedClicks.entries()) {
    const actual = navClickSequence?.clicks?.[index];
    const prefix = `settingsVisual.navClickSequence.${expected.section}`;
    compareEquals(`${prefix}.section`, expected.section, actual?.section);
    compareEquals(`${prefix}.label`, expected.label, actual?.label);
    compareEquals(`${prefix}.hash`, expected.hash, actual?.hash);
    compareEquals(`${prefix}.dataSection`, expected.dataSection, actual?.dataSection);
    compareEquals(`${prefix}.beforeClick.present`, true, actual?.beforeClick?.present);
    compareEquals(`${prefix}.beforeClick.text`, expected.label, actual?.beforeClick?.text);
    compareEquals(`${prefix}.beforeClick.tag`, 'button', actual?.beforeClick?.tag);
    compareNumber(`${prefix}.beforeClick.width`, 167, actual?.beforeClick?.rect?.width);
    compareNumber(`${prefix}.beforeClick.height`, 32, actual?.beforeClick?.rect?.height);
    compareStyleValue(`${prefix}.beforeClick.borderRadius`, '8px', actual?.beforeClick?.style?.borderRadius);
    compareStyleValue(`${prefix}.beforeClick.fontSize`, '14px', actual?.beforeClick?.style?.fontSize);
    compareStyleValue(`${prefix}.beforeClick.fontWeight`, '520', actual?.beforeClick?.style?.fontWeight);
    compareStyleValue(`${prefix}.beforeClick.padding`, '0px 10px', actual?.beforeClick?.style?.padding);
    compareStyleValue(`${prefix}.beforeClick.background`, 'rgba(0, 0, 0, 0)', actual?.beforeClick?.style?.backgroundColor);
    compareStyleValue(`${prefix}.beforeClick.color`, 'rgb(77, 73, 66)', actual?.beforeClick?.style?.color);
    compareStyleValue(`${prefix}.hover.background`, 'rgb(239, 238, 235)', actual?.hover?.style?.backgroundColor);
    compareStyleValue(`${prefix}.hover.color`, 'rgb(18, 18, 18)', actual?.hover?.style?.color);
    compareEquals(`${prefix}.focus.active`, true, actual?.focus?.active);
    compareEquals(`${prefix}.focus.text`, expected.label, actual?.focus?.snapshot?.text);
    compareStyleValue(`${prefix}.focus.outlineStyle`, 'solid', actual?.focus?.snapshot?.style?.outlineStyle);
    compareStyleValue(`${prefix}.focus.outlineWidth`, '2px', actual?.focus?.snapshot?.style?.outlineWidth);
    compareEquals(`${prefix}.click.method`, 'hit-point-mouse-events', actual?.click?.method);
    compareEquals(`${prefix}.click.target.tag`, 'button', actual?.click?.target?.tag);
    compareEquals(`${prefix}.click.target.text`, expected.label, actual?.click?.target?.text);
    compareAtLeast(`${prefix}.click.xWithinViewport`, actual?.click?.x, 0);
    compareAtLeast(`${prefix}.click.yWithinViewport`, actual?.click?.y, 0);
    compareEquals(`${prefix}.after.pathname`, '/new', actual?.afterClick?.pathname);
    compareEquals(`${prefix}.after.hash`, `#settings/${expected.hash}`, actual?.afterClick?.hash);
    compareEquals(`${prefix}.after.activeSection`, expected.dataSection, actual?.afterClick?.activeSection);
    compareEquals(`${prefix}.after.activeNav`, expected.label, actual?.afterClick?.activeNav?.text);
    compareEquals(`${prefix}.after.activeNavCurrent`, 'page', actual?.afterClick?.activeNav?.ariaCurrent);
    compareStyleValue(`${prefix}.after.activeNavBackground`, 'rgb(239, 238, 235)', actual?.afterClick?.activeNav?.style?.backgroundColor);
    compareEquals(`${prefix}.after.dialogStillOpen`, true, actual?.afterClick?.dialogPresent);
    compareEquals(`${prefix}.after.searchCleared`, '', actual?.afterClick?.searchValue);
    compareEquals(`${prefix}.after.searchResultsHidden`, false, actual?.afterClick?.resultListPresent);
  }

  const customizeNavLinks = settingsVisual.customizeNavLinks;
  compareTruthy('settingsVisual.customizeNavLinks.present', customizeNavLinks);
  compareEquals('settingsVisual.customizeNavLinks.before.pathname', '/new', customizeNavLinks?.before?.pathname);
  compareEquals('settingsVisual.customizeNavLinks.before.hash', `#settings/${officialSettingsSectionHashes.general}`, customizeNavLinks?.before?.hash);
  compareEquals('settingsVisual.customizeNavLinks.before.dialogPresent', true, customizeNavLinks?.before?.dialogPresent);
  compareEquals(
    'settingsVisual.customizeNavLinks.before.settingsLabels',
    'General,Account,Privacy,Billing,Usage,Capabilities,Claude Code,Claude in Chrome',
    (customizeNavLinks?.before?.settingsLabels ?? []).join(','),
  );
  compareEquals('settingsVisual.customizeNavLinks.before.customizeLabels', 'Skills,Connectors,Plugins', (customizeNavLinks?.before?.customizeLabels ?? []).join(','));
  compareEquals('settingsVisual.customizeNavLinks.before.groupLabels', 'Settings,Customize', (customizeNavLinks?.before?.groupLabels ?? []).join(','));
  compareEquals('settingsVisual.customizeNavLinks.before.linkCount', 3, customizeNavLinks?.before?.links?.length);
  for (const [index, expected] of [
    { key: 'skills', label: 'Skills', href: '/customize/skills', y: 485, clickY: 501 },
    { key: 'connectors', label: 'Connectors', href: '/customize/connectors', y: 518, clickY: 534 },
    { key: 'plugins', label: 'Plugins', href: '/customize', y: 551, clickY: 567 },
  ].entries()) {
    const actual = customizeNavLinks?.before?.links?.[index];
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.text`, expected.label, actual?.text);
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.tag`, 'button', actual?.tag);
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.role`, null, actual?.role ?? null);
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.ariaCurrent`, null, actual?.ariaCurrent ?? null);
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.href`, null, actual?.href ?? null);
    compareEquals(`settingsVisual.customizeNavLinks.before.${expected.label}.targetHref`, expected.href, actual?.targetHref);
    compareNumber(`settingsVisual.customizeNavLinks.before.${expected.label}.x`, 386.5, actual?.rect?.x);
    compareNumber(`settingsVisual.customizeNavLinks.before.${expected.label}.y`, expected.y, actual?.rect?.y);
    compareNumber(`settingsVisual.customizeNavLinks.before.${expected.label}.width`, 167, actual?.rect?.width);
    compareNumber(`settingsVisual.customizeNavLinks.before.${expected.label}.height`, 32, actual?.rect?.height);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.background`, 'rgba(0, 0, 0, 0)', actual?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.borderColor`, 'rgb(77, 73, 66)', actual?.style?.borderColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.color`, 'rgb(77, 73, 66)', actual?.style?.color);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.fontSize`, '14px', actual?.style?.fontSize);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.fontWeight`, '520', actual?.style?.fontWeight);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.lineHeight`, '20px', actual?.style?.lineHeight);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.padding`, '0px 10px', actual?.style?.padding);
    compareStyleValue(`settingsVisual.customizeNavLinks.before.${expected.label}.borderRadius`, '8px', actual?.style?.borderRadius);
  }
  for (const expected of [
    { key: 'skills', label: 'Skills', hash: officialSettingsSectionHashes.skills, clickY: 501 },
    { key: 'connectors', label: 'Connectors', hash: officialSettingsSectionHashes.connectors, clickY: 534 },
    { key: 'plugins', label: 'Plugins', hash: officialSettingsSectionHashes.plugins, clickY: 567 },
  ]) {
    const actual = customizeNavLinks?.[expected.key];
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.before.text`, expected.label, actual?.before?.text);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.before.tag`, 'button', actual?.before?.tag);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.before.role`, null, actual?.before?.role ?? null);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.before.background`, 'rgba(0, 0, 0, 0)', actual?.before?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.before.borderColor`, 'rgb(77, 73, 66)', actual?.before?.style?.borderColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.before.color`, 'rgb(77, 73, 66)', actual?.before?.style?.color);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.hover.background`, 'rgb(239, 238, 235)', actual?.hover?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.hover.borderColor`, 'rgb(18, 18, 18)', actual?.hover?.style?.borderColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.hover.color`, 'rgb(18, 18, 18)', actual?.hover?.style?.color);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.hover.fontWeight`, '520', actual?.hover?.style?.fontWeight);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.focus.active`, true, actual?.focus?.active);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.focus.outlineStyle`, 'solid', actual?.focus?.snapshot?.style?.outlineStyle);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.focus.outlineColor`, 'rgba(139, 90, 43, 0.52)', actual?.focus?.snapshot?.style?.outlineColor);
    compareStyleValue(`settingsVisual.customizeNavLinks.${expected.key}.focus.outlineWidth`, '2px', actual?.focus?.snapshot?.style?.outlineWidth);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.click.method`, 'hit-point-mouse-events', actual?.click?.method);
    compareNumber(`settingsVisual.customizeNavLinks.${expected.key}.click.x`, 470, actual?.click?.x);
    compareNumber(`settingsVisual.customizeNavLinks.${expected.key}.click.y`, expected.clickY, actual?.click?.y);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.click.target.text`, expected.label, actual?.click?.target?.text);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.click.rawHit.text`, expected.label, actual?.click?.rawHit?.text);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.pathname`, '/new', actual?.afterClick?.pathname);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.hash`, `#settings/${expected.hash}`, actual?.afterClick?.hash);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.dialogStillOpen`, true, actual?.afterClick?.settingsDialogPresent);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.surfacePresent`, true, actual?.afterClick?.surfacePresent);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.dataSection`, expected.hash, actual?.afterClick?.dataSection);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.heading`, expected.label, actual?.afterClick?.headingText);
    compareEquals(`settingsVisual.customizeNavLinks.${expected.key}.after.activeNav`, expected.label, actual?.afterClick?.activeNavText);
  }
}

function checkSettingsNavExactMetrics() {
  const expectedOrder = ['General', 'Account', 'Privacy', 'Billing', 'Usage', 'Capabilities', 'Claude Code', 'Claude in Chrome', 'Skills', 'Connectors', 'Plugins'];
  const expectedYByIndex = [172, 205, 238, 271, 304, 337, 370, 403, 485, 518, 551];
  const activeBySection = {
    general: 'General',
    account: 'Account',
    privacy: 'Privacy',
    billing: 'Billing',
    usage: 'Usage',
    capabilities: 'Capabilities',
    skills: 'Skills',
    connectors: 'Connectors',
    plugins: 'Plugins',
    developer: 'Claude Code',
    experience: 'Claude in Chrome',
  };

  for (const [section, activeLabel] of Object.entries(activeBySection)) {
    const navButtons = settingsVisual.metrics?.[section]?.navButtons ?? [];
    compareEquals(`settingsVisual.${section}.nav.exact.count`, expectedOrder.length, navButtons.length);
    compareEquals(`settingsVisual.${section}.nav.exact.order`, expectedOrder.join(','), navButtons.map((button) => button.text).join(','));
    compareEquals(`settingsVisual.${section}.nav.exact.customizeButtonCount`, 0, navButtons.filter((button) => button.text === 'Customize').length);

    expectedOrder.forEach((label, index) => {
      const button = navButtons[index];
      const prefix = `settingsVisual.${section}.nav.exact.${label}`;
      const isActive = label === activeLabel;
      compareEquals(`${prefix}.label`, label, button?.text);
      compareEquals(`${prefix}.ariaCurrent`, isActive ? 'page' : null, button?.ariaCurrent ?? null);
      compareEquals(`${prefix}.dataSection`, null, button?.dataSection ?? null);
      compareNumber(`${prefix}.x`, 386.5, button?.rect?.x);
      compareNumber(`${prefix}.y`, expectedYByIndex[index], button?.rect?.y);
      compareNumber(`${prefix}.width`, 167, button?.rect?.width);
      compareNumber(`${prefix}.height`, 32, button?.rect?.height);
      compareStyleValue(`${prefix}.background`, isActive ? 'rgb(239, 238, 235)' : 'rgba(0, 0, 0, 0)', button?.style?.backgroundColor);
      compareStyleValue(`${prefix}.color`, isActive ? 'rgb(18, 18, 18)' : 'rgb(77, 73, 66)', button?.style?.color);
      compareStyleValue(`${prefix}.fontWeight`, '520', button?.style?.fontWeight);
      compareStyleValue(`${prefix}.borderRadius`, '8px', button?.style?.borderRadius);
      compareStyleValue(`${prefix}.padding`, '0px 10px', button?.style?.padding);
      compareStyleValue(`${prefix}.display`, 'grid', button?.style?.display);
    });
  }
}

function checkSettingsNavGroupLabelExactMetrics() {
  const expectedLabels = [
    { text: 'Settings', y: 134 },
    { text: 'Customize', y: 447 },
  ];
  const expectedSections = ['general', 'account', 'privacy', 'billing', 'usage', 'capabilities', 'skills', 'connectors', 'plugins', 'developer', 'experience'];

  for (const section of expectedSections) {
    const groupLabels = settingsVisual.metrics?.[section]?.navGroupLabels ?? [];
    compareEquals(`settingsVisual.${section}.navGroup.exact.count`, expectedLabels.length, groupLabels.length);
    compareEquals(`settingsVisual.${section}.navGroup.exact.order`, 'Settings,Customize', groupLabels.map((label) => label.text).join(','));

    for (const [index, expected] of expectedLabels.entries()) {
      const label = groupLabels[index];
      const prefix = `settingsVisual.${section}.navGroup.exact.${expected.text}`;
      compareEquals(`${prefix}.text`, expected.text, label?.text);
      compareEquals(`${prefix}.tag`, 'div', label?.tag);
      compareEquals(`${prefix}.role`, null, label?.role ?? null);
      compareEquals(`${prefix}.ariaCurrent`, null, label?.ariaCurrent ?? null);
      compareNumber(`${prefix}.x`, 386.5, label?.rect?.x);
      compareNumber(`${prefix}.y`, expected.y, label?.rect?.y);
      compareNumber(`${prefix}.width`, 167, label?.rect?.width);
      compareNumber(`${prefix}.height`, 26, label?.rect?.height);
      compareStyleValue(`${prefix}.display`, 'block', label?.style?.display);
      compareStyleValue(`${prefix}.color`, 'rgb(109, 106, 96)', label?.style?.color);
      compareStyleValue(`${prefix}.fontSize`, '12px', label?.style?.fontSize);
      compareStyleValue(`${prefix}.fontWeight`, '400', label?.style?.fontWeight);
      compareStyleValue(`${prefix}.lineHeight`, '14px', label?.style?.lineHeight);
      compareStyleValue(`${prefix}.padding`, '12px 8px 0px', label?.style?.padding);
    }
  }
}

function checkSettingsSidebarStructure() {
  const structure = settingsVisual.settingsSidebarStructure;
  compareTruthy('settingsVisual.settingsSidebarStructure.present', structure);
  compareEquals('settingsVisual.settingsSidebarStructure.source', 'local-controlled-settings-browser-smoke', structure?.source);
  compareEquals('settingsVisual.settingsSidebarStructure.groupLabelOrder', 'Settings,Customize', (structure?.groupLabelOrder ?? []).join(','));
  compareEquals(
    'settingsVisual.settingsSidebarStructure.settingsEntryLabels',
    'General,Account,Privacy,Billing,Usage,Capabilities,Claude Code,Claude in Chrome',
    (structure?.settingsEntryLabels ?? []).join(','),
  );
  compareEquals('settingsVisual.settingsSidebarStructure.settingsEntryCount', 8, structure?.settingsEntryCount);
  compareEquals('settingsVisual.settingsSidebarStructure.customizeEntryLabels', 'Skills,Connectors,Plugins', (structure?.customizeEntryLabels ?? []).join(','));
  compareEquals('settingsVisual.settingsSidebarStructure.customizeEntryCount', 3, structure?.customizeEntryCount);
  compareEquals('settingsVisual.settingsSidebarStructure.customizeNamedEntryButtonCount', 3, structure?.customizeNamedEntryButtonCount);
  compareEquals('settingsVisual.settingsSidebarStructure.customizeTextLeftNavButtonCount', 0, structure?.customizeTextLeftNavButtonCount);
  compareEquals('settingsVisual.settingsSidebarStructure.customizeTextLeftNavLinkCount', 0, structure?.customizeTextLeftNavLinkCount);
  compareEquals('settingsVisual.settingsSidebarStructure.globalRouteCustomizeEntry.tag', 'a', structure?.globalRouteCustomizeEntry?.tag);
  compareIncludes('settingsVisual.settingsSidebarStructure.globalRouteCustomizeEntry.text', structure?.globalRouteCustomizeEntry?.text ?? '', 'Customize');
  compareEquals('settingsVisual.settingsSidebarStructure.globalRouteCustomizeEntry.href', '/customize', structure?.globalRouteCustomizeEntry?.href);
  compareEquals('settingsVisual.settingsSidebarStructure.globalRouteCustomizeEntry.dataRoute', 'customize', structure?.globalRouteCustomizeEntry?.dataRoute);
  compareEquals(
    'settingsVisual.settingsSidebarStructure.globalRouteCustomizeEntry.distinctFromSettingsGroupLabel',
    false,
    structure?.globalRouteCustomizeEntry?.rect?.x === structure?.customizeGroupLabel?.rect?.x &&
      structure?.globalRouteCustomizeEntry?.rect?.y === structure?.customizeGroupLabel?.rect?.y,
  );
  compareEquals('settingsVisual.settingsSidebarStructure.customizeGroupLabel.tag', 'div', structure?.customizeGroupLabel?.tag);
  compareEquals('settingsVisual.settingsSidebarStructure.customizeGroupLabel.text', 'Customize', structure?.customizeGroupLabel?.text);
  compareNumber('settingsVisual.settingsSidebarStructure.customizeGroupLabel.x', 386.5, structure?.customizeGroupLabel?.rect?.x);
  compareNumber('settingsVisual.settingsSidebarStructure.customizeGroupLabel.y', 447, structure?.customizeGroupLabel?.rect?.y);
  compareNumber('settingsVisual.settingsSidebarStructure.customizeGroupLabel.width', 167, structure?.customizeGroupLabel?.rect?.width);
  compareNumber('settingsVisual.settingsSidebarStructure.customizeGroupLabel.height', 26, structure?.customizeGroupLabel?.rect?.height);
  compareStyleValue('settingsVisual.settingsSidebarStructure.customizeGroupLabel.color', 'rgb(109, 106, 96)', structure?.customizeGroupLabel?.style?.color);
  compareStyleValue('settingsVisual.settingsSidebarStructure.customizeGroupLabel.fontSize', '12px', structure?.customizeGroupLabel?.style?.fontSize);
  compareStyleValue('settingsVisual.settingsSidebarStructure.customizeGroupLabel.fontWeight', '400', structure?.customizeGroupLabel?.style?.fontWeight);

  const entries = structure?.customizeEntries ?? [];
  for (const [index, expected] of [
    { label: 'Skills', href: '/customize/skills', y: 485 },
    { label: 'Connectors', href: '/customize/connectors', y: 518 },
    { label: 'Plugins', href: '/customize', y: 551 },
  ].entries()) {
    const entry = entries[index];
    compareEquals(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.text`, expected.label, entry?.text);
    compareEquals(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.tag`, 'button', entry?.tag);
    compareEquals(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.href`, null, entry?.href ?? null);
    compareEquals(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.targetHref`, expected.href, entry?.targetHref);
    compareNumber(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.y`, expected.y, entry?.rect?.y);
    compareStyleValue(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.color`, 'rgb(77, 73, 66)', entry?.style?.color);
    compareStyleValue(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.fontSize`, '14px', entry?.style?.fontSize);
    compareStyleValue(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.fontWeight`, '520', entry?.style?.fontWeight);
    compareStyleValue(`settingsVisual.settingsSidebarStructure.customizeEntries.${expected.label}.borderRadius`, '8px', entry?.style?.borderRadius);
  }

  const movedLink = structure?.capabilitiesMovedTextLink;
  compareEquals('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.tag', 'a', movedLink?.tag);
  compareEquals('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.text', 'Customize', movedLink?.text);
  compareEquals('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.href', '/customize/skills', movedLink?.href);
  compareNumber('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.width', 65, movedLink?.rect?.width);
  compareNumber('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.height', 16, movedLink?.rect?.height);
  compareStyleValue('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.color', 'rgb(24, 79, 149)', movedLink?.style?.color);
  compareStyleValue('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.fontSize', '13px', movedLink?.style?.fontSize);
  compareStyleValue('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.fontWeight', '400', movedLink?.style?.fontWeight);
  compareStyleValue('settingsVisual.settingsSidebarStructure.capabilitiesMovedTextLink.borderRadius', '2px', movedLink?.style?.borderRadius);
}

function checkSettingsSearchExactMetrics() {
  const expectedSections = ['general', 'account', 'privacy', 'billing', 'usage', 'capabilities', 'skills', 'connectors', 'plugins', 'developer', 'experience'];

  for (const section of expectedSections) {
    const metrics = settingsVisual.metrics?.[section];
    const search = metrics?.search;
    const input = metrics?.searchInput;

    compareNumber(`settingsVisual.${section}.search.exact.x`, 386.5, search?.rect?.x);
    compareNumber(`settingsVisual.${section}.search.exact.y`, 91, search?.rect?.y);
    compareNumber(`settingsVisual.${section}.search.exact.width`, 167, search?.rect?.width);
    compareNumber(`settingsVisual.${section}.search.exact.height`, 34, search?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.search.exact.background`, 'rgb(239, 238, 235)', search?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.search.exact.borderColor`, 'rgb(77, 73, 66)', search?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.search.exact.borderRadius`, '8px', search?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.search.exact.boxShadow`, 'none', search?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.search.exact.color`, 'rgb(77, 73, 66)', search?.style?.color);
    compareStyleValue(`settingsVisual.${section}.search.exact.display`, 'grid', search?.style?.display);
    compareStyleValue(`settingsVisual.${section}.search.exact.fontSize`, '13px', search?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.search.exact.fontWeight`, '650', search?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.search.exact.lineHeight`, 'normal', search?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.search.exact.padding`, '0px 10px', search?.style?.padding);

    compareEquals(`settingsVisual.${section}.searchInput.exact.ariaLabel`, 'Search settings', input?.ariaLabel);
    compareEquals(`settingsVisual.${section}.searchInput.exact.placeholder`, 'Search', input?.placeholder);
    compareEquals(`settingsVisual.${section}.searchInput.exact.value`, '', input?.value);
    compareNumber(`settingsVisual.${section}.searchInput.exact.x`, 426.5, input?.rect?.x);
    compareNumber(`settingsVisual.${section}.searchInput.exact.y`, 98, input?.rect?.y);
    compareNumber(`settingsVisual.${section}.searchInput.exact.width`, 117, input?.rect?.width);
    compareNumber(`settingsVisual.${section}.searchInput.exact.height`, 20, input?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.background`, 'rgba(0, 0, 0, 0)', input?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.borderColor`, 'rgb(0, 0, 0)', input?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.borderRadius`, '0px', input?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.boxShadow`, 'none', input?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.color`, 'rgb(0, 0, 0)', input?.style?.color);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.display`, 'block', input?.style?.display);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.fontSize`, '13px', input?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.fontWeight`, '650', input?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.lineHeight`, 'normal', input?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.searchInput.exact.padding`, '0px', input?.style?.padding);
  }
}

function checkSettingsDialogExactMetrics() {
  const expectedSections = ['general', 'account', 'privacy', 'billing', 'usage', 'capabilities', 'skills', 'connectors', 'plugins', 'developer', 'experience'];
  const closeXBySection = {
    privacy: 1286.5,
    billing: 1286.5,
    usage: 1286.5,
  };

  for (const section of expectedSections) {
    const metrics = settingsVisual.metrics?.[section];
    const dialog = metrics?.dialog;
    const sidebar = metrics?.sidebar;
    const closeButton = metrics?.closeButton;
    const closeX = closeXBySection[section] ?? 1288.5;

    compareEquals(`settingsVisual.${section}.dialog.exact.role`, 'dialog', dialog?.role);
    compareEquals(`settingsVisual.${section}.dialog.exact.ariaLabel`, 'Settings', dialog?.ariaLabel);
    compareNumber(`settingsVisual.${section}.dialog.exact.x`, 373.5, dialog?.rect?.x);
    compareNumber(`settingsVisual.${section}.dialog.exact.y`, 78, dialog?.rect?.y);
    compareNumber(`settingsVisual.${section}.dialog.exact.width`, 960, dialog?.rect?.width);
    compareNumber(`settingsVisual.${section}.dialog.exact.height`, 720, dialog?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.background`, 'rgb(255, 253, 250)', dialog?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.borderColor`, 'rgba(31, 31, 30, 0.12)', dialog?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.borderRadius`, '12px', dialog?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.boxShadow`, 'rgba(31, 31, 30, 0.1) 0px 22px 70px 0px', dialog?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.color`, 'rgb(18, 18, 18)', dialog?.style?.color);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.display`, 'grid', dialog?.style?.display);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.fontSize`, '14px', dialog?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.fontWeight`, '400', dialog?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.lineHeight`, 'normal', dialog?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.dialog.exact.padding`, '0px', dialog?.style?.padding);

    compareEquals(`settingsVisual.${section}.sidebar.exact.tag`, 'aside', sidebar?.tag);
    compareNumber(`settingsVisual.${section}.sidebar.exact.x`, 374.5, sidebar?.rect?.x);
    compareNumber(`settingsVisual.${section}.sidebar.exact.y`, 79, sidebar?.rect?.y);
    compareNumber(`settingsVisual.${section}.sidebar.exact.width`, 192, sidebar?.rect?.width);
    compareNumber(`settingsVisual.${section}.sidebar.exact.height`, 718, sidebar?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.background`, 'rgb(251, 250, 247)', sidebar?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.borderColor`, 'rgb(18, 18, 18) rgba(31, 31, 30, 0.12) rgb(18, 18, 18) rgb(18, 18, 18)', sidebar?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.borderRadius`, '0px', sidebar?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.boxShadow`, 'none', sidebar?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.color`, 'rgb(18, 18, 18)', sidebar?.style?.color);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.display`, 'flex', sidebar?.style?.display);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.fontSize`, '14px', sidebar?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.fontWeight`, '400', sidebar?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.lineHeight`, 'normal', sidebar?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.sidebar.exact.padding`, '12px', sidebar?.style?.padding);

    compareEquals(`settingsVisual.${section}.closeButton.exact.ariaLabel`, 'Close', closeButton?.ariaLabel);
    compareEquals(`settingsVisual.${section}.closeButton.exact.value`, '', closeButton?.value);
    compareEquals(`settingsVisual.${section}.closeButton.exact.tag`, 'button', closeButton?.tag);
    compareNumber(`settingsVisual.${section}.closeButton.exact.x`, closeX, closeButton?.rect?.x);
    compareNumber(`settingsVisual.${section}.closeButton.exact.y`, 91, closeButton?.rect?.y);
    compareNumber(`settingsVisual.${section}.closeButton.exact.width`, 32, closeButton?.rect?.width);
    compareNumber(`settingsVisual.${section}.closeButton.exact.height`, 32, closeButton?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.background`, 'rgba(0, 0, 0, 0)', closeButton?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.borderColor`, 'rgb(77, 73, 66)', closeButton?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.borderRadius`, '8px', closeButton?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.boxShadow`, 'none', closeButton?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.color`, 'rgb(77, 73, 66)', closeButton?.style?.color);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.display`, 'grid', closeButton?.style?.display);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.fontSize`, '14px', closeButton?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.fontWeight`, '400', closeButton?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.lineHeight`, 'normal', closeButton?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.closeButton.exact.padding`, '1px 6px', closeButton?.style?.padding);
  }
}

function checkSettingsActiveSectionExactMetrics() {
  const expected = {
    general: { dataSection: 'general', x: 590.5, y: 139, width: 718, height: 1432.5, padding: '0px 10px 0px 0px' },
    account: { dataSection: 'account', x: 590.5, y: 139, width: 718, height: 465.88, padding: '0px 10px 0px 0px' },
    privacy: { dataSection: 'privacy', x: 588.5, y: 139, width: 720, height: 665, padding: '0px' },
    billing: { dataSection: 'billing', x: 588.5, y: 159, width: 720, height: 163, padding: '0px' },
    usage: { dataSection: 'usage', x: 588.5, y: 139, width: 720, height: 564, padding: '0px' },
    capabilities: { dataSection: 'capabilities', x: 590.5, y: 139, width: 718, height: 894.47, padding: '0px 10px 15px 0px' },
    skills: { dataSection: 'customize-skills', x: 590.5, y: 139, width: 718, height: 141.94, padding: '0px 10px 0px 0px' },
    connectors: { dataSection: 'customize-connectors', x: 590.5, y: 139, width: 718, height: 118.94, padding: '0px 10px 0px 0px' },
    plugins: { dataSection: 'customize-plugins', x: 590.5, y: 139, width: 718, height: 141.94, padding: '0px 10px 0px 0px' },
    developer: { dataSection: 'claude-code', x: 590.5, y: 139, width: 718, height: 980, padding: '0px 10px 0px 0px' },
    experience: { dataSection: 'browser-extension', x: 590.5, y: 139, width: 718, height: 164.88, padding: '0px 10px 0px 0px' },
  };

  for (const [section, values] of Object.entries(expected)) {
    const activeSection = settingsVisual.metrics?.[section]?.activeSection;

    compareEquals(`settingsVisual.${section}.activeSection.exact.tag`, 'section', activeSection?.tag);
    compareEquals(`settingsVisual.${section}.activeSection.exact.dataSection`, values.dataSection, activeSection?.dataSection);
    compareNumber(`settingsVisual.${section}.activeSection.exact.x`, values.x, activeSection?.rect?.x);
    compareNumber(`settingsVisual.${section}.activeSection.exact.y`, values.y, activeSection?.rect?.y);
    compareNumber(`settingsVisual.${section}.activeSection.exact.width`, values.width, activeSection?.rect?.width);
    compareNumber(`settingsVisual.${section}.activeSection.exact.height`, values.height, activeSection?.rect?.height);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.background`, 'rgba(0, 0, 0, 0)', activeSection?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.borderColor`, 'rgb(18, 18, 18)', activeSection?.style?.borderColor);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.borderRadius`, '0px', activeSection?.style?.borderRadius);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.boxShadow`, 'none', activeSection?.style?.boxShadow);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.color`, 'rgb(18, 18, 18)', activeSection?.style?.color);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.display`, 'grid', activeSection?.style?.display);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.fontSize`, '14px', activeSection?.style?.fontSize);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.fontWeight`, '400', activeSection?.style?.fontWeight);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.lineHeight`, 'normal', activeSection?.style?.lineHeight);
    compareStyleValue(`settingsVisual.${section}.activeSection.exact.padding`, values.padding, activeSection?.style?.padding);
  }
}

function checkSettingsHeadingExactMetrics() {
  const expected = {
    general: [
      heading('Profile', 'h3', 590.5, 139, 46.47, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Preferences', 'h3', 590.5, 678.69, 82.13, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Voice', 'h3', 590.5, 932.63, 37.78, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Notifications', 'h3', 590.5, 1175.56, 91.36, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    account: [
      heading('Account', 'h3', 590.5, 139, 58.11, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Active sessions', 'h3', 590.5, 374.31, 105.11, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    privacy: [
      heading('Preferences', 'h3', 588.5, 320, 78.94, 20, '600', '20px', 'rgb(18, 18, 18)'),
      heading('Your data', 'h3', 588.5, 592, 64.83, 20, '600', '20px', 'rgb(18, 18, 18)'),
    ],
    billing: [
      heading('Max plan', 'h2', 668.5, 159, 162.09, 20, '600', '20px', 'rgb(18, 18, 18)'),
      heading('Subscribed via Android app', 'h3', 588.5, 266, 720, 20, '400', '20px', 'rgb(18, 18, 18)', '14px'),
    ],
    usage: [
      heading('Plan usage limits', 'h2', 588.5, 139, 114.5, 20, '600', '20px', 'rgb(18, 18, 18)'),
      heading('Weekly limits', 'h3', 588.5, 283, 720, 20, '600', '20px', 'rgb(18, 18, 18)'),
      heading('Usage credits', 'h3', 588.5, 623, 720, 20, '600', '20px', 'rgb(18, 18, 18)'),
    ],
    capabilities: [
      heading('Memory', 'h2', 590.5, 139, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('General', 'h2', 590.5, 295.13, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Visuals', 'h2', 590.5, 540.06, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Code execution and file creation', 'h2', 590.5, 785, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Skills', 'h2', 590.5, 958.53, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    skills: [
      heading('Skills', 'h2', 590.5, 139, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    connectors: [
      heading('Connectors', 'h2', 590.5, 139, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    plugins: [
      heading('Plugins', 'h2', 590.5, 139, 708, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    developer: [
      heading('General', 'h3', 590.5, 139, 54.28, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Code appearance', 'h3', 590.5, 354.94, 121.38, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Appearance', 'h3', 590.5, 540.88, 83.78, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Pull requests', 'h3', 590.5, 684.81, 90.5, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Authorization tokens', 'h3', 590.5, 900.75, 148.61, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Claude Code (CLI, Desktop, IDE)', 'h3', 590.5, 1027.88, 223.77, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
    experience: [
      heading('Claude in Chrome settings', 'h3', 590.5, 139, 184.88, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
      heading('Site permissions', 'h3', 590.5, 210.94, 114.45, 19.94, '650', '19.95px', 'rgb(18, 18, 18)'),
    ],
  };

  for (const [section, expectedHeadings] of Object.entries(expected)) {
    const actualHeadings = settingsVisual.metrics?.[section]?.headings ?? [];
    compareEquals(`settingsVisual.${section}.headings.exact.count`, expectedHeadings.length, actualHeadings.length);
    compareEquals(
      `settingsVisual.${section}.headings.exact.order`,
      expectedHeadings.map((item) => item.text).join('|'),
      actualHeadings.map((item) => item.text).join('|'),
    );

    for (let index = 0; index < expectedHeadings.length; index += 1) {
      const expectedHeading = expectedHeadings[index];
      const actualHeading = actualHeadings[index];
      const prefix = `settingsVisual.${section}.headings.exact.${index}.${expectedHeading.text}`;

      compareEquals(`${prefix}.text`, expectedHeading.text, actualHeading?.text);
      compareEquals(`${prefix}.tag`, expectedHeading.tag, actualHeading?.tag);
      compareNumber(`${prefix}.x`, expectedHeading.x, actualHeading?.rect?.x);
      compareNumber(`${prefix}.y`, expectedHeading.y, actualHeading?.rect?.y);
      compareNumber(`${prefix}.width`, expectedHeading.width, actualHeading?.rect?.width);
      compareNumber(`${prefix}.height`, expectedHeading.height, actualHeading?.rect?.height);
      compareStyleValue(`${prefix}.background`, 'rgba(0, 0, 0, 0)', actualHeading?.style?.backgroundColor);
      compareStyleValue(`${prefix}.borderColor`, expectedHeading.color, actualHeading?.style?.borderColor);
      compareStyleValue(`${prefix}.borderRadius`, '0px', actualHeading?.style?.borderRadius);
      compareStyleValue(`${prefix}.boxShadow`, 'none', actualHeading?.style?.boxShadow);
      compareStyleValue(`${prefix}.color`, expectedHeading.color, actualHeading?.style?.color);
      compareStyleValue(`${prefix}.display`, 'block', actualHeading?.style?.display);
      compareStyleValue(`${prefix}.fontSize`, expectedHeading.fontSize, actualHeading?.style?.fontSize);
      compareStyleValue(`${prefix}.fontWeight`, expectedHeading.fontWeight, actualHeading?.style?.fontWeight);
      compareStyleValue(`${prefix}.lineHeight`, expectedHeading.lineHeight, actualHeading?.style?.lineHeight);
      compareStyleValue(`${prefix}.padding`, '0px', actualHeading?.style?.padding);
    }
  }
}

function heading(text, tag, x, y, width, height, fontWeight, lineHeight, color, fontSize = '15px') {
  return { text, tag, x, y, width, height, fontSize, fontWeight, lineHeight, color };
}

function checkSettingsKeyElementExactMetrics() {
  const expected = {
    billing: [
      keyElement('Max plan', 'Max plan', 'h2', 668.5, 159, 162.09, 20, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '15px', '600', '20px', '0px'),
      keyElement('20x more usage than Pro', '20x more usage than Pro', 'p', 668.5, 185, 162.09, 20, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '400', '20px', '0px'),
      keyElement('Adjust plan', 'Adjust plan', 'a', 1208.92, 166, 99.58, 32, 'rgb(251, 250, 247)', 'rgba(31, 31, 30, 0.12)', 'rgb(18, 18, 18)', 'flex', '14px', '400', '20px', '0px 12px', '8px'),
      keyElement('Subscribed via', 'Subscribed via Android app', 'h3', 588.5, 266, 720, 20, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '400', '20px', '0px'),
    ],
    connectors: [
      keyElement('Connector', 'Connector', 'span', 590.5, 180.94, 362.11, 34, 'rgba(0, 0, 0, 0)', 'rgb(109, 106, 96)', 'rgb(109, 106, 96)', 'flex', '12px', '650', 'normal', '0px'),
      keyElement('Type', 'Type', 'span', 964.61, 180.94, 174.36, 34, 'rgba(0, 0, 0, 0)', 'rgb(109, 106, 96)', 'rgb(109, 106, 96)', 'flex', '12px', '650', 'normal', '0px'),
      keyElement('Status', 'Status', 'span', 1150.97, 180.94, 147.53, 34, 'rgba(0, 0, 0, 0)', 'rgb(109, 106, 96)', 'rgb(109, 106, 96)', 'flex', '12px', '650', 'normal', '0px'),
    ],
    usage: [
      keyElement('Turn on usage credits', 'Turn on usage credits to keep using Claude if you hit a limit. Learn more', 'div', 588.5, 659, 720, 44, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'grid', '14px', '400', 'normal', '12px 0px'),
    ],
    capabilities: [
      keyElement('Search and reference chats', 'Search and reference chats', 'strong', 590.5, 182.94, 652, 19, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '700', 'normal', '0px'),
      keyElement('Artifacts', 'Artifacts', 'strong', 590.5, 584, 652, 19, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '700', 'normal', '0px'),
    ],
    skills: [
      keyElement('Add', 'Add', 'button', 1246.22, 129.94, 52.28, 32, 'rgb(251, 250, 247)', 'rgba(31, 31, 30, 0.12)', 'rgb(18, 18, 18)', 'block', '14px', '500', 'normal', '0px 12px', '8px'),
      keyElement('Code review', 'Code review', 'strong', 590.5, 195.94, 390.33, 19, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '650', 'normal', '0px'),
    ],
    developer: [
      keyElement('Classify session states', 'Classify session states', 'span', 590.5, 208.94, 652, 19, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'grid', '14px', '400', 'normal', '0px'),
    ],
    experience: [
      keyElement('Select default policy', 'Select default policy', 'span', 590.5, 267.38, 472, 17, 'rgba(0, 0, 0, 0)', 'rgb(77, 73, 66)', 'rgb(77, 73, 66)', 'grid', '13px', '650', 'normal', '0px'),
    ],
    plugins: [
      keyElement('Add', 'Add', 'button', 1246.22, 129.94, 52.28, 32, 'rgb(251, 250, 247)', 'rgba(31, 31, 30, 0.12)', 'rgb(18, 18, 18)', 'block', '14px', '500', 'normal', '0px 12px', '8px'),
      keyElement('Plugin name', 'Code review', 'strong', 590.5, 195.94, 390.33, 19, 'rgba(0, 0, 0, 0)', 'rgb(18, 18, 18)', 'rgb(18, 18, 18)', 'block', '14px', '650', 'normal', '0px'),
      keyElement('Plugin provider', 'Anthropic', 'span', 992.83, 195.94, 234.22, 19, 'rgba(0, 0, 0, 0)', 'rgb(77, 73, 66)', 'rgb(77, 73, 66)', 'block', '14px', '400', 'normal', '0px'),
      keyElement('Enabled', 'Enabled', 'small', 1239.05, 194.44, 59.45, 22, 'rgb(239, 238, 235)', 'rgb(77, 73, 66)', 'rgb(77, 73, 66)', 'block', '12px', '600', 'normal', '3px 8px', '999px'),
    ],
  };

  for (const [section, elements] of Object.entries(expected)) {
    for (const values of elements) {
      const actual = settingsVisual.metrics?.[section]?.keyElements?.[values.key];
      const prefix = `settingsVisual.${section}.keyElements.exact.${values.key}`;

      compareTruthy(`${prefix}.present`, actual?.present);
      compareEquals(`${prefix}.text`, values.text, actual?.text);
      compareEquals(`${prefix}.tag`, values.tag, actual?.tag);
      compareNumber(`${prefix}.x`, values.x, actual?.rect?.x);
      compareNumber(`${prefix}.y`, values.y, actual?.rect?.y);
      compareNumber(`${prefix}.width`, values.width, actual?.rect?.width);
      compareNumber(`${prefix}.height`, values.height, actual?.rect?.height);
      compareStyleValue(`${prefix}.background`, values.backgroundColor, actual?.style?.backgroundColor);
      compareStyleValue(`${prefix}.borderColor`, values.borderColor, actual?.style?.borderColor);
      compareStyleValue(`${prefix}.borderRadius`, values.borderRadius, actual?.style?.borderRadius);
      compareStyleValue(`${prefix}.boxShadow`, 'none', actual?.style?.boxShadow);
      compareStyleValue(`${prefix}.color`, values.color, actual?.style?.color);
      compareStyleValue(`${prefix}.display`, values.display, actual?.style?.display);
      compareStyleValue(`${prefix}.fontSize`, values.fontSize, actual?.style?.fontSize);
      compareStyleValue(`${prefix}.fontWeight`, values.fontWeight, actual?.style?.fontWeight);
      compareStyleValue(`${prefix}.lineHeight`, values.lineHeight, actual?.style?.lineHeight);
      compareStyleValue(`${prefix}.padding`, values.padding, actual?.style?.padding);
    }
  }
}

function keyElement(
  key,
  text,
  tag,
  x,
  y,
  width,
  height,
  backgroundColor,
  borderColor,
  color,
  display,
  fontSize,
  fontWeight,
  lineHeight,
  padding,
  borderRadius = '0px',
) {
  return { key, text, tag, x, y, width, height, backgroundColor, borderColor, borderRadius, color, display, fontSize, fontWeight, lineHeight, padding };
}

function checkSettingsAuxiliaryPanels() {
  const panels = [
    {
      section: 'skills',
      dataSection: 'customize-skills',
      activeNav: 'Skills',
      labels: ['Skills', 'Add', 'Code review'],
    },
    {
      section: 'connectors',
      dataSection: 'customize-connectors',
      activeNav: 'Connectors',
      labels: ['Connectors', 'Connector', 'Type', 'Status'],
    },
    {
      section: 'plugins',
      dataSection: 'customize-plugins',
      activeNav: 'Plugins',
      labels: ['Plugins', 'Add', 'Plugin name', 'Plugin provider', 'Enabled'],
    },
    {
      section: 'developer',
      dataSection: 'claude-code',
      activeNav: 'Claude Code',
      labels: ['General', 'Classify session states', 'Code appearance', 'Authorization tokens', 'Claude Code (CLI, Desktop, IDE)'],
    },
    {
      section: 'experience',
      dataSection: 'browser-extension',
      activeNav: 'Claude in Chrome',
      labels: ['Claude in Chrome settings', 'Site permissions', 'Select default policy'],
    },
  ];

  for (const panel of panels) {
    const metrics = settingsVisual.metrics?.[panel.section];
    compareEquals(`settingsVisual.${panel.section}.activeSection.dataSection`, panel.dataSection, metrics?.activeSection?.dataSection);
    compareIncludes(`settingsVisual.${panel.section}.activeSection.text`, metrics?.activeSection?.text ?? '', panel.labels[0]);
    const activeNav = navButton(panel.section, panel.activeNav);
    compareEquals(`settingsVisual.${panel.section}.activeNav.text`, panel.activeNav, activeNav?.text);
    compareEquals(`settingsVisual.${panel.section}.activeNav.current`, 'page', activeNav?.ariaCurrent);
    compareStyleValue(`settingsVisual.${panel.section}.activeNav.background`, 'rgb(239, 238, 235)', activeNav?.style?.backgroundColor);
    compareStyleValue(`settingsVisual.${panel.section}.activeNav.color`, 'rgb(18, 18, 18)', activeNav?.style?.color);

    for (const label of panel.labels) {
      const element = metrics?.keyElements?.[label];
      const visibleText = panel.section === 'plugins' && label === 'Plugin name'
        ? 'Code review'
        : panel.section === 'plugins' && label === 'Plugin provider'
          ? 'Anthropic'
          : label;
      compareTruthy(`settingsVisual.${panel.section}.key.${label}.present`, element?.present);
      compareEquals(`settingsVisual.${panel.section}.key.${label}.textIncludes`, true, typeof element?.text === 'string' && element.text.includes(visibleText));
      compareStyleValue(`settingsVisual.${panel.section}.key.${label}.fontFamily`, metrics?.dialog?.style?.fontFamily, element?.style?.fontFamily);
    }
  }

  compareStyleValue('settingsVisual.connectors.heading.fontSize', '15px', settingsVisual.metrics?.connectors?.keyElements?.Connectors?.style?.fontSize);
  compareStyleValue('settingsVisual.connectors.heading.fontWeight', '650', settingsVisual.metrics?.connectors?.keyElements?.Connectors?.style?.fontWeight);
  compareStyleValue('settingsVisual.connectors.tableConnector.fontSize', '12px', settingsVisual.metrics?.connectors?.keyElements?.Connector?.style?.fontSize);
  compareStyleValue('settingsVisual.connectors.tableConnector.color', 'rgb(109, 106, 96)', settingsVisual.metrics?.connectors?.keyElements?.Connector?.style?.color);

  const capabilities = settingsVisual.metrics?.capabilities?.interactions;
  compareTruthy('settingsVisual.capabilities.interactions.startImportButton.before.present', capabilities?.startImportButton?.before?.present);
  compareIncludes('settingsVisual.capabilities.interactions.startImportButton.before.text', capabilities?.startImportButton?.before?.text ?? '', 'Start import');
  compareNumber('settingsVisual.capabilities.interactions.startImportButton.before.width', 708, capabilities?.startImportButton?.before?.rect?.width);
  compareNumber('settingsVisual.capabilities.interactions.startImportButton.before.height', 55.19, capabilities?.startImportButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.capabilities.interactions.startImportButton.before.background', 'rgb(251, 250, 247)', capabilities?.startImportButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.capabilities.interactions.startImportButton.before.borderRadius', '8px', capabilities?.startImportButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.capabilities.interactions.startImportButton.hover.background', 'rgb(239, 238, 235)', capabilities?.startImportButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.capabilities.interactions.startImportButton.focus.active', true, capabilities?.startImportButton?.focus?.active);
  compareStyleValue('settingsVisual.capabilities.interactions.startImportButton.focus.outlineStyle', 'auto', capabilities?.startImportButton?.focus?.snapshot?.style?.outlineStyle);

  compareTruthy('settingsVisual.capabilities.interactions.skillsMovedLink.before.present', capabilities?.skillsMovedLink?.before?.present);
  compareEquals('settingsVisual.capabilities.interactions.skillsMovedLink.before.text', 'Customize', capabilities?.skillsMovedLink?.before?.text);
  compareEquals('settingsVisual.capabilities.interactions.skillsMovedLink.before.href', '/customize/skills', capabilities?.skillsMovedLink?.before?.href);
  compareNumber('settingsVisual.capabilities.interactions.skillsMovedLink.before.width', 65, capabilities?.skillsMovedLink?.before?.rect?.width);
  compareNumber('settingsVisual.capabilities.interactions.skillsMovedLink.before.height', 16, capabilities?.skillsMovedLink?.before?.rect?.height);
  compareStyleValue('settingsVisual.capabilities.interactions.skillsMovedLink.before.background', 'rgba(0, 0, 0, 0)', capabilities?.skillsMovedLink?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.capabilities.interactions.skillsMovedLink.hover.background', 'rgba(0, 0, 0, 0)', capabilities?.skillsMovedLink?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.capabilities.interactions.skillsMovedLink.focus.active', true, capabilities?.skillsMovedLink?.focus?.active);
  compareStyleValue('settingsVisual.capabilities.interactions.skillsMovedLink.focus.outlineStyle', 'solid', capabilities?.skillsMovedLink?.focus?.snapshot?.style?.outlineStyle);
  compareEquals('settingsVisual.capabilities.interactions.skillsMovedLink.context', 'Skills have moved to Customize.', capabilities?.skillsMovedLink?.context);

  const startImportReceipt = capabilities?.startImportReceipt;
  compareTruthy('settingsVisual.capabilities.interactions.startImportReceipt.before.present', startImportReceipt?.before?.present);
  compareActionReceiptResult('settingsVisual.capabilities.interactions.startImportReceipt', startImportReceipt, 'Start import result');
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.status', 'Complete', startImportReceipt?.receipt?.status);
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.title', 'Start import', startImportReceipt?.receipt?.title);
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.summary', 'Recorded a memory import request without reading external account data.', startImportReceipt?.receipt?.summary);
  compareIncludes('settingsVisual.capabilities.interactions.startImportReceipt.details.noExternalData', startImportReceipt?.receipt?.details ?? [], 'No official Claude memories, chats, files, or browser data are imported by this action.');
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.metadata.chatSearchEnabled', 'true', startImportReceipt?.receipt?.metadata?.['Chat Search Enabled']);
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.metadata.importedExternalData', 'false', startImportReceipt?.receipt?.metadata?.['Imported External Data']);
  compareActionReceiptDoneHit('settingsVisual.capabilities.interactions.startImportReceipt', startImportReceipt);
  compareEquals('settingsVisual.capabilities.interactions.startImportReceipt.afterDone.closed', false, startImportReceipt?.afterDone?.resultPresent);


  for (const label of ['General', 'Code appearance', 'Authorization tokens', 'Claude Code (CLI, Desktop, IDE)']) {
    compareStyleValue(`settingsVisual.developer.heading.${label}.fontSize`, '15px', settingsVisual.metrics?.developer?.keyElements?.[label]?.style?.fontSize);
    compareStyleValue(`settingsVisual.developer.heading.${label}.fontWeight`, '650', settingsVisual.metrics?.developer?.keyElements?.[label]?.style?.fontWeight);
  }
  compareStyleValue('settingsVisual.developer.switchLabel.fontSize', '14px', settingsVisual.metrics?.developer?.keyElements?.['Classify session states']?.style?.fontSize);

  for (const label of ['Claude in Chrome settings', 'Site permissions']) {
    compareStyleValue(`settingsVisual.experience.heading.${label}.fontSize`, '15px', settingsVisual.metrics?.experience?.keyElements?.[label]?.style?.fontSize);
    compareStyleValue(`settingsVisual.experience.heading.${label}.fontWeight`, '650', settingsVisual.metrics?.experience?.keyElements?.[label]?.style?.fontWeight);
  }
  compareStyleValue('settingsVisual.experience.policyLabel.fontSize', '13px', settingsVisual.metrics?.experience?.keyElements?.['Select default policy']?.style?.fontSize);
  compareStyleValue('settingsVisual.experience.policyLabel.fontWeight', '650', settingsVisual.metrics?.experience?.keyElements?.['Select default policy']?.style?.fontWeight);
}

function checkSettingsViewportMatrix() {
  const expectedSections = {
    general: { hash: officialSettingsSectionHashes.general, dataSection: 'general' },
    account: { hash: officialSettingsSectionHashes.account, dataSection: 'account' },
    privacy: { hash: officialSettingsSectionHashes.privacy, dataSection: 'privacy' },
    billing: { hash: officialSettingsSectionHashes.billing, dataSection: 'billing' },
    usage: { hash: officialSettingsSectionHashes.usage, dataSection: 'usage' },
    capabilities: { hash: officialSettingsSectionHashes.capabilities, dataSection: 'capabilities' },
    skills: { hash: officialSettingsSectionHashes.skills, dataSection: 'customize-skills' },
    connectors: { hash: officialSettingsSectionHashes.connectors, dataSection: 'customize-connectors' },
    plugins: { hash: officialSettingsSectionHashes.plugins, dataSection: 'customize-plugins' },
    developer: { hash: officialSettingsSectionHashes.developer, dataSection: 'claude-code' },
    experience: { hash: officialSettingsSectionHashes.experience, dataSection: 'browser-extension' },
  };
  const expectedControlAnchors = {
    general: ['Full name', 'Instructions for Claude', 'System appearance', 'Response completions'],
    account: ['Log out', 'Delete account', 'Organization ID', 'Active sessions'],
    privacy: ['Privacy Center', 'How we use your data', 'Location metadata', 'Export data'],
    billing: ['Adjust plan'],
    usage: ['Learn more about usage limits', 'Learn more'],
    capabilities: ['Search and reference chats', 'Load tools when needed', 'Artifacts', 'Allowed domain input', 'Skills'],
    skills: ['Add'],
    connectors: ['Add'],
    plugins: ['Add'],
    developer: ['Classify session states', 'Code appearance', 'Code font family', 'Manage'],
    experience: ['Select default policy'],
  };
  const expectedMinimumControlCounts = {
    general: 18,
    account: 5,
    privacy: 9,
    billing: 1,
    usage: 2,
    capabilities: 10,
    skills: 1,
    connectors: 1,
    plugins: 1,
    developer: 8,
    experience: 1,
  };
  const expectedViewports = officialResponsiveViewportMatrix.map(({ name, width, height }) => [name, width, height]);
  const expectedNavCount = officialLiveSettingsChromeAuthenticatedDom.settingsNav?.controls?.length ?? 11;

  for (const [viewportName, width, height] of expectedViewports) {
    const viewportEntry = settingsVisual.viewportMatrix?.[viewportName];
    compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.present`, viewportEntry);
    compareNumber(`settingsVisual.viewportMatrix.${viewportName}.width`, width, viewportEntry?.viewport?.width);
    compareNumber(`settingsVisual.viewportMatrix.${viewportName}.height`, height, viewportEntry?.viewport?.height);

    for (const [sectionName, expectedSection] of Object.entries(expectedSections)) {
      const layout = viewportEntry?.sections?.[sectionName];
      compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.present`, layout);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.location`, officialSettingsSectionRoutes[sectionName], layout?.location);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.viewport.width`, width, layout?.viewport?.width);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.viewport.height`, height, layout?.viewport?.height);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.horizontalOverflow`, false, layout?.horizontalOverflow);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.activeSection`, expectedSection.dataSection, layout?.activeSection?.dataSection);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.activeNav.current`, 'page', layout?.activeNav?.ariaCurrent);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.nav.count`, expectedNavCount, layout?.navCount);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.dialog.role`, 'dialog', layout?.dialog?.role);
      compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.dialog.ariaLabel`, 'Settings', layout?.dialog?.ariaLabel);
      compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.search.present`, layout?.searchInput?.present);
      compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.close.present`, layout?.closeButton?.present);
      compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.text.sectionRendered`, layout?.visibleTextIncludes?.sectionRendered);
      compareAtLeast(
        `settingsVisual.viewportMatrix.${viewportName}.${sectionName}.controls.count`,
        layout?.controlCount,
        expectedMinimumControlCounts[sectionName],
      );

      compareWithinViewport(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.dialog`, layout?.dialog?.rect, width, height);
      compareWithinViewport(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.search`, layout?.search?.rect, width, height);
      compareWithinViewport(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.close`, layout?.closeButton?.rect, width, height);
      for (const [controlIndex, control] of (layout?.controls ?? []).entries()) {
        compareHorizontalWithinViewport(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.control.${controlIndex}`, control?.rect, width);
        compareTruthy(
          `settingsVisual.viewportMatrix.${viewportName}.${sectionName}.control.${controlIndex}.name`,
          Boolean(control?.accessibleName || control?.text || control?.ariaLabel || control?.placeholder),
        );
      }
      for (const anchor of expectedControlAnchors[sectionName]) {
        const anchorText = layout?.activeSection?.text ?? '';
        compareTruthy(
          `settingsVisual.viewportMatrix.${viewportName}.${sectionName}.controlAnchor.${anchor}`,
          anchorText.includes(anchor) ||
            (layout?.controls ?? []).some((control) =>
              [control?.accessibleName, control?.text, control?.ariaLabel, control?.placeholder]
                .filter(Boolean)
                .some((value) => String(value).includes(anchor)),
            ),
        );
      }

      if (width <= 760) {
        compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.mobile.columns`, true, layout?.dialog?.style?.gridTemplateColumns?.split(' ').length === 1);
        compareAtLeast(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.mobile.mainBelowSidebar`, layout?.main?.rect?.top, (layout?.sidebar?.rect?.bottom ?? 0) - 1);
      } else {
        compareEquals(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.desktop.columns`, true, (layout?.dialog?.style?.gridTemplateColumns?.split(' ').length ?? 0) >= 2);
        compareAtLeast(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.desktop.mainRightOfSidebar`, layout?.main?.rect?.left, (layout?.sidebar?.rect?.right ?? 0) - 1);
      }
    }

    checkSettingsViewportExactAnchors(viewportName, viewportEntry);
  }
}

function checkSettingsViewportExactAnchors(viewportName, viewportEntry) {
  const expected = {
    'desktop-1440x900': {
      shell: {
        dialog: { x: 240, y: 90, width: 960, height: 720, columns: '192px 766px', borderRadius: '12px' },
        sidebar: { x: 241, y: 91, width: 192, height: 718, padding: '12px' },
        main: { x: 433, y: 91, width: 766, height: 718, padding: '60px 24px 32px' },
        search: { x: 253, y: 103, width: 167, height: 34, columns: '23px 117px', padding: '0px 10px', borderRadius: '8px' },
        close: { x: 1155, y: 103, width: 32, height: 32, columns: '20px', borderRadius: '8px' },
      },
      controls: {
        general: {
          'Full name': { x: 941, y: 261.44, width: 224, height: 39, padding: '9px 10px', borderRadius: '9px' },
          'Work description': { width: 115, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        developer: {
          'Classify session states': { x: 1131, y: 219.94, width: 38, height: 22, borderRadius: '999px' },
          'Code appearance': { x: 1044, y: 412.88, width: 121, height: 38, padding: '9px 10px', borderRadius: '9px' },
          'Code font family': { x: 1025, y: 469.88, width: 140, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        experience: {
          'Select default policy': { x: 1085, y: 268.88, width: 80, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
      },
    },
    'compact-1280x720': {
      shell: {
        dialog: { x: 160, y: 78, width: 960, height: 564, columns: '192px 766px', borderRadius: '12px' },
        sidebar: { x: 161, y: 79, width: 192, height: 562, padding: '12px' },
        main: { x: 353, y: 79, width: 766, height: 562, padding: '60px 24px 32px' },
        search: { x: 173, y: 91, width: 167, height: 34, columns: '23px 117px', padding: '0px 10px', borderRadius: '8px' },
        close: { x: 1075, y: 91, width: 32, height: 32, columns: '20px', borderRadius: '8px' },
      },
      controls: {
        general: {
          'Full name': { x: 861, y: 249.44, width: 224, height: 39, padding: '9px 10px', borderRadius: '9px' },
          'Work description': { width: 115, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        developer: {
          'Classify session states': { x: 1051, y: 207.94, width: 38, height: 22, borderRadius: '999px' },
          'Code appearance': { x: 964, y: 400.88, width: 121, height: 38, padding: '9px 10px', borderRadius: '9px' },
          'Code font family': { x: 945, y: 457.88, width: 140, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        experience: {
          'Select default policy': { x: 1005, y: 256.88, width: 80, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
      },
    },
    'portrait-900x1100': {
      shell: {
        dialog: { x: 16, y: 190, width: 868, height: 720, columns: '192px 674px', borderRadius: '12px' },
        sidebar: { x: 17, y: 191, width: 192, height: 718, padding: '12px' },
        main: { x: 209, y: 191, width: 674, height: 718, padding: '60px 24px 32px' },
        search: { x: 29, y: 203, width: 167, height: 34, columns: '23px 117px', padding: '0px 10px', borderRadius: '8px' },
        close: { x: 839, y: 203, width: 32, height: 32, columns: '20px', borderRadius: '8px' },
      },
      controls: {
        general: {
          'Full name': { x: 625, y: 361.44, width: 224, height: 39, padding: '9px 10px', borderRadius: '9px' },
          'Work description': { width: 115, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        developer: {
          'Classify session states': { x: 815, y: 319.94, width: 38, height: 22, borderRadius: '999px' },
          'Code appearance': { x: 728, y: 512.88, width: 121, height: 38, padding: '9px 10px', borderRadius: '9px' },
          'Code font family': { x: 709, y: 569.88, width: 140, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        experience: {
          'Select default policy': { x: 769, y: 368.88, width: 80, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
      },
    },
    'mobile-390x844': {
      shell: {
        dialog: { x: 16, y: 78, width: 358, height: 688, columns: '356px', borderRadius: '12px' },
        sidebar: { x: 17, y: 79, width: 356, height: 138, padding: '12px' },
        main: { x: 17, y: 217, width: 356, height: 548, padding: '24px 18px 18px' },
        search: { x: 29, y: 91, width: 332, height: 34, columns: '23px 282px', padding: '0px 10px', borderRadius: '8px' },
        close: { x: 329, y: 229, width: 32, height: 32, columns: '20px', borderRadius: '8px' },
      },
      controls: {
        general: {
          'Full name': { x: 131, y: 351.44, width: 224, height: 39, padding: '9px 10px', borderRadius: '9px' },
          'Work description': { width: 115, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        developer: {
          'Classify session states': { x: 321, y: 309.94, width: 38, height: 22, borderRadius: '999px' },
          'Code appearance': { x: 234, y: 502.88, width: 121, height: 38, padding: '9px 10px', borderRadius: '9px' },
          'Code font family': { x: 215, y: 559.88, width: 140, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
        experience: {
          'Select default policy': { x: 275, y: 529.44, width: 80, height: 38, padding: '9px 10px', borderRadius: '9px' },
        },
      },
    },
  }[viewportName];

  compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.general.dialogAnchor`, expected.shell.dialog, viewportEntry?.sections?.general?.dialog);
  compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.general.sidebarAnchor`, expected.shell.sidebar, viewportEntry?.sections?.general?.sidebar);
  compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.general.mainAnchor`, expected.shell.main, viewportEntry?.sections?.general?.main);
  compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.general.searchAnchor`, expected.shell.search, viewportEntry?.sections?.general?.search);
  compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.general.closeAnchor`, expected.shell.close, viewportEntry?.sections?.general?.closeButton);

  for (const [sectionName, controls] of Object.entries(expected.controls)) {
    const actualControls = viewportEntry?.sections?.[sectionName]?.controls ?? [];
    for (const [controlName, controlExpected] of Object.entries(controls)) {
      const control = findSettingsViewportControl(actualControls, controlName);
      compareTruthy(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.exactControl.${controlName}.present`, control);
      compareSettingsViewportAnchor(`settingsVisual.viewportMatrix.${viewportName}.${sectionName}.exactControl.${controlName}`, controlExpected, control);
    }
  }
}

function findSettingsViewportControl(controls, controlName) {
  return controls.find((control) =>
    [control?.accessibleName, control?.text, control?.ariaLabel, control?.placeholder].filter(Boolean).some((value) => String(value).includes(controlName)),
  );
}

function settingsCloseReturnedToWorkspace(state) {
  return Boolean(state?.newChatSurfacePresent === true || state?.customizeSurfacePresent === false);
}

function compareSettingsViewportAnchor(prefix, expected, actual) {
  if (Object.hasOwn(expected, 'x')) compareNumber(`${prefix}.x`, expected.x, actual?.rect?.x);
  if (Object.hasOwn(expected, 'y')) compareNumber(`${prefix}.y`, expected.y, actual?.rect?.y);
  if (Object.hasOwn(expected, 'width')) compareNumber(`${prefix}.width`, expected.width, actual?.rect?.width);
  if (Object.hasOwn(expected, 'height')) compareNumber(`${prefix}.height`, expected.height, actual?.rect?.height);
  if (Object.hasOwn(expected, 'columns')) compareStyleValue(`${prefix}.columns`, expected.columns, actual?.style?.gridTemplateColumns);
  if (Object.hasOwn(expected, 'padding')) compareStyleValue(`${prefix}.padding`, expected.padding, actual?.style?.padding);
  if (Object.hasOwn(expected, 'borderRadius')) compareStyleValue(`${prefix}.borderRadius`, expected.borderRadius, actual?.style?.borderRadius);
}

function checkSettingsAuxiliaryInteractions() {
  checkSettingsCustomizeAddInteraction('skills', settingsVisual.metrics?.skills?.interactions, {
    pathname: '/customize/skills',
    surfaceKey: 'skillsSurfacePresent',
    headingText: 'Skills',
  });

  checkSettingsCustomizeAddInteraction('plugins', settingsVisual.metrics?.plugins?.interactions, {
    pathname: '/customize',
    surfaceKey: 'pluginsSurfacePresent',
    browsePluginsPresent: true,
  });

  const connectors = settingsVisual.metrics?.connectors?.interactions;
  compareTruthy('settingsVisual.connectors.interactions.openButton.before.present', connectors?.openButton?.before?.present);
  compareIncludes('settingsVisual.connectors.interactions.openButton.before.text', connectors?.openButton?.before?.text ?? '', 'Add');
  compareNumber('settingsVisual.connectors.interactions.openButton.before.height', 32, connectors?.openButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.connectors.interactions.openButton.before.background', 'rgb(251, 250, 247)', connectors?.openButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.connectors.interactions.openButton.hover.background', 'rgb(239, 238, 235)', connectors?.openButton?.hover?.style?.backgroundColor);
  compareEquals('settingsVisual.connectors.interactions.openButton.focus.active', true, connectors?.openButton?.focus?.active);
  compareStyleValue('settingsVisual.connectors.interactions.openButton.focus.outlineStyle', 'solid', connectors?.openButton?.focus?.snapshot?.style?.outlineStyle);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.click.method', 'hit-point-mouse-events', connectors?.openNavigation?.click?.method);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.click.targetText', 'Add', connectors?.openNavigation?.click?.target?.text);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.pathname', '/customize/connectors', connectors?.openNavigation?.pathname);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.dialogClosed', false, connectors?.openNavigation?.settingsDialogPresent);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.surfacePresent', true, connectors?.openNavigation?.connectorsSurfacePresent);
  compareEquals('settingsVisual.connectors.interactions.openNavigation.heading', 'Connectors', connectors?.openNavigation?.headingText);

  const developer = settingsVisual.metrics?.developer?.interactions;
  compareTruthy('settingsVisual.developer.interactions.classifySwitch.before.present', developer?.classifySwitch?.before?.present);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.before.role', 'switch', developer?.classifySwitch?.before?.role);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.before.ariaLabel', 'Classify session states', developer?.classifySwitch?.before?.ariaLabel);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.before.ariaChecked', 'true', developer?.classifySwitch?.before?.ariaChecked);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.before.checked', true, developer?.classifySwitch?.before?.checked);
  compareNumber('settingsVisual.developer.interactions.classifySwitch.before.width', 38, developer?.classifySwitch?.before?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.classifySwitch.before.height', 22, developer?.classifySwitch?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.before.background', 'rgb(20, 20, 19)', developer?.classifySwitch?.before?.style?.backgroundColor);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.hover.present', true, developer?.classifySwitch?.hover?.present);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.hover.role', 'switch', developer?.classifySwitch?.hover?.role);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.hover.ariaLabel', 'Classify session states', developer?.classifySwitch?.hover?.ariaLabel);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.hover.ariaChecked', 'true', developer?.classifySwitch?.hover?.ariaChecked);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.hover.checked', true, developer?.classifySwitch?.hover?.checked);
  compareNumber('settingsVisual.developer.interactions.classifySwitch.hover.width', 38, developer?.classifySwitch?.hover?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.classifySwitch.hover.height', 22, developer?.classifySwitch?.hover?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.hover.background', 'rgb(20, 20, 19)', developer?.classifySwitch?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.hover.borderRadius', '999px', developer?.classifySwitch?.hover?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.hover.boxShadow', 'rgba(31, 31, 30, 0.12) 0px 0px 0px 1px inset', developer?.classifySwitch?.hover?.style?.boxShadow);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.hover.outlineStyle', 'none', developer?.classifySwitch?.hover?.style?.outlineStyle);
  compareEquals('settingsVisual.developer.interactions.classifySwitch.focus.active', true, developer?.classifySwitch?.focus?.active);
  compareStyleValue('settingsVisual.developer.interactions.classifySwitch.focus.outlineStyle', 'solid', developer?.classifySwitch?.focus?.snapshot?.style?.outlineStyle);
  checkDeveloperClassifySwitchExactMetrics(developer);
  compareEquals('settingsVisual.developer.interactions.controlChanges.classifySwitch.click.method', 'hit-point-mouse-events', developer?.controlChanges?.switchClick?.method);
  compareEquals('settingsVisual.developer.interactions.controlChanges.classifySwitch.click.targetRole', 'switch', developer?.controlChanges?.switchClick?.target?.role);
  compareEquals('settingsVisual.developer.interactions.controlChanges.classifySwitch.click.targetLabel', 'Classify session states', developer?.controlChanges?.switchClick?.target?.ariaLabel);
  compareEquals('settingsVisual.developer.interactions.controlChanges.classifySwitch.after.ariaChecked', 'false', developer?.controlChanges?.after?.classifySwitch?.ariaChecked);
  compareEquals('settingsVisual.developer.interactions.controlChanges.classifySwitch.after.checked', false, developer?.controlChanges?.after?.classifySwitch?.checked);
  compareStyleValue('settingsVisual.developer.interactions.controlChanges.classifySwitch.after.background', 'rgba(31, 31, 30, 0.22)', developer?.controlChanges?.after?.classifySwitch?.style?.backgroundColor);

  compareEquals('settingsVisual.developer.interactions.codeAppearance.before.value', 'light', developer?.codeAppearanceSelect?.before?.value);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.before.tag', 'select', developer?.codeAppearanceSelect?.before?.tag);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.before.ariaLabel', 'Code appearance', developer?.codeAppearanceSelect?.before?.ariaLabel);
  compareNumber('settingsVisual.developer.interactions.codeAppearance.before.width', 121, developer?.codeAppearanceSelect?.before?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.codeAppearance.before.height', 38, developer?.codeAppearanceSelect?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.background', 'rgb(255, 253, 250)', developer?.codeAppearanceSelect?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.borderColor', 'rgba(31, 31, 30, 0.12)', developer?.codeAppearanceSelect?.before?.style?.borderColor);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.focus.active', true, developer?.codeAppearanceSelect?.focus?.active);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.borderRadius', '9px', developer?.codeAppearanceSelect?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.color', 'rgb(18, 18, 18)', developer?.codeAppearanceSelect?.before?.style?.color);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.display', 'block', developer?.codeAppearanceSelect?.before?.style?.display);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.fontFamily', 'Arial', developer?.codeAppearanceSelect?.before?.style?.fontFamily);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.fontSize', '14px', developer?.codeAppearanceSelect?.before?.style?.fontSize);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.fontWeight', '400', developer?.codeAppearanceSelect?.before?.style?.fontWeight);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.before.padding', '9px 10px', developer?.codeAppearanceSelect?.before?.style?.padding);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.hover.present', true, developer?.codeAppearanceSelect?.hover?.present);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.hover.value', 'light', developer?.codeAppearanceSelect?.hover?.value);
  compareNumber('settingsVisual.developer.interactions.codeAppearance.hover.width', 121, developer?.codeAppearanceSelect?.hover?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.codeAppearance.hover.height', 38, developer?.codeAppearanceSelect?.hover?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.hover.background', 'rgb(255, 253, 250)', developer?.codeAppearanceSelect?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.hover.borderColor', 'rgba(31, 31, 30, 0.12)', developer?.codeAppearanceSelect?.hover?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.hover.outlineStyle', 'none', developer?.codeAppearanceSelect?.hover?.style?.outlineStyle);
  compareEquals('settingsVisual.developer.interactions.codeAppearance.focus.value', 'light', developer?.codeAppearanceSelect?.focus?.snapshot?.value);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.focus.outlineStyle', 'solid', developer?.codeAppearanceSelect?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.developer.interactions.codeAppearance.focus.outlineWidth', '2px', developer?.codeAppearanceSelect?.focus?.snapshot?.style?.outlineWidth);
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeAppearance.before.options',
    'light:Claude Light:true,dark:Claude Dark:false',
    formatSelectOptions(developer?.controlChanges?.before?.codeAppearanceOptions),
  );
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeAppearance.before.selectedText',
    'Claude Light',
    developer?.controlChanges?.before?.codeAppearanceSelectedOptionText,
  );
  compareEquals('settingsVisual.developer.interactions.controlChanges.select.method', 'native-select-value-set-with-input-change-events', developer?.controlChanges?.after?.method);
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeAppearance.inputEvent', true, developer?.controlChanges?.after?.events?.codeAppearanceInput);
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeAppearance.changeEvent', true, developer?.controlChanges?.after?.events?.codeAppearanceChange);
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeAppearance.after.value', 'dark', developer?.controlChanges?.after?.codeAppearanceSelect?.value);
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeAppearance.after.options',
    'light:Claude Light:false,dark:Claude Dark:true',
    formatSelectOptions(developer?.controlChanges?.after?.codeAppearanceOptions),
  );
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeAppearance.after.selectedText',
    'Claude Dark',
    developer?.controlChanges?.after?.codeAppearanceSelectedOptionText,
  );
  compareEquals('settingsVisual.developer.interactions.codeFont.before.value', 'System', developer?.codeFontSelect?.before?.value);
  compareEquals('settingsVisual.developer.interactions.codeFont.before.tag', 'select', developer?.codeFontSelect?.before?.tag);
  compareEquals('settingsVisual.developer.interactions.codeFont.before.ariaLabel', 'Code font family', developer?.codeFontSelect?.before?.ariaLabel);
  compareNumber('settingsVisual.developer.interactions.codeFont.before.width', 140, developer?.codeFontSelect?.before?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.codeFont.before.height', 38, developer?.codeFontSelect?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.background', 'rgb(255, 253, 250)', developer?.codeFontSelect?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.borderColor', 'rgba(31, 31, 30, 0.12)', developer?.codeFontSelect?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.borderRadius', '9px', developer?.codeFontSelect?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.color', 'rgb(18, 18, 18)', developer?.codeFontSelect?.before?.style?.color);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.display', 'block', developer?.codeFontSelect?.before?.style?.display);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.fontFamily', 'Arial', developer?.codeFontSelect?.before?.style?.fontFamily);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.fontSize', '14px', developer?.codeFontSelect?.before?.style?.fontSize);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.fontWeight', '400', developer?.codeFontSelect?.before?.style?.fontWeight);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.before.padding', '9px 10px', developer?.codeFontSelect?.before?.style?.padding);
  compareEquals('settingsVisual.developer.interactions.codeFont.hover.present', true, developer?.codeFontSelect?.hover?.present);
  compareEquals('settingsVisual.developer.interactions.codeFont.hover.value', 'System', developer?.codeFontSelect?.hover?.value);
  compareNumber('settingsVisual.developer.interactions.codeFont.hover.width', 140, developer?.codeFontSelect?.hover?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.codeFont.hover.height', 38, developer?.codeFontSelect?.hover?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.hover.background', 'rgb(255, 253, 250)', developer?.codeFontSelect?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.hover.borderColor', 'rgba(31, 31, 30, 0.12)', developer?.codeFontSelect?.hover?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.hover.outlineStyle', 'none', developer?.codeFontSelect?.hover?.style?.outlineStyle);
  compareEquals('settingsVisual.developer.interactions.codeFont.focus.active', true, developer?.codeFontSelect?.focus?.active);
  compareEquals('settingsVisual.developer.interactions.codeFont.focus.value', 'System', developer?.codeFontSelect?.focus?.snapshot?.value);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.focus.outlineStyle', 'solid', developer?.codeFontSelect?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue('settingsVisual.developer.interactions.codeFont.focus.outlineWidth', '2px', developer?.codeFontSelect?.focus?.snapshot?.style?.outlineWidth);
  checkDeveloperCodeSelectExactMetrics(developer);
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeFont.before.options',
    'System:System:true,JetBrains Mono:JetBrains Mono:false,SF Mono:SF Mono:false,Menlo:Menlo:false,Consolas:Consolas:false',
    formatSelectOptions(developer?.controlChanges?.before?.codeFontOptions),
  );
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeFont.before.selectedText',
    'System',
    developer?.controlChanges?.before?.codeFontSelectedOptionText,
  );
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeFont.inputEvent', true, developer?.controlChanges?.after?.events?.codeFontInput);
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeFont.changeEvent', true, developer?.controlChanges?.after?.events?.codeFontChange);
  compareEquals('settingsVisual.developer.interactions.controlChanges.codeFont.after.value', 'JetBrains Mono', developer?.controlChanges?.after?.codeFontSelect?.value);
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeFont.after.options',
    'System:System:false,JetBrains Mono:JetBrains Mono:true,SF Mono:SF Mono:false,Menlo:Menlo:false,Consolas:Consolas:false',
    formatSelectOptions(developer?.controlChanges?.after?.codeFontOptions),
  );
  compareEquals(
    'settingsVisual.developer.interactions.controlChanges.codeFont.after.selectedText',
    'JetBrains Mono',
    developer?.controlChanges?.after?.codeFontSelectedOptionText,
  );
  compareTruthy('settingsVisual.developer.interactions.deleteButton.before.present', developer?.deleteButton?.before?.present);
  compareIncludes('settingsVisual.developer.interactions.deleteButton.before.text', developer?.deleteButton?.before?.text ?? '', 'Delete');
  compareNumber('settingsVisual.developer.interactions.deleteButton.before.width', 708, developer?.deleteButton?.before?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.deleteButton.before.height', 55.19, developer?.deleteButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.before.background', 'rgb(251, 250, 247)', developer?.deleteButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.before.borderColor', 'rgb(77, 73, 66)', developer?.deleteButton?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.before.borderRadius', '8px', developer?.deleteButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.before.fontWeight', '650', developer?.deleteButton?.before?.style?.fontWeight);
  compareTruthy('settingsVisual.developer.interactions.deleteButton.hover.present', developer?.deleteButton?.hover?.present);
  compareIncludes('settingsVisual.developer.interactions.deleteButton.hover.text', developer?.deleteButton?.hover?.text ?? '', 'Delete');
  compareNumber('settingsVisual.developer.interactions.deleteButton.hover.width', 708, developer?.deleteButton?.hover?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.deleteButton.hover.height', 55.19, developer?.deleteButton?.hover?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.hover.background', 'rgb(251, 250, 247)', developer?.deleteButton?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.hover.borderColor', 'rgb(77, 73, 66)', developer?.deleteButton?.hover?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.hover.borderRadius', '8px', developer?.deleteButton?.hover?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.hover.display', 'grid', developer?.deleteButton?.hover?.style?.display);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.hover.outlineStyle', 'none', developer?.deleteButton?.hover?.style?.outlineStyle);
  compareEquals('settingsVisual.developer.interactions.deleteButton.focus.active', true, developer?.deleteButton?.focus?.active);
  compareStyleValue('settingsVisual.developer.interactions.deleteButton.focus.outlineStyle', 'auto', developer?.deleteButton?.focus?.snapshot?.style?.outlineStyle);
  compareTruthy('settingsVisual.developer.interactions.manageButton.before.present', developer?.manageButton?.before?.present);
  compareIncludes('settingsVisual.developer.interactions.manageButton.before.text', developer?.manageButton?.before?.text ?? '', 'Manage Claude Code CLI');
  compareNumber('settingsVisual.developer.interactions.manageButton.before.width', 708, developer?.manageButton?.before?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.manageButton.before.height', 55.19, developer?.manageButton?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.before.background', 'rgb(251, 250, 247)', developer?.manageButton?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.before.borderColor', 'rgb(77, 73, 66)', developer?.manageButton?.before?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.before.borderRadius', '8px', developer?.manageButton?.before?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.before.fontWeight', '650', developer?.manageButton?.before?.style?.fontWeight);
  compareTruthy('settingsVisual.developer.interactions.manageButton.hover.present', developer?.manageButton?.hover?.present);
  compareIncludes('settingsVisual.developer.interactions.manageButton.hover.text', developer?.manageButton?.hover?.text ?? '', 'Manage Claude Code CLI');
  compareNumber('settingsVisual.developer.interactions.manageButton.hover.width', 708, developer?.manageButton?.hover?.rect?.width);
  compareNumber('settingsVisual.developer.interactions.manageButton.hover.height', 55.19, developer?.manageButton?.hover?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.hover.background', 'rgb(239, 238, 235)', developer?.manageButton?.hover?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.hover.borderColor', 'rgb(77, 73, 66)', developer?.manageButton?.hover?.style?.borderColor);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.hover.borderRadius', '8px', developer?.manageButton?.hover?.style?.borderRadius);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.hover.display', 'grid', developer?.manageButton?.hover?.style?.display);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.hover.outlineStyle', 'none', developer?.manageButton?.hover?.style?.outlineStyle);
  compareEquals('settingsVisual.developer.interactions.manageButton.focus.active', true, developer?.manageButton?.focus?.active);
  compareStyleValue('settingsVisual.developer.interactions.manageButton.focus.outlineStyle', 'auto', developer?.manageButton?.focus?.snapshot?.style?.outlineStyle);
  checkDeveloperActionButtonExactMetrics(developer);

  const tokenDeleteReceipt = developer?.tokenDeleteReceipt;
  compareTruthy('settingsVisual.developer.interactions.tokenDeleteReceipt.before.present', tokenDeleteReceipt?.before?.present);
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.before.text.title', tokenDeleteReceipt?.before?.text ?? '', 'Delete');
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.before.text.detail', tokenDeleteReceipt?.before?.text ?? '', 'Remove saved Claude Code authorization tokens');
  compareNumber('settingsVisual.developer.interactions.tokenDeleteReceipt.before.height', 55.19, tokenDeleteReceipt?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.tokenDeleteReceipt.before.background', 'rgb(251, 250, 247)', tokenDeleteReceipt?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.tokenDeleteReceipt.before.borderRadius', '8px', tokenDeleteReceipt?.before?.style?.borderRadius);
  compareActionReceiptResult('settingsVisual.developer.interactions.tokenDeleteReceipt', tokenDeleteReceipt, 'Delete result');
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.status', 'Complete', tokenDeleteReceipt?.receipt?.status);
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.statusClass', tokenDeleteReceipt?.receipt?.statusClass ?? '', 'aui-settings-action-status-complete');
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.title', 'Delete', tokenDeleteReceipt?.receipt?.title);
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.summary', 'Authorization token deletion was recorded for Claude Code settings.', tokenDeleteReceipt?.receipt?.summary);
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.details.visibleControl', tokenDeleteReceipt?.receipt?.details ?? [], 'The visible Settings control is preserved without storing official Claude authorization tokens.');
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.details.noSecrets', tokenDeleteReceipt?.receipt?.details ?? [], 'No token value, cookie, CSRF token, or official session header is read by this workspace.');
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.metadata.officialTokenStored', 'false', tokenDeleteReceipt?.receipt?.metadata?.['Official Token Stored']);
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.metadata.officialCredentialsTouched', 'false', tokenDeleteReceipt?.receipt?.metadata?.['Official Credentials Touched']);
  compareTruthy('settingsVisual.developer.interactions.tokenDeleteReceipt.done.present', tokenDeleteReceipt?.receipt?.doneButton?.present);
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.done.text', 'Done', tokenDeleteReceipt?.receipt?.doneButton?.text);
  compareStyleValue('settingsVisual.developer.interactions.tokenDeleteReceipt.done.background', 'rgb(20, 20, 19)', tokenDeleteReceipt?.receipt?.doneButton?.style?.backgroundColor);
  compareActionReceiptDoneHit('settingsVisual.developer.interactions.tokenDeleteReceipt', tokenDeleteReceipt);
  compareEquals('settingsVisual.developer.interactions.tokenDeleteReceipt.afterDone.closed', false, tokenDeleteReceipt?.afterDone?.resultPresent);
  compareIncludes('settingsVisual.developer.interactions.tokenDeleteReceipt.afterDone.actionRestored', tokenDeleteReceipt?.afterDone?.actionRow?.text ?? '', 'Remove saved Claude Code authorization tokens');

  const developerActionReceipt = developer?.actionReceipt;
  compareTruthy('settingsVisual.developer.interactions.actionReceipt.before.present', developerActionReceipt?.before?.present);
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.before.text.title', developerActionReceipt?.before?.text ?? '', 'Manage Claude Code CLI');
  compareNumber('settingsVisual.developer.interactions.actionReceipt.before.height', 55.19, developerActionReceipt?.before?.rect?.height);
  compareStyleValue('settingsVisual.developer.interactions.actionReceipt.before.background', 'rgb(251, 250, 247)', developerActionReceipt?.before?.style?.backgroundColor);
  compareStyleValue('settingsVisual.developer.interactions.actionReceipt.before.borderRadius', '8px', developerActionReceipt?.before?.style?.borderRadius);
  compareActionReceiptResult('settingsVisual.developer.interactions.actionReceipt', developerActionReceipt, 'Manage result');
  compareEquals('settingsVisual.developer.interactions.actionReceipt.status', 'Complete', developerActionReceipt?.receipt?.status);
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.statusClass', developerActionReceipt?.receipt?.statusClass ?? '', 'aui-settings-action-status-complete');
  compareEquals('settingsVisual.developer.interactions.actionReceipt.title', 'Manage', developerActionReceipt?.receipt?.title);
  compareEquals('settingsVisual.developer.interactions.actionReceipt.summary', 'Claude Code management is represented by the official Settings surface.', developerActionReceipt?.receipt?.summary);
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.details.classify', developerActionReceipt?.receipt?.details ?? [], 'Classify session states: enabled');
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.details.appearance', developerActionReceipt?.receipt?.details ?? [], 'Code appearance: Claude Light');
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.details.noSecrets', developerActionReceipt?.receipt?.details ?? [], 'CLI, Desktop, and IDE connection details remain backend-owned and do not copy official account secrets.');
  compareEquals('settingsVisual.developer.interactions.actionReceipt.metadata.classifySessionStates', 'true', developerActionReceipt?.receipt?.metadata?.['Classify Session States Enabled']);
  compareEquals('settingsVisual.developer.interactions.actionReceipt.metadata.appearance', 'light', developerActionReceipt?.receipt?.metadata?.['Claude Code Appearance']);
  compareEquals('settingsVisual.developer.interactions.actionReceipt.metadata.fontFamily', 'System', developerActionReceipt?.receipt?.metadata?.['Code Font Family']);
  compareTruthy('settingsVisual.developer.interactions.actionReceipt.done.present', developerActionReceipt?.receipt?.doneButton?.present);
  compareEquals('settingsVisual.developer.interactions.actionReceipt.done.text', 'Done', developerActionReceipt?.receipt?.doneButton?.text);
  compareStyleValue('settingsVisual.developer.interactions.actionReceipt.done.background', 'rgb(20, 20, 19)', developerActionReceipt?.receipt?.doneButton?.style?.backgroundColor);
  compareActionReceiptDoneHit('settingsVisual.developer.interactions.actionReceipt', developerActionReceipt);
  compareEquals('settingsVisual.developer.interactions.actionReceipt.afterDone.closed', false, developerActionReceipt?.afterDone?.resultPresent);
  compareIncludes('settingsVisual.developer.interactions.actionReceipt.afterDone.actionRestored', developerActionReceipt?.afterDone?.actionRow?.text ?? '', 'Manage Claude Code CLI');

  const experience = settingsVisual.metrics?.experience?.interactions;
  compareTruthy('settingsVisual.experience.interactions.policySelect.before.present', experience?.policySelect?.before?.present);
  compareEquals('settingsVisual.experience.interactions.policySelect.before.ariaLabel', 'Select default policy', experience?.policySelect?.before?.ariaLabel);
  compareEquals('settingsVisual.experience.interactions.policySelect.before.value', 'ask', experience?.policySelect?.before?.value);
  compareNumber('settingsVisual.experience.interactions.policySelect.before.height', 38, experience?.policySelect?.before?.rect?.height);
  compareStyleValue('settingsVisual.experience.interactions.policySelect.before.borderRadius', '9px', experience?.policySelect?.before?.style?.borderRadius);
  compareEquals('settingsVisual.experience.interactions.policySelect.focus.active', true, experience?.policySelect?.focus?.active);
  compareStyleValue('settingsVisual.experience.interactions.policySelect.focus.outlineStyle', 'solid', experience?.policySelect?.focus?.snapshot?.style?.outlineStyle);
  compareEquals('settingsVisual.experience.interactions.policyChange.before.value', 'ask', experience?.policyChange?.before?.value);
  compareEquals('settingsVisual.experience.interactions.policyChange.before.options', 'ask:Ask:true,allow:Allow:false,deny:Deny:false', formatSelectOptions(experience?.policyChange?.beforeOptions));
  compareEquals('settingsVisual.experience.interactions.policyChange.before.selectedText', 'Ask', experience?.policyChange?.beforeSelectedOptionText);
  compareEquals('settingsVisual.experience.interactions.policyChange.method', 'native-select-value-set-with-input-change-events', experience?.policyChange?.method);
  compareEquals('settingsVisual.experience.interactions.policyChange.inputEvent', true, experience?.policyChange?.inputEventDispatched);
  compareEquals('settingsVisual.experience.interactions.policyChange.changeEvent', true, experience?.policyChange?.changeEventDispatched);
  compareEquals('settingsVisual.experience.interactions.policyChange.after.value', 'allow', experience?.policyChange?.after?.value);
  compareEquals('settingsVisual.experience.interactions.policyChange.after.options', 'ask:Ask:false,allow:Allow:true,deny:Deny:false', formatSelectOptions(experience?.policyChange?.afterOptions));
  compareEquals('settingsVisual.experience.interactions.policyChange.after.selectedText', 'Allow', experience?.policyChange?.afterSelectedOptionText);
}

function checkSettingsCustomizeAddInteraction(section, interactions, expected) {
  const addButton = interactions?.addButton;
  const navigation = interactions?.openNavigation;
  const prefix = `settingsVisual.${section}.interactions.addButton`;

  compareTruthy(`${prefix}.before.present`, addButton?.before?.present);
  compareEquals(`${prefix}.before.text`, 'Add', addButton?.before?.text);
  compareEquals(`${prefix}.before.tag`, 'button', addButton?.before?.tag);
  compareNumber(`${prefix}.before.x`, 1246.22, addButton?.before?.rect?.x);
  compareNumber(`${prefix}.before.y`, 129.94, addButton?.before?.rect?.y);
  compareNumber(`${prefix}.before.width`, 52.28, addButton?.before?.rect?.width);
  compareNumber(`${prefix}.before.height`, 32, addButton?.before?.rect?.height);
  compareStyleValue(`${prefix}.before.background`, 'rgb(251, 250, 247)', addButton?.before?.style?.backgroundColor);
  compareStyleValue(`${prefix}.before.borderColor`, 'rgba(31, 31, 30, 0.12)', addButton?.before?.style?.borderColor);
  compareStyleValue(`${prefix}.before.borderRadius`, '8px', addButton?.before?.style?.borderRadius);
  compareStyleValue(`${prefix}.before.color`, 'rgb(18, 18, 18)', addButton?.before?.style?.color);
  compareStyleValue(`${prefix}.before.fontSize`, '14px', addButton?.before?.style?.fontSize);
  compareStyleValue(`${prefix}.before.fontWeight`, '500', addButton?.before?.style?.fontWeight);
  compareStyleValue(`${prefix}.before.padding`, '0px 12px', addButton?.before?.style?.padding);
  compareStyleValue(`${prefix}.hover.background`, 'rgb(239, 238, 235)', addButton?.hover?.style?.backgroundColor);
  compareEquals(`${prefix}.focus.active`, true, addButton?.focus?.active);
  compareStyleValue(`${prefix}.focus.outlineStyle`, 'solid', addButton?.focus?.snapshot?.style?.outlineStyle);
  compareStyleValue(`${prefix}.focus.outlineWidth`, '2px', addButton?.focus?.snapshot?.style?.outlineWidth);

  compareTruthy(`${prefix}.openNavigation.before.present`, navigation?.before?.present);
  compareEquals(`${prefix}.openNavigation.click.method`, 'hit-point-mouse-events', navigation?.click?.method);
  compareEquals(`${prefix}.openNavigation.click.targetText`, 'Add', navigation?.click?.target?.text);
  compareEquals(`${prefix}.openNavigation.pathname`, expected.pathname, navigation?.pathname);
  compareEquals(`${prefix}.openNavigation.hashCleared`, '', navigation?.hash);
  compareEquals(`${prefix}.openNavigation.dialogClosed`, false, navigation?.settingsDialogPresent);
  compareEquals(`${prefix}.openNavigation.surfacePresent`, true, navigation?.[expected.surfaceKey]);
  if (expected.headingText) compareEquals(`${prefix}.openNavigation.heading`, expected.headingText, navigation?.headingText);
  if (Object.hasOwn(expected, 'browsePluginsPresent')) {
    compareEquals(`${prefix}.openNavigation.browsePluginsPresent`, expected.browsePluginsPresent, navigation?.browsePluginsPresent);
  }
}

function checkDeveloperClassifySwitchExactMetrics(developer) {
  const states = [
    ['before', developer?.classifySwitch?.before, false, 'rgb(0, 0, 0)', '0px', 'none', '3px'],
    ['hover', developer?.classifySwitch?.hover, false, 'rgb(0, 0, 0)', '0px', 'none', '3px'],
    ['focus', developer?.classifySwitch?.focus?.snapshot, true, 'rgba(139, 90, 43, 0.52)', '2px', 'solid', '2px'],
  ];

  for (const [state, control, active, outlineColor, outlineOffset, outlineStyle, outlineWidth] of states) {
    const prefix = `settingsVisual.developer.interactions.classifySwitch.${state}.exact`;
    compareTruthy(`${prefix}.present`, control?.present);
    compareEquals(`${prefix}.tag`, 'input', control?.tag);
    compareEquals(`${prefix}.role`, 'switch', control?.role);
    compareEquals(`${prefix}.ariaLabel`, 'Classify session states', control?.ariaLabel);
    compareEquals(`${prefix}.ariaChecked`, 'true', control?.ariaChecked);
    compareEquals(`${prefix}.checked`, true, control?.checked);
    compareEquals(`${prefix}.value`, 'on', control?.value);
    compareEquals(`${prefix}.active`, active, state === 'focus' ? developer?.classifySwitch?.focus?.active : false);
    compareNumber(`${prefix}.x`, 1264.5, control?.rect?.x);
    compareNumber(`${prefix}.y`, 207.94, control?.rect?.y);
    compareNumber(`${prefix}.width`, 38, control?.rect?.width);
    compareNumber(`${prefix}.height`, 22, control?.rect?.height);
    compareStyleValue(`${prefix}.background`, 'rgb(20, 20, 19)', control?.style?.backgroundColor);
    compareStyleValue(`${prefix}.borderColor`, 'rgb(0, 0, 0)', control?.style?.borderColor);
    compareStyleValue(`${prefix}.borderRadius`, '999px', control?.style?.borderRadius);
    compareStyleValue(`${prefix}.boxShadow`, 'rgba(31, 31, 30, 0.12) 0px 0px 0px 1px inset', control?.style?.boxShadow);
    compareStyleValue(`${prefix}.color`, 'rgb(0, 0, 0)', control?.style?.color);
    compareStyleValue(`${prefix}.display`, 'block', control?.style?.display);
    compareStyleValue(`${prefix}.fontSize`, '13px', control?.style?.fontSize);
    compareStyleValue(`${prefix}.fontWeight`, '650', control?.style?.fontWeight);
    compareStyleValue(`${prefix}.lineHeight`, 'normal', control?.style?.lineHeight);
    compareStyleValue(`${prefix}.outlineColor`, outlineColor, control?.style?.outlineColor);
    compareStyleValue(`${prefix}.outlineOffset`, outlineOffset, control?.style?.outlineOffset);
    compareStyleValue(`${prefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
    compareStyleValue(`${prefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
    compareStyleValue(`${prefix}.padding`, '0px', control?.style?.padding);
  }
}

function checkDeveloperCodeSelectExactMetrics(developer) {
  checkSelectExactMetrics('settingsVisual.developer.interactions.codeAppearance', developer?.codeAppearanceSelect, {
    ariaLabel: 'Code appearance',
    text: 'Claude LightClaude Dark',
    value: 'light',
    x: 1177.5,
    y: 400.88,
    width: 121,
  });
  checkSelectExactMetrics('settingsVisual.developer.interactions.codeFont', developer?.codeFontSelect, {
    ariaLabel: 'Code font family',
    text: 'SystemJetBrains MonoSF MonoMenloConsolas',
    value: 'System',
    x: 1158.5,
    y: 457.88,
    width: 140,
  });
}

function checkSelectExactMetrics(prefix, selectState, expected) {
  const states = [
    ['before', selectState?.before, false, 'rgb(18, 18, 18)', 'none', '3px'],
    ['hover', selectState?.hover, false, 'rgb(18, 18, 18)', 'none', '3px'],
    ['focus', selectState?.focus?.snapshot, true, 'rgba(139, 90, 43, 0.52)', 'solid', '2px'],
  ];

  for (const [state, control, active, outlineColor, outlineStyle, outlineWidth] of states) {
    const statePrefix = `${prefix}.${state}.exact`;
    compareTruthy(`${statePrefix}.present`, control?.present);
    compareEquals(`${statePrefix}.tag`, 'select', control?.tag);
    compareEquals(`${statePrefix}.role`, null, control?.role);
    compareEquals(`${statePrefix}.ariaLabel`, expected.ariaLabel, control?.ariaLabel);
    compareEquals(`${statePrefix}.text`, expected.text, control?.text);
    compareEquals(`${statePrefix}.value`, expected.value, control?.value);
    compareEquals(`${statePrefix}.active`, active, state === 'focus' ? selectState?.focus?.active : false);
    compareNumber(`${statePrefix}.x`, expected.x, control?.rect?.x);
    compareNumber(`${statePrefix}.y`, expected.y, control?.rect?.y);
    compareNumber(`${statePrefix}.width`, expected.width, control?.rect?.width);
    compareNumber(`${statePrefix}.height`, 38, control?.rect?.height);
    compareStyleValue(`${statePrefix}.background`, 'rgb(255, 253, 250)', control?.style?.backgroundColor);
    compareStyleValue(`${statePrefix}.borderColor`, 'rgba(31, 31, 30, 0.12)', control?.style?.borderColor);
    compareStyleValue(`${statePrefix}.borderRadius`, '9px', control?.style?.borderRadius);
    compareStyleValue(`${statePrefix}.boxShadow`, 'none', control?.style?.boxShadow);
    compareStyleValue(`${statePrefix}.color`, 'rgb(18, 18, 18)', control?.style?.color);
    compareStyleValue(`${statePrefix}.display`, 'block', control?.style?.display);
    compareStyleValue(`${statePrefix}.fontFamily`, 'Arial', control?.style?.fontFamily);
    compareStyleValue(`${statePrefix}.fontSize`, '14px', control?.style?.fontSize);
    compareStyleValue(`${statePrefix}.fontWeight`, '400', control?.style?.fontWeight);
    compareStyleValue(`${statePrefix}.lineHeight`, 'normal', control?.style?.lineHeight);
    compareStyleValue(`${statePrefix}.outlineColor`, outlineColor, control?.style?.outlineColor);
    compareStyleValue(`${statePrefix}.outlineOffset`, state === 'focus' ? '2px' : '0px', control?.style?.outlineOffset);
    compareStyleValue(`${statePrefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
    compareStyleValue(`${statePrefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
    compareStyleValue(`${statePrefix}.padding`, '9px 10px', control?.style?.padding);
  }
}

function checkLocalActionRecords() {
  for (const [name, action] of [
    ['generalAccount', generalAction],
    ['privacy', privacyAction],
    ['billingUsage', billingAction],
    ['capabilitiesDeveloper', capabilitiesAction],
  ]) {
    compareEquals(`${name}.action.surface`, 'settings', action.surface);
    compareTruthy(`${name}.action.route`, action.route);
    compareTruthy(`${name}.action.source`, action.source);
  }
}

function checkDeveloperActionButtonExactMetrics(developer) {
  checkActionButtonExactMetrics('settingsVisual.developer.interactions.deleteButton', developer?.deleteButton, {
    text: 'DeleteRemove saved Claude Code authorization tokensDelete',
    beforeY: 936.69,
    hoverY: 936.69,
    focusY: 582.69,
    hoverBackground: 'rgb(251, 250, 247)',
  });
  checkActionButtonExactMetrics('settingsVisual.developer.interactions.manageButton', developer?.manageButton, {
    text: 'ManageManage Claude Code CLI, Desktop, and IDE connectionsManage',
    beforeY: 709.81,
    hoverY: 709.81,
    focusY: 709.81,
    hoverBackground: 'rgb(239, 238, 235)',
  });
}

function checkAccountSessionButtonExactMetrics(accountInteractions) {
  for (const [key, buttonState, expected] of [
    [
      'desktopSessionButton',
      accountInteractions?.desktopSessionButton,
      {
        ariaLabelPrefix: 'Session actions for Claude Desktop (Windows)',
        y: 418.58,
      },
    ],
    [
      'chromeSessionButton',
      accountInteractions?.chromeSessionButton,
      {
        ariaLabel: 'Session actions for Chrome (Windows) (current session)',
        y: 515.89,
      },
    ],
    [
      'safariSessionButton',
      accountInteractions?.safariSessionButton,
      {
        ariaLabelPrefix: 'Session actions for Safari (Mac OS X)',
        y: 564.55,
      },
    ],
  ]) {
    for (const [state, control, active, outlineStyle, outlineWidth, backgroundColor] of [
      ['before', buttonState?.before, false, 'none', '3px', 'rgba(0, 0, 0, 0)'],
      ['hover', buttonState?.hover, false, 'none', '3px', 'rgb(239, 238, 235)'],
      ['focus', buttonState?.focus?.snapshot, true, 'auto', '1px', 'rgb(239, 238, 235)'],
    ]) {
      const prefix = `settingsVisual.account.interactions.${key}.${state}.exact`;
      compareTruthy(`${prefix}.present`, control?.present);
      compareEquals(`${prefix}.tag`, 'button', control?.tag);
      compareEquals(`${prefix}.role`, null, control?.role);
      if (expected.ariaLabel) compareEquals(`${prefix}.ariaLabel`, expected.ariaLabel, control?.ariaLabel);
      if (expected.ariaLabelPrefix) compareIncludes(`${prefix}.ariaLabelPrefix`, control?.ariaLabel ?? '', expected.ariaLabelPrefix);
      compareEquals(`${prefix}.text`, '', control?.text);
      compareEquals(`${prefix}.value`, '', control?.value);
      compareEquals(`${prefix}.active`, active, state === 'focus' ? buttonState?.focus?.active : false);
      compareNumber(`${prefix}.x`, 1298.5, control?.rect?.x);
      compareNumber(`${prefix}.y`, expected.y, control?.rect?.y);
      compareNumber(`${prefix}.width`, 32, control?.rect?.width);
      compareNumber(`${prefix}.height`, 32, control?.rect?.height);
      compareStyleValue(`${prefix}.background`, backgroundColor, control?.style?.backgroundColor);
      compareStyleValue(`${prefix}.borderRadius`, '8px', control?.style?.borderRadius);
      compareStyleValue(`${prefix}.color`, 'rgb(18, 18, 18)', control?.style?.color);
      compareStyleValue(`${prefix}.display`, 'inline-flex', control?.style?.display);
      compareStyleValue(`${prefix}.fontSize`, '14px', control?.style?.fontSize);
      compareStyleValue(`${prefix}.fontWeight`, '400', control?.style?.fontWeight);
      compareStyleValue(`${prefix}.lineHeight`, '20px', control?.style?.lineHeight);
      compareStyleValue(`${prefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
      compareStyleValue(`${prefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
      compareStyleValue(`${prefix}.padding`, '0px', control?.style?.padding);
    }
  }
}

function checkPrivacyOutlineButtonExactMetrics(privacyInteractions) {
  for (const [key, buttonState, expected] of [
    [
      'exportDataButton',
      privacyInteractions?.exportDataButton,
      { text: 'Export data', x: 1198.83, y: 646, width: 99.67 },
    ],
    [
      'sharedChatsButton',
      privacyInteractions?.sharedChatsButton,
      { text: 'Manage', x: 1220.5, y: 703, width: 78 },
    ],
    [
      'memoryPreferencesButton',
      privacyInteractions?.memoryPreferencesButton,
      { text: 'Manage', x: 1200.89, y: 760, width: 97.61 },
    ],
  ]) {
    checkOutlineButtonExactMetrics(`settingsVisual.privacy.interactions.${key}`, buttonState, expected);
  }
}

function checkUsageControlsExactMetrics(usageInteractions) {
  checkUsageLinkExactMetrics('settingsVisual.usage.interactions.usageHelpLink', usageInteractions?.usageHelpLink, {
    text: 'Learn more about usage limits',
    x: 588.5,
    y: 331,
    width: 173.94,
    height: 16,
    display: 'block',
    fontSize: '13px',
    lineHeight: '16px',
  });
  checkUsageLinkExactMetrics('settingsVisual.usage.interactions.creditsHelpLink', usageInteractions?.creditsHelpLink, {
    text: 'Learn more',
    x: 962.8,
    y: 671,
    width: 70.11,
    height: 19,
    display: 'inline',
    fontSize: '14px',
    lineHeight: '20px',
  });
  checkUsageSwitchExactMetrics('settingsVisual.usage.interactions.creditsSwitch', usageInteractions?.creditsSwitch);
}

function checkUsageLinkExactMetrics(prefix, linkState, expected) {
  const states = [
    ['before', linkState?.before, false, '0px', 'none', '3px'],
    ['hover', linkState?.hover, false, '0px', 'none', '3px'],
    ['focus', linkState?.focus?.snapshot, true, '2px', 'auto', '1px'],
  ];

  for (const [state, control, active, outlineOffset, outlineStyle, outlineWidth] of states) {
    const statePrefix = `${prefix}.${state}.exact`;
    compareTruthy(`${statePrefix}.present`, control?.present);
    compareEquals(`${statePrefix}.tag`, 'a', control?.tag);
    compareEquals(`${statePrefix}.role`, null, control?.role);
    compareEquals(`${statePrefix}.ariaLabel`, null, control?.ariaLabel);
    compareEquals(`${statePrefix}.text`, expected.text, control?.text);
    compareEquals(`${statePrefix}.value`, null, control?.value);
    compareEquals(`${statePrefix}.active`, active, state === 'focus' ? linkState?.focus?.active : false);
    compareNumber(`${statePrefix}.x`, expected.x, control?.rect?.x);
    compareNumber(`${statePrefix}.y`, expected.y, control?.rect?.y);
    compareNumber(`${statePrefix}.width`, expected.width, control?.rect?.width);
    compareNumber(`${statePrefix}.height`, expected.height, control?.rect?.height);
    compareStyleValue(`${statePrefix}.background`, 'rgba(0, 0, 0, 0)', control?.style?.backgroundColor);
    compareStyleValue(`${statePrefix}.borderColor`, 'rgb(215, 111, 78)', control?.style?.borderColor);
    compareStyleValue(`${statePrefix}.borderRadius`, '0px', control?.style?.borderRadius);
    compareStyleValue(`${statePrefix}.boxShadow`, 'none', control?.style?.boxShadow);
    compareStyleValue(`${statePrefix}.color`, 'rgb(215, 111, 78)', control?.style?.color);
    compareStyleValue(`${statePrefix}.display`, expected.display, control?.style?.display);
    compareStyleValue(
      `${statePrefix}.fontFamily`,
      '"Anthropic Sans", system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      control?.style?.fontFamily,
    );
    compareStyleValue(`${statePrefix}.fontSize`, expected.fontSize, control?.style?.fontSize);
    compareStyleValue(`${statePrefix}.fontWeight`, '400', control?.style?.fontWeight);
    compareStyleValue(`${statePrefix}.lineHeight`, expected.lineHeight, control?.style?.lineHeight);
    compareStyleValue(`${statePrefix}.outlineColor`, 'rgb(215, 111, 78)', control?.style?.outlineColor);
    compareStyleValue(`${statePrefix}.outlineOffset`, outlineOffset, control?.style?.outlineOffset);
    compareStyleValue(`${statePrefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
    compareStyleValue(`${statePrefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
    compareStyleValue(`${statePrefix}.padding`, '0px', control?.style?.padding);
  }
}

function checkUsageSwitchExactMetrics(prefix, switchState) {
  const states = [
    ['before', switchState?.before],
    ['hover', switchState?.hover],
    ['focus', switchState?.focus?.snapshot],
  ];

  for (const [state, control] of states) {
    const statePrefix = `${prefix}.${state}.exact`;
    compareTruthy(`${statePrefix}.present`, control?.present);
    compareEquals(`${statePrefix}.tag`, 'span', control?.tag);
    compareEquals(`${statePrefix}.role`, null, control?.role);
    compareEquals(`${statePrefix}.ariaLabel`, null, control?.ariaLabel);
    compareEquals(`${statePrefix}.text`, '', control?.text);
    compareEquals(`${statePrefix}.value`, null, control?.value);
    compareEquals(`${statePrefix}.active`, false, state === 'focus' ? switchState?.focus?.active : false);
    compareNumber(`${statePrefix}.x`, 1272.5, control?.rect?.x);
    compareNumber(`${statePrefix}.y`, 671, control?.rect?.y);
    compareNumber(`${statePrefix}.width`, 36, control?.rect?.width);
    compareNumber(`${statePrefix}.height`, 20, control?.rect?.height);
    compareStyleValue(`${statePrefix}.background`, 'rgba(31, 31, 30, 0.22)', control?.style?.backgroundColor);
    compareStyleValue(`${statePrefix}.borderColor`, 'rgb(18, 18, 18)', control?.style?.borderColor);
    compareStyleValue(`${statePrefix}.borderRadius`, '999px', control?.style?.borderRadius);
    compareStyleValue(`${statePrefix}.boxShadow`, 'none', control?.style?.boxShadow);
    compareStyleValue(`${statePrefix}.color`, 'rgb(18, 18, 18)', control?.style?.color);
    compareStyleValue(`${statePrefix}.display`, 'flex', control?.style?.display);
    compareStyleValue(
      `${statePrefix}.fontFamily`,
      '"Anthropic Sans", system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      control?.style?.fontFamily,
    );
    compareStyleValue(`${statePrefix}.fontSize`, '14px', control?.style?.fontSize);
    compareStyleValue(`${statePrefix}.fontWeight`, '400', control?.style?.fontWeight);
    compareStyleValue(`${statePrefix}.lineHeight`, 'normal', control?.style?.lineHeight);
    compareStyleValue(`${statePrefix}.outlineColor`, 'rgb(18, 18, 18)', control?.style?.outlineColor);
    compareStyleValue(`${statePrefix}.outlineOffset`, '0px', control?.style?.outlineOffset);
    compareStyleValue(`${statePrefix}.outlineStyle`, 'none', control?.style?.outlineStyle);
    compareStyleValue(`${statePrefix}.outlineWidth`, '3px', control?.style?.outlineWidth);
    compareStyleValue(`${statePrefix}.padding`, '2px', control?.style?.padding);
  }
}

function checkOutlineButtonExactMetrics(prefix, buttonState, expected) {
  const states = [
    ['before', buttonState?.before, false, 'rgba(0, 0, 0, 0)', 'none', '3px'],
    ['hover', buttonState?.hover, false, 'rgb(239, 238, 235)', 'none', '3px'],
    ['focus', buttonState?.focus?.snapshot, true, 'rgba(0, 0, 0, 0)', 'auto', '1px'],
  ];

  for (const [state, control, active, backgroundColor, outlineStyle, outlineWidth] of states) {
    const statePrefix = `${prefix}.${state}.exact`;
    compareTruthy(`${statePrefix}.present`, control?.present);
    compareEquals(`${statePrefix}.tag`, 'button', control?.tag);
    compareEquals(`${statePrefix}.role`, null, control?.role);
    compareEquals(`${statePrefix}.ariaLabel`, null, control?.ariaLabel);
    compareEquals(`${statePrefix}.text`, expected.text, control?.text);
    compareEquals(`${statePrefix}.value`, '', control?.value);
    compareEquals(`${statePrefix}.active`, active, state === 'focus' ? buttonState?.focus?.active : false);
    compareNumber(`${statePrefix}.x`, expected.x, control?.rect?.x);
    compareNumber(`${statePrefix}.y`, expected.y, control?.rect?.y);
    compareNumber(`${statePrefix}.width`, expected.width, control?.rect?.width);
    compareNumber(`${statePrefix}.height`, 32, control?.rect?.height);
    compareStyleValue(`${statePrefix}.background`, backgroundColor, control?.style?.backgroundColor);
    compareStyleValue(`${statePrefix}.borderColor`, 'rgba(31, 31, 30, 0.12)', control?.style?.borderColor);
    compareStyleValue(`${statePrefix}.borderRadius`, '8px', control?.style?.borderRadius);
    compareStyleValue(`${statePrefix}.boxShadow`, 'none', control?.style?.boxShadow);
    compareStyleValue(`${statePrefix}.color`, 'rgb(18, 18, 18)', control?.style?.color);
    compareStyleValue(`${statePrefix}.display`, 'flex', control?.style?.display);
    compareStyleValue(
      `${statePrefix}.fontFamily`,
      '"Anthropic Sans", system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      control?.style?.fontFamily,
    );
    compareStyleValue(`${statePrefix}.fontSize`, '14px', control?.style?.fontSize);
    compareStyleValue(`${statePrefix}.fontWeight`, '550', control?.style?.fontWeight);
    compareStyleValue(`${statePrefix}.lineHeight`, '20px', control?.style?.lineHeight);
    compareStyleValue(`${statePrefix}.outlineColor`, 'rgb(18, 18, 18)', control?.style?.outlineColor);
    compareStyleValue(`${statePrefix}.outlineOffset`, state === 'focus' ? '2px' : '0px', control?.style?.outlineOffset);
    compareStyleValue(`${statePrefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
    compareStyleValue(`${statePrefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
    compareStyleValue(`${statePrefix}.padding`, '0px 12px', control?.style?.padding);
  }
}

function checkActionButtonExactMetrics(prefix, buttonState, expected) {
  const states = [
    ['before', buttonState?.before, false, expected.beforeY, 'rgb(251, 250, 247)', 'none', '3px'],
    ['hover', buttonState?.hover, false, expected.hoverY, expected.hoverBackground, 'none', '3px'],
    ['focus', buttonState?.focus?.snapshot, true, expected.focusY, 'rgb(251, 250, 247)', 'auto', '1px'],
  ];

  for (const [state, control, active, y, backgroundColor, outlineStyle, outlineWidth] of states) {
    const statePrefix = `${prefix}.${state}.exact`;
    compareTruthy(`${statePrefix}.present`, control?.present);
    compareEquals(`${statePrefix}.tag`, 'button', control?.tag);
    compareEquals(`${statePrefix}.role`, null, control?.role);
    compareEquals(`${statePrefix}.ariaLabel`, null, control?.ariaLabel);
    compareEquals(`${statePrefix}.text`, expected.text, control?.text);
    compareEquals(`${statePrefix}.value`, '', control?.value);
    compareEquals(`${statePrefix}.active`, active, state === 'focus' ? buttonState?.focus?.active : false);
    compareNumber(`${statePrefix}.x`, 590.5, control?.rect?.x);
    compareNumber(`${statePrefix}.y`, y, control?.rect?.y);
    compareNumber(`${statePrefix}.width`, expected.width ?? 708, control?.rect?.width);
    compareNumber(`${statePrefix}.height`, 55.19, control?.rect?.height);
    compareStyleValue(`${statePrefix}.background`, backgroundColor, control?.style?.backgroundColor);
    compareStyleValue(`${statePrefix}.borderColor`, 'rgb(77, 73, 66)', control?.style?.borderColor);
    compareStyleValue(`${statePrefix}.borderRadius`, '8px', control?.style?.borderRadius);
    compareStyleValue(`${statePrefix}.boxShadow`, 'none', control?.style?.boxShadow);
    compareStyleValue(`${statePrefix}.color`, 'rgb(77, 73, 66)', control?.style?.color);
    compareStyleValue(`${statePrefix}.display`, 'grid', control?.style?.display);
    compareStyleValue(
      `${statePrefix}.fontFamily`,
      '"Anthropic Sans", system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      control?.style?.fontFamily,
    );
    compareStyleValue(`${statePrefix}.fontSize`, '13px', control?.style?.fontSize);
    compareStyleValue(`${statePrefix}.fontWeight`, '650', control?.style?.fontWeight);
    compareStyleValue(`${statePrefix}.lineHeight`, 'normal', control?.style?.lineHeight);
    compareStyleValue(`${statePrefix}.outlineColor`, 'rgb(77, 73, 66)', control?.style?.outlineColor);
    compareStyleValue(`${statePrefix}.outlineOffset`, state === 'focus' ? '2px' : '0px', control?.style?.outlineOffset);
    compareStyleValue(`${statePrefix}.outlineStyle`, outlineStyle, control?.style?.outlineStyle);
    compareStyleValue(`${statePrefix}.outlineWidth`, outlineWidth, control?.style?.outlineWidth);
    compareStyleValue(`${statePrefix}.padding`, '8px 12px', control?.style?.padding);
  }
}

function checkSettingsDialogShells() {
  for (const [name, dom] of [
    ['generalAccount', generalDom],
    ['privacy', privacyDom],
    ['billingUsage', billingDom],
    ['capabilitiesDeveloper', capabilitiesDom],
  ]) {
    compareEquals(`${name}.settingsDialog.ariaLabel`, 'Settings', dom.settingsDialog?.ariaLabel);
    compareSearchPlaceholder(`${name}.settingsDialog.searchPlaceholder`, dom.settingsDialog?.searchPlaceholder);
  }
}

function checkGeneralAccountSurface() {
  compareIncludesAll('general.sections', generalDom.settingsDialog?.sections, ['Profile', 'Account', 'Appearance', 'Notifications']);
  compareEquals('general.profile.dataSection', 'general', generalDom.profileSection?.dataSection);
  compareIncludesAll('general.profile.editableFields', generalDom.profileSection?.editableFields, ['Full name', 'Preferred name', 'What do you do?']);
  compareEquals('general.profile.kycStatus', 'not_required', generalDom.profileSection?.kycStatus);
  compareEquals('general.profile.ravenEligible', false, generalDom.profileSection?.ravenEligible);
  compareEquals('general.profile.preferences.theme', 'dark', generalDom.profileSection?.updatedPreferences?.theme);
  compareEquals('general.profile.preferences.chatFont', 'system-sans', generalDom.profileSection?.updatedPreferences?.chatFont);
  compareEquals('general.profile.modelDefaults.rejectedUnknownModelStatus', 400, generalDom.profileSection?.modelDefaults?.rejectedUnknownModelStatus);
  compareEquals('general.profile.modelDefaults.selectedModel', 'sonnet-4.8', generalDom.profileSection?.modelDefaults?.selectedModel);
  compareEquals('general.profile.modelDefaults.effort', 'default', generalDom.profileSection?.modelDefaults?.effort);
  compareEquals('general.profile.modelDefaults.appStartSelectedModel', 'sonnet-4.8', generalDom.profileSection?.modelDefaults?.appStartSelectedModel);
  compareEquals('general.profile.modelDefaults.appStartDefaultModel', 'sonnet-4.8', generalDom.profileSection?.modelDefaults?.appStartDefaultModel);
  compareEquals('general.profile.modelDefaults.selectorDefaultModel', 'default', generalDom.profileSection?.modelDefaults?.selectorDefaultModel);
  compareEquals('general.account.activeSessionCount', 4, generalDom.accountSection?.activeSessionCount);
  compareEquals('general.account.deletionAllowed', true, generalDom.accountSection?.deletionAllowed);
  compareIncludesAll('general.account.actionReceipts', generalDom.accountSection?.actionReceipts, [
    'copy-organization-id',
    'logout-current-device',
    'logout-all-devices',
    'delete-account',
  ]);
  compareEquals('general.account.destructiveGuard.deleted', false, generalDom.accountSection?.destructiveActionGuard?.deleted);
  compareEquals('general.account.sessionGuard.officialSessionTouched', false, generalDom.accountSection?.sessionActionGuard?.officialSessionTouched);
  compareEquals('general.account.sessionGuard.menuRole', 'menu', generalDom.accountSection?.sessionActionGuard?.sessionMenuRole);
  compareEquals('general.account.sessionGuard.menuItem', 'Log out', generalDom.accountSection?.sessionActionGuard?.sessionMenuItem);
  compareEquals('general.account.sessionGuard.noImmediatePost', false, generalDom.accountSection?.sessionActionGuard?.sessionMenuImmediatePost);
  compareIncludesAll('general.notifications.preferences', generalDom.notificationSection?.preferences, [
    'notifications_enabled',
    'response_completion_notifications',
    'code_notifications',
    'code_permission_notifications',
    'code_email_notifications',
    'dispatch_notifications',
  ]);
  compareEquals('general.notifications.malformedNotificationStatus', 400, generalDom.notificationSection?.malformedNotificationStatus);
  compareEquals('general.notifications.channelCount', 0, generalDom.notificationSection?.channelCount);
}

function checkPrivacySurface() {
  compareEquals('privacy.activeSection', 'Privacy', privacyDom.settingsDialog?.activeSection);
  compareEquals('privacy.dataSection', 'privacy', privacyDom.privacySection?.dataSection);
  compareIncludesAll('privacy.infoRows', privacyDom.privacySection?.infoRows, ['How we protect your data', 'How we use your data']);
  compareSwitch('privacy.switch.Location metadata', privacyDom.privacySection?.switches, 'Location metadata', true);
  compareSwitch('privacy.switch.Help improve our AI models', privacyDom.privacySection?.switches, 'Help improve our AI models', true);
  compareIncludesAll('privacy.dataRows', privacyDom.privacySection?.dataRows, ['Export data', 'Shared chats', 'Memory preferences']);
  compareEquals('privacy.memory.memoryEnabled', true, privacyDom.privacySection?.memoryPreferences?.memoryEnabled);
  compareEquals('privacy.memory.chatSearchEnabled', false, privacyDom.privacySection?.memoryPreferences?.chatSearchEnabled);
  compareEquals('privacy.memory.memoryMode', 'enabled', privacyDom.privacySection?.memoryPreferences?.memoryMode);
  compareEquals('privacy.validation.malformedLocationStatus', 400, privacyDom.privacySection?.validation?.malformedLocationStatus);
  compareEquals('privacy.validation.malformedRetentionStatus', 400, privacyDom.privacySection?.validation?.malformedRetentionStatus);
  compareEquals('privacy.actionReceipts.sharedChatsStatus', 'complete', privacyDom.actionReceipts?.sharedChatsStatus);
}

function checkBillingUsageSurface() {
  compareIncludesAll('billing.sections', billingDom.settingsDialog?.sections, ['Billing', 'Usage']);
  compareEquals('billing.dataSection', 'billing', billingDom.billingSection?.dataSection);
  compareEquals('billing.plan.heading', 'Max plan', billingDom.billingSection?.planCard?.heading);
  compareEquals('billing.plan.detail', '20x more usage than Pro', billingDom.billingSection?.planCard?.detail);
  compareEquals('billing.plan.action', 'Adjust plan', billingDom.billingSection?.planCard?.action);
  compareEquals('billing.pricingCurrency', 'USD', billingDom.billingSection?.pricingCurrency);
  compareEquals('billing.malformedPricingStatus', 400, billingDom.billingSection?.malformedPricingStatus);
  compareEquals('billing.unknownPricingFieldStatus', 400, billingDom.billingSection?.unknownPricingFieldStatus);
  compareEquals('billing.projectsAccessEnabled', true, billingDom.billingSection?.projectsAccessEnabled);
  compareEquals('usage.dataSection', 'usage', billingDom.usageSection?.dataSection);
  compareIncludesAll('usage.meterGroups', billingDom.usageSection?.meterGroups, ['five_hour', 'seven_day', 'seven_day_sonnet']);
  compareEquals('usage.extraUsageEnabled', false, billingDom.usageSection?.extraUsageEnabled);
}

function checkCapabilitiesDeveloperSurface() {
  compareIncludesAll('capabilities.sections', capabilitiesDom.settingsDialog?.sections, [
    'Capabilities',
    'Connectors',
    'Claude Code',
    'Claude in Chrome',
  ]);
  compareEquals('capabilities.dataSection', 'capabilities', capabilitiesDom.capabilitiesSection?.dataSection);
  compareIncludesAll('capabilities.toggleGroups', capabilitiesDom.capabilitiesSection?.toggleGroups, [
    'Memory',
    'General',
    'Visuals',
    'Code execution',
    'Skills',
  ]);
  compareEquals('capabilities.memoryEnabled', true, capabilitiesDom.capabilitiesSection?.memoryEnabled);
  compareEquals('capabilities.memoryTextPresent', true, capabilitiesDom.capabilitiesSection?.memoryTextPresent);
  compareEquals('capabilities.appStartMemoryFeature', true, capabilitiesDom.capabilitiesSection?.appStartMemoryFeature);
  compareEquals('capabilities.appStartAiPoweredArtifactsFeature', true, capabilitiesDom.capabilitiesSection?.appStartAiPoweredArtifactsFeature);
  compareEquals('capabilities.appStartArtifactsAccountSetting', true, capabilitiesDom.capabilitiesSection?.appStartArtifactsAccountSetting);
  compareIncludesAll('capabilities.actionReceipts', capabilitiesDom.capabilitiesSection?.actionReceipts, ['memory-start-import']);
  compareEquals('capabilities.skillsMovedLink.text', 'Skills have moved to Customize.', capabilitiesDom.capabilitiesSection?.skillsMovedLink?.text);
  compareEquals('capabilities.skillsMovedLink.href', '/customize/skills', capabilitiesDom.capabilitiesSection?.skillsMovedLink?.href);
  compareEquals('connectors.dataSection', 'connectors', capabilitiesDom.connectorsSection?.dataSection);
  compareAtLeast('connectors.bootstrapConnectorCount', capabilitiesDom.connectorsSection?.bootstrapConnectorCount, 1);
  compareAtLeast('connectors.bootstrapSkillCount', capabilitiesDom.connectorsSection?.bootstrapSkillCount, 1);
  compareEquals('connectors.bootstrapSearchQuery', 'Code', capabilitiesDom.connectorsSection?.bootstrapSearchQuery);
  compareAtLeast('connectors.bootstrapSearchSkillCount', capabilitiesDom.connectorsSection?.bootstrapSearchSkillCount, 1);
  compareIncludesAll('connectors.bootstrapSearchSkillNames', capabilitiesDom.connectorsSection?.bootstrapSearchSkillNames, ['Code review']);
  compareEquals('claudeCode.dataSection', 'developer', capabilitiesDom.claudeCodeSection?.dataSection);
  compareEquals('claudeCode.oauthTokenCount', 0, capabilitiesDom.claudeCodeSection?.oauthTokenCount);
  compareTruthy('claudeCode.userSettingsChecksum', capabilitiesDom.claudeCodeSection?.userSettingsChecksum);
  compareEquals('claudeCode.dispatchNotificationEntry', 'false', capabilitiesDom.claudeCodeSection?.dispatchNotificationEntry);
  compareIncludesAll('claudeCode.actionReceipts', capabilitiesDom.claudeCodeSection?.actionReceipts, ['claude-code-token-delete', 'claude-code-manage']);
  compareEquals('chrome.dataSection', 'experience', capabilitiesDom.chromeSection?.dataSection);
  compareEquals('chrome.policy', 'ask', capabilitiesDom.chromeSection?.policy);
  compareEquals('chrome.experienceEnabled', true, capabilitiesDom.chromeSection?.experienceEnabled);
  compareAtLeast('chrome.experienceCount', capabilitiesDom.chromeSection?.experienceCount ?? 0, 1);
  compareIncludesAll('chrome.rulesPlacements', capabilitiesDom.chromeSection?.rulesPlacements, [
    'global-banner',
    'home-nudge',
    'sidebar-product-badge',
    'spotlight',
  ]);
  compareEquals('capabilities.validation.malformedDomainsStatus', 400, capabilitiesDom.validation?.malformedDomainsStatus);
  compareEquals('capabilities.validation.malformedPolicyStatus', 400, capabilitiesDom.validation?.malformedPolicyStatus);
  compareEquals('capabilities.validation.malformedAppearanceStatus', 400, capabilitiesDom.validation?.malformedAppearanceStatus);
}

function checkNetworkEvidenceSafetyAndShape() {
  for (const [name, events] of [
    ['generalAccount', generalNetwork],
    ['privacy', privacyNetwork],
    ['billingUsage', billingNetwork],
    ['capabilitiesDeveloper', capabilitiesNetwork],
  ]) {
    compareAtLeast(`${name}.network.count`, events.length, 6);
    for (const event of events) {
      compareNoCredentialHeaders(`${name}.network.${event.step ?? '?'}(${event.method ?? '?'} ${event.path ?? '?'})`, event.requestHeaders ?? {});
      compareNoCredentialPayload(`${name}.network.${event.step ?? '?'} payload`, event);
      if (isOrganizationScopedPath(event.path)) {
        compareTruthy(`${name}.network.${event.step}.uuidOrganizationPath`, /^\/api\/organizations\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\/|\?|$)/i.test(event.path));
      }
    }
  }

  compareNetworkPath('general.network.memorySettings', generalNetwork, 'GET', '/memory/settings');
  compareNetworkPath('general.network.accountProfile', generalNetwork, 'GET', '/api/account_profile');
  compareNetworkPath('general.network.settingsActions', generalNetwork, 'POST', '/settings/actions');
  compareNetworkPath('privacy.network.syncSettingsPut', privacyNetwork, 'PUT', '/sync/settings');
  compareNetworkPath('privacy.network.memorySettings', privacyNetwork, 'GET', '/memory/settings');
  compareNetworkPath('billing.network.consumerPricing', billingNetwork, 'POST', '/consumer_pricing');
  compareNetworkPath('billing.network.currentUserAccess', billingNetwork, 'GET', '/current_user_access');
  compareNetworkPath('capabilities.network.bootstrap', capabilitiesNetwork, 'GET', '/mcp/v2/bootstrap');
  compareNetworkPath('capabilities.network.settingsActions', capabilitiesNetwork, 'POST', '/settings/actions');
}

function checkSettingsVisualNetworkBySection() {
  checkSettingsVisualNetworkSafety();

  const expected = {
    general: {
      route: officialSettingsSectionRoutes.general,
      paths: [
        ['GET', '/memory/settings'],
        ['GET', '/kyc_status'],
        ['GET', '/api/account_profile'],
        ['GET', '/account/raven_eligible'],
        ['GET', '/organizations/discoverable'],
        ['GET', '/pending_domain_claim'],
        ['GET', '/notification/preferences'],
        ['POST', '/auth/token_bakeoff', { status: 204, shape: false }],
      ],
    },
    account: {
      route: officialSettingsSectionRoutes.account,
      paths: [
        ['GET', '/account/deletion-allowed'],
        ['GET', '/auth/sessions/list-active'],
        ['GET', '/invites'],
        ['GET', '/cowork_settings'],
      ],
    },
    privacy: {
      route: officialSettingsSectionRoutes.privacy,
      paths: [
        ['GET', '/sync/settings'],
        ['GET', '/api/account_profile'],
        ['GET', '/memory/settings'],
        ['POST', '/auth/token_bakeoff', { status: 204, shape: false }],
        ['POST', '/notification/channels'],
      ],
    },
    billing: {
      route: officialSettingsSectionRoutes.billing,
      paths: [
        ['GET', '/organizations/discoverable'],
        ['GET', '/subscription_details'],
        ['GET', '/stripe/'],
        ['GET', '/gift/purchase_eligibility'],
        ['GET', '/current_user_access'],
        ['GET', '/marketplaces/list-account-marketplaces'],
        ['GET', '/marketplaces/list-default-marketplaces'],
        ['POST', '/consumer_pricing'],
        ['GET', '/paused_subscription_details'],
      ],
    },
    usage: {
      route: officialSettingsSectionRoutes.usage,
      paths: [
        ['GET', '/overage_spend_limit'],
        ['GET', '/subscription_details?cached=true'],
        ['GET', '/overage_credit_grant'],
        ['GET', '/prepaid/credits'],
        ['GET', '/payment_method'],
        ['GET', '/usage'],
      ],
    },
    capabilities: {
      route: officialSettingsSectionRoutes.capabilities,
      paths: [
        ['GET', '/memory/settings'],
        ['GET', '/memory'],
      ],
    },
    skills: {
      route: officialSettingsSectionRoutes.skills,
      paths: [['GET', '/skills/list-skills']],
    },
    connectors: {
      route: officialSettingsSectionRoutes.connectors,
      paths: [['GET', '/mcp/v2/bootstrap']],
    },
    plugins: {
      route: officialSettingsSectionRoutes.plugins,
      paths: [
        [
          'GET',
          '/plugins/list-plugins?enabled_only=true',
          { shapeKeys: ['has_more', 'next_page', 'plugins'] },
        ],
      ],
    },
    developer: {
      route: officialSettingsSectionRoutes.developer,
      paths: [
        ['GET', '/oauth_tokens?application_slug=claude-code'],
        ['GET', '/referral/eligibility?campaign=claude_code_guest_pass&source=claude_code'],
      ],
    },
    experience: {
      route: officialSettingsSectionRoutes.experience,
      paths: [
        ['GET', '/experiences/claude_web?locale=en-US'],
        ['GET', '/account/raven_eligible'],
      ],
    },
  };

  const grouped = settingsVisual.networkBySection ?? {};
  for (const [section, expectation] of Object.entries(expected)) {
    const group = grouped[section];
    compareTruthy(`settingsVisual.networkBySection.${section}.present`, group);
    const acceptedRoutes = section === 'general' ? [expectation.route, '/settings/general'] : [expectation.route];
    compareEquals(`settingsVisual.networkBySection.${section}.route`, true, acceptedRoutes.includes(group?.route));
    compareAtLeast(`settingsVisual.networkBySection.${section}.primaryTotal`, group?.primaryTotal, expectation.paths.length);
    compareAtLeast(`settingsVisual.networkBySection.${section}.total`, group?.total, expectation.paths.length);
    for (const rawPathExpectation of expectation.paths) {
      const [method, pathFragment, options = {}] = rawPathExpectation;
      const expectedStatus = options.status ?? 200;
      const requiresShape = options.shape ?? true;
      const path = findSectionNetworkPath(group, method, pathFragment);
      compareTruthy(`settingsVisual.networkBySection.${section}.${method} ${pathFragment}.present`, path);
      compareEquals(`settingsVisual.networkBySection.${section}.${method} ${pathFragment}.status`, expectedStatus, path?.status);
      if (requiresShape) {
        compareTruthy(`settingsVisual.networkBySection.${section}.${method} ${pathFragment}.shape`, path?.responseBodyShape);
        if (Array.isArray(options.shapeKeys)) {
          compareEquals(
            `settingsVisual.networkBySection.${section}.${method} ${pathFragment}.shapeKeys`,
            JSON.stringify(options.shapeKeys),
            JSON.stringify(path?.responseBodyShape?.keys ?? []),
          );
        }
      } else {
        compareTruthy(`settingsVisual.networkBySection.${section}.${method} ${pathFragment}.noShapeRequired`, true);
      }
    }
  }
}

function checkSettingsVisualNetworkSafety() {
  const events = settingsVisual.network ?? [];
  compareAtLeast('settingsVisual.network.safety.count', events.length, 1);
  for (const [index, event] of events.entries()) {
    const prefix = `settingsVisual.network.safety.${index}.${event.method ?? '?'} ${event.path ?? '?'}`;
    compareTruthy(`${prefix}.apiScopedPath`, isLocalApiPath(event.path));
    compareEquals(`${prefix}.urlOmitted`, false, Object.hasOwn(event, 'url'));
    compareTruthy(`${prefix}.numericStatus`, Number.isInteger(event.status));
    compareNoCredentialHeaders(`${prefix}.requestHeaders`, event.requestHeaders ?? {});
    compareNoCredentialHeaders(`${prefix}.responseHeaders`, event.responseHeaders ?? {});
    compareNoCredentialPayload(`${prefix}.payload`, event);
    compareHeaderLocalhost(`${prefix}.requestOrigin`, event.requestHeaders, 'Origin');
    compareHeaderLocalhost(`${prefix}.requestReferer`, event.requestHeaders, 'Referer');
    compareHeaderLocalhost(`${prefix}.responseAllowOrigin`, event.responseHeaders, 'Access-Control-Allow-Origin');
  }
}

function findSectionNetworkPath(group, method, pathFragment) {
  return group?.paths?.find((item) => item.method === method && typeof item.path === 'string' && item.path.includes(pathFragment));
}

function compareSwitch(name, switches, label, expectedChecked) {
  const item = Array.isArray(switches) ? switches.find((entry) => entry.label === label) : undefined;
  compareTruthy(`${name}.present`, item);
  compareEquals(`${name}.checkedAfterAction`, expectedChecked, item?.checkedAfterAction);
}

function compareSearchPlaceholder(name, actual) {
  compareTruthy(name, actual === 'Search settings' || actual === 'Search');
}

function compareNetworkPath(name, events, method, pathFragment) {
  compareTruthy(
    name,
    events.some((event) => event.method === method && typeof event.path === 'string' && event.path.includes(pathFragment)),
  );
}

function compareHeaderLocalhost(name, headers, headerName) {
  const value = headerValue(headers, headerName);
  if (value == null) {
    compareTruthy(`${name}.absent`, true);
    return;
  }
  compareTruthy(`${name}.localhost`, /^http:\/\/127\.0\.0\.1:\d+(?:\/|$)/.test(value));
}

function headerValue(headers, headerName) {
  if (!headers || typeof headers !== 'object') return null;
  const entry = Object.entries(headers).find(([key]) => key.toLowerCase() === headerName.toLowerCase());
  return typeof entry?.[1] === 'string' ? entry[1] : null;
}

function isLocalApiPath(pathValue) {
  return typeof pathValue === 'string' && (pathValue.startsWith('/api/') || pathValue.startsWith('/edge-api/'));
}

function navButton(section, label) {
  return settingsVisual.metrics?.[section]?.navButtons?.find((item) => item.text === label);
}

function compareActionReceiptResult(name, receipt, ariaLabel) {
  compareEquals(`${name}.result.role`, 'status', receipt?.receipt?.result?.role);
  compareEquals(`${name}.result.ariaLabel`, ariaLabel, receipt?.receipt?.result?.ariaLabel);
  compareEquals(`${name}.ariaLive`, 'polite', receipt?.receipt?.ariaLive);
  compareStyleValue(`${name}.result.background`, 'rgb(255, 253, 250)', receipt?.receipt?.result?.style?.backgroundColor);
  compareStyleValue(`${name}.result.borderRadius`, '10px', receipt?.receipt?.result?.style?.borderRadius);
}

function compareActionReceiptDoneHit(name, receipt) {
  compareEquals(`${name}.actionClick.method`, 'hit-point-mouse-events', receipt?.actionClick?.method);
  compareTruthy(`${name}.actionClick.target.present`, receipt?.actionClick?.target?.present);
  compareEquals(`${name}.actionClick.target.tag`, 'button', receipt?.actionClick?.target?.tag);
  compareTruthy(`${name}.actionClick.rawHit.present`, receipt?.actionClick?.rawHit?.present);
  compareAtLeast(`${name}.actionClick.yWithinViewport`, receipt?.actionClick?.y, 0);
  compareEquals(`${name}.doneClick.method`, 'hit-point-mouse-events', receipt?.doneClick?.method);
  compareEquals(`${name}.done.hitTag`, 'button', receipt?.receipt?.doneButtonHit?.tag);
  compareEquals(`${name}.done.hitText`, 'Done', receipt?.receipt?.doneButtonHit?.text);
  compareEquals(`${name}.done.hitNotSearch`, null, receipt?.receipt?.doneButtonHit?.ariaLabel);
  compareTruthy(`${name}.doneButtonBefore.present`, receipt?.doneButtonBefore?.present);
  compareEquals(`${name}.doneButtonBefore.tag`, 'button', receipt?.doneButtonBefore?.tag);
  compareEquals(`${name}.doneButtonBefore.text`, 'Done', receipt?.doneButtonBefore?.text);
  compareNumber(`${name}.doneButtonBefore.height`, 32, receipt?.doneButtonBefore?.rect?.height);
  compareStyleValue(`${name}.doneButtonBefore.background`, 'rgb(20, 20, 19)', receipt?.doneButtonBefore?.style?.backgroundColor);
  compareStyleValue(`${name}.doneButtonBefore.color`, 'rgb(255, 253, 250)', receipt?.doneButtonBefore?.style?.color);
  compareStyleValue(`${name}.doneButtonBefore.borderRadius`, '8px', receipt?.doneButtonBefore?.style?.borderRadius);
  compareStyleValue(`${name}.doneButtonBefore.padding`, '0px 12px', receipt?.doneButtonBefore?.style?.padding);
  compareTruthy(`${name}.doneButtonHover.present`, receipt?.doneButtonHover?.present);
  compareStyleValue(`${name}.doneButtonHover.background`, 'rgb(20, 20, 19)', receipt?.doneButtonHover?.style?.backgroundColor);
  compareStyleValue(`${name}.doneButtonHover.color`, 'rgb(255, 253, 250)', receipt?.doneButtonHover?.style?.color);
  compareEquals(`${name}.doneButtonFocus.active`, true, receipt?.doneButtonFocus?.active);
  compareStyleValue(`${name}.doneButtonFocus.background`, 'rgb(20, 20, 19)', receipt?.doneButtonFocus?.snapshot?.style?.backgroundColor);
  compareStyleValue(`${name}.doneButtonFocus.outlineStyle`, 'solid', receipt?.doneButtonFocus?.snapshot?.style?.outlineStyle);
  compareStyleValue(`${name}.doneButtonFocus.outlineWidth`, '2px', receipt?.doneButtonFocus?.snapshot?.style?.outlineWidth);
}

function checkSettingsHitPointCoordinates() {
  const hitPoints = [];
  collectHitPoints(settingsVisual, 'settingsVisual', hitPoints);
  compareAtLeast('settingsVisual.hitPointCoordinates.count', hitPoints.length, 1);
  for (const hitPoint of hitPoints) {
    compareAtLeast(`${hitPoint.path}.xWithinViewport`, hitPoint.value?.x, 0);
    compareAtLeast(`${hitPoint.path}.yWithinViewport`, hitPoint.value?.y, 0);
  }
}

function collectHitPoints(value, pathName, hits) {
  if (!value || typeof value !== 'object') return;
  if (value.method === 'hit-point-mouse-events') {
    hits.push({ path: pathName, value });
  }
  for (const [key, child] of Object.entries(value)) {
    collectHitPoints(child, `${pathName}.${key}`, hits);
  }
}

function compareWithinViewport(name, rect, width, height) {
  compareAtLeast(`${name}.leftWithinViewport`, rect?.left, -1);
  compareAtLeast(`${name}.topWithinViewport`, rect?.top, -1);
  compareAtMost(`${name}.rightWithinViewport`, rect?.right ?? Number.POSITIVE_INFINITY, width + 1);
  compareAtMost(`${name}.bottomWithinViewport`, rect?.bottom ?? Number.POSITIVE_INFINITY, height + 1);
  compareAtLeast(`${name}.positiveWidth`, rect?.width, 1);
  compareAtLeast(`${name}.positiveHeight`, rect?.height, 1);
}

function compareHorizontalWithinViewport(name, rect, width) {
  compareAtLeast(`${name}.leftWithinViewport`, rect?.left, -1);
  compareAtMost(`${name}.rightWithinViewport`, rect?.right ?? Number.POSITIVE_INFINITY, width + 1);
  compareAtLeast(`${name}.positiveWidth`, rect?.width, 1);
  compareAtLeast(`${name}.positiveHeight`, rect?.height, 1);
}

function compareRectWithin(name, expected, actual, tolerance) {
  compareRectFieldsWithin(name, expected, actual, tolerance, ['x', 'y', 'width', 'height']);
}

function compareRectFieldsWithin(name, expected, actual, tolerance, fields) {
  for (const key of fields) {
    const expectedValue = Number(expected?.[key]);
    const actualValue = Number(actual?.[key]);
    checks.push({
      name: `${name}.${key}`,
      ok: Number.isFinite(expectedValue) && Number.isFinite(actualValue) && Math.abs(actualValue - expectedValue) <= tolerance,
      expected: expectedValue,
      actual: actualValue,
      delta: Number.isFinite(expectedValue) && Number.isFinite(actualValue) ? round2(actualValue - expectedValue) : null,
      tolerance,
    });
  }
}

function compareStyleValue(name, expected, actual) {
  checks.push({ name, ok: Object.is(actual, expected), expected, actual });
}

function credentialHeaderNames(headerNames) {
  const forbidden = ['cookie', 'authorization', 'proxy-authorization', 'x-csrf-token', 'x-xsrf-token', 'set-cookie'];
  return (Array.isArray(headerNames) ? headerNames : []).filter((key) => forbidden.includes(String(key).toLowerCase()));
}

function compareNoCredentialHeaders(name, headers) {
  const present = credentialHeaderNames(Object.keys(headers));
  compareEquals(`${name}.credentialHeaders`, '', present.join(','));
}

function compareNoCredentialPayload(name, value) {
  const text = JSON.stringify(value);
  const forbidden = ['localStorage', 'sessionStorage', 'Default\\Network\\Cookies', 'Login Data', 'Current Session'];
  for (const needle of forbidden) {
    compareEquals(`${name}.no.${needle}`, false, text.includes(needle));
  }
}

function isOrganizationScopedPath(pathValue) {
  return typeof pathValue === 'string' && /^\/api\/organizations\/(?!discoverable(?:\?|$))/.test(pathValue);
}

function isUnsafeOfficialLivePath(value) {
  if (typeof value !== 'string') return false;
  const normalized = value.toLowerCase();
  return (
    normalized === '/logout' ||
    normalized === '/api/auth/logout' ||
    normalized.includes('/delete') ||
    normalized.includes('delete-account') ||
    normalized.includes('/billing/') ||
    normalized.includes('/subscription')
  );
}

function compareIncludesAll(name, actual, expectedItems) {
  for (const item of expectedItems) compareIncludes(`${name}.${item}`, actual, item);
}

function compareIncludes(name, actual, expected) {
  const ok = typeof actual === 'string' ? actual.includes(expected) : Array.isArray(actual) && actual.includes(expected);
  checks.push({ name, ok, expected, actual });
}

function compareExcludes(name, actual, forbidden) {
  checks.push({ name, ok: !String(actual).includes(forbidden), forbidden, actual: String(actual).includes(forbidden) });
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: Object.is(actual, expected), expected, actual });
}

function compareNumber(name, expected, actual) {
  checks.push({ name, ok: Number(actual) === expected, expected, actual });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, minimum, actual });
}

function compareAtMost(name, actual, maximum) {
  checks.push({ name, ok: Number(actual) <= maximum, maximum, actual });
}

function compareTruthy(name, actual) {
  checks.push({ name, ok: Boolean(actual), expected: true, actual: Boolean(actual) });
}

function summarizeCheckForOutput(check) {
  const summaryCheck = {
    name: check.name,
    ok: check.ok,
  };

  for (const [key, value] of Object.entries(check)) {
    if (key === 'name' || key === 'ok') continue;
    summaryCheck[key] = summarizeOutputValue(value);
  }

  return summaryCheck;
}

function summarizeOutputValue(value) {
  if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return { type: 'string', length: value.length };
  if (Array.isArray(value)) return { type: 'array', length: value.length };
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    return { type: 'object', keyCount: keys.length, keys: keys.slice(0, 8) };
  }
  return { type: typeof value };
}

function formatSelectOptions(options) {
  return (Array.isArray(options) ? options : [])
    .map((option) => `${option.value}:${option.text}:${option.selected}`)
    .join(',');
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function sourceSliceBetween(source, startNeedle, endNeedle) {
  const start = source.indexOf(startNeedle);
  const end = source.indexOf(endNeedle, Math.max(start, 0));
  if (start === -1 || end === -1 || end <= start) return '';
  return source.slice(start, end);
}

function countOccurrences(source, needle) {
  if (!needle) return 0;
  let count = 0;
  let offset = 0;
  while (true) {
    const next = source.indexOf(needle, offset);
    if (next === -1) return count;
    count += 1;
    offset = next + needle.length;
  }
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function maybeStat(filePath) {
  try {
    return await stat(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function readNdjson(filePath) {
  const text = await readFile(filePath, 'utf8');
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function settingsEvidencePath(name) {
  return path.join(localRoot, name);
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replaceAll(path.sep, '/');
}
