import { CheckSquare } from 'lucide-react';
import type { TranscriptStreamInteraction } from '../../types/components/transcript';

export function renderInteractionCard(interaction: TranscriptStreamInteraction) {
  return (
    <article className="aui-message-protocol-card aui-message-choice-card" aria-label={interaction.prompt}>
      <span className="aui-message-file-icon">
        <CheckSquare size={16} />
      </span>
      <span>
        <strong>{interaction.prompt}</strong>
        <small>{interaction.choices.length} options available</small>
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
