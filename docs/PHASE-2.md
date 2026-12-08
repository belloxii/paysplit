# Phase 2 — Persistence and allocation API

## Delivered

- PostgreSQL schema and initial Prisma migration for allocation rules, simulated deposits, and per-deposit allocation lines.
- NestJS CRUD endpoints for allocation rules.
- Server-side allocation previews using the shared integer-minor-unit calculation engine.
- Simulated deposit recording with a unique reference and an atomic database transaction that stores the deposit and its allocation lines together.
- Dashboard integration for loading/saving rules, adding/removing rules, viewing deposit history, and recording a simulated deposit.
- Starter allocation rules are created automatically when the rules table is empty.

## Run locally

Requirements: Node.js 20+, pnpm 9+, and PostgreSQL.

1. Create a PostgreSQL database named `paysplit`.
2. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL`.
3. Copy `apps/web/.env.example` to `apps/web/.env.local` if the API URL differs from the default.
4. Run `pnpm install`.
5. Run `pnpm db:migrate`.
6. Run `pnpm dev`.

## API contract

All monetary values are integer kobo in the API and database. The browser accepts naira and converts to kobo before calling the API.

- `GET /api/rules`
- `POST /api/rules`
- `PATCH /api/rules/:id`
- `DELETE /api/rules/:id`
- `POST /api/rules/preview` — body: `{ "income": 60000000 }`
- `GET /api/deposits`
- `POST /api/deposits/simulate` — body: `{ "income": 60000000, "reference": "demo-reference-0001" }`

## Deliberate limitations

This is a single-workspace demo foundation, not a production multi-user financial product. Authentication, authorization, tenant isolation, provider webhooks, reconciliation, real transfers, idempotency-key policy beyond the unique demo reference, and audit/security hardening remain future work. No bank account is connected and no money is moved.
