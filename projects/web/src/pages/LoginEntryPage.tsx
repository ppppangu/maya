import { useState } from 'react';
import { AuthEntry } from '@maya/assistant-ui/auth';
import { HttpAuthBackendAdapter } from '../adapters/authBackend';

const authAdapter = new HttpAuthBackendAdapter();

export function LoginEntryPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('Authentication boundary idle.');

  const startEmailAuth = async () => {
    try {
      const receipt = await authAdapter.start('email', { email, redirectUrl: '/new' });
      setStatus(`Authentication ${receipt.status}: ${receipt.next_step}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Authentication request failed.');
    }
  };

  const startProviderAuth = async (method: 'google' | 'sso') => {
    try {
      const receipt = await authAdapter.start(method, { redirectUrl: '/new' });
      setStatus(`Authentication ${receipt.status}: ${receipt.next_step}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Authentication request failed.');
    }
  };

  return (
    <>
      <AuthEntry
        email={email}
        onEmailChange={setEmail}
        onContinueEmail={() => void startEmailAuth()}
        onContinueGoogle={() => void startProviderAuth('google')}
        onContinueSso={() => void startProviderAuth('sso')}
        onDownloadDesktop={() => undefined}
      />
      <p className="aui-sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </>
  );
}
