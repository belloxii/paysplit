# Phase 6 — Payment operations UI

The restricted admin payment operations page is available at /admin/payments.

- Displays paginated Flutterwave payment intents and filters by intent status.
- Shows provider transaction ID, local reconciliation classification and linked deposit amount/status.
- Displays reconciliation counters including successful intents missing a deposit.
- Offers a Reconcile action only when a provider transaction ID is already stored.
- Uses the protected backend API; the browser never supplies a provider transaction ID or payment-success status.
- Explicitly communicates that this console cannot initiate payments, edit balances, issue refunds or initiate payouts.

Access is controlled by backend ADMIN role enforcement. A user who visits the route without the role receives the API's forbidden response and an access-restricted state.