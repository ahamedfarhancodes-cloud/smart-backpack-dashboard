import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X, Wrench, LogOut, Volume2, VolumeX } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import SimulatorPanel from '../components/SimulatorPanel'
import AlarmBanner from '../components/AlarmBanner'
import ToastHost from '../components/ToastHost'
import ErrorBoundary from '../components/ErrorBoundary'
import Badge from '../components/ui/Badge'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import { useAuth } from '../hooks/useAuth'
import { useDevice } from '../hooks/useDevice'
import { useAlarmSound } from '../hooks/useAlarmSound'
import { beep, primeAudio, startSiren } from '../utils/alarmSound'

const SOUND_KEY = 'smart-backpack:sound'
const readSound = () => {
  try {
    return localStorage.getItem(SOUND_KEY) === '1'
  } catch {
    return false
  }
}

export default function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [sound, setSound] = useState(readSound)
  const location = useLocation()
  const { configured, guest, signOut } = useAuth()
  const { mode, device, syncError, dismissError, simulatorOpen, setSimulatorOpen } = useDevice()

  // Siren in the browser while the (simulated) buzzer is on
  useAlarmSound(sound && device.alarmOn)

  // Browsers only allow sound after the person has clicked or pressed a key on this page load.
  // If the sound switch is already ON (remembered from before a refresh), unlock audio on the
  // very next click or key press, and start the siren if the alarm is already ringing.
  useEffect(() => {
    if (!sound) return undefined
    const unlock = () => {
      primeAudio()
      if (device.alarmOn) startSiren()
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [sound, device.alarmOn])

  const toggleSound = () => {
    const next = !sound
    if (next) {
      primeAudio() // browsers need a click before they allow sound
      beep() // you should hear a short beep: that confirms sound works
    }
    setSound(next)
    try {
      localStorage.setItem(SOUND_KEY, next ? '1' : '0')
    } catch {
      // ignore
    }
  }

  const modeLabel =
    mode === 'supabase' ? 'Database: Supabase' : guest ? 'Offline demo mode' : 'Local mode'
  const canSignOut = configured || guest

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 bg-slate-900 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-slate-800 bg-slate-900">
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 text-slate-400 hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-slate-800 bg-slate-950/90 px-3 py-3 backdrop-blur sm:gap-3 sm:px-4">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="text-slate-300 hover:text-slate-100 lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="hidden text-sm text-slate-400 xl:inline">IoT Smart Anti-Theft Backpack</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden md:inline">
              <Badge tone={mode === 'supabase' ? 'success' : 'neutral'}>{modeLabel}</Badge>
            </span>
            <button
              onClick={toggleSound}
              aria-label={sound ? 'Turn alarm sound off' : 'Turn alarm sound on'}
              aria-pressed={sound}
              title={sound ? 'Alarm sound is ON' : 'Alarm sound is OFF'}
              className={`rounded-lg border p-1.5 hover:bg-slate-800 ${
                sound ? 'border-sky-500/50 text-sky-400' : 'border-line text-slate-400'
              }`}
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setSimulatorOpen(true)}
              aria-label="Open simulator"
              className="flex items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 sm:px-3"
            >
              <Wrench className="h-4 w-4" />
              <span className="hidden min-[400px]:inline">Simulator</span>
            </button>
            <DataSourceBadge />
            {canSignOut && (
              <button
                onClick={signOut}
                aria-label={guest ? 'Exit demo mode' : 'Sign out'}
                title={guest ? 'Exit demo mode' : 'Sign out'}
                className="rounded-lg border border-line p-1.5 text-slate-300 hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        <AlarmBanner />

        {syncError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300"
          >
            <span>Could not save to the database: {syncError}</span>
            <button onClick={dismissError} className="shrink-0 text-red-200 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        <main className="p-4 sm:p-6">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500">Loading page…</p>}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <SimulatorPanel open={simulatorOpen} onClose={() => setSimulatorOpen(false)} />
      <ToastHost />
    </div>
  )
}
