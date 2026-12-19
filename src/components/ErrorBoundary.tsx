import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while loading your recipe box.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota')) {
          message = 'Daily cloud storage limit reached. Your recipes will be available again tomorrow.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          message = 'You do not have access to that recipe right now. Please sign in again.';
        }
      }
    } catch {
      // Keep friendly default copy
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info.componentStack);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-milk border border-walnut-line rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-espresso mb-2">
              Let’s refresh the kitchen table
            </h1>
            <p className="text-sm text-umber leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-espresso-btn text-milk text-sm font-medium hover:bg-espresso-hover transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload recipe box
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
