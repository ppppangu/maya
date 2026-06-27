import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import {
  AssistantSharedChatPage as RootAssistantSharedChatPage,
  AssistantWorkspace as RootAssistantWorkspace,
  AuthEntry as RootAuthEntry,
} from '@maya/assistant-ui';
import { AuthEntry, type AuthEntryProps } from '@maya/assistant-ui/auth';
import {
  workspaceCustomizeViewFromPath,
  workspaceCustomizeViews,
  workspaceHrefForCustomizeView,
  workspaceHrefForRoute,
  workspaceLabelForCustomizeView,
  workspaceLabelForRoute,
  workspacePrimaryRoutes,
  workspaceProductRoutes,
  workspaceRouteEnabledByCapabilities,
  workspaceRouteMeta,
  workspaceRoutesForSidebarSection,
  workspaceSettingsPathForSection,
  workspaceSettingsRouteFromLocation,
  workspaceSettingsSectionRoutes,
  type WorkspaceRouteCapabilities,
  type WorkspaceSidebarSection,
} from '@maya/assistant-ui/routes';
import { AssistantSharedChatPage, type AssistantSharedChatPageProps } from '@maya/assistant-ui/share';
import {
  authEntryProps,
  createWorkspaceProps,
  errorSharedChatPageProps,
  loadingSharedChatPageProps,
  revokedSharedChatPageProps,
  sharedChatPageProps,
} from './storyData';
import { canonicalAssistantUiDocsPath, publicStoryCoverage, scenarioGroups, storybookDocumentationPrinciples } from './storyMetadata';

const meta = {
  title: 'Assistant UI/Product Docs',
  tags: ['autodocs', 'docs'],
  parameters: {
    docs: {
      description: {
        component: `Product documentation stories map package exports to states, host responsibilities, and verification gates. Long-form install and API prose stays in ${canonicalAssistantUiDocsPath}.`,
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story<TArgs = Record<string, never>> = StoryObj<TArgs>;
type AuthEntryStoryArgs = Pick<AuthEntryProps, 'email'>;
type RoutesContractArgs = {
  capabilityPreset: 'all-on' | 'all-off';
};
type SharedChatStoryArgs = {
  readOnlyTitle: NonNullable<AssistantSharedChatPageProps['sharedChat']>['title'];
};

function DocsStage({ children }: { children: ReactNode }) {
  return (
    <main
      style={{
        display: 'grid',
        gap: 24,
        margin: '0 auto',
        maxWidth: 1180,
        padding: 32,
      }}
    >
      {children}
    </main>
  );
}

function DocPanel({ children, title }: { children: ReactNode; title: string }) {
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

function CompactTable({ children }: { children: ReactNode }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>{children}</table>
    </div>
  );
}

function InlineList({ items }: { items: readonly string[] }) {
  return <span>{items.map((item) => item.trim()).filter(Boolean).join('; ')}</span>;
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

const disabledCapabilities = {
  artifacts: false,
  code: false,
  design: false,
} satisfies WorkspaceRouteCapabilities;
const enabledCapabilities = {
  artifacts: true,
  code: true,
  design: true,
} satisfies WorkspaceRouteCapabilities;
const sidebarSections = ['primary', 'product'] satisfies WorkspaceSidebarSection[];
const authEntryArgTypes = {
  email: { control: 'text' },
} as const;
const sharedChatArgTypes = {
  readOnlyTitle: { control: 'text' },
} as const;
const routeContractArgTypes = {
  capabilityPreset: { control: 'radio', options: ['all-on', 'all-off'] },
} as const;

export const PackageContract: Story = {
  render: () => (
    <DocsStage>
      <DocPanel title="Package Contract">
        <p>
          The package ABI is the exact export map plus the public entry files. The canonical long-form consumption guide is{' '}
          <code>{canonicalAssistantUiDocsPath}</code>; Storybook documents component states and interaction contracts.
        </p>
        <ul>
          {storybookDocumentationPrinciples.map((principle) => (
            <li key={principle}>{principle}</li>
          ))}
        </ul>
      </DocPanel>

      <DocPanel title="Public Component Contracts">
        <CompactTable>
          <thead>
            <tr>
              <th style={headStyle}>Specifier</th>
              <th style={headStyle}>Kind</th>
              <th style={headStyle}>Lifecycle</th>
              <th style={headStyle}>Anatomy</th>
              <th style={headStyle}>A11y / Focus Contract</th>
              <th style={headStyle}>Controlled Boundary</th>
              <th style={headStyle}>Avoid</th>
              <th style={headStyle}>Gates</th>
            </tr>
          </thead>
          <tbody>
            {publicStoryCoverage.map((entry) => (
              <tr key={entry.specifier}>
                <td style={cellStyle}>
                  <code>{entry.specifier}</code>
                </td>
                <td style={cellStyle}>{entry.kind}</td>
                <td style={cellStyle}>
                  {entry.status} / {entry.releaseImpact} since {entry.introducedIn}
                </td>
                <td style={cellStyle}>
                  <InlineList items={entry.anatomy} />
                </td>
                <td style={cellStyle}>
                  <InlineList items={[...entry.accessibilityContract, ...entry.keyboardFocusContract]} />
                </td>
                <td style={cellStyle}>
                  <InlineList items={entry.controlledBoundary} />
                </td>
                <td style={cellStyle}>
                  <InlineList items={entry.whenNotToUse} />
                </td>
                <td style={cellStyle}>{entry.gates.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </CompactTable>
      </DocPanel>
    </DocsStage>
  ),
};

export const ComponentStateMatrix: Story = {
  render: () => (
    <DocsStage>
      {scenarioGroups.map((group) => (
        <DocPanel key={group.id} title={group.title}>
          <p>{group.purpose}</p>
          <p>
            Stories: <code>{group.stories.join(', ')}</code>
          </p>
          <p>
            Gates: <code>{group.gates.join(', ')}</code>
          </p>
        </DocPanel>
      ))}
    </DocsStage>
  ),
};

export const RootEntryDogfood: Story = {
  render: () => (
    <DocsStage>
      <DocPanel title="Root Entry Dogfood">
        <p>
          The root entry exposes only stable public exports. These examples intentionally import from <code>@maya/assistant-ui</code>.
        </p>
        <div style={{ display: 'grid', gap: 18 }}>
          <div style={{ margin: '0 auto', maxWidth: 390, width: '100%' }}>
          <RootAuthEntry {...authEntryProps} />
          </div>
          <div style={{ border: '1px solid var(--aui-color-border)', borderRadius: 'var(--aui-radius-sm)', minHeight: 420, overflow: 'hidden' }}>
            <RootAssistantSharedChatPage {...sharedChatPageProps} />
          </div>
          <div
            style={{
              border: '1px solid var(--aui-color-border)',
              borderRadius: 'var(--aui-radius-sm)',
              height: 560,
              overflow: 'hidden',
            }}
          >
            <RootAssistantWorkspace {...createWorkspaceProps()} />
          </div>
        </div>
      </DocPanel>
    </DocsStage>
  ),
};

export const RoutesContract: Story<RoutesContractArgs> = {
  argTypes: routeContractArgTypes,
  args: {
    capabilityPreset: 'all-off',
  },
  render: (args) => {
    const capabilities = args.capabilityPreset === 'all-off' ? disabledCapabilities : enabledCapabilities;

    return (
    <DocsStage>
      <DocPanel title="Routes Contract">
        <p>Route helpers are pure UI utilities. Hosts use them for labels and hrefs without reaching into private route tables.</p>
        <CompactTable>
          <thead>
            <tr>
              <th style={headStyle}>Route</th>
              <th style={headStyle}>Label</th>
              <th style={headStyle}>Href</th>
              <th style={headStyle}>Section</th>
              <th style={headStyle}>Capability</th>
              <th style={headStyle}>Enabled With Capabilities Off</th>
            </tr>
          </thead>
          <tbody>
            {[...workspacePrimaryRoutes, ...workspaceProductRoutes].map((route) => (
              <tr key={route}>
                <td style={cellStyle}>
                  <code>{route}</code>
                </td>
                <td style={cellStyle}>{workspaceLabelForRoute(route)}</td>
                <td style={cellStyle}>
                  <code>{workspaceHrefForRoute(route)}</code>
                </td>
                <td style={cellStyle}>{workspaceRouteMeta[route].sidebarSection}</td>
                <td style={cellStyle}>{workspaceRouteMeta[route].requiredCapability ?? 'none'}</td>
                <td style={cellStyle}>{workspaceRouteEnabledByCapabilities(route, capabilities) ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </CompactTable>
      </DocPanel>

      <DocPanel title="Settings Routes">
        <CompactTable>
          <thead>
            <tr>
              <th style={headStyle}>Section</th>
              <th style={headStyle}>Path</th>
              <th style={headStyle}>Parsed From Path</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(workspaceSettingsSectionRoutes).map((section) => {
              const path = workspaceSettingsPathForSection(section as keyof typeof workspaceSettingsSectionRoutes);
              return (
                <tr key={section}>
                  <td style={cellStyle}>{section}</td>
                  <td style={cellStyle}>
                    <code>{path}</code>
                  </td>
                  <td style={cellStyle}>
                    <code>{workspaceSettingsRouteFromLocation(path.split('#')[0] ?? '/new', `#${path.split('#')[1]}`)}</code>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </CompactTable>
      </DocPanel>

      <DocPanel title="Customize Views And Sidebar Sections">
        <CompactTable>
          <thead>
            <tr>
              <th style={headStyle}>Kind</th>
              <th style={headStyle}>Value</th>
              <th style={headStyle}>Label / Routes</th>
              <th style={headStyle}>Href / Parse</th>
            </tr>
          </thead>
          <tbody>
            {workspaceCustomizeViews.map((view) => (
              <tr key={view}>
                <td style={cellStyle}>customize view</td>
                <td style={cellStyle}>{view}</td>
                <td style={cellStyle}>{workspaceLabelForCustomizeView(view)}</td>
                <td style={cellStyle}>
                  <code>{workspaceHrefForCustomizeView(view)}</code> {'->'} <code>{workspaceCustomizeViewFromPath(workspaceHrefForCustomizeView(view))}</code>
                </td>
              </tr>
            ))}
            {sidebarSections.map((section) => (
              <tr key={section}>
                <td style={cellStyle}>sidebar section</td>
                <td style={cellStyle}>{section}</td>
                <td style={cellStyle}>{workspaceRoutesForSidebarSection(section).join(', ')}</td>
                <td style={cellStyle}>derived from route metadata</td>
              </tr>
            ))}
          </tbody>
        </CompactTable>
      </DocPanel>
    </DocsStage>
    );
  },
};

export const AuthEntryContract: Story = {
  render: () => <AuthEntry {...authEntryProps} />,
};

export const AuthEntryDefault: Story<AuthEntryStoryArgs> = {
  argTypes: authEntryArgTypes,
  args: {
    email: authEntryProps.email,
  },
  render: (args) => <AuthEntry {...authEntryProps} {...args} />,
};

export const AuthEntryEmptyEmail: Story = {
  render: () => <AuthEntry {...authEntryProps} email="" />,
};

export const AuthEntryLongEmail: Story = {
  render: () => <AuthEntry {...authEntryProps} email="maya.release-candidate.with-a-very-long-address@example.test" />,
};

export const AuthEntryMobile: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
  render: () => (
    <div style={{ margin: '0 auto', maxWidth: 390 }}>
      <AuthEntry {...authEntryProps} />
    </div>
  ),
};

export const SharedChatContract: Story = {
  render: () => <AssistantSharedChatPage {...sharedChatPageProps} />,
};

export const SharedChatDefault: Story<SharedChatStoryArgs> = {
  argTypes: sharedChatArgTypes,
  args: {
    readOnlyTitle: sharedChatPageProps.sharedChat?.title ?? 'Component-library release audit',
  },
  render: (args) => (
    <AssistantSharedChatPage
      {...sharedChatPageProps}
      sharedChat={{
        ...sharedChatPageProps.sharedChat!,
        title: args.readOnlyTitle,
      }}
    />
  ),
};

export const SharedChatLoading: Story = {
  render: () => <AssistantSharedChatPage {...loadingSharedChatPageProps} />,
};

export const SharedChatError: Story = {
  render: () => <AssistantSharedChatPage {...errorSharedChatPageProps} />,
};

export const SharedChatRevoked: Story = {
  render: () => <AssistantSharedChatPage {...revokedSharedChatPageProps} />,
};

export const SharedChatEmpty: Story = {
  render: () => <AssistantSharedChatPage {...sharedChatPageProps} messages={[]} />,
};

export const PackageMetadataContract: Story = {
  render: () => (
    <DocsStage>
      <DocPanel title="Package Metadata">
        <p>
          <code>@maya/assistant-ui/package.json</code> is exported for tooling. Components and CSS should be imported from exact public
          subentries instead.
        </p>
      </DocPanel>
    </DocsStage>
  ),
};
