export function WorkspaceStatus({ isLoading, message }: { isLoading: boolean; message?: string }) {
  if (!isLoading && !message) return null;

  return (
    <div className="aui-workspace-status" role={message ? 'alert' : 'status'}>
      {message ? <span>{message}</span> : <span>Loading workspace...</span>}
    </div>
  );
}
