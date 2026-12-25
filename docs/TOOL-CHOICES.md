# PaySplit tool-choice writeup

**Assessment submission hub:** https://github.com/belloxii/paysplit  
**Backend repository:** https://github.com/belloxii/paysplit-api  
**Live web application:** https://paysplit-finance.vercel.app/  
**EC2 public IP:** `13.61.215.62`  
**API base URL:** `https://13.61.215.62/api/v1` (HTTPS behind Nginx; the value configured in Vercel as `NEXT_PUBLIC_API_BASE_URL`)  
**Status updated:** 25 December 2026

This document records the technology and platform choices actually used by PaySplit, why they were selected, and what is implemented and deployed, and the known limitations. It is intended to satisfy the assessment requirement to explain tools, sandboxes, platforms, languages and frameworks.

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
| Playwright | Browser testing tool choice | Chosen for browser-level checks. The main journey was checked manually on the deployed site; automated Playwright coverage is limited. |

## 4. Hosting, infrastructure and sandboxes

| Platform / service | Actual use | Current state |
|---|---|---|
| Vercel | Hosts Next.js frontend | Deployed at https://paysplit-finance.vercel.app/. |
| AWS EC2 (Ubuntu) | Hosts Spring Boot backend | Public IP `13.61.215.62`; Nginx terminates HTTPS and proxies to the `paysplit` systemd service; executable JAR at `/opt/paysplit/paysplit.jar`; application listens internally on port 8080. |
| Neon PostgreSQL | Managed database | Deployed backend connects successfully; Flyway schema version 41 applied. |
| Flutterwave Sandbox | Payment provider test environment | Checkout, collection accounts, bank resolution, beneficiaries and transfers are integrated and reported working in the deployed sandbox (see the demo videos). Sandbox limits are listed in section 6. |
| Dojah Sandbox / EasyOnboard | Identity provider test environment | Hosted widget, backend-created sessions and signed webhook decisions are integrated and reported working in the deployed sandbox (see the demo videos). |
| SMTP relay | Verification and transactional email | Application email transport is implemented; delivery depends on the configured relay credentials and verified sender. |
| GitHub Actions | CI | Workflows run in both repositories; the latest default-branch runs pass (frontend and backend `verify`). |

### Current deployment status

As of 25 December 2026:

- The Vercel frontend is deployed at the URL above and is configured with the HTTPS API base URL.
- The backend runs on EC2 as the `paysplit` systemd service behind Nginx, and connects to Neon PostgreSQL. Flyway reports schema version 41.
- The developer reports that public API connectivity (including browser CORS from the Vercel origin) has been fixed and that the main user journey was exercised successfully from the deployed frontend. The demo videos show this journey.
- The latest `main` branches of both repositories pass their GitHub Actions `verify` checks.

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
- User data export is implemented. Self-service account deletion is not part of the assessment requirements and is not implemented.
- All assessment payment activity must remain in provider sandbox/test mode. No real-money movement is intended.

## 6. Provider integration status and limitations

### Flutterwave

Implemented capabilities include hosted checkout, transaction verification, signed webhook handling, dynamic and permanent collection-account workflows, Nigerian bank directory/account resolution, beneficiary registration and wallet-backed transfers, all in sandbox/test mode.

Known sandbox limits: Flutterwave's test mode can return the same sample collection account (Mock Bank) for different users, so separate users do not receive distinct account numbers in the sandbox; this is a provider limitation, not a PaySplit rule. Re-registering an existing beneficiary returns Flutterwave's explicit duplicate response, which PaySplit does not treat as success unless the provider beneficiary can be validated and linked to the local record.

### Dojah

The application uses the hosted EasyOnboard flow, backend-created sessions, raw-body HMAC-SHA256 webhook verification and server-side decision checks. Approval requires the signed webhook and matching identity checks; a browser callback alone never approves a user. An administrator can review sessions that need manual review and can revoke an approval, with an audit record.

### Email

Email verification and password-reset flows use configurable SMTP delivery, with in-app notifications for key events. SMS is not connected.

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

## 8. Known limitations

These are not yet built, and are listed here so they are not mistaken for finished features:

1. The automatic split is triggered when a verified deposit arrives; the pay-cycle schedule currently creates payday reminders rather than starting a split by itself.
2. Printable receipts exist for deposits; a separate receipt page for each outgoing transfer is not yet implemented.
3. There is no monthly summary email, tiered transaction limits, or external error monitoring such as Sentry.
4. Payment and identity providers are used directly rather than behind separate provider interfaces.
5. Automated frontend test coverage is small; the backend has a PostgreSQL-backed integration test suite.
6. Sandbox only: security, privacy, provider terms, monitoring, key rotation and support procedures would need review before any production-money use.

## 9. Assessment submission

Submitted repositories:

- **Frontend / project hub:** https://github.com/belloxii/paysplit
- **Backend API:** https://github.com/belloxii/paysplit-api

The frontend repository is the main entry point. It links to the backend API repository and contains the project scope, architecture, setup and this tool-choice explanation. The deployed frontend is available at https://paysplit-finance.vercel.app/. Two walkthrough videos (user and admin) are linked from the repository README and included in the submission folder.

All third-party payment and identity checks for assessment demonstration must use sandbox/test credentials.