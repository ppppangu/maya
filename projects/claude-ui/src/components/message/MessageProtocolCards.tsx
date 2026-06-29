import type { TranscriptMessage } from '../../types/components/transcript';
import { renderActivityCard, type TranscriptActivityActionHandler } from './protocolActivityCards';
import { messageCitationsFor, renderCitationCard } from './protocolCitationCards';
import { renderInteractionCard } from './protocolInteractionCard';
import { renderMessageLimitCard } from './protocolLimitCard';
import { renderStopReasonCard } from './protocolStopReasonCard';
import { renderToolResultCard, renderToolUseCard } from './protocolToolCards';
import { useAssistantUiText } from '../localizationContext';

export function MessageProtocolCards({
  message,
  onActivityAction,
}: {
  message: TranscriptMessage;
  onActivityAction?: TranscriptActivityActionHandler;
}) {
  const text = useAssistantUiText();
  const activity = message.activity ?? [];
  const tools = message.toolCalls ?? [];
  const toolResults = message.toolResults ?? [];
  const interaction = message.interaction;
  const citations = messageCitationsFor(message);
  const showLimit = Boolean(message.usageNotice);
  const showStop = message.completionReason && message.completionReason !== 'completed';
  const hasCards =
    activity.length > 0 ||
    tools.length > 0 ||
    toolResults.length > 0 ||
    Boolean(interaction) ||
    citations.length > 0 ||
    showLimit ||
    showStop;

  if (!hasCards) return null;

  return (
    <div className="aui-message-protocol-stack" role="group" aria-label={text.translate('message.protocol.assistantActivity', 'Assistant activity')}>
      {activity.map((item, index) => renderActivityCard(message, item, index, text, onActivityAction))}
      {tools.map((tool) => renderToolUseCard(tool, text))}
      {toolResults.map((toolResult, index) => renderToolResultCard(toolResult, index, text))}
      {citations.map((citation, index) => renderCitationCard(citation, index, text))}
      {interaction ? renderInteractionCard(interaction, text) : null}
      {message.usageNotice ? renderMessageLimitCard(message.usageNotice, text) : null}
      {showStop ? renderStopReasonCard(message.completionReason, text) : null}
    </div>
  );
}
