import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { defaultAssistantUiText, resolveAssistantUiText, type AssistantUiText } from '../localization';
import type { AssistantUiLocalization } from '../types/localization';

const assistantUiTextContext = createContext<AssistantUiText>(defaultAssistantUiText);

export function AssistantUiTextProvider({
  children,
  localization,
  text,
}: {
  children: ReactNode;
  localization?: AssistantUiLocalization;
  text?: AssistantUiText;
}) {
  const parentText = useAssistantUiText();
  const resolvedText = useMemo(() => text ?? resolveAssistantUiText(localization, parentText), [localization, parentText, text]);

  return <assistantUiTextContext.Provider value={resolvedText}>{children}</assistantUiTextContext.Provider>;
}

export function useAssistantUiText() {
  return useContext(assistantUiTextContext);
}

export function useResolvedAssistantUiText(localization?: AssistantUiLocalization) {
  const parentText = useAssistantUiText();
  return useMemo(() => resolveAssistantUiText(localization, parentText), [localization, parentText]);
}
