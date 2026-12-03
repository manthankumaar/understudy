# Understudy — Engineering Decisions

Running decision log for the one-week take-home. Each entry records the choice, alternatives, reasoning, tradeoffs, and what was deliberately cut.

---

## Decision 001: Frontend-first architecture

**Decision:**
Build production-quality frontend and domain abstractions first, while automation, backend, and AI begin as demo adapters behind stable interfaces.

**Alternatives:**
- Build the automation engine first
- Build a full backend first
- Hardcode demo data directly into UI components

**Reasoning:**
The project is time-boxed to one week and the evaluation role is frontend-focused. Polished UX, explainable automation state, and clean architecture matter more than premature infrastructure. Interface → demo adapter → real adapter keeps migration cheap.

**Tradeoffs:**
Some early behavior is simulated rather than powered by the final engine. Evaluators must trust honesty in README about what is real vs demo.

**Cut:**
Production-grade scheduling, cloud replay, and live multi-site automation.

---

## Decision 002: Chrome extension over standalone web-only automation

**Decision:**
Ship Understudy as a Manifest V3 browser extension plus a web app, not as a cloud-only recorder.

**Alternatives:**
- Pure web app with remote browser (Browserbase / Playwright cloud)
- Desktop Electron app
- Bookmarklet-only teaching

**Reasoning:**
The product thesis depends on replaying lookups in the user's existing authenticated session. An extension is the honest surface for local, session-preserving, read-only checks. It also showcases browser-extension UX — a stated evaluation strength.

**Tradeoffs:**
Extension review, permission prompts, and dual-surface complexity (web + extension).

**Cut:**
Cloud browser execution and headless-farm scheduling for v0.

---

## Decision 003: Read-only automation by design

**Decision:**
Understudy only navigates, clicks navigational targets, and extracts values. It never submits forms that mutate vendor state, never types credentials, and never clicks destructive actions.

**Alternatives:**
- Full RPA including form fills and purchases
- Configurable write steps with confirmations

**Reasoning:**
Trust collapses if an automation can quietly change supplier orders. Read-only scope makes the safety story credible and shrinks the blast radius of selector mistakes.

**Tradeoffs:**
Some legitimate workflows (e.g. "generate report then download") are out of scope.

**Cut:**
Write steps, checkout flows, and credential entry automation.

---

## Decision 004: Local execution over cloud execution

**Decision:**
Runs execute inside the user's Chrome session on their machine.

**Alternatives:**
- Hosted browser with synced cookies
- Hybrid local teach / cloud run

**Reasoning:**
Local execution preserves SSO sessions without shipping cookies to a third party, matches "runs in your browser" messaging, and avoids CAPTCHA/cloud IP issues for the demo week.

**Tradeoffs:**
Computer must be awake; no true always-on monitoring yet.

**Cut:**
Always-on cloud workers and cookie vaulting.

---

## Decision 005: Demo adapters before backend

**Decision:**
Repositories and services are interfaces with `Mock*` / `Demo*` implementations. UI never imports fixture arrays directly.

**Alternatives:**
- Supabase from day one
- Hardcoded props in pages
- JSON files imported in components

**Reasoning:**
Keeps the frontend shippable without blocking on auth/DB setup, while preserving a clear path to Postgres later.

**Tradeoffs:**
Demo persistence is weaker than a real DB; multi-device sync is fake.

**Cut:**
Production multi-tenant API and migrations in week one.

---

## Decision 006: Deterministic matching before LLM recovery

**Decision:**
Target recovery tries accessible name, nearby label, value type, and DOM context fingerprints first. Model-assisted proposals only when deterministic signals fail — and never auto-persist without policy.

**Alternatives:**
- LLM-first healing on every miss
- Pure CSS selector retry only

**Reasoning:**
Silent wrong values are the product's core fear. Deterministic signals are explainable; LLMs are useful for ambiguity but must not invent confidence.

**Tradeoffs:**
Some layout changes that a model could guess will quarantine instead.

**Cut:**
Live LLM API integration in the first milestone.

---

## Decision 007: Human approval for ambiguous repair

**Decision:**
High-confidence deterministic recovery can proceed with an explanation. Ambiguous or model-suggested repairs require explicit user action (use once / accept / reject).

**Alternatives:**
- Always auto-heal
- Always require confirmation

**Reasoning:**
Balances trust and fatigue. Forcing confirmation on every recovered run trains users to click through; never confirming leaves ambiguity unresolved.

**Tradeoffs:**
Threshold tuning is subjective in demo mode.

**Cut:**
Org-level policy engine for approval thresholds.

---

## Decision 008: Extraction contracts

**Decision:**
Every tracked field has a contract (type, nullability, range/format, optional mappings). Violations quarantine the value instead of saving it.

**Alternatives:**
- Free-form string capture only
- Post-hoc anomaly detection without schemas

**Reasoning:**
Contracts encode user intent ("stock is a number 0–500") so "Sold out" cannot silently become a dashboard metric.

**Tradeoffs:**
Users must tag expectations during teaching; slightly more setup.

**Cut:**
Table-wide schemas and multi-column extraction.

---

## Decision 009: No CAPTCHA solving

**Decision:**
If a CAPTCHA or bot-wall blocks the page, Understudy fails explicitly and asks the human to continue.

**Alternatives:**
- Third-party CAPTCHA solvers
- Cloud residential proxies

**Reasoning:**
Solving CAPTCHAs is ethically and legally fraught and fights the trust narrative. Explicit failure is preferred.

**Tradeoffs:**
Some vendor portals will not be automatable without human presence.

**Cut:**
Any CAPTCHA bypass tooling.

---

## Decision 010: No multi-site workflows

**Decision:**
A flow targets a single domain/origin.

**Alternatives:**
- Cross-site journeys (email → portal → ERP)
- Workspace-level scripts spanning vendors

**Reasoning:**
Cross-site flows explode complexity (permissions, sessions, explainability) and dilute the one-week depth bet.

**Tradeoffs:**
Real ops work sometimes spans tools.

**Cut:**
Multi-origin recordings and clipboard bridges between sites.

---

## Decision 011: No visual flow builder

**Decision:**
Workflows are taught by demonstration and shown as plain-language step lists, not a drag-and-drop node graph.

**Alternatives:**
- Zapier-style canvas
- Playwright codegen editor

**Reasoning:**
Teaching-by-doing matches user mental models and showcases extension UX. A builder would consume the week without proving the trust thesis.

**Tradeoffs:**
Power users cannot visually reorder complex branches yet.

**Cut:**
Branching, loops, and condition nodes.

---

## Decision 012: One demo supplier portal instead of 25 real sites

**Decision:**
Build `/demo/supplier` with scenario query params for deterministic demos and evals.

**Alternatives:**
- Integrate several real public sites
- Record against random live vendors

**Reasoning:**
Deterministic scenarios (selector-drift, sold-out, wrong-type) are required to prove quarantine/recovery UX. Real sites change underfoot and break demos.

**Tradeoffs:**
Less "wow it works on my vendor" out of the box.

**Cut:**
Broad site connector catalog.

---

## Decision 013: Postgres / Supabase deferred

**Decision (superseded by Decision 022):**
Originally deferred hosted Postgres in favor of localStorage adapters.

---

## Decision 014: Auth choice — Supabase Auth (email/password + Google)

**Decision:**
Use Supabase Auth with `@supabase/ssr` for production sessions: email/password, Google OAuth, password reset, and JWT-validated route protection via Next.js `proxy.ts`. Do **not** use a localStorage demo-workspace bypass for product data.

**Alternatives:**
- Auth0 as IdP + Supabase as database only
- Clerk
- Demo-only localStorage sessions

**Reasoning:**
The project is already connected to a Supabase workspace. Supabase Auth provides secure cookie sessions, Google OAuth, and recovery flows without a second identity vendor.

**Tradeoffs:**
Google provider still requires Client ID/Secret configuration in the Supabase dashboard and Google Cloud Console. Email confirmation depends on project Auth settings.

**Cut:**
Auth0 / NextAuth dual-stack; enterprise SSO (SAML) for v0; `NEXT_PUBLIC_ENABLE_DEMO_AUTH` product path.

---

## Decision 015: localStorage / IndexedDB during demo phase

**Decision:**
Persist demo flows/runs in `localStorage` (small JSON documents) behind repositories; reserve IndexedDB for larger recording payloads later.

**Alternatives:**
- Memory-only (lost on refresh)
- Immediate remote DB

**Reasoning:**
Refresh-safe demos without backend. localStorage is enough for fixture-sized state and is trivial to clear.

**Tradeoffs:**
Quota limits; no sharing across browsers.

**Cut:**
Conflict-free sync and encrypted-at-rest storage.

---

## Decision 016: No table extraction initially

**Decision:**
Track discrete scalar fields (number, currency, text), not full HTML tables.

**Alternatives:**
- Spreadsheet-like table capture
- CSV export of entire grids

**Reasoning:**
Scalar contracts are where silent-wrong-value risk is clearest and UX can go deep (quarantine, mappings). Tables are a separate product surface.

**Tradeoffs:**
Some inventory UIs are table-native.

**Cut:**
Column mapping and row identity heuristics.

---

## Decision 017: Prioritize recovery UX over feature breadth

**Decision:**
Invest engineering time in recovered / quarantined / stale explanations rather than adding many step types or integrations.

**Alternatives:**
- Broad step catalog (type, select, hover, scroll, iframe)
- Many template marketplace items

**Reasoning:**
The thesis is trust under change. Depth on recovery/quarantine is the differentiator evaluators can feel.

**Tradeoffs:**
Fewer demos of "we automate everything."

**Cut:**
Type/select/scroll step types in the first teaching pass (click + extract + navigate only).

---

## Decision 018: Fake scheduler is acceptable for initial demo

**Decision:**
Schedule UI (hourly/daily/weekly/manual) writes intent to the flow; a `DemoScheduleService` computes `nextRunAt` without OS-level alarms.

**Alternatives:**
- Chrome alarms in extension immediately
- Server cron

**Reasoning:**
Scheduling UX and copy ("computer must be awake") matter for product thinking; reliable timers are an extension milestone.

**Tradeoffs:**
"Next run" is illustrative until extension alarms land.

**Cut:**
Timezone-perfect DST edge cases and missed-run backfill.

---

## Decision 019: Reliability eval fixtures as proxy for day-30 survival

**Decision:**
`/reliability` is powered by a curated scenario suite (fixture results), standing in for longitudinal mutation survival.

**Alternatives:**
- Wait for real 30-day telemetry
- Random fuzzing only

**Reasoning:**
In one week we cannot prove day-30 survival empirically, but we can show the evaluation harness and the refusal/recovery posture that would drive that metric.

**Tradeoffs:**
Numbers are lab results, not production telemetry — README must say so.

**Cut:**
Live canary fleet across customer sites.

---

## Decision 020: npm workspaces with domain separation

**Decision:**
Use npm workspaces with `frontend/`, `backend/`, `extension/`, and `packages/{domain,shared,ui,automation-core}`. Prefer npm over pnpm for this take-home to minimize toolchain friction on evaluator machines.

**Alternatives:**
- pnpm / yarn workspaces
- Single Next.js app with everything inside
- Turborepo + heavy codegen from day one

**Reasoning:**
Domain package prevents UI from owning business rules; shared types keep extension and web aligned later. npm is already ubiquitous with Node and avoids an extra package-manager install step during a one-week evaluation.

**Tradeoffs:**
Slightly more package wiring than a single app; npm hoisting can be noisier than pnpm’s strict node_modules layout.

**Cut:**
Custom publish pipeline, pnpm-only tooling, and changesets for v0.

---

## Decision 021: Design system tone — calm precision, not AI gloss

**Decision:**
Neutral surfaces, tight typography hierarchy, small status accents, minimal motion. Avoid neon gradients, glassmorphism, and playful AI tropes.

**Alternatives:**
- Dark neon "AI agent" aesthetic
- Warm editorial cream + terracotta (common AI default)

**Reasoning:**
The product sells refusal and trust. Visual calm reinforces "we won't guess."

**Tradeoffs:**
Less flashy first impression on marketing Twitter; stronger evaluator fit.

**Cut:**
Dark mode as a priority; marketing 3D assets.

---

## Decision 022: Vite MV3 extension shell (not Plasmo)

**Decision:**
Scaffold `extension/` with Vite + React + TypeScript and a small multi-entry build script (popup SPA, background ES module, content IIFE). Skip Plasmo for v0.

**Alternatives:**
- Plasmo framework
- CRXJS Vite plugin
- Webpack / WXT

**Reasoning:**
We need a transparent Manifest V3 layout that evaluators can read in one sitting. A thin Vite build keeps control over content-script bundling (IIFE, no shared chunks) and matches the monorepo’s npm workspaces without another framework’s conventions.

**Tradeoffs:**
No Plasmo HMR niceties; reload unpacked extension after rebuilds.

**Cut:**
Store listing packaging, Firefox port, and Plasmo scaffolding.

---

## Decision 023: DemoAutomationEngine behind BrowserDriver

**Decision:**
Implement `@understudy/automation-core` with `AutomationEngine` + `BrowserDriver` interfaces, a scenario-driven `DemoAutomationEngine` / `DemoBrowserDriver`, shared extract+recovery helpers, and `createAutomationService` that persists runs through repositories.

**Alternatives:**
- Hardcode run fixtures only in the UI
- Jump straight to a live Chrome extension driver
- Put replay logic inside `frontend/`

**Reasoning:**
The take-home needs explainable healthy / recovered / quarantined runs without a production browser automation stack. Interfaces keep the extension swap cheap; domain `validateContract` stays the single refusal gate.

**Tradeoffs:**
Demo pages are in-memory snapshots, not live DOM. Evaluators must treat scenario runs as lab fidelity.

**Cut:**
Playwright/Chrome extension driver, cloud execution, and LLM-assisted recovery.

---

## Decision 024: Verify-before-save + fixture reliability suite

**Decision:**
After teaching, open `/flows/[id]/verify` so the user must **Replay now** before **Save check**. Ship `/reliability` as a live DemoAutomationEngine harness over supplier mutation scenarios, with silent-wrong rate as the north-star metric.

**Alternatives:**
- Save taught flows immediately with no verification gate
- Hand-authored static reliability JSON only
- Defer both to a later week

**Reasoning:**
The product promise is “trust run #40.” Verification after teaching and a visible refusal suite make that promise evaluable in a one-week demo without a production browser fleet.

**Tradeoffs:**
Verify still uses the demo engine (not live DOM). Suite numbers are lab results.

**Cut:**
Full Playwright E2E gate in CI for v0.

---

## Decision 022: Supabase Postgres for flows and runs

**Decision:**
Persist flows and runs in Supabase Postgres (`public.flows`, `public.runs`) with composite primary keys `(user_id, id)`, RLS scoped to `auth.uid()`, and jsonb columns for nested domain documents. Seed starter fixtures once per user via `profiles.workspace_seeded`. Extension Save check uses authenticated `POST /api/flows` instead of page localStorage. Require real Supabase auth only.

**Alternatives:**
- Keep localStorage mock repositories
- Fully normalized relational schema for every nested field/step
- Service-role writes from the extension

**Reasoning:**
Evaluators need a real multi-session backend. Composite keys keep stable demo flow ids (`flow_supplier_inventory`) per user for the DemoAutomationEngine. jsonb preserves domain types without a multi-week schema redesign. Cookie-authenticated API keeps the extension on the same security model as the web app.

**Tradeoffs:**
jsonb is less queryable than normalized tables; DemoAutomationEngine still simulates pages rather than driving live Chrome DOM.

**Cut:**
Live Chrome driver, alarm scheduler, LLM recovery for this milestone.

---

## Decision 023: Express API owns auth and data access

**Decision:**
Introduce `backend/` (Express + Node + TypeScript). Auth is email/password with httpOnly session cookies (`express-session` + `connect-pg-simple`) and bcrypt password hashes on `profiles`. Flows/runs/seed/onboarding are Express routes. Next.js talks to the API through a same-origin `/backend/*` rewrite so the Chrome extension can reuse cookies. Direct Postgres via `DATABASE_URL` (local Docker by default; optional Supabase connection string). Remove `@supabase/ssr` / `@supabase/supabase-js` from the frontend. Google OAuth deferred.

**Alternatives:**
- Keep Supabase Auth + only move data APIs to Express
- Call Supabase Data API from Express with the service role

**Reasoning:**
A conventional Node backend matches the take-home expectation of a separable API, removes client-side Supabase coupling, and keeps first-party cookies for the extension teaching path.

**Tradeoffs:**
Operators must run Postgres + API + web. Password reset and Google OAuth need follow-up work.

**Cut:**
Google OAuth, transactional email, dropping physical Postgres hosting options.

---

## Decision 024: Top-level frontend / backend services

**Decision:**
Restructure the monorepo so product surfaces are top-level services: `frontend/` (Next.js, `@understudy/frontend`), `backend/` (Express, `@understudy/backend`), plus `extension/` and shared `packages/*`. Root `package.json` remains the workspace orchestrator; each service keeps its own `package.json` and can be developed, typed, and deployed independently.

**Alternatives:**
- Keep `apps/web` + `apps/api` nesting
- Separate git repos for frontend and backend

**Reasoning:**
Matches common real-world monorepo layout (sibling frontend/backend services, shared packages) and makes the API an obvious standalone process rather than a nested app.

**Tradeoffs:**
Historical docs referred to `apps/*`; paths and workspace names must be updated together.

**Cut:**
Splitting into multiple remotes for v0.
