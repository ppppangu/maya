import type { CSSProperties } from 'react';
import { assistantUiAvatarThemeValues } from '../../tokens/internalAvatar';

const { darkText, lightText } = assistantUiAvatarThemeValues;

export function avatarColorStyle(avatarColor: string, options: { useThemeColor?: boolean } = {}): CSSProperties | undefined {
  if (options.useThemeColor) return undefined;

  const background = avatarColor.trim();
  if (!background) return undefined;

  const style: CSSProperties = {
    backgroundColor: background,
    color: readableTextColor(background),
  };
  return style;
}

function readableTextColor(background: string) {
  const rgb = parseHexColor(background);
  if (!rgb) return lightText;

  return contrastRatio(rgb, hexToRgb(lightText)) >= contrastRatio(rgb, hexToRgb(darkText)) ? lightText : darkText;
}

function contrastRatio(foreground: Rgb, background: Rgb) {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

type Rgb = { r: number; g: number; b: number };

function parseHexColor(value: string): Rgb | null {
  const normalized = value.trim().replace(/^#/, '');
  if (!/^[\da-f]{3}(?:[\da-f]{3})?$/i.test(normalized)) return null;

  const hex =
    normalized.length === 3
      ? normalized.split('').map((part) => part + part).join('')
      : normalized;
  return hexToRgb(`#${hex}`);
}

function hexToRgb(hex: string): Rgb {
  const normalized = hex.replace(/^#/, '');
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function relativeLuminance({ r, g, b }: Rgb) {
  const [red, green, blue] = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
