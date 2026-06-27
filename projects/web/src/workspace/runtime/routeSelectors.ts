export type RuntimeProjectSortMode = 'Last updated' | 'Date created';
export type RuntimeProjectOrderBy = 'updated_at' | 'created_at';

export function projectOrderByFromSortMode(sortMode: RuntimeProjectSortMode): RuntimeProjectOrderBy {
  return sortMode === 'Date created' ? 'created_at' : 'updated_at';
}

export function conversationIdFromPath(pathname: string) {
  const match = pathname.match(/^\/(?:chats|chat)\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function projectIdFromLocationPath(locationPath: string) {
  const [pathname, rawSearch] = locationPath.split('?');
  return projectIdFromPath(pathname) ?? projectIdFromSearch(rawSearch ? `?${rawSearch}` : '');
}

export function incognitoFromLocationPath(locationPath: string) {
  const [pathname, rawSearch] = locationPath.split('?');
  if (pathname !== '/new') return false;
  if (rawSearch === undefined) return false;
  return new URLSearchParams(`?${rawSearch}`).has('incognito');
}

function projectIdFromPath(pathname: string) {
  const match = pathname.match(/^\/project\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

function projectIdFromSearch(search: string) {
  if (!search) return undefined;

  const query = search.startsWith('?') ? search : `?${search}`;
  const projectId = new URLSearchParams(query).get('projectId');
  return projectId || undefined;
}
