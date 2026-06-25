import { Component, type ErrorInfo, type ReactNode } from 'react';

interface RootErrorBoundaryState {
  failed: boolean;
}

export class RootErrorBoundary extends Component<{ children: ReactNode }, RootErrorBoundaryState> {
  state: RootErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): RootErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown, errorInfo: ErrorInfo) {
    console.error('Application failed.', error, errorInfo);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="maya-route-loading maya-root-error" role="alert">
        <div className="maya-root-error-copy">
          <h1>Something went wrong</h1>
          <p>Refresh the app to keep working.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </main>
    );
  }
}
