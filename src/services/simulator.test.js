import { describe, expect, it } from 'vitest'
import {
  POSES,
  POSE_ORDER,
  createInitialDevice,
  movementIntensity,
  nextReading,
  seedDrafts,
  voltageFromBattery,
} from './simulator'
import { EVENT_TYPES } from '../data/eventTypes'
import { makeDevice, makeSettings, seededRandom, simulate } from '../test/helpers'

// Collect many intensity readings for one motion mode / pose
function sample(motion, pose = 'upright', n = 300) {
  const rand = seededRandom(3)
  let device = makeDevice({ motion, pose, gravityEst: { ...POSES[pose] } })
  const values = []
  for (let i = 0; i < n; i++) {
    device = { ...device, ...nextReading(device, rand) }
    if (i > 5) values.push(device.intensity) // skip the first few while the filter settles
  }
  return values
}
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length

describe('movement physics', () => {
  it('a resting bag reads almost no movement in ANY orientation (old formula failed this)', () => {
    for (const pose of POSE_ORDER) {
      expect(Math.max(...sample('still', pose))).toBeLessThan(0.15)
    }
    // the old, orientation-dependent formula on a bag lying on its side:
    const oldFormula = (a) => Math.hypot(a.x, a.y, a.z - 1)
    expect(oldFormula(POSES.side)).toBeGreaterThan(0.9)
    // the new formula, with gravity removed:
    expect(movementIntensity(POSES.side, POSES.side)).toBe(0)
  })

  it('every motion mode lands on the intended side of the thresholds, every time', () => {
    const lo = (m) => Math.min(...sample(m))
    const hi = (m) => Math.max(...sample(m))
    expect(hi('walking')).toBeLessThan(0.8) // never seen as suspicious at Medium
    expect(lo('suspicious')).toBeGreaterThan(0.8) // always above the Medium threshold
    expect(hi('suspicious')).toBeLessThan(1.5) // never above the Low threshold
    expect(lo('violent')).toBeGreaterThan(2.0) // always a theft-level jerk
  })

  it('each motion mode produces a clearly different strength', () => {
    const still = mean(sample('still'))
    const walking = mean(sample('walking'))
    const suspicious = mean(sample('suspicious'))
    const violent = mean(sample('violent'))
    expect(still).toBeLessThan(0.05)
    expect(walking).toBeGreaterThan(0.2)
    expect(walking).toBeLessThan(0.5)
    expect(suspicious).toBeGreaterThan(0.7)
    expect(violent).toBeGreaterThan(1.8)
  })

  it('battery drains, voltage follows, and RSSI is null when offline', () => {
    const d = createInitialDevice()
    const r = nextReading(d)
    expect(r.battery).toBeLessThan(d.battery)
    expect(r.voltage).toBe(voltageFromBattery(r.battery))
    expect(nextReading({ ...d, online: false }).rssi).toBeNull()
    expect(nextReading(d).rssi).toBeLessThan(0)
  })
})

describe('sensor + firmware working together', () => {
  const settings = (sensitivity) => makeSettings({ sensitivity })

  it('normal walking raises no alert at medium sensitivity', () => {
    const { types } = simulate({ seconds: 40, device: makeDevice({ motion: 'walking' }), settings: settings('medium') })
    expect(types).toEqual([])
  })

  it('normal walking gives a false alarm at HIGH sensitivity', () => {
    const { types } = simulate({ seconds: 40, device: makeDevice({ motion: 'walking' }), settings: settings('high') })
    expect(types).toContain('suspicious_movement')
  })

  it('suspicious shaking is detected at medium and high but not low', () => {
    const run = (s) => simulate({ seconds: 20, device: makeDevice({ motion: 'suspicious' }), settings: settings(s) }).types
    expect(run('medium')).toContain('suspicious_movement')
    expect(run('high')).toContain('suspicious_movement')
    expect(run('low')).not.toContain('suspicious_movement')
  })

  it('a snatch escalates: movement first is possible, then theft attempt, then the alarm', () => {
    const { types, device } = simulate({ seconds: 10, device: makeDevice({ motion: 'violent' }) })
    expect(types.filter((t) => t !== 'suspicious_movement').slice(0, 2)).toEqual([
      'theft_attempt',
      'alarm_triggered',
    ])
    expect(types.indexOf('theft_attempt')).toBeLessThan(types.indexOf('alarm_triggered'))
    expect(device.alarmOn).toBe(true)
  })

  it('rotating the bag does NOT look like movement', () => {
    const { types } = simulate({
      seconds: 30,
      script: (t) => {
        if (t === 5) return { pose: 'side', gravityEst: { ...POSES.side }, recent: [] }
        if (t === 15) return { pose: 'flat', gravityEst: { ...POSES.flat }, recent: [] }
        return null
      },
    })
    expect(types).toEqual([])
  })

  it('a single knock is ignored', () => {
    const { types } = simulate({
      seconds: 10,
      script: (t) => (t === 2 ? { motion: 'violent' } : t === 3 ? { motion: 'still' } : null),
    })
    expect(types).toEqual([])
  })

  it('the full offline sequence is generated while Wi-Fi is down', () => {
    const { types } = simulate({
      seconds: 25,
      script: (t) => {
        if (t === 1) return { online: false }
        if (t === 3) return { reedOpen: true }
        if (t === 12) return { motion: 'violent' }
        if (t === 17) return { motion: 'still' }
        if (t === 20) return { online: true }
        return null
      },
    })
    // (a "suspicious_movement" may appear just before the theft attempt: that is normal escalation)
    expect(types.filter((t) => t !== 'suspicious_movement')).toEqual([
      'wifi_lost',
      'unauthorized_opening',
      'alarm_triggered',
      'theft_attempt',
      'wifi_restored',
    ])
  })
})

describe('sample history', () => {
  const now = new Date('2026-11-28T12:00:00').getTime()
  const drafts = seedDrafts(now)

  it('is a believable size, sorted oldest-first, and entirely in the past', () => {
    expect(drafts.length).toBeGreaterThan(60)
    expect(drafts.length).toBeLessThan(200)
    const times = drafts.map((d) => new Date(d.timestamp).getTime())
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(Math.max(...times)).toBeLessThanOrEqual(now)
  })

  it('uses only known event types and valid fields', () => {
    for (const d of drafts) {
      expect(EVENT_TYPES[d.type]).toBeDefined()
      expect(['low', 'medium', 'high', 'critical']).toContain(d.severity)
      expect(d.battery).toBeGreaterThanOrEqual(0)
      expect(d.battery).toBeLessThanOrEqual(100)
      expect(d.simulated).toBe(true)
    }
  })

  it('contains every important kind of event', () => {
    const types = new Set(drafts.map((d) => d.type))
    for (const t of ['unauthorized_opening', 'suspicious_movement', 'theft_attempt', 'alarm_triggered', 'alarm_stopped', 'backpack_opened', 'armed', 'disarmed', 'wifi_lost', 'wifi_restored', 'low_battery']) {
      expect(types.has(t)).toBe(true)
    }
  })

  it('is repeatable: same seed, same history', () => {
    expect(seedDrafts(now)).toEqual(drafts)
  })
})
