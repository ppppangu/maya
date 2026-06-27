import type { ReactNode, RefObject } from 'react';

export interface MenuProps {
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  initialFocus?: boolean;
  restoreFocusRef?: RefObject<HTMLElement | null>;
  role?: 'group' | 'menu' | 'listbox';
  onEscape?: () => void;
  onMouseLeave?: () => void;
}
