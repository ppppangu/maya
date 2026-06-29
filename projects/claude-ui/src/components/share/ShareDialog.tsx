import { Copy, X } from 'lucide-react';
import { useRef, useState } from 'react';

import type { WorkspaceSharedChat } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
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
  const text = useAssistantUiText();
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'unavailable'>('idle');
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, { onEscape: onClose });

  if (state.status === 'sharing') {
    return (
      <div className="aui-dialog-backdrop" role="presentation">
        <section ref={dialogRef} className="aui-share-dialog" role="dialog" aria-modal="true" aria-label={text.sharedChat.shareDialogLabel} tabIndex={-1}>
          <header>
            <h2>{text.sharedChat.shareChat}</h2>
            <button type="button" aria-label={text.sharedChat.closeShareDialog} onClick={onClose}>
              <X size={17} />
            </button>
          </header>
          <p role="status" aria-live="polite">{text.sharedChat.creatingLink}</p>
        </section>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="aui-dialog-backdrop" role="presentation">
        <section ref={dialogRef} className="aui-share-dialog" role="alertdialog" aria-modal="true" aria-label={text.sharedChat.shareFailed} tabIndex={-1}>
          <header>
            <h2>{text.sharedChat.shareChat}</h2>
            <button type="button" aria-label={text.sharedChat.closeShareDialog} onClick={onClose}>
              <X size={17} />
            </button>
          </header>
          <p role="alert">{state.message}</p>
          <footer>
            <button type="button" onClick={onClose}>
              {text.sharedChat.done}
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
      if (typeof navigator === 'undefined' || !navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('unavailable');
    }
    window.setTimeout(() => setCopyStatus('idle'), 1400);
  };

  return (
    <div className="aui-dialog-backdrop" role="presentation">
      <section ref={dialogRef} className="aui-share-dialog" role="dialog" aria-modal="true" aria-label={text.sharedChat.sharedChatLink} tabIndex={-1}>
        <header>
          <div>
            <h2>{revoked ? text.sharedChat.sharedChatRevoked : text.sharedChat.shareChat}</h2>
            <span>{state.sharedChat.title}</span>
          </div>
          <button type="button" aria-label={text.sharedChat.closeShareDialog} onClick={onClose}>
            <X size={17} />
          </button>
        </header>
        <p role="status" aria-live="polite">{revoked ? text.sharedChat.linkInactive : text.sharedChat.anyoneWithLinkCanView}</p>
        <div className="aui-share-link-row">
          <code>{shareUrl}</code>
          <button type="button" onClick={copyShareUrl} disabled={revoked}>
            <Copy size={15} />
            {copyStatus === 'copied' ? text.sharedChat.copied : text.sharedChat.copy}
          </button>
        </div>
        <span className="aui-visually-hidden" role="status" aria-live="polite">
          {copyStatus === 'copied' ? text.sharedChat.linkCopied : copyStatus === 'unavailable' ? text.sharedChat.copyUnavailable : ''}
        </span>
        <footer>
          <button type="button" onClick={() => onRevoke(state.sharedChat.id)} disabled={revoked}>
            {text.sharedChat.revokeLink}
          </button>
          <button type="button" onClick={onClose}>
            {text.sharedChat.done}
          </button>
        </footer>
      </section>
    </div>
  );
}

function toDisplayShareUrl(url: string) {
  if (/^https?:\/\//.test(url)) return url;
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}${normalizedPath}`;
}
