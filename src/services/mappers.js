import { DEFAULT_SETTINGS } from './settings'
import { formatEventId } from './simulator'
import { HARDWARE_CONNECTED } from '../config'
import { SEVERITIES, getEventMeta } from '../data/eventTypes'

// database row -> the event shape the whole dashboard uses.
// Defensive on purpose: a missing or odd value must never crash a page.
export function rowToEvent(row) {
  const meta = getEventMeta(row.event_type)
  const time = new Date(row.occurred_at)
  const battery = Number(row.battery_percent)
  return {
    id: formatEventId(row.id),
    timestamp: Number.isNaN(time.getTime()) ? new Date(0).toISOString() : time.toISOString(),
    type: row.event_type,
    severity: SEVERITIES.includes(row.severity) ? row.severity : meta.severity,
    description: row.description || meta.description,
    battery: Number.isFinite(battery) ? Math.round(battery) : 0,
    deviceStatus: row.device_status === 'offline' ? 'offline' : 'online',
    simulated: Boolean(row.simulated),
  }
}

// dashboard event -> database row
export function draftToRow(draft, deviceId) {
  return {
    device_id: deviceId,
    event_type: draft.type,
    severity: draft.severity,
    description: draft.description,
    battery_percent: draft.battery,
    device_status: draft.deviceStatus,
    simulated: draft.simulated,
    occurred_at: draft.timestamp,
  }
}

// the live device state -> the device_status row
export function statusRow(device) {
  return {
    armed: device.armed,
    online: device.online,
    battery_percent: Number(device.battery.toFixed(2)),
    battery_voltage: device.voltage,
    reed_open: device.reedOpen,
    alarm_on: device.alarmOn,
    motion: device.motion,
    last_seen: new Date(device.lastSeen).toISOString(),
    boot_time: new Date(device.bootTime).toISOString(),
    is_simulated: !HARDWARE_CONNECTED,
    updated_at: new Date().toISOString(),
  }
}

// three database rows -> the single settings object the Settings page uses
export function rowsToSettings({ device, deviceSettings, userSettings }) {
  const d = DEFAULT_SETTINGS
  return {
    deviceName: device?.name ?? d.deviceName,
    sensitivity: deviceSettings?.sensitivity ?? d.sensitivity,
    gracePeriod: deviceSettings?.grace_period_s ?? d.gracePeriod,
    alarmDuration: deviceSettings?.alarm_duration_s ?? d.alarmDuration,
    lowBatteryLevel: deviceSettings?.low_battery_level ?? d.lowBatteryLevel,
    notifications: {
      telegram: userSettings?.telegram_enabled ?? d.notifications.telegram,
      openings: userSettings?.notify_openings ?? d.notifications.openings,
      movement: userSettings?.notify_movement ?? d.notifications.movement,
      theft: userSettings?.notify_theft ?? d.notifications.theft,
      battery: userSettings?.notify_battery ?? d.notifications.battery,
      connectivity: userSettings?.notify_connectivity ?? d.notifications.connectivity,
    },
  }
}

// a settings change -> which database tables must be updated, and with what
export function settingsToRows(patch) {
  const rows = {}

  if (patch.deviceName !== undefined && patch.deviceName.trim() !== '') {
    rows.device = { name: patch.deviceName.trim() }
  }

  const deviceSettings = {}
  if (patch.sensitivity !== undefined) deviceSettings.sensitivity = patch.sensitivity
  if (patch.gracePeriod !== undefined) deviceSettings.grace_period_s = patch.gracePeriod
  if (patch.alarmDuration !== undefined) deviceSettings.alarm_duration_s = patch.alarmDuration
  if (patch.lowBatteryLevel !== undefined) deviceSettings.low_battery_level = patch.lowBatteryLevel
  if (Object.keys(deviceSettings).length > 0) rows.deviceSettings = deviceSettings

  const n = patch.notifications
  if (n) {
    const userSettings = {}
    if (n.telegram !== undefined) userSettings.telegram_enabled = n.telegram
    if (n.openings !== undefined) userSettings.notify_openings = n.openings
    if (n.movement !== undefined) userSettings.notify_movement = n.movement
    if (n.theft !== undefined) userSettings.notify_theft = n.theft
    if (n.battery !== undefined) userSettings.notify_battery = n.battery
    if (n.connectivity !== undefined) userSettings.notify_connectivity = n.connectivity
    if (Object.keys(userSettings).length > 0) rows.userSettings = userSettings
  }

  return rows
}