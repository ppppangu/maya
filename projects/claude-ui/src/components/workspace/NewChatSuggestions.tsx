import { Briefcase, Code2, GraduationCap, PenLine, Sparkles } from 'lucide-react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';
import { useAssistantUiText } from '../localizationContext';

const suggestions = [
  { id: 'write', icon: PenLine },
  { id: 'learn', icon: GraduationCap },
  { id: 'code', icon: Code2 },
  { id: 'life-stuff', icon: Briefcase },
  { id: 'assistant-choice', icon: Sparkles },
] as const;

export function NewChatSuggestions({ onSuggestionSelect }: Pick<AssistantWorkspaceViewModel, 'onSuggestionSelect'>) {
  const text = useAssistantUiText();
  return (
    <div className="aui-suggestions">
      {suggestions.map((item) => {
        const label = suggestionLabel(item.id, text);
        return (
        <button key={item.id} type="button" onClick={() => onSuggestionSelect(label)}>
          <item.icon size={17} />
          {label}
        </button>
        );
      })}
    </div>
  );
}

function suggestionLabel(id: (typeof suggestions)[number]['id'], text: ReturnType<typeof useAssistantUiText>) {
  if (id === 'write') return text.workspace.suggestionWrite;
  if (id === 'learn') return text.workspace.suggestionLearn;
  if (id === 'code') return text.workspace.suggestionCode;
  if (id === 'life-stuff') return text.workspace.suggestionLifeStuff;
  return text.workspace.suggestionAssistantChoice(text.assistantName);
}
