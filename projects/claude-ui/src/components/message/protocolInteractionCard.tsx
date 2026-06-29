import { CheckSquare } from 'lucide-react';
import type { AssistantUiText } from '../../localization';
import type { TranscriptInteraction } from '../../types/components/transcript';

export function renderInteractionCard(interaction: TranscriptInteraction, text: AssistantUiText) {
  return (
    <article className="aui-message-protocol-card aui-message-choice-card" aria-label={interaction.prompt}>
      <span className="aui-message-file-icon">
        <CheckSquare size={16} />
      </span>
      <span>
        <strong>{interaction.prompt}</strong>
        <small>{interactionOptionsLabel(interaction.choices.length, text)}</small>
      </span>
      <div>
        {interaction.choices.map((choice) => (
          <span className="aui-message-choice-chip" key={choice.id}>
            {choice.label}
          </span>
        ))}
      </div>
    </article>
  );
}

function interactionOptionsLabel(count: number, text: AssistantUiText) {
  const unit = count === 1
    ? text.translate('message.protocol.interaction.optionAvailable', 'option available')
    : text.translate('message.protocol.interaction.optionsAvailable', 'options available');
  return `${count} ${unit}`;
}
