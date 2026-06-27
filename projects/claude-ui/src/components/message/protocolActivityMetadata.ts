import type { TranscriptActivity, TranscriptActivityLifecycle } from '../../types/components/transcript';

export function activityMeta(activity: TranscriptActivity) {
  const detail = activityDetail(activity);
  const parts = [activityKindLabel(activity), activityLifecycleLabel(activity.lifecycle), detail].filter(
    (part): part is string => Boolean(part),
  );

  return parts.join(' · ');
}

export function activityKindLabel(activity: TranscriptActivity) {
  if (activity.name?.trim()) return `${activity.kind === 'agent' ? 'Agent' : 'Tool'}: ${formatActivityName(activity.name)}`;
  return activity.kind === 'agent' ? 'Agent activity' : 'Tool activity';
}

export function activityDetail(activity: TranscriptActivity) {
  if (activity.lifecycle === 'denied' && activity.approval?.deniedReason) return activity.approval.deniedReason;
  if (activity.lifecycle === 'error' && activity.error?.message) return activity.error.message;
  if (activity.approval?.prompt) return activity.approval.prompt;
  return activity.detail ?? activity.subtitle;
}

export function activityLifecycleLabel(lifecycle: TranscriptActivityLifecycle) {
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
