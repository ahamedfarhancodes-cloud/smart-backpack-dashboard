// Which color family a battery percentage belongs to
export function batteryTone(percent) {
  if (!Number.isFinite(percent)) return 'neutral'
  if (percent > 50) return 'success'
  if (percent > 20) return 'warning'
  return 'danger'
}

// Which color family a severity belongs to
export const severityTone = {
  low: 'info',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
}
// Safe version: an unexpected severity gets a neutral color instead of crashing
export function toneForSeverity(severity) {
  return severityTone[severity] ?? 'neutral'
}

// Wi-Fi signal strength (dBm) in words
export function signalLabel(rssi) {
  if (rssi == null) return 'No signal'
  if (rssi >= -55) return 'Excellent'
  if (rssi >= -67) return 'Good'
  if (rssi >= -75) return 'Fair'
  return 'Weak'
}
