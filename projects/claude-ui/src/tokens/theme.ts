const font = {
  sans: 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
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
    accentText: '#171614',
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

export const assistantUiColorThemes = ['buttery', 'light', 'dark'] as const;
export type AssistantUiColorTheme = (typeof assistantUiColorThemes)[number];

const colorTheme: Record<AssistantUiColorTheme, { accent: string; accentText: string }> = {
  buttery: {
    accent: light.color.accent,
    accentText: light.color.accentText,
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
  font,
  radius,
  sidebar: light.sidebar,
  shadow: light.shadow,
} as const;

export type AssistantUiTokens = typeof tokens;
export type AssistantUiTokenCategory = 'color' | 'font' | 'radius' | 'shadow' | 'sidebar';
export type AssistantUiTokenVisibility = 'public' | 'internal';
type TokenMetadataTree<Value> = Value extends string
  ? AssistantUiTokenMetadata
  : { readonly [Key in keyof Value]: TokenMetadataTree<Value[Key]> };
export interface AssistantUiTokenMetadata {
  category: AssistantUiTokenCategory;
  changeLevel: 'patch' | 'minor' | 'major';
  cssProperties: string[];
  cssProperty: string;
  cssVar: `--aui-${string}`;
  deprecatedReason?: string;
  description: string;
  doNotUseFor: string;
  fallback: string;
  guidanceSource: 'explicit' | 'generated';
  introducedIn: string;
  layer: 'semantic' | 'component' | 'theme';
  owner: 'assistant-ui';
  public: boolean;
  role: string;
  replacement?: `--aui-${string}`;
  status: 'stable' | 'internal' | 'deprecated';
  themeAxis: 'none' | 'appearance' | 'colorTheme' | 'contrast';
  usage: string;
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

function createTokenMetadata<Value>(value: Value, path: string[] = []): TokenMetadataTree<Value> {
  if (!isRecord(value)) {
    return tokenMetadataFor(path, String(value)) as TokenMetadataTree<Value>;
  }

  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, createTokenMetadata(child, [...path, key])])) as TokenMetadataTree<Value>;
}

function createManifestEntries(selector: string, theme: string, value: unknown, path: string[] = []): AssistantUiTokenManifestEntry[] {
  if (!isRecord(value)) {
    const metadata = tokenMetadataFor(path, String(value));
    return [
      {
        ...metadata,
        themeAxis: themeAxisForManifestTheme(theme, metadata.themeAxis),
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
  const cssVar = tokenCssVariableName(path);
  const publicToken = isPublicSemanticPath(path);
  const cssProperties = cssPropertiesFor(path, category);
  const guidance = tokenGuidanceFor(cssVar, path, category);
  return {
    category,
    changeLevel: tokenChangeLevelFor(cssVar, publicToken),
    cssProperties,
    cssProperty: cssProperties[0] ?? 'color',
    cssVar,
    description: guidance.description,
    doNotUseFor: guidance.doNotUseFor,
    fallback,
    guidanceSource: guidance.source,
    introducedIn: '0.1.0',
    layer: tokenLayerFor(path, publicToken),
    owner: 'assistant-ui',
    public: publicToken,
    role: guidance.role,
    status: publicToken ? 'stable' : 'internal',
    themeAxis: themeAxisForPath(path),
    usage: guidance.usage,
    visibility: publicToken ? 'public' : 'internal',
  };
}

function tokenChangeLevelFor(cssVar: `--aui-${string}`, publicToken: boolean): AssistantUiTokenMetadata['changeLevel'] {
  if (!publicToken) return 'patch';
  return publicTokenPatchChangeAllowlist.has(cssVar) ? 'patch' : 'minor';
}

function tokenCategoryFor(path: string[]): AssistantUiTokenCategory {
  if (path[0] === 'sidebar' || path.includes('sidebar')) return 'sidebar';
  if (path[0] === 'font' || path.includes('font')) return 'font';
  if (path[0] === 'radius' || path.includes('radius')) return 'radius';
  if (path[0] === 'shadow' || path.includes('shadow')) return 'shadow';
  return 'color';
}

function isPublicSemanticPath(path: string[]) {
  return publicTokenPathAllowlist.has(path.join('.'));
}

function tokenLayerFor(path: string[], publicToken: boolean): AssistantUiTokenMetadata['layer'] {
  if (!publicToken) return 'theme';
  if (path[0] === 'sidebar') return 'component';
  return 'semantic';
}

function themeAxisForPath(path: string[]): AssistantUiTokenMetadata['themeAxis'] {
  return 'none';
}

function themeAxisForManifestTheme(theme: string, fallback: AssistantUiTokenMetadata['themeAxis']) {
  if (theme === 'dark') return 'appearance';
  if (theme.startsWith('color:')) return 'colorTheme';
  if (theme === 'high-contrast-dark') return 'contrast';
  return fallback;
}

function cssPropertyFor(path: string[], category: AssistantUiTokenCategory) {
  return cssPropertiesFor(path, category)[0] ?? 'color';
}

const explicitCssProperties: Partial<Record<`--aui-${string}`, readonly string[]>> = {
  '--aui-color-active': ['background-color'],
  '--aui-color-accent': ['background-color', 'color', 'border-color', 'fill', 'stroke'],
  '--aui-color-accent-text': ['color'],
  '--aui-color-border': ['border-color', 'stroke'],
  '--aui-color-border-strong': ['border-color', 'stroke'],
  '--aui-color-canvas': ['background-color'],
  '--aui-color-code-bg': ['background-color'],
  '--aui-color-code-divider': ['border-color'],
  '--aui-color-code-header-bg': ['background-color'],
  '--aui-color-code-hover': ['background-color'],
  '--aui-color-code-muted': ['color'],
  '--aui-color-code-text': ['color'],
  '--aui-color-danger': ['color', 'border-color', 'background-color'],
  '--aui-color-divider-subtle': ['border-color'],
  '--aui-color-focus': ['outline-color', 'border-color'],
  '--aui-color-focus-ring': ['box-shadow', 'outline-color'],
  '--aui-color-hover': ['background-color'],
  '--aui-color-ink': ['color', 'fill'],
  '--aui-color-ink-strong': ['color'],
  '--aui-color-link': ['color'],
  '--aui-color-muted': ['color', 'fill', 'stroke'],
  '--aui-color-muted-strong': ['color'],
  '--aui-color-overlay-border': ['border-color'],
  '--aui-color-panel': ['background-color', 'fill'],
  '--aui-color-panel-subtle': ['background-color'],
  '--aui-color-popover': ['background-color'],
  '--aui-color-popover-active': ['background-color'],
  '--aui-color-popover-hover': ['background-color'],
  '--aui-color-popover-muted': ['color'],
  '--aui-color-popover-placeholder': ['color'],
  '--aui-color-popover-text': ['color'],
  '--aui-color-primary': ['background-color'],
  '--aui-color-primary-text': ['color'],
  '--aui-color-success': ['color'],
  '--aui-color-success-subtle': ['background-color'],
  '--aui-color-surface': ['background-color', 'fill'],
  '--aui-sidebar-control': ['color'],
};

const publicTokenPatchChangeAllowlist = new Set<`--aui-${string}`>([
  '--aui-color-accent-text',
  '--aui-font-sans',
]);

function cssPropertiesFor(path: string[], category: AssistantUiTokenCategory) {
  const explicit = explicitCssProperties[tokenCssVariableName(path)];
  if (explicit) return [...explicit];
  if (category === 'font') return ['font-family'];
  if (category === 'radius') return ['border-radius'];
  if (category === 'shadow') return ['box-shadow'];
  if (category === 'sidebar') {
    const last = path.at(-1)?.toLowerCase();
    if (last === 'bg' || last === 'control' || last === 'hover' || last === 'active') return ['background-color'];
    if (last?.includes('border')) return ['border-color'];
    return ['color'];
  }
  const last = path.at(-1)?.toLowerCase() ?? '';
  if (last.includes('ring')) return ['box-shadow', 'outline-color'];
  if (last.includes('focus')) return ['outline-color', 'border-color'];
  if (last.includes('border') || last.includes('divider')) return ['border-color'];
  if (last.includes('bg') || last.includes('surface') || last.includes('panel') || last.includes('canvas') || last.includes('popover') || last.includes('hover') || last.includes('active')) {
    return ['background-color'];
  }
  return ['color'];
}

function tokenGuidanceFor(
  cssVar: `--aui-${string}`,
  path: string[],
  category: AssistantUiTokenCategory,
): {
  description: string;
  doNotUseFor: string;
  role: string;
  source: AssistantUiTokenMetadata['guidanceSource'];
  usage: string;
} {
  const explicitGuidance = tokenGuidance[cssVar];
  const guidance = explicitGuidance ?? defaultTokenGuidance(path, category);
  return {
    ...guidance,
    description: `${guidance.role}. ${guidance.usage}`,
    source: explicitGuidance ? 'explicit' : 'generated',
  };
}

const tokenGuidance: Partial<Record<`--aui-${string}`, {
  doNotUseFor: string;
  role: string;
  usage: string;
}>> = {
  '--aui-color-active': {
    doNotUseFor: 'Do not use for transient hover feedback.',
    role: 'Selected or pressed persistent state',
    usage: 'Use on currently selected rows, active controls, and pressed menu items.',
  },
  '--aui-color-overlay-border': {
    doNotUseFor: 'Do not use for inline panel borders.',
    role: 'Overlay boundary',
    usage: 'Use for modal, menu, and floating layer borders that sit above the main surface.',
  },
  '--aui-color-accent': {
    doNotUseFor: 'Do not use as the default text color or every primary action.',
    role: 'Product accent',
    usage: 'Use sparingly for brand highlight, active accent, and product emphasis.',
  },
  '--aui-color-accent-text': {
    doNotUseFor: 'Do not use on neutral surfaces.',
    role: 'Text on accent surfaces',
    usage: 'Use for readable text placed directly on accent backgrounds.',
  },
  '--aui-color-border': {
    doNotUseFor: 'Do not use for decorative dividers that should visually disappear.',
    role: 'Default component boundary',
    usage: 'Use for controls, panels, and surface borders.',
  },
  '--aui-color-border-strong': {
    doNotUseFor: 'Do not use as the default border around every card.',
    role: 'Emphasized boundary',
    usage: 'Use for active, selected, or high-emphasis boundaries.',
  },
  '--aui-color-canvas': {
    doNotUseFor: 'Do not use for raised panels, menus, or buttons.',
    role: 'Application canvas',
    usage: 'Use for the outer assistant surface behind panels and content.',
  },
  '--aui-color-danger': {
    doNotUseFor: 'Do not use for neutral warnings or selected state.',
    role: 'Destructive or error state',
    usage: 'Use for destructive actions, validation failures, and recoverable error labels.',
  },
  '--aui-color-divider-subtle': {
    doNotUseFor: 'Do not use where the divider must communicate selection.',
    role: 'Quiet separator',
    usage: 'Use for hairline separators inside panels and grouped content.',
  },
  '--aui-color-focus': {
    doNotUseFor: 'Do not use as a brand accent.',
    role: 'Keyboard focus anchor',
    usage: 'Use for focused outlines and focus-visible affordances.',
  },
  '--aui-color-focus-ring': {
    doNotUseFor: 'Do not use for decorative glow.',
    role: 'Keyboard focus ring',
    usage: 'Use for accessible focus rings that need contrast across themes.',
  },
  '--aui-color-hover': {
    doNotUseFor: 'Do not use for selected or pressed state.',
    role: 'Transient hover state',
    usage: 'Use for pointer hover feedback on interactive rows and controls.',
  },
  '--aui-color-ink': {
    doNotUseFor: 'Do not use for disabled or metadata text.',
    role: 'Default text',
    usage: 'Use for normal readable text on canvas, surface, and panel backgrounds.',
  },
  '--aui-color-ink-strong': {
    doNotUseFor: 'Do not use for dense body copy.',
    role: 'Emphasis text',
    usage: 'Use for headings, selected labels, and high-emphasis values.',
  },
  '--aui-color-link': {
    doNotUseFor: 'Do not use for non-link emphasis.',
    role: 'Inline link color',
    usage: 'Use for navigational links and external references.',
  },
  '--aui-color-code-bg': {
    doNotUseFor: 'Do not use for page or panel backgrounds.',
    role: 'Code block background',
    usage: 'Use for fenced code surfaces and syntax-rendered blocks.',
  },
  '--aui-color-code-divider': {
    doNotUseFor: 'Do not use for general panel borders.',
    role: 'Code block divider',
    usage: 'Use for separators inside code block chrome.',
  },
  '--aui-color-code-header-bg': {
    doNotUseFor: 'Do not use for generic toolbar backgrounds.',
    role: 'Code block header background',
    usage: 'Use for language labels and copy-action header regions on code blocks.',
  },
  '--aui-color-code-hover': {
    doNotUseFor: 'Do not use for selected code lines.',
    role: 'Code action hover background',
    usage: 'Use for hover feedback on code block action controls.',
  },
  '--aui-color-code-muted': {
    doNotUseFor: 'Do not use for code content.',
    role: 'Muted code chrome text',
    usage: 'Use for code metadata, language labels, and secondary code-block controls.',
  },
  '--aui-color-code-text': {
    doNotUseFor: 'Do not use for surrounding prose.',
    role: 'Code content text',
    usage: 'Use for readable monospaced content inside generated code blocks.',
  },
  '--aui-color-muted': {
    doNotUseFor: 'Do not use for critical status text.',
    role: 'Secondary text',
    usage: 'Use for metadata, helper text, and low-emphasis labels.',
  },
  '--aui-color-muted-strong': {
    doNotUseFor: 'Do not use as a replacement for primary body text.',
    role: 'Readable secondary text',
    usage: 'Use for secondary text that still needs stronger contrast.',
  },
  '--aui-color-panel': {
    doNotUseFor: 'Do not use for floating menus or modals.',
    role: 'Secondary grouped surface',
    usage: 'Use for recessed panels, grouped controls, and side regions.',
  },
  '--aui-color-panel-subtle': {
    doNotUseFor: 'Do not use for primary content cards.',
    role: 'Quiet recessed surface',
    usage: 'Use for low-emphasis fills and nested surfaces.',
  },
  '--aui-color-popover': {
    doNotUseFor: 'Do not use for page background.',
    role: 'Floating surface',
    usage: 'Use for menus, dialogs, search overlays, and transient surfaces.',
  },
  '--aui-color-popover-active': {
    doNotUseFor: 'Do not use for persistent selected rows outside floating surfaces.',
    role: 'Active item inside floating surfaces',
    usage: 'Use for selected or pressed items inside menus, dialogs, and command surfaces.',
  },
  '--aui-color-popover-hover': {
    doNotUseFor: 'Do not use for selected or pressed state.',
    role: 'Hover item inside floating surfaces',
    usage: 'Use for pointer hover feedback inside menus, dialogs, and command surfaces.',
  },
  '--aui-color-popover-muted': {
    doNotUseFor: 'Do not use for primary body text.',
    role: 'Muted floating-surface text',
    usage: 'Use for helper text, metadata, and secondary labels inside popovers.',
  },
  '--aui-color-popover-placeholder': {
    doNotUseFor: 'Do not use for readable labels or helper text.',
    role: 'Floating-surface placeholder text',
    usage: 'Use for input placeholders inside menus, search, and command surfaces.',
  },
  '--aui-color-popover-text': {
    doNotUseFor: 'Do not use for page-level text.',
    role: 'Default floating-surface text',
    usage: 'Use for readable text inside menus, dialogs, search overlays, and command surfaces.',
  },
  '--aui-color-primary': {
    doNotUseFor: 'Do not use for decorative brand accents.',
    role: 'Committed action background',
    usage: 'Use for primary buttons and committed action surfaces.',
  },
  '--aui-color-primary-text': {
    doNotUseFor: 'Do not use on neutral surfaces.',
    role: 'Text on primary surfaces',
    usage: 'Use for readable text placed on primary action backgrounds.',
  },
  '--aui-color-success': {
    doNotUseFor: 'Do not use for generic active or selected state.',
    role: 'Successful status',
    usage: 'Use for completion, connected, and success states.',
  },
  '--aui-color-success-subtle': {
    doNotUseFor: 'Do not use for destructive or warning feedback.',
    role: 'Subtle successful surface',
    usage: 'Use for quiet success backgrounds and completion callouts.',
  },
  '--aui-color-surface': {
    doNotUseFor: 'Do not use for full-page canvas.',
    role: 'Primary content surface',
    usage: 'Use for main panels, message surfaces, and content cards.',
  },
  '--aui-font-display': {
    doNotUseFor: 'Do not use for compact controls or dense tables.',
    role: 'Editorial display typeface',
    usage: 'Use for large product headings only.',
  },
  '--aui-font-sans': {
    doNotUseFor: 'Do not use for icon glyph rendering.',
    role: 'Default UI typeface',
    usage: 'Use for controls, body text, tables, and workspace chrome.',
  },
  '--aui-font-anthropicons': {
    doNotUseFor: 'Do not use for readable text.',
    role: 'Assistant icon glyph typeface',
    usage: 'Use only where packaged Anthropicons glyphs are intentionally rendered.',
  },
  '--aui-radius-lg': {
    doNotUseFor: 'Do not use for compact buttons or dense list rows.',
    role: 'Large surface radius',
    usage: 'Use for large modal/auth surfaces where the design calls for a softer edge.',
  },
  '--aui-radius-md': {
    doNotUseFor: 'Do not use for dense repeated rows.',
    role: 'Medium panel radius',
    usage: 'Use for medium panels and grouped interactive surfaces.',
  },
  '--aui-radius-pill': {
    doNotUseFor: 'Do not use for rectangular cards.',
    role: 'Pill control radius',
    usage: 'Use for chips, badges, and pill-shaped controls.',
  },
  '--aui-radius-sm': {
    doNotUseFor: 'Do not use for large brand surfaces that require a softer radius.',
    role: 'Default component radius',
    usage: 'Use for controls, cards, menus, and repeated component surfaces.',
  },
  '--aui-shadow-modal': {
    doNotUseFor: 'Do not use for inline cards.',
    role: 'Modal elevation',
    usage: 'Use for modal dialogs and blocking overlays.',
  },
  '--aui-shadow-panel': {
    doNotUseFor: 'Do not use for transient menus.',
    role: 'Panel elevation',
    usage: 'Use for major elevated surfaces.',
  },
  '--aui-shadow-popover': {
    doNotUseFor: 'Do not use for persistent page sections.',
    role: 'Popover elevation',
    usage: 'Use for menus and floating popovers.',
  },
  '--aui-shadow-popover-soft': {
    doNotUseFor: 'Do not use for blocking dialogs.',
    role: 'Soft popover elevation',
    usage: 'Use for lightweight floating menus and subtle command surfaces.',
  },
  '--aui-shadow-soft': {
    doNotUseFor: 'Do not use to signal modal depth.',
    role: 'Soft surface elevation',
    usage: 'Use for gentle elevation on non-blocking panels and controls.',
  },
  '--aui-shadow-status': {
    doNotUseFor: 'Do not use for large modal surfaces.',
    role: 'Status callout elevation',
    usage: 'Use for compact receipts, alerts, and status callouts.',
  },
  '--aui-sidebar-active': {
    doNotUseFor: 'Do not use outside navigation and sidebar chrome.',
    role: 'Sidebar active item background',
    usage: 'Use for the selected navigation row inside the assistant sidebar.',
  },
  '--aui-sidebar-bg': {
    doNotUseFor: 'Do not use for main content surfaces.',
    role: 'Sidebar background',
    usage: 'Use for the navigation rail and sidebar backing surface.',
  },
  '--aui-sidebar-border': {
    doNotUseFor: 'Do not use for generic component borders.',
    role: 'Sidebar boundary',
    usage: 'Use for the edge between navigation chrome and workspace content.',
  },
  '--aui-sidebar-control': {
    doNotUseFor: 'Do not use for control backgrounds or primary actions outside the sidebar.',
    role: 'Sidebar control foreground',
    usage: 'Use for text and icons inside sidebar-local buttons, search fields, and compact controls.',
  },
  '--aui-sidebar-control-border': {
    doNotUseFor: 'Do not use for main surface borders.',
    role: 'Sidebar control boundary',
    usage: 'Use for borders on sidebar-local buttons, search fields, and compact controls.',
  },
  '--aui-sidebar-hover': {
    doNotUseFor: 'Do not use for persistent selected state.',
    role: 'Sidebar hover background',
    usage: 'Use for pointer hover feedback inside navigation and sidebar chrome.',
  },
  '--aui-sidebar-muted': {
    doNotUseFor: 'Do not use for main body text.',
    role: 'Sidebar muted text',
    usage: 'Use for sidebar metadata, counters, helper labels, and secondary navigation text.',
  },
  '--aui-sidebar-text': {
    doNotUseFor: 'Do not use for workspace body text.',
    role: 'Sidebar primary text',
    usage: 'Use for readable labels inside navigation and sidebar chrome.',
  },
};

const publicTokenPathAllowlist = new Set([
  'color.canvas',
  'color.surface',
  'color.panel',
  'color.panelSubtle',
  'color.ink',
  'color.inkStrong',
  'color.muted',
  'color.mutedStrong',
  'color.border',
  'color.borderStrong',
  'color.dividerSubtle',
  'color.hover',
  'color.active',
  'color.overlayBorder',
  'color.popover',
  'color.popoverText',
  'color.popoverMuted',
  'color.popoverPlaceholder',
  'color.popoverHover',
  'color.popoverActive',
  'color.focus',
  'color.focusRing',
  'color.primary',
  'color.primaryText',
  'color.danger',
  'color.success',
  'color.successSubtle',
  'color.accent',
  'color.accentText',
  'color.link',
  'color.codeBg',
  'color.codeHeaderBg',
  'color.codeText',
  'color.codeMuted',
  'color.codeDivider',
  'color.codeHover',
  'font.sans',
  'font.display',
  'font.anthropicons',
  'radius.sm',
  'radius.md',
  'radius.lg',
  'radius.pill',
  'shadow.panel',
  'shadow.popover',
  'shadow.popoverSoft',
  'shadow.modal',
  'shadow.status',
  'shadow.soft',
  'sidebar.bg',
  'sidebar.border',
  'sidebar.controlBorder',
  'sidebar.text',
  'sidebar.control',
  'sidebar.muted',
  'sidebar.hover',
  'sidebar.active',
]);

export const tokenMetadata = createTokenMetadata({
  ...rootTokenGroups,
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
  ...createManifestEntries(
    '.aui-root[data-high-contrast-dark="true"][data-theme="dark"], .aui-root[data-high-contrast-dark="true"][data-theme="system"][data-resolved-theme="dark"]',
    'high-contrast-dark',
    highContrastDark,
  ),
];

function defaultTokenGuidance(path: string[], category: AssistantUiTokenCategory) {
  const label = path.map(humanizeTokenSegment).join(' ');
  if (category === 'sidebar') {
    return {
      doNotUseFor: 'Do not use outside navigation and sidebar chrome.',
      role: `Sidebar ${label}`,
      usage: 'Use inside navigation rail and sidebar-specific surfaces.',
    };
  }

  if (category === 'shadow') {
    return {
      doNotUseFor: 'Do not use to signal status or selection.',
      role: `${label} elevation`,
      usage: 'Use for the matching elevation layer in assistant surfaces.',
    };
  }

  if (category === 'font') {
    return {
      doNotUseFor: 'Do not use to encode semantic state.',
      role: `${label} font family`,
      usage: 'Use for the matching typography role in assistant UI.',
    };
  }

  if (category === 'radius') {
    return {
      doNotUseFor: 'Do not use to encode state.',
      role: `${label} radius`,
      usage: 'Use for the matching component shape role.',
    };
  }

  return {
    doNotUseFor: 'Do not use as a catch-all brand or layout token.',
    role: `${label} color`,
    usage: 'Use for the matching semantic color role in assistant UI.',
  };
}

function humanizeTokenSegment(value: string) {
  return value.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`).replace(/[-_]/g, ' ').trim();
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
