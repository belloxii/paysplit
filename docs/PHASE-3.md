# Phase 3 — salary schedules and cycle execution

## Purpose

Phase 3 adds salary planning and a durable execution history on top of the Phase 1 allocation/payout engine and Phase 2 managed savings destinations.

## Delivered

- Configure a user's expected salary frequency: weekly, biweekly or monthly.
- Store the next expected payday, optional expected amount and notes.
- Enable or pause salary-cycle tracking.
- Record verified Flutterwave salary deposits as salary cycles when an active schedule exists.
- Advance the next expected payday after a verified deposit is received near the scheduled date.
- Provide a deliberate "Run salary cycle now" action using the user's existing Available balance.
- Store manual and verified-deposit cycle history with amount, allocated amount, remainder, date, source type and status.
- Protect manual cycle retries with idempotency keys.
- Show schedule, available funds, cycle history and statuses in the web workspace.

## Financial behaviour

A schedule is a planning record only. A payday arriving does not create a deposit, credit a wallet, execute a split or initiate a bank transfer.

Verified Flutterwave deposits continue through the existing server-side verification and allocation workflow. If an active salary schedule exists, the resulting allocation run is also recorded in salary-cycle history.

Manual runs require an active schedule and sufficient verified Available funds. They use existing enabled savings rules only. If an enabled beneficiary payout rule exists, manual runs are blocked; bank payouts continue to require a verified deposit and approved KYC.

All amounts are integer kobo. Repeating a manual request with the same idempotency key returns the original cycle instead of allocating the funds twice.

## API

All endpoints require an authenticated bearer token.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/salary-schedule` | Retrieve the user's schedule (null when not configured) |
| PUT | `/api/v1/salary-schedule` | Create or update the schedule |
| GET | `/api/v1/salary-cycles` | List cycle execution history |
| POST | `/api/v1/salary-cycles/run-now` | Execute an explicit manual savings allocation; requires `Idempotency-Key` |

Frequency values are `MONTHLY`, `BIWEEKLY` and `WEEKLY`. Expected salary amount and notes are optional. The date must be today or later in the Africa/Lagos business timezone.

## Not included

- No background job automatically runs an allocation on a calendar date.
- No automatic salary detection from employer payroll systems or bank statements.
- No recurring payment collection or standing order is created.
- No automatic retry of a manual cycle after an insufficient-balance failure.
- No production deployment or provider sandbox round-trip is implied.
