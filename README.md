# 🎒 Smart Backpack Security & Monitoring Dashboard

> Simulate theft scenarios, watch them unfold on a live dashboard, and get alerted instantly.

![CI](https://github.com/ahamedfarhancodes-cloud/smart-backpack-dashboard/actions/workflows/ci.yml/badge.svg)

A web dashboard that demonstrates an **IoT-style backpack security and activity-monitoring system**. A built-in simulator generates all sensor readings, backpack activities and theft scenarios, so the complete system can be explored and tested in the browser.

> **Note:** all sensor data in this project is **simulated**. The dashboard labels it as such everywhere, and every event is stored with a `simulated` flag.

**🔗 Live demo:** https://smart-backpack-dashboard.vercel.app/

**Try it in 30 seconds:** open the demo → click **Continue in offline demo mode** → click **Simulator** in the top bar → run **Unauthorized opening**.

## Screenshots

| Overview | Alarm triggered |
|---|---|
| ![Overview](docs/screenshots/1-overview.png) | ![Alarm](docs/screenshots/2-alarm.png) |

| Live monitoring | Event history |
|---|---|
| ![Live monitoring](docs/screenshots/3-live-monitoring.png) | ![Event history](docs/screenshots/4-event-history.png) |

| Analytics | On mobile |
|---|---|
| ![Analytics](docs/screenshots/5-analytics.png) | <img src="docs/screenshots/6-mobile-alarm.png" width="260" alt="Mobile alarm view"> |

## Features

- **Live security monitoring:** security status, reed switch (zipper) state, movement, Wi-Fi status, bag orientation, chip temperature, battery
- **Theft scenario simulator:** unauthorized opening, suspicious movement, snatch-and-run, quick pickpocket, theft while Wi-Fi is down, normal walking, and a guided demo
- **Detection logic:** adjustable sensitivity, a grace period before the alarm, debouncing so a single bump is ignored, and a cooldown between alerts
- **Alerts:** alarm banner, pop-up notifications, unread counter and an optional audio siren
- **Event history:** search, filters, sorting, pagination and CSV export
- **Analytics:** date ranges and charts for events over time, theft attempts, openings vs. movement, battery history and activity trends
- **Authentication:** Supabase email login, plus an **offline demo mode** that needs no account
- **Responsive:** works on laptop and mobile
- **Resilient:** unexpected data never crashes a page

## How the simulation works

```
Scenario buttons → change the simulated "physical world"
                   (zipper, shaking, orientation, battery, Wi-Fi)
        ↓  every second
Simulated sensors → readings (acceleration, signal, temperature…)
        ↓
Detection logic   → decides what is a threat (thresholds, grace period, debouncing)
        ↓
Dashboard         → alerts, live monitoring, history, analytics
        ↓
Supabase (or browser storage in demo mode)
```

The detection logic (`src/services/firmware.js`) is a pure function: the same inputs always give the same outputs, which makes it easy to test.

## Tech stack

React 19 · Vite · Tailwind CSS · React Router · Recharts · JavaScript · Supabase (Auth + PostgreSQL) · Vercel · Vitest + Testing Library · ESLint

## Getting started

Requires **Node.js 20.19+ or 22+**.

```bash
git clone https://github.com/ahamedfarhancodes-cloud/smart-backpack-dashboard.git
cd smart-backpack-dashboard
npm install
npm run dev
```

Open the printed address (usually http://localhost:5173) and click **Continue in offline demo mode**. No account is needed.

### Optional: use Supabase for login and cloud storage

1. Create a free Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in your project URL and **publishable** key.
4. Create a user under Authentication → Users and sign in.

See [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md) for the full walkthrough.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Check code quality |
| `npm test` | Run the automated tests |

## Project structure

```
src/
  pages/        Overview, Live Monitoring, Analytics, Event History, Notifications, Settings, Help…
  components/   Alarm banner, pop-up alerts, simulator panel, charts, UI parts
  services/     simulator.js (sensors), firmware.js (detection logic), scenarios.js, data sources
  context/      App state: authentication and the device engine
  data/         Event types
supabase/       Database tables and security rules
docs/           Guides and screenshots
```

## Security

- The browser only ever uses the Supabase **publishable** key. Never put a `service_role` / secret key in this project.
- Data is protected by PostgreSQL **Row Level Security**: each user can only access their own device and events. Simulated events can be deleted by their owner; real events cannot.
- `.env.local` is git-ignored. Use `.env.example` as a template.

## Roadmap

- Live database sync with Supabase Realtime
- Phone notifications (for example Telegram)
- Device selector for multiple backpacks
- Sign-up and password-reset pages

## Author

Built by a first-year B.Tech CSE student as an academic project.
Feedback and suggestions are welcome: please open an issue.
