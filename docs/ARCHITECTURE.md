# PaySplit architecture

## Architecture decision

PaySplit uses two independently maintained repositories and separately deployed applications:

- A Next.js 15 / React 19 / TypeScript frontend in `belloxii/paysplit`.
- A Java 21 / Spring Boot 3.5.7 REST API in `belloxii/paysplit-api`.

The frontend communicates with the backend through the versioned `/api/v1` JSON API. PostgreSQL is the system of record, and Flyway manages schema changes.

## System overview

```text
Browser
  |
  | HTTPS
  v
Vercel-hosted Next.js frontend
  |
  | HTTPS / JSON REST (public origin and CORS acceptance must be verified)
  v
AWS EC2 ingress / Spring Boot API
  |
  | localhost:8080
  v
Spring Boot API
  |-- Spring Security: authentication and authorisation
  |-- Identity/KYC: Dojah sessions and signed webhook decisions
  |-- Collections and payouts: Flutterwave integration
  |-- Allocation domain: rules, previews and execution orchestration
  |-- Wallet and ledger domain: balanced postings and audit history
  |-- Salary-cycle and notification services
  |
  v
Neon-hosted PostgreSQL
  |
  +-- Flyway-managed schema migrations
```

## Repository boundaries

### Frontend: `belloxii/paysplit`

- Next.js App Router and React UI.
- TypeScript view models and API client.
- Forms, validation feedback, allocation preview and activity screens.
- Public project README and product/architecture/tool-choice documentation.

### Backend: `belloxii/paysplit-api`

- Java 21 and Spring Boot.
- REST controllers, application services and domain logic.
- Spring Security authentication and resource-level authorisation.
- Spring Data JPA / Hibernate persistence.
- PostgreSQL and Flyway migrations.
- JUnit 5 and PostgreSQL-backed integration tests.
- Flutterwave collections/payouts and Dojah identity-verification adapters.

## Core domain concepts

- **User:** owns a private PaySplit workspace.
- **AllocationRule:** fixed-amount or percentage rule, priority, enabled state and selected wallet/beneficiary destination.
- **Deposit:** an incoming income event with currency, amount, source, provider reference and processing status.
- **AllocationRun:** one processing attempt for a verified deposit or permitted manual allocation, protected by idempotency.
- **AllocationEntry:** the amount assigned to a destination during an allocation run.
- **Wallet:** Available, Savings and Pending payouts balances represented by ledger accounts.
- **Transfer:** a provider-backed payout with a persisted status and reconciliation reference.
- **AuditEvent:** append-only record of important actions and state transitions.

Amounts are represented as integer minor units. For NGN, ₦1,000.00 is stored as 100000 kobo. Percentage rules use basis points.

## Financial and security invariants

1. A deposit amount must be positive and represented in integer minor units.
2. Fixed allocations cannot be negative; percentage allocations must be greater than zero and no greater than 100%.
3. Allocation ordering is deterministic and the total allocation cannot exceed the available amount.
4. Unallocated funds remain available and are not silently discarded.
5. Every ledger movement is represented by balanced debit and credit entries.
6. Allocation, deposit and ledger writes are transactional and protected against duplicate provider references and idempotency keys.
7. A repeated idempotency key with a different payload must be rejected.
8. A user can only access their own rules, wallets, beneficiaries, deposits and transfer records.
9. KYC approval is based on signed, server-verified provider evidence; browser widget callbacks are not authoritative.
10. Payout funds are reserved before provider initiation. Ambiguous outcomes remain reserved for reconciliation; verified failures are refunded idempotently.
11. Provider secrets, webhook secrets and beneficiary encryption keys remain on the backend.

## Processing lifecycle

A provider-backed collection is accepted only after server-side verification. The backend then records the deposit, posts the corresponding wallet ledger entries, executes eligible allocation rules and queues any beneficiary payouts. Payout completion or failure is resolved through verified provider status and webhook events.

Simulated deposits are labelled and retained for demonstration/history only. They never credit a wallet or initiate a real payout.

## API conventions

- Prefix application endpoints with `/api/v1`.
- Use JSON request and response bodies.
- Validate input at API boundaries and enforce financial invariants in domain services.
- Derive the user identity from the authenticated security context; never trust a browser-supplied user ID.
- Require idempotency keys for money-moving operations where specified.
- Verify provider webhooks using their configured signatures/secrets and independently verify provider transactions where supported.
- Keep provider secrets on the server and out of the frontend repository.

## Current deployment

- **Frontend:** https://paysplit-finance.vercel.app/ (Vercel).
- **Backend:** Spring Boot service installed and running under systemd on AWS EC2, public IP `13.61.215.62`, listening internally on port 8080.
- **Intended API base URL:** `https://13.61.215.62/api/v1`. Treat this as the intended public endpoint; HTTPS certificate validity and browser CORS connectivity still need end-to-end verification.
- **Database:** Neon PostgreSQL. On 15 December 2026 the deployed service connected successfully; Flyway validated 41 migrations and reported schema version 41 up to date.
- **Runtime:** The executable JAR is deployed at `/opt/paysplit/paysplit.jar` and managed by the `paysplit` systemd service. The application listens on port 8080.
- **Health:** The EC2-local `/actuator/health` endpoint returned HTTP 200 with status `UP`.
- **Frontend/API integration:** The Vercel frontend is deployed, but a previous browser preflight request failed CORS. Re-test the exact HTTPS API origin, CORS allowlist, registration, sign-in and authenticated requests from the live frontend.

A successful local health check does not prove public browser connectivity, CORS, webhook delivery or successful provider sandbox round trips. Those remain deployment acceptance checks.

## Deployment and secrets

- The frontend is deployed independently on Vercel.
- The API runs as a systemd-managed Spring Boot service on Ubuntu EC2.
- The database is managed PostgreSQL on Neon.
- Nginx is intended to terminate public HTTPS and proxy requests to the backend's internal port 8080.
- Set `NEXT_PUBLIC_API_BASE_URL` in Vercel to the final absolute HTTPS API URL ending in `/api/v1`.
- Set backend `CORS_ALLOWED_ORIGINS` to the exact frontend origin, `https://paysplit-finance.vercel.app`.
- Store JWT, database, Flutterwave, Dojah, SMTP and beneficiary-protection secrets only in backend environment/secret configuration. Never commit them or expose them through `NEXT_PUBLIC_*` variables.
