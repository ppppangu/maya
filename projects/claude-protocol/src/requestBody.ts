export function officialExactRequestBody<TBody extends object, TKey extends readonly string[]>(
  label: string,
  body: TBody,
  officialKeys: TKey,
): TBody {
  const actualKeys = Object.keys(body).sort();
  const expectedKeys = [...officialKeys].sort();
  if (JSON.stringify(actualKeys) !== JSON.stringify(expectedKeys)) {
    throw new Error(`${label} keys did not exactly match official keys: ${actualKeys.join(',')}`);
  }
  return body;
}

export function officialAllowedRequestBody<TBody extends object, TKey extends readonly string[]>(
  label: string,
  body: TBody,
  officialKeys: TKey,
  requiredKeys: readonly string[] = [],
): TBody {
  const allowedKeys = new Set<string>(officialKeys);
  const unknownKeys = Object.keys(body).filter((key) => !allowedKeys.has(key)).sort();
  if (unknownKeys.length) {
    throw new Error(`${label} keys are not official: ${unknownKeys.join(',')}`);
  }

  const missingKeys = requiredKeys.filter((key) => !(key in body)).sort();
  if (missingKeys.length) {
    throw new Error(`${label} missing required keys: ${missingKeys.join(',')}`);
  }

  return body;
}
