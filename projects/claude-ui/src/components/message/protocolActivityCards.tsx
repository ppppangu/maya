import {
  AlertTriangle,
  Ban,
  Bot,
  CheckCircle2,
  Clock,
  FileWarning,
  PauseCircle,
  PlayCircle,
  RefreshCcw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type {
  TranscriptActivity,
  TranscriptActivityAction,
  TranscriptMessage,
} from '../../types/components/transcript';
import type { MaybePromise } from '../../types/shared';
import type { AssistantUiText } from '../../localization';
import { runAsyncAction } from '../primitives/interaction';
import { activityLifecycleLabel, activityMeta } from './protocolActivityMetadata';

type ActivityIcon = ComponentType<{ size?: number }>;
export type TranscriptActivityActionHandler = (
  message: TranscriptMessage,
  activity: TranscriptActivity,
  action: TranscriptActivityAction,
) => MaybePromise<void>;

export function renderActivityCard(
  message: TranscriptMessage,
  activity: TranscriptActivity,
  index: number,
  text: AssistantUiText,
  onActivityAction?: TranscriptActivityActionHandler,
) {
  const Icon = activityIcon(activity);
  const actions = activity.actions ?? [];
  const lifecycleLabel = activityLifecycleLabel(activity.lifecycle, text);

  return (
    <article
      className={`aui-message-protocol-card${actions.length ? ' aui-message-choice-card' : ''}`}
      key={activityCardKey(activity, index)}
      aria-label={`${activity.title}: ${lifecycleLabel}`}
    >
      <span className="aui-visually-hidden" role="status" aria-live={activity.lifecycle === 'approvalRequested' ? 'assertive' : 'polite'}>
        {activityAnnouncement(activity, lifecycleLabel)}
      </span>
      <span className="aui-message-file-icon">
        <Icon size={16} />
      </span>
      <span>
        <strong>{activity.title}</strong>
        <small>{activityMeta(activity, text)}</small>
      </span>
      {actions.length ? (
        <div>
          {actions.map((action) => (
            <button
              className={`aui-message-choice-chip aui-message-activity-action${action.kind ? ` is-${action.kind}` : ''}`}
              key={action.id}
              type="button"
              disabled={action.disabled || !onActivityAction}
              onClick={() => {
                if (!onActivityAction || action.disabled) return;
                runAsyncAction(() => onActivityAction(message, activity, action));
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function activityAnnouncement(activity: TranscriptActivity, lifecycleLabel: string) {
  return [
    activity.title,
    lifecycleLabel,
    activity.approval?.prompt,
    activity.error?.message,
    activity.detail,
  ].filter(Boolean).join('. ');
}

function activityCardKey(activity: TranscriptActivity, index: number) {
  return `${activity.id}-${index}`;
}

function activityIcon(activity: TranscriptActivity): ActivityIcon {
  if (activity.lifecycle === 'approvalRequested') return ShieldAlert;
  if (activity.lifecycle === 'denied') return Ban;
  if (activity.lifecycle === 'resumable') return RefreshCcw;
  if (activity.lifecycle === 'blocked') return PauseCircle;
  if (activity.lifecycle === 'partial') return FileWarning;
  if (activity.lifecycle === 'error') return AlertTriangle;
  if (activity.lifecycle === 'complete' || activity.lifecycle === 'approved') return CheckCircle2;
  if (activity.lifecycle === 'running') return PlayCircle;
  if (activity.lifecycle === 'pending') return Clock;
  return activity.kind === 'agent' ? Bot : Wrench;
}
