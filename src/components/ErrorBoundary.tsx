import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import { PastelIconOrb } from './PastelDecor';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error): void {
    console.error('SAFECIRCLE ErrorBoundary caught:', error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      let readable = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) readable = parsed.error;
      } catch {
        // non-JSON message
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FFFCFA] text-[#493B59]">
          <div className="max-w-md w-full pastel-card-glass p-7 space-y-4 text-center">
            <div className="flex flex-col items-center gap-3">
              <PastelIconOrb tone="peach" size="lg">
                <ShieldAlert className="w-7 h-7" />
              </PastelIconOrb>
              <h1 className="font-display text-xl font-semibold text-[#493B59]">
                Something interrupted SafeCircle
              </h1>
            </div>
            <p className="text-sm text-[#6E5F7E] leading-relaxed break-words">
              {readable}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-full pastel-btn-primary px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload SafeCircle
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
