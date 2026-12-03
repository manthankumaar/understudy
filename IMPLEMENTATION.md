# Understudy — Implementation Plan

## Role of this document
Living checklist for the one-week take-home. Mark milestones complete only after typecheck/lint (and tests when present) pass.

Package manager: **npm workspaces** (not pnpm).

## Folder structure (target)

```
understudy/
  frontend/              # Next.js App Router — marketing + authenticated product
  backend/               # Express API — auth, flows, runs, onboarding
  extension/             # Chrome MV3 extension (Vite + React)
  packages/
    domain/              # Domain models, contract validation, service interfaces
    shared/              # Shared constants, formatting helpers
    ui/                  # Design-system primitives + product components
    automation-core/     # AutomationEngine + DemoAutomationEngine
  mocks/                 # Fixtures for flows, runs, eval scenarios
  evals/                 # Reliability suite fixtures (later)
  decisions.md
  README.md
  IMPLEMENTATION.md
```

## Dependencies (web)

- next, react, react-dom, typescript
- tailwindcss, class-variance-authority, clsx, tailwind-merge
- @radix-ui primitives via shadcn/ui
- lucide-react
- framer-motion (subtle only)
- react-hook-form, zod, @hookform/resolvers
- @tanstack/react-query
- vitest, @testing-library/react, playwright (tests phase)
- Demo auth: cookie/local session (no Clerk keys required for evaluators)

## Major domain models

- Flow, TrackedField, ExtractionContract, Run, RunStep
- FlowStatus, RunStatus, StepStatus, ValueType, Freshness
- Schedule, RecoveryProposal, ContractViolation
- Repository interfaces: FlowRepository, RunRepository, UserRepository
- Service interfaces: AutomationService, ScheduleService, TargetRecoveryService

## Milestone A — Foundation → Dashboard

- [x] Monorepo scaffold (npm workspaces)
- [x] decisions.md (initial architecture decisions)
- [x] packages/domain types + contract validation
- [x] packages/shared + packages/ui tokens/components
- [x] Demo repositories + fixtures
- [x] Landing page
- [x] Auth (sign-in / sign-up / demo workspace)
- [x] Authenticated app shell
- [x] Dashboard with polished demo data
- [x] Typecheck + lint clean

## Milestone B — Detail surfaces + demo portal

- [x] Flow detail (overview / history / automation / settings)
- [x] Run detail (timeline, recovery, quarantine actions)
- [x] Onboarding
- [x] Demo supplier portal + scenario params
- [x] Typecheck + lint clean

## Later milestones

- [x] Extension shell + recording UX (popup, bar, outline, click/value capture)
- [x] Demo replay engine wiring (`@understudy/automation-core`, Run now)
- [x] Persist taught flows from extension → web app (Express `/flows`)
- [x] Postgres flows/runs + per-user seed
- [x] Express session auth (no demo-workspace bypass in production path)
- [x] SaaS first-run onboarding (gated until `profiles.onboarded`)
- [x] Marketing product journey showcase (`#journey`)
- [x] Express API (`backend/`) owns auth + flows/runs
- [x] Split services: `frontend/` + `backend/` as separate workspace packages
- [x] Verify / replay before save (`/flows/[id]/verify`)
- [x] Reliability page (`/reliability` + eval harness)
- [x] Settings page (scenario + extension tips)
- [x] Playwright smoke E2E (demo auth path)
- [x] UI unit tests (`@understudy/ui`)
- [x] Run-detail recovery / quarantine actions wired

## Working rules

1. Interface → demo adapter → later real adapter
2. Prefer "I'm not sure" over silent wrong values
3. No LLM / cloud scheduler / CAPTCHA in this phase
4. Keep files small; keep domain logic out of presentational components
