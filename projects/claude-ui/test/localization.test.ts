import { describe, expect, it } from 'vitest';
import { defaultAssistantUiText, resolveAssistantUiText } from '../src/localization';

describe('assistant UI localization resolver', () => {
  it('preserves default English labels without host overrides', () => {
    const text = resolveAssistantUiText();

    expect(text.composer.textareaLabel).toBe('Write your prompt to Claude');
    expect(text.workspace.statusRetry).toBe('Retry');
    expect(text.message.downloadItem('report.pdf')).toBe('Download report.pdf');
  });

  it('merges host overrides without replacing unrelated label groups', () => {
    const text = resolveAssistantUiText({
      dir: 'rtl',
      locale: 'ar',
      labels: {
        composer: {
          placeholder: 'Ask in Arabic',
          textareaLabel: 'Prompt input',
        },
        workspace: {
          openSidebar: 'Open navigation',
          statusRetry: 'Try again',
        },
      },
    });

    expect(text.dir).toBe('rtl');
    expect(text.locale).toBe('ar');
    expect(text.composer.placeholder).toBe('Ask in Arabic');
    expect(text.composer.textareaLabel).toBe('Prompt input');
    expect(text.workspace.openSidebar).toBe('Open navigation');
    expect(text.workspace.statusRetry).toBe('Try again');
    expect(text.message.copy).toBe(defaultAssistantUiText.message.copy);
  });

  it('uses host date and byte formatters for generated labels', () => {
    const text = resolveAssistantUiText({
      formatBytes: (value) => `${value} bytes localized`,
      formatDate: (value) => `date:${value ?? 'none'}`,
    });

    expect(text.formatBytes(42)).toBe('42 bytes localized');
    expect(text.sharedChat.sharedAt(text.formatDate('2026-06-28'))).toBe('Shared date:2026-06-28');
  });

  it('uses host translation hooks for dynamic fallback strings', () => {
    const text = resolveAssistantUiText({
      translate: (key, fallback) => `${key}:${fallback}`,
    });

    expect(text.translate('settings.general.heading', 'General')).toBe('settings.general.heading:General');
  });

  it('uses translate for long-tail workspace copy while typed workspace labels win', () => {
    const seenValues: Array<Record<string, string | number> | undefined> = [];
    const text = resolveAssistantUiText({
      labels: {
        workspace: {
          statusRetry: 'Try again',
        },
      },
      translate: (key, fallback, values) => {
        seenValues.push(values);
        if (key === 'workspace.allChats') return 'All localized chats';
        if (key === 'workspace.removeAttachment') return `Remove localized ${values?.name}`;
        if (key === 'workspace.statusRetry') return 'Translated retry';
        return fallback;
      },
    });

    expect(text.workspace.allChats).toBe('All localized chats');
    expect(text.workspace.removeAttachment('brief.pdf')).toBe('Remove localized brief.pdf');
    expect(text.workspace.statusRetry).toBe('Try again');
    expect(seenValues).toContainEqual({ name: 'brief.pdf' });
  });

  it('ignores undefined partial overrides instead of erasing defaults', () => {
    const text = resolveAssistantUiText({
      labels: {
        composer: {
          placeholder: undefined,
        },
        message: {
          copy: undefined,
        },
      },
    });

    expect(text.composer.placeholder).toBe(defaultAssistantUiText.composer.placeholder);
    expect(text.message.copy).toBe(defaultAssistantUiText.message.copy);
  });

  it('recomputes name-sensitive default labels when host names change', () => {
    const text = resolveAssistantUiText({
      assistantName: 'Maya',
      productName: 'Maya',
      providerName: 'Maya Labs',
    });

    expect(text.auth.brandLabel).toBe('Maya');
    expect(text.composer.placeholder).toBe('Write your prompt to Maya');
    expect(text.message.providerInterrupted).toBe('Maya Labs interrupted');
    expect(text.workspace.composerDisclaimer).toBe('Maya is AI and can make mistakes. Please double-check responses.');
  });
});
