const STORAGE_KEY = 'smart-backpack:settings:v1'

export const DEFAULT_SETTINGS = {
  deviceName: 'Backpack-01',
  sensitivity: 'medium', // 'low' | 'medium' | 'high'
  gracePeriod: 5, // seconds an open bag waits before the alarm sounds
  alarmDuration: 30, // seconds the alarm rings before stopping by itself
  lowBatteryLevel: 20, // percent
  notifications: {
    telegram: true,
    openings: true,
    movement: true,
    theft: true,
    battery: true,
    connectivity: false,
  },
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const saved = JSON.parse(raw)
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      notifications: { ...DEFAULT_SETTINGS.notifications, ...saved.notifications },
    }
  } catch {
    return DEFAULT_SETTINGS // corrupted or blocked storage: start fresh
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // storage unavailable: settings simply won't persist
  }
}