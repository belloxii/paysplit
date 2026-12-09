# PaySplit tool-choice writeup

This writeup records the tools actually selected and implemented for the assessment, why they fit the project, and what remains dependent on external credentials or deployment. It distinguishes code implementation from a successful live sandbox round trip.

## Languages, frameworks and libraries

| Choice | Role | Why it was selected |
|---|---|---|
| TypeScript | Frontend language | Static typing helps keep the frontend API contracts aligned with the Java backend. |
| React 19 | Frontend UI library | Reusable components and interactive account, allocation and payment screens. |
| Next.js 15 App Router | Frontend framework | Routing, client/server component support, production builds and a straightforward Vercel deployment path. |
| Figma export | Visual source of truth | The original `belloxii/paysplit-figma` repository provides the requested visual design. Its mock API and demo auth are not used as production data/authentication. |
| Java 21 | Backend language/runtime | LTS runtime with a mature ecosystem and strong transaction/security tooling. |
| Spring Boot 3.5.7 | Backend framework | Dependency injection, REST controllers, configuration, validation and transaction management. |
| Spring Security | Authentication/authorisation | Protects user-scoped APIs and permits only the signed provider webhook ingress routes. |
| Spring Data JPA / Hibernate | Persistence | Relational entity mapping, transaction-aware updates and optimistic locking for wallet balances. |
| PostgreSQL 16 | Database | ACID transactions, uniqueness constraints and durable financial/ledger records. |
| Flyway | Schema migrations | Versioned, repeatable schema changes across local, CI and deployment environments. |
| Flutterwave v3 API | Collections and payouts | Hosted NGN checkout, dynamic NGN virtual accounts, bank account resolution, beneficiaries, transaction verification and bank transfers. |
| Dojah EasyOnboard | Identity verification | Hosted NIN/BVN and liveness workflow; signed webhook results are the authoritative decision source. |

## Development and quality tools

| Tool | Role | Why it was selected |
|---|---|---|
| Git and GitHub | Source control and review | Public source repositories, branch protection through reviewable PRs, commit history and CI. |
| pnpm workspaces | Frontend package management | Efficient dependency installation and workspace management. |
| Maven | Backend build | Reproducible Java dependency management, tests and packaging. |
| Docker | Backend packaging | Repeatable container image for deployment. |
| JUnit 5 / Spring Boot Test | Backend verification | PostgreSQL-backed API tests for auth, allocation, idempotency and financial workflow persistence. |
| GitHub Actions | Continuous integration | Runs frontend lint/typecheck/build and backend Maven verification plus Docker image build. |

## Financial and security design decisions

- All NGN values are stored as integer minor units (kobo); percentage rules use basis points.
- The server creates provider transaction references. Browser redirects are never treated as proof of payment.
- Flutterwave webhook signatures are checked before the backend independently verifies the provider transaction.
- Payment, deposit, allocation and wallet-ledger updates share a database transaction. Provider retries are protected by unique transaction references and idempotency keys.
- Verified deposits credit the user's Available wallet. Allocation rules move funds into separate savings buckets using double-sided ledger entries.
- Simulated deposits are clearly labelled and never credit a wallet.
- Bank account numbers are encrypted at rest using AES-256-GCM. A separate HMAC-SHA256 key is used for duplicate detection. Account numbers are masked in API responses.
- KYC is gated by Dojah's signed server-to-server webhook. A widget callback or a Dojah `Completed` state alone cannot approve a user; the top-level result and individual verification steps must pass.
- Payouts reserve wallet funds before the provider request. A signed transfer webhook is independently verified with Flutterwave. Failed transfers are refunded with an idempotent ledger credit; ambiguous provider responses remain reserved for reconciliation.
- Provider secret keys and webhook secrets remain backend-only. Frontend configuration contains only public Dojah widget values and the API base URL.
- The browser currently uses the existing bearer-token session adapter. A production hardening step is migration to secure HttpOnly cookies/BFF sessions, strict CSP, refresh-token rotation and additional session controls.

## Provider integration status

### Flutterwave

Implemented in the backend and frontend:

- Hosted checkout creation and authenticated transaction verification.
- Signed `verif-hash` webhook ingress with provider-side verification.
- Dynamic NGN virtual accounts for whole-naira deposits; the account is temporary and expires after the provider's default one-hour period.
- Verified deposit recording and wallet ledger posting.
- Nigerian bank directory, account-name resolution and beneficiary creation.
- Encrypted beneficiary account-number storage.
- Wallet-backed payout initiation, idempotent references, transfer status verification and failed-transfer refunds.

Configuration required on the backend:

- `FLW_BASE_URL` (sandbox base URL for test mode)
- `FLW_SECRET_KEY`
- `FLW_WEBHOOK_SECRET_HASH`
- `FLW_REDIRECT_URL`

Flutterwave's v3 API is used for this implementation. Test mode must be used until the entire collection and payout lifecycle has passed sandbox round-trip testing. No live credentials belong in source control or frontend variables.

### Dojah

Implemented:

- Dojah EasyOnboard widget screen and backend-created user-scoped session references.
- Server-side HMAC-SHA256 verification of the raw request body in `x-dojah-signature`.
- KYC decision logic that checks the top-level result and each returned step; incomplete, failed and review states remain distinct.
- No raw NIN/BVN payload is persisted in PaySplit's KYC session table.

Configuration required:

- `DOJAH_WIDGET_ID`
- `DOJAH_APP_ID`
- `DOJAH_PUBLIC_KEY`
- `DOJAH_WEBHOOK_SECRET` (the per-subscription secret from Developers → Webhooks, not the API secret)

The published Dojah Sandbox EasyOnboard flow must be configured with the NIN/BVN and liveness checks required by the role brief, and its `kyc_widget` webhook must point to `/api/v1/webhooks/dojah/kyc`.

### Beneficiary data protection

Generate two separate base64-encoded 32-byte values and configure them only on the backend:

- `BENEFICIARY_DATA_ENCRYPTION_KEY`
- `BENEFICIARY_DATA_HASH_KEY`

For example, generate each independently with `openssl rand -base64 32`. Keep secure backups and a key-rotation plan; loss of the encryption key means encrypted account numbers cannot be recovered.

## Deployment platforms selected (not yet deployed)

| Platform | Intended use | Reason | Free-tier limitation |
|---|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Next.js frontend | Native Next.js deployments and HTTPS | Hobby is intended for personal/non-commercial use. |
| [Render](https://render.com/docs) | Spring Boot API | Docker deployment with environment-variable configuration | Free instances may spin down and have limited memory. |
| [Neon](https://neon.com/docs/introduction/plans) | Managed PostgreSQL | Managed PostgreSQL with a free assessment-sized tier | Free compute/storage quotas and scale-to-zero behaviour. |

The actual public deployments and provider sandbox credentials are not configured in this branch. Email/SMS notification delivery is not connected; the current notification channel is in-app only. Before deployment, configure:
1. Neon database connection values.
2. Render backend secrets and the exact Vercel origin in `CORS_ALLOWED_ORIGINS`.
3. Vercel `NEXT_PUBLIC_API_BASE_URL` with the deployed API origin plus `/api/v1`.
4. Flutterwave sandbox keys, webhook hash and redirect URL.
5. Dojah sandbox widget values and the KYC webhook subscription.
6. Separate beneficiary encryption/hash keys.

## Remaining work before final submission

- Confirm the latest frontend lint/typecheck/build and backend Maven/Docker CI runs are green.
- Configure Flutterwave and Dojah sandbox credentials and complete end-to-end round-trip tests.
- Test webhook retries, delayed/pending payments, failed transfers, duplicate idempotency keys, insufficient wallet funds and reconciliation.
- Deploy frontend, backend and database; record the real public URLs.
- Add browser-level end-to-end tests and capture the requested 3–5 minute demonstration.
- Review production hardening, compliance, provider terms, data retention, key rotation and operational support before enabling live funds.
