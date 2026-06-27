import type { ReactNode } from 'react';
import type { MaybePromise } from '../../types/shared';
import { runAsyncAction } from '../primitives/interaction';

export interface SharedClaudeComposerProps {
  ariaLabel: string;
  attachmentsSlot?: ReactNode;
  canSubmit?: boolean;
  disabled?: boolean;
  footer: ReactNode;
  placeholder: string;
  statusSlot?: ReactNode;
  submitMode: 'enter' | 'mod-enter';
  textareaTestId?: string;
  value: string;
  variant: 'chat' | 'project';
  onChange: (value: string) => void;
  onSubmit: () => MaybePromise<void>;
}

export function SharedClaudeComposer({
  ariaLabel,
  attachmentsSlot,
  canSubmit,
  disabled = false,
  footer,
  placeholder,
  statusSlot,
  submitMode,
  textareaTestId,
  value,
  variant,
  onChange,
  onSubmit,
}: SharedClaudeComposerProps) {
  const shortcutCanSubmit = canSubmit ?? !disabled;
  const textarea = (
    <textarea
      aria-label="Write your prompt to Claude"
      data-aui-shortcut="composer"
      data-testid={textareaTestId}
      disabled={disabled}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        const shouldSubmit =
          submitMode === 'mod-enter'
            ? event.key === 'Enter' && (event.metaKey || event.ctrlKey)
            : event.key === 'Enter' && !event.shiftKey;
        if (!shouldSubmit || !shortcutCanSubmit) return;
        event.preventDefault();
        runAsyncAction(onSubmit);
      }}
    />
  );

  if (variant === 'project') {
    return (
      <section className="aui-project-composer-card" aria-label={ariaLabel}>
        <div className="aui-project-composer-editor">{textarea}</div>
        {statusSlot}
        <div className="aui-project-composer-footer">{footer}</div>
      </section>
    );
  }

  return (
    <div className="aui-composer" aria-label={ariaLabel}>
      {textarea}
      {attachmentsSlot}
      {statusSlot ? <div className="aui-composer-status">{statusSlot}</div> : null}
      <div className="aui-composer-toolbar">{footer}</div>
    </div>
  );
}
