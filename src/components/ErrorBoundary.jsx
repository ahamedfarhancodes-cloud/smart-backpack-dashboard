import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'

// Catches a crash inside one page so the rest of the app (sidebar, alerts, simulator)
// keeps working. Without this, one bad value would blank the whole screen.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="mx-auto mt-10 max-w-lg rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-400" />
        <h2 className="mt-3 text-lg font-semibold text-slate-100">Something went wrong on this page</h2>
        <p className="mt-2 text-sm text-slate-300">
          The rest of the dashboard is still running. You can try the page again or go back to the
          overview.
        </p>
        <p className="mt-2 break-words font-mono text-xs text-red-300">
          {String(this.state.error?.message ?? this.state.error)}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            onClick={() => this.setState({ error: null })}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400"
          >
            Try again
          </button>
          <a
            href="/"
            className="rounded-lg border border-line px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
          >
            Go to overview
          </a>
        </div>
      </div>
    )
  }
}
