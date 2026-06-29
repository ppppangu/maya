import { ChevronDown, FileText, Grid2X2, Plus, Search, Sparkles, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { workspaceHrefForCustomizeView } from '../../workspaceRoutes';
import { Transcript } from '../chat/Transcript';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import { ModelMenu, modelLabel } from './ModelMenu';
import type { ProductSurfaceProps } from './ProductSurface.types';

const designTabs = [
  { id: 'recent', fallbackLabel: 'Recent' }, { id: 'your-designs', fallbackLabel: 'Your designs' },
  { id: 'design-systems', fallbackLabel: 'Design systems' }, { id: 'examples', fallbackLabel: 'Examples' },
] as const;

const designTemplates = [
  { id: 'slides', fallbackLabel: 'Slides', fallbackDetail: 'Presentations & pitch decks', icon: FileText },
  { id: 'product-prototype', fallbackLabel: 'Product prototype', fallbackDetail: 'Interactive app prototypes', icon: Grid2X2 },
  { id: 'product-wireframe', fallbackLabel: 'Product wireframe', fallbackDetail: 'Lo-fi screens & flows', icon: Square },
  { id: 'document', fallbackLabel: 'Document', fallbackDetail: 'Resumes, PDFs, etc', icon: FileText },
  { id: 'animation', fallbackLabel: 'Animation', fallbackDetail: 'Motion graphics & loops', icon: Sparkles },
  { id: 'blank-canvas', fallbackLabel: 'Blank canvas', fallbackDetail: 'Start from scratch', icon: Plus },
] as const;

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
  const text = useAssistantUiText();
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`workspace.design.${key}`, fallback, values);
  const modelMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof designTabs)[number]['id']>('recent');
  const [activeTemplate, setActiveTemplate] = useState<(typeof designTemplates)[number]['id']>('slides');
  const [showIntro, setShowIntro] = useState(true);
  const canGenerate = Boolean(composerValue.trim()) && !isSending;
  const activeTabFallbackLabel = designTabs.find((tab) => tab.id === activeTab)?.fallbackLabel ?? 'Recent';
  const activeTabLabel = t(`tabs.${activeTab}`, activeTabFallbackLabel);
  const selectedModelLabel = modelLabel(settings.selectedModel, models);

  return (
    <section className="aui-product-surface aui-design-workspace" aria-label={t('label', 'Claude Design')}>
      <header className="aui-design-topbar">
        <div className="aui-design-tabs" role="tablist" aria-label={t('views', 'Design views')}>
          {designTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'is-active' : ''}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(`tabs.${tab.id}`, tab.fallbackLabel)}
            </button>
          ))}
        </div>
        <label className="aui-design-search">
          <Search size={15} />
          <input type="search" role="searchbox" placeholder={t('search', 'Search designs')} />
        </label>
        <button className="aui-design-profile" type="button" aria-label={t('profileConnectors', 'Profile and connectors')} onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          <Grid2X2 size={17} />
        </button>
      </header>

      <div className="aui-design-stage">
        <button className="aui-design-system-button" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
          {t('designSystemNone', 'Design system: None')}
          <ChevronDown size={14} />
        </button>

        <div className="aui-design-template-strip" aria-label={t('starters', `${activeTabLabel} design starters`, { tab: activeTabLabel })}>
          {designTemplates.map((template) => {
            const Icon = template.icon;
            return (
              <button
                key={template.id}
                type="button"
                className={activeTemplate === template.id ? 'is-active' : ''}
                onClick={() => setActiveTemplate(template.id)}
              >
                <Icon size={22} />
                <strong>{t(`templates.${template.id}.label`, template.fallbackLabel)}</strong>
                <span>{t(`templates.${template.id}.detail`, template.fallbackDetail)}</span>
              </button>
            );
          })}
        </div>

        <div className="aui-design-composer" aria-label={t('createLabel', 'Create a design')}>
          <textarea
            aria-label={t('promptLabel', 'Describe your design idea')}
            data-aui-shortcut="composer"
            placeholder={t('placeholder', 'Describe your idea or attach a file first')}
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
                aria-label={t('changeModelLabel', `Change model: ${selectedModelLabel}`, { model: selectedModelLabel })}
                aria-controls="aui-model-menu"
                aria-expanded={activeMenu === 'model'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
              >
                {t('changeModel', 'Change model')}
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
              {t('generate', 'Generate')}
            </button>
          </div>
        </div>

        {messages.length ? (
          <div className="aui-design-output">
            <Transcript messages={messages} />
          </div>
        ) : (
          <button className="aui-design-setup" type="button" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            {t('setupDesignSystem', 'Set up design system')}
          </button>
        )}
      </div>

      {showIntro ? (
        <button className="aui-design-skip" type="button" onClick={() => setShowIntro(false)}>
          {t('skipIntro', 'Skip intro')}
        </button>
      ) : null}
    </section>
  );
}
