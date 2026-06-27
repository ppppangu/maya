import type { Dispatch, SetStateAction } from 'react';
import type {
  WorkspaceDataExportReceipt,
  WorkspaceSettingsActionId,
  WorkspaceSettingsActionReceipt,
  WorkspaceSettingsSummary,
} from '../../types/workspace/domain/index';

export type SettingsDraftSetter = Dispatch<SetStateAction<WorkspaceSettingsSummary>>;

export type SettingsDataExportState =
  | { status: 'idle' }
  | { status: 'exporting' }
  | { status: 'complete'; receipt: WorkspaceDataExportReceipt }
  | { status: 'error'; message: string };

export type SettingsActionState =
  | { status: 'idle' }
  | { status: 'running'; action: WorkspaceSettingsActionId }
  | { status: 'complete'; receipt: WorkspaceSettingsActionReceipt }
  | { status: 'error'; message: string };

export type SettingsSaveState = { status: 'idle' | 'saving' | 'error'; message?: string };

export type SettingsActionRunner = (action: WorkspaceSettingsActionId) => void;
