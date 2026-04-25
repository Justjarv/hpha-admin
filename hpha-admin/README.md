# HPHA Admin — Production Deploy Guide

What you're shipping tonight:
- A public site at `https://hpha-admin.pages.dev/` showing rosters + schedules.
- A coach admin at `https://hpha-admin.pages.dev/admin` with invite-code sign-in.
- Both connected to a real Supabase database.
- When a coach publishes a stat, schedule, or roster change, the public page updates **live within 2 seconds** (no refresh needed).

Total time, end-to-end: ~45 minutes. Order matters — do these in sequence.

---

## Phase A — Supabase (10 min)

### A.1 Create the project

1. Go to **supabase.com** → **Start your project** → sign up with GitHub or email.
2. Click **New Project**.
3. Fill in:
   - **Name**: `hpha`
   - **Database password**: click "Generate a password" — copy and save it somewhere safe (you won't need it tonight, but you will eventually).
   - **Region**: pick the one closest to Detroit/Toronto (probably `us-east-1` or `us-east-2`).
   - **Pricing plan**: Free.
4. Click **Create new project**. Wait ~2 minutes while Supabase provisions the database.

### A.2 Run the schema

1. Once the project is ready, in the **left sidebar** click the **SQL Editor** icon (looks like `>_`).
2. Click **+ New query**.
3. Open the file `supabase/schema.sql` in your project folder. Copy the entire contents.
4. Paste into the SQL Editor.
5. Click the green **Run** button (or press `Cmd-Enter`).
6. You should see "Success. No rows returned" at the bottom. If you see an error, screenshot it and message me.

### A.3 Grab your URL and key

1. In the **left sidebar**, click **Settings** (gear icon at the bottom).
2. Click **API** in the sub-menu.
3. You'll see two values you need:
   - **Project URL** — looks like `https://abcdefghijklmnop.supabase.co`. Copy it.
   - **anon public** key — a long string starting with `eyJhbGc...`. Copy it.

Paste both into a notes app — you'll use them in Phase B.

> **Security note:** The anon key is safe to expose in client code. It's gated by Row-Level Security, which we set up in step A.2 to allow anonymous read/write to the `app_data` table. For tonight that's fine — your invite-code system gates access at the UI layer. We'll harden this with auth.uid() policies later.

---

## Phase B — GitHub + Cloudflare Pages (15 min)

If you've already pushed `hpha-admin` to GitHub and connected Cloudflare Pages from the previous session, **skip to step B.4** to add env vars. Otherwise, do all four:

### B.1 Push the code to GitHub

If you haven't already: install **GitHub Desktop** from `desktop.github.com`, sign in, then:

1. **File → New Repository**. Name it `hpha-admin`. Local path: your Desktop. Initialize: **unchecked**. Click **Create Repository**.
2. In Finder, copy the contents of THIS folder into `~/Desktop/hpha-admin`.
3. Back in GitHub Desktop: type commit message `Initial`. Click **Commit to main**. Click **Publish repository** (keep it Private).

### B.2 Sign up for Cloudflare

`dash.cloudflare.com/sign-up` → use your work email → verify.

### B.3 Connect the repo

1. Cloudflare dashboard left sidebar → **Workers & Pages** → blue **Create** button → **Pages** tab → **Connect to Git**.
2. Authorize GitHub. Choose **Only select repositories** → pick `hpha-admin` → **Install & Authorize**.
3. Pick `hpha-admin` from the list → **Begin setup**.
4. Settings:
   - **Project name**: `hpha-admin`
   - **Production branch**: `main`
   - **Framework preset**: **Vite**
   - **Build command**: `npm run build` (auto-fills)
   - **Build output directory**: `dist` (auto-fills)
5. **Don't click Save and Deploy yet.** First, expand **Environment variables (advanced)** and add the two from Phase A.3:
   - Variable name: `VITE_SUPABASE_URL`, Value: your Supabase project URL.
   - Variable name: `VITE_SUPABASE_ANON_KEY`, Value: your anon public key.
6. Now click **Save and Deploy**.
7. Wait ~3 minutes. You'll see "Success!" in green.

### B.4 If you already deployed without env vars

If you set up Cloudflare Pages earlier without the Supabase keys:

1. Cloudflare dashboard → **Workers & Pages** → click your `hpha-admin` project.
2. **Settings** tab → **Environment variables** in the sub-menu.
3. Under **Production**, click **Add variable**:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. Click **Save**.
5. Top of the page: **Deployments** tab → find the latest deployment → click the **⋯** menu → **Retry deployment**.

Wait ~3 minutes for the rebuild.

---

## Phase C — Add coach invites (5 min)

1. In GitHub Desktop, top menu: **Repository → Show in Finder**.
2. Navigate to `src/app/admin/state/invites.ts`.
3. Right-click → **Open With → TextEdit** (or VS Code).
4. Replace the `INVITES` array with your real coaches. Format: `FIRSTNAME-TEAM-XXXX`. Use random 4-character mixes per coach.

```ts
export const INVITES: Invite[] = [
  { code: 'JUSTIN-ADMIN-9F4K', name: 'Justin',      email: 'justin@modven.co', role: 'admin' },
  { code: 'DAVE-18U-4K2P',     name: 'Dave Smith',  email: 'dave@...',         role: 'coach', team: '18U' },
  { code: 'SAM-16U-7J3M',      name: 'Sam Johnson', email: 'sam@...',          role: 'coach', team: '16U' },
  { code: 'KELLY-14U-2N9R',    name: 'Kelly Brown', email: 'kelly@...',        role: 'coach', team: '14U' },
  { code: 'PAT-12U-8V6L',      name: 'Pat Rivera',  email: 'pat@...',          role: 'coach', team: '12U' },
];
```

5. Save. In GitHub Desktop: commit message `Add coach invites` → **Commit to main** → **Push origin**.
6. Cloudflare auto-rebuilds. Wait 2 min.

---

## Phase D — Test the round-trip (10 min)

This is the proof that everything works end-to-end. Do all four tests in order.

### D.1 Sign in as admin

On your phone: open Safari, visit `https://hpha-admin.pages.dev/admin?code=JUSTIN-ADMIN-9F4K`.

You should land directly on the admin home with team `18U` selected and an empty roster ("0 skaters").

Tap Share → **Add to Home Screen** → name it `HPHA` → Add. Open from the home screen icon.

### D.2 Create a roster

1. Tap the yellow **+** in the bottom-right.
2. Tap **Add Player** in the quick-create sheet.
3. Fill in: Number `9`, Position `C`, Name `Test Player`, Year `2008`, Shoots `R`. Skip the rest.
4. Tap **Publish**. Wait for the 8-second countdown to finish.

**Verify on the public page:** open a NEW Safari tab on your phone (or your laptop browser). Go to `https://hpha-admin.pages.dev/`. Tap the `18U` tab. You should see "Test Player #9 · C" in the Forwards section. **If you don't see them, something is wrong with Supabase — check Phase E.**

### D.3 Schedule a game

1. Back in the admin, tap **+** → **New Game**.
2. Opponent: `Chicago Mission`. Date: tomorrow. Tap **Publish**.
3. On the public page: refresh once. You should see the game in the "Upcoming" section.

### D.4 Log a stat (the critical test)

1. In the admin, tap the new Mission game → **Log stats** → tap **Test Player**.
2. Tap **+** under Goals twice (it should show `2`). Tap **Publish**. Wait 9 seconds.
3. On the public page (`https://hpha-admin.pages.dev/`), tap **Test Player**. The modal should show:
   - GP: 1, G: 2, A: 0, PTS: 2
   - Recent games: "Chicago Mission · 2G · 0A · 0S"

**If those stats appear, you have full round-trip working.** Coaches can now log stats on phones and parents/scouts see them on the public site within 2 seconds.

---

## Phase E — Troubleshooting

### "I don't see my data on the public page"

Open Cloudflare Pages → your project → **Deployments** → latest deployment → click **View build log**. Search for "VITE_SUPABASE" — you should see it referenced. If you see "VITE_SUPABASE_URL is not defined," your env vars didn't save. Re-do Phase B.4.

If env vars are set but data still isn't appearing: open the public page in your laptop browser. Press `Cmd-Option-I` to open DevTools. Click the **Console** tab. Look for red errors. The most common:
- `[supabaseGet] hpha-roster-data ...` — your schema didn't run. Re-do Phase A.2.
- `Failed to fetch` — your Supabase URL is wrong in env vars.

### "Coaches can sign in, but their changes don't sync to other devices"

Each coach has their own phone copy. Cross-device sync requires Supabase to be live. If the env vars are missing, the app falls back to localStorage and you see this exact symptom. Fix env vars, redeploy.

### "Public page shows stale data"

Real-time updates use Supabase Realtime (websockets). If a phone is on a flaky connection, the websocket may drop. Pulling down to refresh forces a re-fetch.

### "I want to use my own domain (hutsonaaa.com) instead of pages.dev"

Cloudflare Pages → your project → **Custom domains** → **Set up a custom domain** → type `admin.hutsonaaa.com` (or whatever subdomain). Cloudflare gives you DNS records to add. Adds 5–10 minutes including DNS propagation.

---

## What's in this project

```
src/
  PublicSite.tsx                # Public roster + schedule page (/)
  App.tsx                       # Routes / vs /admin
  app/
    admin/                      # The whole coach admin
      AdminApp.tsx              # Mounts at /admin, handles invite gate
      admin.css                 # Locked design tokens
      components/               # FAB, QuickCreate, Stepper, Toast
      screens/                  # 14 screens incl. AddPlayer, LogStats, Schedule
      state/
        adminStore.ts           # In-memory state (current screen, draft, etc)
        invites.ts              # ★ Edit this to add/remove coaches
        publishQueue.ts         # 8s undo + offline retry
        useTeamEvents.ts        # TeamEvent CRUD (practices/film)
    components/
      RosterDataContext.tsx     # Player roster store, syncs Supabase
      AdminShell.tsx            # TeamGame store, syncs Supabase
      SupabaseClient.ts         # Real Supabase client (env-driven)
public/
  manifest.webmanifest          # PWA manifest
  sw.js                         # Service worker (offline shell)
  _redirects                    # SPA routing for Cloudflare
  _headers                      # Cache headers
  icons/                        # PWA icons (placeholder; swap for real ones later)
supabase/
  schema.sql                    # Run once in Supabase SQL Editor
.env.example                    # Template for local dev
```

### Files you'll actually edit

- `src/app/admin/state/invites.ts` — add or remove coaches.
- `.env.local` (you create this for local dev only — copy from `.env.example`).
- That's it. Everything else is set.

---

## Local dev (optional)

If you want to run the app on your laptop before deploying:

```bash
cp .env.example .env.local       # then fill in the two Supabase values
npm install
npm run dev
```

Visit `http://localhost:5173/` for the public site, `http://localhost:5173/admin` for the coach app.

---

## After tonight

Things you'll add later, in this order:

1. **Custom domain.** Point `admin.hutsonaaa.com` at the Pages project (5 min in Cloudflare).
2. **Real player photos.** The admin's `player-edit` screen is currently a stub — wire it to capture photos via `<input capture="environment">` and upload to Supabase Storage.
3. **Auth hardening.** Move from anon key + invite-codes-in-the-UI to proper Supabase Auth (magic-link or OAuth) with auth.uid()-based RLS.
4. **Push notifications.** The service worker is already wired to receive push — you just need a server to send them.
5. **Tighter brand on the public site.** Tonight's `PublicSite.tsx` is functional, not finished — swap in your hero imagery, alumni section, etc. The data layer is the part that matters; the marketing layer is paint.

---

## Coach email template

Send each coach a personal email. Swap in their first name and unique code.

> **Subject:** HPHA admin — your coach app is ready
>
> Hey [FIRST NAME],
>
> The HPHA coach app is live. Log game stats, schedule practices, manage your roster — all from your phone, in about 30 seconds per game. Everything you publish shows up on hutsonaaa.com instantly so parents and scouts see it right away.
>
> **Your link (tap from your phone, not a laptop):**
> https://hpha-admin.pages.dev/admin?code=DAVE-18U-4K2P
>
> One-time setup, 20 seconds:
>
> 1. Tap the link above from your iPhone.
> 2. Tap the Share button → Add to Home Screen → name it "HPHA" → Add.
> 3. From now on, open the app from the HPHA icon on your home screen — you'll stay signed in.
>
> Your team is pre-selected. Tap the **+** button to add a player, log stats, schedule a practice, or create a game. Everything saves with an 8-second undo button.
>
> Lost the link? Text me.
>
> — Justin

Send YOUR invite first as a canary. Then send to one coach you trust. If they confirm it works, send the rest.
