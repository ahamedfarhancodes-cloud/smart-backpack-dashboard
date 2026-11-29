import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext'
import { isSupabaseConfigured, supabase } from '../services/supabaseClient'

// "Offline demo mode" lets you present even if the internet or Supabase is unavailable.
// It is remembered only for this browser tab.
const GUEST_KEY = 'smart-backpack:guest'
const readGuest = () => {
  try {
    return sessionStorage.getItem(GUEST_KEY) === '1'
  } catch {
    return false
  }
}

export function AuthProvider({ children }) {
  const [guest, setGuest] = useState(readGuest)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) return undefined

    // 1. On page load: is there a saved login from earlier?
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false))

    // 2. Afterwards: hear about every login and logout
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const enterGuest = useCallback(() => {
    try {
      sessionStorage.setItem(GUEST_KEY, '1')
    } catch {
      // storage blocked: guest mode lasts until the page is reloaded
    }
    setGuest(true)
  }, [])

  const value = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      guest,
      enterGuest,
      session,
      user: session?.user ?? null,
      loading,
      signIn: async (email, password) => {
        try {
          return await supabase.auth.signInWithPassword({ email, password })
        } catch (error) {
          return { error }
        }
      },
      signOut: async () => {
        if (guest) {
          try {
            sessionStorage.removeItem(GUEST_KEY)
          } catch {
            // ignore
          }
          setGuest(false)
          return
        }
        await supabase?.auth.signOut()
      },
    }),
    [session, loading, guest, enterGuest],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}