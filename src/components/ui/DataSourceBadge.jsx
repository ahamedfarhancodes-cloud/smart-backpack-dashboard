import { DATA_SOURCE_LABEL, HARDWARE_CONNECTED } from '../../config'
import Badge from './Badge'

// Says clearly whether what you are looking at is simulated or from a real device.
export default function DataSourceBadge({ compact = false }) {
  if (compact) {
    return <Badge tone={HARDWARE_CONNECTED ? 'success' : 'warning'}>{HARDWARE_CONNECTED ? 'Live' : 'Simulated'}</Badge>
  }
  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        HARDWARE_CONNECTED
          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-400'
      }`}
    >
      <span className="sm:hidden">{HARDWARE_CONNECTED ? 'LIVE' : 'SIMULATED'}</span>
      <span className="hidden sm:inline">{DATA_SOURCE_LABEL}</span>
    </span>
  )
}
