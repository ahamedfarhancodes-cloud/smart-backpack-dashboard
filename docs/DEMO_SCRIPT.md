# Faculty Demonstration Script

**Total time:** about 18 minutes (a 10-minute short version is at the end).
**Format:** each step says **CLICK** (what to do), **SHOW** (what to point at), **SAY** (what to explain). Timings were measured on the simulator with default settings (Medium sensitivity, 5 s grace period, 30 s alarm).

> You will be on **Overview** most of the time with the **Simulator** panel open beside it. Practise this script twice before the evaluation. The whole demo is predictable on purpose: random background activity is off.

---

## 0. Preparation (do this 10 minutes before)

- [ ] Laptop charged and plugged in. Browser zoom **100 %** (or 110 % for a projector). Close other tabs and notifications.
- [ ] Start the app (`npm run dev`, or open your deployed link). **Sign in**, or click **Continue in offline demo mode** if there is no reliable internet. Keep the backup plan in mind: *offline demo mode needs no internet at all*.
- [ ] Top bar: click the **🔊 speaker** once so it turns blue (sound on). Test the volume with Simulator → *Unauthorized opening* → wait for the siren → **Silence alarm**.
- [ ] Simulator → **Reset simulation and clear simulated events** (OK) → **Load sample history**. Wait one second.
- [ ] **Settings:** Motion sensitivity **Medium**, Grace period **5 seconds**, Alarm duration **30 seconds**, alert master switch **on**.
- [ ] **Notifications** → **Mark all as read**, then go back to **Overview**.
- [ ] Open the Simulator panel once, close it. The top bar should say **SIMULATED DATA**.
- [ ] Have the architecture diagram (from `PRESENTATION_PREP.md`) ready on a slide for Step 9.

---

## 1. Introduction (1.5 min)

**SHOW:** Overview page, no clicking.

**SAY:**
> "This is the security console for our IoT Smart Anti-Theft Backpack. The idea: a backpack that knows when it is being opened or snatched and tells its owner immediately.
> The planned hardware is an ESP32 with a motion sensor, a magnetic zipper switch, a buzzer and a battery. In this phase I built the full software side. Because the hardware is not connected yet, I wrote a simulator that produces the same signals the real device will. Everything you see is clearly labelled **SIMULATED DATA** (point to the top-right badge), and every event in the database carries a *simulated* flag, so real data can be told apart later.
> The important part is that the simulator imitates the *whole* chain: sensors, device firmware logic, Wi-Fi, and the cloud database, so replacing it with the real ESP32 later does not require rebuilding the dashboard."

---

## 2. Dashboard overview (2 min)

**SHOW** (point with the cursor, top to bottom):
1. **Status panel** (green, "armed and being monitored"): device name, online, battery. Buttons: **Disarm**, **Simulator**.
2. **Cards:** *Security* = Armed · *Connection* = Online with **Wi-Fi signal in dBm** · *Battery* with the bar and voltage · counters for security events, unauthorized openings, suspicious movements · last activity · uptime and firmware.
3. **Threat activity, last 7 days** chart.
4. **Recent activity** list with severity badges.
5. Sidebar: the eight pages, and the status line at the bottom.

**SAY:**
> "At a glance the owner sees: is the bag armed, is it online, how much battery is left, and what happened recently. The counters and charts are calculated from one event log, so there is a single source of truth."

**CLICK:** **Disarm** → status panel turns amber, "Disarmed". Then **Arm** → green again.

**SAY:** "Arming and disarming is the owner's control. While armed, the bag watches for threats; while disarmed the owner can open it freely."

---

## 3. Device monitoring (2.5 min)

**CLICK:** sidebar → **Live Monitoring**.

**SHOW:**
- The cards: **Reed switch** (Closed), **Movement** (Still, with the live value and threshold), **Alarm** (Silent), **Wi-Fi** (Connected, signal), **Last communication**, **Chip temperature** (MPU6050 sensor), **Bag orientation**, **Stored events** (0).
- **MPU6050 raw reading:** X, Y, Z in g. "At rest, Z is about 1 g because of gravity."
- The **chart**: flat line near zero, an **amber dashed line** (suspicious threshold) and a **red dashed line** (theft threshold).

**CLICK:** the **Rotate bag** button on the *Bag orientation* card.

**SHOW:** the raw reading changes (gravity moves to the X axis) **but the movement value stays near zero and no alert appears**.

**SAY:**
> "This is an important engineering detail. A real accelerometer always measures gravity on whichever axis points down, so a bag lying on its side reads 1 g on X. My first version assumed gravity was always on Z and would have raised false alarms. The fix is a *high-pass filter*: the device keeps a slow running estimate of gravity and subtracts it, so only genuine movement counts."

**CLICK:** **Rotate bag** once more (it cycles through three positions), then once more to return to *Upright*.

**CLICK:** Simulator panel (top bar **Simulator**) → **Normal activity** → **Normal walking**.

**SHOW:** the chart rises slightly (about 0.4 g) but stays below the amber line. **No alert.**

**SAY:** "Normal walking is detected as movement but correctly ignored. That is the difference between a monitor and an alarm that cries wolf."

---

## 4. Simulated theft scenarios (5 min)

Keep the Simulator panel open. Move between **Live Monitoring** and **Overview** as you like; the banners and pop-ups appear on every page.

### 4a. Suspicious movement (about 7 s)
**CLICK:** **Theft scenarios** → **Suspicious movement**.
**SHOW:** the chart jumps above the amber line; after about **2 seconds** a **pop-up alert** appears (bottom right) and the sidebar **Notifications** gets a red **1**.
**SAY:**
> "The sensor reads 1 to 1.4 g of shaking. The firmware does not react to a single reading: two of the last three one-second readings must exceed the threshold. That is called *debouncing*, and it filters out one-off bumps."

*(Optional, 4 s: **Normal activity → Bag bumped once**. Nothing happens. "A single knock is ignored.")*

### 4b. Unauthorized opening: two outcomes (about 15 s)
**CLICK:** **Unauthorized opening**.
**SHOW (in order):**
1. Within a second: an **amber banner**: *"Bag opened while armed. Alarm sounds in 5s unless you disarm or close it."* The reed switch card turns **Open** (red).
2. After the countdown: a **red banner** *"ALARM: the buzzer is sounding"*, the **siren** plays, a pop-up appears.

**CLICK:** **Silence alarm** in the red banner.
**SAY:**
> "The reed switch detected the magnet moving apart. Because the bag was armed, it started a **grace period**, giving the real owner five seconds to disarm. Nobody did, so the buzzer sounded. The alarm logic runs *on the device*, so the buzzer works even if the Wi-Fi is down."

**Now show the owner's side.** (The bag is still open; the next scenario closes it automatically.)
**CLICK:** **Quick pickpocket**.
**SHOW:** jostle → suspicious movement alert → zipper opens → closes again. **No alarm** because it was closed within the grace period.
**SAY:** "Here someone opened and closed the bag within the grace period, so only the events are recorded."

### 4c. Snatch and run (about 9 s)
**CLICK:** **Snatch and run**.
**SHOW:** the chart spikes **above the red line**; within about 2 s a **critical** *Theft attempt* pop-up and the red alarm banner with siren.
**CLICK:** **Silence alarm**.
**SAY:** "A violent jerk above 2 g is classified as a theft attempt, which is the most severe level, and triggers the alarm immediately, with no grace period."

### 4d. (Strong finish) Theft while Wi-Fi is down (about 17 s)
**CLICK:** sidebar → **Live Monitoring**, then Simulator → **Theft while Wi-Fi is down**.
**SHOW:**
- Wi-Fi card turns **Disconnected**. **Stored events** counts up (1, 2, 3…): *"Events are stored on the device until it reconnects."*
- The alarm still sounds (local buzzer) but **Event History has not got these events yet**.
- After about 15 s the Wi-Fi returns, **Stored events** drops to 0 and the events arrive in a burst.
**CLICK:** **Event History** and point at the new events: their **timestamps are earlier** than the moment they arrived, and the device column says **offline**.
**SAY:**
> "A thief might also jam the Wi-Fi. The device stores events in memory and sends them, with their original timestamps, when the connection returns. Nothing is lost."
**CLICK:** **Silence alarm** if it is still ringing.

---

## 5. Live security alerts (1 min)

**CLICK:** sidebar → **Notifications**.
**SHOW:** the list with severity colours, **New** badges, the *Simulated* tag, and the filter tabs. Click **Threats**, then **Alarms**, then **All alerts**. Click **Mark all as read**: the red counter in the sidebar disappears.
**SAY:**
> "The owner chooses in Settings which events deserve an alert. Phone delivery, for example a Telegram message, needs a small server and is future work; inside the dashboard, alerts appear instantly on any page."

---

## 6. Event history (1.5 min)

**CLICK:** sidebar → **Event History**.
**SHOW and CLICK:**
1. The table: ID, timestamp, type, description, severity, battery, device status.
2. Type **alarm** in the search box → only alarm events. Clear it.
3. Severity filter → **Critical** → only theft attempts. **Clear filters**.
4. Click the **Timestamp** heading to flip the order.
5. **Export CSV** → the file downloads. "I can open this in Excel for the project report."

**SAY:** "Every event is stored with its time, severity, the battery level at that moment, and whether the device was online. The history is append-only: events cannot be edited."

---

## 7. Analytics (1.5 min)

**CLICK:** sidebar → **Analytics**.
**SHOW:** **Last 7 days** is selected. Point at the six headline numbers, then the charts: *Security events over time*, *Theft attempts*, *Opening vs. movement detections*, *Battery level history* (daily charge/discharge pattern), *Device activity trends*.
**CLICK:** **Last 24 hours**: the charts regroup by hour. Then **Custom range**, pick two dates.
**SAY:**
> "Analytics are calculated live from the event log. The week of history you see before today's demo is generated sample data. It lets us show trends such as which days had the most incidents and how the battery behaves over a day."

---

## 8. Settings really change behaviour (1.5 min)

**CLICK:** sidebar → **Settings** → Motion sensitivity **Low**.
Simulator → **Suspicious movement**. Wait 8 s. **SHOW:** the chart shakes but stays below the 1.5 g line. **No alert.**
**SAY:** "At Low, only strong jerks count; a gentle thief would be missed."

**CLICK:** Settings → **High**. Simulator → **Normal walking** (10 s).
**SHOW:** a *Suspicious movement* alert appears for ordinary walking.
**SAY:** "At High, even walking crosses the 0.4 g threshold: a false alarm. Sensitivity is a trade-off between missing thefts and annoying the owner."

**CLICK:** Settings → **Medium** *(always restore this)*.

*(Optional: change **Grace period** to 15 seconds and run Unauthorized opening again to show the longer countdown.)*

---

## 9. How the real hardware will work (2.5 min)

**SHOW:** the architecture slide. **SAY:**
> "Right now a software model stands in for the electronics. When the hardware arrives, each simulated piece has a real counterpart:
> - The **simulated sensors** become the real **MPU6050**, **reed switch**, battery divider and Wi-Fi radio on the ESP32.
> - The **simulated firmware**, the `firmware.js` file, is a pure function: sensor readings in, security events out. I will port that same logic to C++ on the ESP32, with the same thresholds, grace period and debouncing.
> - Instead of the browser saving events, the **ESP32 sends a small JSON message over HTTPS** to a Supabase Edge Function, which checks a secret token unique to that device and stores the event in the same table. The dashboard then needs a live subscription so new rows appear without refreshing.
> - One setting in `config.js` flips the labels from SIMULATED DATA to LIVE HARDWARE.
> The 12 event types and the database tables are already the agreed contract between the device and the dashboard."

**SHOW (optional):** open **Help** and scroll the *How the system decides what is a threat* section.

---

## 10. Wrap-up (30 s)

**SAY:**
> "To summarise: a complete dashboard with live monitoring, alerts, history and analytics, a realistic simulator that includes device logic, Wi-Fi failure handling and battery behaviour, secure cloud storage with per-user access rules, and 56 automated tests. The next phase is connecting the ESP32."

Then invite questions. For common ones, see `PRESENTATION_PREP.md`.

---

## Contingency plan (keep this open on your phone)

| If this happens | Do this |
|---|---|
| No internet / Supabase unreachable | On the error screen click **Use offline demo mode**, or on the login page click **Continue in offline demo mode**. Everything works, data just lives in the browser. Say so honestly. |
| A scenario seems stuck | Simulator → **Stop**. |
| Alarm will not stop | Click **Silence alarm** in the red banner, or Simulator → **Stop alarm**. |
| No sound | Click the 🔊 icon; check volume. If still silent, skip the siren and point at the red banner. |
| Page shows "Something went wrong on this page" | Click **Try again**. The rest of the app is unaffected. |
| Charts look empty | Simulator → **Load sample history**. |
| You lost track of the state | Simulator → **Reset simulation…** then **Load sample history**, Settings → Medium. |
| Walking triggers alerts when it should not | Sensitivity was left on High: set Medium. |
| Projector is low resolution | Zoom out the browser (Ctrl and minus). The layout adapts. |
| Someone asks to see it on a phone | Open the deployed link on the phone; the layout switches to the mobile version. |

---

## Short version (10 minutes)

Do: Step 1 (1 min) → Step 2 (1.5 min, skip the Arm/Disarm demo) → Step 3 *only* the Rotate bag part (1 min) → **Guided demo**: Simulator → **Guided demo → Run the full guided demo** (about 40 s; it runs walking → suspicious movement → unauthorized opening → silenced → snatch automatically while you narrate: walking at 0 s, suspicious at about 11 s, opening at about 19 s, alarm at about 24 s, theft attempt at about 31 s) → Step 5 (30 s) → Step 6 (1 min) → Step 7 (1 min) → Step 9 (2 min) → Step 10.
