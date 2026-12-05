# ⚖️ Judge the Design

Put any design on trial. Judge the Design is a party game where friends argue it out in a virtual courtroom. Talk over any voice call while the app keeps everyone's screen in sync.

# How it works
- 🏛️ Open a courthouse and share the 4-letter case code
- 🎭 Pick a role: Judge, Prosecution, Defense or Juror (unlimited jurors)
- 📁 File a case: the judge names and describes the design
- 🗣️ Argue: prosecution and defense make their cases over your call
- 🗳️ Vote: jurors choose Good or Bad, with an optional one-line reason
- 🔨 Verdict: Acclaimed, Condemned or Hung Jury
# Features
Real-time sync across devices with Supabase Realtime
No sign-up needed, just join with a room code
Easy to deploy on Vercel
Tech stack

Next.js 14 · React 18 · Supabase (Postgres + Realtime)

## 1. Create the Supabase project

1. Go to https://supabase.com, create a free project.
2. Once it's up, open **SQL Editor** and run everything in
   `sql/schema.sql` (creates the `rooms` table, opens it up for
   read/write without login, and turns on Realtime).
3. Double-check Realtime is on: **Database > Replication** — the
   `rooms` table should be listed under `supabase_realtime`.
4. Go to **Project Settings > API** and copy:
   - Project URL
   - `anon` public key

## 2. Local setup

```bash
npm install
cp .env.local.example .env.local
# paste your Project URL and anon key into .env.local
npm run dev
```

Open http://localhost:3000, open a courthouse, then open a second
tab (or another device) and join with the code to test with two
"players."

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel, **Add New > Project**, import that repo.
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (same values as your `.env.local`)
4. Deploy. Vercel auto-detects Next.js — no build config needed.

## How a round works

1. Whoever opens the courthouse gets a 4-letter case code and
   shares it with friends.
2. Everyone joins, picks a role: **Judge** (one), **Prosecution**
   (one), **Defense** (one), or **Juror** (unlimited).
3. The judge files the case (name + description of the design).
4. Prosecution and defense argue out loud over your call.
5. The judge opens jury voting; jurors tap Good/Bad on their own
   screen, with an optional one-line reason.
6. The judge reads the verdict — **Acclaimed**, **Condemned**, or
   **Hung Jury** — and can file a new case to go again.

## Known tradeoffs

- **No login.** Room codes are the only access control — anyone
  with the code can join and edit that room. Fine for a casual game
  with friends, not for anything sensitive. If you want accounts
  later, Supabase Auth plugs in cleanly; you'd add a `user_id`
  column and tighten the RLS policies in `sql/schema.sql`
  accordingly.
- **Last write wins.** If two people update the room at the exact
  same instant, one write can overwrite the other. Unlikely to
  matter for a turn-based party game, but worth knowing.
- Player identity is stored in the browser's `localStorage`, so
  clearing site data / switching browsers will drop you as a new
  player.
