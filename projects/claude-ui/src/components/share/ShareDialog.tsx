import { Copy, X } from 'lucide-react';
import { useRef, useState } from 'react';

import type { WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { useModalDialog } from '../primitives/interaction';

export function ShareDialog({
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
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'unavailable'>('idle');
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
          <p role="status" aria-live="polite">Creating link...</p>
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
          <p role="alert">{state.message}</p>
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
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('unavailable');
    }
    window.setTimeout(() => setCopyStatus('idle'), 1400);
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
        <p role="status" aria-live="polite">{revoked ? 'This link is no longer active.' : 'Anyone with this link can view the read-only shared chat.'}</p>
        <div className="aui-share-link-row">
          <code>{shareUrl}</code>
          <button type="button" onClick={copyShareUrl} disabled={revoked}>
            <Copy size={15} />
            {copyStatus === 'copied' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <span className="aui-visually-hidden" role="status" aria-live="polite">
          {copyStatus === 'copied' ? 'Shared chat link copied.' : copyStatus === 'unavailable' ? 'Copy unavailable. The link remains visible.' : ''}
        </span>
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

function toDisplayShareUrl(url: string) {
  if (/^https?:\/\//.test(url)) return url;
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  return `${window.location.origin}${normalizedPath}`;
}
