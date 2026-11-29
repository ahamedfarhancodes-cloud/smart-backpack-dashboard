import { THRESHOLDS, THEFT_THRESHOLD } from './simulator'

// =====================================================================================
//  THE "FIRMWARE" of the simulated backpack.
//  Real ESP32 firmware would run this same logic in C++. It looks at the sensors and
//  decides what is a security event. The dashboard only displays the result.
//
//  runFirmware() is a PURE function: same inputs, same outputs, no side effects.
//  That makes it easy to test, and easy to port to the real device later.
// =====================================================================================

export const COOLDOWN = {
  suspicious: 8000, // ms: after a movement alert, stay quiet so one shake is not 20 alerts
  theft: 15000,
}

// How many of the last 3 one-second samples must exceed a threshold. Requiring 2 means a
// single bump (dropping the bag on a table) is ignored: this is called debouncing.
const SAMPLES_NEEDED = 2

const exceeds = (recent, threshold) =>
  recent.filter((value) => value > threshold).length >= SAMPLES_NEEDED

// Returns { patch, events, flush }:
//   patch  = changes to the device's own memory
//   events = what the device reports, in order: [{ type, description }]
//   flush  = true when Wi-Fi just came back and stored events must be delivered first
export function runFirmware(device, settings, now = Date.now()) {
  const patch = {}
  const events = []
  let flush = false
  let graceSince = device.graceSince
  let alarmOn = device.alarmOn

  // ---- 1. Wi-Fi connection changes ----
  if (device.online !== device.onlinePrev) {
    patch.onlinePrev = device.online
    if (device.online) {
      flush = true
      events.push({ type: 'wifi_restored' })
    } else {
      // The device cannot send this while offline: it is stored and delivered on reconnect
      events.push({ type: 'wifi_lost' })
    }
  }

  // ---- 2. Reed switch (the zipper magnet) ----
  if (device.reedOpen !== device.reedPrev) {
    patch.reedPrev = device.reedOpen
    if (device.reedOpen) {
      if (device.armed) {
        events.push({ type: 'unauthorized_opening' })
        graceSince = now // the owner has a few seconds to disarm before the alarm sounds
      } else {
        events.push({ type: 'backpack_opened' })
      }
    } else {
      events.push({ type: 'backpack_closed' })
      graceSince = null // closing the bag cancels the pending alarm
    }
  }

  // ---- 3. Grace period over, bag still open and armed: sound the alarm ----
  if (graceSince && (!device.armed || !device.reedOpen)) graceSince = null
  if (graceSince && !alarmOn && now - graceSince >= settings.gracePeriod * 1000) {
    alarmOn = true
    graceSince = null
    events.push({
      type: 'alarm_triggered',
      description: `Alarm sounded: bag still open after the ${settings.gracePeriod} s grace period`,
    })
  }

  // ---- 4. Motion (only while armed) ----
  if (device.armed) {
    const level = THRESHOLDS[settings.sensitivity] ?? THRESHOLDS.medium
    const peak = Math.max(0, ...device.recent)
    if (exceeds(device.recent, THEFT_THRESHOLD) && now - device.lastTheftAt > COOLDOWN.theft) {
      patch.lastTheftAt = now
      events.push({
        type: 'theft_attempt',
        description: `Violent movement of ${peak.toFixed(2)} g detected (possible snatch)`,
      })
      if (!alarmOn) {
        alarmOn = true
        events.push({ type: 'alarm_triggered', description: 'Alarm sounded after a theft attempt' })
      }
    } else if (
      exceeds(device.recent, level) &&
      now - device.lastSuspiciousAt > COOLDOWN.suspicious &&
      now - device.lastTheftAt > COOLDOWN.suspicious
    ) {
      patch.lastSuspiciousAt = now
      events.push({
        type: 'suspicious_movement',
        description: `Movement of ${peak.toFixed(2)} g exceeded the ${level.toFixed(2)} g threshold`,
      })
    }
  }

  // ---- 5. The alarm stops by itself after the duration from Settings ----
  if (
    alarmOn &&
    device.alarmOn && // it was already ringing before this step
    device.alarmSince &&
    now - device.alarmSince > settings.alarmDuration * 1000
  ) {
    alarmOn = false
    events.push({ type: 'alarm_stopped', description: 'Alarm stopped automatically after timeout' })
  }

  // ---- 6. Low battery warning (with a margin, so it does not flicker) ----
  if (device.battery <= settings.lowBatteryLevel && !device.lowBatteryWarned) {
    patch.lowBatteryWarned = true
    events.push({ type: 'low_battery', description: `Battery low: ${Math.round(device.battery)}%` })
  } else if (device.battery > settings.lowBatteryLevel + 5 && device.lowBatteryWarned) {
    patch.lowBatteryWarned = false
  }

  if (graceSince !== device.graceSince) patch.graceSince = graceSince
  if (alarmOn !== device.alarmOn) patch.alarmOn = alarmOn

  return { patch, events, flush }
}
