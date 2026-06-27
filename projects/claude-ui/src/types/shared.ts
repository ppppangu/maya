export type MaybePromise<T> = T | Promise<T>;
export type Nullable<T> = T | null;
export type AssistantCustomizeView = 'overview' | 'skills' | 'connectors';
export type AssistantSettingsSection =
  | 'general'
  | 'account'
  | 'privacy'
  | 'billing'
  | 'usage'
  | 'capabilities'
  | 'skills'
  | 'connectors'
  | 'plugins'
  | 'developer'
  | 'experience';
