import { RotateCcw } from 'lucide-react';
import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { initialsForName } from './labels';
import { SettingsSwitchRow } from './SettingsSwitchRow';
import {
  nextAvatarColor,
  settingVoiceSpeed,
  settingVoiceStyle,
} from './draft';
import type { SettingsDraftSetter } from './types';
import { avatarColorStyle } from './avatarStyle';

export function GeneralSettingsSection({
  draft,
  setDraft,
}: {
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`settings.general.${key}`, fallback, values);
  const appearanceRadioRefs = useRef(new Map<WorkspaceSettingsSummary['theme'], HTMLButtonElement>());
  const avatarStyle = avatarColorStyle(draft.avatarColor, {
    useThemeColor: draft.highContrastDarkThemeEnabled && draft.theme !== 'light',
  });

  const setAppearanceTheme = (theme: WorkspaceSettingsSummary['theme']) => {
    setDraft((current) => ({ ...current, theme }));
  };

  const focusAppearanceTheme = (theme: WorkspaceSettingsSummary['theme']) => {
    window.requestAnimationFrame(() => appearanceRadioRefs.current.get(theme)?.focus());
  };

  const handleAppearanceKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, theme: WorkspaceSettingsSummary['theme']) => {
    const themes: WorkspaceSettingsSummary['theme'][] = ['system', 'light', 'dark'];
    const currentIndex = Math.max(0, themes.indexOf(theme));
    let nextTheme: WorkspaceSettingsSummary['theme'] | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextTheme = themes[(currentIndex + 1) % themes.length];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextTheme = themes[(currentIndex - 1 + themes.length) % themes.length];
    else if (event.key === 'Home') nextTheme = themes[0];
    else if (event.key === 'End') nextTheme = themes[themes.length - 1];
    else if (event.key === 'Enter' || event.key === ' ') nextTheme = theme;
    else return;

    event.preventDefault();
    setAppearanceTheme(nextTheme);
    focusAppearanceTheme(nextTheme);
  };

  return (
    <section className="aui-settings-section" data-section="general">
      <h3>{t('profile', 'Profile')}</h3>
      <div className="aui-settings-avatar-row" role="group" aria-label={t('avatar', 'Avatar')}>
        <div className="aui-settings-avatar" aria-hidden="true" style={avatarStyle}>
          {initialsForName(draft.displayName || draft.fullName)}
        </div>
        <button
          type="button"
          aria-label={t('randomizeAvatar', 'Randomize avatar')}
          onClick={() => setDraft((current) => ({ ...current, avatarColor: nextAvatarColor(current.avatarColor) }))}
        >
          <RotateCcw size={15} />
        </button>
      </div>
      <label>
        <span>{t('fullName', 'Full name')}</span>
        <input
          aria-label={t('fullName', 'Full name')}
          value={draft.fullName}
          onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))}
        />
      </label>
      <label>
        <span>{t('email', 'Email')}</span>
        <input
          aria-label={t('email', 'Email')}
          inputMode="email"
          type="email"
          value={draft.email}
          onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
        />
      </label>
      <label>
        <span>{t('preferredName', `What should ${text.assistantName} call you?`, { assistantName: text.assistantName })}</span>
        <input
          aria-label={t('displayName', 'Display name')}
          value={draft.preferredName}
          onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value, preferredName: event.target.value }))}
        />
      </label>
      <label>
        <span>{t('workDescription', 'What best describes your work?')}</span>
        <select
          aria-label={t('workDescriptionLabel', 'Work description')}
          value={draft.workDescription}
          onChange={(event) => setDraft((current) => ({ ...current, workDescription: event.target.value }))}
        >
          <option>{t('work.other', 'Other')}</option>
          <option>{t('work.student', 'Student')}</option>
          <option>{t('work.researcher', 'Researcher')}</option>
          <option>{t('work.developer', 'Developer')}</option>
        </select>
      </label>
      <div className="aui-settings-instructions-row" role="group" aria-label={t('instructions', `Instructions for ${text.assistantName}`, { assistantName: text.assistantName })}>
        <label>
          <span>{t('instructions', `Instructions for ${text.assistantName}`, { assistantName: text.assistantName })}</span>
        </label>
        <p className="aui-settings-note">
          {t('instructionsNotePrefix', `${text.assistantName} will keep these in mind across chats and Cowork within`, { assistantName: text.assistantName })} <a href="https://www.anthropic.com/legal/aup">{t('guidelines', `${text.providerName}'s guidelines`, { providerName: text.providerName })}</a>.{' '}
          <a href="https://support.anthropic.com/">{t('learnMore', 'Learn more')}</a>
        </p>
        <textarea
          aria-label={t('instructions', `Instructions for ${text.assistantName}`, { assistantName: text.assistantName })}
          value={draft.style}
          onChange={(event) => setDraft((current) => ({ ...current, style: event.target.value }))}
        />
      </div>
      <div className="aui-settings-example-row" aria-label={t('instructionExamples', 'Instruction examples')}>
        <span>{t('example.brief', 'e.g. keep explanations brief and to the point')}</span>
        <span>{t('example.analogies', 'e.g. when learning new concepts, I find analogies particularly helpful')}</span>
        <span>{t('example.clarify', 'e.g. ask clarifying questions before giving detailed answers')}</span>
      </div>
      <h3>{t('preferences', 'Preferences')}</h3>
      <div className="aui-settings-choice-row" role="group" aria-label={t('appearance', 'Appearance')}>
        <span>
          <strong>{t('appearance', 'Appearance')}</strong>
        </span>
        <div className="aui-settings-theme" role="radiogroup" aria-label={t('appearance', 'Appearance')}>
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={draft.theme === theme}
              aria-label={theme === 'system' ? t('appearance.systemAria', 'System appearance') : theme === 'light' ? t('appearance.lightAria', 'Light appearance') : t('appearance.darkAria', 'Dark appearance')}
              tabIndex={draft.theme === theme ? 0 : -1}
              ref={(element) => {
                if (element) appearanceRadioRefs.current.set(theme, element);
                else appearanceRadioRefs.current.delete(theme);
              }}
              onClick={() => setAppearanceTheme(theme)}
              onKeyDown={(event) => handleAppearanceKeyDown(event, theme)}
            >
              {theme === 'system' ? t('appearance.system', 'System') : theme === 'light' ? t('appearance.light', 'Light') : t('appearance.dark', 'Dark')}
            </button>
          ))}
        </div>
      </div>
      <label>
        <span>{t('chatFont', 'Chat font')}</span>
        <select
          aria-label={t('chatFont', 'Chat font')}
          value={draft.chatFont}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              chatFont: event.target.value === 'system-sans' ? 'system-sans' : 'anthropic-serif',
            }))
          }
        >
          <option value="anthropic-serif">{t('chatFont.anthropicSerif', 'Anthropic Serif')}</option>
          <option value="system-sans">{t('chatFont.systemSans', 'System Sans')}</option>
        </select>
      </label>
      <label>
        <span>
          {t('motion', 'Motion')}
          <small>{t('motionDetail', 'Reduce animation in streaming responses and other interface elements.')}</small>
        </span>
        <select
          aria-label={t('motion', 'Motion')}
          value={draft.motion}
          onChange={(event) => setDraft((current) => ({ ...current, motion: event.target.value === 'reduced' ? 'reduced' : 'system' }))}
        >
          <option value="system">{t('motion.system', 'System')}</option>
          <option value="reduced">{t('motion.reduced', 'Reduced')}</option>
        </select>
      </label>
      <h3>{t('voice', 'Voice')}</h3>
      <label>
        <span>{t('language', 'Language')}</span>
        <select
          aria-label={t('language', 'Language')}
          value={draft.spokenLanguage}
          onChange={(event) => setDraft((current) => ({ ...current, spokenLanguage: event.target.value }))}
        >
          <option>{t('language.english', 'English')}</option>
          <option>{t('language.chinese', 'Chinese')}</option>
        </select>
      </label>
      <label>
        <span>{t('style', 'Style')}</span>
        <select
          aria-label={t('style', 'Style')}
          value={draft.voiceStyle}
          onChange={(event) => setDraft((current) => ({ ...current, voiceStyle: settingVoiceStyle(event.target.value) }))}
        >
          <option value="buttery">{t('style.buttery', 'Buttery')}</option>
          <option value="calm">{t('style.calm', 'Calm')}</option>
          <option value="direct">{t('style.direct', 'Direct')}</option>
        </select>
      </label>
      <label>
        <span>{t('speed', 'Speed')}</span>
        <select
          aria-label={t('speed', 'Speed')}
          value={draft.voiceSpeed}
          onChange={(event) => setDraft((current) => ({ ...current, voiceSpeed: settingVoiceSpeed(event.target.value) }))}
        >
          <option value="normal">{t('speed.normal', 'Normal')}</option>
          <option value="faster">{t('speed.faster', 'Faster')}</option>
          <option value="slower">{t('speed.slower', 'Slower')}</option>
        </select>
      </label>
      <h3>{t('notifications', 'Notifications')}</h3>
      <SettingsSwitchRow
        translationKey="response-completion-notifications"
        title="Response completions"
        detail="Get notified when Claude has finished a response. Useful for long-running tasks."
        label="Response completions"
        checked={draft.responseCompletionNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, responseCompletionNotifications: checked }))}
      />
      <SettingsSwitchRow
        translationKey="code-notifications"
        title="Code notifications"
        detail="Claude can choose to notify you about important updates from a Code session."
        label="Code notifications"
        checked={draft.codeNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codeNotifications: checked }))}
      />
      <SettingsSwitchRow
        translationKey="code-permission-notifications"
        title="Code permission requests"
        detail="Get a push notification when Claude needs your approval to run a command."
        label="Code permission requests"
        checked={draft.codePermissionNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codePermissionNotifications: checked }))}
      />
      <SettingsSwitchRow
        translationKey="code-email-notifications"
        title="Emails from Claude Code on the web"
        detail="Get an email when Claude Code on the web has finished building or needs your response."
        label="Emails from Claude Code on the web"
        checked={draft.codeEmailNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codeEmailNotifications: checked }))}
      />
      <SettingsSwitchRow
        translationKey="dispatch-notifications"
        title="Dispatch messages"
        detail="Get a push notification on your phone when Claude messages you in Dispatch."
        label="Dispatch messages"
        checked={draft.dispatchNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, dispatchNotifications: checked }))}
      />
    </section>
  );
}
