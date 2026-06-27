export type WorkspaceRuntimeStreamEvent<TMetadata> =
  | { type: 'delta'; text: string; metadata?: TMetadata }
  | { type: 'metadata'; metadata: TMetadata }
  | { type: 'message_stop'; metadata?: TMetadata }
  | {
      type: 'error';
      error?: string;
      code?: string;
      retryAfterMs?: number;
      recoverable?: boolean;
      metadata?: TMetadata;
    }
  | { type: 'incomplete'; fallbackContent: string };

export type WorkspaceRuntimeStreamMessage = {
  content: string;
  status?: string;
  errorCode?: string;
  retryAfterMs?: number;
  recoverable?: boolean;
};

export type WorkspaceRuntimeStreamReducerOptions<TMessage, TMetadata> = {
  mergeMetadata?: (message: TMessage, metadata: TMetadata) => TMessage;
};

export function reduceWorkspaceStreamMessage<
  TMessage extends WorkspaceRuntimeStreamMessage,
  TMetadata,
>(
  message: TMessage,
  event: WorkspaceRuntimeStreamEvent<TMetadata>,
  options: WorkspaceRuntimeStreamReducerOptions<TMessage, TMetadata> = {},
): TMessage {
  if (event.type === 'delta') {
    const merged = mergeStreamMetadata(message, event.metadata, options);
    return {
      ...merged,
      content: `${merged.content}${event.text}`,
      status: 'streaming',
    };
  }

  if (event.type === 'metadata') {
    return mergeStreamMetadata(message, event.metadata, options);
  }

  if (event.type === 'message_stop') {
    return {
      ...mergeStreamMetadata(message, event.metadata, options),
      status: 'complete',
    };
  }

  if (event.type === 'error') {
    return {
      ...mergeStreamMetadata(message, event.metadata, options),
      content: event.error ?? 'Backend stream failed.',
      status: 'error',
      errorCode: event.code,
      retryAfterMs: event.retryAfterMs,
      recoverable: event.recoverable,
    };
  }

  return message.status === 'streaming'
    ? {
        ...message,
        content: message.content || event.fallbackContent,
        status: 'error',
        errorCode: 'backendError',
        recoverable: true,
      }
    : message;
}

function mergeStreamMetadata<TMessage, TMetadata>(
  message: TMessage,
  metadata: TMetadata | undefined,
  options: WorkspaceRuntimeStreamReducerOptions<TMessage, TMetadata>,
) {
  return metadata === undefined || !options.mergeMetadata ? message : options.mergeMetadata(message, metadata);
}
