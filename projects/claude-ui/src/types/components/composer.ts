import type { ReactNode } from 'react';
import type { MaybePromise } from '../shared';

export interface ComposerProps {
  ariaLabel?: string;
  attachmentsSlot?: ReactNode;
  disabled?: boolean;
  footer?: ReactNode;
  placeholder?: string;
  statusSlot?: ReactNode;
  submitMode?: 'enter' | 'mod-enter';
  textareaTestId?: string;
  value: string;
  variant?: 'chat' | 'project';
  onChange: (value: string) => void;
  onSubmit: () => MaybePromise<void>;
}
