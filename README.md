# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Run the whole demo (one time)

Prereqs: Node 20+, Chrome, Docker (for local Postgres).

```bash
# 1. Install
npm install

# 2. Start Postgres
docker compose up -d

# 3. Env
# apps/api/.env — DATABASE_URL for local Docker (see .env.example)
# apps/web/.env.local — NEXT_PUBLIC_API_URL=http://localhost:4000

# 4. Three terminals
npm run dev:api             # Express → http://localhost:4000
npm run dev                 # Next → http://localhost:3000 (proxies /backend → :4000)
npm run dev:extension       # apps/extension/dist (watch)
```

### Product path (web)

1. Open [http://localhost:3000](http://localhost:3000) → **Create an account** (email/password)
2. Complete **first-run setup** → dashboard
3. Workspace seeds **Supplier Inventory** into Postgres for your user
4. **Sold out** scenario → **Run now** → quarantine / map as 0
5. Open [/reliability](http://localhost:3000/reliability)

Marketing: landing **#journey** walks Teach → Verify → Run → Refuse → Reliability.

### Teaching path (Chrome extension)

1. Sign in at localhost:3000 first (session cookie)
2. Load unpacked extension from `apps/extension/dist`
3. Teach on `/demo/supplier` → **Save check** → `POST http://localhost:4000/flows`
4. Verify → **Replay now** → **Save check**

## Architecture

```
Web App (Next.js)  ──/backend/*──►  Express API (apps/api)
                                         │
                                   Postgres (Docker or Supabase)
Chrome extension ──credentials──►  /backend/flows (same-origin rewrite)
```

## What is real today

**REAL**
- Express API owns auth (session cookies + bcrypt) and flows/runs CRUD
- Postgres persistence (local Docker by default; optional Supabase `DATABASE_URL`)
- Dashboard / flow / run UX, onboarding, reliability suite
- Chrome extension teaching → authenticated API save
- DemoAutomationEngine for run simulation

**DEMO / STUB**
- In-memory page snapshots (not live Chrome DOM)
- Google OAuth deferred
- Password-reset email not wired
- No Chrome alarm scheduler / LLM recovery

## Authentication

Email/password via Express. Google OAuth is temporarily disabled in the UI.

```bash
# apps/api/.env
DATABASE_URL=postgresql://understudy:understudy@127.0.0.1:5434/understudy
SESSION_SECRET=...

# apps/web/.env.local
NEXT_PUBLIC_API_URL=http://localhost:4000
API_ORIGIN=http://localhost:4000
```

## Testing

```bash
npm test
npm run typecheck
npm run test:e2e
```

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).
