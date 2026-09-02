# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Demo (current milestone)

1. Open `/` then **Continue with demo workspace**
2. Explore the dashboard filters and flow cards
3. Open **Supplier Inventory** → History / Automation / Settings
4. Open a recovered or quarantined run and review the explanation cards
5. Visit `/onboarding` for the first-run teaching path
6. Open `/demo/supplier` and switch scenarios via the demo controls panel

Later: Chrome extension recording, live replay engine, reliability suite.

## Architecture

```
Web App (Next.js)
        │
 Domain services + repositories (interfaces)
        │
 Demo / mock adapters (localStorage)
        │
 Future: Supabase + BrowserAutomationEngine + LLM recovery
```

Chrome extension (planned) → Recorder → Automation interface

## What is real today

**REAL**
- Monorepo structure and design system
- Domain types + extraction contract validation
- Repository / auth service interfaces
- Marketing landing page
- Demo auth + protected app shell
- Dashboard with fixture-backed mock repository

**DEMO / STUB**
- Auth (local session, not Clerk/Supabase yet)
- Persistence (localStorage)
- Scheduler timing
- Extension / recording / replay
- LLM recovery

## Why

One-week, frontend-focused evaluation. Depth on trust UX beats breadth of unfinished infrastructure. See [decisions.md](./decisions.md).

## Setup

```bash
npm install
npm run dev
```

App: [http://localhost:3000](http://localhost:3000)

## Testing

```bash
npm test
npm run test:e2e
npm run typecheck
npm run lint
```

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).

## Future work

Flow/run detail, onboarding, demo supplier portal, Chrome extension recording, recovery/quarantine, reliability suite, Vitest + Playwright.
