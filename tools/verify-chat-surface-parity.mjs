import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';
import {
  officialChatCompletionCreateConversationKeys,
  officialChatCompletionFollowupKeys,
  officialChatCompletionKeys,
  officialChatStreamContentBlockEventTypes,
  officialChatStreamEventTypes,
  officialChatStreamInitialEventTypes,
  officialChatStreamTerminalEventTypes,
  officialResponsiveViewportMatrix,
} from '../projects/claude-protocol/src/official.ts';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const captureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'chat-browser-smoke');
const summaryPath = path.join(captureDir, 'browser-smoke-summary.json');
const actionPath = path.join(captureDir, 'action.json');
const domPath = path.join(captureDir, 'dom.json');
const layoutPath = path.join(captureDir, 'layout.json');
const networkPath = path.join(captureDir, 'network.ndjson');
const ssePath = path.join(captureDir, 'sse.ndjson');
const notesPath = path.join(captureDir, 'notes.md');
const packageJsonPath = path.join(workspace, 'package.json');
const readmePath = path.join(workspace, '.docs', 'verification.md');
const actionEvidenceSchemaPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'ACTION_EVIDENCE_SCHEMA.md');
const coverageMatrixPath = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'COVERAGE_MATRIX.md');
const smokeSourcePath = path.join(workspace, 'tools', 'smoke-chat-browser.mjs');
const verifierSourcePath = path.join(workspace, 'tools', 'verify-chat-surface-parity.mjs');
const protocolSourcePath = path.join(workspace, 'projects', 'claude-protocol', 'src', 'official.ts');
const chatBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'chatBackend.ts');
const workspaceBackendSourcePath = path.join(workspace, 'projects', 'web', 'src', 'workspace', 'adapters', 'workspaceBackend.ts');
const workspacePageSourcePath = path.join(workspace, 'projects', 'web', 'src', 'pages', 'WorkspacePage.tsx');
const assistantWorkspaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'AssistantWorkspace.tsx');
const newChatSurfaceSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'NewChatSurface.tsx');
const transcriptSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'chat', 'Transcript.tsx');
const messageRowSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'message', 'MessageRow.tsx');
const messageMarkdownSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'message', 'MessageMarkdown.tsx');
const messageCodeBlockSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'message', 'MessageCodeBlock.tsx');
const messageMermaidPreviewSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'message', 'MessageMermaidPreview.tsx');
const messageMermaidFallbackPreviewSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'message', 'MessageMermaidFallbackPreview.tsx');
const dialogSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'primitives', 'Dialog.tsx');
const keyboardMenuSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'primitives', 'KeyboardMenu.tsx');
const modelMenuSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ModelMenu.tsx');
const chatComposerAttachmentsSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ChatComposerAttachments.tsx');
const chatComposerFooterSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'components', 'workspace', 'ChatComposerFooter.tsx');
const stylesSourcePath = path.join(workspace, 'projects', 'claude-ui', 'src', 'styles.css');
const evidenceTextPaths = [summaryPath, actionPath, domPath, layoutPath, networkPath, ssePath, notesPath];

const checks = [];
const verifySequence = [...gateSequences.verify, ...(gateSequences['verify-built'] ?? [])].join(' && ');

const [
  summary,
  action,
  dom,
  layout,
  networkRecords,
  sseRecords,
  notes,
  packageJson,
  readme,
  actionEvidenceSchema,
  coverageMatrix,
  smokeSource,
  verifierSource,
  protocolSource,
  chatBackendSource,
  workspaceBackendSource,
  workspacePageSource,
  assistantWorkspaceSource,
  newChatSurfaceSource,
  transcriptSource,
  messageRowSource,
  messageMarkdownSource,
  messageCodeBlockSource,
  messageMermaidPreviewSource,
  messageMermaidFallbackPreviewSource,
  dialogSource,
  keyboardMenuSource,
  modelMenuSource,
  chatComposerAttachmentsSource,
  chatComposerFooterSource,
  stylesSource,
  evidenceTexts,
] = await Promise.all([
  readJson(summaryPath),
  readJson(actionPath),
  readJson(domPath),
  readJson(layoutPath),
  readNdjson(networkPath),
  readNdjson(ssePath),
  readFile(notesPath, 'utf8'),
  readJson(packageJsonPath),
  readFile(readmePath, 'utf8'),
  readFile(actionEvidenceSchemaPath, 'utf8'),
  readFile(coverageMatrixPath, 'utf8'),
  readFile(smokeSourcePath, 'utf8'),
  readFile(verifierSourcePath, 'utf8'),
  readFile(protocolSourcePath, 'utf8'),
  readFile(chatBackendSourcePath, 'utf8'),
  readFile(workspaceBackendSourcePath, 'utf8'),
  readFile(workspacePageSourcePath, 'utf8'),
  readFile(assistantWorkspaceSourcePath, 'utf8'),
  readFile(newChatSurfaceSourcePath, 'utf8'),
  readFile(transcriptSourcePath, 'utf8'),
  readFile(messageRowSourcePath, 'utf8'),
  readFile(messageMarkdownSourcePath, 'utf8'),
  readFile(messageCodeBlockSourcePath, 'utf8'),
  readFile(messageMermaidPreviewSourcePath, 'utf8'),
  readFile(messageMermaidFallbackPreviewSourcePath, 'utf8'),
  readFile(dialogSourcePath, 'utf8'),
  readFile(keyboardMenuSourcePath, 'utf8'),
  readFile(modelMenuSourcePath, 'utf8'),
  readFile(chatComposerAttachmentsSourcePath, 'utf8'),
  readFile(chatComposerFooterSourcePath, 'utf8'),
  readCssWithImports(stylesSourcePath),
  readEvidenceTexts(evidenceTextPaths),
]);

const completionRequests = summary.completionRequests ?? [];
const [createCompletion, followupCompletion] = completionRequests;
const expectedViewportNames = officialResponsiveViewportMatrix.map((viewport) => viewport.name);
const observedViewportNames = (summary.viewportMatrix ?? []).map((viewport) => viewport.name);
const createEventTypes = createCompletion?.sse?.eventTypes ?? [];
const followupEventTypes = followupCompletion?.sse?.eventTypes ?? [];
const [officialConversationReadyEvent, officialMessageStartEvent] = officialChatStreamInitialEventTypes;
const [officialContentBlockStartEvent, officialContentBlockDeltaEvent, officialContentBlockStopEvent] = officialChatStreamContentBlockEventTypes;
const [officialMessageStopEvent] = officialChatStreamTerminalEventTypes;
const officialMessageDeltaEvent = eventAfter(officialChatStreamEventTypes, officialContentBlockStopEvent);
const createMessageStart = firstSseEvent(createCompletion, officialMessageStartEvent);
const followupMessageStart = firstSseEvent(followupCompletion, officialMessageStartEvent);
const firstAssistantMessageUuid = summary.detailReadback?.assistantMessageUuids?.[0] ?? null;
const finalAssistantMessageUuid = summary.detailReadback?.assistantMessageUuids?.at?.(-1) ?? null;
const expectedCreateRequestKeys = sortedKeys(officialChatCompletionKeys);
const expectedFollowupRequestKeys = sortedKeys(officialChatCompletionFollowupKeys);
const expectedCreateConversationParamKeys = sortedKeys(
  officialChatCompletionCreateConversationKeys.filter((key) => key !== 'project_uuid'),
);
const attachmentUploadSource = chatComposerAttachmentsSource;
const chatModelButtonSource = chatComposerFooterSource;
const unnamedDialogControls = collectUnnamedDialogControls(assistantWorkspaceSource);

compareEquals('summary.ok', true, summary.ok);
compareEquals('summary.source', 'local-controlled-chat-browser-smoke', summary.source);
compareEquals('summary.evidenceSafety.officialClaudeAi', false, summary.evidenceSafety?.officialClaudeAi);
compareEquals('summary.evidenceSafety.credentialValuesPersisted', false, summary.evidenceSafety?.credentialValuesPersisted);
compareEquals('summary.evidenceSafety.browserProfileDataPersisted', false, summary.evidenceSafety?.browserProfileDataPersisted);
compareEquals('summary.evidenceSafety.browserStorageRead', false, summary.evidenceSafety?.browserStorageRead);
compareEquals('summary.evidenceSafety.chromeProfileDirPersisted', false, summary.evidenceSafety?.chromeProfileDirPersisted);
compareEquals('summary.viewportMatrixSource', 'officialResponsiveViewportMatrix', summary.viewportMatrixSource);
compareEquals('summary.viewportMatrix.names', expectedViewportNames, observedViewportNames);
compareTruthy('summary.conversationId.uuid', isUuid(summary.conversationId));
compareEquals('action.id', 'chat-browser-smoke', action.id);
compareEquals('action.surface', 'chat', action.surface);
compareEquals('action.source', 'local-controlled-chat-browser-smoke', action.source);
compareIncludes('notes.followupShape', notes, 'follow-up must carry `parent_message_uuid` and omit `create_conversation_params`');

compareEquals('completion.count', 2, completionRequests.length);
compareEquals('completion.create.method', 'POST', createCompletion?.method);
compareEquals('completion.followup.method', 'POST', followupCompletion?.method);
compareEquals('completion.create.status', 200, createCompletion?.status);
compareEquals('completion.followup.status', 200, followupCompletion?.status);
compareEquals('completion.sameConversationId', createCompletion?.conversationId, followupCompletion?.conversationId);
compareEquals('completion.routeConversationId', summary.conversationId, createCompletion?.conversationId);
compareEquals('completion.create.requestKeys', expectedCreateRequestKeys, sortedKeys(createCompletion?.requestKeys));
compareEquals('completion.followup.requestKeys', expectedFollowupRequestKeys, sortedKeys(followupCompletion?.requestKeys));
compareEquals('completion.create.createParamKeys', expectedCreateConversationParamKeys, sortedKeys(createCompletion?.createConversationParamKeys));
compareEquals('completion.create.hasCreateParams', true, Boolean(createCompletion?.requestBody?.create_conversation_params));
compareEquals('completion.create.noParentMessageUuid', false, Object.hasOwn(createCompletion?.requestBody ?? {}, 'parent_message_uuid'));
compareEquals('completion.followup.noCreateParams', false, Object.hasOwn(followupCompletion?.requestBody ?? {}, 'create_conversation_params'));
compareTruthy('completion.followup.parentMessageUuid', isUuid(followupCompletion?.parentMessageUuid));
compareEquals('completion.followup.parentMatchesBody', followupCompletion?.parentMessageUuid, followupCompletion?.requestBody?.parent_message_uuid);
compareEquals('completion.followup.parentMatchesFirstAssistant', firstAssistantMessageUuid, followupCompletion?.parentMessageUuid);
compareEquals('completion.followup.sseParentMatchesRequest', followupCompletion?.parentMessageUuid, followupMessageStart?.message?.parent_uuid);
compareEquals('completion.create.sseMessageUuidMatchesDetail', firstAssistantMessageUuid, createMessageStart?.message?.uuid);
compareEquals('completion.followup.sseMessageUuidMatchesCurrentLeaf', summary.detailReadback?.currentLeafMessageUuid, followupMessageStart?.message?.uuid);
compareEquals('completion.create.renderingMode', 'messages', createCompletion?.requestBody?.rendering_mode);
compareEquals('completion.followup.renderingMode', 'messages', followupCompletion?.requestBody?.rendering_mode);
compareEquals('completion.create.sseStartsConversationReady', officialConversationReadyEvent, createEventTypes[0]);
compareEquals('completion.followup.sseStartsMessageStart', officialMessageStartEvent, followupEventTypes[0]);
compareEquals('completion.followup.noConversationReady', false, followupEventTypes.includes(officialConversationReadyEvent));
compareIncludes('completion.create.sseMessageStop', createEventTypes, officialMessageStopEvent);
compareIncludes('completion.followup.sseMessageStop', followupEventTypes, officialMessageStopEvent);
compareEquals(
  'completion.create.sseContentLifecycleOrder',
  true,
  hasOrderedSubsequence(createEventTypes, [
    officialMessageStartEvent,
    officialContentBlockStartEvent,
    officialContentBlockDeltaEvent,
    officialContentBlockStopEvent,
    officialMessageDeltaEvent,
    officialMessageStopEvent,
  ]),
);
compareEquals(
  'completion.followup.sseContentLifecycleOrder',
  true,
  hasOrderedSubsequence(followupEventTypes, [
    officialMessageStartEvent,
    officialContentBlockStartEvent,
    officialContentBlockDeltaEvent,
    officialContentBlockStopEvent,
    officialMessageDeltaEvent,
    officialMessageStopEvent,
  ]),
);
compareEquals('completion.create.sseMessageContentStopOrder', true, createCompletion?.sse?.summary?.messageContentStopOrder);
compareEquals('completion.followup.sseMessageContentStopOrder', true, followupCompletion?.sse?.summary?.messageContentStopOrder);
compareAtLeast('completion.create.sseContentDeltaCount', createCompletion?.sse?.summary?.contentDeltaCount, 1);
compareAtLeast('completion.followup.sseContentDeltaCount', followupCompletion?.sse?.summary?.contentDeltaCount, 1);
compareAtLeast('completion.create.sseTextDeltaLength', createCompletion?.sse?.summary?.textDeltaLength, 1);
compareAtLeast('completion.followup.sseTextDeltaLength', followupCompletion?.sse?.summary?.textDeltaLength, 1);
compareEquals('sse.summary.completionCount', 2, summary.sseSummary?.completionCount);
compareAtLeast('sse.records.count', sseRecords.length, 12);
compareEquals('sse.records.eventSummaryParity', summary.sseSummary?.totalEventCount, sseRecords.length);
compareEquals('evidenceText.noForbiddenCredentialPatterns', [], collectForbiddenEvidencePatterns(evidenceTexts));

compareEquals('detail.status', 200, summary.detailReadback?.status);
compareEquals('detail.conversationId', summary.conversationId, summary.detailReadback?.conversationId);
compareAtLeast('detail.messageCount', summary.detailReadback?.messageCount, 4);
compareEquals('detail.userMessageCount', 2, summary.detailReadback?.userMessageCount);
compareEquals('detail.assistantMessageCount', 2, summary.detailReadback?.assistantMessageCount);
compareTruthy('detail.currentLeafMessageUuid', isUuid(summary.detailReadback?.currentLeafMessageUuid));
compareEquals('detail.currentLeafIsFinalAssistant', finalAssistantMessageUuid, summary.detailReadback?.currentLeafMessageUuid);
compareIncludes('detail.followupParentInChain', summary.detailReadback?.parentMessageUuids ?? [], followupCompletion?.parentMessageUuid);
compareEquals('detail.lastAssistantStatus', 'complete', summary.detailReadback?.lastAssistantStatus);
compareEquals('privacy.present', true, summary.privacyReadback?.present);
compareEquals('privacy.detailPrivacyPresent', true, summary.privacyReadback?.detailPrivacyPresent);
compareEquals('privacy.detailUserMessageCountWithPrivacy', 2, summary.privacyReadback?.detailUserMessageCountWithPrivacy);
compareEquals(
  'privacy.detailPrivacyFields',
  ['attachmentCount', 'dataTrainingEnabled', 'retentionDays', 'submittedAt'],
  summary.privacyReadback?.detailPrivacyFields,
);
compareEquals('privacy.domPrivacyDateCount', 2, summary.privacyReadback?.domPrivacyDateCount);

compareEquals('dom.route', `/chat/${summary.conversationId}`, dom.route ?? dom.domSummary?.route);
compareEquals('dom.summary.conversationId', summary.conversationId, summary.domSummary?.conversationId);
compareEquals('dom.summary.composerPresent', true, summary.domSummary?.composerPresent);
compareEquals('dom.summary.chatInputPresent', true, summary.domSummary?.chatInputPresent);
compareEquals('dom.summary.sendButtonPresent', true, summary.domSummary?.sendButtonPresent);
compareEquals('dom.summary.userMessageCount', 2, summary.domSummary?.userMessageCount);
compareEquals('dom.summary.assistantMessageCount', 2, summary.domSummary?.assistantMessageCount);
compareEquals('dom.summary.completedAssistantMessageCount', 2, summary.domSummary?.completedAssistantMessageCount);
compareAtLeast('dom.summary.actionButtonCount', summary.domSummary?.actionButtonCount, 10);
compareAtLeast('dom.summary.mermaidPreviewCount', summary.domSummary?.mermaidPreviewCount, 2);
compareAtLeast('dom.summary.mermaidRenderedSvgCount', summary.domSummary?.mermaidRenderedSvgCount, 2);
compareEquals('dom.summary.noMermaidFallback', 0, summary.domSummary?.mermaidFallbackSvgCount);
compareIncludes('dom.summary.userActionCopy', summary.domSummary?.userActionButtons ?? [], 'action-bar-copy');
compareIncludes('dom.summary.assistantActionFeedback', summary.domSummary?.assistantActionButtons ?? [], 'Give positive feedback');
compareEquals('dom.summary.lastAssistantStatus', 'complete', summary.domSummary?.lastAssistantStatus);
compareEquals('layout.horizontalOverflow', false, summary.layoutSummary?.horizontalOverflow);
compareEquals(
  'layout.file.horizontalOverflow',
  false,
  layout.horizontalOverflow ?? layout.afterFollowup?.layout?.horizontalOverflow ?? layout.layoutSummary?.horizontalOverflow,
);

for (const viewport of summary.viewportMatrix ?? []) {
  compareEquals(`viewport.${viewport.name}.conversationId`, summary.conversationId, viewport.conversationId);
  compareEquals(`viewport.${viewport.name}.chatInput`, true, controlPresent(viewport.controls, 'chatInput'));
  compareEquals(`viewport.${viewport.name}.composer`, true, controlPresent(viewport.controls, 'composer'));
  compareEquals(`viewport.${viewport.name}.addButton`, true, controlPresent(viewport.controls, 'addButton'));
  compareEquals(`viewport.${viewport.name}.modelButton`, true, controlPresent(viewport.controls, 'modelButton'));
  compareEquals(`viewport.${viewport.name}.userMessages`, 2, viewport.transcript?.userMessageCount);
  compareEquals(`viewport.${viewport.name}.assistantMessages`, 2, viewport.transcript?.assistantMessageCount);
  compareAtLeast(`viewport.${viewport.name}.mermaidRenderedSvgCount`, viewport.transcript?.mermaidRenderedSvgCount, 2);
  compareEquals(`viewport.${viewport.name}.horizontalOverflow`, false, viewport.layout?.horizontalOverflow);
}

const browserCompletionRecords = networkRecords.filter((record) => record?.client === 'browser' && record?.method === 'POST' && isCompletionPath(record?.path));
compareEquals('network.browserCompletionCount', 2, browserCompletionRecords.length);
compareTruthy('network.directDetailReadback', networkRecords.some((record) => record?.client === 'direct-verification' && record?.status === 200));
compareEquals('network.noCredentialPersistence', true, networkRecords.every((record) => record?.credentialValuesPersisted === false));
compareEquals('network.noBrowserProfilePersistence', true, networkRecords.every((record) => record?.browserProfileDataPersisted === false));
compareEquals('network.localApiScope', true, networkRecords.every((record) => isLocalApiRecord(record)));

compareEquals('package.smokeChat.command', 'node tools/smoke-chat-browser.mjs', packageJson.scripts?.['smoke:chat']);
compareEquals('package.verifyChat.command', 'node tools/verify-chat-surface-parity.mjs', packageJson.scripts?.['verify:chat-surface']);
compareEquals('package.verify.runner', 'node tools/run-gate.mjs verify', packageJson.scripts?.verify);
compareIncludes('gate.verify.includesChatSurface', verifySequence, 'pnpm verify:chat-surface');
compareIncludes('package.evidenceVisual.includesChatSmoke', packageJson.scripts?.['evidence:visual'] ?? '', 'pnpm smoke:chat');
compareIncludes('readme.evidenceVisual.chat', readme, '`pnpm evidence:visual` refreshes the Chat, Projects, Customize, and Settings browser visual smoke evidence');
compareIncludes('readme.verifyChatSurface', readme, '`pnpm verify:chat-surface` compares controlled local Chat create/follow-up browser smoke evidence');
compareIncludes('actionEvidenceSchema.chatSmoke', actionEvidenceSchema, 'Use `pnpm smoke:chat` after `pnpm build`');
compareIncludes('coverageMatrix.chatSimpleBrowserSmoke', coverageMatrix, 'local `chat-browser-smoke` create/follow-up browser evidence');

compareIncludes('smoke.source', smokeSource, "const source = 'local-controlled-chat-browser-smoke';");
compareIncludes('smoke.viewportMatrix', smokeSource, 'const viewportMatrixViewports = officialResponsiveViewportMatrix;');
compareIncludes('smoke.createPrompt', smokeSource, 'firstPrompt');
compareIncludes('smoke.followupPrompt', smokeSource, 'followupPrompt');
compareIncludes('smoke.followupExpectation', smokeSource, 'parent_message_uuid');
compareIncludes('smoke.mockStreamScenario', smokeSource, "const mockStreamScenario = process.env.CHAT_BROWSER_MOCK_STREAM_SCENARIO ?? 'mermaid_code_table';");
compareIncludes('smoke.mermaidRenderedWait', smokeSource, "document.querySelectorAll('.aui-mermaid-rendered svg').length");
compareIncludes('verifier.officialCreateKeys', verifierSource, 'officialChatCompletionKeys');
compareIncludes('protocol.followupHelper', protocolSource, 'officialChatCompletionFollowupRequestBody');
compareIncludes('protocol.currentLeafField', protocolSource, 'currentLeafMessageId?: string | null');
compareIncludes('backend.followupHelper', chatBackendSource, 'officialChatCompletionFollowupRequestBody');
compareIncludes('backend.parentMessageUuid', chatBackendSource, 'parent_message_uuid');
compareIncludes('workspaceBackend.currentLeafFromOfficial', workspaceBackendSource, 'currentLeafMessageId: payload.current_leaf_message_uuid');
compareIncludes('workspace.parentMessageId', workspacePageSource, 'parentMessageId');
compareIncludes('workspace.latestAssistantLeaf', workspacePageSource, 'latestAssistantLeafMessageId');
compareIncludes('workspace.currentLeafMessageIdState', workspacePageSource, 'currentLeafMessageId');
compareIncludes('workspace.officialCurrentLeafFallback', workspacePageSource, 'detail.currentLeafMessageId ?? latestAssistantLeafMessageIdFromStored');
compareIncludes('messageRow.messageDataRole', messageRowSource, 'data-role={message.role}');
compareIncludes('messageRow.messageDataStatus', messageRowSource, "data-status={message.status ?? 'complete'}");
compareIncludes('assistantWorkspace.attachmentUpload.progressbarRole', attachmentUploadSource, 'role="progressbar"');
compareIncludes('assistantWorkspace.attachmentUpload.progressbarValueNow', attachmentUploadSource, 'aria-valuenow=');
compareIncludes('assistantWorkspace.attachmentUpload.progressbarValueMin', attachmentUploadSource, 'aria-valuemin={0}');
compareIncludes('assistantWorkspace.attachmentUpload.progressbarValueMax', attachmentUploadSource, 'aria-valuemax={100}');
compareTruthy(
  'assistantWorkspace.attachmentUpload.liveRegion',
  attachmentUploadSource.includes("upload.status === 'error' ? 'alert'") &&
    attachmentUploadSource.includes("upload.status === 'uploading' ? undefined : 'status'") &&
    attachmentUploadSource.includes("aria-live={upload.status === 'error' ? 'assertive' : upload.status === 'uploading' ? undefined : 'polite'}") &&
    attachmentUploadSource.includes('aria-describedby={uploadStatusId}'),
);
compareIncludes('assistantWorkspace.modelButton.hasPopupMenu', chatModelButtonSource, 'aria-haspopup="menu"');
compareIncludes('assistantWorkspace.modelButton.expandedState', chatModelButtonSource, "aria-expanded={activeMenu === 'model'}");
compareIncludes('modelMenu.menuRole', modelMenuSource, 'className="aui-popover aui-model-menu" role="menu"');
compareAtLeast('modelMenu.radioRoles.count', countOccurrences(modelMenuSource, 'role="menuitemradio"'), 2);
compareAtLeast('modelMenu.radioChecked.count', countOccurrences(modelMenuSource, 'aria-checked={settings.selectedModel === model.id}'), 2);
compareTruthy(
  'modelMenu.morePanelNamed',
  modelMenuSource.includes('<KeyboardMenu className="aui-model-more-panel"') &&
    modelMenuSource.includes('aria-label={text.workspace.moreModels}') &&
    modelMenuSource.includes('onEscape={() => setMoreModelsOpen(false)}'),
);
compareIncludes('modelMenu.keyboardMenuDefaultRole', keyboardMenuSource, "role = 'menu'");
compareEquals('assistantWorkspace.dialogControls.allNamed', [], unnamedDialogControls);
compareIncludes(
  'assistantWorkspace.dialogComponent.titleLabelTrimmed',
  dialogSource,
  "const titleLabel = typeof title === 'string' ? title.trim() : '';",
);
compareIncludes(
  'assistantWorkspace.dialogComponent.explicitLabelTrimmed',
  dialogSource,
  'const explicitLabel = ariaLabel?.trim();',
);
compareIncludes(
  'assistantWorkspace.dialogComponent.titleFallbackName',
  dialogSource,
  "const computedAriaLabel = explicitLabel || (titleLabel && !ariaLabelledBy ? titleLabel : ariaLabelledBy ? undefined : text.translate('dialog.label', 'Dialog'));",
);
compareIncludes('messageMarkdown.codeBlockOwner', messageMarkdownSource, '<MessageCodeBlock');
compareTruthy(
  'messageCodeBlock.mermaidPreview',
  messageCodeBlockSource.includes("lazy(() => import('./MessageMermaidPreview')") &&
    messageCodeBlockSource.includes('module.MessageMermaidPreview') &&
    messageCodeBlockSource.includes('createElement(mermaidPreviewComponent, { code: block.code })') &&
    messageCodeBlockSource.includes("language.toLowerCase() === 'mermaid'"),
);
compareIncludes('messageMermaidPreview.packageRender', messageMermaidPreviewSource, "import('mermaid')");
compareIncludes('messageMermaidPreview.fallbackOwner', messageMermaidPreviewSource, 'MessageMermaidFallbackPreview');
compareIncludes('messageMermaidFallbackPreview.svgOnly', messageMermaidFallbackPreviewSource, '<svg');
compareIncludes('styles.mermaidRendered', stylesSource, '.aui-mermaid-rendered svg');
compareIncludes('styles.mermaidNode', stylesSource, '.aui-mermaid-node rect');

const failures = checks.filter((check) => !check.ok);
const result = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures,
  sources: {
    summary: relativePath(summaryPath),
    action: relativePath(actionPath),
    dom: relativePath(domPath),
    layout: relativePath(layoutPath),
    network: relativePath(networkPath),
    sse: relativePath(ssePath),
    notes: relativePath(notesPath),
    packageJson: relativePath(packageJsonPath),
    readme: relativePath(readmePath),
    actionEvidenceSchema: relativePath(actionEvidenceSchemaPath),
    coverageMatrix: relativePath(coverageMatrixPath),
    smokeSource: relativePath(smokeSourcePath),
    verifierSource: relativePath(verifierSourcePath),
    protocolSource: relativePath(protocolSourcePath),
    chatBackendSource: relativePath(chatBackendSourcePath),
    workspaceBackendSource: relativePath(workspaceBackendSourcePath),
    workspacePageSource: relativePath(workspacePageSourcePath),
    assistantWorkspaceSource: relativePath(assistantWorkspaceSourcePath),
    newChatSurfaceSource: relativePath(newChatSurfaceSourcePath),
    transcriptSource: relativePath(transcriptSourcePath),
    messageRowSource: relativePath(messageRowSourcePath),
    messageMarkdownSource: relativePath(messageMarkdownSourcePath),
    messageCodeBlockSource: relativePath(messageCodeBlockSourcePath),
    messageMermaidPreviewSource: relativePath(messageMermaidPreviewSourcePath),
    messageMermaidFallbackPreviewSource: relativePath(messageMermaidFallbackPreviewSourcePath),
    dialogSource: relativePath(dialogSourcePath),
    keyboardMenuSource: relativePath(keyboardMenuSourcePath),
    modelMenuSource: relativePath(modelMenuSourcePath),
    chatComposerAttachmentsSource: relativePath(chatComposerAttachmentsSourcePath),
    chatComposerFooterSource: relativePath(chatComposerFooterSourcePath),
    stylesSource: relativePath(stylesSourcePath),
  },
};

console.log(JSON.stringify(result, null, 2));
if (!result.ok) {
  process.exitCode = 1;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readNdjson(filePath) {
  const text = await readFile(filePath, 'utf8');
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function readEvidenceTexts(filePaths) {
  const entries = await Promise.all(
    filePaths.map(async (filePath) => ({
      path: relativePath(filePath),
      text: await readFile(filePath, 'utf8'),
    })),
  );
  return entries;
}

async function readCssWithImports(filePath, seen = new Set()) {
  const resolvedPath = path.resolve(filePath);
  if (seen.has(resolvedPath)) throw new Error(`CSS import cycle detected at ${relativePath(resolvedPath)}`);

  seen.add(resolvedPath);
  const source = await readFile(resolvedPath, 'utf8');
  const chunks = [source];
  for (const match of source.matchAll(/@import\s+["']([^"']+)["'];?/g)) {
    chunks.push(await readCssWithImports(path.resolve(path.dirname(resolvedPath), match[1]), seen));
  }
  seen.delete(resolvedPath);
  return chunks.join('\n');
}

function compareEquals(name, expected, actual) {
  checks.push({
    name,
    ok: JSON.stringify(actual) === JSON.stringify(expected),
    expected,
    actual,
  });
}

function compareTruthy(name, value) {
  checks.push({ name, ok: Boolean(value), expected: true, actual: value });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, expected: `>= ${minimum}`, actual });
}

function compareIncludes(name, actual, expected) {
  checks.push({
    name,
    ok: typeof actual === 'string' ? actual.includes(expected) : Array.isArray(actual) && actual.includes(expected),
    expected: `includes ${expected}`,
    actual,
  });
}

function hasOrderedSubsequence(values, expectedOrder) {
  let cursor = -1;
  for (const expected of expectedOrder) {
    const nextIndex = values.findIndex((value, index) => index > cursor && value === expected);
    if (nextIndex === -1) return false;
    cursor = nextIndex;
  }
  return true;
}

function firstSseEvent(completion, type) {
  return completion?.sse?.events?.find((event) => event?.type === type) ?? null;
}

function eventAfter(values, anchor) {
  const index = values.indexOf(anchor);
  if (index === -1 || index + 1 >= values.length) {
    throw new Error(`Could not derive official Chat SSE event after ${anchor}`);
  }
  return values[index + 1];
}

function sourceSliceBetween(source, startNeedle, endNeedle) {
  const start = source.indexOf(startNeedle);
  const end = source.indexOf(endNeedle, Math.max(start, 0));
  if (start === -1 || end === -1 || end <= start) return '';
  return source.slice(start, end);
}

function countOccurrences(source, needle) {
  if (!needle) return 0;
  let count = 0;
  let offset = 0;
  while (true) {
    const next = source.indexOf(needle, offset);
    if (next === -1) return count;
    count += 1;
    offset = next + needle.length;
  }
}

function collectUnnamedDialogControls(source) {
  const unnamed = [];
  const dialogControlPattern = /<(?:section|form)\b[^>]*\brole=(?:"(?:alert)?dialog"|'(?:alert)?dialog')[^>]*>/g;
  for (const match of source.matchAll(dialogControlPattern)) {
    const tag = match[0];
    if (!/\baria-label(?:ledby)?=/.test(tag)) {
      unnamed.push(tag.replace(/\s+/g, ' ').trim().slice(0, 180));
    }
  }
  return unnamed;
}

function collectForbiddenEvidencePatterns(entries) {
  const patterns = [
    { reason: 'Anthropic API token', pattern: /sk-ant-[A-Za-z0-9_-]+/i },
    { reason: 'Authorization header value', pattern: /authorization\s*["']?\s*:\s*["'](?!\[redacted(?:-credential)?\]|Bearer \[redacted(?:-credential)?\])/i },
    { reason: 'Cookie header value', pattern: /(?:set-cookie|cookie)\s*["']?\s*:\s*["'](?!\[redacted(?:-credential)?\])/i },
    {
      reason: 'credential-bearing JSON property',
      pattern:
        /"(authorization|cookie|set-cookie|access_token|refresh_token|id_token|session_token|csrf_token|xsrf_token|password|registration_token|[^"]*secret[^"]*)"\s*:\s*"(?!\[redacted(?:-credential)?\]|<(?:string|boolean|redacted|redacted-id)>)/i,
    },
    {
      reason: 'browser storage payload',
      pattern: /"(localStorage|sessionStorage|indexedDB|browserStorage)"\s*:\s*(?!false|null|\[\]|\{\}|"\[redacted(?:-credential)?\]")/i,
    },
    { reason: 'non-empty token array', pattern: /"tokens"\s*:\s*\[\s*(?!\])/i },
    { reason: 'long opaque token-like value', pattern: /[A-Za-z0-9_-]{100,}/ },
  ];

  return entries.flatMap(({ path: filePath, text }) =>
    patterns
      .filter(({ pattern }) => pattern.test(text))
      .map(({ reason }) => ({ path: filePath, reason })),
  );
}

function isCompletionPath(pathname) {
  return /\/chat_conversations\/[^/?]+\/completion$/.test(String(pathname ?? ''));
}

function isLocalApiRecord(record) {
  const pathname = String(record?.path ?? '');
  if (!pathname) return false;
  return pathname.startsWith('/api/') || pathname.startsWith('/edge-api/');
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value ?? ''));
}

function sortedKeys(keys) {
  return Array.isArray(keys) ? [...keys].sort() : keys;
}

function controlPresent(controls, key) {
  return controls?.[key]?.present ?? controls?.[`${key}Present`];
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replaceAll(path.sep, '/');
}
