# PaySplit

[![Frontend CI](https://github.com/belloxii/paysplit/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit/actions/workflows/ci.yml) [![Backend CI](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml/badge.svg)](https://github.com/belloxii/paysplit-api/actions/workflows/ci.yml)

**PaySplit** is a salary-allocation application that helps users route incoming salary into available funds, savings wallets and beneficiary payouts using configurable fixed-amount and percentage rules.

## Live application

**Frontend:** https://paysplit-finance.vercel.app/

The frontend is deployed on Vercel. The Spring Boot backend runs on AWS EC2 (Ubuntu) as the `paysplit` systemd service, listening on port 8080, and connects to Neon PostgreSQL.

**Deployment status:** Public API connectivity has been fixed and tested, and the live application journey has been exercised successfully from the deployed frontend. The backend is served over HTTPS and the frontend is configured to use the deployed API. The deployment uses AWS EC2 and Neon PostgreSQL.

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

**Provider integration status:** Flutterwave and Dojah integrations have been exercised and are reported operational in the current assessment environment. Continue to use sandbox/test credentials and test payment activity for assessment demonstrations; provider availability and enabled capabilities remain dependent on the configured merchant accounts and webhook subscriptions.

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
| Deployment | Vercel frontend, AWS EC2 Ubuntu backend (systemd/JAR), Neon PostgreSQL; live frontend/API connectivity tested |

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

The deployed backend service is managed by systemd on AWS EC2 and listens on port 8080 behind its HTTPS API endpoint. The frontend is hosted on Vercel and uses the deployed API. Public API connectivity and the main live user journey have been tested successfully.

For future deployment changes, keep the frontend API base URL pointed at the verified HTTPS API endpoint (including `/api/v1`) and ensure backend `CORS_ALLOWED_ORIGINS` includes the production frontend origin, `https://paysplit-finance.vercel.app`. Never expose provider secrets or use plain HTTP from the HTTPS frontend.

## Assessment delivery

The project README and the required [tool-choice writeup](docs/TOOL-CHOICES.md) are available in this repository. The live application, public API connectivity, main user journey and provider integrations are reported working. Separate walkthrough videos are provided below.

### Demo walkthroughs

1. **User walkthrough:** [Watch the PaySplit user demo](https://drive.google.com/file/d/1DVoKMY3Qvs-n9jsx7mmmOrmPrVqL4_R_/view?usp=drive_link)
2. **Admin walkthrough:** [Watch the PaySplit admin demo](https://drive.google.com/file/d/1bitMU9DZUTJP26QikB4QzvV-3oYIg_NW/view?usp=drive_link)

Ensure both Google Drive videos are shared so reviewers with the links can view them without requesting access.

### Remaining work

- **Figma visual QA — in progress:** Compare the deployed landing page and authenticated user/admin screens against the approved Figma references. Record and resolve any remaining visual, responsive, accessibility or interaction discrepancies, then add the final QA report.
- **Self-service account deletion — not implemented:** Settings currently supports personal-data export, not account deletion. Do not present account deletion as an available feature; implement and test it only if it is required for the product scope.

The deployed API, main user journey and provider integrations are reported working. No outstanding core deployment or provider-connectivity issue is currently being claimed. Assessment walkthroughs should continue to use sandbox/test activity only; no real-money transfers are required.
