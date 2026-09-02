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
- Supabase Auth (email/password, Google OAuth, reset, JWT proxy protection)
- Dashboard with fixture-backed mock repository

**DEMO / STUB**
- Optional demo workspace bypass (`NEXT_PUBLIC_ENABLE_DEMO_AUTH`)
- Flow/run persistence (localStorage)
- Scheduler timing
- Extension / recording / replay
- LLM recovery

## Why

One-week, frontend-focused evaluation. Depth on trust UX beats breadth of unfinished infrastructure. See [decisions.md](./decisions.md).

## Authentication

Understudy uses **Supabase Auth**:

- Email + password (sign up / sign in / forgot password)
- Google OAuth
- Cookie sessions via `@supabase/ssr`
- Route protection with Next.js `proxy.ts` + `getClaims()`

### Required env (`apps/web/.env.local`)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_ENABLE_DEMO_AUTH=true   # optional evaluator bypass
```

### Enable Google OAuth (dashboard)

Follow the step-by-step guide: [docs/GOOGLE_OAUTH_SETUP.md](./docs/GOOGLE_OAUTH_SETUP.md)

Quick links for this project:
- [Supabase Google provider](https://supabase.com/dashboard/project/jwyqnoosphrnafmdkpyj/auth/providers?provider=Google)
- [URL configuration](https://supabase.com/dashboard/project/jwyqnoosphrnafmdkpyj/auth/url-configuration)
- Google redirect URI: `https://jwyqnoosphrnafmdkpyj.supabase.co/auth/v1/callback`

We intentionally did **not** add Auth0 — Supabase already unifies email and Google under one session.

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
