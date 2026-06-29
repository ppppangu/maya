import { useEffect, useRef, useState } from 'react';
import { assistantUiMermaidThemeValues } from '../../tokens/internalMermaid';
import { useAssistantUiText } from '../localizationContext';
import { MessageMermaidFallbackPreview } from './MessageMermaidFallbackPreview';

let mermaidRenderCounter = 0;
let mermaidInitialized = false;
type CachedMermaidSvg = { renderId: string; svg: string };
const mermaidSvgCache = new Map<string, CachedMermaidSvg>();
const mermaidSvgInFlight = new Map<string, Promise<CachedMermaidSvg>>();
const mermaidSvgCacheLimit = 48;

type MermaidRenderState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; svg: string }
  | { status: 'error'; message: string };

export function MessageMermaidPreview({ code }: { code: string }) {
  const text = useAssistantUiText();
  const previewRef = useRef<HTMLDivElement>(null);
  const renderIdRef = useRef<string>('');
  const [shouldRender, setShouldRender] = useState(false);
  const [renderState, setRenderState] = useState<MermaidRenderState>({ status: 'idle' });

  if (!renderIdRef.current) {
    mermaidRenderCounter += 1;
    renderIdRef.current = `aui-mermaid-${mermaidRenderCounter}`;
  }

  useEffect(() => {
    if (shouldRender) return undefined;
    const preview = previewRef.current;
    if (!preview || !('IntersectionObserver' in window)) {
      setShouldRender(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setShouldRender(true);
        observer.disconnect();
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(preview);
    return () => observer.disconnect();
  }, [shouldRender]);

  useEffect(() => {
    if (!shouldRender) {
      setRenderState((current) => (current.status === 'ready' ? current : { status: 'idle' }));
      return undefined;
    }

    let cancelled = false;
    const renderId = `${renderIdRef.current}-${Date.now().toString(36)}`;

    setRenderState({ status: 'loading' });
    void renderCachedMermaidSvg(renderId, code)
      .then((svg) => {
        if (!cancelled) setRenderState({ status: 'ready', svg });
      })
      .catch((error) => {
        if (!cancelled) setRenderState({ status: 'error', message: error instanceof Error ? error.message : 'Mermaid render failed.' });
      });

    return () => {
      cancelled = true;
    };
  }, [code, shouldRender]);

  if (renderState.status === 'ready') {
    return (
      <div
        ref={previewRef}
        className="aui-mermaid-rendered"
        role="img"
        data-render-status="ready"
        aria-label={text.message.diagramRenderedLabel}
        dangerouslySetInnerHTML={{ __html: renderState.svg }}
      />
    );
  }

  return (
    <div
      ref={previewRef}
      className="aui-mermaid-fallback"
      data-render-status={renderState.status}
      aria-label={renderState.status === 'loading' ? text.message.diagramRenderingLabel : text.message.diagramFallbackPreviewLabel}
      aria-busy={renderState.status === 'loading' ? true : undefined}
      title={renderState.status === 'error' ? renderState.message : undefined}
    >
      {renderState.status === 'error' ? (
        <p className="aui-visually-hidden">{text.message.diagramRenderFailed(renderState.message)}</p>
      ) : null}
      <MessageMermaidFallbackPreview code={code} />
    </div>
  );
}

function renderCachedMermaidSvg(renderId: string, code: string) {
  const cacheKey = code.trim();
  const cachedSvg = mermaidSvgCache.get(cacheKey);
  if (cachedSvg) return Promise.resolve(reinstanceMermaidSvg(cachedSvg, renderId));

  const inFlightSvg = mermaidSvgInFlight.get(cacheKey);
  if (inFlightSvg) return inFlightSvg.then((entry) => reinstanceMermaidSvg(entry, renderId));

  const svgPromise = renderMermaidSvg(renderId, cacheKey)
    .then((svg) => {
      const entry = { renderId, svg };
      mermaidSvgCache.set(cacheKey, entry);
      if (mermaidSvgCache.size > mermaidSvgCacheLimit) {
        const firstKey = mermaidSvgCache.keys().next().value;
        if (firstKey !== undefined) mermaidSvgCache.delete(firstKey);
      }
      mermaidSvgInFlight.delete(cacheKey);
      return entry;
    })
    .catch((error) => {
      mermaidSvgInFlight.delete(cacheKey);
      throw error;
    });

  mermaidSvgInFlight.set(cacheKey, svgPromise);
  return svgPromise.then((entry) => reinstanceMermaidSvg(entry, renderId));
}

function reinstanceMermaidSvg(entry: CachedMermaidSvg, renderId: string) {
  if (entry.renderId === renderId) return entry.svg;
  return entry.svg.replaceAll(entry.renderId, renderId);
}

async function renderMermaidSvg(renderId: string, code: string) {
  const mermaid = (await import('mermaid')).default;
  if (!mermaidInitialized) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: {
        background: assistantUiMermaidThemeValues.background,
        primaryColor: assistantUiMermaidThemeValues.primaryColor,
        primaryTextColor: assistantUiMermaidThemeValues.primaryTextColor,
        primaryBorderColor: assistantUiMermaidThemeValues.primaryBorderColor,
        lineColor: assistantUiMermaidThemeValues.lineColor,
        fontFamily: assistantUiMermaidThemeValues.fontFamily,
      },
    });
    mermaidInitialized = true;
  }

  const result = await mermaid.render(renderId, code.trim());
  return result.svg;
}
