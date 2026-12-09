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

## Provider-backed onboarding

The frontend now includes a Dojah EasyOnboard screen at `/kyc`. It requests a user-scoped KYC session from the backend and mounts the Dojah React widget using only the public App ID, public key and published widget ID. The browser callback is not treated as proof of verification; the page polls the backend for the decision received through the signed Dojah webhook.

The backend requires `DOJAH_WIDGET_ID`, `DOJAH_APP_ID`, `DOJAH_PUBLIC_KEY` and the per-subscription `DOJAH_WEBHOOK_SECRET`. Configure the Dojah Sandbox flow with the NIN/BVN and liveness checks required by the brief, then subscribe the `kyc_widget` webhook to the API's `/api/v1/webhooks/dojah/kyc` route. See the backend repository's `docs/PROVIDER-INTEGRATIONS.md` for setup details.

No NIN/BVN values or raw webhook payloads are stored by this integration. The session table stores the internal reference and final decision state.

## Wallets, beneficiaries and transfers

The frontend now exposes saved beneficiaries through Flutterwave bank-directory lookup and account-name resolution. Beneficiary creation is blocked until the backend has an APPROVED Dojah KYC session; account numbers are masked in the UI.

Verified Flutterwave deposits post to the internal wallet ledger. The dashboard reads actual available and savings bucket balances from the wallet API. Simulated deposits remain visible in history but do not credit a wallet.

The `/transfers` screen lets a verified user initiate a whole-naira payout from a wallet bucket to a saved beneficiary. The backend reserves funds before requesting a Flutterwave transfer and reconciles the result through a signed webhook and server-side provider verification. A pending-review result must not be resubmitted with a new idempotency key; it requires reconciliation.

The current transfer screen is a sandbox workflow. It does not imply live payouts are enabled or tested.

## Manual allocation, statements and notifications

The Allocations screen can execute a manual split from the verified Available wallet using the same enabled rules; only allocated amounts move into savings buckets and the remainder stays available. Verified incoming deposits are allocated automatically by the backend.

The Transactions screen combines deposit and payout activity and provides a date-bounded 30-day CSV wallet statement download. The Notifications screen displays user-scoped in-app updates for verified deposits, KYC decisions and payout outcomes. Email and SMS delivery are not connected.
