import { BellRing, Timer } from 'lucide-react'
import { useDevice } from '../hooks/useDevice'
import { formatCountdown } from '../utils/format'

const btn =
  'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40'

// Always visible, whatever page you are on:
//  - RED while the alarm is sounding
//  - AMBER during the grace period (bag opened while armed, alarm not yet sounding)
export default function AlarmBanner() {
  const { device, settings, runScenario } = useDevice()

  if (device.alarmOn) {
    const left = settings.alarmDuration - (device.clock - (device.alarmSince ?? device.clock)) / 1000
    return (
      <div role="alert" className="animate-pulse border-b border-red-500/40 bg-red-600/20 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <BellRing className="h-5 w-5 shrink-0 text-red-400" />
          <p className="flex-1 text-sm font-semibold text-red-200">
            ALARM: the buzzer is sounding
            <span className="ml-2 font-normal text-red-300">
              stops automatically in {formatCountdown(left)}
            </span>
          </p>
          <button
            onClick={() => runScenario('stopAlarm')}
            className={`${btn} border-red-400/50 bg-red-500/20 text-red-100 hover:bg-red-500/30`}
          >
            Silence alarm
          </button>
        </div>
      </div>
    )
  }

  if (device.graceSince && device.armed && device.reedOpen) {
    const left = settings.gracePeriod - (device.clock - device.graceSince) / 1000
    return (
      <div role="status" className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Timer className="h-5 w-5 shrink-0 text-amber-400" />
          <p className="flex-1 text-sm font-medium text-amber-200">
            Bag opened while armed. Alarm sounds in {formatCountdown(left)} unless you disarm or
            close it.
          </p>
          <button
            onClick={() => runScenario('disarm')}
            className={`${btn} border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30`}
          >
            Disarm
          </button>
          <button
            onClick={() => runScenario('closeBag')}
            className={`${btn} border-amber-400/50 text-amber-100 hover:bg-amber-500/20`}
          >
            Close bag (simulated)
          </button>
        </div>
      </div>
    )
  }

  return null
}
