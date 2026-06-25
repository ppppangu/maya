import type { FormEvent } from 'react';

export interface AuthEntryProps {
  email: string;
  onEmailChange: (value: string) => void;
  onContinueEmail?: () => void;
  onContinueGoogle?: () => void;
  onContinueSso?: () => void;
  onDownloadDesktop?: () => void;
}

export function AuthEntry({
  email,
  onEmailChange,
  onContinueEmail,
  onContinueGoogle,
  onContinueSso,
  onDownloadDesktop,
}: AuthEntryProps) {
  const submitEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onContinueEmail?.();
  };

  return (
    <main className="aui-root aui-auth-page" aria-label="Sign in">
      <a className="aui-brand" href="/" aria-label="Claude">
        <span className="aui-brand-mark" aria-hidden="true" />
        <span>Claude</span>
      </a>

      <section className="aui-auth-copy" aria-labelledby="auth-title">
        <h1 id="auth-title">
          Think fast,
          <br />
          build faster
        </h1>
        <p>Brainstorm in chat, build in Cowork</p>

        <form className="aui-auth-card" onSubmit={submitEmail}>
          <button className="aui-button aui-button-secondary" type="button" onClick={onContinueGoogle}>
            <span className="aui-google-mark" aria-hidden="true">
              G
            </span>
            Continue with Google
          </button>

          <div className="aui-divider">OR</div>

          <label className="aui-field">
            <span>Email</span>
            <input
              aria-label="Email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter your email"
              type="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
            />
          </label>

          <button className="aui-button aui-button-primary" type="submit">
            Continue with email
          </button>

          <button className="aui-sso-link" type="button" onClick={onContinueSso}>
            Continue with SSO
          </button>

          <p className="aui-policy">
            By continuing, you acknowledge Anthropic&apos;s <a href="https://www.anthropic.com/legal/privacy">Privacy Policy</a> and agree
            to get occasional promotional emails and notifications.
          </p>
        </form>

        <button className="aui-download" type="button" onClick={onDownloadDesktop}>
          <span className="aui-windows-mark" aria-hidden="true" />
          Download desktop app
        </button>
      </section>

      <section className="aui-cowork-preview" aria-hidden="true">
        <div className="aui-mode-switch">
          <span>Chat</span>
          <span>Cowork</span>
        </div>
      </section>
    </main>
  );
}
