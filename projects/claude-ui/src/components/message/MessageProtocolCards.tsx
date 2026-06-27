import type { TranscriptMessage } from '../../types/components/transcript';
import { renderActivityCard, type TranscriptActivityActionHandler } from './protocolActivityCards';
import { messageCitationsFor, renderCitationCard } from './protocolCitationCards';
import { renderInteractionCard } from './protocolInteractionCard';
import { renderMessageLimitCard } from './protocolLimitCard';
import { renderStopReasonCard } from './protocolStopReasonCard';
import { renderToolResultCard, renderToolUseCard } from './protocolToolCards';

export function MessageProtocolCards({
  message,
  onActivityAction,
}: {
  message: TranscriptMessage;
  onActivityAction?: TranscriptActivityActionHandler;
}) {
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
    <div className="aui-message-protocol-stack" role="group" aria-label="Assistant activity">
      {activity.map((item, index) => renderActivityCard(message, item, index, onActivityAction))}
      {tools.map(renderToolUseCard)}
      {toolResults.map(renderToolResultCard)}
      {citations.map(renderCitationCard)}
      {interaction ? renderInteractionCard(interaction) : null}
      {message.usageNotice ? renderMessageLimitCard(message.usageNotice) : null}
      {showStop ? renderStopReasonCard(message.completionReason) : null}
    </div>
  );
}
