import { useRef, useState, type KeyboardEvent, type RefObject } from 'react';

export function useProjectGitHubRepositoryMenu(dialogRef: RefObject<HTMLElement | null>) {
  const [repositoryOpen, setRepositoryOpen] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const repositoryButtonRef = useRef<HTMLButtonElement | null>(null);

  const focusFirstRepositoryMenuItem = () => {
    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLButtonElement>('.aui-project-github-repo-menu [role="menuitem"]:not([disabled])')?.focus();
    });
  };
  const openRepositoryMenu = (focusFirstItem = false) => {
    setRepositoryOpen(true);
    setUrlInputOpen(false);
    if (focusFirstItem) focusFirstRepositoryMenuItem();
  };
  const closeRepositoryMenu = () => {
    setRepositoryOpen(false);
    window.requestAnimationFrame(() => repositoryButtonRef.current?.focus());
  };
  const toggleRepositoryMenu = () => {
    if (repositoryOpen) closeRepositoryMenu();
    else openRepositoryMenu();
  };
  const openUrlInput = () => {
    setRepositoryOpen(false);
    setUrlInputOpen(true);
  };
  const toggleUrlInput = () => {
    setUrlInputOpen((open) => !open);
    setRepositoryOpen(false);
  };
  const onRepositoryButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape' && repositoryOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeRepositoryMenu();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    openRepositoryMenu(true);
  };
  const onRepositoryMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft') return;
    event.preventDefault();
    event.stopPropagation();
    closeRepositoryMenu();
  };

  return {
    closeRepositoryMenu,
    onRepositoryButtonKeyDown,
    onRepositoryMenuKeyDown,
    openUrlInput,
    repositoryButtonRef,
    repositoryOpen,
    toggleRepositoryMenu,
    toggleUrlInput,
    urlInputOpen,
  };
}
