import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  Wifi,
  Battery,
  Zap,
  Bell,
  Lock,
  Activity,
  Clock,
  Timer,
  Wrench,
  History,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusCard from '../components/StatusCard'
import EmptyState from '../components/EmptyState'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import BatteryBar from '../components/ui/BatteryBar'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import ChartCard from '../components/charts/ChartCard'
import { AXIS, BAR_CURSOR, COLORS, GRID, MARGIN, TOOLTIP } from '../components/charts/chartTheme'
import { useDevice } from '../hooks/useDevice'
import { getEventMeta } from '../data/eventTypes'
import { batteryTone, signalLabel, toneForSeverity } from '../utils/tones'
import { formatUptime, timeAgo } from '../utils/format'
import { buildBuckets, filterByRange, summarizeBuckets } from '../utils/analytics'

const DAY = 24 * 3600 * 1000
const actionButton =
  'rounded-lg border border-line bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40'

export default function Overview() {
  const { device, events, stats, settings, runScenario, setSimulatorOpen, loadSampleHistory, busy } =
    useDevice()
  const battery = Math.round(device.battery)

  const state = device.alarmOn
    ? { value: 'ALARM', tone: 'danger', hint: 'Buzzer is sounding', Icon: ShieldAlert }
    : device.armed
      ? { value: 'Armed', tone: 'success', hint: 'Monitoring is active', Icon: ShieldCheck }
      : { value: 'Disarmed', tone: 'warning', hint: 'Monitoring is off', Icon: ShieldOff }

  const heroStyle = {
    danger: 'border-red-500/40 bg-red-500/10',
    success: 'border-emerald-500/30 bg-emerald-500/10',
    warning: 'border-amber-500/30 bg-amber-500/10',
  }[state.tone]
  const heroText = { danger: 'text-red-300', success: 'text-emerald-300', warning: 'text-amber-300' }[
    state.tone
  ]

  // Threat events per day for the last 7 days (the "now" is rounded so it does not recalculate each second)
  const now = Math.floor(device.clock / 60000) * 60000
  const week = useMemo(() => {
    const start = now - 7 * DAY
    const inRange = filterByRange(events, start, now)
    return summarizeBuckets(inRange, buildBuckets(start, now))
  }, [events, now])

  const recent = events.slice(0, 6)

  return (
    <>
      <PageHeader
        title="Overview"
        description="Security status and recent activity at a glance."
      />

      {/* ---- Status hero with quick controls ---- */}
      <div className={`mb-6 rounded-xl border p-5 ${heroStyle}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <state.Icon className={`h-10 w-10 shrink-0 ${heroText}`} />
            <div>
              <p className={`text-xl font-semibold ${heroText}`}>
                {device.alarmOn
                  ? 'Alarm is sounding'
                  : device.armed
                    ? 'Your backpack is armed and being monitored'
                    : 'Your backpack is disarmed'}
              </p>
              <p className="mt-0.5 text-sm text-slate-400">
                {settings.deviceName} · {device.online ? 'online' : 'offline'} · battery {battery}%
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {device.armed ? (
              <button className={actionButton} onClick={() => runScenario('disarm')}>
                Disarm
              </button>
            ) : (
              <button className={actionButton} onClick={() => runScenario('arm')}>
                Arm
              </button>
            )}
            {device.alarmOn && (
              <button
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-400"
                onClick={() => runScenario('stopAlarm')}
              >
                Silence alarm
              </button>
            )}
            <button className={`${actionButton} flex items-center gap-2`} onClick={() => setSimulatorOpen(true)}>
              <Wrench className="h-4 w-4" />
              Simulator
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatusCard
          title="Security"
          icon={state.Icon}
          value={state.value}
          tone={state.tone}
          hint={state.hint}
        />
        <StatusCard
          title="Connection"
          icon={Wifi}
          value={device.online ? 'Online' : 'Offline'}
          tone={device.online ? 'success' : 'danger'}
          hint={
            device.online
              ? `${signalLabel(device.rssi)} Wi-Fi signal (${device.rssi} dBm)`
              : `Last seen ${timeAgo(device.lastSeen, device.clock)}`
          }
        />
        <StatusCard
          title="Battery"
          icon={Battery}
          value={battery}
          unit="%"
          tone={batteryTone(battery)}
          hint={battery <= settings.lowBatteryLevel ? 'Low: charge soon' : undefined}
        >
          <BatteryBar percent={battery} />
        </StatusCard>
        <StatusCard
          title="Battery voltage"
          icon={Zap}
          value={device.voltage.toFixed(2)}
          unit="V"
          hint="Li-ion range: 3.0 to 4.2 V"
        />
        <StatusCard
          title="Total security events"
          icon={Bell}
          value={stats.totalThreats}
          hint="Openings, movements and theft attempts"
        />
        <StatusCard
          title="Unauthorized openings"
          icon={Lock}
          value={stats.openings}
          tone="danger"
          hint="Reed switch triggered while armed"
        />
        <StatusCard
          title="Suspicious movements"
          icon={Activity}
          value={stats.movements}
          tone="warning"
          hint="Detected by the MPU6050"
        />
        <StatusCard
          title="Last activity"
          icon={Clock}
          value={stats.lastActivity ? timeAgo(stats.lastActivity, device.clock) : 'None'}
          tone="info"
        />
        <StatusCard
          title="Device uptime"
          icon={Timer}
          value={formatUptime(device.clock - device.bootTime)}
          hint={`Firmware ${device.firmware}`}
        />
      </div>

      {/* ---- Last 7 days ---- */}
      <div className="mt-6">
        <ChartCard title="Threat activity, last 7 days" subtitle="Threat events per day (full details in Analytics)">
          <BarChart data={week} margin={MARGIN}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} minTickGap={16} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip {...TOOLTIP} cursor={BAR_CURSOR} />
            <Bar dataKey="threats" name="Threat events" fill={COLORS.threat} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartCard>
      </div>

      {/* ---- Recent activity ---- */}
      <Card
        className="mt-6"
        title="Recent activity"
        action={
          <div className="flex items-center gap-3">
            <DataSourceBadge compact />
            <Link to="/history" className="text-xs text-sky-400 hover:text-sky-300">
              View all
            </Link>
          </div>
        }
      >
        {recent.length === 0 ? (
          <EmptyState
            icon={History}
            title="No events yet"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <button className={actionButton} onClick={() => setSimulatorOpen(true)}>
                  Open the simulator
                </button>
                <button className={actionButton} disabled={busy} onClick={loadSampleHistory}>
                  Load sample history
                </button>
              </div>
            }
          >
            Run a scenario from the Simulator, or load a week of sample history.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((event) => (
              <li key={event.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-200">
                    <span className="font-medium">{getEventMeta(event.type).label}</span>
                    <span className="text-slate-400"> · {event.description}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {event.id} · {timeAgo(event.timestamp, device.clock)}
                  </p>
                </div>
                <Badge tone={toneForSeverity(event.severity)}>{event.severity}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
