// "2026-11-08T10:15:00Z" -> "5 min ago"
export function timeAgo(timestamp, now = Date.now()) {
  const time = new Date(timestamp).getTime()
  if (Number.isNaN(time)) return '—'
  const seconds = Math.max(0, Math.floor((now - time) / 1000))
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.floor(hours / 24)} d ago`
}

// 13320000 (milliseconds) -> "3h 42m"
export function formatUptime(ms) {
  const totalMinutes = Math.floor(ms / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${hours}h ${minutes}m`
}

// "2026-11-08T10:15:00Z" -> "08 Nov, 03:45:00 pm" (in the viewer's time zone)
export function formatDateTime(timestamp) {
  if (Number.isNaN(new Date(timestamp).getTime())) return '—'
  return new Date(timestamp).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}
// Seconds -> "1m 05s" (used for countdowns)
export function formatCountdown(seconds) {
  const s = Math.max(0, Math.ceil(seconds))
  return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`
}
