import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Composer, type ComposerProps } from '../src/composer';
import { Dialog } from '../src/dialog';
import { Menu } from '../src/menu';
import { RouteList } from '../src/route-list';
import { SettingsDialog } from '../src/settings-dialog';
import { Transcript } from '../src/transcript';
import {
  composerProps,
  createSettingsDialogProps,
  dialogProps,
  menuProps,
  projectComposerProps,
  routeListProps,
  settingsDialogProps,
  transcriptProps,
} from './storyData';

const meta = {
  title: 'Assistant UI/Public Components',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ComponentStage({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <main
      style={{
        alignItems: 'stretch',
        display: 'flex',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 32,
      }}
    >
      <div style={{ maxWidth: narrow ? 720 : 1080, width: '100%' }}>{children}</div>
    </main>
  );
}

function ControlledComposer(props: ComposerProps) {
  const [value, setValue] = useState(props.value);

  return <Composer {...props} value={value} onChange={setValue} />;
}

function ControlledSettingsDialog({ section }: { section?: Parameters<typeof createSettingsDialogProps>[0] }) {
  const [activeSection, setActiveSection] = useState(section ?? settingsDialogProps.activeSection);

  return (
    <SettingsDialog
      {...createSettingsDialogProps(activeSection)}
      onSectionChange={setActiveSection}
    />
  );
}

export const ChatComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer {...composerProps} />
    </ComponentStage>
  ),
};

export const ProjectComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer {...projectComposerProps} />
    </ComponentStage>
  ),
};

export const RichTranscript: Story = {
  render: () => (
    <ComponentStage>
      <Transcript {...transcriptProps} />
    </ComponentStage>
  ),
};

export const EmptyTranscript: Story = {
  render: () => (
    <ComponentStage>
      <Transcript messages={[]} readOnly />
    </ComponentStage>
  ),
};

export const ModalDialog: Story = {
  render: () => <Dialog {...dialogProps} />,
};

export const ActionMenu: Story = {
  render: () => (
    <ComponentStage narrow>
      <Menu {...menuProps} />
    </ComponentStage>
  ),
};

export const ConversationRouteList: Story = {
  render: () => (
    <ComponentStage>
      <RouteList {...routeListProps} />
    </ComponentStage>
  ),
};

export const EmptyRouteList: Story = {
  render: () => (
    <ComponentStage>
      <RouteList ariaLabel="Empty routes" emptyLabel="No conversations yet" items={[]} />
    </ComponentStage>
  ),
};

export const SettingsGeneral: Story = {
  render: () => <ControlledSettingsDialog section="general" />,
};

export const SettingsPrivacy: Story = {
  render: () => <ControlledSettingsDialog section="privacy" />,
};

export const SettingsDeveloper: Story = {
  render: () => <ControlledSettingsDialog section="developer" />,
};
