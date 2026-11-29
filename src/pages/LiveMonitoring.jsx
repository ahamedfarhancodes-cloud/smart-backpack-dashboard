import {
  ShieldCheck,
  Lock,
  Bell,
  Wifi,
  Activity,
  Clock,
  Thermometer,
  RotateCw,
  Inbox,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusCard from '../components/StatusCard'
import MovementChart from '../components/MovementChart'
import Card from '../components/ui/Card'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import { useDevice } from '../hooks/useDevice'
import { THRESHOLDS, THEFT_THRESHOLD, POSE_LABELS } from '../services/simulator'
import { signalLabel } from '../utils/tones'
import { formatCountdown, timeAgo } from '../utils/format'

const MOTION = {
  still: { label: 'Still', tone: 'success' },
  walking: { label: 'Walking', tone: 'info' },
  suspicious: { label: 'Suspicious', tone: 'warning' },
  violent: { label: 'Violent', tone: 'danger' },
}

export default function LiveMonitoring() {
  const { device, readings, settings, queuedCount, runScenario } = useDevice()

  const threshold = THRESHOLDS[settings.sensitivity] ?? THRESHOLDS.medium
  const motion = MOTION[device.motion] ?? MOTION.still
  const intensity = Number.isFinite(device.intensity) ? device.intensity : 0

  const securityValue = device.alarmOn ? 'ALARM' : device.armed ? 'Armed' : 'Disarmed'
  const securityTone = device.alarmOn ? 'danger' : device.armed ? 'success' : 'warning'

  // An open bag is only dangerous while the device is armed
  const reedTone = !device.reedOpen ? 'success' : device.armed ? 'danger' : 'warning'

  const graceLeft =
    device.graceSince && device.armed && device.reedOpen
      ? settings.gracePeriod - (device.clock - device.graceSince) / 1000
      : null

  return (
    <>
      <PageHeader
        title="Live Security Monitoring"
        description={`${settings.deviceName}: sensor readings update every second.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatusCard
          title="Security status"
          icon={ShieldCheck}
          value={securityValue}
          tone={securityTone}
          hint={
            graceLeft !== null
              ? `Alarm in ${formatCountdown(graceLeft)} unless disarmed`
              : device.armed
                ? 'Monitoring is active'
                : 'Monitoring is off'
          }
        />
        <StatusCard
          title="Reed switch (zipper)"
          icon={Lock}
          value={device.reedOpen ? 'Open' : 'Closed'}
          tone={reedTone}
          hint={device.reedOpen ? 'Magnet apart: bag is open' : 'Magnet in range: bag is closed'}
        />
        <StatusCard
          title="Movement (MPU6050)"
          icon={Activity}
          value={motion.label}
          tone={motion.tone}
          hint={`${intensity.toFixed(2)} g now · alert above ${threshold} g`}
        />
        <StatusCard
          title="Alarm"
          icon={Bell}
          value={device.alarmOn ? 'Sounding' : 'Silent'}
          tone={device.alarmOn ? 'danger' : 'neutral'}
          hint={
            device.alarmOn
              ? `Stops automatically after ${settings.alarmDuration} s`
              : 'Buzzer is off'
          }
        />
        <StatusCard
          title="Wi-Fi"
          icon={Wifi}
          value={device.online ? 'Connected' : 'Disconnected'}
          tone={device.online ? 'success' : 'danger'}
          hint={
            device.online
              ? `${signalLabel(device.rssi)} signal (${device.rssi} dBm)`
              : 'Events are stored on the device until it reconnects'
          }
        />
        <StatusCard
          title="Last communication"
          icon={Clock}
          value={new Date(device.lastSeen).toLocaleTimeString()}
          tone={device.online ? 'info' : 'warning'}
          hint={timeAgo(device.lastSeen, device.clock)}
        />
        <StatusCard
          title="Chip temperature"
          icon={Thermometer}
          value={device.temp.toFixed(1)}
          unit="°C"
          hint="MPU6050 internal sensor"
        />
        <StatusCard
          title="Bag orientation"
          icon={RotateCw}
          value={POSE_LABELS[device.pose] ?? 'Unknown'}
          tone="info"
          hint="Changes which axis shows gravity"
        >
          <button
            onClick={() => runScenario('rotateBag')}
            className="rounded-md border border-line px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Rotate bag
          </button>
        </StatusCard>
        <StatusCard
          title="Stored events"
          icon={Inbox}
          value={queuedCount}
          tone={queuedCount > 0 ? 'warning' : 'neutral'}
          hint={
            queuedCount > 0
              ? 'Waiting for Wi-Fi: will be delivered on reconnect'
              : 'Nothing waiting to be sent'
          }
        />
      </div>

      <Card className="mt-6" title="MPU6050 raw reading" action={<DataSourceBadge compact />}>
        <div className="grid grid-cols-3 gap-3 text-center">
          {['x', 'y', 'z'].map((axis) => (
            <div key={axis} className="rounded-lg bg-slate-900 p-3">
              <p className="text-xs uppercase text-slate-500">{axis} axis</p>
              <p className="mt-1 font-mono text-base text-slate-100 sm:text-lg">
                {device.accel[axis].toFixed(2)} <span className="text-xs text-slate-500">g</span>
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          At rest, gravity (1 g) shows on whichever axis points down: Z when the bag is upright, X
          when it lies on its side. The device subtracts a slow-moving estimate of gravity, so tipping
          the bag is not mistaken for movement; only real shaking counts.
        </p>
      </Card>

      <Card
        className="mt-6"
        title="Movement intensity, last 60 seconds"
        action={<DataSourceBadge compact />}
      >
        <MovementChart readings={readings} sensitivity={settings.sensitivity} />
        <p className="mt-3 text-xs text-slate-500">
          The amber line is the alert threshold for the current sensitivity ({threshold} g). Above the
          red line ({THEFT_THRESHOLD} g) a movement counts as a theft attempt. A single spike is
          ignored: two of the last three readings must exceed the line. Change sensitivity in Settings.
        </p>
      </Card>
    </>
  )
}
