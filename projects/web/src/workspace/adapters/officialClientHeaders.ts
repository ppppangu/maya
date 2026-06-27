import { readLocalStorage, writeLocalStorage } from '../../utils/browserStorage';

interface OfficialClientHeaderOptions {
  accept?: string;
  surface?: 'workspace' | 'completion';
  ephemeralDeviceId?: boolean;
}

let fallbackDeviceId: string | undefined;

export function officialClientHeaders(options: OfficialClientHeaderOptions = {}) {
  if (options.surface === 'completion') {
    return {
      ...(options.accept ? { Accept: options.accept } : {}),
      'Content-Type': 'application/json',
      'anthropic-client-platform': 'web_claude_ai',
      'anthropic-device-id': options.ephemeralDeviceId ? randomUuid() : officialDeviceId(),
      ...officialTraceHeaders(),
    };
  }

  return {
    ...(options.accept ? { Accept: options.accept } : {}),
    'Content-Type': 'application/json',
    'anthropic-anonymous-id': randomUuid(),
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
    'anthropic-device-id': officialDeviceId(),
    ...officialTraceHeaders(),
    'x-activity-session-id': randomUuid(),
  };
}

function officialTraceHeaders() {
  const traceId = randomHex(16);
  const spanId = randomHex(8);
  const datadogTraceId = decimalIdFromHex(traceId.slice(16));
  const datadogParentId = decimalIdFromHex(spanId);

  return {
    traceparent: `00-${traceId}-${spanId}-01`,
    tracestate: `dd=s:1;o:rum;p:${spanId}`,
    'x-datadog-origin': 'rum',
    'x-datadog-parent-id': datadogParentId,
    'x-datadog-sampling-priority': '1',
    'x-datadog-trace-id': datadogTraceId,
  };
}

function officialDeviceId() {
  const storageKey = 'maya:anthropic-device-id';
  const existing = readLocalStorage(storageKey);
  if (existing) return existing;

  const next = randomUuid();
  if (writeLocalStorage(storageKey, next)) return next;

  fallbackDeviceId ??= next;
  return fallbackDeviceId;
}

function randomUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `00000000-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`;
}

function randomHex(byteCount: number) {
  const bytes = new Uint8Array(byteCount);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function decimalIdFromHex(hex: string) {
  return BigInt(`0x${hex}`).toString(10);
}
