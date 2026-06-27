export interface AuthEntryProps {
  email: string;
  onEmailChange: (value: string) => void;
  onContinueEmail?: () => void;
  onContinueGoogle?: () => void;
  onContinueSso?: () => void;
  onDownloadDesktop?: () => void;
}
