import { useEffect, useMemo, useState } from 'react';

export const progressiveListDefaults = {
  initialCount: 160,
  increment: 160,
};

export function useProgressiveListItems<T>(
  items: readonly T[],
  options: {
    initialCount?: number;
    increment?: number;
    resetKey?: string;
  } = {},
) {
  const initialCount = options.initialCount ?? progressiveListDefaults.initialCount;
  const increment = options.increment ?? progressiveListDefaults.increment;
  const [visibleCount, setVisibleCount] = useState(initialCount);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [initialCount, options.resetKey]);

  const clampedVisibleCount = Math.min(items.length, visibleCount);
  const visibleItems = useMemo(() => items.slice(0, clampedVisibleCount), [clampedVisibleCount, items]);

  return {
    hasMore: clampedVisibleCount < items.length,
    hiddenCount: Math.max(0, items.length - clampedVisibleCount),
    nextCount: Math.min(Math.max(0, items.length - clampedVisibleCount), increment),
    showMore: () => setVisibleCount((current) => Math.min(items.length, current + increment)),
    visibleCount: clampedVisibleCount,
    visibleItems,
  };
}
