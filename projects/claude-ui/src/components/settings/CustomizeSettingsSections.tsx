import type { SettingsCustomizeView } from '../../types/components/settings-dialog';
import type { WorkspaceConnector, WorkspacePlugin, WorkspaceSkill } from '../../types/workspace/domain/index';
import { useAssistantUiText } from '../localizationContext';
import { connectorStatusLabel, skillStatusLabel } from './labels';

export function SkillsSettingsSection({
  skills,
  onCustomizeBrowse,
}: {
  skills: WorkspaceSkill[];
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`settings.customize.${key}`, fallback);

  return (
    <section className="aui-settings-section" data-section="customize-skills">
      <h2>{t('skills', 'Skills')}</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('skills')}>
        {t('add', 'Add')}
      </button>
      <div className="aui-settings-mini-list" role="list" aria-label={t('skills', 'Skills')}>
        {skills.length ? (
          skills.map((skill) => (
            <div key={skill.id} className="aui-settings-mini-row" role="listitem">
              <strong>{skill.name}</strong>
              <span>{skill.category}</span>
              <small>{text.translate(`settings.customize.skill.status.${skill.status}`, skillStatusLabel(skill.status))}</small>
            </div>
          ))
        ) : (
          <p>{t('noSkills', 'No skills yet')}</p>
        )}
      </div>
    </section>
  );
}

export function ConnectorsSettingsSection({
  connectors,
  onCustomizeBrowse,
}: {
  connectors: WorkspaceConnector[];
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`settings.customize.${key}`, fallback);

  return (
    <section className="aui-settings-section" data-section="customize-connectors">
      <h2>{t('connectors', 'Connectors')}</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('connectors')}>
        {t('add', 'Add')}
      </button>
      <div className="aui-settings-data-grid" role="table" aria-label={t('connectors', 'Connectors')}>
        <div className="aui-settings-data-grid-row aui-settings-data-grid-head" role="row">
          <span role="columnheader">{t('connector', 'Connector')}</span>
          <span role="columnheader">{t('type', 'Type')}</span>
          <span role="columnheader">{t('status', 'Status')}</span>
        </div>
        {connectors.length ? (
          connectors.map((connector) => (
            <div key={connector.id} className="aui-settings-data-grid-row" role="row">
              <strong role="cell">{connector.name}</strong>
              <span role="cell">{connector.category}</span>
              <small role="cell">{text.translate(`settings.customize.connector.status.${connector.status}`, connectorStatusLabel(connector.status))}</small>
            </div>
          ))
        ) : (
          <div className="aui-settings-data-grid-row" role="row">
            <strong role="cell">{t('noConnectors', 'No connectors')}</strong>
            <span role="cell">-</span>
            <small role="cell">{t('available', 'Available')}</small>
          </div>
        )}
      </div>
    </section>
  );
}

export function PluginsSettingsSection({
  plugins,
  onCustomizeBrowse,
}: {
  plugins: WorkspacePlugin[];
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
}) {
  const text = useAssistantUiText();
  const t = (key: string, fallback: string) => text.translate(`settings.customize.${key}`, fallback);

  return (
    <section className="aui-settings-section" data-section="customize-plugins">
      <h2>{t('plugins', 'Plugins')}</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('overview')}>
        {t('add', 'Add')}
      </button>
      <div className="aui-settings-mini-list" role="list" aria-label={t('plugins', 'Plugins')}>
        {plugins.length ? (
          plugins.map((plugin) => (
            <div key={plugin.id} className="aui-settings-mini-row" role="listitem">
              <strong>{plugin.name}</strong>
              <span>{plugin.provider}</span>
              <small>{text.translate(`settings.customize.plugin.status.${plugin.status}`, skillStatusLabel(plugin.status))}</small>
            </div>
          ))
        ) : (
          <div className="aui-settings-mini-row" role="listitem">
            <strong>{t('pluginsDirectory', 'Plugins directory')}</strong>
            <span>{t('browseAvailablePlugins', 'Browse available plugins')}</span>
            <small>{t('available', 'Available')}</small>
          </div>
        )}
      </div>
    </section>
  );
}
