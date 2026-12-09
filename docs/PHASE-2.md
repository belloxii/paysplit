# Phase 2 — Managed savings destinations

## Goal

Make savings wallets first-class, user-owned allocation destinations. Phase 1 introduced the allocation and payout engine; Phase 2 closes the destination-management gap so a savings allocation is credited to the exact wallet selected by the user.

## Delivered

- Create named savings wallets with a category and optional target amount/description.
- List, edit and archive savings wallets through authenticated API endpoints.
- Keep wallet balances in the existing integer-kobo wallet account and ledger model.
- Link an allocation rule to a specific wallet ID rather than creating an implicit wallet from the rule label.
- Enforce ownership of wallet destinations on the server.
- Enforce one allocation rule per savings wallet at application and database levels.
- Credit the selected wallet on verified Flutterwave deposits and manual savings allocations.
- Prevent archiving a wallet that has an active allocation rule or a non-zero balance.
- Preserve wallet history and ledger entries; archive is a soft state, not a destructive delete.
- Display wallet balances and optional target progress in the web app.

## API

All endpoints require the authenticated bearer token.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/savings-wallets` | List the current user's active savings wallets |
| POST | `/api/v1/savings-wallets` | Create a savings wallet |
| PUT | `/api/v1/savings-wallets/{id}` | Update wallet name, category, target and description |
| DELETE | `/api/v1/savings-wallets/{id}` | Archive a zero-balance wallet with no linked rule |

Example create request:

```json
{
  "name": "Emergency fund",
  "category": "EMERGENCY",
  "targetMinor": 50000000,
  "description": "Six-month emergency reserve"
}
```

Money is expressed in integer kobo. A target of ₦500,000.00 is `50000000`.

## Allocation rule behaviour

For `destinationType: "WALLET"`, `destinationReference` must be the ID of an active savings wallet owned by the authenticated user. The backend rejects foreign, missing or archived wallet IDs. A wallet can have only one allocation rule; users must update the existing rule rather than create a duplicate.

A verified payment split now posts the savings allocation to the referenced wallet account. The selected destination is not inferred from the rule name. The ledger records a debit from Available and a corresponding credit to the selected savings wallet.

## Safety boundaries

- Wallet targets are progress indicators; they do not lock funds.
- Archiving does not delete the account or its ledger history.
- A wallet with a non-zero balance cannot be archived.
- A wallet with an attached allocation rule cannot be archived until the rule is removed or reassigned.
- Existing system wallets (Available and Pending payouts) remain separate from user-managed savings wallets.
- Sandbox/test-mode only. No production deployment or real-money activity is implied.

## Verification

Backend CI runs the Flyway migration and Hibernate schema validation against PostgreSQL, plus the existing backend test suite and Docker image build. Frontend CI runs lint, TypeScript typecheck and the Next.js production build. A provider sandbox round-trip and browser end-to-end run remain separate acceptance checks.
