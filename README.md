# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** is a salary-allocation application that helps users route incoming salary into available funds, savings wallets and beneficiary payouts using configurable fixed-amount and percentage rules.

## Live application

**Frontend:** https://paysplit-finance.vercel.app/

The frontend is deployed on Vercel. The Spring Boot backend runs on AWS EC2 (Ubuntu) as the `paysplit` systemd service, listening on port 8080, and connects to Neon PostgreSQL. On 15 December 2026, the deployed backend returned HTTP 200 from `/actuator/health`; Flyway validated all 41 migrations and reported schema version 41 up to date.

**Deployment status:** The application process and database connection are healthy from the EC2 host. The recorded EC2 public IP is `13.61.215.62`. The intended API base URL is `https://13.61.215.62/api/v1`; treat this as the configured/expected endpoint, not a verified healthy public endpoint: a previous browser preflight from the Vercel origin failed CORS. Verify HTTPS certificate validity, CORS preflight, registration/sign-in and authenticated workflows before treating the public integration as operational. Do not use plain HTTP from the HTTPS frontend.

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
| Deployment | Vercel frontend, AWS EC2 Ubuntu backend (systemd/JAR), Neon PostgreSQL; public browser/API integration verification pending |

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

The deployed backend service is managed by systemd on EC2 and listens on port 8080. Its local health check has returned HTTP 200. The remaining deployment acceptance work is to:

1. Confirm Vercel `NEXT_PUBLIC_API_BASE_URL` is set to `https://13.61.215.62/api/v1` or to the final verified HTTPS API hostname, including `/api/v1`.
2. Confirm backend `CORS_ALLOWED_ORIGINS` includes exactly `https://paysplit-finance.vercel.app` (preserving any required development origins).
3. Restart the systemd service after backend environment changes and redeploy the frontend after Vercel environment changes.
4. From the live Vercel site, verify OPTIONS preflight, registration, email verification, sign-in, dashboard loading and the main authenticated workflows.
5. Check the public API health/readiness endpoint over HTTPS.

A previous live-browser request failed CORS preflight, so a healthy localhost health check alone does not prove the browser integration works. Do not use plain HTTP from the HTTPS frontend.

## Assessment delivery

The required tool-choice writeup is maintained in [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md). Before final acceptance:

1. Verify the live Vercel-to-EC2 API HTTPS/CORS path and complete registration, verification, sign-in and authenticated dashboard checks.
2. Configure and verify Flutterwave and Dojah sandbox credentials, webhook subscriptions and SMTP delivery.
3. Complete provider round-trip, duplicate, retry, failure and reconciliation tests; provider code being present is not proof of every sandbox path.
4. Verify the deployed Flyway schema (currently version 41) and run current frontend/backend CI checks.
5. Complete and test account deletion before describing it as available; the current implemented Settings capability is personal-data export, not self-service account deletion.
6. Record the requested 3–5 minute demo video.

No live payment keys or real-money transfers should be used for this assessment.
