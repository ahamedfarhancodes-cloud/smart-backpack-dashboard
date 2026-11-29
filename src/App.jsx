import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { DeviceProvider } from './context/DeviceProvider'
import Login from './pages/Login'
import Overview from './pages/Overview'
const LiveMonitoring = lazy(() => import('./pages/LiveMonitoring'))
const Analytics = lazy(() => import('./pages/Analytics'))
const EventHistory = lazy(() => import('./pages/EventHistory'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Location = lazy(() => import('./pages/Location'))
const Settings = lazy(() => import('./pages/Settings'))
const Help = lazy(() => import('./pages/Help'))

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <DeviceProvider>
              <DashboardLayout />
            </DeviceProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<Overview />} />
        <Route path="monitoring" element={<LiveMonitoring />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="history" element={<EventHistory />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="location" element={<Location />} />
        <Route path="settings" element={<Settings />} />
        <Route path="help" element={<Help />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}