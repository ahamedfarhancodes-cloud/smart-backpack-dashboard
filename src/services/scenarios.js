import { POSES, POSE_ORDER, voltageFromBattery } from './simulator'

// =====================================================================================
//  SCENARIOS change the PHYSICAL WORLD of the simulated backpack: open the zipper,
//  shake the bag, drop the Wi-Fi. They do NOT create security events themselves.
//  The firmware (firmware.js) watches the sensors and decides what is a threat, so the
//  Sensitivity, Grace period and other Settings genuinely change what happens.
//
//  Two kinds:  'scenario' = a timed script (only one runs at a time)
//              'action'   = an instant button
// =====================================================================================

// If the bag is disarmed, arm it first (so theft scenarios make sense)
async function ensureArmed(api) {
  if (api.get().reedOpen) {
    api.set({ reedOpen: false }) // close it first; the firmware notices on its next check
    await api.wait(1500)
  }
  if (!api.get().armed) {
    api.set({ armed: true, alarmOn: false, graceSince: null })
    api.log('armed')
    await api.wait(800)
  }
}

const seconds = (n) => n * 1000

// ---------- the building blocks (also reused by the guided demo) ----------

const unauthorizedOpening = async (api) => {
  await ensureArmed(api)
  api.set({ reedOpen: true }) // firmware: unauthorized_opening, then the alarm after the grace period
  await api.wait(seconds(api.settings().gracePeriod) + 3000)
}

const suspiciousMovement = async (api) => {
  await ensureArmed(api)
  api.set({ motion: 'suspicious' }) // firmware compares the shaking with the sensitivity threshold
  await api.wait(seconds(7))
  api.set({ motion: 'still' })
}

const snatchAndRun = async (api) => {
  await ensureArmed(api)
  api.set({ motion: 'violent' })
  await api.wait(seconds(5))
  api.set({ motion: 'suspicious' }) // the thief runs away with the bag
  await api.wait(seconds(4))
  api.set({ motion: 'still' })
}

const normalWalking = async (api) => {
  api.set({ motion: 'walking' })
  await api.wait(seconds(10))
  api.set({ motion: 'still' })
}

export const scenarios = {
  // ---------- THEFT SCENARIOS ----------
  unauthorizedOpening: {
    kind: 'scenario',
    group: 'theft',
    label: 'Unauthorized opening',
    help: 'Armed bag is opened. The alarm sounds after the grace period from Settings.',
    run: unauthorizedOpening,
  },

  suspiciousMovement: {
    kind: 'scenario',
    group: 'theft',
    label: 'Suspicious movement',
    help: 'Strong shaking while armed. Not detected at Low sensitivity.',
    run: suspiciousMovement,
  },

  snatchAndRun: {
    kind: 'scenario',
    group: 'theft',
    label: 'Snatch and run',
    help: 'Violent jerk (theft attempt and alarm), then running away.',
    run: snatchAndRun,
  },

  pickpocket: {
    kind: 'scenario',
    group: 'theft',
    label: 'Quick pickpocket',
    help: 'Jostle, zipper opened, then closed again before the grace period ends: no alarm.',
    run: async (api) => {
      await ensureArmed(api)
      api.set({ motion: 'suspicious' })
      await api.wait(seconds(3))
      api.set({ motion: 'still', reedOpen: true })
      await api.wait(seconds(Math.min(2.5, api.settings().gracePeriod - 2)))
      api.set({ reedOpen: false })
      await api.wait(seconds(2))
    },
  },

  offlineTheft: {
    kind: 'scenario',
    group: 'theft',
    label: 'Theft while Wi-Fi is down',
    help: 'Thief opens the bag while offline. Events are stored, then delivered on reconnect.',
    run: async (api) => {
      await ensureArmed(api)
      api.set({ online: false })
      await api.wait(seconds(2))
      api.set({ reedOpen: true })
      await api.wait(seconds(api.settings().gracePeriod) + 1500)
      api.set({ motion: 'violent' })
      await api.wait(seconds(4))
      api.set({ motion: 'still' })
      await api.wait(seconds(2))
      api.set({ online: true, lastSeen: Date.now() }) // firmware delivers the stored events
      await api.wait(seconds(2))
    },
  },

  // ---------- NORMAL ACTIVITY ----------
  normalWalking: {
    kind: 'scenario',
    group: 'normal',
    label: 'Normal walking',
    help: 'Gentle movement for 10 s. Ignored, except at High sensitivity (false alarm).',
    run: normalWalking,
  },

  bagBumped: {
    kind: 'scenario',
    group: 'normal',
    label: 'Bag bumped once',
    help: 'One hard knock. Ignored: a single spike is not a theft (debouncing).',
    run: async (api) => {
      api.set({ motion: 'violent' })
      await api.wait(900)
      api.set({ motion: 'still' })
      await api.wait(seconds(3))
    },
  },

  ownerDisarms: {
    kind: 'scenario',
    group: 'normal',
    label: 'Owner disarms and opens',
    help: 'Owner disarms, opens, closes and arms again. No alarm.',
    run: async (api) => {
      api.set({ armed: false, alarmOn: false, graceSince: null })
      api.log('disarmed')
      await api.wait(seconds(1.5))
      api.set({ reedOpen: true })
      await api.wait(seconds(4))
      api.set({ reedOpen: false })
      await api.wait(seconds(2))
      api.set({ armed: true })
      api.log('armed')
    },
  },

  // ---------- GUIDED DEMO ----------
  guidedDemo: {
    kind: 'scenario',
    group: 'demo',
    label: 'Run the full guided demo',
    help: 'About 40 s: walking, suspicious movement, unauthorized opening, then a snatch.',
    run: async (api) => {
      await normalWalking(api)
      await suspiciousMovement(api)
      await api.wait(seconds(2))
      await unauthorizedOpening(api)
      api.set({ alarmOn: false, graceSince: null }) // the owner silences the alarm...
      api.log('alarm_stopped', 'Alarm silenced by the owner')
      api.set({ reedOpen: false }) // ...and closes the bag
      await api.wait(seconds(3))
      await snatchAndRun(api)
    },
  },

  // ---------- DEVICE CONDITIONS (instant) ----------
  arm: {
    kind: 'action',
    group: 'conditions',
    label: 'Arm',
    run: (api) => {
      // Arming with the bag open starts the grace period straight away
      api.set({ armed: true, graceSince: api.get().reedOpen ? Date.now() : null })
      api.log('armed')
    },
  },

  disarm: {
    kind: 'action',
    group: 'conditions',
    label: 'Disarm',
    run: (api) => {
      api.set({ armed: false, alarmOn: false, graceSince: null })
      api.log('disarmed')
    },
  },

  stopAlarm: {
    kind: 'action',
    group: 'conditions',
    label: 'Stop alarm',
    run: (api) => {
      if (api.get().alarmOn) {
        api.set({ alarmOn: false, graceSince: null })
        api.log('alarm_stopped', 'Alarm silenced by the owner')
      }
    },
  },

  openBag: {
    kind: 'action',
    group: 'conditions',
    label: 'Open bag',
    run: (api) => api.set({ reedOpen: true }),
  },

  closeBag: {
    kind: 'action',
    group: 'conditions',
    label: 'Close bag',
    run: (api) => api.set({ reedOpen: false }),
  },

  rotateBag: {
    kind: 'action',
    group: 'conditions',
    label: 'Rotate bag',
    run: (api) => {
      // Changes which axis gravity is on; the filter must NOT mistake this for movement
      const next = POSE_ORDER[(POSE_ORDER.indexOf(api.get().pose) + 1) % POSE_ORDER.length]
      api.set({ pose: next, gravityEst: { ...POSES[next] }, recent: [] })
    },
  },

  lowBattery: {
    kind: 'action',
    group: 'conditions',
    label: 'Low battery',
    run: (api) => {
      const level = api.settings().lowBatteryLevel - 1
      api.set({ battery: level, voltage: voltageFromBattery(level), lowBatteryWarned: false })
    },
  },

  wifiDrop: {
    kind: 'action',
    group: 'conditions',
    label: 'Wi-Fi drop',
    run: (api) => api.set({ online: false }),
  },

  wifiRestore: {
    kind: 'action',
    group: 'conditions',
    label: 'Wi-Fi restore',
    run: (api) => api.set({ online: true, lastSeen: Date.now() }),
  },

  // ---------- INTERNAL (used by the Settings page, no button in the Simulator panel) ----------
  testAlarm: {
    kind: 'scenario',
    group: 'internal',
    label: 'Test alarm',
    run: async (api) => {
      api.set({ alarmOn: true })
      api.log('alarm_triggered', 'Alarm test (manual)')
      await api.wait(3000)
      api.set({ alarmOn: false })
      api.log('alarm_stopped', 'Alarm test finished')
    },
  },
}
