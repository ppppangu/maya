import { ChevronDown } from 'lucide-react';
import type { RefObject } from 'react';

export function TranscriptScrollBottomButton({ transcriptRef }: { transcriptRef: RefObject<HTMLDivElement | null> }) {
  return (
    <button
      className="aui-scroll-bottom"
      type="button"
      aria-label="Scroll to bottom"
      onClick={() => {
        const transcript = transcriptRef.current;
        if (!transcript) return;
        transcript.scrollTo({
          top: transcript.scrollHeight,
          behavior: shouldReduceMotion(transcript) ? 'auto' : 'smooth',
        });
      }}
    >
      <ChevronDown size={16} />
    </button>
  );
}

function shouldReduceMotion(element: HTMLElement) {
  const root = element.closest<HTMLElement>('.aui-root');
  const motion = root?.dataset.motion;
  if (motion === 'reduced') return true;
  return motion === 'system' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
