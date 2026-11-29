import { Link } from 'react-router-dom'
import { MapPinOff, Wifi, Clock, ShieldAlert, Battery } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusCard from '../components/StatusCard'
import Card from '../components/ui/Card'
import { useDevice } from '../hooks/useDevice'
import { getEventMeta } from '../data/eventTypes'
import { batteryTone, signalLabel } from '../utils/tones'
import { formatDateTime, timeAgo } from '../utils/format'

export default function Location() {
  const { device, events, settings } = useDevice()

  // The newest threat event, if any
  const lastThreat = events.find((e) => getEventMeta(e.type).category === 'threat')
  const battery = Math.round(device.battery)

  return (
    <>
      <PageHeader
        title="Last Known Status"
        description="Where the backpack was last heard from. This prototype has no GPS, so it cannot show a map position."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          title="Last contact"
          icon={Clock}
          value={timeAgo(device.lastSeen, device.clock)}
          tone={device.online ? 'info' : 'warning'}
          hint={new Date(device.lastSeen).toLocaleTimeString()}
        />
        <StatusCard
          title="Connection"
          icon={Wifi}
          value={device.online ? 'Online' : 'Offline'}
          tone={device.online ? 'success' : 'danger'}
          hint={device.online ? `${signalLabel(device.rssi)} signal (${device.rssi} dBm)` : 'Not reachable right now'}
        />
        <StatusCard
          title="Battery at last contact"
          icon={Battery}
          value={battery}
          unit="%"
          tone={batteryTone(battery)}
        />
        <StatusCard
          title="Last threat"
          icon={ShieldAlert}
          value={lastThreat ? timeAgo(lastThreat.timestamp, device.clock) : 'None'}
          tone={lastThreat ? 'danger' : 'success'}
          hint={lastThreat ? getEventMeta(lastThreat.type).label : 'No threats recorded'}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Position">
          <div className="flex flex-col items-center py-6 text-center">
            <MapPinOff className="h-12 w-12 text-slate-600" />
            <p className="mt-3 text-base font-semibold text-slate-200">GPS tracking is not part of this prototype</p>
            <p className="mt-2 max-w-sm text-sm text-slate-400">
              The hardware list (ESP32, MPU6050, reed switch, buzzer) has no GPS module, so no
              coordinates exist. Showing an invented position would be misleading, so none is shown.
            </p>
            {lastThreat && (
              <p className="mt-4 rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-400">
                Last threat: {lastThreat.description} on {formatDateTime(lastThreat.timestamp)} ({settings.deviceName})
              </p>
            )}
            <Link to="/history" className="mt-4 text-sm text-sky-400 hover:text-sky-300">
              See the full event history
            </Link>
          </div>
        </Card>

        <Card title="How location tracking could be added">
          <ol className="list-decimal space-y-3 pl-5 text-sm text-slate-400">
            <li>
              <span className="text-slate-200">Add a GPS module</span> (such as a u-blox NEO-6M) to
              the ESP32 over a serial connection.
            </li>
            <li>
              <span className="text-slate-200">Send latitude and longitude</span> with every
              heartbeat and with each security event, as two extra columns in the database.
            </li>
            <li>
              <span className="text-slate-200">Draw it on a map</span> on this page, with the trail
              of recent positions and the position at the time of a theft attempt.
            </li>
            <li>
              <span className="text-slate-200">Cover indoor gaps:</span> GPS is weak inside
              buildings, so the last Wi-Fi network seen can serve as a rough fallback.
            </li>
          </ol>
          <p className="mt-4 text-xs text-slate-500">
            Trade-offs to mention in a viva: more battery drain, extra cost, and privacy (location
            history is sensitive data that must be protected).
          </p>
        </Card>
      </div>
    </>
  )
}
