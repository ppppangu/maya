import { Plus } from 'lucide-react';

export function CustomizePersonalPluginsPanel({ onOpenPluginsDirectory }: { onOpenPluginsDirectory: () => void }) {
  return (
    <div className="aui-personal-plugins">
      <div>
        <span>Personal plugins</span>
        <button type="button" aria-label="Add plugin" onClick={onOpenPluginsDirectory}>
          <Plus size={15} />
        </button>
      </div>
      <p>Give Claude role-level expertise with plugins</p>
      <button type="button" onClick={onOpenPluginsDirectory}>
        Browse plugins
      </button>
    </div>
  );
}
