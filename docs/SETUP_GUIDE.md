# Setup and Usage Guide

Two ways to run the dashboard:

| Mode | Needs | Data is saved in | Best for |
|---|---|---|---|
| **Offline demo mode** | Nothing but Node.js | Your browser tab (resets on refresh) | Quick start, rehearsal, backup plan during the evaluation |
| **Supabase mode** | A free Supabase project | The cloud database (survives refresh) | The real demonstration, deployment, sharing |

---

## 1. Install and run locally

**Requirements:** Node.js **22 LTS** (20.19 or newer also works) and npm. Check with `node --version`.

```bash
# 1. open a terminal inside the project folder (the one containing package.json)
npm install            # downloads dependencies (first time only, needs internet)
npm run dev            # starts the app
```

Open the address it prints (normally **http://localhost:5173**).

With no `.env.local` file the app starts in **Local mode**: no login, data lives in the browser. You can use everything except cloud saving.

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Creates the production version in `dist/` |
| `npm run preview` | Serves the production build locally (test before deploying) |
| `npm run lint` | Checks code quality (should print nothing) |
| `npm test` | Runs all 56 automated tests |

> **Moved the project between Windows, Mac or Linux?** Delete the `node_modules` folder and run `npm install` again. It contains files specific to your operating system.

---

## 2. Configure Supabase (one time, about 10 minutes)

### Step 1: Create a project
1. Go to **supabase.com**, sign in, click **New project**.
2. Choose a name and a **database password** (save it somewhere; you will not need it in the app). Pick the region closest to you. Wait about two minutes.

### Step 2: Create the tables
1. In the left menu open **SQL Editor** → **New query**.
2. Open the file `supabase/schema.sql` from this project, copy **all** of it, paste it into the editor, click **Run**.
3. You should see "Success. No rows returned". It is safe to run again if you are unsure.

This creates five tables, the security rules (each user can only see their own data) and an automatic setup step for every new user.

> **Already have working tables from earlier?** You do not need to run this. If something is missing the app will tell you.

### Step 3: Create your login
1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter an email and password. **Tick "Auto Confirm User"** (otherwise Supabase waits for an email confirmation).
3. A device named *Backpack-01* with default settings is created for you automatically.

### Step 4: Connect the app
1. **Project Settings** → **API** (or **API Keys**). Copy:
   - the **Project URL**
   - the **publishable (anon) key**
2. In the project folder, copy `.env.example` to a new file named **`.env.local`** and fill it in:
   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. **Stop and restart** `npm run dev` (environment files are only read at start).
4. Open the app. You should now see the **Sign in** page. Log in with the user from Step 3.

> ⚠️ **Never** put the `service_role` / secret key in `.env.local`, in the code, or in any message. Anything in a `VITE_` variable is visible to everyone who opens the website. The publishable key is designed to be public; the security rules in the database are what protect your data. `.env.local` is already excluded from git. Do not upload it anywhere or include it in a ZIP.

### Step 5: Check that it works
Sign in → open the **Simulator** (top bar) → run *Unauthorized opening* → refresh the page. The new events should still be listed in **Event History**. The top bar shows **Database: Supabase**.

---

## 3. Using every dashboard feature

### Top bar (always visible)
| Item | What it does |
|---|---|
| ☰ (phones) | Opens the page menu |
| Mode badge | *Database: Supabase*, *Local mode* or *Offline demo mode* |
| 🔊 speaker | Turns the alarm siren on or off. Click it once before presenting (browsers only allow sound after a click) |
| **Simulator** | Opens the simulator controls |
| **SIMULATED DATA** | Reminds everyone nothing comes from real hardware |
| Exit icon | Sign out (or leave offline demo mode) |

A **red banner** appears on every page while the alarm sounds (with *Silence alarm*). An **amber banner** shows the grace-period countdown after the bag is opened while armed (with *Disarm* and *Close bag*). **Pop-up alerts** appear in the corner for new alerts.

### Overview
- Big status panel with **Arm / Disarm**, **Silence alarm** (when ringing) and a shortcut to the Simulator.
- Nine status cards: security, connection (with Wi-Fi signal), battery, voltage, total events, openings, movements, last activity, uptime.
- 7-day threat chart and the six latest events (*View all* opens Event History).
- If there are no events yet, buttons offer to open the Simulator or load sample history.

### Live Monitoring
Updates every second. Shows reed switch state, movement level against the alert threshold, alarm, Wi-Fi and signal, last communication, chip temperature, bag orientation (with a **Rotate bag** button), number of **stored events** waiting for Wi-Fi, the raw X/Y/Z readings and a 60-second movement chart. The amber line is the suspicious threshold, the red line is the theft threshold.

### Analytics
Pick **Last 24 hours / 3 days / 7 days** or **Custom range** (choose both dates). See six headline numbers and five charts. Short ranges are grouped by hour, long ones by day. Needs events to show anything: use *Load sample history* if it looks empty.

### Event History
- **Search** by ID, type, description or severity.
- **Filter** by severity, event type, device status; **Clear filters** resets.
- **Sort** by clicking a column heading (or the sort menu on phones).
- **Export CSV** downloads the currently filtered list (opens in Excel, good for your report).
- Ten events per page.

### Notifications
Lists the alerts you chose to receive. Filter by **Threats / Alarms / Battery and Wi-Fi**. New ones have a **New** badge; **Mark all as read** clears the sidebar counter. If alerts are switched off in Settings a banner tells you.

### Last Known Status
Shows when the device was last heard from, connection, battery and the last threat. It states plainly that there is no GPS in this prototype and explains how location would be added.

### Settings
| Setting | Effect |
|---|---|
| Arm / Disarm | Turns monitoring on or off |
| Motion sensitivity | **Low** (1.5 g): only strong jerks · **Medium** (0.8 g): shaking detected, walking ignored · **High** (0.4 g): even walking may alert |
| Grace period (5/10/15/30 s) | Time to disarm after the bag is opened before the alarm sounds |
| Alarm duration (10/30/60/120 s) | How long the buzzer rings before it stops itself |
| Manual alarm controls | Silence a ringing alarm, or run a 3-second test |
| Notification preferences | Master switch plus one per kind (openings, movement, theft and alarms, battery, Wi-Fi). Controls pop-ups, the Notifications page and the unread counter |
| Device name, low-battery level | Name shown on pages; battery % that triggers the warning |
| Restore defaults | Resets every setting |
| Demo and simulator tools | Open simulator, load sample history, reset simulation |

Changes apply immediately and are saved (to the database or the browser) a moment later.

### Simulator panel
See the Help page in the app for the description of every button, and `docs/DEMO_SCRIPT.md` for how to use them in a presentation. Notes:
- Only **one timed scenario** runs at a time; the buttons grey out meanwhile. **Stop** ends it early.
- A row of small chips shows the current state (armed, bag open, Wi-Fi, alarm, waiting events), so you can see the effect without leaving the panel.
- Close with ✕, the Escape key, or by tapping outside on a phone.

---

## 4. Reset the simulator and demo data

| You want to… | Do this |
|---|---|
| Stop a running scenario | Simulator → **Stop** |
| Clear everything and restart the simulated device | Simulator (or Settings) → **Reset simulation and clear simulated events**. Deletes all simulated events from the database (or the browser) and restores the device to armed, 87 % battery |
| Fill the charts with a week of data | Simulator → **Load sample history**. Same data every time (about 100 events). Click once; clicking again adds it again |
| Perfect rehearsal state | Reset simulation → Load sample history → Settings: Medium sensitivity, 5 s grace period → Notifications: **Mark all as read** |
| Restore Settings | Settings → **Restore defaults** |
| Offline demo mode | Refresh the page |
| Wipe the database tables completely (rarely needed) | Supabase → Table Editor → `security_events` → select all → delete |

Real (non-simulated) events can never be removed from the dashboard. This is deliberate: it protects genuine hardware data later.

---

## 5. Troubleshooting

| Problem | Cause and fix |
|---|---|
| Blank page, nothing loads | Open the browser console (F12). Run `npm install` again, then `npm run dev`. |
| Shows Local mode but I set up Supabase | `.env.local` missing, misspelled, or `npm run dev` not restarted. The two names must be exactly `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. |
| "Could not sign in" | Wrong email/password, or the user was not auto-confirmed (Authentication → Users: confirm it). |
| "No device is registered for this account yet" | The schema script has not been run, or the user was created before it. Run `supabase/schema.sql` again (it fills in missing users) and sign in again. |
| Red banner "Could not save to the database…" | No internet, or a table or policy is missing. Run the schema script. The dashboard keeps working. |
| "Cannot reach Supabase" at start | No internet. Click **Use offline demo mode**. |
| Update blocked / "no matching row was changed" | Row-level security is hiding a row: run the schema script so the policies match. |
| No alarm sound | Turn on the 🔊 icon (after a click), raise the volume, make sure the tab is not muted. |
| Charts empty | No events in the chosen period: load sample history or run a scenario. |
| Walking triggers alerts | Sensitivity is High. Set Medium in Settings. |
| `npm run build` fails after copying the project | Delete `node_modules` and reinstall. |
| Port 5173 busy | Vite picks the next free port and prints it. |

---

## 6. Folder guide

```
src/
  services/simulator.js     the simulated "physical world" (sensors, battery, Wi-Fi) + sample history
  services/firmware.js      the simulated "firmware": decides what is a threat (pure function)
  services/scenarios.js     the simulator buttons
  context/DeviceEngine.jsx  runs everything once per second and holds the dashboard state
  services/dataSources/     Supabase and local-browser storage behind one interface
  data/eventTypes.js        the 12 event types (the contract for the future ESP32)
  pages/                    the 9 screens
  config.js                 HARDWARE_CONNECTED switch
supabase/schema.sql         database setup
docs/                       these guides
```
