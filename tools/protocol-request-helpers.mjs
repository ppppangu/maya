import {
  officialArtifactCreateRequestBody,
  officialArtifactDownloadBundleRequestBody,
  officialArtifactUpdateRequestBody,
  officialAttachmentCreateRequestBody,
  officialAuthStartRequestBody,
  officialChatCompletionFollowupRequestBody,
  officialChatCompletionRequestBody,
  officialConnectorCreateRequestBody,
  officialConnectorUpdateRequestBody,
  officialConsumerPricingRequestBody,
  officialConversationTitleRequestBody,
  officialConversationUpdateRequestBody,
  officialMessageUpdateRequestBody,
  officialNotificationChannelsRequestBody,
  officialPluginCreateRequestBody,
  officialPluginUpdateRequestBody,
  officialProjectDocumentCreateRequestBody,
  officialProjectGDriveSyncCreateRequestBody,
  officialProjectGitHubSyncCreateRequestBody,
  officialProjectKnowledgeCreateRequestBody,
  officialProjectMcpResourceSyncCreateRequestBody,
  officialProjectMutationRequestBody,
  officialProjectSyncCreateRequestBody,
  officialProjectSyncDeleteManyRequestBody,
  officialProjectSyncTriggerRequestBody,
  officialProjectSyncUpdateRequestBody,
  officialRemoteServerCreateRequestBody,
  officialSettingsActionRequestBody,
  officialSettingsUpdateRequestBody,
  officialSkillCreateRequestBody,
  officialSkillUpdateRequestBody,
  settingsActionIds,
} from '../projects/claude-protocol/src/official.ts';

export function authStartRequestBody(body) {
  return officialAuthStartRequestBody(body);
}

export function chatCompletionRequestBody(body, options = {}) {
  return officialChatCompletionRequestBody(body, options);
}

export function chatCompletionFollowupRequestBody(body) {
  return officialChatCompletionFollowupRequestBody(body);
}

export function officialEvidenceCompletionHeaders() {
  return {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
    traceparent: ':traceparent',
    tracestate: ':tracestate',
    'x-datadog-origin': 'rum',
    'x-datadog-parent-id': ':trace-id',
    'x-datadog-sampling-priority': '1',
    'x-datadog-trace-id': ':trace-id',
  };
}

export function consumerPricingRequestBody(body) {
  return officialConsumerPricingRequestBody(body);
}

export function notificationChannelsRequestBody() {
  return officialNotificationChannelsRequestBody();
}

export function messageUpdateRequestBody(body) {
  return officialMessageUpdateRequestBody(body);
}

export function conversationTitleRequestBody(body) {
  return officialConversationTitleRequestBody(body);
}

export function conversationUpdateRequestBody(body) {
  return officialConversationUpdateRequestBody(body);
}

export function attachmentCreateRequestBody(body) {
  return officialAttachmentCreateRequestBody(body);
}

export function artifactCreateRequestBody(body) {
  return officialArtifactCreateRequestBody(body);
}

export function artifactUpdateRequestBody(body) {
  return officialArtifactUpdateRequestBody(body);
}

export function artifactDownloadBundleRequestBody(body) {
  return officialArtifactDownloadBundleRequestBody(body);
}

export function connectorCreateRequestBody(body) {
  return officialConnectorCreateRequestBody(body);
}

export function connectorUpdateRequestBody(body) {
  return officialConnectorUpdateRequestBody(body);
}

export function skillCreateRequestBody(body) {
  return officialSkillCreateRequestBody(body);
}

export function skillUpdateRequestBody(body) {
  return officialSkillUpdateRequestBody(body);
}

export function pluginCreateRequestBody(body) {
  return officialPluginCreateRequestBody(body);
}

export function pluginUpdateRequestBody(body) {
  return officialPluginUpdateRequestBody(body);
}

export function remoteServerCreateRequestBody(body) {
  return officialRemoteServerCreateRequestBody(body);
}

export function projectMutationRequestBody(body, requiredKeys = []) {
  return officialProjectMutationRequestBody(body, requiredKeys);
}

export function projectDocumentCreateRequestBody(body) {
  return officialProjectDocumentCreateRequestBody(body);
}

export function projectKnowledgeCreateRequestBody(body) {
  return officialProjectKnowledgeCreateRequestBody(body);
}

export function projectSyncCreateRequestBody(body) {
  return officialProjectSyncCreateRequestBody(body);
}

export function projectGitHubSyncCreateRequestBody(config) {
  return officialProjectGitHubSyncCreateRequestBody(config);
}

export function projectGDriveSyncCreateRequestBody(config) {
  return officialProjectGDriveSyncCreateRequestBody(config);
}

export function projectMcpResourceSyncCreateRequestBody(config) {
  return officialProjectMcpResourceSyncCreateRequestBody(config);
}

export function projectSyncUpdateRequestBody(body) {
  return officialProjectSyncUpdateRequestBody(body);
}

export function projectSyncDeleteManyRequestBody(body) {
  return officialProjectSyncDeleteManyRequestBody(body);
}

export function projectSyncTriggerRequestBody(body) {
  return officialProjectSyncTriggerRequestBody(body);
}

export function settingsActionRequestBody(action, options = {}) {
  const knownAction = settingsActionIds.includes(action);
  if (!options.allowUnknown && !knownAction) {
    throw new Error(`Settings action request uses unknown protocol action: ${String(action)}`);
  }
  if (options.allowUnknown && knownAction) {
    throw new Error(`Settings action negative request used known protocol action: ${String(action)}`);
  }

  return officialSettingsActionRequestBody(action);
}

export function settingsUpdateRequestBody(input) {
  const body = isSettingsUpdateBody(input) ? input : { settings: input };
  return officialSettingsUpdateRequestBody(body);
}

function isSettingsUpdateBody(input) {
  return input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).length === 1 && Object.hasOwn(input, 'settings');
}
