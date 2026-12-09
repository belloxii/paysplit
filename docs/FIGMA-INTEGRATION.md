# Figma frontend integration

## Source of truth

- Visual source: [belloxii/paysplit-figma](https://github.com/belloxii/paysplit-figma)
- Functional application: this repository, `apps/web`
- Backend: [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api)

The Figma export is a frontend prototype. Its `src/lib/api.ts` contains hard-coded sample recipients, transactions and allocations, while `src/lib/auth.ts` uses a demo local-storage session. Those two files must not replace the functional application's API client or JWT session handling.

## Integration rules

1. Keep `apps/web/src/lib/api.ts` as the only frontend HTTP client. Extend it when backend endpoints are added.
2. Keep `apps/web/src/lib/auth.ts` as the JWT session adapter until authentication is moved to a secure HttpOnly-cookie/BFF design.
3. Do not display the Figma sample user (Paul Clarke), sample bank account, sample balances, sample recipients or sample transactions as a signed-in user's real data.
4. Reuse the Figma layout, typography, spacing, cards, charts, tables and responsive navigation. Bind each screen to authenticated API responses.
5. A route is not considered integrated merely because its static Figma page renders. It must have loading, empty, error and success states and must enforce ownership/eligibility on the server.
6. Keep simulation labels visible wherever the backend records simulated activity. Never describe a simulated deposit or allocation record as a completed bank transfer.

## Current API-backed vertical slice

The current backend supports registration, login, allocation-rule listing/creation/update/deletion, allocation preview, and idempotent simulated deposit recording/listing. The current frontend workspace uses those endpoints. The `/dashboard` route now resolves to that API-backed workspace so the dashboard URL is available without introducing the Figma mock data.

## Screens still requiring backend work

| Figma screen | Required backend capability before it can be called complete |
|---|---|
| Dashboard | User profile, verified collection account, actual balances, wallet summaries and transaction history |
| Allocations | Explicit wallet/beneficiary destinations, rule-to-destination binding, rule editing and activation lifecycle |
| Recipients | Beneficiary CRUD, bank directory/account resolution, ownership and verification |
| Deposits | Flutterwave test checkout, server-side transaction verification and verified webhook processing |
| Transactions | Unified ledger, transfer lifecycle, provider references, receipts and statement export |
| Settings | Profile, phone, country, notification preferences, security and KYC status |
| Onboarding | Email verification, NIN/BVN verification and liveness through an approved sandbox provider |

## Validation

A screen is accepted only after the frontend production build and typecheck pass, the backend integration tests pass, and the relevant workflow has been exercised against the deployed sandbox. Provider secrets must remain server-side and must never be committed.
