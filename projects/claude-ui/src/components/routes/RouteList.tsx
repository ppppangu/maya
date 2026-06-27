import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { RouteListItem, RouteListProps } from '../../types/components/route-list';

export const RouteList = memo(function RouteList({
  ariaLabel = 'Items',
  emptyLabel = 'No items',
  initialVisibleItemCount = 80,
  items,
  selectedItemIds,
  visibleItemIncrement = 80,
  onItemSelect,
  onItemSelectionChange,
}: RouteListProps) {
  const selectedIds = useMemo(() => new Set(selectedItemIds ?? []), [selectedItemIds]);
  const [visibleItemCount, setVisibleItemCount] = useState(() => boundedVisibleItemCount(items.length, initialVisibleItemCount));
  const visibleItems = useMemo(() => items.slice(0, visibleItemCount), [items, visibleItemCount]);
  const hiddenItemCount = Math.max(0, items.length - visibleItems.length);

  useEffect(() => {
    setVisibleItemCount((currentCount) => boundedVisibleItemCount(items.length, Math.max(currentCount, initialVisibleItemCount)));
  }, [initialVisibleItemCount, items.length]);

  const renderItemContent = (item: RouteListItem): ReactNode => (
    <>
      <h2>{item.title}</h2>
      <p>{item.subtitle}</p>
      {item.meta ? <small>{item.meta}</small> : null}
    </>
  );

  return (
    <div className="aui-route-list" role={items.length ? 'list' : undefined} aria-label={items.length ? ariaLabel : undefined}>
      {items.length ? (
        <>
          {visibleItems.map((item) => (
            <article key={item.id} className="aui-route-list-card" data-selected={selectedIds.has(item.id) ? 'true' : undefined} role="listitem">
              {onItemSelectionChange ? (
                <label className="aui-route-list-select">
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title}`}
                    checked={selectedIds.has(item.id)}
                    onChange={(event) => onItemSelectionChange(item.id, event.currentTarget.checked)}
                  />
                </label>
              ) : null}
              {onItemSelect ? (
                <button type="button" onClick={() => onItemSelect(item)}>
                  {renderItemContent(item)}
                </button>
              ) : (
                <div>{renderItemContent(item)}</div>
              )}
            </article>
          ))}
          {hiddenItemCount ? (
            <div className="aui-route-list-more" role="listitem">
              <p>
                Showing {visibleItems.length} of {items.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleItemCount((currentCount) => boundedVisibleItemCount(items.length, currentCount + visibleItemIncrement))}
              >
                Show more
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="aui-route-list-empty">{emptyLabel}</p>
      )}
    </div>
  );
});

function boundedVisibleItemCount(itemCount: number, requestedCount: number) {
  if (itemCount <= 0) return 0;
  return Math.min(itemCount, Math.max(1, Math.floor(requestedCount)));
}
