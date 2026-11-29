import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { THRESHOLDS, THEFT_THRESHOLD } from '../services/simulator'

export default function MovementChart({ readings, sensitivity }) {
  const threshold = THRESHOLDS[sensitivity] ?? THRESHOLDS.medium
  const data = readings.map((r) => ({
    label: r.label,
    intensity: Number((Number.isFinite(r.intensity) ? r.intensity : 0).toFixed(2)),
  }))

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#1e293b" vertical={false} />
          <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} minTickGap={48} />
          <YAxis domain={[0, 4]} stroke="#64748b" tick={{ fontSize: 11 }} unit=" g" />
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 8,
            }}
            labelStyle={{ color: '#94a3b8' }}
            formatter={(value) => [`${value} g`, 'Movement']}
          />
          <ReferenceLine
            y={threshold}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            label={{
              value: 'Alert threshold',
              fill: '#f59e0b',
              fontSize: 11,
              position: 'insideTopRight',
            }}
          />
          <ReferenceLine
            y={THEFT_THRESHOLD}
            stroke="#ef4444"
            strokeDasharray="4 4"
            label={{
              value: 'Theft threshold',
              fill: '#ef4444',
              fontSize: 11,
              position: 'insideTopRight',
            }}
          />
          <Line
            type="monotone"
            dataKey="intensity"
            stroke="#38bdf8"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}