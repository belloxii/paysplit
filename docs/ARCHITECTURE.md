# PaySplit architecture

## Architecture decision

PaySplit will use a separately deployed React frontend and Spring Boot backend. The applications live in independent GitHub repositories and communicate through a versioned JSON REST API.

## System overview

```text
Browser
  |
  v
Next.js (React + TypeScript)
  | HTTPS / JSON REST
  v
Spring Boot API
  |-- Spring Security: authentication and authorisation
  |-- Allocation domain: rules, previews and execution orchestration
  |-- Deposit domain: idempotent deposit intake
  |-- Ledger domain: immutable allocation records and audit events
  |
  v
PostgreSQL
  |
  +-- Flyway-managed schema migrations
```

A payment-provider adapter will isolate provider-specific operations. The first demonstrable flow will use simulated deposits and/or provider test credentials where the provider supports the required operation. No production money movement is implied.

## Repository boundaries

### Frontend: `belloxii/paysplit`

- Next.js App Router and React UI.
- TypeScript view models and API client.
- Forms, validation feedback, allocation preview and activity screens.
- Public project README, architecture notes and tool-choice writeup.

### Backend: `belloxii/paysplit-api`

- Java 21 and Spring Boot.
- REST controllers, application services and domain logic.
- Spring Security authentication and resource-level authorisation.
- Spring Data JPA / Hibernate persistence.
- PostgreSQL and Flyway migrations.
- JUnit 5 and Mockito tests.

The backend source is maintained at [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api).

## Initial domain model

- **User:** owns a private PaySplit workspace.
- **AllocationRule:** destination label, rule type, value, priority, enabled state and optional recipient details.
- **Deposit:** an incoming income event with currency, amount, source, provider reference and processing status.
- **AllocationRun:** one processing attempt for a deposit, with an idempotency key and overall status.
- **AllocationEntry:** the amount assigned to one destination during an allocation run.
- **AuditEvent:** append-only record of important actions and state transitions.

Amounts are represented as integer minor units. For NGN, ₦1,000.00 is stored as 100000 kobo.

## Allocation invariants

1. A deposit amount must be positive.
2. Every amount is represented in integer minor units.
3. A fixed allocation must be non-negative.
4. A percentage must be greater than zero and no greater than 100%.
5. The sum of allocations must never exceed the deposit.
6. The unallocated balance must equal deposit amount minus the sum of allocations.
7. The allocation entries for one deposit are committed atomically.
8. Replaying the same provider reference/idempotency key must not create a second allocation run.
9. A repeated idempotency key with a different payload must be rejected rather than silently treated as the same request.
10. A user can only access their own rules, deposits and allocation records.

## Processing lifecycle

```text
RECEIVED
   |
   v
VALIDATED
   |
   v
ALLOCATING
   |
   +----> FAILED (with reason and audit event)
   |
   v
ALLOCATED
   |
   v
AWAITING_TRANSFER / SIMULATED
   |
   v
COMPLETED (only when provider confirms the relevant operation)
```

For the initial demo, simulated execution is explicitly labelled. A future live provider adapter must distinguish accepted, pending, failed and confirmed transfer states and must reconcile asynchronous provider webhooks.

## API conventions

- Prefix endpoints with `/api/v1`.
- Use JSON request and response bodies.
- Validate all input at the API boundary and again enforce domain invariants in services.
- Return consistent error responses with a stable error code and useful message.
- Never trust a user ID supplied by the browser; derive the authenticated principal from the security context.
- Keep provider secrets on the server and out of the frontend repository.

## Deployment shape

- Frontend: deploy the Next.js application to a platform that supports Next.js.
- Backend: deploy the Spring Boot application to a Java-compatible host.
- Database: managed PostgreSQL with network access restricted to the backend.
- Secrets: configured as deployment environment variables, never committed.
- CI: run frontend checks and backend tests/builds on pull requests.

The final hosting providers will be recorded in the tool-choice writeup after free-tier limits and current deployment requirements are verified.
