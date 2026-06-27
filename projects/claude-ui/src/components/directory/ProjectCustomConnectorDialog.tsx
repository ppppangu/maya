import { ChevronDown, ChevronUp, CircleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceProjectCustomConnectorCreateInput } from '../../types/workspace/inputs';
import { useModalDialog } from '../primitives/interaction';

export function ProjectCustomConnectorDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: WorkspaceProjectCustomConnectorCreateInput) => MaybePromise<void>;
}) {
  const [name, setName] = useState('');
  const [remoteUrl, setRemoteUrl] = useState('');
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(true);
  const [submitState, setSubmitState] = useState<{ status: 'idle' | 'saving' | 'error'; message?: string }>({ status: 'idle' });
  const trimmedRemoteUrl = remoteUrl.trim();
  const hasUrlError = Boolean(trimmedRemoteUrl) && !trimmedRemoteUrl.startsWith('https');
  const canSubmit = Boolean(name.trim()) && Boolean(trimmedRemoteUrl) && !hasUrlError && submitState.status !== 'saving';
  const dialogRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const modalClassName = [
    'aui-project-modal',
    'aui-project-custom-connector-modal',
    hasUrlError ? 'has-url-error' : '',
    advancedOpen ? '' : 'is-advanced-collapsed',
  ]
    .filter(Boolean)
    .join(' ');

  useModalDialog(dialogRef, { initialFocusRef: nameInputRef, onEscape: onClose });

  return (
    <div className="aui-project-modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className={modalClassName}
        role="dialog"
        aria-modal="true"
        aria-label="Add custom connector"
        tabIndex={-1}
      >
        <div className="aui-project-custom-connector-body">
          <header>
            <div>
              <h2>
                <span>Add custom connector</span>
                <small>BETA</small>
              </h2>
              <p>
                Connect Claude to your data and tools.{' '}
                <a href="https://support.anthropic.com/en/articles/11175166-about-custom-integrations-using-remote-mcp">Learn more about connectors</a>{' '}
                or get started with{' '}
                <a href="https://support.anthropic.com/en/articles/11176164-pre-built-integrations-using-remote-mcp">pre-built ones</a>.
              </p>
            </div>
            <button type="button" aria-label="Close" onClick={onClose}>
              <X size={20} />
            </button>
          </header>

          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (!canSubmit) return;

              setSubmitState({ status: 'saving' });
              try {
                const trimmedOauthClientId = oauthClientId.trim();
                const trimmedOauthClientSecret = oauthClientSecret.trim();
                await onSubmit({
                  name: name.trim(),
                  url: trimmedRemoteUrl,
                  ...(trimmedOauthClientId ? { oauthClientId: trimmedOauthClientId } : {}),
                  ...(trimmedOauthClientSecret ? { oauthClientSecret: trimmedOauthClientSecret } : {}),
                });
                onClose();
              } catch (error) {
                setSubmitState({ status: 'error', message: error instanceof Error ? error.message : 'Connector request failed.' });
              }
            }}
          >
            <input ref={nameInputRef} placeholder="Name" type="text" value={name} onChange={(event) => setName(event.target.value)} />
            <input
              aria-invalid={hasUrlError ? 'true' : undefined}
              placeholder="Remote MCP server URL"
              type="text"
              value={remoteUrl}
              onChange={(event) => setRemoteUrl(event.target.value)}
            />
            {hasUrlError ? (
              <div className="aui-project-custom-url-error">
                <CircleAlert size={16} />
                <span>URL must start with 'https'</span>
              </div>
            ) : null}
            <div className="aui-project-custom-advanced">
              <button type="button" onClick={() => setAdvancedOpen((isOpen) => !isOpen)}>
                {advancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                Advanced settings
              </button>
              <div className="aui-project-custom-advanced-fields">
                <input
                  placeholder="OAuth Client ID (optional)"
                  type="text"
                  value={oauthClientId}
                  onChange={(event) => setOauthClientId(event.target.value)}
                />
                <input
                  placeholder="OAuth Client Secret (optional)"
                  type="password"
                  value={oauthClientSecret}
                  onChange={(event) => setOauthClientSecret(event.target.value)}
                />
              </div>
            </div>
            <p>
              Only use connectors from developers you trust. Anthropic does not control which tools developers make available and cannot verify that they
              will work as intended or that they won't change.
            </p>
            <p>
              Building an MCP server?{' '}
              <a href="https://github.com/anthropics/claude-ai-mcp" target="_blank" rel="noreferrer">
                Report issues and subscribe to updates here
              </a>
            </p>
            {submitState.status === 'error' ? <p className="aui-project-custom-submit-error">{submitState.message}</p> : null}
            <footer>
              <button type="button" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" disabled={!canSubmit}>
                Add
              </button>
            </footer>
          </form>
        </div>
      </section>
    </div>
  );
}
