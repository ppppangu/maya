import type { FormEvent, ReactNode } from 'react';
import type { AuthEntryProps } from '../types/auth';
import { AssistantUiTextProvider, useResolvedAssistantUiText } from './localizationContext';

export function AuthEntry({
  email,
  localization,
  onEmailChange,
  onContinueEmail,
  onContinueGoogle,
  onContinueSso,
  onDownloadDesktop,
}: AuthEntryProps) {
  const text = useResolvedAssistantUiText(localization);
  const submitEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onContinueEmail?.();
  };

  return (
    <AssistantUiTextProvider text={text}>
    <main className="aui-root aui-auth-page" aria-label={text.auth.mainLabel} dir={text.dir} lang={text.locale}>
      <a className="aui-brand" href="/" aria-label={text.auth.brandLabel}>
        <span className="aui-brand-mark" aria-hidden="true" />
        <span>{text.productName}</span>
      </a>

      <section className="aui-auth-copy" aria-labelledby="auth-title">
        <h1 id="auth-title">{renderMultilineLabel(text.auth.headline)}</h1>
        <p>{text.auth.subtitle}</p>

        <form className="aui-auth-card" onSubmit={submitEmail}>
          <button className="aui-button aui-button-secondary" type="button" onClick={onContinueGoogle}>
            <span className="aui-google-mark" aria-hidden="true">
              G
            </span>
            {text.auth.continueWithGoogle}
          </button>

          <div className="aui-divider">{text.auth.divider}</div>

          <label className="aui-field">
            <span>{text.auth.emailLabel}</span>
            <input
              aria-label={text.auth.emailAriaLabel}
              autoComplete="email"
              inputMode="email"
              placeholder={text.auth.emailPlaceholder}
              type="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
            />
          </label>

          <button className="aui-button aui-button-primary" type="submit">
            {text.auth.continueWithEmail}
          </button>

          <button className="aui-sso-link" type="button" onClick={onContinueSso}>
            {text.auth.continueWithSso}
          </button>

          <p className="aui-policy">
            {text.auth.legalNotice ?? (
              <>
                By continuing, you acknowledge {text.providerName}&apos;s <a href="https://www.anthropic.com/legal/privacy">Privacy Policy</a> and agree
                to get occasional promotional emails and notifications.
              </>
            )}
          </p>
        </form>

        <button className="aui-download" type="button" onClick={onDownloadDesktop}>
          <span className="aui-windows-mark" aria-hidden="true" />
          {text.auth.downloadDesktop}
        </button>
      </section>

      <section className="aui-cowork-preview" aria-hidden="true">
        <div className="aui-mode-switch">
          <span>Chat</span>
          <span>Cowork</span>
        </div>
      </section>
    </main>
    </AssistantUiTextProvider>
  );
}

function renderMultilineLabel(value: ReactNode) {
  if (typeof value !== 'string') return value;
  return value.split('\n').map((line, index) => (
    <span key={`${line}-${index}`}>
      {index > 0 ? <br /> : null}
      {line}
    </span>
  ));
}
