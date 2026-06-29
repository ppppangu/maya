import type { TranscriptActivity, TranscriptActivityLifecycle } from '../../types/components/transcript';
import type { AssistantUiText } from '../../localization';

export function activityMeta(activity: TranscriptActivity, text: AssistantUiText) {
  const detail = activityDetail(activity);
  const parts = [activityKindLabel(activity, text), activityLifecycleLabel(activity.lifecycle, text), detail]
    .filter((part): part is string => Boolean(part));

  return parts.join(' · ');
}

export function activityKindLabel(activity: TranscriptActivity, text?: AssistantUiText) {
  const agent = text?.translate('message.protocol.activity.kind.agent', 'Agent') ?? 'Agent';
  const tool = text?.translate('message.protocol.activity.kind.tool', 'Tool') ?? 'Tool';
  if (activity.name?.trim()) return `${activity.kind === 'agent' ? agent : tool}: ${formatActivityName(activity.name)}`;
  return activity.kind === 'agent'
    ? (text?.translate('message.protocol.activity.agentActivity', 'Agent activity') ?? 'Agent activity')
    : (text?.translate('message.protocol.activity.toolActivity', 'Tool activity') ?? 'Tool activity');
}

export function activityDetail(activity: TranscriptActivity) {
  if (activity.lifecycle === 'denied' && activity.approval?.deniedReason) return activity.approval.deniedReason;
  if (activity.lifecycle === 'error' && activity.error?.message) return activity.error.message;
  if (activity.approval?.prompt) return activity.approval.prompt;
  return activity.detail ?? activity.subtitle;
}

export function activityLifecycleLabel(lifecycle: TranscriptActivityLifecycle, text?: AssistantUiText) {
  const fallback = activityLifecycleFallback(lifecycle);
  return text?.translate(`message.protocol.activity.lifecycle.${lifecycle}`, fallback) ?? fallback;
}

function activityLifecycleFallback(lifecycle: TranscriptActivityLifecycle) {
  if (lifecycle === 'approvalRequested') return 'Approval requested';
  if (lifecycle === 'resumable') return 'Resumable';
  if (lifecycle === 'blocked') return 'Blocked';
  if (lifecycle === 'denied') return 'Denied';
  if (lifecycle === 'partial') return 'Partial';
  if (lifecycle === 'error') return 'Error';
  if (lifecycle === 'running') return 'Running';
  if (lifecycle === 'pending') return 'Waiting';
  if (lifecycle === 'approved') return 'Approved';
  return 'Complete';
}

function formatActivityName(name: string) {
  const label = name.trim().replace(/[_-]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
