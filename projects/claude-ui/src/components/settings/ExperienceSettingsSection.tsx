import type { WorkspaceSettingsSummary } from '../../types/workspace/domain/index';
import { settingBrowserExtensionDefaultPolicy } from './draft';
import type { SettingsDraftSetter } from './types';

export function ExperienceSettingsSection({
  draft,
  setDraft,
}: {
  draft: WorkspaceSettingsSummary;
  setDraft: SettingsDraftSetter;
}) {
  return (
    <section className="aui-settings-section" data-section="browser-extension">
      <h3>Claude in Chrome settings</h3>
      <h3>Site permissions</h3>
      <label>
        <span>Select default policy</span>
        <select
          aria-label="Select default policy"
          value={draft.browserExtensionDefaultPolicy}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              browserExtensionDefaultPolicy: settingBrowserExtensionDefaultPolicy(event.target.value),
            }))
          }
        >
          <option value="ask">Ask</option>
          <option value="allow">Allow</option>
          <option value="deny">Deny</option>
        </select>
      </label>
    </section>
  );
}
