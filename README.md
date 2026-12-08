# PaySplit

PaySplit is an income allocation workspace. Users define rules that divide a planned deposit across savings goals, bills, and people they support.

> **Current status:** Phase 2 foundation. The dashboard is connected to a NestJS API and PostgreSQL/Prisma persistence. Deposit recording is simulated only; no real money is moved.

## Product goals

- Configure fixed-amount and percentage allocation rules.
- Validate allocations before execution and show the remaining balance.
- Preview and record each simulated deposit with an auditable allocation breakdown.
- Keep money values in integer minor units (kobo) across the API and database.
- Integrate payment-provider test flows only after the core allocation and ledger foundations are verified.

## Stack

- **Web:** Next.js 15, React 19, TypeScript
- **API:** NestJS 10, TypeScript, class-validator
- **Data:** PostgreSQL, Prisma 6
- **Shared logic:** TypeScript allocation engine
- **Tests:** Node test runner for shared allocation rules; Jest configured for API tests

## Repository structure

```
apps/
  api/       NestJS REST API, Prisma schema and migrations
  web/       Next.js application
packages/
  shared/    Shared allocation types, calculation engine and tests
docs/        Product and phase documentation
```

## Local development

Requirements: Node.js 20+, pnpm 9+, and PostgreSQL.

1. Create a PostgreSQL database named `paysplit`.
2. Copy `apps/api/.env.example` to `apps/api/.env` and set your PostgreSQL connection string.
3. Optionally copy `apps/web/.env.example` to `apps/web/.env.local` if the API is not at `http://localhost:4000/api`.
4. Install dependencies with `pnpm install`.
5. Apply the schema with `pnpm db:migrate`.
6. Start both applications with `pnpm dev`.

See [Phase 2 setup and API contract](docs/PHASE-2.md).

## API endpoints

- `GET /api/health`
- `GET /api/rules`, `POST /api/rules`, `PATCH /api/rules/:id`, `DELETE /api/rules/:id`
- `POST /api/rules/preview`
- `GET /api/deposits`
- `POST /api/deposits/simulate`

API money values are integer kobo. The UI accepts naira and converts before sending requests.

## Safety and scope

This repository currently contains a single-workspace demo foundation, not a production multi-user financial product. It does not intercept salary payments, connect to bank accounts, or initiate transfers. Authentication, authorization, tenant isolation, provider integrations, webhooks, reconciliation, compliance review, and production security controls must be implemented before any real-money capability is considered.
