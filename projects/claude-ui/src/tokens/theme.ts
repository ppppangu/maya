const font = {
  sans: '"Anthropic Sans", system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  display: 'Georgia, "Times New Roman", serif',
  anthropicons: '"Anthropicons-Variable"',
};

const radius = {
  sm: '8px',
  md: '12px',
  lg: '24px',
  pill: '999px',
};

const light = {
  color: {
    canvas: '#f8f8f6',
    surface: '#fffdfa',
    panel: '#fbfaf7',
    panelSubtle: '#f2f1ea',
    ink: '#121212',
    inkStrong: '#0b0b0b',
    muted: '#6d6a60',
    mutedStrong: '#4d4942',
    border: 'rgba(31, 31, 30, 0.12)',
    borderStrong: 'rgba(31, 31, 30, 0.22)',
    dividerSubtle: 'rgba(31, 31, 30, 0.1)',
    hover: '#efeeeb',
    active: '#efeeeb',
    overlayBorder: 'rgba(31, 31, 30, 0.3)',
    popover: '#fff',
    popoverText: '#35332f',
    popoverMuted: '#6d6a60',
    popoverPlaceholder: '#6d6a60',
    popoverHover: '#f0eee7',
    popoverActive: '#dfddd4',
    focus: '#8b5a2b',
    focusRing: 'rgba(139, 90, 43, 0.52)',
    primary: '#141413',
    primaryText: '#fffdfa',
    danger: '#9b2f25',
    success: '#3f5d2e',
    successSubtle: '#e7f0df',
    accent: '#d76f4e',
    accentText: '#fffdfa',
    link: '#9b3f27',
    codeBg: '#2f2d29',
    codeHeaderBg: '#25231f',
    codeText: '#f6f0df',
    codeMuted: '#ddd8ca',
    codeDivider: 'rgba(255, 253, 250, 0.08)',
    codeHover: 'rgba(255, 253, 250, 0.1)',
  },
  sidebar: {
    bg: '#f8f8f6',
    border: 'rgba(31, 31, 30, 0.15)',
    controlBorder: 'rgba(11, 11, 11, 0.1)',
    text: '#373734',
    control: '#52514e',
    muted: '#6d6a60',
    hover: '#efeeeb',
    active: '#efeeeb',
  },
  shadow: {
    panel: '0 22px 70px rgba(31, 31, 30, 0.10)',
    popover: '0 0 0 1px rgba(11, 11, 11, 0.1), 0 8px 24px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.08)',
    popoverSoft: '0 14px 34px rgba(31, 31, 30, 0.16)',
    modal: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    status: '0 8px 26px rgba(31, 31, 30, 0.1)',
    soft: '0 10px 32px rgba(31, 31, 30, 0.08)',
  },
};

const dark: typeof light = {
  color: {
    canvas: '#171614',
    surface: '#211f1c',
    panel: '#24221e',
    panelSubtle: '#2d2a25',
    ink: '#f4efe4',
    inkStrong: '#fffdfa',
    muted: '#b9b1a3',
    mutedStrong: '#d7d0c2',
    border: 'rgba(255, 253, 250, 0.12)',
    borderStrong: 'rgba(255, 253, 250, 0.24)',
    dividerSubtle: 'rgba(255, 253, 250, 0.1)',
    hover: '#302d28',
    active: '#38342e',
    overlayBorder: 'rgba(255, 253, 250, 0.26)',
    popover: '#211f1c',
    popoverText: '#f4efe4',
    popoverMuted: '#b9b1a3',
    popoverPlaceholder: '#9f9688',
    popoverHover: '#302d28',
    popoverActive: '#38342e',
    focus: '#d99a65',
    focusRing: 'rgba(217, 154, 101, 0.62)',
    primary: '#f4efe4',
    primaryText: '#171614',
    danger: '#ff9b83',
    success: '#9fd784',
    successSubtle: '#24341d',
    accent: '#e08a64',
    accentText: '#171614',
    link: '#ffb18d',
    codeBg: '#2f2d29',
    codeHeaderBg: '#25231f',
    codeText: '#f6f0df',
    codeMuted: '#ddd8ca',
    codeDivider: 'rgba(255, 253, 250, 0.08)',
    codeHover: 'rgba(255, 253, 250, 0.1)',
  },
  sidebar: {
    bg: '#171614',
    border: 'rgba(255, 253, 250, 0.12)',
    controlBorder: 'rgba(255, 253, 250, 0.12)',
    text: '#f4efe4',
    control: '#d7d0c2',
    muted: '#b9b1a3',
    hover: '#302d28',
    active: '#38342e',
  },
  shadow: {
    panel: '0 22px 70px rgba(0, 0, 0, 0.36)',
    popover: '0 0 0 1px rgba(255, 253, 250, 0.12), 0 12px 30px rgba(0, 0, 0, 0.36)',
    popoverSoft: '0 16px 38px rgba(0, 0, 0, 0.36)',
    modal: '0 25px 50px -12px rgba(0, 0, 0, 0.58)',
    status: '0 8px 26px rgba(0, 0, 0, 0.32)',
    soft: '0 10px 32px rgba(0, 0, 0, 0.28)',
  },
};

const colorTheme = {
  buttery: {
    accent: light.color.accent,
    accentText: light.color.primaryText,
  },
  light: {
    accent: '#4f6f8f',
    accentText: '#fffdfa',
  },
  dark: {
    accent: dark.color.accent,
    accentText: dark.color.primaryText,
  },
};

const highContrastDark = {
  color: {
    border: 'rgba(255, 253, 250, 0.26)',
    borderStrong: 'rgba(255, 253, 250, 0.42)',
    focusRing: 'rgba(248, 211, 175, 0.78)',
    hover: '#39342d',
    active: '#433d35',
    popoverMuted: '#ded7c9',
    popoverPlaceholder: '#ded7c9',
    popoverHover: '#39342d',
    popoverActive: '#433d35',
    muted: '#ded7c9',
    mutedStrong: '#fff5e8',
  },
  sidebar: {
    border: 'rgba(255, 253, 250, 0.28)',
    controlBorder: 'rgba(255, 253, 250, 0.28)',
    text: '#fff8ee',
    control: '#fff5e8',
    muted: '#ded7c9',
    hover: '#39342d',
    active: '#433d35',
  },
};

export const tokens = {
  color: light.color,
  colorTheme,
  font,
  highContrastDark,
  radius,
  shadow: light.shadow,
  theme: {
    light,
    dark,
  },
} as const;

export type AssistantUiTokens = typeof tokens;
export type AssistantUiTokenCategory = 'color' | 'font' | 'radius' | 'shadow' | 'sidebar';
export type AssistantUiTokenVisibility = 'public' | 'internal';
export interface AssistantUiTokenMetadata {
  category: AssistantUiTokenCategory;
  description: string;
  fallback: string;
  public: boolean;
  visibility: AssistantUiTokenVisibility;
}
export interface AssistantUiTokenManifestEntry extends AssistantUiTokenMetadata {
  name: `--aui-${string}`;
  path: string[];
  selector: string;
  theme: string;
  value: string;
}

const rootTokenGroups = {
  color: light.color,
  font,
  radius,
  shadow: light.shadow,
  sidebar: light.sidebar,
} as const;

export const tokenMetadata = createTokenMetadata({
  ...rootTokenGroups,
  colorTheme,
  highContrastDark,
  theme: {
    light,
    dark,
  },
});

export const tokenManifest: AssistantUiTokenManifestEntry[] = [
  ...createManifestEntries('.aui-root', 'light', rootTokenGroups),
  ...createManifestEntries('.aui-root[data-theme="dark"], .aui-root[data-theme="system"][data-resolved-theme="dark"]', 'dark', {
    color: dark.color,
    font,
    radius,
    shadow: dark.shadow,
    sidebar: dark.sidebar,
  }),
  ...Object.entries(colorTheme).flatMap(([themeName, themeTokens]) =>
    createManifestEntries(`.aui-root[data-color-theme="${themeName}"]`, `color:${themeName}`, { color: themeTokens }),
  ),
  ...createManifestEntries('.aui-root[data-high-contrast-dark="true"][data-resolved-theme="dark"]', 'high-contrast-dark', highContrastDark),
];

function createTokenMetadata(value: unknown, path: string[] = []): unknown {
  if (!isRecord(value)) {
    return tokenMetadataFor(path, String(value));
  }

  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, createTokenMetadata(child, [...path, key])]));
}

function createManifestEntries(selector: string, theme: string, value: unknown, path: string[] = []): AssistantUiTokenManifestEntry[] {
  if (!isRecord(value)) {
    const metadata = tokenMetadataFor(path, String(value));
    return [
      {
        ...metadata,
        name: tokenCssVariableName(path),
        path,
        selector,
        theme,
        value: String(value),
      },
    ];
  }

  return Object.entries(value).flatMap(([key, child]) => createManifestEntries(selector, theme, child, [...path, key]));
}

function tokenMetadataFor(path: string[], fallback: string): AssistantUiTokenMetadata {
  const category = tokenCategoryFor(path);
  const publicToken = !path.includes('theme');
  return {
    category,
    description: `${path.join('.')} ${category} token`,
    fallback,
    public: publicToken,
    visibility: publicToken ? 'public' : 'internal',
  };
}

function tokenCategoryFor(path: string[]): AssistantUiTokenCategory {
  if (path.includes('font')) return 'font';
  if (path.includes('radius')) return 'radius';
  if (path.includes('shadow')) return 'shadow';
  if (path.includes('sidebar')) return 'sidebar';
  return 'color';
}

function tokenCssVariableName(path: string[]): `--aui-${string}` {
  return `--aui-${path.map(kebabCase).join('-')}`;
}

function kebabCase(value: string) {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^-/, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
