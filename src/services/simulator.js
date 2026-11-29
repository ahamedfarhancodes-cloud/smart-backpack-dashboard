import { getEventMeta } from '../data/eventTypes'

// =====================================================================================
//  THE "PHYSICAL WORLD" of the simulated backpack.
//  This file imitates what the ESP32's sensors would measure. It never decides whether
//  something is a threat: that is the job of firmware.js (like real firmware would).
// =====================================================================================

const DRAIN_PER_SECOND = 0.01 // battery % lost per second (0.6 % per minute: visible in a demo)

// How strongly the MPU6050 reading shakes in each motion mode, in "g" (1 g = gravity)
// The spread is kept narrow on purpose (0.85x to 1.15x), so each mode reliably lands on the
// intended side of the thresholds below and a demo behaves the same way every time:
//   walking    about 0.34 to 0.46 g  -> below Medium (0.8), sometimes above High (0.4)
//   suspicious about 0.98 to 1.32 g  -> above Medium (0.8), below Low (1.5)
//   violent    about 2.47 to 3.34 g  -> above the theft threshold (2.0)
const AMPLITUDE = { still: 0.02, walking: 0.4, suspicious: 1.15, violent: 2.9 }

// Movement stronger than this counts as suspicious, depending on the sensitivity setting
export const THRESHOLDS = { low: 1.5, medium: 0.8, high: 0.4 }

// Movement stronger than this counts as a theft attempt (a violent snatch), at any sensitivity
export const THEFT_THRESHOLD = 2.0

// Which way gravity points for each way the bag can be lying. A real MPU6050 reads
// gravity on whichever axis points down, so a still bag can read (0,0,1) or (1,0,0).
const unit = ([x, y, z]) => {
  const n = Math.hypot(x, y, z)
  return { x: x / n, y: y / n, z: z / n }
}
export const POSES = {
  upright: unit([0.04, 0.06, 1]), // standing, or worn on the back
  side: unit([1, 0.08, 0.1]), // lying on its side
  flat: unit([0.05, -0.08, -1]), // lying face down
}
export const POSE_ORDER = ['upright', 'side', 'flat']
export const POSE_LABELS = { upright: 'Upright', side: 'On its side', flat: 'Face down' }

// Li-ion cell: roughly 3.0 V (empty) to 4.2 V (full)
export function voltageFromBattery(percent) {
  return Number((3.0 + 1.2 * (percent / 100)).toFixed(2))
}

// HIGH-PASS FILTER idea: the device keeps a slow-moving estimate of gravity. Whatever
// is left after subtracting it is the bag's own movement, no matter which way it lies.
// (The old formula assumed gravity was always on the Z axis, which fails when the bag tips.)
export function movementIntensity(accel, gravity) {
  return Math.hypot(accel.x - gravity.x, accel.y - gravity.y, accel.z - gravity.z)
}

const GRAVITY_SMOOTHING = 0.99 // how slowly the gravity estimate follows the readings (closer to 1 = slower)

function randomDirection(rand) {
  const z = rand() * 2 - 1
  const phi = rand() * 2 * Math.PI
  const r = Math.sqrt(1 - z * z)
  return { x: r * Math.cos(phi), y: r * Math.sin(phi), z }
}

// The device's state when the app first loads
export function createInitialDevice() {
  const now = Date.now()
  return {
    // --- what the owner controls ---
    armed: true,
    // --- the physical world ---
    online: true,
    battery: 87,
    voltage: voltageFromBattery(87),
    reedOpen: false, // reed switch: false = closed, true = open
    motion: 'still', // 'still' | 'walking' | 'suspicious' | 'violent'
    pose: 'upright', // which way the bag lies (changes the raw X/Y/Z readings)
    // --- sensor readings ---
    accel: { ...POSES.upright }, // simulated MPU6050 reading, in g
    gravityEst: { ...POSES.upright }, // the device's running estimate of gravity
    intensity: 0, // movement left after removing gravity, in g
    recent: [], // last 3 intensities (used to ignore single bumps)
    rssi: -58, // Wi-Fi signal strength in dBm (null while offline)
    temp: 31.2, // MPU6050 internal temperature, in °C
    // --- firmware memory (set by firmware.js) ---
    alarmOn: false,
    alarmSince: null,
    graceSince: null, // when the grace period started (bag opened while armed)
    reedPrev: false,
    onlinePrev: true,
    lastSuspiciousAt: 0,
    lastTheftAt: 0,
    lowBatteryWarned: false,
    // --- clocks ---
    lastSeen: now, // last time the dashboard heard from the device
    clock: now, // "what time is it" for the simulation (updates every second)
    bootTime: now - (3 * 60 + 42) * 60 * 1000, // pretend it booted 3h 42m ago
    firmware: 'v0.1.0-sim',
  }
}

// Called once per second: reads the "sensors" and returns the values that changed.
// `rand` can be replaced in tests so results are repeatable.
export function nextReading(device, rand = Math.random) {
  const now = Date.now()
  const battery = Math.max(1, device.battery - DRAIN_PER_SECOND)

  // Accelerometer = gravity (depends on pose) + a random shake of the current strength
  const gravity = POSES[device.pose] ?? POSES.upright
  const size = (AMPLITUDE[device.motion] ?? AMPLITUDE.still) * (0.85 + 0.3 * rand())
  const dir = randomDirection(rand)
  const accel = {
    x: gravity.x + dir.x * size,
    y: gravity.y + dir.y * size,
    z: gravity.z + dir.z * size,
  }

  // Update the running gravity estimate, then measure movement against it
  const a = GRAVITY_SMOOTHING
  const gravityEst = {
    x: a * device.gravityEst.x + (1 - a) * accel.x,
    y: a * device.gravityEst.y + (1 - a) * accel.y,
    z: a * device.gravityEst.z + (1 - a) * accel.z,
  }
  const intensity = movementIntensity(accel, gravityEst)

  // Wi-Fi signal wanders a little around a typical indoor value; no signal when offline
  const rssi = device.online
    ? Math.round(Math.max(-82, Math.min(-42, (device.rssi ?? -60) + (rand() - 0.5) * 5 + (-58 - (device.rssi ?? -60)) * 0.15)))
    : null

  // Chip temperature drifts slowly towards ~31 °C (slightly warmer when moving a lot)
  const target = device.motion === 'still' ? 31 : 32.5
  const temp = Number((device.temp + (target - device.temp) * 0.03 + (rand() - 0.5) * 0.08).toFixed(2))

  return {
    clock: now,
    battery,
    voltage: voltageFromBattery(battery),
    accel,
    gravityEst,
    intensity,
    recent: [...device.recent, intensity].slice(-3),
    rssi,
    temp,
    lastSeen: device.online ? now : device.lastSeen,
  }
}

export function formatEventId(n) {
  return `EVT-${String(n).padStart(4, '0')}`
}

// Builds an event WITHOUT an id: the database (or local source) assigns the id
export function buildDraft(type, device, description) {
  const meta = getEventMeta(type)
  return {
    timestamp: new Date().toISOString(),
    type,
    severity: meta.severity,
    description: description ?? meta.description,
    battery: Math.round(device.battery),
    deviceStatus: device.online ? 'online' : 'offline',
    simulated: true,
  }
}

// =====================================================================================
//  SAMPLE HISTORY: about a week of believable activity, so Analytics and Event History
//  look real in a demo. It is generated from a fixed seed, so it looks the same every time
//  (handy when you rehearse). Related events come in sequences, like real incidents.
// =====================================================================================

function mulberry32(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// [days ago, hour of day, kind of incident]
const INCIDENTS = [
  [6, 10.5, 'opening'],
  [5, 14.2, 'movement'],
  [5, 15.1, 'theft'],
  [4, 11.8, 'movement'],
  [3, 12.4, 'opening'],
  [3, 16.3, 'falseAlarm'],
  [2, 10.1, 'theft'],
  [2, 15.5, 'movement'],
  [1, 9.4, 'opening'],
  [1, 14.8, 'movement'],
  [0, 6.3, 'movement'],
]

export function seedDrafts(now = Date.now(), seed = 2026) {
  const rand = mulberry32(seed)
  const DAY = 86400000
  const midnight = new Date(now)
  midnight.setHours(0, 0, 0, 0)
  const drafts = []

  // Battery follows a daily pattern: charged overnight, draining through the day
  const batteryAt = (ts, dayShift) => {
    const d = new Date(ts)
    const hour = d.getHours() + d.getMinutes() / 60
    return Math.round(Math.max(25, Math.min(100, 97 - Math.max(0, hour - 7) * 3.4 - dayShift)))
  }

  const add = (ts, type, description, extra = {}) => {
    if (ts > now - 60 * 1000) return // never invent events in the future
    const meta = getEventMeta(type)
    const dayShift = (Math.floor((now - ts) / DAY) * 7) % 5
    drafts.push({
      timestamp: new Date(ts).toISOString(),
      type,
      severity: meta.severity,
      description: description ?? meta.description,
      battery: extra.battery ?? batteryAt(ts, dayShift),
      deviceStatus: extra.deviceStatus ?? 'online',
      simulated: true,
    })
  }

  // Owner's routine: disarm, open, close, arm again (morning and evening)
  for (let ago = 7; ago >= 0; ago--) {
    const base = midnight.getTime() - ago * DAY
    for (const hour of [8.1, 17.6]) {
      const t = base + (hour + (rand() - 0.5) * 0.3) * 3600 * 1000
      add(t, 'disarmed')
      add(t + 8000, 'backpack_opened')
      add(t + 50000, 'backpack_closed')
      add(t + 75000, 'armed')
    }
  }

  // Incidents
  for (const [ago, hour, kind] of INCIDENTS) {
    const t = midnight.getTime() - ago * DAY + hour * 3600 * 1000
    if (kind === 'opening') {
      add(t, 'unauthorized_opening')
      add(t + 5000, 'alarm_triggered', 'Alarm sounded after the 5 s grace period')
      add(t + 35000, 'alarm_stopped', 'Alarm stopped automatically after timeout')
    } else if (kind === 'movement') {
      const g = (0.9 + rand() * 0.5).toFixed(2)
      add(t, 'suspicious_movement', `Movement of ${g} g exceeded the 0.80 g threshold`)
    } else if (kind === 'theft') {
      const g = (2.2 + rand() * 0.9).toFixed(2)
      add(t, 'theft_attempt', `Violent movement of ${g} g detected (possible snatch)`)
      add(t + 1000, 'alarm_triggered', 'Alarm sounded after a theft attempt')
      add(t + 31000, 'alarm_stopped', 'Alarm stopped automatically after timeout')
    } else {
      add(t, 'suspicious_movement', 'Walking exceeded the High-sensitivity threshold (false alarm)')
    }
  }

  // Two Wi-Fi outages and one low-battery warning
  const outage = (ago, hour, minutes) => {
    const t = midnight.getTime() - ago * DAY + hour * 3600 * 1000
    add(t, 'wifi_lost', undefined, { deviceStatus: 'offline' })
    add(t + minutes * 60000, 'wifi_restored')
  }
  outage(4, 12, 4)
  outage(1, 16.7, 1.5)
  add(midnight.getTime() - 3 * DAY + 21.2 * 3600 * 1000, 'low_battery', 'Battery low: 20%', {
    battery: 20,
  })

  return drafts.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
}
