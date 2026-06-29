import { useAssistantUiText } from '../localizationContext';

export function TranscriptHistoryControl({
  hiddenMessageCount,
  visibleMessageIncrement,
  onShowMore,
}: {
  hiddenMessageCount: number;
  visibleMessageIncrement: number;
  onShowMore: () => void;
}) {
  const text = useAssistantUiText();
  const shownCount = Math.min(hiddenMessageCount, visibleMessageIncrement);

  return (
    <button className="aui-transcript-history-control" type="button" onClick={onShowMore}>
      {text.transcript.showOlderMessages(shownCount)}
      <span>{text.transcript.hiddenMessages(hiddenMessageCount)}</span>
    </button>
  );
}
