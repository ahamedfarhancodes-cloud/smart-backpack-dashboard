import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import FullScreenMessage from './FullScreenMessage'

export default function ProtectedRoute({ children }) {
  const { configured, guest, user, loading } = useAuth()
  const location = useLocation()

  if (!configured || guest) return children // local mode: no login needed
  if (loading) return <FullScreenMessage title="Checking your session…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}