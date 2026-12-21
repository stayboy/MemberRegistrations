import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * Each rendered assistant block sits under its own error boundary (AC-8): a
 * block that fails to render falls back to plain text instead of blanking the
 * panel. R5's model blocks reuse the same boundary.
 */
export class AssistantBlockBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // No block content is logged: it may carry a member reference.
  }

  render(): ReactNode {
    if (this.state.failed) {
      return <span>This part of the assistant could not be shown.</span>;
    }
    return this.props.children;
  }
}
