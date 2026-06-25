export function sanitizeEvidencePayload(value, options = {}) {
  const { idReplacements = {} } = options;
  if (Array.isArray(value)) return value.map((entry) => sanitizeEvidencePayload(entry, options));
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && Object.hasOwn(idReplacements, value)) return idReplacements[value];
    return value;
  }

  const output = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isCredentialEvidenceKey(key) && entry !== null && entry !== undefined) {
      output[key] = '[redacted-credential]';
      continue;
    }
    output[key] = sanitizeEvidencePayload(entry, options);
  }
  return output;
}

export function sanitizeRequestBodyForEvidence(value) {
  return sanitizeEvidencePayload(value);
}

export function isCredentialEvidenceKey(key) {
  const normalized = key.toLowerCase();
  return (
    normalized === 'authorization' ||
    normalized === 'cookie' ||
    normalized === 'set-cookie' ||
    normalized.includes('password') ||
    normalized.includes('secret') ||
    /(^|[_-])(csrf|xsrf|session)([_-]|$)/.test(normalized) ||
    /(^|[_-])(access|refresh|id|registration)[_-]?token([_-]|$)/.test(normalized)
  );
}
