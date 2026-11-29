# Smart Backpack Security Console

Web dashboard for the **IoT-Based Smart Anti-Theft Backpack** (university MDP project).
It shows live device status, theft alerts, event history and analytics. In this phase the
ESP32 and sensors are **simulated in software**, and every screen says so.

```
Planned:  Sensors -> ESP32 -> Wi-Fi -> Backend/Database -> Web dashboard
Now:      [ simulated sensors + simulated firmware ] -> Database -> Web dashboard
```

## Quick start

```bash
npm install
npm run dev          # open the printed address, then click "Continue in offline demo mode"
```

No account or internet is needed for the offline demo mode. To use the cloud database, see
`docs/SETUP_GUIDE.md`.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm run preview` | Production build / serve it locally |
| `npm run lint` | Code quality check |
| `npm test` | 56 automated tests |

## Documentation

| File | Contents |
|---|---|
| `docs/SETUP_GUIDE.md` | Install, Supabase setup, how to use every feature, reset the demo |
| `docs/DEMO_SCRIPT.md` | Step-by-step faculty demonstration (what to click, show, say) |
| `docs/PRESENTATION_PREP.md` | Pitch, problem statement, architecture, advantages, limitations, future scope, viva Q&A |
| `docs/DEPLOYMENT_GUIDE.md` | Publish online and share with faculty |
| `docs/PROJECT_COMPLETION_REPORT.md` | Features, technologies, architecture, test results |
| `PROJECT_CONTEXT.md` | Technical reference, including the ESP32 integration design |
| `DEVELOPMENT_LOG.md` | What was built, decisions, history |
| `TODO.md` | Remaining work (hardware phase) |
| `supabase/schema.sql` | Database tables, security rules, new-user trigger |

## Security

Only the Supabase **publishable** key belongs in `.env.local`. Never use a `service_role` / secret key in
this project. Copy `.env.example` to `.env.local` and fill in the two values.
