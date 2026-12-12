# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** helps users route incoming salary into available funds, savings wallets and beneficiary payouts using configurable fixed-amount and percentage rules.

> **Assessment status:** The main frontend and backend implementations include authentication, resumable onboarding, Dojah KYC, Flutterwave collections and payouts, permanent static salary collection-account provisioning, an auditable wallet ledger, salary-cycle rules, in-app notifications and an SMTP email processor. Provider credentials, merchant capabilities, deployed webhook round trips, screenshot acceptance and final deployment still require environment-specific verification. All assessment payment activity must remain in sandbox/test mode.

## Repositories

- **Main project and frontend:** [belloxii/paysplit](https://github.com/belloxii/paysplit)
- **Backend API:** [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api)
- **Original Figma implementation:** [belloxii/paysplit-figma](https://github.com/belloxii/paysplit-figma)

The written Talent Nation role brief and project requirements take priority over Figma where they conflict. Figma is the visual reference; its sample people, account numbers, balances, salary, beneficiaries and transactions are never treated as real customer data.

## Implemented workflows

- User registration, JWT-authenticated sign-in, email verification and password reset/change.
- Resumable onboarding, profile/payroll details and explicit Dojah KYC initiation.
- Dojah EasyOnboard identity/liveness sessions with signed, server-authoritative webhook decisions.
- Permanent static NGN salary collection-account provisioning through Flutterwave, plus temporary dynamic collection accounts.
- Flutterwave hosted checkout, server-side transaction verification and signed webhooks.
- Fixed-amount and percentage allocation rules, manual allocation and deposit-triggered salary-cycle allocation.
- Nigerian bank directory, account-name resolution and KYC-gated beneficiaries with encrypted account numbers.
- Available, Savings and Pending payouts wallet buckets backed by an auditable double-entry ledger.
- Wallet-backed bank payouts, idempotent transfer references, provider verification, failure refunds and reconciliation support.
- In-app notifications and configurable SMTP email delivery for account actions and enabled notification preferences.
- API-backed dashboard, analytics, onboarding, collection account, salary, wallet, beneficiary, allocation, transaction, notification and settings screens.
- Role-restricted administrator workspace with user eligibility, masked user detail, manual KYC decisions, sandbox-only salary test pay-ins, split-run breakdowns and payment reconciliation.
- Account data export is available from Settings and includes profile, verification status, salary account, wallets, beneficiaries, split rules, deposits and transfers. The export is audited and contains personal account numbers, so it should be stored securely.
- CSV wallet statements with caller-selected date ranges (up to 366 days), plus printable deposit receipts.

## Important safety boundaries

- A salary is funded by transfer into the user's PaySplit collection account. PaySplit does not debit an external salary bank account.
- Simulated deposits appear in history but never credit a wallet.
- Administrator salary test pay-ins require a Flutterwave test secret key, are stored separately from live customer salary receipts, and do not advance the customer salary schedule.
- A browser redirect or widget callback is not proof of payment or KYC approval.
- Flutterwave transactions are verified server-to-server before deposits are recorded.
- Dojah KYC is approved only after its signed webhook and returned verification checks pass.
- Payout funds are reserved before provider initiation. Ambiguous provider responses remain reserved for reconciliation; verified failed transfers are refunded through the ledger.
- Beneficiary account numbers are encrypted at rest with AES-256-GCM. Separate backend-only encryption and HMAC keys are required.
- BVN/NIN used for static account provisioning is collected with explicit consent, sent server-to-server and not persisted by PaySplit.
- Provider and SMTP secrets must never be committed or exposed through public frontend variables.
- Sandbox activity must be clearly labelled; no real money should move during the assessment.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript |
| Backend | Java 21, Spring Boot 3.5.7 |
| API security | Spring Security, JWT |
| Persistence | Spring Data JPA, Hibernate |
| Database | PostgreSQL 16 |
| Migrations | Flyway |
| Collections and payouts | Flutterwave v3 API |
| Identity verification | Dojah EasyOnboard |
| Email transport | Spring JavaMailSender over configurable SMTP |
| Frontend quality | ESLint, TypeScript, Next.js production build |
| Backend quality | Maven, JUnit 5, PostgreSQL-backed integration tests |
| CI | GitHub Actions |
| Packaging | Docker |

See [Architecture](docs/ARCHITECTURE.md), [Project Scope](docs/PROJECT_SCOPE.md), [Role Brief](docs/TALENT-NATION-ROLE-BRIEF.md), [Figma integration notes](docs/FIGMA-INTEGRATION.md), [screen acceptance checklist](docs/FIGMA-SCREEN-CHECKLIST.md), and the required [Tool-choice writeup](docs/TOOL-CHOICES.md).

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

Configure the backend environment variables in [Provider integrations](https://github.com/belloxii/paysplit-api/blob/main/docs/PROVIDER-INTEGRATIONS.md). Flutterwave and Dojah sandbox credentials, webhook subscriptions, SMTP relay credentials and separate beneficiary data-protection keys are required to exercise the complete provider flows.

## Assessment delivery

The required tool-choice writeup is maintained in [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md). Before final submission:

1. Configure sandbox credentials and SMTP secrets in the backend host's secret manager.
2. Apply and verify all Flyway migrations against the deployment database.
3. Complete Flutterwave and Dojah sandbox round-trip, duplicate, retry, failure and reconciliation tests.
4. Complete desktop/mobile Figma screenshot comparison and accessibility QA.
5. Deploy the frontend, API and database, then record the working public URLs.
6. Record the requested 3–5 minute demo video.

No live payment keys or real-money transfers should be used for this assessment.
