import { MemoryRouter } from 'react-router-dom'
import DeviceEngine from '../context/DeviceEngine'
import { createLocalSource } from '../services/dataSources/localSource'
import { DEFAULT_SETTINGS } from '../services/settings'
import { useDevice } from '../hooks/useDevice'

// Lets a test grab the dashboard's state and actions
export function Probe({ onValue }) {
  onValue(useDevice())
  return null
}

export function Harness({ children, events = [], path = '/', settings = DEFAULT_SETTINGS }) {
  const source = createLocalSource()
  return (
    <MemoryRouter initialEntries={[path]}>
      <DeviceEngine source={source} initial={{ events, settings, status: null }}>
        {children}
      </DeviceEngine>
    </MemoryRouter>
  )
}
