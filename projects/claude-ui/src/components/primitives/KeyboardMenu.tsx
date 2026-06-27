import { type HTMLAttributes, type ReactNode, type RefObject, useRef } from 'react';
import { useMenuKeyboard } from './interaction';

type KeyboardMenuProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  initialFocus?: boolean;
  itemSelector?: string;
  restoreFocusRef?: RefObject<HTMLElement | null>;
  onEscape?: () => void;
};

export function KeyboardMenu({ children, initialFocus, itemSelector, onEscape, restoreFocusRef, role = 'menu', ...props }: KeyboardMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef, { initialFocus, itemSelector, onEscape, restoreFocusRef });

  return (
    <div ref={menuRef} role={role} {...props}>
      {children}
    </div>
  );
}
