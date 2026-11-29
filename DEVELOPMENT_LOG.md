# DEVELOPMENT_LOG.md

Evidence tags: **[TESTED]** executed · **[CODE]** read in code · **[STATED]** told by the project owner.

## Phase 1: original build (before this log) **[CODE]**
React + Vite + Tailwind dashboard, 8 routed pages (2 placeholders), data-source adapter (local / Supabase), Supabase email login, browser-side simulator generating events, analytics from the event log. File timestamps suggest the work took place on 8 Nov 2026 (not reliable: no git history).

## Phase 2: analysis (28 Nov 2026)
Full read of the source, lint + build, documentation (`PROJECT_CONTEXT.md`, `TODO.md`). Found 19 issues. No code changed.

## Phase 3: completion, polish and hardening (this phase)

### 3.1 Architecture change: physical world vs firmware **[TESTED]**
- Previously scenarios logged events directly. Now `scenarios.js` only changes the simulated *physical world*; `firmware.js` (`runFirmware`, a pure function) decides what is a threat; `DeviceEngine` runs both each second.
- Result: Sensitivity, Grace period, Alarm duration and Low-battery settings really change outcomes; the firmware logic is portable to C++.

### 3.2 Bugs fixed (IDs from the analysis TODO)
| ID | Fix |
|---|---|
| B1 | Movement = reading minus running gravity estimate (high-pass filter); tested in 3 orientations |
| B3 | `getEventMeta()` never returns undefined; defensive `rowToEvent`; `ErrorBoundary`; DB CHECK constraint; tested with corrupt rows |
| B4/B5/B6 | Simulation/firmware/UI separated; `is_simulated` from config; Arm/Disarm documented as simulated |
| B7 | Closing the bag (or disarming) during the grace period cancels the alarm |
| B8 | Offline device cannot send: events queue with original timestamps and flush first on reconnect; status writes pause while offline |
| B9 | Event times come from the (simulated) device at the moment of the event; server-time design recorded for hardware |
| B10 | One `DataSourceBadge`; wording depends on mode; no "Phase 8" text |
| B11 | `saveStatus` creates the `device_status` row if missing |
| B12 | Notifications and Help fully built; alert preferences now functional in-app |
| B15 | Battery drain 0.6 %/min; nearly-empty saved battery restarts as "recharged" |
| B16/B17 | Random activity off by default; queue shown in UI |
| B18 | Pages code-split |
| B19 | 56 automated tests |
Not changed (by decision): B13 one device per account; B14 no sign-up page (users created in Supabase).

### 3.3 New features
Overview status hero + quick controls + 7-day chart; Live Monitoring: signal, temperature, orientation, stored events, grace countdown, theft threshold line; global alarm/grace banner; pop-up alerts; notification centre with unread counter; browser siren (Web Audio); CSV export; phone card layout for Event History; offline demo mode and automatic fallback; scenarios: guided demo, quick pickpocket, theft while Wi-Fi is down, bag bumped once, rotate bag, open bag; realistic deterministic sample history; `supabase/schema.sql` with RLS and auto-provisioning.

### 3.4 Decisions
- **Location page** stays honest (no GPS in the hardware list) but is now a complete "Last Known Status" page with a future-design section.
- The master alert switch is stored in the existing `telegram_enabled` column (renamed in the UI to "Alerts (master switch)") to avoid a schema change; real Telegram delivery is future work.
- Real (non-simulated) events cannot be deleted by the browser (RLS), only simulated ones.
- Sensor noise narrowed and gravity filter slowed after a stress test showed ~3 % of "Snatch and run" demos could miss the theft threshold. Boundary tests now guard this.
- Realtime deliberately **not** added: not needed while the browser is the device; it is the first hardware-phase task.

### 3.5 Verification **[TESTED]**
Lint clean · build OK · 56 tests pass · suite repeated 30x with 0 failures · schema script run twice on PostgreSQL 16 · RLS tested as owner / other user / anonymous. **Not done from the dev environment:** visual check in a real browser, and a run against a live Supabase project (checklist in `docs/PROJECT_COMPLETION_REPORT.md` section 9).

### 3.6 Problems encountered
- Zipped `node_modules` from another OS breaks `vite build` (native binary): reinstall.
- A test exposed that a violent jerk first reports *suspicious movement* then *theft attempt*; kept as realistic escalation.
- Pop-up alerts auto-dismiss after 8 s, which one test initially assumed otherwise.

## Change log
| Date | Change |
|---|---|
| 28 Nov 2026 | Analysis and first documentation |
| 29 Nov 2026 | Phase 3 completion: simulator/firmware split, all pages completed, hardening, tests, schema, guides |
