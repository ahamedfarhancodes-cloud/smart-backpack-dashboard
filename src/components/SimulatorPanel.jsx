import { useEffect } from 'react'
import { X, Play, Square } from 'lucide-react'
import { useDevice } from '../hooks/useDevice'
import { scenarios } from '../services/scenarios'
import Badge from './ui/Badge'

const groups = [
  { key: 'demo', title: 'Guided demo' },
  { key: 'theft', title: 'Theft scenarios' },
  { key: 'normal', title: 'Normal activity' },
  { key: 'conditions', title: 'Device conditions' },
]

const chipBase = 'rounded-md px-2 py-1 text-xs'
const stateChip = `${chipBase} bg-slate-900 text-slate-300`
const alarmChip = `${chipBase} bg-red-500/20 text-red-300`
const queueChip = `${chipBase} bg-amber-500/20 text-amber-300`

export default function SimulatorPanel({ open, onClose }) {
  const {
    mode,
    device,
    running,
    busy,
    queuedCount,
    autoEvents,
    setAutoEvents,
    runScenario,
    stopScenario,
    resetSimulation,
    loadSampleHistory,
  } = useDevice()

  // Close with the Escape key
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const handleReset = () => {
    const message =
      mode === 'supabase'
        ? 'Delete all simulated events from the database and reset the simulated device?'
        : 'Reset the simulation and clear its events?'
    if (window.confirm(message)) resetSimulation()
  }

  const handleSample = () => {
    if (
      mode !== 'supabase' ||
      window.confirm('Add about a week of sample history (around 100 events) to your database?')
    ) {
      loadSampleHistory()
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 sm:hidden" onClick={onClose} />
      <aside
        aria-label="Simulator controls"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-sm overflow-y-auto border-l border-line bg-panel p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Simulator controls</h2>
          <button
            onClick={onClose}
            aria-label="Close simulator"
            className="text-slate-400 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone="warning">Simulated data</Badge>
          <span className="text-xs text-slate-400">
            {running ? `Running: ${scenarios[running]?.label ?? running}` : 'Idle'}
          </span>
          {running && (
            <button
              onClick={stopScenario}
              className="ml-auto flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-slate-200 hover:bg-slate-800"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {mode === 'supabase'
            ? 'Events created here are saved in your Supabase database.'
            : 'Local mode: events live in this browser only.'}
        </p>

        {/* A tiny live view, so you can see the effect of a button without leaving the panel */}
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Current device state">
          <span className={stateChip}>{device.armed ? 'Armed' : 'Disarmed'}</span>
          <span className={stateChip}>Bag {device.reedOpen ? 'open' : 'closed'}</span>
          <span className={stateChip}>{device.online ? 'Wi-Fi on' : 'Wi-Fi off'}</span>
          <span className={device.alarmOn ? alarmChip : stateChip}>
            {device.alarmOn ? 'Alarm ringing' : 'Alarm silent'}
          </span>
          {queuedCount > 0 && (
            <span className={queueChip}>
              {queuedCount} event{queuedCount === 1 ? '' : 's'} waiting to send
            </span>
          )}
        </div>

        {groups.map((group) => {
          const compact = group.key === 'conditions'
          const items = Object.entries(scenarios).filter(([, s]) => s.group === group.key)
          return (
            <div key={group.key} className="mt-6">
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                {group.title}
              </h3>
              <div className={compact ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                {items.map(([key, scenario]) => {
                  const locked = scenario.kind === 'scenario' && running !== null
                  const isRunning = running === key
                  return (
                    <button
                      key={key}
                      onClick={() => runScenario(key)}
                      disabled={locked}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 ${
                        isRunning ? 'border-sky-500/60 bg-sky-500/10' : 'border-line bg-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {group.key === 'demo' && <Play className="h-3.5 w-3.5 text-sky-400" />}
                        {scenario.label}
                      </span>
                      {!compact && (
                        <span className="mt-0.5 block text-xs text-slate-500">{scenario.help}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}

        <div className="mt-6 space-y-3 border-t border-line pt-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={autoEvents}
              onChange={(e) => setAutoEvents(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-sky-500"
            />
            <span>
              Random background activity
              <span className="block text-xs text-slate-500">
                Occasional walking, bumps or shaking. Off by default so a demo stays predictable.
              </span>
            </span>
          </label>
          <button
            onClick={handleSample}
            disabled={busy}
            className="w-full rounded-lg border border-line bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            Load sample history (about a week)
          </button>
          <button
            onClick={handleReset}
            disabled={busy}
            className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-40"
          >
            Reset simulation and clear simulated events
          </button>
        </div>
      </aside>
    </>
  )
}
