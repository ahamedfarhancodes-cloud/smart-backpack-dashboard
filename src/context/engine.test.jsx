import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { Harness, Probe } from '../test/harness'
import AlarmBanner from '../components/AlarmBanner'
import ToastHost from '../components/ToastHost'

let api
const capture = (value) => {
  api = value
}
const tick = (seconds) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))

function setup() {
  render(
    <Harness>
      <Probe onValue={capture} />
      <AlarmBanner />
      <ToastHost />
    </Harness>,
  )
}
const types = () => api.events.map((e) => e.type)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('live engine: simulator + firmware + dashboard state', () => {
  it('unauthorized opening: warning countdown, then alarm, pop-up alert and events', async () => {
    setup()
    await act(async () => {
      api.runScenario('unauthorizedOpening')
    })
    await tick(3)
    expect(types()).toContain('unauthorized_opening')
    expect(screen.getByText(/alarm sounds in/i)).toBeInTheDocument() // amber grace banner

    await tick(8)
    expect(api.device.alarmOn).toBe(true)
    expect(types()).toContain('alarm_triggered')
    expect(screen.getByText(/the buzzer is sounding/i)).toBeInTheDocument() // red banner
    expect(screen.getAllByText('Alarm triggered').length).toBeGreaterThan(0) // pop-up alert
    expect(api.toasts.length).toBeGreaterThan(0)
    expect(api.unreadCount).toBeGreaterThan(0)
  })

  it('silencing the alarm logs alarm_stopped and clears the banner', async () => {
    setup()
    await act(async () => {
      api.runScenario('unauthorizedOpening')
    })
    await tick(12)
    expect(api.device.alarmOn).toBe(true)
    await act(async () => {
      api.runScenario('stopAlarm')
    })
    await tick(1)
    expect(api.device.alarmOn).toBe(false)
    expect(types()).toContain('alarm_stopped')
    expect(screen.queryByText(/the buzzer is sounding/i)).not.toBeInTheDocument()
  })

  it('quick pickpocket (closed again before the grace period) never sounds the alarm', async () => {
    setup()
    await act(async () => {
      api.runScenario('pickpocket')
    })
    await tick(15)
    expect(types()).toContain('unauthorized_opening')
    expect(types()).toContain('backpack_closed')
    expect(types()).not.toContain('alarm_triggered')
    expect(api.running).toBeNull()
  })

  it('theft while Wi-Fi is down: events wait in the queue, then arrive with their original times', async () => {
    setup()
    await act(async () => {
      api.runScenario('offlineTheft')
    })
    await tick(8)
    expect(api.device.online).toBe(false)
    expect(api.queuedCount).toBeGreaterThan(0)
    expect(types()).not.toContain('unauthorized_opening') // not delivered yet
    const started = Date.now()

    await tick(14)
    expect(api.device.online).toBe(true)
    expect(api.queuedCount).toBe(0)
    expect(types()).toEqual(expect.arrayContaining(['wifi_lost', 'unauthorized_opening', 'wifi_restored']))
    const opening = api.events.find((e) => e.type === 'unauthorized_opening')
    expect(new Date(opening.timestamp).getTime()).toBeLessThan(started + 14000)
    expect(opening.deviceStatus).toBe('offline') // it happened while the device was offline
  })

  it('a single bump and normal walking raise no alert at medium sensitivity', async () => {
    setup()
    await act(async () => {
      api.runScenario('bagBumped')
    })
    await tick(6)
    await act(async () => {
      api.runScenario('normalWalking')
    })
    await tick(12)
    expect(api.events).toHaveLength(0)
  })

  it('the guided demo runs to the end and produces every kind of threat', async () => {
    setup()
    await act(async () => {
      api.runScenario('guidedDemo')
    })
    await tick(90)
    expect(api.running).toBeNull()
    expect(types()).toEqual(
      expect.arrayContaining(['unauthorized_opening', 'alarm_triggered', 'alarm_stopped', 'theft_attempt']),
    )
  })

  it('turning alerts off removes pop-ups and unread counts', async () => {
    setup()
    await act(async () => {
      api.updateSettings({ notifications: { telegram: false } })
    })
    await act(async () => {
      api.runScenario('snatchAndRun')
    })
    await tick(8)
    expect(types()).toContain('theft_attempt') // still recorded in history
    expect(api.unreadCount).toBe(0)
    expect(api.toasts).toHaveLength(0)
  })

  it('reset clears simulated events and the device state', async () => {
    setup()
    await act(async () => {
      api.runScenario('snatchAndRun')
    })
    await tick(8)
    expect(api.events.length).toBeGreaterThan(0)
    await act(async () => {
      await api.resetSimulation()
    })
    expect(api.events).toHaveLength(0)
    expect(api.device.alarmOn).toBe(false)
  })
})
