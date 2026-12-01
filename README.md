README-ready-to-paste
Create a user under Authentication → Users and sign in.
See docs/SETUP_GUIDE.md for the full walkthrough.
Scripts
Command
What it does
npm run dev
Start the development server
npm run build
Create the production build
npm run preview
Preview the production build
npm run lint
Check code quality
npm test
Run the automated tests
Project structure
src/
  pages/        Overview, Live Monitoring, Analytics, Event History, Notifications, Settings, Help…
  components/   Alarm banner, pop-up alerts, simulator panel, charts, UI parts
  services/     simulator.js (sensors), firmware.js (detection logic), scenarios.js, data sources
  context/      App state: authentication and the device engine
  data/         Event types
supabase/       Database tables and security rules
docs/           Guides and screenshots
​
Security
The browser only ever uses the Supabase publishable key. Never put a service_role / secret key in this project.
Data is protected by PostgreSQL Row Level Security: each user can only access their own device and events. Simulated events can be deleted by their owner; real events cannot.
.env.local is git-ignored. Use .env.example as a template.
Roadmap
Live database sync with Supabase Realtime
Phone notifications (for example Telegram)
Device selector for multiple backpacks
Sign-up and password-reset pages
Author
Built by a first-year B.Tech CSE student as an academic project.
Feedback and suggestions are welcome: please open an issue.
