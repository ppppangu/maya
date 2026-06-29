import {
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react';
import type { MaybePromise } from '../../types/shared';

type ModalDialogOptions = {
  active?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  lockScroll?: boolean;
  restoreFocus?: boolean;
  restoreFocusRef?: RefObject<HTMLElement | null>;
  onEscape?: () => void;
};

type MenuKeyboardOptions = {
  initialFocus?: boolean;
  itemSelector?: string;
  onEscape?: () => void;
  restoreFocusRef?: RefObject<HTMLElement | null>;
};

type InertRestoreState = {
  ariaHidden: string | null;
  element: HTMLElement;
  hadInertAttribute: boolean;
  inert: boolean;
};

const modalFocusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');
const menuFocusableSelector = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const modalStack: symbol[] = [];
let modalScrollLockCount = 0;
let modalPreviousBodyOverflow = '';
let modalPreviousDocumentOverflow = '';
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useModalDialog(containerRef: RefObject<HTMLElement | null>, options: ModalDialogOptions = {}) {
  const { active = true, initialFocusRef, lockScroll = true, onEscape, restoreFocus = true, restoreFocusRef } = options;
  const modalTokenRef = useRef(Symbol('aui-modal'));
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useIsomorphicLayoutEffect(() => {
    if (!active) return undefined;

    const token = modalTokenRef.current;
    modalStack.push(token);

    return () => {
      const index = modalStack.lastIndexOf(token);
      if (index >= 0) modalStack.splice(index, 1);
    };
  }, [active]);

  useIsomorphicLayoutEffect(() => {
    if (!active) return undefined;

    const container = containerRef.current;
    if (!container) return undefined;

    const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    focusInitialModalElement(container, initialFocusRef?.current ?? null);

    const animationFrame = window.requestAnimationFrame(() => {
      focusInitialModalElement(container, initialFocusRef?.current ?? null);
    });
    const layer = container.closest<HTMLElement>('.aui-dialog-backdrop, .aui-project-modal-backdrop, .aui-sidebar-search-layer') ?? container;
    const restoreInert = inertModalBackground(layer);
    const unlockScroll = lockScroll ? lockModalDocumentScroll() : undefined;

    return () => {
      window.cancelAnimationFrame(animationFrame);
      restoreInert();
      unlockScroll?.();

      const focusRestoreTarget = restoreFocusRef?.current ?? previousActiveElement;
      if (!restoreFocus || !focusRestoreTarget) return;
      restoreModalFocus(focusRestoreTarget);
    };
  }, [active, containerRef, initialFocusRef, lockScroll, restoreFocus, restoreFocusRef]);

  useIsomorphicLayoutEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== modalTokenRef.current) return;

      const container = containerRef.current;
      if (!container) return;

      const handleEscape = onEscapeRef.current;
      if (event.key === 'Escape' && handleEscape && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        handleEscape();
        return;
      }

      if (event.key === 'Tab') {
        trapModalFocus(event, container);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, containerRef]);
}

export function runAsyncAction(action: () => MaybePromise<unknown>) {
  void Promise.resolve().then(action).catch(reportAsyncActionError);
}

export function useMenuKeyboard(menuRef: RefObject<HTMLElement | null>, options: MenuKeyboardOptions = {}) {
  const { initialFocus = true, itemSelector = menuFocusableSelector, onEscape, restoreFocusRef } = options;
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useIsomorphicLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return undefined;

    const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusInitialItem = () => {
      if (initialFocus && !menu.contains(document.activeElement)) getMenuItems(menu, itemSelector)[0]?.focus();
    };
    focusInitialItem();
    const animationFrame = window.requestAnimationFrame(focusInitialItem);
    const handleKeyDown = (event: KeyboardEvent) => {
      const items = getMenuItems(menu, itemSelector);
      if (!items.length) return;

      const currentIndex = Math.max(0, items.indexOf(document.activeElement as HTMLElement));
      let nextIndex = currentIndex;

      if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
      else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = items.length - 1;
      else if (event.key === 'Escape' && onEscapeRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onEscapeRef.current();
        const restoreTarget = restoreFocusRef?.current ?? previousActiveElement;
        if (restoreTarget) {
          restoreModalFocus(restoreTarget);
          window.requestAnimationFrame(() => restoreModalFocus(restoreTarget));
        }
        return;
      }
      else return;

      event.preventDefault();
      event.stopPropagation();
      items[nextIndex]?.focus();
    };

    menu.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      menu.removeEventListener('keydown', handleKeyDown);
    };
  }, [initialFocus, itemSelector, menuRef, restoreFocusRef]);
}

export function optionDomId(prefix: string, id: string, index: number) {
  return `${prefix}-${index}-${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function focusInitialModalElement(container: HTMLElement, initialFocusElement: HTMLElement | null) {
  if (container.contains(document.activeElement)) return;

  const focusTarget = initialFocusElement && isElementFocusable(initialFocusElement) ? initialFocusElement : getFocusableElements(container)[0] ?? container;
  focusTarget.focus();
}

export function restoreModalFocus(element: HTMLElement) {
  let attempts = 0;
  const tryFocus = () => {
    if (!element.isConnected) return;
    if (!element.closest('[inert]')) {
      element.focus({ preventScroll: true });
      if (document.activeElement === element) return;
    }

    attempts += 1;
    if (attempts <= 10) window.setTimeout(tryFocus, 20);
  };

  tryFocus();
}

export function reportAsyncActionError(error: unknown) {
  console.error('Assistant workspace action failed.', error);
}

function trapModalFocus(event: KeyboardEvent, container: HTMLElement) {
  const focusableElements = getFocusableElements(container);

  if (!focusableElements.length) {
    event.preventDefault();
    container.focus();
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  if (event.shiftKey) {
    if (!activeElement || !container.contains(activeElement) || activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    }
    return;
  }

  if (!activeElement || !container.contains(activeElement) || activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(modalFocusableSelector)).filter(isElementFocusable);
}

function isElementFocusable(element: HTMLElement) {
  if (element.getAttribute('tabindex') === '-1') return false;
  if (element.closest('[inert]')) return false;
  if ('disabled' in element && Boolean((element as HTMLButtonElement | HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).disabled)) return false;

  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return element.getClientRects().length > 0;
}

function inertModalBackground(layer: HTMLElement) {
  const restoreStates: InertRestoreState[] = [];
  const seenElements = new Set<HTMLElement>();
  const root = layer.closest<HTMLElement>('.aui-root') ?? document.body;
  let currentElement: HTMLElement | null = layer;

  while (currentElement && currentElement !== root) {
    const parent: HTMLElement | null = currentElement.parentElement;
    if (!parent) break;

    Array.from(parent.children).forEach((sibling) => {
      if (sibling === currentElement || !(sibling instanceof HTMLElement) || seenElements.has(sibling)) return;

      seenElements.add(sibling);
      restoreStates.push({
        ariaHidden: sibling.getAttribute('aria-hidden'),
        element: sibling,
        hadInertAttribute: sibling.hasAttribute('inert'),
        inert: sibling.inert,
      });
      sibling.inert = true;
      sibling.setAttribute('aria-hidden', 'true');
    });

    currentElement = parent;
  }

  return () => {
    [...restoreStates].reverse().forEach(({ ariaHidden, element, hadInertAttribute, inert }) => {
      element.inert = inert;
      if (hadInertAttribute) {
        element.setAttribute('inert', '');
      } else if (!inert) {
        element.removeAttribute('inert');
      }

      if (ariaHidden === null) {
        element.removeAttribute('aria-hidden');
      } else {
        element.setAttribute('aria-hidden', ariaHidden);
      }
    });
  };
}

function lockModalDocumentScroll() {
  if (modalScrollLockCount === 0) {
    modalPreviousBodyOverflow = document.body.style.overflow;
    modalPreviousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
  }

  modalScrollLockCount += 1;

  return () => {
    modalScrollLockCount = Math.max(0, modalScrollLockCount - 1);
    if (modalScrollLockCount > 0) return;

    document.body.style.overflow = modalPreviousBodyOverflow;
    document.documentElement.style.overflow = modalPreviousDocumentOverflow;
  };
}

function getMenuItems(menu: HTMLElement, itemSelector: string) {
  return Array.from(menu.querySelectorAll<HTMLElement>(itemSelector)).filter((item) => {
    const owningComposite = item.closest<HTMLElement>('[role="menu"], [role="listbox"]');
    return owningComposite === menu && isElementFocusable(item);
  });
}
