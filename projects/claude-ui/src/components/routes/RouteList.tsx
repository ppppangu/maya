import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { RouteListItem, RouteListProps } from '../../types/components/route-list';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from '../localizationContext';

export const RouteList = memo(function RouteList({
  ariaLabel,
  emptyLabel,
  initialVisibleItemCount = 80,
  items,
  localization,
  selectedItemIds,
  visibleItemIncrement = 80,
  onItemSelect,
  onItemSelectionChange,
}: RouteListProps) {
  const text = useResolvedAssistantUiText(localization);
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
    <AssistantUiTextProvider text={text}>
    <div className="aui-route-list" dir={text.dir} lang={text.locale} role={items.length ? 'list' : undefined} aria-label={items.length ? ariaLabel ?? text.routeList.ariaLabel : undefined}>
      {items.length ? (
        <>
          {visibleItems.map((item) => (
            <article key={item.id} className="aui-route-list-card" data-selected={selectedIds.has(item.id) ? 'true' : undefined} role="listitem">
              {onItemSelectionChange ? (
                <label className="aui-route-list-select">
                  <input
                    type="checkbox"
                    aria-label={text.routeList.selectItem(item.title)}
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
                {text.routeList.showingItems(visibleItems.length, items.length)}
              </p>
              <button
                type="button"
                onClick={() => setVisibleItemCount((currentCount) => boundedVisibleItemCount(items.length, currentCount + visibleItemIncrement))}
              >
                {text.routeList.showMore}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="aui-route-list-empty">{emptyLabel ?? text.routeList.emptyLabel}</p>
      )}
    </div>
    </AssistantUiTextProvider>
  );
});

function boundedVisibleItemCount(itemCount: number, requestedCount: number) {
  if (itemCount <= 0) return 0;
  return Math.min(itemCount, Math.max(1, Math.floor(requestedCount)));
}
