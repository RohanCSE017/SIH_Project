import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-rose-950 border border-rose-500 rounded-lg text-white m-4 z-[9999] relative">
          <h2 className="text-xl font-bold mb-2">Something went wrong.</h2>
          <p className="text-sm font-mono whitespace-pre-wrap bg-black/50 p-2 rounded">
            {this.state.error && this.state.error.toString()}
          </p>
          <details className="mt-2 text-xs text-rose-300">
            <summary>Stack Trace</summary>
            <pre className="mt-2 p-2 bg-black/50 rounded overflow-auto">
              {this.state.errorInfo && this.state.errorInfo.componentStack}
            </pre>
          </details>
          <button 
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-4 py-2 bg-rose-600 rounded"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
