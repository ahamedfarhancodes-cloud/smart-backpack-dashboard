// Every kind of event the device (real or simulated) can report.
// "category" is used later for counting and filtering.
export const EVENT_TYPES = {
  unauthorized_opening: {
    label: 'Unauthorized opening',
    severity: 'high',
    category: 'threat',
    description: 'Backpack opened while armed',
    notify: 'openings',
  },
  suspicious_movement: {
    label: 'Suspicious movement',
    severity: 'medium',
    category: 'threat',
    description: 'Unusual movement detected while armed',
    notify: 'movement',
  },
  theft_attempt: {
    label: 'Theft attempt',
    severity: 'critical',
    category: 'threat',
    description: 'Sudden violent movement detected (possible snatch)',
    notify: 'theft',
  },
  alarm_triggered: {
    label: 'Alarm triggered',
    severity: 'high',
    category: 'alarm',
    description: 'Buzzer alarm activated',
    notify: 'theft',
  },
  alarm_stopped: {
    label: 'Alarm stopped',
    severity: 'low',
    category: 'alarm',
    description: 'Buzzer alarm turned off',
  },
  backpack_opened: {
    label: 'Backpack opened',
    severity: 'low',
    category: 'access',
    description: 'Backpack opened by the owner',
  },
  backpack_closed: {
    label: 'Backpack closed',
    severity: 'low',
    category: 'access',
    description: 'Backpack closed',
  },
  armed: {
    label: 'Armed',
    severity: 'low',
    category: 'system',
    description: 'Device armed',
  },
  disarmed: {
    label: 'Disarmed',
    severity: 'low',
    category: 'system',
    description: 'Device disarmed by the owner',
  },
  low_battery: {
    label: 'Low battery',
    severity: 'medium',
    category: 'system',
    description: 'Battery level is low',
    notify: 'battery',
  },
  wifi_lost: {
    label: 'Wi-Fi lost',
    severity: 'medium',
    category: 'system',
    description: 'Device lost its Wi-Fi connection',
    notify: 'connectivity',
  },
  wifi_restored: {
    label: 'Wi-Fi restored',
    severity: 'low',
    category: 'system',
    description: 'Device reconnected to Wi-Fi',
    notify: 'connectivity',
  },
}
export const SEVERITIES = ['low', 'medium', 'high', 'critical']

// What the dashboard shows for an event type it has never heard of. Real hardware could
// one day send a new type; the UI must keep working instead of crashing.
const UNKNOWN_EVENT = {
  label: 'Unknown event',
  severity: 'low',
  category: 'system',
  description: 'Unrecognised event type',
  notify: null,
}

// ALWAYS use this instead of EVENT_TYPES[type]: it never returns undefined.
export function getEventMeta(type) {
  return (
    EVENT_TYPES[type] ?? {
      ...UNKNOWN_EVENT,
      label: type ? `Unknown (${type})` : UNKNOWN_EVENT.label,
    }
  )
}

// Is this event something the owner should be alerted about?
// (a master switch plus one switch per kind of alert, all from Settings)
export function isAlertEvent(event, prefs) {
  const key = getEventMeta(event.type).notify
  if (!key || !prefs) return false
  return Boolean(prefs.telegram && prefs[key])
}
