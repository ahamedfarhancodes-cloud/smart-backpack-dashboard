import { describe, expect, it } from 'vitest'
import { runFirmware } from './firmware'
import { makeDevice, makeSettings, simulate } from '../test/helpers'

const NOW = 1_000_000

describe('reed switch and grace period', () => {
  it('opening an ARMED bag reports unauthorized_opening and starts the grace period', () => {
    const r = runFirmware(makeDevice({ armed: true, reedOpen: true, reedPrev: false }), makeSettings(), NOW)
    expect(r.events.map((e) => e.type)).toEqual(['unauthorized_opening'])
    expect(r.patch.graceSince).toBe(NOW)
    expect(r.patch.reedPrev).toBe(true)
  })

  it('opening a DISARMED bag is just backpack_opened', () => {
    const r = runFirmware(makeDevice({ armed: false, reedOpen: true, reedPrev: false }), makeSettings(), NOW)
    expect(r.events.map((e) => e.type)).toEqual(['backpack_opened'])
    expect(r.patch.graceSince).toBeUndefined()
  })

  it('sounds the alarm only after the grace period', () => {
    const settings = makeSettings({ gracePeriod: 5 })
    const early = runFirmware(
      makeDevice({ armed: true, reedOpen: true, reedPrev: true, graceSince: NOW - 4000 }),
      settings,
      NOW,
    )
    expect(early.events).toEqual([])
    const late = runFirmware(
      makeDevice({ armed: true, reedOpen: true, reedPrev: true, graceSince: NOW - 5000 }),
      settings,
      NOW,
    )
    expect(late.events.map((e) => e.type)).toEqual(['alarm_triggered'])
    expect(late.patch.alarmOn).toBe(true)
    expect(late.patch.graceSince).toBeNull()
  })

  it('closing the bag during the grace period cancels the alarm (bug B7 fixed)', () => {
    const { types, device } = simulate({
      seconds: 14,
      script: (t) => (t === 1 ? { reedOpen: true } : t === 3 ? { reedOpen: false } : null),
    })
    expect(types).toEqual(['unauthorized_opening', 'backpack_closed'])
    expect(device.alarmOn).toBe(false)
  })

  it('leaving the bag open DOES trigger the alarm', () => {
    const { types } = simulate({ seconds: 12, script: (t) => (t === 1 ? { reedOpen: true } : null) })
    expect(types).toEqual(['unauthorized_opening', 'alarm_triggered'])
  })

  it('disarming cancels a pending alarm', () => {
    const { types } = simulate({
      seconds: 12,
      script: (t) =>
        t === 1 ? { reedOpen: true } : t === 3 ? { armed: false, graceSince: null } : null,
    })
    expect(types).toEqual(['unauthorized_opening'])
  })
})

describe('motion detection', () => {
  const armed = (recent) => makeDevice({ armed: true, recent })

  it('reports suspicious_movement when 2 of the last 3 samples exceed the threshold', () => {
    const r = runFirmware(armed([0.95, 1.1, 0.1]), makeSettings({ sensitivity: 'medium' }), NOW)
    expect(r.events.map((e) => e.type)).toEqual(['suspicious_movement'])
  })

  it('ignores a single spike (debouncing)', () => {
    const r = runFirmware(armed([0.1, 2.9, 0.1]), makeSettings(), NOW)
    expect(r.events).toEqual([])
  })

  it('ignores movement while disarmed', () => {
    const r = runFirmware(makeDevice({ armed: false, recent: [2.5, 2.6, 2.7] }), makeSettings(), NOW)
    expect(r.events).toEqual([])
  })

  it('sensitivity changes what is detected', () => {
    const recent = [0.5, 0.55, 0.5]
    expect(runFirmware(armed(recent), makeSettings({ sensitivity: 'high' }), NOW).events).toHaveLength(1)
    expect(runFirmware(armed(recent), makeSettings({ sensitivity: 'medium' }), NOW).events).toHaveLength(0)
    expect(runFirmware(armed([1.0, 1.1, 1.0]), makeSettings({ sensitivity: 'low' }), NOW).events).toHaveLength(0)
  })

  it('a violent jerk is a theft_attempt followed by the alarm', () => {
    const r = runFirmware(armed([2.3, 2.6, 0.2]), makeSettings(), NOW)
    expect(r.events.map((e) => e.type)).toEqual(['theft_attempt', 'alarm_triggered'])
    expect(r.patch.alarmOn).toBe(true)
  })

  it('does not repeat alerts during the cooldown', () => {
    const r = runFirmware(
      makeDevice({ armed: true, recent: [2.3, 2.6, 2.4], lastTheftAt: NOW - 3000 }),
      makeSettings(),
      NOW,
    )
    expect(r.events).toEqual([])
  })
})

describe('connection, alarm timeout and battery', () => {
  it('reports wifi_lost, then flushes the queue before wifi_restored', () => {
    const lost = runFirmware(makeDevice({ online: false, onlinePrev: true }), makeSettings(), NOW)
    expect(lost.events.map((e) => e.type)).toEqual(['wifi_lost'])
    expect(lost.flush).toBe(false)
    const back = runFirmware(makeDevice({ online: true, onlinePrev: false }), makeSettings(), NOW)
    expect(back.events.map((e) => e.type)).toEqual(['wifi_restored'])
    expect(back.flush).toBe(true)
  })

  it('stops the alarm by itself after the configured duration', () => {
    const r = runFirmware(
      makeDevice({ alarmOn: true, alarmSince: NOW - 31000 }),
      makeSettings({ alarmDuration: 30 }),
      NOW,
    )
    expect(r.events.map((e) => e.type)).toEqual(['alarm_stopped'])
    expect(r.patch.alarmOn).toBe(false)
  })

  it('warns about low battery once, and re-arms the warning after recharging', () => {
    const settings = makeSettings({ lowBatteryLevel: 20 })
    const first = runFirmware(makeDevice({ battery: 19.9 }), settings, NOW)
    expect(first.events.map((e) => e.type)).toEqual(['low_battery'])
    expect(runFirmware(makeDevice({ battery: 19.8, lowBatteryWarned: true }), settings, NOW).events).toEqual([])
    expect(runFirmware(makeDevice({ battery: 30, lowBatteryWarned: true }), settings, NOW).patch.lowBatteryWarned).toBe(false)
  })
})
