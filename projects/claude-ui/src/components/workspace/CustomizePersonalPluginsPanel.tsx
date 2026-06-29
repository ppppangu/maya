import { Plus } from 'lucide-react';
import { useAssistantUiText } from '../localizationContext';

export function CustomizePersonalPluginsPanel({ onOpenPluginsDirectory }: { onOpenPluginsDirectory: () => void }) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`workspace.customize.personalPlugins.${key}`, fallback);

  return (
    <div className="aui-personal-plugins">
      <div>
        <span>{t('title', 'Personal plugins')}</span>
        <button type="button" aria-label={text.workspace.addPlugins} onClick={onOpenPluginsDirectory}>
          <Plus size={15} />
        </button>
      </div>
      <p>{t('detail', 'Give Claude role-level expertise with plugins')}</p>
      <button type="button" onClick={onOpenPluginsDirectory}>
        {t('browse', 'Browse plugins')}
      </button>
    </div>
  );
}
