import type { ReactNode } from 'react';
import type { AssistantUiLocalization } from '../localization';

export interface RouteListItem {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
}

export interface RouteListProps {
  ariaLabel?: string;
  emptyLabel?: ReactNode;
  initialVisibleItemCount?: number;
  items: RouteListItem[];
  localization?: AssistantUiLocalization;
  selectedItemIds?: string[];
  visibleItemIncrement?: number;
  onItemSelect?: (item: RouteListItem) => void;
  onItemSelectionChange?: (itemId: string, selected: boolean) => void;
}
