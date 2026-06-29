import { useId, type ReactNode } from 'react';
import type { MaybePromise } from '../../types/shared';
import { useAssistantUiText } from '../localizationContext';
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
  textareaLabel: string;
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
  textareaLabel,
  textareaTestId,
  value,
  variant,
  onChange,
  onSubmit,
}: SharedClaudeComposerProps) {
  const text = useAssistantUiText();
  const shortcutCanSubmit = canSubmit ?? !disabled;
  const statusId = useId();
  const statusRegion = statusSlot ? (
    <div id={statusId} className={variant === 'project' ? 'aui-project-composer-status' : 'aui-composer-status'}>
      {statusSlot}
    </div>
  ) : null;
  const textarea = (
    <textarea
      aria-describedby={statusSlot ? statusId : undefined}
      aria-label={textareaLabel}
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
      <section className="aui-project-composer-card" aria-label={ariaLabel} dir={text.dir} lang={text.locale}>
        <div className="aui-project-composer-editor">{textarea}</div>
        {statusRegion}
        <div className="aui-project-composer-footer">{footer}</div>
      </section>
    );
  }

  return (
    <div className="aui-composer" aria-label={ariaLabel} dir={text.dir} lang={text.locale}>
      {textarea}
      {attachmentsSlot}
      {statusRegion}
      <div className="aui-composer-toolbar">{footer}</div>
    </div>
  );
}
