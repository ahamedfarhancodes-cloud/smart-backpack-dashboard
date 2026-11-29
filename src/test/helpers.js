import { createInitialDevice, nextReading } from '../services/simulator'
import { runFirmware } from '../services/firmware'
import { DEFAULT_SETTINGS } from '../services/settings'

// A small repeatable random number generator, so tests give the same result every run
export function seededRandom(seed = 1) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const makeDevice = (over = {}) => ({ ...createInitialDevice(), ...over })
export const makeSettings = (over = {}) => ({ ...DEFAULT_SETTINGS, ...over })

// Runs the simulated sensors + firmware for N virtual seconds, like the dashboard's 1 Hz loop.
// `script(second, device)` may return a patch to change the "physical world" at that second.
export function simulate({ seconds, device: start, settings = makeSettings(), script, seed = 7 }) {
  const rand = seededRandom(seed)
  let device = start ?? makeDevice()
  const log = []
  let now = Date.now()
  for (let t = 0; t < seconds; t++) {
    now += 1000
    const world = script?.(t, device)
    if (world) device = { ...device, ...world }
    device = { ...device, ...nextReading(device, rand), clock: now, lastSeen: device.online ? now : device.lastSeen }
    const result = runFirmware(device, settings, now)
    const next = { ...device, ...result.patch }
    if (next.alarmOn && !device.alarmOn) next.alarmSince = now
    if (!next.alarmOn) next.alarmSince = null
    device = next
    for (const event of result.events) log.push({ t, ...event })
  }
  return { device, log, types: log.map((e) => e.type) }
}
