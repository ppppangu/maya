import { forwardRef, memo, useImperativeHandle, useRef } from 'react';
import type { MenuProps } from '../../types/components/menu';
import { useMenuKeyboard } from './interaction';

export const Menu = memo(forwardRef<HTMLDivElement, MenuProps>(function Menu(
  { ariaLabel, children, className, initialFocus, role = 'group', onEscape, onMouseLeave, restoreFocusRef },
  forwardedRef,
) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuItemSelector = role === 'listbox' ? '[role="option"]' : undefined;
  const computedAriaLabel = ariaLabel?.trim() || (role === 'menu' || role === 'listbox' ? 'Actions' : undefined);
  useMenuKeyboard(menuRef, { initialFocus: initialFocus ?? role === 'menu', itemSelector: menuItemSelector, onEscape, restoreFocusRef });
  useImperativeHandle(forwardedRef, () => menuRef.current as HTMLDivElement);

  return (
    <div ref={menuRef} className={className ? `aui-popover ${className}` : 'aui-popover'} role={role} aria-label={computedAriaLabel} onMouseLeave={onMouseLeave}>
      {children}
    </div>
  );
}));
