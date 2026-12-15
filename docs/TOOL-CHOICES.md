# PaySplit tool-choice writeup

**Assessment submission hub:** https://github.com/belloxii/paysplit  
**Backend repository:** https://github.com/belloxii/paysplit-api  
**Live web application:** https://paysplit-finance.vercel.app/  
**EC2 public IP:** `13.61.215.62`  
**Intended API base URL:** `https://13.61.215.62/api/v1` (public HTTPS/CORS not yet confirmed end-to-end)  
**Status updated:** 15 December 2026

This document records the technology and platform choices actually used by PaySplit, why they were selected, and the distinction between implemented code, deployed infrastructure and integrations that still need end-to-end acceptance. It is intended to satisfy the assessment requirement to explain tools, sandboxes, platforms, languages and frameworks.

## 1. Architecture and repository structure

PaySplit is a web-first salary allocation and wallet application built as a separate frontend and backend, integrated through a versioned REST API.

- **Frontend/project hub:** `belloxii/paysplit` — Next.js application, product documentation and assessment submission entry point.
- **Backend API:** `belloxii/paysplit-api` — Java/Spring Boot REST API, financial domain services, database migrations, provider adapters and API documentation.
- **Architecture:** modular monolith on the backend, with a separately deployed frontend. PostgreSQL is the system of record for user, payment, allocation and ledger data.

The two-repository arrangement keeps frontend and backend responsibilities clear while the main frontend repository provides one GitHub URL for assessment submission.

## 2. Languages, frameworks and core libraries

| Tool | Actual role | Reason for selection |
|---|---|---|
| TypeScript | Frontend language | Static typing reduces UI/API contract errors and improves maintainability. |
| React 19 | UI library | Component model suits the account, dashboard, rules and transaction interfaces. |
| Next.js 15 App Router | Frontend framework | Routing, production builds and straightforward Vercel deployment. |
| Java 21 | Backend language/runtime | Mature ecosystem and strong support for transactional, security-sensitive services. |
| Spring Boot 3.5.7 | Backend framework | Dependency injection, REST APIs, validation, configuration and transaction management. |
| Spring Security + JWT | Authentication and authorization | Verified-account sign-in, bearer-token sessions and role-restricted administrator routes. |
| Spring Data JPA + Hibernate | Persistence | Relational mapping and transaction-aware database access. |
| PostgreSQL | Primary database | ACID transactions, constraints and durable financial records. |
| Flyway | Database migrations | Repeatable, version-controlled schema evolution across local, CI and deployed environments. |
| Flutterwave v3 | NGN collections, account resolution and payouts | Provides hosted checkout, virtual collection accounts, Nigerian bank lookup/resolution and transfer APIs in test mode. |
| Dojah EasyOnboard | Nigerian identity verification | Hosted identity/liveness workflow with signed server-to-server webhook decisions. |
| JavaMailSender / SMTP | Transactional email | Uses a configurable SMTP relay for verification, password reset and supported notifications. |

## 3. Development, testing and delivery tools

| Tool | Actual role | Reason for selection / status |
|---|---|---|
| Git + GitHub | Source control and collaboration | Separate repositories, reviewable pull requests and traceable changes. |
| pnpm workspaces | Frontend package management | Manages the frontend workspace and shared packages. |
| Maven | Backend build and dependency management | Reproducible Java builds, tests and executable JAR packaging. |
| Docker Compose | Local development services | Provides a repeatable local PostgreSQL environment. |
| JUnit 5 + Spring Boot Test | Backend tests | Exercises API/domain behaviour and PostgreSQL-backed integration paths. |
| ESLint + TypeScript + Next.js build | Frontend checks | Static analysis, type validation and production compilation. |
| GitHub Actions | Continuous integration | Runs repository workflows for frontend and backend changes. |
| Playwright | Browser testing tool choice | Suitable for end-to-end browser verification; do not claim full deployed E2E acceptance until the relevant tests have run successfully. |

## 4. Hosting, infrastructure and sandboxes

| Platform / service | Actual use | Current state |
|---|---|---|
| Vercel | Hosts Next.js frontend | Deployed at https://paysplit-finance.vercel.app/. |
| AWS EC2 (Ubuntu) | Hosts Spring Boot backend | Public IP `13.61.215.62`; running as systemd service `paysplit`; executable JAR deployed at `/opt/paysplit/paysplit.jar`; application listens internally on port 8080. |
| Neon PostgreSQL | Managed database | Deployed backend connects successfully. |
| Flutterwave Sandbox | Payment provider test environment | Backend integration exists for checkout, collection accounts, bank resolution, beneficiaries and transfers. Account-specific end-to-end acceptance remains required. |
| Dojah Sandbox / EasyOnboard | Identity provider test environment | Widget/session/webhook integration exists. Published widget, credentials and signed webhook round-trip must be verified in the configured account. |
| SMTP relay | Verification and transactional email | Application email transport is implemented; actual delivery depends on valid relay credentials and sender configuration. |
| GitHub Actions | CI | Workflows are configured in both repositories; check the latest default-branch runs for current pass/fail status. |

### Current deployment evidence

As of 15 December 2026:

- The Vercel frontend is deployed at the URL above.
- The backend runs on EC2 under systemd as the `paysplit` service.
- The local EC2 health check returned HTTP 200 and `{"status":"UP","groups":["liveness","readiness"]}`.
- The backend connected to Neon PostgreSQL.
- Flyway validated 41 migrations and reported schema version 41 up to date.
- Intended frontend API base URL: `https://13.61.215.62/api/v1`. The API's versioned routes are appended to this base (for example, `/auth/register`).
- The live Vercel-to-API browser path previously returned a CORS preflight error. Therefore, public HTTPS reachability, certificate validity and the complete deployed sign-in/dashboard journey must still be verified; local service health is not sufficient proof.

Deployment uses an executable Spring Boot JAR built with Maven, copied to `/opt/paysplit/paysplit.jar`, and restarted through systemd. A source-code `git pull` alone does not deploy a new backend version.

## 5. Financial correctness and security decisions

- Monetary amounts are represented as integer minor units (kobo), not floating-point values.
- Allocation percentages use basis points; rules support fixed-amount and percentage allocations with validation and deterministic processing.
- The backend maintains wallet and financial movements through an auditable double-entry ledger.
- Flutterwave transactions are verified server-to-server; browser redirects and widget callbacks are not treated as proof of payment.
- Webhook signatures are validated, and idempotency protects payment, allocation and transfer operations against duplicate processing.
- Simulated deposits are labelled and do not credit wallets.
- Payout funds are reserved before provider initiation. Ambiguous outcomes remain reserved for reconciliation; verified failures are refunded through an idempotent ledger entry.
- Beneficiary account numbers are encrypted at rest using AES-256-GCM, with a separate HMAC key for duplicate detection. These keys remain backend-only.
- Dojah KYC approval is based on signed webhook validation and server-side verification checks, not a browser callback alone.
- Administrator routes require the ADMIN role. Public registration does not grant administrator privileges.
- User data export is implemented. Self-service account deletion is not yet confirmed as implemented and must not be presented as an available feature.
- All assessment payment activity must remain in provider sandbox/test mode. No real-money movement is intended.

## 6. Provider integration status and limitations

### Flutterwave

Implemented backend/frontend capabilities include hosted checkout, transaction verification, signed webhook handling, dynamic and permanent collection-account workflows, Nigerian bank directory/account resolution, beneficiary registration and wallet-backed transfers.

A real sandbox attempt has successfully registered a beneficiary on one account. Another attempt returned Flutterwave's explicit duplicate-beneficiary response ("Beneficiary already added to your account"). This confirms the provider is being reached, but duplicate reconciliation and broader end-to-end test coverage remain work items. Do not treat every duplicate response as success without validating the provider beneficiary identity and persisting the corresponding local record.

The merchant's static-account and transfer capabilities, webhook delivery, duplicate/retry behaviour, failure/refund and reconciliation paths must be tested with the actual sandbox account.

### Dojah

The application contains the hosted EasyOnboard flow, backend-created sessions, raw-body HMAC-SHA256 webhook verification and server-side decision checks. The configured sandbox widget, identity/liveness steps, webhook subscription and end-to-end signed event must be verified with the actual Dojah account.

### Email

Email verification and password-reset flows use configurable SMTP delivery. Actual delivery is dependent on a working SMTP relay, verified sender and successful inbox testing. SMS is not connected.

## 7. Implemented product scope

The current repositories include:

- Registration, email verification, sign-in, password reset/change and JWT-protected sessions.
- Onboarding, profile/payroll information and Dojah KYC session flow.
- Flutterwave hosted checkout, transaction verification and webhook processing.
- Temporary dynamic and reusable static NGN collection-account workflows.
- Fixed and percentage allocation rules, previews, manual allocation and salary-cycle processing.
- Nigerian bank directory, account resolution and saved beneficiaries.
- Available, Savings and Pending payouts wallet buckets with ledger-backed movements.
- Wallet-backed bank transfers, idempotency, provider status verification and failure refund/reconciliation handling.
- In-app notifications and configurable SMTP email delivery.
- Dashboard, analytics, transactions, salary, wallets, beneficiaries, rules, notifications and settings.
- Role-restricted admin workspace for platform overview, user inspection, KYC review and sandbox salary pay-ins.
- Personal-data export, CSV wallet statements and PDF statements/receipts.

Recent delivery updates include dashboard summary API integration, email verification form improvements, admin user inspection controls and a responsive admin mobile navigation/text-wrapping fix merged into the frontend `main` branch (PR #57).

## 8. Remaining acceptance work

1. Verify the Vercel frontend's HTTPS API base URL and backend CORS preflight from a real browser; complete registration, email verification, sign-in and authenticated dashboard checks.
2. Run and record the latest frontend and backend GitHub Actions checks.
3. Complete Flutterwave sandbox tests for collections, static/dynamic account capability, beneficiary duplicate reconciliation, transfers, webhook retries, failure/refund and reconciliation.
4. Complete Dojah sandbox widget and signed webhook round-trip tests.
5. Verify SMTP delivery for registration verification, password reset and opted-in notifications.
6. Implement and test self-service account deletion with appropriate treatment of financial records and required retention before claiming it is available.
7. Complete browser-level responsive testing and record the requested 3–5 minute demonstration.
8. Review security, privacy, provider terms, operational monitoring, key rotation and support procedures before any production-money use.

## 9. Assessment submission

Submit the frontend/project hub as the single GitHub link:

**https://github.com/belloxii/paysplit**

The repository links to the backend API repository and contains the project scope, architecture, setup and this tool-choice explanation. The deployed frontend is available at https://paysplit-finance.vercel.app/.

All third-party payment and identity checks for assessment demonstration must use sandbox/test credentials.