import { RotateCcw } from 'lucide-react';
import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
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
      <h3>Profile</h3>
      <div className="aui-settings-avatar-row" role="group" aria-label="Avatar">
        <div className="aui-settings-avatar" aria-hidden="true" style={avatarStyle}>
          {initialsForName(draft.displayName || draft.fullName)}
        </div>
        <button
          type="button"
          aria-label="Randomize avatar"
          onClick={() => setDraft((current) => ({ ...current, avatarColor: nextAvatarColor(current.avatarColor) }))}
        >
          <RotateCcw size={15} />
        </button>
      </div>
      <label>
        <span>Full name</span>
        <input
          aria-label="Full name"
          value={draft.fullName}
          onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))}
        />
      </label>
      <label>
        <span>Email</span>
        <input
          aria-label="Email"
          inputMode="email"
          type="email"
          value={draft.email}
          onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
        />
      </label>
      <label>
        <span>What should Claude call you?</span>
        <input
          aria-label="Display name"
          value={draft.preferredName}
          onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value, preferredName: event.target.value }))}
        />
      </label>
      <label>
        <span>What best describes your work?</span>
        <select
          aria-label="Work description"
          value={draft.workDescription}
          onChange={(event) => setDraft((current) => ({ ...current, workDescription: event.target.value }))}
        >
          <option>Other</option>
          <option>Student</option>
          <option>Researcher</option>
          <option>Developer</option>
        </select>
      </label>
      <div className="aui-settings-instructions-row" role="group" aria-label="Instructions for Claude">
        <label>
          <span>Instructions for Claude</span>
        </label>
        <p className="aui-settings-note">
          Claude will keep these in mind across chats and Cowork within <a href="https://www.anthropic.com/legal/aup">Anthropic's guidelines</a>.{' '}
          <a href="https://support.anthropic.com/">Learn more</a>
        </p>
        <textarea
          aria-label="Instructions for Claude"
          value={draft.style}
          onChange={(event) => setDraft((current) => ({ ...current, style: event.target.value }))}
        />
      </div>
      <div className="aui-settings-example-row" aria-label="Instruction examples">
        <span>e.g. keep explanations brief and to the point</span>
        <span>e.g. when learning new concepts, I find analogies particularly helpful</span>
        <span>e.g. ask clarifying questions before giving detailed answers</span>
      </div>
      <h3>Preferences</h3>
      <div className="aui-settings-choice-row" role="group" aria-label="Appearance">
        <span>
          <strong>Appearance</strong>
        </span>
        <div className="aui-settings-theme" role="radiogroup" aria-label="Appearance">
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={draft.theme === theme}
              aria-label={theme === 'system' ? 'System appearance' : theme === 'light' ? 'Light appearance' : 'Dark appearance'}
              tabIndex={draft.theme === theme ? 0 : -1}
              ref={(element) => {
                if (element) appearanceRadioRefs.current.set(theme, element);
                else appearanceRadioRefs.current.delete(theme);
              }}
              onClick={() => setAppearanceTheme(theme)}
              onKeyDown={(event) => handleAppearanceKeyDown(event, theme)}
            >
              {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </div>
      <label>
        <span>Chat font</span>
        <select
          aria-label="Chat font"
          value={draft.chatFont}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              chatFont: event.target.value === 'system-sans' ? 'system-sans' : 'anthropic-serif',
            }))
          }
        >
          <option value="anthropic-serif">Anthropic Serif</option>
          <option value="system-sans">System Sans</option>
        </select>
      </label>
      <label>
        <span>
          Motion
          <small>Reduce animation in streaming responses and other interface elements.</small>
        </span>
        <select
          aria-label="Motion"
          value={draft.motion}
          onChange={(event) => setDraft((current) => ({ ...current, motion: event.target.value === 'reduced' ? 'reduced' : 'system' }))}
        >
          <option value="system">System</option>
          <option value="reduced">Reduced</option>
        </select>
      </label>
      <h3>Voice</h3>
      <label>
        <span>Language</span>
        <select
          aria-label="Language"
          value={draft.spokenLanguage}
          onChange={(event) => setDraft((current) => ({ ...current, spokenLanguage: event.target.value }))}
        >
          <option>English</option>
          <option>Chinese</option>
        </select>
      </label>
      <label>
        <span>Style</span>
        <select
          aria-label="Style"
          value={draft.voiceStyle}
          onChange={(event) => setDraft((current) => ({ ...current, voiceStyle: settingVoiceStyle(event.target.value) }))}
        >
          <option value="buttery">Buttery</option>
          <option value="calm">Calm</option>
          <option value="direct">Direct</option>
        </select>
      </label>
      <label>
        <span>Speed</span>
        <select
          aria-label="Speed"
          value={draft.voiceSpeed}
          onChange={(event) => setDraft((current) => ({ ...current, voiceSpeed: settingVoiceSpeed(event.target.value) }))}
        >
          <option value="normal">Normal</option>
          <option value="faster">Faster</option>
          <option value="slower">Slower</option>
        </select>
      </label>
      <h3>Notifications</h3>
      <SettingsSwitchRow
        title="Response completions"
        detail="Get notified when Claude has finished a response. Useful for long-running tasks."
        label="Response completions"
        checked={draft.responseCompletionNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, responseCompletionNotifications: checked }))}
      />
      <SettingsSwitchRow
        title="Code notifications"
        detail="Claude can choose to notify you about important updates from a Code session."
        label="Code notifications"
        checked={draft.codeNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codeNotifications: checked }))}
      />
      <SettingsSwitchRow
        title="Code permission requests"
        detail="Get a push notification when Claude needs your approval to run a command."
        label="Code permission requests"
        checked={draft.codePermissionNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codePermissionNotifications: checked }))}
      />
      <SettingsSwitchRow
        title="Emails from Claude Code on the web"
        detail="Get an email when Claude Code on the web has finished building or needs your response."
        label="Emails from Claude Code on the web"
        checked={draft.codeEmailNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, codeEmailNotifications: checked }))}
      />
      <SettingsSwitchRow
        title="Dispatch messages"
        detail="Get a push notification on your phone when Claude messages you in Dispatch."
        label="Dispatch messages"
        checked={draft.dispatchNotifications}
        onChange={(checked) => setDraft((current) => ({ ...current, dispatchNotifications: checked }))}
      />
    </section>
  );
}
