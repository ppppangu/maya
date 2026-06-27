import { ChevronDown, FileText, Grid2X2, Plus, Search, Sparkles, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { workspaceHrefForCustomizeView } from '../../workspaceRoutes';
import { Transcript } from '../chat/Transcript';
import { runAsyncAction } from '../primitives/interaction';
import { ModelMenu, modelLabel } from './ModelMenu';
import type { ProductSurfaceProps } from './ProductSurface.types';

const designTabs = ['Recent', 'Your designs', 'Design systems', 'Examples'] as const;

const designTemplates = [
  { label: 'Slides', detail: 'Presentations & pitch decks', icon: FileText },
  { label: 'Product prototype', detail: 'Interactive app prototypes', icon: Grid2X2 },
  { label: 'Product wireframe', detail: 'Lo-fi screens & flows', icon: Square },
  { label: 'Document', detail: 'Resumes, PDFs, etc', icon: FileText },
  { label: 'Animation', detail: 'Motion graphics & loops', icon: Sparkles },
  { label: 'Blank canvas', detail: 'Start from scratch', icon: Plus },
];

export function DesignWorkspaceSurface({
  activeMenu,
  composerValue,
  isSending,
  messages,
  models,
  settings,
  onComposerChange,
  onMenuChange,
  onRouteChange,
  onSendMessage,
  onSettingsPatch,
}: ProductSurfaceProps) {
  const modelMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof designTabs)[number]>('Recent');
  const [activeTemplate, setActiveTemplate] = useState(designTemplates[0].label);
  const [showIntro, setShowIntro] = useState(true);
  const canGenerate = Boolean(composerValue.trim()) && !isSending;

  return (
    <section className="aui-product-surface aui-design-workspace" aria-label="Claude Design">
      <header className="aui-design-topbar">
        <div className="aui-design-tabs" role="tablist" aria-label="Design views">
          {designTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? 'is-active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <label className="aui-design-search">
          <Search size={15} />
          <input type="search" role="searchbox" placeholder="Search designs" />
        </label>
        <button className="aui-design-profile" type="button" aria-label="Profile and connectors" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          <Grid2X2 size={17} />
        </button>
      </header>

      <div className="aui-design-stage">
        <button className="aui-design-system-button" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          Design system: None
          <ChevronDown size={14} />
        </button>

        <div className="aui-design-template-strip" aria-label={`${activeTab} design starters`}>
          {designTemplates.map((template) => {
            const Icon = template.icon;
            return (
              <button
                key={template.label}
                type="button"
                className={activeTemplate === template.label ? 'is-active' : ''}
                onClick={() => setActiveTemplate(template.label)}
              >
                <Icon size={22} />
                <strong>{template.label}</strong>
                <span>{template.detail}</span>
              </button>
            );
          })}
        </div>

        <div className="aui-design-composer" aria-label="Create a design">
          <textarea
            aria-label="Describe your design idea"
            data-aui-shortcut="composer"
            placeholder="Describe your idea or attach a file first"
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (canGenerate && event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runAsyncAction(onSendMessage);
              }
            }}
          />
          <div className="aui-design-composer-actions">
            <div className="aui-menu-anchor">
              <button
                ref={modelMenuTriggerRef}
                type="button"
                aria-label={`Change model: ${modelLabel(settings.selectedModel, models)}`}
                aria-controls="aui-model-menu"
                aria-expanded={activeMenu === 'model'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
              >
                Change model
              </button>
              {activeMenu === 'model' ? (
                <ModelMenu
                  models={models}
                  settings={settings}
                  onClose={() => onMenuChange(null)}
                  onSettingsPatch={onSettingsPatch}
                  restoreFocusRef={modelMenuTriggerRef}
                />
              ) : null}
            </div>
            <button type="button" disabled={!canGenerate} onClick={() => runAsyncAction(onSendMessage)}>
              Generate
            </button>
          </div>
        </div>

        {messages.length ? (
          <div className="aui-design-output">
            <Transcript messages={messages} />
          </div>
        ) : (
          <button className="aui-design-setup" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            Set up design system
          </button>
        )}
      </div>

      {showIntro ? (
        <button className="aui-design-skip" type="button" onClick={() => setShowIntro(false)}>
          Skip intro
        </button>
      ) : null}
    </section>
  );
}
