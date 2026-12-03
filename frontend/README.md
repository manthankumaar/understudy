# @understudy/frontend

Next.js App Router web app for Understudy.

From the repo root:

```bash
npm install
cp frontend/.env.example frontend/.env.local   # if needed
npm run dev                 # or: npm run dev:frontend
```

Or from this directory after a root install:

```bash
npm run dev -w @understudy/frontend
```

Env is loaded via `dotenv` in `next.config.ts` (`.env` then `.env.local`). Next also auto-loads the same files for `NEXT_PUBLIC_*` in the app.
