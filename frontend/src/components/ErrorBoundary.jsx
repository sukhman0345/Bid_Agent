import React, { Component } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an uncaught error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="glass-panel border border-rose-500/20 bg-rose-950/5 rounded-2xl p-8 flex flex-col items-center justify-center text-center min-h-[300px] my-4 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[15rem] h-[15rem] bg-rose-500/5 rounded-full blur-[80px] pointer-events-none"></div>
          
          <AlertCircle className="w-12 h-12 text-rose-400 mb-4 animate-[bounce_2s_infinite]" />
          
          <h3 className="text-base font-bold text-white font-outfit tracking-wide">
            Something went wrong
          </h3>
          
          <p className="text-xs text-gray-400 mt-2 max-w-sm leading-normal">
            An unexpected error occurred in the proposal generation panel. You can try refreshing the section.
          </p>

          {this.state.error && (
            <div className="mt-4 max-h-24 overflow-y-auto text-left text-[10px] text-rose-300 bg-rose-950/20 border border-rose-500/10 p-3 rounded-xl font-mono leading-normal w-full max-w-sm break-words scrollbar-thin">
              {this.state.error.toString()}
            </div>
          )}

          <button
            onClick={this.handleReset}
            className="mt-6 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-950/20"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reload Section
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
