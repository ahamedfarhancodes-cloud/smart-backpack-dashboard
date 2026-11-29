# PROJECT_CONTEXT.md

Technical reference for the **IoT-Based Smart Anti-Theft Backpack** dashboard (v1.0).
Evidence tags: **[TESTED]** executed and verified · **[CODE]** verified by reading the code · **[PLANNED]** designed, not built · **[UNKNOWN]** not verifiable here.

## 1. Overview
- Goal **[STATED]**: smart backpack that detects theft; ESP32 + MPU6050 + reed switch + buzzer + battery; dashboard over Wi-Fi/database.
- This phase: complete dashboard + hardware **simulator**. **No physical hardware.** All data is labelled simulated.
- Planned chain: `Sensors -> ESP32 -> Wi-Fi -> Backend/Database -> Web Dashboard`.

## 2. Stack **[CODE]**
React 19 · Vite 8 · Tailwind CSS 4 · React Router 7 · Recharts 3 · lucide-react · Supabase (supabase-js 2: Auth + PostgreSQL) · Vitest + Testing Library + jsdom · ESLint 10. JavaScript only.
Env variable names: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable key only).

## 3. Folder structure
```
src/
  config.js                  HARDWARE_CONNECTED switch (labels follow it)
  main.jsx, App.jsx          providers and routes (pages are lazy-loaded)
  context/
    AuthProvider.jsx         Supabase session + offline demo ("guest") mode
    DeviceProvider.jsx       chooses data source, loads initial data, fallback to local
    DeviceEngine.jsx         1 Hz loop: sensors -> firmware -> events; state, toasts, unread
  services/
    simulator.js             "physical world": gravity, shake, battery, Wi-Fi, temp; sample history
    firmware.js              "firmware": pure runFirmware(device, settings, now)
    scenarios.js             simulator buttons (change the physical world only)
    mappers.js               DB row <-> dashboard shape (defensive)
    settings.js              defaults + localStorage
    dataSources/             supabaseSource.js, localSource.js (same interface)
  data/eventTypes.js         12 event types, getEventMeta() (never undefined), isAlertEvent()
  pages/                     Login, Overview, LiveMonitoring, Analytics, EventHistory,
                             Notifications, Location (Last Known Status), Settings, Help
  components/                AlarmBanner, ToastHost, SimulatorPanel, ErrorBoundary, StatusCard,
                             Sidebar, MovementChart, EmptyState, ui/*, charts/*
  utils/                     analytics.js, format.js, tones.js, alarmSound.js
  test/                      setup, helpers, harness
supabase/schema.sql          tables, RLS policies, new-user trigger
docs/                        guides (setup, demo, presentation, deployment, report)
```

## 4. Architecture and data flow **[CODE][TESTED]**
```
scenario buttons -> change PHYSICAL WORLD (reedOpen, motion, pose, online, battery)
every 1 s:  nextReading()  -> sensor values (accel, intensity via high-pass filter, rssi, temp)
            runFirmware()  -> events + state changes (grace period, alarm, motion, wifi, battery)
            logEvent()     -> source.insertEvents()  (or queue while "Wi-Fi" is down)
            state -> React context -> pages, banner, toasts, unread counter
every 5 s:  saveStatus() to device_status if changed and device online
```
- **Firmware rules** (`firmware.js`): reed open+armed => `unauthorized_opening` + grace period; still open after grace => `alarm_triggered`; close/disarm cancels; motion needs 2 of last 3 one-second samples above threshold (debounce); suspicious thresholds Low 1.5 / Medium 0.8 / High 0.4 g; theft > 2.0 g (also raises the alarm); cooldowns 8 s / 15 s; alarm auto-stops; low battery with +5 % hysteresis; Wi-Fi edges (events queued while offline, flushed first on reconnect).
- **Movement metric**: distance between the accelerometer reading and a slow running gravity estimate (smoothing 0.99), so orientation does not matter.
- **Adapter**: `load / insertEvents / saveSettings / saveStatus / clearSimulated / seedHistory`.

## 5. Pages
Overview (status hero, quick Arm/Disarm/Silence, 9 cards, 7-day chart, recent events) · Live Monitoring (9 cards, raw X/Y/Z, 60 s chart with two threshold lines) · Analytics (3 presets + custom range, 6 stats, 5 charts) · Event History (search, 3 filters, sort, pagination, CSV, mobile cards) · Notifications (filters, unread, mark read) · Last Known Status (no GPS; explains future tracking) · Settings (arm, sensitivity, grace, alarm, alerts, device, demo tools) · Help (guide, simulator reference, troubleshooting).

## 6. Authentication **[CODE]**
Supabase email/password. `ProtectedRoute` redirects to `/login` when Supabase is configured and no user/guest. "Continue in offline demo mode" (sessionStorage flag) uses the local source. Real access control is the database RLS, not the route guard.

## 7. Database **[TESTED on PostgreSQL 16 with an auth stub; not against a live Supabase project]**
Tables: `devices(owner_id)`, `device_settings`, `user_settings`, `device_status`, `security_events` (append-only; `event_type`/`severity` CHECK constraints). RLS: owner-only access via `owns_device()`; events: select/insert + delete only where `simulated = true`; no event update policy; devices created only by the `provision_new_user()` trigger. Verified: owner works, other user blocked, anonymous sees nothing, invalid type rejected, history cannot be edited, real events survive reset.

## 8. Real-time behaviour
**Supabase Realtime is not implemented [CODE].** The dashboard loads the database once. "Live" values come from the simulation loop in the same tab. Rows written by another producer (the future ESP32) will not appear until Realtime (or polling) is added.

## 9. Verification summary **[TESTED]**
`npm run lint` clean · `npm run build` succeeds · `npm test`: 56 tests pass (firmware 15, simulator/physics/history 15, whole app 18, engine integration 8) · full suite run 30 times, 0 failures · UI not opened in a real browser from the dev environment (see completion report section 9 for your checklist).

## 10. Unresolved / unknown
- Behaviour against **your live Supabase project** (keys, auth settings) **[UNKNOWN]**: follow the checklist in the completion report.
- Whether an older database from the previous phase uses the same column names (the code expects those in `schema.sql`) **[UNKNOWN]**.
- Real MPU6050 mounting orientation, noise level and the right thresholds **[UNKNOWN until hardware]**.
- Whether arm/disarm will be dashboard-driven, button-driven, or both **[OPEN DECISION]**.

## 11. Hardware integration design **[PLANNED]**

### 11.1 Path
`ESP32 -> HTTPS POST JSON + device token -> Supabase Edge Function "ingest" -> security_events / device_status -> Realtime -> dashboard`.
The Edge Function holds the powerful key; **no service-role key in firmware or frontend**.

### 11.2 Messages (reuse the 12 event types)
```json
{ "kind": "event", "event_type": "unauthorized_opening", "seq": 1042, "age_ms": 0,
  "battery_percent": 84.5, "detail": { "intensity_g": 1.12 } }
{ "kind": "status", "seq": 1043, "armed": true, "reed_open": false, "alarm_on": false,
  "motion": "still", "battery_percent": 84.5, "battery_voltage": 3.98, "rssi": -61, "uptime_s": 13320, "fw": "0.1.0" }
```
- Device id comes from the token. `age_ms` lets the server compute the event time (ESP32 has no RTC). `seq` + a unique `(device_id, seq)` constraint makes retries safe.
- Motion vs opening are already separate types: reed => `unauthorized_opening`/`backpack_opened`/`backpack_closed`; MPU6050 => `suspicious_movement`/`theft_attempt`.

### 11.3 Changes needed in this codebase
1. `supabaseSource`: add `subscribe()` (Realtime `postgres_changes` on `security_events` INSERT and `device_status` UPDATE), or poll every ~5 s.
2. `DeviceEngine`: a **live-device mode** that builds `device` from `device_status`, disables the 1 Hz simulation, firmware step and fake status writes; keep the simulator as a demo mode.
3. `config.js`: `HARDWARE_CONNECTED = true`; `mappers.statusRow` already follows it.
4. Online/offline inferred from `last_seen` (a device cannot report that it is offline).
5. Command channel for arm/disarm (`device_commands` table polled by the ESP32, or MQTT).
6. Port `runFirmware` to C++ with the same thresholds; re-tune on the real bag.

### 11.4 Security and reliability
Per-device revocable token (store a hash); TLS with certificate validation on the ESP32; validate type/range/size/rate server-side; Wi-Fi credentials in a git-ignored `config.h`; offline ring buffer with retry/backoff; reed-switch debounce; watchdog; battery via ADC divider; deep sleep with MPU6050 wake-on-motion and reed wake.
