import type {
  OfficialAuthStartMethod,
  OfficialAuthStartRequest,
  OfficialAuthStartResponsePayload,
  OfficialAuthStartReceipt,
} from '@maya/assistant-protocol/auth';
import { officialAuthStartRequestBody } from '@maya/assistant-protocol/auth';

export class HttpAuthBackendAdapter {
  constructor(private readonly baseUrl = import.meta.env.VITE_ASSISTANT_API_BASE ?? 'http://127.0.0.1:8787') {}

  async start(method: OfficialAuthStartMethod, options: { email?: string; redirectUrl?: string } = {}): Promise<OfficialAuthStartReceipt> {
    const body: OfficialAuthStartRequest = officialAuthStartRequestBody({
      method,
      application_slug: 'claude-ai',
      ...(options.email?.trim() ? { email: options.email.trim() } : {}),
      ...(options.redirectUrl?.trim() ? { redirect_url: options.redirectUrl.trim() } : {}),
    });

    const payload = await this.request<OfficialAuthStartResponsePayload>('/api/auth/start', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return payload.receipt;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        ...authClientHeaders(),
        ...init?.headers,
      },
    });

    if (!response.ok) {
      let detail = `Auth request failed with HTTP ${response.status}`;
      try {
        const payload = (await response.json()) as { error?: string };
        if (payload.error) detail = payload.error;
      } catch {
        // Keep the generic HTTP error when the backend does not return JSON.
      }
      throw new Error(detail);
    }

    return (await response.json()) as T;
  }
}

function authClientHeaders() {
  return {
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-client-sha': 'local',
    'anthropic-client-version': 'local',
  };
}
