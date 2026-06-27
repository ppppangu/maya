import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { verifyPublicTokenContract } from '../../../tools/verify-ui-token-contract.mjs';
import { tokenManifest, tokenMetadata, tokens } from '../src/tokens';

describe('assistant UI tokens', () => {
  it('publishes a non-empty token manifest with stable semantic CSS variable names', () => {
    expect(tokenManifest.length).toBeGreaterThan(40);

    const keys = new Set<string>();
    for (const entry of tokenManifest) {
      expect(entry.name).toMatch(/^--aui-[a-z0-9-]+$/);
      expect(entry.cssVar).toBe(entry.name);
      expect(entry.selector).toContain('.aui-root');
      expect(entry.cssProperties).toContain(entry.cssProperty);
      expect(entry.description.length).toBeGreaterThan(20);
      expect(entry.doNotUseFor.length).toBeGreaterThan(16);
      expect(entry.fallback).not.toHaveLength(0);
      expect(entry.guidanceSource).toBe('explicit');
      expect(entry.introducedIn).toMatch(/^\d+\.\d+\.\d+/);
      expect(entry.role.length).toBeGreaterThan(8);
      expect(entry.usage.length).toBeGreaterThan(16);
      expect(entry.value).not.toHaveLength(0);
      expect(['color', 'font', 'radius', 'shadow', 'sidebar']).toContain(entry.category);
      expect(['patch', 'minor', 'major']).toContain(entry.changeLevel);
      expect(['semantic', 'component', 'theme']).toContain(entry.layer);
      expect(['stable', 'internal', 'deprecated']).toContain(entry.status);
      expect(['none', 'appearance', 'colorTheme', 'contrast']).toContain(entry.themeAxis);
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

    expect(tokens.sidebar.bg).toBe('#f8f8f6');
    expect(tokenMetadata.color.canvas).toMatchObject({
      fallback: tokens.color.canvas,
      public: true,
      role: 'Application canvas',
    });
  });

  it('uses explicit CSS property metadata for public semantic tokens', () => {
    const metadataByName = new Map(tokenManifest.filter((entry) => entry.theme === 'light').map((entry) => [entry.name, entry]));

    expect(metadataByName.get('--aui-color-primary')).toMatchObject({
      cssProperty: 'background-color',
      cssProperties: ['background-color'],
    });
    expect(metadataByName.get('--aui-color-primary-text')).toMatchObject({
      cssProperty: 'color',
      cssProperties: ['color'],
    });
    expect(metadataByName.get('--aui-color-popover')).toMatchObject({
      cssProperty: 'background-color',
      cssProperties: ['background-color'],
    });
    expect(metadataByName.get('--aui-color-popover-text')).toMatchObject({
      cssProperty: 'color',
      cssProperties: ['color'],
    });
    expect(metadataByName.get('--aui-color-focus-ring')).toMatchObject({
      cssProperty: 'box-shadow',
      cssProperties: ['box-shadow', 'outline-color'],
    });
  });

  it('represents theme overrides through manifest entries without exporting raw theme objects', () => {
    const darkThemeEntry = tokenManifest.find((entry) => entry.path.join('.') === 'color.border' && entry.theme === 'dark');
    const highContrastEntry = tokenManifest.find((entry) => entry.theme === 'high-contrast-dark' && entry.name === '--aui-color-border');

    expect('theme' in tokens).toBe(false);
    expect('colorTheme' in tokens).toBe(false);
    expect('highContrastDark' in tokens).toBe(false);
    expect(darkThemeEntry).toMatchObject({
      name: '--aui-color-border',
      public: true,
      status: 'stable',
      themeAxis: 'appearance',
      visibility: 'public',
    });
    expect(highContrastEntry).toMatchObject({
      theme: 'high-contrast-dark',
      themeAxis: 'contrast',
    });
    expect(highContrastEntry?.selector).toContain('[data-high-contrast-dark="true"][data-theme="dark"]');
    expect(highContrastEntry?.selector).toContain('[data-theme="system"][data-resolved-theme="dark"]');
  });

  it('matches the checked-in public token ABI contract', async () => {
    const contractUrl = new URL('../token-contract/public-token-contract.json', import.meta.url);
    const contract = JSON.parse(await readFile(contractUrl, 'utf8'));
    const report = verifyPublicTokenContract({ contract, manifest: tokenManifest });

    expect(report.ok).toBe(true);
    expect(report.publicTokenCount).toBe(contract.publicTokenCount);
    expect(report.hash).toBe(contract.hash);
  });
});
