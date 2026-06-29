import { X } from 'lucide-react';
import { memo, useRef } from 'react';
import type { DialogProps } from '../../types/components/dialog';
import { useAssistantUiText } from '../localizationContext';
import { useModalDialog } from './interaction';

export const Dialog = memo(function Dialog({
  ariaDescribedBy,
  ariaLabel,
  ariaLabelledBy,
  children,
  className,
  footer,
  role = 'dialog',
  title,
  onClose,
}: DialogProps) {
  const text = useAssistantUiText();
  const titleLabel = typeof title === 'string' ? title.trim() : '';
  const explicitLabel = ariaLabel?.trim();
  const computedAriaLabel = explicitLabel || (titleLabel && !ariaLabelledBy ? titleLabel : ariaLabelledBy ? undefined : text.translate('dialog.label', 'Dialog'));
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, { onEscape: onClose });

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className={className ? `aui-dialog ${className}` : 'aui-dialog'}
        role={role}
        aria-modal="true"
        aria-label={computedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
      >
        {title || onClose ? (
          <header>
            {typeof title === 'string' ? <h2>{title}</h2> : title}
            {onClose ? (
              <button type="button" aria-label={text.translate('dialog.close', 'Close dialog')} onClick={onClose}>
                <X size={17} />
              </button>
            ) : null}
          </header>
        ) : null}
        {children}
        {footer ? <footer>{footer}</footer> : null}
      </section>
    </div>
  );
});
