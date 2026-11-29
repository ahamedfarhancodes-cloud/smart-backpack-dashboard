import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CheckCheck,
  Lock,
  ShieldAlert,
  Wifi,
  Battery,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import { useDevice } from '../hooks/useDevice'
import { getEventMeta, isAlertEvent } from '../data/eventTypes'
import { toneForSeverity } from '../utils/tones'
import { formatDateTime, timeAgo } from '../utils/format'

const FILTERS = [
  { key: 'all', label: 'All alerts' },
  { key: 'threat', label: 'Threats' },
  { key: 'alarm', label: 'Alarms' },
  { key: 'system', label: 'Battery and Wi-Fi' },
]

const PAGE = 20

const accent = {
  low: 'border-l-sky-500',
  medium: 'border-l-amber-500',
  high: 'border-l-red-500',
  critical: 'border-l-red-600',
}

// One icon per kind of alert
function alertIcon(type, category) {
  if (type === 'low_battery') return Battery
  if (type === 'wifi_lost' || type === 'wifi_restored') return Wifi
  if (type === 'unauthorized_opening') return Lock
  if (category === 'alarm') return BellRing
  if (category === 'threat') return ShieldAlert
  return AlertTriangle
}

export default function Notifications() {
  const { events, settings, readAt, unreadCount, markAllRead, device } = useDevice()
  const [filter, setFilter] = useState('all')
  const [shown, setShown] = useState(PAGE)

  const alertsOn = settings.notifications.telegram

  // Only events you chose to be alerted about (Settings > Notification preferences)
  const alerts = useMemo(
    () => events.filter((e) => isAlertEvent(e, settings.notifications)),
    [events, settings.notifications],
  )
  const visible = useMemo(
    () => alerts.filter((e) => filter === 'all' || getEventMeta(e.type).category === filter),
    [alerts, filter],
  )

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Security alerts, newest first. New alerts also pop up on whichever page you are on."
      />

      {!alertsOn && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <span className="flex items-center gap-2">
            <BellOff className="h-4 w-4" /> Alerts are switched off, so nothing appears here.
          </span>
          <Link to="/settings" className="font-medium text-amber-100 underline">
            Turn them on in Settings
          </Link>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-lg border border-line bg-slate-900 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => {
                setFilter(f.key)
                setShown(PAGE)
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read{unreadCount > 0 ? ` (${unreadCount})` : ''}
        </button>
      </div>

      <Card className="!p-0">
        {visible.length === 0 ? (
          <EmptyState icon={BellOff} title="No alerts to show">
            {alertsOn
              ? 'Trigger a theft scenario from the Simulator and the alert will appear here straight away.'
              : 'Alerts are switched off in Settings.'}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {visible.slice(0, shown).map((e) => {
              const meta = getEventMeta(e.type)
              const Icon = alertIcon(e.type, meta.category)
              const isNew = new Date(e.timestamp).getTime() > readAt
              return (
                <li
                  key={e.id}
                  className={`flex items-start gap-3 border-l-4 p-4 ${accent[e.severity] ?? accent.low} ${
                    isNew ? 'bg-slate-900/60' : ''
                  }`}
                >
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-100">{meta.label}</p>
                      {isNew && <Badge tone="info">New</Badge>}
                      {e.simulated && <Badge tone="warning">Simulated</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-300">{e.description}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {e.id} · {formatDateTime(e.timestamp)} · {timeAgo(e.timestamp, device.clock)} · battery{' '}
                      {e.battery}%
                    </p>
                  </div>
                  <Badge tone={toneForSeverity(e.severity)}>{e.severity}</Badge>
                </li>
              )
            })}
          </ul>
        )}
        {visible.length > shown && (
          <div className="border-t border-line p-3 text-center">
            <button
              onClick={() => setShown((n) => n + PAGE)}
              className="text-sm text-sky-400 hover:text-sky-300"
            >
              Show more ({visible.length - shown} older)
            </button>
          </div>
        )}
      </Card>

      <Card className="mt-6" title="How alerts work">
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400">
          <li>
            The device (here simulated) decides what is an alert: openings while armed, strong
            movement, theft attempts, alarms, low battery and Wi-Fi changes.
          </li>
          <li>
            Choose which kinds you want in <Link to="/settings" className="text-sky-400">Settings</Link>.
            Turned-off kinds stay in Event History but do not pop up here.
          </li>
          <li>
            Alerts are shown inside this dashboard. Delivery to a phone (for example a Telegram
            message) needs a server that is only available once the real hardware is connected, so it
            is listed as future work.
          </li>
        </ul>
      </Card>
    </>
  )
}
