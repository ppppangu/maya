export function matchesTextQuery(query: string, ...values: string[]) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return values.some((value) => value.toLowerCase().includes(normalizedQuery));
}

export function normalizeDirectoryMatchText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}
