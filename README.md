# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** helps users organise incoming income into available funds and named savings allocations, with verified collection and bank payout workflows.

> **Assessment status:** The frontend and backend integration code now covers Flutterwave hosted checkout, temporary NGN virtual accounts, Dojah EasyOnboard KYC, bank account resolution, encrypted beneficiaries, an internal wallet ledger and wallet-backed payout initiation. These provider flows still require sandbox credentials and end-to-end round-trip testing. The application has not yet been deployed. Provider sandbox round-trip tests and credentials are still required before any real payment or payout is enabled.

## Repositories

- **Main project and frontend:** [belloxii/paysplit](https://github.com/belloxii/paysplit)
- **Backend API:** [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api)
- **Original Figma implementation:** [belloxii/paysplit-figma](https://github.com/belloxii/paysplit-figma)

The Figma repository is the visual source of truth. The main project repository contains the integrated, API-backed application. The Figma export's demo authentication and hard-coded sample financial data are not used as real user data.

## Implemented workflows

- User registration and JWT-authenticated sign-in.
- Fixed-amount and percentage allocation rules, plus allocation previews.
- Flutterwave hosted NGN checkout with server-side transaction verification and signed webhooks.
- Temporary dynamic NGN virtual accounts for bank-transfer collections.
- Dojah EasyOnboard KYC sessions and signed webhook decisions.
- Nigerian bank directory and bank account-name resolution.
- KYC-gated beneficiary creation with encrypted account numbers at rest.
- Internal Available and Savings wallet buckets with an auditable double-sided ledger.
- Wallet-backed payout initiation, idempotent transfer references, webhook verification and failed-transfer refunds.\n- Manual wallet allocations, printable deposit receipts, CSV wallet statements and in-app notifications.
- API-backed dashboard, deposits, allocations, recipients, settings and transfers screens.

## Important safety boundaries

- Simulated deposits appear in history but never credit a wallet.
- A browser redirect or widget callback is not proof of payment or KYC approval.
- Flutterwave transactions are verified server-to-server before deposits are recorded.
- Dojah KYC is approved only after its signed webhook and returned verification checks pass.
- Payout funds are reserved before provider initiation. Ambiguous provider responses remain reserved for reconciliation; failed transfers are refunded through the ledger.
- Beneficiary account numbers are encrypted with AES-256-GCM. Separate backend-only encryption and HMAC keys are required.
- Provider secret keys and webhook secrets must never be committed or exposed through public frontend variables.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript |
| Design source | Figma export in `belloxii/paysplit-figma` |
| Backend | Java 21, Spring Boot 3.5.7 |
| API security | Spring Security, JWT |
| Persistence | Spring Data JPA, Hibernate |
| Database | PostgreSQL 16 |
| Migrations | Flyway |
| Collections and payouts | Flutterwave v3 API |
| Identity verification | Dojah EasyOnboard |
| Frontend quality | ESLint, TypeScript, Next.js production build |
| Backend quality | Maven, JUnit 5, PostgreSQL-backed integration tests |
| CI | GitHub Actions |
| Packaging | Docker |

See [Architecture](docs/ARCHITECTURE.md), [Phase 3 salary-cycle implementation](docs/PHASE-3.md), [Project Scope](docs/PROJECT_SCOPE.md), [Role Brief](docs/TALENT-NATION-ROLE-BRIEF.md), [Figma integration notes](docs/FIGMA-INTEGRATION.md), and the required [Tool-choice writeup](docs/TOOL-CHOICES.md).

## Local development

Requirements:

- Node.js 20 or later
- pnpm 9 or later
- Java 21
- Maven
- Docker (for local PostgreSQL)

**Frontend** — from this repository root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @paysplit/web dev
```

Set `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` to the backend URL plus `/api/v1`. The local default is `http://localhost:8080/api/v1`.

**Backend** — from the separate API repository:

```bash
docker compose up -d postgres
cp .env.example .env
mvn spring-boot:run
```

Configure the backend environment variables in [Provider integrations](https://github.com/belloxii/paysplit-api/blob/main/docs/PROVIDER-INTEGRATIONS.md). Flutterwave and Dojah sandbox credentials, webhook subscriptions and separate beneficiary data-protection keys are required to exercise the full provider flows.

## Assessment delivery

The required tool-choice writeup is maintained in [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md). The current implementation branches are kept separate from `main` for review:

- [Frontend integration PR](https://github.com/belloxii/paysplit/pull/4)
- [Backend financial workflows PR](https://github.com/belloxii/paysplit-api/pull/2)

Before final submission, complete sandbox round-trip tests, confirm both CI pipelines are green on the latest commits, deploy the frontend/API/database, record the public URLs, and capture the requested 3–5 minute demo.
