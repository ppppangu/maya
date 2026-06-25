import {
  ArrowLeft,
  Archive,
  Beaker,
  BookOpen,
  Bot,
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  Gauge,
  Github,
  GraduationCap,
  Grid2X2,
  Link2,
  Mail,
  Menu as MenuIcon,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Palette,
  Paperclip,
  PenLine,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Trash2,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  workspaceHrefForCustomizeView,
  workspaceHrefForRoute,
  workspaceLabelForRoute,
  workspaceMobileSidebarMediaQuery,
  workspacePrimaryRoutes,
  workspaceProductRoutes,
  workspaceRouteEnabledByCapabilities,
  workspaceRouteMeta,
  type WorkspaceCustomizeView,
  type WorkspaceRoute,
} from '../workspaceRoutes';
import {
  defaultEffortForClaudeModel,
  defaultSettingsState,
  defaultUsageViewState,
  officialSettingsCustomizeSections,
  officialProjectDirectoryCardsBySection,
  officialProjectPermission,
  officialProjectSyncSourceLabel,
  officialSettingsNavSections,
  officialSettingsSearchItems,
  officialSettingsSectionLabels,
} from '@maya/assistant-protocol';

import type {
  AssistantWorkspaceComponentProps,
  AssistantSharedChatPageProps,
  AssistantWorkspaceProps,
  ComposerProps,
  DialogProps,
  MenuProps,
  MaybePromise,
  RouteListProps,
  SettingsDialogProps,
  TranscriptProps,
  WorkspaceAccountSession,
  WorkspaceArtifactVersion,
  WorkspaceAttachment,
  WorkspaceAttachmentUpload,
  WorkspaceConnector,
  WorkspaceConnectorCreateInput,
  WorkspaceDataExportReceipt,
  WorkspaceListItem,
  WorkspaceMessage,
  WorkspaceModel,
  WorkspacePlugin,
  WorkspacePluginCreateInput,
  WorkspaceProjectAccess,
  WorkspaceProjectCreateInput,
  WorkspaceProjectCustomConnectorCreateInput,
  WorkspaceProjectDirectoryConnectorCreateInput,
  WorkspaceProjectKnowledge,
  WorkspaceProjectKnowledgeCreateInput,
  WorkspaceProjectKnowledgeStats,
  WorkspaceProjectSortMode,
  WorkspaceProjectSyncSource,
  WorkspaceProjectUpdateInput,
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
  WorkspaceSettingsSection,
  WorkspaceSettingsSummary,
  WorkspaceSharedChat,
  WorkspaceSkill,
  WorkspaceSkillCreateInput,
  WorkspaceStreamCitation,
  WorkspaceStreamMessageLimit,
  WorkspaceStreamStopReason,
  WorkspaceStreamToolResult,
  WorkspaceStreamToolUse,
} from '../public-types';
import type {
  OfficialProjectDirectoryCard,
  OfficialProjectDirectorySection,
  OfficialProjectSyncSourceType,
  OfficialSettingsCustomizeSectionKey,
  OfficialSettingsSectionKey,
  UsageLimitMeter,
} from '@maya/assistant-protocol';

type WorkspaceProjectConfirmationAction = 'archive' | 'delete';

let mermaidRenderCounter = 0;
let mermaidInitialized = false;
type CachedMermaidSvg = { renderId: string; svg: string };
const mermaidSvgCache = new Map<string, CachedMermaidSvg>();
const mermaidSvgInFlight = new Map<string, Promise<CachedMermaidSvg>>();
const mermaidSvgCacheLimit = 48;
const emptyWorkspaceListItems: WorkspaceListItem[] = [];

type IconComponent = LucideIcon;
type SidebarIconSpec = {
  fallback: IconComponent;
  glyph?: string;
  fallbackSize?: number;
  glyphSize?: number;
  kind?: 'default' | 'new-chat';
};

const sidebarIcons = {
  new: { fallback: Plus, glyph: workspaceRouteMeta.new.sidebarIconGlyph, fallbackSize: 15, glyphSize: 18, kind: 'new-chat' },
  chats: { fallback: MessageCircle, glyph: workspaceRouteMeta.chats.sidebarIconGlyph },
  projects: { fallback: Archive, glyph: workspaceRouteMeta.projects.sidebarIconGlyph },
  artifacts: { fallback: Grid2X2, glyph: workspaceRouteMeta.artifacts.sidebarIconGlyph },
  customize: { fallback: Briefcase, glyph: workspaceRouteMeta.customize.sidebarIconGlyph },
  code: { fallback: Code2, glyph: workspaceRouteMeta.code.sidebarIconGlyph },
  design: { fallback: Palette, glyph: workspaceRouteMeta.design.sidebarIconGlyph },
} satisfies Record<WorkspaceRoute, SidebarIconSpec>;

const sidebarActionIcons = {
  search: { fallback: Search, glyph: '\uE0D3', fallbackSize: 17, glyphSize: 16 },
  sidebarToggle: { fallback: MenuIcon, glyph: '\uE0DD', fallbackSize: 17, glyphSize: 16 },
  sidebarOpenToggle: { fallback: MenuIcon, glyph: '\uE0DD\uE0DF', fallbackSize: 17, glyphSize: 16 },
  groupBy: { fallback: SlidersHorizontal, glyph: '\uE070', fallbackSize: 14, glyphSize: 14 },
} satisfies Record<'search' | 'sidebarToggle' | 'sidebarOpenToggle' | 'groupBy', SidebarIconSpec>;

const primaryNav: Array<{ route: WorkspaceRoute; label: string; icon: SidebarIconSpec; shortcut?: string }> = workspacePrimaryRoutes.map((route) => ({
  route,
  label: workspaceLabelForRoute(route),
  icon: sidebarIcons[route],
  shortcut: route === 'new' ? 'Ctrl+⇧+O' : undefined,
}));

const productNav: Array<{ route: WorkspaceRoute; label: string; icon: SidebarIconSpec; trailing?: ReactNode }> = workspaceProductRoutes.map((route) => ({
  route,
  label: workspaceLabelForRoute(route),
  icon: sidebarIcons[route],
  trailing: route === 'design' ? <FlaskConical size={15} /> : undefined,
}));

const suggestions = [
  { label: 'Write', icon: PenLine },
  { label: 'Learn', icon: GraduationCap },
  { label: 'Code', icon: Code2 },
  { label: 'Life stuff', icon: Briefcase },
  { label: "Claude's choice", icon: Sparkles },
];

const settingsSectionIcons = {
  general: Settings,
  account: Bot,
  privacy: Eye,
  billing: Briefcase,
  usage: Gauge,
  capabilities: SlidersHorizontal,
  skills: Sparkles,
  connectors: Link2,
  plugins: Puzzle,
  developer: Code2,
  experience: Palette,
} satisfies Record<WorkspaceSettingsSection, LucideIcon>;

const settingsStandaloneCustomizeViewBySection = {
  skills: 'skills',
  connectors: 'connectors',
  plugins: 'overview',
} satisfies Record<OfficialSettingsCustomizeSectionKey, WorkspaceCustomizeView>;

const settingsSections: Array<{ id: WorkspaceSettingsSection; officialKey: OfficialSettingsSectionKey; label: string; icon: LucideIcon }> =
  officialSettingsNavSections.map((section) => ({
    id: section.key,
    officialKey: section.key,
    label: section.label,
    icon: settingsSectionIcons[section.key],
  }));

const settingsCustomizeLinks: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
  section: OfficialSettingsCustomizeSectionKey;
  officialKey: OfficialSettingsCustomizeSectionKey;
}> = officialSettingsCustomizeSections.map((section) => ({
  href: workspaceHrefForCustomizeView(settingsStandaloneCustomizeViewBySection[section.key]),
  label: section.label,
  icon: settingsSectionIcons[section.key],
  section: section.key,
  officialKey: section.key,
}));

const settingsSearchItems = officialSettingsSearchItems;

type SidebarRecentGroupMode = 'none' | 'date' | 'project';

const sidebarGroupOptions: Array<{ id: SidebarRecentGroupMode; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'date', label: 'Date' },
  { id: 'project', label: 'Project' },
];

type ConversationMenuAction = 'star' | 'share' | 'rename' | 'archive' | 'restore' | 'delete';
type ConversationMenuContext = 'sidebar-recent' | 'chat-row-active' | 'chat-row-archived';

type ConversationMenuItem = {
  id: ConversationMenuAction;
  contexts: readonly ConversationMenuContext[];
  label: string | ((conversation: WorkspaceListItem) => string);
};

const conversationMenuItems: ConversationMenuItem[] = [
  { id: 'star', contexts: ['chat-row-active'], label: (conversation) => (conversation.starred ? 'Unstar' : 'Star') },
  { id: 'share', contexts: ['sidebar-recent', 'chat-row-active'], label: (conversation) => (conversation.sharedLinkId ? 'Manage share' : 'Share') },
  { id: 'rename', contexts: ['sidebar-recent', 'chat-row-active'], label: 'Rename' },
  { id: 'archive', contexts: ['sidebar-recent', 'chat-row-active'], label: 'Archive' },
  { id: 'restore', contexts: ['chat-row-archived'], label: 'Restore' },
  { id: 'delete', contexts: ['sidebar-recent', 'chat-row-active', 'chat-row-archived'], label: 'Delete' },
];

const conversationMenuContextOrder = {
  'sidebar-recent': ['rename', 'share', 'archive', 'delete'],
  'chat-row-active': ['star', 'share', 'rename', 'archive', 'delete'],
  'chat-row-archived': ['restore', 'delete'],
} satisfies Record<ConversationMenuContext, ConversationMenuAction[]>;

const sidebarRecentMenuItems = conversationMenuItemsForContext('sidebar-recent');

type SidebarAccountMenuItem =
  | {
      id: string;
      kind: 'settings';
      label: string;
      section: WorkspaceSettingsSection;
      shortcut?: string;
    }
  | {
      id: string;
      kind: 'route';
      label: string;
      route: WorkspaceRoute;
      pathOverride?: string;
    }
  | {
      id: string;
      kind: 'external';
      label: string;
      href: string;
    }
  | {
      id: string;
      kind: 'action';
      label: string;
      action: WorkspaceSettingsActionId;
      runningLabel?: string;
    };

type SidebarAccountActionState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
  | { status: 'error'; message: string };

const sidebarAccountMenuItems: SidebarAccountMenuItem[] = [
  { id: 'settings', kind: 'settings', label: 'Settings', section: 'general', shortcut: 'Ctrl ⇧ ,' },
  { id: 'language', kind: 'settings', label: 'Language', section: 'general' },
  { id: 'help', kind: 'external', label: 'Get help', href: 'https://support.anthropic.com/' },
  { id: 'plans', kind: 'settings', label: 'View all plans', section: 'billing' },
  { id: 'apps', kind: 'route', label: 'Get apps and extensions', route: 'customize', pathOverride: workspaceHrefForCustomizeView('connectors') },
  { id: 'learn-more', kind: 'external', label: 'Learn more', href: 'https://www.anthropic.com/claude' },
  { id: 'logout', kind: 'action', label: 'Log out', action: 'logout-all-devices', runningLabel: 'Working...' },
];

type SidebarSearchResult = {
  id: string;
  kind: 'conversation' | 'project';
  title: string;
  subtitle: string;
};

type ModalDialogOptions = {
  active?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  lockScroll?: boolean;
  restoreFocus?: boolean;
  restoreFocusRef?: RefObject<HTMLElement | null>;
  onEscape?: () => void;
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
const useModalLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function useModalDialog(containerRef: RefObject<HTMLElement | null>, options: ModalDialogOptions = {}) {
  const { active = true, initialFocusRef, lockScroll = true, onEscape, restoreFocus = true, restoreFocusRef } = options;
  const modalTokenRef = useRef(Symbol('aui-modal'));
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useModalLayoutEffect(() => {
    if (!active) return undefined;

    const token = modalTokenRef.current;
    modalStack.push(token);

    return () => {
      const index = modalStack.lastIndexOf(token);
      if (index >= 0) modalStack.splice(index, 1);
    };
  }, [active]);

  useModalLayoutEffect(() => {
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

  useModalLayoutEffect(() => {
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

function focusInitialModalElement(container: HTMLElement, initialFocusElement: HTMLElement | null) {
  if (container.contains(document.activeElement)) return;

  const focusTarget = initialFocusElement && isElementFocusable(initialFocusElement) ? initialFocusElement : getFocusableElements(container)[0] ?? container;
  focusTarget.focus();
}

function restoreModalFocus(element: HTMLElement) {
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

function reportAsyncActionError(error: unknown) {
  console.error('Assistant workspace action failed.', error);
}

function runAsyncAction(action: () => MaybePromise<unknown>) {
  void Promise.resolve().then(action).catch(reportAsyncActionError);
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

function useMenuKeyboard(menuRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return undefined;

    const animationFrame = window.requestAnimationFrame(() => {
      if (!menu.contains(document.activeElement)) getMenuItems(menu)[0]?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      const items = getMenuItems(menu);
      if (!items.length) return;

      const currentIndex = Math.max(0, items.indexOf(document.activeElement as HTMLElement));
      let nextIndex = currentIndex;

      if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
      else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = items.length - 1;
      else return;

      event.preventDefault();
      items[nextIndex]?.focus();
    };

    menu.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      menu.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuRef]);
}

function getMenuItems(menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLElement>(menuFocusableSelector)).filter(isElementFocusable);
}

function optionDomId(prefix: string, id: string, index: number) {
  return `${prefix}-${index}-${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

const claudeLogoPath =
  'M39.504 21.2643C37.688 21.2643 36.06 20.9003 34.62 20.1723C33.18 19.4443 32.048 18.4163 31.224 17.0883C30.408 15.7603 30 14.2243 30 12.4803C30 10.6563 30.412 9.03233 31.236 7.60833C32.06 6.17633 33.196 5.06833 34.644 4.28433C36.1 3.49233 37.74 3.09633 39.564 3.09633C40.692 3.09633 41.82 3.22033 42.948 3.46833C44.084 3.71633 45.072 4.09633 45.912 4.60833V8.56833H44.832C44.536 7.16833 43.96 6.12433 43.104 5.43633C42.256 4.74833 41.076 4.40433 39.564 4.40433C38.164 4.40433 36.996 4.73233 36.06 5.38833C35.132 6.03633 34.444 6.93633 33.996 8.08833C33.548 9.24033 33.324 10.5643 33.324 12.0603C33.324 13.5483 33.576 14.8883 34.08 16.0803C34.584 17.2723 35.328 18.2163 36.312 18.9123C37.296 19.6003 38.476 19.9443 39.852 19.9443C40.796 19.9443 41.608 19.7483 42.288 19.3563C42.968 18.9643 43.54 18.4363 44.004 17.7723C44.468 17.1003 44.908 16.2803 45.324 15.3123H46.464L45.684 19.6803C44.892 20.2003 43.936 20.5963 42.816 20.8683C41.704 21.1323 40.6 21.2643 39.504 21.2643ZM47.964 21.0003V19.9563C48.356 19.9003 48.668 19.8403 48.9 19.7763C49.14 19.7043 49.332 19.5883 49.476 19.4283C49.628 19.2683 49.704 19.0443 49.704 18.7563V5.83233L47.964 5.08833V4.28433L51.612 2.73633H52.56V18.7563C52.56 19.0523 52.632 19.2803 52.776 19.4403C52.928 19.6003 53.12 19.7123 53.352 19.7763C53.592 19.8403 53.912 19.9003 54.312 19.9563V21.0003H47.964ZM59.028 21.2643C58.38 21.2643 57.792 21.1363 57.264 20.8803C56.736 20.6243 56.32 20.2563 56.016 19.7763C55.712 19.2963 55.56 18.7363 55.56 18.0963C55.56 17.1203 55.86 16.3443 56.46 15.7683C57.068 15.1843 57.916 14.7403 59.004 14.4363L63.24 13.2363V11.7123C63.24 10.8883 63.048 10.2523 62.664 9.80433C62.288 9.34833 61.708 9.12033 60.924 9.12033C60.228 9.12033 59.704 9.33233 59.352 9.75633C59.008 10.1723 58.836 10.7483 58.836 11.4843V12.6123H56.988C56.764 12.4683 56.588 12.2763 56.46 12.0363C56.34 11.7883 56.28 11.5163 56.28 11.2203C56.28 10.5563 56.516 9.98833 56.988 9.51633C57.46 9.03633 58.06 8.67633 58.788 8.43633C59.516 8.19633 60.256 8.07633 61.008 8.07633C62.592 8.07633 63.836 8.44033 64.74 9.16833C65.644 9.89633 66.096 11.0003 66.096 12.4803V18.5403C66.096 18.8603 66.168 19.1043 66.312 19.2723C66.456 19.4403 66.644 19.5603 66.876 19.6323C67.116 19.6963 67.44 19.7563 67.848 19.8123V20.8563C67.536 20.9683 67.208 21.0563 66.864 21.1203C66.528 21.1843 66.204 21.2163 65.892 21.2163C65.148 21.2163 64.548 21.0483 64.092 20.7123C63.644 20.3683 63.372 19.8643 63.276 19.2003C62.716 19.8643 62.08 20.3763 61.368 20.7363C60.664 21.0883 59.884 21.2643 59.028 21.2643ZM60.444 19.3443C60.948 19.3443 61.44 19.2283 61.92 18.9963C62.408 18.7563 62.848 18.4403 63.24 18.0483V14.3403L60.168 15.2523C59.592 15.4283 59.152 15.7003 58.848 16.0683C58.544 16.4363 58.392 16.9003 58.392 17.4603C58.392 17.8203 58.48 18.1443 58.656 18.4323C58.832 18.7203 59.076 18.9443 59.388 19.1043C59.7 19.2643 60.052 19.3443 60.444 19.3443ZM73.608 21.2643C72.32 21.2643 71.356 20.9283 70.716 20.2563C70.084 19.5843 69.768 18.6363 69.768 17.4123V10.9083L68.016 10.2603L68.112 9.45633L71.664 8.07633H72.624V16.9323C72.624 17.6923 72.812 18.2563 73.188 18.6243C73.564 18.9923 74.14 19.1763 74.916 19.1763C75.428 19.1763 75.964 19.0603 76.524 18.8283C77.084 18.5883 77.6 18.2803 78.072 17.9043V10.9083L76.32 10.2603V9.45633L79.98 8.07633H80.928V17.8323C80.928 18.1523 81 18.4003 81.144 18.5763C81.288 18.7443 81.476 18.8643 81.708 18.9363C81.948 19.0083 82.272 19.0723 82.68 19.1283V20.1603L79.02 21.1803H78.072V19.0803C77.44 19.7363 76.728 20.2643 75.936 20.6643C75.144 21.0643 74.368 21.2643 73.608 21.2643ZM89.328 21.2643C88.264 21.2643 87.312 21.0083 86.472 20.4963C85.632 19.9763 84.976 19.2683 84.504 18.3723C84.032 17.4763 83.796 16.4843 83.796 15.3963C83.796 13.9643 84.08 12.6963 84.648 11.5923C85.224 10.4883 86.032 9.62833 87.072 9.01233C88.112 8.38833 89.32 8.07633 90.696 8.07633C91.12 8.07633 91.556 8.12433 92.004 8.22033C92.46 8.30833 92.896 8.43633 93.312 8.60433V5.82033L91.56 5.08833V4.28433L95.22 2.73633H96.168V17.8323C96.168 18.1523 96.24 18.4003 96.384 18.5763C96.536 18.7443 96.728 18.8643 96.96 18.9363C97.2 19.0083 97.52 19.0723 97.92 19.1283V20.1603L94.26 21.1803H93.312V19.5843C92.752 20.1123 92.132 20.5243 91.452 20.8203C90.78 21.1163 90.072 21.2643 89.328 21.2643ZM90.504 19.3323C90.976 19.3323 91.456 19.2363 91.944 19.0443C92.432 18.8523 92.888 18.5883 93.312 18.2523V10.3563C92.584 9.76433 91.776 9.46833 90.888 9.46833C89.992 9.46833 89.236 9.69633 88.62 10.1523C88.004 10.6083 87.54 11.2283 87.228 12.0123C86.924 12.7883 86.772 13.6563 86.772 14.6163C86.772 15.5283 86.908 16.3403 87.18 17.0523C87.452 17.7563 87.868 18.3123 88.428 18.7203C88.988 19.1283 89.68 19.3323 90.504 19.3323ZM105.252 21.2643C104.068 21.2643 103.004 20.9883 102.06 20.4363C101.116 19.8843 100.376 19.1163 99.84 18.1323C99.304 17.1483 99.036 16.0443 99.036 14.8203C99.036 13.5563 99.308 12.4123 99.852 11.3883C100.404 10.3563 101.156 9.54833 102.108 8.96433C103.068 8.37233 104.136 8.07633 105.312 8.07633C106.216 8.07633 107.048 8.26433 107.808 8.64033C108.568 9.01633 109.2 9.54433 109.704 10.2243C110.216 10.9043 110.552 11.6883 110.712 12.5763L101.928 15.2883C102.168 16.4003 102.644 17.2763 103.356 17.9163C104.076 18.5563 104.968 18.8763 106.032 18.8763C106.92 18.8763 107.716 18.6523 108.42 18.2043C109.124 17.7483 109.748 17.0603 110.292 16.1403L111.228 16.4403C111.012 17.4003 110.62 18.2443 110.052 18.9723C109.484 19.7003 108.784 20.2643 107.952 20.6643C107.128 21.0643 106.228 21.2643 105.252 21.2643ZM107.628 12.2043C107.516 11.6523 107.324 11.1683 107.052 10.7523C106.788 10.3283 106.46 10.0003 106.068 9.76833C105.676 9.53633 105.244 9.42033 104.772 9.42033C104.18 9.42033 103.656 9.60033 103.2 9.96033C102.752 10.3123 102.4 10.8163 102.144 11.4723C101.896 12.1203 101.772 12.8723 101.772 13.7283C101.772 13.8803 101.776 13.9963 101.784 14.0763L107.628 12.2043Z';

export function AssistantWorkspace(props: AssistantWorkspaceComponentProps) {
  const {
  route,
  sidebarOpen,
  composerValue,
  activeMenu,
  messages,
  conversations,
  archivedConversations,
  projects,
  sidebarProjects,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  artifacts,
  connectors,
  skills,
  plugins,
  sharedChats,
  attachments,
  attachmentUploads,
  accountSessions,
  capabilities,
  codeBranches,
  codeRepositories,
  settings,
  models,
  activeConversationId,
  activeProjectId,
  activeArtifactId,
  isSending,
  isWorkspaceLoading,
  isIncognito,
  workspaceError,
  settingsModalOpen,
  settingsModalSection,
  searchQuery,
  projectSortMode,
  customizeView,
  selectedRouteItemIds,
  projectSyncSources,
  onRouteChange,
  onSidebarOpenChange,
  onSearchChange,
  onProjectSortChange,
  onComposerChange,
  onMenuChange,
  onSendMessage,
  onIncognitoChange,
  onSuggestionSelect,
  onAttachmentCancel,
  onAttachmentCreate,
  onAttachmentDownload,
  onAttachmentRemove,
  onAttachmentRetry,
  onConversationSelect,
  onConversationRename,
  onConversationMoveToProject,
  onConversationStar,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationShare,
  onSharedChatRevoke,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
  onArtifactSelect,
  onArtifactSave,
  onArtifactDownload,
  onArtifactsDownload,
  onArtifactArchive,
  onArtifactDelete,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectUpdate,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onConnectorDirectoryBrowse,
  onProjectCustomConnectorOpen,
  onProjectCustomConnectorSubmit,
  onCustomConnectorOpen,
  onCustomConnectorSubmit,
  onProjectSelect,
  onProjectStar,
  onProjectArchive,
  onProjectDelete,
  onArtifactCreate,
  onSettingsModalChange,
  onSettingsSectionChange,
  onRouteItemSelectionChange,
  onRouteSelectionSelectAll,
  onRouteSelectionClear,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionDelete,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onSettingsSave,
  onSettingsPatch,
  onSettingsDataExport,
  onSettingsAction,
} = normalizeAssistantWorkspaceProps(props);
  const showingConversation = route === 'new' || (route === 'chats' && Boolean(activeConversationId && messages.length));
  const [sidebarSearchOpen, setSidebarSearchOpen] = useState(false);
  const resolvedTheme = useResolvedTheme(settings.theme);
  const [shareDialogState, setShareDialogState] = useState<
    | { status: 'idle' }
    | { status: 'sharing' }
    | { status: 'complete'; sharedChat: WorkspaceSharedChat }
    | { status: 'error'; message: string }
  >({ status: 'idle' });

  const shareConversation = async (nextConversationId: string): Promise<WorkspaceSharedChat> => {
    setShareDialogState({ status: 'sharing' });

    try {
      const sharedChat = await onConversationShare(nextConversationId);
      setShareDialogState({ status: 'complete', sharedChat });
      return sharedChat;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Share request failed.';
      setShareDialogState({ status: 'error', message });
      throw new Error(message);
    }
  };

  const revokeSharedChat = async (sharedChatId: string) => {
    try {
      setShareDialogState({ status: 'complete', sharedChat: await onSharedChatRevoke(sharedChatId) });
    } catch (error) {
      setShareDialogState({ status: 'error', message: error instanceof Error ? error.message : 'Revoke request failed.' });
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      const shortcutModifier = event.metaKey || event.ctrlKey;

      if (event.key === 'Escape') {
        if (sidebarSearchOpen) {
          event.preventDefault();
          setSidebarSearchOpen(false);
          return;
        }

        if (activeMenu) {
          event.preventDefault();
          onMenuChange(null);
          return;
        }

        if (activeArtifactId) {
          event.preventDefault();
          onArtifactSelect(null);
          return;
        }

        if (sidebarOpen) {
          event.preventDefault();
          onSidebarOpenChange(false);
        }
      }

      if (!shortcutModifier) return;

      if (event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        onRouteChange('new');
        return;
      }

      if (event.shiftKey && (event.key === ',' || event.code === 'Comma')) {
        event.preventDefault();
        onSettingsModalChange(true, 'general');
        return;
      }

      if (!isTyping && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSidebarSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeArtifactId,
    activeMenu,
    onArtifactSelect,
    onMenuChange,
    onRouteChange,
    onSettingsModalChange,
    onSidebarOpenChange,
    route,
    settingsModalOpen,
    showingConversation,
    sidebarSearchOpen,
    sidebarOpen,
  ]);

  const anthropicIconFontReady = useAnthropicIconFontReady();
  const isMobileSidebarMode = useMobileSidebarMode();
  const effectiveSidebarOpen = isIncognito ? false : sidebarOpen;
  const mobileDrawerCoveringMain = isMobileSidebarMode && effectiveSidebarOpen;
  const mobileSidebarPriorFocusRef = useRef<HTMLElement | null>(null);
  const mobileSidebarWasOpenRef = useRef(false);

  useEffect(() => {
    if (!isMobileSidebarMode) {
      mobileSidebarWasOpenRef.current = false;
      mobileSidebarPriorFocusRef.current = null;
      return;
    }

    if (isIncognito) {
      mobileSidebarWasOpenRef.current = false;
      mobileSidebarPriorFocusRef.current = null;
      return;
    }

    if (effectiveSidebarOpen && !mobileSidebarWasOpenRef.current) {
      const activeElement = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      mobileSidebarPriorFocusRef.current = activeElement && !activeElement.closest('.aui-side-nav') ? activeElement : null;
      requestAnimationFrame(() => {
        const focusTarget =
          document.querySelector<HTMLElement>('.aui-side-actions button[aria-label="Search"]') ??
          document.querySelector<HTMLElement>(
            '.aui-side-nav button:not([disabled]), .aui-side-nav a[href], .aui-side-nav input:not([disabled]), .aui-side-nav [tabindex]:not([tabindex="-1"])',
          );
        focusTarget?.focus();
      });
    }

    if (!effectiveSidebarOpen && mobileSidebarWasOpenRef.current) {
      const restoreTarget = mobileSidebarPriorFocusRef.current;
      requestAnimationFrame(() => {
        if (restoreTarget?.isConnected && restoreTarget !== document.body) {
          restoreTarget.focus();
          return;
        }
        document.querySelector<HTMLElement>('.aui-mobile-sidebar-opener')?.focus();
      });
      mobileSidebarPriorFocusRef.current = null;
    }

    mobileSidebarWasOpenRef.current = effectiveSidebarOpen;
  }, [effectiveSidebarOpen, isIncognito, isMobileSidebarMode]);

  return (
    <div
      className={`aui-root aui-workspace ${effectiveSidebarOpen ? 'is-sidebar-open' : ''} ${isIncognito ? 'is-incognito' : ''}`}
      data-color-theme={settings.colorTheme}
      data-high-contrast-dark={settings.highContrastDarkThemeEnabled || undefined}
      data-motion={settings.motion}
      data-resolved-theme={resolvedTheme}
      data-theme={settings.theme}
    >
      {!isIncognito && !effectiveSidebarOpen ? (
        <button className="aui-mobile-sidebar-opener" type="button" aria-label="Open sidebar" onClick={() => onSidebarOpenChange(true)}>
          <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.sidebarOpenToggle} />
        </button>
      ) : null}
      {!isIncognito && effectiveSidebarOpen ? (
        <button className="aui-sidebar-scrim" type="button" aria-label="Close sidebar" onClick={() => onSidebarOpenChange(false)} />
      ) : null}
      {!isIncognito ? (
        <WorkspaceSidebar
          activeConversationId={activeConversationId}
          activeProjectId={activeProjectId}
          capabilities={capabilities}
          conversations={conversations}
          projects={projects}
          route={route}
          settings={settings}
          sidebarProjects={sidebarProjects}
          sidebarOpen={effectiveSidebarOpen}
          searchDialogOpen={sidebarSearchOpen}
          onConversationSelect={onConversationSelect}
          onConversationRename={onConversationRename}
          onConversationArchive={onConversationArchive}
          onConversationDelete={onConversationDelete}
          onConversationShare={shareConversation}
          onProjectSelect={onProjectSelect}
          onRouteChange={onRouteChange}
          onSearchDialogOpenChange={setSidebarSearchOpen}
          onSettingsAction={onSettingsAction}
          onSettingsModalChange={onSettingsModalChange}
          onSidebarOpenChange={onSidebarOpenChange}
          isMobileSidebarMode={isMobileSidebarMode}
        />
      ) : null}
      <main
        className="aui-workspace-main"
        aria-hidden={mobileDrawerCoveringMain ? 'true' : undefined}
        data-mobile-drawer-covered={mobileDrawerCoveringMain ? 'true' : undefined}
        inert={mobileDrawerCoveringMain}
      >
        {route === 'new' ? (
        <button
          className="aui-incognito"
          type="button"
          aria-label={isIncognito ? 'Exit incognito' : 'Use incognito'}
          data-state={isIncognito ? 'active' : 'idle'}
          onClick={() => onIncognitoChange(!isIncognito)}
        >
          <IncognitoGlyph active={isIncognito} />
        </button>
        ) : null}
        <WorkspaceStatus isLoading={isWorkspaceLoading} message={workspaceError} />
        {showingConversation ? (
          <NewChatSurface
            activeMenu={activeMenu}
            activeConversationId={activeConversationId}
            activeProjectId={activeProjectId}
            artifacts={artifacts}
            attachmentUploads={attachmentUploads}
            attachments={attachments}
            composerValue={composerValue}
            isSending={isSending}
            isIncognito={isIncognito}
            messages={messages}
            models={models}
            projectKnowledge={projectKnowledge}
            conversations={conversations}
            projects={projects}
            settings={settings}
            onAttachmentCancel={onAttachmentCancel}
            onAttachmentCreate={onAttachmentCreate}
            onAttachmentDownload={onAttachmentDownload}
            onAttachmentRemove={onAttachmentRemove}
            onAttachmentRetry={onAttachmentRetry}
            onArtifactSelect={onArtifactSelect}
            onArtifactDownload={onArtifactDownload}
            onArtifactsDownload={onArtifactsDownload}
            onComposerChange={onComposerChange}
            onMenuChange={onMenuChange}
            onConnectorBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}
            onSkillsBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('skills'))}
            onPluginsBrowse={() => onRouteChange('customize', workspaceHrefForCustomizeView('overview'))}
            onMessageEdit={onMessageEdit}
            onConversationRename={onConversationRename}
            onConversationMoveToProject={onConversationMoveToProject}
            onConversationStar={onConversationStar}
            onConversationArchive={onConversationArchive}
            onConversationDelete={onConversationDelete}
            onConversationShare={shareConversation}
            onMessageFeedback={onMessageFeedback}
            onMessageReadAloud={onMessageReadAloud}
            onMessageRetry={onMessageRetry}
            onMessageVersionChange={onMessageVersionChange}
            onSendMessage={onSendMessage}
            onSettingsModalChange={onSettingsModalChange}
            onSettingsPatch={onSettingsPatch}
            onSuggestionSelect={onSuggestionSelect}
          />
        ) : (
          route === 'customize' && customizeView === 'skills' ? (
            <SkillsSurface
            connectors={connectors}
            skills={skills}
            plugins={plugins}
            onConnectorCreate={onConnectorCreate}
            onConnectorStatusChange={onConnectorStatusChange}
            onRouteChange={onRouteChange}
            onSkillCreate={onSkillCreate}
            onSkillStatusChange={onSkillStatusChange}
            onPluginCreate={onPluginCreate}
            onPluginStatusChange={onPluginStatusChange}
          />
          ) : route === 'customize' && customizeView === 'connectors' ? (
            <ConnectorsSurface
            connectors={connectors}
            skills={skills}
            plugins={plugins}
            onConnectorCreate={onConnectorCreate}
            onConnectorDirectoryBrowse={onConnectorDirectoryBrowse}
            onConnectorStatusChange={onConnectorStatusChange}
            onCustomConnectorOpen={onCustomConnectorOpen}
            onCustomConnectorSubmit={onCustomConnectorSubmit}
            onRouteChange={onRouteChange}
            onSkillCreate={onSkillCreate}
            onSkillStatusChange={onSkillStatusChange}
            onPluginCreate={onPluginCreate}
            onPluginStatusChange={onPluginStatusChange}
          />
          ) : route === 'code' || route === 'design' ? (
          <ProductSurface
            activeMenu={activeMenu}
            activeConversationId={activeConversationId}
            codeBranches={codeBranches}
            codeRepositories={codeRepositories}
            composerValue={composerValue}
            isSending={isSending}
            messages={messages}
            models={models}
            route={route}
            settings={settings}
            onComposerChange={onComposerChange}
            onMenuChange={onMenuChange}
            onRouteChange={onRouteChange}
            onSendMessage={onSendMessage}
            onSettingsPatch={onSettingsPatch}
          />
          ) : (
          <RouteSurface
            activeMenu={activeMenu}
            activeArtifactId={activeArtifactId}
            activeProjectId={activeProjectId}
            artifacts={artifacts}
            composerValue={composerValue}
            conversations={conversations}
            archivedConversations={archivedConversations}
            customizeView={customizeView}
            isSending={isSending}
            projectConversations={projectConversations}
            projectKnowledge={projectKnowledge}
            projectKnowledgeStats={projectKnowledgeStats}
            projectAccess={projectAccess}
            projectSyncSources={projectSyncSources}
            projects={projects}
            route={route}
            searchQuery={searchQuery}
            projectSortMode={projectSortMode}
            selectedRouteItemIds={selectedRouteItemIds}
            settings={settings}
            connectors={connectors}
            skills={skills}
            plugins={plugins}
            models={models}
            onArtifactCreate={onArtifactCreate}
            onArtifactSelect={onArtifactSelect}
            onArtifactSave={onArtifactSave}
            onArtifactDownload={onArtifactDownload}
            onArtifactsDownload={onArtifactsDownload}
            onArtifactArchive={onArtifactArchive}
            onArtifactDelete={onArtifactDelete}
            onComposerChange={onComposerChange}
            onConversationSelect={onConversationSelect}
            onConversationRename={onConversationRename}
            onConversationArchive={onConversationArchive}
            onConversationRestore={onConversationRestore}
            onConversationDelete={onConversationDelete}
            onConversationShare={shareConversation}
            onConversationStar={onConversationStar}
            onProjectCreate={onProjectCreate}
            onProjectCreateOpen={onProjectCreateOpen}
            onProjectUpdate={onProjectUpdate}
            onProjectKnowledgeCreate={onProjectKnowledgeCreate}
            onProjectKnowledgeDelete={onProjectKnowledgeDelete}
            onProjectGitHubBrowse={onProjectGitHubBrowse}
            onProjectDirectoryBrowse={onProjectDirectoryBrowse}
            onProjectDirectoryConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
            onProjectCustomConnectorOpen={onProjectCustomConnectorOpen}
            onProjectCustomConnectorSubmit={onProjectCustomConnectorSubmit}
            onProjectSelect={onProjectSelect}
            onProjectGitHubImport={onProjectGitHubImport}
            onProjectStar={onProjectStar}
            onProjectArchive={onProjectArchive}
            onProjectDelete={onProjectDelete}
            onConnectorCreate={onConnectorCreate}
            onConnectorStatusChange={onConnectorStatusChange}
            onSkillCreate={onSkillCreate}
            onSkillStatusChange={onSkillStatusChange}
            onPluginCreate={onPluginCreate}
            onPluginStatusChange={onPluginStatusChange}
            onRouteChange={onRouteChange}
            onSearchChange={onSearchChange}
            onProjectSortChange={onProjectSortChange}
            onSettingsModalChange={onSettingsModalChange}
            onMenuChange={onMenuChange}
            onRouteItemSelectionChange={onRouteItemSelectionChange}
            onRouteSelectionArchive={onRouteSelectionArchive}
            onRouteSelectionRestore={onRouteSelectionRestore}
            onRouteSelectionClear={onRouteSelectionClear}
            onRouteSelectionDelete={onRouteSelectionDelete}
            onRouteSelectionSelectAll={onRouteSelectionSelectAll}
            onSendMessage={onSendMessage}
            onSettingsPatch={onSettingsPatch}
          />
          )
        )}
      </main>
      {settingsModalOpen ? (
        <SettingsDialog
          accountSessions={accountSessions}
          activeSection={settingsModalSection}
          connectors={connectors}
          plugins={plugins}
          settings={settings}
          skills={skills}
          models={models}
          onClose={() => onSettingsModalChange(false)}
          onCustomizeBrowse={(view) => {
            onSettingsModalChange(false);
            onRouteChange('customize', workspaceHrefForCustomizeView(view));
          }}
          onSave={onSettingsSave}
          onSectionChange={onSettingsSectionChange}
          onDataExport={onSettingsDataExport}
          onSettingsAction={onSettingsAction}
        />
      ) : null}
      {shareDialogState.status !== 'idle' ? (
        <ShareDialog
          state={shareDialogState}
          onClose={() => setShareDialogState({ status: 'idle' })}
          onRevoke={(sharedChatId) => void revokeSharedChat(sharedChatId)}
        />
      ) : null}
    </div>
  );
}

function normalizeAssistantWorkspaceProps(props: AssistantWorkspaceComponentProps): AssistantWorkspaceProps {
  if ('shell' in props) {
    return {
      ...props.shell,
      ...props.chat,
      ...props.projects,
      ...props.settings,
      ...props.artifacts,
      ...props.directory,
    };
  }

  return props;
}

export const Composer = memo(function Composer({
  ariaLabel = 'Composer',
  attachmentsSlot,
  disabled = false,
  footer = null,
  placeholder = 'Write your prompt to Claude',
  statusSlot,
  submitMode = 'mod-enter',
  textareaTestId,
  value,
  variant = 'chat',
  onChange,
  onSubmit,
}: ComposerProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitComposer = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Message request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SharedClaudeComposer
      ariaLabel={ariaLabel}
      attachmentsSlot={attachmentsSlot}
      disabled={disabled || submitting}
      footer={footer}
      placeholder={placeholder}
      statusSlot={submitError ? <p role="alert">{submitError}</p> : statusSlot}
      submitMode={submitMode}
      textareaTestId={textareaTestId}
      value={value}
      variant={variant}
      onChange={onChange}
      onSubmit={() => void submitComposer()}
    />
  );
});

export const Transcript = memo(function Transcript(props: TranscriptProps) {
  return <MessageTranscript {...props} />;
});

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
  const computedAriaLabel = ariaLabel ?? (typeof title === 'string' && !ariaLabelledBy ? title : ariaLabelledBy ? undefined : 'Dialog');
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, { onEscape: onClose });

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className={className ? `aui-share-dialog ${className}` : 'aui-share-dialog'}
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
              <button type="button" aria-label="Close dialog" onClick={onClose}>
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

export const Menu = memo(function Menu({ ariaLabel, children, className, role = 'group', onMouseLeave }: MenuProps) {
  return (
    <div className={className ? `aui-popover ${className}` : 'aui-popover'} role={role} aria-label={ariaLabel} onMouseLeave={onMouseLeave}>
      {children}
    </div>
  );
});

export const RouteList = memo(function RouteList({
  ariaLabel = 'Items',
  emptyLabel = 'No items',
  items,
  selectedItemIds,
  onItemSelect,
  onItemSelectionChange,
}: RouteListProps) {
  const selectedIds = useMemo(() => new Set(selectedItemIds ?? []), [selectedItemIds]);
  const renderItemContent = (item: WorkspaceListItem) => (
    <>
      <h2>{item.title}</h2>
      <p>{item.subtitle}</p>
      {item.meta ? <small>{item.meta}</small> : null}
    </>
  );

  return (
    <div className="aui-route-grid" role={items.length ? 'list' : undefined} aria-label={items.length ? ariaLabel : undefined}>
      {items.length ? (
        items.map((item) => (
          <article key={item.id} className="aui-route-card" data-selected={selectedIds.has(item.id) ? 'true' : undefined} role="listitem">
            {onItemSelectionChange ? (
              <label className="aui-route-select">
                <input
                  type="checkbox"
                  aria-label={`Select ${item.title}`}
                  checked={selectedIds.has(item.id)}
                  onChange={(event) => onItemSelectionChange(item.id, event.currentTarget.checked)}
                />
              </label>
            ) : null}
            {onItemSelect ? (
              <button type="button" onClick={() => onItemSelect(item)}>
                {renderItemContent(item)}
              </button>
            ) : (
              <div>{renderItemContent(item)}</div>
            )}
          </article>
        ))
      ) : (
        <p className="aui-route-empty">{emptyLabel}</p>
      )}
    </div>
  );
});

export function AssistantSharedChatPage({
  error,
  loading,
  messages,
  sharedChat,
  onNewChat,
  onOpenOriginal,
}: AssistantSharedChatPageProps) {
  const revoked = Boolean(sharedChat?.revokedAt);
  const title = sharedChat?.title ?? 'Shared chat';
  const meta = sharedChat
    ? [
        `${messages.length} message${messages.length === 1 ? '' : 's'}`,
        `Shared ${formatShortDate(sharedChat.createdAt)}`,
        revoked ? `Revoked ${formatShortDate(sharedChat.revokedAt ?? sharedChat.updatedAt)}` : 'Anyone with the link can view',
      ]
    : ['Shared chat'];

  return (
    <main className="aui-root aui-shared-page" aria-label="Shared chat">
      <header className="aui-shared-topbar">
        <a className="aui-shared-brand" href="/new" onClick={(event) => handleSharedChatNav(event, onNewChat)}>
          <span className="aui-brand-mark" aria-hidden="true" />
          <span>Claude</span>
        </a>
        <button className="aui-shared-top-button" type="button" onClick={onNewChat}>
          <Plus size={15} />
          New chat
        </button>
      </header>

      <section className="aui-shared-shell">
        {loading ? (
          <SharedChatStatus title="Loading shared chat" detail="Fetching the read-only transcript." />
        ) : error ? (
          <SharedChatStatus title="Shared chat unavailable" detail={error} actionLabel="Start a new chat" onAction={onNewChat} />
        ) : revoked ? (
          <SharedChatStatus
            title="This shared chat is no longer available"
            detail="The shared-chat link was revoked from Settings or the share dialog."
            actionLabel="Start a new chat"
            onAction={onNewChat}
          />
        ) : (
          <>
            <div className="aui-shared-titlebar">
              <p>Shared chat</p>
              <h1>{title}</h1>
              <div className="aui-shared-meta" aria-label="Shared chat metadata">
                {meta.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              {onOpenOriginal ? (
                <button className="aui-shared-open-original" type="button" onClick={onOpenOriginal}>
                  <MessageCircle size={15} />
                  Open in workspace
                </button>
              ) : null}
            </div>
            {messages.length ? (
              <MessageTranscript messages={messages} readOnly />
            ) : (
              <SharedChatStatus title="No messages in this shared chat" detail="The link is active, but the conversation does not contain saved messages yet." />
            )}
          </>
        )}
      </section>
    </main>
  );
}

function WorkspaceSidebar({
  activeConversationId,
  activeProjectId,
  capabilities,
  conversations,
  projects,
  route,
  settings,
  sidebarProjects,
  sidebarOpen,
  searchDialogOpen,
  onConversationSelect,
  onConversationRename,
  onConversationArchive,
  onConversationDelete,
  onConversationShare,
  onProjectSelect,
  onRouteChange,
  onSearchDialogOpenChange,
  onSettingsAction,
  onSettingsModalChange,
  onSidebarOpenChange,
  isMobileSidebarMode,
}: Pick<
  AssistantWorkspaceProps,
  | 'activeConversationId'
  | 'activeProjectId'
  | 'capabilities'
  | 'conversations'
  | 'projects'
  | 'route'
  | 'settings'
  | 'sidebarProjects'
  | 'sidebarOpen'
  | 'onConversationSelect'
  | 'onConversationRename'
  | 'onConversationArchive'
  | 'onConversationDelete'
  | 'onConversationShare'
  | 'onProjectSelect'
  | 'onRouteChange'
  | 'onSettingsAction'
  | 'onSettingsModalChange'
  | 'onSidebarOpenChange'
> & {
  isMobileSidebarMode: boolean;
  searchDialogOpen: boolean;
  onSearchDialogOpenChange: (open: boolean) => void;
}) {
  const [openRecentMenuId, setOpenRecentMenuId] = useState<string | null>(null);
  const [recentGroupMenuOpen, setRecentGroupMenuOpen] = useState(false);
  const [recentGroupMode, setRecentGroupMode] = useState<SidebarRecentGroupMode>('none');
  const [recentsExpanded, setRecentsExpanded] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accountActionState, setAccountActionState] = useState<SidebarAccountActionState>({ status: 'idle' });
  const recentSections = groupSidebarConversations(conversations.slice(0, 16), recentGroupMode);
  const enabledPrimaryNav = primaryNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities));
  const enabledProductNav = productNav.filter((item) => workspaceRouteEnabledByCapabilities(item.route, capabilities));
  const accountName = settings.displayName || settings.fullName || 'Claude user';
  const accountEmail = settings.email || defaultSettingsState.email;
  const accountPlanLabel = settingsPlanHeading(settings.plan);
  const anthropicIconFontReady = useAnthropicIconFontReady();
  const mobileSidebarHidden = isMobileSidebarMode && !sidebarOpen;
  const runAccountAction = async (action: WorkspaceSettingsActionId) => {
    setAccountActionState({ status: 'running' });

    try {
      setAccountActionState({ status: 'complete', receipt: await onSettingsAction(action) });
    } catch (error) {
      setAccountActionState({ status: 'error', message: error instanceof Error ? error.message : 'Account action failed.' });
    }
  };

  useEffect(() => {
    if (sidebarOpen) return;

    setAccountMenuOpen(false);
  }, [sidebarOpen]);

  useEffect(() => {
    if (sidebarOpen) return;

    setOpenRecentMenuId(null);
    setRecentGroupMenuOpen(false);
    if (searchDialogOpen) onSearchDialogOpenChange(false);
  }, [onSearchDialogOpenChange, searchDialogOpen, sidebarOpen]);

  return (
    <nav
      className="aui-side-nav"
      aria-label="Sidebar"
      aria-hidden={mobileSidebarHidden ? 'true' : undefined}
      data-mobile-hidden={mobileSidebarHidden ? 'true' : undefined}
      inert={mobileSidebarHidden}
    >
      <div className="aui-side-top">
        <a className="aui-side-brand" href="/new" onClick={(event) => handleRouteClick(event, 'new', onRouteChange)}>
          <ClaudeLogo />
        </a>
        <div className="aui-side-actions">
          {sidebarOpen ? (
            <button
              className="aui-side-icon"
              type="button"
              aria-label="Search"
              aria-controls="aui-sidebar-search-dialog"
              aria-expanded={searchDialogOpen}
              onClick={() => {
                setOpenRecentMenuId(null);
                setRecentGroupMenuOpen(false);
                setAccountMenuOpen(false);
                onSearchDialogOpenChange(true);
              }}
            >
              <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.search} />
            </button>
          ) : null}
          <button
            className="aui-side-icon"
            type="button"
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            onClick={() => onSidebarOpenChange(!sidebarOpen)}
          >
            <SidebarGlyphIcon
              fontReady={anthropicIconFontReady}
              spec={sidebarOpen ? sidebarActionIcons.sidebarToggle : sidebarActionIcons.sidebarOpenToggle}
            />
          </button>
        </div>
      </div>

      <div className="aui-side-list">
        {enabledPrimaryNav.map((item) => (
          <NavButton
            key={item.route}
            active={item.route !== 'new' && route === item.route}
            icon={item.icon}
            iconFontReady={anthropicIconFontReady}
            label={item.label}
            route={item.route}
            shortcut={item.shortcut}
            sidebarOpen={sidebarOpen}
            onRouteChange={onRouteChange}
          />
        ))}
      </div>

      {!sidebarOpen && enabledProductNav.length ? (
        <div className="aui-side-section">
          <SidebarSectionToggle
            expanded={true}
            label="Products"
            sidebarOpen={sidebarOpen}
            onToggle={() => undefined}
          />
          {enabledProductNav.map((item) => (
            <NavProduct
              key={item.route}
              active={route === item.route}
              icon={item.icon}
              iconFontReady={anthropicIconFontReady}
              label={item.label}
              route={item.route}
              sidebarOpen={sidebarOpen}
              trailing={item.trailing}
              onRouteChange={onRouteChange}
            />
          ))}
        </div>
      ) : null}

      {sidebarOpen && conversations.length ? (
        <div className="aui-side-recent">
          <div className="aui-side-recent-header">
            <SidebarSectionToggle
              expanded={recentsExpanded}
              label="Recents"
              sidebarOpen={sidebarOpen}
              onToggle={() => setRecentsExpanded((expanded) => !expanded)}
            />
            {sidebarOpen && recentsExpanded ? (
              <>
                <button
                  type="button"
                  aria-label="Group by"
                  aria-expanded={recentGroupMenuOpen}
                  onClick={() => {
                    setOpenRecentMenuId(null);
                    setRecentGroupMenuOpen((open) => !open);
                  }}
                >
                  <SidebarGlyphIcon fontReady={anthropicIconFontReady} spec={sidebarActionIcons.groupBy} />
                </button>
                {recentGroupMenuOpen ? (
                  <div className="aui-side-recent-group-menu" role="menu">
                    <p>Group by</p>
                    {sidebarGroupOptions.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitem"
                        data-recent-group-option={option.id}
                        aria-current={recentGroupMode === option.id ? 'true' : undefined}
                        onClick={() => {
                          setRecentGroupMode(option.id);
                          setRecentGroupMenuOpen(false);
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          {recentsExpanded ? (
            <>
              {recentSections.map((section) => (
                <div className="aui-side-recent-group" key={section.label}>
                  {sidebarOpen && section.label ? <p className="aui-side-recent-group-label">{section.label}</p> : null}
                  {section.items.map((conversation) => {
                    const menuOpen = openRecentMenuId === conversation.id;
                    return (
                      <div className="aui-side-recent-row" key={conversation.id} data-active={conversation.id === activeConversationId || undefined}>
                        <button
                          className="aui-side-recent-link"
                          type="button"
                          onClick={() => {
                            setRecentGroupMenuOpen(false);
                            setOpenRecentMenuId(null);
                            onConversationSelect(conversation.id);
                          }}
                        >
                          <span>{conversation.title}</span>
                        </button>
                        <button
                          className="aui-side-recent-more"
                          type="button"
                          aria-label={`More options for ${conversation.title}`}
                          aria-expanded={menuOpen}
                          onClick={(event) => {
                            event.stopPropagation();
                            setRecentGroupMenuOpen(false);
                            setOpenRecentMenuId(menuOpen ? null : conversation.id);
                          }}
                        >
                          <MoreHorizontal size={15} />
                        </button>
                        {menuOpen ? (
                          <div className="aui-side-recent-menu" role="menu">
                            {sidebarRecentMenuItems.map((item) =>
                              renderSidebarRecentMenuItem({
                                item,
                                conversation,
                                onClose: () => setOpenRecentMenuId(null),
                                onConversationArchive,
                                onConversationDelete,
                                onConversationRename,
                                onConversationShare,
                              }),
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
              <button type="button" onClick={() => onRouteChange('chats')}>
                <span>All chats</span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="aui-side-bottom">
        <button
          className="aui-profile-button"
          type="button"
          aria-label={`${accountName}, Settings`}
          aria-expanded={accountMenuOpen}
          onClick={() => setAccountMenuOpen((open) => !open)}
        >
          <span style={{ background: settings.avatarColor }}>{initialsForName(accountName)}</span>
          {sidebarOpen ? (
            <>
              <strong>
                {accountName}
                <small>{accountPlanLabel}</small>
              </strong>
              <span className="aui-profile-apps-affordance" aria-hidden="true">
                <Download size={15} />
              </span>
              <ChevronDown size={14} />
            </>
          ) : null}
        </button>
        {accountMenuOpen ? (
          <div className="aui-account-menu" role="menu">
            <div className="aui-account-menu-identity" role="none">
              <strong>
                {accountName}
                <small>{accountEmail}</small>
              </strong>
            </div>
            {sidebarAccountMenuItems.map((item) =>
              renderSidebarAccountMenuItem({
                item,
                actionState: accountActionState,
                onAction: runAccountAction,
                onClose: () => setAccountMenuOpen(false),
                onRouteChange,
                onSettingsModalChange,
              }),
            )}
            {accountActionState.status === 'complete' ? (
              <div className="aui-account-menu-result" role="status">
                <strong>{accountActionState.receipt.title}</strong>
                <span>{accountActionState.receipt.summary}</span>
              </div>
            ) : accountActionState.status === 'error' ? (
              <div className="aui-account-menu-result is-error" role="alert">
                <strong>Action failed</strong>
                <span>{accountActionState.message}</span>
              </div>
            ) : null}
          </div>
        ) : null}
        {sidebarOpen ? (
          <div className="aui-side-projects" aria-label="Projects shortcuts">
            <a
              className="aui-side-project-link is-all-projects"
              data-route="projects"
              href="/projects"
              aria-label="All projects"
              onClick={(event) => handleRouteClick(event, 'projects', onRouteChange)}
            >
              <span>All projects</span>
            </a>
            {sidebarProjects.slice(0, 5).map((project) => (
              <a
                className="aui-side-project-link"
                data-project-id={project.id}
                data-active={project.id === activeProjectId || undefined}
                href={`/project/${project.id}`}
                aria-label={`Open project ${project.title}`}
                key={project.id}
                onClick={(event) => handleRouteClick(event, 'projects', onRouteChange, `/project/${project.id}`)}
              >
                <span>{project.title}</span>
              </a>
            ))}
          </div>
        ) : null}
      </div>
      {searchDialogOpen ? (
        <SidebarSearchDialog
          conversations={conversations}
          projects={projects}
          onClose={() => onSearchDialogOpenChange(false)}
          onConversationSelect={onConversationSelect}
          onProjectSelect={onProjectSelect}
        />
      ) : null}
    </nav>
  );
}

function SidebarSearchDialog({
  conversations,
  projects,
  onClose,
  onConversationSelect,
  onProjectSelect,
}: {
  conversations: WorkspaceListItem[];
  projects: WorkspaceListItem[];
  onClose: () => void;
  onConversationSelect: (conversationId: string) => void;
  onProjectSelect: (projectId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const dialogRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const results = useMemo(() => sidebarSearchResults(conversations, projects, query), [conversations, projects, query]);
  const activeResult = results[activeResultIndex];
  const activeResultId = activeResult ? optionDomId('aui-sidebar-search-option', `${activeResult.kind}-${activeResult.id}`, activeResultIndex) : undefined;
  const chooseResult = (result: SidebarSearchResult) => {
    onClose();

    if (result.kind === 'project') {
      onProjectSelect(result.id);
      return;
    }

    onConversationSelect(result.id);
  };
  const moveActiveResult = (nextIndex: number) => {
    if (!results.length) {
      setActiveResultIndex(0);
      return;
    }

    setActiveResultIndex(Math.max(0, Math.min(results.length - 1, nextIndex)));
  };

  useModalDialog(dialogRef, { initialFocusRef: inputRef, onEscape: onClose });

  useEffect(() => {
    setActiveResultIndex(0);
  }, [results]);

  return (
    <div className="aui-sidebar-search-layer" data-sidebar-search-open="true">
      <button className="aui-sidebar-search-backdrop" type="button" aria-label="Close search" onClick={onClose} />
      <section
        id="aui-sidebar-search-dialog"
        className="aui-sidebar-search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search chats and projects"
        ref={dialogRef}
        tabIndex={-1}
      >
        <label className="aui-sidebar-search-field">
          <Search size={18} strokeWidth={1.8} aria-hidden="true" />
          <textarea
            ref={inputRef}
            aria-activedescendant={activeResultId}
            aria-autocomplete="list"
            aria-controls="aui-sidebar-search-results"
            aria-expanded="true"
            aria-haspopup="listbox"
            aria-label="Search chats and projects"
            placeholder="Search chats and projects"
            role="combobox"
            rows={1}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                moveActiveResult(activeResultIndex + 1);
                return;
              }

              if (event.key === 'ArrowUp') {
                event.preventDefault();
                moveActiveResult(activeResultIndex - 1);
                return;
              }

              if (event.key === 'Home') {
                event.preventDefault();
                moveActiveResult(0);
                return;
              }

              if (event.key === 'End') {
                event.preventDefault();
                moveActiveResult(results.length - 1);
                return;
              }

              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                onClose();
                return;
              }

              if (event.key !== 'Enter' || event.shiftKey) return;
              event.preventDefault();
              if (activeResult) chooseResult(activeResult);
            }}
          />
        </label>
        <div id="aui-sidebar-search-results" className="aui-sidebar-search-results" role="listbox" aria-label="Search results">
          {results.length ? (
            results.map((result, index) => (
              <button
                key={`${result.kind}-${result.id}`}
                id={optionDomId('aui-sidebar-search-option', `${result.kind}-${result.id}`, index)}
                className="aui-sidebar-search-result"
                type="button"
                role="option"
                aria-selected={index === activeResultIndex ? 'true' : 'false'}
                data-search-result-kind={result.kind}
                data-search-result-id={result.id}
                tabIndex={-1}
                onClick={() => chooseResult(result)}
                onMouseEnter={() => setActiveResultIndex(index)}
              >
                <span>
                  <strong>{result.title}</strong>
                  <small>{result.kind === 'project' ? 'Project' : 'Chat'}</small>
                </span>
                <kbd>{index === activeResultIndex ? 'Enter' : result.subtitle}</kbd>
              </button>
            ))
          ) : (
            <p className="aui-sidebar-search-empty">No results</p>
          )}
        </div>
      </section>
    </div>
  );
}

function renderSidebarAccountMenuItem({
  item,
  actionState,
  onAction,
  onClose,
  onRouteChange,
  onSettingsModalChange,
}: {
  item: SidebarAccountMenuItem;
  actionState: SidebarAccountActionState;
  onAction: (action: WorkspaceSettingsActionId) => MaybePromise<void>;
  onClose: () => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
}) {
  if (item.kind === 'external') {
    return (
      <a key={item.id} data-account-menu-item={item.id} href={item.href} role="menuitem" target="_blank" rel="noreferrer">
        <span>{item.label}</span>
      </a>
    );
  }

  if (item.kind === 'route') {
    return (
      <button
        key={item.id}
        type="button"
        role="menuitem"
        data-account-menu-item={item.id}
        onClick={() => {
          onClose();
          onRouteChange(item.route, item.pathOverride);
        }}
      >
        <span>{item.label}</span>
      </button>
    );
  }

  if (item.kind === 'action') {
    const running = actionState.status === 'running';
    return (
      <button
        key={item.id}
        type="button"
        role="menuitem"
        data-account-menu-item={item.id}
        disabled={running}
        onClick={() => void onAction(item.action)}
      >
        <span>{item.label}</span>
        {running && item.runningLabel ? <small>{item.runningLabel}</small> : null}
      </button>
    );
  }

  return (
    <button
      key={item.id}
      type="button"
      role="menuitem"
      data-account-menu-item={item.id}
      onClick={() => {
        onClose();
        onSettingsModalChange(true, item.section);
      }}
    >
      <span>{item.label}</span>
      {item.shortcut ? <small>{item.shortcut}</small> : null}
    </button>
  );
}

function ClaudeLogo() {
  return (
    <svg
      className="aui-side-claude-logo"
      data-cds="ClaudeLogo"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="30 0 82 24"
      height="20"
      fill="currentColor"
      role="img"
      aria-label="Claude"
      shapeRendering="geometricPrecision"
    >
      <path d={claudeLogoPath} />
    </svg>
  );
}

function SidebarGlyphIcon({ fontReady, spec }: { fontReady: boolean; spec: SidebarIconSpec }) {
  const Fallback = spec.fallback;
  const canUseGlyph = Boolean(fontReady && spec.glyph);
  const className = spec.kind === 'new-chat' ? 'aui-sidebar-route-icon is-new-chat' : 'aui-sidebar-route-icon';
  const glyphCodepoints = spec.glyph
    ? [...spec.glyph].map((char) => formatIconCodepoint(char)).join(' ')
    : undefined;

  return (
    <span
      className={className}
      data-icon-codepoints={glyphCodepoints}
      data-icon-glyph={spec.glyph}
      data-icon-source={canUseGlyph ? 'anthropicons' : 'fallback'}
      aria-hidden="true"
    >
      {canUseGlyph ? (
        <span className="aui-anthropic-icon" data-icon-glyph={spec.glyph} style={{ fontSize: spec.glyphSize ? `${spec.glyphSize}px` : undefined }} />
      ) : (
        <Fallback size={spec.fallbackSize ?? 20} strokeWidth={1.9} />
      )}
    </span>
  );
}

function formatIconCodepoint(char: string) {
  return `U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
}

function useAnthropicIconFontReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;

    let cancelled = false;
    const fontFaceSet = document.fonts;
    const check = () => {
      if (!cancelled) setReady(fontFaceSet.check('20px "Anthropicons-Variable"', '\uE039') && anthropicIconFontHasGlyphs());
    };

    check();
    void fontFaceSet.load('20px "Anthropicons-Variable"', '\uE039').then(check, check);
    void fontFaceSet.ready.then(check);
    fontFaceSet.addEventListener?.('loadingdone', check);

    return () => {
      cancelled = true;
      fontFaceSet.removeEventListener?.('loadingdone', check);
    };
  }, []);

  return ready;
}

function anthropicIconFontHasGlyphs() {
  if (typeof document === 'undefined') return false;

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const context = canvas.getContext('2d');
  if (!context) return false;

  const render = (text: string) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#000';
    context.font = '24px "Anthropicons-Variable", sans-serif';
    context.textBaseline = 'top';
    context.fillText(text, 8, 8);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 0;
    for (let index = 0; index < pixels.length; index += 1) {
      hash = (hash * 31 + pixels[index]) | 0;
    }
    return hash;
  };

  return render('\uE039') !== render('\uEFFF');
}

function useResolvedTheme(theme: WorkspaceSettingsSummary['theme']) {
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => preferredColorScheme());

  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const syncTheme = () => setSystemTheme(query.matches ? 'dark' : 'light');

    syncTheme();
    query.addEventListener('change', syncTheme);

    return () => query.removeEventListener('change', syncTheme);
  }, [theme]);

  return theme === 'system' ? systemTheme : theme;
}

function preferredColorScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function conversationMenuItemsForContext(context: ConversationMenuContext) {
  const itemsById = new Map(conversationMenuItems.map((item) => [item.id, item]));
  return conversationMenuContextOrder[context]
    .map((itemId) => itemsById.get(itemId))
    .filter((item): item is ConversationMenuItem => Boolean(item));
}

function conversationMenuItemLabel(item: ConversationMenuItem, conversation: WorkspaceListItem) {
  return typeof item.label === 'function' ? item.label(conversation) : item.label;
}

function renderSidebarRecentMenuItem({
  item,
  conversation,
  onClose,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
}: {
  item: ConversationMenuItem;
  conversation: WorkspaceListItem;
  onClose: () => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
}) {
  const label = conversationMenuItemLabel(item, conversation);
  const runAction = () => {
    onClose();

    if (item.id === 'rename') {
      runAsyncAction(() => onConversationRename(conversation.id));
      return;
    }

    if (item.id === 'share') {
      runAsyncAction(() => onConversationShare(conversation.id));
      return;
    }

    if (item.id === 'archive') {
      runAsyncAction(() => onConversationArchive(conversation.id));
      return;
    }

    runAsyncAction(() => onConversationDelete(conversation.id));
  };

  return (
    <button key={item.id} type="button" role="menuitem" data-recent-menu-item={item.id} onClick={runAction}>
      {label}
    </button>
  );
}

function renderChatRowConversationMenuItem({
  item,
  conversation,
  onClose,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationRestore,
  onConversationShare,
  onConversationStar,
}: {
  item: ConversationMenuItem;
  conversation: WorkspaceListItem;
  onClose: () => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationRestore: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationStar: (conversationId: string, starred: boolean) => MaybePromise<void>;
}) {
  const label = conversationMenuItemLabel(item, conversation);
  const runAction = () => {
    onClose();

    if (item.id === 'star') {
      runAsyncAction(() => onConversationStar(conversation.id, !conversation.starred));
      return;
    }

    if (item.id === 'share') {
      runAsyncAction(() => onConversationShare(conversation.id));
      return;
    }

    if (item.id === 'rename') {
      runAsyncAction(() => onConversationRename(conversation.id));
      return;
    }

    if (item.id === 'archive') {
      runAsyncAction(() => onConversationArchive(conversation.id));
      return;
    }

    if (item.id === 'restore') {
      runAsyncAction(() => onConversationRestore(conversation.id));
      return;
    }

    runAsyncAction(() => onConversationDelete(conversation.id));
  };

  return (
    <button key={item.id} type="button" role="menuitem" data-conversation-menu-item={item.id} onClick={runAction}>
      {label}
    </button>
  );
}

function useMobileSidebarMode() {
  const [isMobileSidebarMode, setIsMobileSidebarMode] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(workspaceMobileSidebarMediaQuery).matches,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const query = window.matchMedia(workspaceMobileSidebarMediaQuery);
    const syncSidebarMode = () => setIsMobileSidebarMode(query.matches);

    syncSidebarMode();
    query.addEventListener('change', syncSidebarMode);

    return () => query.removeEventListener('change', syncSidebarMode);
  }, []);

  return isMobileSidebarMode;
}

function groupSidebarConversations(items: WorkspaceListItem[], mode: SidebarRecentGroupMode) {
  if (mode === 'none') return [{ label: '', items }];

  const sections = new Map<string, WorkspaceListItem[]>();
  items.forEach((item) => {
    const label = mode === 'project' ? (item.projectName?.trim() || 'No project') : sidebarDateGroupLabel(item.updatedAt);
    sections.set(label, [...(sections.get(label) ?? []), item]);
  });

  return Array.from(sections.entries()).map(([label, groupedItems]) => ({ label, items: groupedItems }));
}

function sidebarSearchResults(conversations: WorkspaceListItem[], projects: WorkspaceListItem[], query: string): SidebarSearchResult[] {
  const dedupedProjects = Array.from(new Map(projects.map((project) => [project.id, project])).values());
  const chatResults = conversations
    .filter((conversation) => matchesTextQuery(query, conversation.title, conversation.subtitle, conversation.projectName ?? ''))
    .map((conversation) => ({
      id: conversation.id,
      kind: 'conversation' as const,
      title: conversation.title,
      subtitle: conversation.meta || conversation.subtitle || '',
    }));
  const projectResults = dedupedProjects
    .filter((project) => matchesTextQuery(query, project.title, project.subtitle))
    .map((project) => ({
      id: project.id,
      kind: 'project' as const,
      title: project.title,
      subtitle: project.meta || project.subtitle || '',
    }));

  return [...chatResults, ...projectResults].slice(0, 12);
}

function sidebarDateGroupLabel(updatedAt?: string) {
  if (!updatedAt) return 'Earlier';

  const value = new Date(updatedAt);
  if (Number.isNaN(value.getTime())) return 'Earlier';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const itemDay = new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDelta = Math.round((today - itemDay) / 86_400_000);

  if (dayDelta <= 0) return 'Today';
  if (dayDelta === 1) return 'Yesterday';
  if (dayDelta <= 7) return 'Previous 7 days';
  return 'Earlier';
}

function NavButton({
  active,
  icon,
  iconFontReady,
  label,
  route,
  shortcut,
  sidebarOpen,
  onRouteChange,
}: {
  active: boolean;
  icon: SidebarIconSpec;
  iconFontReady: boolean;
  label: string;
  route: WorkspaceRoute;
  shortcut?: string;
  sidebarOpen: boolean;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
}) {
  return (
    <a
      className="aui-side-link"
      data-active={active}
      data-route={route}
      data-tooltip={label}
      href={hrefForRoute(route)}
      aria-label={label}
      onClick={(event) => handleRouteClick(event, route, onRouteChange)}
    >
      <SidebarGlyphIcon fontReady={iconFontReady} spec={icon} />
      {sidebarOpen ? <span>{label}</span> : null}
      {sidebarOpen && shortcut ? <kbd>{shortcut}</kbd> : null}
    </a>
  );
}

function SidebarSectionToggle({
  expanded,
  label,
  sidebarOpen,
  onToggle,
}: {
  expanded: boolean;
  label: string;
  sidebarOpen: boolean;
  onToggle: () => void;
}) {
  if (!sidebarOpen) {
    return <div className="aui-side-section-toggle is-collapsed" aria-hidden="true" data-label={label} />;
  }

  return (
    <h2 className="aui-side-section-heading">
      <button type="button" aria-expanded={expanded} onClick={onToggle}>
        <span>{label}</span>
        <ChevronDown size={13} />
      </button>
    </h2>
  );
}

function hrefForRoute(route: WorkspaceRoute) {
  return workspaceHrefForRoute(route);
}

function NavProduct({
  active,
  icon,
  iconFontReady,
  label,
  route,
  sidebarOpen,
  onRouteChange,
  trailing,
}: {
  active: boolean;
  icon: SidebarIconSpec;
  iconFontReady: boolean;
  label: string;
  route: WorkspaceRoute;
  sidebarOpen: boolean;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  trailing?: ReactNode;
}) {
  return (
    <a
      className="aui-side-link"
      data-active={active}
      data-route={route}
      data-tooltip={label}
      href={hrefForRoute(route)}
      aria-label={label}
      onClick={(event) => handleRouteClick(event, route, onRouteChange)}
    >
      <SidebarGlyphIcon fontReady={iconFontReady} spec={icon} />
      {sidebarOpen ? <span>{label}</span> : null}
      {sidebarOpen && trailing ? <span className="aui-side-trailing">{trailing}</span> : null}
    </a>
  );
}

function SharedClaudeComposer({
  ariaLabel,
  attachmentsSlot,
  disabled = false,
  footer,
  placeholder,
  statusSlot,
  submitMode,
  textareaTestId,
  value,
  variant,
  onChange,
  onSubmit,
}: {
  ariaLabel: string;
  attachmentsSlot?: ReactNode;
  disabled?: boolean;
  footer: ReactNode;
  placeholder: string;
  statusSlot?: ReactNode;
  submitMode: 'enter' | 'mod-enter';
  textareaTestId?: string;
  value: string;
  variant: 'chat' | 'project';
  onChange: (value: string) => void;
  onSubmit: () => MaybePromise<void>;
}) {
  const textarea = (
    <textarea
      aria-label="Write your prompt to Claude"
      data-aui-shortcut="composer"
      data-testid={textareaTestId}
      disabled={disabled}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        const shouldSubmit =
          submitMode === 'mod-enter'
            ? event.key === 'Enter' && (event.metaKey || event.ctrlKey)
            : event.key === 'Enter' && !event.shiftKey;
        if (!shouldSubmit) return;
        event.preventDefault();
        runAsyncAction(onSubmit);
      }}
    />
  );

  if (variant === 'project') {
    return (
      <section className="aui-project-composer-card" aria-label={ariaLabel}>
        <div className="aui-project-composer-editor">{textarea}</div>
        {statusSlot}
        <div className="aui-project-composer-footer">{footer}</div>
      </section>
    );
  }

  return (
    <div className="aui-composer" aria-label={ariaLabel}>
      {textarea}
      {attachmentsSlot}
      <div className="aui-composer-toolbar">{footer}</div>
    </div>
  );
}

function IncognitoGlyph({ active }: { active: boolean }) {
  return (
    <svg
      className="aui-incognito-glyph"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {active ? (
        <path d="M15.147 4.146a.5.5 0 0 1 .707.707L10.707 10l5.147 5.147a.5.5 0 0 1-.63.771l-.078-.064L10 10.707l-5.146 5.147a.5.5 0 0 1-.708-.707L9.293 10 4.146 4.853a.5.5 0 0 1 .708-.707L10 9.293z" />
      ) : (
        <>
          <g className="aui-incognito-eyes">
            <path d="M6.99951 8.66672C7.5518 8.66672 7.99951 9.11443 7.99951 9.66672C7.9993 10.2188 7.55166 10.6667 6.99951 10.6667C6.44736 10.6667 5.99973 10.2188 5.99951 9.66672C5.99951 9.11443 6.44723 8.66672 6.99951 8.66672Z" />
            <path d="M12.9995 8.66672C13.5518 8.66672 13.9995 9.11443 13.9995 9.66672C13.9993 10.2188 13.5517 10.6667 12.9995 10.6667C12.4474 10.6667 11.9997 10.2188 11.9995 9.66672C11.9995 9.11443 12.4472 8.66672 12.9995 8.66672Z" />
          </g>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10 2C14.326 2.00018 17.9998 5.67403 18 10V17.3123C17.9997 17.5427 17.8411 17.8079 17.6172 17.8623C17.3932 17.9165 17.1614 17.7456 17.0557 17.5408C16.7805 17.007 16.3658 16.5937 16.062 16.2878C15.7793 16.0034 15.4503 15.8338 14.9771 15.8337C14.2092 15.8339 13.4371 16.3862 12.9487 17.53C12.8701 17.7138 12.6887 17.8621 12.4888 17.8623C12.2888 17.8623 12.1076 17.7138 12.0288 17.53C11.5404 16.386 10.7674 15.8339 9.99951 15.8337C9.23161 15.8339 8.45959 16.386 7.97119 17.53C7.89253 17.7138 7.71118 17.8621 7.51123 17.8623C7.31122 17.8623 7.13006 17.7138 7.05127 17.53C6.56296 16.3862 5.78982 15.834 5.02197 15.8337C4.54861 15.8338 4.21974 16.0032 3.93701 16.2878C3.63309 16.5937 3.21952 17.0715 2.94434 17.6055C2.83865 17.8103 2.60589 17.9165 2.38184 17.8623C2.15801 17.8079 2.00033 17.6073 2 17.377V10C2.00018 5.67403 5.67403 2.00018 10 2ZM10 3C6.22631 3.00018 3.00018 6.22631 3 10V15.8633C3.0205 15.8414 3.20696 15.6049 3.22803 15.5837C3.67524 15.1336 4.251 14.8338 5.02197 14.8337C6.03838 14.8341 6.90232 15.4025 7.51025 16.2937C8.11828 15.4018 8.9824 14.8338 9.99951 14.8337C11.0163 14.8338 11.8798 15.4022 12.4878 16.2937C13.0959 15.4018 13.9601 14.8339 14.9771 14.8337C15.7481 14.8338 16.3247 15.1336 16.772 15.5837C16.772 15.5837 16.9796 15.812 17 15.8337V10C16.9998 6.22631 13.7737 3.00018 10 3Z"
          />
        </>
      )}
    </svg>
  );
}

function NewChatSurface({
  activeMenu,
  activeConversationId,
  activeProjectId,
  artifacts,
  attachmentUploads,
  attachments,
  composerValue,
  conversations,
  isSending,
  isIncognito,
  messages,
  models,
  projectKnowledge,
  projects,
  settings,
  onAttachmentCreate,
  onAttachmentDownload,
  onAttachmentRemove,
  onComposerChange,
  onMenuChange,
  onConnectorBrowse,
  onSkillsBrowse,
  onPluginsBrowse,
  onConversationArchive,
  onConversationDelete,
  onConversationMoveToProject,
  onConversationRename,
  onConversationShare,
  onConversationStar,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
  onSendMessage,
  onSettingsModalChange,
  onSettingsPatch,
  onSuggestionSelect,
  onAttachmentCancel,
  onAttachmentRetry,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
}: Pick<
  AssistantWorkspaceProps,
  | 'activeConversationId'
  | 'activeMenu'
  | 'activeProjectId'
  | 'artifacts'
  | 'attachmentUploads'
  | 'attachments'
  | 'composerValue'
  | 'conversations'
  | 'isSending'
  | 'isIncognito'
  | 'messages'
  | 'models'
  | 'projectKnowledge'
  | 'projects'
  | 'settings'
  | 'onAttachmentCancel'
  | 'onAttachmentCreate'
  | 'onAttachmentDownload'
  | 'onAttachmentRemove'
  | 'onAttachmentRetry'
  | 'onArtifactSelect'
  | 'onArtifactDownload'
  | 'onArtifactsDownload'
  | 'onComposerChange'
  | 'onConversationArchive'
  | 'onConversationDelete'
  | 'onConversationMoveToProject'
  | 'onConversationRename'
  | 'onConversationShare'
  | 'onConversationStar'
  | 'onMessageEdit'
  | 'onMessageFeedback'
  | 'onMessageReadAloud'
  | 'onMessageRetry'
  | 'onMessageVersionChange'
  | 'onMenuChange'
  | 'onSendMessage'
  | 'onSettingsModalChange'
  | 'onSettingsPatch'
  | 'onSuggestionSelect'
> & {
  onConnectorBrowse: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
}) {
  const hasMessages = messages.length > 0;
  const hasUploadingAttachments = attachmentUploads.some((attachment) => attachment.status === 'uploading');
  const [availabilityDismissed, setAvailabilityDismissed] = useState(false);
  const [topbarMenuOpen, setTopbarMenuOpen] = useState(false);
  const [renamingTitle, setRenamingTitle] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const conversationArtifacts = activeConversationId ? artifacts.filter((artifact) => artifact.conversationId === activeConversationId) : [];
  const activeConversation = activeConversationId ? conversations.find((conversation) => conversation.id === activeConversationId) : undefined;
  const conversationTitle = activeConversation?.title ?? (hasMessages ? firstUserMessageTitle(messages) : 'New chat');
  const conversationStarred = Boolean(activeConversation?.starred);
  const activeProject = activeProjectId ? projects.find((project) => project.id === activeProjectId) : undefined;
  const projectKnowledgeCount = activeProjectId ? projectKnowledge.filter((item) => item.projectId === activeProjectId).length : 0;
  const startRename = () => {
    setTopbarMenuOpen(false);
    setRenameValue(conversationTitle);
    setRenamingTitle(true);
  };
  const commitRename = () => {
    const nextTitle = renameValue.trim();
    setRenamingTitle(false);
    if (activeConversationId && nextTitle && nextTitle !== conversationTitle) {
      runAsyncAction(() => onConversationRename(activeConversationId, nextTitle));
    }
  };
  const chooseFiles = () => {
    onMenuChange(null);
    fileInputRef.current?.click();
  };

  return (
    <section className={`aui-new-chat ${hasMessages ? 'has-messages' : ''} ${isIncognito ? 'is-incognito' : ''}`} aria-label="New chat">
      {hasMessages && activeConversationId && !isIncognito ? (
        <header className="aui-chat-detail-topbar">
          {renamingTitle ? (
            <input
              aria-label="Chat name"
              data-testid="name-chat"
              value={renameValue}
              onBlur={commitRename}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitRename();
                }

                if (event.key === 'Escape') {
                  event.preventDefault();
                  setRenamingTitle(false);
                  setRenameValue(conversationTitle);
                }
              }}
              autoFocus
            />
          ) : (
            <button className="aui-chat-title-button" type="button" aria-label={`${conversationTitle}, rename chat`} onClick={startRename}>
              {conversationTitle}
            </button>
          )}
          <div className="aui-chat-topbar-menu-anchor">
            <button
              className="aui-chat-topbar-icon"
              type="button"
              aria-label={`More options for ${conversationTitle}`}
              aria-controls="chat-topbar-menu"
              aria-expanded={topbarMenuOpen}
              aria-haspopup="menu"
              onClick={() => setTopbarMenuOpen((open) => !open)}
            >
              <MoreHorizontal size={17} />
            </button>
            {topbarMenuOpen ? (
              <div className="aui-chat-topbar-menu" id="chat-topbar-menu" role="menu" aria-label={`More options for ${conversationTitle}`}>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="star-chat-trigger"
                  aria-current={conversationStarred ? 'true' : undefined}
                  onClick={() => {
                    runAsyncAction(() => onConversationStar(activeConversationId, !conversationStarred));
                    setTopbarMenuOpen(false);
                  }}
                >
                  <Sparkles size={15} />
                  {conversationStarred ? 'Unstar' : 'Star'}
                </button>
                <button type="button" role="menuitem" data-testid="rename-chat-trigger" onClick={startRename}>
                  <PenLine size={15} />
                  Rename
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="move-to-project-trigger"
                  onClick={() => {
                    setTopbarMenuOpen(false);
                    setMoveDialogOpen(true);
                  }}
                >
                  <Briefcase size={15} />
                  Add to project
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="delete-chat-trigger"
                  onClick={() => {
                    setTopbarMenuOpen(false);
                    runAsyncAction(() => onConversationDelete(activeConversationId));
                  }}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            ) : null}
          </div>
          <button className="aui-chat-share-button" type="button" data-testid="wiggle-controls-actions-share" onClick={() => runAsyncAction(() => onConversationShare(activeConversationId))}>
            Share
          </button>
        </header>
      ) : null}

      {!hasMessages ? (
        <h1>{isIncognito ? 'Greetings, whoever you are' : `Welcome, ${settings.displayName}`}</h1>
      ) : (
        <MessageTranscript
          artifacts={conversationArtifacts}
          userRetryVisible={!isIncognito}
          messages={messages}
          onArtifactSelect={onArtifactSelect}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onAttachmentDownload={onAttachmentDownload}
          onMessageEdit={onMessageEdit}
          onMessageFeedback={onMessageFeedback}
          onMessageReadAloud={onMessageReadAloud}
          onMessageRetry={onMessageRetry}
          onMessageVersionChange={onMessageVersionChange}
        />
      )}

      <div className="aui-composer-shell">
        {!isIncognito && !availabilityDismissed ? (
          <div className="aui-availability">
            <strong>Claude Fable 5 is currently unavailable.</strong>
            <a href="#learn">Learn more</a>
            <button type="button" aria-label="Dismiss" onClick={() => setAvailabilityDismissed(true)}>
              <X size={18} />
            </button>
          </div>
        ) : null}
        {!isIncognito && activeProject ? (
          <div className="aui-project-context-pill" aria-label="Project context">
            <BookOpen size={16} />
            <span>
              <strong>{activeProject.title}</strong>
              <small>
                {projectKnowledgeCount
                  ? `${projectKnowledgeCount} project knowledge source${projectKnowledgeCount === 1 ? '' : 's'} available`
                  : 'Project instructions available'}
              </small>
            </span>
          </div>
        ) : null}
        <SharedClaudeComposer
          ariaLabel="Chat prompt"
          attachmentsSlot={
            attachments.length || attachmentUploads.length ? (
              <div className="aui-attachment-chips" aria-label="Attached files">
                {attachments.map((attachment) => (
                  <span className="aui-attachment-chip" key={attachment.id}>
                    <FileText size={15} />
                    <strong>{attachment.name}</strong>
                    <small title={attachment.contentDigest ?? attachment.contentPreview}>
                      {formatBytes(attachment.size)} · {attachmentEncodingLabel(attachment.encoding)}
                    </small>
                    <button type="button" aria-label={`Remove ${attachment.name}`} onClick={() => onAttachmentRemove(attachment.id)}>
                      <X size={14} />
                    </button>
                  </span>
                ))}
                {attachmentUploads.map((upload) => {
                  const uploadProgress = clampPercent(upload.progress);
                  const uploadStatusId = optionDomId('attachment-upload-status', upload.id, 0);

                  return (
                    <span className={`aui-attachment-chip aui-attachment-upload is-${upload.status}`} key={upload.id}>
                      <FileText size={15} />
                      <strong>{upload.name}</strong>
                      <small
                        id={uploadStatusId}
                        role={upload.status === 'error' ? 'alert' : 'status'}
                        aria-live={upload.status === 'uploading' ? 'polite' : 'assertive'}
                        title={upload.error}
                      >
                        {uploadStatusText(upload)}
                      </small>
                      {upload.status === 'uploading' ? (
                        <span
                          className="aui-upload-progress"
                          role="progressbar"
                          aria-label={`Upload progress for ${upload.name}`}
                          aria-describedby={uploadStatusId}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={uploadProgress}
                        >
                          <span style={{ width: `${uploadProgress}%` }} />
                        </span>
                      ) : null}
                      {upload.status !== 'uploading' ? (
                        <button className="aui-attachment-retry" type="button" aria-label={`Retry ${upload.name}`} onClick={() => runAsyncAction(() => onAttachmentRetry(upload.id))}>
                          <RotateCcw size={13} />
                          Retry
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`${upload.status === 'uploading' ? 'Cancel' : 'Dismiss'} ${upload.name}`}
                        onClick={() => onAttachmentCancel(upload.id)}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : null
          }
          footer={
            <>
            <input
              ref={fileInputRef}
              className="aui-file-input"
              type="file"
              multiple
              aria-label="Choose files"
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? []);
                if (files.length) runAsyncAction(() => onAttachmentCreate(files));
                event.currentTarget.value = '';
              }}
            />
            <div className="aui-menu-anchor">
              <button
                className="aui-round-action"
                type="button"
                aria-label="Add files, connectors, and more"
                aria-controls="aui-add-menu"
                aria-expanded={activeMenu === 'add'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'add' ? null : 'add')}
              >
                <Plus size={20} />
              </button>
              {activeMenu === 'add' ? (
                <AddMenu
                  researchEnabled={settings.researchEnabled}
                  webSearchEnabled={settings.webSearchEnabled}
                  onChooseFiles={chooseFiles}
                  onConnectorBrowse={onConnectorBrowse}
                  onSkillsBrowse={onSkillsBrowse}
                  onPluginsBrowse={onPluginsBrowse}
                  onSettingsPatch={onSettingsPatch}
                />
              ) : null}
            </div>
            <div className="aui-composer-right">
              <div className="aui-menu-anchor">
                <button
                  className="aui-model-button"
                  type="button"
                  data-testid="model-selector-dropdown"
                  aria-label={`Model: ${modelLabel(settings.selectedModel, models)} ${settings.effort === 'max' ? 'Max' : 'Default'}`}
                  aria-controls="aui-model-menu"
                  aria-expanded={activeMenu === 'model'}
                  aria-haspopup="menu"
                  onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
                >
                  {modelShortLabel(settings.selectedModel, models)} <span>{settings.effort === 'max' ? 'Max' : 'Default'}</span>{' '}
                  <ChevronDown size={14} />
                </button>
                {activeMenu === 'model' ? <ModelMenu models={models} settings={settings} onSettingsPatch={onSettingsPatch} /> : null}
              </div>
              <button className="aui-icon-action" type="button" aria-label="Settings" onClick={() => onSettingsModalChange(true, 'general')}>
                <SlidersHorizontal size={18} />
              </button>
              <button className="aui-icon-action" type="button" aria-label="Press and hold to record">
                <Mic size={18} />
              </button>
              <button className="aui-icon-action" type="button" aria-label="Use voice mode">
                <Gauge size={18} />
              </button>
              <button
                className="aui-send-button"
                type="button"
                aria-label="Send message"
                disabled={!composerValue.trim() || isSending || hasUploadingAttachments}
                onClick={() => runAsyncAction(onSendMessage)}
              >
                <Send size={16} />
              </button>
            </div>
            </>
          }
          placeholder={isIncognito ? 'How can I help you today?' : 'Write your prompt to Claude'}
          submitMode="mod-enter"
          textareaTestId="chat-input"
          value={composerValue}
          variant="chat"
          onChange={onComposerChange}
          onSubmit={onSendMessage}
        />
        {isIncognito ? (
          <div className="aui-incognito-notice">
            <p>
              Incognito chats aren’t saved to history or used to train models.
              <br />
              <a href="https://support.anthropic.com/" target="_blank" rel="noreferrer">
                Learn more about how your data is used.
              </a>
            </p>
            <span>Incognito chat</span>
          </div>
        ) : (
          <p className="aui-composer-disclaimer">Claude is AI and can make mistakes. Please double-check responses.</p>
        )}
      </div>

      {!hasMessages && !isIncognito ? (
        <div className="aui-suggestions">
          {suggestions.map((item) => (
            <button key={item.label} type="button" onClick={() => onSuggestionSelect(item.label)}>
              <item.icon size={17} />
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {moveDialogOpen && activeConversationId ? (
        <MoveChatDialog
          projects={projects}
          onClose={() => setMoveDialogOpen(false)}
          onMove={(projectId) =>
            Promise.resolve()
              .then(() => onConversationMoveToProject(activeConversationId, projectId))
              .then(() => setMoveDialogOpen(false))
          }
        />
      ) : null}
    </section>
  );
}

function MoveChatDialog({
  onClose,
  onMove,
  projects,
}: {
  onClose: () => void;
  onMove: (projectId: string) => MaybePromise<void>;
  projects: WorkspaceListItem[];
}) {
  const [query, setQuery] = useState('');
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const dialogRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const visibleProjects = useMemo(() => projects.filter((project) => matchesTextQuery(query, project.title, project.subtitle)), [projects, query]);
  const activeProject = visibleProjects[activeProjectIndex];
  const activeProjectOptionId = activeProject ? optionDomId('move-chat-project-option', activeProject.id, activeProjectIndex) : undefined;
  const moveActiveProject = (nextIndex: number) => {
    if (!visibleProjects.length) {
      setActiveProjectIndex(0);
      return;
    }

    setActiveProjectIndex(Math.max(0, Math.min(visibleProjects.length - 1, nextIndex)));
  };

  useModalDialog(dialogRef, { initialFocusRef: inputRef, onEscape: onClose });

  useEffect(() => {
    setActiveProjectIndex(0);
  }, [visibleProjects]);

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="aui-move-chat-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-chat-title"
        aria-describedby="move-chat-detail"
        tabIndex={-1}
      >
        <header>
          <div>
            <h2 id="move-chat-title">Move chat</h2>
            <p id="move-chat-detail">Select a project to move this chat into.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X size={17} />
          </button>
        </header>
        <div className="aui-move-chat-combobox">
          <Search size={16} />
          <input
            ref={inputRef}
            aria-activedescendant={activeProjectOptionId}
            aria-label="Search or create a project"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="move-chat-project-list"
            aria-expanded="true"
            aria-haspopup="listbox"
            placeholder="Search or create a project"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                moveActiveProject(activeProjectIndex + 1);
                return;
              }

              if (event.key === 'ArrowUp') {
                event.preventDefault();
                moveActiveProject(activeProjectIndex - 1);
                return;
              }

              if (event.key === 'Home') {
                event.preventDefault();
                moveActiveProject(0);
                return;
              }

              if (event.key === 'End') {
                event.preventDefault();
                moveActiveProject(visibleProjects.length - 1);
                return;
              }

              if (event.key === 'Enter') {
                event.preventDefault();
                if (activeProject) runAsyncAction(() => onMove(activeProject.id));
                return;
              }

              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                onClose();
              }
            }}
          />
        </div>
        <div className="aui-move-chat-list" id="move-chat-project-list" role="listbox" aria-label="Select a project">
          {visibleProjects.length ? (
            visibleProjects.map((project, index) => (
              <button
                key={project.id}
                id={optionDomId('move-chat-project-option', project.id, index)}
                type="button"
                role="option"
                aria-selected={index === activeProjectIndex ? 'true' : 'false'}
                tabIndex={-1}
                onClick={() => runAsyncAction(() => onMove(project.id))}
                onMouseEnter={() => setActiveProjectIndex(index)}
              >
                <Briefcase size={15} />
                <span>{project.title}</span>
              </button>
            ))
          ) : (
            <div className="aui-move-chat-empty" role="status">
              No matching projects
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MessageTranscript({
  artifacts = [],
  messages,
  readOnly = false,
  userRetryVisible = true,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
  onAttachmentDownload,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
}: {
  artifacts?: WorkspaceListItem[];
  messages: WorkspaceMessage[];
  readOnly?: boolean;
  userRetryVisible?: boolean;
  onArtifactSelect?: (artifactId: string | null) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: WorkspaceMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: 'positive' | 'negative' | null) => MaybePromise<void>;
  onMessageReadAloud?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageRetry?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
}) {
  const lastAssistantMessageId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === 'assistant' && message.status !== 'streaming') return message.id;
    }
    return undefined;
  }, [messages]);
  const transcriptRef = useRef<HTMLDivElement>(null);

  return (
    <>
    <div className="aui-message-transcript" aria-label="Conversation" ref={transcriptRef}>
      {messages.map((message) => (
        <MessageRow
          key={message.id}
          artifacts={message.id === lastAssistantMessageId ? artifacts : emptyWorkspaceListItems}
          message={message}
          readOnly={readOnly}
          userRetryVisible={userRetryVisible}
          onArtifactSelect={onArtifactSelect}
          onArtifactDownload={onArtifactDownload}
          onArtifactsDownload={onArtifactsDownload}
          onAttachmentDownload={onAttachmentDownload}
          onMessageEdit={onMessageEdit}
          onMessageFeedback={onMessageFeedback}
          onMessageReadAloud={onMessageReadAloud}
          onMessageRetry={onMessageRetry}
          onMessageVersionChange={onMessageVersionChange}
        />
      ))}
    </div>
    {!readOnly ? (
      <button
        className="aui-scroll-bottom"
        type="button"
        aria-label="Scroll to bottom"
        onClick={() => {
          const transcript = transcriptRef.current;
          transcript?.scrollTo({ top: transcript.scrollHeight, behavior: 'smooth' });
        }}
      >
        <ChevronDown size={16} />
      </button>
    ) : null}
    </>
  );
}

const MessageRow = memo(function MessageRow({
  artifacts,
  message,
  readOnly,
  userRetryVisible,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
  onAttachmentDownload,
  onMessageEdit,
  onMessageFeedback,
  onMessageReadAloud,
  onMessageRetry,
  onMessageVersionChange,
}: {
  artifacts: WorkspaceListItem[];
  message: WorkspaceMessage;
  readOnly: boolean;
  userRetryVisible: boolean;
  onArtifactSelect?: (artifactId: string | null) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
  onMessageEdit?: (message: WorkspaceMessage) => void;
  onMessageFeedback?: (messageId: string, feedback: 'positive' | 'negative' | null) => MaybePromise<void>;
  onMessageReadAloud?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageRetry?: (message: WorkspaceMessage) => MaybePromise<void>;
  onMessageVersionChange?: (messageId: string, versionIndex: number) => MaybePromise<void>;
}) {
  const assistantArtifacts = useMemo(
    () => (message.role === 'assistant' ? messageArtifactsFor(message, artifacts) : emptyWorkspaceListItems),
    [artifacts, message],
  );

  return (
    <article className="aui-message" data-role={message.role} data-status={message.status ?? 'complete'}>
      <div className="aui-message-body">
        {message.role === 'user' ? <h2 className="aui-visually-hidden">You said: {message.content}</h2> : null}
        {message.role === 'assistant' ? <h2 className="aui-visually-hidden">Claude responded: {message.content}</h2> : null}
        {message.status === 'error' ? (
          <div className="aui-message-error-panel">
            <strong>{messageErrorTitle(message)}</strong>
            <p>{message.content || 'The response stream failed.'}</p>
            <small>{messageErrorMeta(message)}</small>
          </div>
        ) : (
          <MessageMarkdown content={message.content || (message.status === 'streaming' ? 'Thinking...' : '')} />
        )}
        {message.role === 'user' && message.attachments?.length ? (
          <MessageAttachmentCards attachments={message.attachments} onAttachmentDownload={onAttachmentDownload} />
        ) : null}
        {message.role === 'assistant' ? <MessageProtocolCards message={message} /> : null}
        {message.role === 'assistant' && assistantArtifacts.length ? (
          <MessageArtifactCards
            artifacts={assistantArtifacts}
            onArtifactSelect={onArtifactSelect}
            onArtifactDownload={onArtifactDownload}
            onArtifactsDownload={onArtifactsDownload}
          />
        ) : null}
        {message.role === 'assistant' && message.status !== 'streaming' && !readOnly && onMessageVersionChange ? (
          <MessageVersionControls message={message} onVersionChange={onMessageVersionChange} />
        ) : null}
        {!readOnly ? (
          <MessageActions
            message={message}
            onEdit={onMessageEdit}
            onFeedback={onMessageFeedback}
            onReadAloud={onMessageReadAloud}
            onRetry={onMessageRetry}
            userRetryVisible={userRetryVisible}
          />
        ) : null}
      </div>
    </article>
  );
});

function SharedChatStatus({
  actionLabel,
  detail,
  title,
  onAction,
}: {
  actionLabel?: string;
  detail: string;
  title: string;
  onAction?: () => void;
}) {
  return (
    <div className="aui-shared-status" role="status">
      <span className="aui-side-brand-mark" aria-hidden="true" />
      <h1>{title}</h1>
      <p>{detail}</p>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

type MessageMarkdownBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

const MessageMarkdown = memo(function MessageMarkdown({ content }: { content: string }) {
  const blocks = useMemo(() => parseMessageMarkdown(content), [content]);
  if (!blocks.length) return null;

  return (
    <div className="aui-message-markdown">
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return <MessageCodeBlock key={`${block.type}-${index}`} block={block} />;
        }

        if (block.type === 'table') {
          return <MessageMarkdownTable key={`${block.type}-${index}`} block={block} />;
        }

        return <p key={`${block.type}-${index}`}>{block.text}</p>;
      })}
    </div>
  );
});

const MessageCodeBlock = memo(function MessageCodeBlock({ block }: { block: Extract<MessageMarkdownBlock, { type: 'code' }> }) {
  const [copied, setCopied] = useState(false);
  const copyResetTimeoutRef = useRef<number | undefined>(undefined);
  const language = block.language || 'text';
  const isMermaid = language.toLowerCase() === 'mermaid';

  useEffect(() => {
    return () => {
      if (copyResetTimeoutRef.current !== undefined) window.clearTimeout(copyResetTimeoutRef.current);
    };
  }, []);

  const copyCode = useCallback(async () => {
    if (copyResetTimeoutRef.current !== undefined) window.clearTimeout(copyResetTimeoutRef.current);
    setCopied(true);
    copyResetTimeoutRef.current = window.setTimeout(() => setCopied(false), 1400);
    try {
      await navigator.clipboard?.writeText(block.code);
    } catch {
      // Clipboard can be unavailable in embedded browsers; the visible receipt still mirrors the attempted action.
    }
  }, [block.code]);

  return (
    <section className={`aui-markdown-code ${isMermaid ? 'is-mermaid' : ''}`} aria-label={isMermaid ? 'Mermaid diagram code' : `${language} code block`}>
      <header>
        <span>{isMermaid ? 'Mermaid' : language}</span>
        <button type="button" aria-label={copied ? 'Copied code' : 'Copy code'} onClick={copyCode}>
          <Copy size={13} />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </header>
      {isMermaid ? (
        <div className="aui-mermaid-preview" aria-label="Mermaid diagram preview">
          <MessageMermaidPreview code={block.code} />
        </div>
      ) : null}
      <pre>
        <code>{block.code}</code>
      </pre>
    </section>
  );
});

type MermaidRenderState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; svg: string }
  | { status: 'error'; message: string };

function MessageMermaidPreview({ code }: { code: string }) {
  const previewRef = useRef<HTMLDivElement>(null);
  const renderIdRef = useRef<string>('');
  const [shouldRender, setShouldRender] = useState(false);
  const [renderState, setRenderState] = useState<MermaidRenderState>({ status: 'idle' });

  if (!renderIdRef.current) {
    mermaidRenderCounter += 1;
    renderIdRef.current = `aui-mermaid-${mermaidRenderCounter}`;
  }

  useEffect(() => {
    if (shouldRender) return undefined;
    const preview = previewRef.current;
    if (!preview || !('IntersectionObserver' in window)) {
      setShouldRender(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setShouldRender(true);
        observer.disconnect();
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(preview);
    return () => observer.disconnect();
  }, [shouldRender]);

  useEffect(() => {
    if (!shouldRender) {
      setRenderState((current) => (current.status === 'ready' ? current : { status: 'idle' }));
      return undefined;
    }

    let cancelled = false;
    const renderId = `${renderIdRef.current}-${Date.now().toString(36)}`;

    setRenderState({ status: 'loading' });
    void renderCachedMermaidSvg(renderId, code)
      .then((svg) => {
        if (!cancelled) setRenderState({ status: 'ready', svg });
      })
      .catch((error) => {
        if (!cancelled) setRenderState({ status: 'error', message: error instanceof Error ? error.message : 'Mermaid render failed.' });
      });

    return () => {
      cancelled = true;
    };
  }, [code, shouldRender]);

  if (renderState.status === 'ready') {
    return (
      <div
        ref={previewRef}
        className="aui-mermaid-rendered"
        role="img"
        data-render-status="ready"
        aria-label="Rendered Mermaid diagram"
        dangerouslySetInnerHTML={{ __html: renderState.svg }}
      />
    );
  }

  return (
    <div
      ref={previewRef}
      className="aui-mermaid-fallback"
      data-render-status={renderState.status}
      aria-label={renderState.status === 'loading' ? 'Rendering Mermaid diagram' : 'Mermaid diagram fallback preview'}
      aria-busy={renderState.status === 'loading' ? true : undefined}
      title={renderState.status === 'error' ? renderState.message : undefined}
    >
      {renderState.status === 'error' ? (
        <p className="aui-visually-hidden">Mermaid render failed: {renderState.message}</p>
      ) : null}
      <MessageMermaidFallbackPreview code={code} />
    </div>
  );
}

function renderCachedMermaidSvg(renderId: string, code: string) {
  const cacheKey = code.trim();
  const cachedSvg = mermaidSvgCache.get(cacheKey);
  if (cachedSvg) return Promise.resolve(reinstanceMermaidSvg(cachedSvg, renderId));

  const inFlightSvg = mermaidSvgInFlight.get(cacheKey);
  if (inFlightSvg) return inFlightSvg.then((entry) => reinstanceMermaidSvg(entry, renderId));

  const svgPromise = renderMermaidSvg(renderId, cacheKey)
    .then((svg) => {
      const entry = { renderId, svg };
      mermaidSvgCache.set(cacheKey, entry);
      if (mermaidSvgCache.size > mermaidSvgCacheLimit) {
        const firstKey = mermaidSvgCache.keys().next().value;
        if (firstKey !== undefined) mermaidSvgCache.delete(firstKey);
      }
      mermaidSvgInFlight.delete(cacheKey);
      return entry;
    })
    .catch((error) => {
      mermaidSvgInFlight.delete(cacheKey);
      throw error;
    });

  mermaidSvgInFlight.set(cacheKey, svgPromise);
  return svgPromise.then((entry) => reinstanceMermaidSvg(entry, renderId));
}

function reinstanceMermaidSvg(entry: CachedMermaidSvg, renderId: string) {
  if (entry.renderId === renderId) return entry.svg;
  return entry.svg.replaceAll(entry.renderId, renderId);
}

async function renderMermaidSvg(renderId: string, code: string) {
  const mermaid = (await import('mermaid')).default;
  if (!mermaidInitialized) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: {
        background: '#fffdfa',
        primaryColor: '#f4efe4',
        primaryTextColor: '#34322e',
        primaryBorderColor: 'rgba(101, 84, 58, 0.28)',
        lineColor: '#9f8a68',
        fontFamily: 'Anthropic Sans, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
      },
    });
    mermaidInitialized = true;
  }

  const result = await mermaid.render(renderId, code.trim());
  return result.svg;
}

const MessageMermaidFallbackPreview = memo(function MessageMermaidFallbackPreview({ code }: { code: string }) {
  const diagram = useMemo(() => parseMermaidFallbackDiagram(code), [code]);
  const height = useMemo(() => Math.max(118, 40 + diagram.nodes.length * 54), [diagram.nodes.length]);

  return (
    <svg className="aui-mermaid-svg" role="img" aria-label="Mermaid fallback diagram preview" viewBox={`0 0 560 ${height}`} preserveAspectRatio="xMinYMin meet">
      <defs>
        <marker id="aui-mermaid-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>
      <rect className="aui-mermaid-canvas" x="0.5" y="0.5" width="559" height={height - 1} rx="12" />
      {diagram.edges.map((edge, index) => {
        const fromIndex = diagram.nodes.findIndex((node) => node.id === edge.from);
        const toIndex = diagram.nodes.findIndex((node) => node.id === edge.to);
        if (fromIndex === -1 || toIndex === -1) return null;
        const fromY = 46 + fromIndex * 54;
        const toY = 46 + toIndex * 54;
        const midY = (fromY + toY) / 2;
        return (
          <path
            key={`${edge.from}-${edge.to}-${index}`}
            className="aui-mermaid-edge"
            d={`M 378 ${fromY} C 430 ${fromY}, 430 ${midY}, 430 ${toY} L 382 ${toY}`}
            markerEnd="url(#aui-mermaid-arrow)"
          />
        );
      })}
      {diagram.nodes.map((node, index) => {
        const y = 24 + index * 54;
        return (
          <g key={node.id} className="aui-mermaid-node">
            <rect x="46" y={y} width="316" height="44" rx="10" />
            <text x="66" y={y + 27}>
              {node.label}
            </text>
          </g>
        );
      })}
      {!diagram.edges.length ? (
        <g className="aui-mermaid-empty">
          <Sparkles size={15} />
          <text x="66" y={height - 22}>Mermaid preview</text>
        </g>
      ) : null}
    </svg>
  );
});

function parseMermaidFallbackDiagram(code: string) {
  const nodes = new Map<string, string>();
  const edges: Array<{ from: string; to: string }> = [];
  const lines = code
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('%%') && !/^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram)/i.test(line));

  for (const line of lines) {
    const match = line.match(/^(.+?)\s*(?:-->|---|==>|-.->)\s*(.+?)(?:\s*[:;].*)?$/);
    if (!match) continue;
    const from = parseMermaidNodeToken(match[1]);
    const to = parseMermaidNodeToken(match[2]);
    nodes.set(from.id, from.label);
    nodes.set(to.id, to.label);
    edges.push({ from: from.id, to: to.id });
  }

  if (!nodes.size) {
    const fallbackLabel = lines[0]?.replace(/[:;]+$/, '') || 'Diagram';
    nodes.set('diagram', fallbackLabel.slice(0, 48));
  }

  return {
    nodes: Array.from(nodes, ([id, label]) => ({ id, label })),
    edges,
  };
}

function parseMermaidNodeToken(token: string) {
  const trimmed = token.trim().replace(/[:;]+$/, '');
  const labelMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*(?:\["([^"]+)"\]|\(([^)]+)\)|\{([^}]+)\})/);
  if (labelMatch) {
    return {
      id: labelMatch[1],
      label: (labelMatch[2] || labelMatch[3] || labelMatch[4] || labelMatch[5] || labelMatch[1]).slice(0, 44),
    };
  }

  const bare = trimmed.match(/[A-Za-z0-9_-]+/)?.[0] ?? 'node';
  return { id: bare, label: bare.slice(0, 44) };
}

function MessageMarkdownTable({ block }: { block: Extract<MessageMarkdownBlock, { type: 'table' }> }) {
  return (
    <div className="aui-markdown-table-wrap">
      <table className="aui-markdown-table">
        <thead>
          <tr>
            {block.headers.map((header, index) => (
              <th key={`${header}-${index}`} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={`row-${rowIndex}`}>
              {block.headers.map((_, cellIndex) => (
                <td key={`cell-${rowIndex}-${cellIndex}`}>{row[cellIndex] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function parseMessageMarkdown(content: string): MessageMarkdownBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: MessageMarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const fence = line.match(/^```([A-Za-z0-9_-]+)?\s*$/);

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (fence) {
      const language = fence[1] ?? 'text';
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) index += 1;
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    if (isMarkdownTableStart(lines, index)) {
      const tableLines: string[] = [lines[index], lines[index + 1]];
      index += 2;

      while (index < lines.length && isMarkdownTableRow(lines[index])) {
        tableLines.push(lines[index]);
        index += 1;
      }

      blocks.push(parseMarkdownTable(tableLines));
      continue;
    }

    const paragraphLines = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^```/.test(lines[index]) &&
      !isMarkdownTableStart(lines, index)
    ) {
      paragraphLines.push(lines[index]);
      index += 1;
    }

    blocks.push({ type: 'paragraph', text: paragraphLines.join('\n') });
  }

  return blocks;
}

function isMarkdownTableStart(lines: string[], index: number) {
  return isMarkdownTableRow(lines[index]) && Boolean(lines[index + 1]?.match(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/));
}

function isMarkdownTableRow(line: string | undefined) {
  return Boolean(line && line.includes('|') && line.replace(/\|/g, '').trim());
}

function parseMarkdownTable(lines: string[]): Extract<MessageMarkdownBlock, { type: 'table' }> {
  const headers = splitMarkdownTableRow(lines[0]);
  const rows = lines.slice(2).map(splitMarkdownTableRow).filter((row) => row.some(Boolean));
  return { type: 'table', headers, rows };
}

function splitMarkdownTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function MessageAttachmentCards({
  attachments,
  onAttachmentDownload,
}: {
  attachments: WorkspaceAttachment[];
  onAttachmentDownload?: (attachmentId: string) => MaybePromise<void>;
}) {
  return (
    <div className="aui-message-file-stack" aria-label="Files">
      {attachments.map((attachment) => (
        <article className="aui-message-file-card" key={attachment.id} aria-label={`Submitted file ${attachment.name}`}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{attachment.name}</strong>
            <small>
              {attachmentEncodingLabel(attachment.encoding)} · {formatBytes(attachment.size)}
            </small>
          </span>
          {onAttachmentDownload ? (
            <button type="button" aria-label={`Download ${attachment.name}`} onClick={() => runAsyncAction(() => onAttachmentDownload(attachment.id))}>
              <Download size={14} />
              Download
            </button>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function MessageProtocolCards({ message }: { message: WorkspaceMessage }) {
  const tools = message.streamTools ?? [];
  const toolResults = message.streamToolResults ?? [];
  const interaction = message.streamInteraction;
  const citations = messageCitationsFor(message);
  const showLimit = Boolean(message.messageLimit);
  const showStop = message.stopReason && message.stopReason !== 'end_turn';

  if (!tools.length && !toolResults.length && !interaction && !citations.length && !showLimit && !showStop) return null;

  return (
    <div className="aui-message-protocol-stack" aria-label="Assistant activity">
      {tools.map((tool) => (
        <article className="aui-message-protocol-card" key={tool.id}>
          <span className="aui-message-file-icon">
            <Search size={16} />
          </span>
          <span>
            <strong>{toolLabel(tool)}</strong>
            <small>{toolStatusText(tool)}</small>
          </span>
        </article>
      ))}
      {toolResults.map((result, index) => (
        <article className="aui-message-protocol-card" key={toolResultCardKey(result, index)}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{toolResultTitle(result)}</strong>
            <small>{toolResultMeta(result)}</small>
          </span>
        </article>
      ))}
      {citations.map((citation, index) => (
        <article className="aui-message-protocol-card" key={citationCardKey(citation, index)}>
          <span className="aui-message-file-icon">
            <Link2 size={16} />
          </span>
          <span>
            <strong>
              {citation.url ? (
                <a href={citation.url} target="_blank" rel="noreferrer">
                  {citationTitle(citation)}
                </a>
              ) : (
                citationTitle(citation)
              )}
            </strong>
            <small>{citationMeta(citation)}</small>
          </span>
        </article>
      ))}
      {interaction ? (
        <article className="aui-message-protocol-card aui-message-choice-card" aria-label={interaction.prompt}>
          <span className="aui-message-file-icon">
            <CheckSquare size={16} />
          </span>
          <span>
            <strong>{interaction.prompt}</strong>
            <small>{interaction.choices.length} options available</small>
          </span>
          <div>
            {interaction.choices.map((choice) => (
              <span className="aui-message-choice-chip" key={choice.id}>
                {choice.label}
              </span>
            ))}
          </div>
        </article>
      ) : null}
      {message.messageLimit ? (
        <article className="aui-message-protocol-card">
          <span className="aui-message-file-icon">
            <Gauge size={16} />
          </span>
          <span>
            <strong>{messageLimitTitle(message.messageLimit)}</strong>
            <small>{messageLimitMeta(message.messageLimit)}</small>
          </span>
        </article>
      ) : null}
      {showStop ? (
        <article className="aui-message-protocol-card">
          <span className="aui-message-file-icon">
            <Square size={15} />
          </span>
          <span>
            <strong>{stopReasonTitle(message.stopReason)}</strong>
            <small>The stream preserved the terminal stop reason.</small>
          </span>
        </article>
      ) : null}
    </div>
  );
}

type NormalizedWorkspaceCitation = WorkspaceStreamCitation;

function messageCitationsFor(message: WorkspaceMessage): NormalizedWorkspaceCitation[] {
  const candidates = [...(message.streamCitations ?? []), ...(message.citations ?? [])];
  const citations = candidates
    .map(normalizeWorkspaceCitation)
    .filter((citation): citation is NormalizedWorkspaceCitation => Boolean(citation));
  const seen = new Set<string>();

  return citations.filter((citation, index) => {
    const key = citationStableKey(citation, index);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeWorkspaceCitation(candidate: WorkspaceStreamCitation): NormalizedWorkspaceCitation | null {
  if (!isPlainRecord(candidate)) return null;

  const wrapper = candidate as Record<string, unknown>;
  const id = firstString(wrapper.id);
  const title = firstString(wrapper.title);
  const url = firstString(wrapper.url);
  const sourceName = firstString(wrapper.sourceName);
  const sources = Array.isArray(wrapper.sources) ? wrapper.sources : undefined;
  const metadata = wrapper.metadata;

  if (!id && !title && !url && !sourceName && !sources?.length && metadata === undefined) return null;

  const normalized: NormalizedWorkspaceCitation = {
    id: id ?? citationFallbackId(title, url, sourceName),
    ...(title ? { title } : {}),
    ...(url ? { url } : {}),
    ...(metadata !== undefined ? { metadata } : {}),
    ...(sourceName ? { sourceName } : {}),
    ...(sources ? { sources } : {}),
  };
  const ended = citationEnded(wrapper);
  const blockIndex = firstNumber(wrapper.blockIndex);
  const startIndex = firstNumber(wrapper.startIndex);
  const endIndex = firstNumber(wrapper.endIndex);

  return {
    ...normalized,
    ...(ended !== undefined ? { ended } : {}),
    ...(firstString(wrapper.status) ? { status: firstString(wrapper.status) } : {}),
    ...(blockIndex !== undefined ? { blockIndex } : {}),
    ...(startIndex !== undefined ? { startIndex } : {}),
    ...(endIndex !== undefined ? { endIndex } : {}),
  };
}

function citationCardKey(citation: NormalizedWorkspaceCitation, index: number) {
  return `${citationStableKey(citation, index)}-${index}`;
}

function citationStableKey(citation: NormalizedWorkspaceCitation, index: number) {
  return citation.id || citation.url || citation.title || `${citation.sourceName ?? 'citation'}-${index}`;
}

function citationTitle(citation: NormalizedWorkspaceCitation) {
  if (citation.title?.trim()) return citation.title.trim();
  if (citation.url) return citationHost(citation.url);
  if (citation.sourceName) return `${formatCitationToolName(citation.sourceName)} citation`;
  return 'Citation metadata';
}

function citationMeta(citation: NormalizedWorkspaceCitation) {
  const parts = [
    citation.sourceName ? formatCitationToolName(citation.sourceName) : undefined,
    citation.url ? citationHost(citation.url) : undefined,
    citation.ended || citation.status === 'complete' || citation.status === 'ended' ? 'Citation complete' : 'Citation preserved',
  ].filter((part): part is string => Boolean(part));

  return parts.join(' · ');
}

function citationHost(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function formatCitationToolName(toolName: string) {
  const label = toolName.replace(/[_-]+/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function citationEnded(record: Record<string, unknown>) {
  const ended = firstBoolean(record.ended);
  if (ended !== undefined) return ended;

  const status = firstString(record.status)?.toLowerCase();
  if (status === 'complete' || status === 'completed' || status === 'ended') return true;
  if (status === 'open' || status === 'started') return false;
  if (firstNumber(record.endIndex) !== undefined) return true;
  return undefined;
}

function citationFallbackId(title?: string, url?: string, sourceName?: string) {
  return [url, title, sourceName].filter(Boolean).join('|') || 'citation';
}

function firstString(...values: unknown[]) {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0)?.trim();
}

function firstNumber(...values: unknown[]) {
  return values.find((value): value is number => typeof value === 'number' && Number.isFinite(value));
}

function firstBoolean(...values: unknown[]) {
  return values.find((value): value is boolean => typeof value === 'boolean');
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function messageArtifactsFor(message: WorkspaceMessage, artifacts: WorkspaceListItem[]) {
  const streamArtifacts = message.streamArtifacts ?? [];
  if (!streamArtifacts.length) return artifacts;

  const merged = [...artifacts];
  const existingKeys = new Set(artifacts.flatMap((artifact) => [artifact.id, artifact.title]));

  for (const artifact of streamArtifacts) {
    if (existingKeys.has(artifact.id) || existingKeys.has(artifact.title)) continue;
    merged.push({
      id: artifact.id,
      title: artifact.title,
      subtitle: artifact.preview ?? 'Artifact metadata arrived through the response stream.',
      meta: `${artifact.artifactType} · Stream`,
      kind: artifact.artifactType === 'code' ? 'code' : artifact.artifactType === 'canvas' ? 'canvas' : 'document',
      content: artifact.preview,
    });
  }

  return merged;
}

function MessageArtifactCards({
  artifacts,
  onArtifactSelect,
  onArtifactDownload,
  onArtifactsDownload,
}: {
  artifacts: WorkspaceListItem[];
  onArtifactSelect?: (artifactId: string | null) => void;
  onArtifactDownload?: (artifactId: string) => MaybePromise<void>;
  onArtifactsDownload?: (artifactIds: string[]) => MaybePromise<void>;
}) {
  return (
    <div className="aui-message-artifact-stack" aria-label="Files">
      {artifacts.map((artifact) => (
        <article className="aui-message-artifact-card" key={artifact.id} aria-label={`Artifact ${artifact.title}`}>
          <span className="aui-message-file-icon">
            <FileText size={16} />
          </span>
          <span>
            <strong>{artifact.title}</strong>
            <small>{artifact.meta ?? artifact.subtitle}</small>
          </span>
          {onArtifactSelect || onArtifactDownload ? (
            <div>
              {onArtifactSelect ? (
                <button type="button" aria-label={`View ${artifact.title}`} onClick={() => onArtifactSelect(artifact.id)}>
                  <Eye size={14} />
                  View
                </button>
              ) : null}
              {onArtifactDownload ? (
                <button type="button" aria-label={`Download ${artifact.title}`} onClick={() => runAsyncAction(() => onArtifactDownload(artifact.id))}>
                  <Download size={14} />
                  Download
                </button>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
      {artifacts.length > 1 && onArtifactsDownload ? (
        <button className="aui-message-download-all" type="button" onClick={() => runAsyncAction(() => onArtifactsDownload(artifacts.map((artifact) => artifact.id)))}>
          Download all
        </button>
      ) : null}
    </div>
  );
}

function toolLabel(tool: WorkspaceStreamToolUse) {
  if (tool.name === 'project_knowledge_search') return 'Project knowledge search';
  return tool.name === 'web_search' ? 'Web search' : tool.name.replace(/[_-]+/g, ' ');
}

function toolResultCardKey(result: WorkspaceStreamToolResult, index: number) {
  return `${result.toolUseId ?? result.name}-${index}`;
}

function toolResultTitle(result: WorkspaceStreamToolResult) {
  if (result.name === 'project_knowledge_search') return 'Project knowledge result';
  if (result.name === 'web_search') return 'Web search result';
  return `${result.name.replace(/[_-]+/g, ' ')} result`;
}

function toolResultMeta(result: WorkspaceStreamToolResult) {
  const state = result.isError ? 'Error result' : 'Result preserved';
  const count = Array.isArray(result.content) ? ` · ${result.content.length} items` : '';
  return `${state}${count}`;
}

function toolStatusText(tool: WorkspaceStreamToolUse) {
  const status = tool.status ?? 'complete';
  if (status === 'running') return `${tool.type ?? 'tool'} · Running`;
  if (status === 'pending') return `${tool.type ?? 'tool'} · Waiting`;
  if (status === 'error') return `${tool.type ?? 'tool'} · Error`;
  return `${tool.type ?? 'tool'} · Complete`;
}

function messageLimitTitle(limit: WorkspaceStreamMessageLimit) {
  if (limit.remaining === 0) return 'Message limit reached';
  if (typeof limit.remaining === 'number') return `${limit.remaining} messages remaining`;
  return 'Message limit checked';
}

function messageLimitMeta(limit: WorkspaceStreamMessageLimit) {
  const reset = limit.resetsAt ? `Resets ${formatShortDate(limit.resetsAt)}` : 'Reset window unavailable';
  const scope = limit.claim ? ` · ${limit.claim}` : '';
  return `${limit.kind}${scope} · ${reset}`;
}

function stopReasonTitle(reason: WorkspaceStreamStopReason | undefined) {
  if (reason === 'max_tokens') return 'Stopped at length limit';
  if (reason === 'stop_sequence') return 'Stopped by sequence';
  if (reason === 'error') return 'Stopped after error';
  return 'Stream stopped';
}

function MessageVersionControls({
  message,
  onVersionChange,
}: {
  message: WorkspaceMessage;
  onVersionChange: (messageId: string, versionIndex: number) => MaybePromise<void>;
}) {
  const versions = message.versions?.length
    ? message.versions
    : [
        {
          id: `${message.id}-v1`,
          label: '1',
          content: message.content,
          createdAt: '',
          model: undefined,
        },
      ];
  const activeVersionIndex =
    typeof message.activeVersionIndex === 'number' && message.activeVersionIndex >= 0 && message.activeVersionIndex < versions.length
      ? message.activeVersionIndex
      : 0;
  const previousIndex = Math.max(0, activeVersionIndex - 1);
  const nextIndex = Math.min(versions.length - 1, activeVersionIndex + 1);

  return (
    <div className="aui-message-version-controls" aria-label="Message versions">
      <span className="aui-message-version-label">Versions</span>
      <small aria-label="Current message version">
        {activeVersionIndex + 1}/{versions.length}
      </small>
      <span>
        <button
          type="button"
          aria-label="Previous version"
          disabled={activeVersionIndex === 0}
          onClick={() => runAsyncAction(() => onVersionChange(message.id, previousIndex))}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          aria-label="Next version"
          disabled={activeVersionIndex >= versions.length - 1}
          onClick={() => runAsyncAction(() => onVersionChange(message.id, nextIndex))}
        >
          <ChevronRight size={14} />
        </button>
      </span>
    </div>
  );
}

function MessageActions({
  message,
  onEdit,
  onFeedback,
  onReadAloud,
  onRetry,
  userRetryVisible = true,
}: {
  message: WorkspaceMessage;
  onEdit?: (message: WorkspaceMessage) => void;
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative' | null) => MaybePromise<void>;
  onReadAloud?: (message: WorkspaceMessage) => MaybePromise<void>;
  onRetry?: (message: WorkspaceMessage) => MaybePromise<void>;
  userRetryVisible?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (message.status === 'streaming') return null;

  const copyMessage = async () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
    try {
      await navigator.clipboard?.writeText(message.content);
    } catch {
      // Some embedded browser environments do not expose clipboard writes; keep the UI receipt.
    }
  };

  if (message.role === 'user') {
    return (
      <div className="aui-message-actions" aria-label="Message actions">
        {message.privacy ? <span className="aui-message-action-date">{formatShortDate(message.privacy.submittedAt)}</span> : null}
        {userRetryVisible && onRetry ? (
          <button type="button" aria-label="Retry" title="Retry" data-testid="action-bar-retry" onClick={() => runAsyncAction(() => onRetry(message))}>
            <RotateCcw size={14} />
          </button>
        ) : null}
        {onEdit ? (
          <button type="button" aria-label="Edit" title="Edit" data-testid="action-bar-edit" onClick={() => onEdit(message)}>
            <PenLine size={14} />
          </button>
        ) : null}
        <button
          type="button"
          aria-label={copied ? 'Copied' : 'Copy'}
          title={copied ? 'Copied' : 'Copy'}
          data-testid="action-bar-copy"
          onClick={copyMessage}
        >
          <Copy size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="aui-message-actions" aria-label="Message actions">
      <button
        type="button"
        aria-label={copied ? 'Copied' : 'Copy'}
        title={copied ? 'Copied' : 'Copy'}
        data-testid="action-bar-copy"
        onClick={copyMessage}
      >
        <Copy size={14} />
      </button>
      {onReadAloud ? (
        <button
          type="button"
          aria-label="Read aloud"
          title="Read aloud"
          data-testid="action-bar-read-aloud"
          onClick={() => runAsyncAction(() => onReadAloud(message))}
          aria-pressed={Boolean(message.readAloudAt)}
        >
          <Volume2 size={14} />
        </button>
      ) : null}
      {onFeedback ? (
        <>
          <button
            type="button"
            aria-label="Give positive feedback"
            title="Give positive feedback"
            aria-pressed={message.feedback === 'positive'}
            onClick={() => runAsyncAction(() => onFeedback(message.id, message.feedback === 'positive' ? null : 'positive'))}
          >
            <ThumbsUp size={14} />
          </button>
          <button
            type="button"
            aria-label="Give negative feedback"
            title="Give negative feedback"
            aria-pressed={message.feedback === 'negative'}
            onClick={() => runAsyncAction(() => onFeedback(message.id, message.feedback === 'negative' ? null : 'negative'))}
          >
            <ThumbsDown size={14} />
          </button>
        </>
      ) : null}
      {onRetry ? (
        <button type="button" aria-label="Retry" title="Retry" data-testid="action-bar-retry" onClick={() => runAsyncAction(() => onRetry(message))}>
          <RotateCcw size={14} />
        </button>
      ) : null}
    </div>
  );
}

function messageErrorTitle(message: WorkspaceMessage) {
  if (message.errorCode === 'rate_limited') return 'Rate limit reached';
  if (message.errorCode === 'provider_error') return 'Provider interrupted';
  if (message.errorCode === 'malformed_stream') return 'Malformed stream';
  return 'Backend error';
}

function messageErrorMeta(message: WorkspaceMessage) {
  const retry = message.retryAfterMs ? `Retry after ${Math.ceil(message.retryAfterMs / 1000)}s` : message.recoverable ? 'Retry available' : 'Not recoverable';
  const code = message.errorCode ? `Code ${message.errorCode}` : 'Code backend_error';
  return `${code} · ${retry}`;
}

function AddMenu({
  researchEnabled,
  webSearchEnabled,
  onChooseFiles,
  onConnectorBrowse,
  onSkillsBrowse,
  onPluginsBrowse,
  onSettingsPatch,
}: {
  researchEnabled: boolean;
  webSearchEnabled: boolean;
  onChooseFiles: () => void;
  onConnectorBrowse: () => void;
  onSkillsBrowse: () => void;
  onPluginsBrowse: () => void;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
}) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef);

  const items = [
    { label: 'Add files', icon: Paperclip, detail: null },
    { label: 'Skills', icon: Beaker, detail: 'navigate' },
    { label: 'Add connector', icon: Grid2X2, detail: 'navigate' },
    { label: 'Add plugins...', icon: Sparkles, detail: null },
    { label: 'Research', icon: Search, detail: researchEnabled ? 'checked' : null },
    { label: 'Web search', icon: Grid2X2, detail: webSearchEnabled ? 'checked' : null },
  ];

  return (
    <div ref={menuRef} id="aui-add-menu" className="aui-popover aui-add-menu" role="menu">
      {items.map((item) => {
        const checked = item.label === 'Research' ? researchEnabled : item.label === 'Web search' ? webSearchEnabled : undefined;
        const role = checked === undefined ? 'menuitem' : 'menuitemcheckbox';

        return (
          <button
            key={item.label}
            type="button"
            role={role}
            aria-checked={checked}
            onClick={
              item.label === 'Add files'
                ? onChooseFiles
                : item.label === 'Skills'
                  ? onSkillsBrowse
                : item.label === 'Add connector'
                  ? onConnectorBrowse
                : item.label === 'Add plugins...'
                  ? onPluginsBrowse
                : item.label === 'Research'
                  ? () => runAsyncAction(() => onSettingsPatch({ researchEnabled: !researchEnabled }))
                  : item.label === 'Web search'
                    ? () => runAsyncAction(() => onSettingsPatch({ webSearchEnabled: !webSearchEnabled }))
                    : undefined
            }
          >
            <item.icon size={17} />
            <span>{item.label}</span>
            {item.detail === 'navigate' ? <ChevronDown size={14} className="aui-rotate-left" /> : null}
            {item.detail === 'checked' ? (
              <span className="aui-check" aria-hidden="true">
                ✓
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ModelMenu({
  models,
  settings,
  onSettingsPatch,
}: {
  models: WorkspaceModel[];
  settings: WorkspaceSettingsSummary;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
}) {
  const [moreModelsOpen, setMoreModelsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useMenuKeyboard(menuRef);

  const selectModel = (modelId: string) => {
    runAsyncAction(() => onSettingsPatch({
      selectedModel: modelId,
      effort: defaultEffortForClaudeModel(modelId),
    }));
  };

  return (
    <div ref={menuRef} id="aui-model-menu" className="aui-popover aui-model-menu" role="menu">
      {models.map((model) => (
        <button key={model.id} type="button" role="menuitemradio" aria-checked={settings.selectedModel === model.id} onClick={() => selectModel(model.id)}>
          <span>
            <strong>{model.shortLabel}</strong>
            <small>{model.description}</small>
          </span>
          {settings.selectedModel === model.id ? (
            <span className="aui-check" aria-hidden="true">
              ✓
            </span>
          ) : null}
        </button>
      ))}
      <div className="aui-popover-divider" />
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={settings.effort === 'max'}
        onClick={() => runAsyncAction(() => onSettingsPatch({ effort: settings.effort === 'max' ? 'default' : 'max' }))}
      >
        <span>
          <strong>Effort</strong>
        </span>
        <span>{settings.effort === 'max' ? 'Max' : 'Default'}</span>
        <ChevronDown size={14} className="aui-rotate-left" />
      </button>
      <div className="aui-popover-divider" />
      <button type="button" role="menuitem" aria-expanded={moreModelsOpen} aria-haspopup="menu" onClick={() => setMoreModelsOpen((open) => !open)}>
        <span>
          <strong>More models</strong>
        </span>
        <ChevronDown size={14} className="aui-rotate-left" />
      </button>
      {moreModelsOpen ? (
        <div className="aui-model-more-panel" role="menu" aria-label="More models">
          {models.map((model) => (
            <button key={`more-${model.id}`} type="button" role="menuitemradio" aria-checked={settings.selectedModel === model.id} onClick={() => selectModel(model.id)}>
              <span>
                <strong>{model.label}</strong>
                <small>{model.description}</small>
              </span>
              {settings.selectedModel === model.id ? (
                <span className="aui-check" aria-hidden="true">
                  ✓
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ProductSurfaceProps = Pick<
  AssistantWorkspaceProps,
  | 'activeConversationId'
  | 'activeMenu'
  | 'codeBranches'
  | 'codeRepositories'
  | 'composerValue'
  | 'isSending'
  | 'messages'
  | 'models'
  | 'settings'
  | 'onComposerChange'
  | 'onMenuChange'
  | 'onRouteChange'
  | 'onSendMessage'
  | 'onSettingsPatch'
> & {
  route: Extract<WorkspaceRoute, 'code' | 'design'>;
};

type CodeListItem = {
  title: string;
  type: 'session' | 'pull-request';
  trailing?: 'Archive session';
};

const codeSessions: CodeListItem[] = [
  {
    title: 'Project architecture review and optimization',
    type: 'session',
    trailing: 'Archive session',
  },
  {
    title: 'Data pipeline architecture design',
    type: 'session',
    trailing: 'Archive session',
  },
];

const codePullRequests: CodeListItem[] = [
  {
    title: 'PR #4',
    type: 'pull-request',
  },
];

const designTabs = ['Recent', 'Your designs', 'Design systems', 'Examples'] as const;

const designTemplates = [
  { label: 'Slides', detail: 'Presentations & pitch decks', icon: FileText },
  { label: 'Product prototype', detail: 'Interactive app prototypes', icon: Grid2X2 },
  { label: 'Product wireframe', detail: 'Lo-fi screens & flows', icon: Square },
  { label: 'Document', detail: 'Resumes, PDFs, etc', icon: FileText },
  { label: 'Animation', detail: 'Motion graphics & loops', icon: Sparkles },
  { label: 'Blank canvas', detail: 'Start from scratch', icon: Plus },
];

function ProductSurface(props: ProductSurfaceProps) {
  if (props.route === 'code') return <CodeWorkspaceSurface {...props} />;
  return <DesignWorkspaceSurface {...props} />;
}

function CodeWorkspaceSurface({
  activeConversationId,
  activeMenu,
  codeBranches,
  codeRepositories,
  composerValue,
  isSending,
  messages,
  models,
  settings,
  onComposerChange,
  onMenuChange,
  onRouteChange,
  onSendMessage,
  onSettingsPatch,
}: ProductSurfaceProps) {
  const hasLiveSession = Boolean(activeConversationId && messages.length);
  const canSend = Boolean(composerValue.trim()) && !isSending;
  const activeRepository = codeRepositories[0];
  const activeBranch = codeBranches.find((branch) => branch.default) ?? codeBranches[0];
  const repositoryName = activeRepository?.name ?? 'pretext-TUI';
  const branchName = activeBranch?.name ?? activeRepository?.defaultBranch ?? 'main';

  return (
    <section className="aui-product-surface aui-code-workspace" aria-label="Claude Code">
      <header className="aui-code-header">
        <h1>Welcome back, {settings.displayName}</h1>
      </header>

      <div className="aui-code-columns">
        <section className="aui-code-feed" aria-label="Claude Code sessions">
          {hasLiveSession ? (
            <>
              <div className="aui-code-section-header">
                <h2>Session</h2>
                <button type="button" aria-label="Archive session">
                  <Archive size={16} />
                </button>
              </div>
              <div className="aui-product-transcript">
                <MessageTranscript messages={messages} />
              </div>
            </>
          ) : (
            <>
              <CodeSection title="Sessions" items={codeSessions} />
              <CodeSection title="Pull requests" items={codePullRequests} />
            </>
          )}
        </section>
      </div>

      <div className="aui-code-composer" aria-label="Claude Code input">
        <div className="aui-code-context-row">
          <button type="button">
            Default
            <ChevronDown size={14} />
          </button>
          <button type="button">
            {repositoryName}
            <ChevronDown size={14} />
          </button>
          <button type="button">
            {branchName}
            <ChevronDown size={14} />
          </button>
          <button type="button" aria-label="Add repository" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            <Github size={15} />
          </button>
        </div>

        <div className="aui-code-editor">
          <textarea
            aria-label="Ask Claude Code"
            data-aui-shortcut="composer"
            placeholder="Ask Claude Code to build, review, or explain code"
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runAsyncAction(onSendMessage);
              }
            }}
          />
          <button className="aui-send-button" type="button" aria-label="Send" disabled={!canSend} onClick={() => runAsyncAction(onSendMessage)}>
            <Send size={16} />
          </button>
        </div>

        <div className="aui-code-toolbar">
          <div>
            <button type="button">
              Accept edits
              <ChevronDown size={13} />
            </button>
            <button type="button" aria-label="Add">
              <Plus size={17} />
            </button>
            <button type="button" aria-label="Press and hold to record">
              <Mic size={17} />
            </button>
            <button type="button" aria-label="Dictation settings">
              <SlidersHorizontal size={16} />
            </button>
          </div>
          <div>
            <div className="aui-menu-anchor">
              <button
                type="button"
                aria-label={`Model: ${modelLabel(settings.selectedModel, models)} ${settings.effort === 'max' ? 'High' : 'Default'}`}
                aria-controls="aui-model-menu"
                aria-expanded={activeMenu === 'model'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
              >
                {modelShortLabel(settings.selectedModel, models)}
                <ChevronDown size={13} />
              </button>
              {activeMenu === 'model' ? <ModelMenu models={models} settings={settings} onSettingsPatch={onSettingsPatch} /> : null}
            </div>
            <button
              type="button"
              aria-pressed={settings.effort === 'max'}
              onClick={() => runAsyncAction(() => onSettingsPatch({ effort: settings.effort === 'max' ? 'default' : 'max' }))}
            >
              Effort: {settings.effort === 'max' ? 'Max' : 'Default'}
            </button>
            <button type="button">
              Usage: plan 21%
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CodeSection({ title, items }: { title: string; items: CodeListItem[] }) {
  return (
    <section className="aui-code-section" aria-label={title}>
      <div className="aui-code-section-header">
        <h2>{title}</h2>
      </div>
      <div className="aui-code-list">
        {items.map((item) => (
          <article key={item.title} className="aui-code-row">
            <button type="button" aria-label={`Open session ${item.title}`}>
              <span>{item.title}</span>
            </button>
            {item.trailing ? (
              <button type="button" aria-label={item.trailing}>
                <Archive size={15} />
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function DesignWorkspaceSurface({
  activeMenu,
  composerValue,
  isSending,
  messages,
  models,
  settings,
  onComposerChange,
  onMenuChange,
  onRouteChange,
  onSendMessage,
  onSettingsPatch,
}: ProductSurfaceProps) {
  const [activeTab, setActiveTab] = useState<(typeof designTabs)[number]>('Recent');
  const [activeTemplate, setActiveTemplate] = useState(designTemplates[0].label);
  const [showIntro, setShowIntro] = useState(true);
  const canGenerate = Boolean(composerValue.trim()) && !isSending;

  return (
    <section className="aui-product-surface aui-design-workspace" aria-label="Claude Design">
      <header className="aui-design-topbar">
        <div className="aui-design-tabs" role="tablist" aria-label="Design views">
          {designTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? 'is-active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <label className="aui-design-search">
          <Search size={15} />
          <input type="search" role="searchbox" placeholder="Search designs" />
        </label>
        <button className="aui-design-profile" type="button" aria-label="Profile and connectors" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          <Grid2X2 size={17} />
        </button>
      </header>

      <div className="aui-design-stage">
        <button className="aui-design-system-button" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          Design system: None
          <ChevronDown size={14} />
        </button>

        <div className="aui-design-template-strip" aria-label={`${activeTab} design starters`}>
          {designTemplates.map((template) => {
            const Icon = template.icon;
            return (
              <button
                key={template.label}
                type="button"
                className={activeTemplate === template.label ? 'is-active' : ''}
                onClick={() => setActiveTemplate(template.label)}
              >
                <Icon size={22} />
                <strong>{template.label}</strong>
                <span>{template.detail}</span>
              </button>
            );
          })}
        </div>

        <div className="aui-design-composer" aria-label="Create a design">
          <textarea
            aria-label="Describe your design idea"
            data-aui-shortcut="composer"
            placeholder="Describe your idea or attach a file first"
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runAsyncAction(onSendMessage);
              }
            }}
          />
          <div className="aui-design-composer-actions">
            <div className="aui-menu-anchor">
              <button
                type="button"
                aria-label={`Change model: ${modelLabel(settings.selectedModel, models)}`}
                aria-controls="aui-model-menu"
                aria-expanded={activeMenu === 'model'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
              >
                Change model
              </button>
              {activeMenu === 'model' ? <ModelMenu models={models} settings={settings} onSettingsPatch={onSettingsPatch} /> : null}
            </div>
            <button type="button" disabled={!canGenerate} onClick={() => runAsyncAction(onSendMessage)}>
              Generate
            </button>
          </div>
        </div>

        {messages.length ? (
          <div className="aui-design-output">
            <MessageTranscript messages={messages} />
          </div>
        ) : (
          <button className="aui-design-setup" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            Set up design system
          </button>
        )}
      </div>

      {showIntro ? (
        <button className="aui-design-skip" type="button" onClick={() => setShowIntro(false)}>
          Skip intro
        </button>
      ) : null}
    </section>
  );
}

function CustomizePersonalPluginsPanel({ onOpenPluginsDirectory }: { onOpenPluginsDirectory: () => void }) {
  return (
    <div className="aui-personal-plugins">
      <div>
        <span>Personal plugins</span>
        <button type="button" aria-label="Add plugin" onClick={onOpenPluginsDirectory}>
          <Plus size={15} />
        </button>
      </div>
      <p>Give Claude role-level expertise with plugins</p>
      <button type="button" onClick={onOpenPluginsDirectory}>
        Browse plugins
      </button>
    </div>
  );
}

function SkillsSurface({
  connectors,
  plugins,
  onConnectorCreate,
  onConnectorStatusChange,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  skills,
}: {
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
  skills: WorkspaceSkill[];
}) {
  const [activeSkillId, setActiveSkillId] = useState<string | undefined>(skills[0]?.id);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    name: '',
    category: 'Custom',
    description: '',
    prompt: '',
    triggerExamples: '',
  });
  const [createState, setCreateState] = useState<{ status: 'idle' | 'saving' | 'error'; message?: string }>({ status: 'idle' });
  const createDialogRef = useRef<HTMLElement | null>(null);
  const createNameInputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(createDialogRef, {
    active: createDialogOpen,
    initialFocusRef: createNameInputRef,
    onEscape: () => setCreateDialogOpen(false),
  });

  useEffect(() => {
    if (!skills.length) {
      setActiveSkillId(undefined);
      return;
    }

    if (!activeSkillId || !skills.some((skill) => skill.id === activeSkillId)) {
      setActiveSkillId(skills[0].id);
    }
  }, [activeSkillId, skills]);

  const categories = ['All', ...Array.from(new Set(skills.map((skill) => skill.category)))];

  useEffect(() => {
    if (!categories.includes(activeCategory)) setActiveCategory('All');
  }, [activeCategory, categories]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredSkills = skills.filter((skill) => {
    if (activeCategory !== 'All' && skill.category !== activeCategory) return false;
    if (!normalizedSearch) return true;
    return [skill.name, skill.description, skill.category, skill.prompt, ...skill.triggerExamples]
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch);
  });
  const selectedSkill = filteredSkills.find((skill) => skill.id === activeSkillId) ?? filteredSkills[0];
  const openPluginsDirectory = () => setDirectoryDialogOpen(true);

  const createSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = createDraft.name.trim();
    if (!name) {
      setCreateState({ status: 'error', message: 'Skill name is required.' });
      return;
    }

    setCreateState({ status: 'saving' });

    try {
      const skill = await onSkillCreate({
        name,
        category: createDraft.category.trim() || 'Custom',
        description: createDraft.description.trim(),
        prompt: createDraft.prompt.trim(),
        triggerExamples: createDraft.triggerExamples
          .split(',')
          .map((example) => example.trim())
          .filter(Boolean),
      });
      setCreateDraft({ name: '', category: 'Custom', description: '', prompt: '', triggerExamples: '' });
      setActiveCategory(skill.category);
      setSearchTerm('');
      setSearchOpen(false);
      setActiveSkillId(skill.id);
      setCreateDialogOpen(false);
      setCreateState({ status: 'idle' });
    } catch (error) {
      setCreateState({ status: 'error', message: error instanceof Error ? error.message : 'Skill request failed.' });
    }
  };

  return (
    <section className="aui-connectors-workspace aui-skills-workspace" aria-label="Customize skills">
      <aside className="aui-customize-panel" aria-label="Customize">
        <header>
          <button type="button" aria-label="Back" onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>Customize</strong>
        </header>
        <nav aria-label="Customize sections">
          <a aria-current="page" href={workspaceHrefForCustomizeView('skills')} onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}>
            <Sparkles size={18} />
            <span>Skills</span>
          </a>
          <a href={workspaceHrefForCustomizeView('connectors')} onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}>
            <Link2 size={18} />
            <span>Connectors</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <section className="aui-connector-list-panel" aria-label="Skills">
        <header>
          {searchOpen ? (
            <label className="aui-connector-search">
              <Search size={16} />
              <input
                autoFocus
                data-aui-shortcut="search"
                placeholder="Search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
          ) : (
            <h1>Skills</h1>
          )}
          <div className="aui-connector-header-actions">
            <button
              type="button"
              aria-label={searchOpen ? 'Close search' : 'Search skills'}
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchTerm('');
              }}
            >
              {searchOpen ? <X size={16} /> : <Search size={16} />}
            </button>
            <button type="button" aria-label="Add skill" onClick={() => setCreateDialogOpen(true)}>
              <Plus size={16} />
            </button>
          </div>
        </header>
        <div className="aui-connector-categories" aria-label="Skill categories">
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
              {category}
            </button>
          ))}
        </div>
        <div className="aui-connector-list" aria-label="Skill list">
          {filteredSkills.length ? (
            filteredSkills.map((skill) => (
              <button key={skill.id} type="button" data-active={skill.id === selectedSkill?.id} onClick={() => setActiveSkillId(skill.id)}>
                <span className="aui-connector-mark">
                  <Sparkles size={18} />
                </span>
                <span>
                  <strong>{skill.name}</strong>
                  <small>{skillStatusLabel(skill.status)}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="aui-connector-empty">No skills match your search.</p>
          )}
        </div>
      </section>

      <section className="aui-connector-detail-panel" aria-label={selectedSkill?.name ?? 'Skill details'}>
        {selectedSkill ? (
          <>
            <header>
              <div className="aui-connector-title">
                <span className="aui-connector-large-mark">
                  <Sparkles size={22} />
                </span>
                <h2>{selectedSkill.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => runAsyncAction(() => onSkillStatusChange(selectedSkill.id, selectedSkill.status === 'enabled' ? 'disabled' : 'enabled'))}
              >
                {selectedSkill.status === 'enabled' ? 'Disable' : 'Enable'}
              </button>
            </header>
            <div className="aui-connector-detail-body">
              <p>{selectedSkill.description}</p>
              <div className="aui-skill-prompt-card">
                <span>Instructions</span>
                <p>{selectedSkill.prompt}</p>
              </div>
              <ul>
                {selectedSkill.triggerExamples.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
              <div className="aui-connector-meta-grid">
                <span>Status</span>
                <strong>{skillStatusLabel(selectedSkill.status)}</strong>
                <span>Category</span>
                <strong>{selectedSkill.category}</strong>
                <span>Updated</span>
                <strong>{formatSkillDate(selectedSkill.updatedAt)}</strong>
              </div>
            </div>
          </>
        ) : (
          <div className="aui-connector-empty-detail">
            <Sparkles size={20} />
            <p>No skill selected.</p>
          </div>
        )}
      </section>

      {createDialogOpen ? (
        <div className="aui-dialog-backdrop" role="presentation">
          <section ref={createDialogRef} className="aui-connector-dialog aui-skill-dialog" role="dialog" aria-modal="true" aria-label="Create skill" tabIndex={-1}>
            <header>
              <div>
                <h2>Create skill</h2>
                <p>Save instructions Claude can apply when a task matches this skill.</p>
              </div>
              <button type="button" aria-label="Close skill dialog" onClick={() => setCreateDialogOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={createSkill}>
              <label>
                <span>Name</span>
                <input
                  ref={createNameInputRef}
                  value={createDraft.name}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Research notes"
                />
              </label>
              <label>
                <span>Category</span>
                <input
                  value={createDraft.category}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, category: event.target.value }))}
                />
              </label>
              <label>
                <span>Description</span>
                <textarea
                  value={createDraft.description}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Describe when Claude should use this skill"
                />
              </label>
              <label>
                <span>Instructions</span>
                <textarea
                  value={createDraft.prompt}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, prompt: event.target.value }))}
                  placeholder="Give Claude concrete rules to follow"
                />
              </label>
              <label>
                <span>Example triggers</span>
                <input
                  value={createDraft.triggerExamples}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, triggerExamples: event.target.value }))}
                  placeholder="Summarize a paper, Draft a PRD"
                />
              </label>
              {createState.status === 'error' ? <p className="aui-connector-dialog-error">{createState.message}</p> : null}
              <footer>
                <button type="button" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={createState.status === 'saving'}>
                  {createState.status === 'saving' ? 'Creating...' : 'Create skill'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          connectors={connectors}
          initialSection="Plugins"
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
    </section>
  );
}

function ConnectorsSurface({
  connectors,
  plugins,
  skills,
  onConnectorCreate,
  onConnectorDirectoryBrowse,
  onConnectorStatusChange,
  onCustomConnectorOpen,
  onCustomConnectorSubmit,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorDirectoryBrowse: () => void;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onCustomConnectorOpen: () => void;
  onCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const [activeConnectorId, setActiveConnectorId] = useState<string | undefined>(connectors[0]?.id);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [customConnectorDialogOpen, setCustomConnectorDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Connectors');

  useEffect(() => {
    if (!connectors.length) {
      setActiveConnectorId(undefined);
      return;
    }

    if (!activeConnectorId || !connectors.some((connector) => connector.id === activeConnectorId)) {
      setActiveConnectorId(connectors[0].id);
    }
  }, [activeConnectorId, connectors]);

  const categories = ['All', ...Array.from(new Set(connectors.map((connector) => connector.category)))];

  useEffect(() => {
    if (!categories.includes(activeCategory)) setActiveCategory('All');
  }, [activeCategory, categories]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredConnectors = connectors.filter((connector) => {
    if (activeCategory !== 'All' && connector.category !== activeCategory) return false;
    if (!normalizedSearch) return true;
    return [connector.name, connector.provider, connector.category, connector.description, ...connector.scopes]
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch);
  });
  const selectedConnector =
    filteredConnectors.find((connector) => connector.id === activeConnectorId) ?? filteredConnectors[0];
  const Icon = selectedConnector ? iconForConnector(selectedConnector) : Link2;

  const openCreateDialog = () => {
    setAddMenuOpen(false);
    onCustomConnectorOpen();
    setCustomConnectorDialogOpen(true);
  };
  const openPluginsDirectory = () => {
    setAddMenuOpen(false);
    setSearchOpen(false);
    setDirectoryInitialSection('Plugins');
    setDirectoryDialogOpen(true);
  };
  const selectedConnectorIsRemoteServer = selectedConnector?.source === 'remote_server';

  return (
    <section className="aui-connectors-workspace" aria-label="Customize connectors">
      <aside className="aui-customize-panel" aria-label="Customize">
        <header>
          <button type="button" aria-label="Back" onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>Customize</strong>
        </header>
        <nav aria-label="Customize sections">
          <a href={workspaceHrefForCustomizeView('skills')} onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}>
            <Sparkles size={18} />
            <span>Skills</span>
          </a>
          <a
            aria-current="page"
            href={workspaceHrefForCustomizeView('connectors')}
            onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}
          >
            <Link2 size={18} />
            <span>Connectors</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <section className="aui-connector-list-panel" aria-label="Connectors">
        <header>
          {searchOpen ? (
            <label className="aui-connector-search">
              <Search size={16} />
              <input
                autoFocus
                data-aui-shortcut="search"
                placeholder="Search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
          ) : (
            <h1>Connectors</h1>
          )}
          <div className="aui-connector-header-actions">
            <button
              type="button"
              aria-label={searchOpen ? 'Close search' : 'Search connectors'}
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchTerm('');
              }}
            >
              {searchOpen ? <X size={16} /> : <Search size={16} />}
            </button>
            <div className="aui-connector-add-anchor">
              <button type="button" aria-label="Add connector" onClick={() => setAddMenuOpen((open) => !open)}>
                <Plus size={16} />
              </button>
              {addMenuOpen ? (
                <div className="aui-connector-add-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setSearchOpen(false);
                      setDirectoryInitialSection('Connectors');
                      setDirectoryDialogOpen(true);
                      onConnectorDirectoryBrowse();
                    }}
                  >
                    Browse connectors
                  </button>
                  <button type="button" role="menuitem" onClick={openCreateDialog}>
                    Add custom connector
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <div className="aui-connector-categories" aria-label="Connector categories">
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
              {category}
            </button>
          ))}
        </div>
        <div className="aui-connector-list" aria-label="Connector list">
          {filteredConnectors.length ? (
            filteredConnectors.map((connector) => {
              const RowIcon = iconForConnector(connector);
              return (
                <button
                  key={connector.id}
                  type="button"
                  data-active={connector.id === selectedConnector?.id}
                  onClick={() => setActiveConnectorId(connector.id)}
                >
                  <span className="aui-connector-mark">
                    <RowIcon size={18} />
                  </span>
                  <span>
                    <strong>{connector.name}</strong>
                    <small>{statusLabel(connector.status)}</small>
                  </span>
                </button>
              );
            })
          ) : (
            <p className="aui-connector-empty">No connectors match your search.</p>
          )}
        </div>
      </section>

      <section className="aui-connector-detail-panel" aria-label={selectedConnector?.name ?? 'Connector details'}>
        {selectedConnector ? (
          <>
            <header>
              <div className="aui-connector-title">
                <span className="aui-connector-large-mark">
                  <Icon size={22} />
                </span>
                <h2>{selectedConnector.name}</h2>
              </div>
              <button
                type="button"
                disabled={selectedConnectorIsRemoteServer}
                title={selectedConnectorIsRemoteServer ? 'Custom connector connection state is managed by the remote MCP server flow.' : undefined}
                onClick={() => runAsyncAction(() => onConnectorStatusChange(selectedConnector.id, nextConnectorStatus(selectedConnector.status)))}
              >
                {selectedConnectorIsRemoteServer ? 'Review' : connectorActionLabel(selectedConnector.status)}
              </button>
            </header>
            <div className="aui-connector-detail-body">
              <p>{selectedConnector.description}</p>
              <ul>
                {selectedConnector.detailBullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <div className="aui-connector-meta-grid">
                <span>Status</span>
                <strong>{statusLabel(selectedConnector.status)}</strong>
                <span>Auth mode</span>
                <strong>{authModeLabel(selectedConnector.authMode)}</strong>
                <span>Scopes</span>
                <strong>{selectedConnector.scopes.join(', ')}</strong>
                {selectedConnector.remoteServerUrl ? (
                  <>
                    <span>Remote MCP server</span>
                    <strong>{selectedConnector.remoteServerUrl}</strong>
                  </>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <div className="aui-connector-empty-detail">
            <Link2 size={20} />
            <p>No connector selected.</p>
          </div>
        )}
      </section>
      {customConnectorDialogOpen ? (
        <ProjectCustomConnectorDialog onClose={() => setCustomConnectorDialogOpen(false)} onSubmit={onCustomConnectorSubmit} />
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          connectors={connectors}
          initialSection={directoryInitialSection}
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
    </section>
  );
}

function handleCustomizeLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  view: WorkspaceCustomizeView,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onRouteChange('customize', workspaceHrefForCustomizeView(view));
}

function iconForConnector(connector: WorkspaceConnector): IconComponent {
  if (connector.provider.toLowerCase() === 'github') return Github;
  return Link2;
}

function statusLabel(status: WorkspaceConnector['status']) {
  if (status === 'connected') return 'Connected';
  if (status === 'attention') return 'Needs attention';
  return 'Not connected';
}

function connectorActionLabel(status: WorkspaceConnector['status']) {
  if (status === 'connected') return 'Disconnect';
  if (status === 'attention') return 'Review';
  return 'Connect';
}

function nextConnectorStatus(status: WorkspaceConnector['status']): WorkspaceConnector['status'] {
  return status === 'connected' ? 'available' : 'connected';
}

function authModeLabel(authMode: WorkspaceConnector['authMode']) {
  if (authMode === 'oauth') return 'OAuth';
  if (authMode === 'api_key') return 'API key';
  return 'OAuth';
}

function skillStatusLabel(status: WorkspaceSkill['status']) {
  return status === 'enabled' ? 'Enabled' : 'Disabled';
}

function formatSkillDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ChatHistorySurface({
  conversations,
  archivedConversations,
  searchQuery,
  selectedRouteItemIds,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationSelect,
  onConversationStar,
  onRouteItemSelectionChange,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionClear,
  onRouteSelectionDelete,
  onRouteSelectionSelectAll,
  onRouteChange,
  onSearchChange,
}: {
  conversations: WorkspaceListItem[];
  archivedConversations: WorkspaceListItem[];
  searchQuery: string;
  selectedRouteItemIds: string[];
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationRestore: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationSelect: (conversationId: string) => void;
  onConversationStar: (conversationId: string, starred: boolean) => MaybePromise<void>;
  onRouteItemSelectionChange: (itemId: string, selected: boolean) => void;
  onRouteSelectionArchive: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionRestore: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionClear: () => void;
  onRouteSelectionDelete: (route: WorkspaceRoute, itemIds: string[]) => MaybePromise<void>;
  onRouteSelectionSelectAll: (itemIds: string[]) => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSearchChange: (value: string) => void;
}) {
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'All' | 'Starred' | 'Archived'>('All');
  const [selectMode, setSelectMode] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const toggleSelectMode = () => {
    setOpenMenuId(null);
    setSelectMode((current) => {
      if (current) onRouteSelectionClear();
      return !current;
    });
  };

  const filteredConversations =
    filterMode === 'Archived'
      ? archivedConversations
      : filterMode === 'Starred'
        ? conversations.filter((conversation) => conversation.starred)
        : conversations;
  const selectedRouteItemIdSet = useMemo(() => new Set(selectedRouteItemIds), [selectedRouteItemIds]);
  const visibleItemIds = filteredConversations.map((conversation) => conversation.id);
  const visibleSelectedCount = visibleItemIds.filter((itemId) => selectedRouteItemIdSet.has(itemId)).length;

  return (
    <section className="aui-chat-history-surface" aria-label="Chats">
      <header className="aui-list-page-header">
        <div>
          <h1>Chats</h1>
        </div>
        <div className="aui-chat-history-actions">
          <div className="aui-chat-filter-anchor">
            <button type="button" aria-expanded={filterMenuOpen} onClick={() => setFilterMenuOpen((open) => !open)}>
              Filter by {filterMode}
              <ChevronDown size={14} />
            </button>
            {filterMenuOpen ? (
              <div className="aui-chat-history-menu" role="menu">
                {(['All', 'Starred', 'Archived'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitem"
                    aria-current={filterMode === option ? 'true' : undefined}
                    onClick={() => {
                      setFilterMode(option);
                      setFilterMenuOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button type="button" aria-pressed={selectMode} onClick={toggleSelectMode}>
            {selectMode ? 'Cancel' : 'Select chats'}
          </button>
          <button type="button" onClick={() => onRouteChange('new')}>
            New chat
          </button>
        </div>
      </header>
      <div className="aui-chat-history-toolbar">
        <label className="aui-chat-search">
          <Search size={16} />
          <input
            aria-label="Search your chats"
            data-aui-shortcut="search"
            placeholder="Search chats..."
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {searchQuery ? (
            <button type="button" aria-label="Clear search" onClick={() => onSearchChange('')}>
              <X size={15} />
            </button>
          ) : null}
        </label>
      </div>

      {selectMode ? (
        <RouteBulkToolbar
          route="chats"
          selectedCount={selectedRouteItemIds.length}
          visibleItemIds={visibleItemIds}
          visibleSelectedCount={visibleSelectedCount}
          onArchive={() => onRouteSelectionArchive('chats', selectedRouteItemIds)}
          onRestore={() => onRouteSelectionRestore('chats', selectedRouteItemIds)}
          onClear={onRouteSelectionClear}
          onDelete={() => onRouteSelectionDelete('chats', selectedRouteItemIds)}
          onSelectAll={() => onRouteSelectionSelectAll(visibleItemIds)}
          restoreMode={filterMode === 'Archived'}
        />
      ) : null}

      <table className="aui-chat-history-list" aria-label="Chat list">
        <thead className="aui-visually-hidden">
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Chat</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
        {filteredConversations.length ? (
          filteredConversations.map((conversation) => {
            const menuOpen = openMenuId === conversation.id;
            const selected = selectedRouteItemIdSet.has(conversation.id);
            const starred = Boolean(conversation.starred);
            const archived = filterMode === 'Archived' || Boolean(conversation.archived);

            return (
              <tr className="aui-chat-history-row" key={conversation.id} data-selected={selected || undefined}>
                <td className="aui-chat-row-select-cell">
                  {selectMode ? (
                    <label className="aui-chat-row-check" aria-label={`Select ${conversation.title}`}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(event) => onRouteItemSelectionChange(conversation.id, event.target.checked)}
                      />
                    </label>
                  ) : null}
                </td>
                <td className="aui-chat-row-title-cell">
                  <a
                    aria-label={conversation.title}
                    href={`/chat/${conversation.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      if (archived) return;
                      onConversationSelect(conversation.id);
                    }}
                  >
                    <strong>
                      {starred ? '★ ' : ''}
                      {conversation.title}
                    </strong>
                    {conversation.meta ? <span>{conversation.meta}</span> : null}
                  </a>
                </td>
                <td className="aui-chat-row-action-cell">
                  <button
                    type="button"
                    aria-label={`More options for ${conversation.title}`}
                    aria-expanded={menuOpen}
                    onClick={() => setOpenMenuId(menuOpen ? null : conversation.id)}
                  >
                    <MoreHorizontal size={17} />
                  </button>
                  {menuOpen ? (
                    <div className="aui-chat-row-menu" role="menu" data-conversation-menu-context={archived ? 'chat-row-archived' : 'chat-row-active'}>
                      {conversationMenuItemsForContext(archived ? 'chat-row-archived' : 'chat-row-active').map((item) =>
                        renderChatRowConversationMenuItem({
                          item,
                          conversation,
                          onClose: () => setOpenMenuId(null),
                          onConversationArchive,
                          onConversationDelete,
                          onConversationRename,
                          onConversationRestore,
                          onConversationShare,
                          onConversationStar,
                        }),
                      )}
                    </div>
                  ) : null}
                </td>
              </tr>
            );
          })
        ) : (
          <tr>
            <td className="aui-chat-history-empty" colSpan={3}>No chats found.</td>
          </tr>
        )}
        </tbody>
      </table>
    </section>
  );
}

function ProjectsSurface({
  projects,
  projectSortMode,
  searchQuery,
  onProjectArchive,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectDelete,
  onProjectUpdate,
  onProjectSelect,
  onProjectStar,
  onProjectSortChange,
  onSearchChange,
}: {
  projects: WorkspaceListItem[];
  projectSortMode: WorkspaceProjectSortMode;
  searchQuery: string;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>;
  onProjectCreateOpen: () => void;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onProjectSelect: (projectId: string) => void;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
  onProjectSortChange: (mode: WorkspaceProjectSortMode) => void;
  onSearchChange: (value: string) => void;
}) {
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkspaceListItem | null>(null);
  const headerCreateButtonRef = useRef<HTMLButtonElement | null>(null);
  const emptyStateCreateButtonRef = useRef<HTMLButtonElement | null>(null);
  const createModalRestoreRef = useRef<HTMLButtonElement | null>(null);
  const [projectConfirmation, setProjectConfirmation] = useState<{
    action: WorkspaceProjectConfirmationAction;
    project: WorkspaceListItem;
  } | null>(null);
  const shouldRestoreCreateButtonFocusRef = useRef(false);
  const trimmedSearchQuery = searchQuery.trim();
  const searchHasNoMatches = Boolean(trimmedSearchQuery) && !projects.length;
  const restoreCreateButtonFocus = () => {
    const createButton = createModalRestoreRef.current ?? headerCreateButtonRef.current ?? emptyStateCreateButtonRef.current;
    if (createButton) restoreModalFocus(createButton);
  };
  useEffect(() => {
    if (!createModalOpen && shouldRestoreCreateButtonFocusRef.current) {
      shouldRestoreCreateButtonFocusRef.current = false;
      restoreCreateButtonFocus();
    }
  }, [createModalOpen]);
  const closeCreateModal = () => {
    shouldRestoreCreateButtonFocusRef.current = true;
    setCreateModalOpen(false);
  };
  const openCreateModal = (trigger: HTMLButtonElement) => {
    createModalRestoreRef.current = trigger;
    onProjectCreateOpen();
    setCreateModalOpen(true);
  };

  return (
    <section className="aui-projects-surface" aria-label="Projects">
      <header className="aui-list-page-header">
        <div>
          <h1>Projects</h1>
        </div>
        <div className="aui-projects-actions">
          <div className="aui-project-sort-anchor">
            <button
              type="button"
              aria-label="Sort projects"
              aria-expanded={sortMenuOpen}
              onClick={() => setSortMenuOpen((open) => !open)}
            >
              Sort by {projectSortMode}
              <ChevronDown size={14} />
            </button>
            {sortMenuOpen ? (
              <div className="aui-project-menu" role="menu">
                {(['Last updated', 'Date created'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitem"
                    aria-current={projectSortMode === option ? 'true' : undefined}
                    onClick={() => {
                      onProjectSortChange(option);
                      setSortMenuOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            ref={headerCreateButtonRef}
            className="aui-project-new"
            type="button"
            onClick={(event) => openCreateModal(event.currentTarget)}
          >
            New project
          </button>
        </div>
      </header>
      <div className="aui-projects-toolbar">
        <label className="aui-project-search">
          <Search size={16} />
          <input
            aria-label="Search projects"
            data-aui-shortcut="search"
            role="searchbox"
            placeholder="Search projects..."
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {searchQuery ? (
            <button type="button" aria-label="Clear search" onClick={() => onSearchChange('')}>
              <X size={15} />
            </button>
          ) : null}
        </label>
        {searchHasNoMatches ? (
          <p className="aui-sr-only" role="status">
            No projects match &quot;{trimmedSearchQuery}&quot;
          </p>
        ) : null}
      </div>

      <div className="aui-project-list" aria-label="Project list">
        {projects.length ? (
          projects.map((project) => {
            const menuOpen = openProjectMenuId === project.id;
            const archived = Boolean(project.archived);
            const starred = Boolean(project.starred);
            return (
              <article className="aui-project-row" key={project.id}>
                <a
                  href={`/project/${project.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    setOpenProjectMenuId(null);
                    onProjectSelect(project.id);
                  }}
                >
                  <div className="aui-project-title-row">
                    <strong>{project.title}</strong>
                  </div>
                  <p className="aui-project-description">{project.subtitle}</p>
                  <span className="aui-project-meta">{project.meta ?? 'Updated just now'}</span>
                </a>
                <button
                  type="button"
                  aria-label={`More options for ${project.title}`}
                  aria-expanded={menuOpen}
                  onClick={() => setOpenProjectMenuId(menuOpen ? null : project.id)}
                >
                  <MoreHorizontal size={17} />
                </button>
                {menuOpen ? (
                  <div className="aui-project-row-menu" role="menu">
                    {archived ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          runAsyncAction(() => onProjectArchive(project.id, false));
                          setOpenProjectMenuId(null);
                        }}
                      >
                        <Archive size={15} />
                        Unarchive
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            runAsyncAction(() => onProjectStar(project.id, !starred));
                            setOpenProjectMenuId(null);
                          }}
                        >
                          <Star size={15} />
                          {starred ? 'Unstar' : 'Star'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setEditingProject(project);
                            setOpenProjectMenuId(null);
                          }}
                        >
                          <PenLine size={15} />
                          Edit details
                        </button>
                        <div className="aui-project-row-menu-separator" role="separator" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProjectConfirmation({ action: 'archive', project });
                            setOpenProjectMenuId(null);
                          }}
                        >
                          <Archive size={15} />
                          Archive
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="is-danger"
                          onClick={() => {
                            setProjectConfirmation({ action: 'delete', project });
                            setOpenProjectMenuId(null);
                          }}
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })
        ) : searchHasNoMatches ? (
          <div className="aui-project-empty is-search-empty">No projects matching “{trimmedSearchQuery}”</div>
        ) : (
          <div className="aui-project-empty">
            <p>No projects found.</p>
            <button
              ref={emptyStateCreateButtonRef}
              type="button"
              onClick={(event) => openCreateModal(event.currentTarget)}
            >
              New project
            </button>
          </div>
        )}
      </div>

      {createModalOpen ? (
        <ProjectCreateDialog
          onClose={closeCreateModal}
          onCreate={(input) => {
            void Promise.resolve().then(() => onProjectCreate(input)).then(closeCreateModal).catch(reportAsyncActionError);
          }}
          restoreFocusRef={createModalRestoreRef}
        />
      ) : null}
      {editingProject ? (
        <ProjectEditDialog
          project={editingProject}
          onClose={() => setEditingProject(null)}
          onSave={(input) => {
            void Promise.resolve().then(() => onProjectUpdate(editingProject.id, input)).then(() => setEditingProject(null)).catch(reportAsyncActionError);
          }}
        />
      ) : null}
      {projectConfirmation ? (
        <ProjectActionConfirmDialog
          action={projectConfirmation.action}
          project={projectConfirmation.project}
          onCancel={() => setProjectConfirmation(null)}
          onConfirm={() => {
            if (projectConfirmation.action === 'archive') {
              runAsyncAction(() => onProjectArchive(projectConfirmation.project.id, true));
            } else {
              runAsyncAction(() => onProjectDelete(projectConfirmation.project.id));
            }
            setProjectConfirmation(null);
          }}
        />
      ) : null}
    </section>
  );
}

function ProjectDetailSurface({
  activeMenu,
  artifacts,
  composerValue,
  isSending,
  models,
  project,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  projectSyncSources,
  settings,
  connectors,
  skills,
  plugins,
  onComposerChange,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onConversationSelect,
  onMenuChange,
  onProjectArchive,
  onProjectDelete,
  onProjectCustomConnectorOpen,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectStar,
  onProjectCustomConnectorSubmit,
  onProjectUpdate,
  onRouteChange,
  onSendMessage,
  onSettingsPatch,
}: {
  activeMenu: AssistantWorkspaceProps['activeMenu'];
  artifacts: WorkspaceListItem[];
  composerValue: string;
  isSending: boolean;
  models: WorkspaceModel[];
  project: WorkspaceListItem;
  projectConversations: WorkspaceListItem[];
  projectKnowledge: WorkspaceProjectKnowledge[];
  projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;
  projectAccess?: WorkspaceProjectAccess;
  projectSyncSources: WorkspaceProjectSyncSource[];
  settings: WorkspaceSettingsSummary;
  connectors: WorkspaceConnector[];
  skills: WorkspaceSkill[];
  plugins: WorkspacePlugin[];
  onComposerChange: (value: string) => void;
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
  onConversationSelect: (conversationId: string) => void;
  onMenuChange: (menu: AssistantWorkspaceProps['activeMenu']) => void;
  onProjectArchive: (projectId: string, archived?: boolean) => MaybePromise<void>;
  onProjectDelete: (projectId: string) => MaybePromise<void>;
  onProjectCustomConnectorOpen: (projectId: string) => void;
  onProjectDirectoryBrowse: (projectId: string) => void;
  onProjectDirectoryConnectorSyncCreate: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onProjectGitHubBrowse: (projectId: string) => void;
  onProjectGitHubImport: (projectId: string, url: string) => MaybePromise<void>;
  onProjectKnowledgeCreate: (projectId: string, input: WorkspaceProjectKnowledgeCreateInput) => MaybePromise<void>;
  onProjectKnowledgeDelete: (knowledgeId: string) => MaybePromise<void>;
  onProjectStar: (projectId: string, starred: boolean) => MaybePromise<void>;
  onProjectCustomConnectorSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
  onProjectUpdate: (projectId: string, input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSendMessage: () => MaybePromise<void>;
  onSettingsPatch: (patch: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [customConnectorDialogOpen, setCustomConnectorDialogOpen] = useState(false);
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const [directoryInitialSection, setDirectoryInitialSection] = useState<ProjectDirectorySection>('Plugins');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [githubDialogOpen, setGithubDialogOpen] = useState(false);
  const [instructionsDialogOpen, setInstructionsDialogOpen] = useState(false);
  const [projectAccessDialogOpen, setProjectAccessDialogOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [projectConfirmation, setProjectConfirmation] = useState<WorkspaceProjectConfirmationAction | null>(null);
  const [screenshotState, setScreenshotState] = useState<{ status: 'idle' | 'capturing' | 'saved' | 'error'; message?: string }>({ status: 'idle' });
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const projectArchived = Boolean(project.archived);
  const visibleProjectConversations = projectConversations.filter((conversation) => conversation.projectId === project.id);
  const projectKnowledgeItems = projectKnowledge.filter((item) => item.projectId === project.id);
  const projectSyncSourceItems = projectSyncSources;
  const hasProjectAccess = Boolean(projectAccess);
  const projectPermissionSet = new Set(projectAccess?.permissions ?? []);
  const projectAccessAccounts = projectAccess?.accounts ?? [];
  const hasProjectPermission = (permission: string) => !hasProjectAccess || projectPermissionSet.has(permission);
  const canEditProjectSettings = hasProjectPermission(officialProjectPermission.settingsEdit);
  const canEditProjectKnowledge = hasProjectPermission(officialProjectPermission.knowledgeEdit);
  const canDeleteProject = hasProjectPermission(officialProjectPermission.delete);
  const canManageProjectMembers = hasProjectPermission(officialProjectPermission.membersManage);
  const projectAccessMemberCount = projectAccessAccounts.length;
  const showProjectAccessSection = hasProjectAccess && canManageProjectMembers;
  const localDefaultInstructions = 'Use this project to collect relevant chats, files, and standing instructions.';
  const projectInstructions = project.content?.trim();
  const instructionText =
    projectInstructions && projectInstructions !== localDefaultInstructions ? projectInstructions : 'Add instructions to tailor Claude’s responses';
  const canSend = Boolean(composerValue.trim()) && !isSending && !projectArchived;
  void artifacts;

  const createFileKnowledge = async (file: File) => {
    if (!canEditProjectKnowledge) return;
    await onProjectKnowledgeCreate(project.id, await projectKnowledgeInputFromFile(file));
  };

  const chooseProjectFiles = () => {
    if (!canEditProjectKnowledge) return;
    setAddMenuOpen(false);
    onMenuChange(null);
    fileInputRef.current?.click();
  };

  const takeProjectScreenshot = async () => {
    if (!canEditProjectKnowledge) return;
    setAddMenuOpen(false);
    onMenuChange(null);
    setScreenshotState({ status: 'capturing', message: 'Select a screen or window to capture' });

    try {
      const file = await captureDisplayScreenshot();
      await createFileKnowledge(file);
      setScreenshotState({ status: 'saved', message: `${file.name} added to project files` });
    } catch (error) {
      setScreenshotState({ status: 'error', message: screenshotCaptureErrorMessage(error) });
    }
  };

  return (
    <section
      className="aui-project-detail-surface"
      aria-label={project.title}
      data-can-manage-members={canManageProjectMembers ? 'true' : undefined}
    >
      <div className="aui-project-detail-shell">
        <main className="aui-project-detail-main">
          <header className="aui-project-detail-header">
            <div>
              <h1>{project.title}</h1>
            </div>
            <nav aria-label="Project actions">
              <div className="aui-project-detail-menu-anchor">
                <button
                  type="button"
                  aria-label={`More options for ${project.title}`}
                  aria-expanded={projectMenuOpen}
                  onClick={() => {
                    setAddMenuOpen(false);
                    setVoiceSettingsOpen(false);
                    onMenuChange(null);
                    setProjectMenuOpen((open) => !open);
                  }}
                >
                  <MoreHorizontal size={17} />
                </button>
                {projectMenuOpen ? (
                  <div className="aui-project-detail-menu" role="menu">
                    {projectArchived ? (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!canEditProjectSettings}
                        onClick={() => {
                          if (!canEditProjectSettings) return;
                          setProjectMenuOpen(false);
                          runAsyncAction(() => onProjectArchive(project.id, false));
                        }}
                      >
                        <Archive size={15} />
                        Unarchive
                      </button>
                    ) : (
                      <>
                        {canEditProjectSettings ? (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProjectMenuOpen(false);
                              setEditDialogOpen(true);
                            }}
                          >
                            <PenLine size={15} />
                            Edit details
                          </button>
                        ) : null}
                        <button
                          type="button"
                          role="menuitem"
                          data-separated="true"
                          disabled={!canEditProjectSettings}
                          onClick={() => {
                            if (!canEditProjectSettings) return;
                            setProjectMenuOpen(false);
                            setProjectConfirmation('archive');
                          }}
                        >
                          <Archive size={15} />
                          Archive
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="is-danger"
                          disabled={!canDeleteProject}
                          onClick={() => {
                            if (!canDeleteProject) return;
                            setProjectMenuOpen(false);
                            setProjectConfirmation('delete');
                          }}
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
              <button type="button" aria-label={project.starred ? 'Unstar project' : 'Star project'} onClick={() => runAsyncAction(() => onProjectStar(project.id, !project.starred))}>
                <Star size={16} fill={project.starred ? 'currentColor' : 'none'} />
              </button>
            </nav>
          </header>

          <SharedClaudeComposer
            ariaLabel="Project prompt"
            disabled={projectArchived}
            footer={
              <>
              <button
                type="button"
                aria-label="Add files"
                aria-expanded={addMenuOpen}
                disabled={!canEditProjectKnowledge}
                onClick={() => {
                  if (!canEditProjectKnowledge) return;
                  setProjectMenuOpen(false);
                  setVoiceSettingsOpen(false);
                  onMenuChange(null);
                  setAddMenuOpen((open) => !open);
                }}
              >
                <Plus size={20} />
              </button>
              {addMenuOpen ? (
                <ProjectAddContextMenu
                  researchEnabled={settings.researchEnabled}
                  webSearchEnabled={settings.webSearchEnabled}
                  onAddConnector={() => {
                    setAddMenuOpen(false);
                    setDirectoryInitialSection('Connectors');
                    setDirectoryDialogOpen(true);
                    onProjectDirectoryBrowse(project.id);
                  }}
                  onAddCustomConnector={() => {
                    setAddMenuOpen(false);
                    setCustomConnectorDialogOpen(true);
                    onProjectCustomConnectorOpen(project.id);
                  }}
                  onAddFiles={chooseProjectFiles}
                  onTakeScreenshot={takeProjectScreenshot}
                  onAddGitHub={() => {
                    setAddMenuOpen(false);
                    setGithubDialogOpen(true);
                    onProjectGitHubBrowse(project.id);
                  }}
                  onAddPlugins={() => {
                    setAddMenuOpen(false);
                    setDirectoryInitialSection('Plugins');
                    setDirectoryDialogOpen(true);
                    onProjectDirectoryBrowse(project.id);
                  }}
                  onAddSkills={() => {
                    setAddMenuOpen(false);
                    onRouteChange('customize', workspaceHrefForCustomizeView('skills'));
                  }}
                  onSettingsPatch={onSettingsPatch}
                />
              ) : null}
              <span />
              <div className="aui-menu-anchor">
                <button
                  className="aui-project-model-pill"
                  type="button"
                  aria-label={`Model: ${modelLabel(settings.selectedModel, models)}`}
                  aria-controls="aui-model-menu"
                  aria-expanded={activeMenu === 'model'}
                  aria-haspopup="menu"
                  onClick={() => {
                    setAddMenuOpen(false);
                    setVoiceSettingsOpen(false);
                    setProjectMenuOpen(false);
                    onMenuChange(activeMenu === 'model' ? null : 'model');
                  }}
                >
                  {modelLabel(settings.selectedModel, models)}
                  <ChevronDown size={14} />
                </button>
                {activeMenu === 'model' ? <ModelMenu models={models} settings={settings} onSettingsPatch={onSettingsPatch} /> : null}
              </div>
              <div className="aui-project-voice-anchor">
                <button
                  type="button"
                  aria-label="Settings"
                  aria-expanded={voiceSettingsOpen}
                  onClick={() => {
                    setAddMenuOpen(false);
                    setProjectMenuOpen(false);
                    onMenuChange(null);
                    setVoiceSettingsOpen((open) => !open);
                  }}
                >
                  <SlidersHorizontal size={18} />
                </button>
                {voiceSettingsOpen ? <ProjectVoiceSettingsMenu /> : null}
              </div>
              <button className="aui-send-button" type="button" aria-label="Send" disabled={!canSend} onClick={() => runAsyncAction(onSendMessage)}>
                <Send size={18} />
              </button>
              </>
            }
            placeholder="How can I help you today?"
            statusSlot={
              screenshotState.status !== 'idle' ? (
                <div
                  className={`aui-project-screenshot-status is-${screenshotState.status}`}
                  role={screenshotState.status === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {screenshotState.status === 'error' ? <CircleAlert size={14} /> : <Square size={14} />}
                  <span>{screenshotState.message}</span>
                </div>
              ) : null
            }
            submitMode="enter"
            value={composerValue}
            variant="project"
            onChange={onComposerChange}
            onSubmit={() => {
              if (!canSend) return;
              return onSendMessage();
            }}
          />

          <section className="aui-project-chat-panel" aria-label="Project chats">
            {visibleProjectConversations.length ? (
              <div className="aui-project-chat-list">
                {visibleProjectConversations.map((conversation) => (
                  <button key={conversation.id} type="button" onClick={() => onConversationSelect(conversation.id)}>
                    <span className="aui-project-chat-icon">
                      <MessageCircle size={15} />
                    </span>
                    <span>
                      <strong>{conversation.title}</strong>
                      <small>{conversation.meta}</small>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="aui-project-empty-state">
                <h3>Start a chat to keep conversations organized and re-use project knowledge.</h3>
              </div>
            )}
          </section>
        </main>

        <aside className="aui-project-side-panel" aria-label="Project context">
          <section className="aui-project-side-section" aria-label="Instructions">
            <header>
              <h3>Instructions</h3>
              <button type="button" aria-label="Edit instructions" disabled={!canEditProjectSettings} onClick={() => setInstructionsDialogOpen(true)}>
                <Plus size={18} />
              </button>
            </header>
            <p>{instructionText}</p>
          </section>

          <section className="aui-project-side-section" aria-label="Files">
            <header>
              <h3>Files</h3>
              <button type="button" aria-label="Add files" disabled={!canEditProjectKnowledge} onClick={chooseProjectFiles}>
                <Plus size={18} />
              </button>
            </header>
            {projectKnowledgeItems.length ? (
              <div className="aui-project-knowledge-list" aria-label="Project files">
                {projectKnowledgeItems.slice(0, 6).map((item) => (
                  <article key={item.id}>
                    {item.sourceType === 'text' ? <FileText size={15} /> : item.sourceType === 'connector' ? <Link2 size={15} /> : <Paperclip size={15} />}
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.preview ?? `${formatBytes(item.size)} saved`}</small>
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      disabled={!canEditProjectKnowledge}
                      onClick={() => {
                        if (canEditProjectKnowledge) runAsyncAction(() => onProjectKnowledgeDelete(item.id));
                      }}
                    >
                      <X size={14} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <p className="aui-project-side-empty">Add PDFs, documents, or other text to reference in this project.</p>
            )}
          </section>

          {projectSyncSourceItems.length ? (
            <section className="aui-project-side-section" aria-label="Sources">
              <header>
                <h3>Sources</h3>
                <span>{projectSyncSourceItems.length}</span>
              </header>
              <div className="aui-project-sync-list" aria-label="Project sync sources">
                {projectSyncSourceItems.slice(0, 6).map((source) => {
                  const SourceIcon = projectSyncSourceIconFor(source.type);
                  return (
                    <article key={source.id}>
                      <SourceIcon size={15} aria-hidden="true" />
                      <span>
                        <strong>{projectSyncSourceTitle(source)}</strong>
                        <small>{projectSyncSourceMeta(source)}</small>
                      </span>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
          {showProjectAccessSection ? (
            <section className="aui-project-side-section" aria-label="Access">
              <header>
                <h3>Access</h3>
                <button type="button" aria-label="Manage access" onClick={() => setProjectAccessDialogOpen(true)}>
                  <Plus size={18} />
                </button>
              </header>
              {projectAccessMemberCount ? (
                <div className="aui-project-access-list" aria-label="Project members">
                  {projectAccessAccounts.slice(0, 4).map((entry) => (
                    <article key={entry.account.uuid}>
                      <span className="aui-project-access-avatar" aria-hidden="true">
                        {initialsForName(projectAccessAccountName(entry))}
                      </span>
                      <span>
                        <strong>{projectAccessAccountName(entry)}</strong>
                        <small>{projectAccessRoleLabel(entry.role)}</small>
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="aui-project-side-empty">Only people added to this project appear here.</p>
              )}
            </section>
          ) : null}
        </aside>
      </div>
      <input
        ref={fileInputRef}
        aria-label="Project knowledge file"
        hidden
        type="file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) runAsyncAction(() => createFileKnowledge(file));
          event.currentTarget.value = '';
        }}
      />

      {editDialogOpen ? (
        <ProjectEditDialog
          project={project}
          onClose={() => setEditDialogOpen(false)}
          onSave={(input) => {
            void Promise.resolve().then(() => onProjectUpdate(project.id, input)).then(() => setEditDialogOpen(false)).catch(reportAsyncActionError);
          }}
        />
      ) : null}

      {instructionsDialogOpen ? (
        <ProjectInstructionsDialog
          project={project}
          onClose={() => setInstructionsDialogOpen(false)}
          onSave={(instructions) => {
            if (!canEditProjectSettings) return;
            void Promise.resolve().then(() => onProjectUpdate(project.id, { instructions })).then(() => setInstructionsDialogOpen(false)).catch(reportAsyncActionError);
          }}
        />
      ) : null}
      {githubDialogOpen ? (
        <ProjectGitHubDialog
          projectId={project.id}
          projectKnowledgeStats={projectKnowledgeStats}
          onClose={() => setGithubDialogOpen(false)}
          onImport={onProjectGitHubImport}
        />
      ) : null}
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          connectors={connectors}
          initialSection={directoryInitialSection}
          projectId={project.id}
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onProjectConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
      {customConnectorDialogOpen ? (
        <ProjectCustomConnectorDialog onClose={() => setCustomConnectorDialogOpen(false)} onSubmit={onProjectCustomConnectorSubmit} />
      ) : null}
      {projectAccessDialogOpen && projectAccess ? (
        <ProjectAccessDialog
          access={projectAccess}
          project={project}
          onClose={() => setProjectAccessDialogOpen(false)}
        />
      ) : null}
      {projectConfirmation ? (
        <ProjectActionConfirmDialog
          action={projectConfirmation}
          project={project}
          onCancel={() => setProjectConfirmation(null)}
          onConfirm={() => {
            if (projectConfirmation === 'archive') {
              runAsyncAction(() => onProjectArchive(project.id, true));
            } else {
              runAsyncAction(() => onProjectDelete(project.id));
            }
            setProjectConfirmation(null);
          }}
        />
      ) : null}
    </section>
  );
}

function ProjectActionConfirmDialog({
  action,
  project,
  onCancel,
  onConfirm,
}: {
  action: WorkspaceProjectConfirmationAction;
  project: WorkspaceListItem;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const title = action === 'archive' ? 'Archive project' : 'Delete project';
  const actionLabel = action === 'archive' ? 'Archive' : 'Delete';
  const dialogRef = useRef<HTMLElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: cancelButtonRef, onEscape: onCancel });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-confirm-modal" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header className="aui-project-modal-heading">
          <h2>{title}</h2>
        </header>
        <p>
          Are you sure you want to {action} {project.title}?
        </p>
        <footer>
          <button ref={cancelButtonRef} type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" data-confirm-action={action} onClick={onConfirm}>
            {actionLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}

function ProjectAccessDialog({
  access,
  project,
  onClose,
}: {
  access: WorkspaceProjectAccess;
  project: WorkspaceListItem;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const projectPermissions = new Set(access.permissions);
  const managedPermissions = [
    { label: 'Manage project settings', permission: officialProjectPermission.settingsEdit },
    { label: 'Edit project knowledge', permission: officialProjectPermission.knowledgeEdit },
    { label: 'Manage members', permission: officialProjectPermission.membersManage },
  ];

  useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-access-modal" role="dialog" aria-modal="true" aria-label="Manage access" tabIndex={-1}>
        <header className="aui-project-access-heading">
          <span>
            <h2>Manage access</h2>
            <p>{project.title}</p>
          </span>
          <button ref={closeButtonRef} className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="aui-project-access-invite">
          <input aria-label="Invite people" placeholder="Invite people" disabled />
          <button type="button" disabled>
            Invite
          </button>
        </div>
        <section className="aui-project-access-block" aria-label="Members">
          <h3>Members</h3>
          <div className="aui-project-access-dialog-list">
            {access.accounts.map((entry) => (
              <article key={entry.account.uuid}>
                <span className="aui-project-access-avatar" aria-hidden="true">
                  {initialsForName(projectAccessAccountName(entry))}
                </span>
                <span>
                  <strong>{projectAccessAccountName(entry)}</strong>
                  <small>{entry.account.emailAddress ?? entry.account.displayName ?? 'Project member'}</small>
                </span>
                <b>{projectAccessRoleLabel(entry.role)}</b>
              </article>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label="Permissions">
          <h3>Permissions</h3>
          <div className="aui-project-access-permissions">
            {managedPermissions.map((item) => (
              <span key={item.permission} data-enabled={projectPermissions.has(item.permission) ? 'true' : 'false'}>
                {item.label}
              </span>
            ))}
          </div>
        </section>
        <section className="aui-project-access-block" aria-label="Groups">
          <h3>Groups</h3>
          {access.roleAssignments.length || access.grantableShareGroups.length ? (
            <div className="aui-project-access-dialog-list">
              {[...access.roleAssignments, ...access.grantableShareGroups].map((item, index) => (
                <article className="is-group" key={`${item.kind}-${item.id}-${index}`}>
                  <span>
                    <strong>{projectAccessEntityLabel(item)}</strong>
                    <small>{projectAccessEntityDescription(item)}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p>No groups available</p>
          )}
        </section>
      </section>
    </div>
  );
}

function ProjectCreateDialog({
  onClose,
  onCreate,
  restoreFocusRef,
}: {
  onClose: () => void;
  onCreate: (input: WorkspaceProjectCreateInput) => MaybePromise<void>;
  restoreFocusRef?: RefObject<HTMLElement | null>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose, restoreFocusRef });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-create-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Create a project"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            nameInputRef.current?.focus();
            return;
          }
          runAsyncAction(() => onCreate({ name: name.trim(), description: description.trim() }));
        }}
      >
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header className="aui-project-modal-heading">
          <h2>Create a project</h2>
        </header>
        <div className="aui-project-create-field">
          <label htmlFor="project-create-name">What are you working on?</label>
          <input
            ref={nameInputRef}
            id="project-create-name"
            name="name"
            placeholder="Name your project"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="aui-project-create-field">
          <label htmlFor="project-create-description">What are you trying to achieve?</label>
          <textarea
            id="project-create-description"
            name="description"
            placeholder="Describe your project, goals, subject, etc..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">
            Create project
          </button>
        </footer>
      </form>
    </div>
  );
}

function ProjectEditDialog({
  project,
  onClose,
  onSave,
}: {
  project: WorkspaceListItem;
  onClose: () => void;
  onSave: (input: WorkspaceProjectUpdateInput) => MaybePromise<void>;
}) {
  const [name, setName] = useState(project.title);
  const [description, setDescription] = useState(project.subtitle);
  const canSave = Boolean(name.trim());
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Edit project details"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSave) return;
          runAsyncAction(() => onSave({
            name: name.trim(),
            description: description.trim(),
          }));
        }}
      >
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header className="aui-project-modal-heading">
          <h2>Edit details</h2>
        </header>
        <label>
          <span>Name</span>
          <input ref={nameInputRef} name="name" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          <span>Description</span>
          <textarea name="description" value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!canSave}>
            Save
          </button>
        </footer>
      </form>
    </div>
  );
}

function ProjectInstructionsDialog({
  project,
  onClose,
  onSave,
}: {
  project: WorkspaceListItem;
  onClose: () => void;
  onSave: (instructions: string) => MaybePromise<void>;
}) {
  const [instructions, setInstructions] = useState(project.content ?? '');
  const dialogRef = useRef<HTMLFormElement | null>(null);
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: instructionsRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <form
        ref={dialogRef}
        className="aui-project-modal aui-project-instructions-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Set project instructions"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          runAsyncAction(() => onSave(instructions.trim()));
        }}
      >
        <header className="aui-project-modal-heading">
          <h2>Set project instructions</h2>
          <p>
            Provide Claude with relevant instructions and information for chats within {project.title}. This will work alongside your profile instructions
            and the selected style in a chat.
          </p>
        </header>
        <textarea
          ref={instructionsRef}
          aria-label="Set project instructions"
          name="project-instructions"
          placeholder="Think step by step and show reasoning for complex problems. Use specific examples."
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
        />
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">
            Save instructions
          </button>
        </footer>
      </form>
    </div>
  );
}

function ProjectAddContextMenu({
  researchEnabled,
  webSearchEnabled,
  onAddConnector,
  onAddCustomConnector,
  onAddFiles,
  onAddGitHub,
  onAddPlugins,
  onAddSkills,
  onTakeScreenshot,
  onSettingsPatch,
}: {
  researchEnabled: boolean;
  webSearchEnabled: boolean;
  onAddConnector: () => void;
  onAddCustomConnector: () => void;
  onAddFiles: () => void;
  onAddGitHub: () => void;
  onAddPlugins: () => void;
  onAddSkills: () => void;
  onTakeScreenshot: () => void;
  onSettingsPatch: (settings: Partial<WorkspaceSettingsSummary>) => MaybePromise<void>;
}) {
  const [activeSubmenu, setActiveSubmenu] = useState<'skills' | 'connectors' | null>(null);
  const items = [
    { label: 'Add files or photos', shortcut: 'Ctrl+U', icon: Paperclip, role: 'menuitem', onClick: onAddFiles, submenu: null },
    { label: 'Take a screenshot', icon: Square, role: 'menuitem', onClick: onTakeScreenshot },
    { label: 'Add from GitHub', icon: Github, role: 'menuitem', onClick: onAddGitHub },
    { label: 'Skills', icon: Beaker, role: 'menuitem', submenu: 'skills' },
    { label: 'Add connector', icon: Grid2X2, role: 'menuitem', submenu: 'connectors' },
    { label: 'Add plugins...', icon: Sparkles, role: 'menuitem', onClick: onAddPlugins, submenu: null },
    {
      label: 'Research',
      icon: Search,
      role: 'menuitemcheckbox',
      checked: researchEnabled,
      onClick: () => runAsyncAction(() => onSettingsPatch({ researchEnabled: !researchEnabled })),
    },
    {
      label: 'Web search',
      icon: Grid2X2,
      role: 'menuitemcheckbox',
      checked: webSearchEnabled,
      onClick: () => runAsyncAction(() => onSettingsPatch({ webSearchEnabled: !webSearchEnabled })),
    },
  ] as const;

  return (
    <div className="aui-project-add-context-menu" role="menu" onMouseLeave={() => setActiveSubmenu(null)}>
      {items.map((item, index) => (
        <button
          key={item.label}
          type="button"
          role={item.role}
          aria-checked={item.role === 'menuitemcheckbox' ? item.checked : undefined}
          aria-expanded={'submenu' in item && item.submenu ? activeSubmenu === item.submenu : undefined}
          data-separated={index === 3 || index === 6 ? 'true' : undefined}
          onFocus={() => {
            if ('submenu' in item && item.submenu) setActiveSubmenu(item.submenu);
          }}
          onMouseEnter={() => {
            setActiveSubmenu('submenu' in item && item.submenu ? item.submenu : null);
          }}
          onClick={'onClick' in item ? item.onClick : undefined}
        >
          <item.icon size={17} />
          <span>{item.label}</span>
          {'shortcut' in item && item.shortcut ? <small>{item.shortcut}</small> : null}
          {'submenu' in item && item.submenu ? <ChevronRight size={14} /> : null}
          {'checked' in item && item.checked ? <span className="aui-project-menu-check">✓</span> : null}
        </button>
      ))}
      {activeSubmenu === 'skills' ? (
        <div className="aui-project-add-context-submenu is-skills" role="menu" onMouseEnter={() => setActiveSubmenu('skills')}>
          <button type="button" role="menuitem" onClick={onAddSkills}>
            skill-creator
          </button>
          <button type="button" role="menuitem" onClick={onAddSkills}>
            Manage skills
          </button>
          <button type="button" role="menuitem" onClick={onAddSkills}>
            Add skill
          </button>
        </div>
      ) : null}
      {activeSubmenu === 'connectors' ? (
        <div className="aui-project-add-context-submenu is-connectors" role="menu" onMouseEnter={() => setActiveSubmenu('connectors')}>
          <button type="button" role="menuitem" onClick={onAddConnector}>
            Browse connectors
          </button>
          <button type="button" role="menuitem" onClick={onAddCustomConnector}>
            Add custom connector
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ProjectGitHubDialog({
  projectId,
  projectKnowledgeStats,
  onClose,
  onImport,
}: {
  projectId: string;
  projectKnowledgeStats?: WorkspaceProjectKnowledgeStats;
  onClose: () => void;
  onImport: (projectId: string, url: string) => MaybePromise<void>;
}) {
  const [repositoryOpen, setRepositoryOpen] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [githubUrl, setGithubUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const normalizedUrl = githubUrl.trim();
  const overCapacity = projectKnowledgeOverCapacity(projectKnowledgeStats);
  const canImport = Boolean(normalizedUrl) && !isImporting && !overCapacity;
  const dialogRef = useRef<HTMLElement | null>(null);
  const repositoryButtonRef = useRef<HTMLButtonElement | null>(null);

  useModalDialog(dialogRef, { initialFocusRef: repositoryButtonRef, onEscape: onClose });

  const focusFirstRepositoryOption = () => {
    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLButtonElement>('.aui-project-github-repo-menu [role="option"]:not([disabled])')?.focus();
    });
  };

  const importUrl = async () => {
    if (!canImport) return;
    setError(undefined);
    setIsImporting(true);
    try {
      await onImport(projectId, normalizedUrl);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'GitHub import failed.');
      setIsImporting(false);
    }
  };

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-github-modal" role="dialog" aria-modal="true" aria-label="Add content from GitHub" tabIndex={-1}>
        <button className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header>
          <h2>Add content from GitHub</h2>
          <p>Select the files you would like to add to this project</p>
        </header>
        <div className="aui-project-github-toolbar">
          <button
            ref={repositoryButtonRef}
            type="button"
            aria-controls="project-github-repository-list"
            aria-expanded={repositoryOpen}
            aria-haspopup="listbox"
            onClick={() => {
              setRepositoryOpen((open) => !open);
              setUrlInputOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown') return;
              event.preventDefault();
              setRepositoryOpen(true);
              setUrlInputOpen(false);
              focusFirstRepositoryOption();
            }}
          >
            Select a repository
            <ChevronDown size={14} />
          </button>
          <button
            type="button"
            aria-label="Paste GitHub URL"
            aria-expanded={urlInputOpen}
            onClick={() => {
              setUrlInputOpen((open) => !open);
              setRepositoryOpen(false);
            }}
          >
            <Link2 size={15} />
          </button>
        </div>
        {repositoryOpen ? (
          <div id="project-github-repository-list" className="aui-project-github-repo-menu" role="listbox" aria-label="GitHub repositories">
            <button type="button" role="option" aria-selected="false" disabled>
              No repositories connected
            </button>
            <button
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => {
                setRepositoryOpen(false);
                setUrlInputOpen(true);
              }}
            >
              Paste repository URL instead
            </button>
          </div>
        ) : null}
        {urlInputOpen ? (
          <label className="aui-project-github-url-input">
            <Link2 size={15} />
            <input
              autoFocus
              aria-label="GitHub URL"
              placeholder="Paste a GitHub URL"
              value={githubUrl}
              onChange={(event) => {
                setGithubUrl(event.target.value);
                setError(undefined);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void importUrl();
                }
              }}
            />
          </label>
        ) : null}
        <div className="aui-project-github-empty">
          {normalizedUrl ? 'Add this repository to project sources' : 'Select a repository or paste a URL above to get started'}
        </div>
        {error ? (
          <p className="aui-project-github-error" role="alert">
            {error}
          </p>
        ) : null}
        <footer
          className="aui-project-github-capacity"
          aria-label="Project capacity"
          data-knowledge-size={projectKnowledgeStats?.knowledgeSize}
          data-max-knowledge-size={projectKnowledgeStats?.maxKnowledgeSize}
          data-project-knowledge-search-threshold={projectKnowledgeStats?.projectKnowledgeSearchThreshold}
          data-project-knowledge-search-enabled={projectKnowledgeStats ? String(projectKnowledgeStats.useProjectKnowledgeSearch) : undefined}
          data-over-capacity={String(overCapacity)}
        >
          <span>{projectKnowledgeCapacityDetail(projectKnowledgeStats)}</span>
          <div>
            <strong>{projectKnowledgeCapacityLabel(projectKnowledgeStats)}</strong>
            <button type="button" aria-label="Add GitHub source" disabled={!canImport} onClick={() => void importUrl()}>
              {isImporting ? 'Adding' : 'Add'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

type ProjectDirectorySection = OfficialProjectDirectorySection;
type ProjectDirectoryCard = OfficialProjectDirectoryCard;

function ProjectDirectoryDialog({
  connectors,
  initialSection = 'Plugins',
  projectId,
  plugins,
  skills,
  onClose,
  onConnectorCreate,
  onProjectConnectorSyncCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  connectors: WorkspaceConnector[];
  initialSection?: ProjectDirectorySection;
  projectId?: string;
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onClose: () => void;
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onProjectConnectorSyncCreate?: (projectId: string, input: WorkspaceProjectDirectoryConnectorCreateInput) => MaybePromise<void>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const [activeSection, setActiveSection] = useState<ProjectDirectorySection>(initialSection);
  const [query, setQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'Anthropic & Partners' | 'Installed'>('Anthropic & Partners');
  const [sortOpen, setSortOpen] = useState(false);
  const [sortMode, setSortMode] = useState<'Recommended' | 'A-Z'>('Recommended');
  const [pendingConnectorTitle, setPendingConnectorTitle] = useState<string | null>(null);
  const [pendingSkillTitle, setPendingSkillTitle] = useState<string | null>(null);
  const [pendingPluginTitle, setPendingPluginTitle] = useState<string | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const cardsBySection = officialProjectDirectoryCardsBySection;

  useModalDialog(dialogRef, { initialFocusRef: closeButtonRef, onEscape: onClose });

  const cardsMatchingQuery = cardsBySection[activeSection].filter((card) => matchesTextQuery(query, card.title, card.provider, card.detail));
  const connectorForCard = (card: ProjectDirectoryCard) =>
    connectors.find((connector) => {
      const connectorName = normalizeDirectoryMatchText(connector.name);
      const connectorProvider = normalizeDirectoryMatchText(connector.provider);
      return (
        connectorName === normalizeDirectoryMatchText(card.title) ||
        connectorName === normalizeDirectoryMatchText(`${card.title} Integration`) ||
        connectorProvider === normalizeDirectoryMatchText(card.provider)
      );
    });
  const skillForCard = (card: ProjectDirectoryCard) =>
    skills.find((skill) => normalizeDirectoryMatchText(skill.name) === normalizeDirectoryMatchText(card.title));
  const pluginForCard = (card: ProjectDirectoryCard) =>
    plugins.find((plugin) => normalizeDirectoryMatchText(plugin.name) === normalizeDirectoryMatchText(card.title));
  const isDirectoryCardInstalled = (card: ProjectDirectoryCard) => {
    if (activeSection === 'Connectors') return connectorForCard(card)?.status === 'connected';
    if (activeSection === 'Skills') return skillForCard(card)?.status === 'enabled';
    return pluginForCard(card)?.status === 'enabled';
  };
  const cards = cardsMatchingQuery
    .filter((card) => (filterMode === 'Installed' ? isDirectoryCardInstalled(card) : true))
    .sort((a, b) => (sortMode === 'A-Z' ? a.title.localeCompare(b.title) : 0));
  const projectConnectorSyncInput = (card: ProjectDirectoryCard): WorkspaceProjectDirectoryConnectorCreateInput => ({
    title: card.title,
    provider: card.provider,
    detail: card.detail,
    ...(card.category ? { category: card.category } : {}),
    ...(card.scopes ? { scopes: card.scopes } : {}),
  });
  const toggleConnectorCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Connectors') return;

    setPendingConnectorTitle(card.title);
    try {
      const existingConnector = connectorForCard(card);
      if (existingConnector) {
        const nextStatus = existingConnector.status === 'connected' ? 'available' : 'connected';
        await onConnectorStatusChange(existingConnector.id, nextStatus);
        if (projectId && onProjectConnectorSyncCreate && nextStatus === 'connected') {
          await onProjectConnectorSyncCreate(projectId, projectConnectorSyncInput(card));
        }
      } else {
        const createdConnector = await onConnectorCreate({
          name: card.title,
          provider: card.provider,
          category: card.category ?? 'Web',
          description: card.detail,
          scopes: card.scopes ?? ['Project context'],
        });
        await onConnectorStatusChange(createdConnector.id, 'connected');
        if (projectId && onProjectConnectorSyncCreate) {
          await onProjectConnectorSyncCreate(projectId, projectConnectorSyncInput(card));
        }
      }
    } finally {
      setPendingConnectorTitle(null);
    }
  };
  const toggleSkillCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Skills') return;

    setPendingSkillTitle(card.title);
    try {
      const existingSkill = skillForCard(card);
      if (existingSkill) {
        await onSkillStatusChange(existingSkill.id, existingSkill.status === 'enabled' ? 'disabled' : 'enabled');
      } else {
        await onSkillCreate({
          name: card.title,
          description: card.detail,
          category: card.category ?? 'Custom',
          prompt: card.prompt ?? `Use the ${card.title} skill when the current task matches its description.`,
          triggerExamples: card.triggerExamples ?? [card.title],
        });
      }
    } finally {
      setPendingSkillTitle(null);
    }
  };
  const togglePluginCard = async (card: ProjectDirectoryCard) => {
    if (activeSection !== 'Plugins') return;

    setPendingPluginTitle(card.title);
    try {
      const existingPlugin = pluginForCard(card);
      if (existingPlugin) {
        await onPluginStatusChange(existingPlugin.id, existingPlugin.status === 'enabled' ? 'disabled' : 'enabled');
      } else {
        await onPluginCreate({
          name: card.title,
          description: card.detail,
          category: card.category ?? 'Plugin',
          provider: card.provider,
          prompt: card.prompt ?? `Use the ${card.title} plugin when the current task matches its marketplace description.`,
          triggerExamples: card.triggerExamples ?? [card.title],
          directoryUrl: card.directoryUrl,
        });
      }
    } finally {
      setPendingPluginTitle(null);
    }
  };
  const toggleDirectoryCard = (card: ProjectDirectoryCard) => {
    if (activeSection === 'Connectors') {
      runAsyncAction(() => toggleConnectorCard(card));
    } else if (activeSection === 'Skills') {
      runAsyncAction(() => toggleSkillCard(card));
    } else if (activeSection === 'Plugins') {
      runAsyncAction(() => togglePluginCard(card));
    }
  };

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-project-modal aui-project-directory-modal" role="dialog" aria-modal="true" aria-label="Directory" tabIndex={-1}>
        <button ref={closeButtonRef} className="aui-project-modal-close" type="button" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <header>
          <h2>Directory</h2>
        </header>
        <aside aria-label="Directory sections">
          {(['Skills', 'Connectors', 'Plugins'] as const).map((section) => (
            <button key={section} type="button" aria-current={activeSection === section ? 'true' : undefined} onClick={() => setActiveSection(section)}>
              {section}
            </button>
          ))}
        </aside>
        <main>
          <label className="aui-project-directory-search">
            <Search size={15} />
            <input aria-label="Search directory" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="aui-project-directory-controls">
            <button
              className="aui-project-directory-primary-filter"
              type="button"
              aria-pressed={filterMode === 'Anthropic & Partners'}
              onClick={() => {
                setFilterMode('Anthropic & Partners');
                setFilterOpen(false);
              }}
            >
              Anthropic & Partners
            </button>
            <span />
            <button type="button" aria-expanded={filterOpen} onClick={() => setFilterOpen((open) => !open)}>
              Filter by
              <ChevronDown size={14} />
            </button>
            <button type="button" aria-expanded={sortOpen} onClick={() => setSortOpen((open) => !open)}>
              Sort by
              <ChevronDown size={14} />
            </button>
            {filterOpen ? (
              <div className="aui-project-directory-popover is-filter" role="menu">
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={filterMode === 'Anthropic & Partners'}
                  onClick={() => {
                    setFilterMode('Anthropic & Partners');
                    setFilterOpen(false);
                  }}
                >
                  Anthropic & Partners
                  {filterMode === 'Anthropic & Partners' ? <span className="aui-project-menu-check">✓</span> : null}
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={filterMode === 'Installed'}
                  onClick={() => {
                    setFilterMode('Installed');
                    setFilterOpen(false);
                  }}
                >
                  Installed
                  {filterMode === 'Installed' ? <span className="aui-project-menu-check">✓</span> : null}
                </button>
              </div>
            ) : null}
            {sortOpen ? (
              <div className="aui-project-directory-popover is-sort" role="menu">
                {(['Recommended', 'A-Z'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === mode}
                    onClick={() => {
                      setSortMode(mode);
                      setSortOpen(false);
                    }}
                  >
                    {mode}
                    {sortMode === mode ? <span className="aui-project-menu-check">✓</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="aui-project-directory-grid" aria-label={activeSection}>
            {cards.map((card) => {
              const installed = isDirectoryCardInstalled(card);
              const pending = pendingConnectorTitle === card.title || pendingSkillTitle === card.title || pendingPluginTitle === card.title;

              return (
                <article key={card.title}>
                  <span>
                    <strong>{card.title}</strong>
                    <small>{card.provider}</small>
                    <em>{card.detail}</em>
                  </span>
                  <button
                    type="button"
                    aria-busy={pending || undefined}
                    aria-label={`${installed ? 'Remove' : 'Install'} ${card.title}`}
                    aria-pressed={installed}
                    disabled={pending}
                    onClick={() => toggleDirectoryCard(card)}
                  >
                    {installed ? <span className="aui-project-menu-check">✓</span> : <Plus size={15} />}
                  </button>
                </article>
              );
            })}
            {!cards.length ? <p className="aui-project-directory-empty">No results</p> : null}
          </div>
        </main>
      </section>
    </div>
  );
}

function ProjectCustomConnectorDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
}) {
  const [name, setName] = useState('');
  const [remoteUrl, setRemoteUrl] = useState('');
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(true);
  const [submitState, setSubmitState] = useState<{ status: 'idle' | 'saving' | 'error'; message?: string }>({ status: 'idle' });
  const trimmedRemoteUrl = remoteUrl.trim();
  const hasUrlError = Boolean(trimmedRemoteUrl) && !trimmedRemoteUrl.startsWith('https');
  const canSubmit = Boolean(name.trim()) && Boolean(trimmedRemoteUrl) && !hasUrlError && submitState.status !== 'saving';
  const dialogRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const modalClassName = [
    'aui-project-modal',
    'aui-project-custom-connector-modal',
    hasUrlError ? 'has-url-error' : '',
    advancedOpen ? '' : 'is-advanced-collapsed',
  ]
    .filter(Boolean)
    .join(' ');

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className={modalClassName}
        role="dialog"
        aria-modal="true"
        aria-label="Add custom connector"
        tabIndex={-1}
      >
        <div className="aui-project-custom-connector-body">
          <header>
            <div>
              <h2>
                <span>Add custom connector</span>
                <small>BETA</small>
              </h2>
              <p>
                Connect Claude to your data and tools.{' '}
                <a href="https://support.anthropic.com/en/articles/11175166-about-custom-integrations-using-remote-mcp">Learn more about connectors</a>{' '}
                or get started with{' '}
                <a href="https://support.anthropic.com/en/articles/11176164-pre-built-integrations-using-remote-mcp">pre-built ones</a>.
              </p>
            </div>
            <button type="button" aria-label="Close" onClick={onClose}>
              <X size={20} />
            </button>
          </header>

          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (!canSubmit) return;

              setSubmitState({ status: 'saving' });
              try {
                const trimmedOauthClientId = oauthClientId.trim();
                const trimmedOauthClientSecret = oauthClientSecret.trim();
                await onSubmit({
                  name: name.trim(),
                  url: trimmedRemoteUrl,
                  ...(trimmedOauthClientId ? { oauthClientId: trimmedOauthClientId } : {}),
                  ...(trimmedOauthClientSecret ? { oauthClientSecret: trimmedOauthClientSecret } : {}),
                });
                onClose();
              } catch (error) {
                setSubmitState({ status: 'error', message: error instanceof Error ? error.message : 'Connector request failed.' });
              }
            }}
          >
            <input ref={nameInputRef} placeholder="Name" type="text" value={name} onChange={(event) => setName(event.target.value)} />
            <input
              aria-invalid={hasUrlError ? 'true' : undefined}
              placeholder="Remote MCP server URL"
              type="text"
              value={remoteUrl}
              onChange={(event) => setRemoteUrl(event.target.value)}
            />
            {hasUrlError ? (
              <div className="aui-project-custom-url-error">
                <CircleAlert size={16} />
                <span>URL must start with 'https'</span>
              </div>
            ) : null}
            <div className="aui-project-custom-advanced">
              <button type="button" onClick={() => setAdvancedOpen((isOpen) => !isOpen)}>
                {advancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                Advanced settings
              </button>
              <div className="aui-project-custom-advanced-fields">
                <input
                  placeholder="OAuth Client ID (optional)"
                  type="text"
                  value={oauthClientId}
                  onChange={(event) => setOauthClientId(event.target.value)}
                />
                <input
                  placeholder="OAuth Client Secret (optional)"
                  type="password"
                  value={oauthClientSecret}
                  onChange={(event) => setOauthClientSecret(event.target.value)}
                />
              </div>
            </div>
            <p>
              Only use connectors from developers you trust. Anthropic does not control which tools developers make available and cannot verify that they
              will work as intended or that they won't change.
            </p>
            <p>
              Building an MCP server?{' '}
              <a href="https://github.com/anthropics/claude-ai-mcp" target="_blank" rel="noreferrer">
                Report issues and subscribe to updates here
              </a>
            </p>
            {submitState.status === 'error' ? <p className="aui-project-custom-submit-error">{submitState.message}</p> : null}
            <footer>
              <button type="button" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" disabled={!canSubmit}>
                Add
              </button>
            </footer>
          </form>
        </div>
      </section>
    </div>
  );
}

function ProjectVoiceSettingsMenu() {
  const devices = ['Microphone Array (AMD Audio Device)', '默认 - Microphone Array (AMD Audio Device)', '通讯 - Microphone Array (AMD Audio Device)'];
  const [selectedDevice, setSelectedDevice] = useState(devices[0]);
  const [holdToRecord, setHoldToRecord] = useState(false);

  return (
    <div className="aui-project-voice-menu" role="menu">
      <div className="aui-project-voice-menu-heading">
        <Mic size={16} />
        <span>Microphone</span>
      </div>
      {devices.map((device) => (
        <button key={device} type="button" role="menuitemcheckbox" aria-checked={selectedDevice === device} onClick={() => setSelectedDevice(device)}>
          <span>{device}</span>
          {selectedDevice === device ? <span className="aui-project-menu-check">✓</span> : null}
        </button>
      ))}
      <button type="button" role="menuitemcheckbox" aria-checked={holdToRecord} data-separated="true" onClick={() => setHoldToRecord((enabled) => !enabled)}>
        <span>Hold to record</span>
        {holdToRecord ? <span className="aui-project-menu-check">✓</span> : null}
      </button>
    </div>
  );
}

function CustomizeOverviewSurface({
  activeView,
  connectors,
  plugins,
  skills,
  onConnectorCreate,
  onConnectorStatusChange,
  onRouteChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
}: {
  activeView: WorkspaceCustomizeView;
  connectors: WorkspaceConnector[];
  plugins: WorkspacePlugin[];
  skills: WorkspaceSkill[];
  onConnectorCreate: (input: WorkspaceConnectorCreateInput) => MaybePromise<WorkspaceConnector>;
  onConnectorStatusChange: (connectorId: string, status: WorkspaceConnector['status']) => void | Promise<void>;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSkillCreate: (input: WorkspaceSkillCreateInput) => MaybePromise<WorkspaceSkill>;
  onSkillStatusChange: (skillId: string, status: WorkspaceSkill['status']) => void | Promise<void>;
  onPluginCreate: (input: WorkspacePluginCreateInput) => MaybePromise<WorkspacePlugin>;
  onPluginStatusChange: (pluginId: string, status: WorkspacePlugin['status']) => void | Promise<void>;
}) {
  const [directoryDialogOpen, setDirectoryDialogOpen] = useState(false);
  const openPluginsDirectory = () => setDirectoryDialogOpen(true);

  return (
    <section className="aui-customize-workspace" aria-label="Customize">
      <aside className="aui-customize-panel" aria-label="Customize">
        <header>
          <button type="button" aria-label="Back" onClick={() => onRouteChange('new')}>
            <ArrowLeft size={17} />
          </button>
          <strong>Customize</strong>
        </header>
        <nav aria-label="Customize sections">
          <a
            aria-current={activeView === 'skills' ? 'page' : undefined}
            href={workspaceHrefForCustomizeView('skills')}
            onClick={(event) => handleCustomizeLinkClick(event, 'skills', onRouteChange)}
          >
            <Sparkles size={18} />
            <span>Skills</span>
          </a>
          <a
            aria-current={activeView === 'connectors' ? 'page' : undefined}
            href={workspaceHrefForCustomizeView('connectors')}
            onClick={(event) => handleCustomizeLinkClick(event, 'connectors', onRouteChange)}
          >
            <Link2 size={18} />
            <span>Connectors</span>
          </a>
        </nav>
        <CustomizePersonalPluginsPanel onOpenPluginsDirectory={openPluginsDirectory} />
      </aside>

      <main className="aui-customize-overview" aria-label="Customize overview">
        <button type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          <span>
            <strong>Connect your apps</strong>
            <small>Let Claude read and write to the tools you already use.</small>
          </span>
        </button>
        <button type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('skills'))}>
          <span>
            <strong>Create new skills</strong>
            <small>Teach Claude your processes, team norms, and expertise.</small>
          </span>
        </button>
        <button type="button" onClick={openPluginsDirectory}>
          <span>
            <strong>Browse plugins</strong>
            <small>Add pre-built knowledge for your field.</small>
          </span>
        </button>
      </main>
      {directoryDialogOpen ? (
        <ProjectDirectoryDialog
          connectors={connectors}
          initialSection="Plugins"
          plugins={plugins}
          skills={skills}
          onClose={() => setDirectoryDialogOpen(false)}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
        />
      ) : null}
    </section>
  );
}

function RouteSurface({
  activeMenu,
  activeArtifactId,
  activeProjectId,
  artifacts,
  composerValue,
  conversations,
  archivedConversations,
  customizeView,
  isSending,
  projectConversations,
  projectKnowledge,
  projectKnowledgeStats,
  projectAccess,
  projectSyncSources,
  projects,
  projectSortMode,
  route,
  searchQuery,
  selectedRouteItemIds,
  settings,
  connectors,
  skills,
  plugins,
  models,
  onArtifactCreate,
  onArtifactSelect,
  onArtifactSave,
  onArtifactDownload,
  onArtifactsDownload,
  onArtifactArchive,
  onArtifactDelete,
  onComposerChange,
  onConversationSelect,
  onConversationRename,
  onConversationArchive,
  onConversationRestore,
  onConversationDelete,
  onConversationShare,
  onConversationStar,
  onProjectCreate,
  onProjectCreateOpen,
  onProjectKnowledgeCreate,
  onProjectKnowledgeDelete,
  onProjectUpdate,
  onProjectSelect,
  onProjectStar,
  onProjectArchive,
  onProjectDelete,
  onConnectorCreate,
  onConnectorStatusChange,
  onSkillCreate,
  onSkillStatusChange,
  onPluginCreate,
  onPluginStatusChange,
  onProjectCustomConnectorOpen,
  onProjectCustomConnectorSubmit,
  onProjectDirectoryBrowse,
  onProjectDirectoryConnectorSyncCreate,
  onProjectGitHubBrowse,
  onProjectGitHubImport,
  onRouteChange,
  onSearchChange,
  onProjectSortChange,
  onSettingsModalChange,
  onMenuChange,
  onRouteItemSelectionChange,
  onRouteSelectionArchive,
  onRouteSelectionRestore,
  onRouteSelectionClear,
  onRouteSelectionDelete,
  onRouteSelectionSelectAll,
  onSendMessage,
  onSettingsPatch,
}: Pick<
  AssistantWorkspaceProps,
  | 'activeMenu'
  | 'activeArtifactId'
  | 'activeProjectId'
  | 'artifacts'
  | 'composerValue'
  | 'conversations'
  | 'archivedConversations'
  | 'customizeView'
  | 'isSending'
  | 'projectConversations'
  | 'projectKnowledge'
  | 'projectKnowledgeStats'
  | 'projectAccess'
  | 'projectSyncSources'
  | 'projects'
  | 'projectSortMode'
  | 'route'
  | 'searchQuery'
  | 'selectedRouteItemIds'
  | 'settings'
  | 'connectors'
  | 'skills'
  | 'plugins'
  | 'models'
  | 'onArtifactCreate'
  | 'onArtifactSelect'
  | 'onArtifactSave'
  | 'onArtifactDownload'
  | 'onArtifactsDownload'
  | 'onArtifactArchive'
  | 'onArtifactDelete'
  | 'onComposerChange'
  | 'onConversationSelect'
  | 'onConversationRename'
  | 'onConversationArchive'
  | 'onConversationRestore'
  | 'onConversationDelete'
  | 'onConversationShare'
  | 'onConversationStar'
  | 'onProjectCreate'
  | 'onProjectCreateOpen'
  | 'onProjectKnowledgeCreate'
  | 'onProjectKnowledgeDelete'
  | 'onProjectUpdate'
  | 'onProjectSelect'
  | 'onProjectStar'
  | 'onProjectArchive'
  | 'onProjectDelete'
  | 'onConnectorCreate'
  | 'onConnectorStatusChange'
  | 'onSkillCreate'
  | 'onSkillStatusChange'
  | 'onPluginCreate'
  | 'onPluginStatusChange'
  | 'onProjectCustomConnectorOpen'
  | 'onProjectCustomConnectorSubmit'
  | 'onProjectDirectoryBrowse'
  | 'onProjectDirectoryConnectorSyncCreate'
  | 'onProjectGitHubBrowse'
  | 'onProjectGitHubImport'
  | 'onRouteChange'
  | 'onSearchChange'
  | 'onProjectSortChange'
  | 'onSettingsModalChange'
  | 'onMenuChange'
  | 'onRouteItemSelectionChange'
  | 'onRouteSelectionArchive'
  | 'onRouteSelectionRestore'
  | 'onRouteSelectionClear'
  | 'onRouteSelectionDelete'
  | 'onRouteSelectionSelectAll'
  | 'onSendMessage'
  | 'onSettingsPatch'
>) {
  const selectedRouteItemIdSet = useMemo(() => new Set(selectedRouteItemIds), [selectedRouteItemIds]);

  if (route === 'chats') {
    return (
      <ChatHistorySurface
        conversations={conversations}
        archivedConversations={archivedConversations}
        searchQuery={searchQuery}
        selectedRouteItemIds={selectedRouteItemIds}
        onConversationArchive={onConversationArchive}
        onConversationRestore={onConversationRestore}
        onConversationDelete={onConversationDelete}
        onConversationRename={onConversationRename}
        onConversationShare={onConversationShare}
        onConversationSelect={onConversationSelect}
        onConversationStar={onConversationStar}
        onRouteItemSelectionChange={onRouteItemSelectionChange}
        onRouteSelectionArchive={onRouteSelectionArchive}
        onRouteSelectionRestore={onRouteSelectionRestore}
        onRouteSelectionClear={onRouteSelectionClear}
        onRouteSelectionDelete={onRouteSelectionDelete}
        onRouteSelectionSelectAll={onRouteSelectionSelectAll}
        onRouteChange={onRouteChange}
        onSearchChange={onSearchChange}
      />
    );
  }

  if (route === 'projects') {
    const activeProject = activeProjectId ? projects.find((project) => project.id === activeProjectId) : undefined;

    if (activeProject) {
      return (
        <ProjectDetailSurface
          artifacts={artifacts}
          activeMenu={activeMenu}
          composerValue={composerValue}
          isSending={isSending}
          models={models}
          project={activeProject}
          projectConversations={projectConversations}
          projectKnowledge={projectKnowledge}
          projectKnowledgeStats={projectKnowledgeStats.find((item) => item.projectId === activeProject.id)}
          projectAccess={projectAccess.find((item) => item.projectId === activeProject.id)}
          projectSyncSources={projectSyncSources}
          settings={settings}
          connectors={connectors}
          skills={skills}
          plugins={plugins}
          onConversationSelect={onConversationSelect}
          onComposerChange={onComposerChange}
          onConnectorCreate={onConnectorCreate}
          onConnectorStatusChange={onConnectorStatusChange}
          onSkillCreate={onSkillCreate}
          onSkillStatusChange={onSkillStatusChange}
          onPluginCreate={onPluginCreate}
          onPluginStatusChange={onPluginStatusChange}
          onMenuChange={onMenuChange}
          onProjectArchive={onProjectArchive}
          onProjectDelete={onProjectDelete}
          onProjectCustomConnectorOpen={onProjectCustomConnectorOpen}
          onProjectCustomConnectorSubmit={onProjectCustomConnectorSubmit}
          onProjectDirectoryBrowse={onProjectDirectoryBrowse}
          onProjectDirectoryConnectorSyncCreate={onProjectDirectoryConnectorSyncCreate}
          onProjectGitHubBrowse={onProjectGitHubBrowse}
          onProjectGitHubImport={onProjectGitHubImport}
          onProjectKnowledgeCreate={onProjectKnowledgeCreate}
          onProjectKnowledgeDelete={onProjectKnowledgeDelete}
          onProjectStar={onProjectStar}
          onProjectUpdate={onProjectUpdate}
          onRouteChange={onRouteChange}
          onSendMessage={onSendMessage}
          onSettingsPatch={onSettingsPatch}
        />
      );
    }

    return (
      <ProjectsSurface
        projects={projects}
        projectSortMode={projectSortMode}
        searchQuery={searchQuery}
        onProjectArchive={onProjectArchive}
        onProjectCreate={onProjectCreate}
        onProjectCreateOpen={onProjectCreateOpen}
        onProjectDelete={onProjectDelete}
        onProjectUpdate={onProjectUpdate}
        onProjectSelect={onProjectSelect}
        onProjectStar={onProjectStar}
        onProjectSortChange={onProjectSortChange}
        onSearchChange={onSearchChange}
      />
    );
  }

  if (route === 'customize') {
    return (
      <CustomizeOverviewSurface
        activeView={customizeView}
        connectors={connectors}
        skills={skills}
        plugins={plugins}
        onConnectorCreate={onConnectorCreate}
        onConnectorStatusChange={onConnectorStatusChange}
        onRouteChange={onRouteChange}
        onSkillCreate={onSkillCreate}
        onSkillStatusChange={onSkillStatusChange}
        onPluginCreate={onPluginCreate}
        onPluginStatusChange={onPluginStatusChange}
      />
    );
  }

  const config = routeConfig(route);
  const items = routeItems(route, conversations, projects, artifacts, settings, models, customizeView);
  const activeArtifact = route === 'artifacts' ? artifacts.find((artifact) => artifact.id === activeArtifactId) : undefined;
  const supportsSelection = route === 'artifacts';
  const visibleItemIds = supportsSelection ? items.map((item) => item.id) : [];
  const visibleSelectedCount = visibleItemIds.filter((itemId) => selectedRouteItemIdSet.has(itemId)).length;

  return (
    <section className="aui-route-surface" aria-label={config.title}>
      <div className="aui-route-header">
        <div>
          <p>{config.eyebrow}</p>
          <h1>{config.title}</h1>
        </div>
        <button
          type="button"
          onClick={() => handleRouteAction(route, onRouteChange, onProjectCreate, onArtifactCreate, onSettingsModalChange)}
        >
          <Plus size={17} />
          {config.action}
        </button>
      </div>
      {route === 'artifacts' ? (
        <label className="aui-route-search">
          <Search size={17} />
          <input
            data-aui-shortcut="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={`Search ${config.title.toLowerCase()}`}
          />
        </label>
      ) : null}
      {supportsSelection && items.length ? (
        <RouteBulkToolbar
          route={route}
          selectedCount={selectedRouteItemIds.length}
          visibleItemIds={visibleItemIds}
          visibleSelectedCount={visibleSelectedCount}
          onArchive={() => onRouteSelectionArchive(route, selectedRouteItemIds)}
          onClear={onRouteSelectionClear}
          onDelete={() => onRouteSelectionDelete(route, selectedRouteItemIds)}
          onDownload={() => onArtifactsDownload(selectedRouteItemIds)}
          onSelectAll={() => onRouteSelectionSelectAll(visibleItemIds)}
        />
      ) : null}
      <div className={`aui-route-content ${activeArtifact ? 'has-preview' : ''}`}>
        <div className="aui-route-grid">
          {items.map((item) => (
            <RouteCard
              key={item.id}
              item={item}
              route={route}
              selected={selectedRouteItemIdSet.has(item.id)}
              onArtifactArchive={onArtifactArchive}
              onArtifactDelete={onArtifactDelete}
              onArtifactDownload={onArtifactDownload}
              onArtifactSelect={onArtifactSelect}
              onConversationArchive={onConversationArchive}
              onConversationDelete={onConversationDelete}
              onConversationRename={onConversationRename}
              onConversationShare={onConversationShare}
              onConversationSelect={onConversationSelect}
              onRouteChange={onRouteChange}
              onSelectionChange={onRouteItemSelectionChange}
              onSettingsModalChange={onSettingsModalChange}
            />
          ))}
        </div>
        {activeArtifact ? (
          <ArtifactPreviewPanel
            item={activeArtifact}
            onClose={() => onArtifactSelect(null)}
            onDownload={onArtifactDownload}
            onSave={onArtifactSave}
          />
        ) : null}
      </div>
    </section>
  );
}

function RouteBulkToolbar({
  route,
  restoreMode = false,
  selectedCount,
  visibleItemIds,
  visibleSelectedCount,
  onArchive,
  onRestore,
  onClear,
  onDelete,
  onDownload,
  onSelectAll,
}: {
  route: WorkspaceRoute;
  restoreMode?: boolean;
  selectedCount: number;
  visibleItemIds: string[];
  visibleSelectedCount: number;
  onArchive: () => MaybePromise<void>;
  onRestore?: () => MaybePromise<void>;
  onClear: () => void;
  onDelete: () => MaybePromise<void>;
  onDownload?: () => MaybePromise<void>;
  onSelectAll: () => void;
}) {
  const allVisibleSelected = visibleItemIds.length > 0 && visibleSelectedCount === visibleItemIds.length;
  const noun = route === 'chats' ? 'chats' : route === 'projects' ? 'projects' : 'artifacts';

  return (
    <div className="aui-route-bulk-toolbar" aria-label={`${noun} batch actions`}>
      <button type="button" onClick={onSelectAll} disabled={allVisibleSelected}>
        <CheckSquare size={15} />
        Select all
      </button>
      <span aria-live="polite">{selectedCount ? `${selectedCount} selected` : `No ${noun} selected`}</span>
      <div className="aui-route-bulk-actions">
        {restoreMode ? (
          <button type="button" onClick={() => { if (onRestore) runAsyncAction(onRestore); }} disabled={!selectedCount || !onRestore}>
            <RotateCcw size={15} />
            Restore
          </button>
        ) : (
          <button type="button" onClick={() => runAsyncAction(onArchive)} disabled={!selectedCount}>
            <Archive size={15} />
            Archive
          </button>
        )}
        <button type="button" onClick={() => runAsyncAction(onDelete)} disabled={!selectedCount}>
          <Trash2 size={15} />
          Delete
        </button>
        {route === 'artifacts' && onDownload ? (
          <button type="button" onClick={() => runAsyncAction(onDownload)} disabled={!selectedCount}>
            <Download size={15} />
            Download
          </button>
        ) : null}
        <button type="button" onClick={onClear} disabled={!selectedCount}>
          Clear
        </button>
      </div>
    </div>
  );
}

function RouteCard({
  item,
  route,
  selected,
  onArtifactArchive,
  onArtifactDelete,
  onArtifactDownload,
  onArtifactSelect,
  onConversationArchive,
  onConversationDelete,
  onConversationRename,
  onConversationShare,
  onConversationSelect,
  onRouteChange,
  onSelectionChange,
  onSettingsModalChange,
}: {
  item: WorkspaceListItem;
  route: WorkspaceRoute;
  selected: boolean;
  onArtifactArchive: (artifactId: string) => MaybePromise<void>;
  onArtifactDelete: (artifactId: string) => MaybePromise<void>;
  onArtifactDownload: (artifactId: string) => MaybePromise<void>;
  onArtifactSelect: (artifactId: string | null) => void;
  onConversationArchive: (conversationId: string) => MaybePromise<void>;
  onConversationDelete: (conversationId: string) => MaybePromise<void>;
  onConversationRename: (conversationId: string) => MaybePromise<void>;
  onConversationShare: (conversationId: string) => MaybePromise<WorkspaceSharedChat>;
  onConversationSelect: (conversationId: string) => void;
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void;
  onSelectionChange: (itemId: string, selected: boolean) => void;
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void;
}) {
  const Icon = iconForItem(item);
  const selectable = route === 'chats' || route === 'projects' || route === 'artifacts';

  return (
    <article className="aui-route-card" data-selected={selected || undefined}>
      {selectable ? (
        <button
          className="aui-card-select"
          type="button"
          aria-label={`${selected ? 'Deselect' : 'Select'} ${item.title}`}
          aria-pressed={selected}
          onClick={() => onSelectionChange(item.id, !selected)}
        >
          {selected ? <CheckSquare size={16} /> : <Square size={16} />}
        </button>
      ) : null}
      <Icon size={20} />
      <h2>{item.title}</h2>
      <p>{item.subtitle}</p>
      {item.meta ? <small>{item.meta}</small> : null}
      <div className="aui-card-actions">
        {route === 'chats' ? (
          <>
            <button type="button" aria-label={`Open ${item.title}`} onClick={() => onConversationSelect(item.id)}>
              <MessageCircle size={15} />
            </button>
            <button type="button" aria-label={`${item.sharedLinkId ? 'Manage share for' : 'Share'} ${item.title}`} onClick={() => runAsyncAction(() => onConversationShare(item.id))}>
              <Link2 size={15} />
              {item.sharedLinkId ? 'Shared' : 'Share'}
            </button>
            <button type="button" aria-label={`Rename ${item.title}`} onClick={() => runAsyncAction(() => onConversationRename(item.id))}>
              Rename
            </button>
            <button type="button" aria-label={`Archive ${item.title}`} onClick={() => runAsyncAction(() => onConversationArchive(item.id))}>
              Archive
            </button>
            <button type="button" aria-label={`Delete ${item.title}`} onClick={() => runAsyncAction(() => onConversationDelete(item.id))}>
              Delete
            </button>
          </>
        ) : route === 'artifacts' ? (
          <>
            <button type="button" aria-label={`Open ${item.title}`} onClick={() => onArtifactSelect(item.id)}>
              <FileText size={15} />
            </button>
            <button type="button" aria-label={`Download ${item.title}`} onClick={() => runAsyncAction(() => onArtifactDownload(item.id))}>
              <Download size={15} />
            </button>
            <button type="button" aria-label={`Archive ${item.title}`} onClick={() => runAsyncAction(() => onArtifactArchive(item.id))}>
              Archive
            </button>
            <button type="button" aria-label={`Delete ${item.title}`} onClick={() => runAsyncAction(() => onArtifactDelete(item.id))}>
              Delete
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label={`Open ${item.title}`}
            onClick={() => {
              if (item.customizeView) {
                onRouteChange('customize', workspaceHrefForCustomizeView(item.customizeView));
                return;
              }

              onSettingsModalChange(true, item.settingsSection ?? 'general');
            }}
          >
            <Settings size={15} />
            Open
          </button>
        )}
      </div>
    </article>
  );
}

function routeConfig(route: WorkspaceRoute) {
  const map = {
    chats: {
      title: 'Chats',
      eyebrow: 'History',
      action: 'New chat',
    },
    projects: {
      title: 'Projects',
      eyebrow: 'Workspace collections',
      action: 'New project',
    },
    artifacts: {
      title: 'Artifacts',
      eyebrow: 'Generated files and canvases',
      action: 'Create artifact',
    },
    customize: {
      title: 'Customize',
      eyebrow: 'Preferences',
      action: 'Update',
    },
    code: {
      title: 'Claude Code',
      eyebrow: 'Products',
      action: 'New session',
    },
    design: {
      title: 'Claude Design',
      eyebrow: 'Products',
      action: 'New canvas',
    },
    new: {
      title: 'New chat',
      eyebrow: 'Composer',
      action: 'Start',
    },
  } satisfies Record<WorkspaceRoute, { title: string; eyebrow: string; action: string }>;

  return map[route];
}

function routeItems(
  route: WorkspaceRoute,
  conversations: WorkspaceListItem[],
  projects: WorkspaceListItem[],
  artifacts: WorkspaceListItem[],
  settings: WorkspaceSettingsSummary,
  models: WorkspaceModel[],
  customizeView: WorkspaceCustomizeView,
) {
  if (route === 'chats') return conversations;
  if (route === 'projects') return projects;
  if (route === 'artifacts') return artifacts;
  if (route === 'customize') {
    return [
      {
        id: 'settings-general',
        title: 'General',
        subtitle: `${settings.style} · ${settings.language}`,
        meta: `${settings.plan} · ${settings.timezone}`,
        kind: 'project',
        settingsSection: 'general',
      },
      {
        id: 'settings-account',
        title: 'Account',
        subtitle: 'Active sessions · Organization ID',
        meta: settings.plan,
        kind: 'document',
        settingsSection: 'account',
      },
      {
        id: 'settings-web-search',
        title: 'Capabilities',
        subtitle: `${settings.chatSearchEnabled ? 'Chat search on' : 'Chat search off'} · ${settings.toolsLoadWhenNeeded ? 'Tools load when needed' : 'Manual tools'}`,
        meta: settings.artifactsEnabled ? 'Artifacts on' : 'Artifacts off',
        kind: 'canvas',
        settingsSection: 'capabilities',
      },
      {
        id: 'settings-privacy',
        title: 'Privacy',
        subtitle: `${settings.dataTrainingEnabled ? 'Training allowed' : 'Training disabled'} · ${settings.dataRetentionDays} day retention`,
        meta: settings.locationMetadataEnabled ? 'Location metadata on' : 'Location metadata off',
        kind: 'document',
        settingsSection: 'privacy',
      },
      {
        id: 'customize-connectors',
        title: 'Connectors',
        subtitle: 'Browse, connect, and manage web integrations',
        meta: customizeView === 'connectors' ? 'Open' : workspaceHrefForCustomizeView('connectors'),
        kind: 'canvas',
        customizeView: 'connectors',
      },
      {
        id: 'settings-experience',
        title: 'Claude in Chrome',
        subtitle: `Default policy: ${browserExtensionDefaultPolicyLabel(settings.browserExtensionDefaultPolicy)}`,
        meta: 'Site permissions',
        kind: 'project',
        settingsSection: 'experience',
      },
      {
        id: 'settings-developer',
        title: 'Claude Code',
        subtitle: `Claude ${settings.claudeCodeAppearance === 'dark' ? 'Dark' : 'Light'} · ${settings.codeFontFamily}`,
        meta: settings.classifySessionStatesEnabled ? 'Classify session states' : 'Session classification off',
        kind: 'code',
        settingsSection: 'developer',
      },
    ] satisfies WorkspaceListItem[];
  }

  return [];
}

function handleRouteAction(
  route: WorkspaceRoute,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
  onProjectCreate: (input?: WorkspaceProjectCreateInput) => MaybePromise<void>,
  onArtifactCreate: () => MaybePromise<void>,
  onSettingsModalChange: (open: boolean, section?: WorkspaceSettingsSection) => void,
) {
  if (route === 'chats') {
    onRouteChange('new');
    return;
  }

  if (route === 'projects') {
    runAsyncAction(() => onProjectCreate());
    return;
  }

  if (route === 'artifacts') {
    runAsyncAction(onArtifactCreate);
    return;
  }

  if (route === 'customize') {
    onSettingsModalChange(true);
  }
}

function iconForItem(item: WorkspaceListItem): IconComponent {
  if (item.kind === 'conversation') return MessageCircle;
  if (item.kind === 'code') return Code2;
  if (item.kind === 'canvas') return Palette;
  if (item.kind === 'project') return Archive;
  return FileText;
}

function ArtifactPreviewPanel({
  item,
  onClose,
  onDownload,
  onSave,
}: {
  item: WorkspaceListItem;
  onClose: () => void;
  onDownload: (artifactId: string) => MaybePromise<void>;
  onSave: (artifactId: string, update: { title: string; content: string }) => MaybePromise<void>;
}) {
  const Icon = iconForItem(item);
  const versions = item.artifactVersions?.length
    ? item.artifactVersions
    : [
        {
          id: `${item.id}-v1`,
          artifactId: item.id,
          label: '1',
          title: item.title,
          artifactType: item.kind === 'code' || item.kind === 'canvas' ? item.kind : 'document',
          preview: item.subtitle,
          content: item.content ?? item.subtitle,
          createdAt: item.updatedAt ?? '',
          updatedAt: item.updatedAt ?? '',
          current: true,
        } satisfies WorkspaceArtifactVersion,
      ];
  const currentVersionIndex =
    typeof item.activeArtifactVersionIndex === 'number' && item.activeArtifactVersionIndex >= 0 && item.activeArtifactVersionIndex < versions.length
      ? item.activeArtifactVersionIndex
      : Math.max(0, versions.findIndex((version) => version.current));
  const [draftTitle, setDraftTitle] = useState(item.title);
  const [draftContent, setDraftContent] = useState(item.content ?? item.subtitle);
  const [selectedVersionIndex, setSelectedVersionIndex] = useState(currentVersionIndex);
  const [viewMode, setViewMode] = useState<'preview' | 'source'>('preview');

  useEffect(() => {
    setDraftTitle(item.title);
    setDraftContent(item.content ?? item.subtitle);
    setSelectedVersionIndex(currentVersionIndex);
    setViewMode('preview');
  }, [currentVersionIndex, item]);

  const originalContent = item.content ?? item.subtitle;
  const lineCount = draftContent.split('\n').length;
  const artifactLabel = item.kind === 'code' ? 'Code' : item.kind === 'canvas' ? 'Canvas' : 'Document';
  const selectedVersion = versions[selectedVersionIndex];
  const isViewingCurrentVersion = selectedVersionIndex === currentVersionIndex;
  const baselineTitle = isViewingCurrentVersion ? item.title : selectedVersion?.title ?? item.title;
  const baselineContent = isViewingCurrentVersion ? originalContent : selectedVersion?.content ?? selectedVersion?.preview ?? originalContent;
  const isDirty = draftTitle !== baselineTitle || draftContent !== baselineContent;

  const selectArtifactVersion = (versionIndex: number) => {
    const version = versions[versionIndex];
    if (!version) return;
    setSelectedVersionIndex(versionIndex);
    setDraftTitle(version.title);
    setDraftContent(version.content ?? version.preview ?? originalContent);
    setViewMode('preview');
  };

  return (
    <aside className="aui-artifact-panel" aria-label="Artifact workspace">
      <div className="aui-artifact-panel-header">
        <div className="aui-artifact-heading">
          <span>
            <Icon size={18} />
          </span>
          <div>
            <p>{artifactLabel} artifact</p>
            <h2>{item.title}</h2>
          </div>
        </div>
        <button type="button" aria-label="Close artifact preview" onClick={onClose}>
          <X size={17} />
        </button>
      </div>
      <div className="aui-artifact-meta-row">
        <span>{item.meta}</span>
        <span>Version {selectedVersionIndex + 1}/{versions.length}</span>
        <span>{lineCount} lines</span>
        <span>{isDirty ? 'Unsaved changes' : isViewingCurrentVersion ? 'Saved' : 'Viewing history'}</span>
      </div>
      {versions.length > 1 ? (
        <div className="aui-artifact-version-strip" aria-label="Artifact versions">
          {versions.map((version, index) => (
            <button
              type="button"
              key={version.id}
              className={index === selectedVersionIndex ? 'is-active' : ''}
              aria-pressed={index === selectedVersionIndex}
              onClick={() => selectArtifactVersion(index)}
            >
              <span>v{version.label}</span>
              <small>{index === currentVersionIndex ? 'Current' : formatShortDate(version.updatedAt)}</small>
            </button>
          ))}
        </div>
      ) : null}
      <label className="aui-artifact-title-field">
        <span>Title</span>
        <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} />
      </label>
      <div className="aui-artifact-tabs" role="tablist" aria-label="Artifact view">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'preview'}
          className={viewMode === 'preview' ? 'is-active' : ''}
          onClick={() => setViewMode('preview')}
        >
          <FileText size={15} />
          Preview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'source'}
          className={viewMode === 'source' ? 'is-active' : ''}
          onClick={() => setViewMode('source')}
        >
          <Code2 size={15} />
          Source
        </button>
      </div>
      {viewMode === 'source' ? (
        <label className="aui-artifact-editor">
          <span>Content</span>
          <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} />
        </label>
      ) : (
        <ArtifactRenderedPreview item={item} title={draftTitle} content={draftContent} />
      )}
      <footer className="aui-artifact-footer">
        <span aria-live="polite">
          {isDirty ? 'Draft has changes' : isViewingCurrentVersion ? 'Up to date' : `Viewing v${selectedVersion?.label ?? selectedVersionIndex + 1}`}
        </span>
        <button type="button" onClick={() => runAsyncAction(() => onDownload(item.id))}>
          <Download size={15} />
          Download
        </button>
        <button
          className="aui-artifact-save"
          type="button"
          disabled={!draftTitle.trim()}
          onClick={() => runAsyncAction(() => onSave(item.id, { title: draftTitle, content: draftContent }))}
        >
          Save
        </button>
      </footer>
    </aside>
  );
}

function ArtifactRenderedPreview({ item, title, content }: { item: WorkspaceListItem; title: string; content: string }) {
  if (item.kind === 'code') {
    return (
      <div className="aui-artifact-render aui-artifact-render-code" role="tabpanel">
        <div className="aui-code-window-bar">
          <span />
          <span />
          <span />
        </div>
        <pre>{content}</pre>
      </div>
    );
  }

  if (item.kind === 'canvas') {
    return (
      <div className="aui-artifact-render aui-artifact-render-canvas" role="tabpanel">
        <div className="aui-canvas-board">
          <strong>{title}</strong>
          {content
            .split('\n')
            .filter(Boolean)
            .slice(0, 4)
            .map((line) => (
              <span key={line}>{line}</span>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="aui-artifact-render aui-artifact-render-document" role="tabpanel">
      {renderDocumentBlocks(content)}
    </div>
  );
}

function renderDocumentBlocks(content: string) {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (!listItems.length) return;
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {listItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      return;
    }

    if (line.startsWith('# ')) {
      flushList();
      blocks.push(<h3 key={`h-${index}`}>{line.slice(2)}</h3>);
      return;
    }

    if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
      return;
    }

    flushList();
    blocks.push(<p key={`p-${index}`}>{line}</p>);
  });

  flushList();
  return blocks.length ? blocks : <p>Empty artifact</p>;
}

function WorkspaceStatus({ isLoading, message }: { isLoading: boolean; message?: string }) {
  if (!isLoading && !message) return null;

  return (
    <div className="aui-workspace-status" role={message ? 'alert' : 'status'}>
      {message ? <span>{message}</span> : <span>Loading workspace...</span>}
    </div>
  );
}

function ShareDialog({
  onClose,
  onRevoke,
  state,
}: {
  onClose: () => void;
  onRevoke: (sharedChatId: string) => void;
  state:
    | { status: 'sharing' }
    | { status: 'complete'; sharedChat: WorkspaceSharedChat }
    | { status: 'error'; message: string };
}) {
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, { onEscape: onClose });

  if (state.status === 'sharing') {
    return (
      <div className="aui-dialog-backdrop" role="presentation">
        <section ref={dialogRef} className="aui-share-dialog" role="dialog" aria-modal="true" aria-label="Share chat" tabIndex={-1}>
          <header>
            <h2>Share chat</h2>
            <button type="button" aria-label="Close share dialog" onClick={onClose}>
              <X size={17} />
            </button>
          </header>
          <p>Creating link...</p>
        </section>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="aui-dialog-backdrop" role="presentation">
        <section ref={dialogRef} className="aui-share-dialog" role="alertdialog" aria-modal="true" aria-label="Share failed" tabIndex={-1}>
          <header>
            <h2>Share chat</h2>
            <button type="button" aria-label="Close share dialog" onClick={onClose}>
              <X size={17} />
            </button>
          </header>
          <p>{state.message}</p>
          <footer>
            <button type="button" onClick={onClose}>
              Done
            </button>
          </footer>
        </section>
      </div>
    );
  }

  const shareUrl = toDisplayShareUrl(state.sharedChat.url);
  const revoked = Boolean(state.sharedChat.revokedAt);

  const copyShareUrl = async () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Embedded browser clipboard access may be unavailable; the link remains visible.
    }
  };

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-share-dialog" role="dialog" aria-modal="true" aria-label="Shared chat link" tabIndex={-1}>
        <header>
          <div>
            <h2>{revoked ? 'Shared chat revoked' : 'Share chat'}</h2>
            <span>{state.sharedChat.title}</span>
          </div>
          <button type="button" aria-label="Close share dialog" onClick={onClose}>
            <X size={17} />
          </button>
        </header>
        <p>{revoked ? 'This link is no longer active.' : 'Anyone with this link can view the read-only shared chat.'}</p>
        <div className="aui-share-link-row">
          <code>{shareUrl}</code>
          <button type="button" onClick={copyShareUrl} disabled={revoked}>
            <Copy size={15} />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <footer>
          <button type="button" onClick={() => onRevoke(state.sharedChat.id)} disabled={revoked}>
            Revoke link
          </button>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </footer>
      </section>
    </div>
  );
}

export const SettingsDialog = memo(function SettingsDialog({
  accountSessions,
  activeSection,
  connectors,
  plugins,
  settings,
  skills,
  models,
  onClose,
  onCustomizeBrowse,
  onDataExport,
  onSettingsAction,
  onSave,
  onSectionChange,
}: SettingsDialogProps) {
  const [draft, setDraft] = useState(settings);
  const [dataExportState, setDataExportState] = useState<
    | { status: 'idle' }
    | { status: 'exporting' }
    | { status: 'complete'; receipt: WorkspaceDataExportReceipt }
    | { status: 'error'; message: string }
  >({ status: 'idle' });
  const [actionState, setActionState] = useState<
    | { status: 'idle' }
    | { status: 'running'; action: WorkspaceSettingsActionId }
    | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
    | { status: 'error'; message: string }
  >({ status: 'idle' });
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [activeSettingsSearchIndex, setActiveSettingsSearchIndex] = useState(0);
  const [allowedDomainInput, setAllowedDomainInput] = useState('');
  const [saveState, setSaveState] = useState<{ status: 'idle' | 'saving' | 'error'; message?: string }>({ status: 'idle' });
  const dialogRef = useRef<HTMLElement | null>(null);
  const settingsSearchInputRef = useRef<HTMLInputElement | null>(null);
  const appearanceRadioRefs = useRef(new Map<WorkspaceSettingsSummary['theme'], HTMLButtonElement>());
  const previousSettingsRef = useRef(settings);
  const settingsSearchResults = useMemo(
    () => (settingsSearchQuery.trim() ? settingsSearchItems.filter((item) => settingsSearchMatches(item, settingsSearchQuery)).slice(0, 8) : []),
    [settingsSearchQuery],
  );
  const activeSettingsSearchResult = settingsSearchResults[activeSettingsSearchIndex];
  const activeSettingsSearchResultId = activeSettingsSearchResult
    ? optionDomId('settings-search-option', `${activeSettingsSearchResult.section}-${activeSettingsSearchResult.title}`, activeSettingsSearchIndex)
    : undefined;

  useEffect(() => {
    const previousSettings = previousSettingsRef.current;
    if (settingsSummaryEqual(previousSettings, settings)) return;

    previousSettingsRef.current = settings;
    setDraft((currentDraft) => {
      if (saveState.status === 'saving' || saveState.status === 'error') return currentDraft;
      if (!settingsSummaryEqual(currentDraft, previousSettings)) return currentDraft;
      setAllowedDomainInput('');
      return settings;
    });
  }, [settings, saveState.status]);

  const exportData = async () => {
    setDataExportState({ status: 'exporting' });

    try {
      const receipt = await onDataExport();
      setDataExportState({ status: 'complete', receipt });
    } catch (error) {
      setDataExportState({ status: 'error', message: error instanceof Error ? error.message : 'Export failed.' });
    }
  };

  const closeAndSave = useCallback(async () => {
    if (saveState.status === 'saving') return;
    setSaveState({ status: 'saving' });

    try {
      await onSave(draft);
      setSaveState({ status: 'idle' });
      onClose();
    } catch (error) {
      setSaveState({ status: 'error', message: error instanceof Error ? error.message : 'Settings request failed.' });
    }
  }, [draft, onClose, onSave, saveState.status]);

  useModalDialog(dialogRef, {
    initialFocusRef: settingsSearchInputRef,
    onEscape: () => {
      if (saveState.status !== 'saving') void closeAndSave();
    },
  });

  useEffect(() => {
    setActiveSettingsSearchIndex(0);
  }, [settingsSearchResults]);

  const runSettingsAction = async (action: WorkspaceSettingsActionId) => {
    setActionState({ status: 'running', action });

    try {
      setActionState({ status: 'complete', receipt: await onSettingsAction(action) });
    } catch (error) {
      setActionState({ status: 'error', message: error instanceof Error ? error.message : 'Settings action failed.' });
    }
  };

  const chooseSearchResult = (section: WorkspaceSettingsSection) => {
    onSectionChange(section);
    setSettingsSearchQuery('');
    setActiveSettingsSearchIndex(0);
  };

  const moveActiveSettingsSearchResult = (nextIndex: number) => {
    if (!settingsSearchResults.length) {
      setActiveSettingsSearchIndex(0);
      return;
    }

    setActiveSettingsSearchIndex(Math.max(0, Math.min(settingsSearchResults.length - 1, nextIndex)));
  };

  const setAppearanceTheme = (theme: WorkspaceSettingsSummary['theme']) => {
    setDraft((current) => ({ ...current, theme }));
  };

  const focusAppearanceTheme = (theme: WorkspaceSettingsSummary['theme']) => {
    window.requestAnimationFrame(() => appearanceRadioRefs.current.get(theme)?.focus());
  };

  const handleAppearanceKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, theme: WorkspaceSettingsSummary['theme']) => {
    const themes: WorkspaceSettingsSummary['theme'][] = ['system', 'light', 'dark'];
    const currentIndex = Math.max(0, themes.indexOf(theme));
    let nextTheme: WorkspaceSettingsSummary['theme'] | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextTheme = themes[(currentIndex + 1) % themes.length];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextTheme = themes[(currentIndex - 1 + themes.length) % themes.length];
    else if (event.key === 'Home') nextTheme = themes[0];
    else if (event.key === 'End') nextTheme = themes[themes.length - 1];
    else if (event.key === 'Enter' || event.key === ' ') nextTheme = theme;
    else return;

    event.preventDefault();
    setAppearanceTheme(nextTheme);
    focusAppearanceTheme(nextTheme);
  };

  const addAllowedDomain = () => {
    const normalizedDomain = allowedDomainInput.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
    if (!normalizedDomain) return;

    setDraft((current) => ({
      ...current,
      codeExecutionAllowedDomains: Array.from(new Set([...(current.codeExecutionAllowedDomains ?? []), normalizedDomain])),
    }));
    setAllowedDomainInput('');
  };

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-settings-dialog" role="dialog" aria-modal="true" aria-label="Settings" tabIndex={-1}>
        <aside className="aui-settings-sidebar">
          <label className="aui-settings-search">
            <Search size={16} />
            <input
              ref={settingsSearchInputRef}
              aria-activedescendant={activeSettingsSearchResultId}
              aria-autocomplete="list"
              aria-controls="settings-search-results"
              aria-expanded={settingsSearchQuery.trim() ? 'true' : 'false'}
              aria-haspopup="listbox"
              aria-label="Search settings"
              placeholder="Search"
              role="combobox"
              type="search"
              value={settingsSearchQuery}
              onChange={(event) => setSettingsSearchQuery(event.target.value)}
              onInput={(event) => {
                if (event.currentTarget.value === '') {
                  setSettingsSearchQuery('');
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  if (!settingsSearchQuery.trim()) return;
                  setSettingsSearchQuery('');
                  event.preventDefault();
                  event.stopPropagation();
                  return;
                }

                if (event.key === 'ArrowDown' && settingsSearchResults.length) {
                  event.preventDefault();
                  moveActiveSettingsSearchResult(activeSettingsSearchIndex + 1);
                  return;
                }

                if (event.key === 'ArrowUp' && settingsSearchResults.length) {
                  event.preventDefault();
                  moveActiveSettingsSearchResult(activeSettingsSearchIndex - 1);
                  return;
                }

                if (event.key === 'Home' && settingsSearchResults.length) {
                  event.preventDefault();
                  moveActiveSettingsSearchResult(0);
                  return;
                }

                if (event.key === 'End' && settingsSearchResults.length) {
                  event.preventDefault();
                  moveActiveSettingsSearchResult(settingsSearchResults.length - 1);
                  return;
                }

                if (event.key === 'Enter' && activeSettingsSearchResult) {
                  event.preventDefault();
                  chooseSearchResult(activeSettingsSearchResult.section);
                }
              }}
            />
          </label>
          {settingsSearchQuery.trim() ? (
            <div id="settings-search-results" className="aui-settings-search-results" role="listbox" aria-label="Settings search results">
              {settingsSearchResults.length ? (
                settingsSearchResults.map((item, index) => (
                  <button
                    key={`${item.section}-${item.title}`}
                    id={optionDomId('settings-search-option', `${item.section}-${item.title}`, index)}
                    type="button"
                    role="option"
                    aria-selected={index === activeSettingsSearchIndex ? 'true' : 'false'}
                    tabIndex={-1}
                    onClick={() => chooseSearchResult(item.section)}
                    onMouseEnter={() => setActiveSettingsSearchIndex(index)}
                  >
                    <strong>{item.title}</strong>
                    <small>{settingsSectionLabel(item.section)} · {item.detail}</small>
                  </button>
                ))
              ) : (
                <p>No matching settings</p>
              )}
            </div>
          ) : null}
          <nav className="aui-settings-nav" aria-label="Settings sections">
            <div className="aui-settings-nav-label">Settings</div>
            {settingsSections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-current={activeSection === section.id ? 'page' : undefined}
                onClick={() => onSectionChange(section.id)}
              >
                <section.icon size={17} />
                {section.label}
              </button>
            ))}
            <div className="aui-settings-nav-label">Customize</div>
            {settingsCustomizeLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                aria-current={activeSection === link.section ? 'page' : undefined}
                data-settings-customize-link={link.label.toLowerCase()}
                data-settings-customize-href={link.href}
                data-settings-customize-section={link.officialKey}
                onClick={() => onSectionChange(link.section)}
              >
                <link.icon size={17} />
                {link.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="aui-settings-main">
          <button className="aui-settings-close" type="button" aria-label="Close" disabled={saveState.status === 'saving'} onClick={() => void closeAndSave()}>
            <X size={18} />
          </button>
          {saveState.status === 'error' ? (
            <div className="aui-settings-action-result" role="alert">
              <div>
                <strong>Save failed</strong>
                <span>{saveState.message}</span>
              </div>
              <button type="button" onClick={() => setSaveState({ status: 'idle' })}>
                Close
              </button>
            </div>
          ) : null}

          {activeSection === 'general' ? (
            <section className="aui-settings-section" data-section="general">
              <h3>Profile</h3>
              <div className="aui-settings-avatar-row" role="group" aria-label="Avatar">
                <div className="aui-settings-avatar" aria-hidden="true" style={{ background: draft.avatarColor }}>
                  {initialsForName(draft.displayName || draft.fullName)}
                </div>
                <button
                  type="button"
                  aria-label="Randomize avatar"
                  onClick={() => setDraft((current) => ({ ...current, avatarColor: nextAvatarColor(current.avatarColor) }))}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
              <label>
                <span>Full name</span>
                <input
                  aria-label="Full name"
                  value={draft.fullName}
                  onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))}
                />
              </label>
              <label>
                <span>Email</span>
                <input
                  aria-label="Email"
                  inputMode="email"
                  type="email"
                  value={draft.email}
                  onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                />
              </label>
              <label>
                <span>What should Claude call you?</span>
                <input
                  aria-label="Display name"
                  value={draft.preferredName}
                  onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value, preferredName: event.target.value }))}
                />
              </label>
              <label>
                <span>What best describes your work?</span>
                <select
                  aria-label="Work description"
                  value={draft.workDescription}
                  onChange={(event) => setDraft((current) => ({ ...current, workDescription: event.target.value }))}
                >
                  <option>Other</option>
                  <option>Student</option>
                  <option>Researcher</option>
                  <option>Developer</option>
                </select>
              </label>
              <div className="aui-settings-instructions-row" role="group" aria-label="Instructions for Claude">
                <label>
                  <span>Instructions for Claude</span>
                </label>
                <p className="aui-settings-note">
                  Claude will keep these in mind across chats and Cowork within <a href="https://www.anthropic.com/legal/aup">Anthropic's guidelines</a>. <a href="https://support.anthropic.com/">Learn more</a>
                </p>
                <textarea
                  aria-label="Instructions for Claude"
                  value={draft.style}
                  onChange={(event) => setDraft((current) => ({ ...current, style: event.target.value }))}
                />
              </div>
              <div className="aui-settings-example-row" aria-label="Instruction examples">
                <span>e.g. keep explanations brief and to the point</span>
                <span>e.g. when learning new concepts, I find analogies particularly helpful</span>
                <span>e.g. ask clarifying questions before giving detailed answers</span>
              </div>
              <h3>Preferences</h3>
              <div className="aui-settings-choice-row" role="group" aria-label="Appearance">
                <span>
                  <strong>Appearance</strong>
                </span>
                <div className="aui-settings-theme" role="radiogroup" aria-label="Appearance">
                  {(['system', 'light', 'dark'] as const).map((theme) => (
                    <button
                      key={theme}
                      type="button"
                      role="radio"
                      aria-checked={draft.theme === theme}
                      aria-label={theme === 'system' ? 'System appearance' : theme === 'light' ? 'Light appearance' : 'Dark appearance'}
                      tabIndex={draft.theme === theme ? 0 : -1}
                      ref={(element) => {
                        if (element) appearanceRadioRefs.current.set(theme, element);
                        else appearanceRadioRefs.current.delete(theme);
                      }}
                      onClick={() => setAppearanceTheme(theme)}
                      onKeyDown={(event) => handleAppearanceKeyDown(event, theme)}
                    >
                      {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                <span>Chat font</span>
                <select
                  aria-label="Chat font"
                  value={draft.chatFont}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      chatFont: event.target.value === 'system-sans' ? 'system-sans' : 'anthropic-serif',
                    }))
                  }
                >
                  <option value="anthropic-serif">Anthropic Serif</option>
                  <option value="system-sans">System Sans</option>
                </select>
              </label>
              <label>
                <span>
                  Motion
                  <small>Reduce animation in streaming responses and other interface elements.</small>
                </span>
                <select
                  aria-label="Motion"
                  value={draft.motion}
                  onChange={(event) => setDraft((current) => ({ ...current, motion: event.target.value === 'reduced' ? 'reduced' : 'system' }))}
                >
                  <option value="system">System</option>
                  <option value="reduced">Reduced</option>
                </select>
              </label>
              <h3>Voice</h3>
              <label>
                <span>Language</span>
                <select
                  aria-label="Language"
                  value={draft.spokenLanguage}
                  onChange={(event) => setDraft((current) => ({ ...current, spokenLanguage: event.target.value }))}
                >
                  <option>English</option>
                  <option>Chinese</option>
                </select>
              </label>
              <label>
                <span>Style</span>
                <select
                  aria-label="Style"
                  value={draft.voiceStyle}
                  onChange={(event) => setDraft((current) => ({ ...current, voiceStyle: settingVoiceStyle(event.target.value) }))}
                >
                  <option value="buttery">Buttery</option>
                  <option value="calm">Calm</option>
                  <option value="direct">Direct</option>
                </select>
              </label>
              <label>
                <span>Speed</span>
                <select
                  aria-label="Speed"
                  value={draft.voiceSpeed}
                  onChange={(event) => setDraft((current) => ({ ...current, voiceSpeed: settingVoiceSpeed(event.target.value) }))}
                >
                  <option value="normal">Normal</option>
                  <option value="faster">Faster</option>
                  <option value="slower">Slower</option>
                </select>
              </label>
              <h3>Notifications</h3>
              <SettingsSwitchRow
                title="Response completions"
                detail="Get notified when Claude has finished a response. Useful for long-running tasks."
                label="Response completions"
                checked={draft.responseCompletionNotifications}
                onChange={(checked) => setDraft((current) => ({ ...current, responseCompletionNotifications: checked }))}
              />
              <SettingsSwitchRow
                title="Code notifications"
                detail="Claude can choose to notify you about important updates from a Code session."
                label="Code notifications"
                checked={draft.codeNotifications}
                onChange={(checked) => setDraft((current) => ({ ...current, codeNotifications: checked }))}
              />
              <SettingsSwitchRow
                title="Code permission requests"
                detail="Get a push notification when Claude needs your approval to run a command."
                label="Code permission requests"
                checked={draft.codePermissionNotifications}
                onChange={(checked) => setDraft((current) => ({ ...current, codePermissionNotifications: checked }))}
              />
              <SettingsSwitchRow
                title="Emails from Claude Code on the web"
                detail="Get an email when Claude Code on the web has finished building or needs your response."
                label="Emails from Claude Code on the web"
                checked={draft.codeEmailNotifications}
                onChange={(checked) => setDraft((current) => ({ ...current, codeEmailNotifications: checked }))}
              />
              <SettingsSwitchRow
                title="Dispatch messages"
                detail="Get a push notification on your phone when Claude messages you in Dispatch."
                label="Dispatch messages"
                checked={draft.dispatchNotifications}
                onChange={(checked) => setDraft((current) => ({ ...current, dispatchNotifications: checked }))}
              />
            </section>
          ) : null}

          {activeSection === 'account' ? (
            <section className="aui-settings-section" data-section="account">
              <h3>Account</h3>
              <SettingsActionRow
                title="Log out of all devices"
                action={actionRowLabel(actionState, 'logout-all-devices', 'Log out')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('logout-all-devices')}
              />
              <SettingsActionRow
                title="Delete account"
                detail="To delete your account, please cancel your Claude Max subscription first."
                action={actionRowLabel(actionState, 'delete-account', 'Delete account')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('delete-account')}
              />
              <SettingsActionRow
                title="Organization ID"
                detail="00000000-0000-4000-8000-000000000000"
                action={actionRowLabel(actionState, 'copy-organization-id', 'Copy organization ID')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('copy-organization-id')}
              />
              <h3>Active sessions</h3>
              <SettingsActiveSessionsTable
                actionState={actionState}
                sessions={accountSessions}
                onAction={(action) => void runSettingsAction(action)}
              />
            </section>
          ) : null}

          {activeSection === 'privacy' ? (
            <section className="aui-settings-section aui-settings-privacy-section" data-section="privacy">
              <div className="aui-settings-privacy-info-card">
                <p>
                  Anthropic believes in transparent data practices. Learn how your information is protected when using Anthropic products, and visit our{' '}
                  <a href="https://privacy.anthropic.com/">Privacy Center</a> and{' '}
                  <a href="https://www.anthropic.com/legal/privacy">Privacy Policy</a> for more details.
                </p>
                <PrivacyInfoRow label="How we protect your data" />
                <PrivacyInfoRow label="How we use your data" />
              </div>

              <h3>Preferences</h3>
              <PrivacySwitchRow
                title="Location metadata"
                detail="Allow Claude to use coarse location metadata (city/region) to improve product experiences."
                helpHref="https://support.anthropic.com/"
                checked={draft.locationMetadataEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, locationMetadataEnabled: checked }))}
              />
              <PrivacySwitchRow
                title="Help improve our AI models"
                detail="Allow the use of your chats and coding sessions to train and improve Anthropic AI models."
                helpHref="https://privacy.anthropic.com/"
                checked={draft.dataTrainingEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, dataTrainingEnabled: checked }))}
              />

              <h3>Your data</h3>
              <PrivacyDataRow
                title="Export data"
                action={dataExportState.status === 'exporting' ? 'Exporting...' : dataExportState.status === 'complete' ? 'Exported' : 'Export data'}
                disabled={dataExportState.status === 'exporting'}
                onClick={() => void exportData()}
              />
              <PrivacyDataRow
                title="Shared chats"
                action={actionRowLabel(actionState, 'shared-chats', 'Manage')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('shared-chats')}
              />
              <PrivacyDataRow
                title="Memory preferences"
                action={
                  <>
                    <span>Manage</span>
                    <ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />
                  </>
                }
                onClick={() => onSectionChange('capabilities')}
              />
            </section>
          ) : null}

          {activeSection === 'capabilities' ? (
            <section className="aui-settings-section" data-section="capabilities">
              <h2>Memory</h2>
              <SettingsSwitchRow
                title="Search and reference chats"
                detail="Let Claude search and reference previous chats when memory is enabled."
                label="Search and reference chats"
                checked={draft.chatSearchEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, chatSearchEnabled: checked }))}
              />
              <SettingsActionRow
                title="Start import"
                detail="Import memory when a dedicated importer is connected."
                action={actionRowLabel(actionState, 'memory-start-import', 'Start import')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('memory-start-import')}
              />
              <h2>General</h2>
              <SettingsSwitchRow
                title="Load tools when needed"
                detail="Allow Claude to load tools automatically when a prompt calls for them."
                label="Load tools when needed"
                checked={draft.toolsLoadWhenNeeded}
                onChange={(checked) => setDraft((current) => ({ ...current, toolsLoadWhenNeeded: checked }))}
              />
              <SettingsSwitchRow
                title="Connector search"
                detail="Allow Claude to search connected apps from the connector catalog."
                label="Connector search"
                checked={draft.connectorSearchEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, connectorSearchEnabled: checked }))}
              />
              <SettingsSwitchRow
                title="Switch models when a message is flagged"
                detail="Let Claude switch to a safer model configuration after flagged messages."
                label="Switch models when a message is flagged"
                checked={draft.flaggedMessageModelSwitching}
                onChange={(checked) => setDraft((current) => ({ ...current, flaggedMessageModelSwitching: checked }))}
              />
              <h2>Visuals</h2>
              <SettingsSwitchRow
                title="Artifacts"
                detail="Create and show artifacts in chats when the stream requests them."
                label="Artifacts"
                checked={draft.artifactsEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, artifactsEnabled: checked }))}
              />
              <SettingsSwitchRow
                title="AI-powered artifacts"
                detail="Allow generated artifacts to use assistant output as their starting point."
                label="AI-powered artifacts"
                checked={draft.aiPoweredArtifactsEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, aiPoweredArtifactsEnabled: checked }))}
              />
              <SettingsSwitchRow
                title="Inline visualizations"
                detail="Render lightweight visualizations directly inside artifact previews."
                label="Inline visualizations"
                checked={draft.inlineVisualizationsEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, inlineVisualizationsEnabled: checked }))}
              />
              <h2>Code execution and file creation</h2>
              <SettingsSwitchRow
                title="Package managers only"
                detail="Restrict code execution setup to package-manager operations."
                label="Package managers only"
                checked={draft.packageManagersOnly}
                onChange={(checked) => setDraft((current) => ({ ...current, packageManagersOnly: checked }))}
              />
              <label className="aui-settings-domain-input">
                <span>Allowed domain input</span>
                <div>
                  <input
                    aria-label="Allowed domain input"
                    placeholder="example.com"
                    value={allowedDomainInput}
                    onChange={(event) => setAllowedDomainInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addAllowedDomain();
                      }
                    }}
                  />
                  <button type="button" onClick={addAllowedDomain}>
                    Add
                  </button>
                </div>
              </label>
              {draft.codeExecutionAllowedDomains.length ? (
                <div className="aui-settings-domain-list" aria-label="Allowed domains">
                  {draft.codeExecutionAllowedDomains.map((domain) => (
                    <span key={domain}>
                      {domain}
                      <button
                        type="button"
                        aria-label={`Remove ${domain}`}
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            codeExecutionAllowedDomains: current.codeExecutionAllowedDomains.filter((item) => item !== domain),
                          }))
                        }
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="aui-settings-note">No allowed domains have been added.</p>
              )}
              <h2>Skills</h2>
              <p className="aui-settings-moved-note">
                Skills have moved to{' '}
                <a
                  href={workspaceHrefForCustomizeView('skills')}
                  onClick={(event) => {
                    event.preventDefault();
                    onCustomizeBrowse('skills');
                  }}
                >
                  Customize
                </a>
                .
              </p>
            </section>
          ) : null}

          {activeSection === 'billing' ? (
            <section className="aui-settings-section aui-settings-billing-section" data-section="billing">
              <div className="aui-settings-billing-plan">
                <span className="aui-settings-billing-plan-icon" aria-hidden="true">
                  <Briefcase size={20} strokeWidth={1.9} />
                </span>
                <span className="aui-settings-billing-plan-copy">
                  <h2>{settingsPlanHeading(draft.plan)}</h2>
                  <p>20x more usage than Pro</p>
                </span>
                <a href="/upgrade?from=billing">Adjust plan</a>
              </div>
              <div className="aui-settings-billing-subscription">
                <h3>Subscribed via Android app</h3>
                <p>Manage subscription and view invoices on your Android device</p>
              </div>
            </section>
          ) : null}

          {activeSection === 'usage' ? (
            <section className="aui-settings-section aui-settings-usage-section" data-section="usage">
              <div className="aui-settings-usage-heading">
                <h2>Plan usage limits</h2>
                <span>{defaultUsageViewState.plan}</span>
              </div>
              <UsageMeter meter={defaultUsageViewState.currentSession} />

              <h3>Weekly limits</h3>
              <a className="aui-settings-usage-help" href={defaultUsageViewState.weeklyLimits.helpHref}>
                {defaultUsageViewState.weeklyLimits.helpLabel}
              </a>
              <div className="aui-settings-usage-meter-list">
                {defaultUsageViewState.weeklyLimits.meters.map((meter) => (
                  <UsageMeter key={meter.label} meter={meter} />
                ))}
              </div>
              <div className="aui-settings-usage-updated">
                <span>{defaultUsageViewState.weeklyLimits.lastUpdatedLabel}</span>
                <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
              </div>

              <div className="aui-settings-usage-credits">
                <h3>{defaultUsageViewState.credits.title}</h3>
                <div className="aui-settings-usage-credit-row">
                  <p>
                    {defaultUsageViewState.credits.description}{' '}
                    <a href={defaultUsageViewState.credits.helpHref}>{defaultUsageViewState.credits.helpLabel}</a>
                  </p>
                  <span className="aui-settings-usage-credit-switch" aria-hidden="true">
                    <span />
                  </span>
                </div>
              </div>
            </section>
          ) : null}

          {activeSection === 'skills' ? (
            <section className="aui-settings-section" data-section="customize-skills">
              <h2>Skills</h2>
              <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('skills')}>
                Add
              </button>
              <div className="aui-settings-mini-list" role="list" aria-label="Skills">
                {skills.length ? (
                  skills.map((skill) => (
                    <div key={skill.id} className="aui-settings-mini-row" role="listitem">
                      <strong>{skill.name}</strong>
                      <span>{skill.category}</span>
                      <small>{skillStatusLabel(skill.status)}</small>
                    </div>
                  ))
                ) : (
                  <p>No skills yet</p>
                )}
              </div>
            </section>
          ) : null}

          {activeSection === 'connectors' ? (
            <section className="aui-settings-section" data-section="customize-connectors">
              <h2>Connectors</h2>
              <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('connectors')}>
                Add
              </button>
              <div className="aui-settings-data-grid" role="table" aria-label="Connectors">
                <div className="aui-settings-data-grid-row aui-settings-data-grid-head" role="row">
                  <span role="columnheader">Connector</span>
                  <span role="columnheader">Type</span>
                  <span role="columnheader">Status</span>
                </div>
                {connectors.length ? (
                  connectors.map((connector) => (
                    <div key={connector.id} className="aui-settings-data-grid-row" role="row">
                      <strong role="cell">{connector.name}</strong>
                      <span role="cell">{connector.category}</span>
                      <small role="cell">{statusLabel(connector.status)}</small>
                    </div>
                  ))
                ) : (
                  <div className="aui-settings-data-grid-row" role="row">
                    <strong role="cell">No connectors</strong>
                    <span role="cell">-</span>
                    <small role="cell">Available</small>
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {activeSection === 'plugins' ? (
            <section className="aui-settings-section" data-section="customize-plugins">
              <h2>Plugins</h2>
              <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('overview')}>
                Add
              </button>
              <div className="aui-settings-mini-list" role="list" aria-label="Plugins">
                {plugins.length ? (
                  plugins.map((plugin) => (
                    <div key={plugin.id} className="aui-settings-mini-row" role="listitem">
                      <strong>{plugin.name}</strong>
                      <span>{plugin.provider}</span>
                      <small>{skillStatusLabel(plugin.status)}</small>
                    </div>
                  ))
                ) : (
                  <div className="aui-settings-mini-row" role="listitem">
                    <strong>Plugins directory</strong>
                    <span>Browse available plugins</span>
                    <small>Available</small>
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {activeSection === 'developer' ? (
            <section className="aui-settings-section" data-section="claude-code">
              <h3>General</h3>
              <SettingsSwitchRow
                title="Classify session states"
                label="Classify session states"
                checked={draft.classifySessionStatesEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, classifySessionStatesEnabled: checked }))}
              />
              <SettingsSwitchRow
                title="Switch models when a message is flagged"
                label="Switch models when a message is flagged"
                checked={draft.flaggedMessageModelSwitching}
                onChange={(checked) => setDraft((current) => ({ ...current, flaggedMessageModelSwitching: checked }))}
              />
              <h3>Code appearance</h3>
              <label>
                <span>Appearance</span>
                <select
                  aria-label="Code appearance"
                  value={draft.claudeCodeAppearance}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, claudeCodeAppearance: settingClaudeCodeAppearance(event.target.value) }))
                  }
                >
                  <option value="light">Claude Light</option>
                  <option value="dark">Claude Dark</option>
                </select>
              </label>
              <label>
                <span>Code font family</span>
                <select
                  aria-label="Code font family"
                  value={draft.codeFontFamily}
                  onChange={(event) => setDraft((current) => ({ ...current, codeFontFamily: event.target.value }))}
                >
                  <option value="System">System</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="SF Mono">SF Mono</option>
                  <option value="Menlo">Menlo</option>
                  <option value="Consolas">Consolas</option>
                </select>
              </label>
              <h3>Appearance</h3>
              <SettingsSwitchRow
                title="High-contrast dark theme"
                label="High-contrast dark theme"
                checked={draft.highContrastDarkThemeEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, highContrastDarkThemeEnabled: checked }))}
              />
              <h3>Pull requests</h3>
              <SettingsSwitchRow
                title="Create pull requests automatically"
                label="Create pull requests automatically"
                checked={draft.createPullRequestsAutomatically}
                onChange={(checked) => setDraft((current) => ({ ...current, createPullRequestsAutomatically: checked }))}
              />
              <SettingsSwitchRow
                title="Autofix pull requests"
                label="Autofix pull requests"
                checked={draft.autofixPullRequestsEnabled}
                onChange={(checked) => setDraft((current) => ({ ...current, autofixPullRequestsEnabled: checked }))}
              />
              <h3>Authorization tokens</h3>
              <SettingsActionRow
                title="Delete"
                detail="Remove saved Claude Code authorization tokens"
                action={actionRowLabel(actionState, 'claude-code-token-delete', 'Delete')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('claude-code-token-delete')}
              />
              <h3>Claude Code (CLI, Desktop, IDE)</h3>
              <SettingsActionRow
                title="Manage"
                detail="Manage Claude Code CLI, Desktop, and IDE connections"
                action={actionRowLabel(actionState, 'claude-code-manage', 'Manage')}
                disabled={actionState.status === 'running'}
                onClick={() => void runSettingsAction('claude-code-manage')}
              />
            </section>
          ) : null}

          {activeSection === 'experience' ? (
            <section className="aui-settings-section" data-section="browser-extension">
              <h3>Claude in Chrome settings</h3>
              <h3>Site permissions</h3>
              <label>
                <span>Select default policy</span>
                <select
                  aria-label="Select default policy"
                  value={draft.browserExtensionDefaultPolicy}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      browserExtensionDefaultPolicy: settingBrowserExtensionDefaultPolicy(event.target.value),
                    }))
                  }
                >
                  <option value="ask">Ask</option>
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                </select>
              </label>
            </section>
          ) : null}

          {actionState.status === 'complete' ? (
            <SettingsActionResult receipt={actionState.receipt} onClose={() => setActionState({ status: 'idle' })} />
          ) : actionState.status === 'error' ? (
            <div className="aui-settings-action-result" role="alert">
              <div>
                <strong>Action failed</strong>
                <span>{actionState.message}</span>
              </div>
              <button type="button" onClick={() => setActionState({ status: 'idle' })}>
                Close
              </button>
            </div>
          ) : null}

        </main>
      </section>
    </div>
  );
});

function SettingsToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="aui-settings-toggle">
      <input type="checkbox" role="switch" aria-label={label} aria-checked={checked} checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function SettingsActionResult({ onClose, receipt }: { onClose: () => void; receipt: WorkspaceSettingsActionReceipt }) {
  return (
    <section className="aui-settings-action-result" role="status" aria-live="polite" aria-label={`${receipt.title} result`}>
      <div>
        <span className={`aui-settings-action-status aui-settings-action-status-${receipt.status}`}>{settingsActionStatusLabel(receipt.status)}</span>
        <strong>{receipt.title}</strong>
        <small>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(receipt.generatedAt))}</small>
      </div>
      <p>{receipt.summary}</p>
      <ul>
        {receipt.details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
      {receipt.metadata ? (
        <dl>
          {Object.entries(receipt.metadata).map(([key, value]) => (
            <div key={key}>
              <dt>{settingsMetadataLabel(key)}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <button type="button" onClick={onClose}>
        Done
      </button>
    </section>
  );
}

function actionRowLabel(
  state:
    | { status: 'idle' }
    | { status: 'running'; action: WorkspaceSettingsActionId }
    | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
    | { status: 'error'; message: string },
  action: WorkspaceSettingsActionId,
  fallback: string,
) {
  if (state.status === 'running' && state.action === action) return 'Working...';
  if (state.status === 'complete' && state.receipt.action === action) return 'View';
  return fallback;
}

function settingsActionStatusLabel(status: WorkspaceSettingsActionReceipt['status']) {
  if (status === 'attention') return 'Needs confirmation';
  return 'Complete';
}

function settingsMetadataLabel(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase());
}

function settingsSectionLabel(section: WorkspaceSettingsSection) {
  return officialSettingsSectionLabels[section] ?? section;
}

function settingsSearchMatches(item: (typeof settingsSearchItems)[number], query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return false;
  const haystack = [item.title, item.detail, settingsSectionLabel(item.section), ...item.keywords].join(' ').toLowerCase();
  return haystack.includes(normalizedQuery);
}

const workspaceSettingsSummaryKeys = [
  'displayName',
  'fullName',
  'email',
  'plan',
  'selectedModel',
  'effort',
  'dataTrainingEnabled',
  'dataRetentionDays',
  'artifactsEnabled',
  'webSearchEnabled',
  'researchEnabled',
  'chatSearchEnabled',
  'connectorSearchEnabled',
  'timezone',
  'language',
  'style',
  'theme',
  'colorTheme',
  'density',
  'motion',
  'avatarColor',
  'locationMetadataEnabled',
  'browserExtensionDefaultPolicy',
  'classifySessionStatesEnabled',
  'claudeCodeAppearance',
  'codeFontFamily',
  'toolsLoadWhenNeeded',
  'preferredName',
  'workDescription',
  'spokenLanguage',
  'voiceStyle',
  'voiceSpeed',
  'chatFont',
  'memoryEnabled',
  'aiPoweredArtifactsEnabled',
  'inlineVisualizationsEnabled',
  'flaggedMessageModelSwitching',
  'skillCustomizationEnabled',
  'notificationsEnabled',
  'codeNotifications',
  'codePermissionNotifications',
  'codeEmailNotifications',
  'dispatchNotifications',
  'responseCompletionNotifications',
  'createPullRequestsAutomatically',
  'autofixPullRequestsEnabled',
  'packageManagersOnly',
  'highContrastDarkThemeEnabled',
  'codeExecutionAllowedDomains',
] as const;

const workspaceSettingsSummaryKeysExhaustive: Record<Exclude<keyof WorkspaceSettingsSummary, (typeof workspaceSettingsSummaryKeys)[number]>, never> = {};
void workspaceSettingsSummaryKeysExhaustive;

function settingsSummaryEqual(left: WorkspaceSettingsSummary, right: WorkspaceSettingsSummary) {
  for (const key of workspaceSettingsSummaryKeys) {
    const leftValue = left[key];
    const rightValue = right[key];

    if (Array.isArray(leftValue) || Array.isArray(rightValue)) {
      if (!Array.isArray(leftValue) || !Array.isArray(rightValue)) return false;
      if (leftValue.length !== rightValue.length) return false;
      if (leftValue.some((value, index) => value !== rightValue[index])) return false;
      continue;
    }

    if (leftValue !== rightValue) return false;
  }

  return true;
}

function toDisplayShareUrl(url: string) {
  if (/^https?:\/\//.test(url)) return url;
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  return `${window.location.origin}${normalizedPath}`;
}

function PrivacyInfoRow({ label }: { label: string }) {
  return (
    <button className="aui-settings-privacy-info-row" type="button">
      <span>{label}</span>
      <ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}

function PrivacySwitchRow({
  checked,
  detail,
  helpHref,
  onChange,
  title,
}: {
  checked: boolean;
  detail: string;
  helpHref: string;
  onChange: (checked: boolean) => void;
  title: string;
}) {
  return (
    <div className="aui-settings-privacy-switch-row">
      <span>
        <span>{title}</span>
        <small>
          {detail} <a href={helpHref}>Learn more</a>.
        </small>
      </span>
      <SettingsToggle label={title} checked={checked} onChange={onChange} />
    </div>
  );
}

function PrivacyDataRow({
  action,
  disabled,
  onClick,
  title,
}: {
  action: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  title: string;
}) {
  return (
    <div className="aui-settings-privacy-data-row">
      <span>{title}</span>
      <button type="button" disabled={disabled} onClick={onClick}>
        {action}
      </button>
    </div>
  );
}

function SettingsActionRow({
  action,
  disabled,
  detail,
  onClick,
  title,
}: {
  action: string;
  disabled?: boolean;
  detail?: string;
  onClick?: () => void;
  title: string;
}) {
  return (
    <button className="aui-settings-large-row" type="button" disabled={disabled} onClick={onClick}>
      <span>
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      <b>{action}</b>
    </button>
  );
}

function SettingsActiveSessionsTable({
  actionState,
  onAction,
  sessions,
}: {
  actionState:
    | { status: 'idle' }
    | { status: 'running'; action: WorkspaceSettingsActionId }
    | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
    | { status: 'error'; message: string };
  onAction: (action: WorkspaceSettingsActionId) => void;
  sessions: WorkspaceAccountSession[];
}) {
  const [openSessionMenu, setOpenSessionMenu] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openSessionMenu) return undefined;

    const closeOnOutsidePointer = (event: globalThis.MouseEvent) => {
      if (!tableRef.current?.contains(event.target as Node)) {
        setOpenSessionMenu(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenSessionMenu(null);
    };

    document.addEventListener('mousedown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openSessionMenu]);

  return (
    <div ref={tableRef} className="aui-settings-session-table" role="table" aria-label="Active sessions">
      {sessions.map((session) => {
        const menuOpen = openSessionMenu === session.id;
        const menuItemLabel = session.current ? 'Log out' : 'Terminate';

        return (
          <div key={session.id} className="aui-settings-session-row" role="row">
            <span className="aui-settings-session-client" role="cell">
              <strong>{session.title}</strong>
              {session.current ? <em>Current</em> : null}
            </span>
            <span role="cell">{session.location || session.detail || 'Unknown location'}</span>
            <time dateTime={session.createdAt} role="cell">
              {settingsSessionDate(session.createdAt)}
            </time>
            <time dateTime={session.lastActiveAt} role="cell">
              {settingsSessionDate(session.lastActiveAt)}
            </time>
            <span className="aui-settings-session-action-cell" role="cell">
              <button
                type="button"
                aria-label={settingsSessionActionLabel(session)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setOpenSessionMenu((current) => (current === session.id ? null : session.id))}
              >
                <MoreHorizontal size={17} />
              </button>
              {menuOpen ? (
                <div className="aui-settings-session-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={actionState.status === 'running'}
                    onClick={() => {
                      setOpenSessionMenu(null);
                      if (session.current && session.action) onAction(session.action);
                    }}
                  >
                    {menuItemLabel}
                  </button>
                </div>
              ) : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function settingsSessionActionLabel(session: WorkspaceAccountSession) {
  if (session.current) return `Session actions for ${session.title} (current session)`;
  return `Session actions for ${session.title} created ${settingsSessionDate(session.createdAt)}`;
}

function settingsSessionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function UsageMeter({ meter }: { meter: UsageLimitMeter }) {
  return (
    <div className="aui-settings-usage-meter">
      <span className="aui-settings-usage-meter-copy">
        <span>{meter.label}</span>
        <small>{meter.detail}</small>
      </span>
      <span className="aui-settings-usage-progress">
        <span className="aui-settings-usage-track" aria-hidden="true">
          <span style={{ width: `${Math.max(0, Math.min(100, meter.percent))}%` }} />
        </span>
        <small>{meter.usedLabel}</small>
      </span>
    </div>
  );
}

function SettingsStaticRow({ detail, title, value }: { detail: string; title: string; value: string }) {
  return (
    <div className="aui-settings-large-row aui-settings-static-row">
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <b>{value}</b>
    </div>
  );
}

function dataExportDetail(
  state:
    | { status: 'idle' }
    | { status: 'exporting' }
    | { status: 'complete'; receipt: WorkspaceDataExportReceipt }
    | { status: 'error'; message: string },
) {
  if (state.status === 'exporting') return 'Preparing your workspace export...';
  if (state.status === 'complete') return `${state.receipt.filename} · ${state.receipt.summary}`;
  if (state.status === 'error') return state.message;
  return 'Download a privacy-safe copy of your workspace data';
}

function SettingsSwitchRow({
  checked,
  detail,
  label,
  onChange,
  title,
}: {
  checked: boolean;
  detail?: string;
  label: string;
  onChange: (checked: boolean) => void;
  title: string;
}) {
  return (
    <div className="aui-settings-switch-row">
      <span>
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      <SettingsToggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

const settingsAvatarColors = ['#5a564f', '#7c5f46', '#6a6f4f', '#596d7a', '#76596f', '#8a6f38'];

function projectAccessAccountName(entry: WorkspaceProjectAccess['accounts'][number]) {
  return entry.account.displayName || entry.account.fullName || entry.account.emailAddress || 'Project member';
}

function projectAccessRoleLabel(role: WorkspaceProjectAccess['accounts'][number]['role']) {
  if (role === 'user') return 'Can edit';
  if (role === 'view') return 'Can view';
  if (role === 'none') return 'No access';
  return role;
}

function projectAccessEntityLabel(item: WorkspaceProjectAccess['roleAssignments'][number]) {
  return item.label.trim() || item.id || 'Share group';
}

function projectAccessEntityDescription(item: WorkspaceProjectAccess['roleAssignments'][number]) {
  if (item.description?.trim()) return item.description;
  if (item.role?.trim()) return `Role: ${item.role}`;
  if (item.kind === 'organization') return 'Organization share target';
  if (item.kind === 'workspace') return 'Workspace share target';
  if (item.kind === 'user') return 'Project member';
  return 'Available to share';
}

function initialsForName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2);
  return initials ? initials.toUpperCase() : 'CU';
}

function nextAvatarColor(currentColor: string) {
  const currentIndex = settingsAvatarColors.indexOf(currentColor);
  return settingsAvatarColors[(currentIndex + 1 + settingsAvatarColors.length) % settingsAvatarColors.length];
}

function settingVoiceStyle(value: string): WorkspaceSettingsSummary['voiceStyle'] {
  if (value === 'calm' || value === 'direct') return value;
  return 'buttery';
}

function settingVoiceSpeed(value: string): WorkspaceSettingsSummary['voiceSpeed'] {
  if (value === 'faster' || value === 'slower') return value;
  return 'normal';
}

function settingClaudeCodeAppearance(value: string): WorkspaceSettingsSummary['claudeCodeAppearance'] {
  return value === 'dark' ? 'dark' : 'light';
}

function settingBrowserExtensionDefaultPolicy(value: string): WorkspaceSettingsSummary['browserExtensionDefaultPolicy'] {
  if (value === 'allow' || value === 'deny') return value;
  return 'ask';
}

function browserExtensionDefaultPolicyLabel(value: WorkspaceSettingsSummary['browserExtensionDefaultPolicy']) {
  if (value === 'allow') return 'Allow';
  if (value === 'deny') return 'Deny';
  return 'Ask';
}

async function captureDisplayScreenshot() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error('screen capture is not available');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    await waitForVideoFrame(video);

    const width = Math.max(1, video.videoWidth || window.innerWidth);
    const height = Math.max(1, video.videoHeight || window.innerHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('screen capture canvas is not available');
    context.drawImage(video, 0, 0, width, height);

    const blob = await canvasToPngBlob(canvas);
    return new File([blob], `Claude screenshot ${timestampForScreenshotName()}.png`, {
      type: 'image/png',
      lastModified: Date.now(),
    });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

function waitForVideoFrame(video: HTMLVideoElement) {
  if (video.videoWidth && video.videoHeight) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('screen capture did not produce a frame'));
    }, 3000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
    };
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('screen capture video failed'));
    };

    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('screen capture image encoding failed'));
    }, 'image/png');
  });
}

function timestampForScreenshotName() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}.${pad(date.getMinutes())}.${pad(date.getSeconds())}`;
}

function screenshotCaptureErrorMessage(error: unknown) {
  if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError')) {
    return 'Screenshot capture was canceled';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Screenshot capture failed';
}

async function projectKnowledgeInputFromFile(file: File): Promise<WorkspaceProjectKnowledgeCreateInput> {
  const base = {
    title: file.name || 'Uploaded project file',
    sourceType: 'file' as const,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
  };

  if (isTextLikeFile(file)) {
    return {
      ...base,
      sourceType: 'text',
      contentText: await file.text(),
    };
  }

  return {
    ...base,
    contentBase64: await readFileAsBase64(file),
  };
}

function isTextLikeFile(file: File) {
  const mimeType = file.type.toLowerCase();
  if (mimeType.startsWith('text/')) return true;
  if (['application/json', 'application/xml', 'image/svg+xml'].includes(mimeType)) return true;
  return /\.(csv|json|log|md|mdx|txt|xml|yaml|yml)$/i.test(file.name);
}

function readFileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    });
    reader.addEventListener('error', () => reject(reader.error ?? new Error('File read failed.')));
    reader.readAsDataURL(file);
  });
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function projectKnowledgeCapacityPercent(stats?: WorkspaceProjectKnowledgeStats) {
  if (!stats || stats.maxKnowledgeSize <= 0) return undefined;
  return Math.max(0, Math.round((stats.knowledgeSize / stats.maxKnowledgeSize) * 100));
}

function projectKnowledgeOverCapacity(stats?: WorkspaceProjectKnowledgeStats) {
  return Boolean(stats && stats.maxKnowledgeSize > 0 && stats.knowledgeSize > stats.maxKnowledgeSize);
}

function projectKnowledgeCapacityLabel(stats?: WorkspaceProjectKnowledgeStats) {
  const capacityPercent = projectKnowledgeCapacityPercent(stats);
  return capacityPercent === undefined ? 'Capacity unavailable' : `${capacityPercent}% of capacity used`;
}

function projectKnowledgeCapacityDetail(stats?: WorkspaceProjectKnowledgeStats) {
  if (!stats || stats.maxKnowledgeSize <= 0) return 'Project capacity will update after sources load';
  if (projectKnowledgeOverCapacity(stats)) return 'Remove some files to stay within size limits';
  return `${formatBytes(Math.max(0, stats.maxKnowledgeSize - stats.knowledgeSize))} available`;
}

function projectSyncSourceMeta(source: WorkspaceProjectSyncSource) {
  const status = source.status.replaceAll('_', ' ');
  const parts = [status];
  const extra = source.statusExtra?.trim();
  if (extra && normalizeDirectoryMatchText(extra) !== normalizeDirectoryMatchText(source.title)) {
    parts.push(extra);
  }
  if (source.sizeBytes !== null) parts.push(formatBytes(source.sizeBytes));
  return parts.join(' · ');
}

function projectSyncSourceTitle(source: WorkspaceProjectSyncSource) {
  return source.title.trim() || officialProjectSyncSourceLabel(source.type);
}

function projectSyncSourceIconFor(type: OfficialProjectSyncSourceType): LucideIcon {
  switch (type) {
    case 'github':
      return Github;
    case 'gdrive':
      return FileText;
    case 'outlin':
      return BookOpen;
    case 'sfdc':
      return Briefcase;
    case 'gmail':
      return Mail;
    case 'gcal':
      return CalendarDays;
    case 'slack':
      return MessageCircle;
    case 'asana':
      return CheckSquare;
    case 'canvas':
      return Palette;
    case 'fiddlehead':
      return Sparkles;
    case 'cuttlefish':
      return Puzzle;
    case 'mcpres':
      return Link2;
  }
  return Link2;
}

function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'now';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

function attachmentEncodingLabel(encoding: WorkspaceAttachment['encoding']) {
  if (encoding === 'base64') return 'Binary';
  if (encoding === 'text') return 'Text';
  return 'Metadata';
}

function uploadStatusText(upload: WorkspaceAttachmentUpload) {
  if (upload.status === 'uploading') return `Uploading ${Math.max(0, Math.min(100, upload.progress))}%`;
  if (upload.status === 'cancelled') return 'Cancelled';
  return upload.error ?? 'Upload failed';
}

function matchesTextQuery(query: string, ...values: string[]) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return values.some((value) => value.toLowerCase().includes(normalizedQuery));
}

function normalizeDirectoryMatchText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function firstUserMessageTitle(messages: WorkspaceMessage[]) {
  const content = messages.find((message) => message.role === 'user')?.content.trim();
  if (!content) return 'New chat';
  return content.length > 48 ? `${content.slice(0, 45)}...` : content;
}

function modelLabel(modelId: string, models: WorkspaceModel[]) {
  return models.find((model) => model.id === modelId)?.label ?? modelId;
}

function modelShortLabel(modelId: string, models: WorkspaceModel[]) {
  return models.find((model) => model.id === modelId)?.shortLabel ?? modelLabel(modelId, models);
}

function settingsPlanHeading(plan: string) {
  return plan.toLowerCase().includes('plan') ? plan : `${plan} plan`;
}

function handleRouteClick(
  event: MouseEvent<HTMLAnchorElement>,
  route: WorkspaceRoute,
  onRouteChange: (route: WorkspaceRoute, pathOverride?: string) => void,
  pathOverride?: string,
) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onRouteChange(route, pathOverride);
}

function handleSharedChatNav(event: MouseEvent<HTMLAnchorElement>, onNewChat: () => void) {
  if (!shouldHandleClientRouteClick(event)) return;
  event.preventDefault();
  onNewChat();
}

function shouldHandleClientRouteClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
}
