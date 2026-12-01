import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ZanFest ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFC] text-[#111019] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6E4EE] p-8">
            <p className="text-xs font-mono text-violet-700 mb-2">ZanFest Recovery</p>
            <h1 className="text-2xl font-semibold tracking-tight mb-3">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#4B485E] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors"
            >
              Reload ZanFest
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
