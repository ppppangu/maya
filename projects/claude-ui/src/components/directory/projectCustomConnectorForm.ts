import type { WorkspaceProjectCustomConnectorCreateInput } from '../../types/workspace/inputs';

export function projectCustomConnectorIds(prefix: string) {
  return {
    advancedFields: `${prefix}-advanced-fields`,
    nameInput: `${prefix}-name`,
    oauthClientIdInput: `${prefix}-oauth-client-id`,
    oauthClientSecretInput: `${prefix}-oauth-client-secret`,
    remoteUrlError: `${prefix}-remote-url-error`,
    remoteUrlInput: `${prefix}-remote-url`,
    submitError: `${prefix}-submit-error`,
  };
}

export function projectCustomConnectorInput({
  name,
  oauthClientId,
  oauthClientSecret,
  remoteUrl,
}: {
  name: string;
  oauthClientId: string;
  oauthClientSecret: string;
  remoteUrl: string;
}): WorkspaceProjectCustomConnectorCreateInput {
  const trimmedOauthClientId = oauthClientId.trim();
  const trimmedOauthClientSecret = oauthClientSecret.trim();

  return {
    name: name.trim(),
    url: remoteUrl.trim(),
    ...(trimmedOauthClientId ? { oauthClientId: trimmedOauthClientId } : {}),
    ...(trimmedOauthClientSecret ? { oauthClientSecret: trimmedOauthClientSecret } : {}),
  };
}
