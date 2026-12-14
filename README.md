# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** is a salary-allocation application that helps users route incoming salary into available funds, savings wallets and beneficiary payouts using configurable fixed-amount and percentage rules.

## Live application

**Frontend:** https://paysplit-finance.vercel.app/

The frontend is deployed on Vercel. The Spring Boot backend is running on AWS EC2 and has connected successfully to the Neon PostgreSQL database. Flyway validated the existing migrations and applied migrations 39 and 40 during deployment.

**Deployment limitation:** The backend's public HTTPS API endpoint and final Vercel-to-API connection are not yet confirmed. The live frontend currently needs the correct absolute API base URL and matching backend CORS configuration before sign-in and other API-backed flows can be considered operational. Do not use the EC2 IP as an HTTP API URL from the HTTPS frontend.

## Repositories

- **Main project and frontend:** https://github.com/belloxii/paysplit
- **Backend API:** https://github.com/belloxii/paysplit-api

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
- Account data export from Settings, including profile, verification status, salary account, wallets, beneficiaries, split rules, deposits and transfers. The export is audited and contains personal account numbers, so it should be stored securely.
- CSV wallet statements with caller-selected date ranges (up to 366 days), plus printable deposit receipts.

Provider code being present does not by itself confirm that the external sandbox account, webhook subscription or merchant capability has passed an end-to-end test. Verify Flutterwave and Dojah sandbox flows using the configured accounts before treating those integrations as operationally accepted. All assessment payment activity must remain in sandbox/test mode.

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
| Database | PostgreSQL (Neon-hosted deployment; PostgreSQL 18.7 reported by the deployed database) |
| Migrations | Flyway |
| Collections and payouts | Flutterwave v3 API |
| Identity verification | Dojah EasyOnboard |
| Email transport | Spring JavaMailSender over configurable SMTP |
| Frontend quality | ESLint, TypeScript, Next.js production build |
| Backend quality | Maven, JUnit 5, PostgreSQL-backed integration tests |
| CI | GitHub Actions |
| Deployment | Vercel frontend, AWS EC2 Ubuntu backend, Neon PostgreSQL; Nginx HTTPS reverse proxy pending |

See [Architecture](docs/ARCHITECTURE.md), [Project Scope](docs/PROJECT_SCOPE.md), [Role Brief](docs/TALENT-NATION-ROLE-BRIEF.md), and the required [Tool-choice writeup](docs/TOOL-CHOICES.md). Backend API and provider setup details are maintained in the [API repository](https://github.com/belloxii/paysplit-api).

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

Set `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` to the backend's absolute API base URL, including `/api/v1`. The local default is `http://localhost:8080/api/v1`.

**Backend** — from the separate API repository:

```bash
docker compose up -d postgres
cp .env.example .env
mvn spring-boot:run
```

Configure backend variables using the [provider integration guide](https://github.com/belloxii/paysplit-api/blob/main/docs/PROVIDER-INTEGRATIONS.md). Flutterwave and Dojah sandbox credentials, webhook subscriptions, SMTP relay credentials and separate beneficiary data-protection keys are required to exercise the complete provider flows.

## Deployment configuration

For the deployed frontend and backend to communicate:

1. Complete the Nginx reverse-proxy configuration on EC2 and publish the backend through a domain with a valid TLS certificate.
2. Set Vercel's `NEXT_PUBLIC_API_BASE_URL` to the absolute HTTPS API base URL ending in `/api/v1`.
3. Set backend `CORS_ALLOWED_ORIGINS` to the exact frontend origin: `https://paysplit-finance.vercel.app`.
4. Restart the backend after changing its environment file and redeploy the frontend after changing its Vercel environment variable.
5. Verify the API health endpoint, browser preflight/CORS response, sign-in and the main authenticated workflows.

Do not use a relative URL, a bare IP address without a scheme, or an HTTP API endpoint from the HTTPS frontend.

## Assessment delivery

The required tool-choice writeup is maintained in [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md). Before final acceptance:

1. Confirm the frontend's API base URL and backend CORS origin are correct.
2. Verify the public HTTPS API endpoint and health/readiness response.
3. Configure sandbox credentials and SMTP secrets in the backend host.
4. Complete Flutterwave and Dojah sandbox round-trip, duplicate, retry, failure and reconciliation tests.
5. Verify the deployed Flyway schema and run the relevant backend/frontend checks.
6. Record the requested 3–5 minute demo video.

No live payment keys or real-money transfers should be used for this assessment.
