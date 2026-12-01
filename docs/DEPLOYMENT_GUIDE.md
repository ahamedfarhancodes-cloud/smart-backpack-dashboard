# Deployment Guide: put the dashboard online and share it with faculty

The dashboard is a static website (HTML, CSS, JavaScript). It needs no server of its own: Supabase provides the database and login. That makes hosting free and simple.

> **Honesty note:** these steps follow each platform's standard procedure. The build output and the hosting configuration files in this project were verified locally; I could not deploy to your accounts from the development environment. Button names on hosting sites change occasionally, so look for the equivalent if one differs.

**Before you start, make sure that:**
- `npm run lint`, `npm test` and `npm run build` all succeed on your machine.
- Supabase mode works locally (`docs/SETUP_GUIDE.md`, section 2).
- You have the two values ready: **Project URL** and **publishable (anon) key**.

---

## 1. Recommended: Vercel (about 10 minutes)

### 1.1 Put the code on GitHub
```bash
git init                      # skip if the project already has a .git folder
git add .
git status                    # CHECK: .env.local and node_modules must NOT be listed
git commit -m "Smart backpack dashboard v1.0"
```
Create an **empty private repository** on github.com, then run the two lines GitHub shows you (`git remote add origin …` and `git push -u origin main`).

> `.gitignore` already excludes `.env.local` and `node_modules`. If `git status` ever lists `.env.local`, stop and fix it before pushing. Never commit keys.

### 1.2 Import into Vercel
1. Sign in at **vercel.com** with GitHub. **Add New… → Project** → pick your repository → **Import**.
2. The settings should be detected automatically:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
3. Open **Environment Variables** and add both (names must match exactly):
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | your Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | your **publishable** key |
4. Click **Deploy**. After about a minute you get a link like `https://your-project.vercel.app`.

`vercel.json` in the project makes every page address (for example `/history`) load correctly when someone refreshes or opens a deep link.

### 1.3 Tell Supabase about the website address
This step is the one most often forgotten. Without it, login can fail online even though it works locally.
1. Supabase → **Authentication → URL Configuration**.
2. **Site URL:** `https://your-project.vercel.app`
3. **Redirect URLs:** add `https://your-project.vercel.app/**` (and `http://localhost:5173/**` for local work).
4. Save.

### 1.4 Test the live site
Open the link in a **private window**, then: sign in → run a scenario → refresh → events remain → open on your phone → check the layout. Also open `https://your-project.vercel.app/history` directly (it must not show a 404).

### 1.5 Updating later
Push a new commit to GitHub; Vercel redeploys automatically. If you change an environment variable you must **Redeploy** (the values are baked in at build time).

---

## 2. Alternatives

### Netlify
- **From GitHub:** Add new site → Import an existing project → build command `npm run build`, publish directory `dist`; add the two environment variables; deploy. The file `public/_redirects` (included) enables deep links.
- **Drag and drop:** run `npm run build` locally with your `.env.local` in place, then drag the **`dist`** folder onto Netlify's deploy area. (The publishable key ends up inside the built files; that is fine, it is public by design. Never build with a service-role key anywhere.)

### Cloudflare Pages
Create a project from GitHub, build command `npm run build`, output directory `dist`, add the two variables. `public/_redirects` handles deep links.

### GitHub Pages (not recommended)
It does not support the page-address style this app uses without extra configuration. Use one of the options above.

---

## 3. Sharing it with faculty

Choose the option that matches how much you want to expose.

| Option | How | Pros | Cons |
|---|---|---|---|
| **A. Offline demo link** (safest) | Send the website link and say: "On the login page click **Continue in offline demo mode**." | No account, no password, no data stored, nothing for them to break | Data resets on refresh; does not show the database |
| **B. Shared demo account** | In Supabase → Authentication → Users → **Add user** (tick *Auto Confirm User*), e.g. `faculty-demo@yourdomain` with a throwaway password. Share the link and the credentials. Log in once yourself and click Simulator → **Load sample history** | Shows login and cloud storage | Everyone shares one device's data; anyone with the password can run scenarios or reset |
| **C. Individual accounts** | Create one user per faculty member (each gets their own empty device automatically) | Separate data, no interference | More setup; each needs sample history loaded |
| **D. Backup recording** | Screen-record your demo run | Works if everything else fails | Not interactive |

**Recommended combination:** present live (your own account), give faculty **Option A** for them to explore afterwards, and keep **D** as insurance.

After the evaluation, **delete the demo users** in Supabase (Authentication → Users) and change any shared password.

---

## 4. Security checklist before sharing a link

- [ ] Only `VITE_SUPABASE_URL` and the **publishable** key are configured. **No `service_role` / secret key anywhere**: not in `.env.local`, hosting settings, code or chat messages.
- [ ] `supabase/schema.sql` has been run, so **Row Level Security is on** for all tables. (Supabase → Table Editor shows an "RLS enabled" label on each table.)
- [ ] GitHub repository is **private** (or contains no secrets, which it should not).
- [ ] Shared demo passwords are throwaway and will be deleted afterwards.
- [ ] If you ever exposed a secret key, regenerate it in Supabase (Project Settings → API) immediately.

Why this is safe: everything in a `VITE_` variable is visible to anyone who opens the site, which is acceptable only because the publishable key can do nothing except what the database rules allow, and those rules limit each user to their own data.

---

## 5. Before the evaluation day

- [ ] Open your **Supabase project the day before**. Free projects can be paused after a period of inactivity; if paused, click **Restore** and wait a few minutes.
- [ ] Open the live link, sign in, **Reset simulation → Load sample history**, set Medium sensitivity.
- [ ] Test on the evaluation room's Wi-Fi if possible, or on your phone hotspot.
- [ ] Keep the local copy working too (`npm run dev` or `npm run preview`) and **offline demo mode** as backups.
- [ ] Charge the laptop and bring the charger.

---

## 6. Troubleshooting a deployment

| Symptom | Cause and fix |
|---|---|
| 404 when refreshing a page like `/history` | Rewrite file not applied. On Vercel check that `vercel.json` is in the repository root; on Netlify/Cloudflare check `public/_redirects` is present, then redeploy. |
| Site opens in "Local mode", no login page | Environment variables missing or misspelt at build time. Fix them and **Redeploy**. |
| Login works locally but not online | Supabase **URL Configuration** does not list your website address (section 1.3). |
| "No device is registered…" | Schema script not run, or the user was created before it: run `supabase/schema.sql` again. |
| Everything loads but nothing saves | Policies missing: run the schema script. |
| Blank page after deploy | Open the browser console (F12). Often a failed build: check the host's build log and run `npm run build` locally. |
| Old version still showing | Hard refresh (Ctrl+Shift+R) and check the latest deployment finished. |
