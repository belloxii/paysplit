# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** is an income-allocation application that helps people plan how incoming income should be divided across savings, bills, and support for other people.

Users define fixed-amount and percentage rules, preview the result before processing, and review a clear record of each allocation.

> **Project status:** Under active development for the Talent Nation practical project. Flutterwave Standard Checkout is the selected payment gateway. The current code still uses simulated deposits; the Flutterwave integration is the next implementation milestone and is not yet connected. It does not intercept salary payments, hold customer funds, or claim to make real transfers.

## Project repositories

This repository is the public project entry point and contains the React frontend and project documentation.

- **Frontend:** This repository — [belloxii/paysplit](https://github.com/belloxii/paysplit)
- **Backend:** [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api) — Java and Spring Boot REST API.

## Product scope

- Create and manage income allocation rules.
- Support fixed-amount and percentage allocations.
- Preview allocations and the remaining balance before processing.
- Accept test-mode payments through Flutterwave Checkout (integration in progress).
- Record verified incoming payments and their allocation outcomes.
- View transaction and allocation history.
- Prevent duplicate processing through idempotency controls.
- Keep a clear distinction between simulated activity and real payment execution.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, Next.js, TypeScript |
| Backend | Java 21, Spring Boot |
| Persistence | Spring Data JPA, Hibernate |
| Database | PostgreSQL |
| Database migrations | Flyway |
| Security | Spring Security |
| Backend tests | JUnit 5 |
| Frontend checks | ESLint, TypeScript and Next.js production build |
| Local environment | Docker, Docker Compose |
| Version control and CI | GitHub, GitHub Actions |

See [Architecture](docs/ARCHITECTURE.md) and the required [Tool-choice writeup](docs/TOOL-CHOICES.md).

## Repository layout

```text
paysplit/
├── apps/
│   └── web/             # Next.js frontend
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PRODUCT.md
│   └── TOOL-CHOICES.md
└── README.md
```

The backend is maintained in a separate repository and will be linked above.

## Local development

Requirements:

- Node.js 20 or later
- pnpm 9 or later

From the repository root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @paysplit/web dev
```

Set `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` to the running API base URL. The local default is `http://localhost:8080/api/v1`.

The frontend will be available at the local URL printed by Next.js (normally `http://localhost:3000`).

Run the backend and frontend in separate terminals:

**Terminal 1 — backend repository**

```bash
cd paysplit-api
docker compose up -d postgres
mvn spring-boot:run
```

**Terminal 2 — frontend repository**

```bash
cd paysplit
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @paysplit/web dev
```

Register an account, add allocation rules, preview an income amount, and record a simulated deposit. The API repository README contains its environment and endpoint reference.

## Financial correctness and safety

- Store money as integer minor units (kobo for NGN), not binary floating-point values.
- Validate allocation totals and reject invalid or over-allocated plans.
- Process each deposit and its allocation records within a database transaction.
- Use idempotency keys to prevent duplicate processing.
- Keep an auditable record of state changes.
- Do not represent a simulated allocation as a completed bank transfer.

Any live-money functionality depends on a supported, appropriately authorised payment provider, account permissions, compliance requirements, and production credentials. The demo will clearly label sandbox and simulated operations. Flutterwave test mode will be used first; live keys will not be enabled for the assessment.
