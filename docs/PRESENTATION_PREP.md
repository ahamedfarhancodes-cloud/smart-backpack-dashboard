# Final Presentation Preparation

Everything here is accurate to what was built. Where something is **planned** (real hardware, Realtime, Telegram, GPS) it is labelled that way. Never claim a planned feature as finished: examiners usually ask.

---

## 1. Concise project explanation

**30-second version**
> "Backpacks are easy targets: a thief can unzip one in a crowd or snatch it and run. Our Smart Anti-Theft Backpack detects both. A magnetic switch notices an unauthorized opening, a motion sensor notices a snatch, a buzzer sounds locally, and the owner sees every alert on a web dashboard. I built the complete dashboard and a simulator that behaves like the real electronics, so the software is finished and tested before the hardware arrives."

**2-minute version**
Add: "The simulator has two layers. A *physical world* model produces sensor readings: gravity, shaking, battery drain, Wi-Fi strength. A *firmware* layer interprets those readings and decides what is a threat, using a sensitivity threshold, a debouncing rule, a grace period and cooldowns. The dashboard shows live status, alerts, history and analytics, stored in a Supabase cloud database protected by per-user access rules. The same firmware logic will be ported to the ESP32, which will send events to the same database."

---

## 2. Problem statement and objectives

**Problem.** Bag theft is common in crowded places such as buses, campuses and stations. Owners usually notice only after the bag is gone. Existing solutions are either simple tags (no alarm, no history) or expensive trackers (location only). There is no low-cost way to detect *the attempt* in real time.

**Aim.** Design a low-cost IoT backpack that detects theft attempts, alerts the owner immediately, and records evidence for later review.

**Objectives**
1. Detect unauthorized opening (reed switch) and abnormal movement (MPU6050 accelerometer).
2. Sound a local alarm without needing internet.
3. Report events over Wi-Fi to a cloud database.
4. Present live status, alerts, history and analytics on a web dashboard usable on laptop and phone.
5. Handle real-world issues: false alarms, Wi-Fi loss, low battery.
6. Build and verify all software with a hardware simulator first, so integration risk is low.

**Scope of this phase:** software dashboard and simulator. **Not in this phase:** physical hardware, GPS, phone push messages.

---

## 3. System architecture (slide-ready)

```
 ┌────────── PLANNED HARDWARE (next phase) ──────────┐
 │  MPU6050 (motion)   Reed switch (zipper)          │
 │          \              /                         │
 │            ESP32  ──►  Buzzer (local alarm)       │
 │              │   firmware: thresholds, grace      │
 │              │   period, debouncing, offline queue│
 └──────────────┼────────────────────────────────────┘
                │ Wi-Fi, HTTPS, JSON events
                ▼
        Supabase Edge Function  (checks device token, validates event)
                │
                ▼
        Supabase PostgreSQL  ── Row Level Security ──  Supabase Auth
                │
                ▼
        React web dashboard  (laptop and phone)
                ▲
 ┌──────────────┴─────────── THIS PHASE ──────────────┐
 │  Simulator: "physical world" model + "firmware"    │
 │  model run in the browser and write the same       │
 │  events to the same database                       │
 └────────────────────────────────────────────────────┘
```

**Data flow of one theft event:** zipper opens → reed switch changes → firmware (armed? yes) → `unauthorized_opening` event + grace period → still open after 5 s → alarm → event stored (queued if Wi-Fi is down) → dashboard updates: banner, pop-up, notification, history, analytics.

---

## 4. Technology stack and why

| Technology | Role | Why chosen |
|---|---|---|
| ESP32 *(planned)* | Microcontroller | Built-in Wi-Fi, low cost, enough pins, widely documented |
| MPU6050 *(planned)* | Motion sensor | 3-axis accelerometer (plus gyro and temperature) over I²C, cheap |
| Reed switch + magnet *(planned)* | Open/closed detection | Simple, reliable, near-zero power |
| React 19 | UI | Component model suits a state-driven dashboard |
| Vite 8 | Build tool | Fast development and optimised production build |
| Tailwind CSS 4 | Styling | Consistent design, responsive utilities |
| Recharts | Charts | React-native charting for analytics and live graph |
| Supabase | Backend | PostgreSQL + authentication + access rules without writing a server |
| Vitest + Testing Library | Testing | 56 automated tests |

---

## 5. Key features

- Real-time status: armed state, reed switch, movement, alarm, Wi-Fi and signal, battery and voltage, temperature, uptime.
- Threat detection: unauthorized opening, suspicious movement, theft attempt, each with severity.
- Grace period, alarm with auto-stop, browser siren, silence button.
- Alerts: pop-ups, notification centre with unread count, per-type preferences.
- Event history with search, filter, sort and CSV export.
- Analytics: date ranges, six statistics, five charts.
- Settings: sensitivity, grace period, alarm duration, alert preferences, low-battery level.
- Store-and-forward when Wi-Fi is down; low-battery warning with hysteresis.
- Responsive layout (laptop, tablet, phone); offline demo mode; error containment.
- Security: login, per-user access rules, append-only event log, real events cannot be deleted from the dashboard.
- 12 documented event types: the contract for the future firmware.

---

## 6. Advantages

- **Detects the attempt, not just the loss:** two independent sensors (opening and motion).
- **Works without internet for the alarm:** the buzzer logic is on the device.
- **Low cost:** commodity parts.
- **Evidence trail:** every event is time-stamped with battery level and connectivity.
- **Low integration risk:** the software is complete and tested against a realistic simulator; the event format and database are already fixed.
- **Reconfigurable:** sensitivity, grace period and alarm length without reflashing, via Settings *(planned: device reads these settings)*.
- **Honest data labelling:** simulated and real data can never be confused.

## 7. Limitations (state these confidently)

- Hardware is not integrated yet; all data is simulated and labelled.
- No live push of database changes yet (the dashboard reads the database at load; Realtime is the first hardware-phase task).
- Alerts appear in the dashboard only; phone delivery (for example Telegram) needs a server component.
- No GPS or map, so a stolen bag cannot be located.
- Wi-Fi dependency: away from known Wi-Fi the cloud cannot be reached (events are queued and the local buzzer still works).
- Battery life will be limited by continuous Wi-Fi; needs a sleep strategy.
- Arm/disarm in the simulator comes from the dashboard; a real bag needs an authenticated command path or a physical control.
- One device per account in the current dashboard.
- Sensitivity thresholds are simulated values and must be re-tuned on the real bag.

## 8. Future scope

1. **Real hardware integration:** ESP32 firmware (port `runFirmware` to C++), per-device token, Edge Function ingestion, Supabase Realtime so events appear live.
2. **Phone alerts:** Telegram bot or push notification from a server-side function.
3. **GPS module** and map with the trail and the position at the moment of a theft attempt.
4. **Remote arm/disarm** with a command channel and authentication; physical button or Bluetooth proximity (phone nearby means auto-disarm).
5. **Power management:** deep sleep with MPU6050 wake-on-motion and reed-switch wake.
6. **GSM/LTE fallback** where there is no Wi-Fi.
7. **Smarter detection:** gyroscope data, activity classification (walking, running, riding), learning an owner's normal pattern.
8. **Multi-device and sharing** (family or fleet), role-based access.
9. **Tamper protection:** secure boot, encrypted storage of the device token.

---

## 9. Suggested slide outline (12 slides)

1. Title, name, guide, date
2. Problem statement
3. Objectives
4. Proposed system (hardware overview diagram)
5. Architecture and data flow (the diagram above)
6. Software design: simulated world → firmware → dashboard
7. Detection logic (thresholds, grace period, debouncing, high-pass filter)
8. Dashboard screenshots (Overview, Live Monitoring, Analytics)
9. Database and security (tables, RLS)
10. Testing and results (56 tests; behaviours verified)
11. Advantages, limitations, future scope
12. Conclusion and live demo

---

## 10. Likely viva questions, with answers

### About the idea and scope

**Q1. Why did you simulate the hardware instead of building it?**
Software and hardware are independent risks. By defining the event format and building a realistic simulator first, I could finish and test the dashboard, database and detection logic now. When the ESP32 arrives, only the data source changes: the dashboard stays the same.

**Q2. Is any of this data real?**
No. All data is simulated, and the dashboard says so in several places. Every event is stored with a `simulated` flag, so real hardware data can be separated from demo data in the same table.

**Q3. What exactly is simulated?**
Two layers: the physical world (accelerometer readings including gravity, shaking, battery drain, Wi-Fi signal, zipper state) and the device firmware (the logic that decides what counts as a threat). The scenario buttons only change the physical world; the firmware reacts, so settings such as sensitivity genuinely change the results.

### About sensors and detection

**Q4. How do you tell an unauthorized opening from suspicious movement?**
By source and rule. The reed switch changing from closed to open while the device is armed gives `unauthorized_opening`. The MPU6050 movement level exceeding a threshold gives `suspicious_movement`, and a much stronger jerk gives `theft_attempt`. They are separate event types, stored and charted separately.

**Q5. What is a reed switch?**
A switch with two metal contacts in a glass tube that close when a magnet is near. Magnet on the flap, switch on the body: zipper closed means the contacts are made; opening moves the magnet away and the circuit changes state. It uses almost no power.

**Q6. What does the MPU6050 measure?**
Acceleration on three axes (and rotation, and its own temperature) over I²C. I use the accelerometer. At rest it measures gravity, about 1 g, on whichever axis points down.

**Q7. Why did you not simply use acceleration magnitude?**
Because gravity is always present and depends on orientation. My first formula assumed gravity on the Z axis, so a bag lying on its side looked like it was moving (1.4 g). I now keep a slow-moving estimate of gravity and subtract it, a **high-pass filter**, so only genuine movement counts. The tests prove a resting bag causes no alert in any of three orientations.

**Q8. How do you avoid false alarms?**
Five layers: (1) thresholds with three sensitivity levels; (2) debouncing: two of the last three readings must exceed the threshold, so one bump is ignored; (3) a cooldown after each alert; (4) a grace period for the owner to disarm after an opening; (5) the owner can disarm before opening. It is a trade-off: High sensitivity gives false alarms while walking, Low can miss gentle theft. The Settings demo shows both.

**Q9. What is the grace period?**
When the bag is opened while armed, the device waits (default 5 s) before sounding the alarm, so the real owner can disarm. If the bag is closed or disarmed during that time the alarm is cancelled.

**Q10. What are your threshold numbers?**
Suspicious movement above 1.5 g (Low), 0.8 g (Medium), 0.4 g (High). Theft attempt above 2.0 g at any sensitivity. These are simulated values; they must be re-tuned with the real sensor and bag.

**Q11. Why does the dashboard update once per second?**
That is the simulation tick. A real firmware would sample the MPU6050 many times per second and send a summary. The design (intensity values, debouncing) works the same way.

### About connectivity and reliability

**Q12. What happens if the Wi-Fi drops?**
The alarm logic runs on the device, so the buzzer still works. Events are stored in memory with their original time and delivered when Wi-Fi returns. The dashboard shows a "stored events" counter, and the events arrive with earlier timestamps and an "offline" marker.

**Q13. Can the device report that it is offline?**
No: an offline device cannot send anything. A real dashboard infers it from missing heartbeats. In the simulation the dashboard shows the state directly, and the event is queued and delivered after reconnection.

**Q14. What if the battery runs low?**
A `low_battery` event is raised at the configured level (default 20 %), with a margin before it can re-arm so it does not flicker. Real firmware should also use deep sleep to extend life.

**Q15. What if someone jams the Wi-Fi?**
The local buzzer still sounds and events are queued. Missing heartbeats show the device as offline on the dashboard. A GSM fallback is future scope.

### About the software architecture

**Q16. Explain your architecture.**
Scenarios change a simulated physical world; a pure firmware function interprets it; an engine runs both once per second and keeps dashboard state; pages display that state. The engine saves events through a data-source interface, with two implementations: Supabase and browser-local storage.

**Q17. Why a data-source interface?**
So the dashboard does not depend on where data lives. The same pages work with Supabase, with local storage, and later with live hardware data. It also made offline demo mode possible.

**Q18. Why is the firmware a "pure function"?**
`runFirmware(device, settings, now)` returns the same output for the same input and changes nothing else. That makes it easy to test (I have 15 tests on it) and easy to translate to C++.

**Q19. How do Analytics work?**
Events are filtered by the date range, grouped into hourly or daily buckets, counted per type or category, and drawn with Recharts. Nothing is pre-aggregated, so the numbers always match the event log.

**Q20. Why React, Vite, Tailwind?**
React suits a UI that changes with live state; Vite gives a fast development loop and optimised builds; Tailwind keeps styling consistent and makes the layout responsive without writing separate CSS files.

### About security

**Q21. Is it safe to have the Supabase key in the frontend?**
The *publishable* (anon) key is designed to be public. Data is protected by **Row Level Security** in the database: each user can only access rows tied to their own device. The *service-role* key bypasses those rules, so it is never placed in the frontend or in firmware.

**Q22. What is Row Level Security? How did you verify it?**
Rules inside PostgreSQL that decide, per row, who can read or change it. I ran the setup script on a real PostgreSQL database and tested the app's exact queries as three kinds of user: the owner (works), another user (sees and changes nothing) and an anonymous visitor (sees nothing).

**Q23. How is login handled?**
Supabase Auth with email and password; the browser receives a signed token that accompanies each query. The dashboard's protected routes are for convenience; the real enforcement is the database rules.

**Q24. How will the ESP32 authenticate?**
Each device gets its own secret token. The ESP32 sends events over HTTPS to an Edge Function, which checks the token, validates the data and inserts the event. Putting a database credential in firmware would be unsafe. A lost bag's token can be revoked.

**Q25. Can someone delete evidence?**
From the dashboard no: the event table is append-only (no edit policy) and only *simulated* events can be deleted (for the Reset button). Real events cannot.

### About testing and quality

**Q26. How did you test it?**
56 automated tests: unit tests on the firmware rules; physics tests (a resting bag in any orientation is quiet; each motion mode lands on the intended side of each threshold); integration tests that run full scenarios against the engine with a controlled clock (opening, alarm, silence, pickpocket, offline theft with delayed delivery); whole-app tests that render every page, including with deliberately corrupt data. I also ran the suite 30 times in a row to check that random behaviour never causes failures. The database script and security rules were tested on a real PostgreSQL.

**Q27. What bugs did you find and fix?**
The orientation-dependent movement formula; closing the bag during the grace period not cancelling the alarm; one unknown event type crashing the whole dashboard; and an unlucky noise pattern that occasionally prevented a theft attempt from being detected during a demo, fixed by narrowing the simulated noise and slowing the gravity filter.

### About the future

**Q28. How will you connect the real ESP32?**
Write firmware that reads the sensors, runs the same rules, sounds the buzzer and posts JSON events (type, sequence number, age in milliseconds, battery) to an Edge Function with a device token. Then add a Realtime subscription to the dashboard, switch `HARDWARE_CONNECTED` on, and re-tune thresholds on the real bag.

**Q29. Why does the ESP32 send "age in ms" instead of a timestamp?**
The ESP32 has no real-time clock until it syncs with the internet. The server computes `now − age` as the event time, which also stays correct for events that were queued while offline.

**Q30. How would you save battery?**
Put the ESP32 into deep sleep, and wake on a reed-switch change or an MPU6050 motion interrupt; connect to Wi-Fi only to send events and a periodic heartbeat.

**Q31. Why no GPS?**
It was not in the hardware list, and showing an invented location would be misleading. The Location page says so and explains how GPS would be added, with the trade-offs: cost, battery and privacy.

**Q32. Could this support many users?**
The database already separates users and devices. The dashboard loads one device per account; a device selector is a small extension.

**Q33. What was the hardest part?**
Making the simulator trustworthy: separating the physical world from the firmware logic, getting gravity and orientation right, and making scenarios behave the same way every time so the demonstration is reliable.

**Q34. What did you learn?**
How to design for testability (pure functions, interfaces), how a data model becomes the contract between hardware and software, how security belongs in the database rather than the browser, and why verifying behaviour with automated tests matters before building hardware.

---

## 11. If you are asked something you do not know

Say: "I have not tested that yet; here is how I would approach it…" and describe the approach. Examiners respect honesty about scope far more than a confident wrong answer.
