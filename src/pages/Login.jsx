import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import Card from '../components/ui/Card'
import { useAuth } from '../hooks/useAuth'

const inputClass =
  'w-full rounded-lg border border-line bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500'

export default function Login() {
  const { configured, guest, user, loading, signIn, enterGuest } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const destination = location.state?.from?.pathname ?? '/'

  // Nothing to log into in local mode, and no need to log in twice
  if (!configured || guest || user) return <Navigate to={destination} replace />
  if (loading) return null

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const { error: signInError } = await signIn(email.trim(), password)
    setSubmitting(false)
    if (signInError) {
      setError('Could not sign in. Check your email and password.')
    }
    // On success the auth listener updates "user" and this page redirects by itself
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3">
          <ShieldCheck className="h-8 w-8 text-sky-400" />
          <div>
            <p className="font-semibold text-slate-100">Smart Backpack</p>
            <p className="text-xs text-slate-400">Security Console</p>
          </div>
        </div>

        <Card title="Sign in">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm text-slate-300">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className="block text-sm text-slate-300">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400 disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </Card>

        <div className="mt-4 rounded-xl border border-line bg-panel/60 p-4 text-center">
          <button
            type="button"
            onClick={enterGuest}
            className="text-sm font-medium text-sky-400 hover:text-sky-300"
          >
            Continue in offline demo mode
          </button>
          <p className="mt-1 text-xs text-slate-500">
            No account or internet needed. Simulated data stays in this browser.
          </p>
        </div>
      </div>
    </div>
  )
}