# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Run the whole demo (one time)

Prereqs: Node 20+, Chrome.

```bash
# 1. Install
npm install

# 2. Env (apps/web/.env.local) — demo auth makes the evaluator path one-click
# NEXT_PUBLIC_SUPABASE_URL=...
# NEXT_PUBLIC_SUPABASE_ANON_KEY=...
# NEXT_PUBLIC_ENABLE_DEMO_AUTH=true

# 3. Start web + extension build (two terminals)
npm run dev                 # → http://localhost:3000
npm run dev:extension       # → apps/extension/dist (watch)
```

### Product path (web)

1. Open [http://localhost:3000](http://localhost:3000) → **Continue with demo workspace**
2. Dashboard → **Supplier Inventory**
3. **Automation** tab → scenario **Sold out** → **Run now**
4. On the run page: map **Treat “Sold out” as 0**, or open a recovered run and click **Looks right**
5. Open [/reliability](http://localhost:3000/reliability) — silent wrong rate should be **0%**

### Teaching path (Chrome extension)

1. `chrome://extensions` → Developer mode → **Load unpacked** → select `apps/extension/dist`
2. Open [http://localhost:3000/demo/supplier](http://localhost:3000/demo/supplier)
3. Extension popup → **Start teaching** → click through the portal → **Track value** on stock → popup **Save check**
4. Browser opens `/flows/{id}/verify` → **Replay now** → **Save check**
5. New check appears on the dashboard; **Run now** uses the demo engine against supplier scenarios

That’s the full loop once: auth → seeded flow run → quarantine/recovery UX → teach → verify → reliability suite.

## Architecture

```
Web App (Next.js)
        │
 Domain services + repositories (interfaces)
        │
 Demo / mock adapters (localStorage)
        │
@understudy/automation-core (DemoAutomationEngine → BrowserDriver)

Chrome extension (MV3)
  Recorder → session → Save check → localStorage Flow → verify → dashboard
```

## What is real today

**REAL**
- Monorepo, design system, domain contracts
- Supabase Auth (email/password, Google OAuth, reset, route protection)
- Dashboard / flow / run UX with explainable recovery + quarantine
- Chrome extension teaching (record, outline, track value, save)
- DemoAutomationEngine + live Run now / Run again
- Reliability suite (deterministic eval harness)
- UI unit tests + Playwright smoke E2E (demo auth)

**DEMO / STUB**
- Flow/run persistence in localStorage (not Postgres)
- In-memory page snapshots (not live Chrome DOM replay)
- Scheduler intent only (no Chrome alarms yet)
- No LLM recovery

## Authentication

See [docs/GOOGLE_OAUTH_SETUP.md](./docs/GOOGLE_OAUTH_SETUP.md).

```bash
# apps/web/.env.local
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...   # or publishable key
NEXT_PUBLIC_ENABLE_DEMO_AUTH=true   # evaluator one-click path
```

## Testing

```bash
npm test                  # domain + automation-core + ui
npm run typecheck
npm run lint
npx playwright install chromium   # once
npm run test:e2e                  # Playwright (starts web if needed)
```

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).

## Future work

Postgres persistence, live Chrome driver, Chrome alarm scheduler, LLM-assisted recovery.
