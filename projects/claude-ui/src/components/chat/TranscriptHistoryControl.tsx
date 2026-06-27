export function TranscriptHistoryControl({
  hiddenMessageCount,
  visibleMessageIncrement,
  onShowMore,
}: {
  hiddenMessageCount: number;
  visibleMessageIncrement: number;
  onShowMore: () => void;
}) {
  return (
    <button className="aui-transcript-history-control" type="button" onClick={onShowMore}>
      Show {Math.min(hiddenMessageCount, visibleMessageIncrement)} older messages
      <span>{hiddenMessageCount} hidden</span>
    </button>
  );
}
