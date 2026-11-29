import { batteryTone } from '../../utils/tones'

const barColor = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  neutral: 'bg-slate-500',
}

export default function BatteryBar({ percent }) {
  const safe = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${barColor[batteryTone(safe)]}`}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}