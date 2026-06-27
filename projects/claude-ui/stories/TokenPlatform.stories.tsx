import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { tokenManifest, type AssistantUiTokenCategory } from '@maya/assistant-ui/tokens';

const meta = {
  title: 'Assistant UI/Token Platform',
  tags: ['autodocs', 'docs', 'visual-critical'],
  parameters: {
    docs: {
      description: {
        component:
          'Token platform stories are rendered from tokenManifest, so token docs, CSS variables, and packaged JSON cannot drift into separate truths.',
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story<TArgs = Record<string, never>> = StoryObj<TArgs>;
type TokenCatalogArgs = {
  category: 'all' | AssistantUiTokenCategory;
};

const publicTokens = tokenManifest.filter((entry) => entry.visibility === 'public' && entry.theme === 'light');
const tokenGroups = groupBy(publicTokens, (entry) => entry.category);
const tokenCategoryOptions = ['all', ...Object.keys(tokenGroups).sort()] as const;
const colorThemeValues = Array.from(new Set(tokenManifest.filter((entry) => entry.theme.startsWith('color:')).map((entry) => entry.theme.slice('color:'.length)))).sort();
const tokenThemeAxes = [
  {
    attribute: 'data-theme',
    id: 'appearance',
    purpose: 'Host preference for light, dark, or system appearance.',
    values: ['light', 'dark', 'system'],
  },
  {
    attribute: 'data-resolved-theme',
    id: 'resolved-appearance',
    purpose: 'Runtime-resolved appearance used when data-theme is system.',
    values: ['light', 'dark'],
  },
  {
    attribute: 'data-color-theme',
    id: 'color-theme',
    purpose: 'Accent palette axis derived from tokenManifest color variants.',
    values: colorThemeValues,
  },
  {
    attribute: 'data-high-contrast-dark',
    id: 'contrast',
    purpose: 'Dark-mode contrast adjustment axis for borders, muted text, and focus rings.',
    values: ['true'],
  },
] as const;
const styleBehaviorAxes = [
  {
    attribute: 'data-motion',
    id: 'motion',
    purpose: 'Host-controlled behavior flag that reduces transitions without becoming a token value.',
    values: ['system', 'reduced'],
  },
  {
    attribute: '@media (forced-colors: active)',
    id: 'forced-colors',
    purpose: 'Browser high-contrast mode contract that preserves focus, border, and foreground legibility.',
    values: ['active'],
  },
] as const;

function TokenStage({ children }: { children: ReactNode }) {
  return (
    <main
      style={{
        display: 'grid',
        gap: 24,
        margin: '0 auto',
        maxWidth: 1200,
        padding: 32,
      }}
    >
      {children}
    </main>
  );
}

function TokenPanel({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section
      style={{
        background: 'var(--aui-color-surface)',
        border: '1px solid var(--aui-color-border)',
        borderRadius: 'var(--aui-radius-sm)',
        color: 'var(--aui-color-ink)',
        padding: 20,
      }}
    >
      <h2 style={{ fontSize: 22, margin: '0 0 12px' }}>{title}</h2>
      {children}
    </section>
  );
}

function TokenSwatch({ value }: { value: string }) {
  const isVisualColor = /^(#|rgb|hsl)/i.test(value);

  return (
    <span
      aria-hidden="true"
      style={{
        background: isVisualColor ? value : 'var(--aui-color-panel-subtle)',
        border: '1px solid var(--aui-color-border)',
        borderRadius: 4,
        display: 'inline-block',
        height: 24,
        verticalAlign: 'middle',
        width: 36,
      }}
    />
  );
}

const cellStyle = {
  borderBottom: '1px solid var(--aui-color-divider-subtle)',
  padding: '10px 8px',
  textAlign: 'left',
  verticalAlign: 'top',
} as const;

const headStyle = {
  ...cellStyle,
  color: 'var(--aui-color-muted-strong)',
  fontSize: 12,
  textTransform: 'uppercase',
} as const;

export const TokenCatalog: Story<TokenCatalogArgs> = {
  argTypes: {
    category: { control: 'select', options: tokenCategoryOptions },
  },
  args: {
    category: 'all',
  },
  render: (args) => {
    const visibleGroups =
      args.category === 'all'
        ? tokenGroups
        : Object.fromEntries(Object.entries(tokenGroups).filter(([category]) => category === args.category));

    return (
    <TokenStage>
      {Object.entries(visibleGroups).map(([category, entries]) => (
        <TokenPanel key={category} title={`${category} tokens`}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
              <thead>
                <tr>
                  <th style={headStyle}>Token</th>
                  <th style={headStyle}>Preview</th>
                  <th style={headStyle}>Role</th>
                  <th style={headStyle}>Usage</th>
                  <th style={headStyle}>CSS</th>
                  <th style={headStyle}>Source</th>
                  <th style={headStyle}>Change</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.name}>
                    <td style={cellStyle}>
                      <code>{entry.name}</code>
                    </td>
                    <td style={cellStyle}>
                      <TokenSwatch value={entry.value} /> <code>{entry.value}</code>
                    </td>
                    <td style={cellStyle}>{entry.role}</td>
                    <td style={cellStyle}>{entry.usage}</td>
                    <td style={cellStyle}>{entry.cssProperties.join(', ')}</td>
                    <td style={cellStyle}>{entry.guidanceSource}</td>
                    <td style={cellStyle}>{entry.changeLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TokenPanel>
      ))}
    </TokenStage>
    );
  },
};

export const ThemeAxes: Story = {
  globals: {
    highContrastDark: true,
    reducedMotion: true,
    theme: 'dark',
  },
  render: () => (
    <TokenStage>
      <TokenPanel title="Theme Axes">
        <p>
          Public theme axes are intentionally small. They scope variables under <code>.aui-root</code> and avoid exposing internal theme
          object paths as host API.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr>
                <th style={headStyle}>Axis</th>
                <th style={headStyle}>Attribute</th>
                <th style={headStyle}>Values</th>
                <th style={headStyle}>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {tokenThemeAxes.map((axis) => (
                <tr key={axis.id}>
                  <td style={cellStyle}>{axis.id}</td>
                  <td style={cellStyle}>
                    <code>{axis.attribute}</code>
                  </td>
                  <td style={cellStyle}>
                    <code>{axis.values.join(' | ')}</code>
                  </td>
                  <td style={cellStyle}>{axis.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TokenPanel>
      <TokenPanel title="Behavior Axes">
        <p>
          Motion and forced-colors behavior are part of the style contract, but they are not token identity axes. They keep component
          interaction accessible without expanding the public token surface.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr>
                <th style={headStyle}>Axis</th>
                <th style={headStyle}>Selector</th>
                <th style={headStyle}>Values</th>
                <th style={headStyle}>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {styleBehaviorAxes.map((axis) => (
                <tr key={axis.id}>
                  <td style={cellStyle}>{axis.id}</td>
                  <td style={cellStyle}>
                    <code>{axis.attribute}</code>
                  </td>
                  <td style={cellStyle}>
                    <code>{axis.values.join(' | ')}</code>
                  </td>
                  <td style={cellStyle}>{axis.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TokenPanel>
    </TokenStage>
  ),
};

export const TokenLifecycle: Story = {
  render: () => (
    <TokenStage>
      <TokenPanel title="Token Lifecycle">
        <p>
          Public semantic tokens are stable API. New public tokens are minor changes, value tuning is patch-level, and removing or
          repurposing a public token is major unless a deprecated token has a documented replacement.
        </p>
        <dl
          style={{
            display: 'grid',
            gap: 12,
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          }}
        >
          <div>
            <dt>Metadata source</dt>
            <dd>
              <code>src/tokens/theme.ts</code>
            </dd>
          </div>
          <div>
            <dt>Public token count</dt>
            <dd>{publicTokens.length}</dd>
          </div>
          <div>
            <dt>Public layers</dt>
            <dd>
              <code>{Array.from(new Set(publicTokens.map((entry) => entry.layer))).join(' | ')}</code>
            </dd>
          </div>
        </dl>
      </TokenPanel>
    </TokenStage>
  ),
};

export const CssEntryContract: Story = {
  render: () => (
    <TokenStage>
      <TokenPanel title="CSS Entry Contract">
        <ul>
          <li>
            <code>@maya/assistant-ui/styles.css</code> is component-scoped under <code>.aui-root</code>.
          </li>
          <li>
            Lightweight component CSS entries such as <code>@maya/assistant-ui/composer.css</code>, <code>@maya/assistant-ui/dialog.css</code>, and{' '}
            <code>@maya/assistant-ui/transcript.css</code> are generated from the same partials for standalone consumers.
          </li>
          <li>
            <code>@maya/assistant-ui/tokens.css</code> contains generated variables only.
          </li>
          <li>
            <code>@maya/assistant-ui/global.css</code> is an app-edge opt-in for the document reset. Font faces ship with
            {' '}
            <code>@maya/assistant-ui/styles.css</code>.
          </li>
        </ul>
      </TokenPanel>
    </TokenStage>
  ),
};

function groupBy<T>(items: T[], keyFor: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((groups, item) => {
    const key = keyFor(item);
    groups[key] ??= [];
    groups[key].push(item);
    return groups;
  }, {});
}
