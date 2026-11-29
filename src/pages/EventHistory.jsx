import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Search,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/EmptyState'
import { useDevice } from '../hooks/useDevice'
import { EVENT_TYPES, getEventMeta } from '../data/eventTypes'
import { batteryTone, toneForSeverity } from '../utils/tones'
import { formatDateTime } from '../utils/format'

const PAGE_SIZE = 10
const SEVERITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 }

const COLUMNS = [
  { key: 'id', label: 'Event ID' },
  { key: 'timestamp', label: 'Timestamp' },
  { key: 'type', label: 'Type' },
  { key: 'description', label: 'Description', sortable: false },
  { key: 'severity', label: 'Severity' },
  { key: 'battery', label: 'Battery' },
  { key: 'deviceStatus', label: 'Device' },
]

const inputClass =
  'rounded-lg border border-line bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500'

// The value a column is sorted by
function sortValue(event, key) {
  if (key === 'timestamp') return new Date(event.timestamp).getTime()
  if (key === 'severity') return SEVERITY_RANK[event.severity] ?? 0
  if (key === 'type') return getEventMeta(event.type).label
  return event[key]
}

// Turns the (filtered and sorted) events into a CSV file the browser downloads.
// Useful for the project report, or to open in Excel.
function exportCsv(rows) {
  const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const header = ['Event ID', 'Timestamp (ISO)', 'Type', 'Description', 'Severity', 'Battery %', 'Device status', 'Simulated']
  const lines = rows.map((e) =>
    [e.id, e.timestamp, getEventMeta(e.type).label, e.description, e.severity, e.battery, e.deviceStatus, e.simulated ? 'yes' : 'no']
      .map(cell)
      .join(','),
  )
  const blob = new Blob([`\uFEFF${[header.map(cell).join(','), ...lines].join('\r\n')}`], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `security-events-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
  return dir === 'asc' ? (
    <ArrowUp className="h-3.5 w-3.5" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5" />
  )
}

export default function EventHistory() {
  const { events } = useDevice()

  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState('all')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState({ key: 'timestamp', dir: 'desc' })
  const [page, setPage] = useState(1)

  const filtersActive =
    query !== '' || severity !== 'all' || type !== 'all' || status !== 'all'

  // Changing any filter sends you back to page 1
  const withReset = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  const clearFilters = () => {
    setQuery('')
    setSeverity('all')
    setType('all')
    setStatus('all')
    setPage(1)
  }

  const toggleSort = (key) => {
    setSort((current) => {
      if (current.key === key) {
        return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
      }
      const startsDescending = ['timestamp', 'severity', 'battery'].includes(key)
      return { key, dir: startsDescending ? 'desc' : 'asc' }
    })
    setPage(1)
  }

  // Filter first, then sort
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = events.filter((e) => {
      if (severity !== 'all' && e.severity !== severity) return false
      if (type !== 'all' && e.type !== type) return false
      if (status !== 'all' && e.deviceStatus !== status) return false
      if (!q) return true
      const label = getEventMeta(e.type).label
      return `${e.id} ${label} ${e.description} ${e.severity}`.toLowerCase().includes(q)
    })

    const direction = sort.dir === 'asc' ? 1 : -1
    return filtered.sort((a, b) => {
      const x = sortValue(a, sort.key)
      const y = sortValue(b, sort.key)
      if (typeof x === 'string') return x.localeCompare(y) * direction
      return (x - y) * direction
    })
  }, [events, query, severity, type, status, sort])

  // Pagination
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const firstIndex = (safePage - 1) * PAGE_SIZE
  const pageRows = rows.slice(firstIndex, firstIndex + PAGE_SIZE)

  return (
    <>
      <PageHeader
        title="Event History"
        description="Every security event, with search, filters and sorting. New events appear as they happen."
      />

      {/* ---- Filters ---- */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={withReset(setQuery)}
            placeholder="Search by ID, type, description or severity"
            className={`${inputClass} w-full pl-9`}
          />
        </div>
        <select className={inputClass} value={severity} onChange={withReset(setSeverity)}>
          <option value="all">All severities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <select className={inputClass} value={type} onChange={withReset(setType)}>
          <option value="all">All event types</option>
          {Object.entries(EVENT_TYPES).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
        <select className={inputClass} value={status} onChange={withReset(setStatus)}>
          <option value="all">Any device status</option>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
        </select>
        <select
          className={`${inputClass} md:hidden`}
          aria-label="Sort events"
          value={`${sort.key}:${sort.dir}`}
          onChange={(e) => {
            const [key, dir] = e.target.value.split(':')
            setSort({ key, dir })
            setPage(1)
          }}
        >
          <option value="timestamp:desc">Newest first</option>
          <option value="timestamp:asc">Oldest first</option>
          <option value="severity:desc">Highest severity</option>
          <option value="battery:asc">Lowest battery</option>
        </select>
        {filtersActive && (
          <button
            onClick={clearFilters}
            className="rounded-lg border border-line px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Clear filters
          </button>
        )}
        <button
          onClick={() => exportCsv(rows)}
          disabled={rows.length === 0}
          className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* ---- Table ---- */}
      <div className="overflow-hidden rounded-xl border border-line bg-panel">
        {/* Phones: one card per event */}
        <ul className="divide-y divide-line md:hidden">
          {pageRows.length === 0 && (
            <li>
              <EmptyState icon={History} title={events.length === 0 ? 'No events yet' : 'No events match your filters'}>
                {events.length === 0
                  ? 'Run a scenario from the Simulator to create some.'
                  : 'Try clearing a filter or searching for something else.'}
              </EmptyState>
            </li>
          )}
          {pageRows.map((e) => (
            <li key={e.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-100">{getEventMeta(e.type).label}</p>
                <Badge tone={toneForSeverity(e.severity)}>{e.severity}</Badge>
              </div>
              <p className="text-sm text-slate-300">{e.description}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">{e.id}</span>
                <span>{formatDateTime(e.timestamp)}</span>
                <Badge tone={batteryTone(e.battery)}>{e.battery}%</Badge>
                <Badge tone={e.deviceStatus === 'online' ? 'success' : 'danger'}>{e.deviceStatus}</Badge>
              </div>
            </li>
          ))}
        </ul>

        {/* Tablets and laptops: the full table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className="px-4 py-3 text-left font-medium"
                    aria-sort={
                      sort.key === col.key
                        ? sort.dir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                  >
                    {col.sortable === false ? (
                      col.label
                    ) : (
                      <button
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-100"
                      >
                        {col.label}
                        <SortIcon active={sort.key === col.key} dir={sort.dir} />
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length}>
                    <EmptyState icon={History} title={events.length === 0 ? 'No events yet' : 'No events match your filters'}>
                      {events.length === 0
                        ? 'Run a scenario from the Simulator to create some.'
                        : 'Try clearing a filter or searching for something else.'}
                    </EmptyState>
                  </td>
                </tr>
              )}
              {pageRows.map((e) => (
                <tr key={e.id} className="hover:bg-slate-900/60">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300">
                    {e.id}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                    {formatDateTime(e.timestamp)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-200">
                    {getEventMeta(e.type).label}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{e.description}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge tone={toneForSeverity(e.severity)}>{e.severity}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge tone={batteryTone(e.battery)}>{e.battery}%</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge tone={e.deviceStatus === 'online' ? 'success' : 'danger'}>
                      {e.deviceStatus}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ---- Pagination bar ---- */}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-slate-400">
          <span>
            {rows.length === 0
              ? '0 events'
              : `Showing ${firstIndex + 1} to ${firstIndex + pageRows.length} of ${rows.length}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className="rounded-lg border border-line p-1.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span>
              Page {safePage} of {pageCount}
            </span>
            <button
              onClick={() => setPage(safePage + 1)}
              disabled={safePage >= pageCount}
              aria-label="Next page"
              className="rounded-lg border border-line p-1.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}