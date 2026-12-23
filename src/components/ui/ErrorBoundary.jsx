import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log the real error so it is visible in the browser console / telemetry
    // instead of silently blanking the page.
    console.error('[App] Render error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8F4EC] px-6 text-center text-[#34291F]">
          <p className="font-serif text-2xl">Something went wrong loading this page.</p>
          <p className="font-khmer text-sm text-[#8C6B43]">បញ្ហាមួយបានកើតឡើង បើកប្រហែលខ្លឹមសារឡើងវិញ។</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="border border-[#8C6B43] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#34291F] transition-colors hover:bg-[#34291F] hover:text-[#F8F4EC]"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
