import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, within } from 'storybook/test';
import { Transcript, type TranscriptProps } from '@maya/assistant-ui/transcript';
import { baseMessages, messageStateMessages, transcriptArtifacts, transcriptProps } from './storyData';

const meta = {
  title: 'Assistant UI/Message States',
  tags: ['autodocs', 'docs', 'visual-critical', 'render-critical'],
  parameters: {
    docs: {
      description: {
        component:
          'Transcript stories document AI-visible states: artifacts, citations, streaming tools, recoverable errors, limits, read-only sharing, and long-history durability.',
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;

type Story<TArgs = Record<string, never>> = StoryObj<TArgs>;
type TranscriptMessage = TranscriptProps['messages'][number];
type TranscriptStoryArgs = {
  readOnly: boolean;
  showArtifacts: boolean;
};

const transcriptArgTypes = {
  readOnly: { control: 'boolean' },
  showArtifacts: { control: 'boolean' },
} as const;

function TranscriptStage({ children }: { children: ReactNode }) {
  return (
    <main
      style={{
        display: 'grid',
        minHeight: '100vh',
        padding: 32,
        placeItems: 'start center',
      }}
    >
      <div style={{ maxWidth: 1080, width: '100%' }}>{children}</div>
    </main>
  );
}

const streamingMessages: TranscriptMessage[] = [
  ...baseMessages.slice(0, 1),
  {
    id: 'streaming-only',
    role: 'assistant',
    status: 'streaming',
    content: 'Reviewing public component stories and workspace fixtures',
    streamTools: [
      {
        id: 'tool-storybook',
        name: 'storybook-build',
        status: 'running',
        input: { configDir: '.storybook' },
      },
    ],
  },
];

const errorMessages: TranscriptMessage[] = [
  baseMessages[0],
  {
    id: 'error-only',
    role: 'assistant',
    status: 'error',
    content: 'Storybook could not render the settings dialog.',
    errorCode: 'backendError',
    recoverable: true,
    retryAfterMs: 2000,
  },
];

const longMessages: TranscriptMessage[] = Array.from({ length: 80 }, (_, index) => ({
  id: `long-message-${index + 1}`,
  role: index % 2 === 0 ? 'user' : 'assistant',
  status: 'complete',
  content:
    index % 2 === 0
      ? `Audit item ${index + 1}: verify component owner boundaries.`
    : `Result ${index + 1}: owner boundary holds and no duplicate implementation was introduced.`,
}));

export const EmptyTranscript: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript messages={[]} readOnly />
    </TranscriptStage>
  ),
};

export const CompleteWithArtifacts: Story<TranscriptStoryArgs> = {
  argTypes: transcriptArgTypes,
  args: {
    readOnly: false,
    showArtifacts: true,
  },
  render: (args) => (
    <TranscriptStage>
      <Transcript
        {...transcriptProps}
        artifacts={args.showArtifacts ? transcriptArtifacts : []}
        messages={baseMessages}
        readOnly={args.readOnly}
      />
    </TranscriptStage>
  ),
};

export const StreamingWithToolActivity: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript {...transcriptProps} messages={streamingMessages} artifacts={[]} />
    </TranscriptStage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/reviewing public component stories/i)).toBeVisible();
    await expect(canvas.getByText(/storybook build/i)).toBeVisible();
  },
};

export const ProtocolRichResponse: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript {...transcriptProps} messages={messageStateMessages} artifacts={transcriptArtifacts} />
    </TranscriptStage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Files')).toBeVisible();
    await expect(canvas.getByText(/versions/i)).toBeVisible();
  },
};

export const ErrorAndRetry: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript {...transcriptProps} messages={errorMessages} artifacts={[]} />
    </TranscriptStage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/backendError/i)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Retry' })).toBeVisible();
  },
};

export const ReadOnlySharedTranscript: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript {...transcriptProps} messages={baseMessages} readOnly />
    </TranscriptStage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Conversation')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Scroll to bottom' })).not.toBeInTheDocument();
  },
};

export const LongTranscript: Story = {
  render: () => (
    <TranscriptStage>
      <Transcript {...transcriptProps} messages={longMessages} artifacts={[]} />
    </TranscriptStage>
  ),
};
