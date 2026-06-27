import type { ChatMockStreamScenario, ChatRequest, ChatResponseChunk, ProjectContext, ProviderConfig } from './protocol.js';
import { resolveProviderModel } from './modelRegistry.js';

interface ProviderChatRequest extends ChatRequest {
  projectContext?: ProjectContext;
}

interface ProviderStreamOptions {
  signal?: AbortSignal;
}

interface BudgetedProjectContext {
  prompt: string;
  summary: {
    totalSources: number;
    includedSources: number;
    omittedSources: number;
    truncatedSources: number;
    usedChars: number;
    maxChars: number;
    maxSourceChars: number;
    maxSources: number;
  };
}

export async function* streamAssistantResponse(
  request: ProviderChatRequest,
  config: ProviderConfig,
  options: ProviderStreamOptions = {},
): AsyncIterable<ChatResponseChunk> {
  const conversationId = request.conversationId ?? `conversation-${Date.now().toString(36)}`;
  if (options.signal?.aborted) return;

  if (!request.request?.parentMessageId) {
    yield {
      type: 'conversation_ready',
      conversationId,
      requestId: request.request?.id,
    };
  }

  yield {
    type: 'message_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    model: request.model,
    createdAt: new Date().toISOString(),
    message: officialAssistantMessage(request),
  };

  let textBlockIndex = 0;
  if (shouldEmitProjectKnowledgeSearch(request)) {
    if (options.signal?.aborted) return;
    yield* streamProjectKnowledgeSearch(request, conversationId);
    textBlockIndex = 2;
  }

  if (shouldUseMockProvider(config)) {
    if (options.signal?.aborted) return;
    yield* streamMockAssistantResponse(request, config.mockStreamScenario, conversationId, textBlockIndex);
    return;
  }

  if (config.siliconFlowApiKey) {
    yield* streamSiliconFlow(request, config, conversationId, textBlockIndex, options);
    return;
  }

  yield {
    type: 'error',
    conversationId,
    requestId: request.request?.id,
    error: 'Provider credentials are not configured.',
    code: 'provider_error',
    recoverable: true,
  };
}

function shouldUseMockProvider(config: ProviderConfig) {
  if (config.providerMode === 'mock') return true;
  if (config.providerMode === 'external') return false;
  return !config.siliconFlowApiKey;
}

function shouldEmitProjectKnowledgeSearch(request: ProviderChatRequest) {
  return Boolean(request.projectId && request.projectContext?.knowledge.length);
}

function officialAssistantMessage(request: ProviderChatRequest): NonNullable<ChatResponseChunk['message']> {
  const messageId = request.request?.assistantMessageId ?? `msg_${Date.now().toString(36)}`;
  const requestId = request.request?.id;
  return {
    type: 'message',
    id: messageId,
    uuid: messageId,
    role: 'assistant',
    model: request.model,
    content: [],
    stop_reason: null,
    stop_sequence: null,
    stop_details: null,
    parent_uuid: request.request?.parentMessageId ?? requestId ?? null,
    trace_id: requestId,
    request_id: requestId,
  };
}

async function* streamProjectKnowledgeSearch(
  request: ProviderChatRequest,
  conversationId: string,
): AsyncIterable<ChatResponseChunk> {
  const toolId = `toolu_${request.request?.id ?? conversationId}`;
  const query = request.prompt;
  const resultContent = projectKnowledgeToolResult(request.projectContext);

  yield {
    type: 'content_block_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: 0,
    contentBlockIndex: 0,
    content_block: {
      start_timestamp: new Date().toISOString(),
      stop_timestamp: null,
      type: 'tool_use',
      id: toolId,
      name: 'project_knowledge_search',
      input: {},
    },
    tool_use: {
      id: toolId,
      name: 'project_knowledge_search',
      type: 'project_knowledge_search',
      input: { query },
      status: 'running',
    },
  };

  yield {
    type: 'content_block_delta',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: 0,
    contentBlockIndex: 0,
    delta: {
      type: 'input_json_delta',
      partial_json: JSON.stringify({ query }),
    },
  };

  yield {
    type: 'content_block_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: 0,
    contentBlockIndex: 0,
    stop_timestamp: new Date().toISOString(),
  };

  yield {
    type: 'content_block_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: 1,
    contentBlockIndex: 1,
    content_block: {
      start_timestamp: new Date().toISOString(),
      stop_timestamp: null,
      type: 'tool_result',
      tool_use_id: toolId,
      name: 'project_knowledge_search',
      content: resultContent,
    },
    tool_use: {
      id: toolId,
      name: 'project_knowledge_search',
      type: 'project_knowledge_search',
      input: { query },
      status: 'complete',
    },
  };

  yield {
    type: 'content_block_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: 1,
    contentBlockIndex: 1,
    stop_timestamp: new Date().toISOString(),
  };
}

function projectKnowledgeToolResult(context: ProjectContext | undefined) {
  return (context?.knowledge ?? []).slice(0, 5).map((item) => ({
    file_name: item.title,
    source_type: item.sourceType,
    preview: item.preview ?? item.contentText?.slice(0, 240) ?? '',
    content_digest: item.contentDigest,
  }));
}

async function* streamMockWebSearch(
  request: ProviderChatRequest,
  conversationId: string,
  startIndex: number,
): AsyncIterable<ChatResponseChunk> {
  const toolId = `toolu_${request.request?.id ?? conversationId}`;
  const query = 'controlled protocol capture query';
  const result = {
    query,
    results: [
      {
        title: 'Controlled search result',
        url: 'https://example.invalid/search-result',
      },
    ],
  };

  yield {
    type: 'content_block_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: startIndex,
    contentBlockIndex: startIndex,
    content_block: {
      start_timestamp: new Date().toISOString(),
      stop_timestamp: null,
      flags: null,
      type: 'tool_use',
      id: toolId,
      name: 'web_search',
      input: {},
      display_content: null,
      approval_options: null,
      message: null,
    },
    tool_use: {
      id: toolId,
      name: 'web_search',
      type: 'web_search',
      input: { query },
      status: 'running',
    },
    metadata: { scenario: 'web_search_tool' },
  };

  for (const partial_json of ['{"query":', JSON.stringify(query), '}']) {
    yield {
      type: 'content_block_delta',
      conversationId,
      requestId: request.request?.id,
      messageId: request.request?.assistantMessageId,
      index: startIndex,
      contentBlockIndex: startIndex,
      delta: {
        type: 'input_json_delta',
        partial_json,
      },
      metadata: { scenario: 'web_search_tool' },
    };
  }

  yield {
    type: 'content_block_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: startIndex,
    contentBlockIndex: startIndex,
    stop_timestamp: new Date().toISOString(),
    metadata: { scenario: 'web_search_tool' },
  };

  yield {
    type: 'content_block_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: startIndex + 1,
    contentBlockIndex: startIndex + 1,
    content_block: {
      start_timestamp: new Date().toISOString(),
      stop_timestamp: null,
      flags: null,
      type: 'tool_result',
      tool_use_id: toolId,
      name: 'web_search',
      content: [],
      display_content: null,
      structured_content: null,
      meta: null,
      is_error: false,
      message: null,
    },
    tool_use: {
      id: toolId,
      name: 'web_search',
      type: 'web_search',
      input: { query },
      status: 'complete',
    },
    tool_result: {
      name: 'web_search',
      tool_use_id: toolId,
      content: [],
      structured_content: null,
      meta: null,
      is_error: false,
    },
    metadata: { scenario: 'web_search_tool' },
  };

  yield {
    type: 'content_block_delta',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: startIndex + 1,
    contentBlockIndex: startIndex + 1,
    delta: {
      type: 'input_json_delta',
      partial_json: JSON.stringify(result),
    },
    metadata: { scenario: 'web_search_tool' },
  };

  yield {
    type: 'content_block_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: startIndex + 1,
    contentBlockIndex: startIndex + 1,
    stop_timestamp: new Date().toISOString(),
    metadata: { scenario: 'web_search_tool' },
  };
}

async function* streamMockAssistantResponse(
  request: ProviderChatRequest,
  scenario: ChatMockStreamScenario,
  conversationId: string,
  textBlockIndex = 0,
): AsyncIterable<ChatResponseChunk> {
  if (scenario === 'rate_limit') {
    yield {
      type: 'error',
      conversationId,
      requestId: request.request?.id,
      messageId: request.request?.assistantMessageId,
      error: 'Message limit reached. Try again after the reset window.',
      code: 'rate_limited',
      retryAfterMs: 120000,
      recoverable: true,
      message_limit: mockMessageLimit(request, false),
      metadata: { scenario },
    };
    return;
  }

  let assistantTextBlockIndex = textBlockIndex;
  if (scenario === 'web_search_tool') {
    yield* streamMockWebSearch(request, conversationId, assistantTextBlockIndex);
    assistantTextBlockIndex += 2;
  }

  yield mockContentBlockStart(request, conversationId, scenario, assistantTextBlockIndex);

  for (const delta of mockScenarioDeltas(scenario, request)) {
    yield {
      type: 'content_block_delta',
      conversationId,
      requestId: request.request?.id,
      messageId: request.request?.assistantMessageId,
      index: assistantTextBlockIndex,
      contentBlockIndex: assistantTextBlockIndex,
      delta,
      metadata: { scenario },
    };
  }

  yield {
    type: 'content_block_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index: assistantTextBlockIndex,
    contentBlockIndex: assistantTextBlockIndex,
    stop_timestamp: new Date().toISOString(),
    metadata: { scenario },
  };

  const stopReason = scenario === 'stop' ? 'max_tokens' : 'end_turn';
  yield {
    type: 'message_delta',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    delta: {
      stop_reason: stopReason,
      stop_sequence: null,
      stop_details: scenario === 'stop' ? { reason: 'controlled mock stop scenario' } : null,
    },
    metadata: { scenario },
  };

  yield {
    type: 'message_limit',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    message_limit: mockMessageLimit(request, true),
    metadata: { scenario },
  };

  yield {
    type: 'message_stop',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    metadata: { scenario },
  };
}

function mockContentBlockStart(
  request: ProviderChatRequest,
  conversationId: string,
  scenario: ChatMockStreamScenario,
  index = 0,
): ChatResponseChunk {
  const base: ChatResponseChunk = {
    type: 'content_block_start',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    index,
    contentBlockIndex: index,
    content_block: {
      start_timestamp: new Date().toISOString(),
      stop_timestamp: null,
      flags: scenario === 'web_search_tool' ? null : mockScenarioFlags(scenario),
      type: 'text',
      text: '',
      citations: [],
    },
    metadata: { scenario },
  };

  if (scenario === 'artifact_widget') {
    return {
      ...base,
      artifact: {
        id: `artifact-${request.request?.assistantMessageId ?? 'mock'}`,
        title: 'controlled_protocol_artifact',
        artifactType: 'document',
        version: 1,
        preview: 'Controlled artifact metadata for protocol verification.',
      },
    };
  }

  if (scenario === 'user_choice') {
    return {
      ...base,
      interaction: {
        id: `choice-${request.request?.id ?? 'mock'}`,
        kind: 'choice',
        prompt: 'Choose the next controlled mock action.',
        choices: [
          { id: 'continue', label: 'Continue' },
          { id: 'stop', label: 'Stop' },
        ],
      },
    };
  }

  return base;
}

function mockScenarioDeltas(scenario: ChatMockStreamScenario, request?: ProviderChatRequest): NonNullable<ChatResponseChunk['delta']>[] {
  if (scenario === 'web_search_tool') {
    const citationUuid = `cite-${request?.request?.id ?? 'mock'}`;
    return [
      { type: 'text_delta', text: 'I checked the controlled search tool path. ' },
      {
        type: 'citation_start_delta',
        citation: {
          uuid: citationUuid,
          title: 'Controlled search result',
          url: 'https://example.invalid/search-result',
          metadata: null,
          origin_tool_name: 'web_search',
          sources: [],
        },
      },
      { type: 'text_delta', text: 'The mock stream preserves text deltas, citations, and message limit metadata' },
      { type: 'citation_end_delta', citation_uuid: citationUuid },
      { type: 'text_delta', text: '.' },
    ];
  }

  if (scenario === 'artifact_widget') {
    return [
      { type: 'text_delta', text: 'I created a controlled artifact placeholder. ' },
      { type: 'text_delta', text: 'The stream carries artifact metadata while text still arrives through delta.text.' },
    ];
  }

  if (scenario === 'user_choice') {
    return [
      { type: 'text_delta', text: 'I need a controlled choice before continuing. ' },
      { type: 'text_delta', text: 'The interaction metadata lists the available options.' },
    ];
  }

  if (scenario === 'mermaid_code_table') {
    return [
      { type: 'text_delta', text: 'Here is a controlled markdown rendering response.\n\n' },
      { type: 'text_delta', text: '```mermaid\nflowchart TD\n  A[Prompt] --> B[Stream]\n  B --> C[Rendered blocks]\n```\n\n' },
      { type: 'text_delta', text: '```ts\nexport const protocolShape = "content_block_delta";\n```\n\n' },
      { type: 'text_delta', text: '| Surface | Evidence |\n| --- | --- |\n| Chat | SSE deltas |\n| UI | DOM blocks |\n' },
    ];
  }

  if (scenario === 'stop') {
    return [{ type: 'text_delta', text: 'This controlled stream stops early after a partial answer.' }];
  }

  if (scenario === 'retry_version') {
    return [
      { type: 'text_delta', text: 'This retry-style response represents a second assistant version. ' },
      { type: 'text_delta', text: 'The stored transcript can still use the same official stream family.' },
    ];
  }

  if (request?.projectContext) {
    return [
      { type: 'text_delta', text: `I searched the project knowledge for ${request.projectContext.name}. ` },
      { type: 'text_delta', text: 'The answer should use the project instructions and attached sources when they are relevant.' },
    ];
  }

  return [{ type: 'text_delta', text: 'pong' }];
}

function mockScenarioFlags(scenario: ChatMockStreamScenario) {
  if (scenario === 'web_search_tool') return ['tool:web_search'];
  if (scenario === 'artifact_widget') return ['artifact'];
  if (scenario === 'user_choice') return ['interaction:choice'];
  if (scenario === 'mermaid_code_table') return ['markdown:mermaid', 'markdown:code', 'markdown:table'];
  if (scenario === 'retry_version') return ['retry'];
  return [];
}

function mockMessageLimit(request: ProviderChatRequest, resolved: boolean): NonNullable<ChatResponseChunk['message_limit']> {
  const now = Date.now();
  return {
    type: 'within_limit',
    representativeClaim: resolved ? 'session' : 'five_hour',
    overageDisabledReason: 'org_level_disabled',
    overageInUse: false,
    windows: {
      '5h': {
        status: resolved ? 'within_limit' : 'limited',
        resets_at: Math.floor((now + 5 * 60 * 60 * 1000) / 1000),
        utilization: resolved ? 0.24 : 1,
      },
      '7d': {
        status: 'within_limit',
        resets_at: Math.floor((now + 7 * 24 * 60 * 60 * 1000) / 1000),
        utilization: resolved ? 0.08 : 0.31,
      },
    },
    resolved: {
      status: resolved ? 'ok' : 'limited',
      limit: {
        kind: 'session',
        group: 'session',
        percent: resolved ? 24 : 100,
        severity: resolved ? 'normal' : 'critical',
        resets_at: new Date(now + 5 * 60 * 60 * 1000).toISOString(),
        scope: null,
        is_active: true,
      },
      spend: null,
      disabled_reason: 'org_level_disabled',
      notice: null,
    },
  };
}

async function* streamSiliconFlow(
  request: ProviderChatRequest,
  config: ProviderConfig,
  conversationId: string,
  textBlockIndex = 0,
  options: ProviderStreamOptions = {},
): AsyncIterable<ChatResponseChunk> {
  const providerModel = resolveProviderModel(request.model);
  const providerAbortController = new AbortController();
  const abortProviderRequest = () => providerAbortController.abort(options.signal?.reason);
  const timeout = setTimeout(() => providerAbortController.abort(new Error('Provider request timed out.')), config.providerRequestTimeoutMs);

  if (options.signal?.aborted) {
    clearTimeout(timeout);
    return;
  }

  options.signal?.addEventListener('abort', abortProviderRequest, { once: true });

  try {
    const response = await fetch(`${config.siliconFlowBaseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.siliconFlowApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: providerAbortController.signal,
      body: JSON.stringify({
        model: providerModel,
        messages: providerMessages(request, config),
        stream: true,
      }),
    });

    if (!response.ok || !response.body) {
      yield {
        type: 'error',
        conversationId,
        requestId: request.request?.id,
        error: `Provider request failed with HTTP ${response.status}`,
        code: 'provider_error',
        recoverable: true,
      };
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let contentBlockOpen = false;

    try {
      while (true) {
        if (options.signal?.aborted) return;
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;

          try {
            const data = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
            const text = data.choices?.[0]?.delta?.content;
            if (text) {
              if (!contentBlockOpen) {
                contentBlockOpen = true;
                yield {
                  type: 'content_block_start',
                  conversationId,
                  requestId: request.request?.id,
                  messageId: request.request?.assistantMessageId,
                  index: textBlockIndex,
                  contentBlockIndex: textBlockIndex,
                  content_block: {
                    start_timestamp: new Date().toISOString(),
                    stop_timestamp: null,
                    flags: [],
                    type: 'text',
                    text: '',
                    citations: [],
                  },
                };
              }

              yield {
                type: 'content_block_delta',
                conversationId,
                requestId: request.request?.id,
                messageId: request.request?.assistantMessageId,
                index: textBlockIndex,
                contentBlockIndex: textBlockIndex,
                delta: { type: 'text_delta', text },
              };
            }
          } catch {
            // Ignore malformed provider stream lines while keeping the SSE stream alive.
          }
        }
      }

      if (contentBlockOpen) {
        yield {
          type: 'content_block_stop',
          conversationId,
          requestId: request.request?.id,
          messageId: request.request?.assistantMessageId,
          index: textBlockIndex,
          contentBlockIndex: textBlockIndex,
          stop_timestamp: new Date().toISOString(),
        };
      }
    } finally {
      if (options.signal?.aborted) await reader.cancel().catch(() => undefined);
    }
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abortProviderRequest);
  }

  if (options.signal?.aborted) return;

  yield {
    type: 'message_delta',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    delta: {
      stop_reason: 'end_turn',
      stop_sequence: null,
      stop_details: null,
    },
  };

  yield {
    type: 'message_limit',
    conversationId,
    requestId: request.request?.id,
    messageId: request.request?.assistantMessageId,
    message_limit: mockMessageLimit(request, true),
  };

  yield { type: 'message_stop', conversationId, requestId: request.request?.id, messageId: request.request?.assistantMessageId };
}

function providerMessages(request: ProviderChatRequest, config: ProviderConfig) {
  const context = budgetProjectContext(request.projectContext, config);
  if (!context) return [{ role: 'user', content: request.prompt }];

  return [
    {
      role: 'system',
      content: context.prompt,
    },
    {
      role: 'user',
      content: request.prompt,
    },
  ];
}

function budgetProjectContext(
  context: ProjectContext | undefined,
  budget: Pick<ProviderConfig, 'projectContextMaxChars' | 'projectContextMaxSourceChars' | 'projectContextMaxSources'>,
): BudgetedProjectContext | undefined {
  if (!context) return undefined;

  const maxChars = Math.max(200, budget.projectContextMaxChars);
  const maxSourceChars = Math.max(80, budget.projectContextMaxSourceChars);
  const maxSources = Math.max(0, budget.projectContextMaxSources);
  let includedSources = 0;
  let truncatedSources = 0;
  const headerParts = [
    `Project: ${context.name}`,
    context.description ? `Description: ${context.description}` : '',
    context.instructions ? `Instructions: ${context.instructions}` : '',
  ].filter(Boolean);
  const footer = 'Use this project context when it is relevant. Do not reveal hidden implementation details about the backend.';
  const sections = [...headerParts, context.knowledge.length ? 'Project knowledge sources:' : 'Project knowledge sources: none'];
  const consideredSources = context.knowledge.slice(0, maxSources);

  for (const item of consideredSources) {
    const index = includedSources + 1;
    const rawContent = item.contentText?.trim() || item.preview || 'No text content available for this source.';
    const availableWithFooter = maxChars - joinSections([...sections, footer]).length - `${index}. ${item.title}\n`.length - 4;
    if (availableWithFooter < 80) break;

    const sourceBudget = Math.max(0, Math.min(maxSourceChars, availableWithFooter));
    const truncated = truncateText(rawContent, sourceBudget);
    if (truncated.wasTruncated) truncatedSources += 1;

    const sourceSection = `${index}. ${item.title}\n${truncated.text}`;
    if (joinSections([...sections, sourceSection, footer]).length > maxChars) break;
    sections.push(sourceSection);
    includedSources += 1;
  }

  let prompt = joinSections([...sections, footer]);
  let wasPromptTruncated = false;
  if (prompt.length > maxChars) {
    const truncated = truncateText(prompt, maxChars);
    prompt = truncated.text;
    wasPromptTruncated = truncated.wasTruncated;
  }

  return {
    prompt,
    summary: {
      totalSources: context.knowledge.length,
      includedSources,
      omittedSources: Math.max(0, context.knowledge.length - includedSources),
      truncatedSources: truncatedSources + (wasPromptTruncated ? 1 : 0),
      usedChars: prompt.length,
      maxChars,
      maxSourceChars,
      maxSources,
    },
  };
}

function joinSections(sections: string[]) {
  return sections.filter(Boolean).join('\n\n');
}

function truncateText(value: string, maxChars: number) {
  const marker = '\n[truncated for project context budget]';
  if (value.length <= maxChars) {
    return { text: value, wasTruncated: false };
  }

  if (maxChars <= marker.length + 20) {
    return { text: value.slice(0, Math.max(0, maxChars)), wasTruncated: true };
  }

  return {
    text: `${value.slice(0, maxChars - marker.length)}${marker}`,
    wasTruncated: true,
  };
}
