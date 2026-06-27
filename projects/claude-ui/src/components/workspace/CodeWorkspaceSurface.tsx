import { Archive, ChevronDown, Github, Mic, Plus, Send, SlidersHorizontal } from 'lucide-react';
import { useRef } from 'react';
import { workspaceHrefForCustomizeView } from '../../workspaceRoutes';
import { Transcript } from '../chat/Transcript';
import { runAsyncAction } from '../primitives/interaction';
import { ModelMenu, modelLabel, modelShortLabel } from './ModelMenu';
import type { ProductSurfaceProps } from './ProductSurface.types';

type CodeListItem = {
  title: string;
  type: 'session' | 'pull-request';
  trailing?: 'Archive session';
};

const codeSessions: CodeListItem[] = [
  {
    title: 'Project architecture review and optimization',
    type: 'session',
    trailing: 'Archive session',
  },
  {
    title: 'Data pipeline architecture design',
    type: 'session',
    trailing: 'Archive session',
  },
];

const codePullRequests: CodeListItem[] = [
  {
    title: 'PR #4',
    type: 'pull-request',
  },
];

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
  const modelMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const hasLiveSession = Boolean(activeConversationId && messages.length);
  const canSend = Boolean(composerValue.trim()) && !isSending;
  const activeRepository = codeRepositories[0];
  const activeBranch = codeBranches.find((branch) => branch.default) ?? codeBranches[0];
  const repositoryName = activeRepository?.name ?? 'pretext-TUI';
  const branchName = activeBranch?.name ?? activeRepository?.defaultBranch ?? 'main';

  return (
    <section className="aui-product-surface aui-code-workspace" aria-label="Claude Code">
      <header className="aui-code-header">
        <h1>Welcome back, {settings.displayName}</h1>
      </header>

      <div className="aui-code-columns">
        <section className="aui-code-feed" aria-label="Claude Code sessions">
          {hasLiveSession ? (
            <>
              <div className="aui-code-section-header">
                <h2>Session</h2>
                <button type="button" aria-label="Archive session">
                  <Archive size={16} />
                </button>
              </div>
              <div className="aui-product-transcript">
                <Transcript messages={messages} />
              </div>
            </>
          ) : (
            <>
              <CodeSection title="Sessions" items={codeSessions} />
              <CodeSection title="Pull requests" items={codePullRequests} />
            </>
          )}
        </section>
      </div>

      <div className="aui-code-composer" aria-label="Claude Code input">
        <div className="aui-code-context-row">
          <button type="button">
            Default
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
          <button type="button" aria-label="Add repository" onClick={() => onRouteChange('customize', workspaceHrefForCustomizeView('connectors'))}>
            <Github size={15} />
          </button>
        </div>

        <div className="aui-code-editor">
          <textarea
            aria-label="Ask Claude Code"
            data-aui-shortcut="composer"
            placeholder="Ask Claude Code to build, review, or explain code"
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (canSend && event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runAsyncAction(onSendMessage);
              }
            }}
          />
          <button className="aui-send-button" type="button" aria-label="Send" disabled={!canSend} onClick={() => runAsyncAction(onSendMessage)}>
            <Send size={16} />
          </button>
        </div>

        <div className="aui-code-toolbar">
          <div>
            <button type="button">
              Accept edits
              <ChevronDown size={13} />
            </button>
            <button type="button" aria-label="Add">
              <Plus size={17} />
            </button>
            <button type="button" aria-label="Press and hold to record">
              <Mic size={17} />
            </button>
            <button type="button" aria-label="Dictation settings">
              <SlidersHorizontal size={16} />
            </button>
          </div>
          <div>
            <div className="aui-menu-anchor">
              <button
                ref={modelMenuTriggerRef}
                type="button"
                aria-label={`Model: ${modelLabel(settings.selectedModel, models)} ${settings.effort === 'max' ? 'High' : 'Default'}`}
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
              Effort: {settings.effort === 'max' ? 'Max' : 'Default'}
            </button>
            <button type="button">
              Usage: plan 21%
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CodeSection({ title, items }: { title: string; items: CodeListItem[] }) {
  return (
    <section className="aui-code-section" aria-label={title}>
      <div className="aui-code-section-header">
        <h2>{title}</h2>
      </div>
      <div className="aui-code-list">
        {items.map((item) => (
          <article key={item.title} className="aui-code-row">
            <button type="button" aria-label={`Open session ${item.title}`}>
              <span>{item.title}</span>
            </button>
            {item.trailing ? (
              <button type="button" aria-label={item.trailing}>
                <Archive size={15} />
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
