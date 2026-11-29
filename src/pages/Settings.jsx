import PageHeader from '../components/PageHeader'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Toggle from '../components/ui/Toggle'
import SettingRow from '../components/ui/SettingRow'
import { useDevice } from '../hooks/useDevice'
import { THRESHOLDS, THEFT_THRESHOLD } from '../services/simulator'

const SENSITIVITIES = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
]

const SENSITIVITY_NOTES = {
  low: 'Only strong jerks trigger an alert. Fewest false alarms, but a gentle thief may be missed.',
  medium: 'Balanced. Ordinary walking is ignored and shaking is detected.',
  high: 'Even walking can trigger an alert. Catches almost everything, but gives false alarms.',
}

const NOTIFICATION_OPTIONS = [
  { key: 'telegram', title: 'Alerts (master switch)', desc: 'Turns pop-up alerts and the Notifications page on or off. Phone delivery, such as Telegram, is future work.' },
  { key: 'openings', title: 'Unauthorized openings', desc: 'Bag opened while armed.' },
  { key: 'movement', title: 'Suspicious movement', desc: 'Movement above the sensitivity threshold.' },
  { key: 'theft', title: 'Theft attempts and alarms', desc: 'Violent snatch-type movement, and whenever the buzzer starts.' },
  { key: 'battery', title: 'Low battery', desc: 'Battery below the level set below.' },
  { key: 'connectivity', title: 'Wi-Fi lost or restored', desc: 'Connection changes.' },
]

const selectClass =
  'rounded-lg border border-line bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500'

const buttonClass =
  'rounded-lg border border-line bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40'

export default function Settings() {
  const {
    mode,
    device,
    settings,
    running,
    busy,
    updateSettings,
    resetSettings,
    runScenario,
    setSimulatorOpen,
    loadSampleHistory,
    resetSimulation,
  } = useDevice()

  const setNotification = (key, value) =>
    updateSettings({ notifications: { ...settings.notifications, [key]: value } })

  return (
    <>
      <PageHeader
        title="Device Settings"
        description={
          mode === 'supabase'
            ? 'Changes apply immediately and are saved to your Supabase account.'
            : 'Changes apply immediately and are saved in this browser.'
        }
      />

      <div className="space-y-6">
        {/* ---- Arm / disarm ---- */}
        <Card
          title="Arm and disarm"
          action={
            <Badge tone={device.armed ? 'success' : 'warning'}>
              {device.armed ? 'Armed' : 'Disarmed'}
            </Badge>
          }
        >
          <p className="text-sm text-slate-400">
            While armed, opening the bag or strong movement raises alerts. Disarm before opening
            the bag yourself.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className={buttonClass}
              disabled={device.armed}
              onClick={() => runScenario('arm')}
            >
              Arm
            </button>
            <button
              className={buttonClass}
              disabled={!device.armed}
              onClick={() => runScenario('disarm')}
            >
              Disarm
            </button>
          </div>
        </Card>

        {/* ---- Motion sensitivity ---- */}
        <Card title="Motion sensitivity">
          <div className="inline-flex rounded-lg border border-line bg-slate-900 p-1">
            {SENSITIVITIES.map((s) => (
              <button
                key={s.key}
                onClick={() => updateSettings({ sensitivity: s.key })}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  settings.sensitivity === s.key
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-300">
            Suspicious above <span className="font-mono">{THRESHOLDS[settings.sensitivity]} g</span> · theft attempt above <span className="font-mono">{THEFT_THRESHOLD} g</span>
          </p>
          <p className="mt-1 text-sm text-slate-400">{SENSITIVITY_NOTES[settings.sensitivity]}</p>
        </Card>

        {/* ---- Alarm controls ---- */}
        <Card title="Alarm controls">
          <div className="divide-y divide-line">
            <SettingRow
              title="Grace period"
              description="How long an open, armed bag waits before the alarm sounds."
            >
              <select
                className={selectClass}
                value={settings.gracePeriod}
                onChange={(e) => updateSettings({ gracePeriod: Number(e.target.value) })}
              >
                {[5, 10, 15, 30].map((s) => (
                  <option key={s} value={s}>
                    {s} seconds
                  </option>
                ))}
              </select>
            </SettingRow>
            <SettingRow
              title="Alarm duration"
              description="How long the buzzer rings before it stops by itself."
            >
              <select
                className={selectClass}
                value={settings.alarmDuration}
                onChange={(e) => updateSettings({ alarmDuration: Number(e.target.value) })}
              >
                {[10, 30, 60, 120].map((s) => (
                  <option key={s} value={s}>
                    {s} seconds
                  </option>
                ))}
              </select>
            </SettingRow>
            <SettingRow
              title="Manual alarm controls"
              description="Silence a ringing alarm, or run a 3-second test."
            >
              <div className="flex gap-3">
                <button
                  className={buttonClass}
                  disabled={!device.alarmOn}
                  onClick={() => runScenario('stopAlarm')}
                >
                  Silence alarm
                </button>
                <button
                  className={buttonClass}
                  disabled={running !== null || device.alarmOn}
                  onClick={() => runScenario('testAlarm')}
                >
                  Test alarm
                </button>
              </div>
            </SettingRow>
          </div>
        </Card>

        {/* ---- Notification preferences ---- */}
        <Card title="Notification preferences">
          <div className="divide-y divide-line">
            {NOTIFICATION_OPTIONS.map((option) => (
              <SettingRow key={option.key} title={option.title} description={option.desc}>
                <Toggle
                  label={option.title}
                  checked={settings.notifications[option.key]}
                  onChange={(value) => setNotification(option.key, value)}
                />
              </SettingRow>
            ))}
          </div>
        </Card>

        {/* ---- Device configuration ---- */}
        <Card title="Device configuration">
          <div className="divide-y divide-line">
            <SettingRow title="Device name" description="Shown on the monitoring page.">
              <input
                type="text"
                maxLength={24}
                value={settings.deviceName}
                onChange={(e) => updateSettings({ deviceName: e.target.value })}
                className={`${selectClass} w-48`}
              />
            </SettingRow>
            <SettingRow
              title="Low battery warning level"
              description="A warning event is created when the battery falls to this level."
            >
              <select
                className={selectClass}
                value={settings.lowBatteryLevel}
                onChange={(e) => updateSettings({ lowBatteryLevel: Number(e.target.value) })}
              >
                {[10, 15, 20, 25, 30].map((p) => (
                  <option key={p} value={p}>
                    {p}%
                  </option>
                ))}
              </select>
            </SettingRow>
            <SettingRow title="Restore defaults" description="Resets every setting on this page.">
              <button className={buttonClass} onClick={resetSettings}>
                Restore defaults
              </button>
            </SettingRow>
          </div>
        </Card>

        {/* ---- Demo data ---- */}
        <Card title="Demo and simulator tools">
          <div className="divide-y divide-line">
            <SettingRow
              title="Simulator controls"
              description="Open the panel with theft scenarios, normal activity and the guided demo."
            >
              <button className={buttonClass} onClick={() => setSimulatorOpen(true)}>
                Open simulator
              </button>
            </SettingRow>
            <SettingRow
              title="Sample history"
              description="Adds about a week of believable events so Analytics and Event History have data."
            >
              <button
                className={buttonClass}
                disabled={busy}
                onClick={() => {
                  if (mode !== 'supabase' || window.confirm('Add about 100 sample events to your database?')) {
                    loadSampleHistory()
                  }
                }}
              >
                Load sample history
              </button>
            </SettingRow>
            <SettingRow
              title="Reset simulation"
              description={
                mode === 'supabase'
                  ? 'Deletes simulated events from the database and restarts the simulated device.'
                  : 'Clears the simulated events and restarts the simulated device.'
              }
            >
              <button
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Reset the simulation and delete the simulated events?')) resetSimulation()
                }}
              >
                Reset simulation
              </button>
            </SettingRow>
          </div>
        </Card>
      </div>
    </>
  )
}
