# Understudy

Record once. Trust run #40.

## Problem

Ops and procurement teams repeatedly open the same vendor portals to check stock, balances, and application status. The work is boring, easy to postpone, and painful when a wrong number slips into a spreadsheet.

## Product thesis

The dangerous browser automation failure is not a crash — it is a **successful run that returns the wrong value**. Understudy prioritizes trustworthy extraction, explainable recovery, explicit failure, and quarantining suspicious values. It prefers “I’m not sure” over a plausible wrong number.

## Repo layout

```
frontend/     # Next.js web app (@understudy/frontend)
backend/      # Express API (@understudy/backend)
extension/    # Chrome teaching extension
packages/     # Shared domain / UI / automation libraries
```

Each of `frontend` and `backend` is its own npm workspace package with a separate `package.json` — run and deploy them as independent services in the same repo.

## Run the whole demo (one time)

Prereqs: Node 20+, Chrome, Docker (for local Postgres).

```bash
# 1. Install (from repo root)
npm install

# 2. Start Postgres
docker compose up -d

# 3. Env (copy from each *.example if missing)
# backend/.env
# frontend/.env.local  (or frontend/.env)
# extension/.env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp extension/.env.example extension/.env

# 4. Three terminals
npm run dev:backend         # Express → http://localhost:4000
npm run dev                 # Next → http://localhost:3000 (proxies /backend → :4000)
npm run dev:extension       # extension/dist (watch)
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
2. Load unpacked extension from `extension/dist`
3. Teach on `/demo/supplier` → **Save check** → `POST http://localhost:4000/flows`
4. Verify → **Replay now** → **Save check**

## Architecture

```
frontend (Next.js)  ──/backend/*──►  backend (Express)
                                         │
                                   Postgres (Docker)
extension ──credentials──►  /backend/flows (same-origin rewrite)
```

## What is real today

**REAL**
- Express API owns auth (session cookies + bcrypt) and flows/runs CRUD
- Postgres persistence (local Docker via `DATABASE_URL`)
- Dashboard / flow / run UX, onboarding, reliability suite
- Chrome extension teaching → authenticated API save
- Email confirmation on sign-up (Resend, or a logged verify link in local dev)
- DemoAutomationEngine for run simulation

**DEMO / STUB**
- Supplier demo runs still use in-memory page snapshots
- Taught checks (YouTube and other live sites) replay in Chrome via the extension
- Password-reset email not wired
- No Chrome alarm scheduler / LLM recovery

## Authentication

Email/password via Express. New accounts must confirm email before signing in (the API logs the link when `RESEND_API_KEY` is unset). Google OAuth is available when `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set on the API — see [`docs/GOOGLE_OAUTH_SETUP.md`](docs/GOOGLE_OAUTH_SETUP.md).

```bash
# backend/.env
DATABASE_URL=postgresql://understudy:understudy@127.0.0.1:5434/understudy
SESSION_SECRET=...

# frontend/.env.local (or .env)
NEXT_PUBLIC_API_URL=http://localhost:4000
API_ORIGIN=http://localhost:4000

# extension/.env
WEB_APP_ORIGIN=http://localhost:3000
API_ORIGIN=http://localhost:4000
```

## Testing

```bash
npm test
npm run typecheck
npm run test:e2e
```

## Deploy (VPS + Docker Compose)

Do **not** containerize `packages/` or the Chrome extension. Runtime pieces are **web** (Next.js), **api** (Express), **db** (Postgres), plus **Caddy** for TLS. The extension is a build artifact.

### Hostnames

Point `A` records at the VPS:

| Host | Service |
|------|---------|
| `app.YOURDOMAIN` | Next.js |
| `api.YOURDOMAIN` | Express |

Same registrable domain keeps session cookies `SameSite=Lax`.

### First-time server setup

1. Install Docker + Compose. Clone this repo (e.g. `/opt/understudy`).
2. Copy env and fill real values (never commit `deploy/.env`):

```bash
cp deploy/.env.example deploy/.env
```

| Variable | Purpose |
|----------|---------|
| `APP_HOST` / `API_HOST` | Public hostnames (`app.example.com`, `api.example.com`) |
| `CADDY_EMAIL` | Let’s Encrypt account |
| `WEB_ORIGIN` | `https://app.example.com` (CORS + OAuth return) |
| `NEXT_PUBLIC_API_URL` / `API_ORIGIN` | `https://api.example.com` (baked into the web image) |
| `POSTGRES_PASSWORD` | Postgres + `DATABASE_URL` (use alphanumeric) |
| `SESSION_SECRET` | Express session signing |
| `GOOGLE_*` | Optional production OAuth |

3. Bring the stack up (Postgres is **not** published to the internet):

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
```

4. Check `https://api.YOURDOMAIN/health` and sign up at `https://app.YOURDOMAIN`.
5. Rebuild the extension with production origins (see below).

API applies [`backend/sql/init.sql`](backend/sql/init.sql) on boot (`IF NOT EXISTS`), so an existing volume still gets schema updates.

### Chrome extension (production)

`WEB_APP_ORIGIN` and `API_ORIGIN` are baked in at **build** time. After the site is live:

```bash
# extension/.env
WEB_APP_ORIGIN=https://app.YOURDOMAIN
API_ORIGIN=https://api.YOURDOMAIN

npm run build:extension
```

Load unpacked `extension/dist` (or zip it for evaluators). Sign in on `https://app.YOURDOMAIN` first so the API cookie exists, then teach.

### CI images + optional SSH deploy

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) typechecks and tests on every PR. Pushes to `main` build and push:

- `ghcr.io/<owner>/<repo>/web`
- `ghcr.io/<owner>/<repo>/api`

**GitHub Actions variables**

| Variable | Required for |
|----------|----------------|
| `NEXT_PUBLIC_API_URL` | Web image (`https://api.YOURDOMAIN`) |
| `API_ORIGIN` | Web image rewrite target |
| `VPS_HOST` | SSH deploy (omit to skip) |
| `VPS_USER` | SSH user |
| `VPS_APP_DIR` | Optional, default `/opt/understudy` |

**GitHub Actions secrets**

| Secret | Required for |
|--------|----------------|
| `VPS_SSH_KEY` | SSH deploy |

On the VPS, set `WEB_IMAGE` / `API_IMAGE` in `deploy/.env` to the GHCR tags (see `.env.example`) so `docker compose pull` uses CI images.

### Google OAuth in production

Add HTTPS origins and `https://api.YOURDOMAIN/auth/google/callback` in Google Cloud Console — see [`docs/GOOGLE_OAUTH_SETUP.md`](docs/GOOGLE_OAUTH_SETUP.md).

## Decisions

See [decisions.md](./decisions.md) and [IMPLEMENTATION.md](./IMPLEMENTATION.md).
