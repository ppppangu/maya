import { Archive, ChevronDown, Github, Mic, Plus, Send, SlidersHorizontal } from 'lucide-react';
import { useRef } from 'react';
import { workspaceHrefForCustomizeView } from '../../workspaceRoutes';
import { Transcript } from '../chat/Transcript';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import {
  codePullRequests,
  codeSessions,
  localizedCodeListTitle,
  localizedCodeOpenLabel,
  type CodeListItem,
} from './codeWorkspaceItems';
import { ModelMenu, modelLabel, modelShortLabel } from './ModelMenu';
import type { ProductSurfaceProps } from './ProductSurface.types';

export function CodeWorkspaceSurface({
  activeConversationId,
  activeMenu,
  codeBranches,
  codeRepositories,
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
  const t = (key: string, fallback: string, values?: Record<string, string | number>) => text.translate(`workspace.code.${key}`, fallback, values);
  const modelMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const hasLiveSession = Boolean(activeConversationId && messages.length);
  const canSend = Boolean(composerValue.trim()) && !isSending;
  const activeRepository = codeRepositories[0];
  const activeBranch = codeBranches.find((branch) => branch.default) ?? codeBranches[0];
  const repositoryName = activeRepository?.name ?? 'pretext-TUI';
  const branchName = activeBranch?.name ?? activeRepository?.defaultBranch ?? 'main';

  return (
    <section className="aui-product-surface aui-code-workspace" aria-label={t('label', 'Claude Code')}>
      <header className="aui-code-header">
        <h1>{t('welcomeBack', `Welcome back, ${settings.displayName}`, { displayName: settings.displayName })}</h1>
      </header>

      <div className="aui-code-columns">
        <section className="aui-code-feed" aria-label={t('sessionsLabel', 'Claude Code sessions')}>
          {hasLiveSession ? (
            <>
              <div className="aui-code-section-header">
                <h2>{t('session', 'Session')}</h2>
                <button type="button" aria-label={t('archiveSession', 'Archive session')}>
                  <Archive size={16} />
                </button>
              </div>
              <div className="aui-product-transcript">
                <Transcript messages={messages} />
              </div>
            </>
          ) : (
            <>
              <CodeSection title={t('sessions', 'Sessions')} items={codeSessions} text={text} />
              <CodeSection title={t('pullRequests', 'Pull requests')} items={codePullRequests} text={text} />
            </>
          )}
        </section>
      </div>

      <div className="aui-code-composer" aria-label={t('inputLabel', 'Claude Code input')}>
        <div className="aui-code-context-row">
          <button type="button">
            {text.workspace.effortDefault}
            <ChevronDown size={14} />
          </button>
          <button type="button">
            {repositoryName}
            <ChevronDown size={14} />
          </button>
          <button type="button">
            {branchName}
            <ChevronDown size={14} />
          </button>
          <button type="button" aria-label={t('addRepository', 'Add repository')} onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            <Github size={15} />
          </button>
        </div>

        <div className="aui-code-editor">
          <textarea
            aria-label={t('askLabel', 'Ask Claude Code')}
            data-aui-shortcut="composer"
            placeholder={t('placeholder', 'Ask Claude Code to build, review, or explain code')}
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (canSend && event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runAsyncAction(onSendMessage);
              }
            }}
          />
          <button className="aui-send-button" type="button" aria-label={text.workspace.sendMessage} disabled={!canSend} onClick={() => runAsyncAction(onSendMessage)}>
            <Send size={16} />
          </button>
        </div>

        <div className="aui-code-toolbar">
          <div>
            <button type="button">
              {t('acceptEdits', 'Accept edits')}
              <ChevronDown size={13} />
            </button>
            <button type="button" aria-label={t('add', 'Add')}>
              <Plus size={17} />
            </button>
            <button type="button" aria-label={text.workspace.recordVoice}>
              <Mic size={17} />
            </button>
            <button type="button" aria-label={t('dictationSettings', 'Dictation settings')}>
              <SlidersHorizontal size={16} />
            </button>
          </div>
          <div>
            <div className="aui-menu-anchor">
              <button
                ref={modelMenuTriggerRef}
                type="button"
                aria-label={text.workspace.modelSelector(modelLabel(settings.selectedModel, models), settings.effort === 'max' ? text.workspace.effortMax : text.workspace.effortDefault)}
                aria-controls="aui-model-menu"
                aria-expanded={activeMenu === 'model'}
                aria-haspopup="menu"
                onClick={() => onMenuChange(activeMenu === 'model' ? null : 'model')}
              >
                {modelShortLabel(settings.selectedModel, models)}
                <ChevronDown size={13} />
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
            <button
              type="button"
              aria-pressed={settings.effort === 'max'}
              onClick={() => runAsyncAction(() => onSettingsPatch({ effort: settings.effort === 'max' ? 'default' : 'max' }))}
            >
              {t('effort', `Effort: ${settings.effort === 'max' ? text.workspace.effortMax : text.workspace.effortDefault}`, {
                effort: settings.effort === 'max' ? text.workspace.effortMax : text.workspace.effortDefault,
              })}
            </button>
            <button type="button">
              {t('usage', 'Usage: plan 21%')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CodeSection({ title, items, text }: { title: string; items: CodeListItem[]; text: ReturnType<typeof useAssistantUiText> }) {
  return (
    <section className="aui-code-section" aria-label={title}>
      <div className="aui-code-section-header">
        <h2>{title}</h2>
      </div>
      <div className="aui-code-list">
        {items.map((item) => {
          const itemTitle = localizedCodeListTitle(item, text);
          return (
            <article key={item.id} className="aui-code-row">
              <button type="button" aria-label={localizedCodeOpenLabel(item, itemTitle, text)}>
                <span>{itemTitle}</span>
              </button>
              {item.trailing ? (
                <button type="button" aria-label={text.translate('workspace.code.archiveSession', 'Archive session')}>
                  <Archive size={15} />
                </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
