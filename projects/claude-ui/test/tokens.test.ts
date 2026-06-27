import { describe, expect, it } from 'vitest';
import { tokenManifest, tokenMetadata, tokens } from '../src/tokens';

describe('assistant UI tokens', () => {
  it('publishes a non-empty token manifest with stable semantic CSS variable names', () => {
    expect(tokenManifest.length).toBeGreaterThan(40);

    const keys = new Set<string>();
    for (const entry of tokenManifest) {
      expect(entry.name).toMatch(/^--aui-[a-z0-9-]+$/);
      expect(entry.selector).toContain('.aui-root');
      expect(entry.description).toContain('token');
      expect(entry.fallback).not.toHaveLength(0);
      expect(entry.value).not.toHaveLength(0);
      expect(['color', 'font', 'radius', 'shadow', 'sidebar']).toContain(entry.category);
      expect(['public', 'internal']).toContain(entry.visibility);

      const key = `${entry.selector}:${entry.theme}:${entry.name}`;
      expect(keys.has(key)).toBe(false);
      keys.add(key);
    }
  });

  it('keeps public root tokens represented in the manifest and metadata', () => {
    const manifestNames = new Set(tokenManifest.map((entry) => entry.name));

    expect(manifestNames).toContain('--aui-color-canvas');
    expect(manifestNames).toContain('--aui-color-accent');
    expect(manifestNames).toContain('--aui-font-sans');
    expect(manifestNames).toContain('--aui-radius-sm');
    expect(manifestNames).toContain('--aui-shadow-panel');
    expect(manifestNames).toContain('--aui-sidebar-bg');

    expect(tokens.theme.light.color.canvas).toBe(tokens.color.canvas);
    expect((tokenMetadata as { color: { canvas: { public: boolean; fallback: string } } }).color.canvas).toMatchObject({
      fallback: tokens.color.canvas,
      public: true,
    });
  });

  it('marks nested raw theme tokens as internal while exposing theme overrides through semantic variables', () => {
    const internalThemeEntry = tokenManifest.find((entry) => entry.path.join('.') === 'color.border' && entry.theme === 'dark');
    const highContrastEntry = tokenManifest.find((entry) => entry.theme === 'high-contrast-dark' && entry.name === '--aui-color-border');

    expect(internalThemeEntry).toMatchObject({
      name: '--aui-color-border',
      public: true,
      visibility: 'public',
    });
    expect(highContrastEntry).toMatchObject({
      selector: '.aui-root[data-high-contrast-dark="true"][data-resolved-theme="dark"]',
      theme: 'high-contrast-dark',
    });
  });
});
