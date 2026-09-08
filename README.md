# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Demo (evaluator path)

```bash
npm install
npm run dev                 # web → http://localhost:3000
npm run dev:extension       # builds apps/extension/dist (watch)
```

1. Open `/` → **Continue with demo workspace** (or sign in)
2. Explore the dashboard, then open **Supplier Inventory**
3. **Automation** tab → pick scenario **Sold out** → **Run now** → see quarantine
4. On the run page, map “Sold out” → 0 (or open History for recovered runs)
5. Open `/demo/supplier`, teach with the Chrome extension:
   - `chrome://extensions` → Load unpacked → `apps/extension/dist`
   - Refresh the supplier tab → **Start teaching** → click through → **Track value** → **Save check**
6. Verify page → **Replay now** → **Save check**
7. Open `/reliability` for the mutation suite (silent wrong rate should be 0%)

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
NEXT_PUBLIC_ENABLE_DEMO_AUTH=true   # optional evaluator bypass
```

## Testing

```bash
npm test
npm run typecheck
npm run lint
```

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).

## Future work

Postgres persistence, live Chrome driver, Playwright E2E, Chrome alarm scheduler.
