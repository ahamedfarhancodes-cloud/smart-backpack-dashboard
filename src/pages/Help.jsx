import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { scenarios } from '../services/scenarios'
import { THRESHOLDS, THEFT_THRESHOLD } from '../services/simulator'
import { useDevice } from '../hooks/useDevice'

const sections = [
  { key: 'demo', title: 'Guided demo' },
  { key: 'theft', title: 'Theft scenarios' },
  { key: 'normal', title: 'Normal activity' },
  { key: 'conditions', title: 'Device conditions' },
]

function Section({ title, children, open = false }) {
  return (
    <details open={open} className="group rounded-xl border border-line bg-panel">
      <summary className="cursor-pointer list-none px-5 py-4 text-sm font-medium text-slate-200 hover:text-white">
        <span className="mr-2 text-sky-400 group-open:hidden">+</span>
        <span className="mr-2 hidden text-sky-400 group-open:inline">−</span>
        {title}
      </summary>
      <div className="space-y-3 px-5 pb-5 text-sm text-slate-400">{children}</div>
    </details>
  )
}

export default function Help() {
  const { setSimulatorOpen } = useDevice()

  return (
    <>
      <PageHeader title="Help" description="How to use the dashboard, and how the simulation works." />

      <div className="space-y-3">
        <Section title="Getting started in 30 seconds" open>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Click <button onClick={() => setSimulatorOpen(true)} className="font-medium text-sky-400 hover:text-sky-300">Simulator</button> in
              the top bar.
            </li>
            <li>Under <strong className="text-slate-200">Theft scenarios</strong>, click <em>Unauthorized opening</em>.</li>
            <li>
              Watch the amber countdown banner, then the red alarm banner. A pop-up alert appears, and
              the event is added to <Link to="/history" className="text-sky-400">Event History</Link>.
            </li>
            <li>Click <em>Silence alarm</em> in the banner to stop it.</li>
          </ol>
          <p>
            Everything you see is <strong className="text-slate-200">simulated</strong>. A badge in the top bar says so,
            and every event is stored with a &ldquo;simulated&rdquo; flag, so real hardware data can be told apart later.
          </p>
        </Section>

        <Section title="What each page does">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-slate-200">Overview:</strong> security state, battery, connection, counters, a 7-day threat chart and the latest events. Arm, disarm and silence from here.</li>
            <li><strong className="text-slate-200">Live Monitoring:</strong> reed switch, movement, alarm, Wi-Fi, raw MPU6050 values and a 60-second movement chart, updated every second.</li>
            <li><strong className="text-slate-200">Analytics:</strong> choose a date range to see events over time, theft attempts, opening vs movement, battery history and activity trends.</li>
            <li><strong className="text-slate-200">Event History:</strong> search, filter, sort and export every event to CSV.</li>
            <li><strong className="text-slate-200">Notifications:</strong> the alerts you chose to receive, with unread markers.</li>
            <li><strong className="text-slate-200">Last Known Status:</strong> when the device was last heard from. No GPS in this prototype.</li>
            <li><strong className="text-slate-200">Settings:</strong> sensitivity, grace period, alarm duration, alert preferences, device name, demo data tools.</li>
          </ul>
        </Section>

        <Section title="The simulator: what every button does">
          {sections.map((group) => (
            <div key={group.key}>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{group.title}</p>
              <ul className="space-y-1">
                {Object.values(scenarios)
                  .filter((s) => s.group === group.key)
                  .map((s) => (
                    <li key={s.label}>
                      <strong className="text-slate-200">{s.label}.</strong> {s.help ?? 'Instant action.'}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Section>

        <Section title="How the system decides what is a threat">
          <p>
            The simulated sensors only produce raw readings. A separate &ldquo;firmware&rdquo; layer decides what they mean,
            exactly as the real ESP32 code would:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-slate-200">Reed switch:</strong> opened while <em>armed</em> is an unauthorized opening; the alarm sounds after the grace period unless you disarm or close the bag. Opened while disarmed is just &ldquo;backpack opened&rdquo;.</li>
            <li>
              <strong className="text-slate-200">Movement (MPU6050):</strong> gravity is subtracted, so only real movement counts. It is suspicious above{' '}
              {THRESHOLDS.low} g (Low), {THRESHOLDS.medium} g (Medium) or {THRESHOLDS.high} g (High), and a theft attempt above {THEFT_THRESHOLD} g.
            </li>
            <li><strong className="text-slate-200">Debouncing:</strong> two of the last three one-second readings must exceed the threshold, so one bump is ignored. A cooldown prevents a flood of repeats.</li>
            <li><strong className="text-slate-200">Wi-Fi down:</strong> the device cannot send anything, so events wait in its memory and are delivered, with their original times, when it reconnects.</li>
          </ul>
        </Section>

        <Section title="Understanding the labels">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-slate-200">SIMULATED DATA:</strong> nothing comes from a real device yet. It becomes LIVE HARDWARE only when a real ESP32 is connected.</li>
            <li><strong className="text-slate-200">Database: Supabase:</strong> events and settings are saved in your cloud database. <strong className="text-slate-200">Local / offline demo mode</strong>: they live only in this browser tab and reset on refresh.</li>
            <li><strong className="text-slate-200">Severity:</strong> low (information), medium (attention), high (threat), critical (theft attempt).</li>
          </ul>
        </Section>

        <Section title="Troubleshooting">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-slate-200">&ldquo;Could not save to the database&rdquo;:</strong> check your internet connection and that the Supabase tables and policies from the setup guide exist. The dashboard keeps working; use the offline demo mode if needed.</li>
            <li><strong className="text-slate-200">No sound:</strong> turn on the speaker icon in the top bar (browsers need a click first) and check the device volume.</li>
            <li><strong className="text-slate-200">Charts look empty:</strong> use the Simulator &rarr; <em>Load sample history</em>, or run a scenario.</li>
            <li><strong className="text-slate-200">Want a clean start:</strong> Simulator &rarr; <em>Reset simulation and clear simulated events</em>.</li>
          </ul>
        </Section>
      </div>
    </>
  )
}
