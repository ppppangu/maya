import type { OfficialSharedChatDetailPayload, SharedChatDetail } from '@maya/assistant-protocol/official';

const defaultOrganizationId = import.meta.env.VITE_CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const organizationToken = ':organizationId';

export class HttpSharedChatBackendAdapter {
  constructor(private readonly baseUrl = import.meta.env.VITE_ASSISTANT_API_BASE ?? 'http://127.0.0.1:8787') {}

  async getSharedChatDetail(sharedChatId: string): Promise<SharedChatDetail> {
    return this.request<OfficialSharedChatDetailPayload>(
      `/api/organizations/:organizationId/shared_chats/${encodeURIComponent(sharedChatId)}/conversation`,
    );
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path.replace(organizationToken, encodeURIComponent(defaultOrganizationId))}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });

    if (!response.ok) {
      let detail = `Shared chat request failed with HTTP ${response.status}`;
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

export type { SharedChatDetail, SharedChatSummary } from '@maya/assistant-protocol/official';
