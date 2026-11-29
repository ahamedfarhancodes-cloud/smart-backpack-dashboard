import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Bell, Lock, Activity, Zap, TrendingUp, History } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusCard from '../components/StatusCard'
import Card from '../components/ui/Card'
import ChartCard from '../components/charts/ChartCard'
import {
  AXIS,
  BAR_CURSOR,
  COLORS,
  GRID,
  LEGEND,
  MARGIN,
  TOOLTIP,
} from '../components/charts/chartTheme'
import { useDevice } from '../hooks/useDevice'
import { getEventMeta } from '../data/eventTypes'
import {
  PRESETS,
  bucketUnit,
  buildBuckets,
  computeStats,
  filterByRange,
  getRange,
  summarizeBuckets,
} from '../utils/analytics'

const dateInputClass =
  'rounded-lg border border-line bg-slate-900 px-3 py-1.5 text-sm text-slate-200 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-sky-500'

export default function Analytics() {
  const { events, device } = useDevice()
  const [preset, setPreset] = useState('7d')
  const [custom, setCustom] = useState({ from: '', to: '' })

  // "now", rounded down to the minute so the charts do not recalculate every second
  const now = Math.floor(device.clock / 60000) * 60000
  const range = getRange(preset, custom, now)
  const { start, end } = range

  // The pipeline: filter by date -> make buckets -> count -> statistics
  const filtered = useMemo(() => filterByRange(events, start, end), [events, start, end])
  const buckets = useMemo(() => buildBuckets(start, end), [start, end])
  const series = useMemo(() => summarizeBuckets(filtered, buckets), [filtered, buckets])
  const stats = useMemo(() => computeStats(filtered, series), [filtered, series])

  const unit = bucketUnit(start, end)

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Trends, theft attempts and battery history, calculated from the event log."
      />

      {/* ---- Date filter ---- */}
      <Card className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex flex-wrap rounded-lg border border-line bg-slate-900 p-1">
            {[...PRESETS, { key: 'custom', label: 'Custom range' }].map((p) => (
              <button
                key={p.key}
                onClick={() => setPreset(p.key)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  preset === p.key
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
              <label className="flex items-center gap-2">
                From
                <input
                  type="date"
                  value={custom.from}
                  onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
                  className={dateInputClass}
                />
              </label>
              <label className="flex items-center gap-2">
                To
                <input
                  type="date"
                  value={custom.to}
                  onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
                  className={dateInputClass}
                />
              </label>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {new Date(start).toLocaleDateString()} to {new Date(end).toLocaleDateString()} ·{' '}
          {filtered.length} events · grouped by {unit}
        </p>
        {preset === 'custom' && !range.valid && (
          <p className="mt-1 text-xs text-amber-400">
            Pick both dates (From must not be after To). Showing the last 7 days meanwhile.
          </p>
        )}
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-slate-500">
            No events in this period. Try a longer range, load sample history, or trigger a scenario from the Simulator.
          </p>
        </Card>
      ) : (
        <>
          {/* ---- Summary statistics ---- */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatusCard
              title="Events in period"
              icon={Bell}
              value={stats.total}
              hint="All event types"
            />
            <StatusCard
              title="Threat events"
              icon={Lock}
              value={stats.threats}
              tone="danger"
              hint="Openings, movements, theft attempts"
            />
            <StatusCard
              title="High or critical"
              icon={Activity}
              value={stats.serious}
              tone="warning"
              hint="Events that need attention"
            />
            <StatusCard
              title="Alarms triggered"
              icon={Zap}
              value={stats.alarms}
              hint="Times the buzzer started"
            />
            <StatusCard
              title={unit === 'hour' ? 'Busiest hour' : 'Busiest day'}
              icon={TrendingUp}
              value={stats.busiest ? stats.busiest.label : 'None'}
              tone="info"
              hint={stats.busiest ? `${stats.busiest.total} events` : undefined}
            />
            <StatusCard
              title="Most common event"
              icon={History}
              value={stats.topType ? getEventMeta(stats.topType.type).label : 'None'}
              hint={stats.topType ? `${stats.topType.count} times` : undefined}
            />
          </div>

          {/* ---- Charts ---- */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <ChartCard title="Security events over time" subtitle={`Events per ${unit}`}>
              <LineChart data={series} margin={MARGIN}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis allowDecimals={false} {...AXIS} />
                <Tooltip {...TOOLTIP} />
                <Legend {...LEGEND} />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="All events"
                  stroke={COLORS.total}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="threats"
                  name="Threat events"
                  stroke={COLORS.threat}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartCard>

            <ChartCard title="Theft attempts" subtitle={`Violent snatch-type movements per ${unit}`}>
              <BarChart data={series} margin={MARGIN}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis allowDecimals={false} {...AXIS} />
                <Tooltip {...TOOLTIP} cursor={BAR_CURSOR} />
                <Bar
                  dataKey="thefts"
                  name="Theft attempts"
                  fill={COLORS.threat}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="Opening vs. movement detections"
              subtitle="Reed switch openings compared with MPU6050 movement alerts"
            >
              <BarChart data={series} margin={MARGIN}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis allowDecimals={false} {...AXIS} />
                <Tooltip {...TOOLTIP} cursor={BAR_CURSOR} />
                <Legend {...LEGEND} />
                <Bar
                  dataKey="openings"
                  name="Unauthorized openings"
                  fill={COLORS.threat}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="movements"
                  name="Suspicious movements"
                  fill={COLORS.movement}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="Battery level history"
              subtitle="Average battery reported by events in each period"
            >
              <LineChart data={series} margin={MARGIN}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis domain={[0, 100]} unit="%" {...AXIS} />
                <Tooltip {...TOOLTIP} formatter={(value) => [`${value}%`, 'Battery']} />
                <Line
                  type="monotone"
                  dataKey="battery"
                  name="Battery"
                  stroke={COLORS.battery}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartCard>

            <ChartCard
              className="lg:col-span-2"
              title="Device activity trends"
              subtitle="All events stacked by category"
            >
              <AreaChart data={series} margin={MARGIN}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis allowDecimals={false} {...AXIS} />
                <Tooltip {...TOOLTIP} />
                <Legend {...LEGEND} />
                <Area
                  type="monotone"
                  dataKey="threats"
                  name="Threats"
                  stackId="activity"
                  stroke={COLORS.threat}
                  fill={COLORS.threat}
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="alarmEvents"
                  name="Alarm"
                  stackId="activity"
                  stroke={COLORS.alarm}
                  fill={COLORS.alarm}
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="access"
                  name="Bag access"
                  stackId="activity"
                  stroke={COLORS.access}
                  fill={COLORS.access}
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="system"
                  name="System"
                  stackId="activity"
                  stroke={COLORS.system}
                  fill={COLORS.system}
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ChartCard>
          </div>
        </>
      )}
    </>
  )
}