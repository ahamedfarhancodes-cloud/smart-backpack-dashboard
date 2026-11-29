import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthProvider'
import { Harness } from './test/harness'
import { rowToEvent } from './services/mappers'
import Overview from './pages/Overview'
import LiveMonitoring from './pages/LiveMonitoring'
import Analytics from './pages/Analytics'
import EventHistory from './pages/EventHistory'
import Notifications from './pages/Notifications'
import Location from './pages/Location'
import Settings from './pages/Settings'
import Help from './pages/Help'

const ROUTES = [
  ['/', 'Overview'],
  ['/monitoring', 'Live Security Monitoring'],
  ['/analytics', 'Analytics'],
  ['/history', 'Event History'],
  ['/notifications', 'Notifications'],
  ['/location', 'Last Known Status'],
  ['/settings', 'Device Settings'],
  ['/help', 'Help'],
]

describe('the whole app (offline demo mode, no Supabase)', () => {
  it.each(ROUTES)('route %s renders its page without crashing', async (path, heading) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    // the always-visible chrome is there too
    expect(screen.getAllByText(/simulated data/i).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /simulator/i }).length).toBeGreaterThan(0)
  })

  it('an unknown URL redirects to the overview', async () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
  })
})

// Rows like these could come from a database that was edited by hand, or from future firmware
const BAD_ROWS = [
  { id: 1, event_type: 'mystery_event', severity: 'catastrophic', description: null, battery_percent: null, device_status: 'weird', simulated: null, occurred_at: new Date().toISOString() },
  { id: 2, event_type: undefined, severity: undefined, description: '', battery_percent: 'abc', device_status: undefined, simulated: true, occurred_at: 'not a date' },
  { id: 3, event_type: 'theft_attempt', severity: 'critical', description: 'ok', battery_percent: 55, device_status: 'online', simulated: true, occurred_at: new Date(Date.now() - 60000).toISOString() },
]

describe('bad data never crashes a page', () => {
  const events = BAD_ROWS.map(rowToEvent)

  it('mapper repairs bad rows', () => {
    expect(events[0].severity).toBe('low')
    expect(events[0].deviceStatus).toBe('online')
    expect(events[0].battery).toBe(0)
    expect(events[1].battery).toBe(0)
    expect(Number.isNaN(new Date(events[1].timestamp).getTime())).toBe(false)
  })

  const pages = { Overview, LiveMonitoring, Analytics, EventHistory, Notifications, Location, Settings, Help }
  it.each(Object.entries(pages))('%s renders with unknown event types, odd severities and bad dates', async (name, Page) => {
    render(
      <Harness events={events}>
        <Page />
      </Harness>,
    )
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument()
  })
})
