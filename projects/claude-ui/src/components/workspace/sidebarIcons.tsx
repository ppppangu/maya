import {
  Archive,
  Briefcase,
  Code2,
  Grid2X2,
  Menu as MenuIcon,
  MessageCircle,
  Palette,
  Plus,
  Search,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { assistantUiIconProbeThemeValues } from '../../tokens/internalIconProbe';
import { workspaceRouteMeta, type WorkspaceRoute } from '../../workspaceRoutes';

type IconComponent = LucideIcon;
export type SidebarIconSpec = {
  fallback: IconComponent;
  glyph?: string;
  fallbackSize?: number;
  glyphSize?: number;
  kind?: 'default' | 'new-chat';
};

export const sidebarIcons = {
  new: { fallback: Plus, glyph: workspaceRouteMeta.new.sidebarIconGlyph, fallbackSize: 15, glyphSize: 18, kind: 'new-chat' },
  chats: { fallback: MessageCircle, glyph: workspaceRouteMeta.chats.sidebarIconGlyph },
  projects: { fallback: Archive, glyph: workspaceRouteMeta.projects.sidebarIconGlyph },
  artifacts: { fallback: Grid2X2, glyph: workspaceRouteMeta.artifacts.sidebarIconGlyph },
  customize: { fallback: Briefcase, glyph: workspaceRouteMeta.customize.sidebarIconGlyph },
  code: { fallback: Code2, glyph: workspaceRouteMeta.code.sidebarIconGlyph },
  design: { fallback: Palette, glyph: workspaceRouteMeta.design.sidebarIconGlyph },
} satisfies Record<WorkspaceRoute, SidebarIconSpec>;

export const sidebarActionIcons = {
  search: { fallback: Search, glyph: '\uE0D3', fallbackSize: 17, glyphSize: 16 },
  sidebarToggle: { fallback: MenuIcon, glyph: '\uE0DD', fallbackSize: 17, glyphSize: 16 },
  sidebarOpenToggle: { fallback: MenuIcon, glyph: '\uE0DD\uE0DF', fallbackSize: 17, glyphSize: 16 },
  groupBy: { fallback: SlidersHorizontal, glyph: '\uE070', fallbackSize: 14, glyphSize: 14 },
} satisfies Record<'search' | 'sidebarToggle' | 'sidebarOpenToggle' | 'groupBy', SidebarIconSpec>;

export function SidebarGlyphIcon({ fontReady, spec }: { fontReady: boolean; spec: SidebarIconSpec }) {
  const Fallback = spec.fallback;
  const canUseGlyph = Boolean(fontReady && spec.glyph);
  const className = spec.kind === 'new-chat' ? 'aui-sidebar-route-icon is-new-chat' : 'aui-sidebar-route-icon';
  const glyphCodepoints = spec.glyph ? [...spec.glyph].map((char) => formatIconCodepoint(char)).join(' ') : undefined;

  return (
    <span
      className={className}
      data-icon-codepoints={glyphCodepoints}
      data-icon-glyph={spec.glyph}
      data-icon-source={canUseGlyph ? 'anthropicons' : 'fallback'}
      aria-hidden="true"
    >
      {canUseGlyph ? (
        <span className="aui-anthropic-icon" data-icon-glyph={spec.glyph} style={{ fontSize: spec.glyphSize ? `${spec.glyphSize}px` : undefined }} />
      ) : (
        <Fallback size={spec.fallbackSize ?? 20} strokeWidth={1.9} />
      )}
    </span>
  );
}

function formatIconCodepoint(char: string) {
  return `U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
}

export function useAnthropicIconFontReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;

    let cancelled = false;
    const fontFaceSet = document.fonts;
    const check = () => {
      if (!cancelled) setReady(fontFaceSet.check('20px "Anthropicons-Variable"', '\uE039') && anthropicIconFontHasGlyphs());
    };

    check();
    void fontFaceSet.load('20px "Anthropicons-Variable"', '\uE039').then(check, check);
    void fontFaceSet.ready.then(check);
    fontFaceSet.addEventListener?.('loadingdone', check);

    return () => {
      cancelled = true;
      fontFaceSet.removeEventListener?.('loadingdone', check);
    };
  }, []);

  return ready;
}

function anthropicIconFontHasGlyphs() {
  if (typeof document === 'undefined') return false;

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const context = canvas.getContext('2d');
  if (!context) return false;

  const render = (text: string) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = assistantUiIconProbeThemeValues.fillStyle;
    context.font = assistantUiIconProbeThemeValues.font;
    context.textBaseline = 'top';
    context.fillText(text, 8, 8);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 0;
    for (let index = 0; index < pixels.length; index += 1) {
      hash = (hash * 31 + pixels[index]) | 0;
    }
    return hash;
  };

  return render('\uE039') !== render('\uEFFF');
}

export function IncognitoGlyph({ active }: { active: boolean }) {
  return (
    <svg
      className="aui-incognito-glyph"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {active ? (
        <path d="M15.147 4.146a.5.5 0 0 1 .707.707L10.707 10l5.147 5.147a.5.5 0 0 1-.63.771l-.078-.064L10 10.707l-5.146 5.147a.5.5 0 0 1-.708-.707L9.293 10 4.146 4.853a.5.5 0 0 1 .708-.707L10 9.293z" />
      ) : (
        <>
          <g className="aui-incognito-eyes">
            <path d="M6.99951 8.66672C7.5518 8.66672 7.99951 9.11443 7.99951 9.66672C7.9993 10.2188 7.55166 10.6667 6.99951 10.6667C6.44736 10.6667 5.99973 10.2188 5.99951 9.66672C5.99951 9.11443 6.44723 8.66672 6.99951 8.66672Z" />
            <path d="M12.9995 8.66672C13.5518 8.66672 13.9995 9.11443 13.9995 9.66672C13.9993 10.2188 13.5517 10.6667 12.9995 10.6667C12.4474 10.6667 11.9997 10.2188 11.9995 9.66672C11.9995 9.11443 12.4472 8.66672 12.9995 8.66672Z" />
          </g>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10 2C14.326 2.00018 17.9998 5.67403 18 10V17.3123C17.9997 17.5427 17.8411 17.8079 17.6172 17.8623C17.3932 17.9165 17.1614 17.7456 17.0557 17.5408C16.7805 17.007 16.3658 16.5937 16.062 16.2878C15.7793 16.0034 15.4503 15.8338 14.9771 15.8337C14.2092 15.8339 13.4371 16.3862 12.9487 17.53C12.8701 17.7138 12.6887 17.8621 12.4888 17.8623C12.2888 17.8623 12.1076 17.7138 12.0288 17.53C11.5404 16.386 10.7674 15.8339 9.99951 15.8337C9.23161 15.8339 8.45959 16.386 7.97119 17.53C7.89253 17.7138 7.71118 17.8621 7.51123 17.8623C7.31122 17.8623 7.13006 17.7138 7.05127 17.53C6.56296 16.3862 5.78982 15.834 5.02197 15.8337C4.54861 15.8338 4.21974 16.0032 3.93701 16.2878C3.63309 16.5937 3.21952 17.0715 2.94434 17.6055C2.83865 17.8103 2.60589 17.9165 2.38184 17.8623C2.15801 17.8079 2.00033 17.6073 2 17.377V10C2.00018 5.67403 5.67403 2.00018 10 2ZM10 3C6.22631 3.00018 3.00018 6.22631 3 10V15.8633C3.0205 15.8414 3.20696 15.6049 3.22803 15.5837C3.67524 15.1336 4.251 14.8338 5.02197 14.8337C6.03838 14.8341 6.90232 15.4025 7.51025 16.2937C8.11828 15.4018 8.9824 14.8338 9.99951 14.8337C11.0163 14.8338 11.8798 15.4022 12.4878 16.2937C13.0959 15.4018 13.9601 14.8339 14.9771 14.8337C15.7481 14.8338 16.3247 15.1336 16.772 15.5837C16.772 15.5837 16.9796 15.812 17 15.8337V10C16.9998 6.22631 13.7737 3.00018 10 3Z"
          />
        </>
      )}
    </svg>
  );
}
