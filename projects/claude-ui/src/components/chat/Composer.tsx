import { memo, useState } from 'react';
import type { ComposerProps } from '../../types/components/composer';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from '../localizationContext';
import { SharedClaudeComposer } from './SharedClaudeComposer';

export const Composer = memo(function Composer({
  ariaLabel,
  attachmentsSlot,
  disabled = false,
  footer = null,
  localization,
  placeholder,
  statusSlot,
  submitMode = 'mod-enter',
  textareaTestId,
  value,
  variant = 'chat',
  onChange,
  onSubmit,
}: ComposerProps) {
  const text = useResolvedAssistantUiText(localization);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitComposer = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : text.composer.submitErrorFallback);
    } finally {
      setSubmitting(false);
    }
  };
  const resolvedStatusSlot = submitError ? <p role="alert">{submitError}</p> : submitting ? <p role="status">{text.composer.submittingStatus}</p> : statusSlot;

  return (
    <AssistantUiTextProvider text={text}>
    <SharedClaudeComposer
      ariaLabel={ariaLabel ?? text.composer.regionLabel}
      attachmentsSlot={attachmentsSlot}
      canSubmit={!disabled && !submitting}
      disabled={disabled || submitting}
      footer={footer}
      placeholder={placeholder ?? text.composer.placeholder}
      statusSlot={resolvedStatusSlot}
      submitMode={submitMode}
      textareaLabel={text.composer.textareaLabel}
      textareaTestId={textareaTestId}
      value={value}
      variant={variant}
      onChange={onChange}
      onSubmit={() => void submitComposer()}
    />
    </AssistantUiTextProvider>
  );
});
