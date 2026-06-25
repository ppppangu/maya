import { officialAllowedRequestBody } from './requestBody.ts';

export type OfficialAuthStartMethod = 'email' | 'google' | 'sso';

export interface OfficialAuthStartRequest {
  method: OfficialAuthStartMethod;
  application_slug: 'claude-ai';
  email?: string;
  redirect_url?: string;
}

export const officialAuthStartKeys = ['method', 'application_slug', 'email', 'redirect_url'] as const;

export function officialAuthStartRequestBody(body: OfficialAuthStartRequest): OfficialAuthStartRequest {
  return officialAllowedRequestBody('Auth start request', body, officialAuthStartKeys, ['method', 'application_slug']);
}

export interface OfficialAuthStartReceipt {
  id: string;
  method: OfficialAuthStartMethod;
  status: 'accepted';
  next_step: 'email_link' | 'oauth_redirect' | 'sso_redirect';
  application_slug: 'claude-ai';
  email?: string;
  redirect_url: string | null;
  created_at: string;
  is_anonymous_session_preserved: boolean;
  credential_values_persisted: false;
}

export interface OfficialAuthStartResponsePayload {
  receipt: OfficialAuthStartReceipt;
}
