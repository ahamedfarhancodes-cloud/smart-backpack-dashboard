import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceContext } from './deviceContext'
import { getEventMeta, isAlertEvent } from '../data/eventTypes'
import {
  buildDraft,
  createInitialDevice,
  nextReading,
  voltageFromBattery,
} from '../services/simulator'
import { runFirmware } from '../services/firmware'
import { scenarios } from '../services/scenarios'
import { DEFAULT_SETTINGS } from '../services/settings'

const MAX_EVENTS = 500
const MAX_READINGS = 60 // the chart shows the last 60 seconds
const MAX_TOASTS = 4
const TOAST_LIFETIME = 8000 // ms a pop-up alert stays on screen
const SETTINGS_SAVE_DELAY = 600 // ms to wait after the last settings change
const STATUS_SAVE_INTERVAL = 5000 // ms between device-status checks
const READ_KEY = 'smart-backpack:notifications-read:v1'
const CANCELLED = Symbol('cancelled')

// The simulated device starts from what the database remembers (armed state and battery)
function startingDevice(initial) {
  const base = createInitialDevice()
  const status = initial.status
  if (!status) return base
  const saved = Number(status.battery)
  // A nearly empty saved battery (left over from an earlier session) means "recharged overnight"
  const battery =
    Number.isFinite(saved) && saved > initial.settings.lowBatteryLevel + 5 ? saved : base.battery
  return {
    ...base,
    armed: Boolean(status.armed),
    battery,
    voltage: voltageFromBattery(battery),
  }
}

function readLastRead() {
  try {
    const saved = Number(localStorage.getItem(READ_KEY))
    if (Number.isFinite(saved) && saved > 0) return saved
  } catch {
    // storage blocked: fall through
  }
  return Date.now() // first visit: existing history counts as already read
}

function storeLastRead(time) {
  try {
    localStorage.setItem(READ_KEY, String(time))
  } catch {
    // ignore
  }
}

export default function DeviceEngine({ source, initial, children }) {
  // ----- State: things the screen shows -----
  const [device, setDevice] = useState(() => startingDevice(initial))
  const [events, setEvents] = useState(initial.events)
  const [readings, setReadings] = useState([])
  const [settings, setSettings] = useState(initial.settings)
  const [running, setRunning] = useState(null)
  const [autoEvents, setAutoEvents] = useState(false)
  const [syncError, setSyncError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState([])
  const [readAt, setReadAt] = useState(readLastRead)
  const [simulatorOpen, setSimulatorOpen] = useState(false)
  const [queuedCount, setQueuedCount] = useState(0) // events waiting for Wi-Fi

  // ----- Refs: sticky notes that always hold the latest value -----
  const deviceRef = useRef(device)
  const settingsRef = useRef(initial.settings)
  const runRef = useRef(0)
  const runningRef = useRef(null)
  const queueRef = useRef([]) // events stored on the "device" while Wi-Fi is down
  const autoRef = useRef(false)
  const pendingSettingsRef = useRef({})
  const saveTimerRef = useRef(null)
  const toastTimersRef = useRef(new Set())
  const toastCounterRef = useRef(0)

  useEffect(() => {
    autoRef.current = autoEvents
  }, [autoEvents])

  // ----- Error reporting (shown as a red banner) -----
  const reportError = useCallback((error) => {
    console.error(error)
    setSyncError(error instanceof Error ? error.message : String(error))
  }, [])

  const dismissError = useCallback(() => setSyncError(null), [])

  // ----- Pop-up alerts (toasts) -----
  const dismissToast = useCallback((key) => {
    setToasts((prev) => prev.filter((t) => t.key !== key))
  }, [])

  const pushToasts = useCallback(
    (fresh) => {
      const wanted = fresh.filter((e) => isAlertEvent(e, settingsRef.current.notifications))
      if (wanted.length === 0) return
      const added = wanted.map((event) => ({ key: ++toastCounterRef.current, event }))
      setToasts((prev) => [...prev, ...added].slice(-MAX_TOASTS))
      for (const toast of added) {
        const timer = setTimeout(() => {
          toastTimersRef.current.delete(timer)
          dismissToast(toast.key)
        }, TOAST_LIFETIME)
        toastTimersRef.current.add(timer)
      }
    },
    [dismissToast],
  )

  // ----- Device state -----
  const applyPatch = useCallback((patch) => {
    const current = deviceRef.current
    const next = { ...current, ...patch }
    if (next.alarmOn && !current.alarmOn) next.alarmSince = Date.now()
    if (!next.alarmOn) next.alarmSince = null
    deviceRef.current = next
    setDevice(next)
  }, [])

  // ----- Events: add to the list without duplicates, newest first -----
  const mergeEvents = useCallback((incoming) => {
    setEvents((prev) => {
      const known = new Set(prev.map((e) => e.id))
      const fresh = incoming.filter((e) => !known.has(e.id))
      if (fresh.length === 0) return prev
      return [...fresh, ...prev]
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, MAX_EVENTS)
    })
  }, [])

  // Save events through the data source, then show what came back (with real ids)
  const persistEvents = useCallback(
    async (drafts) => {
      try {
        const saved = await source.insertEvents(drafts)
        mergeEvents(saved)
        pushToasts(saved)
      } catch (error) {
        reportError(error)
      }
    },
    [source, mergeEvents, pushToasts, reportError],
  )

  // Create an event. While the simulated Wi-Fi is down the device cannot send anything,
  // so every event waits in a queue (with its ORIGINAL time) until the connection is back.
  const logEvent = useCallback(
    (type, description) => {
      const draft = buildDraft(type, deviceRef.current, description)
      if (!deviceRef.current.online) {
        queueRef.current.push(draft)
        setQueuedCount(queueRef.current.length)
      } else {
        persistEvents([draft])
      }
    },
    [persistEvents],
  )

  // Deliver the queued events once Wi-Fi is back
  const flushQueue = useCallback(() => {
    const drafts = queueRef.current
    queueRef.current = []
    setQueuedCount(0)
    if (drafts.length > 0) persistEvents(drafts)
  }, [persistEvents])

  // ----- Settings: update the screen at once, save to the source after a short pause -----
  const updateSettings = useCallback(
    (patch) => {
      const next = {
        ...settingsRef.current,
        ...patch,
        ...(patch.notifications
          ? { notifications: { ...settingsRef.current.notifications, ...patch.notifications } }
          : {}),
      }
      settingsRef.current = next
      setSettings(next)

      const pending = pendingSettingsRef.current
      pendingSettingsRef.current = {
        ...pending,
        ...patch,
        ...(patch.notifications
          ? { notifications: { ...pending.notifications, ...patch.notifications } }
          : {}),
      }

      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(async () => {
        const toSave = pendingSettingsRef.current
        pendingSettingsRef.current = {}
        try {
          await source.saveSettings(toSave)
        } catch (error) {
          reportError(error)
        }
      }, SETTINGS_SAVE_DELAY)
    },
    [source, reportError],
  )

  const resetSettings = useCallback(() => updateSettings(DEFAULT_SETTINGS), [updateSettings])

  // ----- Scenarios -----
  const makeApi = useCallback(
    (myRun) => ({
      get: () => deviceRef.current,
      settings: () => settingsRef.current,
      set: applyPatch,
      log: logEvent,
      flushQueue,
      wait: (ms) =>
        new Promise((resolve, reject) => {
          setTimeout(() => {
            if (runRef.current === myRun) resolve()
            else reject(CANCELLED)
          }, ms)
        }),
    }),
    [applyPatch, logEvent, flushQueue],
  )

  const runScenario = useCallback(
    async (key) => {
      const scenario = scenarios[key]
      if (!scenario) return

      if (scenario.kind === 'action') {
        scenario.run(makeApi(null))
        return
      }
      if (runningRef.current) return // only one timed scenario at a time

      const myRun = ++runRef.current
      runningRef.current = key
      setRunning(key)
      try {
        await scenario.run(makeApi(myRun))
      } catch (error) {
        if (error !== CANCELLED) console.error(error)
      } finally {
        if (runRef.current === myRun) {
          runningRef.current = null
          setRunning(null)
        }
      }
    },
    [makeApi],
  )

  // Stop a running scenario and leave the bag in a calm state (does not delete anything)
  const stopScenario = useCallback(() => {
    runRef.current += 1
    runningRef.current = null
    setRunning(null)
    applyPatch({ motion: 'still' })
  }, [applyPatch])

  // Reset the simulated device and delete the simulated events
  const resetSimulation = useCallback(async () => {
    runRef.current += 1 // cancels any scenario that is mid-way
    runningRef.current = null
    queueRef.current = []
    setQueuedCount(0)
    deviceRef.current = createInitialDevice()
    setDevice(deviceRef.current)
    setReadings([])
    setRunning(null)
    setToasts([])
    setBusy(true)
    try {
      await source.clearSimulated()
      setEvents((prev) => prev.filter((e) => !e.simulated))
    } catch (error) {
      reportError(error)
    } finally {
      setBusy(false)
    }
  }, [source, reportError])

  // Add about a week of believable history so charts and tables have something to show
  const loadSampleHistory = useCallback(async () => {
    setBusy(true)
    try {
      mergeEvents(await source.seedHistory())
    } catch (error) {
      reportError(error)
    } finally {
      setBusy(false)
    }
  }, [source, mergeEvents, reportError])

  const markAllRead = useCallback(() => {
    const now = Date.now()
    storeLastRead(now)
    setReadAt(now)
  }, [])

  // ----- The heartbeat: runs once per second -----
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Read the "sensors"
      const patch = nextReading(deviceRef.current)
      applyPatch(patch)
      setReadings((prev) =>
        [
          ...prev,
          {
            label: new Date(patch.clock).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            intensity: patch.intensity,
            battery: patch.battery,
          },
        ].slice(-MAX_READINGS),
      )

      // 2. The "firmware" decides what the readings mean
      const result = runFirmware(deviceRef.current, settingsRef.current, Date.now())
      if (Object.keys(result.patch).length > 0) applyPatch(result.patch)
      if (result.flush) flushQueue() // stored events first, then "Wi-Fi restored"
      for (const event of result.events) logEvent(event.type, event.description)

      // 3. Occasional random background activity (off by default)
      if (autoRef.current && !runningRef.current && Math.random() < 0.02) {
        const roll = Math.random()
        if (deviceRef.current.armed && roll < 0.15) runScenario('suspiciousMovement')
        else if (roll < 0.35) runScenario('bagBumped')
        else runScenario('normalWalking')
      }
    }, 1000)

    const toastTimers = toastTimersRef.current
    return () => {
      clearInterval(timer)
      clearTimeout(saveTimerRef.current)
      toastTimers.forEach(clearTimeout)
      toastTimers.clear()
      runRef.current += 1
    }
  }, [applyPatch, logEvent, flushQueue, runScenario])

  // ----- Save the device snapshot to the source, but only when something changed -----
  useEffect(() => {
    let lastSaved = ''
    const timer = setInterval(async () => {
      const d = deviceRef.current
      if (!d.online) return // an offline device cannot report anything
      const snapshot = JSON.stringify([
        d.armed,
        Math.round(d.battery),
        d.reedOpen,
        d.alarmOn,
        d.motion,
      ])
      if (snapshot === lastSaved) return
      try {
        await source.saveStatus(d)
        lastSaved = snapshot
      } catch (error) {
        reportError(error)
      }
    }, STATUS_SAVE_INTERVAL)
    return () => clearInterval(timer)
  }, [source, reportError])

  // ----- Derived data: calculated from events, never stored -----
  const stats = useMemo(() => {
    const count = (type) => events.filter((e) => e.type === type).length
    return {
      totalThreats: events.filter((e) => getEventMeta(e.type).category === 'threat').length,
      openings: count('unauthorized_opening'),
      movements: count('suspicious_movement'),
      thefts: count('theft_attempt'),
      lastActivity: events[0]?.timestamp ?? null,
    }
  }, [events])

  const unreadCount = useMemo(
    () =>
      events.filter(
        (e) =>
          isAlertEvent(e, settings.notifications) && new Date(e.timestamp).getTime() > readAt,
      ).length,
    [events, settings.notifications, readAt],
  )

  const value = useMemo(
    () => ({
      mode: source.mode,
      device,
      events,
      readings,
      settings,
      stats,
      running,
      busy,
      syncError,
      dismissError,
      autoEvents,
      setAutoEvents,
      updateSettings,
      resetSettings,
      runScenario,
      stopScenario,
      resetSimulation,
      loadSampleHistory,
      toasts,
      dismissToast,
      unreadCount,
      readAt,
      markAllRead,
      simulatorOpen,
      setSimulatorOpen,
      queuedCount,
    }),
    [
      source.mode,
      device,
      events,
      readings,
      settings,
      stats,
      running,
      busy,
      syncError,
      dismissError,
      autoEvents,
      updateSettings,
      resetSettings,
      runScenario,
      stopScenario,
      resetSimulation,
      loadSampleHistory,
      toasts,
      dismissToast,
      unreadCount,
      readAt,
      markAllRead,
      simulatorOpen,
      queuedCount,
    ],
  )

  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>
}
