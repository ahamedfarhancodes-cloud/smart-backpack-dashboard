import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useDevice } from '../hooks/useDevice'
import { getEventMeta } from '../data/eventTypes'

const border = {
  low: 'border-sky-500/40',
  medium: 'border-amber-500/50',
  high: 'border-red-500/50',
  critical: 'border-red-500/70',
}

// Pop-up alerts for new events you chose to be alerted about (Settings, Notification preferences)
export default function ToastHost() {
  const { toasts, dismissToast } = useDevice()
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4"
    >
      {toasts.map(({ key, event }) => (
        <div
          key={key}
          role="status"
          className={`pointer-events-auto w-full max-w-sm rounded-xl border bg-slate-900 p-3 shadow-2xl ${
            border[event.severity] ?? border.low
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-100">{getEventMeta(event.type).label}</p>
              <p className="mt-0.5 text-xs text-slate-400">{event.description}</p>
              <Link to="/notifications" className="mt-1 inline-block text-xs text-sky-400 hover:text-sky-300">
                View in Notifications
              </Link>
            </div>
            <button
              onClick={() => dismissToast(key)}
              aria-label="Dismiss alert"
              className="text-slate-500 hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
