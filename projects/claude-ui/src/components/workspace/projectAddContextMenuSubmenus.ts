import { useRef, useState, type KeyboardEvent } from 'react';

export type ProjectAddContextSubmenu = 'skills' | 'connectors';

export function useProjectAddContextSubmenus() {
  const [activeSubmenu, setActiveSubmenu] = useState<ProjectAddContextSubmenu | null>(null);
  const skillsButtonRef = useRef<HTMLButtonElement | null>(null);
  const connectorsButtonRef = useRef<HTMLButtonElement | null>(null);

  const submenuButtonRef = (submenu: ProjectAddContextSubmenu) => (submenu === 'skills' ? skillsButtonRef : connectorsButtonRef);
  const focusSubmenuFirstItem = (submenu: ProjectAddContextSubmenu) => {
    window.requestAnimationFrame(() => {
      document.getElementById(`aui-project-add-${submenu}-submenu`)?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    });
  };
  const openSubmenu = (submenu: ProjectAddContextSubmenu, focusFirstItem = false) => {
    setActiveSubmenu(submenu);
    if (focusFirstItem) focusSubmenuFirstItem(submenu);
  };
  const closeSubmenu = (submenu: ProjectAddContextSubmenu) => {
    setActiveSubmenu(null);
    window.requestAnimationFrame(() => submenuButtonRef(submenu).current?.focus());
  };
  const onTriggerKeyDown = (submenu: ProjectAddContextSubmenu) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      openSubmenu(submenu, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      setActiveSubmenu(null);
    }
  };
  const onSubmenuKeyDown = (submenu: ProjectAddContextSubmenu) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft') return;
    event.preventDefault();
    event.stopPropagation();
    closeSubmenu(submenu);
  };

  return {
    activeSubmenu,
    connectorsButtonRef,
    closeSubmenu,
    onSubmenuKeyDown,
    onTriggerKeyDown,
    openSubmenu,
    setActiveSubmenu,
    skillsButtonRef,
  };
}
