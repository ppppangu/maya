import { Briefcase, Code2, GraduationCap, PenLine, Sparkles } from 'lucide-react';
import type { AssistantWorkspaceViewModel } from './workspaceViewModel';

const suggestions = [
  { label: 'Write', icon: PenLine },
  { label: 'Learn', icon: GraduationCap },
  { label: 'Code', icon: Code2 },
  { label: 'Life stuff', icon: Briefcase },
  { label: "Claude's choice", icon: Sparkles },
];

export function NewChatSuggestions({ onSuggestionSelect }: Pick<AssistantWorkspaceViewModel, 'onSuggestionSelect'>) {
  return (
    <div className="aui-suggestions">
      {suggestions.map((item) => (
        <button key={item.label} type="button" onClick={() => onSuggestionSelect(item.label)}>
          <item.icon size={17} />
          {item.label}
        </button>
      ))}
    </div>
  );
}
