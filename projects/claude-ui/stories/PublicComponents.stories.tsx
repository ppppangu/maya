import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useRef, useState } from 'react';
import { Composer, type ComposerProps } from '@maya/assistant-ui/composer';
import { Dialog, type DialogProps } from '@maya/assistant-ui/dialog';
import { Menu, type MenuProps } from '@maya/assistant-ui/menu';
import { RouteList, type RouteListProps } from '@maya/assistant-ui/route-list';
import { SettingsDialog } from '@maya/assistant-ui/settings-dialog';
import { Transcript } from '@maya/assistant-ui/transcript';
import {
  composerProps,
  createSettingsDialogProps,
  dialogProps,
  longRouteItems,
  menuProps,
  projectComposerProps,
  routeListProps,
  settingsDialogProps,
  transcriptProps,
} from './storyData';

const meta = {
  title: 'Assistant UI/Public Components',
  tags: ['autodocs', 'docs'],
  parameters: {
    docs: {
      description: {
        component:
          'Standalone public components are documented as product states. Hosts own data, persistence, and effects; package components own rendering, keyboard behavior, and scoped styling.',
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story<TArgs = Record<string, never>> = StoryObj<TArgs>;
type ComposerStoryArgs = Partial<Pick<ComposerProps, 'disabled' | 'placeholder' | 'submitMode' | 'value' | 'variant'>>;
type DialogStoryArgs = Partial<Pick<DialogProps, 'role' | 'title'>>;
type MenuStoryArgs = Partial<Pick<MenuProps, 'ariaLabel' | 'initialFocus' | 'role'>>;
type RouteListStoryArgs = Partial<Pick<RouteListProps, 'emptyLabel' | 'initialVisibleItemCount' | 'visibleItemIncrement'>>;
type SettingsDialogStoryArgs = { section: Parameters<typeof createSettingsDialogProps>[0] };

const composerArgTypes = {
  disabled: { control: 'boolean' },
  placeholder: { control: 'text' },
  submitMode: { control: 'radio', options: ['enter', 'mod-enter'] },
  value: { control: 'text' },
  variant: { control: 'radio', options: ['chat', 'project'] },
} as const;
const dialogArgTypes = {
  role: { control: 'radio', options: ['dialog', 'alertdialog'] },
  title: { control: 'text' },
} as const;
const menuArgTypes = {
  ariaLabel: { control: 'text' },
  initialFocus: { control: 'boolean' },
  role: { control: 'radio', options: ['group', 'menu'] },
} as const;
const routeListArgTypes = {
  emptyLabel: { control: 'text' },
  initialVisibleItemCount: { control: { min: 1, type: 'number' } },
  visibleItemIncrement: { control: { min: 1, type: 'number' } },
} as const;
const settingsSectionOptions = [
  'general',
  'account',
  'privacy',
  'developer',
  'billing',
  'capabilities',
  'usage',
  'skills',
  'connectors',
  'plugins',
  'experience',
] as const;
const settingsDialogArgTypes = {
  section: { control: 'select', options: settingsSectionOptions },
} as const;
const dialogKeyboardTriggerLabel = 'Open review dialog example';
const menuKeyboardTriggerLabel = 'Open action menu example';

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

function DialogInteractionHarness() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <ComponentStage narrow>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        {dialogKeyboardTriggerLabel}
      </button>
      {open ? (
        <Dialog
          {...dialogProps}
          footer={
            <>
              <button type="button" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="button">Confirm</button>
            </>
          }
          onClose={() => setOpen(false)}
          title="Keyboard dialog"
        >
          <p id="story-dialog-description">Escape closes the dialog and restores focus to the trigger.</p>
        </Dialog>
      ) : null}
    </ComponentStage>
  );
}

function MenuInteractionHarness() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <ComponentStage narrow>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        {menuKeyboardTriggerLabel}
      </button>
      {open ? (
        <Menu ariaLabel="Keyboard action menu" initialFocus onEscape={() => setOpen(false)} restoreFocusRef={triggerRef} role="menu">
          <button role="menuitem" type="button">
            Rename
          </button>
          <button role="menuitem" type="button">
            Share
          </button>
          <button role="menuitem" type="button">
            Archive
          </button>
        </Menu>
      ) : null}
    </ComponentStage>
  );
}

export const ChatComposer: Story<ComposerStoryArgs> = {
  argTypes: composerArgTypes,
  args: {
    disabled: composerProps.disabled,
    placeholder: composerProps.placeholder,
    submitMode: composerProps.submitMode,
    value: composerProps.value,
    variant: composerProps.variant,
  },
  parameters: {
    docs: {
      description: {
        story: 'Default standalone composer with controlled draft state and host-owned submit callback.',
      },
    },
  },
  render: (args: ComposerStoryArgs) => (
    <ComponentStage narrow>
      <ControlledComposer {...composerProps} {...args} />
    </ComponentStage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByLabelText('Write your prompt to Claude');
    await expect(textarea).toBeVisible();
    await userEvent.clear(textarea);
    await userEvent.type(textarea, 'Ship the public component docs');
    await expect(textarea).toHaveValue('Ship the public component docs');
  },
};

export const ProjectComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer {...projectComposerProps} />
    </ComponentStage>
  ),
};

export const DisabledComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer {...composerProps} disabled statusSlot={<p>Model selection is required before sending.</p>} value="" />
    </ComponentStage>
  ),
};

export const SendingComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer {...composerProps} disabled statusSlot={<p aria-live="polite">Sending message...</p>} />
    </ComponentStage>
  ),
};

export const UploadingComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer
        {...composerProps}
        attachmentsSlot={
          <div aria-label="Attachment upload progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={62} style={{ padding: '0 12px 12px' }}>
            release-gate.txt uploading, 62%
          </div>
        }
        statusSlot={<p aria-live="polite">Uploading attachment...</p>}
      />
    </ComponentStage>
  ),
};

export const UploadErrorComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer
        {...composerProps}
        attachmentsSlot={
          <div role="status" style={{ padding: '0 12px 12px' }}>
            release-gate.txt failed to upload. Retry or remove the file before sending.
          </div>
        }
        statusSlot={<p role="alert">Attachment upload failed.</p>}
      />
    </ComponentStage>
  ),
};

export const LongDraftComposer: Story = {
  render: () => (
    <ComponentStage narrow>
      <ControlledComposer
        {...composerProps}
        value="Draft a migration note that explains grouped controllers, package CSS imports, token theming, consumer smoke tests, and keyboard contracts for teams adopting the component library."
      />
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

export const EmptyStandaloneTranscript: Story = {
  render: () => (
    <ComponentStage>
      <Transcript messages={[]} readOnly />
    </ComponentStage>
  ),
};

export const ModalDialog: Story<DialogStoryArgs> = {
  argTypes: dialogArgTypes,
  args: {
    role: dialogProps.role ?? 'dialog',
    title: dialogProps.title,
  },
  parameters: {
    docs: {
      description: {
        story: 'Dialog primitive owns modal semantics, focus trap, Escape close, and focus restore.',
      },
    },
  },
  render: (args: DialogStoryArgs) => <Dialog {...dialogProps} {...args} />,
};

export const DialogKeyboardInteractions: Story = {
  render: () => <DialogInteractionHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: dialogKeyboardTriggerLabel });
    await userEvent.click(trigger);
    const dialog = await canvas.findByRole('dialog', { name: 'Keyboard dialog' });
    await expect(dialog).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Keyboard dialog' })).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const DestructiveDialog: Story = {
  render: () => (
    <Dialog
      {...dialogProps}
      role="alertdialog"
      title="Revoke shared chat?"
      footer={
        <>
          <button type="button">Cancel</button>
          <button type="button">Revoke link</button>
        </>
      }
    >
      <p>The public link stops working immediately. Existing viewers will see the revoked state.</p>
    </Dialog>
  ),
};

export const LongContentDialog: Story = {
  render: () => (
    <Dialog {...dialogProps} title="Review package boundary">
      <p>
        This dialog keeps long explanatory content inside the modal surface without losing focus behavior. It is useful for settings
        confirmation flows, release gates, and host-owned recovery prompts.
      </p>
      <p>
        Public package docs should describe ownership boundaries while Storybook shows the visible interaction states that consumers need
        to understand.
      </p>
    </Dialog>
  ),
};

export const ActionMenu: Story<MenuStoryArgs> = {
  argTypes: menuArgTypes,
  args: {
    ariaLabel: menuProps.ariaLabel,
    initialFocus: menuProps.initialFocus,
    role: menuProps.role,
  },
  parameters: {
    docs: {
      description: {
        story: 'Menu primitive supports menu/listbox/group roles with host-supplied labels and disabled truth.',
      },
    },
  },
  render: (args: MenuStoryArgs) => (
    <ComponentStage narrow>
      <Menu {...menuProps} {...args} />
    </ComponentStage>
  ),
};

export const MenuKeyboardInteractions: Story = {
  render: () => <MenuInteractionHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: menuKeyboardTriggerLabel });
    await userEvent.click(trigger);
    const rename = await canvas.findByRole('menuitem', { name: 'Rename' });
    const share = canvas.getByRole('menuitem', { name: 'Share' });
    await waitFor(() => expect(rename).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(share).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu', { name: 'Keyboard action menu' })).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const DisabledActionMenu: Story = {
  render: () => (
    <ComponentStage narrow>
      <Menu {...menuProps}>
        <button role="menuitem" type="button">
          Rename
        </button>
        <button aria-disabled="true" disabled role="menuitem" type="button">
          Move unavailable
        </button>
        <button role="menuitem" type="button">
          Archive
        </button>
      </Menu>
    </ComponentStage>
  ),
};

export const DenseActionMenu: Story = {
  render: () => (
    <ComponentStage narrow>
      <Menu {...menuProps}>
        {['Open', 'Pin', 'Rename', 'Move', 'Share', 'Archive', 'Delete'].map((label) => (
          <button key={label} role="menuitem" type="button">
            {label}
          </button>
        ))}
      </Menu>
    </ComponentStage>
  ),
};

export const ConversationRouteList: Story<RouteListStoryArgs> = {
  argTypes: routeListArgTypes,
  args: {
    emptyLabel: routeListProps.emptyLabel,
    initialVisibleItemCount: routeListProps.initialVisibleItemCount ?? 18,
    visibleItemIncrement: routeListProps.visibleItemIncrement ?? 18,
  },
  render: (args: RouteListStoryArgs) => (
    <ComponentStage>
      <RouteList {...routeListProps} {...args} />
    </ComponentStage>
  ),
};

export const EmptyRouteList: Story = {
  render: () => (
    <ComponentStage>
      <RouteList
        ariaLabel="Empty routes"
        emptyLabel="No conversations yet. Start a new assistant thread or connect a project to populate this route list."
        items={[]}
      />
    </ComponentStage>
  ),
};

export const LongRouteList: Story = {
  render: () => (
    <ComponentStage>
      <RouteList {...routeListProps} initialVisibleItemCount={12} items={longRouteItems} visibleItemIncrement={18} />
    </ComponentStage>
  ),
};

export const SettingsGeneral: Story<SettingsDialogStoryArgs> = {
  argTypes: settingsDialogArgTypes,
  args: {
    section: 'general',
  },
  render: (args: SettingsDialogStoryArgs) => <ControlledSettingsDialog section={args.section} />,
};

export const SettingsAccount: Story = {
  render: () => <ControlledSettingsDialog section="account" />,
};

export const SettingsPrivacy: Story = {
  render: () => <ControlledSettingsDialog section="privacy" />,
};

export const SettingsDeveloper: Story = {
  render: () => <ControlledSettingsDialog section="developer" />,
};

export const SettingsBilling: Story = {
  render: () => <ControlledSettingsDialog section="billing" />,
};

export const SettingsCapabilities: Story = {
  render: () => <ControlledSettingsDialog section="capabilities" />,
};

export const SettingsUsage: Story = {
  render: () => <ControlledSettingsDialog section="usage" />,
};

export const SettingsSkills: Story = {
  render: () => <ControlledSettingsDialog section="skills" />,
};

export const SettingsConnectors: Story = {
  render: () => <ControlledSettingsDialog section="connectors" />,
};

export const SettingsPlugins: Story = {
  render: () => <ControlledSettingsDialog section="plugins" />,
};

export const SettingsExperience: Story = {
  render: () => <ControlledSettingsDialog section="experience" />,
};

export const SettingsActionReceipt: Story = {
  render: () => <ControlledSettingsDialog section="account" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /delete account/i }));
    await expect(await canvas.findByRole('status', { name: /action needs confirmation result/i })).toBeVisible();
  },
};
