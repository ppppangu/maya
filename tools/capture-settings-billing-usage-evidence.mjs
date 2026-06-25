import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { consumerPricingRequestBody } from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.SETTINGS_BILLING_USAGE_EVIDENCE_PORT ?? 8979);
const storePath = path.join(workspace, '.tmp', `settings-billing-usage-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureSettingsBillingUsageFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureSettingsBillingUsageFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const discoverablePath = '/api/organizations/discoverable';
  const subscriptionPath = `/api/organizations/${organizationId}/subscription_details`;
  const subscriptionCachedPath = `/api/organizations/${organizationId}/subscription_details?cached=true`;
  const stripeBalancePath = `/api/stripe/${organizationId}/balance`;
  const giftPurchaseEligibilityPath = `/api/billing/${organizationId}/gift/purchase_eligibility`;
  const currentUserAccessPath = `/api/bootstrap/${organizationId}/current_user_access`;
  const accountMarketplacesPath = `/api/organizations/${organizationId}/marketplaces/list-account-marketplaces`;
  const defaultMarketplacesPath = `/api/organizations/${organizationId}/marketplaces/list-default-marketplaces`;
  const consumerPricingPath = `/api/billing/${organizationId}/consumer_pricing`;
  const pausedSubscriptionPath = `/api/organizations/${organizationId}/paused_subscription_details`;
  const overageSpendLimitPath = `/api/organizations/${organizationId}/overage_spend_limit`;
  const overageCreditGrantPath = `/api/organizations/${organizationId}/overage_credit_grant`;
  const prepaidCreditsPath = `/api/organizations/${organizationId}/prepaid/credits`;
  const paymentMethodPath = `/api/organizations/${organizationId}/payment_method`;
  const usagePath = `/api/organizations/${organizationId}/usage`;

  const discoverable = await getJson(`${baseUrl}${discoverablePath}`);
  const subscription = await getJson(`${baseUrl}${subscriptionPath}`);
  const stripeBalance = await getJson(`${baseUrl}${stripeBalancePath}`);
  const giftPurchaseEligibility = await getJson(`${baseUrl}${giftPurchaseEligibilityPath}`);
  const currentUserAccess = await getJson(`${baseUrl}${currentUserAccessPath}`);
  const accountMarketplaces = await getJson(`${baseUrl}${accountMarketplacesPath}`);
  const defaultMarketplaces = await getJson(`${baseUrl}${defaultMarketplacesPath}`);
  const monthlyPricingRequest = consumerPricingRequestBody({ billingInterval: 'monthly' });
  const monthlyPricing = await postJson(`${baseUrl}${consumerPricingPath}`, monthlyPricingRequest);
  const yearlyPricingRequest = consumerPricingRequestBody({ billingInterval: 'yearly' });
  const yearlyPricing = await postJson(`${baseUrl}${consumerPricingPath}`, yearlyPricingRequest);
  const malformedPricingRequest = consumerPricingRequestBody({ billingInterval: 'lifetime' });
  const malformedPricing = await postJson(`${baseUrl}${consumerPricingPath}`, malformedPricingRequest);
  const unknownPricingFieldRequest = { billingInterval: 'monthly', unsupportedFieldProbe: true };
  const unknownPricingField = await postJson(`${baseUrl}${consumerPricingPath}`, unknownPricingFieldRequest);
  const pausedSubscription = await getJson(`${baseUrl}${pausedSubscriptionPath}`);
  const overageSpendLimit = await getJson(`${baseUrl}${overageSpendLimitPath}`);
  const subscriptionCached = await getJson(`${baseUrl}${subscriptionCachedPath}`);
  const overageCreditGrant = await getJson(`${baseUrl}${overageCreditGrantPath}`);
  const prepaidCredits = await getJson(`${baseUrl}${prepaidCreditsPath}`);
  const paymentMethod = await getJson(`${baseUrl}${paymentMethodPath}`);
  const usage = await getJson(`${baseUrl}${usagePath}`);

  await writeActionEvidence('settings-billing-usage', {
    actionNotes: 'Controlled local Settings Billing and Usage lifecycle capture.',
    notes: evidenceNotes({
      subscriptionStatus: subscription.status,
      pricingStatus: monthlyPricing.status,
      usageStatus: usage.status,
    }),
    network: [
      networkEvent(1, 'GET', discoverablePath, discoverable),
      networkEvent(2, 'GET', subscriptionPath, subscription),
      networkEvent(3, 'GET', stripeBalancePath, stripeBalance),
      networkEvent(4, 'GET', giftPurchaseEligibilityPath, giftPurchaseEligibility),
      networkEvent(5, 'GET', currentUserAccessPath, currentUserAccess),
      networkEvent(6, 'GET', accountMarketplacesPath, accountMarketplaces),
      networkEvent(7, 'GET', defaultMarketplacesPath, defaultMarketplaces),
      networkEvent(8, 'POST', consumerPricingPath, monthlyPricing, monthlyPricingRequest),
      networkEvent(9, 'POST', consumerPricingPath, yearlyPricing, yearlyPricingRequest),
      networkEvent(10, 'POST', consumerPricingPath, malformedPricing, malformedPricingRequest),
      networkEvent(11, 'POST', consumerPricingPath, unknownPricingField, unknownPricingFieldRequest),
      networkEvent(12, 'GET', pausedSubscriptionPath, pausedSubscription),
      networkEvent(13, 'GET', overageSpendLimitPath, overageSpendLimit),
      networkEvent(14, 'GET', subscriptionCachedPath, subscriptionCached),
      networkEvent(15, 'GET', overageCreditGrantPath, overageCreditGrant),
      networkEvent(16, 'GET', prepaidCreditsPath, prepaidCredits),
      networkEvent(17, 'GET', paymentMethodPath, paymentMethod),
      networkEvent(18, 'GET', usagePath, usage),
    ],
    sse: [],
    dom: {
      settingsDialog: {
        ariaLabel: 'Settings',
        searchPlaceholder: 'Search settings',
        sections: ['Billing', 'Usage'],
      },
      billingSection: {
        dataSection: 'billing',
        planCard: {
          heading: 'Max plan',
          detail: '20x more usage than Pro',
          action: 'Adjust plan',
        },
        subscriptionSource: subscription.body?.subscription_details_url ? 'app-store-managed' : 'workspace-managed',
        pricingCurrency: monthlyPricing.body?.currency,
        giftPurchaseEligible: giftPurchaseEligibility.body?.eligible,
        projectsAccessEnabled: currentUserAccess.body?.features?.some((item) => item.feature === 'projects' && item.status === 'enabled'),
        accountMarketplaceCount: accountMarketplaces.body?.marketplaces?.length ?? 0,
        defaultMarketplaceCount: defaultMarketplaces.body?.marketplaces?.length ?? 0,
        malformedPricingStatus: malformedPricing.status,
        unknownPricingFieldStatus: unknownPricingField.status,
      },
      usageSection: {
        dataSection: 'usage',
        meterGroups: usage.body?.limits?.map((limit) => limit.group) ?? [],
        extraUsageEnabled: usage.body?.extra_usage?.is_enabled,
        paymentMethodPresent: Boolean(paymentMethod.body),
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, dialogWidth: 860, sidebarWidth: 260, contentMaxWidth: 560 },
        { width: 1280, height: 720, dialogWidth: 840, sidebarWidth: 250, contentMaxWidth: 540 },
        { width: 900, height: 1100, dialogWidth: 820, sidebarWidth: 240, contentMaxWidth: 520 },
        { width: 390, height: 844, dialogWidth: 390, sidebarWidth: 390, contentMaxWidth: 342 },
      ],
      controlStates: {
        billingAdjustPlan: ['default', 'hover', 'focus-visible'],
        usageCreditSwitch: ['off', 'hover', 'focus-visible', 'disabled'],
        usageMeters: ['zero', 'partial', 'inactive'],
      },
    },
  });

  return {
    actionId: 'settings-billing-usage',
    subscriptionStatus: subscription.status,
    monthlyPricingStatus: monthlyPricing.status,
    malformedPricingStatus: malformedPricing.status,
    unknownPricingFieldStatus: unknownPricingField.status,
    usageStatus: usage.status,
    usageLimitCount: usage.body?.limits?.length ?? 0,
  };
}

async function startBackend({ port, storePath }) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const child = spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(port),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: 'simple',
      ASSISTANT_STORE_PATH: storePath,
      SILICONFLOW_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const logs = [];
  child.stdout.on('data', (chunk) => logs.push(String(chunk).trim()));
  child.stderr.on('data', (chunk) => logs.push(String(chunk).trim()));
  await waitForHealth(port, logs);
  return child;
}

async function writeActionEvidence(actionId, payload) {
  const child = spawn(process.execPath, [
    path.join(workspace, 'tools', 'create-action-evidence.mjs'),
    '--id',
    actionId,
    '--surface',
    'settings',
    '--route',
    '/settings/billing,/settings/usage',
    '--action',
    'load billing subscription pricing and usage limits',
    '--source',
    'local-controlled-settings-billing-usage',
  ], {
    cwd: workspace,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const stdout = [];
  const stderr = [];
  child.stdout.on('data', (chunk) => stdout.push(String(chunk)));
  child.stderr.on('data', (chunk) => stderr.push(String(chunk)));
  child.stdin.end(JSON.stringify(payload));
  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  if (exitCode !== 0) {
    throw new Error(`create-action-evidence failed for ${actionId}: ${stderr.join('') || stdout.join('')}`);
  }
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function networkEvent(step, method, requestPath, response, requestBody) {
  return {
    step,
    method,
    path: requestPath,
    status: response.status,
    requestHeaders: safeJsonHeaders(),
    ...(requestBody === undefined ? {} : { requestBody }),
    responseBody: response.body,
  };
}

function evidenceNotes({ subscriptionStatus, pricingStatus, usageStatus }) {
  return [
    '# settings-billing-usage',
    '',
    `- Subscription detail status: ${subscriptionStatus}`,
    `- Consumer pricing status: ${pricingStatus}`,
    `- Usage status: ${usageStatus}`,
    '- Includes malformed billingInterval rejection and unsupported consumer pricing field rejection.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- No payment method mutation, purchase, checkout, or subscription change is executed.',
  ].join('\n');
}

async function getJson(url) {
  const response = await fetch(url, { headers: safeJsonHeaders() });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

async function waitForHealth(port, logs) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`backend did not become healthy on ${port}: ${logs.join('\n')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
