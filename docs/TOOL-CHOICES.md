# PaySplit tool-choice writeup

This writeup records the tools selected for the PaySplit assessment, why they fit the project, and the current implementation/deployment status. Code being implemented is distinguished from successful external-provider acceptance.

## Languages, frameworks and libraries

| Choice | Role | Why it was selected |
|---|---|---|
| TypeScript | Frontend language | Static typing helps keep frontend API contracts aligned with the Java backend. |
| React 19 | Frontend UI library | Reusable components for account, allocation and payment screens. |
| Next.js 15 App Router | Frontend framework | Routing, client/server component support, production builds and native Vercel deployment support. |
| Java 21 | Backend language/runtime | Long-term-support runtime with mature transaction and security tooling. |
| Spring Boot 3.5.7 | Backend framework | Dependency injection, REST controllers, configuration, validation and transaction management. |
| Spring Security | Authentication/authorisation | Protects user-scoped APIs and controls public provider webhook ingress. |
| Spring Data JPA / Hibernate | Persistence | Relational entity mapping and transaction-aware persistence. |
| PostgreSQL | Database | ACID transactions, constraints and durable financial/ledger records. |
| Flyway | Schema migrations | Versioned schema changes across local, CI and deployed environments. |
| Flutterwave v3 API | Collections and payouts | Hosted NGN checkout, collection accounts, bank resolution, transaction verification and bank transfers. |
| Dojah EasyOnboard | Identity verification | Hosted NIN/BVN and liveness workflow; signed webhook results are the authoritative decision source. |

## Development and quality tools

| Tool | Role | Why it was selected |
|---|---|---|
| Git and GitHub | Source control and review | Separate frontend and backend repositories, reviewable changes, commit history and CI. |
| pnpm workspaces | Frontend package management | Efficient dependency installation and workspace management. |
| Maven | Backend build | Reproducible Java dependency management, tests and packaging. |
| Docker | Local services and backend packaging | Repeatable local PostgreSQL setup and container build support. |
| JUnit 5 / Spring Boot Test | Backend verification | Tests for authentication, allocation, idempotency and financial workflow persistence. |
| GitHub Actions | Continuous integration | Runs frontend checks and backend Maven verification/build workflows. |

## Hosting and deployment platforms

| Platform | Actual use | Current status |
|---|---|---|
| Vercel | Hosts the Next.js frontend | Deployed at https://paysplit-finance.vercel.app/. |
| AWS EC2 (Ubuntu) | Hosts the Spring Boot API | Backend JAR runs as the `paysplit` systemd service and listens internally on port 8080. |
| Neon PostgreSQL | Managed relational database | Deployed backend connected successfully; Flyway validated 40 migrations and applied migrations 39 and 40. |
| Nginx | Intended public reverse proxy and TLS entry point | Installed on EC2; reverse-proxy configuration and public HTTPS endpoint still need to be completed and verified. |
| GitHub Actions | CI for both repositories | Workflow status should be checked on the current default branches before final acceptance. |

## Financial and security design decisions

- All NGN values are stored as integer minor units (kobo); percentage rules use basis points.
- The server creates provider transaction references. Browser redirects are never treated as proof of payment.
- Flutterwave webhook signatures are checked before the backend independently verifies provider transactions.
- Payment, deposit, allocation and wallet-ledger updates are protected by database transactions, unique references and idempotency keys.
- Simulated deposits are clearly labelled and never credit a wallet.
- Beneficiary account numbers are encrypted at rest using AES-256-GCM. A separate HMAC-SHA256 key is used for duplicate detection.
- KYC is gated by Dojah's signed server-to-server webhook. A widget callback or a Dojah `Completed` state alone cannot approve a user.
- Payouts reserve wallet funds before the provider request. Verified failed transfers are refunded with an idempotent ledger credit; ambiguous provider responses remain reserved for reconciliation.
- Provider secret keys, webhook secrets and beneficiary data-protection keys remain backend-only.
- The current sign-in flow uses verified email/password and bearer-token sessions. OTP as an alternative sign-in method and MFA are not currently implemented.

## Provider integration status

### Flutterwave

The backend/frontend contain implementation for hosted checkout, transaction verification, signed webhook intake, collection accounts, Nigerian bank directory/account resolution, beneficiaries and wallet-backed payouts.

External acceptance still depends on the merchant's sandbox capabilities, configured test credentials, webhook delivery and successful end-to-end tests. Static NGN salary-account capability must be confirmed for the merchant. Use test credentials only for the assessment; do not enable real-money movement.

### Dojah

The application contains the EasyOnboard widget flow, backend-created user-scoped sessions, raw-body HMAC-SHA256 webhook verification and server-side KYC decision checks.

External acceptance still requires a published sandbox widget, correct NIN/BVN and liveness configuration, a reachable HTTPS webhook endpoint and tests using the account's actual webhook signature format and payloads.

### Email

The backend contains an SMTP-based email delivery layer for account verification, password reset and supported opted-in notifications. Actual delivery depends on valid SMTP relay credentials, a verified sender and successful delivery tests. SMS delivery is not connected.

## Current deployment integration status

The Vercel frontend is live at https://paysplit-finance.vercel.app/. The backend application is running on AWS EC2 and has connected to Neon PostgreSQL. The deployed startup logs show successful Flyway validation and application of migrations 39 and 40 (schema version 40).

The remaining deployment work is to:

1. Complete and verify Nginx reverse proxying to the Spring Boot service on internal port 8080.
2. Configure a domain and valid TLS certificate for the API; a public HTTPS API URL has not yet been confirmed.
3. Set Vercel `NEXT_PUBLIC_API_BASE_URL` to the absolute HTTPS API base URL ending in `/api/v1`.
4. Set backend `CORS_ALLOWED_ORIGINS` to `https://paysplit-finance.vercel.app` and restart the service.
5. Verify the API health endpoint, CORS preflight, sign-in and authenticated frontend flows.
6. Verify Flutterwave and Dojah sandbox round trips and SMTP delivery using the actual provider accounts.

Do not use the raw EC2 IP over HTTP as the API base URL for the HTTPS Vercel application; browsers block insecure mixed-content requests. The API must be exposed through HTTPS before the frontend integration can be accepted.

## Remaining acceptance work

- Confirm the current frontend and backend CI checks are green.
- Complete provider sandbox tests for collections, KYC, payouts, webhook retries, duplicate events, failure handling and reconciliation.
- Verify email delivery through the configured SMTP relay.
- Complete public API HTTPS, CORS and frontend API-base-URL configuration.
- Run browser-level end-to-end tests against the deployed application and record the requested 3–5 minute demonstration.
- Review production hardening, compliance, provider terms, data retention, key rotation and operational support before enabling live funds.
