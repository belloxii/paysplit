# PaySplit architecture

## Repositories
- Frontend and submission entry point: https://github.com/belloxii/paysplit (React, TypeScript and Vite).
- Backend: https://github.com/belloxii/paysplit-api (planned separate Spring Boot REST API repository; create it before pushing the backend implementation).

## Runtime architecture

    Browser
      | HTTPS / JSON REST
      v
    React + TypeScript + Vite
      | Authorization header + API requests
      v
    Spring Boot REST API
      |-- Authentication and authorization
      |-- Allocation rule validation
      |-- Allocation preview engine
      |-- Deposit and allocation orchestration
      |-- Idempotency and audit trail
      v
    PostgreSQL
      |-- users
      |-- allocation_rules
      |-- deposits
      |-- allocation_runs
      |-- allocation_entries
      |-- audit_events

## Financial flow
1. Validate the authenticated user's access to the workspace.
2. Validate the deposit amount and enabled allocation rules.
3. Calculate fixed and percentage allocations using integer minor units.
4. Reject invalid plans before persisting allocation results.
5. In one database transaction, record the simulated deposit, allocation run and ledger entries.
6. Enforce idempotency so retries cannot create duplicate records.
7. Return the persisted result and remaining balance.

## Security boundaries
- Users must only access their own rules, deposits and allocation history.
- Validate requests on the server; frontend validation is a usability aid only.
- Vite environment variables prefixed with VITE_ are public and must never contain secrets.
- The first release records simulated deposits only. It does not connect to a bank, intercept salary, hold customer funds or initiate transfers.
- A future provider integration requires supported capabilities, signed webhook verification, reconciliation, operational controls and compliance review.
