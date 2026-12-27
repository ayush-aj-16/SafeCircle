import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Reusable React ErrorBoundary that catches unexpected render/lifecycle errors
 * and renders a SafeCircle-themed recovery UI with a Reload App action.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('SafeCircle ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const message =
        this.state.error?.message || 'An unexpected error occurred while rendering SafeCircle.';

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#FFF9FC] via-[#F7F1FF] to-[#FFF5F0] text-[#493B59]">
          <div className="pastel-card max-w-md w-full p-8 text-center space-y-5 border border-[#EFE4EE]">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FFDFDA] border border-[#F5B7AC] flex items-center justify-center text-[#C83752]">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-xl font-bold text-[#493B59]">
                Something went wrong
              </h1>
              <p className="text-xs text-[#6E5F7E] leading-relaxed break-words">
                {message}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
