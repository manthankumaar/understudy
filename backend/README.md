# @understudy/backend

Express + TypeScript API for Understudy (auth, flows, runs, onboarding).

From the repo root:

```bash
npm install
docker compose up -d        # Postgres on :5434
cp .env.example .env        # if needed
npm run dev:backend         # http://localhost:4000
```

Routes live in `src/routes/`. Schema bootstrap: `sql/init.sql` (also applied on API boot via `src/migrate.ts` so existing volumes pick up `IF NOT EXISTS` changes).

```bash
npm run db:migrate -w @understudy/backend
```

Production `npm start` runs `node dist/index.js` with env injected by the process (Compose), not `dotenv-cli`.
