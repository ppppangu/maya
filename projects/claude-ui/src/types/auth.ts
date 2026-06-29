import type { AssistantUiLocalization } from './localization';

export interface AuthEntryProps {
  email: string;
  localization?: AssistantUiLocalization;
  onEmailChange: (value: string) => void;
  onContinueEmail?: () => void;
  onContinueGoogle?: () => void;
  onContinueSso?: () => void;
  onDownloadDesktop?: () => void;
}
