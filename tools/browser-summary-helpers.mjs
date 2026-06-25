export function collectSummaryFetchEvents(value, pathParts = []) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectSummaryFetchEvents(item, pathParts.concat(String(index))));
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const childPathParts = pathParts.concat(key);
    const ownEvents =
      key === 'fetchEvents' && Array.isArray(child)
        ? child
            .map((event, eventIndex) => ({
              summaryPath: `${summaryPathString(childPathParts)}[${eventIndex}]`,
              interactionPath: summaryPathString(pathParts),
              eventIndex,
              event,
            }))
            .filter(({ event }) => event && typeof event === 'object')
        : [];
    return ownEvents.concat(collectSummaryFetchEvents(child, childPathParts));
  });
}

export function summaryPathString(pathParts) {
  return pathParts.reduce((summaryPath, part) => {
    if (/^\d+$/.test(part)) return `${summaryPath}[${part}]`;
    return summaryPath ? `${summaryPath}.${part}` : part;
  }, '');
}

export function hasValidEventSlice(events, flow) {
  if (!Array.isArray(events) || !flow) return false;
  const { eventStartIndex, eventCount } = flow;
  return (
    Number.isInteger(eventStartIndex) &&
    Number.isInteger(eventCount) &&
    eventStartIndex >= 0 &&
    eventCount >= 0 &&
    eventStartIndex <= events.length &&
    eventStartIndex + eventCount <= events.length
  );
}

export function submitFlowEvents(events, flow) {
  if (!hasValidEventSlice(events, flow)) return [];
  return events.slice(flow.eventStartIndex, flow.eventStartIndex + flow.eventCount);
}
