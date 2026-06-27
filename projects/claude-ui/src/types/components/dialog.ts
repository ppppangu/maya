import type { ReactNode } from 'react';

export interface DialogProps {
  ariaDescribedBy?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
  role?: 'dialog' | 'alertdialog';
  title?: ReactNode;
  onClose?: () => void;
}
