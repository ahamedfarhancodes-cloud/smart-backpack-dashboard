# Project Completion Report

**Project:** IoT-Based Smart Anti-Theft Backpack: Security Dashboard (MDP)
**Phase completed:** Software dashboard and hardware simulator (no physical hardware in this phase)
**Version:** 1.0.0

> **Honesty note on verification.** Everything marked **[TESTED]** was executed during development. Items marked **[NOT YET RUN]** are correct by design and code review but could only be confirmed on your own machine or Supabase project. They are listed with a 10-minute checklist in section 9.

---

## 1. What the project is

A web dashboard for a smart backpack that detects theft. The planned hardware (ESP32, MPU6050 motion sensor, magnetic reed switch, buzzer, battery) is **simulated in software** for this phase. The simulator produces the same signals the real device will send, so the dashboard can be built, tested and demonstrated now, and later fed by real hardware without being rebuilt.

```
Planned system:   Sensors -> ESP32 -> Wi-Fi -> Backend/Database -> Web Dashboard
This phase:       [ Simulated sensors + simulated firmware ]  ->  Database  ->  Web Dashboard
                  (all inside the browser)                       (Supabase)
```

---

## 2. Final features

### Security monitoring
- **Arm / disarm** from the Overview or Settings page.
- **Reed switch** (zipper) state, with an **unauthorized-opening** alert if the bag opens while armed.
- **Grace period:** a visible countdown banner, then the alarm. Disarm or close the bag in time and nothing happens.
- **Alarm:** red banner on every page, optional **browser siren**, auto-stop timer and a Silence button.
- **Movement detection** (MPU6050 model): suspicious movement and theft attempts, with Low / Medium / High sensitivity.
- **Alerts:** pop-up notifications on any page, unread counter in the sidebar, and a full Notifications page.

### Realistic device behaviour
- **Battery** drains over time, with voltage, a low-battery warning and a hysteresis margin so the warning does not flicker.
- **Wi-Fi** signal strength (dBm), connect/disconnect, and **store-and-forward:** while Wi-Fi is down, events wait in the device's memory and are delivered with their **original timestamps** on reconnection. The "Stored events" counter shows this live.
- **Chip temperature, uptime, firmware version, last communication time.**
- **Bag orientation:** the raw X/Y/Z readings change when the bag is rotated, and the system correctly does *not* treat rotation as movement.

### Simulator (Simulator button, top bar)
| Group | Scenarios |
|---|---|
| Guided demo | Full guided demo (about 40 s: walking, suspicious movement, unauthorized opening, silenced, snatch) |
| Theft | Unauthorized opening · Suspicious movement · Snatch and run · Quick pickpocket (no alarm) · Theft while Wi-Fi is down |
| Normal activity | Normal walking · Bag bumped once (ignored) · Owner disarms and opens |
| Device conditions | Arm · Disarm · Stop alarm · Open bag · Close bag · Rotate bag · Low battery · Wi-Fi drop · Wi-Fi restore |
| Tools | Random background activity (off by default) · Load sample history · Reset simulation · Stop running scenario |

### Data and reliability
- **Supabase integration** (login, events, settings, device status) with row-level security. **Local / offline demo mode** that needs no account or internet, selectable at login or automatically offered if the database cannot be reached.
- A page that receives **unexpected data** (unknown event types, invalid severities, bad dates) shows a safe fallback instead of crashing. A crash inside one page is **contained** and the rest of the app keeps running.
- **CSV export** of the event log.
- Simulated and real data are **clearly labelled** everywhere (top-bar badge, per-card badges, sidebar text, a `simulated` flag stored on every event).

---

## 3. Technologies used

| Layer | Technology | Why |
|---|---|---|
| UI framework | React 19 | Component-based, state-driven screens |
| Build tool | Vite 8 | Instant dev server, fast production build |
| Styling | Tailwind CSS 4 | Consistent dark theme, responsive layout |
| Routing | React Router 7 | Eight pages, protected routes |
| Charts | Recharts 3 | Analytics and live movement graph |
| Icons | lucide-react | Consistent icon set |
| Backend | Supabase (PostgreSQL + Auth) | Hosted database, login and row-level security with no server code |
| Testing | Vitest, Testing Library, jsdom | Automated tests (56) |
| Quality | ESLint 10 | Static code checking |
| Browser APIs | Web Audio API | Alarm siren with no sound files |

Language: JavaScript (JSX). About 4,850 lines of application code and 600 lines of tests.

---

## 4. Architecture

```
┌────────────────────────────── Browser ──────────────────────────────┐
│                                                                       │
│  SIMULATED WORLD            SIMULATED FIRMWARE        DASHBOARD       │
│  simulator.js               firmware.js               React pages     │
│  gravity, shaking,    ──►   "what does this    ──►    Overview, Live, │
│  battery, Wi-Fi,            mean?" decides            Analytics,      │
│  zipper                     threats, grace period,    History,        │
│       ▲                     alarm, debouncing         Notifications…  │
│       │                           │                        ▲          │
│  scenarios.js                     ▼                        │          │
│  (buttons change the        DeviceEngine.jsx  ── state ────┘          │
│   physical world)           1 tick per second                         │
│                                   │                                   │
│                    Data-source adapter (one interface, two choices)   │
│                       supabaseSource      localSource                 │
└───────────────────────────┬───────────────────────────────────────────┘
                            │ HTTPS, user's login token
                            ▼
                 Supabase: Auth + PostgreSQL + Row Level Security
```

**Key design ideas**
1. **Physical world vs firmware.** Scenarios only change the world (open the zipper, shake the bag, drop Wi-Fi). The firmware layer decides what counts as a threat, exactly as real ESP32 code would. Settings such as sensitivity genuinely change the outcome.
2. **Pure firmware function.** `runFirmware(device, settings, now)` has no side effects, so it is easy to test and can be ported to C++ for the ESP32.
3. **Data-source adapter.** The dashboard never talks to Supabase directly. It uses a small interface with two implementations, so the same screens run on Supabase or in the browser.
4. **Derived data is calculated, not stored.** Counters and analytics are computed from the event log, so they cannot drift out of sync.

### Data flow of one theft event
`Unauthorized opening button` → scenario sets `reedOpen = true` → next 1-second tick: firmware sees the reed switch changed while armed → emits `unauthorized_opening` and starts the grace period → engine saves the event (database, or a queue if Wi-Fi is down) → React state updates → banner, pop-up, notification badge, Event History and Analytics all update.

### Database (see `supabase/schema.sql`)
`devices`, `device_settings`, `user_settings`, `device_status`, `security_events` (append-only log). A trigger creates a device and default settings for every new user.

---

## 5. What each page does

| Page | Purpose |
|---|---|
| **Login** | Email/password sign-in, or "Continue in offline demo mode" |
| **Overview** | Status hero with quick Arm / Disarm / Silence, 9 status cards (security, connection with signal, battery, voltage, counters, last activity, uptime), 7-day threat chart, latest events |
| **Live Monitoring** | Reed switch, movement vs threshold, alarm, Wi-Fi, last communication, chip temperature, bag orientation, stored events, raw X/Y/Z, 60-second movement chart with alert and theft thresholds |
| **Analytics** | Date presets (24 hours, 3 days, 7 days) or a custom range; six headline statistics (events, threats, high/critical, alarms, busiest period, most common event); five charts: security events over time, theft attempts, opening vs. movement detections, battery level history, device activity trends by category |
| **Event History** | Search, filters (severity, type, device status), sortable columns, pagination, **CSV export**; card layout on phones |
| **Notifications** | Alerts you opted into, filter by Threats / Alarms / Battery and Wi-Fi, unread markers, Mark all as read |
| **Last Known Status** | When the device was last heard from, last threat, signal, battery. States clearly that this prototype has **no GPS**, and explains how location would be added |
| **Settings** | Arm/disarm, sensitivity, grace period, alarm duration, alert preferences, device name, low-battery level, demo-data tools |
| **Help** | Getting started, page guide, every simulator button explained, how detection works, troubleshooting |

---

## 6. Problems from the previous phase that were fixed

| # | Previous problem | Fix |
|---|---|---|
| B1 | Movement formula assumed gravity is always on Z; a resting bag lying on its side read 1.4 to 2 g | High-pass filter: subtract a running gravity estimate. Tested in all three orientations |
| B2 | Dashboard looked "live" only because the same tab created events | Honest labelling; clear architecture (simulated world → firmware → database → dashboard); Realtime listed as future work |
| B3 | Unknown event type crashed the page (6 unguarded lookups) | One safe lookup function, defensive mappers, error boundary, database CHECK constraint. Tested with corrupt data |
| B4/B5 | Simulation and Arm/Disarm buttons tangled with the display | Separated into simulator, firmware and UI |
| B6 | `is_simulated` hard-coded | Driven by one config switch |
| B7 | Closing the bag during the grace period did not cancel the alarm | Fixed in firmware and tested |
| B10 | Stale texts, "SIMULATED" labels scattered | Single badge component, accurate wording per mode |
| B11 | `device_status` update failed forever if the row did not exist | Falls back to creating the row |
| B12 | Notifications and Help were placeholders | Fully built |
| B15 | Battery drained 3 % per minute and the low value persisted into later sessions | 0.6 % per minute; a nearly empty saved value resets to "recharged" on start |
| B16/B17 | Random background events always on | Off by default so demos are predictable |

---

## 7. Test and quality results **[TESTED]**

| Check | Result |
|---|---|
| `npm run lint` | 0 problems |
| `npm run build` | Succeeds; pages are code-split |
| `npm test` | **56 tests pass** (15 firmware, 15 simulator/physics/history, 18 whole-app, 8 live-engine) |
| Stability | Full suite run **30 times in a row**, 0 failures (the engine uses randomness, so this matters) |
| Database script | Run on a real PostgreSQL 16: runs twice without error (idempotent); new-user trigger works; catch-up for existing users works |
| Security policies | Tested as user A, user B and an anonymous visitor using the app's exact queries: users cannot read, write or delete each other's data; anonymous sees nothing; event history cannot be edited; real (non-simulated) events cannot be deleted; invalid event types are rejected |

What the automated tests prove, for example:
- A resting bag in **any** orientation causes no alert; shaking does.
- Walking: no alert at Medium, a false alarm at High. Suspicious shaking: detected at Medium and High, **not** at Low.
- A single bump is ignored (debouncing); a sustained violent jerk is a theft attempt followed by the alarm.
- Closing the bag during the grace period cancels the alarm; leaving it open triggers it.
- Theft while Wi-Fi is down: events are stored, then delivered in order with their original times.
- Every page renders; corrupt data does not crash any page; the guided demo runs to completion.

---

## 8. Known limitations (be upfront about these)

- **No real hardware yet.** All data is simulated, and labelled as such.
- **The simulator runs in the browser.** It only runs while a dashboard tab is open, and events from other sources are not pushed live: there is no Supabase Realtime subscription yet, and the dashboard reads the database once at load. (Not an issue for the demo; the first thing to add with real hardware.)
- **No phone delivery of alerts** (for example Telegram). Alerts appear inside the dashboard.
- **No GPS / map.** The hardware list has no GPS module; the Location page says so.
- **Single device per account** (the dashboard loads the oldest device).
- **Arm/disarm buttons control the simulated device.** A real device would need a command channel.
- **Local / offline mode resets on refresh** (events live in browser memory; only settings persist).

---

## 9. Items to confirm on your own machine **[NOT YET RUN]**

I could not open a real browser or connect to your Supabase project from the development environment, so please run this 10-minute checklist once:

1. `npm install`, `npm run dev`, open the app. Click **Continue in offline demo mode** (or sign in). Overview loads with sample history.
2. Simulator → *Unauthorized opening*: amber banner, then red banner; pop-up appears; Event History shows two new events.
3. Resize the browser narrow (or open on your phone): header fits, Event History shows cards, simulator panel fills the screen.
4. Turn the speaker icon on, run *Snatch and run*: siren plays; *Silence alarm* stops it.
5. **Supabase:** run `supabase/schema.sql`, create a user, put the two keys in `.env.local`, restart `npm run dev`, sign in. Run a scenario, refresh the page: the events are still there. Settings changes also survive a refresh.
6. Simulator → *Reset simulation…* removes the simulated events.
7. Disconnect the internet, refresh: the app should offer *Use offline demo mode* on the error screen.

If anything differs, `docs/SETUP_GUIDE.md` has a troubleshooting table.

---

## 10. How real hardware will replace the simulator

| Simulator piece | Real replacement |
|---|---|
| `simulator.js` (gravity, shaking, battery, Wi-Fi, zipper) | The real MPU6050, reed switch, battery divider and Wi-Fi radio |
| `firmware.js` (`runFirmware`) | The same logic written in C++ on the ESP32, with the same thresholds, grace period and debouncing |
| `scenarios.js` | Real actions: opening the zipper, shaking the bag |
| Browser saving events to Supabase | ESP32 posting JSON over HTTPS to a Supabase Edge Function, which validates a per-device token and stores the event |
| Browser reading the database once | A Supabase Realtime subscription, so new events appear live |
| `HARDWARE_CONNECTED = false` in `src/config.js` | Set to `true`: badges change from SIMULATED DATA to LIVE HARDWARE |

The event vocabulary (12 event types) and the database tables are already the contract the firmware must follow. Full design notes are in `PROJECT_CONTEXT.md` section 12.
