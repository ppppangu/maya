import { Archive, Code2, FileText, MessageCircle, Palette, type LucideIcon } from 'lucide-react';
import type { WorkspaceListItem } from '../../types/workspace/domain/index';

export function iconForItem(item: WorkspaceListItem): LucideIcon {
  if (item.kind === 'conversation') return MessageCircle;
  if (item.kind === 'code') return Code2;
  if (item.kind === 'canvas') return Palette;
  if (item.kind === 'project') return Archive;
  return FileText;
}
