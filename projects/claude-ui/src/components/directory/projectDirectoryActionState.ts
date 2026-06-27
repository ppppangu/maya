export type DirectoryActionState = {
  message?: string;
  status: 'idle' | 'busy' | 'success' | 'error';
};

export function directoryBusyMessage(installed: boolean, title: string) {
  return `${installed ? 'Removing' : 'Installing'} ${title}`;
}

export function directorySuccessMessage(installed: boolean, title: string) {
  return `${title} ${installed ? 'removed' : 'installed'}`;
}

export function directoryActionErrorMessage(title: string, error: unknown) {
  const detail = error instanceof Error && error.message ? ` ${error.message}` : '';
  return `Could not update ${title}.${detail}`;
}
