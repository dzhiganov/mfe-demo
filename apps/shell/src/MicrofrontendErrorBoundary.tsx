import { Component, type ReactNode } from 'react';

type Props = {
  name: string;
  onRetry: () => void;
  children: ReactNode;
};

type State = { hasError: boolean };

// A microfrontend failing to load or throwing during render must never
// take down the shell, the sidebar, or any other microfrontend (RFC §12).
// React only offers error boundaries as class components — there's no
// hook equivalent.
export class MicrofrontendErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`Microfrontend "${this.props.name}" failed to load or crashed:`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mf-fallback">
          <p>This section is temporarily unavailable.</p>
          <button onClick={this.props.onRetry}>Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}
