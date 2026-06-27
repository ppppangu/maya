import { memo, useState } from 'react';
import type { ComposerProps } from '../../types/components/composer';
import { SharedClaudeComposer } from './SharedClaudeComposer';

export const Composer = memo(function Composer({
  ariaLabel = 'Composer',
  attachmentsSlot,
  disabled = false,
  footer = null,
  placeholder = 'Write your prompt to Claude',
  statusSlot,
  submitMode = 'mod-enter',
  textareaTestId,
  value,
  variant = 'chat',
  onChange,
  onSubmit,
}: ComposerProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitComposer = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Message request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SharedClaudeComposer
      ariaLabel={ariaLabel}
      attachmentsSlot={attachmentsSlot}
      canSubmit={!disabled && !submitting}
      disabled={disabled || submitting}
      footer={footer}
      placeholder={placeholder}
      statusSlot={submitError ? <p role="alert">{submitError}</p> : statusSlot}
      submitMode={submitMode}
      textareaTestId={textareaTestId}
      value={value}
      variant={variant}
      onChange={onChange}
      onSubmit={() => void submitComposer()}
    />
  );
});
