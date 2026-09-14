# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Run the whole demo (one time)

Prereqs: Node 20+, Chrome, Supabase project credentials in `apps/web/.env.local`.

```bash
# 1. Install
npm install

# 2. Env (apps/web/.env.local)
# NEXT_PUBLIC_SUPABASE_URL=...
# NEXT_PUBLIC_SUPABASE_ANON_KEY=...
# NEXT_PUBLIC_ENABLE_DEMO_AUTH=false

# 3. Start web + extension build (two terminals)
npm run dev                 # → http://localhost:3000
npm run dev:extension       # → apps/extension/dist (watch)
```

### Product path (web)

1. Open [http://localhost:3000](http://localhost:3000) → **Create an account** or **Sign in** (email/Google)
2. Complete **first-run setup** (welcome → goal → extension → practice → dashboard)
3. First login also seeds **Supplier Inventory** (+ other starter checks) into Postgres for your user
4. Dashboard → **Supplier Inventory** → scenario **Sold out** → **Run now**
5. On the run: map **Treat “Sold out” as 0**, or confirm recovery with **Looks right**
6. Open [/reliability](http://localhost:3000/reliability) — silent wrong rate should be **0%**

Marketing: the landing page **#journey** section walks Teach → Verify → Run → Refuse → Reliability.
### Teaching path (Chrome extension)

1. Sign in to Understudy in Chrome first (cookies required for Save check)
2. `chrome://extensions` → Developer mode → **Load unpacked** → `apps/extension/dist`
3. Open [http://localhost:3000/demo/supplier](http://localhost:3000/demo/supplier)
4. Popup → **Start teaching** → click through → **Track value** → **Save check**
5. Extension POSTs the flow to `/api/flows` (Supabase) → opens `/flows/{id}/verify`
6. **Replay now** → **Save check**

## Architecture

```
Web App (Next.js)
        │
 Domain services + repositories (interfaces)
        │
 Supabase Postgres (flows, runs, profiles) + Auth
        │
@understudy/automation-core (DemoAutomationEngine → BrowserDriver)

Chrome extension (MV3)
  Recorder → session → Save check → POST /api/flows → verify → dashboard
```

## What is real today

**REAL**
- Monorepo, design system, domain contracts
- Supabase Auth (email/password, Google OAuth, reset, route protection)
- Flows + runs persisted in Postgres with RLS (`user_id = auth.uid()`)
- Dashboard / flow / run UX with explainable recovery + quarantine
- Chrome extension teaching → authenticated API save
- DemoAutomationEngine + live Run now / Run again
- Reliability suite (deterministic eval harness)

**DEMO / STUB**
- Run execution still uses in-memory page snapshots (not live Chrome DOM replay)
- Scheduler intent only (no Chrome alarms yet)
- No LLM recovery

## Authentication

See [docs/GOOGLE_OAUTH_SETUP.md](./docs/GOOGLE_OAUTH_SETUP.md).

```bash
# apps/web/.env.local
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false
```

## Testing

```bash
npm test                  # domain + automation-core + ui
npm run typecheck
npm run lint
npx playwright install chromium   # once
npm run test:e2e                  # auth gate smoke
```

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).

## Future work

Live Chrome driver, Chrome alarm scheduler, LLM-assisted recovery, normalized relational field tables.
