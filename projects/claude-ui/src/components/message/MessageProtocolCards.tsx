import type { TranscriptMessage } from '../../types/components/transcript';
import { messageCitationsFor, renderCitationCard } from './protocolCitationCards';
import { renderInteractionCard } from './protocolInteractionCard';
import { renderMessageLimitCard } from './protocolLimitCard';
import { renderStopReasonCard } from './protocolStopReasonCard';
import { renderToolResultCard, renderToolUseCard } from './protocolToolCards';

export function MessageProtocolCards({ message }: { message: TranscriptMessage }) {
  const tools = message.streamTools ?? [];
  const toolResults = message.streamToolResults ?? [];
  const interaction = message.streamInteraction;
  const citations = messageCitationsFor(message);
  const showLimit = Boolean(message.messageLimit);
  const showStop = message.stopReason && message.stopReason !== 'endTurn';

  if (!tools.length && !toolResults.length && !interaction && !citations.length && !showLimit && !showStop) return null;

  return (
    <div className="aui-message-protocol-stack" aria-label="Assistant activity">
      {tools.map(renderToolUseCard)}
      {toolResults.map(renderToolResultCard)}
      {citations.map(renderCitationCard)}
      {interaction ? renderInteractionCard(interaction) : null}
      {message.messageLimit ? renderMessageLimitCard(message.messageLimit) : null}
      {showStop ? renderStopReasonCard(message.stopReason) : null}
    </div>
  );
}
