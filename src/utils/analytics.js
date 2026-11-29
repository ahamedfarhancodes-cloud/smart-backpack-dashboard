import { getEventMeta } from '../data/eventTypes'

const HOUR = 3600 * 1000
const DAY = 24 * HOUR

export const PRESETS = [
  { key: '24h', label: 'Last 24 hours', ms: DAY },
  { key: '3d', label: 'Last 3 days', ms: 3 * DAY },
  { key: '7d', label: 'Last 7 days', ms: 7 * DAY },
]

// Turns the user's choice (a preset or two custom dates) into a start and end time
export function getRange(presetKey, custom, now) {
  if (presetKey === 'custom') {
    const from = custom.from ? new Date(`${custom.from}T00:00:00`).getTime() : null
    const to = custom.to ? new Date(`${custom.to}T23:59:59`).getTime() : null
    if (from !== null && to !== null && from <= to) {
      return { start: from, end: to, valid: true }
    }
    // Incomplete or backwards dates: fall back to 7 days and say so
    return { start: now - 7 * DAY, end: now, valid: false }
  }
  const preset = PRESETS.find((p) => p.key === presetKey) ?? PRESETS[2]
  return { start: now - preset.ms, end: now, valid: true }
}

// Keep only events that happened inside the range
export function filterByRange(events, start, end) {
  return events.filter((e) => {
    const t = new Date(e.timestamp).getTime()
    return t >= start && t <= end
  })
}

// Short ranges are grouped by hour, long ones by day
export function bucketUnit(start, end) {
  return end - start <= 36 * HOUR ? 'hour' : 'day'
}

// Creates the empty "pigeonholes": one per hour or one per day
export function buildBuckets(start, end) {
  const unit = bucketUnit(start, end)
  const cursor = new Date(start)
  if (unit === 'hour') cursor.setMinutes(0, 0, 0)
  else cursor.setHours(0, 0, 0, 0)

  const buckets = []
  while (cursor.getTime() <= end && buckets.length < 366) {
    const bucketStart = cursor.getTime()
    const next = new Date(cursor)
    if (unit === 'hour') next.setHours(next.getHours() + 1)
    else next.setDate(next.getDate() + 1)

    buckets.push({
      start: bucketStart,
      end: next.getTime(),
      label:
        unit === 'hour'
          ? new Date(bucketStart).toLocaleString([], {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
            })
          : new Date(bucketStart).toLocaleDateString([], {
              day: 'numeric',
              month: 'short',
            }),
    })
    cursor.setTime(next.getTime())
  }
  return buckets
}

// Counts events in every bucket. Each bucket becomes one point on a chart.
export function summarizeBuckets(events, buckets) {
  return buckets.map((bucket) => {
    const inBucket = events.filter((e) => {
      const t = new Date(e.timestamp).getTime()
      return t >= bucket.start && t < bucket.end
    })
    const count = (type) => inBucket.filter((e) => e.type === type).length
    const inCategory = (category) =>
      inBucket.filter((e) => getEventMeta(e.type).category === category).length
    const batteries = inBucket.map((e) => e.battery)

    return {
      label: bucket.label,
      total: inBucket.length,
      threats: inCategory('threat'),
      openings: count('unauthorized_opening'),
      movements: count('suspicious_movement'),
      thefts: count('theft_attempt'),
      alarmEvents: inCategory('alarm'),
      access: inCategory('access'),
      system: inCategory('system'),
      // Average battery of the events in this bucket (null = no data, the line skips it)
      battery: batteries.length
        ? Math.round(batteries.reduce((sum, b) => sum + b, 0) / batteries.length)
        : null,
    }
  })
}

// The headline numbers shown above the charts
export function computeStats(events, series) {
  const threats = events.filter((e) => getEventMeta(e.type).category === 'threat').length
  const serious = events.filter((e) => e.severity === 'high' || e.severity === 'critical').length
  const alarms = events.filter((e) => e.type === 'alarm_triggered').length

  let busiest = null
  for (const bucket of series) {
    if (bucket.total > 0 && (!busiest || bucket.total > busiest.total)) busiest = bucket
  }

  const counts = {}
  for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]

  return {
    total: events.length,
    threats,
    serious,
    alarms,
    busiest,
    topType: top ? { type: top[0], count: top[1] } : null,
  }
}