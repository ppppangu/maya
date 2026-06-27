import type { SettingsCustomizeView } from '../../types/components/settings-dialog';
import type { WorkspaceConnector, WorkspacePlugin, WorkspaceSkill } from '../../types/workspace/domain/index';
import { connectorStatusLabel, skillStatusLabel } from './labels';

export function SkillsSettingsSection({
  skills,
  onCustomizeBrowse,
}: {
  skills: WorkspaceSkill[];
  onCustomizeBrowse: (view: SettingsCustomizeView) => void;
}) {
  return (
    <section className="aui-settings-section" data-section="customize-skills">
      <h2>Skills</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('skills')}>
        Add
      </button>
      <div className="aui-settings-mini-list" role="list" aria-label="Skills">
        {skills.length ? (
          skills.map((skill) => (
            <div key={skill.id} className="aui-settings-mini-row" role="listitem">
              <strong>{skill.name}</strong>
              <span>{skill.category}</span>
              <small>{skillStatusLabel(skill.status)}</small>
            </div>
          ))
        ) : (
          <p>No skills yet</p>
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
  return (
    <section className="aui-settings-section" data-section="customize-connectors">
      <h2>Connectors</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('connectors')}>
        Add
      </button>
      <div className="aui-settings-data-grid" role="table" aria-label="Connectors">
        <div className="aui-settings-data-grid-row aui-settings-data-grid-head" role="row">
          <span role="columnheader">Connector</span>
          <span role="columnheader">Type</span>
          <span role="columnheader">Status</span>
        </div>
        {connectors.length ? (
          connectors.map((connector) => (
            <div key={connector.id} className="aui-settings-data-grid-row" role="row">
              <strong role="cell">{connector.name}</strong>
              <span role="cell">{connector.category}</span>
              <small role="cell">{connectorStatusLabel(connector.status)}</small>
            </div>
          ))
        ) : (
          <div className="aui-settings-data-grid-row" role="row">
            <strong role="cell">No connectors</strong>
            <span role="cell">-</span>
            <small role="cell">Available</small>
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
  return (
    <section className="aui-settings-section" data-section="customize-plugins">
      <h2>Plugins</h2>
      <button className="aui-settings-inline-action" type="button" onClick={() => onCustomizeBrowse('overview')}>
        Add
      </button>
      <div className="aui-settings-mini-list" role="list" aria-label="Plugins">
        {plugins.length ? (
          plugins.map((plugin) => (
            <div key={plugin.id} className="aui-settings-mini-row" role="listitem">
              <strong>{plugin.name}</strong>
              <span>{plugin.provider}</span>
              <small>{skillStatusLabel(plugin.status)}</small>
            </div>
          ))
        ) : (
          <div className="aui-settings-mini-row" role="listitem">
            <strong>Plugins directory</strong>
            <span>Browse available plugins</span>
            <small>Available</small>
          </div>
        )}
      </div>
    </section>
  );
}
