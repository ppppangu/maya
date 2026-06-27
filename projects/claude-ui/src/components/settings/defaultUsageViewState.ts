import type { SettingsUsageLimitMeter } from './SettingsUsageMeter';

export const defaultUsageViewState = {
  plan: 'Max (20x)',
  currentSession: {
    label: 'Current session',
    detail: 'Resets in 2 hr 14 min',
    percent: 7,
    usedLabel: '7% used',
  },
  weeklyLimits: {
    helpLabel: 'Learn more about usage limits',
    helpHref: 'https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits',
    lastUpdatedLabel: 'Last updated: less than a minute ago',
    meters: [
      { label: 'All models', detail: 'Resets Wed 1:00 PM', percent: 6, usedLabel: '6% used' },
      { label: 'Sonnet only', detail: "You haven't used Sonnet yet", percent: 0, usedLabel: '0% used' },
    ],
  },
  credits: {
    title: 'Usage credits',
    description: 'Turn on usage credits to keep using Claude if you hit a limit.',
    helpLabel: 'Learn more',
    helpHref: 'https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans',
    enabled: false,
  },
} satisfies {
  plan: string;
  currentSession: SettingsUsageLimitMeter;
  weeklyLimits: {
    helpLabel: string;
    helpHref: string;
    lastUpdatedLabel: string;
    meters: SettingsUsageLimitMeter[];
  };
  credits: {
    title: string;
    description: string;
    helpLabel: string;
    helpHref: string;
    enabled: boolean;
  };
};
