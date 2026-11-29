import { useEffect, useMemo, useState } from 'react'
import DeviceEngine from './DeviceEngine'
import FullScreenMessage from '../components/FullScreenMessage'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { createLocalSource } from '../services/dataSources/localSource'
import { createSupabaseSource } from '../services/dataSources/supabaseSource'

const primaryButton =
  'rounded-lg bg-sky-500 px-4 py-2 font-medium text-slate-950 hover:bg-sky-400'
const secondaryButton =
  'rounded-lg border border-line px-4 py-2 text-slate-200 hover:bg-slate-800'

// Loads the starting data once. Mounted with a "key", so a new source or a retry
// simply starts a fresh loader instead of resetting state by hand.
function DeviceLoader({ source, canFallBack, onRetry, onUseLocal, onSignOut, children }) {
  const [state, setState] = useState({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    source
      .load()
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data })
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setState({ status: 'error', message: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [source])

  if (state.status === 'loading') {
    return (
      <FullScreenMessage
        title={source.mode === 'supabase' ? 'Connecting to the database…' : 'Starting the simulator…'}
      />
    )
  }

  if (state.status === 'error') {
    return (
      <FullScreenMessage title="Could not load your data">
        <p>{state.message}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button onClick={onRetry} className={primaryButton}>
            Try again
          </button>
          {canFallBack && (
            <button onClick={onUseLocal} className={secondaryButton}>
              Use offline demo mode
            </button>
          )}
          {isSupabaseConfigured && (
            <button onClick={onSignOut} className={secondaryButton}>
              Sign out
            </button>
          )}
        </div>
      </FullScreenMessage>
    )
  }

  return (
    <DeviceEngine source={source} initial={state.data}>
      {children}
    </DeviceEngine>
  )
}

export function DeviceProvider({ children }) {
  const { user, guest, signOut } = useAuth()
  const userId = user?.id ?? null
  const [forceLocal, setForceLocal] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // The database when logged in; the browser in offline demo mode or when there is no Supabase
  const localMode = !isSupabaseConfigured || !userId || guest || forceLocal
  const source = useMemo(
    () => (localMode ? createLocalSource() : createSupabaseSource(userId)),
    [localMode, userId],
  )

  return (
    <DeviceLoader
      key={`${localMode ? 'local' : userId}-${attempt}`}
      source={source}
      canFallBack={!localMode}
      onRetry={() => setAttempt((n) => n + 1)}
      onUseLocal={() => setForceLocal(true)}
      onSignOut={signOut}
    >
      {children}
    </DeviceLoader>
  )
}
